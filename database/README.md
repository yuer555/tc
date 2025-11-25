# 数据库设计文档

## 概述

AI项目交付流程系统数据库，包含12张核心表，2个视图，1个存储过程。

## 数据库信息

- 数据库名称: `ai_delivery`
- 字符集: `utf8mb4`
- 排序规则: `utf8mb4_unicode_ci`
- 引擎: `InnoDB`

## 核心表结构

### 1. project (项目表)
项目基本信息管理

| 字段 | 类型 | 说明 |
|------|------|------|
| id | BIGINT | 主键 |
| name | VARCHAR(200) | 项目名称 |
| description | TEXT | 项目描述 |
| tech_stack | JSON | 技术栈配置 |
| sdd_level | ENUM | SDD级别(basic/standard/strict) |
| status | ENUM | 项目状态 |

### 2. idea (Idea表)
项目创意和需求来源

| 字段 | 类型 | 说明 |
|------|------|------|
| id | BIGINT | 主键 |
| project_id | BIGINT | 所属项目 |
| title | VARCHAR(200) | 标题 |
| description | TEXT | 描述 |
| source | ENUM | 来源类型 |

### 3. prd (产品需求文档表)
AI生成的PRD文档

| 字段 | 类型 | 说明 |
|------|------|------|
| id | BIGINT | 主键 |
| project_id | BIGINT | 所属项目 |
| content | LONGTEXT | Markdown内容 |
| content_json | JSON | 结构化数据 |
| sdd_formal_spec | JSON | SDD形式化规范 |
| review_status | ENUM | 审核状态 |

### 4. tech_design (技术方案表)
技术架构设计

| 字段 | 类型 | 说明 |
|------|------|------|
| id | BIGINT | 主键 |
| prd_id | BIGINT | 关联PRD |
| architecture | TEXT | 架构描述 |
| api_design | JSON | API设计 |
| sdd_design_spec | JSON | SDD设计规范 |

### 5. task (任务表)
开发任务管理

| 字段 | 类型 | 说明 |
|------|------|------|
| id | BIGINT | 主键 |
| design_id | BIGINT | 关联技术方案 |
| task_code | VARCHAR(50) | 任务编号(唯一) |
| type | ENUM | 任务类型 |
| dependencies | JSON | 依赖任务 |
| sdd_spec | JSON | SDD规范 |

### 6. test_case (测试用例表)
测试用例管理

| 字段 | 类型 | 说明 |
|------|------|------|
| id | BIGINT | 主键 |
| task_id | BIGINT | 关联任务 |
| type | ENUM | 测试类型 |
| test_code | LONGTEXT | 测试代码 |
| sdd_check_points | JSON | SDD验证点 |

### 7. code_file (代码文件表)
生成的代码文件

| 字段 | 类型 | 说明 |
|------|------|------|
| id | BIGINT | 主键 |
| task_id | BIGINT | 关联任务 |
| file_path | VARCHAR(500) | 文件路径 |
| content | LONGTEXT | 文件内容 |
| ai_generated | BOOLEAN | AI生成标识 |

### 8. ai_model_config (AI模型配置表)
多AI模型管理

| 字段 | 类型 | 说明 |
|------|------|------|
| id | BIGINT | 主键 |
| provider | VARCHAR(50) | 提供商 |
| model_name | VARCHAR(100) | 模型名称 |
| capabilities | JSON | 模型能力 |
| cost_per_1k_input_tokens | DECIMAL | 输入成本 |
| cost_per_1k_output_tokens | DECIMAL | 输出成本 |

### 9. sdd_verification_result (SDD验证结果表)
SDD验证记录

| 字段 | 类型 | 说明 |
|------|------|------|
| id | BIGINT | 主键 |
| project_id | BIGINT | 所属项目 |
| verification_type | ENUM | 验证类型 |
| spec_definition | TEXT | 规范定义 |
| verification_passed | BOOLEAN | 是否通过 |
| violation_details | JSON | 违反细节 |

### 10. workflow_state (工作流状态表)
项目工作流状态

| 字段 | 类型 | 说明 |
|------|------|------|
| id | BIGINT | 主键 |
| project_id | BIGINT | 所属项目(唯一) |
| current_stage | ENUM | 当前阶段 |
| stage_status | ENUM | 阶段状态 |
| stage_progress | INT | 进度(0-100) |

### 11. ai_conversation (AI对话历史表)
AI交互记录

| 字段 | 类型 | 说明 |
|------|------|------|
| id | BIGINT | 主键 |
| project_id | BIGINT | 所属项目 |
| session_id | VARCHAR(100) | 会话ID |
| role | ENUM | 角色(user/assistant/system) |
| content | LONGTEXT | 对话内容 |
| tokens_used | INT | Token使用量 |

### 12. delivery_report (交付报告表)
项目交付报告

| 字段 | 类型 | 说明 |
|------|------|------|
| id | BIGINT | 主键 |
| project_id | BIGINT | 所属项目 |
| report_type | ENUM | 报告类型 |
| sdd_compliance_report | JSON | SDD合规性报告 |
| full_content | LONGTEXT | 完整报告 |

## 视图

### v_project_overview
项目概览统计视图，包含任务和测试用例统计。

### v_sdd_compliance
SDD合规性统计视图，包含验证通过率等指标。

## 存储过程

### sp_get_task_dependency_chain
获取任务依赖链，递归查询任务的所有依赖关系。

**用法:**
```sql
CALL sp_get_task_dependency_chain('T001');
```

## 数据流转关系

```
Project (项目)
  ↓
Idea (创意)
  ↓
PRD (需求文档) → AI Conversation (AI对话)
  ↓
Tech Design (技术方案)
  ↓
Task (任务) ← Workflow State (工作流状态)
  ↓
Test Case (测试用例) → SDD Verification Result (SDD验证)
  ↓
Code File (代码文件)
  ↓
Delivery Report (交付报告)
```

## 索引策略

- 所有外键字段建立索引
- 状态字段建立索引（用于查询过滤）
- 时间字段建立索引（用于排序）
- JSON字段不建索引（MySQL 8.0+支持虚拟列索引，需要时可单独创建）

## 性能优化建议

1. **分区策略**: 对于大表（如ai_conversation），可按时间分区
2. **归档策略**: 定期归档已完成项目的数据
3. **缓存策略**: 高频查询的数据使用Redis缓存
4. **读写分离**: 报表查询使用从库

## 初始化步骤

### 方法1: 使用Docker Compose（推荐）

```bash
# 启动Docker服务（自动执行初始化脚本）
docker-compose up -d

# 验证MySQL容器
docker-compose ps
docker logs ai_delivery_mysql

# 验证数据库初始化
docker-compose exec mysql mysql -uroot -prootpassword ai_delivery -e "SELECT COUNT(*) FROM project;"
```

### 方法2: 手动初始化

1. 创建数据库和导入脚本
```bash
# 方法1：使用mysql命令行
mysql -h localhost -u root -p -e "SET NAMES utf8mb4;" < /path/to/init.sql
mysql -h localhost -u root -p -e "SET NAMES utf8mb4;" < /path/to/demo_data.sql

# 方法2：登录后执行
mysql -u root -p
SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci;
SOURCE /path/to/init.sql;
SOURCE /path/to/demo_data.sql;
```

2. 验证表结构
```sql
SHOW TABLES;
SELECT COUNT(*) FROM ai_model_config;  -- 应该返回3条默认配置
```

3. 验证中文数据（测试乱码修复）
```sql
SELECT * FROM project LIMIT 1;  -- 应该正确显示中文
SELECT * FROM idea LIMIT 1;     -- 应该正确显示中文
```

4. 测试视图
```sql
SELECT * FROM v_project_overview;
SELECT * FROM v_sdd_compliance;
```

## 字符编码配置 - 彻底解决中文乱码问题

### 问题背景
之前存在MySQL初始化脚本中的中文数据乱码问题，重新执行时仍然乱码。这是由于多个环节的编码不一致导致的。

### 解决方案
采用**分层编码配置**，从以下多个层面确保UTF-8编码：

#### 1. Docker容器层 (docker-compose.yml)
```yaml
# 环境变量配置
environment:
  LANG: C.UTF-8
  LC_ALL: C.UTF-8

# MySQL服务器启动参数
command: >
  --character-set-server=utf8mb4
  --collation-server=utf8mb4_unicode_ci
  --init-connect='SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci'
  --skip-character-set-client-handshake
```

#### 2. SQL脚本层 (init.sql 和 demo_data.sql)
在脚本最开始添加：
```sql
SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci;
SET CHARACTER SET utf8mb4;
SET COLLATION_CONNECTION = utf8mb4_unicode_ci;
```

#### 3. 应用连接层 (application.yml)
```yaml
url: jdbc:mysql://localhost:3306/ai_delivery?useUnicode=true&characterEncoding=UTF-8&serverTimezone=Asia/Shanghai&connectionInitSql=SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci
```

### 关键参数说明

| 参数 | 说明 | 位置 |
|------|------|------|
| `--character-set-server=utf8mb4` | 数据库服务器字符集 | MySQL启动参数 |
| `--collation-server=utf8mb4_unicode_ci` | 数据库排序规则 | MySQL启动参数 |
| `--init-connect` | 连接初始化SQL | MySQL启动参数 |
| `--skip-character-set-client-handshake` | 跳过客户端握手 | MySQL启动参数 |
| `SET NAMES utf8mb4` | 设置会话字符集 | SQL脚本 |
| `useUnicode=true&characterEncoding=UTF-8` | JDBC连接编码 | Java应用 |

### 验证编码配置

```sql
-- 检查数据库字符集
SHOW CREATE DATABASE ai_delivery;

-- 检查表字符集
SHOW CREATE TABLE project;

-- 检查当前连接字符集
SHOW VARIABLES LIKE 'character%';
SHOW VARIABLES LIKE 'collation%';

-- 检查数据是否正确
SELECT id, name FROM project WHERE id = 1;
-- 应该显示: | 1 | 在线购物车系统 |
```

### 如果仍然乱码

1. **清理旧数据，重新初始化**
```bash
# Docker环境
docker-compose down -v  # -v 删除volumes
docker-compose up -d

# 本地环境
# 1. 删除MySQL数据文件
# 2. 重新启动MySQL
# 3. 重新执行初始化脚本
```

2. **检查文件编码**
```bash
# 检查SQL脚本文件编码
file init.sql
file demo_data.sql
# 应该显示: UTF-8 Unicode text
```

3. **逐步诊断**
```bash
# 检查Docker日志
docker logs ai_delivery_mysql

# 进入MySQL容器进行测试
docker-compose exec mysql bash
mysql -uroot -prootpassword ai_delivery
SET NAMES utf8mb4;
INSERT INTO project (name, description) VALUES ('测试', '测试中文');
SELECT * FROM project WHERE id = (SELECT LAST_INSERT_ID());
```

## 版本历史

- v1.0.0 (2025-11-20): 初始版本，包含12张核心表
