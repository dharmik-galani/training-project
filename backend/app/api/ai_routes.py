from fastapi import APIRouter, BackgroundTasks, Depends, File, HTTPException, Request, UploadFile
from sqlalchemy.orm import Session

from app.ai.assessment_generator_service import generate_assessment_from_document
from app.ai.mentor_service import generate_mentor_reply
from app.ai.prediction_service import predict_future_skills_for_user
from app.core.database import SessionLocal, get_db
from app.core.security import get_current_user, log_audit_event, rate_limit_check
from app.models.models import AIConversation, AIMessage, UploadedDocument, User
from app.schemas.schemas import (
    GenerateAssessmentRequest,
    MentorChatRequest,
    MentorFeedbackRequest,
)
from app.services.document_service import process_document_background, validate_and_save_upload

router = APIRouter(tags=["AI Services, Documents & Predictions"])


@router.post("/api/documents/upload")
def upload_learning_material(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    storage_path, file_type, size_bytes = validate_and_save_upload(file)
    doc = UploadedDocument(
        uploaded_by_id=current_user.id,
        filename=file.filename or "learning_material",
        file_type=file_type,
        file_size_bytes=size_bytes,
        storage_path=storage_path,
        status="processing",
        is_approved_rag_source=True,
    )
    db.add(doc)
    db.commit()
    db.refresh(doc)

    # Process extraction & chunking immediately in background task (or synchronous fallback)
    background_tasks.add_task(process_document_background, doc.id, SessionLocal)
    log_audit_event(db, current_user.id, "DOCUMENT_UPLOADED", "document", str(doc.id), {"filename": doc.filename})
    return {
        "id": doc.id,
        "filename": doc.filename,
        "file_type": doc.file_type,
        "file_size_bytes": doc.file_size_bytes,
        "status": doc.status,
    }


@router.get("/api/documents")
def list_documents(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    role_slug = current_user.role.slug if current_user.role else ""
    q = db.query(UploadedDocument)
    if role_slug not in {"training_admin", "super_admin"}:
        q = q.filter(
            (UploadedDocument.uploaded_by_id == current_user.id)
            | (UploadedDocument.storage_path.like("seed://%"))
        )
    docs = q.order_by(UploadedDocument.created_at.desc()).all()
    return {
        "documents": [
            {
                "id": d.id,
                "filename": d.filename,
                "file_type": d.file_type,
                "file_size_bytes": d.file_size_bytes,
                "status": d.status,
                "chunk_count": d.chunk_count,
                "extracted_text_preview": d.extracted_text_preview,
                "error_message": d.error_message,
                "created_at": d.created_at.isoformat() if d.created_at else None,
            }
            for d in docs
        ]
    }


@router.get("/api/documents/{document_id}/status")
def document_status(
    document_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    doc = db.query(UploadedDocument).filter(UploadedDocument.id == document_id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found.")
    return {
        "id": doc.id,
        "filename": doc.filename,
        "status": doc.status,
        "chunk_count": doc.chunk_count,
        "extracted_text_preview": doc.extracted_text_preview,
        "error_message": doc.error_message,
    }


@router.post("/api/ai/generate-assessment")
def ai_generate_assessment(
    payload: GenerateAssessmentRequest,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rate_limit_check(f"ai_gen:{current_user.id}", max_requests=25)
    doc = db.query(UploadedDocument).filter(UploadedDocument.id == payload.document_id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Uploaded document not found.")
    if doc.status == "processing":
        # Run synchronously if client requests generation immediately after upload
        process_document_background(doc.id, SessionLocal)
        db.refresh(doc)
    if doc.status != "ready":
        raise HTTPException(
            status_code=400,
            detail=doc.error_message or "Document is not ready for question generation.",
        )

    assessment = generate_assessment_from_document(
        db=db,
        user_id=current_user.id,
        doc=doc,
        title=payload.title,
        num_questions=payload.num_questions,
        difficulty=payload.difficulty,
        topic=payload.topic,
        question_types=payload.question_types,
        marks_per_question=payload.marks_per_question,
        duration_minutes=payload.duration_minutes,
        randomize_questions=payload.randomize_questions,
        negative_marking=payload.negative_marking,
        negative_mark_value=payload.negative_mark_value,
    )
    log_audit_event(
        db, current_user.id, "AI_ASSESSMENT_GENERATED", "assessment", str(assessment.id),
        {"document_id": doc.id, "question_count": len(assessment.questions)},
        request.client.host if request.client else None,
    )
    return {
        "assessment_id": assessment.id,
        "title": assessment.title,
        "status": assessment.status,
        "question_count": len(assessment.questions),
        "review_required_notice": "Generated assessment saved as 'pending_review'. Review and publish before assigning to learners.",
    }


@router.get("/api/ai/mentor/history")
def mentor_history(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    convs = (
        db.query(AIConversation)
        .filter(AIConversation.user_id == current_user.id)
        .order_by(AIConversation.updated_at.desc())
        .all()
    )
    return {
        "conversations": [
            {
                "id": c.id,
                "title": c.title,
                "messages": [
                    {
                        "id": m.id,
                        "role": m.role,
                        "content": m.content,
                        "citations": m.citations or [],
                        "recommended_course_ids": m.recommended_course_ids or [],
                        "is_ai_generated": m.is_ai_generated,
                        "feedback": m.feedback,
                        "created_at": m.created_at.isoformat() if m.created_at else None,
                    }
                    for m in c.messages
                ],
            }
            for c in convs
        ]
    }


@router.post("/api/ai/mentor")
def mentor_chat(
    payload: MentorChatRequest,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rate_limit_check(f"ai_mentor:{current_user.id}", max_requests=40)
    conv = None
    if payload.conversation_id:
        conv = (
            db.query(AIConversation)
            .filter(AIConversation.id == payload.conversation_id, AIConversation.user_id == current_user.id)
            .first()
        )
    if not conv:
        conv = AIConversation(
            user_id=current_user.id,
            title=payload.message[:60] + ("..." if len(payload.message) > 60 else ""),
        )
        db.add(conv)
        db.flush()

    user_msg = AIMessage(
        conversation_id=conv.id,
        role="user",
        content=payload.message,
        is_ai_generated=False,
    )
    db.add(user_msg)
    db.flush()

    reply = generate_mentor_reply(db, current_user, payload.message)
    assistant_msg = AIMessage(
        conversation_id=conv.id,
        role="assistant",
        content=reply["content"],
        citations=reply["citations"],
        recommended_course_ids=reply["recommended_course_ids"],
        is_ai_generated=True,
    )
    db.add(assistant_msg)
    db.commit()
    db.refresh(assistant_msg)

    return {
        "conversation_id": conv.id,
        "user_message_id": user_msg.id,
        "assistant_message": {
            "id": assistant_msg.id,
            "role": "assistant",
            "content": assistant_msg.content,
            "citations": assistant_msg.citations,
            "recommended_course_ids": assistant_msg.recommended_course_ids,
            "is_ai_generated": True,
            "feedback": assistant_msg.feedback,
            "created_at": assistant_msg.created_at.isoformat() if assistant_msg.created_at else None,
        },
    }


@router.post("/api/ai/mentor/feedback")
def mentor_feedback(
    payload: MentorFeedbackRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    msg = (
        db.query(AIMessage)
        .join(AIConversation, AIMessage.conversation_id == AIConversation.id)
        .filter(AIMessage.id == payload.message_id, AIConversation.user_id == current_user.id)
        .first()
    )
    if not msg:
        raise HTTPException(status_code=404, detail="Message not found.")
    msg.feedback = payload.feedback
    msg.feedback_note = payload.feedback_note
    db.commit()
    return {"ok": True, "feedback": msg.feedback}


@router.get("/api/predictions")
def get_future_skill_predictions(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return predict_future_skills_for_user(db, current_user)

