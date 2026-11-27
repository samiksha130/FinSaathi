from __future__ import annotations

import json
import logging
import time
import uuid
from contextlib import asynccontextmanager
from typing import AsyncIterator

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.api import cases, chat, health, paysentry, statements
from app.config import get_settings
from app.data.db import get_db, init_db
from app.data.seed_data import seed_synthetic_data
from app.services.gemini_client import (
    GeminiNotConfiguredError,
    GeminiServiceError,
    GeminiTimeoutError,
)
from app.services.paysentry_orchestrator import ImageValidationError
from app.services.statement_service import FileValidationError


class JsonLogFormatter(logging.Formatter):
    def format(self, record: logging.LogRecord) -> str:
        payload = {
            "timestamp": self.formatTime(record, self.datefmt),
            "level": record.levelname,
            "logger": record.name,
            "message": record.getMessage(),
        }
        return json.dumps(payload)


def configure_logging(level_name: str) -> None:
    root = logging.getLogger()
    root.setLevel(getattr(logging, level_name.upper(), logging.INFO))
    if not root.handlers:
        handler = logging.StreamHandler()
        handler.setFormatter(JsonLogFormatter())
        root.addHandler(handler)


@asynccontextmanager
async def lifespan(_app: FastAPI) -> AsyncIterator[None]:
    settings = get_settings()
    configure_logging(settings.log_level)
    db = init_db(get_db())
    seed_synthetic_data(db)
    logging.getLogger("finsaathi.main").info(
        "FinSaathi FastAPI started with SQLite=%s model=%s",
        settings.sqlite_path,
        settings.gemini_model,
    )
    yield


def create_app() -> FastAPI:
    settings = get_settings()
    app = FastAPI(
        title=settings.app_name,
        version="1.0.0",
        description=(
            "FinSaathi AI-powered financial intelligence and pre-payment protection API (India). "
            "Decision support only; never initiates, blocks, approves, or reverses payments."
        ),
        lifespan=lifespan,
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=True,
        allow_methods=["GET", "POST", "PATCH", "OPTIONS"],
        allow_headers=["*"],
        expose_headers=["X-Request-ID"],
    )

    req_logger = logging.getLogger("finsaathi.http")

    @app.middleware("http")
    async def request_id_and_logging_middleware(request: Request, call_next):
        request_id = request.headers.get("X-Request-ID") or uuid.uuid4().hex[:12]
        request.state.request_id = request_id
        start = time.perf_counter()
        try:
            response = await call_next(request)
        except Exception:
            duration_ms = round((time.perf_counter() - start) * 1000, 2)
            req_logger.exception(
                "request_id=%s method=%s path=%s duration_ms=%s unhandled_error",
                request_id,
                request.method,
                request.url.path,
                duration_ms,
            )
            raise
        duration_ms = round((time.perf_counter() - start) * 1000, 2)
        response.headers["X-Request-ID"] = request_id
        req_logger.info(
            "request_id=%s method=%s path=%s status=%d duration_ms=%s",
            request_id,
            request.method,
            request.url.path,
            response.status_code,
            duration_ms,
        )
        return response

    # --- Centralized exception handlers ---
    @app.exception_handler(FileValidationError)
    @app.exception_handler(ImageValidationError)
    @app.exception_handler(ValueError)
    async def validation_error_handler(request: Request, exc: Exception) -> JSONResponse:
        return JSONResponse(
            status_code=400,
            content={
                "code": "VALIDATION_ERROR",
                "message": str(exc),
                "request_id": getattr(request.state, "request_id", None),
            },
        )

    @app.exception_handler(GeminiNotConfiguredError)
    async def gemini_not_configured_handler(
        request: Request, exc: GeminiNotConfiguredError
    ) -> JSONResponse:
        return JSONResponse(
            status_code=503,
            content={
                "code": "GEMINI_NOT_CONFIGURED",
                "message": str(exc),
                "request_id": getattr(request.state, "request_id", None),
            },
        )

    @app.exception_handler(GeminiTimeoutError)
    async def gemini_timeout_handler(request: Request, exc: GeminiTimeoutError) -> JSONResponse:
        return JSONResponse(
            status_code=504,
            content={
                "code": "GEMINI_TIMEOUT",
                "message": str(exc),
                "request_id": getattr(request.state, "request_id", None),
            },
        )

    @app.exception_handler(GeminiServiceError)
    async def gemini_service_handler(request: Request, exc: GeminiServiceError) -> JSONResponse:
        return JSONResponse(
            status_code=502,
            content={
                "code": "GEMINI_SERVICE_ERROR",
                "message": str(exc),
                "request_id": getattr(request.state, "request_id", None),
            },
        )

    @app.exception_handler(Exception)
    async def unhandled_exception_handler(request: Request, exc: Exception) -> JSONResponse:
        return JSONResponse(
            status_code=500,
            content={
                "code": "INTERNAL_SERVER_ERROR",
                "message": "An unexpected internal error occurred. Check backend logs with the request_id.",
                "request_id": getattr(request.state, "request_id", None),
            },
        )

    # Mount API routers under /api
    app.include_router(health.router, prefix="/api")
    app.include_router(statements.router, prefix="/api")
    app.include_router(paysentry.router, prefix="/api")
    app.include_router(cases.router, prefix="/api")
    app.include_router(chat.router, prefix="/api")

    return app


app = create_app()
