# ALGOX — AI-Powered Skill Intelligence & Adaptive Learning Platform

**Smart India Hackathon 2026 • Problem Statement ID: 26101 • Theme: Smart Education • Team: AlgoX**

ALGOX is an enterprise-grade AI competency management and adaptive learning platform built for India's Official Statistical System. It identifies workforce competency gaps, curates personalized learning pathways across iGOT Karmayogi and NSSTA/TPAC programmes, generates source-grounded MCQs and scenario assessments from uploaded materials, measures post-learning skill improvements, and provides a RAG-grounded AI Mentor.

> **Disclaimer:** ALGOX is an independent SIH 2026 software prototype. Seeded accounts, sample baselines, and mock iGOT/NSSTA adapters are clearly labeled for demonstration and do not claim official government affiliation or endorsement.

---

## Architecture Diagram

```text
+-------------------------------------------------------------------+
|                   Next.js 16 Frontend (App Router)                |
|  Landing • Auth • Officer Dashboard • Skill Gap Matrix • Quiz UI  |
|  AI Assessment Generator • Learning Workspace • AI Mentor • Admin |
+---------------------------------+---------------------------------+
                                  | REST + JWT Bearer Auth
                                  v
+-------------------------------------------------------------------+
|                     FastAPI Backend (Python)                      |
|  Auth & RBAC (/api/auth)   | Profile & Dashboard (/api/profile)   |
|  Assessments (/api/assess) | Skill Gap Engine (/api/skills)       |
|  Learning & Recs (/api/courses, /api/recommendations)             |
|  Admin & Audit (/api/admin)| Docs & AI (/api/documents, /api/ai)  |
+----+----------------------------+----------------------------+----+
     |                            |                            |
     v                            v                            v
+----+-------------+   +----------+-----------+   +------------+----+
| AI Services      |   | File & Media Engine  |   | Institutional   |
| - Skill Gap      |   | - PDF (pypdf)        |   | Adapters (Mock) |
| - Recommender    |   | - DOCX (python-docx) |   | - iGOT SSO      |
| - MCQ Generator  |   | - PPTX (python-pptx) |   | - NSSTA / TPAC  |
| - RAG Mentor     |   | - TXT / Video ASR    |   |                 |
| - Future Skills  |   +----------------------+   +-----------------+
+----+-------------+
     |
     v
+-------------------------------------------------------------------+
|   SQLAlchemy ORM -> SQLite (Local Demo) / PostgreSQL + pgvector   |
+-------------------------------------------------------------------+
```

---

## Seeded Demo Accounts (Password: `AlgoX@2026`)

| Role | Name | Demo Email | Use Case |
| :--- | :--- | :--- | :--- |
| Statistical Officer | Rajesh Sharma | `officer@algox.demo` | Dashboard, Skill Gap Overview, Assessments, AI Mentor, My Learning |
| Junior Statistical Officer | Rohit Verma | `rohit.verma@algox.demo` | Entry-level competency targets |
| Senior Statistical Officer | Ananya Iyer | `ananya.iyer@algox.demo` | Senior officer profile & analytics |
| Department Administrator | Dr. Meera Nair | `deptadmin@algox.demo` | Department workforce analytics, CSV exports |
| Training Administrator | Prof. Vikram Kulkarni | `trainingadmin@algox.demo` | AI assessment review/publishing, competency framework |
| Super Administrator | Arvind Deshmukh | `superadmin@algox.demo` | RBAC user management, integrations, audit logs |

---

## Local Setup & Launch

### 1. Backend (FastAPI)

```bash
cd backend
.venv/bin/uvicorn app.main:app --reload --port 8000
```

- API Swagger Documentation: `http://localhost:8000/docs`
- Health Check: `http://localhost:8000/api/health`
- Runs out-of-the-box with zero external DB setup (uses local SQLite `algox.db` and deterministic offline RAG/AI engines unless `DATABASE_URL` or `LLM_API_KEY` is configured).

### 2. Frontend (Next.js)

```bash
cd frontend
npm run dev
```

- Web App: `http://localhost:3000`

### 3. Docker Production Stack (PostgreSQL + pgvector + Redis)

```bash
cp .env.example .env
docker compose up --build
```

---

## Running Automated Tests

```bash
cd backend
.venv/bin/python -m pytest -v tests/test_algox_api.py
```

```bash
cd frontend
npm run build
```

---

## SIH 2026 Judge Demonstration Workflow

1. **Landing Page (`/`)**: Review the problem-to-solution mapping, 7-step lifecycle, and stakeholder impact.
2. **One-Click Demo Login (`/login`)**: Sign in as **Rajesh Sharma (`officer@algox.demo`)** via the Demo Role selector or Mock iGOT SSO button.
3. **Officer Dashboard (`/dashboard`)**: Inspect competency KPIs, priority skill gap pills, recommended iGOT/NSSTA courses, ongoing course progress, and overall completion donut.
4. **Skill Gap Matrix (`/skills`)**: View the 4-category Current vs Required table (`High > 20%`, `Medium 10%-20%`, `Low < 10%`) and transparent gap calculation formulas.
5. **Interactive MCQ Assessment (`/assessments`)**: Start *Python Programming — Control Flow & Survey Data*, answer questions, and submit to see live competency score updates.
6. **Personalized Recommendations (`/recommendations`)**: Filter courses by difficulty/category/provider and regenerate the 4-week Adaptive Learning Pathway.
7. **AI Assessment Generator (`/assessments/generate`)**: Upload a PDF/PPTX/DOCX/TXT file, generate grounded questions, review flagged items, preview, and publish.
8. **RAG AI Mentor (`/ai-mentor`)**: Ask about skill gaps or sampling methods; inspect grounded citations and submit helpfulness feedback.
9. **Future Skill Predictions (`/predictions`)**: View AI-assisted emerging skill estimates (AI/ML, GIS, Big Data, Privacy-Enhancing Tech).
10. **Admin & Super Admin (`/admin`, `/admin/super`)**: Sign in as `deptadmin@algox.demo` or `superadmin@algox.demo` to filter workforce analytics, edit competency thresholds, export CSV reports, and inspect security audit logs.

