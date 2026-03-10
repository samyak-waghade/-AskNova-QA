"""
Retrieval — semantic search over FAISS index
"""
from typing import List, Dict
import embeddings as emb_module


def semantic_search(query: str, k: int = 5) -> List[Dict]:
    """
    Retrieve top-k relevant passages for a query.
    Returns list of {text, source, chunk_id, score}
    """
    index = emb_module.get_index()
    passages = emb_module.get_passages()

    if index is None or len(passages) == 0:
        return []

    query_embedding = emb_module.encode_query(query)

    # Limit k to available passages
    k = min(k, len(passages))
    scores, indices = index.search(query_embedding, k)

    results = []
    for score, idx in zip(scores[0], indices[0]):
        if idx < 0 or idx >= len(passages):
            continue
        passage = passages[idx].copy()
        passage["score"] = float(score)
        results.append(passage)

    # Sort by score descending
    results.sort(key=lambda x: x["score"], reverse=True)
    return results


def get_best_context(query: str, k: int = 5) -> str:
    """
    Return the concatenated text of top-k passages as a single context string.
    """
    results = semantic_search(query, k=k)
    if not results:
        return ""
    return " ".join([r["text"] for r in results])
