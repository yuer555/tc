package com.aidelivery.controller;

import com.aidelivery.common.result.Result;
import com.aidelivery.dto.request.CreatePrdRequest;
import com.aidelivery.dto.request.GeneratePRDRequest;
import com.aidelivery.dto.request.UpdatePrdRequest;
import com.aidelivery.dto.response.PrdResponse;
import com.aidelivery.dto.response.PRDGenerationStatus;
import com.aidelivery.service.PrdService;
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
 * PRD管理Controller
 *
 * @author AI Delivery Team
 * @version 1.0.0
 */
@Slf4j
@RestController
@RequestMapping("/prds")
@RequiredArgsConstructor
@Tag(name = "PRD管理", description = "PRD的增删改查接口")
public class PrdController {

    private final PrdService prdService;

    @PostMapping
    @Operation(summary = "创建PRD", description = "创建一个新的PRD")
    public Result<PrdResponse> createPrd(@Valid @RequestBody CreatePrdRequest request) {
        log.info("接收创建PRD请求: title={}, projectId={}", request.getTitle(), request.getProjectId());
        PrdResponse response = prdService.createPrd(request);
        return Result.success("PRD创建成功", response);
    }

    @PutMapping("/{id}")
    @Operation(summary = "更新PRD", description = "更新指定PRD的信息")
    public Result<PrdResponse> updatePrd(
            @Parameter(description = "PRD ID") @PathVariable Long id,
            @Valid @RequestBody UpdatePrdRequest request) {
        log.info("接收更新PRD请求: ID={}", id);
        PrdResponse response = prdService.updatePrd(id, request);
        return Result.success("PRD更新成功", response);
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "删除PRD", description = "删除指定PRD（逻辑删除）")
    public Result<Void> deletePrd(@Parameter(description = "PRD ID") @PathVariable Long id) {
        log.info("接收删除PRD请求: ID={}", id);
        prdService.deletePrd(id);
        return Result.<Void>success("PRD删除成功", null);
    }

    @GetMapping("/{id}")
    @Operation(summary = "查询PRD详情", description = "根据ID查询PRD详细信息")
    public Result<PrdResponse> getPrd(@Parameter(description = "PRD ID") @PathVariable Long id) {
        log.info("接收查询PRD请求: ID={}", id);
        PrdResponse response = prdService.getPrdById(id);
        return Result.success(response);
    }

    @GetMapping("/project/{projectId}")
    @Operation(summary = "查询项目的PRD列表", description = "查询指定项目的所有PRD")
    public Result<List<PrdResponse>> getPrdsByProject(
            @Parameter(description = "项目ID") @PathVariable Long projectId) {
        log.info("接收查询项目PRD列表请求: projectId={}", projectId);
        List<PrdResponse> prds = prdService.getPrdsByProjectId(projectId);
        return Result.success(prds);
    }

    @GetMapping("/project/{projectId}/latest")
    @Operation(summary = "查询项目的最新PRD", description = "查询指定项目的最新PRD")
    public Result<PrdResponse> getLatestPrdByProject(
            @Parameter(description = "项目ID") @PathVariable Long projectId) {
        log.info("接收查询项目最新PRD请求: projectId={}", projectId);
        PrdResponse response = prdService.getLatestPrdByProjectId(projectId);
        return Result.success(response);
    }

    @GetMapping("/status/{status}")
    @Operation(summary = "按状态查询PRD", description = "根据状态查询PRD列表")
    public Result<List<PrdResponse>> getPrdsByStatus(
            @Parameter(description = "状态", example = "draft") @PathVariable String status) {
        log.info("接收按状态查询PRD请求: status={}", status);
        List<PrdResponse> prds = prdService.getPrdsByStatus(status);
        return Result.success(prds);
    }

    @GetMapping("/page")
    @Operation(summary = "分页查询PRD", description = "分页查询PRD列表")
    public Result<Page<PrdResponse>> getPrdsPage(
            @Parameter(description = "页码", example = "1") @RequestParam(defaultValue = "1") int pageNum,
            @Parameter(description = "每页大小", example = "10") @RequestParam(defaultValue = "10") int pageSize) {
        log.info("接收分页查询PRD请求: pageNum={}, pageSize={}", pageNum, pageSize);
        Page<PrdResponse> page = prdService.getPrdsPage(pageNum, pageSize);
        return Result.success(page);
    }

    @PostMapping("/{id}/approve")
    @Operation(summary = "审批PRD", description = "审批通过或拒绝PRD")
    public Result<PrdResponse> approvePrd(
            @Parameter(description = "PRD ID") @PathVariable Long id,
            @Parameter(description = "是否批准", example = "true") @RequestParam boolean approved,
            @Parameter(description = "审批人ID", example = "1") @RequestParam Long approvedBy,
            @Parameter(description = "审批意见") @RequestParam(required = false) String comments) {
        log.info("接收审批PRD请求: ID={}, approved={}", id, approved);
        PrdResponse response = prdService.approvePrd(id, approved, approvedBy, comments);
        return Result.success(approved ? "PRD审批通过" : "PRD已拒绝", response);
    }

    @PostMapping("/generate")
    @Operation(summary = "AI生成PRD", description = "通过AI大模型生成PRD文档")
    public Result<PRDGenerationStatus> generatePrdWithAI(@Valid @RequestBody GeneratePRDRequest request) {
        log.info("接收PRD AI生成请求: ideaId={}, projectId={}, model={}",
                 request.getIdeaId(), request.getProjectId(), request.getModelType());
        PRDGenerationStatus status = prdService.generatePrdWithAI(request);
        return Result.success("PRD生成任务已启动", status);
    }

    @GetMapping("/generation/{taskId}/status")
    @Operation(summary = "查询PRD生成状态", description = "查询正在进行的PRD生成任务的状态")
    public Result<PRDGenerationStatus> getGenerationStatus(
            @Parameter(description = "生成任务ID") @PathVariable String taskId) {
        log.info("接收查询PRD生成状态请求: taskId={}", taskId);
        PRDGenerationStatus status = prdService.getGenerationStatus(taskId);
        return Result.success(status);
    }

    @PostMapping("/{prdId}/regenerate")
    @Operation(summary = "重新生成PRD", description = "使用新的参数重新生成PRD")
    public Result<PRDGenerationStatus> regeneratePrd(
            @Parameter(description = "PRD ID") @PathVariable Long prdId,
            @Valid @RequestBody GeneratePRDRequest request) {
        log.info("接收PRD重新生成请求: prdId={}", prdId);
        PRDGenerationStatus status = prdService.regeneratePrd(prdId, request);
        return Result.success("PRD重新生成任务已启动", status);
    }

    @PostMapping("/{prdId}/refine")
    @Operation(summary = "精炼PRD", description = "根据用户反馈精炼PRD内容（多轮对话）")
    public Result<PRDGenerationStatus> refinePrd(
            @Parameter(description = "PRD ID") @PathVariable Long prdId,
            @Parameter(description = "精炼请求（用户反馈）") @RequestParam String refinement) {
        log.info("接收PRD精炼请求: prdId={}", prdId);
        PRDGenerationStatus status = prdService.refinePrd(prdId, refinement);
        return Result.success("PRD精炼任务已启动", status);
    }

    @PostMapping("/{prdId}/validate")
    @Operation(summary = "验证PRD", description = "验证PRD结构和SDD形式化规范")
    public Result<PRDGenerationStatus.SDDValidationResult> validatePrd(
            @Parameter(description = "PRD ID") @PathVariable Long prdId) {
        log.info("接收PRD验证请求: prdId={}", prdId);
        PRDGenerationStatus.SDDValidationResult result = prdService.validatePrdStructure(prdId);
        return Result.success("PRD验证完成", result);
    }

    @PostMapping("/{prdId}/score")
    @Operation(summary = "评分PRD", description = "对PRD进行质量评分")
    public Result<PRDGenerationStatus.QualityScoreDetails> scorePrd(
            @Parameter(description = "PRD ID") @PathVariable Long prdId) {
        log.info("接收PRD评分请求: prdId={}", prdId);
        PRDGenerationStatus.QualityScoreDetails scoreDetails = prdService.scoreQuality(prdId);
        return Result.success("PRD评分完成", scoreDetails);
    }

    @DeleteMapping("/generation/{taskId}")
    @Operation(summary = "取消PRD生成", description = "取消正在进行的PRD生成任务")
    public Result<Void> cancelGeneration(
            @Parameter(description = "生成任务ID") @PathVariable String taskId) {
        log.info("接收取消PRD生成请求: taskId={}", taskId);
        prdService.cancelGeneration(taskId);
        return Result.<Void>success("PRD生成任务已取消", null);
    }
}
