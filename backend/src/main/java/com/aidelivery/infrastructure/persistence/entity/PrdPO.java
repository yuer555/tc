package com.aidelivery.infrastructure.persistence.entity;

import com.baomidou.mybatisplus.annotation.*;
import lombok.Data;

import java.time.LocalDateTime;

/**
 * PRD（产品需求文档）实体
 *
 * @author AI Delivery Team
 * @version 1.0.0
 */
@Data
@TableName("prd")
public class PrdPO {

    /**
     * PRD ID
     */
    @TableId(value = "id", type = IdType.AUTO)
    private Long id;

    /**
     * 项目ID
     */
    private Long projectId;

    /**
     * Idea ID（需求来源）
     */
    @TableField("idea_id")
    private Long ideaId;

    /**
     * PRD标题
     */
    private String title;

    /**
     * PRD内容（JSON格式）
     */
    private String contentJson;

    /**
     * SDD形式化规范（JSON格式）
     */
    private String sddFormalSpec;

    /**
     * 状态：draft-草稿, reviewing-审核中, approved-已批准, rejected-已拒绝
     */
    @TableField("review_status")
    private String status;

    /**
     * AI模型ID
     */
    @TableField("ai_model_id")
    private Long aiModelId;

    /**
     * 生成方式：ai-AI生成, manual-手动创建
     */
    @TableField("generated_by")
    private String generatedBy;

    /**
     * 版本号
     */
    private String version;

    /**
     * 审批人ID
     */
    @TableField("approved_by")
    private Long approvedBy;

    /**
     * 审批时间
     */
    @TableField("approved_at")
    private LocalDateTime approvedAt;

    /**
     * 审批意见
     */
    @TableField("approval_comments")
    private String approvalComments;

    /**
     * 逻辑删除标记：0-未删除, 1-已删除
     */
    @TableLogic
    private Integer deleted;

    /**
     * 创建时间
     */
    @TableField(fill = FieldFill.INSERT)
    private LocalDateTime createdAt;

    /**
     * 更新时间
     */
    @TableField(fill = FieldFill.INSERT_UPDATE)
    private LocalDateTime updatedAt;

    /**
     * 创建人ID
     */
    @TableField("created_by")
    private Long createdBy;

    /**
     * 更新人ID
     */
    @TableField("updated_by")
    private Long updatedBy;
}
