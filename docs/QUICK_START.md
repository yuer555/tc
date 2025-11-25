# 快速开始指南

## 环境准备

### 必需软件
```bash
# 检查环境
java -version    # 需要 JDK 17+
node -v          # 需要 Node.js 18+
npm -v           # 或使用 pnpm
mysql --version  # 需要 MySQL 8.0+
redis-server --version  # 需要 Redis 7.0+
```

### 安装步骤

#### 1. 克隆项目
```bash
git clone <repository-url>
cd tc
```

#### 2. 数据库初始化
```bash
# 启动MySQL
mysql.server start  # macOS
# 或 systemctl start mysql  # Linux

# 创建数据库并导入表结构
mysql -u root -p < database/init.sql

# 验证
mysql -u root -p
mysql> USE ai_delivery;
mysql> SHOW TABLES;  # 应该看到12张表
mysql> SELECT * FROM ai_model_config;  # 应该有3条默认配置
```

#### 3. 启动Redis
```bash
redis-server
# 或后台运行
redis-server --daemonize yes
```

#### 4. 配置环境变量

**后端配置** (backend/.env)
```bash
# 创建配置文件
cd backend
cat > .env << EOF
DB_HOST=localhost
DB_PORT=3306
DB_NAME=ai_delivery
DB_USERNAME=root
DB_PASSWORD=your_password

REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=

SERVER_PORT=8080
EOF
```

**Node.js中间层配置** (nodejs-middleware/.env)
```bash
cd nodejs-middleware
cat > .env << EOF
NODE_ENV=development
PORT=3000

# AI模型配置
CLAUDE_API_KEY=your_claude_api_key
OPENAI_API_KEY=your_openai_api_key

# 后端API
BACKEND_API_URL=http://localhost:8080/api

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379
EOF
```

## 启动项目

### 方式一：分别启动（开发模式）

#### 1. 启动Java后端
```bash
cd backend
mvn clean install
mvn spring-boot:run

# 验证启动
curl http://localhost:8080/api/actuator/health
```

#### 2. 启动Node.js中间层
```bash
cd nodejs-middleware
npm install
npm run dev

# 验证启动
curl http://localhost:3000/health
```

#### 3. 启动Vue前端
```bash
cd frontend
npm install
npm run dev

# 浏览器访问
open http://localhost:5173
```

### 方式二：使用Docker Compose（生产模式）

```bash
# 构建镜像
docker-compose build

# 启动所有服务
docker-compose up -d

# 查看日志
docker-compose logs -f

# 停止服务
docker-compose down
```

## 验证安装

### 1. 检查后端API
```bash
# 访问Swagger文档
open http://localhost:8080/swagger-ui.html

# 测试项目列表API
curl http://localhost:8080/api/projects
```

### 2. 检查Node.js中间层
```bash
# 测试AI服务
curl -X POST http://localhost:3000/ai/test \
  -H "Content-Type: application/json" \
  -d '{"prompt": "Hello, AI!"}'
```

### 3. 检查前端
```bash
# 浏览器访问
open http://localhost:5173

# 应该看到项目列表页面
```

## Demo运行

### 快速Demo（5分钟体验）

#### 1. 创建项目
```bash
# 使用curl创建项目
curl -X POST http://localhost:8080/api/projects \
  -H "Content-Type: application/json" \
  -d '{
    "name": "在线购物车系统",
    "description": "Demo项目",
    "techStack": {
      "frontend": "Vue",
      "backend": "Java",
      "database": "MySQL"
    },
    "sddLevel": "standard"
  }'
```

#### 2. 添加Idea
```bash
curl -X POST http://localhost:8080/api/ideas \
  -H "Content-Type: application/json" \
  -d '{
    "projectId": 1,
    "title": "购物车功能",
    "description": "用户可以添加商品到购物车，修改数量，删除商品，查看总价"
  }'
```

#### 3. AI生成PRD
```bash
# 前端操作：在PRD生成页面点击"生成PRD"按钮
# 或通过API调用
curl -X POST http://localhost:8080/api/prd/generate \
  -H "Content-Type: application/json" \
  -d '{
    "ideaId": 1,
    "projectId": 1
  }'

# 实时查看AI流式生成过程
```

#### 4. 查看SDD验证
```bash
# 访问SDD验证报告
open http://localhost:5173/projects/1/sdd-report
```

## 开发调试

### 后端调试
```bash
# 使用IDEA/IntelliJ
# 1. 导入Maven项目
# 2. 配置运行配置
# 3. 设置断点
# 4. Debug模式运行

# 或命令行调试
mvn spring-boot:run -Dspring-boot.run.jvmArguments="-Xdebug -Xrunjdwp:transport=dt_socket,server=y,suspend=n,address=5005"
```

### 前端调试
```bash
# 使用VS Code
# 1. 安装Volar插件
# 2. F5启动调试
# 3. 浏览器DevTools

# 热重载
npm run dev  # 已自动启用热重载
```

### Node.js调试
```bash
# 使用VS Code
# 1. 创建launch.json
# 2. 选择"Node.js: Attach"
# 3. F5启动调试

# 或命令行
node --inspect-brk src/index.ts
```

## 常见问题

### 1. 数据库连接失败
```bash
# 检查MySQL是否启动
mysql.server status

# 检查配置
cat backend/.env

# 测试连接
mysql -h localhost -u root -p ai_delivery
```

### 2. Redis连接失败
```bash
# 检查Redis是否启动
redis-cli ping
# 应该返回 PONG

# 检查端口
lsof -i:6379
```

### 3. 端口被占用
```bash
# 查看端口占用
lsof -i:8080  # 后端
lsof -i:3000  # Node.js
lsof -i:5173  # 前端

# 杀死进程
kill -9 <PID>

# 或修改配置文件中的端口
```

### 4. AI API调用失败
```bash
# 检查API Key配置
cat nodejs-middleware/.env | grep API_KEY

# 测试API连通性
curl https://api.anthropic.com/v1/models \
  -H "x-api-key: YOUR_API_KEY"
```

### 5. Maven依赖下载慢
```xml
<!-- 在 ~/.m2/settings.xml 中配置国内镜像 -->
<mirrors>
  <mirror>
    <id>aliyun</id>
    <mirrorOf>central</mirrorOf>
    <url>https://maven.aliyun.com/repository/public</url>
  </mirror>
</mirrors>
```

## 开发工作流

### 1. 创建新功能
```bash
# 1. 创建分支
git checkout -b feature/your-feature-name

# 2. 开发代码
# 3. 运行测试
mvn test              # 后端测试
npm test              # 前端测试

# 4. 提交代码
git add .
git commit -m "feat: add your feature"

# 5. 推送并创建PR
git push origin feature/your-feature-name
```

### 2. SDD开发流程
```java
// 1. 定义SDD规范
@FormalSpec(description = "用户余额管理")
@Invariant("balance >= 0")
public class UserBalance {

    // 2. 添加前置和后置条件
    @Requires("amount > 0")
    @Ensures("balance == old(balance) - amount")
    public void deduct(double amount) {
        balance -= amount;
    }

    // 3. 运行验证
    // SDD验证会自动在运行时执行
}

// 4. 查看验证报告
// 访问 /api/sdd/verification-results
```

## 性能优化

### 开发环境优化
```yaml
# application-dev.yml
spring:
  devtools:
    restart:
      enabled: true
  jpa:
    show-sql: true

logging:
  level:
    root: DEBUG
```

### 生产环境优化
```yaml
# application-prod.yml
spring:
  jpa:
    show-sql: false

server:
  compression:
    enabled: true

logging:
  level:
    root: INFO
```

## 下一步

1. 📖 阅读 [架构文档](./ARCHITECTURE.md)
2. 🔧 查看 [开发指南](./DEVELOPMENT_GUIDE.md)
3. 🚀 运行 [完整Demo](./DEMO_GUIDE.md)
4. 💡 贡献代码，查看 [贡献指南](./CONTRIBUTING.md)

## 获取帮助

- 📝 查看文档: `docs/`
- 🐛 报告Bug: GitHub Issues
- 💬 讨论: GitHub Discussions
- 📧 邮件: support@aidelivery.com

---

*祝开发愉快！*
