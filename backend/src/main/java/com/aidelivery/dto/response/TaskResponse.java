package com.aidelivery.dto.response;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Builder;
import lombok.Data;

import java.time.LocalDate;
import java.time.LocalDateTime;

/**
 * 任务响应
 *
 * @author AI Delivery Team
 * @version 1.0.0
 */
@Data
@Builder
@Schema(description = "任务响应")
public class TaskResponse {

    @Schema(description = "任务ID", example = "1")
    private Long id;

    @Schema(description = "技术方案ID", example = "1")
    private Long techDesignId;

    @Schema(description = "技术方案标题", example = "在线购物车系统技术方案")
    private String techDesignTitle;

    @Schema(description = "项目ID", example = "1")
    private Long projectId;

    @Schema(description = "项目名称", example = "在线购物车系统")
    private String projectName;

    @Schema(description = "任务标题", example = "实现用户登录功能")
    private String title;

    @Schema(description = "任务描述", example = "实现用户登录功能，包括用户名密码验证、JWT令牌生成等")
    private String description;

    @Schema(description = "任务类型：development、testing、deployment、documentation", example = "development")
    private String taskType;

    @Schema(description = "优先级：high、medium、low", example = "high")
    private String priority;

    @Schema(description = "状态：pending、in_progress、completed、blocked", example = "in_progress")
    private String status;

    @Schema(description = "分配给（用户ID）", example = "1")
    private Long assignedTo;

    @Schema(description = "估计工时（小时）", example = "8.0")
    private Double estimatedHours;

    @Schema(description = "实际工时（小时）", example = "7.5")
    private Double actualHours;

    @Schema(description = "依赖的任务ID列表（JSON格式）", example = "[1, 2, 3]")
    private String dependencies;

    @Schema(description = "开始日期", example = "2025-11-21")
    private LocalDate startDate;

    @Schema(description = "结束日期", example = "2025-11-22")
    private LocalDate endDate;

    @Schema(description = "完成时间")
    private LocalDateTime completedAt;

    @Schema(description = "SDD测试规范（JSON格式）")
    private String sddTestSpec;

    @Schema(description = "AI模型ID", example = "1")
    private Long aiModelId;

    @Schema(description = "生成方式：ai、manual", example = "ai")
    private String generatedBy;

    @Schema(description = "创建时间")
    private LocalDateTime createdAt;

    @Schema(description = "更新时间")
    private LocalDateTime updatedAt;

    @Schema(description = "创建人ID", example = "1")
    private Long createdBy;

    @Schema(description = "更新人ID", example = "1")
    private Long updatedBy;
}
