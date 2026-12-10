import threading
from contextlib import asynccontextmanager
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware

from app.api import admin, ai_routes, assessments, auth, learning, profile, skills
from app.core.config import get_settings
from app.core.database import Base, SessionLocal, engine
from app.services.seed_service import seed_database

settings = get_settings()

_init_lock = threading.Lock()
_db_initialized = False


def ensure_db_initialized() -> None:
    global _db_initialized
    if _db_initialized:
        return
    with _init_lock:
        if _db_initialized:
            return
        Base.metadata.create_all(bind=engine)
        db = SessionLocal()
        try:
            seed_database(db)
        finally:
            db.close()
        _db_initialized = True


@asynccontextmanager
async def lifespan(app: FastAPI):
    ensure_db_initialized()
    yield


app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description=(
        "ALGOX — AI-Powered Skill Intelligence & Adaptive Learning Pathway for India's Official Statistical System "
        "(Smart India Hackathon 2026 • Problem Statement 26101)."
    ),
    lifespan=lifespan,
)


@app.middleware("http")
async def ensure_seeded_middleware(request: Request, call_next):
    ensure_db_initialized()
    return await call_next(request)


app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_origin_regex=settings.CORS_ORIGIN_REGEX or None,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(profile.router)
app.include_router(assessments.router)
app.include_router(skills.router)
app.include_router(learning.router)
app.include_router(ai_routes.router)
app.include_router(admin.router)


@app.get("/api/health")
def health_check():
    return {
        "status": "healthy",
        "app": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "environment": settings.ENVIRONMENT,
        "llm_provider": settings.LLM_PROVIDER,
        "igot_sso_mode": settings.IGOT_SSO_MODE,
    }
