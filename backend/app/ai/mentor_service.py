"""
AI Mentor Service with RAG grounding and strict hallucination safeguards.
Never fabricates official government policy or unverified standards; clearly labels AI-generated responses.
"""
from typing import Any, Dict, List, Optional
import httpx
from sqlalchemy.orm import Session

from app.ai.rag_service import retrieve_relevant_chunks
from app.ai.recommendation_service import recommend_courses_for_user
from app.core.config import get_settings
from app.models.models import SkillGapRecord, User

settings = get_settings()


def generate_mentor_reply(db: Session, user: User, user_message: str) -> Dict[str, Any]:
    msg_lower = user_message.lower()

    # 1. Retrieve grounded RAG excerpts
    rag_hits = retrieve_relevant_chunks(db, user_message, top_k=3)

    # 2. Fetch user's live skill gaps & course recommendations
    gaps = (
        db.query(SkillGapRecord)
        .filter(SkillGapRecord.user_id == user.id)
        .all()
    )
    assessed_gaps = [g for g in gaps if g.gap_score is not None]
    assessed_gaps.sort(key=lambda g: g.gap_score or 0.0, reverse=True)
    recs = recommend_courses_for_user(db, user, limit=3)

    # Optional external LLM call when configured
    if settings.LLM_PROVIDER in {"openai", "groq"} and settings.LLM_API_KEY:
        llm_answer = _call_external_mentor_llm(user, user_message, assessed_gaps, recs, rag_hits)
        if llm_answer:
            return {
                "content": llm_answer,
                "citations": [
                    {"source": h["filename"], "snippet": h["content"][:180]} for h in rag_hits
                ],
                "recommended_course_ids": [r["id"] for r in recs[:2]],
            }

    # Grounded deterministic synthesis (works offline without API keys)
    citations: List[Dict[str, str]] = []
    rec_ids: List[int] = []
    sections: List[str] = []

    if any(k in msg_lower for k in ["skill", "gap", "improve", "focus", "progress", "recommend", "course", "path"]):
        if assessed_gaps:
            top = assessed_gaps[:3]
            gap_lines = "\n".join(
                f"- **{g.competency.name}**: Current `{g.current_score:.0f}%` vs Target `{g.required_score:.0f}%` "
                f"(**{g.gap_score:.0f} pt gap**, {g.priority} priority)"
                for g in top
            )
            sections.append(f"Based on your current competency profile, here are your top skill gaps:\n{gap_lines}")
        else:
            sections.append(
                "You do not have assessed competency scores recorded yet. "
                "Take a baseline assessment in **Skill Assessments** so I can compute an exact skill-gap breakdown."
            )

        if recs:
            rec_lines = "\n".join(
                f"- **{r['title']}** ({r['provider']} • {r['difficulty']} • {r['duration_hours']:.0f}h) — {r['relevance_reason']}"
                for r in recs[:2]
            )
            sections.append(f"**Recommended Courses:**\n{rec_lines}")
            rec_ids = [r["id"] for r in recs[:2]]

    if any(k in msg_lower for k in ["python", "pandas", "loop", "break", "sql", "code", "nan"]):
        sections.append(
            "**Technical Guidance (Python & Statistical Data Pipelines):**\n"
            "- Convert sentinel missing codes (like `-999`) to `np.nan` before weighted aggregation.\n"
            "- Use vectorized `pd.merge()` and `groupby()` instead of `.iterrows()` on large survey microdata.\n"
            "```python\n"
            "import numpy as np\n"
            "df['income'] = df['income'].replace(-999, np.nan)\n"
            "weighted_mean = np.average(df['income'].dropna(), weights=df.loc[df['income'].notna(), 'multiplier'])\n"
            "```"
        )

    if any(k in msg_lower for k in ["policy", "official", "gazette", "government rule", "circular"]):
        sections.append(
            "**Institutional Grounding Notice:** ALGOX does not invent official government circulars or MoSPI/NSSTA policy mandates. "
            "Please verify formal regulatory rules directly on official portals (`mospi.gov.in`, `nssta.gov.in`, `igotkarmayogi.gov.in`)."
        )

    if rag_hits:
        best = rag_hits[0]
        sections.append(
            f"**From Approved Knowledge Base (`{best['filename']}`):**\n> {best['content'][:380]}"
        )
        citations = [
            {"source": h["filename"], "snippet": h["content"][:180]} for h in rag_hits
        ]

    if not sections:
        sections.append(
            f"Hello {user.full_name}! I can help you interpret your competency gaps, practice Python/R/SQL for survey analytics, "
            "explain sampling & data quality methods, or recommend iGOT Karmayogi & NSSTA courses.\n\n"
            "Try asking:\n"
            "- *\"What skills should I improve based on my current progress?\"*\n"
            "- *\"Explain stratified multi-stage sampling and Design Effect.\"*\n"
            "- *\"How do I clean sentinel missing values in Python?\"*"
        )
        if recs:
            rec_ids = [recs[0]["id"]]

    return {
        "content": "\n\n".join(sections),
        "citations": citations,
        "recommended_course_ids": rec_ids,
    }


def _call_external_mentor_llm(
    user: User,
    user_message: str,
    assessed_gaps: List[SkillGapRecord],
    recs: List[Dict[str, Any]],
    rag_hits: List[Dict[str, Any]],
) -> Optional[str]:
    base_url = (
        "https://api.openai.com/v1/chat/completions"
        if settings.LLM_PROVIDER == "openai"
        else "https://api.groq.com/openai/v1/chat/completions"
    )
    gap_ctx = "; ".join(
        f"{g.competency.name}: {g.current_score}%/{g.required_score}% (gap {g.gap_score})"
        for g in assessed_gaps[:5]
    )
    rag_ctx = "\n".join(f"[{h['filename']}] {h['content']}" for h in rag_hits)
    system_prompt = (
        "You are ALGOX AI Mentor for India's statistical workforce. "
        "Use ONLY the provided user skill data and RAG excerpts. Never invent government policies or official standards. "
        "If information is unavailable, state clearly what is unknown."
    )
    user_prompt = (
        f"Officer: {user.full_name}\nSkill Gaps: {gap_ctx or 'Unassessed'}\n"
        f"RAG Context:\n{rag_ctx or 'None'}\n\nQuestion: {user_message}"
    )
    try:
        resp = httpx.post(
            base_url,
            headers={"Authorization": f"Bearer {settings.LLM_API_KEY}"},
            json={
                "model": settings.LLM_MODEL,
                "messages": [
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": user_prompt},
                ],
                "temperature": 0.3,
            },
            timeout=25.0,
        )
        resp.raise_for_status()
        return resp.json()["choices"][0]["message"]["content"]
    except Exception:
        return None

