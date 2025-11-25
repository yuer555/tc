package com.aidelivery.infrastructure.persistence.entity;

import com.baomidou.mybatisplus.annotation.*;
import lombok.Data;

import java.time.LocalDateTime;

/**
 * Idea表实体
 *
 * @author AI Delivery Team
 * @version 1.0.0
 */
@Data
@TableName("idea")
public class IdeaPO {

    /**
     * Idea ID
     */
    @TableId(value = "id", type = IdType.AUTO)
    private Long id;

    /**
     * 所属项目ID
     */
    private Long projectId;

    /**
     * Idea标题
     */
    private String title;

    /**
     * Idea描述
     */
    private String description;

    /**
     * 来源类型
     * manual/import/voice
     */
    private String source;

    /**
     * 来源文件路径
     */
    private String sourceFile;

    /**
     * 状态
     * draft/submitted/approved/rejected
     */
    private String status;

    /**
     * 备注
     */
    private String notes;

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
     * 逻辑删除标识
     */
    @TableLogic
    private Integer deleted;
}
