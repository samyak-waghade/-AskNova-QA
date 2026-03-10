"""
Question Classifier — detects question type (Who/What/When/Where/Why/How)
"""
import re
from typing import Optional


QUESTION_PATTERNS = [
    (r'\bwho\b', "Person"),
    (r'\bwhen\b', "Time"),
    (r'\bwhere\b', "Location"),
    (r'\bwhy\b', "Reason"),
    (r'\bhow many\b|\bhow much\b|\bhow long\b|\bhow often\b', "Quantity"),
    (r'\bhow\b', "Method"),
    (r'\bwhat\b|\bwhich\b', "Description"),
    (r'\bis\b|\bare\b|\bwas\b|\bwere\b|\bdo\b|\bdoes\b|\bdid\b|\bcan\b|\bcould\b|\bwill\b|\bwould\b', "Boolean"),
]


def classify_question(question: str) -> str:
    """
    Classify the question type based on WH-words and patterns.
    Returns one of: Person, Time, Location, Reason, Quantity, Method, Description, Boolean, Other
    """
    q_lower = question.lower().strip()

    for pattern, q_type in QUESTION_PATTERNS:
        if re.search(pattern, q_lower):
            return q_type

    return "Other"


def get_question_type_label(q_type: str) -> str:
    """Return a human-readable label for the question type."""
    labels = {
        "Person": "👤 Who",
        "Time": "🕐 When",
        "Location": "📍 Where",
        "Reason": "💡 Why",
        "Quantity": "🔢 Quantity",
        "Method": "⚙️ How",
        "Description": "📖 What",
        "Boolean": "✅ Yes/No",
        "Other": "❓ Other",
    }
    return labels.get(q_type, "❓ Other")
