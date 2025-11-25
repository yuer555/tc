#!/bin/bash

##############################################
# AI-Driven Project Delivery System
# Development Menu
##############################################

# Color codes
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

# Project root directory
PROJECT_ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$PROJECT_ROOT"

show_menu() {
    echo ""
    echo "=========================================="
    echo -e "${BLUE}AI项目交付系统 - 开发菜单${NC}"
    echo "=========================================="
    echo ""
    echo -e "${GREEN}启动选项:${NC}"
    echo "  1) 启动所有服务"
    echo "  2) 启动后端 (Java)"
    echo "  3) 启动前端 (Vue 3)"
    echo "  4) 启动中间层 (Node.js)"
    echo ""
    echo -e "${GREEN}停止选项:${NC}"
    echo "  5) 停止所有服务"
    echo "  6) 停止后端"
    echo "  7) 停止前端"
    echo "  8) 停止中间层"
    echo ""
    echo -e "${GREEN}其他选项:${NC}"
    echo "  9) 查看所有日志"
    echo "  10) 查看前端日志"
    echo "  11) 查看后端日志"
    echo "  12) 查看中间层日志"
    echo "  13) 检查环境"
    echo "  14) 查看服务状态"
    echo "  0) 退出"
    echo ""
    echo "=========================================="
    echo ""
}

show_status() {
    echo ""
    echo "=========================================="
    echo -e "${BLUE}服务状态检查${NC}"
    echo "=========================================="

    # Check frontend
    if [ -f "frontend/frontend.pid" ]; then
        FRONTEND_PID=$(cat frontend/frontend.pid)
        if ps -p $FRONTEND_PID > /dev/null 2>&1; then
            echo -e "${GREEN}✓ 前端服务${NC}      运行中 (PID: $FRONTEND_PID)"
        else
            echo -e "${RED}✗ 前端服务${NC}      未运行"
        fi
    else
        echo -e "${RED}✗ 前端服务${NC}      未运行"
    fi

    # Check backend
    if [ -f "backend/backend.pid" ]; then
        BACKEND_PID=$(cat backend/backend.pid)
        if ps -p $BACKEND_PID > /dev/null 2>&1; then
            echo -e "${GREEN}✓ 后端服务${NC}      运行中 (PID: $BACKEND_PID)"
        else
            echo -e "${RED}✗ 后端服务${NC}      未运行"
        fi
    else
        echo -e "${RED}✗ 后端服务${NC}      未运行"
    fi

    # Check middleware
    if [ -f "nodejs-middleware/middleware.pid" ]; then
        MIDDLEWARE_PID=$(cat nodejs-middleware/middleware.pid)
        if ps -p $MIDDLEWARE_PID > /dev/null 2>&1; then
            echo -e "${GREEN}✓ 中间层服务${NC}    运行中 (PID: $MIDDLEWARE_PID)"
        else
            echo -e "${RED}✗ 中间层服务${NC}    未运行"
        fi
    else
        echo -e "${RED}✗ 中间层服务${NC}    未运行"
    fi

    # Check Docker services
    echo ""
    echo "Docker服务:"
    if command -v docker-compose &> /dev/null; then
        docker-compose ps 2>&1 | tail -n +2 || echo -e "${YELLOW}⚠ 无法连接Docker${NC}"
    else
        echo -e "${RED}✗ Docker未安装${NC}"
    fi

    echo ""
    echo "=========================================="
}

while true; do
    show_menu
    read -p "请选择操作 (0-14): " choice

    case $choice in
        1)
            echo ""
            echo -e "${BLUE}启动所有服务...${NC}"
            ./scripts/start-all.sh
            ;;
        2)
            echo ""
            echo -e "${BLUE}启动后端服务...${NC}"
            ./scripts/start-backend.sh
            ;;
        3)
            echo ""
            echo -e "${BLUE}启动前端服务...${NC}"
            ./scripts/start-frontend.sh
            ;;
        4)
            echo ""
            echo -e "${BLUE}启动中间层服务...${NC}"
            ./scripts/start-middleware.sh
            ;;
        5)
            echo ""
            echo -e "${BLUE}停止所有服务...${NC}"
            ./scripts/stop-all.sh
            ;;
        6)
            echo ""
            echo -e "${BLUE}停止后端服务...${NC}"
            ./scripts/stop-backend.sh
            ;;
        7)
            echo ""
            echo -e "${BLUE}停止前端服务...${NC}"
            ./scripts/stop-frontend.sh
            ;;
        8)
            echo ""
            echo -e "${BLUE}停止中间层服务...${NC}"
            ./scripts/stop-middleware.sh
            ;;
        9)
            echo ""
            echo -e "${BLUE}查看所有日志 (按 Ctrl+C 退出)${NC}"
            echo ""
            tail -f frontend/logs/frontend.log backend/logs/backend.log nodejs-middleware/logs/middleware.log 2>/dev/null || echo -e "${YELLOW}⚠ 日志文件不存在${NC}"
            ;;
        10)
            echo ""
            echo -e "${BLUE}查看前端日志 (按 Ctrl+C 退出)${NC}"
            echo ""
            tail -f frontend/logs/frontend.log 2>/dev/null || echo -e "${YELLOW}⚠ 日志文件不存在${NC}"
            ;;
        11)
            echo ""
            echo -e "${BLUE}查看后端日志 (按 Ctrl+C 退出)${NC}"
            echo ""
            tail -f backend/logs/backend.log 2>/dev/null || echo -e "${YELLOW}⚠ 日志文件不存在${NC}"
            ;;
        12)
            echo ""
            echo -e "${BLUE}查看中间层日志 (按 Ctrl+C 退出)${NC}"
            echo ""
            tail -f nodejs-middleware/logs/middleware.log 2>/dev/null || echo -e "${YELLOW}⚠ 日志文件不存在${NC}"
            ;;
        13)
            echo ""
            echo -e "${BLUE}检查环境...${NC}"
            ./scripts/check-env.sh
            read -p "按Enter继续..."
            ;;
        14)
            show_status
            read -p "按Enter继续..."
            ;;
        0)
            echo ""
            echo -e "${GREEN}再见！${NC}"
            echo ""
            exit 0
            ;;
        *)
            echo -e "${RED}无效选择，请重试${NC}"
            sleep 1
            ;;
    esac
done
