# RPA Agent 远程执行系统

## 概述

Agent 系统允许将 RPA 工作流分发到局域网内的多台计算机执行，实现分布式自动化。

```
┌──────────────────────┐     HTTP      ┌─────────────────────┐
│   中控服务器 (3515)   │ ◄──────────► │  Agent 客户端 (3520) │
│  - 工作流管理         │   注册/心跳   │  - 接收工作流        │
│  - 任务调度           │   派发/回调   │  - 执行 RPA 动作     │
│  - 结果汇总           │              │  - 上报执行状态      │
│  - Web 管理界面       │              │  - 独立部署          │
└──────────────────────┘              └─────────────────────┘
```

## 架构

### 通信流程

1. **Agent 注册**: Agent 启动后向中控 `POST /api/agents/register` 注册自身
2. **管理员审批**: 在 Web 界面审批 Agent，标记为 `is_active=true`
3. **心跳维持**: Agent 每 30 秒发送心跳 `POST /api/agents/{id}/heartbeat`
4. **工作流派发**: 中控向 Agent `POST http://agent:port/execute` 发送工作流
5. **进度回调**: Agent 通过 `POST /api/instances/{id}/agent-callback` 上报状态
6. **停止控制**: 中控向 Agent `POST http://agent:port/stop/{instance_id}` 发送停止

### 安全机制

- **Agent Token**: 所有 Agent 通信使用 `X-Agent-Token` 头部验证
- **审批机制**: 新 Agent 需管理员审批才能接收任务
- **JWT 认证**: Web 管理接口使用 JWT Token 认证

## API 接口

### 中控端

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/agents/` | 列出所有 Agent |
| POST | `/api/agents/register` | Agent 注册（需 Token） |
| POST | `/api/agents/{id}/heartbeat` | Agent 心跳（需 Token） |
| POST | `/api/agents/{id}/approve` | 审批 Agent（需管理员 JWT） |
| POST | `/api/agents/{id}/check` | 连通性探测（需管理员 JWT） |
| DELETE | `/api/agents/{id}` | 删除 Agent（需管理员 JWT） |
| GET | `/api/agents/download/package` | 下载 Agent 安装包 |
| POST | `/api/instances/{id}/agent-callback` | Agent 回调（需 Token） |

### Agent 端

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/status` | 查询 Agent 状态 |
| POST | `/execute` | 接收工作流执行（需 Token） |
| POST | `/stop/{instance_id}` | 停止执行（需 Token） |

## 部署指南

### 1. 下载安装包

在 Web 管理界面的**执行节点**页面，点击**"下载 Agent 安装包"**按钮。

### 2. 部署到目标机器

**Windows:**
```bat
:: 解压 agent_client.zip
:: 设置环境变量
set RPA_SERVER_URL=http://中控服务器IP:3515
set RPA_AGENT_TOKEN=your-token
set RPA_AGENT_NAME=office-pc-01
:: 双击运行
start.bat
```

**macOS / Linux:**
```bash
# 解压
unzip agent_client.zip
cd agent_client
chmod +x start.sh

# 配置并启动
RPA_SERVER_URL=http://中控服务器IP:3515 \
RPA_AGENT_TOKEN=your-token \
RPA_AGENT_NAME=office-pc-01 \
./start.sh
```

### 3. 环境变量

| 变量名 | 说明 | 默认值 |
|--------|------|--------|
| `RPA_AGENT_NAME` | 节点名称（唯一） | 机器 hostname |
| `RPA_AGENT_PORT` | 监听端口 | 3520 |
| `RPA_AGENT_PUBLIC_HOST` | 对外 IP 地址 | 自动检测 |
| `RPA_SERVER_URL` | 中控服务器地址 | http://localhost:3515 |
| `RPA_AGENT_TOKEN` | 安全 Token | change-me |
| `RPA_HEARTBEAT_INTERVAL` | 心跳间隔（秒） | 30 |

### 4. 审批 Agent

1. 打开 Web 管理界面 → 执行节点
2. 找到状态为 `pending` 的新 Agent
3. 点击审批按钮

### 5. 使用 Agent 执行工作流

- **手动运行**: 工作流编辑器 → 运行 → 选择执行节点
- **定时任务**: 新建/编辑定时任务 → 选择执行节点

## 文件结构

```
agent_client/
├── README.md           # 安装说明
├── start.bat           # Windows 启动脚本
├── start.sh            # macOS/Linux 启动脚本
├── requirements.txt    # Python 依赖
├── config.py           # 配置管理（环境变量）
├── main.py             # FastAPI 服务入口
├── executor.py         # 工作流执行器
├── actions.py          # RPA 动作库（16种动作+图像识别）
└── __init__.py
```

## 后端变更文件

| 文件 | 变更内容 |
|------|----------|
| `backend/api/agents.py` | Token 校验、删除、连通性探测、安装包下载 |
| `backend/api/instances.py` | 远程派发、Agent 回调、远程停止 |
| `backend/api/schedules.py` | 定时任务绑定 Agent |
| `backend/engine/scheduler.py` | 调度器远程派发 |
| `backend/models/schedule.py` | schedule.agent_id 外键 |
| `backend/schemas/schedule.py` | agent_id/agent_name 字段 |
| `backend/config.py` | BACKEND_EXTERNAL_URL |
| `backend/migrations/20260208_add_agent_to_schedule.sql` | 数据库迁移 |

## 前端变更文件

| 文件 | 变更内容 |
|------|----------|
| `frontend/src/api/index.ts` | Agent API（delete/check/download） |
| `frontend/src/pages/Agents.tsx` | 完整管理页面（删除/检测/自动刷新） |
| `frontend/src/pages/Schedules.tsx` | 执行节点列 + Agent 下拉选择 |
| `frontend/src/pages/WorkflowEditor.tsx` | 运行时选择 Agent（已有） |
| `frontend/src/pages/Instances.tsx` | 显示执行节点（已有） |
