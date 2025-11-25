package com.aidelivery.dto.request;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;

/**
 * 更新技术方案请求
 *
 * @author AI Delivery Team
 * @version 1.0.0
 */
@Data
@Schema(description = "更新技术方案请求")
public class UpdateTechDesignRequest {

    @Schema(description = "技术方案标题", example = "在线购物车系统技术方案V2")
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

    @Schema(description = "状态：draft、reviewing、approved、rejected", example = "reviewing")
    private String status;

    @Schema(description = "版本号", example = "1.0.1")
    private String version;

    @Schema(description = "更新人ID", example = "1")
    private Long updatedBy;
}
