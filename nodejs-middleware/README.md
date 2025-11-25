# AI Delivery Middleware (Node.js)

> Node.js中间层 - 负责AI模型集成和Prompt工程

## 📋 概述

这是AI驱动项目交付系统的Node.js中间层，主要职责是：

- **AI模型集成**: 支持Claude、OpenAI等多种AI模型
- **Prompt工程**: 提供PRD、技术方案、任务拆解等场景的Prompt模板
- **请求代理**: 作为前端和Java后端之间的桥梁
- **流式响应**: 支持AI生成内容的实时流式输出

---

## 🏗 技术栈

- **运行时**: Node.js 18+
- **语言**: TypeScript 5.3+
- **框架**: Express 4.18
- **AI SDK**:
  - `anthropic` - Claude API集成
  - `openai` - OpenAI API集成
- **HTTP客户端**: Axios
- **日志**: Winston
- **安全**: Helmet, CORS
- **WebSocket**: ws

---

## 📁 项目结构

```
nodejs-middleware/
├── src/
│   ├── config/           # 配置管理
│   │   └── index.ts      # 应用配置
│   ├── routes/           # 路由定义
│   │   ├── health.ts     # 健康检查路由
│   │   ├── ai.ts         # AI相关路由
│   │   └── project.ts    # 项目代理路由
│   ├── controllers/      # 控制器
│   │   ├── healthController.ts
│   │   ├── aiController.ts
│   │   └── projectController.ts
│   ├── services/         # 业务服务（TODO）
│   │   ├── aiService.ts
│   │   └── promptService.ts
│   ├── middleware/       # 中间件
│   │   ├── errorHandler.ts
│   │   └── requestLogger.ts
│   ├── utils/            # 工具函数
│   │   └── logger.ts     # Winston日志
│   ├── types/            # TypeScript类型定义
│   │   └── index.ts
│   ├── app.ts            # Express应用配置
│   └── index.ts          # 入口文件
├── logs/                 # 日志文件
├── package.json
├── tsconfig.json
├── .env.example          # 环境变量示例
└── README.md
```

---

## 🚀 快速开始

### 1. 安装依赖

```bash
cd nodejs-middleware
npm install
```

### 2. 配置环境变量

```bash
cp .env.example .env
```

编辑 `.env` 文件，配置以下关键参数：

```env
# Server
PORT=3000
NODE_ENV=development

# Java Backend
BACKEND_API_URL=http://localhost:8080

# Claude API
CLAUDE_API_KEY=your-claude-api-key-here
CLAUDE_MODEL=claude-3-5-sonnet-20241022

# OpenAI API
OPENAI_API_KEY=your-openai-api-key-here
OPENAI_MODEL=gpt-4-turbo-preview

# Default AI Model
DEFAULT_AI_MODEL=claude
```

### 3. 启动开发服务器

```bash
npm run dev
```

服务将在 `http://localhost:3000` 启动。

### 4. 构建生产版本

```bash
npm run build
npm start
```

---

## 🔌 API 端点

### Health Check (健康检查)

#### `GET /health`
基础健康检查

**响应示例**:
```json
{
  "status": "UP",
  "timestamp": "2025-11-20T10:00:00.000Z",
  "uptime": 123.456,
  "environment": "development",
  "version": "1.0.0"
}
```

#### `GET /health/ready`
就绪检查（包含后端连接状态）

**响应示例**:
```json
{
  "status": "READY",
  "timestamp": "2025-11-20T10:00:00.000Z",
  "checks": {
    "backend": "UP",
    "ai": {
      "claude": "CONFIGURED",
      "openai": "NOT_CONFIGURED"
    }
  }
}
```

#### `GET /health/live`
存活检查

---

### Project Proxy (项目代理)

#### `GET /api/projects`
获取所有项目（代理到Java后端）

#### `GET /api/projects/:id`
获取项目详情

#### `POST /api/projects`
创建项目

#### `PUT /api/projects/:id`
更新项目

#### `DELETE /api/projects/:id`
删除项目

---

### AI Generation (AI生成)

> 注意：以下端点当前返回占位符响应，完整AI集成待实现

#### `POST /api/ai/prd/generate`
从Idea生成PRD

**请求体**:
```json
{
  "ideaId": 1,
  "projectId": 1,
  "ideaContent": "购物车功能描述"
}
```

#### `POST /api/ai/tech-design/generate`
从PRD生成技术方案

#### `POST /api/ai/tasks/generate`
从技术方案生成任务列表

#### `POST /api/ai/test-cases/generate`
从任务生成测试用例

#### `POST /api/ai/code/generate`
从任务生成代码

#### `POST /api/ai/complete`
通用AI补全接口

**请求体**:
```json
{
  "prompt": "Your prompt here",
  "modelType": "claude",
  "temperature": 0.7,
  "maxTokens": 4096
}
```

---

## 🔧 配置说明

### 环境变量

| 变量名 | 说明 | 默认值 |
|--------|------|--------|
| `PORT` | 服务端口 | `3000` |
| `NODE_ENV` | 运行环境 | `development` |
| `BACKEND_API_URL` | Java后端地址 | `http://localhost:8080` |
| `BACKEND_TIMEOUT` | 后端请求超时(ms) | `30000` |
| `CLAUDE_API_KEY` | Claude API密钥 | - |
| `CLAUDE_MODEL` | Claude模型 | `claude-3-5-sonnet-20241022` |
| `CLAUDE_MAX_TOKENS` | Claude最大Token | `4096` |
| `CLAUDE_TEMPERATURE` | Claude温度 | `0.7` |
| `OPENAI_API_KEY` | OpenAI API密钥 | - |
| `OPENAI_MODEL` | OpenAI模型 | `gpt-4-turbo-preview` |
| `OPENAI_MAX_TOKENS` | OpenAI最大Token | `4096` |
| `OPENAI_TEMPERATURE` | OpenAI温度 | `0.7` |
| `DEFAULT_AI_MODEL` | 默认AI模型 | `claude` |
| `CORS_ORIGIN` | CORS允许的源 | `*` |
| `LOG_LEVEL` | 日志级别 | `info` |
| `WS_ENABLED` | 启用WebSocket | `true` |

---

## 📊 日志

日志使用Winston库，输出到：
- **控制台**: 彩色格式化输出
- **文件**:
  - `logs/combined.log` - 所有日志
  - `logs/error.log` - 仅错误日志

日志级别：
- `error` - 错误信息
- `warn` - 警告信息
- `info` - 常规信息（默认）
- `debug` - 调试信息

设置日志级别：
```env
LOG_LEVEL=debug
```

---

## 🧪 测试

### 测试健康检查

```bash
# 基础健康检查
curl http://localhost:3000/health

# 就绪检查
curl http://localhost:3000/health/ready

# 存活检查
curl http://localhost:3000/health/live
```

### 测试项目代理

```bash
# 获取所有项目
curl http://localhost:3000/api/projects

# 创建项目
curl -X POST http://localhost:3000/api/projects \
  -H "Content-Type: application/json" \
  -d '{
    "name": "测试项目",
    "description": "通过中间层创建",
    "sddLevel": "standard"
  }'
```

---

## 📝 开发计划

### ✅ 已完成
- [x] 项目结构搭建
- [x] TypeScript配置
- [x] Express服务器配置
- [x] 健康检查端点
- [x] 项目代理路由
- [x] 日志系统
- [x] 错误处理中间件
- [x] 环境配置管理

### 🚧 进行中
- [ ] AI服务集成
  - [ ] Claude适配器
  - [ ] OpenAI适配器
  - [ ] AI模型路由
- [ ] Prompt模板系统
  - [ ] PRD生成Prompt
  - [ ] 技术方案Prompt
  - [ ] 任务拆解Prompt
  - [ ] 测试用例Prompt
  - [ ] 代码生成Prompt

### 📋 待实现
- [ ] WebSocket支持（流式响应）
- [ ] 请求缓存
- [ ] 速率限制
- [ ] 单元测试
- [ ] 集成测试
- [ ] API文档（Swagger）
- [ ] Docker支持

---

## 🔐 安全

- **Helmet**: HTTP头安全
- **CORS**: 跨域资源共享控制
- **API密钥**: 环境变量存储（不提交到Git）
- **请求验证**: Express-validator（待实现）

---

## 📚 相关文档

- [项目总体文档](../README.md)
- [Java后端文档](../backend/README.md)
- [数据库设计](../database/README.md)
- [快速开始](../docs/QUICK_START.md)

---

## 🤝 贡献

请参考项目根目录的贡献指南。

---

## 📄 许可证

MIT License

---

*最后更新: 2025-11-20*
