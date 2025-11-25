package com.aidelivery.dto.response;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.Map;

/**
 * PRD 生成状态响应DTO
 *
 * @author AI Delivery Team
 * @version 1.0.0
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Schema(description = "PRD 生成状态")
public class PRDGenerationStatus {

    @Schema(description = "生成任务ID")
    private String taskId;

    @Schema(description = "项目ID")
    private Long projectId;

    @Schema(description = "Idea ID")
    private Long ideaId;

    @Schema(description = "生成状态", allowableValues = {"pending", "generating", "completed", "failed", "cancelled"})
    private String status;

    @Schema(description = "当前进度百分比（0-100）")
    private Integer progress;

    @Schema(description = "当前生成阶段", example = "generating_features")
    private String currentPhase;

    @Schema(description = "已完成的阶段列表")
    private java.util.List<String> completedPhases;

    @Schema(description = "生成的 PRD ID（完成时返回）")
    private Long generatedPrdId;

    @Schema(description = "使用的 AI 模型")
    private String modelUsed;

    @Schema(description = "已使用的 Token 数")
    private Integer tokensUsed;

    @Schema(description = "预估总 Token 数")
    private Integer estimatedTotalTokens;

    @Schema(description = "生成花费时间（毫秒）")
    private Long elapsedTimeMs;

    @Schema(description = "生成成本（美元）")
    private Double generationCost;

    @Schema(description = "错误信息（失败时返回）")
    private String errorMessage;

    @Schema(description = "错误代码")
    private String errorCode;

    @Schema(description = "SDD 验证结果")
    private SDDValidationResult sddValidationResult;

    @Schema(description = "生成质量评分（0-100）")
    private Integer qualityScore;

    @Schema(description = "质量评分详情")
    private QualityScoreDetails qualityScoreDetails;

    @Schema(description = "创建时间")
    private LocalDateTime createdAt;

    @Schema(description = "完成时间")
    private LocalDateTime completedAt;

    @Schema(description = "用户消息（进度提示）")
    private String userMessage;

    @Schema(description = "额外元数据")
    private Map<String, Object> metadata;

    /**
     * SDD 验证结果
     */
    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class SDDValidationResult {
        @Schema(description = "是否通过验证")
        private Boolean passed;

        @Schema(description = "验证评分（0-100）")
        private Integer score;

        @Schema(description = "检查项目列表")
        private java.util.List<ValidationCheckItem> checkItems;

        @Schema(description = "验证警告列表")
        private java.util.List<String> warnings;

        @Schema(description = "验证错误列表")
        private java.util.List<String> errors;
    }

    /**
     * 验证检查项
     */
    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ValidationCheckItem {
        @Schema(description = "检查项名称")
        private String name;

        @Schema(description = "检查结果", allowableValues = {"pass", "fail", "warning"})
        private String result;

        @Schema(description = "检查详情")
        private String detail;
    }

    /**
     * 质量评分详情
     */
    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class QualityScoreDetails {
        @Schema(description = "完整性评分（0-100）")
        private Integer completeness;

        @Schema(description = "一致性评分（0-100）")
        private Integer consistency;

        @Schema(description = "可读性评分（0-100）")
        private Integer readability;

        @Schema(description = "SDD 规范评分（0-100）")
        private Integer sddCompliance;

        @Schema(description = "可执行性评分（0-100）")
        private Integer executability;

        public Map<String, Integer> toMap() {
            Map<String, Integer> map = new HashMap<>();
            map.put("completeness", completeness);
            map.put("consistency", consistency);
            map.put("readability", readability);
            map.put("sdd_compliance", sddCompliance);
            map.put("executability", executability);
            return map;
        }
    }
}
