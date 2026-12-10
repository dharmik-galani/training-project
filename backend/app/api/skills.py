from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.ai.skill_gap_service import level_label, recalculate_user_skill_gaps
from app.core.database import get_db
from app.core.security import get_current_user, log_audit_event, require_roles
from app.models.models import (
    Competency,
    Designation,
    RequiredCompetency,
    SkillGapRecord,
    User,
)
from app.schemas.schemas import RequiredCompetencyUpdate

router = APIRouter(prefix="/api/skills", tags=["Skill Intelligence & Gap Engine"])


@router.get("")
def list_competencies(db: Session = Depends(get_db)):
    comps = db.query(Competency).all()
    return {
        "competencies": [
            {
                "id": c.id,
                "code": c.code,
                "name": c.name,
                "category": c.category,
                "description": c.description,
                "sub_skills": c.sub_skills or [],
            }
            for c in comps
        ]
    }


@router.get("/gaps")
def get_skill_gaps(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    records = recalculate_user_skill_gaps(db, current_user)
    items = []
    for r in records:
        comp = r.competency
        items.append(
            {
                "id": r.id,
                "competency_id": r.competency_id,
                "competency_code": comp.code if comp else "",
                "competency_name": comp.name if comp else "",
                "category": comp.category if comp else "",
                "sub_skills": comp.sub_skills if comp else [],
                "initial_score": r.initial_score,
                "current_score": r.current_score,
                "current_level_label": level_label(r.current_score),
                "required_score": r.required_score,
                "required_level_label": level_label(r.required_score),
                "gap_score": r.gap_score,
                "improvement_points": (
                    round(r.current_score - r.initial_score, 1)
                    if r.current_score is not None and r.initial_score is not None
                    else 0.0
                ),
                "priority": r.priority,
                "data_sufficiency": r.data_sufficiency,
                "calculation_explanation": r.calculation_explanation,
                "last_assessed_at": r.last_assessed_at.isoformat() if r.last_assessed_at else None,
            }
        )
    items.sort(key=lambda x: -(x["gap_score"] if x["gap_score"] is not None else -1))

    return {
        "designation": current_user.designation.title if current_user.designation else "Statistical Officer",
        "department": current_user.department.name if current_user.department else "Statistical Division",
        "framework_disclaimer": (
            "Required skill thresholds are configurable illustrative defaults until validated against official MoSPI/NSSTA cadre frameworks."
        ),
        "gap_legend": {"High": "> 20%", "Medium": "10% - 20%", "Low": "< 10%"},
        "gaps": items,
    }


@router.post("/re-evaluate")
def trigger_re_evaluation(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    records = recalculate_user_skill_gaps(db, current_user)
    comparisons = []
    for r in records:
        if r.current_score is not None and r.initial_score is not None:
            comparisons.append(
                {
                    "competency_name": r.competency.name if r.competency else "",
                    "initial_score": r.initial_score,
                    "current_score": r.current_score,
                    "required_score": r.required_score,
                    "improvement_points": round(r.current_score - r.initial_score, 1),
                    "remaining_gap": r.gap_score,
                    "data_sufficiency": r.data_sufficiency,
                }
            )
    return {
        "message": "Re-evaluation summary compiled from recorded assessment attempts.",
        "comparisons": comparisons,
    }


@router.get("/framework")
def get_competency_framework(db: Session = Depends(get_db)):
    designations = db.query(Designation).order_by(Designation.level_rank.asc()).all()
    reqs = db.query(RequiredCompetency).all()
    return {
        "is_official_standard": any(r.is_official_standard for r in reqs),
        "notice": "Configurable competency requirements per designation. Toggle official validation only after MoSPI/NSSTA approval.",
        "designations": [{"id": d.id, "code": d.code, "title": d.title, "level_rank": d.level_rank} for d in designations],
        "requirements": [
            {
                "id": r.id,
                "designation_id": r.designation_id,
                "designation_title": r.designation.title if r.designation else "",
                "competency_id": r.competency_id,
                "competency_name": r.competency.name if r.competency else "",
                "category": r.competency.category if r.competency else "",
                "required_level": r.required_level,
                "priority": r.priority,
                "recommended_action": r.recommended_action,
                "is_official_standard": r.is_official_standard,
            }
            for r in reqs
        ],
    }


@router.put("/framework")
def update_competency_requirement(
    payload: RequiredCompetencyUpdate,
    current_user: User = Depends(require_roles(["training_admin", "super_admin", "department_admin"])),
    db: Session = Depends(get_db),
):
    req = (
        db.query(RequiredCompetency)
        .filter(
            RequiredCompetency.designation_id == payload.designation_id,
            RequiredCompetency.competency_id == payload.competency_id,
        )
        .first()
    )
    if not req:
        req = RequiredCompetency(
            designation_id=payload.designation_id,
            competency_id=payload.competency_id,
        )
        db.add(req)

    req.required_level = payload.required_level
    req.priority = payload.priority
    req.recommended_action = payload.recommended_action
    req.is_official_standard = payload.is_official_standard
    db.commit()
    db.refresh(req)

    log_audit_event(
        db, current_user.id, "COMPETENCY_FRAMEWORK_UPDATED", "required_competency", str(req.id),
        {"required_level": req.required_level},
    )
    return {"message": "Competency requirement updated.", "id": req.id}

