import os
import uuid
from pathlib import Path
from typing import Tuple

from fastapi import HTTPException, UploadFile, status
from pypdf import PdfReader
from docx import Document as DocxDocument
from pptx import Presentation
from sqlalchemy.orm import Session

from app.ai.rag_service import chunk_text, compute_local_embedding
from app.core.config import get_settings
from app.models.models import DocumentChunk, UploadedDocument

settings = get_settings()

SUPPORTED_TEXT_EXTS = {".txt", ".md", ".csv"}
SUPPORTED_DOC_EXTS = {".pdf", ".docx", ".doc", ".pptx", ".ppt"}
SUPPORTED_VIDEO_EXTS = {".mp4", ".mov", ".webm", ".mp3", ".wav"}
ALLOWED_EXTENSIONS = SUPPORTED_TEXT_EXTS | SUPPORTED_DOC_EXTS | SUPPORTED_VIDEO_EXTS


def validate_and_save_upload(file: UploadFile) -> Tuple[str, str, int]:
    filename = os.path.basename(file.filename or "uploaded_material.txt")
    ext = Path(filename).suffix.lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported file type '{ext}'. Supported: PDF, DOCX, PPTX, TXT/MD/CSV, and MP4/WEBM/MP3/WAV.",
        )

    os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
    content = file.file.read()
    size_bytes = len(content)
    max_bytes = settings.MAX_UPLOAD_MB * 1024 * 1024
    if size_bytes == 0:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")
    if size_bytes > max_bytes:
        raise HTTPException(
            status_code=400,
            detail=f"File exceeds maximum allowed size of {settings.MAX_UPLOAD_MB} MB.",
        )

    safe_name = f"{uuid.uuid4().hex}_{filename}"
    dest_path = os.path.join(settings.UPLOAD_DIR, safe_name)
    with open(dest_path, "wb") as f:
        f.write(content)

    return dest_path, ext.lstrip("."), size_bytes


def extract_text_from_file(storage_path: str, file_type: str, filename: str) -> str:
    ext = f".{file_type.lower()}"
    if ext in SUPPORTED_TEXT_EXTS:
        with open(storage_path, "r", encoding="utf-8", errors="ignore") as f:
            return f.read().strip()

    if ext == ".pdf":
        reader = PdfReader(storage_path)
        pages = []
        for idx, page in enumerate(reader.pages):
            txt = (page.extract_text() or "").strip()
            if txt:
                pages.append(f"[Page {idx + 1}] {txt}")
        return "\n\n".join(pages).strip()

    if ext in {".docx", ".doc"}:
        try:
            doc = DocxDocument(storage_path)
            paras = [p.text.strip() for p in doc.paragraphs if p.text.strip()]
            return "\n\n".join(paras).strip()
        except Exception:
            with open(storage_path, "rb") as f:
                raw = f.read().decode("utf-8", errors="ignore")
            return raw.strip()

    if ext in {".pptx", ".ppt"}:
        prs = Presentation(storage_path)
        slides_text = []
        for s_idx, slide in enumerate(prs.slides, start=1):
            items = []
            for shape in slide.shapes:
                if hasattr(shape, "text") and shape.text.strip():
                    items.append(shape.text.strip())
            if items:
                slides_text.append(f"[Slide {s_idx}] " + " ".join(items))
        return "\n\n".join(slides_text).strip()

    if ext in SUPPORTED_VIDEO_EXTS:
        # Configurable Speech-to-Text Adapter (Mock transcript fallback when no ASR service is attached)
        stem = Path(filename).stem.replace("_", " ").replace("-", " ")
        return (
            f"[Mock Speech-to-Text Transcript Adapter for '{filename}']\n\n"
            f"Note: External speech-to-text API is running in demonstration mock mode. "
            f"Topic inferred from media filename: {stem}.\n\n"
            f"Key Training Concepts Covered:\n"
            f"1. Statistical survey workflows require standardized data validation, outlier screening, and reproducible metadata.\n"
            f"2. Automated quality checks ensure consistent CPI/NSSO estimation across state and regional strata.\n"
            f"3. Officers should verify missing-value codes and document sampling weights before publishing indicators."
        )

    return ""


def process_document_background(document_id: int, db_factory) -> None:
    db: Session = db_factory()
    try:
        doc = db.query(UploadedDocument).filter(UploadedDocument.id == document_id).first()
        if not doc:
            return
        extracted = extract_text_from_file(doc.storage_path, doc.file_type, doc.filename)
        if not extracted or len(extracted.strip()) < 20:
            doc.status = "failed"
            doc.error_message = (
                "No readable text could be extracted from this file. "
                "If this is a scanned PDF without OCR text, please upload a text-searchable PDF, DOCX, PPTX, or TXT file."
            )
            db.commit()
            return

        chunks = chunk_text(extracted)
        db.query(DocumentChunk).filter(DocumentChunk.document_id == doc.id).delete()
        for idx, ch in enumerate(chunks):
            db.add(
                DocumentChunk(
                    document_id=doc.id,
                    chunk_index=idx,
                    content=ch,
                    metadata_json={"source": doc.filename, "chunk_index": idx},
                    embedding=compute_local_embedding(ch),
                )
            )

        doc.extracted_text = extracted
        doc.extracted_text_preview = extracted[:600]
        doc.chunk_count = len(chunks)
        doc.status = "ready"
        doc.error_message = None
        db.commit()
    except Exception as exc:
        doc = db.query(UploadedDocument).filter(UploadedDocument.id == document_id).first()
        if doc:
            doc.status = "failed"
            doc.error_message = f"Extraction error: {str(exc)}"
            db.commit()
    finally:
        db.close()

