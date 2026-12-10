import os
from functools import lru_cache
from typing import List
from pydantic_settings import BaseSettings, SettingsConfigDict


def _is_serverless_runtime() -> bool:
    return bool(
        os.environ.get("VERCEL")
        or os.environ.get("VERCEL_ENV")
        or os.environ.get("AWS_LAMBDA_FUNCTION_NAME")
    )


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    APP_NAME: str = "ALGOX - AI Skill Intelligence & Adaptive Learning Platform"
    APP_VERSION: str = "1.0.0"
    ENVIRONMENT: str = "production" if _is_serverless_runtime() else "development"
    DEBUG: bool = not _is_serverless_runtime()

    # Database: defaults to /tmp SQLite on read-only serverless runtimes; set PostgreSQL URL in production
    DATABASE_URL: str = (
        "sqlite:////tmp/algox.db" if _is_serverless_runtime() else "sqlite:///./algox.db"
    )
    REDIS_URL: str = "redis://localhost:6379/0"

    # Security / JWT
    JWT_SECRET_KEY: str = "algox-dev-secret-change-in-production-sih2026"
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 12

    # CORS
    CORS_ORIGINS: str = "http://localhost:3000,http://127.0.0.1:3000"
    CORS_ORIGIN_REGEX: str = r"https://.*\.vercel\.app"

    # AI Provider Configuration (mock fallback works offline with zero credentials)
    LLM_PROVIDER: str = "mock"  # options: mock, openai, groq
    LLM_API_KEY: str = ""
    LLM_MODEL: str = "gpt-4o-mini"
    EMBEDDING_DIM: int = 128

    # File Storage (/tmp is writable on Vercel serverless)
    UPLOAD_DIR: str = "/tmp/algox_uploads" if _is_serverless_runtime() else "./uploads"
    MAX_UPLOAD_MB: int = 25

    # External Integrations (Mock adapters ready for iGOT Karmayogi & NSSTA)
    IGOT_SSO_MODE: str = "mock"  # options: mock, oidc
    IGOT_API_BASE_URL: str = "https://igotkarmayogi.gov.in"
    NSSTA_CATALOG_MODE: str = "mock"

    @property
    def resolved_database_url(self) -> str:
        url = self.DATABASE_URL.strip()
        if url.startswith("postgres://"):
            url = "postgresql://" + url[len("postgres://") :]
        return url

    @property
    def cors_origins_list(self) -> List[str]:
        origins = [origin.strip() for origin in self.CORS_ORIGINS.split(",") if origin.strip()]
        for env_key in ("VERCEL_URL", "VERCEL_BRANCH_URL", "VERCEL_PROJECT_PRODUCTION_URL"):
            host = os.environ.get(env_key, "").strip()
            if host:
                origin = host if host.startswith("http") else f"https://{host}"
                if origin not in origins:
                    origins.append(origin)
        return origins


@lru_cache
def get_settings() -> Settings:
    return Settings()
