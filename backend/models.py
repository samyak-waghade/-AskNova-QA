"""
Pydantic schemas for AskNova QA API
"""
from pydantic import BaseModel, Field
from typing import List, Optional
from datetime import datetime


class QuestionRequest(BaseModel):
    question: str = Field(..., min_length=1, description="The user's question")
    session_id: Optional[str] = Field(None, description="Session ID for chat history")
    top_k: Optional[int] = Field(5, ge=1, le=10, description="Number of passages to retrieve")


class MultiQuestionRequest(BaseModel):
    questions: List[str] = Field(..., min_items=1, description="List of questions")
    session_id: Optional[str] = Field(None, description="Session ID for chat history")
    top_k: Optional[int] = Field(5, ge=1, le=10)


class AnswerResponse(BaseModel):
    question: str
    answer: str
    confidence: float
    question_type: str
    context_used: str
    session_id: Optional[str] = None
    timestamp: Optional[str] = None


class MultiAnswerResponse(BaseModel):
    results: List[AnswerResponse]
    total_questions: int
    session_id: Optional[str] = None


class ChatMessage(BaseModel):
    question: str
    answer: str
    confidence: float
    question_type: str
    timestamp: str


class ChatSession(BaseModel):
    session_id: str
    messages: List[ChatMessage] = []
    created_at: str
    updated_at: str


class DocumentInfo(BaseModel):
    filename: str
    passage_count: int
    upload_time: str


class EvaluationResult(BaseModel):
    exact_match: float
    f1_score: float
    total_examples: int
    model_name: str


class AnalyticsResponse(BaseModel):
    total_queries: int
    avg_confidence: float
    documents_uploaded: int
    total_passages: int
    top_question_types: dict
