package com.aidelivery.service.impl;

import com.aidelivery.common.exception.BusinessException;
import com.aidelivery.common.result.ResultCode;
import com.aidelivery.dto.request.CreateTaskRequest;
import com.aidelivery.dto.request.UpdateTaskRequest;
import com.aidelivery.dto.response.TaskResponse;
import com.aidelivery.infrastructure.persistence.entity.ProjectPO;
import com.aidelivery.infrastructure.persistence.entity.TaskPO;
import com.aidelivery.infrastructure.persistence.entity.TechDesignPO;
import com.aidelivery.infrastructure.persistence.mapper.ProjectMapper;
import com.aidelivery.infrastructure.persistence.mapper.TaskMapper;
import com.aidelivery.infrastructure.persistence.mapper.TechDesignMapper;
import com.aidelivery.service.TaskService;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.BeanUtils;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

/**
 * 任务服务实现
 *
 * @author AI Delivery Team
 * @version 1.0.0
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class TaskServiceImpl implements TaskService {

    private final TaskMapper taskMapper;
    private final TechDesignMapper techDesignMapper;
    private final ProjectMapper projectMapper;
    private final ObjectMapper objectMapper;

    @Override
    @Transactional(rollbackFor = Exception.class)
    public TaskResponse createTask(CreateTaskRequest request) {
        log.info("创建任务: title={}, techDesignId={}, projectId={}",
                request.getTitle(), request.getTechDesignId(), request.getProjectId());

        // 验证技术方案是否存在
        TechDesignPO techDesign = techDesignMapper.selectById(request.getTechDesignId());
        if (techDesign == null) {
            throw new BusinessException(ResultCode.TECH_DESIGN_NOT_FOUND);
        }

        // 验证项目是否存在
        ProjectPO project = projectMapper.selectById(request.getProjectId());
        if (project == null) {
            throw new BusinessException(ResultCode.PROJECT_NOT_FOUND);
        }

        // 验证依赖关系（如果有）
        if (request.getDependencies() != null && !request.getDependencies().trim().isEmpty()) {
            validateDependencies(request.getDependencies());
        }

        // 创建任务实体
        TaskPO task = new TaskPO();
        BeanUtils.copyProperties(request, task);
        task.setStatus("pending"); // 初始状态为待处理

        // 保存到数据库
        taskMapper.insert(task);

        log.info("任务创建成功: ID={}, title={}", task.getId(), task.getTitle());

        return convertToResponse(task, techDesign.getTitle(), project.getName());
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public TaskResponse updateTask(Long id, UpdateTaskRequest request) {
        log.info("更新任务: ID={}", id);

        TaskPO task = taskMapper.selectById(id);
        if (task == null) {
            throw new BusinessException(ResultCode.TASK_NOT_FOUND);
        }

        // 验证依赖关系（如果更新了依赖）
        if (request.getDependencies() != null && !request.getDependencies().trim().isEmpty()) {
            validateDependencies(request.getDependencies());
            // 检查是否会造成循环依赖
            checkDependencyCycle(id, request.getDependencies());
        }

        // 更新字段
        if (request.getTitle() != null) {
            task.setTitle(request.getTitle());
        }
        if (request.getDescription() != null) {
            task.setDescription(request.getDescription());
        }
        if (request.getTaskType() != null) {
            task.setTaskType(request.getTaskType());
        }
        if (request.getPriority() != null) {
            task.setPriority(request.getPriority());
        }
        if (request.getStatus() != null) {
            task.setStatus(request.getStatus());
            // 如果更新为completed状态，记录完成时间
            if ("completed".equals(request.getStatus()) && task.getCompletedAt() == null) {
                task.setCompletedAt(LocalDateTime.now());
            }
        }
        if (request.getAssignedTo() != null) {
            task.setAssignedTo(request.getAssignedTo());
        }
        if (request.getEstimatedHours() != null) {
            task.setEstimatedHours(request.getEstimatedHours());
        }
        if (request.getActualHours() != null) {
            task.setActualHours(request.getActualHours());
        }
        if (request.getDependencies() != null) {
            task.setDependencies(request.getDependencies());
        }
        if (request.getStartDate() != null) {
            task.setStartDate(request.getStartDate());
        }
        if (request.getEndDate() != null) {
            task.setEndDate(request.getEndDate());
        }
        if (request.getCompletedAt() != null) {
            task.setCompletedAt(request.getCompletedAt());
        }
        if (request.getSddTestSpec() != null) {
            task.setSddTestSpec(request.getSddTestSpec());
        }
        if (request.getUpdatedBy() != null) {
            task.setUpdatedBy(request.getUpdatedBy());
        }

        taskMapper.updateById(task);

        log.info("任务更新成功: ID={}", id);

        // 查询关联信息
        TechDesignPO techDesign = techDesignMapper.selectById(task.getTechDesignId());
        ProjectPO project = projectMapper.selectById(task.getProjectId());
        String techDesignTitle = techDesign != null ? techDesign.getTitle() : "";
        String projectName = project != null ? project.getName() : "";

        return convertToResponse(task, techDesignTitle, projectName);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void deleteTask(Long id) {
        log.info("删除任务: ID={}", id);

        TaskPO task = taskMapper.selectById(id);
        if (task == null) {
            throw new BusinessException(ResultCode.TASK_NOT_FOUND);
        }

        // MyBatis-Plus会自动处理逻辑删除
        taskMapper.deleteById(id);

        log.info("任务删除成功: ID={}", id);
    }

    @Override
    public TaskResponse getTaskById(Long id) {
        log.debug("查询任务: ID={}", id);

        TaskPO task = taskMapper.selectById(id);
        if (task == null) {
            throw new BusinessException(ResultCode.TASK_NOT_FOUND);
        }

        // 查询关联信息
        TechDesignPO techDesign = techDesignMapper.selectById(task.getTechDesignId());
        ProjectPO project = projectMapper.selectById(task.getProjectId());
        String techDesignTitle = techDesign != null ? techDesign.getTitle() : "";
        String projectName = project != null ? project.getName() : "";

        return convertToResponse(task, techDesignTitle, projectName);
    }

    @Override
    public List<TaskResponse> getTasksByTechDesignId(Long techDesignId) {
        log.debug("查询技术方案的任务列表: techDesignId={}", techDesignId);

        // 验证技术方案是否存在
        TechDesignPO techDesign = techDesignMapper.selectById(techDesignId);
        if (techDesign == null) {
            throw new BusinessException(ResultCode.TECH_DESIGN_NOT_FOUND);
        }

        // 获取项目信息
        ProjectPO project = projectMapper.selectById(techDesign.getProjectId());
        String projectName = project != null ? project.getName() : "";

        List<TaskPO> tasks = taskMapper.selectByTechDesignId(techDesignId);
        return tasks.stream()
                .map(task -> convertToResponse(task, techDesign.getTitle(), projectName))
                .collect(Collectors.toList());
    }

    @Override
    public List<TaskResponse> getTasksByProjectId(Long projectId) {
        log.debug("查询项目的任务列表: projectId={}", projectId);

        // 验证项目是否存在
        ProjectPO project = projectMapper.selectById(projectId);
        if (project == null) {
            throw new BusinessException(ResultCode.PROJECT_NOT_FOUND);
        }

        List<TaskPO> tasks = taskMapper.selectByProjectId(projectId);
        return tasks.stream()
                .map(task -> {
                    TechDesignPO techDesign = techDesignMapper.selectById(task.getTechDesignId());
                    String techDesignTitle = techDesign != null ? techDesign.getTitle() : "";
                    return convertToResponse(task, techDesignTitle, project.getName());
                })
                .collect(Collectors.toList());
    }

    @Override
    public List<TaskResponse> getTasksByStatus(String status) {
        log.debug("根据状态查询任务: status={}", status);

        List<TaskPO> tasks = taskMapper.selectByStatus(status);
        return tasks.stream()
                .map(task -> {
                    TechDesignPO techDesign = techDesignMapper.selectById(task.getTechDesignId());
                    ProjectPO project = projectMapper.selectById(task.getProjectId());
                    String techDesignTitle = techDesign != null ? techDesign.getTitle() : "";
                    String projectName = project != null ? project.getName() : "";
                    return convertToResponse(task, techDesignTitle, projectName);
                })
                .collect(Collectors.toList());
    }

    @Override
    public List<TaskResponse> getTasksByAssignedTo(Long assignedTo) {
        log.debug("根据分配人查询任务: assignedTo={}", assignedTo);

        List<TaskPO> tasks = taskMapper.selectByAssignedTo(assignedTo);
        return tasks.stream()
                .map(task -> {
                    TechDesignPO techDesign = techDesignMapper.selectById(task.getTechDesignId());
                    ProjectPO project = projectMapper.selectById(task.getProjectId());
                    String techDesignTitle = techDesign != null ? techDesign.getTitle() : "";
                    String projectName = project != null ? project.getName() : "";
                    return convertToResponse(task, techDesignTitle, projectName);
                })
                .collect(Collectors.toList());
    }

    @Override
    public List<TaskResponse> getTasksByPriority(String priority) {
        log.debug("根据优先级查询任务: priority={}", priority);

        List<TaskPO> tasks = taskMapper.selectByPriority(priority);
        return tasks.stream()
                .map(task -> {
                    TechDesignPO techDesign = techDesignMapper.selectById(task.getTechDesignId());
                    ProjectPO project = projectMapper.selectById(task.getProjectId());
                    String techDesignTitle = techDesign != null ? techDesign.getTitle() : "";
                    String projectName = project != null ? project.getName() : "";
                    return convertToResponse(task, techDesignTitle, projectName);
                })
                .collect(Collectors.toList());
    }

    @Override
    public List<TaskResponse> getTasksByTaskType(String taskType) {
        log.debug("根据任务类型查询任务: taskType={}", taskType);

        List<TaskPO> tasks = taskMapper.selectByTaskType(taskType);
        return tasks.stream()
                .map(task -> {
                    TechDesignPO techDesign = techDesignMapper.selectById(task.getTechDesignId());
                    ProjectPO project = projectMapper.selectById(task.getProjectId());
                    String techDesignTitle = techDesign != null ? techDesign.getTitle() : "";
                    String projectName = project != null ? project.getName() : "";
                    return convertToResponse(task, techDesignTitle, projectName);
                })
                .collect(Collectors.toList());
    }

    @Override
    public List<TaskResponse> getIncompleteTasks() {
        log.debug("查询所有未完成的任务");

        List<TaskPO> tasks = taskMapper.selectIncomplete();
        return tasks.stream()
                .map(task -> {
                    TechDesignPO techDesign = techDesignMapper.selectById(task.getTechDesignId());
                    ProjectPO project = projectMapper.selectById(task.getProjectId());
                    String techDesignTitle = techDesign != null ? techDesign.getTitle() : "";
                    String projectName = project != null ? project.getName() : "";
                    return convertToResponse(task, techDesignTitle, projectName);
                })
                .collect(Collectors.toList());
    }

    @Override
    public Page<TaskResponse> getTasksPage(int pageNum, int pageSize) {
        log.debug("分页查询任务: pageNum={}, pageSize={}", pageNum, pageSize);

        Page<TaskPO> page = new Page<>(pageNum, pageSize);
        Page<TaskPO> taskPage = taskMapper.selectPage(page, null);

        Page<TaskResponse> responsePage = new Page<>(pageNum, pageSize);
        responsePage.setTotal(taskPage.getTotal());
        responsePage.setRecords(
                taskPage.getRecords().stream()
                        .map(task -> {
                            TechDesignPO techDesign = techDesignMapper.selectById(task.getTechDesignId());
                            ProjectPO project = projectMapper.selectById(task.getProjectId());
                            String techDesignTitle = techDesign != null ? techDesign.getTitle() : "";
                            String projectName = project != null ? project.getName() : "";
                            return convertToResponse(task, techDesignTitle, projectName);
                        })
                        .collect(Collectors.toList())
        );

        return responsePage;
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public TaskResponse completeTask(Long id, Double actualHours) {
        log.info("完成任务: ID={}, actualHours={}", id, actualHours);

        TaskPO task = taskMapper.selectById(id);
        if (task == null) {
            throw new BusinessException(ResultCode.TASK_NOT_FOUND);
        }

        // 检查当前状态
        if ("completed".equals(task.getStatus())) {
            throw new BusinessException(ResultCode.TASK_STATUS_INVALID);
        }

        // 更新状态
        task.setStatus("completed");
        task.setCompletedAt(LocalDateTime.now());
        if (actualHours != null) {
            task.setActualHours(actualHours);
        }

        taskMapper.updateById(task);

        log.info("任务完成: ID={}, status={}", id, task.getStatus());

        // 查询关联信息
        TechDesignPO techDesign = techDesignMapper.selectById(task.getTechDesignId());
        ProjectPO project = projectMapper.selectById(task.getProjectId());
        String techDesignTitle = techDesign != null ? techDesign.getTitle() : "";
        String projectName = project != null ? project.getName() : "";

        return convertToResponse(task, techDesignTitle, projectName);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public TaskResponse assignTask(Long id, Long assignedTo) {
        log.info("分配任务: ID={}, assignedTo={}", id, assignedTo);

        TaskPO task = taskMapper.selectById(id);
        if (task == null) {
            throw new BusinessException(ResultCode.TASK_NOT_FOUND);
        }

        task.setAssignedTo(assignedTo);
        taskMapper.updateById(task);

        log.info("任务分配成功: ID={}, assignedTo={}", id, assignedTo);

        // 查询关联信息
        TechDesignPO techDesign = techDesignMapper.selectById(task.getTechDesignId());
        ProjectPO project = projectMapper.selectById(task.getProjectId());
        String techDesignTitle = techDesign != null ? techDesign.getTitle() : "";
        String projectName = project != null ? project.getName() : "";

        return convertToResponse(task, techDesignTitle, projectName);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public List<TaskResponse> batchCreateTasks(List<CreateTaskRequest> requests) {
        log.info("批量创建任务: count={}", requests.size());

        List<TaskResponse> responses = new ArrayList<>();
        for (CreateTaskRequest request : requests) {
            TaskResponse response = createTask(request);
            responses.add(response);
        }

        log.info("批量创建任务成功: count={}", responses.size());
        return responses;
    }

    /**
     * 验证依赖关系是否有效
     */
    private void validateDependencies(String dependencies) {
        try {
            List<Long> depIds = objectMapper.readValue(dependencies, new TypeReference<List<Long>>() {});
            for (Long depId : depIds) {
                TaskPO depTask = taskMapper.selectById(depId);
                if (depTask == null) {
                    throw new BusinessException(ResultCode.TASK_NOT_FOUND);
                }
            }
        } catch (Exception e) {
            if (e instanceof BusinessException) {
                throw (BusinessException) e;
            }
            throw new BusinessException(ResultCode.PARAM_INVALID);
        }
    }

    /**
     * 检查依赖循环
     */
    private void checkDependencyCycle(Long taskId, String dependencies) {
        try {
            List<Long> depIds = objectMapper.readValue(dependencies, new TypeReference<List<Long>>() {});
            Set<Long> visited = new HashSet<>();
            if (hasCycle(taskId, depIds, visited)) {
                throw new BusinessException(ResultCode.TASK_DEPENDENCY_CYCLE);
            }
        } catch (Exception e) {
            if (e instanceof BusinessException) {
                throw (BusinessException) e;
            }
            throw new BusinessException(ResultCode.PARAM_INVALID);
        }
    }

    /**
     * DFS检查是否存在循环依赖
     */
    private boolean hasCycle(Long taskId, List<Long> directDeps, Set<Long> visited) {
        if (visited.contains(taskId)) {
            return true;
        }
        visited.add(taskId);

        for (Long depId : directDeps) {
            if (depId.equals(taskId)) {
                return true; // 自己依赖自己
            }

            TaskPO depTask = taskMapper.selectById(depId);
            if (depTask != null && depTask.getDependencies() != null && !depTask.getDependencies().trim().isEmpty()) {
                try {
                    List<Long> nextDeps = objectMapper.readValue(depTask.getDependencies(), new TypeReference<List<Long>>() {});
                    if (hasCycle(taskId, nextDeps, visited)) {
                        return true;
                    }
                } catch (Exception e) {
                    // 忽略JSON解析错误
                }
            }
        }

        visited.remove(taskId);
        return false;
    }

    /**
     * 将PO转换为Response
     */
    private TaskResponse convertToResponse(TaskPO task, String techDesignTitle, String projectName) {
        return TaskResponse.builder()
                .id(task.getId())
                .techDesignId(task.getTechDesignId())
                .techDesignTitle(techDesignTitle)
                .projectId(task.getProjectId())
                .projectName(projectName)
                .title(task.getTitle())
                .description(task.getDescription())
                .taskType(task.getTaskType())
                .priority(task.getPriority())
                .status(task.getStatus())
                .assignedTo(task.getAssignedTo())
                .estimatedHours(task.getEstimatedHours())
                .actualHours(task.getActualHours())
                .dependencies(task.getDependencies())
                .startDate(task.getStartDate())
                .endDate(task.getEndDate())
                .completedAt(task.getCompletedAt())
                .sddTestSpec(task.getSddTestSpec())
                .aiModelId(task.getAiModelId())
                .generatedBy(task.getGeneratedBy())
                .createdAt(task.getCreatedAt())
                .updatedAt(task.getUpdatedAt())
                .createdBy(task.getCreatedBy())
                .updatedBy(task.getUpdatedBy())
                .build();
    }
}
