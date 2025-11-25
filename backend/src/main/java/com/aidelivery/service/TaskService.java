package com.aidelivery.service;

import com.aidelivery.dto.request.CreateTaskRequest;
import com.aidelivery.dto.request.UpdateTaskRequest;
import com.aidelivery.dto.response.TaskResponse;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;

import java.util.List;

/**
 * 任务服务接口
 *
 * @author AI Delivery Team
 * @version 1.0.0
 */
public interface TaskService {

    /**
     * 创建任务
     *
     * @param request 创建请求
     * @return 任务响应
     */
    TaskResponse createTask(CreateTaskRequest request);

    /**
     * 更新任务
     *
     * @param id      任务ID
     * @param request 更新请求
     * @return 任务响应
     */
    TaskResponse updateTask(Long id, UpdateTaskRequest request);

    /**
     * 删除任务
     *
     * @param id 任务ID
     */
    void deleteTask(Long id);

    /**
     * 根据ID查询任务
     *
     * @param id 任务ID
     * @return 任务响应
     */
    TaskResponse getTaskById(Long id);

    /**
     * 根据技术方案ID查询任务列表
     *
     * @param techDesignId 技术方案ID
     * @return 任务列表
     */
    List<TaskResponse> getTasksByTechDesignId(Long techDesignId);

    /**
     * 根据项目ID查询任务列表
     *
     * @param projectId 项目ID
     * @return 任务列表
     */
    List<TaskResponse> getTasksByProjectId(Long projectId);

    /**
     * 根据状态查询任务列表
     *
     * @param status 状态
     * @return 任务列表
     */
    List<TaskResponse> getTasksByStatus(String status);

    /**
     * 根据分配人查询任务列表
     *
     * @param assignedTo 分配人ID
     * @return 任务列表
     */
    List<TaskResponse> getTasksByAssignedTo(Long assignedTo);

    /**
     * 根据优先级查询任务列表
     *
     * @param priority 优先级
     * @return 任务列表
     */
    List<TaskResponse> getTasksByPriority(String priority);

    /**
     * 根据任务类型查询任务列表
     *
     * @param taskType 任务类型
     * @return 任务列表
     */
    List<TaskResponse> getTasksByTaskType(String taskType);

    /**
     * 查询所有未完成的任务
     *
     * @return 任务列表
     */
    List<TaskResponse> getIncompleteTasks();

    /**
     * 分页查询任务
     *
     * @param pageNum  页码
     * @param pageSize 每页大小
     * @return 分页结果
     */
    Page<TaskResponse> getTasksPage(int pageNum, int pageSize);

    /**
     * 完成任务
     *
     * @param id          任务ID
     * @param actualHours 实际工时
     * @return 任务响应
     */
    TaskResponse completeTask(Long id, Double actualHours);

    /**
     * 分配任务
     *
     * @param id         任务ID
     * @param assignedTo 分配给谁
     * @return 任务响应
     */
    TaskResponse assignTask(Long id, Long assignedTo);

    /**
     * 批量创建任务
     *
     * @param requests 创建请求列表
     * @return 任务响应列表
     */
    List<TaskResponse> batchCreateTasks(List<CreateTaskRequest> requests);
}
