package com.aidelivery.infrastructure.persistence.mapper;

import com.aidelivery.infrastructure.persistence.entity.TaskPO;
import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Select;

import java.util.List;

/**
 * 任务Mapper
 *
 * @author AI Delivery Team
 * @version 1.0.0
 */
@Mapper
public interface TaskMapper extends BaseMapper<TaskPO> {

    /**
     * 根据技术方案ID查询任务列表
     *
     * @param techDesignId 技术方案ID
     * @return 任务列表
     */
    @Select("SELECT * FROM task WHERE tech_design_id = #{techDesignId} AND deleted = 0 ORDER BY priority DESC, created_at ASC")
    List<TaskPO> selectByTechDesignId(Long techDesignId);

    /**
     * 根据项目ID查询任务列表
     *
     * @param projectId 项目ID
     * @return 任务列表
     */
    @Select("SELECT * FROM task WHERE project_id = #{projectId} AND deleted = 0 ORDER BY priority DESC, created_at ASC")
    List<TaskPO> selectByProjectId(Long projectId);

    /**
     * 根据状态查询任务列表
     *
     * @param status 状态
     * @return 任务列表
     */
    @Select("SELECT * FROM task WHERE status = #{status} AND deleted = 0 ORDER BY priority DESC, created_at ASC")
    List<TaskPO> selectByStatus(String status);

    /**
     * 根据分配人查询任务列表
     *
     * @param assignedTo 分配人ID
     * @return 任务列表
     */
    @Select("SELECT * FROM task WHERE assigned_to = #{assignedTo} AND deleted = 0 ORDER BY priority DESC, created_at ASC")
    List<TaskPO> selectByAssignedTo(Long assignedTo);

    /**
     * 根据技术方案ID和状态查询任务列表
     *
     * @param techDesignId 技术方案ID
     * @param status       状态
     * @return 任务列表
     */
    @Select("SELECT * FROM task WHERE tech_design_id = #{techDesignId} AND status = #{status} AND deleted = 0 ORDER BY priority DESC, created_at ASC")
    List<TaskPO> selectByTechDesignIdAndStatus(Long techDesignId, String status);

    /**
     * 根据项目ID和状态查询任务列表
     *
     * @param projectId 项目ID
     * @param status    状态
     * @return 任务列表
     */
    @Select("SELECT * FROM task WHERE project_id = #{projectId} AND status = #{status} AND deleted = 0 ORDER BY priority DESC, created_at ASC")
    List<TaskPO> selectByProjectIdAndStatus(Long projectId, String status);

    /**
     * 根据优先级查询任务列表
     *
     * @param priority 优先级
     * @return 任务列表
     */
    @Select("SELECT * FROM task WHERE priority = #{priority} AND deleted = 0 ORDER BY created_at ASC")
    List<TaskPO> selectByPriority(String priority);

    /**
     * 查询所有未完成的任务
     *
     * @return 任务列表
     */
    @Select("SELECT * FROM task WHERE status != 'completed' AND deleted = 0 ORDER BY priority DESC, created_at ASC")
    List<TaskPO> selectIncomplete();

    /**
     * 根据任务类型查询任务列表
     *
     * @param taskType 任务类型
     * @return 任务列表
     */
    @Select("SELECT * FROM task WHERE task_type = #{taskType} AND deleted = 0 ORDER BY priority DESC, created_at ASC")
    List<TaskPO> selectByTaskType(String taskType);
}
