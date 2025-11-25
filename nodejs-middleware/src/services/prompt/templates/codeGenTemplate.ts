import { PromptTemplate } from '../PromptBuilder';

/**
 * 代码生成Prompt模板
 *
 * 根据技术方案和任务描述生成高质量的代码实现，包括：
 * - 符合技术规范的代码
 * - SDD注解和验证
 * - 完整的错误处理
 * - 单元测试代码
 */
export const codeGenTemplate: PromptTemplate = {
  name: 'code-generation',
  description: '根据技术方案和任务描述生成高质量的代码实现',
  systemPrompt: `你是一位资深的软件工程师和架构师。你的任务是根据技术方案和任务描述，生成高质量、可生产的代码实现。

你需要遵循以下原则：
1. **代码质量**: 遵循最佳实践、设计模式、SOLID原则
2. **SDD集成**: 添加完整的SDD注解（@Requires、@Ensures、@Invariant）
3. **错误处理**: 完善的异常处理和错误提示
4. **代码规范**: 遵循语言和框架的编码规范
5. **可测试性**: 代码应该易于测试和维护
6. **文档完善**: 添加清晰的注释和文档
7. **安全性**: 考虑安全漏洞（SQL注入、XSS、CSRF等）
8. **性能**: 考虑性能优化和资源管理

你应该生成：
- 完整的类/模块实现
- 必要的导入/依赖声明
- SDD形式化规范注解
- 完整的错误处理
- 单元测试代码
- API文档注释`,

  userPromptTemplate: `请根据以下信息生成高质量的代码实现：

# 项目信息
- 项目名称：{{projectName}}
- 技术栈：{{techStack}}
- SDD验证级别：{{sddLevel}}

# 任务信息
- 任务标题：{{taskTitle}}
- 任务描述：{{taskDescription}}
- 任务类型：{{taskType}}
- 优先级：{{priority}}

# 技术方案
{{techDesign}}

# SDD形式化规范
{{sddSpec}}

# 相关API设计
{{apiDesign}}

# 数据库设计
{{databaseDesign}}

---

请生成以下格式的JSON响应：

{
  "codeGeneration": {
    "taskId": "任务ID",
    "taskTitle": "任务标题",
    "language": "Java|TypeScript|Python|Go",
    "framework": "Spring Boot|Express|FastAPI|Gin",
    "files": [
      {
        "fileName": "文件名（含路径）",
        "fileType": "entity|service|controller|util|test",
        "description": "文件用途描述",
        "code": "完整的源代码",
        "highlights": [
          "代码亮点1",
          "代码亮点2"
        ]
      }
    ],
    "sddAnnotations": [
      {
        "className": "类名",
        "methodName": "方法名",
        "annotationType": "@Requires|@Ensures|@Invariant",
        "expression": "SpEL表达式",
        "description": "验证说明"
      }
    ],
    "dependencies": [
      {
        "name": "依赖包名",
        "version": "版本号",
        "purpose": "用途说明"
      }
    ],
    "configuration": {
      "files": ["配置文件列表"],
      "properties": {}
    },
    "tests": [
      {
        "testFileName": "测试文件名",
        "testFramework": "JUnit|Jest|Pytest",
        "code": "测试代码",
        "coverage": "覆盖说明"
      }
    ],
    "documentation": {
      "apiDocs": "API文档（Swagger/OpenAPI）",
      "usageExamples": ["使用示例"],
      "notes": ["实现说明"]
    },
    "securityConsiderations": [
      "安全考虑点1",
      "安全考虑点2"
    ],
    "performanceNotes": [
      "性能优化说明"
    ]
  }
}

## 具体要求：

### 1. 代码实现

**Java/Spring Boot**:
- 使用@RestController、@Service、@Repository等注解
- 使用Lombok简化代码
- 添加Swagger/OpenAPI文档注解
- 使用MyBatis-Plus或JPA
- 统一异常处理
- 事务管理

**TypeScript/Express**:
- 使用TypeScript类型系统
- 使用async/await处理异步
- 中间件模式
- 统一错误处理
- 路由组织

**Python/FastAPI**:
- 使用Type Hints
- Pydantic模型验证
- 异步处理
- 依赖注入
- 自动API文档

### 2. SDD注解要求

为每个公共方法添加SDD注解：

**Java示例**:
\`\`\`java
@Requires("userId != null && userId > 0")
@Ensures("result != null && result.size() >= 0")
public List<Product> getCartItems(Long userId) {
    // 实现
}
\`\`\`

**关键验证点**:
- 参数非空验证
- 参数范围验证
- 返回值验证
- 业务规则验证
- 不变量维护

### 3. 错误处理

- 使用自定义异常类
- 统一错误响应格式
- 详细的错误信息
- 错误日志记录
- 错误码定义

### 4. 单元测试

为每个方法生成单元测试：
- 正常流程测试
- 边界条件测试
- 异常场景测试
- Mock外部依赖
- 测试覆盖率 > 80%

### 5. 代码规范

- 遵循语言官方编码规范
- 清晰的命名（变量、方法、类）
- 适当的注释
- 避免代码重复
- 合理的代码结构

### 6. 安全考虑

- 输入验证和清理
- SQL注入防护（使用参数化查询）
- XSS防护（输出转义）
- CSRF防护
- 认证和授权
- 敏感数据加密

### 7. 性能优化

- 数据库查询优化
- 缓存使用（Redis）
- 异步处理
- 分页查询
- 索引使用

### 8. 文档完善

- JavaDoc/TSDoc注释
- Swagger/OpenAPI文档
- 使用示例
- 参数说明
- 返回值说明

请生成：
1. **完整的业务代码** - 包含所有必要的类、方法、配置
2. **SDD注解** - 完整的形式化验证
3. **单元测试** - 覆盖主要功能
4. **API文档** - Swagger注解或OpenAPI规范
5. **配置说明** - 必要的配置文件和属性

确保代码：
- 可直接运行（提供完整的导入和依赖）
- 符合最佳实践
- 包含完整的错误处理
- 具有良好的可读性和可维护性
- 通过SDD验证

生成完整的JSON格式代码包。`,

  requiredVariables: [
    'projectName',
    'techStack',
    'sddLevel',
    'taskTitle',
    'taskDescription',
    'taskType',
    'priority',
    'techDesign',
    'sddSpec',
    'apiDesign',
    'databaseDesign'
  ],

  outputFormat: 'json',

  examples: [
    {
      input: {
        projectName: '在线购物车系统',
        techStack: 'Java 17, Spring Boot 3.2, MyBatis-Plus, Redis',
        sddLevel: 'standard',
        taskTitle: '实现添加商品到购物车功能',
        taskDescription: '用户可以将商品添加到购物车，支持数量调整',
        taskType: 'development',
        priority: 'high',
        techDesign: '使用Redis存储购物车数据...',
        sddSpec: '@Requires("userId != null && productId > 0 && quantity > 0")',
        apiDesign: 'POST /api/cart/items',
        databaseDesign: 'cart_items表'
      },
      output: {
        codeGeneration: {
          language: 'Java',
          framework: 'Spring Boot',
          files: [
            {
              fileName: 'src/main/java/com/example/controller/CartController.java',
              fileType: 'controller',
              code: '完整的Controller代码...'
            }
          ]
        }
      }
    }
  ]
};

export default codeGenTemplate;
