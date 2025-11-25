package com.aidelivery.dto.request;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;

/**
 * 更新PRD请求DTO
 *
 * @author AI Delivery Team
 * @version 1.0.0
 */
@Data
@Schema(description = "更新PRD请求")
public class UpdatePrdRequest {

    @Schema(description = "PRD标题")
    private String title;

    @Schema(description = "PRD内容（JSON格式）")
    private String contentJson;

    @Schema(description = "SDD形式化规范（JSON格式）")
    private String sddFormalSpec;

    @Schema(description = "状态：draft-草稿, reviewing-审核中, approved-已批准, rejected-已拒绝")
    private String status;

    @Schema(description = "版本号")
    private String version;

    @Schema(description = "更新人ID")
    private Long updatedBy;
}
