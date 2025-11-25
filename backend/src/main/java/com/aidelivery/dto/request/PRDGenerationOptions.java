package com.aidelivery.dto.request;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Arrays;
import java.util.List;

/**
 * PRD 生成选项配置类
 *
 * @author AI Delivery Team
 * @version 1.0.0
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Schema(description = "PRD 生成选项")
public class PRDGenerationOptions {

    @Schema(description = "AI 模型类型", example = "claude-sonnet-4-5")
    private String modelType = "claude-sonnet-4-5";

    @Schema(description = "生成详细程度（1-10）", example = "7")
    private Integer detailLevel = 7;

    @Schema(description = "SDD 级别", example = "strict")
    private String sddLevel = "strict";

    @Schema(description = "语言", example = "zh")
    private String language = "zh";

    @Schema(description = "包含的章节")
    private List<String> sections = Arrays.asList(
        "overview", "features", "user_personas", "data_model", "nfr", "sdd_spec", "risks"
    );

    @Schema(description = "最大 Token 数")
    private Integer maxTokens = 20000;

    @Schema(description = "生成超时时间（秒）")
    private Integer timeoutSeconds = 60;

    @Schema(description = "是否启用流式输出")
    private Boolean enableStreaming = true;

    @Schema(description = "是否启用 SDD 验证")
    private Boolean enableSddValidation = true;

    @Schema(description = "是否启用质量评分")
    private Boolean enableQualityScore = true;

    @Schema(description = "温度（0-1，越高越创意）")
    private Double temperature = 0.7;

    @Schema(description = "Top P（0-1，控制多样性）")
    private Double topP = 0.9;

    @Schema(description = "是否启用缓存（相似 Idea 的缓存）")
    private Boolean enableCache = true;

    @Schema(description = "缓存 TTL（分钟）")
    private Integer cacheTtlMinutes = 1440;  // 24 小时

    /**
     * 验证选项的合法性
     */
    public void validate() {
        if (detailLevel < 1 || detailLevel > 10) {
            throw new IllegalArgumentException("详细程度必须在1-10之间");
        }
        if (!sddLevel.matches("basic|standard|strict")) {
            throw new IllegalArgumentException("SDD级别必须是basic、standard或strict");
        }
        if (!language.matches("zh|en")) {
            throw new IllegalArgumentException("语言必须是zh或en");
        }
        if (maxTokens < 1000 || maxTokens > 100000) {
            throw new IllegalArgumentException("Token数必须在1000-100000之间");
        }
        if (temperature < 0 || temperature > 1) {
            throw new IllegalArgumentException("温度必须在0-1之间");
        }
        if (topP < 0 || topP > 1) {
            throw new IllegalArgumentException("TopP必须在0-1之间");
        }
    }

    /**
     * 根据 SDD 级别调整参数
     */
    public void adjustForSddLevel() {
        switch (sddLevel) {
            case "basic":
                // 基础级别：简化生成
                if (maxTokens > 15000) maxTokens = 15000;
                break;
            case "standard":
                // 标准级别：保持默认
                break;
            case "strict":
                // 严格级别：增加 token 和超时
                maxTokens = Math.max(maxTokens, 25000);
                timeoutSeconds = Math.max(timeoutSeconds, 90);
                break;
        }
    }

    /**
     * 根据详细程度调整参数
     */
    public void adjustForDetailLevel() {
        // 详细程度影响 token 和温度
        if (detailLevel <= 3) {
            // 低详细度：更简洁的输出
            maxTokens = Math.min(maxTokens, 10000);
            temperature = 0.5;
        } else if (detailLevel >= 8) {
            // 高详细度：更详细的输出
            maxTokens = Math.max(maxTokens, 20000);
            temperature = 0.8;
        }
    }
}
