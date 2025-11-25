#!/bin/bash

##############################################
# AI-Driven Project Delivery System
# Frontend Stop Script
##############################################

echo "=========================================="
echo "停止前端服务..."
echo "=========================================="

# Color codes
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

# Project root directory
PROJECT_ROOT="$(cd "$(dirname "$0")/.." && pwd)"
FRONTEND_DIR="$PROJECT_ROOT/frontend"

# PID file
PID_FILE="$FRONTEND_DIR/frontend.pid"

if [ ! -f "$PID_FILE" ]; then
    echo -e "${YELLOW}⚠ 前端服务未运行${NC}"
    exit 0
fi

# Read PID from file
PID=$(cat "$PID_FILE")

# Check if process exists
if ! ps -p $PID > /dev/null 2>&1; then
    echo -e "${YELLOW}⚠ 前端服务(PID: $PID)已停止${NC}"
    rm "$PID_FILE"
    exit 0
fi

# Kill the process
echo "杀死进程 PID: $PID"
kill $PID

# Wait a bit for graceful shutdown
sleep 2

# Check if process still exists
if ps -p $PID > /dev/null 2>&1; then
    echo "进程未响应，强制杀死..."
    kill -9 $PID
    sleep 1
fi

# Remove PID file
rm "$PID_FILE"

echo -e "${GREEN}✓ 前端服务已停止${NC}"
echo ""
