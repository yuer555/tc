package com.aidelivery.dto.response;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;

/**
 * 技术方案响应
 *
 * @author AI Delivery Team
 * @version 1.0.0
 */
@Data
@Builder
@Schema(description = "技术方案响应")
public class TechDesignResponse {

    @Schema(description = "技术方案ID", example = "1")
    private Long id;

    @Schema(description = "PRD ID", example = "1")
    private Long prdId;

    @Schema(description = "PRD标题", example = "在线购物车系统PRD")
    private String prdTitle;

    @Schema(description = "项目ID", example = "1")
    private Long projectId;

    @Schema(description = "项目名称", example = "在线购物车系统")
    private String projectName;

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

    @Schema(description = "状态：draft、reviewing、approved、rejected", example = "approved")
    private String status;

    @Schema(description = "AI模型ID", example = "1")
    private Long aiModelId;

    @Schema(description = "生成方式：ai、manual", example = "ai")
    private String generatedBy;

    @Schema(description = "版本号", example = "1.0.0")
    private String version;

    @Schema(description = "审批人ID", example = "1")
    private Long approvedBy;

    @Schema(description = "审批时间")
    private LocalDateTime approvedAt;

    @Schema(description = "审批意见", example = "技术方案合理，批准实施")
    private String approvalComments;

    @Schema(description = "创建时间")
    private LocalDateTime createdAt;

    @Schema(description = "更新时间")
    private LocalDateTime updatedAt;

    @Schema(description = "创建人ID", example = "1")
    private Long createdBy;

    @Schema(description = "更新人ID", example = "1")
    private Long updatedBy;
}
