# 快速启动指南 - 5分钟上手

## 🚀 最快的启动方式

```bash
# 进入项目目录
cd /path/to/project

# 一条命令启动所有服务
./scripts/start-all.sh
```

就这么简单！脚本会自动：
1. ✅ 检查环境
2. ✅ 启动Docker服务 (MySQL + Redis)
3. ✅ 启动Java后端 (8080)
4. ✅ 启动Node.js中间层 (3000)
5. ✅ 启动Vue 3前端 (5173)

---

## 📋 验证系统就绪

运行验证脚本检查所有依赖：

```bash
./scripts/validate-scripts.sh
```

应该看到类似输出：
```
✓ 通过: 32
✗ 失败: 0
所有检查都通过了！系统已准备好。
```

---

## 🌐 访问应用

启动成功后访问：

| 应用 | 地址 | 用途 |
|------|------|------|
| **前端应用** | http://localhost:5173 | 主UI界面 |
| **API文档** | http://localhost:8080/swagger-ui/index.html | REST API文档 |
| **后端服务** | http://localhost:8080 | API基础路径 |
| **WebSocket** | http://localhost:3000 | 实时通信 |

---

## ⏹️ 停止服务

```bash
./scripts/stop-all.sh
```

---

## 🔧 单个服务控制

### 启动特定服务

```bash
./scripts/start-frontend.sh   # 只启动前端
./scripts/start-backend.sh    # 只启动后端
./scripts/start-middleware.sh # 只启动中间层
```

### 停止特定服务

```bash
./scripts/stop-frontend.sh
./scripts/stop-backend.sh
./scripts/stop-middleware.sh
```

---

## 📊 查看日志

```bash
# 查看前端日志
tail -f frontend/logs/frontend.log

# 查看后端日志
tail -f backend/logs/backend.log

# 查看中间层日志
tail -f nodejs-middleware/logs/middleware.log

# 查看所有日志
./scripts/dev-menu.sh  # 选择菜单选项9
```

---

## 🎮 交互式菜单

如果不喜欢命令行，使用交互式菜单：

```bash
./scripts/dev-menu.sh
```

菜单选项：
- 启动/停止各个服务
- 查看实时日志
- 查看服务状态
- 检查环境配置

---

## 🛠️ 前端开发工作流

```bash
# 1. 启动所有服务
./scripts/start-all.sh

# 2. 编辑前端代码 (frontend/)
# Vite会自动刷新浏览器 - 无需重启！

# 3. 访问 http://localhost:5173
# 3. F12 打开开发者工具进行调试

# 4. 完成后停止服务
./scripts/stop-all.sh
```

---

## 🔨 后端开发工作流

```bash
# 1. 启动所有服务
./scripts/start-all.sh

# 2. 编辑后端代码 (backend/)
# Spring DevTools会自动重启应用

# 3. 在浏览器访问 http://localhost:8080/swagger-ui/index.html
# 4. 使用Swagger UI测试API

# 5. 完成后停止服务
./scripts/stop-all.sh
```

---

## 🚨 常见问题

### Q: 提示"命令未找到"

```bash
# 添加执行权限
chmod +x scripts/*.sh

# 再次运行
./scripts/start-all.sh
```

### Q: 端口已被占用

```bash
# 查看占用端口的进程
lsof -i :5173   # 前端
lsof -i :8080   # 后端
lsof -i :3000   # 中间层

# 停止占用的进程
kill -9 <PID>
```

### Q: 前端依赖缺失

```bash
# 进入前端目录
cd frontend

# 重新安装依赖
npm install

# 返回项目根目录
cd ..

# 重新启动前端
./scripts/start-frontend.sh
```

### Q: 数据库连接失败

```bash
# 检查Docker是否运行
docker-compose ps

# 如果未运行，启动Docker
docker-compose up -d

# 检查MySQL是否就绪
docker-compose exec mysql mysqladmin ping
```

---

## 📚 详细文档

想了解更多细节？查看完整文档：

- **完整启动指南**: `STARTUP_GUIDE.md`
- **脚本详细说明**: `SCRIPTS_README.md`
- **项目概览**: `PROJECT_SUMMARY.md`
- **初级教程**: `START_HERE.md`
- **项目README**: `README.md`

---

## ✨ 新功能亮点

### 🎉 前端服务

- **框架**: Vue 3 + TypeScript + Vite
- **UI库**: Element Plus
- **特性**: 热重载、自动刷新

### 🚀 后端服务

- **框架**: Spring Boot 3.1.7
- **数据库**: MySQL 8.0
- **缓存**: Redis 7.0
- **API文档**: Swagger UI

### 📡 中间层服务

- **框架**: Node.js + Express
- **实时通信**: WebSocket支持
- **AI集成**: OpenAI API支持

---

## 🎯 下一步

1. ✅ 运行 `./scripts/validate-scripts.sh` 验证环境
2. ✅ 运行 `./scripts/start-all.sh` 启动所有服务
3. ✅ 访问 http://localhost:5173 查看应用
4. ✅ 在 `frontend/` 目录编辑代码
5. ✅ 查看 `STARTUP_GUIDE.md` 了解更多

---

## 💡 提示

- 首次启动可能需要2-3分钟（编译和依赖安装）
- 使用 `dev-menu.sh` 可以避免记住所有命令
- 开发完成后记得 `stop-all.sh` 释放资源
- 查看日志时使用 `tail -f` 实时查看，按 `Ctrl+C` 退出

---

## 🆘 需要帮助？

```bash
# 1. 检查系统状态
./scripts/validate-scripts.sh

# 2. 查看服务状态
./scripts/dev-menu.sh  # 选择选项14

# 3. 查看详细日志
tail -f */logs/*.log

# 4. 查看完整文档
cat STARTUP_GUIDE.md
```

---

**享受开发！** 🎊

如有问题，查看详细文档或联系项目维护者。
