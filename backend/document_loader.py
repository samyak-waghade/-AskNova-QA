"""
Document Loader — extracts and chunks text from PDF and TXT files
"""
import os
import re
from typing import List, Dict


def extract_text_from_pdf(file_path: str) -> str:
    """Extract text from a PDF file using pdfplumber (primary) or PyPDF2 (fallback)."""
    text = ""
    try:
        import pdfplumber
        with pdfplumber.open(file_path) as pdf:
            for page in pdf.pages:
                page_text = page.extract_text()
                if page_text:
                    text += page_text + "\n"
        if text.strip():
            return text
    except Exception as e:
        print(f"[pdfplumber failed] {e} — trying PyPDF2...")

    try:
        import PyPDF2
        with open(file_path, "rb") as f:
            reader = PyPDF2.PdfReader(f)
            for page in reader.pages:
                page_text = page.extract_text()
                if page_text:
                    text += page_text + "\n"
    except Exception as e:
        print(f"[PyPDF2 failed] {e}")

    return text


def extract_text_from_txt(file_path: str) -> str:
    """Extract text from a plain text file."""
    try:
        with open(file_path, "r", encoding="utf-8", errors="ignore") as f:
            return f.read()
    except Exception as e:
        print(f"[TXT extraction failed] {e}")
        return ""


def clean_text(text: str) -> str:
    """Clean extracted text."""
    # Remove excessive whitespace
    text = re.sub(r'\n{3,}', '\n\n', text)
    text = re.sub(r'[ \t]{2,}', ' ', text)
    text = text.strip()
    return text


def split_into_passages(
    text: str,
    source: str,
    chunk_size: int = 500,
    overlap: int = 50
) -> List[Dict]:
    """
    Split text into overlapping passages for retrieval.
    Returns list of {text, source, chunk_id}
    """
    words = text.split()
    passages = []
    chunk_id = 0

    i = 0
    while i < len(words):
        chunk_words = words[i: i + chunk_size]
        chunk_text = " ".join(chunk_words).strip()

        if len(chunk_text) > 50:  # skip very short chunks
            passages.append({
                "text": chunk_text,
                "source": source,
                "chunk_id": chunk_id
            })
            chunk_id += 1

        # step forward with overlap
        i += chunk_size - overlap

    return passages


def load_document(file_path: str) -> List[Dict]:
    """
    Main entry point: Load a document, extract text, split into passages.
    Returns list of passage dicts.
    """
    _, ext = os.path.splitext(file_path)
    ext = ext.lower()
    source = os.path.basename(file_path)

    if ext == ".pdf":
        raw_text = extract_text_from_pdf(file_path)
    elif ext in (".txt", ".md"):
        raw_text = extract_text_from_txt(file_path)
    else:
        raise ValueError(f"Unsupported file type: {ext}")

    if not raw_text.strip():
        raise ValueError(f"No text could be extracted from {source}")

    cleaned = clean_text(raw_text)
    passages = split_into_passages(cleaned, source)
    print(f"[document_loader] {source}: {len(passages)} passages extracted")
    return passages
