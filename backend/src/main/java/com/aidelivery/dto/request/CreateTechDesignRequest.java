package com.aidelivery.dto.request;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

/**
 * 创建技术方案请求
 *
 * @author AI Delivery Team
 * @version 1.0.0
 */
@Data
@Schema(description = "创建技术方案请求")
public class CreateTechDesignRequest {

    @NotNull(message = "PRD ID不能为空")
    @Schema(description = "PRD ID", example = "1")
    private Long prdId;

    @NotNull(message = "项目ID不能为空")
    @Schema(description = "项目ID", example = "1")
    private Long projectId;

    @NotBlank(message = "技术方案标题不能为空")
    @Schema(description = "技术方案标题", example = "在线购物车系统技术方案")
    private String title;

    @Schema(description = "技术方案内容（JSON格式）")
    private String contentJson;

    @Schema(description = "架构设计（JSON格式）")
    private String architectureDesign;

    @Schema(description = "技术栈选型（JSON格式）")
    private String techStack;

    @Schema(description = "API设计（JSON格式）")
    private String apiDesign;

    @Schema(description = "数据库设计（JSON格式）")
    private String databaseDesign;

    @Schema(description = "SDD形式化规范（JSON格式）")
    private String sddFormalSpec;

    @Schema(description = "AI模型ID", example = "1")
    private Long aiModelId;

    @Schema(description = "生成方式：ai、manual", example = "ai")
    private String generatedBy;

    @Schema(description = "版本号", example = "1.0.0")
    private String version;

    @Schema(description = "创建人ID", example = "1")
    private Long createdBy;
}
