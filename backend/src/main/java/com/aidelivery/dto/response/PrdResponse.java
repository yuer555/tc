package com.aidelivery.dto.response;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;

/**
 * PRD响应DTO
 *
 * @author AI Delivery Team
 * @version 1.0.0
 */
@Data
@Builder
@Schema(description = "PRD响应")
public class PrdResponse {

    @Schema(description = "PRD ID")
    private Long id;

    @Schema(description = "项目ID")
    private Long projectId;

    @Schema(description = "Idea ID")
    private Long ideaId;

    @Schema(description = "项目名称")
    private String projectName;

    @Schema(description = "PRD标题")
    private String title;

    @Schema(description = "PRD内容（JSON格式）")
    private String contentJson;

    @Schema(description = "SDD形式化规范（JSON格式）")
    private String sddFormalSpec;

    @Schema(description = "状态")
    private String status;

    @Schema(description = "AI模型ID")
    private Long aiModelId;

    @Schema(description = "生成方式")
    private String generatedBy;

    @Schema(description = "版本号")
    private String version;

    @Schema(description = "审批人ID")
    private Long approvedBy;

    @Schema(description = "审批时间")
    private LocalDateTime approvedAt;

    @Schema(description = "审批意见")
    private String approvalComments;

    @Schema(description = "创建时间")
    private LocalDateTime createdAt;

    @Schema(description = "更新时间")
    private LocalDateTime updatedAt;

    @Schema(description = "创建人ID")
    private Long createdBy;

    @Schema(description = "更新人ID")
    private Long updatedBy;
}
