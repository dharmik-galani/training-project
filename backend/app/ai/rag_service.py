import hashlib
import math
import re
from typing import Any, Dict, List, Optional
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.models.models import DocumentChunk, UploadedDocument

settings = get_settings()

STOPWORDS = {
    "the", "and", "for", "that", "this", "with", "from", "are", "was", "were",
    "into", "have", "has", "had", "will", "can", "not", "but", "all", "any",
    "your", "our", "their", "about", "what", "which", "when", "where", "how",
    "should", "could", "would", "there", "these", "those", "also", "been",
}


def tokenize(text: str) -> List[str]:
    tokens = re.findall(r"[a-zA-Z0-9_]+", text.lower())
    return [t for t in tokens if len(t) > 1 and t not in STOPWORDS]


def compute_local_embedding(text: str, dim: int = settings.EMBEDDING_DIM) -> List[float]:
    """
    Deterministic hashed unigram+bigram embedding vector (normalized).
    Used for offline semantic similarity & pgvector-compatible storage when external embedding APIs are unconfigured.
    """
    vec = [0.0] * dim
    tokens = tokenize(text)
    if not tokens:
        return vec

    features = list(tokens) + [f"{tokens[i]}_{tokens[i+1]}" for i in range(len(tokens) - 1)]
    for feat in features:
        digest = hashlib.blake2b(feat.encode("utf-8"), digest_size=8).digest()
        idx = int.from_bytes(digest[:4], "little") % dim
        sign = 1.0 if (digest[4] % 2 == 0) else -1.0
        vec[idx] += sign

    norm = math.sqrt(sum(x * x for x in vec))
    if norm > 0.0:
        return [round(x / norm, 6) for x in vec]
    return vec


def cosine_similarity(a: List[float], b: List[float]) -> float:
    if not a or not b or len(a) != len(b):
        return 0.0
    dot = sum(x * y for x, y in zip(a, b))
    norm_a = math.sqrt(sum(x * x for x in a))
    norm_b = math.sqrt(sum(y * y for y in b))
    denom = norm_a * norm_b
    if denom == 0.0:
        return 0.0
    return float(dot / denom)


def chunk_text(text: str, max_chars: int = 650, overlap: int = 100) -> List[str]:
    cleaned = re.sub(r"\r\n?", "\n", text).strip()
    if not cleaned:
        return []
    paragraphs = [p.strip() for p in re.split(r"\n{2,}", cleaned) if p.strip()]
    chunks: List[str] = []
    current = ""
    for para in paragraphs:
        if len(current) + len(para) + 2 <= max_chars:
            current = f"{current}\n\n{para}".strip()
        else:
            if current:
                chunks.append(current)
            if len(para) <= max_chars:
                current = para
            else:
                start = 0
                while start < len(para):
                    end = min(start + max_chars, len(para))
                    chunks.append(para[start:end].strip())
                    if end == len(para):
                        break
                    start = max(0, end - overlap)
                current = ""
    if current:
        chunks.append(current)
    return chunks


def retrieve_relevant_chunks(
    db: Session,
    query: str,
    top_k: int = 4,
    document_id: Optional[int] = None,
) -> List[Dict[str, Any]]:
    query_vec = compute_local_embedding(query)
    query_tokens = set(tokenize(query))

    q = (
        db.query(DocumentChunk, UploadedDocument)
        .join(UploadedDocument, DocumentChunk.document_id == UploadedDocument.id)
        .filter(UploadedDocument.status == "ready")
    )
    if document_id is not None:
        q = q.filter(UploadedDocument.id == document_id)
    else:
        q = q.filter(UploadedDocument.is_approved_rag_source.is_(True))

    rows = q.all()
    scored: List[Dict[str, Any]] = []
    for chunk, doc in rows:
        vec_score = cosine_similarity(query_vec, chunk.embedding or [])
        chunk_tokens = set(tokenize(chunk.content))
        overlap_ratio = (
            len(query_tokens & chunk_tokens) / max(1, math.sqrt(len(query_tokens) * max(1, len(chunk_tokens))))
            if query_tokens
            else 0.0
        )
        combined = round(0.55 * vec_score + 0.45 * overlap_ratio, 4)
        scored.append(
            {
                "document_id": doc.id,
                "filename": doc.filename,
                "chunk_index": chunk.chunk_index,
                "content": chunk.content,
                "score": combined,
            }
        )

    scored.sort(key=lambda x: x["score"], reverse=True)
    return [item for item in scored[:top_k] if item["score"] > 0.02 or document_id is not None]

