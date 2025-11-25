# AI项目交付系统 - 前端

基于 Vue 3 + TypeScript + Element Plus 的企业级前端应用。

## 技术栈

- **框架**: Vue 3 (Composition API)
- **构建工具**: Vite
- **语言**: TypeScript
- **UI库**: Element Plus
- **路由**: Vue Router 4
- **状态管理**: Pinia
- **HTTP客户端**: Axios
- **图标**: Element Plus Icons

## 项目结构

```
frontend/
├── src/
│   ├── api/              # API 接口层
│   │   ├── http.ts       # HTTP 拦截器和基础配置
│   │   ├── project.ts    # 项目相关API
│   │   ├── idea.ts       # Idea相关API
│   │   └── workflow.ts   # 工作流相关API
│   ├── router/           # 路由配置
│   ├── stores/           # Pinia 状态管理
│   ├── views/            # 页面组件
│   │   ├── Home.vue                          # 首页
│   │   ├── Projects/                         # 项目管理
│   │   │   ├── ProjectList.vue
│   │   │   └── ProjectDetail.vue
│   │   ├── Ideas/                            # Idea管理
│   │   ├── Workflow/                         # 工作流
│   │   │   ├── PRDGeneration.vue
│   │   │   ├── TechDesign.vue
│   │   │   ├── TaskManagement.vue
│   │   │   ├── TestCaseGeneration.vue
│   │   │   └── CodeGeneration.vue
│   │   ├── Reports/                          # 报告
│   │   └── Settings/                         # 设置
│   ├── App.vue           # 根组件
│   └── main.ts           # 入口文件
├── index.html            # HTML 入口
├── vite.config.ts        # Vite 配置
├── tsconfig.json         # TypeScript 配置
└── package.json          # 项目配置

```

## 快速开始

### 环境要求

- Node.js >= 18.0.0
- npm >= 9.0.0

### 安装依赖

```bash
npm install
```

### 开发模式

```bash
npm run dev
```

应用将在 `http://localhost:5173` 启动

### 构建生产版本

```bash
npm run build
```

### 预览生产构建

```bash
npm run preview
```

### 代码检查和格式化

```bash
npm run lint
```

### 类型检查

```bash
npm run type-check
```

## API 配置

- **开发环境**: `http://localhost:8080/api`
- **生产环境**: 根据实际部署环境配置

在 `.env.development` 和 `.env.production` 文件中配置API地址。

## 主要功能模块

### 1. 项目管理
- 创建、编辑、删除项目
- 项目列表展示
- 项目详情查看

### 2. Idea管理
- 录入和管理创意想法
- Idea的版本管理
- 关联到具体项目

### 3. PRD生成
- 基于Idea自动生成产品需求文档
- 支持AI辅助编辑
- PRD审批流程

### 4. 技术方案设计
- 基于PRD生成技术方案
- 架构设计和技术选型
- 接口定义

### 5. 任务拆解
- WBS (Work Breakdown Structure) 生成
- 任务依赖分析
- 工作量估算

### 6. 测试用例生成
- 单元测试用例
- 集成测试用例
- SDD验证测试

### 7. 代码生成
- 自动代码生成
- 代码审查
- 合规性验证

### 8. 交付报告
- 自动生成交付报告
- 质量分析
- 进度跟踪

## 规范和约定

### 命名规范
- 组件文件: PascalCase (例: ProjectList.vue)
- 页面文件: PascalCase (例: Home.vue)
- 工具函数: camelCase (例: formatDate.ts)
- 常量: UPPER_SNAKE_CASE

### 代码风格
- 使用 Composition API
- 使用 TypeScript 类型注解
- 使用 `<script setup>` 语法

### 路由规范
- 页面级别组件放在 `views` 目录
- 可复用组件放在 `components` 目录
- 路由路径与文件结构保持一致

## 开发指南

### 添加新页面
1. 在 `src/views` 中创建对应的组件文件
2. 在 `src/router/index.ts` 中添加路由配置
3. 在主菜单中添加导航链接

### 调用API
```typescript
import { projectApi } from '@/api/project'

// 获取项目列表
const response = await projectApi.listProjects({ page: 1, pageSize: 10 })
```

### 状态管理
使用 Pinia 管理全局状态，在 `src/stores` 中创建 store：

```typescript
import { defineStore } from 'pinia'

export const useProjectStore = defineStore('project', () => {
  // 状态定义
  const projects = ref([])

  // 方法定义
  const fetchProjects = async () => {
    // API调用
  }

  return { projects, fetchProjects }
})
```

## 部署

### Docker 部署
```bash
npm run build
docker build -t ai-delivery-frontend .
docker run -p 80:80 ai-delivery-frontend
```

### Nginx 配置
```nginx
location / {
    root /usr/share/nginx/html;
    try_files $uri $uri/ /index.html;
}

location /api {
    proxy_pass http://backend-service:8080;
}
```

## 常见问题

### 1. 跨域问题
开发环境中，Vite 已配置代理转发，将API请求代理到后端服务。

### 2. 环境变量
- 开发环境: `.env.development`
- 生产环境: `.env.production`
- 本地覆盖: `.env.local`

### 3. TypeScript 错误
运行 `npm run type-check` 检查类型错误。

## 性能优化

- 路由懒加载
- 组件动态导入
- 代码分割
- 图片优化

## 安全性

- XSS 防护（Element Plus 已内置）
- CSRF 防护（API请求需包含token）
- 敏感信息不存储到 localStorage

## 贡献指南

1. Fork 项目
2. 创建功能分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 开启 Pull Request

## 许可证

MIT

## 联系方式

如有问题或建议，请提 Issue。
