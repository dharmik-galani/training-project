"""
Future Skill Prediction Service.
Combines officer profile, current competencies, department context, and configured future skill priorities
to produce explainable readiness estimates (explicitly labeled as estimates, not guaranteed requirements).
"""
from typing import Any, Dict, List
from sqlalchemy.orm import Session

from app.models.models import FutureSkillPriority, SkillGapRecord, User


def predict_future_skills_for_user(db: Session, user: User) -> Dict[str, Any]:
    priorities = db.query(FutureSkillPriority).all()
    gaps = db.query(SkillGapRecord).filter(SkillGapRecord.user_id == user.id).all()
    tech_gap = next(
        (g.gap_score for g in gaps if g.competency and "Technical" in g.competency.category and g.gap_score is not None),
        25.0,
    )
    dept_code = user.department.code if user.department else "ALL"
    desig_title = user.designation.title if user.designation else "Statistical Officer"

    predictions: List[Dict[str, Any]] = []
    for p in priorities:
        dept_match = dept_code in p.department_scope or "All" in p.department_scope
        estimated_demand = min(98.0, round(p.relevance_score + (4.0 if dept_match else -5.0), 1))
        readiness = max(20.0, round(100.0 - tech_gap * 1.15 - (10.0 if p.horizon_months <= 12 else 15.0), 1))
        predictions.append(
            {
                "id": p.id,
                "skill_name": p.skill_name,
                "category": p.category,
                "horizon_months": p.horizon_months,
                "estimated_demand_score": estimated_demand,
                "estimated_readiness_score": readiness,
                "department_match": dept_match,
                "description": p.description,
                "evidence_notes": (
                    f"{p.evidence_notes} Personalized for {desig_title} ({dept_code}) "
                    f"using current technical gap baseline ({tech_gap:.0f} pts)."
                ),
                "is_estimate": True,
            }
        )

    predictions.sort(key=lambda x: x["estimated_demand_score"], reverse=True)
    return {
        "disclaimer": (
            "These emerging skill projections are AI-assisted estimates based on configured training priorities "
            "and current competency baselines — not official government mandates."
        ),
        "officer_designation": desig_title,
        "department_code": dept_code,
        "predictions": predictions,
    }

