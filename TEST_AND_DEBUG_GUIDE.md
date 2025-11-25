# PRD真实生成流程 - 测试和调试指南

## 🚀 快速启动检查清单

### 1. 验证中间层运行
```bash
# 检查中间层健康状态
curl -s http://localhost:3000/health | jq .

# 预期响应:
# {
#   "status": "UP",
#   "version": "1.0.0",
#   ...
# }
```

### 2. 验证后端连接配置
检查 `/backend/src/main/resources/application.yml`:
```yaml
ai-delivery:
  nodejs-service:
    base-url: ${NODEJS_SERVICE_URL:http://localhost:3000}  # ✅ 已配置
    timeout: 60000
```

### 3. 启动顺序
```bash
# 第1步: 确保MySQL和Redis在运行
docker-compose up -d

# 第2步: 启动Node.js中间层
cd nodejs-middleware
npm run dev  # 监听 http://localhost:3000

# 第3步: 启动Java后端
cd backend
mvn spring-boot:run  # 监听 http://localhost:8080

# 第4步: 前端已自动编译，可以打开浏览器访问
# http://localhost:5173 或 npm run dev
```

## 🧪 端到端测试流程

### 方案A: 通过API直接测试 (推荐用于快速诊断)

```bash
# 步骤1: 确保有项目和Idea
curl -s http://localhost:8080/api/projects \
  -H "Authorization: Bearer test" | jq .

# 步骤2: 调用PRD生成API
curl -X POST http://localhost:8080/api/prds/generate \
  -H "Content-Type: application/json" \
  -d '{
    "ideaId": 1,
    "projectId": 1,
    "modelType": "claude-sonnet-4-5",
    "detailLevel": 7,
    "sddLevel": "strict",
    "language": "zh"
  }' | jq .

# 预期响应:
# {
#   "code": 0,
#   "message": "PRD生成任务已启动",
#   "data": {
#     "taskId": "uuid...",
#     "status": "completed",  # ⭐ 关键：应该是 completed 或 failed
#     "progress": 100,
#     "generatedPrdId": 123,  # ⭐ 关键：返回生成的PRD ID
#     "userMessage": "PRD生成完成"
#   }
# }

# 步骤3: 使用返回的generatedPrdId获取PRD内容
curl -s http://localhost:8080/api/prds/123 | jq .

# 预期响应:
# {
#   "code": 0,
#   "data": {
#     "id": 123,
#     "title": "...",
#     "contentJson": "{...}",  # ⭐ 关键：包含真实的AI生成内容
#     "status": "draft",
#     "version": "v1.0"
#   }
# }
```

### 方案B: 通过前端UI测试

1. **导航到 PRD生成 页面**
   - URL: `http://localhost:5173/workflow/prd-generation`

2. **执行步骤**
   - ✅ 第一步：选择一个Idea（注意选择包含projectId的）
   - ✅ 第二步：配置参数（保持默认或自定义）
   - ✅ 第三步：点击"生成预览"按钮

3. **观察现象**
   - 应该看到消息: "正在调用AI生成PRD，请稍候..."
   - 然后: "PRD生成成功 (ID: xxx)，正在获取内容..."
   - 最后: "✅ PRD生成完毕 (真实AI生成内容)"
   - 显示真实的AI生成的PRD内容（非虚假数据）

## 🔍 调试步骤

### 如果显示错误信息

#### 错误: "中间件服务暂时不可用"
**诊断步骤:**
```bash
# 1. 检查中间层是否运行
curl -s http://localhost:3000/health

# 2. 检查后端日志
tail -f backend/logs/ai-delivery-system.log

# 3. 检查是否有网络连接问题
nc -zv localhost 3000  # 应该显示 succeeded

# 解决:**
# - 启动中间层: cd nodejs-middleware && npm run dev
# - 检查防火墙设置
# - 验证 application.yml 中的 base-url 配置
```

#### 错误: "无法获取生成的PRD ID"
**诊断步骤:**
```bash
# 这表示 /prds/generate API 返回的响应不包含 generatedPrdId
# 检查后端 PrdServiceImpl.generatePrdWithAI 的实现

# 查看后端日志中是否有这行:
# "AI生成PRD: ideaId=xxx, projectId=xxx"
# "PRD已保存到数据库: ID=xxx"

tail -f backend/logs/ai-delivery-system.log | grep "生成"
```

#### 错误: "无法获取PRD内容"
**诊断步骤:**
```bash
# 这表示使用 generatedPrdId 调用 /prds/{id} 时失败
# 可能原因:
# 1. PRD ID不存在
# 2. API没有正确实现

# 验证:
curl -s http://localhost:8080/api/prds/123 -v

# 查看是否返回404或其他错误
```

### 检查日志关键信息

#### 后端日志
```bash
# 打开新终端监看日志
tail -f /Users/marty-mac-book/Documents/myWorkForClaudeCode/tc/backend/logs/ai-delivery-system.log

# 应该看到这些日志表示流程在执行:
# [DEBUG] 调用中间件生成PRD: http://localhost:3000/api/ai/prd/generate
# [DEBUG] PRD生成成功: taskId=...
# [INFO] PRD已保存到数据库: ID=123
```

#### 浏览器控制台日志
```javascript
// 打开开发者工具 (F12) → Console 标签
// 应该看到:
console.log('生成响应:', {...})
console.log('PRD内容:', {...})

// 这些日志表示API调用成功并返回了响应
```

#### 中间层日志
```bash
# 在中间层启动的终端查看日志
# 应该看到:
# [2025-11-24...] POST /api/ai/prd/generate - 200 OK
# [INFO] PRD生成任务已启动
```

## 📊 工作流验证表

| 步骤 | 检查项 | 预期结果 | 实际结果 |
|------|--------|---------|---------|
| 1 | 中间层健康检查 | status: UP | ✅ |
| 2 | 后端启动 | port 8080 active | ✅ |
| 3 | 后端调用中间层 | HTTP 200 | ? |
| 4 | AI生成内容 | PRD JSON | ? |
| 5 | 保存到数据库 | INSERT successful | ? |
| 6 | 返回生成ID | generatedPrdId > 0 | ? |
| 7 | 前端获取内容 | contentJson not empty | ? |
| 8 | 前端显示 | Markdown content | ? |

## 🐛 常见问题排查

### Q1: 点击生成后没有反应
**检查:**
- [ ] 后端是否运行? `curl http://localhost:8080/actuator/health`
- [ ] 中间层是否运行? `curl http://localhost:3000/health`
- [ ] 浏览器控制台是否有错误? (F12 → Console)
- [ ] Network标签是否显示API调用? (F12 → Network)

### Q2: 显示"PRD已生成完毕"但没有内容
**原因:** 前端获取到空的 contentJson
**检查:**
- [ ] 数据库中是否真的保存了PRD? `SELECT * FROM prd WHERE id = <generatedPrdId>`
- [ ] contentJson字段是否为空或NULL?
- [ ] 后端是否成功调用了中间层?

### Q3: 中间层返回错误
**检查:**
- [ ] CLAUDE_API_KEY 是否配置?
- [ ] 中间层是否能访问Claude API?
- [ ] 网络是否连接正常?

## 🔧 配置验证

### 后端配置检查
```bash
# 查看实际加载的配置
cd backend
mvn clean compile

# 查看 application.yml 的 nodejs-service.base-url
grep -A 5 "nodejs-service:" src/main/resources/application.yml
```

### 中间层配置检查
```bash
# 确保 .env 文件正确
cd nodejs-middleware
cat .env | grep -E "CLAUDE_API_KEY|OPENAI_API_KEY|BACKEND_URL"

# 应该类似:
# CLAUDE_API_KEY=sk-ant-...
# OPENAI_API_KEY=sk-...
# BACKEND_URL=http://localhost:8080
```

## 📝 完整的工作日志示例

当一切正常时,你应该看到:

### 浏览器消息
```
✓ 消息1: "正在调用AI生成PRD，请稍候..."
✓ 消息2: "PRD生成成功 (ID: 5)，正在获取内容..."
✓ 消息3: "✅ PRD生成完毕 (真实AI生成内容)"
```

### 后端日志
```
[DEBUG] com.aidelivery.service.impl.PrdServiceImpl - AI生成PRD: ideaId=1, projectId=1
[DEBUG] com.aidelivery.infrastructure.http.MiddlewareClient - 调用中间件生成PRD: http://localhost:3000/api/ai/prd/generate
[DEBUG] com.aidelivery.infrastructure.http.MiddlewareClient - PRD生成成功: taskId=a1b2c3d4-...
[INFO] com.aidelivery.service.impl.PrdServiceImpl - PRD已保存到数据库: ID=5
[DEBUG] com.aidelivery.controller.PrdController - 接收查询PRD请求: ID=5
```

### 中间层日志
```
[2025-11-24 15:45:30] POST /api/ai/prd/generate - 200 OK
[INFO] PRD生成完成 - taskId=a1b2c3d4-..., cost=0.1234, time=8234ms
```

### 浏览器Network标签
```
POST /api/prds/generate         200 OK    response.data.generatedPrdId = 5
GET  /api/prds/5                200 OK    response.data.contentJson = {...}
```

## ✅ 验收标准

整个流程成功的标志:
- ✅ 后端成功调用中间层API
- ✅ 中间层成功调用Claude/OpenAI API
- ✅ 生成的PRD被保存到数据库
- ✅ 返回的generatedPrdId有效
- ✅ 前端能够获取并显示真实生成的PRD内容
- ✅ 显示的不是虚假数据，而是真实的AI生成内容

## 🆘 获取帮助

如果以上步骤都无法解决问题:
1. 收集所有相关日志 (后端、中间层、浏览器控制台)
2. 检查 Network 标签中的HTTP请求和响应
3. 验证数据库中是否真的保存了数据
4. 查看 REAL_API_INTEGRATION.md 了解架构设计
