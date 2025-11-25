package com.aidelivery.controller;

import com.aidelivery.common.result.Result;
import com.aidelivery.dto.request.CreateProjectRequest;
import com.aidelivery.dto.request.UpdateProjectRequest;
import com.aidelivery.dto.response.ProjectResponse;
import com.aidelivery.service.ProjectService;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/**
 * 项目管理Controller
 *
 * @author AI Delivery Team
 * @version 1.0.0
 */
@Slf4j
@RestController
@RequestMapping("/projects")
@RequiredArgsConstructor
@Tag(name = "项目管理", description = "项目的增删改查接口")
public class ProjectController {

    private final ProjectService projectService;

    @PostMapping
    @Operation(summary = "创建项目", description = "创建一个新的项目")
    public Result<ProjectResponse> createProject(@Valid @RequestBody CreateProjectRequest request) {
        log.info("接收创建项目请求: {}", request.getName());
        ProjectResponse response = projectService.createProject(request);
        return Result.success("项目创建成功", response);
    }

    @PutMapping("/{id}")
    @Operation(summary = "更新项目", description = "更新指定项目的信息")
    public Result<ProjectResponse> updateProject(
            @Parameter(description = "项目ID") @PathVariable Long id,
            @Valid @RequestBody UpdateProjectRequest request) {
        log.info("接收更新项目请求: ID={}", id);
        ProjectResponse response = projectService.updateProject(id, request);
        return Result.success("项目更新成功", response);
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "删除项目", description = "删除指定项目（逻辑删除）")
    public Result<Void> deleteProject(@Parameter(description = "项目ID") @PathVariable Long id) {
        log.info("接收删除项目请求: ID={}", id);
        projectService.deleteProject(id);
        return Result.<Void>success("项目删除成功", null);
    }

    @GetMapping("/{id}")
    @Operation(summary = "查询项目详情", description = "根据ID查询项目详细信息")
    public Result<ProjectResponse> getProject(@Parameter(description = "项目ID") @PathVariable Long id) {
        log.info("接收查询项目请求: ID={}", id);
        ProjectResponse response = projectService.getProjectById(id);
        return Result.success(response);
    }

    @GetMapping
    @Operation(summary = "查询所有项目", description = "查询系统中的所有项目，支持分页")
    public Result<Map<String, Object>> getAllProjects(
            @Parameter(description = "页码", example = "1") @RequestParam(defaultValue = "1") int page,
            @Parameter(description = "每页大小", example = "10") @RequestParam(defaultValue = "10") int pageSize) {
        log.info("接收查询所有项目请求: page={}, pageSize={}", page, pageSize);
        List<ProjectResponse> projects = projectService.getAllProjects();

        // 构建分页响应格式
        Map<String, Object> data = new java.util.HashMap<>();
        data.put("list", projects);
        data.put("total", projects.size());

        return Result.success(data);
    }

    @GetMapping("/page")
    @Operation(summary = "分页查询项目", description = "分页查询项目列表")
    public Result<Page<ProjectResponse>> getProjectsPage(
            @Parameter(description = "页码", example = "1") @RequestParam(defaultValue = "1") int pageNum,
            @Parameter(description = "每页大小", example = "10") @RequestParam(defaultValue = "10") int pageSize) {
        log.info("接收分页查询项目请求: pageNum={}, pageSize={}", pageNum, pageSize);
        Page<ProjectResponse> page = projectService.getProjectsPage(pageNum, pageSize);
        return Result.success(page);
    }

    @GetMapping("/status/{status}")
    @Operation(summary = "按状态查询项目", description = "根据项目状态查询项目列表")
    public Result<List<ProjectResponse>> getProjectsByStatus(
            @Parameter(description = "项目状态", example = "planning") @PathVariable String status) {
        log.info("接收按状态查询项目请求: status={}", status);
        List<ProjectResponse> projects = projectService.getProjectsByStatus(status);
        return Result.success(projects);
    }

    @GetMapping("/sdd-level/{sddLevel}")
    @Operation(summary = "按SDD级别查询项目", description = "根据SDD级别查询项目列表")
    public Result<List<ProjectResponse>> getProjectsBySddLevel(
            @Parameter(description = "SDD级别", example = "standard") @PathVariable String sddLevel) {
        log.info("接收按SDD级别查询项目请求: sddLevel={}", sddLevel);
        List<ProjectResponse> projects = projectService.getProjectsBySddLevel(sddLevel);
        return Result.success(projects);
    }
}
