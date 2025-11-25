package com.aidelivery.controller;

import com.aidelivery.common.result.Result;
import com.aidelivery.dto.request.CreateTechDesignRequest;
import com.aidelivery.dto.request.UpdateTechDesignRequest;
import com.aidelivery.dto.response.TechDesignResponse;
import com.aidelivery.service.TechDesignService;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * 技术方案管理Controller
 *
 * @author AI Delivery Team
 * @version 1.0.0
 */
@Slf4j
@RestController
@RequestMapping("/tech-designs")
@RequiredArgsConstructor
@Tag(name = "技术方案管理", description = "技术方案的增删改查接口")
public class TechDesignController {

    private final TechDesignService techDesignService;

    @PostMapping
    @Operation(summary = "创建技术方案", description = "创建一个新的技术方案")
    public Result<TechDesignResponse> createTechDesign(@Valid @RequestBody CreateTechDesignRequest request) {
        log.info("接收创建技术方案请求: title={}, prdId={}, projectId={}",
                request.getTitle(), request.getPrdId(), request.getProjectId());
        TechDesignResponse response = techDesignService.createTechDesign(request);
        return Result.success("技术方案创建成功", response);
    }

    @PutMapping("/{id}")
    @Operation(summary = "更新技术方案", description = "更新指定技术方案的信息")
    public Result<TechDesignResponse> updateTechDesign(
            @Parameter(description = "技术方案ID") @PathVariable Long id,
            @Valid @RequestBody UpdateTechDesignRequest request) {
        log.info("接收更新技术方案请求: ID={}", id);
        TechDesignResponse response = techDesignService.updateTechDesign(id, request);
        return Result.success("技术方案更新成功", response);
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "删除技术方案", description = "删除指定技术方案（逻辑删除）")
    public Result<Void> deleteTechDesign(@Parameter(description = "技术方案ID") @PathVariable Long id) {
        log.info("接收删除技术方案请求: ID={}", id);
        techDesignService.deleteTechDesign(id);
        return Result.<Void>success("技术方案删除成功", null);
    }

    @GetMapping("/{id}")
    @Operation(summary = "查询技术方案详情", description = "根据ID查询技术方案详细信息")
    public Result<TechDesignResponse> getTechDesign(@Parameter(description = "技术方案ID") @PathVariable Long id) {
        log.info("接收查询技术方案请求: ID={}", id);
        TechDesignResponse response = techDesignService.getTechDesignById(id);
        return Result.success(response);
    }

    @GetMapping("/prd/{prdId}")
    @Operation(summary = "查询PRD的技术方案列表", description = "查询指定PRD的所有技术方案")
    public Result<List<TechDesignResponse>> getTechDesignsByPrd(
            @Parameter(description = "PRD ID") @PathVariable Long prdId) {
        log.info("接收查询PRD技术方案列表请求: prdId={}", prdId);
        List<TechDesignResponse> techDesigns = techDesignService.getTechDesignsByPrdId(prdId);
        return Result.success(techDesigns);
    }

    @GetMapping("/prd/{prdId}/latest")
    @Operation(summary = "查询PRD的最新技术方案", description = "查询指定PRD的最新技术方案")
    public Result<TechDesignResponse> getLatestTechDesignByPrd(
            @Parameter(description = "PRD ID") @PathVariable Long prdId) {
        log.info("接收查询PRD最新技术方案请求: prdId={}", prdId);
        TechDesignResponse response = techDesignService.getLatestTechDesignByPrdId(prdId);
        return Result.success(response);
    }

    @GetMapping("/project/{projectId}")
    @Operation(summary = "查询项目的技术方案列表", description = "查询指定项目的所有技术方案")
    public Result<List<TechDesignResponse>> getTechDesignsByProject(
            @Parameter(description = "项目ID") @PathVariable Long projectId) {
        log.info("接收查询项目技术方案列表请求: projectId={}", projectId);
        List<TechDesignResponse> techDesigns = techDesignService.getTechDesignsByProjectId(projectId);
        return Result.success(techDesigns);
    }

    @GetMapping("/project/{projectId}/latest")
    @Operation(summary = "查询项目的最新技术方案", description = "查询指定项目的最新技术方案")
    public Result<TechDesignResponse> getLatestTechDesignByProject(
            @Parameter(description = "项目ID") @PathVariable Long projectId) {
        log.info("接收查询项目最新技术方案请求: projectId={}", projectId);
        TechDesignResponse response = techDesignService.getLatestTechDesignByProjectId(projectId);
        return Result.success(response);
    }

    @GetMapping("/status/{status}")
    @Operation(summary = "按状态查询技术方案", description = "根据状态查询技术方案列表")
    public Result<List<TechDesignResponse>> getTechDesignsByStatus(
            @Parameter(description = "状态", example = "draft") @PathVariable String status) {
        log.info("接收按状态查询技术方案请求: status={}", status);
        List<TechDesignResponse> techDesigns = techDesignService.getTechDesignsByStatus(status);
        return Result.success(techDesigns);
    }

    @GetMapping("/page")
    @Operation(summary = "分页查询技术方案", description = "分页查询技术方案列表")
    public Result<Page<TechDesignResponse>> getTechDesignsPage(
            @Parameter(description = "页码", example = "1") @RequestParam(defaultValue = "1") int pageNum,
            @Parameter(description = "每页大小", example = "10") @RequestParam(defaultValue = "10") int pageSize) {
        log.info("接收分页查询技术方案请求: pageNum={}, pageSize={}", pageNum, pageSize);
        Page<TechDesignResponse> page = techDesignService.getTechDesignsPage(pageNum, pageSize);
        return Result.success(page);
    }

    @PostMapping("/{id}/approve")
    @Operation(summary = "审批技术方案", description = "审批通过或拒绝技术方案")
    public Result<TechDesignResponse> approveTechDesign(
            @Parameter(description = "技术方案ID") @PathVariable Long id,
            @Parameter(description = "是否批准", example = "true") @RequestParam boolean approved,
            @Parameter(description = "审批人ID", example = "1") @RequestParam Long approvedBy,
            @Parameter(description = "审批意见") @RequestParam(required = false) String comments) {
        log.info("接收审批技术方案请求: ID={}, approved={}", id, approved);
        TechDesignResponse response = techDesignService.approveTechDesign(id, approved, approvedBy, comments);
        return Result.success(approved ? "技术方案审批通过" : "技术方案已拒绝", response);
    }
}
