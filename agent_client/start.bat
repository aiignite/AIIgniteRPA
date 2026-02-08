@echo off
REM ============================================================
REM RPA Agent 客户端启动脚本 (Windows)
REM
REM 用法：
REM   start.bat                          使用默认配置
REM   set RPA_AGENT_NAME=my-pc && start.bat  自定义节点名
REM
REM 环境变量（也可写入 .env 文件）：
REM   RPA_AGENT_NAME         - 节点名称（唯一）
REM   RPA_AGENT_PORT         - 监听端口，默认 3520
REM   RPA_SERVER_URL         - 中控服务器地址
REM   RPA_AGENT_TOKEN        - 安全 Token
REM   RPA_AGENT_PUBLIC_HOST  - 对外 IP（空则自动检测）
REM ============================================================

cd /d "%~dp0"

REM 默认端口
if "%RPA_AGENT_PORT%"=="" set RPA_AGENT_PORT=3520

echo.
echo ======================================
echo   RPA Agent 客户端启动 (Windows)
echo   端口: %RPA_AGENT_PORT%
echo ======================================
echo.

REM 检查 Python
where python >nul 2>&1
if %ERRORLEVEL% neq 0 (
    echo [ERROR] 未找到 Python，请先安装 Python 3.10+ 并加入 PATH
    pause
    exit /b 1
)

REM 创建 / 激活虚拟环境
if not exist "venv" (
    echo [INFO] 创建虚拟环境...
    python -m venv venv
    call venv\Scripts\activate.bat
    pip install -r requirements.txt
) else (
    call venv\Scripts\activate.bat
)

REM 启动 Agent
echo [INFO] 正在启动 Agent 服务...
python -m uvicorn main:app --host 0.0.0.0 --port %RPA_AGENT_PORT%

pause
