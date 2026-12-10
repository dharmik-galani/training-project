"""
Deterministic Skill-Gap Identification & Re-evaluation Engine.
Calculates transparent, explainable gaps from actual assessment outcomes & configurable required competency levels.
Never invents competency scores when sufficient assessment data is unavailable.
"""
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional
from sqlalchemy.orm import Session

from app.models.models import (
    Competency,
    RequiredCompetency,
    SkillGapRecord,
    User,
)


def classify_gap_priority(gap: Optional[float]) -> str:
    if gap is None:
        return "Unassessed"
    if gap > 20.0:
        return "High"
    if gap >= 10.0:
        return "Medium"
    return "Low"


def level_label(score: Optional[float]) -> str:
    if score is None:
        return "Not Assessed"
    if score >= 80.0:
        return "Advanced"
    if score >= 50.0:
        return "Intermediate"
    return "Beginner"


def recalculate_user_skill_gaps(db: Session, user: User) -> List[SkillGapRecord]:
    """
    Ensure every required competency for the user's designation has a SkillGapRecord.
    Preserves existing assessment-derived scores and marks unassessed competencies transparently.
    """
    competencies = db.query(Competency).all()
    req_rows = []
    if user.designation_id:
        req_rows = (
            db.query(RequiredCompetency)
            .filter(RequiredCompetency.designation_id == user.designation_id)
            .all()
        )
    req_by_comp = {r.competency_id: r for r in req_rows}

    existing_records = {
        rec.competency_id: rec
        for rec in db.query(SkillGapRecord).filter(SkillGapRecord.user_id == user.id).all()
    }

    updated: List[SkillGapRecord] = []
    for comp in competencies:
        req = req_by_comp.get(comp.id)
        required_level = float(req.required_level) if req else 75.0
        rec = existing_records.get(comp.id)
        if not rec:
            rec = SkillGapRecord(
                user_id=user.id,
                competency_id=comp.id,
                initial_score=None,
                current_score=None,
                required_score=required_level,
                gap_score=None,
                priority="Unassessed",
                data_sufficiency="unassessed",
                calculation_explanation=(
                    f"Required level is {required_level:.0f}%. No assessment taken yet for {comp.name}; "
                    "complete a diagnostic assessment to compute an evidence-based gap."
                ),
            )
            db.add(rec)
        else:
            rec.required_score = required_level
            if rec.current_score is not None:
                gap = max(0.0, round(required_level - rec.current_score, 1))
                rec.gap_score = gap
                rec.priority = classify_gap_priority(gap)
                source_tag = "actual assessment" if rec.data_sufficiency == "assessed" else "sample baseline"
                rec.calculation_explanation = (
                    f"Gap = Required ({required_level:.0f}%) - Current ({rec.current_score:.0f}%) "
                    f"= {gap:.1f} percentage points ({source_tag})."
                )
            else:
                rec.gap_score = None
                rec.priority = "Unassessed"
        updated.append(rec)

    db.commit()
    return updated


def apply_assessment_scores_to_gaps(
    db: Session,
    user: User,
    competency_scores: Dict[str, float],
) -> List[Dict[str, Any]]:
    """
    Updates SkillGapRecord entries using actual assessment outcomes mapped by competency name.
    Returns re-evaluation comparison deltas for newly evaluated competencies.
    """
    recalculate_user_skill_gaps(db, user)
    comps = {c.name: c for c in db.query(Competency).all()}
    now = datetime.now(timezone.utc)
    comparisons: List[Dict[str, Any]] = []

    for comp_name, score in competency_scores.items():
        comp = comps.get(comp_name)
        if not comp:
            continue
        rec = (
            db.query(SkillGapRecord)
            .filter(SkillGapRecord.user_id == user.id, SkillGapRecord.competency_id == comp.id)
            .first()
        )
        if not rec:
            continue

        prev_score = rec.current_score
        if rec.initial_score is None:
            rec.initial_score = round(score, 1)
        rec.current_score = round(score, 1)
        gap = max(0.0, round(rec.required_score - rec.current_score, 1))
        rec.gap_score = gap
        rec.priority = classify_gap_priority(gap)
        rec.data_sufficiency = "assessed"
        rec.last_assessed_at = now
        rec.calculation_explanation = (
            f"Gap = Required ({rec.required_score:.0f}%) - Assessed Current ({rec.current_score:.1f}%) "
            f"= {gap:.1f} percentage points."
        )

        improvement = round(rec.current_score - (rec.initial_score or rec.current_score), 1)
        comparisons.append(
            {
                "competency_id": comp.id,
                "competency_name": comp.name,
                "initial_score": rec.initial_score,
                "previous_score": prev_score,
                "current_score": rec.current_score,
                "required_score": rec.required_score,
                "remaining_gap": gap,
                "improvement_points": improvement,
                "newly_acquired": gap == 0.0 and (prev_score is None or prev_score < rec.required_score),
            }
        )

    db.commit()
    return comparisons

