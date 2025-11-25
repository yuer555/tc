-- AI项目交付流程系统 - 数据库初始化脚本
-- 创建时间: 2025-11-20
-- 数据库版本: 1.0.0

-- ============================================
-- 字符集配置 - 彻底解决中文乱码问题
-- ============================================
-- 这些语句必须在第一位执行，用于设置会话级别的字符集
SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci;
SET CHARACTER SET utf8mb4;
SET COLLATION_CONNECTION = utf8mb4_unicode_ci;

-- 创建数据库
CREATE DATABASE IF NOT EXISTS ai_delivery CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE ai_delivery;

-- ============================================
-- 1. 项目表 (project)
-- ============================================
CREATE TABLE IF NOT EXISTS project (
  id BIGINT PRIMARY KEY AUTO_INCREMENT COMMENT '项目ID',
  name VARCHAR(200) NOT NULL COMMENT '项目名称',
  description TEXT COMMENT '项目描述',
  tech_stack JSON COMMENT '技术栈配置 {"frontend":"Vue","backend":"Java","database":"MySQL"}',
  sdd_level ENUM('basic','standard','strict') DEFAULT 'standard' COMMENT 'SDD级别',
  status ENUM('planning','developing','testing','delivered','archived') DEFAULT 'planning' COMMENT '项目状态',
  created_by BIGINT COMMENT '创建人ID',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  deleted TINYINT(1) DEFAULT 0 COMMENT '逻辑删除 0-未删除 1-已删除',
  INDEX idx_status (status),
  INDEX idx_created_at (created_at),
  INDEX idx_deleted (deleted)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='项目表';

-- ============================================
-- 2. Idea表 (idea)
-- ============================================
CREATE TABLE IF NOT EXISTS idea (
  id BIGINT PRIMARY KEY AUTO_INCREMENT COMMENT 'Idea ID',
  project_id BIGINT NOT NULL COMMENT '所属项目ID',
  title VARCHAR(200) NOT NULL COMMENT 'Idea标题',
  description TEXT NOT NULL COMMENT 'Idea描述',
  source ENUM('manual','import','voice') DEFAULT 'manual' COMMENT '来源类型',
  source_file VARCHAR(500) COMMENT '来源文件路径',
  status ENUM('draft','submitted','approved','rejected') DEFAULT 'draft' COMMENT '状态',
  notes TEXT COMMENT '备注',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  deleted TINYINT(1) DEFAULT 0 COMMENT '逻辑删除',
  FOREIGN KEY (project_id) REFERENCES project(id) ON DELETE CASCADE,
  INDEX idx_project_id (project_id),
  INDEX idx_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Idea表';

-- ============================================
-- 3. PRD表 (prd)
-- ============================================
CREATE TABLE IF NOT EXISTS prd (
  id BIGINT PRIMARY KEY AUTO_INCREMENT COMMENT 'PRD ID',
  project_id BIGINT NOT NULL COMMENT '所属项目ID',
  idea_id BIGINT COMMENT '关联的Idea ID',
  version VARCHAR(50) NOT NULL DEFAULT '1.0.0' COMMENT 'PRD版本号',
  title VARCHAR(200) NOT NULL COMMENT 'PRD标题',
  content LONGTEXT COMMENT 'PRD内容 (Markdown格式)',
  content_json JSON COMMENT '结构化PRD数据',
  sdd_formal_spec JSON COMMENT 'SDD形式化规范',
  ai_model VARCHAR(50) COMMENT '生成使用的AI模型',
  ai_prompt_hash VARCHAR(64) COMMENT 'Prompt指纹(用于追溯)',
  review_status ENUM('draft','reviewing','approved','rejected','revision') DEFAULT 'draft' COMMENT '审核状态',
  reviewer_id BIGINT COMMENT '审核人ID',
  review_comment TEXT COMMENT '审核意见',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  deleted TINYINT(1) DEFAULT 0 COMMENT '逻辑删除',
  FOREIGN KEY (project_id) REFERENCES project(id) ON DELETE CASCADE,
  FOREIGN KEY (idea_id) REFERENCES idea(id) ON DELETE SET NULL,
  INDEX idx_project_version (project_id, version),
  INDEX idx_review_status (review_status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='产品需求文档表';

-- ============================================
-- 4. 技术方案表 (tech_design)
-- ============================================
CREATE TABLE IF NOT EXISTS tech_design (
  id BIGINT PRIMARY KEY AUTO_INCREMENT COMMENT '技术方案ID',
  prd_id BIGINT NOT NULL COMMENT '关联的PRD ID',
  version VARCHAR(50) DEFAULT '1.0.0' COMMENT '方案版本',
  architecture TEXT COMMENT '架构设计描述',
  architecture_diagram TEXT COMMENT 'Mermaid图表定义',
  api_design JSON COMMENT 'API接口设计',
  data_model JSON COMMENT '数据模型设计',
  sdd_design_spec JSON COMMENT 'SDD设计级规范',
  tech_stack_detail JSON COMMENT '技术栈详细配置',
  deployment_arch TEXT COMMENT '部署架构',
  ai_model VARCHAR(50) COMMENT '生成使用的AI模型',
  status ENUM('draft','reviewing','approved','rejected') DEFAULT 'draft' COMMENT '状态',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  deleted TINYINT(1) DEFAULT 0 COMMENT '逻辑删除',
  FOREIGN KEY (prd_id) REFERENCES prd(id) ON DELETE CASCADE,
  INDEX idx_prd (prd_id),
  INDEX idx_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='技术方案表';

-- ============================================
-- 5. 任务表 (task)
-- ============================================
CREATE TABLE IF NOT EXISTS task (
  id BIGINT PRIMARY KEY AUTO_INCREMENT COMMENT '任务ID',
  design_id BIGINT NOT NULL COMMENT '关联的技术方案ID',
  task_code VARCHAR(50) UNIQUE NOT NULL COMMENT '任务编号 T001',
  name VARCHAR(200) NOT NULL COMMENT '任务名称',
  description TEXT COMMENT '任务描述',
  type ENUM('frontend','backend','database','test','devops','integration') NOT NULL COMMENT '任务类型',
  priority ENUM('low','medium','high','critical') DEFAULT 'medium' COMMENT '优先级',
  estimated_hours DECIMAL(5,2) COMMENT '预估工时',
  actual_hours DECIMAL(5,2) COMMENT '实际工时',
  dependencies JSON COMMENT '依赖的任务ID数组 ["T001","T002"]',
  acceptance_criteria JSON COMMENT '验收标准',
  api_contract JSON COMMENT 'API契约定义',
  sdd_spec JSON COMMENT 'SDD规范',
  status ENUM('pending','in_progress','testing','completed','blocked') DEFAULT 'pending' COMMENT '任务状态',
  assignee_id BIGINT COMMENT '负责人ID',
  started_at TIMESTAMP NULL COMMENT '开始时间',
  completed_at TIMESTAMP NULL COMMENT '完成时间',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  deleted TINYINT(1) DEFAULT 0 COMMENT '逻辑删除',
  FOREIGN KEY (design_id) REFERENCES tech_design(id) ON DELETE CASCADE,
  INDEX idx_design_id (design_id),
  INDEX idx_status (status),
  INDEX idx_assignee (assignee_id),
  INDEX idx_task_code (task_code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='任务表';

-- ============================================
-- 6. 测试用例表 (test_case)
-- ============================================
CREATE TABLE IF NOT EXISTS test_case (
  id BIGINT PRIMARY KEY AUTO_INCREMENT COMMENT '测试用例ID',
  task_id BIGINT NOT NULL COMMENT '关联的任务ID',
  name VARCHAR(200) NOT NULL COMMENT '测试用例名称',
  type ENUM('unit','integration','e2e','sdd_verification','performance') NOT NULL COMMENT '测试类型',
  test_code LONGTEXT COMMENT '测试代码',
  test_data JSON COMMENT '测试数据',
  sdd_check_points JSON COMMENT 'SDD验证点',
  expected_result TEXT COMMENT '预期结果',
  execution_status ENUM('pending','passed','failed','skipped','blocked') DEFAULT 'pending' COMMENT '执行状态',
  execution_result JSON COMMENT '执行结果详情',
  execution_time DECIMAL(10,3) COMMENT '执行耗时(秒)',
  ai_generated BOOLEAN DEFAULT TRUE COMMENT '是否AI生成',
  last_executed_at TIMESTAMP NULL COMMENT '最后执行时间',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  deleted TINYINT(1) DEFAULT 0 COMMENT '逻辑删除',
  FOREIGN KEY (task_id) REFERENCES task(id) ON DELETE CASCADE,
  INDEX idx_task_type (task_id, type),
  INDEX idx_execution_status (execution_status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='测试用例表';

-- ============================================
-- 7. 代码文件表 (code_file)
-- ============================================
CREATE TABLE IF NOT EXISTS code_file (
  id BIGINT PRIMARY KEY AUTO_INCREMENT COMMENT '代码文件ID',
  task_id BIGINT NOT NULL COMMENT '关联的任务ID',
  file_path VARCHAR(500) NOT NULL COMMENT '文件路径',
  file_type ENUM('java','typescript','javascript','vue','sql','other') NOT NULL COMMENT '文件类型',
  content LONGTEXT COMMENT '文件内容',
  ai_generated BOOLEAN DEFAULT TRUE COMMENT '是否AI生成',
  reviewed BOOLEAN DEFAULT FALSE COMMENT '是否已审查',
  review_comment TEXT COMMENT '审查意见',
  version INT DEFAULT 1 COMMENT '版本号',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  deleted TINYINT(1) DEFAULT 0 COMMENT '逻辑删除',
  FOREIGN KEY (task_id) REFERENCES task(id) ON DELETE CASCADE,
  INDEX idx_task_id (task_id),
  INDEX idx_file_path (file_path(255))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='代码文件表';

-- ============================================
-- 8. AI模型配置表 (ai_model_config)
-- ============================================
CREATE TABLE IF NOT EXISTS ai_model_config (
  id BIGINT PRIMARY KEY AUTO_INCREMENT COMMENT 'AI模型配置ID',
  provider VARCHAR(50) NOT NULL COMMENT 'AI提供商 claude/openai/local',
  model_name VARCHAR(100) NOT NULL COMMENT '模型名称 claude-3.5-sonnet',
  model_version VARCHAR(50) COMMENT '模型版本',
  api_endpoint VARCHAR(500) COMMENT 'API端点',
  api_key_encrypted VARCHAR(500) COMMENT '加密的API Key',
  capabilities JSON COMMENT '模型能力 ["code_gen","prd_gen","analysis"]',
  config_params JSON COMMENT '配置参数 {"temperature":0.7,"max_tokens":4096}',
  cost_per_1k_input_tokens DECIMAL(10,6) COMMENT '每1K输入token成本',
  cost_per_1k_output_tokens DECIMAL(10,6) COMMENT '每1K输出token成本',
  priority INT DEFAULT 100 COMMENT '优先级 越小越优先',
  is_active BOOLEAN DEFAULT TRUE COMMENT '是否启用',
  rate_limit_rpm INT COMMENT '每分钟请求数限制',
  rate_limit_tpm INT COMMENT '每分钟token数限制',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  UNIQUE KEY uk_provider_model (provider, model_name),
  INDEX idx_is_active (is_active),
  INDEX idx_priority (priority)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='AI模型配置表';

-- ============================================
-- 9. SDD验证结果表 (sdd_verification_result)
-- ============================================
CREATE TABLE IF NOT EXISTS sdd_verification_result (
  id BIGINT PRIMARY KEY AUTO_INCREMENT COMMENT 'SDD验证结果ID',
  project_id BIGINT NOT NULL COMMENT '所属项目ID',
  task_id BIGINT COMMENT '关联的任务ID',
  test_case_id BIGINT COMMENT '关联的测试用例ID',
  verification_type ENUM('precondition','postcondition','invariant','state_transition') NOT NULL COMMENT '验证类型',
  class_name VARCHAR(200) COMMENT '类名',
  method_name VARCHAR(200) COMMENT '方法名',
  spec_definition TEXT NOT NULL COMMENT '规范定义',
  verification_passed BOOLEAN NOT NULL COMMENT '是否验证通过',
  violation_details JSON COMMENT '违反细节',
  actual_value VARCHAR(500) COMMENT '实际值',
  expected_value VARCHAR(500) COMMENT '期望值',
  stack_trace TEXT COMMENT '堆栈跟踪',
  verified_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '验证时间',
  FOREIGN KEY (project_id) REFERENCES project(id) ON DELETE CASCADE,
  FOREIGN KEY (task_id) REFERENCES task(id) ON DELETE SET NULL,
  FOREIGN KEY (test_case_id) REFERENCES test_case(id) ON DELETE SET NULL,
  INDEX idx_project_passed (project_id, verification_passed),
  INDEX idx_task_id (task_id),
  INDEX idx_verified_at (verified_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='SDD验证结果表';

-- ============================================
-- 10. 工作流状态表 (workflow_state)
-- ============================================
CREATE TABLE IF NOT EXISTS workflow_state (
  id BIGINT PRIMARY KEY AUTO_INCREMENT COMMENT '工作流状态ID',
  project_id BIGINT NOT NULL UNIQUE COMMENT '所属项目ID',
  current_stage ENUM('idea','prd','design','task','test','coding','acceptance','delivery') NOT NULL COMMENT '当前阶段',
  stage_status ENUM('pending','in_progress','completed','failed','skipped') NOT NULL COMMENT '阶段状态',
  stage_data JSON COMMENT '当前阶段数据',
  stage_progress INT DEFAULT 0 COMMENT '阶段进度 0-100',
  next_stages JSON COMMENT '可能的下一步阶段',
  error_message TEXT COMMENT '错误信息',
  started_at TIMESTAMP NULL COMMENT '阶段开始时间',
  completed_at TIMESTAMP NULL COMMENT '阶段完成时间',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  FOREIGN KEY (project_id) REFERENCES project(id) ON DELETE CASCADE,
  INDEX idx_current_stage (current_stage),
  INDEX idx_stage_status (stage_status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='工作流状态表';

-- ============================================
-- 11. AI对话历史表 (ai_conversation)
-- ============================================
CREATE TABLE IF NOT EXISTS ai_conversation (
  id BIGINT PRIMARY KEY AUTO_INCREMENT COMMENT '对话ID',
  project_id BIGINT NOT NULL COMMENT '所属项目ID',
  session_id VARCHAR(100) NOT NULL COMMENT '会话ID',
  role ENUM('user','assistant','system') NOT NULL COMMENT '角色',
  content LONGTEXT NOT NULL COMMENT '对话内容',
  content_type ENUM('text','json','code','image') DEFAULT 'text' COMMENT '内容类型',
  model_used VARCHAR(100) COMMENT '使用的模型',
  tokens_used INT COMMENT '使用的token数',
  cost DECIMAL(10,6) COMMENT '本次对话成本',
  parent_message_id BIGINT COMMENT '父消息ID',
  metadata JSON COMMENT '元数据',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  FOREIGN KEY (project_id) REFERENCES project(id) ON DELETE CASCADE,
  INDEX idx_session (session_id),
  INDEX idx_project_session (project_id, session_id),
  INDEX idx_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='AI对话历史表';

-- ============================================
-- 12. 交付报告表 (delivery_report)
-- ============================================
CREATE TABLE IF NOT EXISTS delivery_report (
  id BIGINT PRIMARY KEY AUTO_INCREMENT COMMENT '交付报告ID',
  project_id BIGINT NOT NULL COMMENT '所属项目ID',
  report_type ENUM('milestone','final','interim') DEFAULT 'final' COMMENT '报告类型',
  version VARCHAR(50) DEFAULT '1.0.0' COMMENT '报告版本',
  executive_summary TEXT COMMENT '执行摘要',
  requirement_achievement JSON COMMENT '需求达成度分析',
  code_quality_report JSON COMMENT '代码质量报告',
  test_coverage_report JSON COMMENT '测试覆盖率报告',
  sdd_compliance_report JSON COMMENT 'SDD合规性报告',
  risk_analysis TEXT COMMENT '风险与建议',
  deliverables JSON COMMENT '交付物清单',
  full_content LONGTEXT COMMENT '完整报告内容(Markdown)',
  ai_model VARCHAR(50) COMMENT '生成使用的AI模型',
  generated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '生成时间',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  deleted TINYINT(1) DEFAULT 0 COMMENT '逻辑删除',
  FOREIGN KEY (project_id) REFERENCES project(id) ON DELETE CASCADE,
  INDEX idx_project_id (project_id),
  INDEX idx_report_type (report_type)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='交付报告表';

-- ============================================
-- 初始化默认AI模型配置
-- ============================================
INSERT INTO ai_model_config (provider, model_name, model_version, capabilities, config_params, cost_per_1k_input_tokens, cost_per_1k_output_tokens, priority, is_active)
VALUES
('claude', 'claude-3-5-sonnet-20241022', '3.5', '["code_gen","prd_gen","analysis","reasoning","long_context"]', '{"temperature":0.7,"max_tokens":8000}', 0.003, 0.015, 10, TRUE),
('openai', 'gpt-4-turbo-preview', '4', '["code_gen","chat","embeddings"]', '{"temperature":0.7,"max_tokens":4000}', 0.01, 0.03, 20, TRUE),
('openai', 'gpt-3.5-turbo', '3.5', '["chat","simple_tasks"]', '{"temperature":0.7,"max_tokens":4000}', 0.0005, 0.0015, 30, TRUE);

-- ============================================
-- 创建视图：项目概览
-- ============================================
CREATE OR REPLACE VIEW v_project_overview AS
SELECT
  p.id,
  p.name,
  p.description,
  p.sdd_level,
  p.status AS project_status,
  ws.current_stage,
  ws.stage_status,
  ws.stage_progress,
  COUNT(DISTINCT t.id) AS total_tasks,
  SUM(CASE WHEN t.status = 'completed' THEN 1 ELSE 0 END) AS completed_tasks,
  COUNT(DISTINCT tc.id) AS total_test_cases,
  SUM(CASE WHEN tc.execution_status = 'passed' THEN 1 ELSE 0 END) AS passed_test_cases,
  p.created_at,
  p.updated_at
FROM project p
LEFT JOIN workflow_state ws ON p.id = ws.project_id
LEFT JOIN prd pr ON p.id = pr.project_id AND pr.deleted = 0
LEFT JOIN tech_design td ON pr.id = td.prd_id AND td.deleted = 0
LEFT JOIN task t ON td.id = t.design_id AND t.deleted = 0
LEFT JOIN test_case tc ON t.id = tc.task_id AND tc.deleted = 0
WHERE p.deleted = 0
GROUP BY p.id;

-- ============================================
-- 创建视图：SDD合规性统计
-- ============================================
CREATE OR REPLACE VIEW v_sdd_compliance AS
SELECT
  p.id AS project_id,
  p.name AS project_name,
  p.sdd_level,
  COUNT(svr.id) AS total_verifications,
  SUM(CASE WHEN svr.verification_passed = TRUE THEN 1 ELSE 0 END) AS passed_verifications,
  ROUND(SUM(CASE WHEN svr.verification_passed = TRUE THEN 1 ELSE 0 END) * 100.0 / NULLIF(COUNT(svr.id), 0), 2) AS pass_rate,
  COUNT(DISTINCT CASE WHEN svr.verification_type = 'precondition' THEN svr.id END) AS precondition_checks,
  COUNT(DISTINCT CASE WHEN svr.verification_type = 'postcondition' THEN svr.id END) AS postcondition_checks,
  COUNT(DISTINCT CASE WHEN svr.verification_type = 'invariant' THEN svr.id END) AS invariant_checks,
  MAX(svr.verified_at) AS last_verification_at
FROM project p
LEFT JOIN sdd_verification_result svr ON p.id = svr.project_id
WHERE p.deleted = 0
GROUP BY p.id;

-- ============================================
-- 创建存储过程：获取任务依赖链
-- ============================================
DELIMITER //

CREATE PROCEDURE sp_get_task_dependency_chain(IN task_code_param VARCHAR(50))
BEGIN
  WITH RECURSIVE task_deps AS (
    SELECT
      t.id,
      t.task_code,
      t.name,
      t.dependencies,
      0 AS depth
    FROM task t
    WHERE t.task_code = task_code_param AND t.deleted = 0

    UNION ALL

    SELECT
      t2.id,
      t2.task_code,
      t2.name,
      t2.dependencies,
      td.depth + 1
    FROM task t2
    INNER JOIN task_deps td ON JSON_CONTAINS(td.dependencies, CONCAT('"', t2.task_code, '"'))
    WHERE t2.deleted = 0 AND td.depth < 10
  )
  SELECT * FROM task_deps ORDER BY depth;
END //

DELIMITER ;

-- ============================================
-- 数据库初始化完成
-- ============================================
SELECT '数据库初始化完成！' AS message;
SELECT CONCAT('数据库版本: ', '1.0.0') AS version;
SELECT CONCAT('创建时间: ', NOW()) AS created_at;
