#!/bin/bash

##############################################
# AI-Driven Project Delivery System
# Script Validation Tool
##############################################

echo "=========================================="
echo "  脚本验证工具"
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

PASSED=0
FAILED=0

# Function to check if file exists and is executable
check_script() {
    local script=$1
    local name=$2

    if [ ! -f "$script" ]; then
        echo -e "${RED}✗ $name (文件不存在)${NC}"
        FAILED=$((FAILED + 1))
        return 1
    fi

    if [ ! -x "$script" ]; then
        echo -e "${RED}✗ $name (没有执行权限)${NC}"
        FAILED=$((FAILED + 1))
        return 1
    fi

    echo -e "${GREEN}✓ $name${NC}"
    PASSED=$((PASSED + 1))
    return 0
}

# Check directory structure
echo -e "${BLUE}检查目录结构:${NC}"
echo ""

directories=(
    "frontend"
    "backend"
    "nodejs-middleware"
    "scripts"
)

for dir in "${directories[@]}"; do
    if [ -d "$dir" ]; then
        echo -e "${GREEN}✓ $dir/ 目录存在${NC}"
        PASSED=$((PASSED + 1))
    else
        echo -e "${RED}✗ $dir/ 目录不存在${NC}"
        FAILED=$((FAILED + 1))
    fi
done

echo ""

# Check startup scripts
echo -e "${BLUE}检查启动脚本:${NC}"
echo ""

check_script "scripts/start-all.sh" "start-all.sh"
check_script "scripts/start-backend.sh" "start-backend.sh"
check_script "scripts/start-middleware.sh" "start-middleware.sh"
check_script "scripts/start-frontend.sh" "start-frontend.sh"

echo ""

# Check stop scripts
echo -e "${BLUE}检查停止脚本:${NC}"
echo ""

check_script "scripts/stop-all.sh" "stop-all.sh"
check_script "scripts/stop-backend.sh" "stop-backend.sh"
check_script "scripts/stop-middleware.sh" "stop-middleware.sh"
check_script "scripts/stop-frontend.sh" "stop-frontend.sh"

echo ""

# Check helper scripts
echo -e "${BLUE}检查辅助脚本:${NC}"
echo ""

check_script "scripts/check-env.sh" "check-env.sh"
check_script "scripts/dev-menu.sh" "dev-menu.sh"

echo ""

# Check configuration files
echo -e "${BLUE}检查配置文件:${NC}"
echo ""

config_files=(
    "docker-compose.yml"
    "frontend/package.json"
    "frontend/vite.config.ts"
    "frontend/tsconfig.json"
    "backend/pom.xml"
    "backend/src/main/resources/application.yml"
)

for file in "${config_files[@]}"; do
    if [ -f "$file" ]; then
        echo -e "${GREEN}✓ $file${NC}"
        PASSED=$((PASSED + 1))
    else
        echo -e "${YELLOW}⚠ $file (不存在或未配置)${NC}"
    fi
done

echo ""

# Check Node.js and npm
echo -e "${BLUE}检查Node.js环境:${NC}"
echo ""

if command -v node &> /dev/null; then
    NODE_VERSION=$(node --version)
    echo -e "${GREEN}✓ Node.js 已安装 ($NODE_VERSION)${NC}"
    PASSED=$((PASSED + 1))
else
    echo -e "${RED}✗ Node.js 未安装${NC}"
    FAILED=$((FAILED + 1))
fi

if command -v npm &> /dev/null; then
    NPM_VERSION=$(npm --version)
    echo -e "${GREEN}✓ npm 已安装 ($NPM_VERSION)${NC}"
    PASSED=$((PASSED + 1))
else
    echo -e "${RED}✗ npm 未安装${NC}"
    FAILED=$((FAILED + 1))
fi

echo ""

# Check Java and Maven
echo -e "${BLUE}检查Java和Maven环境:${NC}"
echo ""

if command -v java &> /dev/null; then
    JAVA_VERSION=$(java --version 2>&1 | head -n 1)
    echo -e "${GREEN}✓ Java 已安装 ($JAVA_VERSION)${NC}"
    PASSED=$((PASSED + 1))
else
    echo -e "${RED}✗ Java 未安装${NC}"
    FAILED=$((FAILED + 1))
fi

if command -v mvn &> /dev/null; then
    MVN_VERSION=$(mvn --version | head -n 1)
    echo -e "${GREEN}✓ Maven 已安装${NC}"
    PASSED=$((PASSED + 1))
else
    echo -e "${RED}✗ Maven 未安装${NC}"
    FAILED=$((FAILED + 1))
fi

echo ""

# Check Docker
echo -e "${BLUE}检查Docker环境:${NC}"
echo ""

if command -v docker &> /dev/null; then
    DOCKER_VERSION=$(docker --version)
    echo -e "${GREEN}✓ Docker 已安装 ($DOCKER_VERSION)${NC}"
    PASSED=$((PASSED + 1))
else
    echo -e "${RED}✗ Docker 未安装${NC}"
    FAILED=$((FAILED + 1))
fi

if command -v docker-compose &> /dev/null; then
    COMPOSE_VERSION=$(docker-compose --version)
    echo -e "${GREEN}✓ docker-compose 已安装 ($COMPOSE_VERSION)${NC}"
    PASSED=$((PASSED + 1))
else
    echo -e "${RED}✗ docker-compose 未安装${NC}"
    FAILED=$((FAILED + 1))
fi

echo ""

# Check frontend dependencies
echo -e "${BLUE}检查前端依赖:${NC}"
echo ""

if [ -d "frontend/node_modules" ]; then
    PACKAGE_COUNT=$(ls frontend/node_modules | wc -l)
    echo -e "${GREEN}✓ 前端依赖已安装 ($PACKAGE_COUNT 个包)${NC}"
    PASSED=$((PASSED + 1))
else
    echo -e "${YELLOW}⚠ 前端依赖未安装 (首次启动时会自动安装)${NC}"
fi

echo ""

# Check documentation
echo -e "${BLUE}检查文档:${NC}"
echo ""

docs=(
    "README.md"
    "STARTUP_GUIDE.md"
    "SCRIPTS_README.md"
    "START_HERE.md"
    "PROJECT_SUMMARY.md"
)

for doc in "${docs[@]}"; do
    if [ -f "$doc" ]; then
        SIZE=$(ls -lh "$doc" | awk '{print $5}')
        echo -e "${GREEN}✓ $doc ($SIZE)${NC}"
        PASSED=$((PASSED + 1))
    else
        echo -e "${YELLOW}⚠ $doc (不存在)${NC}"
    fi
done

echo ""
echo "=========================================="
echo -e "${BLUE}验证结果摘要${NC}"
echo "=========================================="
echo -e "${GREEN}✓ 通过: $PASSED${NC}"
if [ $FAILED -gt 0 ]; then
    echo -e "${RED}✗ 失败: $FAILED${NC}"
else
    echo -e "${RED}✗ 失败: 0${NC}"
fi
echo ""

if [ $FAILED -eq 0 ]; then
    echo -e "${GREEN}所有检查都通过了！系统已准备好。${NC}"
    echo ""
    echo "下一步："
    echo "  1. 阅读 STARTUP_GUIDE.md 了解详细启动步骤"
    echo "  2. 运行 ./scripts/start-all.sh 启动所有服务"
    echo "  3. 访问 http://localhost:5173 查看前端应用"
    echo ""
else
    echo -e "${YELLOW}有些检查未通过，请解决问题后重试。${NC}"
    echo ""
    echo "常见问题解决："
    echo "  • Node.js: 访问 https://nodejs.org/ 下载安装"
    echo "  • Java: 访问 https://www.oracle.com/java/technologies/ 下载安装"
    echo "  • Maven: 访问 https://maven.apache.org/ 下载安装"
    echo "  • Docker: 访问 https://www.docker.com/ 下载安装"
    echo ""
fi

echo "=========================================="
