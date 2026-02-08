"""API routes module."""
from .users import router as users_router
from .workflows import router as workflows_router
from .instances import router as instances_router
from .schedules import router as schedules_router
from .logs import router as logs_router
from .screen import router as screen_router
from .dashboard import router as dashboard_router
from .agents import router as agents_router
from .ai_chat import router as ai_chat_router
from .system import router as system_router
from .admin import router as admin_router
from .recorder import router as recorder_router

__all__ = [
    "users_router",
    "workflows_router",
    "instances_router",
    "schedules_router",
    "logs_router",
    "screen_router",
    "dashboard_router",
    "agents_router",
    "ai_chat_router",
    "system_router",
    "admin_router",
    "recorder_router",
]
