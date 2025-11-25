package com.aidelivery.infrastructure.persistence.entity;

import com.baomidou.mybatisplus.annotation.*;
import lombok.Data;

import java.time.LocalDateTime;

/**
 * 项目表实体
 *
 * @author AI Delivery Team
 * @version 1.0.0
 */
@Data
@TableName("project")
public class ProjectPO {

    /**
     * 项目ID
     */
    @TableId(value = "id", type = IdType.AUTO)
    private Long id;

    /**
     * 项目名称
     */
    private String name;

    /**
     * 项目描述
     */
    private String description;

    /**
     * 技术栈配置 JSON格式
     * 例如: {"frontend":"Vue","backend":"Java","database":"MySQL"}
     */
    private String techStack;

    /**
     * SDD级别
     * basic/standard/strict
     */
    private String sddLevel;

    /**
     * 项目状态
     * planning/developing/testing/delivered/archived
     */
    private String status;

    /**
     * 创建人ID
     */
    private Long createdBy;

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
     * 逻辑删除标识 0-未删除 1-已删除
     */
    @TableLogic
    private Integer deleted;
}
