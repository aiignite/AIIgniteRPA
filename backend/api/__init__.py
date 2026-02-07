"""API routes module."""
from .users import router as users_router
from .workflows import router as workflows_router
from .instances import router as instances_router
from .schedules import router as schedules_router
from .logs import router as logs_router
from .screen import router as screen_router
from .dashboard import router as dashboard_router

__all__ = [
    "users_router",
    "workflows_router",
    "instances_router",
    "schedules_router",
    "logs_router",
    "screen_router",
    "dashboard_router",
]
