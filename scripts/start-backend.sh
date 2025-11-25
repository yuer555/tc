#!/bin/bash

##############################################
# AI-Driven Project Delivery System
# Backend Startup Script
##############################################

echo "=========================================="
echo "启动Java后端服务..."
echo "=========================================="

# Color codes
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

# Project root directory
PROJECT_ROOT="$(cd "$(dirname "$0")/.." && pwd)"
BACKEND_DIR="$PROJECT_ROOT/backend"

# Check if backend directory exists
if [ ! -d "$BACKEND_DIR" ]; then
    echo -e "${RED}错误: backend目录不存在${NC}"
    exit 1
fi

cd "$BACKEND_DIR"

# Check if application.yml exists
if [ ! -f "src/main/resources/application.yml" ]; then
    echo -e "${RED}错误: application.yml 配置文件不存在${NC}"
    exit 1
fi

# Check if Maven is installed
if ! command -v mvn &> /dev/null; then
    echo -e "${RED}错误: 未安装Maven${NC}"
    exit 1
fi

# Check if PID file exists (service already running)
PID_FILE="$BACKEND_DIR/backend.pid"
if [ -f "$PID_FILE" ]; then
    PID=$(cat "$PID_FILE")
    if ps -p $PID > /dev/null 2>&1; then
        echo -e "${YELLOW}后端服务已在运行 (PID: $PID)${NC}"
        echo "如需重启，请先运行: ./scripts/stop-backend.sh"
        exit 0
    else
        # PID file exists but process is not running, remove stale PID file
        rm "$PID_FILE"
    fi
fi

echo "编译项目..."
mvn clean compile -DskipTests

if [ $? -ne 0 ]; then
    echo -e "${RED}编译失败${NC}"
    exit 1
fi

echo ""
echo "启动Spring Boot应用..."
echo "端口: 8080"
echo "Swagger UI: http://localhost:8080/swagger-ui/index.html"
echo ""

# Start Spring Boot in background
nohup mvn spring-boot:run > logs/backend.log 2>&1 &
BACKEND_PID=$!

# Save PID to file
echo $BACKEND_PID > "$PID_FILE"

# Wait a bit and check if process is still running
sleep 5
if ps -p $BACKEND_PID > /dev/null 2>&1; then
    echo -e "${GREEN}✓ 后端服务启动成功 (PID: $BACKEND_PID)${NC}"
    echo "日志文件: backend/logs/backend.log"
    echo ""
    echo "查看日志: tail -f backend/logs/backend.log"
else
    echo -e "${RED}✗ 后端服务启动失败${NC}"
    echo "查看日志: cat backend/logs/backend.log"
    rm "$PID_FILE"
    exit 1
fi
