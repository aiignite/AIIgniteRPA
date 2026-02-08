"""RPA Agent 客户端 — 主服务入口。

功能：
  1. 启动时自动向中控服务器注册
  2. 后台线程定时发送心跳
  3. 接收中控服务器的工作流执行请求
  4. 在本机执行工作流（pyautogui），并通过 HTTP 回调报告进度
"""
import logging
import socket
import threading
import time
from contextlib import asynccontextmanager
from typing import Dict, List, Optional

import httpx
from fastapi import Depends, FastAPI, Header, HTTPException
from pydantic import BaseModel

try:
    from .config import config
    from .executor import AgentExecutor
except ImportError:
    from config import config  # type: ignore
    from executor import AgentExecutor  # type: ignore

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger("rpa-agent")

# ---- 全局状态 ----
_agent_id: Optional[str] = None
_running_executors: Dict[str, AgentExecutor] = {}


# ---- 工具函数 ----

def _get_lan_ip() -> str:
    """获取本机局域网 IP。"""
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(("8.8.8.8", 80))
        ip = s.getsockname()[0]
        s.close()
        return ip
    except Exception:
        return "127.0.0.1"


def _register() -> Optional[str]:
    """向中控服务器注册本 Agent，返回 agent_id。"""
    public_host = config.AGENT_PUBLIC_HOST or _get_lan_ip()
    payload = {
        "name": config.AGENT_NAME,
        "host": public_host,
        "port": config.AGENT_PORT,
        "description": config.AGENT_DESCRIPTION,
        "tags": config.tags_list,
    }
    headers = {"X-Agent-Token": config.AGENT_TOKEN}
    try:
        resp = httpx.post(
            f"{config.SERVER_URL}/api/agents/register",
            json=payload,
            headers=headers,
            timeout=10,
        )
        if resp.status_code == 200:
            data = resp.json()
            agent_id = data.get("id")
            is_active = data.get("is_active", False)
            status_text = "✅ 已激活" if is_active else "⏳ 待管理员审批"
            logger.info(f"注册成功 → ID: {agent_id}  状态: {status_text}")
            return agent_id
        else:
            logger.error(f"注册失败 [{resp.status_code}]: {resp.text[:200]}")
    except Exception as e:
        logger.error(f"无法连接中控服务器 {config.SERVER_URL}: {e}")
    return None


def _heartbeat_loop() -> None:
    """后台心跳循环。"""
    global _agent_id
    while True:
        time.sleep(config.HEARTBEAT_INTERVAL)
        if not _agent_id:
            # 尝试重新注册
            _agent_id = _register()
            continue

        headers = {"X-Agent-Token": config.AGENT_TOKEN}
        try:
            resp = httpx.post(
                f"{config.SERVER_URL}/api/agents/{_agent_id}/heartbeat",
                headers=headers,
                timeout=5,
            )
            if resp.status_code == 200:
                logger.debug(f"心跳 OK (id={_agent_id})")
            elif resp.status_code == 404:
                logger.warning("Agent 已被删除，重新注册...")
                _agent_id = _register()
            else:
                logger.warning(f"心跳异常 [{resp.status_code}]")
        except Exception as e:
            logger.warning(f"心跳失败: {e}")


# ---- Pydantic 模型 ----

class ExecuteRequest(BaseModel):
    instance_id: str
    nodes: list
    edges: list
    callback_url: str


class StatusResponse(BaseModel):
    agent_id: Optional[str]
    name: str
    running_tasks: int
    platform: str


# ---- FastAPI 生命周期 ----

@asynccontextmanager
async def lifespan(app: FastAPI):
    global _agent_id
    logger.info(f"🤖 RPA Agent [{config.AGENT_NAME}] 正在启动...")
    logger.info(f"   中控服务器: {config.SERVER_URL}")
    logger.info(f"   监听端口: {config.AGENT_PORT}")

    _agent_id = _register()

    hb_thread = threading.Thread(target=_heartbeat_loop, daemon=True)
    hb_thread.start()
    logger.info(f"   心跳间隔: {config.HEARTBEAT_INTERVAL}s")

    yield
    logger.info("Agent 正在关闭...")


# ---- FastAPI App ----

app = FastAPI(
    title=f"RPA Agent - {config.AGENT_NAME}",
    version="1.0.0",
    lifespan=lifespan,
)


def _verify_token(x_agent_token: Optional[str] = Header(None)) -> None:
    if config.AGENT_TOKEN == "change-me":
        return
    if x_agent_token != config.AGENT_TOKEN:
        raise HTTPException(status_code=401, detail="Token 无效")


@app.get("/status", response_model=StatusResponse)
def get_status():
    """返回 Agent 当前状态。"""
    import platform as _platform
    return StatusResponse(
        agent_id=_agent_id,
        name=config.AGENT_NAME,
        running_tasks=len(_running_executors),
        platform=_platform.system(),
    )


@app.post("/execute")
def execute_workflow(
    req: ExecuteRequest,
    _token: None = Depends(_verify_token),
):
    """接收中控派发的工作流并在后台执行。"""
    if req.instance_id in _running_executors:
        raise HTTPException(status_code=409, detail="该实例已在执行中")

    def _run():
        executor = AgentExecutor(
            callback_url=req.callback_url,
            instance_id=req.instance_id,
            agent_token=config.AGENT_TOKEN,
        )
        _running_executors[req.instance_id] = executor
        try:
            executor.execute(req.nodes, req.edges)
        finally:
            _running_executors.pop(req.instance_id, None)

    thread = threading.Thread(target=_run, daemon=True)
    thread.start()

    return {"message": "已开始执行", "instance_id": req.instance_id}


@app.post("/stop/{instance_id}")
def stop_execution(
    instance_id: str,
    _token: None = Depends(_verify_token),
):
    """停止正在执行的工作流。"""
    executor = _running_executors.get(instance_id)
    if not executor:
        raise HTTPException(status_code=404, detail="该实例未在本节点执行")
    executor.stop()
    return {"message": "已发送停止信号"}


# ---- 入口 ----

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "main:app",
        host=config.AGENT_HOST,
        port=config.AGENT_PORT,
        reload=False,
    )
