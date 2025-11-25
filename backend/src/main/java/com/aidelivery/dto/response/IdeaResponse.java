package com.aidelivery.dto.response;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

/**
 * Idea响应
 *
 * @author AI Delivery Team
 * @version 1.0.0
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Schema(description = "Idea响应")
public class IdeaResponse {

    @Schema(description = "Idea ID")
    private Long id;

    @Schema(description = "所属项目ID")
    private Long projectId;

    @Schema(description = "所属项目名称")
    private String projectName;

    @Schema(description = "Idea标题")
    private String title;

    @Schema(description = "Idea描述")
    private String description;

    @Schema(description = "来源类型")
    private String source;

    @Schema(description = "来源文件路径")
    private String sourceFile;

    @Schema(description = "状态")
    private String status;

    @Schema(description = "备注")
    private String notes;

    @Schema(description = "创建时间")
    private LocalDateTime createdAt;

    @Schema(description = "更新时间")
    private LocalDateTime updatedAt;
}
