from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.ai.prediction_service import predict_future_skills_for_user
from app.ai.recommendation_service import recommend_courses_for_user
from app.ai.skill_gap_service import recalculate_user_skill_gaps
from app.core.database import get_db
from app.core.security import get_current_user, log_audit_event
from app.models.models import (
    Assessment,
    AssessmentAttempt,
    Certificate,
    CourseEnrollment,
    Notification,
    ProfessionalProfile,
    SkillGapRecord,
    User,
)
from app.schemas.schemas import ProfileUpdateRequest

router = APIRouter(tags=["Profile & Dashboard"])


def compute_profile_completion(user: User, profile: ProfessionalProfile) -> int:
    checks = [
        bool(user.full_name),
        bool(user.department_id),
        bool(user.designation_id),
        bool(profile.employee_id),
        bool(profile.organization),
        profile.experience_years is not None and profile.experience_years > 0,
        bool(profile.educational_background),
        bool(profile.technical_skills),
        bool(profile.previous_training or profile.completed_courses_text),
        bool(profile.areas_of_interest),
    ]
    return int(round((sum(1 for c in checks if c) / len(checks)) * 100))


def serialize_profile(user: User, profile: ProfessionalProfile) -> dict:
    return {
        "user_id": user.id,
        "email": user.email,
        "full_name": user.full_name,
        "role": user.role.slug if user.role else "",
        "role_name": user.role.name if user.role else "",
        "department_id": user.department_id,
        "department_name": user.department.name if user.department else None,
        "designation_id": user.designation_id,
        "designation_title": user.designation.title if user.designation else None,
        "employee_id": profile.employee_id,
        "organization": profile.organization,
        "experience_years": profile.experience_years,
        "educational_background": profile.educational_background,
        "technical_skills": profile.technical_skills or [],
        "previous_training": profile.previous_training or [],
        "completed_courses_text": profile.completed_courses_text or [],
        "certifications": profile.certifications or [],
        "areas_of_interest": profile.areas_of_interest or [],
        "learning_preferences": profile.learning_preferences or {},
        "learning_streak_days": profile.learning_streak_days,
        "learning_hours": profile.learning_hours,
        "completion_percent": compute_profile_completion(user, profile),
        "is_demo_account": user.is_demo_account,
    }


@router.get("/api/profile")
def get_profile(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    profile = current_user.profile
    if not profile:
        profile = ProfessionalProfile(user_id=current_user.id)
        db.add(profile)
        db.commit()
        db.refresh(profile)
    return serialize_profile(current_user, profile)


@router.put("/api/profile")
def update_profile(
    payload: ProfileUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    profile = current_user.profile
    if not profile:
        profile = ProfessionalProfile(user_id=current_user.id)
        db.add(profile)
        db.flush()

    designation_changed = False
    if payload.full_name is not None:
        current_user.full_name = payload.full_name.strip()
    if payload.department_id is not None:
        current_user.department_id = payload.department_id
    if payload.designation_id is not None and payload.designation_id != current_user.designation_id:
        current_user.designation_id = payload.designation_id
        designation_changed = True

    for field in [
        "employee_id",
        "organization",
        "experience_years",
        "educational_background",
        "technical_skills",
        "previous_training",
        "completed_courses_text",
        "certifications",
        "areas_of_interest",
        "learning_preferences",
    ]:
        val = getattr(payload, field)
        if val is not None:
            setattr(profile, field, val)

    db.commit()
    db.refresh(current_user)
    db.refresh(profile)

    if designation_changed:
        recalculate_user_skill_gaps(db, current_user)

    log_audit_event(db, current_user.id, "PROFILE_UPDATED", "profile", str(profile.id))
    return serialize_profile(current_user, profile)


@router.get("/api/dashboard/overview")
def dashboard_overview(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    recalculate_user_skill_gaps(db, current_user)
    profile = current_user.profile or ProfessionalProfile(user_id=current_user.id)
    gaps = (
        db.query(SkillGapRecord)
        .filter(SkillGapRecord.user_id == current_user.id)
        .all()
    )

    assessed_scores = [g.current_score for g in gaps if g.current_score is not None]
    overall_competency = round(sum(assessed_scores) / len(assessed_scores), 1) if assessed_scores else None
    has_sample_data = any(g.data_sufficiency == "sample_seeded" for g in gaps)
    has_actual_assessments = any(g.data_sufficiency == "assessed" for g in gaps)

    enrollments = (
        db.query(CourseEnrollment)
        .filter(CourseEnrollment.user_id == current_user.id)
        .all()
    )
    completed_courses = [e for e in enrollments if e.status == "completed"]
    ongoing_courses = [e for e in enrollments if e.status == "in_progress"]
    attempts = (
        db.query(AssessmentAttempt)
        .filter(AssessmentAttempt.user_id == current_user.id)
        .order_by(AssessmentAttempt.submitted_at.desc())
        .all()
    )
    avg_assessment = (
        round(sum(a.score_percent for a in attempts) / len(attempts), 1) if attempts else None
    )

    recs = recommend_courses_for_user(db, current_user, limit=4)
    predictions = predict_future_skills_for_user(db, current_user)["predictions"][:3]
    notifications = (
        db.query(Notification)
        .filter(Notification.user_id == current_user.id)
        .order_by(Notification.created_at.desc())
        .limit(5)
        .all()
    )
    upcoming_assessments = (
        db.query(Assessment)
        .filter(Assessment.status == "published")
        .limit(4)
        .all()
    )
    certs_count = db.query(Certificate).filter(Certificate.user_id == current_user.id).count()

    return {
        "officer": {
            "id": current_user.id,
            "full_name": current_user.full_name,
            "designation": current_user.designation.title if current_user.designation else "Statistical Officer",
            "department": current_user.department.name if current_user.department else "Statistical Division",
            "experience_years": profile.experience_years or 0.0,
            "role": current_user.role.slug if current_user.role else "statistical_officer",
            "is_demo_account": current_user.is_demo_account,
        },
        "metrics": {
            "overall_competency_score": overall_competency,
            "courses_completed": len(completed_courses),
            "courses_in_plan": len(enrollments) or 4,
            "learning_hours": profile.learning_hours or 0.0,
            "weekly_target_hours": (profile.learning_preferences or {}).get("weekly_hours", 12),
            "assessment_performance": avg_assessment,
            "learning_streak_days": profile.learning_streak_days or 0,
            "certificates_earned": certs_count,
            "has_sample_data": has_sample_data,
            "has_actual_assessments": has_actual_assessments,
        },
        "skill_gaps": [
            {
                "id": g.id,
                "competency_id": g.competency_id,
                "competency_name": g.competency.name if g.competency else "",
                "category": g.competency.category if g.competency else "",
                "current_score": g.current_score,
                "required_score": g.required_score,
                "gap_score": g.gap_score,
                "priority": g.priority,
                "data_sufficiency": g.data_sufficiency,
            }
            for g in sorted(gaps, key=lambda x: -(x.gap_score if x.gap_score is not None else -1))
        ],
        "recommended_courses": recs,
        "ongoing_courses": [
            {
                "enrollment_id": e.id,
                "course_id": e.course_id,
                "title": e.course.title if e.course else "",
                "provider": e.course.provider if e.course else "",
                "current_module": e.current_module,
                "progress_percent": e.progress_percent,
                "due_date_label": e.due_date_label,
            }
            for e in ongoing_courses
        ],
        "upcoming_assessments": [
            {
                "id": a.id,
                "title": a.title,
                "category": a.category,
                "difficulty": a.difficulty,
                "duration_minutes": a.duration_minutes,
                "question_count": len(a.questions),
            }
            for a in upcoming_assessments
        ],
        "recent_attempts": [
            {
                "id": att.id,
                "assessment_id": att.assessment_id,
                "assessment_title": att.assessment.title if att.assessment else "",
                "score_percent": att.score_percent,
                "is_re_evaluation": att.is_re_evaluation,
                "is_sample_seed": att.is_sample_seed,
                "submitted_at": att.submitted_at.isoformat() if att.submitted_at else None,
            }
            for att in attempts[:5]
        ],
        "future_predictions_preview": predictions,
        "notifications": [
            {
                "id": n.id,
                "title": n.title,
                "message": n.message,
                "type": n.type,
                "is_read": n.is_read,
                "link": n.link,
            }
            for n in notifications
        ],
    }

