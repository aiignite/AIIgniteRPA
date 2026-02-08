#!/bin/bash
# ============================================================
# RPA Agent 客户端启动脚本
#
# 用法：
#   ./start.sh                     # 使用默认配置
#   RPA_AGENT_NAME=my-pc ./start.sh  # 自定义节点名
#
# 环境变量（也可写入 .env 文件）：
#   RPA_AGENT_NAME         - 节点名称（唯一）
#   RPA_AGENT_PORT         - 监听端口，默认 3520
#   RPA_SERVER_URL         - 中控服务器地址
#   RPA_AGENT_TOKEN        - 安全 Token
#   RPA_AGENT_PUBLIC_HOST  - 对外 IP（空则自动检测）
# ============================================================

set -e
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$SCRIPT_DIR"

# 默认端口
PORT="${RPA_AGENT_PORT:-3520}"

echo ""
echo "======================================"
echo "  RPA Agent 客户端启动"
echo "  端口: $PORT"
echo "======================================"
echo ""

# 检查 Python 环境
if [ ! -d "venv" ]; then
    echo "[INFO] 创建虚拟环境..."
    python3 -m venv venv
    source venv/bin/activate
    pip install -r requirements.txt
else
    source venv/bin/activate
fi

# 启动 Agent
exec python -m uvicorn main:app \
    --host 0.0.0.0 \
    --port "$PORT"
