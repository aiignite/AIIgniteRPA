"""RPA Copilot - Main FastAPI Application."""
import os
import sys

# Add backend directory to Python path
sys.path.insert(0, os.path.dirname(__file__))

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from config import settings
from database import init_db
from api import (
    users_router,
    workflows_router,
    instances_router,
    schedules_router,
    logs_router,
    screen_router,
    dashboard_router,
)


def create_app() -> FastAPI:
    """Create and configure the FastAPI application."""
    app = FastAPI(
        title=settings.APP_NAME,
        version=settings.APP_VERSION,
        description="RPA Copilot - Intelligent Robotic Process Automation System",
        docs_url="/api/docs",
        redoc_url="/api/redoc",
        redirect_slashes=False,
    )

    # CORS
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.CORS_ORIGINS,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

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

    @app.on_event("startup")
    async def startup():
        """Initialize on startup."""
        init_db()
        print(f"🚀 {settings.APP_NAME} v{settings.APP_VERSION} started")
        print(f"📖 API docs: http://localhost:8000/api/docs")

    @app.get("/api/health")
    def health_check():
        return {
            "status": "healthy",
            "app": settings.APP_NAME,
            "version": settings.APP_VERSION,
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
