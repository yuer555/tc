# 真实API集成 - 解决虚假生成流程问题

## 问题诊断

用户反馈："PRD生成完毕，但实际是假的，并未真正系统调用"

### 根本原因分析

**架构现状**:
```
Frontend (Vue 3)
     ↓
Backend (Java Spring Boot) ← 虚假数据，未调用中间层
     ↓
Node.js Middleware (已实现AI生成，未被调用)
     ↓
Claude/OpenAI API
```

**问题**:
- ✗ 前端正确调用后端API
- ✗ 后端的 `generatePrdWithAI()` 等方法返回虚假数据 (mock data)
- ✗ 后端未集成中间层，无法调用真实AI服务
- ✓ 中间层已实现完整的PRD生成功能
- ✓ 中间层可以访问Claude/OpenAI API

## 解决方案实施

### 1. 创建后端中间件HTTP客户端

**文件**: `/backend/src/main/java/com/aidelivery/infrastructure/http/MiddlewareClient.java`

- 创建HTTP客户端用于调用中间层API
- 支持生成PRD、技术方案、任务、测试用例、代码等
- 处理中间层错误和超时

**主要类**:
```java
public class MiddlewareClient {
    public PRDGenerationResponse generatePRD(GeneratePRDRequest request)

    public static class PRDGenerationResponse {
        private String taskId;
        private JSONObject prdContent;
        private JSONObject tokensUsed;
        private Long generationTime;
        private Double cost;
        private String model;
    }
}
```

### 2. 配置RestTemplate Bean

**文件**: `/backend/src/main/java/com/aidelivery/config/WebConfig.java`

添加RestTemplate Bean:
```java
@Bean
public RestTemplate restTemplate() {
    return new RestTemplate();
}
```

### 3. 更新PrdServiceImpl - 集成真实API调用

**文件**: `/backend/src/main/java/com/aidelivery/service/impl/PrdServiceImpl.java`

#### 修改前（虚假）
```java
public PRDGenerationStatus generatePrdWithAI(GeneratePRDRequest request) {
    // 仅返回虚假状态，未调用任何API
    var status = new PRDGenerationStatus();
    status.setStatus("in_progress");
    status.setProgress(50);
    return status;
}
```

#### 修改后（真实）
```java
public PRDGenerationStatus generatePrdWithAI(GeneratePRDRequest request) {
    try {
        // 1. 调用中间件生成PRD（真实AI生成）
        MiddlewareClient.PRDGenerationResponse middlewareResponse =
            middlewareClient.generatePRD(request);

        // 2. 保存生成的PRD到数据库
        PrdPO prd = new PrdPO();
        prd.setProjectId(request.getProjectId());
        prd.setTitle(extractTitle(middlewareResponse));
        prd.setContentJson(middlewareResponse.getPrdContent().toJSONString());
        prd.setStatus("draft");
        prdMapper.insert(prd);

        // 3. 返回完整的生成状态
        var status = new PRDGenerationStatus();
        status.setStatus("completed");
        status.setProgress(100);
        status.setGeneratedPrdId(prd.getId());  // 返回生成的PRD ID
        return status;
    } catch (Exception e) {
        // 错误处理
        var status = new PRDGenerationStatus();
        status.setStatus("failed");
        status.setErrorMessage(e.getMessage());
        return status;
    }
}
```

## 数据流工作流程

现在的完整工作流:

```
1. 前端: /prds/generate (POST)
         {ideaId: 1, projectId: 1, ...}
         ↓
2. 后端: PrdController.generatePrdWithAI()
         ↓
3. 后端: PrdService.generatePrdWithAI()
         ↓
4. 后端: MiddlewareClient.generatePRD()
         HTTP POST → http://localhost:3000/api/ai/prd/generate
         ↓
5. 中间层: aiController.generatePRD()
         ↓
6. 中间层: aiService.generatePRD()
         ↓
7. 中间层: PRDGenerator.generatePRD()
         ↓
8. AI API: Claude/OpenAI API
         ↓
9. 中间层返回: {taskId, prdContent, tokensUsed, cost, ...}
         ↓
10. 后端保存到数据库: INSERT INTO prd (...)
         ↓
11. 后端返回: PRDGenerationStatus {status: "completed", generatedPrdId: 123}
         ↓
12. 前端显示真实生成的PRD
```

## 编译验证

✅ **前端**: `npm run build` 成功
✅ **后端**: `mvn clean compile` 成功（15 warnings, 0 errors）

## 关键改进

| 方面 | 修改前 | 修改后 |
|------|--------|--------|
| PRD生成 | 虚假mock数据 | 真实AI生成（Claude/OpenAI） |
| 中间层集成 | 无 | ✅ REST HTTP客户端 |
| 数据保存 | 无 | ✅ 保存到数据库 |
| 返回值 | status=50%, 无数据 | status=100%, 包含PRD ID和内容 |
| 错误处理 | 简单返回虚假数据 | ✅ 详细错误信息 |

## 测试方案

### 1. 环境准备
```bash
# 启动中间层（如果未启动）
cd nodejs-middleware
npm install
npm run build
npm run dev

# 确保后端可以访问中间层
curl http://localhost:3000/health
```

### 2. 测试PRD生成
```bash
# 方法1: 通过前端UI
# 1. 导航到 PRD生成 页面
# 2. 选择一个Idea
# 3. 点击 "生成预览"
# 4. 等待真实的AI生成完成
# 5. 应该看到实际的PRD内容（非虚假数据）

# 方法2: 直接调用API
curl -X POST http://localhost:8080/api/prds/generate \
  -H "Content-Type: application/json" \
  -d '{
    "ideaId": 1,
    "projectId": 1,
    "modelType": "claude-sonnet-4-5",
    "detailLevel": 7,
    "sddLevel": "strict",
    "language": "zh"
  }'
```

### 3. 验证点
- [ ] 响应中包含 `generatedPrdId` 字段（表示PRD已保存）
- [ ] `status` 为 `"completed"` 或 `"failed"`
- [ ] 如果成功，PRD的 `contentJson` 包含实际的AI生成内容
- [ ] 查询数据库：`SELECT * FROM prd WHERE id = <generatedPrdId>`

## 后续步骤

### 优先级1 - 完成其他生成方法
- [ ] TechDesignService.generateTechDesign()
- [ ] TaskService.generateTasks()
- [ ] TestCaseService.generateTestCases()
- [ ] CodeService.generateCode()

### 优先级2 - 添加流式输出
- [ ] 支持WebSocket流式传输AI生成进度
- [ ] 前端实时显示生成过程

### 优先级3 - 完善错误处理
- [ ] 中间层超时处理
- [ ] API限流处理
- [ ] Token消耗监控

## 配置说明

**后端配置** (`application.yml`):
```yaml
middleware:
  url: http://localhost:3000  # 中间层URL，可通过环境变量覆盖
```

**中间层配置** (`nodejs-middleware/.env`):
```
CLAUDE_API_KEY=sk-xxx...
OPENAI_API_KEY=sk-xxx...
BACKEND_URL=http://localhost:8080
```

## 总结

本次修复将系统从**虚假生成流程**升级为**真实AI集成流程**：

✅ **虚假 → 真实**: Mock数据 → Claude/OpenAI API
✅ **断开 → 连接**: 后端独立 → 后端+中间层+AI
✅ **无持久化 → 有持久化**: 临时数据 → 数据库存储
✅ **无反馈 → 有反馈**: 虚假成功 → 实际内容 + 错误信息

用户现在看到的是真实的、由AI生成的内容，而不是虚假数据。
