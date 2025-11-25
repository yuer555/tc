#!/bin/bash

##############################################
# AI-Driven Project Delivery System
# Frontend Startup Script
##############################################

echo "=========================================="
echo "启动Vue 3前端服务..."
echo "=========================================="

# Color codes
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

# Project root directory
PROJECT_ROOT="$(cd "$(dirname "$0")/.." && pwd)"
FRONTEND_DIR="$PROJECT_ROOT/frontend"

# Check if frontend directory exists
if [ ! -d "$FRONTEND_DIR" ]; then
    echo -e "${RED}错误: frontend目录不存在${NC}"
    exit 1
fi

cd "$FRONTEND_DIR"

# Check if package.json exists
if [ ! -f "package.json" ]; then
    echo -e "${RED}错误: package.json 配置文件不存在${NC}"
    exit 1
fi

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo -e "${RED}错误: 未安装Node.js${NC}"
    echo "请先安装Node.js (>= 18.0.0)"
    exit 1
fi

# Check if npm is installed
if ! command -v npm &> /dev/null; then
    echo -e "${RED}错误: 未安装npm${NC}"
    echo "请先安装npm (>= 9.0.0)"
    exit 1
fi

echo -e "${GREEN}✓ Node.js: $(node --version)${NC}"
echo -e "${GREEN}✓ npm: $(npm --version)${NC}"

# Check if PID file exists (service already running)
PID_FILE="$FRONTEND_DIR/frontend.pid"
if [ -f "$PID_FILE" ]; then
    PID=$(cat "$PID_FILE")
    if ps -p $PID > /dev/null 2>&1; then
        echo -e "${YELLOW}前端服务已在运行 (PID: $PID)${NC}"
        echo "如需重启，请先运行: ./scripts/stop-frontend.sh"
        exit 0
    else
        # PID file exists but process is not running, remove stale PID file
        rm "$PID_FILE"
    fi
fi

# Create logs directory if it doesn't exist
mkdir -p logs

echo ""
echo "检查依赖..."

# Check if node_modules exists, if not install dependencies
if [ ! -d "node_modules" ]; then
    echo "正在安装依赖..."
    npm install

    if [ $? -ne 0 ]; then
        echo -e "${RED}✗ 依赖安装失败${NC}"
        exit 1
    fi
    echo -e "${GREEN}✓ 依赖安装成功${NC}"
else
    echo -e "${GREEN}✓ 依赖已安装${NC}"
fi

echo ""
echo "启动开发服务器..."
echo "端口: 5173"
echo "访问地址: http://localhost:5173"
echo ""

# Start Vite dev server in background
nohup npm run dev > logs/frontend.log 2>&1 &
FRONTEND_PID=$!

# Save PID to file
echo $FRONTEND_PID > "$PID_FILE"

# Wait a bit and check if process is still running
sleep 3
if ps -p $FRONTEND_PID > /dev/null 2>&1; then
    echo -e "${GREEN}✓ 前端服务启动成功 (PID: $FRONTEND_PID)${NC}"
    echo "日志文件: frontend/logs/frontend.log"
    echo ""
    echo "查看日志: tail -f frontend/logs/frontend.log"
    echo ""
else
    echo -e "${RED}✗ 前端服务启动失败${NC}"
    echo "查看日志: cat frontend/logs/frontend.log"
    rm "$PID_FILE"
    exit 1
fi
