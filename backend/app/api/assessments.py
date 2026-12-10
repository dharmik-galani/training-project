import random
from datetime import datetime, timezone
from typing import Any, Dict, List
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.ai.skill_gap_service import apply_assessment_scores_to_gaps
from app.core.database import get_db
from app.core.security import get_current_user, log_audit_event, require_roles
from app.models.models import (
    Assessment,
    AssessmentAnswer,
    AssessmentAttempt,
    AssessmentQuestion,
    Competency,
    User,
)
from app.schemas.schemas import (
    AssessmentCreateRequest,
    AssessmentReviewUpdateRequest,
    AssessmentSubmitRequest,
)

router = APIRouter(prefix="/api/assessments", tags=["Skill Assessments"])


def _serialize_assessment_summary(a: Assessment) -> dict:
    return {
        "id": a.id,
        "title": a.title,
        "description": a.description,
        "category": a.category,
        "difficulty": a.difficulty,
        "duration_minutes": a.duration_minutes,
        "is_timed": a.is_timed,
        "negative_marking": a.negative_marking,
        "negative_mark_value": a.negative_mark_value,
        "randomize_questions": a.randomize_questions,
        "status": a.status,
        "is_ai_generated": a.is_ai_generated,
        "source_document_id": a.source_document_id,
        "question_count": len(a.questions),
        "flagged_review_count": sum(1 for q in a.questions if q.needs_review),
        "created_at": a.created_at.isoformat() if a.created_at else None,
    }


@router.get("")
def list_assessments(
    status_filter: str = Query(default="published"),
    category: str = Query(default=""),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    q = db.query(Assessment)
    role_slug = current_user.role.slug if current_user.role else "statistical_officer"
    if status_filter == "all" and role_slug in {"training_admin", "super_admin", "department_admin"}:
        pass
    elif status_filter == "my_generated":
        q = q.filter(Assessment.created_by_id == current_user.id)
    else:
        q = q.filter(Assessment.status == status_filter)

    if category:
        q = q.filter(Assessment.category == category)

    items = q.order_by(Assessment.created_at.desc()).all()
    return {"assessments": [_serialize_assessment_summary(a) for a in items]}


@router.post("", status_code=201)
def create_assessment(
    payload: AssessmentCreateRequest,
    current_user: User = Depends(require_roles(["training_admin", "super_admin"])),
    db: Session = Depends(get_db),
):
    assessment = Assessment(
        title=payload.title,
        description=payload.description,
        category=payload.category,
        difficulty=payload.difficulty,
        duration_minutes=payload.duration_minutes,
        is_timed=payload.is_timed,
        negative_marking=payload.negative_marking,
        negative_mark_value=payload.negative_mark_value,
        randomize_questions=payload.randomize_questions,
        status="published",
        is_ai_generated=False,
        created_by_id=current_user.id,
    )
    db.add(assessment)
    db.flush()

    for q in payload.questions:
        db.add(
            AssessmentQuestion(
                assessment_id=assessment.id,
                question_type=q.question_type,
                prompt=q.prompt,
                options=q.options,
                correct_answer=q.correct_answer,
                explanation=q.explanation,
                hint=q.hint,
                difficulty=q.difficulty,
                topic=q.topic,
                competency_id=q.competency_id,
                marks=q.marks,
                source_reference=q.source_reference,
                needs_review=q.needs_review,
                review_flag_reason=q.review_flag_reason,
            )
        )
    db.commit()
    db.refresh(assessment)
    log_audit_event(db, current_user.id, "ASSESSMENT_CREATED", "assessment", str(assessment.id))
    return _serialize_assessment_summary(assessment)


@router.get("/attempts/history")
def assessment_history(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    attempts = (
        db.query(AssessmentAttempt)
        .filter(AssessmentAttempt.user_id == current_user.id)
        .order_by(AssessmentAttempt.submitted_at.desc())
        .all()
    )
    return {
        "attempts": [
            {
                "id": att.id,
                "assessment_id": att.assessment_id,
                "assessment_title": att.assessment.title if att.assessment else "",
                "category": att.assessment.category if att.assessment else "",
                "score_percent": att.score_percent,
                "obtained_marks": att.obtained_marks,
                "total_marks": att.total_marks,
                "competency_scores": att.competency_scores,
                "is_re_evaluation": att.is_re_evaluation,
                "is_sample_seed": att.is_sample_seed,
                "submitted_at": att.submitted_at.isoformat() if att.submitted_at else None,
            }
            for att in attempts
        ]
    }


@router.get("/{assessment_id}")
def get_assessment_detail(
    assessment_id: int,
    include_answers: bool = False,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    assessment = db.query(Assessment).filter(Assessment.id == assessment_id).first()
    if not assessment:
        raise HTTPException(status_code=404, detail="Assessment not found.")

    role_slug = current_user.role.slug if current_user.role else ""
    can_view_answers = (
        include_answers
        and (
            assessment.created_by_id == current_user.id
            or role_slug in {"training_admin", "super_admin"}
        )
    )

    questions = list(assessment.questions)
    if assessment.randomize_questions and not can_view_answers:
        random.shuffle(questions)

    return {
        **_serialize_assessment_summary(assessment),
        "questions": [
            {
                "id": q.id,
                "question_type": q.question_type,
                "prompt": q.prompt,
                "options": q.options,
                "hint": q.hint,
                "difficulty": q.difficulty,
                "topic": q.topic,
                "competency_id": q.competency_id,
                "marks": q.marks,
                "source_reference": q.source_reference,
                "needs_review": q.needs_review,
                "review_flag_reason": q.review_flag_reason,
                **({"correct_answer": q.correct_answer, "explanation": q.explanation} if can_view_answers else {}),
            }
            for q in questions
        ],
    }


@router.put("/{assessment_id}/review")
def review_and_publish_assessment(
    assessment_id: int,
    payload: AssessmentReviewUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    assessment = db.query(Assessment).filter(Assessment.id == assessment_id).first()
    if not assessment:
        raise HTTPException(status_code=404, detail="Assessment not found.")

    role_slug = current_user.role.slug if current_user.role else ""
    if assessment.created_by_id != current_user.id and role_slug not in {"training_admin", "super_admin"}:
        raise HTTPException(status_code=403, detail="Not authorized to review or edit this assessment.")

    if payload.title:
        assessment.title = payload.title

    if payload.questions is not None:
        q_map = {q.id: q for q in assessment.questions}
        for item in payload.questions:
            qid = item.get("id")
            if qid and qid in q_map:
                q_obj = q_map[qid]
                for attr in ["prompt", "options", "correct_answer", "explanation", "hint", "difficulty", "topic", "needs_review", "review_flag_reason"]:
                    if attr in item:
                        setattr(q_obj, attr, item[attr])

    if payload.status in {"draft", "pending_review", "published"}:
        if payload.status == "published":
            assessment.reviewed_by_id = current_user.id
            assessment.reviewed_at = datetime.now(timezone.utc)
        assessment.status = payload.status

    db.commit()
    db.refresh(assessment)
    log_audit_event(
        db, current_user.id, "ASSESSMENT_REVIEWED", "assessment", str(assessment.id),
        {"status": assessment.status},
    )
    return _serialize_assessment_summary(assessment)


def _evaluate_answer(question: AssessmentQuestion, selected: Any) -> bool:
    correct = question.correct_answer
    if question.question_type == "multi_select":
        if not isinstance(selected, list) or not isinstance(correct, list):
            return False
        return {str(x).strip().lower() for x in selected} == {str(x).strip().lower() for x in correct}
    if question.question_type == "short_answer":
        if not selected:
            return False
        sel_words = {w for w in str(selected).lower().split() if len(w) > 3}
        cor_words = {w for w in str(correct).lower().split() if len(w) > 3}
        if not cor_words:
            return str(selected).strip().lower() == str(correct).strip().lower()
        overlap = len(sel_words & cor_words) / max(1, min(len(cor_words), 5))
        return overlap >= 0.35
    return str(selected).strip().lower() == str(correct).strip().lower()


@router.post("/{assessment_id}/submit")
def submit_assessment(
    assessment_id: int,
    payload: AssessmentSubmitRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    assessment = db.query(Assessment).filter(Assessment.id == assessment_id).first()
    if not assessment:
        raise HTTPException(status_code=404, detail="Assessment not found.")
    if assessment.status != "published":
        raise HTTPException(
            status_code=400,
            detail="This assessment must be reviewed and published before taking.",
        )

    q_map = {q.id: q for q in assessment.questions}
    ans_map = {a.question_id: a.selected_answer for a in payload.answers}

    total_marks = sum(q.marks for q in assessment.questions) or 1.0
    obtained_marks = 0.0
    comp_totals: Dict[str, List[float]] = {}
    answer_rows: List[AssessmentAnswer] = []
    detailed_feedback: List[dict] = []

    category_comp = db.query(Competency).filter(Competency.category == assessment.category).first()

    for q in assessment.questions:
        selected = ans_map.get(q.id)
        answered = selected is not None and selected != "" and selected != []
        is_correct = _evaluate_answer(q, selected) if answered else False

        if is_correct:
            marks_awarded = q.marks
        elif answered and assessment.negative_marking:
            marks_awarded = -abs(assessment.negative_mark_value)
        else:
            marks_awarded = 0.0

        obtained_marks += marks_awarded
        comp_name = q.competency.name if q.competency else (category_comp.name if category_comp else assessment.category)
        comp_totals.setdefault(comp_name, [0.0, 0.0])
        comp_totals[comp_name][0] += max(0.0, marks_awarded)
        comp_totals[comp_name][1] += q.marks

        answer_rows.append(
            AssessmentAnswer(
                question_id=q.id,
                selected_answer=selected,
                is_correct=is_correct,
                marks_awarded=marks_awarded,
            )
        )
        detailed_feedback.append(
            {
                "question_id": q.id,
                "prompt": q.prompt,
                "selected_answer": selected,
                "correct_answer": q.correct_answer,
                "is_correct": is_correct,
                "marks_awarded": marks_awarded,
                "explanation": q.explanation,
                "source_reference": q.source_reference,
            }
        )

    obtained_marks = max(0.0, round(obtained_marks, 2))
    score_percent = round((obtained_marks / total_marks) * 100.0, 1)
    comp_scores = {
        k: round((v[0] / v[1]) * 100.0, 1) if v[1] > 0 else score_percent
        for k, v in comp_totals.items()
    }
    if assessment.category in {
        "Statistical Competencies",
        "Technical Competencies",
        "Digital Governance",
        "Behavioural & Managerial Competencies",
    } and assessment.category not in comp_scores:
        comp_scores[assessment.category] = score_percent

    attempt = AssessmentAttempt(
        user_id=current_user.id,
        assessment_id=assessment.id,
        is_re_evaluation=payload.is_re_evaluation,
        score_percent=score_percent,
        total_marks=total_marks,
        obtained_marks=obtained_marks,
        competency_scores=comp_scores,
        is_sample_seed=False,
    )
    db.add(attempt)
    db.flush()
    for row in answer_rows:
        row.attempt_id = attempt.id
        db.add(row)
    db.commit()
    db.refresh(attempt)

    re_eval_deltas = apply_assessment_scores_to_gaps(db, current_user, comp_scores)
    log_audit_event(
        db, current_user.id, "ASSESSMENT_SUBMITTED", "assessment_attempt", str(attempt.id),
        {"assessment_id": assessment.id, "score_percent": score_percent},
    )

    return {
        "attempt_id": attempt.id,
        "assessment_id": assessment.id,
        "assessment_title": assessment.title,
        "score_percent": score_percent,
        "obtained_marks": obtained_marks,
        "total_marks": total_marks,
        "competency_scores": comp_scores,
        "re_evaluation_comparison": re_eval_deltas,
        "detailed_feedback": detailed_feedback,
    }

