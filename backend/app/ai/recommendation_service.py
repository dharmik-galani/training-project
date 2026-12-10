"""
Personalized Learning Recommendation & Pathway Service.
Ranks iGOT Karmayogi, NSSTA, and TPAC courses by identified skill gaps, officer profile, and difficulty.
"""
from typing import Any, Dict, List
from sqlalchemy.orm import Session

from app.models.models import (
    Course,
    CourseEnrollment,
    LearningPathway,
    SkillGapRecord,
    User,
)


def recommend_courses_for_user(db: Session, user: User, limit: int = 8) -> List[Dict[str, Any]]:
    gaps = (
        db.query(SkillGapRecord)
        .filter(SkillGapRecord.user_id == user.id)
        .all()
    )
    gap_by_comp = {g.competency_id: g for g in gaps}
    gap_by_cat: Dict[str, float] = {}
    for g in gaps:
        if g.competency and g.gap_score is not None:
            cat = g.competency.category
            gap_by_cat[cat] = max(gap_by_cat.get(cat, 0.0), g.gap_score)

    enrollments = {
        e.course_id: e
        for e in db.query(CourseEnrollment).filter(CourseEnrollment.user_id == user.id).all()
    }
    courses = db.query(Course).all()

    scored: List[Dict[str, Any]] = []
    for c in courses:
        direct_gap = gap_by_comp.get(c.competency_id)
        gap_pts = 0.0
        reason = "Recommended for statistical officer skill enrichment."

        if direct_gap and direct_gap.gap_score is not None:
            gap_pts = direct_gap.gap_score
            reason = (
                f"Addresses your {direct_gap.gap_score:.0f}-point gap in "
                f"{direct_gap.competency.name} ({direct_gap.priority} priority)."
            )
        elif c.skill_category in gap_by_cat:
            gap_pts = gap_by_cat[c.skill_category] * 0.85
            reason = f"Strengthens {c.skill_category} (category gap up to {gap_by_cat[c.skill_category]:.0f} pts)."

        enrollment = enrollments.get(c.id)
        completion_status = enrollment.status if enrollment else "not_started"
        if completion_status == "completed":
            rank_score = gap_pts * 0.1
        else:
            rank_score = gap_pts + (c.rating * 2.0)

        scored.append(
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
                "learning_objectives": c.learning_objectives,
                "modules": c.modules,
                "external_url": c.external_url,
                "is_mock_catalog": c.is_mock_catalog,
                "relevance_score": round(min(99.0, max(35.0, rank_score * 1.6)), 1),
                "relevance_reason": reason,
                "completion_status": completion_status,
                "progress_percent": enrollment.progress_percent if enrollment else 0.0,
                "is_in_plan": enrollment.is_in_plan if enrollment else False,
            }
        )

    scored.sort(key=lambda x: (x["completion_status"] == "completed", -x["relevance_score"]))
    return scored[:limit]


def generate_adaptive_pathway(db: Session, user: User) -> LearningPathway:
    recs = recommend_courses_for_user(db, user, limit=4)
    weeks_plan = []
    week_num = 1
    for rec in recs:
        if rec["completion_status"] == "completed":
            continue
        weeks_plan.append(
            {
                "week": week_num,
                "focus": rec["skill_category"],
                "course_id": rec["id"],
                "course_code": rec["code"],
                "course_title": rec["title"],
                "provider": rec["provider"],
                "action": f"Complete {rec['title']} ({rec['duration_hours']:.0f}h) and attempt module re-evaluation.",
                "status": "in_progress" if week_num == 1 else "upcoming",
            }
        )
        week_num += 1

    if not weeks_plan:
        weeks_plan.append(
            {
                "week": 1,
                "focus": "Continuous Competency Maintenance",
                "course_code": "SELF-EVAL",
                "course_title": "Take Advanced Re-evaluation Assessment",
                "provider": "ALGOX",
                "action": "Verify mastery across all required competencies.",
                "status": "upcoming",
            }
        )

    pathway = LearningPathway(
        user_id=user.id,
        title=f"Personalized {len(weeks_plan)}-Week Bridging Pathway",
        summary="Sequenced automatically from your highest-priority skill gaps across iGOT Karmayogi, NSSTA, and TPAC.",
        weeks_plan=weeks_plan,
    )
    db.add(pathway)
    db.commit()
    db.refresh(pathway)
    return pathway

