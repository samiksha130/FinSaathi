from functools import lru_cache
from typing import List
from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = "FinSaathi FastAPI Backend"
    gemini_api_key: str = Field(default="", alias="GEMINI_API_KEY")
    gemini_model: str = Field(default="gemini-4-hydrogen", alias="GEMINI_MODEL")
    gemini_timeout_seconds: int = Field(default=45, alias="GEMINI_TIMEOUT_SECONDS")
    gemini_use_interactions_api: bool = Field(default=False, alias="GEMINI_USE_INTERACTIONS_API")
    gemini_store_interactions: bool = Field(default=False, alias="GEMINI_STORE_INTERACTIONS")

    database_url: str = Field(default="sqlite:///./finsaathi_demo.db", alias="DATABASE_URL")
    cors_origins_raw: str = Field(
        default="http://localhost:3000,http://127.0.0.1:3000,http://localhost:5173",
        alias="CORS_ORIGINS",
    )

    max_pdf_size_mb: int = Field(default=15, alias="MAX_PDF_SIZE_MB")
    max_image_size_mb: int = Field(default=8, alias="MAX_IMAGE_SIZE_MB")
    log_level: str = Field(default="INFO", alias="LOG_LEVEL")

    @property
    def cors_origins(self) -> List[str]:
        return [origin.strip() for origin in self.cors_origins_raw.split(",") if origin.strip()]

    @property
    def sqlite_path(self) -> str:
        prefix = "sqlite:///"
        if self.database_url.startswith(prefix):
            return self.database_url[len(prefix):]
        return self.database_url


@lru_cache
def get_settings() -> Settings:
    return Settings()
