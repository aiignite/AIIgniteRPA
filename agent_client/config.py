"""RPA Agent 客户端配置"""
import os
from pydantic_settings import BaseSettings


class AgentConfig(BaseSettings):
    """Agent 节点配置，可通过环境变量或 .env 文件覆盖。"""

    # ---- Agent 基本信息 ----
    AGENT_NAME: str = "agent-01"
    AGENT_HOST: str = "0.0.0.0"         # Agent 自身监听地址
    AGENT_PORT: int = 3520              # Agent 自身监听端口
    AGENT_DESCRIPTION: str = ""
    AGENT_TAGS: str = ""                # 逗号分隔标签

    # Agent 注册时上报的可达地址（LAN IP）
    # 如为空，启动时自动检测本机 LAN IP
    AGENT_PUBLIC_HOST: str = ""

    # ---- 中控服务器 ----
    SERVER_URL: str = "http://localhost:3515"
    AGENT_TOKEN: str = "change-me"

    # ---- 心跳 ----
    HEARTBEAT_INTERVAL: int = 30        # 秒

    # ---- RPA 引擎 ----
    DEFAULT_ACTION_TIMEOUT: int = 30
    SCREENSHOT_QUALITY: int = 95
    IMAGE_MATCH_THRESHOLD: float = 0.8

    # ---- 文件存储 ----
    DATA_DIR: str = os.path.join(os.path.dirname(__file__), "data")
    SCREENSHOTS_DIR: str = ""
    TEMPLATES_DIR: str = ""

    class Config:
        env_file = ".env"
        env_prefix = "RPA_"

    def __init__(self, **kwargs):
        super().__init__(**kwargs)
        if not self.SCREENSHOTS_DIR:
            self.SCREENSHOTS_DIR = os.path.join(self.DATA_DIR, "screenshots")
        if not self.TEMPLATES_DIR:
            self.TEMPLATES_DIR = os.path.join(self.DATA_DIR, "templates")
        # 确保目录存在
        os.makedirs(self.SCREENSHOTS_DIR, exist_ok=True)
        os.makedirs(self.TEMPLATES_DIR, exist_ok=True)

    @property
    def tags_list(self) -> list[str]:
        if not self.AGENT_TAGS:
            return []
        return [t.strip() for t in self.AGENT_TAGS.split(",") if t.strip()]


config = AgentConfig()
