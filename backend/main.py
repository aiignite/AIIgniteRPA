"""RPA Copilot - Main FastAPI Application."""
import os
import sys
from contextlib import asynccontextmanager

# Add backend directory to Python path
sys.path.insert(0, os.path.dirname(__file__))

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from config import settings
from database import init_db
from sqlalchemy import text
from api import (
    users_router,
    workflows_router,
    instances_router,
    schedules_router,
    logs_router,
    screen_router,
    dashboard_router,
    agents_router,
    ai_chat_router,
    system_router,
    admin_router,
    recorder_router,
)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """应用生命周期管理（替代已弃用的 on_event）。"""
    # startup
    init_db()
    from engine.scheduler import start_scheduler
    start_scheduler()
    print(f"🚀 {settings.APP_NAME} v{settings.APP_VERSION} started")
    print(f"📖 API docs: http://localhost:3515/api/docs")
    yield
    # shutdown（可在此处清理资源）


import time as _time_mod
_start_time = _time_mod.time()


def create_app() -> FastAPI:
    """Create and configure the FastAPI application."""
    app = FastAPI(
        title=settings.APP_NAME,
        version=settings.APP_VERSION,
        description="RPA Copilot - Intelligent Robotic Process Automation System",
        docs_url="/api/docs",
        redoc_url="/api/redoc",
        redirect_slashes=False,
        lifespan=lifespan,
    )

    # CORS
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.CORS_ORIGINS,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    # 请求性能日志中间件 — 慢请求 (>500ms) 以警告级别输出
    import logging
    _logger = logging.getLogger("rpa.perf")

    @app.middleware("http")
    async def log_request_time(request: Request, call_next):
        import time as _t
        start = _t.perf_counter()
        response = await call_next(request)
        elapsed_ms = (_t.perf_counter() - start) * 1000
        if elapsed_ms > 500:
            _logger.warning(
                "SLOW %s %s %.0fms (status=%d)",
                request.method, request.url.path, elapsed_ms, response.status_code,
            )
        return response

    # Mount static files for screenshots/templates
    app.mount(
        "/uploads",
        StaticFiles(directory=settings.UPLOAD_DIR),
        name="uploads"
    )

    # Register API routers
    app.include_router(users_router)
    app.include_router(dashboard_router)
    app.include_router(workflows_router)
    app.include_router(instances_router)
    app.include_router(schedules_router)
    app.include_router(logs_router)
    app.include_router(screen_router)
    app.include_router(agents_router)
    app.include_router(ai_chat_router)
    app.include_router(system_router)
    app.include_router(admin_router)
    app.include_router(recorder_router)

    @app.get("/api/health")
    def health_check():
        """增强版健康检查：含数据库连通性和运行时信息。"""
        import time
        from database import SessionLocal
        db_ok = False
        try:
            db = SessionLocal()
            db.execute(text("SELECT 1"))
            db.close()
            db_ok = True
        except Exception:
            pass
        return {
            "status": "healthy" if db_ok else "degraded",
            "app": settings.APP_NAME,
            "version": settings.APP_VERSION,
            "database": "connected" if db_ok else "disconnected",
            "uptime_seconds": int(time.time() - _start_time),
        }

    @app.get("/api/actions")
    def list_actions():
        """List all available RPA actions."""
        from engine.actions import action_registry
        return action_registry.get_available_actions()

    return app


app = create_app()


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
