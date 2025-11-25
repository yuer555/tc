# 🚀 从这里开始

欢迎来到 **AI驱动的企业级项目交付流程系统**！

## ⚡ 快速开始（5分钟）

### 1. 环境要求
```bash
java -version          # 需要 JDK 17+
mysql --version        # 需要 MySQL 8.0+
redis-cli ping         # 需要 Redis 7.0+
docker --version       # 需要 Docker（推荐使用）
docker-compose version # 需要 Docker Compose
```

### 2. 初始化数据库（3种方法）

**方法A：使用Docker Compose（🌟推荐，自动解决编码问题）**
```bash
# 一键启动所有服务，包括MySQL、Redis
docker-compose up -d

# 验证初始化完成
docker logs ai_delivery_mysql | grep "ready for connections"

# 验证中文数据正确（测试编码）
docker-compose exec mysql mysql -uroot -prootpassword ai_delivery -e "SELECT id, name FROM project LIMIT 1;"
```

**方法B：本地MySQL（需要正确设置编码）**
```bash
# ⚠️ 重要：必须使用 --default-character-set=utf8mb4
mysql -h localhost -u root -p --default-character-set=utf8mb4 < database/init.sql
mysql -h localhost -u root -p --default-character-set=utf8mb4 < database/demo_data.sql

# 验证中文数据
mysql -h localhost -u root -p -e "USE ai_delivery; SELECT id, name FROM project LIMIT 1;"
```

**方法C：手动登录执行**
```bash
mysql -u root -p
SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci;
SOURCE /path/to/database/init.sql;
SOURCE /path/to/database/demo_data.sql;
```

**⚠️ 重要提示：中文乱码问题**
- 如果看到乱码，请参考：[CHARACTER_ENCODING_FIX.md](./database/CHARACTER_ENCODING_FIX.md)
- 使用Docker Compose方式可以完全避免编码问题
- 本地MySQL需要在启动时添加 `--character-set-server=utf8mb4`

### 3. 配置环境变量
```bash
cd backend
cat > .env << EOF
# 数据库配置
DB_HOST=localhost
DB_PORT=3306
DB_NAME=ai_delivery
DB_USERNAME=root
DB_PASSWORD=rootpassword
# 如果使用Docker，使用容器名称
# DB_HOST=mysql
# DB_PASSWORD=rootpassword

# Redis配置
REDIS_HOST=localhost
REDIS_PORT=6379
# 如果使用Docker
# REDIS_HOST=redis
EOF
```

### 4. 启动项目
```bash
# 方式1：使用启动脚本（推荐）
./scripts/start-all.sh

# 方式2：后端单独启动
cd backend
mvn spring-boot:run

# 方式3：使用Maven打包后运行
cd backend
mvn clean package
java -jar target/ai-delivery-system.jar
```

### 5. 访问系统
```bash
# Swagger API文档
open http://localhost:8080/swagger-ui.html

# 测试SDD功能
curl http://localhost:8080/api/sdd/demo/test-success
```

## 📚 文档导航

### 新手入门
1. [README.md](./README.md) - 项目概述和技术栈
2. [快速开始](./docs/QUICK_START.md) - 详细的环境搭建
3. [里程碑1完成](./docs/MILESTONE_1_COMPLETE.md) - 当前进度和功能

### 技术文档
4. [数据库设计](./database/README.md) - 12张表的完整说明
5. [**中文乱码问题解决方案** ⭐](./database/CHARACTER_ENCODING_FIX.md) - 彻底解决MySQL编码问题
6. [项目总结](./PROJECT_SUMMARY.md) - 详细的技术设计
7. [实现进度](./docs/IMPLEMENTATION_PROGRESS.md) - 开发进度追踪
8. [文件清单](./docs/FILES_CREATED.md) - 所有创建的文件

## 🎯 核心功能演示

### SDD验证引擎（已完成 ✅）

**银行账户示例**:
```java
@Invariant("balance >= 0")
public class BankAccount {

    @Requires("amount > 0 && balance >= amount")
    @Ensures("balance == old(balance) - amount")
    public boolean withdraw(double amount) {
        balance -= amount;
        return true;
    }
}
```

**测试接口**:
- ✅ `/api/sdd/demo/test-success` - 成功场景
- ✅ `/api/sdd/demo/test-precondition-violation` - 前置条件违反
- ✅ `/api/sdd/demo/test-transfer` - 转账测试
- ✅ `/api/sdd/demo/statistics` - 验证统计

## 📊 项目状态

**当前进度**: 50% ✅

| 模块 | 状态 | 完成度 |
|------|------|--------|
| SDD验证引擎 | ✅ | 100% |
| 数据库设计 | ✅ | 100% |
| Spring Boot框架 | ✅ | 100% |
| 配置类 | ✅ | 100% |
| 文档体系 | ✅ | 100% |
| 基础CRUD | ⏳ | 0% |
| Node.js中间层 | ⏳ | 0% |
| AI集成 | ⏳ | 0% |
| 前端 | ⏳ | 0% |

## 🎨 技术亮点

### 1. SDD验证引擎
- 基于AspectJ的无侵入验证
- SpEL表达式支持
- old()函数和result关键字
- 实时统计和监控

### 2. 数据库设计
- 12张核心表
- JSON字段存储复杂结构
- 视图和存储过程

### 3. 企业级架构
- 三层架构（Vue + Node.js + Java）
- 统一响应封装
- 全局异常处理
- 异步任务支持

## 🔥 立即体验

### 方式1：通过Swagger UI
```bash
# 1. 启动项目
mvn spring-boot:run

# 2. 访问Swagger
open http://localhost:8080/swagger-ui.html

# 3. 测试 "SDD演示" 接口组
```

### 方式2：通过curl
```bash
# 测试成功场景
curl http://localhost:8080/api/sdd/demo/test-success

# 测试前置条件违反
curl http://localhost:8080/api/sdd/demo/test-precondition-violation

# 查看验证统计
curl http://localhost:8080/api/sdd/demo/statistics
```

### 方式3：在代码中使用
```java
// 1. 在你的类上添加注解
@Invariant("yourField >= 0")
public class YourClass {

    // 2. 在方法上添加验证
    @Requires("param > 0")
    @Ensures("result != null")
    public Object yourMethod(int param) {
        // 业务逻辑
    }
}

// 3. Spring会自动验证！
```

## 📦 项目结构

```
tc/
├── README.md           ⭐ 从这里开始
├── START_HERE.md       ⭐ 本文件
├── PROJECT_SUMMARY.md  📄 项目总结
├── docs/               📚 文档
│   ├── QUICK_START.md
│   ├── MILESTONE_1_COMPLETE.md
│   └── ...
├── database/           💾 数据库
│   ├── README.md
│   └── init.sql        ⭐ 数据库脚本
├── backend/            ☕ Java后端
│   ├── pom.xml
│   └── src/main/
│       ├── java/
│       │   └── com/aidelivery/
│       │       ├── sdd/        ⭐ SDD核心
│       │       ├── config/     ⚙️ 配置
│       │       ├── common/     🔧 公共
│       │       └── controller/ 🎮 控制器
│       └── resources/
│           └── application.yml ⚙️ 配置文件
├── nodejs-middleware/  📦 Node.js（待实现）
└── frontend/           🎨 Vue前端（待实现）
```

## 💡 使用场景

### 场景1：学习SDD开发范式
- 查看 `BankAccountExample` 示例
- 运行Demo接口
- 查看验证统计

### 场景2：在项目中使用SDD
- 在关键业务类上添加注解
- 定义前置/后置条件
- 自动验证，自动测试

### 场景3：继续开发
- 实现业务CRUD
- 集成AI功能
- 开发前端页面

## 🎓 学习路径

### 初级（1小时）
1. 阅读 README.md
2. 启动项目
3. 测试Demo接口
4. 查看Swagger文档

### 中级（半天）
1. 理解SDD注解
2. 查看示例代码
3. 在自己的代码中使用
4. 查看验证统计

### 高级（1天）
1. 研究验证引擎实现
2. 理解AspectJ切面
3. 学习SpEL表达式
4. 自定义验证逻辑

## 🤝 贡献指南

### 报告问题
- GitHub Issues

### 贡献代码
1. Fork项目
2. 创建分支
3. 提交PR

### 改进文档
- 直接提交PR

## 📞 获取帮助

### 文档
- [完整文档](./docs/) - docs/目录
- [API文档](http://localhost:8080/swagger-ui.html) - Swagger UI

### 示例
- `BankAccountExample` - SDD示例
- `SddDemoController` - API示例

### 联系
- GitHub Issues
- Email: support@aidelivery.com

## 🎉 开始使用

**选择你的路径**：

1. **快速体验** → 运行Demo接口（5分钟）
2. **深入学习** → 阅读完整文档（1小时）
3. **开始开发** → 实现业务功能（按需）

**推荐路径**：
```bash
# 1. 快速开始
cat docs/QUICK_START.md

# 2. 查看已完成功能
cat docs/MILESTONE_1_COMPLETE.md

# 3. 了解项目全貌
cat PROJECT_SUMMARY.md

# 4. 开始编码！
```

---

**🚀 准备好了吗？让我们开始吧！**

```bash
# 一键启动（假设环境已配置）
mysql -u root -p < database/init.sql && \
cd backend && \
mvn spring-boot:run
```

然后访问: http://localhost:8080/swagger-ui.html

---

*最后更新: 2025-11-20*
*项目状态: 🟢 可用*
*完成度: 50%*

**Happy Coding! 🎊**
