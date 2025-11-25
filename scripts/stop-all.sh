#!/bin/bash

##############################################
# AI-Driven Project Delivery System
# Complete System Stop Script
##############################################

echo "=========================================="
echo "  停止所有服务"
echo "=========================================="
echo ""

# Color codes
GREEN='\033[0;32m'
NC='\033[0m'

# Project root directory
PROJECT_ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$PROJECT_ROOT"

# Stop frontend first
echo "1. 停止前端服务..."
./scripts/stop-frontend.sh
echo ""

# Stop middleware
echo "2. 停止中间层服务..."
./scripts/stop-middleware.sh
echo ""

# Then stop backend
echo "3. 停止后端服务..."
./scripts/stop-backend.sh
echo ""

echo "=========================================="
echo -e "${GREEN}✓ 所有服务已停止${NC}"
echo "=========================================="
