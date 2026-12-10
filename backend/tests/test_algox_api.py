import io
import os
import tempfile
import pytest
from fastapi.testclient import TestClient

# Point tests to a temporary isolated SQLite DB
_tmp_db = tempfile.NamedTemporaryFile(suffix=".db", delete=False)
os.environ["DATABASE_URL"] = f"sqlite:///{_tmp_db.name}"
os.environ["UPLOAD_DIR"] = tempfile.mkdtemp(prefix="algox_test_uploads_")

from app.main import app  # noqa: E402


@pytest.fixture(scope="module")
def client():
    with TestClient(app) as c:
        yield c


def _login(client: TestClient, email: str, password: str = "AlgoX@2026") -> dict:
    resp = client.post("/api/auth/login", json={"email": email, "password": password})
    assert resp.status_code == 200, resp.text
    return resp.json()


def test_health_and_auth_meta(client: TestClient):
    r = client.get("/api/health")
    assert r.status_code == 200
    assert r.json()["status"] == "healthy"

    meta = client.get("/api/auth/meta")
    assert meta.status_code == 200
    data = meta.json()
    assert len(data["demo_accounts"]) >= 4
    assert data["sso"]["mode"] == "mock"


def test_register_and_profile_lifecycle(client: TestClient):
    reg = client.post(
        "/api/auth/register",
        json={
            "email": "new.officer@algox.org",
            "full_name": "Kavita Rao",
            "password": "Password123!",
            "role_slug": "statistical_officer",
        },
    )
    assert reg.status_code == 201, reg.text
    token = reg.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    prof = client.get("/api/profile", headers=headers)
    assert prof.status_code == 200
    assert prof.json()["full_name"] == "Kavita Rao"

    upd = client.put(
        "/api/profile",
        headers=headers,
        json={
            "experience_years": 4.5,
            "technical_skills": ["Python", "SQL", "Survey Sampling"],
            "educational_background": "M.Sc. Statistics",
        },
    )
    assert upd.status_code == 200
    assert upd.json()["completion_percent"] >= 70

    # Newly registered officer should have unassessed gaps (never fabricated scores)
    gaps = client.get("/api/skills/gaps", headers=headers)
    assert gaps.status_code == 200
    assert all(g["data_sufficiency"] == "unassessed" for g in gaps.json()["gaps"])


def test_officer_assessment_submission_and_reevaluation(client: TestClient):
    auth = _login(client, "officer@algox.demo")
    headers = {"Authorization": f"Bearer {auth['access_token']}"}

    dash = client.get("/api/dashboard/overview", headers=headers)
    assert dash.status_code == 200
    assert dash.json()["officer"]["full_name"] == "Rajesh Sharma"

    assessments = client.get("/api/assessments", headers=headers).json()["assessments"]
    py_assess = next(a for a in assessments if "Python" in a["title"])
    detail = client.get(f"/api/assessments/{py_assess['id']}", headers=headers).json()
    assert len(detail["questions"]) >= 4

    # Submit all correct answers (using known seeded Python questions)
    answers = []
    for q in detail["questions"]:
        if "break" in q["options"]:
            ans = "break"
        elif "df.describe()" in q["options"]:
            ans = "df.describe()"
        elif "True" in q["options"] and len(q["options"]) == 2:
            ans = "True"
        else:
            ans = q["options"][0]
        answers.append({"question_id": q["id"], "selected_answer": ans})

    sub = client.post(
        f"/api/assessments/{py_assess['id']}/submit",
        headers=headers,
        json={"answers": answers, "is_re_evaluation": True},
    )
    assert sub.status_code == 200, sub.text
    res = sub.json()
    assert res["score_percent"] == 100.0
    assert len(res["re_evaluation_comparison"]) >= 1

    # Check skill gap updated from actual assessment
    gaps = client.get("/api/skills/gaps", headers=headers).json()["gaps"]
    py_gap = next(g for g in gaps if g["competency_code"] == "PYTHON_STATS")
    assert py_gap["current_score"] == 100.0
    assert py_gap["gap_score"] == 0.0
    assert py_gap["data_sufficiency"] == "assessed"


def test_document_upload_ai_generation_review_and_publish(client: TestClient):
    auth = _login(client, "trainingadmin@algox.demo")
    headers = {"Authorization": f"Bearer {auth['access_token']}"}

    sample_text = (
        b"Stratified Multi-Stage Sampling ensures homogeneous strata in NSSO surveys.\n\n"
        b"Statistical Disclosure Control removes direct respondent identifiers and enforces k-anonymity.\n\n"
        b"Python Pandas vectorized merges process large survey microdata reliably."
    )
    up = client.post(
        "/api/documents/upload",
        headers=headers,
        files={"file": ("nssta_notes.txt", io.BytesIO(sample_text), "text/plain")},
    )
    assert up.status_code == 200, up.text
    doc_id = up.json()["id"]

    gen = client.post(
        "/api/ai/generate-assessment",
        headers=headers,
        json={
            "document_id": doc_id,
            "title": "AI Generated Sampling Quiz",
            "num_questions": 4,
            "difficulty": "Intermediate",
            "question_types": ["single_mcq", "true_false", "scenario"],
        },
    )
    assert gen.status_code == 200, gen.text
    assess_id = gen.json()["assessment_id"]
    assert gen.json()["status"] == "pending_review"

    # Cannot submit before human review publishes it
    sub_blocked = client.post(
        f"/api/assessments/{assess_id}/submit",
        headers=headers,
        json={"answers": []},
    )
    assert sub_blocked.status_code == 400

    # Publish after human review
    pub = client.put(
        f"/api/assessments/{assess_id}/review",
        headers=headers,
        json={"status": "published"},
    )
    assert pub.status_code == 200
    assert pub.json()["status"] == "published"


def test_ai_mentor_and_recommendations_and_predictions(client: TestClient):
    auth = _login(client, "officer@algox.demo")
    headers = {"Authorization": f"Bearer {auth['access_token']}"}

    chat = client.post(
        "/api/ai/mentor",
        headers=headers,
        json={"message": "Explain stratified multi-stage sampling and what skills I should improve"},
    )
    assert chat.status_code == 200, chat.text
    msg = chat.json()["assistant_message"]
    assert msg["is_ai_generated"] is True
    assert len(msg["content"]) > 40

    fb = client.post(
        "/api/ai/mentor/feedback",
        headers=headers,
        json={"message_id": msg["id"], "feedback": "up"},
    )
    assert fb.status_code == 200

    recs = client.get("/api/recommendations", headers=headers)
    assert recs.status_code == 200
    assert len(recs.json()["recommendations"]) >= 3

    pred = client.get("/api/predictions", headers=headers)
    assert pred.status_code == 200
    assert "estimates" in pred.json()["disclaimer"].lower()


def test_rbac_and_admin_endpoints(client: TestClient):
    officer_auth = _login(client, "officer@algox.demo")
    officer_headers = {"Authorization": f"Bearer {officer_auth['access_token']}"}
    forbidden = client.get("/api/admin/analytics", headers=officer_headers)
    assert forbidden.status_code == 403

    super_auth = _login(client, "superadmin@algox.demo")
    super_headers = {"Authorization": f"Bearer {super_auth['access_token']}"}

    analytics = client.get("/api/admin/analytics", headers=super_headers)
    assert analytics.status_code == 200
    assert analytics.json()["summary"]["total_registered_officers"] >= 6

    csv_resp = client.get("/api/admin/reports/csv", headers=super_headers)
    assert csv_resp.status_code == 200
    assert "Officer Name" in csv_resp.text

    logs = client.get("/api/admin/audit-logs", headers=super_headers)
    assert logs.status_code == 200
    assert len(logs.json()["logs"]) >= 1
