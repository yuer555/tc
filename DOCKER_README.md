# AI-Driven Project Delivery System

## 使用Docker运行依赖服务

本项目使用Docker来运行MySQL和Redis依赖服务，而不是在本地安装这些服务。

### 启动依赖服务

```bash
# 启动所有服务（包括MySQL和Redis）
docker-compose up -d

# 查看服务状态
docker-compose ps

# 查看服务日志
docker-compose logs mysql
docker-compose logs redis
```

### 停止依赖服务

```bash
# 停止所有服务
docker-compose down

# 停止并删除数据卷（谨慎使用，会丢失所有数据）
docker-compose down -v
```

### 数据库访问

- **Host**: localhost
- **Port**: 3306
- **Database**: ai_delivery
- **Root Password**: rootpassword
- **User**: aiuser
- **Password**: aipassword

### Redis访问

- **Host**: localhost
- **Port**: 6379

### 一键启动完整系统

```bash
# 启动所有服务（包括后端和中间层）
./scripts/start-all.sh
```

### 环境要求

- Docker 20.10+
- Docker Compose 1.29+

### 初始化数据

数据库初始化脚本会自动在容器首次启动时执行。如果需要重新初始化数据库，可以：

```bash
# 删除数据库容器和数据卷
docker-compose down -v

# 重新启动服务（会重新执行初始化脚本）
docker-compose up -d
```