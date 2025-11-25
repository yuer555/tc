package com.aidelivery.controller;

import com.aidelivery.common.result.Result;
import com.aidelivery.dto.request.CreateTaskRequest;
import com.aidelivery.dto.request.UpdateTaskRequest;
import com.aidelivery.dto.response.TaskResponse;
import com.aidelivery.service.TaskService;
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
 * 任务管理Controller
 *
 * @author AI Delivery Team
 * @version 1.0.0
 */
@Slf4j
@RestController
@RequestMapping("/tasks")
@RequiredArgsConstructor
@Tag(name = "任务管理", description = "任务的增删改查接口")
public class TaskController {

    private final TaskService taskService;

    @PostMapping
    @Operation(summary = "创建任务", description = "创建一个新的任务")
    public Result<TaskResponse> createTask(@Valid @RequestBody CreateTaskRequest request) {
        log.info("接收创建任务请求: title={}, techDesignId={}, projectId={}",
                request.getTitle(), request.getTechDesignId(), request.getProjectId());
        TaskResponse response = taskService.createTask(request);
        return Result.success("任务创建成功", response);
    }

    @PostMapping("/batch")
    @Operation(summary = "批量创建任务", description = "批量创建多个任务")
    public Result<List<TaskResponse>> batchCreateTasks(@Valid @RequestBody List<CreateTaskRequest> requests) {
        log.info("接收批量创建任务请求: count={}", requests.size());
        List<TaskResponse> responses = taskService.batchCreateTasks(requests);
        return Result.success("批量创建任务成功", responses);
    }

    @PutMapping("/{id}")
    @Operation(summary = "更新任务", description = "更新指定任务的信息")
    public Result<TaskResponse> updateTask(
            @Parameter(description = "任务ID") @PathVariable Long id,
            @Valid @RequestBody UpdateTaskRequest request) {
        log.info("接收更新任务请求: ID={}", id);
        TaskResponse response = taskService.updateTask(id, request);
        return Result.success("任务更新成功", response);
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "删除任务", description = "删除指定任务（逻辑删除）")
    public Result<Void> deleteTask(@Parameter(description = "任务ID") @PathVariable Long id) {
        log.info("接收删除任务请求: ID={}", id);
        taskService.deleteTask(id);
        return Result.<Void>success("任务删除成功", null);
    }

    @GetMapping("/{id}")
    @Operation(summary = "查询任务详情", description = "根据ID查询任务详细信息")
    public Result<TaskResponse> getTask(@Parameter(description = "任务ID") @PathVariable Long id) {
        log.info("接收查询任务请求: ID={}", id);
        TaskResponse response = taskService.getTaskById(id);
        return Result.success(response);
    }

    @GetMapping("/tech-design/{techDesignId}")
    @Operation(summary = "查询技术方案的任务列表", description = "查询指定技术方案的所有任务")
    public Result<List<TaskResponse>> getTasksByTechDesign(
            @Parameter(description = "技术方案ID") @PathVariable Long techDesignId) {
        log.info("接收查询技术方案任务列表请求: techDesignId={}", techDesignId);
        List<TaskResponse> tasks = taskService.getTasksByTechDesignId(techDesignId);
        return Result.success(tasks);
    }

    @GetMapping("/project/{projectId}")
    @Operation(summary = "查询项目的任务列表", description = "查询指定项目的所有任务")
    public Result<List<TaskResponse>> getTasksByProject(
            @Parameter(description = "项目ID") @PathVariable Long projectId) {
        log.info("接收查询项目任务列表请求: projectId={}", projectId);
        List<TaskResponse> tasks = taskService.getTasksByProjectId(projectId);
        return Result.success(tasks);
    }

    @GetMapping("/status/{status}")
    @Operation(summary = "按状态查询任务", description = "根据状态查询任务列表")
    public Result<List<TaskResponse>> getTasksByStatus(
            @Parameter(description = "状态", example = "pending") @PathVariable String status) {
        log.info("接收按状态查询任务请求: status={}", status);
        List<TaskResponse> tasks = taskService.getTasksByStatus(status);
        return Result.success(tasks);
    }

    @GetMapping("/assigned/{assignedTo}")
    @Operation(summary = "按分配人查询任务", description = "根据分配人查询任务列表")
    public Result<List<TaskResponse>> getTasksByAssignedTo(
            @Parameter(description = "分配人ID") @PathVariable Long assignedTo) {
        log.info("接收按分配人查询任务请求: assignedTo={}", assignedTo);
        List<TaskResponse> tasks = taskService.getTasksByAssignedTo(assignedTo);
        return Result.success(tasks);
    }

    @GetMapping("/priority/{priority}")
    @Operation(summary = "按优先级查询任务", description = "根据优先级查询任务列表")
    public Result<List<TaskResponse>> getTasksByPriority(
            @Parameter(description = "优先级", example = "high") @PathVariable String priority) {
        log.info("接收按优先级查询任务请求: priority={}", priority);
        List<TaskResponse> tasks = taskService.getTasksByPriority(priority);
        return Result.success(tasks);
    }

    @GetMapping("/type/{taskType}")
    @Operation(summary = "按类型查询任务", description = "根据任务类型查询任务列表")
    public Result<List<TaskResponse>> getTasksByTaskType(
            @Parameter(description = "任务类型", example = "development") @PathVariable String taskType) {
        log.info("接收按任务类型查询任务请求: taskType={}", taskType);
        List<TaskResponse> tasks = taskService.getTasksByTaskType(taskType);
        return Result.success(tasks);
    }

    @GetMapping("/incomplete")
    @Operation(summary = "查询未完成任务", description = "查询所有未完成的任务")
    public Result<List<TaskResponse>> getIncompleteTasks() {
        log.info("接收查询未完成任务请求");
        List<TaskResponse> tasks = taskService.getIncompleteTasks();
        return Result.success(tasks);
    }

    @GetMapping("/page")
    @Operation(summary = "分页查询任务", description = "分页查询任务列表")
    public Result<Page<TaskResponse>> getTasksPage(
            @Parameter(description = "页码", example = "1") @RequestParam(defaultValue = "1") int pageNum,
            @Parameter(description = "每页大小", example = "10") @RequestParam(defaultValue = "10") int pageSize) {
        log.info("接收分页查询任务请求: pageNum={}, pageSize={}", pageNum, pageSize);
        Page<TaskResponse> page = taskService.getTasksPage(pageNum, pageSize);
        return Result.success(page);
    }

    @PostMapping("/{id}/complete")
    @Operation(summary = "完成任务", description = "标记任务为已完成")
    public Result<TaskResponse> completeTask(
            @Parameter(description = "任务ID") @PathVariable Long id,
            @Parameter(description = "实际工时", example = "8.5") @RequestParam(required = false) Double actualHours) {
        log.info("接收完成任务请求: ID={}, actualHours={}", id, actualHours);
        TaskResponse response = taskService.completeTask(id, actualHours);
        return Result.success("任务已完成", response);
    }

    @PostMapping("/{id}/assign")
    @Operation(summary = "分配任务", description = "将任务分配给指定用户")
    public Result<TaskResponse> assignTask(
            @Parameter(description = "任务ID") @PathVariable Long id,
            @Parameter(description = "分配给（用户ID）", example = "1") @RequestParam Long assignedTo) {
        log.info("接收分配任务请求: ID={}, assignedTo={}", id, assignedTo);
        TaskResponse response = taskService.assignTask(id, assignedTo);
        return Result.success("任务分配成功", response);
    }
}
