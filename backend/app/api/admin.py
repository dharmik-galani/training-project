import csv
import io
from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import log_audit_event, require_roles
from app.models.models import (
    AIMessage,
    Assessment,
    AssessmentAttempt,
    AuditLog,
    Course,
    CourseEnrollment,
    Department,
    Designation,
    Role,
    SkillGapRecord,
    SystemIntegrationConfig,
    UploadedDocument,
    User,
)
from app.schemas.schemas import IntegrationUpdateRequest, UserAdminUpdateRequest

router = APIRouter(prefix="/api/admin", tags=["Administration & Governance"])


@router.get("/analytics")
def admin_analytics(
    department_id: int = Query(default=0),
    designation_id: int = Query(default=0),
    current_user: User = Depends(require_roles(["department_admin", "training_admin", "super_admin"])),
    db: Session = Depends(get_db),
):
    role_slug = current_user.role.slug if current_user.role else ""
    user_q = db.query(User)
    if role_slug == "department_admin" and current_user.department_id:
        user_q = user_q.filter(User.department_id == current_user.department_id)
    elif department_id:
        user_q = user_q.filter(User.department_id == department_id)

    if designation_id:
        user_q = user_q.filter(User.designation_id == designation_id)

    users = user_q.all()
    user_ids = [u.id for u in users]

    gaps = db.query(SkillGapRecord).filter(SkillGapRecord.user_id.in_(user_ids)).all() if user_ids else []
    assessed_scores = [g.current_score for g in gaps if g.current_score is not None]
    avg_competency = round(sum(assessed_scores) / len(assessed_scores), 1) if assessed_scores else 0.0

    enrollments = db.query(CourseEnrollment).filter(CourseEnrollment.user_id.in_(user_ids)).all() if user_ids else []
    completed_enr = sum(1 for e in enrollments if e.status == "completed")
    completion_rate = round((completed_enr / len(enrollments)) * 100, 1) if enrollments else 0.0

    attempts = db.query(AssessmentAttempt).filter(AssessmentAttempt.user_id.in_(user_ids)).all() if user_ids else []
    avg_assess_score = round(sum(a.score_percent for a in attempts) / len(attempts), 1) if attempts else 0.0

    # Department breakdown
    dept_map = {}
    for u in users:
        dname = u.department.code if u.department else "UNASSIGNED"
        dept_map.setdefault(dname, {"department": dname, "officers": 0, "scores": [], "gaps": []})
        dept_map[dname]["officers"] += 1

    user_dept = {u.id: (u.department.code if u.department else "UNASSIGNED") for u in users}
    for g in gaps:
        dcode = user_dept.get(g.user_id, "UNASSIGNED")
        if dcode in dept_map and g.current_score is not None:
            dept_map[dcode]["scores"].append(g.current_score)
        if dcode in dept_map and g.gap_score is not None:
            dept_map[dcode]["gaps"].append(g.gap_score)

    department_overview = [
        {
            "department": d["department"],
            "officers": d["officers"],
            "avg_competency": round(sum(d["scores"]) / len(d["scores"]), 1) if d["scores"] else 0.0,
            "avg_gap": round(sum(d["gaps"]) / len(d["gaps"]), 1) if d["gaps"] else 0.0,
        }
        for d in dept_map.values()
    ]

    # Major skill gaps aggregation
    comp_gaps = {}
    for g in gaps:
        if g.competency and g.gap_score is not None:
            cname = g.competency.name
            comp_gaps.setdefault(cname, [])
            comp_gaps[cname].append(g.gap_score)

    major_gaps = sorted(
        [
            {"competency": k, "avg_gap": round(sum(v) / len(v), 1), "affected_officers": len(v)}
            for k, v in comp_gaps.items()
        ],
        key=lambda x: -x["avg_gap"],
    )

    return {
        "summary": {
            "total_registered_officers": len(users),
            "average_competency_score": avg_competency,
            "training_enrollments": len(enrollments),
            "course_completion_rate": completion_rate,
            "average_assessment_score": avg_assess_score,
            "total_assessments_published": db.query(Assessment).filter(Assessment.status == "published").count(),
            "pending_review_assessments": db.query(Assessment).filter(Assessment.status == "pending_review").count(),
            "total_courses": db.query(Course).count(),
        },
        "department_overview": department_overview,
        "major_skill_gaps": major_gaps,
        "departments": [{"id": d.id, "code": d.code, "name": d.name} for d in db.query(Department).all()],
        "designations": [{"id": d.id, "code": d.code, "title": d.title} for d in db.query(Designation).all()],
    }


@router.get("/users")
def admin_list_users(
    search: str = Query(default=""),
    department_id: int = Query(default=0),
    current_user: User = Depends(require_roles(["department_admin", "training_admin", "super_admin"])),
    db: Session = Depends(get_db),
):
    role_slug = current_user.role.slug if current_user.role else ""
    q = db.query(User)
    if role_slug == "department_admin" and current_user.department_id:
        q = q.filter(User.department_id == current_user.department_id)
    elif department_id:
        q = q.filter(User.department_id == department_id)

    if search:
        term = f"%{search.strip()}%"
        q = q.filter(User.full_name.ilike(term) | User.email.ilike(term))

    users = q.order_by(User.id.asc()).all()
    return {
        "users": [
            {
                "id": u.id,
                "email": u.email,
                "full_name": u.full_name,
                "role": u.role.slug if u.role else "",
                "role_name": u.role.name if u.role else "",
                "department_id": u.department_id,
                "department_code": u.department.code if u.department else "",
                "designation_id": u.designation_id,
                "designation_title": u.designation.title if u.designation else "",
                "is_active": u.is_active,
                "is_demo_account": u.is_demo_account,
                "learning_hours": u.profile.learning_hours if u.profile else 0.0,
            }
            for u in users
        ]
    }


@router.put("/users/{user_id}")
def admin_update_user(
    user_id: int,
    payload: UserAdminUpdateRequest,
    current_user: User = Depends(require_roles(["super_admin"])),
    db: Session = Depends(get_db),
):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found.")

    if payload.role_slug:
        role = db.query(Role).filter(Role.slug == payload.role_slug).first()
        if not role:
            raise HTTPException(status_code=400, detail="Invalid role slug.")
        user.role_id = role.id
    if payload.department_id is not None:
        user.department_id = payload.department_id
    if payload.designation_id is not None:
        user.designation_id = payload.designation_id
    if payload.is_active is not None:
        user.is_active = payload.is_active

    db.commit()
    log_audit_event(db, current_user.id, "ADMIN_USER_UPDATED", "user", str(user.id), payload.model_dump())
    return {"message": "User updated successfully."}


@router.get("/reports/csv")
def export_workforce_csv(
    current_user: User = Depends(require_roles(["department_admin", "training_admin", "super_admin"])),
    db: Session = Depends(get_db),
):
    role_slug = current_user.role.slug if current_user.role else ""
    q = db.query(User)
    if role_slug == "department_admin" and current_user.department_id:
        q = q.filter(User.department_id == current_user.department_id)
    users = q.all()

    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow(["Officer Name", "Email", "Role", "Department", "Designation", "Avg Competency %", "Avg Skill Gap %", "Learning Hours"])
    for u in users:
        gaps = db.query(SkillGapRecord).filter(SkillGapRecord.user_id == u.id).all()
        scores = [g.current_score for g in gaps if g.current_score is not None]
        gap_vals = [g.gap_score for g in gaps if g.gap_score is not None]
        writer.writerow([
            u.full_name,
            u.email,
            u.role.name if u.role else "",
            u.department.code if u.department else "",
            u.designation.title if u.designation else "",
            round(sum(scores) / len(scores), 1) if scores else "Unassessed",
            round(sum(gap_vals) / len(gap_vals), 1) if gap_vals else "Unassessed",
            u.profile.learning_hours if u.profile else 0.0,
        ])

    buf.seek(0)
    log_audit_event(db, current_user.id, "WORKFORCE_CSV_EXPORTED", "report", "workforce_csv")
    return StreamingResponse(
        iter([buf.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=algox_workforce_skill_report.csv"},
    )


@router.get("/audit-logs")
def get_audit_logs(
    limit: int = Query(default=50, le=200),
    current_user: User = Depends(require_roles(["super_admin"])),
    db: Session = Depends(get_db),
):
    logs = db.query(AuditLog).order_by(AuditLog.created_at.desc()).limit(limit).all()
    return {
        "logs": [
            {
                "id": l.id,
                "user_id": l.user_id,
                "action": l.action,
                "resource_type": l.resource_type,
                "resource_id": l.resource_id,
                "details": l.details,
                "ip_address": l.ip_address,
                "created_at": l.created_at.isoformat() if l.created_at else None,
            }
            for l in logs
        ]
    }


@router.get("/integrations")
def list_integrations(
    current_user: User = Depends(require_roles(["super_admin", "training_admin"])),
    db: Session = Depends(get_db),
):
    items = db.query(SystemIntegrationConfig).all()
    feedback_items = db.query(AIMessage).filter(AIMessage.feedback.isnot(None)).all()
    docs = db.query(UploadedDocument).all()
    return {
        "integrations": [
            {
                "key": i.key,
                "name": i.name,
                "mode": i.mode,
                "endpoint_url": i.endpoint_url,
                "is_enabled": i.is_enabled,
                "config_json": i.config_json,
            }
            for i in items
        ],
        "ai_feedback_summary": {
            "total_rated": len(feedback_items),
            "helpful": sum(1 for m in feedback_items if m.feedback == "up"),
            "needs_improvement": sum(1 for m in feedback_items if m.feedback == "down"),
        },
        "content_moderation_count": len(docs),
    }


@router.put("/integrations/{key}")
def update_integration(
    key: str,
    payload: IntegrationUpdateRequest,
    current_user: User = Depends(require_roles(["super_admin"])),
    db: Session = Depends(get_db),
):
    cfg = db.query(SystemIntegrationConfig).filter(SystemIntegrationConfig.key == key).first()
    if not cfg:
        raise HTTPException(status_code=404, detail="Integration config not found.")
    cfg.mode = payload.mode
    cfg.endpoint_url = payload.endpoint_url
    cfg.is_enabled = payload.is_enabled
    cfg.config_json = payload.config_json
    db.commit()
    log_audit_event(db, current_user.id, "INTEGRATION_UPDATED", "integration", key, payload.model_dump())
    return {"message": "Integration updated."}


@router.post("/departments", status_code=201)
def create_department(
    code: str,
    name: str,
    description: str = "",
    current_user: User = Depends(require_roles(["super_admin"])),
    db: Session = Depends(get_db),
):
    if db.query(Department).filter(Department.code == code).first():
        raise HTTPException(status_code=400, detail="Department code already exists.")
    dept = Department(code=code.upper(), name=name, description=description)
    db.add(dept)
    db.commit()
    db.refresh(dept)
    log_audit_event(db, current_user.id, "DEPARTMENT_CREATED", "department", str(dept.id))
    return {"id": dept.id, "code": dept.code, "name": dept.name}

