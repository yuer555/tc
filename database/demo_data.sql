-- =============================================
-- AI-Driven Project Delivery System
-- Demo Data Script
-- =============================================
--
-- This script creates a complete demo project:
-- "在线购物车系统" (Online Shopping Cart System)
--
-- Includes:
-- - 1 Project
-- - 2 Ideas
--
-- =============================================

-- ============================================
-- 字符集配置 - 彻底解决中文乱码问题
-- ============================================
-- 这些语句必须在第一位执行，用于设置会话级别的字符集
SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci;
SET CHARACTER SET utf8mb4;
SET COLLATION_CONNECTION = utf8mb4_unicode_ci;

USE ai_delivery;

-- Clean existing demo data (if any)
DELETE FROM sdd_verification_result WHERE project_id = 1;
DELETE FROM delivery_report WHERE project_id = 1;
DELETE FROM ai_conversation WHERE project_id = 1;
DELETE FROM workflow_state WHERE project_id = 1;
DELETE FROM code_file WHERE task_id IN (SELECT id FROM task WHERE design_id IN (SELECT id FROM tech_design WHERE prd_id IN (SELECT id FROM prd WHERE project_id = 1)));
DELETE FROM test_case WHERE task_id IN (SELECT id FROM task WHERE design_id IN (SELECT id FROM tech_design WHERE prd_id IN (SELECT id FROM prd WHERE project_id = 1)));
DELETE FROM task WHERE design_id IN (SELECT id FROM tech_design WHERE prd_id IN (SELECT id FROM prd WHERE project_id = 1));
DELETE FROM tech_design WHERE prd_id IN (SELECT id FROM prd WHERE project_id = 1);
DELETE FROM prd WHERE project_id = 1;
DELETE FROM idea WHERE project_id = 1;
DELETE FROM project WHERE id = 1;

-- Reset auto_increment
ALTER TABLE project AUTO_INCREMENT = 1;
ALTER TABLE idea AUTO_INCREMENT = 1;
ALTER TABLE prd AUTO_INCREMENT = 1;
ALTER TABLE tech_design AUTO_INCREMENT = 1;
ALTER TABLE task AUTO_INCREMENT = 1;

-- =============================================
-- 1. Create Demo Project
-- =============================================
INSERT INTO project (
    name,
    description,
    status,
    tech_stack,
    sdd_level,
    created_at,
    updated_at,
    deleted
) VALUES (
    '在线购物车系统',
    '企业级电商购物车系统，支持商品添加、修改数量、删除、结算等功能。采用微服务架构，集成Redis缓存和SDD形式化验证。',
    'developing',
    '{"frontend":"Vue 3","backend":"Java","database":"MySQL","cache":"Redis"}',
    'standard',
    NOW(),
    NOW(),
    0
);

-- =============================================
-- 2. Create Ideas
-- =============================================
INSERT INTO idea (
    project_id,
    title,
    description,
    source,
    status,
    notes,
    created_at,
    updated_at,
    deleted
) VALUES
(
    1,
    '购物车基础功能',
    '用户可以添加商品到购物车，查看购物车内容，修改商品数量，删除商品，计算总价。支持游客购物车和登录用户购物车的数据迁移。',
    'manual',
    'approved',
    '这是核心功能，优先级最高',
    NOW(),
    NOW(),
    0
),
(
    1,
    '购物车优惠和促销',
    '在购物车中显示商品优惠信息，支持优惠券使用，满减活动，限时折扣。实时计算优惠后的价格。',
    'manual',
    'submitted',
    '需要与营销部门协调优惠券规则',
    NOW(),
    NOW(),
    0
);

-- =============================================
-- 3. Workflow State
-- =============================================
INSERT INTO workflow_state (
    project_id,
    current_stage,
    stage_status,
    stage_progress,
    created_at,
    updated_at
) VALUES (
    1,
    'idea',
    'completed',
    100,
    NOW(),
    NOW()
);

-- =============================================
-- Demo Data Load Complete
-- =============================================
SELECT '✓ Demo数据加载成功！' AS message;
SELECT CONCAT('项目ID: 1, 名称: 在线购物车系统') AS project_info;
SELECT CONCAT('Ideas数量: 2') AS ideas_info;
