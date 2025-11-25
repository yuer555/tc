-- PRD 表字段迁移脚本
-- 执行前请备份数据库！
-- 日期: 2025-11-25
-- 目的: 添加 PrdPO 实体类所需的缺失字段

USE ai_delivery;

-- 1. 添加新字段
ALTER TABLE prd
  -- AI 模型 ID（保留原 ai_model 作为模型名称）
  ADD COLUMN ai_model_id BIGINT COMMENT 'AI模型ID' AFTER sdd_formal_spec,

  -- 生成方式
  ADD COLUMN generated_by VARCHAR(20) DEFAULT 'manual' COMMENT '生成方式: ai-AI生成, manual-手动创建' AFTER ai_prompt_hash,

  -- 审批相关字段（保留 reviewer_id 和 review_comment 用于向后兼容）
  ADD COLUMN approved_by BIGINT COMMENT '审批人ID' AFTER review_comment,
  ADD COLUMN approved_at TIMESTAMP NULL COMMENT '审批时间' AFTER approved_by,
  ADD COLUMN approval_comments TEXT COMMENT '审批意见' AFTER approved_at,

  -- 用户追踪字段
  ADD COLUMN created_by BIGINT COMMENT '创建人ID' AFTER approval_comments,
  ADD COLUMN updated_by BIGINT COMMENT '更新人ID' AFTER created_by;

-- 2. 数据迁移（如果有现有数据）
UPDATE prd SET
  generated_by = CASE
    WHEN ai_model IS NOT NULL AND ai_model != '' THEN 'ai'
    ELSE 'manual'
  END,
  created_by = 1,  -- 默认系统用户
  updated_by = 1
WHERE generated_by IS NULL;

-- 3. 验证迁移
SELECT
  COUNT(*) as total_records,
  COUNT(CASE WHEN generated_by = 'ai' THEN 1 END) as ai_generated,
  COUNT(CASE WHEN generated_by = 'manual' THEN 1 END) as manual_created
FROM prd;

-- 4. 显示最终表结构
DESCRIBE prd;
