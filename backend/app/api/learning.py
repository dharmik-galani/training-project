import secrets
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.ai.recommendation_service import generate_adaptive_pathway, recommend_courses_for_user
from app.core.database import get_db
from app.core.security import get_current_user, log_audit_event, require_roles
from app.models.models import (
    Certificate,
    Course,
    CourseEnrollment,
    LearningPathway,
    Notification,
    User,
)
from app.schemas.schemas import (
    CourseCreateRequest,
    EnrollmentCreateRequest,
    EnrollmentProgressUpdate,
)

router = APIRouter(tags=["Learning & Recommendations"])


@router.get("/api/courses")
def list_courses(
    difficulty: str = Query(default=""),
    category: str = Query(default=""),
    provider: str = Query(default=""),
    search: str = Query(default=""),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    q = db.query(Course)
    if difficulty:
        q = q.filter(Course.difficulty == difficulty)
    if category:
        q = q.filter(Course.skill_category == category)
    if provider:
        q = q.filter(Course.provider == provider)
    if search:
        like_term = f"%{search.strip()}%"
        q = q.filter(Course.title.ilike(like_term) | Course.description.ilike(like_term))

    courses = q.all()
    enrollments = {
        e.course_id: e
        for e in db.query(CourseEnrollment).filter(CourseEnrollment.user_id == current_user.id).all()
    }
    return {
        "courses": [
            {
                "id": c.id,
                "code": c.code,
                "title": c.title,
                "provider": c.provider,
                "description": c.description,
                "skill_category": c.skill_category,
                "competency_id": c.competency_id,
                "difficulty": c.difficulty,
                "duration_hours": c.duration_hours,
                "weeks": c.weeks,
                "rating": c.rating,
                "learning_objectives": c.learning_objectives or [],
                "modules": c.modules or [],
                "external_url": c.external_url,
                "is_mock_catalog": c.is_mock_catalog,
                "enrollment_status": enrollments[c.id].status if c.id in enrollments else "not_started",
                "progress_percent": enrollments[c.id].progress_percent if c.id in enrollments else 0.0,
                "current_module": enrollments[c.id].current_module if c.id in enrollments else "",
            }
            for c in courses
        ]
    }


@router.post("/api/courses", status_code=201)
def create_course(
    payload: CourseCreateRequest,
    current_user: User = Depends(require_roles(["training_admin", "super_admin"])),
    db: Session = Depends(get_db),
):
    existing = db.query(Course).filter(Course.code == payload.code).first()
    if existing:
        raise HTTPException(status_code=400, detail="Course code already exists.")
    course = Course(
        code=payload.code,
        title=payload.title,
        provider=payload.provider,
        description=payload.description,
        skill_category=payload.skill_category,
        competency_id=payload.competency_id,
        difficulty=payload.difficulty,
        duration_hours=payload.duration_hours,
        weeks=payload.weeks,
        external_url=payload.external_url,
        learning_objectives=payload.learning_objectives,
        modules=payload.modules or ["Module 1: Overview", "Module 2: Applied Practice"],
        is_mock_catalog=(payload.provider != "Internal"),
    )
    db.add(course)
    db.commit()
    db.refresh(course)
    log_audit_event(db, current_user.id, "COURSE_CREATED", "course", str(course.id))
    return {"id": course.id, "code": course.code, "title": course.title}


@router.get("/api/courses/{course_id}")
def get_course_detail(
    course_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    c = db.query(Course).filter(Course.id == course_id).first()
    if not c:
        raise HTTPException(status_code=404, detail="Course not found.")
    enrollment = (
        db.query(CourseEnrollment)
        .filter(CourseEnrollment.user_id == current_user.id, CourseEnrollment.course_id == c.id)
        .first()
    )
    return {
        "id": c.id,
        "code": c.code,
        "title": c.title,
        "provider": c.provider,
        "description": c.description,
        "skill_category": c.skill_category,
        "competency_id": c.competency_id,
        "difficulty": c.difficulty,
        "duration_hours": c.duration_hours,
        "weeks": c.weeks,
        "rating": c.rating,
        "learning_objectives": c.learning_objectives or [],
        "modules": c.modules or [],
        "external_url": c.external_url,
        "is_mock_catalog": c.is_mock_catalog,
        "enrollment": {
            "status": enrollment.status,
            "progress_percent": enrollment.progress_percent,
            "current_module": enrollment.current_module,
            "is_in_plan": enrollment.is_in_plan,
        }
        if enrollment
        else None,
    }


@router.get("/api/recommendations")
def get_recommendations(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    recs = recommend_courses_for_user(db, current_user, limit=10)
    pathway = (
        db.query(LearningPathway)
        .filter(LearningPathway.user_id == current_user.id)
        .order_by(LearningPathway.created_at.desc())
        .first()
    )
    return {
        "recommendations": recs,
        "pathway": {
            "id": pathway.id,
            "title": pathway.title,
            "summary": pathway.summary,
            "weeks_plan": pathway.weeks_plan,
        }
        if pathway
        else None,
        "catalog_notice": (
            "iGOT Karmayogi, NSSTA, and TPAC course entries include verified portal links alongside demonstration catalog metadata."
        ),
    }


@router.post("/api/recommendations/generate")
def regenerate_pathway(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    pathway = generate_adaptive_pathway(db, current_user)
    recs = recommend_courses_for_user(db, current_user, limit=10)
    return {
        "recommendations": recs,
        "pathway": {
            "id": pathway.id,
            "title": pathway.title,
            "summary": pathway.summary,
            "weeks_plan": pathway.weeks_plan,
        },
    }


@router.get("/api/learning-pathways")
def list_learning_pathways(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    pathways = (
        db.query(LearningPathway)
        .filter(LearningPathway.user_id == current_user.id)
        .order_by(LearningPathway.created_at.desc())
        .all()
    )
    return {
        "pathways": [
            {
                "id": p.id,
                "title": p.title,
                "summary": p.summary,
                "weeks_plan": p.weeks_plan,
                "created_at": p.created_at.isoformat() if p.created_at else None,
            }
            for p in pathways
        ]
    }


@router.get("/api/enrollments")
def list_enrollments(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    enrollments = (
        db.query(CourseEnrollment)
        .filter(CourseEnrollment.user_id == current_user.id)
        .all()
    )
    return {
        "enrollments": [
            {
                "id": e.id,
                "course_id": e.course_id,
                "course_code": e.course.code if e.course else "",
                "title": e.course.title if e.course else "",
                "provider": e.course.provider if e.course else "",
                "skill_category": e.course.skill_category if e.course else "",
                "difficulty": e.course.difficulty if e.course else "",
                "duration_hours": e.course.duration_hours if e.course else 0,
                "status": e.status,
                "progress_percent": e.progress_percent,
                "current_module": e.current_module,
                "is_in_plan": e.is_in_plan,
                "due_date_label": e.due_date_label,
                "modules": e.course.modules if e.course else [],
                "external_url": e.course.external_url if e.course else "",
            }
            for e in enrollments
        ]
    }


@router.post("/api/enrollments")
def enroll_or_save_course(
    payload: EnrollmentCreateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    course = db.query(Course).filter(Course.id == payload.course_id).first()
    if not course:
        raise HTTPException(status_code=404, detail="Course not found.")

    enrollment = (
        db.query(CourseEnrollment)
        .filter(CourseEnrollment.user_id == current_user.id, CourseEnrollment.course_id == course.id)
        .first()
    )
    if not enrollment:
        enrollment = CourseEnrollment(
            user_id=current_user.id,
            course_id=course.id,
            status=payload.status,
            is_in_plan=payload.is_in_plan,
            current_module=(course.modules[0] if course.modules else "Module 1"),
            due_date_label="In 2 Weeks",
        )
        db.add(enrollment)
    else:
        enrollment.status = payload.status
        enrollment.is_in_plan = payload.is_in_plan

    db.commit()
    db.refresh(enrollment)
    return {"id": enrollment.id, "course_id": course.id, "status": enrollment.status}


@router.put("/api/enrollments/{course_id}")
def update_enrollment_progress(
    course_id: int,
    payload: EnrollmentProgressUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    enrollment = (
        db.query(CourseEnrollment)
        .filter(CourseEnrollment.user_id == current_user.id, CourseEnrollment.course_id == course_id)
        .first()
    )
    if not enrollment:
        raise HTTPException(status_code=404, detail="Enrollment not found.")

    enrollment.progress_percent = payload.progress_percent
    if payload.current_module is not None:
        enrollment.current_module = payload.current_module
    if payload.progress_percent >= 100.0 or payload.status == "completed":
        enrollment.status = "completed"
        enrollment.progress_percent = 100.0
        enrollment.completed_at = datetime.now(timezone.utc)
        if current_user.profile:
            current_user.profile.learning_hours = (current_user.profile.learning_hours or 0.0) + (
                enrollment.course.duration_hours if enrollment.course else 4.0
            )
        # Issue demo completion certificate if not already issued
        existing_cert = (
            db.query(Certificate)
            .filter(Certificate.user_id == current_user.id, Certificate.course_id == course_id)
            .first()
        )
        if not existing_cert and enrollment.course:
            db.add(
                Certificate(
                    user_id=current_user.id,
                    course_id=course_id,
                    title=enrollment.course.title,
                    issuer=f"{enrollment.course.provider} / ALGOX (Demo Certificate)",
                    certificate_code=f"ALGOX-{secrets.token_hex(4).upper()}",
                )
            )
    elif payload.status:
        enrollment.status = payload.status
    else:
        enrollment.status = "in_progress"

    db.commit()
    db.refresh(enrollment)
    return {
        "course_id": course_id,
        "status": enrollment.status,
        "progress_percent": enrollment.progress_percent,
        "current_module": enrollment.current_module,
    }


@router.get("/api/certificates")
def list_certificates(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    certs = db.query(Certificate).filter(Certificate.user_id == current_user.id).all()
    return {
        "certificates": [
            {
                "id": c.id,
                "title": c.title,
                "issuer": c.issuer,
                "certificate_code": c.certificate_code,
                "issued_at": c.issued_at.isoformat() if c.issued_at else None,
            }
            for c in certs
        ]
    }


@router.get("/api/notifications")
def list_notifications(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    items = (
        db.query(Notification)
        .filter(Notification.user_id == current_user.id)
        .order_by(Notification.created_at.desc())
        .all()
    )
    return {
        "notifications": [
            {
                "id": n.id,
                "title": n.title,
                "message": n.message,
                "type": n.type,
                "is_read": n.is_read,
                "link": n.link,
                "created_at": n.created_at.isoformat() if n.created_at else None,
            }
            for n in items
        ]
    }


@router.put("/api/notifications/{notif_id}/read")
def mark_notification_read(
    notif_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    n = (
        db.query(Notification)
        .filter(Notification.id == notif_id, Notification.user_id == current_user.id)
        .first()
    )
    if n:
        n.is_read = True
        db.commit()
    return {"ok": True}

