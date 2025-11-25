package com.aidelivery.dto.request;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

/**
 * 创建项目请求
 *
 * @author AI Delivery Team
 * @version 1.0.0
 */
@Data
@Schema(description = "创建项目请求")
public class CreateProjectRequest {

    @NotBlank(message = "项目名称不能为空")
    @Schema(description = "项目名称", example = "在线购物车系统")
    private String name;

    @Schema(description = "项目描述", example = "基于AI的智能购物车系统")
    private String description;

    @Schema(description = "技术栈配置（JSON格式）", example = "{\"frontend\":\"Vue\",\"backend\":\"Java\",\"database\":\"MySQL\"}")
    private String techStack;

    @Pattern(regexp = "basic|standard|strict", message = "SDD级别必须是basic、standard或strict之一")
    @Schema(description = "SDD级别", example = "standard", allowableValues = {"basic", "standard", "strict"})
    private String sddLevel = "standard";

    @Schema(description = "创建人ID", example = "1")
    private Long createdBy;
}
