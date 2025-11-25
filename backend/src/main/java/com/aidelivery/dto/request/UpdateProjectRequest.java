package com.aidelivery.dto.request;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;

import jakarta.validation.constraints.Pattern;

/**
 * 更新项目请求
 *
 * @author AI Delivery Team
 * @version 1.0.0
 */
@Data
@Schema(description = "更新项目请求")
public class UpdateProjectRequest {

    @Schema(description = "项目名称", example = "在线购物车系统")
    private String name;

    @Schema(description = "项目描述", example = "基于AI的智能购物车系统")
    private String description;

    @Schema(description = "技术栈配置（JSON格式）")
    private String techStack;

    @Pattern(regexp = "basic|standard|strict", message = "SDD级别必须是basic、standard或strict之一")
    @Schema(description = "SDD级别", allowableValues = {"basic", "standard", "strict"})
    private String sddLevel;

    @Pattern(regexp = "planning|developing|testing|delivered|archived",
             message = "项目状态必须是planning、developing、testing、delivered或archived之一")
    @Schema(description = "项目状态", allowableValues = {"planning", "developing", "testing", "delivered", "archived"})
    private String status;
}
