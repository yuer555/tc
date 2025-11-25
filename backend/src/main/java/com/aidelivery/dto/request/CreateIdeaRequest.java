package com.aidelivery.dto.request;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

/**
 * 创建Idea请求
 *
 * @author AI Delivery Team
 * @version 1.0.0
 */
@Data
@Schema(description = "创建Idea请求")
public class CreateIdeaRequest {

    @NotNull(message = "项目ID不能为空")
    @Schema(description = "所属项目ID", example = "1")
    private Long projectId;

    @NotBlank(message = "Idea标题不能为空")
    @Schema(description = "Idea标题", example = "购物车功能")
    private String title;

    @NotBlank(message = "Idea描述不能为空")
    @Schema(description = "Idea描述", example = "用户可以添加商品到购物车，修改数量，删除商品，查看总价")
    private String description;

    @Pattern(regexp = "manual|import|voice", message = "来源类型必须是manual、import或voice之一")
    @Schema(description = "来源类型", example = "manual", allowableValues = {"manual", "import", "voice"})
    private String source = "manual";

    @Schema(description = "来源文件路径", example = "/uploads/idea.txt")
    private String sourceFile;

    @Schema(description = "状态", example = "draft", allowableValues = {"draft", "submitted", "approved", "rejected"})
    private String status = "draft";

    @Schema(description = "备注", example = "这是一个很好的想法")
    private String notes;
}
