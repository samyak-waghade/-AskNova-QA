"""
AskNova QA — FastAPI Backend
Main application entry point
"""
import os
import uuid
import shutil
from datetime import datetime
from typing import List, Optional

from fastapi import FastAPI, File, UploadFile, HTTPException, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel

import embeddings as emb_module
import retrieval
import qa_model
import question_classifier
import document_loader
import database
from models import (
    QuestionRequest, MultiQuestionRequest,
    AnswerResponse, MultiAnswerResponse,
    EvaluationResult, AnalyticsResponse
)

# ─── App Setup ─────────────────────────────────────────────────────────────────

app = FastAPI(
    title="AskNova QA API",
    description="AI-Powered NLP Question Answering Platform with Semantic Search and RAG",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000", "*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
UPLOAD_DIR = os.path.join(BASE_DIR, "..", "documents")
os.makedirs(UPLOAD_DIR, exist_ok=True)

# Track uploaded documents in memory (persists in FAISS index on disk)
_uploaded_documents: List[dict] = []

# ─── Startup ───────────────────────────────────────────────────────────────────

@app.on_event("startup")
async def startup_event():
    """Pre-load models and restore index on startup."""
    print("[startup] Loading FAISS index from disk...")
    emb_module.load_index()
    # Warm up models in background to avoid cold start on first request
    print("[startup] AskNova QA is ready.")


# ─── Health ────────────────────────────────────────────────────────────────────

@app.get("/health")
async def health():
    return {
        "status": "ok",
        "service": "AskNova QA API",
        "passage_count": emb_module.get_passage_count(),
        "timestamp": datetime.utcnow().isoformat()
    }


# ─── Document Upload ───────────────────────────────────────────────────────────

@app.post("/upload")
async def upload_document(file: UploadFile = File(...)):
    """Upload a PDF or TXT document, extract text, and index into FAISS."""
    allowed_types = {"application/pdf", "text/plain", "text/markdown"}
    allowed_exts = {".pdf", ".txt", ".md"}

    _, ext = os.path.splitext(file.filename or "")
    if ext.lower() not in allowed_exts:
        raise HTTPException(400, f"Unsupported file type: {ext}. Use PDF or TXT.")

    # Save uploaded file
    save_path = os.path.join(UPLOAD_DIR, file.filename)
    with open(save_path, "wb") as f:
        shutil.copyfileobj(file.file, f)

    # Extract & embed
    try:
        passages = document_loader.load_document(save_path)
    except ValueError as e:
        raise HTTPException(422, str(e))

    emb_module.add_passages(passages)
    await database.increment_doc_count()

    doc_info = {
        "filename": file.filename,
        "passage_count": len(passages),
        "upload_time": datetime.utcnow().isoformat()
    }
    _uploaded_documents.append(doc_info)

    return {
        "message": f"Document '{file.filename}' indexed successfully.",
        "filename": file.filename,
        "passages_indexed": len(passages),
        "total_passages": emb_module.get_passage_count()
    }


# ─── Documents List ────────────────────────────────────────────────────────────

@app.get("/documents")
async def list_documents():
    """List all uploaded documents."""
    return {
        "documents": _uploaded_documents,
        "total_passages": emb_module.get_passage_count()
    }


@app.delete("/documents")
async def clear_documents():
    """Clear FAISS index and all indexed documents."""
    emb_module.clear_index()
    _uploaded_documents.clear()
    return {"message": "All documents and FAISS index cleared."}


# ─── Question Answering ────────────────────────────────────────────────────────

@app.post("/ask", response_model=AnswerResponse)
async def ask_question(req: QuestionRequest):
    """Answer a single question using semantic search + QA model."""
    q_type = question_classifier.classify_question(req.question)
    q_type_label = question_classifier.get_question_type_label(q_type)

    passages = retrieval.semantic_search(req.question, k=req.top_k or 5)
    result = qa_model.answer_from_passages(req.question, passages)

    session_id = req.session_id or str(uuid.uuid4())
    now = datetime.utcnow().isoformat()

    await database.save_message(
        session_id=session_id,
        question=req.question,
        answer=result["answer"],
        confidence=result["confidence"],
        question_type=q_type_label
    )

    return AnswerResponse(
        question=req.question,
        answer=result["answer"],
        confidence=result["confidence"],
        question_type=q_type_label,
        context_used=result["context_used"],
        session_id=session_id,
        timestamp=now
    )


@app.post("/ask/multi", response_model=MultiAnswerResponse)
async def ask_multiple(req: MultiQuestionRequest):
    """Answer multiple questions in a single request."""
    session_id = req.session_id or str(uuid.uuid4())
    results = []

    for question in req.questions:
        q_type = question_classifier.classify_question(question)
        q_type_label = question_classifier.get_question_type_label(q_type)

        passages = retrieval.semantic_search(question, k=req.top_k or 5)
        result = qa_model.answer_from_passages(question, passages)
        now = datetime.utcnow().isoformat()

        await database.save_message(
            session_id=session_id,
            question=question,
            answer=result["answer"],
            confidence=result["confidence"],
            question_type=q_type_label
        )

        results.append(AnswerResponse(
            question=question,
            answer=result["answer"],
            confidence=result["confidence"],
            question_type=q_type_label,
            context_used=result["context_used"],
            session_id=session_id,
            timestamp=now
        ))

    return MultiAnswerResponse(
        results=results,
        total_questions=len(results),
        session_id=session_id
    )


# ─── Chat History ──────────────────────────────────────────────────────────────

@app.get("/history")
async def get_history():
    sessions = await database.get_all_sessions()
    return {"sessions": sessions, "total": len(sessions)}


@app.get("/history/{session_id}")
async def get_session(session_id: str):
    session = await database.get_session(session_id)
    if not session:
        raise HTTPException(404, f"Session '{session_id}' not found.")
    return session


@app.delete("/history/{session_id}")
async def delete_session(session_id: str):
    success = await database.delete_session(session_id)
    if not success:
        raise HTTPException(404, f"Session '{session_id}' not found.")
    return {"message": f"Session '{session_id}' deleted."}


# ─── Analytics ─────────────────────────────────────────────────────────────────

@app.get("/analytics")
async def get_analytics():
    stats = await database.get_analytics()
    return {
        "total_queries": stats.get("total_queries", 0),
        "avg_confidence": stats.get("avg_confidence", 0.0),
        "documents_uploaded": len(_uploaded_documents),
        "total_passages": emb_module.get_passage_count()
    }


# ─── Evaluation ────────────────────────────────────────────────────────────────

@app.post("/evaluate")
async def run_evaluation(num_examples: int = 100, background_tasks: BackgroundTasks = None):
    """Run SQuAD evaluation. Returns cached results or triggers fresh evaluation."""
    import evaluation
    cached = evaluation.load_cached_results()
    if cached:
        return {**cached, "cached": True}

    # Run evaluation synchronously (could be slow — use for demo)
    result = evaluation.evaluate_on_squad(num_examples=min(num_examples, 200))
    return {**result, "cached": False}


# ─── Entry Point ───────────────────────────────────────────────────────────────

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
