#!/bin/bash

##############################################
# AI-Driven Project Delivery System
# Node.js Middleware Startup Script
##############################################

echo "=========================================="
echo "启动Node.js中间层服务..."
echo "=========================================="

# Color codes
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

# Project root directory
PROJECT_ROOT="$(cd "$(dirname "$0")/.." && pwd)"
MIDDLEWARE_DIR="$PROJECT_ROOT/nodejs-middleware"

# Check if middleware directory exists
if [ ! -d "$MIDDLEWARE_DIR" ]; then
    echo -e "${RED}错误: nodejs-middleware目录不存在${NC}"
    exit 1
fi

cd "$MIDDLEWARE_DIR"

# Check if .env file exists
if [ ! -f ".env" ]; then
    echo -e "${YELLOW}警告: .env文件不存在${NC}"
    if [ -f ".env.example" ]; then
        echo "正在从.env.example创建.env文件..."
        cp .env.example .env
        echo -e "${YELLOW}请编辑.env文件配置AI API Keys${NC}"
    else
        echo -e "${RED}错误: .env.example文件也不存在${NC}"
        exit 1
    fi
fi

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo -e "${RED}错误: 未安装Node.js${NC}"
    exit 1
fi

# Check if npm is installed
if ! command -v npm &> /dev/null; then
    echo -e "${RED}错误: 未安装npm${NC}"
    exit 1
fi

# Check if node_modules exists
if [ ! -d "node_modules" ]; then
    echo "安装依赖..."
    npm install
    if [ $? -ne 0 ]; then
        echo -e "${RED}依赖安装失败${NC}"
        exit 1
    fi
fi

# Check if PID file exists (service already running)
PID_FILE="$MIDDLEWARE_DIR/middleware.pid"
if [ -f "$PID_FILE" ]; then
    PID=$(cat "$PID_FILE")
    if ps -p $PID > /dev/null 2>&1; then
        echo -e "${YELLOW}中间层服务已在运行 (PID: $PID)${NC}"
        echo "如需重启，请先运行: ./scripts/stop-middleware.sh"
        exit 0
    else
        # PID file exists but process is not running, remove stale PID file
        rm "$PID_FILE"
    fi
fi

echo ""
echo "启动Node.js服务..."
echo "端口: 3000"
echo "WebSocket测试: http://localhost:3000/ws-test.html"
echo ""

# Start Node.js in background
nohup npm run dev > logs/middleware.log 2>&1 &
MIDDLEWARE_PID=$!

# Save PID to file
echo $MIDDLEWARE_PID > "$PID_FILE"

# Wait a bit and check if process is still running
sleep 3
if ps -p $MIDDLEWARE_PID > /dev/null 2>&1; then
    echo -e "${GREEN}✓ 中间层服务启动成功 (PID: $MIDDLEWARE_PID)${NC}"
    echo "日志文件: nodejs-middleware/logs/middleware.log"
    echo ""
    echo "查看日志: tail -f nodejs-middleware/logs/middleware.log"
else
    echo -e "${RED}✗ 中间层服务启动失败${NC}"
    echo "查看日志: cat nodejs-middleware/logs/middleware.log"
    rm "$PID_FILE"
    exit 1
fi
