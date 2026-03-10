"""
QA Model — transformer-based question answering using HuggingFace pipeline
"""
import os
from typing import Dict, List, Optional

_qa_pipeline = None


def get_qa_pipeline():
    """Load QA pipeline (lazy singleton)."""
    global _qa_pipeline
    if _qa_pipeline is None:
        from transformers import pipeline
        model_name = os.getenv("HF_MODEL", "deepset/minilm-uncased-squad2")
        print(f"[qa_model] Loading QA model: {model_name}")
        _qa_pipeline = pipeline(
            "question-answering",
            model=model_name,
            tokenizer=model_name,
        )
        print(f"[qa_model] Model loaded successfully.")
    return _qa_pipeline


def answer_question(question: str, context: str) -> Dict:
    """
    Run the QA model on a single question + context.
    Returns {answer, score, start, end}
    """
    if not context.strip():
        return {"answer": "No relevant context found.", "score": 0.0, "start": 0, "end": 0}

    pipe = get_qa_pipeline()

    # HuggingFace QA pipeline handles long contexts via sliding window
    try:
        result = pipe(
            question=question,
            context=context,
            max_answer_len=200,
            handle_impossible_answer=True
        )
        return {
            "answer": result.get("answer", ""),
            "score": float(result.get("score", 0.0)),
            "start": result.get("start", 0),
            "end": result.get("end", 0),
        }
    except Exception as e:
        print(f"[qa_model] Error: {e}")
        return {"answer": "Could not generate an answer.", "score": 0.0, "start": 0, "end": 0}


def answer_from_passages(question: str, passages: List[Dict]) -> Dict:
    """
    Run QA across multiple passages and pick the highest-confidence answer.
    passages: list of {text, source, chunk_id, score}
    Returns best {answer, confidence, context_used, source}
    """
    if not passages:
        return {
            "answer": "No document has been uploaded yet. Please upload a PDF or TXT file first.",
            "confidence": 0.0,
            "context_used": "",
            "source": ""
        }

    best = {"answer": "", "confidence": 0.0, "context_used": "", "source": ""}

    for passage in passages:
        context = passage["text"]
        result = answer_question(question, context)
        score = result["score"]

        if score > best["confidence"]:
            best = {
                "answer": result["answer"],
                "confidence": round(score, 4),
                "context_used": context[:300] + "..." if len(context) > 300 else context,
                "source": passage.get("source", "")
            }

    if not best["answer"]:
        best["answer"] = "I could not find a specific answer in the uploaded documents."

    return best
