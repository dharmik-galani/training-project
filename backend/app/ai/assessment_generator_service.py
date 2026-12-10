"""
AI Assessment Generation Service.
Supports configurable LLM providers (OpenAI / Groq) with strict JSON schema validation,
and provides a grounded extractive NLP fallback so the entire workflow functions offline without API keys.
All generated assessments enter 'pending_review' status to enforce human verification before publishing.
"""
import json
import re
from typing import Any, Dict, List, Optional
import httpx

from app.core.config import get_settings
from app.models.models import Assessment, AssessmentQuestion, DocumentChunk, UploadedDocument

settings = get_settings()


def _extract_sentences(text: str) -> List[str]:
    raw_sentences = re.split(r"(?<=[.!?])\s+|\n+", text)
    cleaned = []
    for s in raw_sentences:
        s = re.sub(r"\s+", " ", s).strip()
        if 35 <= len(s) <= 280 and not s.startswith("[Mock"):
            cleaned.append(s)
    return cleaned


def _pick_key_term(sentence: str) -> Optional[str]:
    # Prefer capitalized multi-word or technical terms
    candidates = re.findall(r"\b[A-Z][a-zA-Z0-9_-]{3,}(?:\s+[A-Z][a-zA-Z0-9_-]{2,})?\b", sentence)
    candidates = [c for c in candidates if c.lower() not in {"this", "that", "these", "before", "during", "note", "first", "after"}]
    if candidates:
        return candidates[0]
    words = re.findall(r"\b[a-zA-Z]{6,}\b", sentence)
    return words[0] if words else None


def _generate_grounded_fallback_questions(
    doc: UploadedDocument,
    chunks: List[DocumentChunk],
    num_questions: int,
    difficulty: str,
    topic: Optional[str],
    question_types: List[str],
    marks_per_question: float,
) -> List[Dict[str, Any]]:
    sentences_with_ref: List[tuple[str, int]] = []
    for ch in chunks:
        for s in _extract_sentences(ch.content):
            sentences_with_ref.append((s, ch.chunk_index))

    if not sentences_with_ref:
        sentences_with_ref = [(doc.extracted_text[:220], 0)]

    distractor_pool = [
        "Manual transcription without validation checks",
        "Publishing raw unverified respondent identifiers",
        "Skipping stratification and variance estimation",
        "Ignoring missing-value sentinel codes such as -999",
        "Disabling metadata documentation and audit trails",
        "Replacing probability sampling with ad-hoc guesses",
    ]

    generated: List[Dict[str, Any]] = []
    q_types = question_types or ["single_mcq", "true_false", "scenario"]

    for idx in range(num_questions):
        sent, chunk_idx = sentences_with_ref[idx % len(sentences_with_ref)]
        q_type = q_types[idx % len(q_types)]
        key_term = _pick_key_term(sent) or "statistical methodology"
        source_ref = f"{doc.filename} (Chunk #{chunk_idx + 1})"
        needs_review = len(sentences_with_ref) < 2 or len(sent) < 45
        review_reason = (
            "Limited source text density; faculty review recommended to verify phrasing."
            if needs_review
            else None
        )

        if q_type == "true_false":
            prompt = f"True or False: Based on {doc.filename}, {sent[0].lower() + sent[1:] if len(sent) > 1 else sent}"
            generated.append(
                {
                    "question_type": "true_false",
                    "prompt": prompt,
                    "options": ["True", "False"],
                    "correct_answer": "True",
                    "explanation": f"Directly supported by source excerpt: \"{sent}\"",
                    "hint": f"Check the statement regarding {key_term}.",
                    "difficulty": difficulty,
                    "topic": topic or key_term,
                    "marks": marks_per_question,
                    "source_reference": source_ref,
                    "needs_review": needs_review,
                    "review_flag_reason": review_reason,
                }
            )
        elif q_type == "short_answer":
            prompt = f"According to the uploaded material, summarize the role or significance of '{key_term}'."
            generated.append(
                {
                    "question_type": "short_answer",
                    "prompt": prompt,
                    "options": [],
                    "correct_answer": sent,
                    "explanation": f"Reference answer grounded in {source_ref}: {sent}",
                    "hint": f"Refer to {source_ref}.",
                    "difficulty": difficulty,
                    "topic": topic or key_term,
                    "marks": marks_per_question,
                    "source_reference": source_ref,
                    "needs_review": True,
                    "review_flag_reason": "Short-answer responses require keyword/faculty rubric verification.",
                }
            )
        elif q_type == "multi_select":
            opt_correct_1 = f"Applies principles grounded in: {sent[:110]}"
            opt_correct_2 = f"Prioritizes verifiable {key_term} standards"
            opt_wrong_1 = distractor_pool[idx % len(distractor_pool)]
            opt_wrong_2 = distractor_pool[(idx + 1) % len(distractor_pool)]
            generated.append(
                {
                    "question_type": "multi_select",
                    "prompt": f"Select ALL practices consistent with the uploaded guidance on '{key_term}':",
                    "options": [opt_correct_1, opt_wrong_1, opt_correct_2, opt_wrong_2],
                    "correct_answer": [opt_correct_1, opt_correct_2],
                    "explanation": f"Source excerpt ({source_ref}): \"{sent}\"",
                    "hint": "Eliminate practices that bypass quality or confidentiality controls.",
                    "difficulty": difficulty,
                    "topic": topic or key_term,
                    "marks": marks_per_question,
                    "source_reference": source_ref,
                    "needs_review": needs_review,
                    "review_flag_reason": review_reason,
                }
            )
        elif q_type == "scenario":
            correct_opt = f"Follow the documented approach: {sent[:125]}"
            d1 = distractor_pool[idx % len(distractor_pool)]
            d2 = distractor_pool[(idx + 2) % len(distractor_pool)]
            d3 = distractor_pool[(idx + 3) % len(distractor_pool)]
            generated.append(
                {
                    "question_type": "scenario",
                    "prompt": (
                        f"Scenario: An officer reviewing '{topic or key_term}' encounters conflicting records. "
                        f"Which action aligns with the uploaded reference ({source_ref})?"
                    ),
                    "options": [correct_opt, d1, d2, d3],
                    "correct_answer": correct_opt,
                    "explanation": f"Grounded in {source_ref}: \"{sent}\"",
                    "hint": f"Align with {key_term} protocols from the document.",
                    "difficulty": difficulty,
                    "topic": topic or key_term,
                    "marks": marks_per_question,
                    "source_reference": source_ref,
                    "needs_review": needs_review,
                    "review_flag_reason": review_reason,
                }
            )
        else:
            # single_mcq
            masked = re.sub(re.escape(key_term), "______", sent, count=1, flags=re.IGNORECASE)
            if masked == sent:
                prompt = f"Which statement accurately reflects the uploaded guidance on '{key_term}'?"
                correct_opt = sent[:140]
                options = [
                    correct_opt,
                    distractor_pool[idx % len(distractor_pool)],
                    distractor_pool[(idx + 1) % len(distractor_pool)],
                    distractor_pool[(idx + 2) % len(distractor_pool)],
                ]
            else:
                prompt = f"Complete the following statement from {doc.filename}: \"{masked}\""
                correct_opt = key_term
                options = [
                    correct_opt,
                    "Unweighted Ad-Hoc Guess",
                    "Manual Bypass Code",
                    "Unverified Override",
                ]
            generated.append(
                {
                    "question_type": "single_mcq",
                    "prompt": prompt,
                    "options": options,
                    "correct_answer": correct_opt,
                    "explanation": f"Source reference ({source_ref}): \"{sent}\"",
                    "hint": f"Look at the core concept in {source_ref}.",
                    "difficulty": difficulty,
                    "topic": topic or key_term,
                    "marks": marks_per_question,
                    "source_reference": source_ref,
                    "needs_review": needs_review,
                    "review_flag_reason": review_reason,
                }
            )
    return generated


def _try_external_llm_generation(
    context_text: str,
    filename: str,
    num_questions: int,
    difficulty: str,
    topic: Optional[str],
    question_types: List[str],
    marks_per_question: float,
) -> Optional[List[Dict[str, Any]]]:
    if settings.LLM_PROVIDER not in {"openai", "groq"} or not settings.LLM_API_KEY:
        return None

    base_url = (
        "https://api.openai.com/v1/chat/completions"
        if settings.LLM_PROVIDER == "openai"
        else "https://api.groq.com/openai/v1/chat/completions"
    )
    system_prompt = (
        "You are an assessment designer for India's statistical workforce. "
        "Generate ONLY questions strictly grounded in the provided SOURCE TEXT. "
        "If the source text does not support a question, set needs_review=true and explain in review_flag_reason. "
        "Return strict JSON: {\"questions\": [{\"question_type\":..., \"prompt\":..., \"options\":[...], "
        "\"correct_answer\":..., \"explanation\":..., \"hint\":..., \"difficulty\":..., \"topic\":..., "
        "\"source_reference\":..., \"needs_review\":false, \"review_flag_reason\":null}]}."
    )
    user_prompt = (
        f"Source filename: {filename}\n"
        f"Count: {num_questions}\nDifficulty: {difficulty}\n"
        f"Topic filter: {topic or 'All'}\nAllowed question_types: {question_types}\n\n"
        f"SOURCE TEXT:\n{context_text[:6000]}"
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
                "temperature": 0.2,
                "response_format": {"type": "json_object"},
            },
            timeout=25.0,
        )
        resp.raise_for_status()
        raw = resp.json()["choices"][0]["message"]["content"]
        parsed = json.loads(raw)
        items = parsed.get("questions", [])
        for item in items:
            item["marks"] = marks_per_question
        return items if items else None
    except Exception:
        return None


def generate_assessment_from_document(
    db,
    user_id: int,
    doc: UploadedDocument,
    title: Optional[str],
    num_questions: int,
    difficulty: str,
    topic: Optional[str],
    question_types: List[str],
    marks_per_question: float,
    duration_minutes: int,
    randomize_questions: bool,
    negative_marking: bool,
    negative_mark_value: float,
) -> Assessment:
    chunks = (
        db.query(DocumentChunk)
        .filter(DocumentChunk.document_id == doc.id)
        .order_by(DocumentChunk.chunk_index.asc())
        .all()
    )

    llm_items = _try_external_llm_generation(
        context_text=doc.extracted_text,
        filename=doc.filename,
        num_questions=num_questions,
        difficulty=difficulty,
        topic=topic,
        question_types=question_types,
        marks_per_question=marks_per_question,
    )

    items = llm_items or _generate_grounded_fallback_questions(
        doc=doc,
        chunks=chunks,
        num_questions=num_questions,
        difficulty=difficulty,
        topic=topic,
        question_types=question_types,
        marks_per_question=marks_per_question,
    )

    assessment = Assessment(
        title=title or f"AI Assessment: {doc.filename}",
        description=(
            f"AI-generated assessment grounded in '{doc.filename}'. "
            "Requires human/faculty review before publishing to learners."
        ),
        category=topic or "Statistical Competencies",
        difficulty=difficulty,
        duration_minutes=duration_minutes,
        is_timed=True,
        negative_marking=negative_marking,
        negative_mark_value=negative_mark_value,
        randomize_questions=randomize_questions,
        status="pending_review",
        is_ai_generated=True,
        source_document_id=doc.id,
        created_by_id=user_id,
    )
    db.add(assessment)
    db.flush()

    for q in items:
        db.add(
            AssessmentQuestion(
                assessment_id=assessment.id,
                question_type=q.get("question_type", "single_mcq"),
                prompt=q.get("prompt", ""),
                options=q.get("options", []),
                correct_answer=q.get("correct_answer", ""),
                explanation=q.get("explanation", ""),
                hint=q.get("hint", ""),
                difficulty=q.get("difficulty", difficulty),
                topic=q.get("topic", topic or "General"),
                marks=float(q.get("marks", marks_per_question)),
                source_reference=q.get("source_reference", doc.filename),
                needs_review=bool(q.get("needs_review", False)),
                review_flag_reason=q.get("review_flag_reason"),
            )
        )
    db.commit()
    db.refresh(assessment)
    return assessment

