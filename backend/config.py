"""Application configuration."""
from pydantic_settings import BaseSettings
from functools import lru_cache
import os


class Settings(BaseSettings):
    """Application settings."""

    APP_NAME: str = "RPA Copilot"
    APP_VERSION: str = "1.0.0"
    DEBUG: bool = True

    # Database
    DATABASE_URL: str = "postgresql://postgres:postgres@localhost:5432/rpa_copilot"

    # CORS
    CORS_ORIGINS: list[str] = ["http://localhost:3000", "http://localhost:5173"]

    # File storage
    UPLOAD_DIR: str = os.path.join(os.path.dirname(__file__), "uploads")
    SCREENSHOTS_DIR: str = os.path.join(os.path.dirname(__file__), "uploads", "screenshots")
    TEMPLATES_DIR: str = os.path.join(os.path.dirname(__file__), "uploads", "templates")

    # RPA Engine
    DEFAULT_ACTION_TIMEOUT: int = 30
    SCREENSHOT_QUALITY: int = 95
    IMAGE_MATCH_THRESHOLD: float = 0.8

    class Config:
        env_file = ".env"


@lru_cache()
def get_settings() -> Settings:
    return Settings()


settings = get_settings()

# Ensure directories exist
for dir_path in [settings.UPLOAD_DIR, settings.SCREENSHOTS_DIR, settings.TEMPLATES_DIR]:
    os.makedirs(dir_path, exist_ok=True)
