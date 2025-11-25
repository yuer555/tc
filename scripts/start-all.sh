#!/bin/bash

##############################################
# AI-Driven Project Delivery System
# Complete System Startup Script
##############################################

echo "=========================================="
echo "  AI项目交付系统 - 一键启动"
echo "=========================================="
echo ""

# Color codes
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

# Project root directory
PROJECT_ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$PROJECT_ROOT"

##############################################
# Step 1: Environment Check
##############################################
echo -e "${BLUE}步骤 1/5: 环境检查${NC}"
echo "=========================================="
./scripts/check-env.sh

if [ $? -ne 0 ]; then
    echo ""
    echo -e "${RED}环境检查未通过，请先安装必要组件${NC}"
    exit 1
fi

echo ""
read -p "按Enter继续启动服务..."
echo ""

##############################################
# Step 2: Start Docker Services
##############################################
echo -e "${BLUE}步骤 2/5: 启动Docker依赖服务${NC}"
echo "=========================================="

# Check if Docker is installed
echo -n "检查Docker环境... "
if ! command -v docker &> /dev/null; then
    echo -e "${RED}✗ 未安装Docker${NC}"
    echo "请先安装Docker"
    exit 1
fi

if ! command -v docker-compose &> /dev/null; then
    echo -e "${RED}✗ 未安装docker-compose${NC}"
    echo "请先安装docker-compose"
    exit 1
fi
echo -e "${GREEN}✓ Docker环境就绪${NC}"

# Check if services are already running
echo -n "检查依赖服务... "
if docker-compose ps | grep -q "ai_delivery_mysql.*up" && docker-compose ps | grep -q "ai_delivery_redis.*up"; then
    echo -e "${GREEN}✓ 已在运行${NC}"
else
    echo -e "${YELLOW}⚠ 未运行，正在启动...${NC}"
    # Start services in background
    docker-compose up -d

    # Wait for services to be ready
    echo "等待服务启动..."
    until docker-compose exec mysql mysqladmin ping --silent &> /dev/null; do
        echo -n "."
        sleep 2
    done
    echo ""

    until docker-compose exec redis redis-cli ping &> /dev/null; do
        echo -n "."
        sleep 2
    done
    echo ""

    echo -e "${GREEN}✓ Docker服务启动成功${NC}"
fi

# Check Database
echo -n "检查数据库... "
# Use docker-compose exec to connect to MySQL container
if docker-compose exec mysql mysql -u root -prootpassword -e "USE ai_delivery; SELECT 1;" &> /dev/null; then
    echo -e "${GREEN}✓ ai_delivery数据库存在${NC}"
else
    echo -e "${YELLOW}⚠ 数据库不存在${NC}"
    read -p "是否初始化数据库？(y/n) " -n 1 -r
    echo ""
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        echo "初始化数据库..."
        docker-compose exec -T mysql mysql -u root -prootpassword < database/init.sql
        if [ $? -eq 0 ]; then
            echo -e "${GREEN}✓ 数据库初始化成功${NC}"
        else
            echo -e "${RED}✗ 数据库初始化失败${NC}"
            exit 1
        fi
    else
        echo -e "${RED}取消启动${NC}"
        exit 1
    fi
fi

# Ask if load demo data
echo ""
read -p "是否加载Demo数据？(y/n) " -n 1 -r
echo ""
if [[ $REPLY =~ ^[Yy]$ ]]; then
    echo "加载Demo数据..."
    docker-compose exec -T mysql mysql -u root -prootpassword < database/demo_data.sql
    if [ $? -eq 0 ]; then
        echo -e "${GREEN}✓ Demo数据加载成功${NC}"
    else
        echo -e "${YELLOW}⚠ Demo数据加载失败${NC}"
    fi
fi

echo ""

##############################################
# Step 3: Start Backend
##############################################
echo -e "${BLUE}步骤 3/5: 启动后端服务${NC}"
echo "=========================================="
./scripts/start-backend.sh

if [ $? -ne 0 ]; then
    echo -e "${RED}后端服务启动失败${NC}"
    exit 1
fi

echo ""
echo "等待后端服务完全启动..."
echo "检查健康状态..."

# Wait for backend to be ready (max 60 seconds)
MAX_WAIT=60
WAITED=0
while [ $WAITED -lt $MAX_WAIT ]; do
    if curl -s http://localhost:8080/actuator/health > /dev/null 2>&1; then
        echo -e "${GREEN}✓ 后端服务就绪${NC}"
        break
    fi
    sleep 2
    WAITED=$((WAITED + 2))
    echo -n "."
done

if [ $WAITED -ge $MAX_WAIT ]; then
    echo ""
    echo -e "${YELLOW}⚠ 后端服务启动超时，但将继续启动中间层${NC}"
fi

echo ""

##############################################
# Step 4: Start Middleware
##############################################
echo -e "${BLUE}步骤 4/5: 启动中间层服务${NC}"
echo "=========================================="
./scripts/start-middleware.sh

if [ $? -ne 0 ]; then
    echo -e "${RED}中间层服务启动失败${NC}"
    echo "正在停止后端服务..."
    ./scripts/stop-backend.sh
    exit 1
fi

echo ""
echo "等待中间层服务完全启动..."
sleep 3

# Wait for middleware to be ready
MAX_WAIT=30
WAITED=0
while [ $WAITED -lt $MAX_WAIT ]; do
    if curl -s http://localhost:3000/health > /dev/null 2>&1; then
        echo -e "${GREEN}✓ 中间层服务就绪${NC}"
        break
    fi
    sleep 2
    WAITED=$((WAITED + 2))
    echo -n "."
done

echo ""

##############################################
# Step 5: Start Frontend
##############################################
echo -e "${BLUE}步骤 5/5: 启动前端服务${NC}"
echo "=========================================="
./scripts/start-frontend.sh

if [ $? -ne 0 ]; then
    echo -e "${RED}前端服务启动失败${NC}"
    echo "正在停止其他服务..."
    ./scripts/stop-middleware.sh
    ./scripts/stop-backend.sh
    exit 1
fi

echo ""
echo "等待前端服务完全启动..."
sleep 3

# Wait for frontend to be ready
MAX_WAIT=30
WAITED=0
while [ $WAITED -lt $MAX_WAIT ]; do
    if curl -s http://localhost:5173 > /dev/null 2>&1; then
        echo -e "${GREEN}✓ 前端服务就绪${NC}"
        break
    fi
    sleep 2
    WAITED=$((WAITED + 2))
    echo -n "."
done

echo ""
echo ""

##############################################
# Summary
##############################################
echo "=========================================="
echo -e "${GREEN}🎉 所有服务启动成功！${NC}"
echo "=========================================="
echo ""
echo "服务访问地址："
echo "  • 前端应用:      http://localhost:5173"
echo "  • 后端API:       http://localhost:8080"
echo "  • Swagger文档:   http://localhost:8080/swagger-ui/index.html"
echo "  • 中间层API:     http://localhost:3000"
echo "  • WebSocket测试: http://localhost:3000/ws-test.html"
echo ""
echo "查看日志："
echo "  • 前端日志:   tail -f frontend/logs/frontend.log"
echo "  • 后端日志:   tail -f backend/logs/backend.log"
echo "  • 中间层日志: tail -f nodejs-middleware/logs/middleware.log"
echo ""
echo "停止服务："
echo "  • 停止所有:   ./scripts/stop-all.sh"
echo "  • 停止前端:   ./scripts/stop-frontend.sh"
echo "  • 停止后端:   ./scripts/stop-backend.sh"
echo "  • 停止中间层: ./scripts/stop-middleware.sh"
echo ""
echo "=========================================="
