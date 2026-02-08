# RPA Copilot 🤖

智能流程自动化 (Robotic Process Automation) 系统，提供可视化的流程编排、定时执行、屏幕元素识别等能力。

## 功能特性

### 核心功能
- **仪表盘** - 系统运行概览、执行趋势图、最近日志
- **流程管理** - 可视化流程编排、节点拖拽、流程复制、JSON 导入导出
- **运行实例** - 实时查看流程执行状态、进度、日志
- **定时任务** - Cron 表达式配置、任务启停、运行历史
- **执行日志** - 多级别日志查询、时间范围筛选
- **元素库** - 屏幕截图、元素识别、元素管理、图像浏览器
- **用户认证** - 登录/注册、JWT 令牌、权限管理
- **主题切换** - 支持明暗主题切换

### RPA 引擎
- **屏幕操作** - 截图、区域捕获、坐标定位
- **图像识别** - OpenCV 模板匹配、元素定位
- **自动化动作** - 鼠标点击、键盘输入、拖拽、等待等
- **流程编排** - 可视化节点编辑、连线、属性配置

## 技术栈

### 前端
| 技术 | 版本 | 用途 |
|------|------|------|
| React | 18.2+ | UI 框架 |
| TypeScript | 5.2+ | 类型安全 |
| Material-UI | 5.15+ | UI 组件库 |
| Vite | 5.0+ | 构建工具 |
| React Router | 6.21+ | 路由管理 |
| ReactFlow | 11.10+ | 流程图编辑器 |
| Recharts | 2.10+ | 数据可视化 |
| Zustand | 4.4+ | 状态管理 |
| Axios | 1.6+ | HTTP 客户端 |

### 后端
| 技术 | 版本 | 用途 |
|------|------|------|
| FastAPI | 0.104+ | Web 框架 |
| SQLAlchemy | 2.0+ | ORM |
| Pydantic | 2.5+ | 数据验证 |
| Alembic | 1.13+ | 数据库迁移 |
| PostgreSQL | 14+ | 数据库 |
| APScheduler | 3.10+ | 定时任务调度 |
| WebSockets | 12.0+ | 实时通信 |

### RPA 引擎
| 技术 | 版本 | 用途 |
|------|------|------|
| PyAutoGUI | 0.9+ | 屏幕自动化 |
| OpenCV | 4.8+ | 图像识别 |
| Pillow | 10.1+ | 图像处理 |

### 认证与安全
- python-jose - JWT 令牌处理
- passlib + bcrypt - 密码哈希

## 快速开始

### 前置要求

- Node.js 18+
- Python 3.10+
- PostgreSQL 14+

### 环境配置

1. **复制环境变量模板**
   ```bash
   cp backend/.env.example backend/.env
   ```

2. **配置数据库**
   ```bash
   # 创建数据库
   createdb -U postgres rpa_copilot

   # 编辑 backend/.env，修改数据库连接信息
   DATABASE_URL=postgresql://postgres:postgres@localhost:5432/rpa_copilot
   ```

### 一键启动

```bash
bash start.sh
```

### 手动启动

```bash
# 终端1: 后端
cd backend
pip install -r requirements.txt
python -m uvicorn main:app --host 0.0.0.0 --port 8000 --reload

# 终端2: 前端
cd frontend
npm install
npm run dev
```

### 访问

- 前端界面: http://localhost:3510
- API 文档: http://localhost:3515/api/docs
- 健康检查: http://localhost:3515/api/health

## 项目结构

```
├── backend/                      # FastAPI 后端
│   ├── api/                      # API 路由
│   │   ├── __init__.py
│   │   ├── dashboard.py          # 仪表盘 API
│   │   ├── instances.py          # 运行实例 API
│   │   ├── logs.py               # 日志 API
│   │   ├── schedules.py          # 定时任务 API
│   │   ├── screen.py             # 屏幕操作 API
│   │   ├── users.py              # 用户认证 API
│   │   └── workflows.py          # 流程管理 API
│   ├── engine/                   # RPA 执行引擎
│   │   ├── __init__.py
│   │   ├── actions.py            # RPA 动作定义
│   │   ├── executor.py           # 流程执行器
│   │   └── image_recognition.py  # 图像识别
│   ├── models/                   # SQLAlchemy 模型
│   │   ├── element.py            # 元素模型
│   │   ├── instance.py           # 实例模型
│   │   ├── log.py                # 日志模型
│   │   ├── schedule.py           # 定时模型
│   │   ├── user.py               # 用户模型
│   │   └── workflow.py           # 流程模型
│   ├── schemas/                  # Pydantic 数据模式
│   │   ├── element.py
│   │   ├── instance.py
│   │   ├── log.py
│   │   ├── schedule.py
│   │   ├── user.py
│   │   └── workflow.py
│   ├── uploads/                  # 文件存储
│   │   ├── screenshots/          # 截图目录
│   │   └── templates/            # 模板目录
│   ├── .env.example              # 环境变量模板
│   ├── auth.py                   # JWT 认证
│   ├── config.py                 # 配置管理
│   ├── database.py               # 数据库连接
│   ├── main.py                   # FastAPI 应用入口
│   └── requirements.txt          # Python 依赖
├── frontend/                     # React 前端
│   ├── src/
│   │   ├── api/                  # API 调用层
│   │   │   └── index.ts
│   │   ├── components/           # 公共组件
│   │   │   ├── CaptureOverlay.tsx       # 屏幕捕获遮罩
│   │   │   ├── CronPicker.tsx          # Cron 表达式选择器
│   │   │   ├── ImageBrowser.tsx        # 图像浏览器
│   │   │   ├── Layout.tsx              # 主布局
│   │   │   └── WorkflowScreenshots.tsx  # 流程截图
│   │   ├── pages/                # 页面组件
│   │   │   ├── Dashboard.tsx           # 仪表盘
│   │   │   ├── Elements.tsx            # 元素库
│   │   │   ├── Instances.tsx           # 运行实例
│   │   │   ├── Logs.tsx                # 执行日志
│   │   │   ├── Login.tsx               # 登录页
│   │   │   ├── Schedules.tsx           # 定时任务
│   │   │   ├── Settings.tsx            # 系统设置
│   │   │   ├── WorkflowEditor.tsx      # 流程编辑器
│   │   │   └── Workflows.tsx           # 流程列表
│   │   ├── App.tsx               # 应用入口
│   │   ├── main.tsx              # 主入口
│   │   └── theme.ts              # 主题配置
│   ├── index.html
│   ├── package.json
│   ├── tsconfig.json
│   └── vite.config.ts
├── docs/                         # 文档
│   └── rpa-workflow-nodes-reference.md  # 流程节点参考
├── .github/                      # GitHub 配置
│   └── copilot-instructions.md
├── .gitignore
├── README.md
└── start.sh                      # 一键启动脚本
```

## API 端点

| 模块 | 端点 | 说明 |
|------|------|------|
| **认证** | `POST /api/users/login` | 用户登录 |
| | `POST /api/users/register` | 用户注册 |
| **仪表盘** | `GET /api/dashboard` | 统计概览 |
| | `GET /api/dashboard/trends` | 执行趋势 |
| | `GET /api/dashboard/recent` | 最近记录 |
| **流程** | `GET /api/workflows/` | 流程列表 |
| | `POST /api/workflows/` | 创建流程 |
| | `GET /api/workflows/{id}` | 获取流程 |
| | `PUT /api/workflows/{id}` | 更新流程 |
| | `DELETE /api/workflows/{id}` | 删除流程 |
| | `POST /api/workflows/{id}/copy` | 复制流程 |
| | `POST /api/workflows/{id}/run` | 运行流程 |
| **实例** | `GET /api/instances/` | 实例列表 |
| | `GET /api/instances/{id}` | 获取实例 |
| | `POST /api/instances/stop/{id}` | 停止实例 |
| | `DELETE /api/instances/{id}` | 删除实例 |
| **计划** | `GET /api/schedules/` | 计划列表 |
| | `POST /api/schedules/` | 创建计划 |
| | `PUT /api/schedules/{id}` | 更新计划 |
| | `DELETE /api/schedules/{id}` | 删除计划 |
| | `POST /api/schedules/{id}/toggle` | 启停计划 |
| **日志** | `GET /api/logs/` | 日志列表 |
| | `GET /api/logs/stats` | 日志统计 |
| **屏幕** | `POST /api/screen/capture` | 全屏截图 |
| | `POST /api/screen/region` | 区域截图 |
| | `POST /api/screen/find` | 元素识别 |
| **系统** | `GET /api/health` | 健康检查 |
| | `GET /api/actions` | 可用动作列表 |

## 开发

### 数据库迁移

```bash
cd backend

# 生成迁移
alembic revision --autogenerate -m "description"

# 执行迁移
alembic upgrade head
```

### 前端构建

```bash
cd frontend

# 开发模式
npm run dev

# 生产构建
npm run build

# 预览构建
npm run preview
```

## 流程节点类型

系统支持多种 RPA 节点类型，详细说明请参考 [流程节点参考文档](docs/rpa-workflow-nodes-reference.md)。

## License

MIT
