package com.aidelivery.controller;

import com.aidelivery.common.result.Result;
import com.aidelivery.dto.request.CreateIdeaRequest;
import com.aidelivery.dto.response.IdeaResponse;
import com.aidelivery.service.IdeaService;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.HashMap;
import java.util.Map;

/**
 * Idea管理Controller
 *
 * @author AI Delivery Team
 * @version 1.0.0
 */
@Slf4j
@RestController
@RequestMapping("/ideas")
@RequiredArgsConstructor
@Tag(name = "Idea管理", description = "Idea的增删改查接口")
public class IdeaController {

    private final IdeaService ideaService;

    @GetMapping
    @Operation(summary = "查询所有Idea", description = "查询系统中的所有Idea，支持分页")
    public Result<List<IdeaResponse>> listIdeas(
            @Parameter(description = "页码", example = "1") @RequestParam(defaultValue = "1") int page,
            @Parameter(description = "每页大小", example = "10") @RequestParam(defaultValue = "10") int pageSize) {
        log.info("接收查询所有Idea请求: page={}, pageSize={}", page, pageSize);
        List<IdeaResponse> ideas = ideaService.getAllIdeas();
        return Result.success(ideas);
    }

    @PostMapping
    @Operation(summary = "创建Idea", description = "创建一个新的Idea")
    public Result<IdeaResponse> createIdea(@Valid @RequestBody CreateIdeaRequest request) {
        log.info("接收创建Idea请求: title={}, projectId={}", request.getTitle(), request.getProjectId());
        IdeaResponse response = ideaService.createIdea(request);
        return Result.success("Idea创建成功", response);
    }

    @PutMapping("/{id}")
    @Operation(summary = "更新Idea", description = "更新指定Idea的信息")
    public Result<IdeaResponse> updateIdea(
            @Parameter(description = "Idea ID") @PathVariable Long id,
            @Valid @RequestBody CreateIdeaRequest request) {
        log.info("接收更新Idea请求: ID={}", id);
        IdeaResponse response = ideaService.updateIdea(id, request);
        return Result.success("Idea更新成功", response);
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "删除Idea", description = "删除指定Idea（逻辑删除）")
    public Result<Void> deleteIdea(@Parameter(description = "Idea ID") @PathVariable Long id) {
        log.info("接收删除Idea请求: ID={}", id);
        ideaService.deleteIdea(id);
        return Result.<Void>success("Idea删除成功", null);
    }

    @GetMapping("/{id}")
    @Operation(summary = "查询Idea详情", description = "根据ID查询Idea详细信息")
    public Result<IdeaResponse> getIdea(@Parameter(description = "Idea ID") @PathVariable Long id) {
        log.info("接收查询Idea请求: ID={}", id);
        IdeaResponse response = ideaService.getIdeaById(id);
        return Result.success(response);
    }

    @GetMapping("/project/{projectId}")
    @Operation(summary = "查询项目下的Idea", description = "查询指定项目下的所有Idea")
    public Result<List<IdeaResponse>> getIdeasByProject(
            @Parameter(description = "项目ID") @PathVariable Long projectId) {
        log.info("接收查询项目Idea请求: projectId={}", projectId);
        List<IdeaResponse> ideas = ideaService.getIdeasByProjectId(projectId);
        return Result.success(ideas);
    }

    @GetMapping("/status/{status}")
    @Operation(summary = "按状态查询Idea", description = "根据状态查询Idea列表")
    public Result<List<IdeaResponse>> getIdeasByStatus(
            @Parameter(description = "状态", example = "draft") @PathVariable String status) {
        log.info("接收按状态查询Idea请求: status={}", status);
        List<IdeaResponse> ideas = ideaService.getIdeasByStatus(status);
        return Result.success(ideas);
    }

    @PostMapping("/{id}/approve")
    @Operation(summary = "审批Idea", description = "审批通过或拒绝Idea")
    public Result<IdeaResponse> approveIdea(
            @Parameter(description = "Idea ID") @PathVariable Long id,
            @Parameter(description = "是否通过", example = "true") @RequestParam boolean approved) {
        log.info("接收审批Idea请求: ID={}, approved={}", id, approved);
        IdeaResponse response = ideaService.approveIdea(id, approved);
        return Result.success(approved ? "Idea审批通过" : "Idea已拒绝", response);
    }
}
