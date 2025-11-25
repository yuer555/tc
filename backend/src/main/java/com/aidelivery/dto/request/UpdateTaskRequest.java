package com.aidelivery.dto.request;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;

import java.time.LocalDate;
import java.time.LocalDateTime;

/**
 * 更新任务请求
 *
 * @author AI Delivery Team
 * @version 1.0.0
 */
@Data
@Schema(description = "更新任务请求")
public class UpdateTaskRequest {

    @Schema(description = "任务标题", example = "实现用户登录功能V2")
    private String title;

    @Schema(description = "任务描述", example = "实现用户登录功能，增加短信验证码登录")
    private String description;

    @Schema(description = "任务类型：development、testing、deployment、documentation", example = "development")
    private String taskType;

    @Schema(description = "优先级：high、medium、low", example = "medium")
    private String priority;

    @Schema(description = "状态：pending、in_progress、completed、blocked", example = "in_progress")
    private String status;

    @Schema(description = "分配给（用户ID）", example = "2")
    private Long assignedTo;

    @Schema(description = "估计工时（小时）", example = "10.0")
    private Double estimatedHours;

    @Schema(description = "实际工时（小时）", example = "9.5")
    private Double actualHours;

    @Schema(description = "依赖的任务ID列表（JSON格式）", example = "[1, 2, 3, 4]")
    private String dependencies;

    @Schema(description = "开始日期", example = "2025-11-21")
    private LocalDate startDate;

    @Schema(description = "结束日期", example = "2025-11-23")
    private LocalDate endDate;

    @Schema(description = "完成时间")
    private LocalDateTime completedAt;

    @Schema(description = "SDD测试规范（JSON格式）")
    private String sddTestSpec;

    @Schema(description = "更新人ID", example = "1")
    private Long updatedBy;
}
