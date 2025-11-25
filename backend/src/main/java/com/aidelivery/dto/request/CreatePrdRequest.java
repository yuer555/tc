package com.aidelivery.dto.request;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

/**
 * 创建PRD请求DTO
 *
 * @author AI Delivery Team
 * @version 1.0.0
 */
@Data
@Schema(description = "创建PRD请求")
public class CreatePrdRequest {

    @NotNull(message = "项目ID不能为空")
    @Schema(description = "项目ID", example = "1")
    private Long projectId;

    @Schema(description = "Idea ID", example = "1")
    private Long ideaId;

    @NotBlank(message = "PRD标题不能为空")
    @Schema(description = "PRD标题", example = "在线购物车系统PRD")
    private String title;

    @NotBlank(message = "PRD内容不能为空")
    @Schema(description = "PRD内容（JSON格式）")
    private String contentJson;

    @Schema(description = "SDD形式化规范（JSON格式）")
    private String sddFormalSpec;

    @Schema(description = "AI模型ID", example = "1")
    private Long aiModelId;

    @Schema(description = "生成方式：ai-AI生成, manual-手动创建", example = "ai")
    private String generatedBy;

    @Schema(description = "版本号", example = "1.0.0")
    private String version;

    @Schema(description = "创建人ID", example = "1")
    private Long createdBy;
}
