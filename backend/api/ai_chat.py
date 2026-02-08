"""AI 聊天 API - 支持多模型对话，可与流程画布交互。"""
import os
import re
import json
import uuid
import asyncio
from datetime import datetime
from typing import Optional

from fastapi import APIRouter, HTTPException, Depends
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session
import httpx

from database import get_db
from models.ai_config import (
    AIModelConfig as AIModelDB,
    AIAssistantConfig as AIAssistantDB,
    AIChatSession as ChatSessionDB,
    AIChatMessage as ChatMessageDB,
)

router = APIRouter(prefix="/api/ai", tags=["AI Chat"])

# ============ 数据模型 ============

class AIModel(BaseModel):
    """AI 模型配置"""
    model_config = {"protected_namespaces": ()}
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    provider: str  # anthropic | openai | ollama | custom
    api_key: str = ""
    base_url: str = ""
    model_id: str = ""  # 实际模型标识, 如 gpt-4o, claude-sonnet-4-20250514
    is_default: bool = False
    created_at: str = Field(default_factory=lambda: datetime.now().isoformat())

class AIAssistant(BaseModel):
    """AI 助手配置"""
    model_config = {"protected_namespaces": ()}
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    description: str = ""
    model_id: str = ""  # 关联模型 ID
    system_prompt: str = ""
    temperature: float = 0.7
    max_tokens: int = 4096
    is_default: bool = False
    created_at: str = Field(default_factory=lambda: datetime.now().isoformat())

class ChatMessage(BaseModel):
    """聊天消息"""
    role: str  # user | assistant | system
    content: str
    timestamp: str = Field(default_factory=lambda: datetime.now().isoformat())

class ChatRequest(BaseModel):
    """聊天请求"""
    assistant_id: str
    messages: list[ChatMessage]
    canvas_data: Optional[dict] = None  # 画布当前状态 (nodes + edges)

class ChatResponse(BaseModel):
    """聊天响应"""
    message: ChatMessage
    canvas_update: Optional[dict] = None  # 如果 AI 建议更新画布

# ============ 内存存储已替换为数据库 ============

# 载入 workflow nodes 参考文档作为系统 prompt 基础
_workflow_reference = ""
_ref_path = os.path.join(os.path.dirname(__file__), "..", "..", "docs", "rpa-workflow-nodes-reference.md")
if os.path.exists(_ref_path):
    with open(_ref_path, "r", encoding="utf-8") as f:
        _workflow_reference = f.read()

DEFAULT_SYSTEM_PROMPT = f"""你是 RPA Copilot 的流程设计助手。你的职责是帮助用户设计、优化和调试 RPA 自动化流程。

你具备以下能力:
1. 根据用户描述生成完整的 RPA 流程 JSON（节点和连线）
2. 分析当前画布上的流程，提出优化建议
3. 解释流程节点的作用和参数配置
4. 帮助用户排查流程执行中的问题

当用户请求生成或修改流程时，请返回标准的 JSON 格式，用 ```canvas-update 代码块包裹:
```canvas-update
{{
  "action": "replace" | "merge" | "add_nodes",
  "data": {{
    "nodes": [...],
    "edges": [...]
  }}
}}
```

节点参考文档:
{_workflow_reference}

注意事项:
- 所有流程必须以 start 节点开始，end 节点结束
- 节点 ID 使用 类型-序号 格式
- Y 坐标每个节点递增 130
- 回答要简洁专业，避免冗余
"""


def _db_model_to_dict(m: AIModelDB) -> dict:
    """数据库模型转字典"""
    return {
        "id": str(m.id),
        "name": m.name,
        "provider": m.provider,
        "api_key": m.api_key or "",
        "base_url": m.base_url or "",
        "model_id": m.model_id or "",
        "is_default": m.is_default,
        "created_at": m.created_at.isoformat() if m.created_at else "",
    }


def _db_assistant_to_dict(a: AIAssistantDB) -> dict:
    """数据库助手转字典"""
    return {
        "id": str(a.id),
        "name": a.name,
        "description": a.description or "",
        "model_id": a.model_id or "",
        "system_prompt": a.system_prompt or "",
        "temperature": a.temperature,
        "max_tokens": a.max_tokens,
        "is_default": a.is_default,
        "created_at": a.created_at.isoformat() if a.created_at else "",
    }


def _ensure_defaults(db: Session):
    """确保数据库中存在默认模型和助手"""
    # 检查是否有任何模型
    model_count = db.query(AIModelDB).count()
    if model_count == 0:
        defaults = [
            AIModelDB(
                id=uuid.UUID("00000000-0000-0000-0000-000000000001"),
                name="Claude Sonnet",
                provider="anthropic",
                model_id="claude-sonnet-4-20250514",
                base_url="https://api.anthropic.com",
                is_default=True,
            ),
            AIModelDB(
                id=uuid.UUID("00000000-0000-0000-0000-000000000002"),
                name="GPT-4o",
                provider="openai",
                model_id="gpt-4o",
                base_url="https://api.openai.com/v1",
            ),
            AIModelDB(
                id=uuid.UUID("00000000-0000-0000-0000-000000000003"),
                name="Ollama Local",
                provider="ollama",
                model_id="llama3",
                base_url="http://localhost:11434",
            ),
        ]
        for m in defaults:
            db.add(m)
        db.commit()

    assistant_count = db.query(AIAssistantDB).count()
    if assistant_count == 0:
        default_assistant = AIAssistantDB(
            id=uuid.UUID("00000000-0000-0000-0000-000000000010"),
            name="流程设计助手",
            description="帮助你设计、优化和调试 RPA 自动化流程",
            model_id="00000000-0000-0000-0000-000000000001",  # 默认关联 Anthropic
            system_prompt=DEFAULT_SYSTEM_PROMPT,
            is_default=True,
        )
        db.add(default_assistant)
        db.commit()


# ============ 模型管理 API ============

@router.get("/models")
async def list_models(db: Session = Depends(get_db)):
    """获取所有模型配置"""
    _ensure_defaults(db)
    models = db.query(AIModelDB).order_by(AIModelDB.created_at).all()
    return [_db_model_to_dict(m) for m in models]

@router.post("/models")
async def create_model(model: AIModel, db: Session = Depends(get_db)):
    """添加模型配置"""
    db_model = AIModelDB(
        name=model.name,
        provider=model.provider,
        api_key=model.api_key,
        base_url=model.base_url,
        model_id=model.model_id,
        is_default=model.is_default,
    )
    db.add(db_model)
    db.commit()
    db.refresh(db_model)
    return _db_model_to_dict(db_model)

@router.put("/models/{model_id}")
async def update_model(model_id: str, model: AIModel, db: Session = Depends(get_db)):
    """更新模型配置"""
    db_model = db.query(AIModelDB).filter(AIModelDB.id == model_id).first()
    if not db_model:
        raise HTTPException(status_code=404, detail="模型不存在")
    db_model.name = model.name
    db_model.provider = model.provider
    db_model.api_key = model.api_key
    db_model.base_url = model.base_url
    db_model.model_id = model.model_id
    db_model.is_default = model.is_default
    db.commit()
    db.refresh(db_model)
    return _db_model_to_dict(db_model)

@router.delete("/models/{model_id}")
async def delete_model(model_id: str, db: Session = Depends(get_db)):
    """删除模型配置"""
    db_model = db.query(AIModelDB).filter(AIModelDB.id == model_id).first()
    if not db_model:
        raise HTTPException(status_code=404, detail="模型不存在")
    db.delete(db_model)
    db.commit()
    return {"ok": True}

# ============ 助手管理 API ============

@router.get("/assistants")
async def list_assistants(db: Session = Depends(get_db)):
    """获取所有助手"""
    _ensure_defaults(db)
    assistants = db.query(AIAssistantDB).order_by(AIAssistantDB.created_at).all()
    return [_db_assistant_to_dict(a) for a in assistants]

@router.post("/assistants")
async def create_assistant(assistant: AIAssistant, db: Session = Depends(get_db)):
    """创建助手"""
    db_assistant = AIAssistantDB(
        name=assistant.name,
        description=assistant.description,
        model_id=assistant.model_id,
        system_prompt=assistant.system_prompt or DEFAULT_SYSTEM_PROMPT,
        temperature=assistant.temperature,
        max_tokens=assistant.max_tokens,
        is_default=assistant.is_default,
    )
    db.add(db_assistant)
    db.commit()
    db.refresh(db_assistant)
    return _db_assistant_to_dict(db_assistant)

@router.put("/assistants/{assistant_id}")
async def update_assistant(assistant_id: str, assistant: AIAssistant, db: Session = Depends(get_db)):
    """更新助手"""
    db_obj = db.query(AIAssistantDB).filter(AIAssistantDB.id == assistant_id).first()
    if not db_obj:
        raise HTTPException(status_code=404, detail="助手不存在")
    db_obj.name = assistant.name
    db_obj.description = assistant.description
    db_obj.model_id = assistant.model_id
    if assistant.system_prompt:
        db_obj.system_prompt = assistant.system_prompt
    db_obj.temperature = assistant.temperature
    db_obj.max_tokens = assistant.max_tokens
    db_obj.is_default = assistant.is_default
    db.commit()
    db.refresh(db_obj)
    return _db_assistant_to_dict(db_obj)

@router.delete("/assistants/{assistant_id}")
async def delete_assistant(assistant_id: str, db: Session = Depends(get_db)):
    """删除助手"""
    db_obj = db.query(AIAssistantDB).filter(AIAssistantDB.id == assistant_id).first()
    if not db_obj:
        raise HTTPException(status_code=404, detail="助手不存在")
    db.delete(db_obj)
    db.commit()
    return {"ok": True}

# ============ 聊天 API ============

def _find_model_db(db: Session, model_id: str) -> Optional[dict]:
    """从数据库查找模型配置"""
    m = db.query(AIModelDB).filter(AIModelDB.id == model_id).first()
    return _db_model_to_dict(m) if m else None

def _find_assistant_db(db: Session, assistant_id: str) -> Optional[dict]:
    """从数据库查找助手配置"""
    a = db.query(AIAssistantDB).filter(AIAssistantDB.id == assistant_id).first()
    return _db_assistant_to_dict(a) if a else None

def _parse_canvas_update(text: str) -> Optional[dict]:
    """从 AI 响应中解析画布更新指令"""
    import re
    pattern = r'```canvas-update\s*([\s\S]*?)```'
    match = re.search(pattern, text)
    if match:
        try:
            return json.loads(match.group(1))
        except json.JSONDecodeError:
            return None
    return None

async def _call_anthropic(model: dict, messages: list[dict], system_prompt: str, temperature: float, max_tokens: int) -> str:
    """调用 Anthropic API"""
    api_key = model.get("api_key") or os.environ.get("ANTHROPIC_API_KEY", "")
    if not api_key:
        return "⚠️ 未配置 Anthropic API Key，请在模型管理中设置。"

    headers = {
        "x-api-key": api_key,
        "anthropic-version": "2023-06-01",
        "content-type": "application/json",
    }
    body = {
        "model": model.get("model_id", "claude-sonnet-4-20250514"),
        "max_tokens": max_tokens,
        "temperature": temperature,
        "system": system_prompt,
        "messages": [{"role": m["role"], "content": m["content"]} for m in messages if m["role"] != "system"],
    }
    base_url = model.get("base_url", "https://api.anthropic.com").rstrip("/")
    async with httpx.AsyncClient(timeout=120) as client:
        resp = await client.post(f"{base_url}/v1/messages", headers=headers, json=body)
        if resp.status_code != 200:
            return f"⚠️ Anthropic API 错误 ({resp.status_code}): {resp.text[:200]}"
        data = resp.json()
        return data.get("content", [{}])[0].get("text", "无响应内容")

async def _call_openai(model: dict, messages: list[dict], system_prompt: str, temperature: float, max_tokens: int) -> str:
    """调用 OpenAI 兼容 API"""
    api_key = model.get("api_key") or os.environ.get("OPENAI_API_KEY", "")
    if not api_key:
        return "⚠️ 未配置 OpenAI API Key，请在模型管理中设置。"

    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json",
    }
    msgs = [{"role": "system", "content": system_prompt}]
    msgs += [{"role": m["role"], "content": m["content"]} for m in messages if m["role"] != "system"]

    body = {
        "model": model.get("model_id", "gpt-4o"),
        "messages": msgs,
        "temperature": temperature,
        "max_tokens": max_tokens,
    }
    base_url = model.get("base_url", "https://api.openai.com/v1").rstrip("/")
    async with httpx.AsyncClient(timeout=120) as client:
        resp = await client.post(f"{base_url}/chat/completions", headers=headers, json=body)
        if resp.status_code != 200:
            return f"⚠️ OpenAI API 错误 ({resp.status_code}): {resp.text[:200]}"
        data = resp.json()
        return data.get("choices", [{}])[0].get("message", {}).get("content", "无响应内容")

async def _call_ollama(model: dict, messages: list[dict], system_prompt: str, temperature: float, max_tokens: int) -> str:
    """调用 Ollama 本地模型"""
    msgs = [{"role": "system", "content": system_prompt}]
    msgs += [{"role": m["role"], "content": m["content"]} for m in messages if m["role"] != "system"]

    body = {
        "model": model.get("model_id", "llama3"),
        "messages": msgs,
        "stream": False,
        "options": {
            "temperature": temperature,
            "num_predict": max_tokens,
        },
    }
    base_url = model.get("base_url", "http://localhost:11434").rstrip("/")
    try:
        async with httpx.AsyncClient(timeout=120) as client:
            resp = await client.post(f"{base_url}/api/chat", json=body)
            if resp.status_code != 200:
                return f"⚠️ Ollama 错误 ({resp.status_code}): {resp.text[:200]}"
            data = resp.json()
            return data.get("message", {}).get("content", "无响应内容")
    except httpx.ConnectError:
        return "⚠️ 无法连接 Ollama 服务，请确认 Ollama 已启动（默认端口 11434）。"

async def _call_custom(model: dict, messages: list[dict], system_prompt: str, temperature: float, max_tokens: int) -> str:
    """调用自定义模型（OpenAI 兼容格式）"""
    api_key = model.get("api_key", "")
    headers = {"Content-Type": "application/json"}
    if api_key:
        headers["Authorization"] = f"Bearer {api_key}"

    msgs = [{"role": "system", "content": system_prompt}]
    msgs += [{"role": m["role"], "content": m["content"]} for m in messages if m["role"] != "system"]

    body = {
        "model": model.get("model_id", "default"),
        "messages": msgs,
        "temperature": temperature,
        "max_tokens": max_tokens,
    }
    base_url = model.get("base_url", "").rstrip("/")
    if not base_url:
        return "⚠️ 自定义模型未设置 API 地址。"

    try:
        async with httpx.AsyncClient(timeout=120) as client:
            resp = await client.post(f"{base_url}/chat/completions", headers=headers, json=body)
            if resp.status_code != 200:
                return f"⚠️ 自定义 API 错误 ({resp.status_code}): {resp.text[:200]}"
            data = resp.json()
            return data.get("choices", [{}])[0].get("message", {}).get("content", "无响应内容")
    except httpx.ConnectError:
        return f"⚠️ 无法连接到 {base_url}，请检查地址是否正确。"

def _prepare_chat(request: ChatRequest, db: Session):
    """准备聊天请求的通用逻辑，返回 (assistant, model, system_prompt, user_messages, temperature, max_tokens)"""
    _ensure_defaults(db)
    assistant = _find_assistant_db(db, request.assistant_id)
    if not assistant:
        raise HTTPException(status_code=404, detail="助手不存在")

    model = _find_model_db(db, assistant["model_id"])
    if not model:
        raise HTTPException(status_code=404, detail="关联模型不存在，请在模型管理中配置")

    system_prompt = assistant.get("system_prompt", DEFAULT_SYSTEM_PROMPT)

    # 如果包含画布数据，附加到上下文
    user_messages = [m.model_dump() for m in request.messages]
    if request.canvas_data:
        canvas_context = f"\n\n[当前画布状态]\n节点数量: {len(request.canvas_data.get('nodes', []))}\n连线数量: {len(request.canvas_data.get('edges', []))}\n画布 JSON:\n```json\n{json.dumps(request.canvas_data, ensure_ascii=False, indent=2)[:8000]}\n```"
        if user_messages and user_messages[-1]["role"] == "user":
            user_messages[-1]["content"] += canvas_context

    temperature = assistant.get("temperature", 0.7)
    max_tokens = assistant.get("max_tokens", 4096)
    return assistant, model, system_prompt, user_messages, temperature, max_tokens


@router.post("/chat")
async def chat(request: ChatRequest, db: Session = Depends(get_db)):
    """AI 聊天 - 根据助手配置调用对应模型（非流式）"""
    assistant, model, system_prompt, user_messages, temperature, max_tokens = _prepare_chat(request, db)

    provider = model.get("provider", "openai")

    call_map = {
        "anthropic": _call_anthropic,
        "openai": _call_openai,
        "ollama": _call_ollama,
        "custom": _call_custom,
    }

    caller = call_map.get(provider, _call_openai)
    response_text = await caller(model, user_messages, system_prompt, temperature, max_tokens)

    # 解析是否包含画布更新指令
    canvas_update = _parse_canvas_update(response_text)

    return ChatResponse(
        message=ChatMessage(role="assistant", content=response_text),
        canvas_update=canvas_update,
    ).model_dump()


# ============ 流式聊天 API ============

async def _stream_ollama(model: dict, messages: list[dict], system_prompt: str, temperature: float, max_tokens: int):
    """Ollama 流式输出"""
    msgs = [{"role": "system", "content": system_prompt}]
    msgs += [{"role": m["role"], "content": m["content"]} for m in messages if m["role"] != "system"]

    body = {
        "model": model.get("model_id", "llama3"),
        "messages": msgs,
        "stream": True,
        "options": {
            "temperature": temperature,
            "num_predict": max_tokens,
        },
    }
    base_url = model.get("base_url", "http://localhost:11434").rstrip("/")
    try:
        async with httpx.AsyncClient(timeout=300) as client:
            async with client.stream("POST", f"{base_url}/api/chat", json=body) as resp:
                if resp.status_code != 200:
                    yield f"data: {json.dumps({'error': f'Ollama 错误 ({resp.status_code})'})}\n\n"
                    return
                async for line in resp.aiter_lines():
                    if not line.strip():
                        continue
                    try:
                        chunk = json.loads(line)
                        token = chunk.get("message", {}).get("content", "")
                        done = chunk.get("done", False)
                        if token:
                            yield f"data: {json.dumps({'token': token})}\n\n"
                        if done:
                            return
                    except json.JSONDecodeError:
                        continue
    except httpx.ConnectError:
        yield f"data: {json.dumps({'error': '无法连接 Ollama 服务'})}\n\n"


async def _stream_openai(model: dict, messages: list[dict], system_prompt: str, temperature: float, max_tokens: int):
    """OpenAI 兼容 API 流式输出"""
    api_key = model.get("api_key") or os.environ.get("OPENAI_API_KEY", "")
    if not api_key:
        yield f"data: {json.dumps({'error': '未配置 OpenAI API Key'})}\n\n"
        return

    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json",
    }
    msgs = [{"role": "system", "content": system_prompt}]
    msgs += [{"role": m["role"], "content": m["content"]} for m in messages if m["role"] != "system"]

    body = {
        "model": model.get("model_id", "gpt-4o"),
        "messages": msgs,
        "temperature": temperature,
        "max_tokens": max_tokens,
        "stream": True,
    }
    base_url = model.get("base_url", "https://api.openai.com/v1").rstrip("/")
    try:
        async with httpx.AsyncClient(timeout=300) as client:
            async with client.stream("POST", f"{base_url}/chat/completions", headers=headers, json=body) as resp:
                if resp.status_code != 200:
                    yield f"data: {json.dumps({'error': f'OpenAI API 错误 ({resp.status_code})'})}\n\n"
                    return
                async for line in resp.aiter_lines():
                    line = line.strip()
                    if not line or not line.startswith("data: "):
                        continue
                    data_str = line[6:]
                    if data_str == "[DONE]":
                        return
                    try:
                        chunk = json.loads(data_str)
                        delta = chunk.get("choices", [{}])[0].get("delta", {})
                        token = delta.get("content", "")
                        if token:
                            yield f"data: {json.dumps({'token': token})}\n\n"
                    except json.JSONDecodeError:
                        continue
    except httpx.ConnectError:
        yield f"data: {json.dumps({'error': f'无法连接到 {base_url}'})}\n\n"


async def _stream_anthropic(model: dict, messages: list[dict], system_prompt: str, temperature: float, max_tokens: int):
    """Anthropic API 流式输出"""
    api_key = model.get("api_key") or os.environ.get("ANTHROPIC_API_KEY", "")
    if not api_key:
        yield f"data: {json.dumps({'error': '未配置 Anthropic API Key'})}\n\n"
        return

    headers = {
        "x-api-key": api_key,
        "anthropic-version": "2023-06-01",
        "content-type": "application/json",
    }
    body = {
        "model": model.get("model_id", "claude-sonnet-4-20250514"),
        "max_tokens": max_tokens,
        "temperature": temperature,
        "system": system_prompt,
        "messages": [{"role": m["role"], "content": m["content"]} for m in messages if m["role"] != "system"],
        "stream": True,
    }
    base_url = model.get("base_url", "https://api.anthropic.com").rstrip("/")
    try:
        async with httpx.AsyncClient(timeout=300) as client:
            async with client.stream("POST", f"{base_url}/v1/messages", headers=headers, json=body) as resp:
                if resp.status_code != 200:
                    yield f"data: {json.dumps({'error': f'Anthropic API 错误 ({resp.status_code})'})}\n\n"
                    return
                async for line in resp.aiter_lines():
                    line = line.strip()
                    if not line or not line.startswith("data: "):
                        continue
                    data_str = line[6:]
                    try:
                        chunk = json.loads(data_str)
                        event_type = chunk.get("type", "")
                        if event_type == "content_block_delta":
                            token = chunk.get("delta", {}).get("text", "")
                            if token:
                                yield f"data: {json.dumps({'token': token})}\n\n"
                        elif event_type == "message_stop":
                            return
                    except json.JSONDecodeError:
                        continue
    except httpx.ConnectError:
        yield f"data: {json.dumps({'error': f'无法连接到 {base_url}'})}\n\n"


@router.post("/chat/stream")
async def chat_stream(request: ChatRequest, db: Session = Depends(get_db)):
    """AI 聊天 - 流式输出 (SSE)"""
    assistant, model, system_prompt, user_messages, temperature, max_tokens = _prepare_chat(request, db)

    provider = model.get("provider", "openai")

    stream_map = {
        "anthropic": _stream_anthropic,
        "openai": _stream_openai,
        "ollama": _stream_ollama,
        "custom": _stream_openai,  # 自定义使用 OpenAI 兼容格式
    }

    streamer = stream_map.get(provider, _stream_openai)

    async def event_generator():
        full_text = ""
        async for chunk in streamer(model, user_messages, system_prompt, temperature, max_tokens):
            # 提取 token 用于累积完整文本
            try:
                payload = json.loads(chunk.replace("data: ", "").strip())
                if "token" in payload:
                    full_text += payload["token"]
            except (json.JSONDecodeError, ValueError):
                pass
            yield chunk

        # 流结束后发送完整响应和画布更新
        canvas_update = _parse_canvas_update(full_text)
        done_payload = {
            "done": True,
            "full_text": full_text,
            "canvas_update": canvas_update,
            "timestamp": datetime.now().isoformat(),
        }
        yield f"data: {json.dumps(done_payload, ensure_ascii=False)}\n\n"

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )


# ============ 聊天历史 API ============

@router.get("/sessions")
async def list_sessions(assistant_id: Optional[str] = None, db: Session = Depends(get_db)):
    """获取聊天会话列表"""
    query = db.query(ChatSessionDB).order_by(ChatSessionDB.updated_at.desc())
    if assistant_id:
        query = query.filter(ChatSessionDB.assistant_id == assistant_id)
    sessions = query.limit(50).all()
    return [
        {
            "id": str(s.id),
            "assistant_id": s.assistant_id,
            "title": s.title,
            "created_at": s.created_at.isoformat() if s.created_at else "",
            "updated_at": s.updated_at.isoformat() if s.updated_at else "",
        }
        for s in sessions
    ]


@router.post("/sessions")
async def create_session(data: dict, db: Session = Depends(get_db)):
    """创建新的聊天会话"""
    session = ChatSessionDB(
        assistant_id=data.get("assistant_id", ""),
        title=data.get("title", "新对话"),
    )
    db.add(session)
    db.commit()
    db.refresh(session)
    return {
        "id": str(session.id),
        "assistant_id": session.assistant_id,
        "title": session.title,
        "created_at": session.created_at.isoformat(),
    }


@router.delete("/sessions/{session_id}")
async def delete_session(session_id: str, db: Session = Depends(get_db)):
    """删除聊天会话（级联删除消息）"""
    session = db.query(ChatSessionDB).filter(ChatSessionDB.id == session_id).first()
    if not session:
        raise HTTPException(status_code=404, detail="会话不存在")
    db.delete(session)
    db.commit()
    return {"ok": True}


@router.get("/sessions/{session_id}/messages")
async def get_session_messages(session_id: str, db: Session = Depends(get_db)):
    """获取会话的所有消息"""
    messages = (
        db.query(ChatMessageDB)
        .filter(ChatMessageDB.session_id == session_id)
        .order_by(ChatMessageDB.created_at)
        .all()
    )
    return [
        {
            "id": str(m.id),
            "role": m.role,
            "content": m.content,
            "created_at": m.created_at.isoformat() if m.created_at else "",
        }
        for m in messages
    ]


@router.post("/sessions/{session_id}/messages")
async def save_message(session_id: str, data: dict, db: Session = Depends(get_db)):
    """保存聊天消息到会话"""
    session = db.query(ChatSessionDB).filter(ChatSessionDB.id == session_id).first()
    if not session:
        raise HTTPException(status_code=404, detail="会话不存在")

    msg = ChatMessageDB(
        session_id=uuid.UUID(session_id),
        role=data.get("role", "user"),
        content=data.get("content", ""),
    )
    db.add(msg)

    # 如果是首条用户消息，更新会话标题
    msg_count = db.query(ChatMessageDB).filter(ChatMessageDB.session_id == session_id).count()
    if msg_count == 0 and data.get("role") == "user":
        title = data.get("content", "")[:50]
        session.title = title

    session.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(msg)

    return {
        "id": str(msg.id),
        "role": msg.role,
        "content": msg.content,
        "created_at": msg.created_at.isoformat(),
    }
