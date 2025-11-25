package com.aidelivery.infrastructure.persistence.entity;

import com.baomidou.mybatisplus.annotation.*;
import lombok.Data;

import java.time.LocalDate;
import java.time.LocalDateTime;

/**
 * 任务实体
 *
 * @author AI Delivery Team
 * @version 1.0.0
 */
@Data
@TableName("task")
public class TaskPO {

    /**
     * 任务ID
     */
    @TableId(value = "id", type = IdType.AUTO)
    private Long id;

    /**
     * 关联的技术方案ID
     */
    private Long techDesignId;

    /**
     * 关联的项目ID
     */
    private Long projectId;

    /**
     * 任务标题
     */
    private String title;

    /**
     * 任务描述
     */
    private String description;

    /**
     * 任务类型：development开发、testing测试、deployment部署、documentation文档
     */
    private String taskType;

    /**
     * 优先级：high高、medium中、low低
     */
    private String priority;

    /**
     * 状态：pending待处理、in_progress进行中、completed已完成、blocked阻塞
     */
    private String status;

    /**
     * 分配给（用户ID）
     */
    private Long assignedTo;

    /**
     * 估计工时（小时）
     */
    private Double estimatedHours;

    /**
     * 实际工时（小时）
     */
    private Double actualHours;

    /**
     * 依赖的任务ID列表（JSON格式）
     */
    private String dependencies;

    /**
     * 开始日期
     */
    private LocalDate startDate;

    /**
     * 结束日期
     */
    private LocalDate endDate;

    /**
     * 完成时间
     */
    private LocalDateTime completedAt;

    /**
     * SDD测试规范（JSON格式）
     */
    private String sddTestSpec;

    /**
     * AI模型ID
     */
    private Long aiModelId;

    /**
     * 生成方式：ai、manual
     */
    private String generatedBy;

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
