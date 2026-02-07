#!/bin/bash
# RPA Copilot 一键启动脚本

set -e

PROJECT_DIR="$(cd "$(dirname "$0")" && pwd)"
BACKEND_DIR="$PROJECT_DIR/backend"
FRONTEND_DIR="$PROJECT_DIR/frontend"

echo "🤖 RPA Copilot 启动中..."

# 检查 PostgreSQL
if ! command -v psql &>/dev/null; then
  echo "❌ 未安装 PostgreSQL，请先安装"
  exit 1
fi

# 检查数据库
if ! PGPASSWORD=postgres psql -U postgres -d rpa_copilot -c '\q' &>/dev/null; then
  echo "📦 创建数据库 rpa_copilot..."
  PGPASSWORD=postgres createdb -U postgres rpa_copilot 2>/dev/null || true
fi

# 安装前端依赖
if [ ! -d "$FRONTEND_DIR/node_modules" ]; then
  echo "📦 安装前端依赖..."
  cd "$FRONTEND_DIR" && npm install
fi

# 启动后端
echo "🚀 启动后端 (端口 8000)..."
cd "$BACKEND_DIR"
python3 -m uvicorn main:app --host 0.0.0.0 --port 8000 --reload &
BACKEND_PID=$!

# 等待后端就绪
sleep 2

# 启动前端
echo "🎨 启动前端 (端口 3000)..."
cd "$FRONTEND_DIR"
npx vite --port 3000 &
FRONTEND_PID=$!

echo ""
echo "✅ RPA Copilot 已启动!"
echo "   前端: http://localhost:3000"
echo "   后端: http://localhost:8000"
echo "   API 文档: http://localhost:8000/api/docs"
echo ""
echo "按 Ctrl+C 停止所有服务"

# 捕获退出信号
trap "kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; echo '已停止所有服务'" EXIT INT TERM

wait
