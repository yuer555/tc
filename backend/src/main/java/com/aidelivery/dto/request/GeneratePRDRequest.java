package com.aidelivery.dto.request;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Pattern;

/**
 * PRD AI 生成请求DTO
 *
 * @author AI Delivery Team
 * @version 1.0.0
 */
@Data
@Schema(description = "PRD AI 生成请求")
public class GeneratePRDRequest {

    @NotNull(message = "项目ID不能为空")
    @Schema(description = "项目ID", example = "1")
    private Long projectId;

    @NotNull(message = "Idea ID不能为空")
    @Schema(description = "所属 Idea ID", example = "1")
    private Long ideaId;

    @Pattern(regexp = "claude-3-5-sonnet|claude-sonnet-4-5|gpt-4|gpt-3.5-turbo|deepseek-chat|deepseek-coder",
             message = "AI模型必须是支持的模型之一")
    @Schema(
        description = "AI 模型类型",
        example = "claude-sonnet-4-5",
        allowableValues = {"claude-3-5-sonnet", "claude-sonnet-4-5", "gpt-4", "gpt-3.5-turbo", "deepseek-chat", "deepseek-coder"}
    )
    private String modelType = "claude-sonnet-4-5";

    @Min(value = 1, message = "详细程度最小值为1")
    @Max(value = 10, message = "详细程度最大值为10")
    @Schema(description = "生成详细程度(1-10)", example = "7")
    private Integer detailLevel = 7;

    @Pattern(regexp = "basic|standard|strict",
             message = "SDD级别必须是basic、standard或strict之一")
    @Schema(
        description = "SDD 形式化规范级别",
        example = "strict",
        allowableValues = {"basic", "standard", "strict"}
    )
    private String sddLevel = "strict";

    @Pattern(regexp = "zh|en",
             message = "语言必须是zh（中文）或en（英文）之一")
    @Schema(
        description = "生成语言",
        example = "zh",
        allowableValues = {"zh", "en"}
    )
    private String language = "zh";

    @Schema(description = "包含的 PRD 章节（逗号分隔）",
            example = "overview,features,data_model,nfr,sdd_spec,risks")
    private String includeSections = "overview,features,user_personas,data_model,nfr,sdd_spec,risks";

    @Schema(description = "是否启用 SDD 严格验证", example = "true")
    private Boolean enableSddValidation = true;

    @Schema(description = "最大允许 Token 数（0表示使用默认值）", example = "0")
    private Integer maxTokens = 0;

    @Schema(description = "生成超时时间（秒，0表示使用默认值）", example = "0")
    private Integer timeoutSeconds = 0;

    @Schema(description = "是否启用流式输出", example = "true")
    private Boolean enableStreaming = true;
}
