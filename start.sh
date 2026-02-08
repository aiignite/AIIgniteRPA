#!/bin/bash
# ============================================================
# RPA Copilot 一键启动脚本
# 功能：自动释放端口 → 检查依赖 → 启动后端 & 前端
# ============================================================

# 不使用 set -e，各阶段自行处理错误
PROJECT_DIR="$(cd "$(dirname "$0")" && pwd)"
BACKEND_DIR="$PROJECT_DIR/backend"
FRONTEND_DIR="$PROJECT_DIR/frontend"

# ---- 端口配置 ----
FRONTEND_PORT=${FRONTEND_PORT:-3510}
BACKEND_PORT=${BACKEND_PORT:-3515}

# ---- 日志文件 ----
LOG_DIR="$PROJECT_DIR/logs"
mkdir -p "$LOG_DIR"
BACKEND_LOG="$LOG_DIR/backend.log"
FRONTEND_LOG="$LOG_DIR/frontend.log"

# ---- PID 跟踪 ----
BACKEND_PID=""
FRONTEND_PID=""

# ============================================================
# 工具函数
# ============================================================

log_info()  { echo "$(date '+%H:%M:%S') [INFO]  $*"; }
log_warn()  { echo "$(date '+%H:%M:%S') [WARN]  $*"; }
log_error() { echo "$(date '+%H:%M:%S') [ERROR] $*" >&2; }

# 释放指定端口：先 SIGTERM，等1秒后仍在则 SIGKILL
free_port() {
  local port=$1
  local name=${2:-"未知服务"}
  # lsof 可能返回多个 PID（父子进程），用 xargs 去重
  local pids
  pids=$(lsof -ti:"$port" 2>/dev/null | sort -u)
  if [ -z "$pids" ]; then
    return 0
  fi

  log_warn "端口 $port ($name) 被占用，PID: $(echo $pids | tr '\n' ' ')，正在释放..."
  echo "$pids" | xargs kill 2>/dev/null || true
  sleep 1

  # 二次检查
  pids=$(lsof -ti:"$port" 2>/dev/null | sort -u)
  if [ -n "$pids" ]; then
    log_warn "端口 $port 仍被占用，强制终止 (SIGKILL)..."
    echo "$pids" | xargs kill -9 2>/dev/null || true
    sleep 1
  fi

  # 最终确认
  pids=$(lsof -ti:"$port" 2>/dev/null | sort -u)
  if [ -n "$pids" ]; then
    log_error "无法释放端口 $port，请手动处理 PID: $pids"
    return 1
  fi
  log_info "端口 $port 已释放"
}

# 等待端口可用（超时检测）
wait_for_port() {
  local port=$1
  local name=$2
  local max_wait=${3:-30}
  local waited=0

  while [ $waited -lt $max_wait ]; do
    if lsof -ti:"$port" >/dev/null 2>&1; then
      return 0
    fi
    sleep 1
    waited=$((waited + 1))
  done
  return 1
}

# 清理所有子进程
cleanup() {
  echo ""
  log_info "正在停止所有服务..."
  [ -n "$FRONTEND_PID" ] && kill "$FRONTEND_PID" 2>/dev/null
  [ -n "$BACKEND_PID" ]  && kill "$BACKEND_PID"  2>/dev/null
  sleep 1
  # 确保端口释放
  lsof -ti:"$FRONTEND_PORT" 2>/dev/null | xargs kill -9 2>/dev/null || true
  lsof -ti:"$BACKEND_PORT" 2>/dev/null  | xargs kill -9 2>/dev/null || true
  log_info "所有服务已停止"
  exit 0
}

trap cleanup EXIT INT TERM

# ============================================================
# 启动流程
# ============================================================

echo ""
echo "======================================"
echo "  RPA Copilot 启动脚本"
echo "  前端端口: $FRONTEND_PORT"
echo "  后端端口: $BACKEND_PORT"
echo "======================================"
echo ""

# ---- 1. 释放端口 ----
log_info "检查端口占用..."
free_port "$BACKEND_PORT"  "后端" || exit 1
free_port "$FRONTEND_PORT" "前端" || exit 1

# ---- 2. 检查 PostgreSQL ----
log_info "检查 PostgreSQL..."
if ! command -v psql &>/dev/null; then
  log_error "未安装 PostgreSQL，请先安装后重试"
  exit 1
fi

# 测试连接 & 自动创建数据库
if ! PGPASSWORD=postgres psql -U postgres -d rpa_copilot -c '\q' &>/dev/null; then
  log_warn "数据库 rpa_copilot 不存在，正在创建..."
  if PGPASSWORD=postgres createdb -U postgres rpa_copilot 2>/dev/null; then
    log_info "数据库 rpa_copilot 创建成功"
  else
    log_error "无法创建数据库 rpa_copilot"
    exit 1
  fi
else
  log_info "数据库 rpa_copilot 连接正常"
fi

# ---- 3. 安装前端依赖 ----
if [ ! -d "$FRONTEND_DIR/node_modules" ]; then
  log_info "首次运行，安装前端依赖..."
  cd "$FRONTEND_DIR"
  npm install || { log_error "前端依赖安装失败"; exit 1; }
  cd "$PROJECT_DIR"
fi

# ---- 4. 启动后端 ----
log_info "启动后端服务 (端口 $BACKEND_PORT)..."
cd "$BACKEND_DIR"
python3 -m uvicorn main:app \
  --host 0.0.0.0 \
  --port "$BACKEND_PORT" \
  --reload \
  >> "$BACKEND_LOG" 2>&1 &
BACKEND_PID=$!
cd "$PROJECT_DIR"

# 等待后端就绪（最多 15 秒）
log_info "等待后端就绪..."
if wait_for_port "$BACKEND_PORT" "后端" 15; then
  log_info "后端已就绪 (PID: $BACKEND_PID)"
else
  log_error "后端启动超时 (15秒)，请检查日志: $BACKEND_LOG"
  tail -20 "$BACKEND_LOG" 2>/dev/null
  exit 1
fi

# ---- 5. 启动前端 ----
log_info "启动前端服务 (端口 $FRONTEND_PORT)..."
cd "$FRONTEND_DIR"
npx vite --port "$FRONTEND_PORT" --host \
  >> "$FRONTEND_LOG" 2>&1 &
FRONTEND_PID=$!
cd "$PROJECT_DIR"

# 等待前端就绪（最多 30 秒）
log_info "等待前端就绪..."
if wait_for_port "$FRONTEND_PORT" "前端" 30; then
  log_info "前端已就绪 (PID: $FRONTEND_PID)"
else
  log_error "前端启动超时 (30秒)，请检查日志: $FRONTEND_LOG"
  tail -20 "$FRONTEND_LOG" 2>/dev/null
  exit 1
fi

# ---- 启动完成 ----
echo ""
echo "======================================"
echo "  RPA Copilot 启动成功!"
echo ""
echo "  前端:    http://localhost:$FRONTEND_PORT"
echo "  后端:    http://localhost:$BACKEND_PORT"
echo "  API 文档: http://localhost:$BACKEND_PORT/api/docs"
echo ""
echo "  后端日志: $BACKEND_LOG"
echo "  前端日志: $FRONTEND_LOG"
echo ""
echo "  按 Ctrl+C 停止所有服务"
echo "======================================"
echo ""

# 持续等待子进程
wait
