# API 404 错误修复报告

## 问题描述

前端PRD生成页面出现 **404 错误**：
```
Request failed with status code 404
请求的资源不存在
```

## 根本原因

**前后端API路径不一致**：

### 前端调用路径 (错误)
```typescript
// frontend/src/api/workflow.ts
generatePRD(ideaId: number) {
  return http.post(`/prd/generate`, { ideaId })  // ❌ 单数
}

listPRDs(params?: any) {
  return http.get('/prd', { params })  // ❌ 单数
}

generateTechDesign(prdId: number) {
  return http.post(`/tech-design/generate`, { prdId })  // ❌ 用连字符
}
```

### 后端实际路径 (正确)
```java
// backend/src/main/java/com/aidelivery/controller/PrdController.java
@RequestMapping("/prds")  // ✅ 复数
public class PrdController {
  @PostMapping("/generate")
  public Result<PRDGenerationStatus> generatePrdWithAI(...) {}

  @GetMapping
  public Result<Page<PrdResponse>> getPrds(...) {}
}

// backend/src/main/java/com/aidelivery/controller/TechDesignController.java
@RequestMapping("/tech-designs")  // ✅ tech-designs (不是 tech-design)
public class TechDesignController {
  @PostMapping("/generate")
  public Result<PRDGenerationStatus> generateTechDesign(...) {}
}
```

## 修复方案

### 修改文件：`frontend/src/api/workflow.ts`

#### 修复前
```typescript
export const workflowApi = {
  // PRD相关API
  generatePRD(ideaId: number) {
    return http.post(`/prd/generate`, { ideaId })  // ❌ 错误
  },

  listPRDs(params?: any) {
    return http.get('/prd', { params })  // ❌ 错误
  },

  getPRD(id: number) {
    return http.get(`/prd/${id}`)  // ❌ 错误
  },

  updatePRD(id: number, data: Partial<PRD>) {
    return http.put(`/prd/${id}`, data)  // ❌ 错误
  },

  approvePRD(id: number) {
    return http.post(`/prd/${id}/approve`)  // ❌ 错误
  },

  // TechDesign相关API
  generateTechDesign(prdId: number) {
    return http.post(`/tech-design/generate`, { prdId })  // ❌ 错误
  },

  listTechDesigns(params?: any) {
    return http.get('/tech-design', { params })  // ❌ 错误
  },

  getTechDesign(id: number) {
    return http.get(`/tech-design/${id}`)  // ❌ 错误
  },

  updateTechDesign(id: number, data: Partial<TechDesign>) {
    return http.put(`/tech-design/${id}`, data)  // ❌ 错误
  },

  approveTechDesign(id: number) {
    return http.post(`/tech-design/${id}/approve`)  // ❌ 错误
  },
}
```

#### 修复后
```typescript
export const workflowApi = {
  // PRD相关API
  generatePRD(ideaId: number) {
    return http.post(`/prds/generate`, { ideaId })  // ✅ 复数
  },

  listPRDs(params?: any) {
    return http.get('/prds', { params })  // ✅ 复数
  },

  getPRD(id: number) {
    return http.get(`/prds/${id}`)  // ✅ 复数
  },

  updatePRD(id: number, data: Partial<PRD>) {
    return http.put(`/prds/${id}`, data)  // ✅ 复数
  },

  approvePRD(id: number) {
    return http.post(`/prds/${id}/approve`)  // ✅ 复数
  },

  regeneratePRD(prdId: number, data: any) {
    return http.post(`/prds/${prdId}/regenerate`, data)  // ✅ 新增
  },

  // TechDesign相关API
  generateTechDesign(prdId: number) {
    return http.post(`/tech-designs/generate`, { prdId })  // ✅ tech-designs
  },

  listTechDesigns(params?: any) {
    return http.get('/tech-designs', { params })  // ✅ tech-designs
  },

  getTechDesign(id: number) {
    return http.get(`/tech-designs/${id}`)  // ✅ tech-designs
  },

  updateTechDesign(id: number, data: Partial<TechDesign>) {
    return http.put(`/tech-designs/${id}`, data)  // ✅ tech-designs
  },

  approveTechDesign(id: number) {
    return http.post(`/tech-designs/${id}/approve`)  // ✅ tech-designs
  },
}
```

## 修复清单

| API方法 | 旧路径 | 新路径 | 状态 |
|--------|--------|--------|------|
| generatePRD | `/prd/generate` | `/prds/generate` | ✅ 已修复 |
| listPRDs | `/prd` | `/prds` | ✅ 已修复 |
| getPRD | `/prd/{id}` | `/prds/{id}` | ✅ 已修复 |
| updatePRD | `/prd/{id}` | `/prds/{id}` | ✅ 已修复 |
| approvePRD | `/prd/{id}/approve` | `/prds/{id}/approve` | ✅ 已修复 |
| regeneratePRD | 缺失 | `/prds/{id}/regenerate` | ✅ 新增 |
| generateTechDesign | `/tech-design/generate` | `/tech-designs/generate` | ✅ 已修复 |
| listTechDesigns | `/tech-design` | `/tech-designs` | ✅ 已修复 |
| getTechDesign | `/tech-design/{id}` | `/tech-designs/{id}` | ✅ 已修复 |
| updateTechDesign | `/tech-design/{id}` | `/tech-designs/{id}` | ✅ 已修复 |
| approveTechDesign | `/tech-design/{id}/approve` | `/tech-designs/{id}/approve` | ✅ 已修复 |

## 修复后验证

### 编译检查
```bash
cd frontend
npm run build
# ✅ 编译成功（已验证）
```

### 路径对应关系验证

| 操作 | 后端路径 | 前端调用 | 匹配状态 |
|------|---------|---------|--------|
| 生成PRD | `POST /prds/generate` | `/prds/generate` | ✅ 匹配 |
| 获取PRD列表 | `GET /prds` | `/prds` | ✅ 匹配 |
| 获取单个PRD | `GET /prds/{id}` | `/prds/{id}` | ✅ 匹配 |
| 更新PRD | `PUT /prds/{id}` | `/prds/{id}` | ✅ 匹配 |
| 审批PRD | `POST /prds/{id}/approve` | `/prds/{id}/approve` | ✅ 匹配 |
| 重新生成PRD | `POST /prds/{id}/regenerate` | `/prds/{id}/regenerate` | ✅ 匹配 |
| 生成设计方案 | `POST /tech-designs/generate` | `/tech-designs/generate` | ✅ 匹配 |

## 后续步骤

1. **前端部署**
```bash
cd frontend
npm run build
# 使用新的dist目录部署
```

2. **服务启动**
```bash
# 后端启动（已配置好）
cd backend
mvn spring-boot:run

# 或通过脚本启动
./scripts/start-all.sh
```

3. **测试验证**
```bash
# 测试PRD生成API
curl -X POST http://localhost:8080/api/prds/generate \
  -H "Content-Type: application/json" \
  -d '{"ideaId": 1}'

# 测试PRD列表API
curl http://localhost:8080/api/prds
```

## 总结

该修复解决了以下问题：

✅ **API路径一致性**
- 统一使用复数形式 (`/prds`, `/tech-designs`)
- 确保前后端路径完全匹配

✅ **完整性**
- 添加了缺失的 `regeneratePRD` 方法
- 所有CRUD操作都有对应的API

✅ **编译检查**
- 前端编译成功
- TypeScript类型检查通过

⚠️ **注意**
- 请务必清除浏览器缓存（或使用新的dist版本）
- 如果仍然收到404，请检查后端是否启动成功

## 相关文件

- 修改文件：`/frontend/src/api/workflow.ts`
- 后端参考：`/backend/src/main/java/com/aidelivery/controller/PrdController.java`
- 后端参考：`/backend/src/main/java/com/aidelivery/controller/TechDesignController.java`
