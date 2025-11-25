#!/bin/bash

##############################################
# AI-Driven Project Delivery System
# Environment Check Script
##############################################

echo "=========================================="
echo "AI项目交付系统 - 环境检查"
echo "=========================================="
echo ""

# Color codes
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check result flag
ALL_OK=true

##############################################
# Check Java
##############################################
echo -n "检查Java环境... "
if command -v java &> /dev/null; then
    JAVA_VERSION=$(java -version 2>&1 | awk -F '"' '/version/ {print $2}')
    JAVA_MAJOR=$(echo $JAVA_VERSION | cut -d'.' -f1)

    if [ "$JAVA_MAJOR" -ge 17 ]; then
        echo -e "${GREEN}✓${NC} Java $JAVA_VERSION"
    else
        echo -e "${RED}✗${NC} Java版本过低: $JAVA_VERSION (需要17+)"
        ALL_OK=false
    fi
else
    echo -e "${RED}✗${NC} 未安装Java (需要JDK 17+)"
    ALL_OK=false
fi

##############################################
# Check Maven
##############################################
echo -n "检查Maven环境... "
if command -v mvn &> /dev/null; then
    MVN_VERSION=$(mvn -version 2>&1 | grep "Apache Maven" | awk '{print $3}')
    echo -e "${GREEN}✓${NC} Maven $MVN_VERSION"
else
    echo -e "${RED}✗${NC} 未安装Maven (需要3.8+)"
    ALL_OK=false
fi

##############################################
# Check Node.js
##############################################
echo -n "检查Node.js环境... "
if command -v node &> /dev/null; then
    NODE_VERSION=$(node -v | sed 's/v//')
    NODE_MAJOR=$(echo $NODE_VERSION | cut -d'.' -f1)

    if [ "$NODE_MAJOR" -ge 18 ]; then
        echo -e "${GREEN}✓${NC} Node.js $NODE_VERSION"
    else
        echo -e "${RED}✗${NC} Node.js版本过低: $NODE_VERSION (需要18+)"
        ALL_OK=false
    fi
else
    echo -e "${RED}✗${NC} 未安装Node.js (需要18+)"
    ALL_OK=false
fi

##############################################
# Check npm
##############################################
echo -n "检查npm环境... "
if command -v npm &> /dev/null; then
    NPM_VERSION=$(npm -v)
    echo -e "${GREEN}✓${NC} npm $NPM_VERSION"
else
    echo -e "${RED}✗${NC} 未安装npm"
    ALL_OK=false
fi

##############################################
# Check Docker
##############################################
echo -n "检查Docker环境... "
if command -v docker &> /dev/null; then
    DOCKER_VERSION=$(docker --version | awk '{print $3}' | sed 's/,//')
    echo -e "${GREEN}✓${NC} Docker $DOCKER_VERSION"

    # Check if Docker daemon is running
    if docker info &> /dev/null; then
        echo -e "${GREEN}✓${NC} Docker守护进程运行中"
    else
        echo -e "${RED}✗${NC} Docker守护进程未运行"
        ALL_OK=false
    fi
else
    echo -e "${RED}✗${NC} 未安装Docker (需要20.10+)"
    ALL_OK=false
fi

##############################################
# Check Docker Compose
##############################################
echo -n "检查Docker Compose... "
if command -v docker-compose &> /dev/null; then
    COMPOSE_VERSION=$(docker-compose --version | awk '{print $4}' | sed 's/,//')
    echo -e "${GREEN}✓${NC} Docker Compose $COMPOSE_VERSION"
else
    echo -e "${RED}✗${NC} 未安装Docker Compose (需要1.29+)"
    ALL_OK=false
fi

##############################################
# Check Database
##############################################
echo ""
echo -n "检查数据库ai_delivery... "
# Use docker-compose to check if database exists
if command -v docker-compose &> /dev/null; then
    if docker-compose exec mysql mysql -u root -prootpassword -e "USE ai_delivery; SELECT 1;" &> /dev/null; then
        echo -e "${GREEN}✓${NC} 数据库已创建"
    else
        echo -e "${YELLOW}⚠${NC} 数据库未创建"
        echo "   提示: 数据库将在首次启动时自动初始化"
    fi
else
    echo -e "${RED}✗${NC} 无法检查数据库 (Docker Compose不可用)"
fi

##############################################
# Check Configuration Files
##############################################
echo ""
echo "检查配置文件..."

# Backend application.yml
if [ -f "backend/src/main/resources/application.yml" ]; then
    echo -e "${GREEN}✓${NC} backend/src/main/resources/application.yml"
else
    echo -e "${RED}✗${NC} backend/src/main/resources/application.yml 不存在"
    ALL_OK=false
fi

# Middleware .env
if [ -f "nodejs-middleware/.env" ]; then
    echo -e "${GREEN}✓${NC} nodejs-middleware/.env"

    # Check if API keys are configured
    if grep -q "CLAUDE_API_KEY=your" nodejs-middleware/.env; then
        echo -e "${YELLOW}⚠${NC}   Claude API Key未配置"
    fi
    if grep -q "OPENAI_API_KEY=your" nodejs-middleware/.env; then
        echo -e "${YELLOW}⚠${NC}   OpenAI API Key未配置"
    fi
else
    echo -e "${YELLOW}⚠${NC} nodejs-middleware/.env 不存在"
    echo "   提示: 复制 .env.example 并配置API Keys"
fi

##############################################
# Check Dependencies
##############################################
echo ""
echo "检查依赖安装..."

# Check Node.js dependencies
if [ -d "nodejs-middleware/node_modules" ]; then
    echo -e "${GREEN}✓${NC} Node.js依赖已安装"
else
    echo -e "${YELLOW}⚠${NC} Node.js依赖未安装"
    echo "   提示: cd nodejs-middleware && npm install"
fi

##############################################
# Summary
##############################################
echo ""
echo "=========================================="
if [ "$ALL_OK" = true ]; then
    echo -e "${GREEN}✓ 环境检查通过！${NC}"
    echo "可以运行 ./scripts/start-all.sh 启动系统"
else
    echo -e "${RED}✗ 环境检查失败，请安装缺失的组件${NC}"
fi
echo "=========================================="
