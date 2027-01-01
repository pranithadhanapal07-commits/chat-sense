"""Standalone Starlette web server for the ChatSense Flaw Inspector."""

from __future__ import annotations

import asyncio
from pathlib import Path
from typing import Any

from starlette.applications import Starlette
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request
from starlette.responses import FileResponse, JSONResponse, Response
from starlette.routing import Mount, Route
from starlette.staticfiles import StaticFiles

from .auditor import probe_live_target, run_full_audit

STATIC_DIR = Path(__file__).resolve().parent / "static"


class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    """Attach baseline HTTP security headers to all responses."""

    async def dispatch(self, request: Request, call_next: Any) -> Response:
        response = await call_next(request)
        response.headers.setdefault("X-Content-Type-Options", "nosniff")
        response.headers.setdefault("X-Frame-Options", "DENY")
        response.headers.setdefault("Referrer-Policy", "no-referrer")
        response.headers.setdefault(
            "Content-Security-Policy",
            "default-src 'self'; style-src 'self'; script-src 'self'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none';",
        )
        return response


async def index_page(request: Request) -> FileResponse:
    """Serve the single-page audit dashboard."""
    return FileResponse(STATIC_DIR / "index.html")


async def api_health(request: Request) -> JSONResponse:
    """Health check endpoint."""
    return JSONResponse({"status": "ok", "service": "chatsense-flaw-inspector"})


async def api_audit(request: Request) -> JSONResponse:
    """Run static, DB, behavioral, WCAG, and optional deep Streamlit AppTest checks."""
    deep_param = request.query_params.get("deep", "false").lower() in ("1", "true", "yes")
    if request.method == "POST":
        try:
            body = await request.json()
            if isinstance(body, dict) and "deep" in body:
                deep_param = bool(body["deep"])
        except Exception:
            pass
    report = await asyncio.to_thread(run_full_audit, deep_param)
    return JSONResponse(report)


async def api_probe(request: Request) -> JSONResponse:
    """Probe a running local target URL and optional Chrome DevTools Protocol port."""
    try:
        body = await request.json()
    except Exception:
        return JSONResponse({"ok": False, "error": "Invalid JSON request body."}, status_code=400)
    if not isinstance(body, dict):
        return JSONResponse({"ok": False, "error": "Request body must be a JSON object."}, status_code=400)
    target_url = str(body.get("target_url") or "http://127.0.0.1:8501").strip()
    cdp_url = str(body.get("cdp_url") or "http://127.0.0.1:9222").strip()
    result = await probe_live_target(target_url, cdp_url)
    status = 200 if result.get("ok") else 400
    return JSONResponse(result, status_code=status)


routes = [
    Route("/", index_page, methods=["GET"]),
    Route("/api/health", api_health, methods=["GET"]),
    Route("/api/audit", api_audit, methods=["GET", "POST"]),
    Route("/api/probe", api_probe, methods=["POST"]),
    Mount("/static", StaticFiles(directory=STATIC_DIR), name="static"),
]

app = Starlette(routes=routes)
app.add_middleware(SecurityHeadersMiddleware)
