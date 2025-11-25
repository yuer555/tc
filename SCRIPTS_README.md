# 启动和停止脚本使用指南

## 概述

本项目提供了一套完整的脚本来管理系统的启动和停止，包括：
- **4个服务**：Docker依赖、后端、中间层、前端
- **8个启停脚本**：用于独立控制各服务
- **1个一键启动脚本**：同时启动所有服务
- **1个开发菜单**：交互式菜单式管理工具

---

## 脚本文件清单

### 启动脚本

| 脚本文件 | 功能 | 启动什么 |
|---------|------|--------|
| `start-all.sh` | 启动所有服务 | Docker + 后端 + 中间层 + 前端 |
| `start-backend.sh` | 启动后端服务 | Java Spring Boot (8080) |
| `start-middleware.sh` | 启动中间层 | Node.js WebSocket服务 (3000) |
| `start-frontend.sh` | 启动前端 | Vue 3 Vite开发服务器 (5173) |

### 停止脚本

| 脚本文件 | 功能 | 停止什么 |
|---------|------|--------|
| `stop-all.sh` | 停止所有服务 | 前端 + 中间层 + 后端 |
| `stop-backend.sh` | 停止后端 | Java Spring Boot |
| `stop-middleware.sh` | 停止中间层 | Node.js服务 |
| `stop-frontend.sh` | 停止前端 | Vue 3开发服务器 |

### 辅助脚本

| 脚本文件 | 功能 |
|---------|------|
| `check-env.sh` | 检查环境依赖（Node.js, Maven, Docker等） |
| `dev-menu.sh` | 交互式开发菜单 |

---

## 快速使用

### 最简单的方式：一键启动

```bash
cd /path/to/project
./scripts/start-all.sh
```

这将：
1. 检查环境
2. 启动Docker服务 (MySQL + Redis)
3. 启动Java后端
4. 启动Node.js中间层
5. 启动Vue 3前端

### 交互式菜单（推荐用于开发）

```bash
./scripts/dev-menu.sh
```

菜单功能：
- 启动/停止各个服务
- 查看实时日志
- 查看服务状态
- 检查环境配置

---

## 详细使用说明

### 1. 启动所有服务

```bash
./scripts/start-all.sh
```

**预期输出：**
```
==========================================
  AI项目交付系统 - 一键启动
==========================================

步骤 1/5: 环境检查
✓ Node.js 环境就绪
✓ Maven 环境就绪
...

步骤 2/5: 启动Docker依赖服务
✓ Docker服务启动成功

步骤 3/5: 启动后端服务
✓ 后端服务启动成功 (PID: 12345)

步骤 4/5: 启动中间层服务
✓ 中间层服务启动成功 (PID: 12346)

步骤 5/5: 启动前端服务
✓ 前端服务启动成功 (PID: 12347)

🎉 所有服务启动成功！

服务访问地址：
  • 前端应用:      http://localhost:5173
  • 后端API:       http://localhost:8080
  • Swagger文档:   http://localhost:8080/swagger-ui/index.html
  • 中间层API:     http://localhost:3000
```

### 2. 只启动特定服务

```bash
# 只启动前端
./scripts/start-frontend.sh

# 只启动后端
./scripts/start-backend.sh

# 只启动中间层
./scripts/start-middleware.sh
```

**注意**：启动后端和中间层前，需要先启动Docker服务：
```bash
docker-compose up -d
```

### 3. 停止所有服务

```bash
./scripts/stop-all.sh
```

**输出：**
```
1. 停止前端服务...
✓ 前端服务已停止

2. 停止中间层服务...
✓ 中间层服务已停止

3. 停止后端服务...
✓ 后端服务已停止

✓ 所有服务已停止
```

### 4. 只停止特定服务

```bash
# 只停止前端
./scripts/stop-frontend.sh

# 只停止后端
./scripts/stop-backend.sh

# 只停止中间层
./scripts/stop-middleware.sh
```

### 5. 检查环境

在启动前，可以先检查系统环境是否满足要求：

```bash
./scripts/check-env.sh
```

**检查项目：**
- Node.js (>= 18.0.0)
- npm (>= 9.0.0)
- Java (>= 17)
- Maven (>= 3.6.0)
- Docker
- docker-compose

---

## 服务管理详解

### 前端服务 (Vue 3 + Vite)

**启动：**
```bash
./scripts/start-frontend.sh
```

**特点：**
- 端口：5173
- 支持热重载（修改代码自动刷新浏览器）
- 开发模式下包含Vue DevTools
- PID文件：`frontend/frontend.pid`

**查看日志：**
```bash
tail -f frontend/logs/frontend.log
```

**手动启动（如需调试）：**
```bash
cd frontend
npm run dev
```

---

### 后端服务 (Spring Boot)

**启动：**
```bash
./scripts/start-backend.sh
```

**特点：**
- 端口：8080
- Swagger UI：http://localhost:8080/swagger-ui/index.html
- 需要MySQL和Redis服务运行
- PID文件：`backend/backend.pid`

**查看日志：**
```bash
tail -f backend/logs/backend.log
```

**手动启动（如需调试）：**
```bash
cd backend
mvn spring-boot:run
```

---

### 中间层服务 (Node.js)

**启动：**
```bash
./scripts/start-middleware.sh
```

**特点：**
- 端口：3000
- WebSocket服务
- 需要Node.js 14+
- PID文件：`nodejs-middleware/middleware.pid`

**查看日志：**
```bash
tail -f nodejs-middleware/logs/middleware.log
```

**手动启动（如需调试）：**
```bash
cd nodejs-middleware
npm start
```

---

### Docker服务 (MySQL + Redis)

**启动：**
```bash
docker-compose up -d
```

**查看状态：**
```bash
docker-compose ps
```

**查看日志：**
```bash
docker-compose logs -f mysql
docker-compose logs -f redis
```

**停止：**
```bash
docker-compose down
```

**停止并删除数据：**
```bash
docker-compose down -v
```

---

## 常见场景

### 场景1：本地开发

```bash
# 1. 启动所有服务
./scripts/start-all.sh

# 2. 在IDE中打开各个服务的代码
# frontend/ - Vue 3代码
# backend/ - Java代码
# nodejs-middleware/ - Node.js代码

# 3. 修改代码（热重载已启用）

# 4. 访问 http://localhost:5173 查看效果

# 5. 完成开发后停止服务
./scripts/stop-all.sh
```

### 场景2：只开发前端

```bash
# 启动所有服务（包括后端API）
./scripts/start-all.sh

# 如果只需要前端开发环境
# 可以在启动脚本中跳过后端部分，或
# 只启动所需的服务

# 修改前端代码
# Vite会自动刷新浏览器

# 完成后停止
./scripts/stop-all.sh
```

### 场景3：只开发后端

```bash
# 启动Docker和后端服务
docker-compose up -d
./scripts/start-backend.sh

# 修改后端代码
# Spring DevTools会自动重启应用

# 调试API：使用Swagger UI
# http://localhost:8080/swagger-ui/index.html

# 完成后
./scripts/stop-backend.sh
docker-compose down
```

### 场景4：调试特定服务

**调试前端：**
```bash
# 1. 启动所有服务
./scripts/start-all.sh

# 2. 打开浏览器开发者工具 (F12)
# 3. 在Sources标签中设置断点
# 4. 刷新页面进行调试
```

**调试后端：**
```bash
# 1. 启动Docker
docker-compose up -d

# 2. 在IDE中配置远程调试 (端口5005)

# 3. 以调试模式启动后端
cd backend
mvn spring-boot:run -Dspring-boot.run.jvmArguments="-Xdebug -Xrunjdwp:transport=dt_socket,server=y,suspend=y,address=5005"

# 4. 在IDE中连接调试器
```

---

## 故障排查

### 问题1：提示"脚本没有执行权限"

```bash
# 解决方案：添加执行权限
chmod +x scripts/*.sh
```

### 问题2：某个服务已在运行，无法启动

```bash
# 查看哪个进程在占用端口
lsof -i :5173   # 前端
lsof -i :8080   # 后端
lsof -i :3000   # 中间层

# 或查看PID文件
cat frontend/frontend.pid
cat backend/backend.pid
cat nodejs-middleware/middleware.pid

# 强制停止一个进程
kill -9 <PID>
```

### 问题3：启动脚本报错

```bash
# 1. 检查环境
./scripts/check-env.sh

# 2. 查看详细日志
tail -f */logs/*.log

# 3. 检查端口是否被占用
netstat -an | grep 5173
netstat -an | grep 8080
netstat -an | grep 3000

# 4. 检查Docker状态
docker-compose ps
docker-compose logs
```

### 问题4：无法连接数据库

```bash
# 1. 检查Docker服务运行
docker-compose ps

# 2. 检查MySQL连接
docker-compose exec mysql mysql -u root -prootpassword -e "SELECT 1;"

# 3. 检查Redis连接
docker-compose exec redis redis-cli ping

# 4. 重启Docker服务
docker-compose restart

# 5. 查看Docker日志
docker-compose logs mysql
docker-compose logs redis
```

---

## 高级用法

### 同时运行多个开发实例

```bash
# 终端1：启动后端和依赖
./scripts/start-backend.sh

# 终端2：启动前端
./scripts/start-frontend.sh

# 终端3：启动中间层
./scripts/start-middleware.sh

# 这样可以在不同终端查看各个服务的日志
```

### 自定义服务启动

编辑 `start-all.sh`，注释掉不需要的步骤：

```bash
# 例如，如果不需要启动中间层，注释这部分
# ./scripts/start-middleware.sh
```

### 添加新的启动脚本

如果需要添加新的服务，可以参照现有脚本的结构：

1. 创建 `start-myservice.sh`
2. 创建 `stop-myservice.sh`
3. 更新 `start-all.sh` 和 `stop-all.sh`

---

## 环境变量配置

### 增加内存分配

```bash
# 为Java后端分配2GB内存
export MAVEN_OPTS="-Xmx2g"

# 为Node.js分配2GB内存
export NODE_OPTIONS="--max-old-space-size=2048"

# 启动服务
./scripts/start-all.sh
```

### 自定义端口（需要修改配置文件）

**前端：** `frontend/vite.config.ts`
```typescript
export default {
  server: {
    port: 5173,  // 修改这里
  }
}
```

**后端：** `backend/src/main/resources/application.yml`
```yaml
server:
  port: 8080  # 修改这里
```

**中间层：** `nodejs-middleware/.env`
```
PORT=3000  # 修改这里
```

---

## 监控和日志

### 实时监控所有服务

```bash
# 方式1：使用开发菜单
./scripts/dev-menu.sh

# 方式2：手动监控
# 终端1
tail -f frontend/logs/frontend.log

# 终端2
tail -f backend/logs/backend.log

# 终端3
tail -f nodejs-middleware/logs/middleware.log

# 终端4
docker-compose logs -f
```

### 收集诊断信息

```bash
# 创建诊断报告
mkdir -p diagnostics

# 收集配置文件
cp backend/src/main/resources/application.yml diagnostics/
cp frontend/.env* diagnostics/
cp nodejs-middleware/.env* diagnostics/

# 收集日志
cp */logs/*.log diagnostics/

# 收集系统信息
uname -a > diagnostics/system-info.txt
node --version >> diagnostics/system-info.txt
java --version >> diagnostics/system-info.txt
mvn --version >> diagnostics/system-info.txt
```

---

## 最佳实践

1. **使用 `start-all.sh`** - 这是最安全和最便捷的方式
2. **定期检查日志** - 及时发现和解决问题
3. **开发完毕后停止服务** - 释放系统资源
4. **使用开发菜单** - 方便快速切换任务
5. **保留PID文件** - 便于追踪进程
6. **定期清理日志** - 防止磁盘空间爆满

---

## 获取帮助

```bash
# 查看完整启动指南
cat STARTUP_GUIDE.md

# 查看项目概览
cat PROJECT_SUMMARY.md

# 查看快速开始
cat START_HERE.md

# 查看Swagger API文档
http://localhost:8080/swagger-ui/index.html
```

---

**最后更新：** 2024年11月21日
