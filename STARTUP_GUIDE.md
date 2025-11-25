# AI项目交付系统 - 启动和停止指南

## 概述

本项目包含以下四个服务：
1. **Docker依赖服务** (MySQL + Redis) - 数据库和缓存
2. **Java后端服务** (Spring Boot) - REST API, 端口 8080
3. **Node.js中间层** - WebSocket服务, 端口 3000
4. **Vue 3前端应用** (Vite) - Web UI, 端口 5173

---

## 快速启动

### 方式1：启动所有服务（推荐）

```bash
./scripts/start-all.sh
```

这个脚本会按以下顺序启动所有服务：
1. 环境检查
2. Docker服务（MySQL 8.0, Redis 7.0）
3. Java后端（Spring Boot）
4. Node.js中间层
5. Vue 3前端

预期输出示例：
```
==========================================
  AI项目交付系统 - 一键启动
==========================================

步骤 1/5: 环境检查
...
✓ 环境检查通过

步骤 2/5: 启动Docker依赖服务
...
✓ Docker服务启动成功

步骤 3/5: 启动后端服务
...
✓ 后端服务就绪

步骤 4/5: 启动中间层服务
...
✓ 中间层服务就绪

步骤 5/5: 启动前端服务
...
✓ 前端服务启动成功

🎉 所有服务启动成功！

服务访问地址：
  • 前端应用:      http://localhost:5173
  • 后端API:       http://localhost:8080
  • Swagger文档:   http://localhost:8080/swagger-ui/index.html
  • 中间层API:     http://localhost:3000
  • WebSocket测试: http://localhost:3000/ws-test.html
```

---

### 方式2：逐个启动服务

#### 步骤1：启动Docker服务
```bash
docker-compose up -d
```

#### 步骤2：启动Java后端
```bash
./scripts/start-backend.sh
```

#### 步骤3：启动Node.js中间层
```bash
./scripts/start-middleware.sh
```

#### 步骤4：启动Vue 3前端
```bash
./scripts/start-frontend.sh
```

---

## 停止服务

### 方式1：停止所有服务

```bash
./scripts/stop-all.sh
```

这会按以下顺序停止：
1. 前端服务
2. 中间层服务
3. 后端服务
4. Docker服务（可选，需要手动）

### 方式2：逐个停止服务

```bash
# 停止前端
./scripts/stop-frontend.sh

# 停止中间层
./scripts/stop-middleware.sh

# 停止后端
./scripts/stop-backend.sh

# 停止Docker服务
docker-compose down
```

---

## 服务地址和访问

启动成功后，可以访问以下地址：

| 服务 | 地址 | 说明 |
|------|------|------|
| 前端应用 | http://localhost:5173 | Vue 3 Web UI |
| 后端API | http://localhost:8080 | Spring Boot REST API |
| Swagger文档 | http://localhost:8080/swagger-ui/index.html | API文档 |
| 中间层API | http://localhost:3000 | Node.js WebSocket服务 |
| WebSocket测试 | http://localhost:3000/ws-test.html | WebSocket测试页面 |
| MySQL | localhost:3306 | 数据库，用户: root, 密码: rootpassword |
| Redis | localhost:6379 | 缓存服务 |

---

## 查看日志

### 查看实时日志

```bash
# 前端日志
tail -f frontend/logs/frontend.log

# 后端日志
tail -f backend/logs/backend.log

# 中间层日志
tail -f nodejs-middleware/logs/middleware.log
```

### 查看历史日志

```bash
# 查看前端日志
cat frontend/logs/frontend.log

# 查看后端日志
cat backend/logs/backend.log

# 查看中间层日志
cat nodejs-middleware/logs/middleware.log
```

### Docker日志

```bash
# 查看MySQL日志
docker-compose logs mysql

# 查看Redis日志
docker-compose logs redis

# 实时查看所有日志
docker-compose logs -f
```

---

## 常见问题

### Q1: 提示"未安装Node.js"

**解决方案：**
```bash
# 检查Node.js版本
node --version

# 如果未安装，访问 https://nodejs.org/ 下载安装 (>= 18.0.0)
```

### Q2: 提示"未安装Maven"

**解决方案：**
```bash
# 检查Maven版本
mvn --version

# 如果未安装，可以通过包管理器安装
# macOS
brew install maven

# 或访问 https://maven.apache.org/download.cgi
```

### Q3: 后端启动失败

**可能原因和解决方案：**

```bash
# 1. 检查Java版本（需要17+）
java --version

# 2. 检查MySQL和Redis是否运行
docker-compose ps

# 3. 清理并重新构建
cd backend
mvn clean
mvn compile -DskipTests

# 4. 查看详细日志
tail -f backend/logs/backend.log
```

### Q4: 前端启动失败

**可能原因和解决方案：**

```bash
# 1. 检查npm版本
npm --version

# 2. 删除node_modules并重新安装
cd frontend
rm -rf node_modules
npm install

# 3. 清理npm缓存
npm cache clean --force

# 4. 查看详细日志
tail -f frontend/logs/frontend.log
```

### Q5: 无法访问前端页面

**可能原因和解决方案：**

```bash
# 1. 检查前端是否在运行
lsof -i :5173

# 2. 检查防火墙设置
# macOS: 检查系统偏好设置 > 安全性与隐私 > 防火墙

# 3. 尝试重启前端
./scripts/stop-frontend.sh
./scripts/start-frontend.sh
```

### Q6: 数据库连接失败

**可能原因和解决方案：**

```bash
# 1. 检查Docker服务
docker-compose ps

# 2. 检查MySQL是否就绪
docker-compose exec mysql mysqladmin ping

# 3. 重启Docker服务
docker-compose restart

# 4. 查看初始化脚本是否执行成功
docker-compose logs mysql
```

---

## 性能优化建议

### 1. 开发模式下的热重载

- **前端**：已支持，代码修改自动刷新
- **后端**：支持Spring DevTools，修改Java文件后自动重启
- **中间层**：可以安装nodemon实现自动重启

### 2. 内存优化

```bash
# 为Java后端分配更多内存
export MAVEN_OPTS="-Xmx2g"
./scripts/start-backend.sh

# 为Node.js分配更多内存
export NODE_OPTIONS="--max-old-space-size=2048"
./scripts/start-middleware.sh
```

### 3. Docker资源限制

编辑 `docker-compose.yml` 中的内存限制：

```yaml
services:
  mysql:
    mem_limit: 1g
  redis:
    mem_limit: 512m
```

---

## 清理和重置

### 删除所有日志

```bash
rm -f frontend/logs/*.log
rm -f backend/logs/*.log
rm -f nodejs-middleware/logs/*.log
```

### 重置Docker服务（删除数据）

```bash
# 停止并删除容器
docker-compose down -v

# 之后重新启动时会创建新的数据库
```

### 完全清理（谨慎使用）

```bash
# 停止所有服务
./scripts/stop-all.sh

# 删除Docker容器
docker-compose down -v

# 删除前端依赖
rm -rf frontend/node_modules

# 删除日志
rm -f */logs/*.log

# Maven缓存清理（可选）
mvn clean
```

---

## 脚本文件说明

| 脚本 | 说明 |
|------|------|
| `start-all.sh` | 启动所有服务（推荐） |
| `stop-all.sh` | 停止所有服务 |
| `start-backend.sh` | 只启动后端 |
| `stop-backend.sh` | 只停止后端 |
| `start-middleware.sh` | 只启动中间层 |
| `stop-middleware.sh` | 只停止中间层 |
| `start-frontend.sh` | 只启动前端 |
| `stop-frontend.sh` | 只停止前端 |
| `check-env.sh` | 检查环境依赖 |

---

## 开发工作流

### 推荐的开发工作流

```bash
# 1. 启动所有服务
./scripts/start-all.sh

# 2. 在编辑器中打开代码
# 前端: frontend/
# 后端: backend/
# 中间层: nodejs-middleware/

# 3. 修改代码（热重载已启用）

# 4. 在浏览器中访问 http://localhost:5173

# 5. 开发完成后停止服务
./scripts/stop-all.sh
```

### 调试后端

```bash
# 1. 以调试模式启动后端
cd backend
mvn spring-boot:run -Dspring-boot.run.jvmArguments="-Xdebug -Xrunjdwp:transport=dt_socket,server=y,suspend=y,address=5005"

# 2. 在IDE中连接远程调试（通常在端口5005）
```

### 调试前端

```bash
# 1. 打开浏览器开发者工具 (F12)
# 2. 在Chrome/Firefox中使用Vue DevTools扩展
# 3. 查看Network标签调试API调用
# 4. 查看Console标签查看错误和日志
```

---

## 生产部署

### Docker构建和部署

```bash
# 1. 构建前端
cd frontend
npm run build

# 2. 构建后端
cd ../backend
mvn clean package -DskipTests

# 3. 构建Docker镜像
docker-compose build

# 4. 启动生产环境
docker-compose -f docker-compose.prod.yml up -d
```

### 环境变量

生产环境配置文件：
- `backend/src/main/resources/application-prod.yml`
- `nodejs-middleware/.env.production`
- `frontend/.env.production`

---

## 联系和支持

- 查看完整文档: `README.md`
- 项目概览: `PROJECT_SUMMARY.md`
- 快速开始: `START_HERE.md`
- AI助手: Claude Code

---

**最后更新**: 2024年11月21日
