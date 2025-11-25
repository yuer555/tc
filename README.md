# AI-Driven Project Delivery System (AI项目交付流程系统)

企业级AI辅助项目交付流程系统，基于SDD（Specification-Driven Development）开发范式，实现从Idea到交付的全流程AI自动化。

## 系统架构

```
┌─────────────────────────────────────────────────────────────┐
│           前端展示层 (Vue 3 + Element UI)                    │
└─────────────────────────────────────────────────────────────┘
                              ↓ HTTP/WebSocket
┌─────────────────────────────────────────────────────────────┐
│        Node.js 中间层 (AI集成 + Prompt工程)                  │
└─────────────────────────────────────────────────────────────┘
                              ↓ HTTP/REST
┌─────────────────────────────────────────────────────────────┐
│    Java后端层 (Spring Boot + MySQL + MyBatis-Plus)          │
└─────────────────────────────────────────────────────────────┘
```

## 技术栈

### 前端
- Vue 3
- Element Plus UI
- Vue Router
- Vuex/Pinia
- Axios

### 中间层
- Node.js 18+
- TypeScript
- Express
- WebSocket
- Redis

### 后端
- Java 17+
- Spring Boot 3.x
- MyBatis-Plus
- MySQL 8.0+
- Redis 7.0+
- AspectJ (SDD验证)

### AI集成
- Claude API (Anthropic)
- OpenAI API
- 多模型适配器支持

## 核心功能

### 主流程模块
1. **项目与Idea管理** - 项目创建、Idea录入、版本管理
2. **AI驱动PRD生成** - 自动生成产品需求文档和SDD形式化规范
3. **AI技术方案设计** - 架构设计、技术选型、接口定义
4. **AI任务拆解** - WBS生成、依赖分析、工作量估算
5. **AI测试用例生成** - 单元测试、集成测试、SDD验证测试
6. **AI编码实现** - 代码生成、代码审查
7. **自动化验收** - 测试执行、SDD合规性验证
8. **交付报告生成** - 自动化报告、质量分析

### 支撑模块
9. **多AI模型管理调度** - 模型配置、路由策略、成本优化
10. **SDD形式化验证引擎** - 规范解析、运行时验证、合规性检查
11. **工作流引擎** - 流程编排、状态管理、事件驱动
12. **上下文管理** - 项目上下文、对话历史、知识库

## SDD (Specification-Driven Development)

系统深度集成SDD开发范式，提供完整的形式化验证能力：

- **@Requires** - 方法前置条件
- **@Ensures** - 方法后置条件
- **@Invariant** - 类不变量
- **运行时验证** - AspectJ切面自动验证
- **合规性检查** - 注解覆盖率、验证通过率统计

## 项目结构

```
tc/
├── frontend/              # Vue 3 前端
├── nodejs-middleware/     # Node.js AI中间层
├── backend/              # Java Spring Boot 后端
├── database/             # 数据库脚本
└── docs/                 # 项目文档
```

## 快速开始

### 环境要求
- JDK 17+
- Node.js 18+
- MySQL 8.0+
- Redis 7.0+
- Maven 3.8+

### 数据库初始化
```bash
mysql -u root -p < database/init.sql
```

### 使用Docker运行依赖服务（推荐）
```bash
# 启动MySQL和Redis依赖服务
docker-compose up -d

# 查看服务状态
docker-compose ps
```

### 后端启动
```bash
cd backend
mvn spring-boot:run
```

### Node.js中间层启动
```bash
cd nodejs-middleware
npm install
npm run dev
```

### 前端启动
```bash
cd frontend
npm install
npm run dev
```

### 一键启动所有服务
```bash
# 启动所有服务（包括依赖、后端和中间层）
./scripts/start-all.sh
```

## 配置

### Docker环境配置
系统使用Docker来运行依赖服务（MySQL和Redis），相关配置在 `docker-compose.yml` 中定义：
- MySQL数据库：ai_delivery
- 数据库用户：root / rootpassword
- Redis：默认配置

### 后端环境配置
在 `backend/.env` 中配置后端环境变量：
```bash
# 数据库配置
DB_HOST=mysql
DB_PORT=3306
DB_NAME=ai_delivery
DB_USERNAME=root
DB_PASSWORD=rootpassword

# Redis配置
REDIS_HOST=redis
REDIS_PORT=6379
```

### AI模型配置
在 `nodejs-middleware/.env` 中配置：
```bash
CLAUDE_API_KEY=your_claude_api_key
OPENAI_API_KEY=your_openai_api_key
```

### 数据库配置
后端服务通过环境变量连接数据库，无需直接修改 `application.yml`：
- 使用Docker环境时，系统会自动连接到Docker中的MySQL服务
- 手动配置时，可在 `backend/.env` 文件中修改数据库连接参数

## Demo演示

系统提供完整的Demo演示，以"在线购物车系统"为例，展示从Idea到交付的全流程：

1. 输入Idea描述
2. AI生成PRD（含SDD规范）
3. AI设计技术方案
4. AI拆解任务
5. 生成测试用例（含SDD验证）
6. SDD运行时验证演示
7. 生成交付报告

## 开发计划

### 已完成（100%）✅
- [x] 项目架构设计
- [x] 目录结构创建
- [x] 数据库设计实现（12张表 + 2个视图 + 1个存储过程）
- [x] 后端基础框架（Spring Boot + MyBatis-Plus）
- [x] SDD验证引擎（AspectJ + SpEL）
- [x] 配置体系（Redis、Swagger、异步等）
- [x] 基础CRUD实现（Project、Idea）
- [x] Node.js中间层基础框架（TypeScript + Express）
- [x] 健康检查和API代理
- [x] AI适配器系统（Claude + OpenAI）
- [x] Prompt模板系统（PRD、技术方案、任务拆解、测试用例、代码生成）
- [x] PRD生成完整流程
- [x] 技术方案生成流程
- [x] 任务拆解流程
- [x] **测试用例生成流程**
- [x] **代码生成流程**
- [x] WebSocket流式响应
- [x] 实时AI内容推送
- [x] WebSocket测试页面
- [x] **PRD完整CRUD API**
- [x] **PRD审批流程**
- [x] **多维度PRD查询**
- [x] **TechDesign完整CRUD API**
- [x] **TechDesign审批流程**
- [x] **多维度TechDesign查询（PRD、项目、状态）**
- [x] **Task完整CRUD API**
- [x] **Task依赖循环检测**
- [x] **Task工时追踪和生命周期管理**
- [x] **多维度Task查询（技术方案、项目、状态、分配人、优先级、类型）**
- [x] **Demo演示数据（完整购物车系统项目）**

### 进行中（0%）
无

### 可选扩展
- [ ] 前端Vue 3 + Element Plus页面开发
- [ ] 任务看板（Kanban）和甘特图
- [ ] 代码审查工作流
- [ ] CI/CD集成
- [ ] 多人协作和权限管理

## 里程碑进度

- ✅ **里程碑1** (50%): SDD验证引擎完成 - [查看报告](docs/MILESTONE_1_COMPLETE.md)
- ✅ **里程碑2** (60%): 基础CRUD完成 - [查看报告](docs/MILESTONE_2_COMPLETE.md)
- ✅ **里程碑3** (65%): Node.js中间层基础完成 - [查看报告](docs/MILESTONE_3_COMPLETE.md)
- ✅ **里程碑4** (75%): AI服务集成完成 - [查看报告](docs/MILESTONE_4_COMPLETE.md)
- ✅ **里程碑5** (80%): WebSocket流式响应完成 - [查看报告](docs/MILESTONE_5_COMPLETE.md)
- ✅ **里程碑6** (85%): PRD API完善完成 - [查看报告](docs/MILESTONE_6_COMPLETE.md)
- ✅ **里程碑7** (90%): TechDesign API完成 - [查看报告](docs/MILESTONE_7_COMPLETE.md)
- ✅ **里程碑8** (95%): Task API完成 - [查看报告](docs/MILESTONE_8_COMPLETE.md)
- ✅ **里程碑9** (100%): AI Prompt模板 + Demo数据完成 - [查看报告](docs/MILESTONE_9_COMPLETE.md)

🎉 **项目核心功能100%完成！**

## 许可证

MIT License

## 联系方式

如有问题或建议，请提Issue。
