package com.aidelivery.dto.request;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.time.LocalDate;

/**
 * 创建任务请求
 *
 * @author AI Delivery Team
 * @version 1.0.0
 */
@Data
@Schema(description = "创建任务请求")
public class CreateTaskRequest {

    @NotNull(message = "技术方案ID不能为空")
    @Schema(description = "技术方案ID", example = "1")
    private Long techDesignId;

    @NotNull(message = "项目ID不能为空")
    @Schema(description = "项目ID", example = "1")
    private Long projectId;

    @NotBlank(message = "任务标题不能为空")
    @Schema(description = "任务标题", example = "实现用户登录功能")
    private String title;

    @Schema(description = "任务描述", example = "实现用户登录功能，包括用户名密码验证、JWT令牌生成等")
    private String description;

    @Schema(description = "任务类型：development、testing、deployment、documentation", example = "development")
    private String taskType;

    @Schema(description = "优先级：high、medium、low", example = "high")
    private String priority;

    @Schema(description = "分配给（用户ID）", example = "1")
    private Long assignedTo;

    @Schema(description = "估计工时（小时）", example = "8.0")
    private Double estimatedHours;

    @Schema(description = "依赖的任务ID列表（JSON格式）", example = "[1, 2, 3]")
    private String dependencies;

    @Schema(description = "开始日期", example = "2025-11-21")
    private LocalDate startDate;

    @Schema(description = "结束日期", example = "2025-11-22")
    private LocalDate endDate;

    @Schema(description = "SDD测试规范（JSON格式）")
    private String sddTestSpec;

    @Schema(description = "AI模型ID", example = "1")
    private Long aiModelId;

    @Schema(description = "生成方式：ai、manual", example = "ai")
    private String generatedBy;

    @Schema(description = "创建人ID", example = "1")
    private Long createdBy;
}
