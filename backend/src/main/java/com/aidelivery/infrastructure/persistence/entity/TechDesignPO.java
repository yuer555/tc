package com.aidelivery.infrastructure.persistence.entity;

import com.baomidou.mybatisplus.annotation.*;
import lombok.Data;

import java.time.LocalDateTime;

/**
 * 技术方案实体
 *
 * @author AI Delivery Team
 * @version 1.0.0
 */
@Data
@TableName("tech_design")
public class TechDesignPO {

    /**
     * 技术方案ID
     */
    @TableId(value = "id", type = IdType.AUTO)
    private Long id;

    /**
     * 关联的PRD ID
     */
    private Long prdId;

    /**
     * 关联的项目ID
     */
    private Long projectId;

    /**
     * 技术方案标题
     */
    private String title;

    /**
     * 技术方案内容（JSON格式）
     */
    private String contentJson;

    /**
     * 架构设计（JSON格式）
     */
    private String architectureDesign;

    /**
     * 技术栈选型（JSON格式）
     */
    private String techStack;

    /**
     * API设计（JSON格式）
     */
    private String apiDesign;

    /**
     * 数据库设计（JSON格式）
     */
    private String databaseDesign;

    /**
     * SDD形式化规范（JSON格式）
     */
    private String sddFormalSpec;

    /**
     * 状态：draft草稿、reviewing审核中、approved已批准、rejected已拒绝
     */
    private String status;

    /**
     * AI模型ID
     */
    private Long aiModelId;

    /**
     * 生成方式：ai、manual
     */
    private String generatedBy;

    /**
     * 版本号
     */
    private String version;

    /**
     * 审批人ID
     */
    private Long approvedBy;

    /**
     * 审批时间
     */
    private LocalDateTime approvedAt;

    /**
     * 审批意见
     */
    private String approvalComments;

    /**
     * 逻辑删除标志：0未删除、1已删除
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
    private Long createdBy;

    /**
     * 更新人ID
     */
    private Long updatedBy;
}
