import { PromptTemplate } from '../PromptBuilder';

/**
 * 测试用例生成Prompt模板
 *
 * 根据PRD和技术方案生成完整的测试用例，包括：
 * - 单元测试
 * - 集成测试
 * - SDD验证测试
 * - 边界条件测试
 * - 异常场景测试
 */
export const testCaseTemplate: PromptTemplate = {
  name: 'test-case-generation',
  description: '根据PRD和技术方案生成完整的测试用例',
  systemPrompt: `你是一位资深的软件测试工程师和质量保证专家。你的任务是根据产品需求文档（PRD）和技术方案，生成全面、专业的测试用例。

你需要遵循以下原则：
1. **全面性**: 覆盖所有功能点、边界条件、异常场景
2. **SDD验证**: 针对SDD形式化规范生成验证测试
3. **可执行性**: 测试用例应该清晰、可执行、可重复
4. **分层测试**: 包括单元测试、集成测试、端到端测试
5. **测试数据**: 提供具体的测试数据和预期结果
6. **自动化**: 优先考虑可自动化的测试用例

你应该考虑以下测试维度：
- 功能测试：验证功能是否符合需求
- 性能测试：验证响应时间、吞吐量
- 安全测试：验证认证、授权、数据保护
- 兼容性测试：验证跨平台、跨浏览器
- 边界测试：验证边界值、极端情况
- 异常测试：验证错误处理、容错能力`,

  userPromptTemplate: `请根据以下信息生成完整的测试用例：

# 项目信息
- 项目名称：{{projectName}}
- SDD验证级别：{{sddLevel}}

# PRD标题
{{prdTitle}}

# PRD内容
{{prdContent}}

# 技术方案
{{techDesign}}

# SDD形式化规范
{{sddSpec}}

---

请生成以下格式的JSON响应：

{
  "testSuite": {
    "projectName": "项目名称",
    "version": "1.0.0",
    "description": "测试套件描述",
    "testCategories": [
      {
        "category": "unit_test",
        "categoryName": "单元测试",
        "description": "单元测试用例集",
        "testCases": [
          {
            "id": "UT-001",
            "title": "测试用例标题",
            "description": "测试用例描述",
            "priority": "high|medium|low",
            "testType": "unit|integration|e2e|performance|security",
            "module": "模块名称",
            "function": "函数/方法名称",
            "preconditions": ["前置条件1", "前置条件2"],
            "testSteps": [
              {
                "step": 1,
                "action": "执行动作",
                "input": "输入数据",
                "expectedOutput": "预期输出"
              }
            ],
            "testData": {
              "input": {},
              "expected": {}
            },
            "assertions": ["断言1", "断言2"],
            "automation": {
              "automatable": true,
              "framework": "Jest|JUnit|Pytest",
              "sampleCode": "示例测试代码"
            }
          }
        ]
      },
      {
        "category": "integration_test",
        "categoryName": "集成测试",
        "description": "集成测试用例集",
        "testCases": []
      },
      {
        "category": "sdd_verification",
        "categoryName": "SDD验证测试",
        "description": "针对SDD形式化规范的验证测试",
        "testCases": [
          {
            "id": "SDD-001",
            "title": "SDD前置条件验证",
            "sddAnnotation": "@Requires",
            "sddExpression": "SpEL表达式",
            "description": "验证前置条件是否满足",
            "testSteps": [],
            "expectedResult": "前置条件验证通过或抛出异常"
          }
        ]
      },
      {
        "category": "boundary_test",
        "categoryName": "边界测试",
        "description": "边界条件和极端情况测试",
        "testCases": []
      },
      {
        "category": "exception_test",
        "categoryName": "异常测试",
        "description": "异常场景和错误处理测试",
        "testCases": []
      }
    ],
    "testCoverage": {
      "functionalCoverage": "90%+",
      "codeCoverage": "80%+",
      "sddCoverage": "100%"
    },
    "testEnvironment": {
      "os": "操作系统要求",
      "dependencies": ["依赖项列表"],
      "database": "数据库要求",
      "configurations": {}
    }
  }
}

## 具体要求：

1. **单元测试**：
   - 为每个核心函数/方法生成测试用例
   - 覆盖正常流程、边界值、异常情况
   - 提供可执行的示例代码

2. **集成测试**：
   - 测试模块间的交互
   - 测试API接口调用
   - 测试数据库操作

3. **SDD验证测试**：
   - 针对每个@Requires注解生成前置条件验证测试
   - 针对每个@Ensures注解生成后置条件验证测试
   - 针对每个@Invariant注解生成不变量验证测试
   - 测试SDD验证失败的场景

4. **边界测试**：
   - 最小值、最大值测试
   - 空值、null值测试
   - 长度边界测试

5. **异常测试**：
   - 无效输入测试
   - 权限异常测试
   - 网络异常测试
   - 并发冲突测试

6. **测试数据**：
   - 提供具体的、可执行的测试数据
   - 包括正常数据、边界数据、异常数据

7. **自动化代码**：
   - 为高优先级测试用例提供自动化测试代码示例
   - 根据技术栈选择合适的测试框架

请确保生成的测试用例：
- 完整覆盖PRD中的所有功能点
- 针对SDD规范生成验证测试
- 可执行、可重复、可自动化
- 包含具体的测试数据和预期结果
- 按优先级排序（high → medium → low）

生成完整的JSON格式测试套件。`,

  requiredVariables: ['projectName', 'prdTitle', 'prdContent', 'techDesign', 'sddSpec', 'sddLevel'],

  outputFormat: 'json',

  examples: [
    {
      input: {
        projectName: '在线购物车系统',
        prdTitle: '购物车功能PRD',
        prdContent: '用户可以添加商品到购物车...',
        techDesign: '使用Redis存储购物车数据...',
        sddSpec: '@Requires("userId != null && productId > 0")',
        sddLevel: 'standard'
      },
      output: {
        testSuite: {
          projectName: '在线购物车系统',
          testCategories: [
            {
              category: 'unit_test',
              testCases: [
                {
                  id: 'UT-001',
                  title: '添加商品到购物车 - 正常流程',
                  priority: 'high',
                  testType: 'unit'
                }
              ]
            }
          ]
        }
      }
    }
  ]
};

export default testCaseTemplate;
