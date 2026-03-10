"""
Embeddings — generates sentence embeddings and manages FAISS index
"""
import os
import json
import numpy as np
from typing import List, Dict, Optional

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
EMBEDDINGS_DIR = os.path.join(BASE_DIR, "..", "embeddings")
FAISS_INDEX_PATH = os.path.join(EMBEDDINGS_DIR, "faiss.index")
PASSAGES_PATH = os.path.join(EMBEDDINGS_DIR, "passages.json")

os.makedirs(EMBEDDINGS_DIR, exist_ok=True)

# Lazy-loaded globals
_model = None
_index = None
_passages: List[Dict] = []


def get_model():
    """Load Sentence Transformer model (lazy singleton)."""
    global _model
    if _model is None:
        from sentence_transformers import SentenceTransformer
        model_name = os.getenv("EMBEDDING_MODEL", "sentence-transformers/all-MiniLM-L6-v2")
        print(f"[embeddings] Loading embedding model: {model_name}")
        _model = SentenceTransformer(model_name)
    return _model


def encode_passages(passages: List[str]) -> np.ndarray:
    """Encode a list of text strings into embeddings."""
    model = get_model()
    embeddings = model.encode(
        passages,
        batch_size=32,
        show_progress_bar=True,
        normalize_embeddings=True
    )
    return embeddings.astype(np.float32)


def encode_query(query: str) -> np.ndarray:
    """Encode a single query string."""
    model = get_model()
    emb = model.encode([query], normalize_embeddings=True)
    return emb.astype(np.float32)


def build_faiss_index(embeddings: np.ndarray):
    """Build a FAISS IndexFlatIP from normalized embeddings."""
    import faiss
    dim = embeddings.shape[1]
    index = faiss.IndexFlatIP(dim)  # Inner product = cosine on normalized vecs
    index.add(embeddings)
    return index


def add_passages(new_passages: List[Dict]):
    """Encode new passages and add to the FAISS index. Persists to disk."""
    global _index, _passages

    if not new_passages:
        return

    texts = [p["text"] for p in new_passages]
    embeddings = encode_passages(texts)

    import faiss
    if _index is None:
        _index = build_faiss_index(embeddings)
    else:
        _index.add(embeddings)

    _passages.extend(new_passages)
    _save_index()
    print(f"[embeddings] Index now has {_index.ntotal} vectors, {len(_passages)} passages.")


def _save_index():
    """Persist FAISS index and passages to disk."""
    import faiss
    if _index is not None:
        faiss.write_index(_index, FAISS_INDEX_PATH)
    with open(PASSAGES_PATH, "w", encoding="utf-8") as f:
        json.dump(_passages, f, ensure_ascii=False)


def load_index() -> bool:
    """Load persisted index and passages from disk. Returns True if successful."""
    global _index, _passages
    try:
        import faiss
        if os.path.exists(FAISS_INDEX_PATH) and os.path.exists(PASSAGES_PATH):
            _index = faiss.read_index(FAISS_INDEX_PATH)
            with open(PASSAGES_PATH, "r", encoding="utf-8") as f:
                _passages = json.load(f)
            print(f"[embeddings] Loaded index: {_index.ntotal} vectors, {len(_passages)} passages.")
            return True
    except Exception as e:
        print(f"[embeddings] Could not load index: {e}")
    return False


def clear_index():
    """Reset the in-memory index and delete persisted files."""
    global _index, _passages
    _index = None
    _passages = []
    for path in [FAISS_INDEX_PATH, PASSAGES_PATH]:
        if os.path.exists(path):
            os.remove(path)
    print("[embeddings] Index cleared.")


def get_index():
    return _index


def get_passages() -> List[Dict]:
    return _passages


def get_passage_count() -> int:
    return len(_passages)
