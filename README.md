# RPA Copilot 🤖

智能流程自动化 (Robotic Process Automation) 系统，提供可视化的流程编排、定时执行、屏幕元素识别等能力。

## 功能特性

- **仪表盘** - 系统运行概览、执行趋势图、最近日志
- **流程管理** - 可视化流程编排、节点拖拽、流程复制
- **运行实例** - 实时查看流程执行状态、进度、日志
- **定时任务** - Cron 表达式配置、任务启停、运行历史
- **执行日志** - 多级别日志查询、时间范围筛选
- **元素库** - 屏幕截图、元素识别、元素管理
- **系统设置** - AI 模型配置、RPA 引擎参数

## 技术栈

| 层级 | 技术 |
|------|------|
| 前端 | React 18 + TypeScript + MUI 5 + Vite |
| 后端 | FastAPI + SQLAlchemy + Pydantic |
| 数据库 | PostgreSQL |
| 图表 | Recharts |
| RPA 引擎 | PyAutoGUI + OpenCV |

## 快速开始

### 前置要求

- Node.js 18+
- Python 3.10+
- PostgreSQL 14+

### 一键启动

```bash
bash start.sh
```

### 手动启动

```bash
# 终端1: 后端
cd backend
pip install -r requirements.txt
python -m uvicorn main:app --port 8000 --reload

# 终端2: 前端
cd frontend
npm install
npx vite --port 3000
```

### 访问

- 前端界面: http://localhost:3000
- API 文档: http://localhost:8000/api/docs

## 项目结构

```
├── backend/              # FastAPI 后端
│   ├── api/              # 路由处理
│   ├── engine/           # RPA 执行引擎
│   ├── models/           # SQLAlchemy 模型
│   ├── schemas/          # Pydantic 数据模式
│   └── uploads/          # 截图/模板存储
├── frontend/             # React 前端
│   └── src/
│       ├── api/          # API 调用层
│       ├── components/   # 公共组件
│       └── pages/        # 页面组件 (8 个)
├── start.sh              # 一键启动脚本
├── create_demo.py        # 创建演示数据
└── write_file.py         # 页面文件生成器
```

## API 端点

| 模块 | 端点 | 说明 |
|------|------|------|
| 流程 | `/api/workflows/` | CRUD + 复制 |
| 实例 | `/api/instances/` | 列表、创建、停止、删除 |
| 计划 | `/api/schedules/` | CRUD + 启停 |
| 日志 | `/api/logs/` | 查询 + 统计 |
| 屏幕 | `/api/screen/` | 截图、区域捕获、元素识别 |
| 仪表盘 | `/api/dashboard/` | 统计、趋势、最近记录 |

## License

MIT
