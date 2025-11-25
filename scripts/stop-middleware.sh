#!/bin/bash

##############################################
# AI-Driven Project Delivery System
# Middleware Stop Script
##############################################

echo "停止中间层服务..."

# Color codes
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

# Project root directory
PROJECT_ROOT="$(cd "$(dirname "$0")/.." && pwd)"
PID_FILE="$PROJECT_ROOT/nodejs-middleware/middleware.pid"

if [ ! -f "$PID_FILE" ]; then
    echo -e "${YELLOW}中间层服务未运行（PID文件不存在）${NC}"
    exit 0
fi

PID=$(cat "$PID_FILE")

if ps -p $PID > /dev/null 2>&1; then
    echo "正在停止中间层服务 (PID: $PID)..."
    kill $PID

    # Wait for process to stop (max 10 seconds)
    MAX_WAIT=10
    WAITED=0
    while ps -p $PID > /dev/null 2>&1 && [ $WAITED -lt $MAX_WAIT ]; do
        sleep 1
        WAITED=$((WAITED + 1))
        echo -n "."
    done
    echo ""

    if ps -p $PID > /dev/null 2>&1; then
        echo -e "${YELLOW}进程未停止，强制终止...${NC}"
        kill -9 $PID
        sleep 1
    fi

    if ps -p $PID > /dev/null 2>&1; then
        echo -e "${RED}✗ 无法停止中间层服务${NC}"
        exit 1
    else
        echo -e "${GREEN}✓ 中间层服务已停止${NC}"
        rm "$PID_FILE"
    fi
else
    echo -e "${YELLOW}进程不存在，删除PID文件${NC}"
    rm "$PID_FILE"
fi
