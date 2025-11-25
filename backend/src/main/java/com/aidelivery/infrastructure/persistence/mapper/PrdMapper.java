package com.aidelivery.infrastructure.persistence.mapper;

import com.aidelivery.infrastructure.persistence.entity.PrdPO;
import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Select;

import java.util.List;

/**
 * PRD Mapper接口
 *
 * @author AI Delivery Team
 * @version 1.0.0
 */
@Mapper
public interface PrdMapper extends BaseMapper<PrdPO> {

    /**
     * 根据项目ID查询PRD列表
     *
     * @param projectId 项目ID
     * @return PRD列表
     */
    @Select("SELECT * FROM prd WHERE project_id = #{projectId} AND deleted = 0 ORDER BY created_at DESC")
    List<PrdPO> selectByProjectId(Long projectId);

    /**
     * 根据状态查询PRD列表
     *
     * @param status 状态
     * @return PRD列表
     */
    @Select("SELECT * FROM prd WHERE status = #{status} AND deleted = 0 ORDER BY created_at DESC")
    List<PrdPO> selectByStatus(String status);

    /**
     * 根据项目ID和状态查询PRD列表
     *
     * @param projectId 项目ID
     * @param status 状态
     * @return PRD列表
     */
    @Select("SELECT * FROM prd WHERE project_id = #{projectId} AND status = #{status} AND deleted = 0 ORDER BY created_at DESC")
    List<PrdPO> selectByProjectIdAndStatus(Long projectId, String status);

    /**
     * 查询项目的最新PRD
     *
     * @param projectId 项目ID
     * @return PRD对象
     */
    @Select("SELECT * FROM prd WHERE project_id = #{projectId} AND deleted = 0 ORDER BY created_at DESC LIMIT 1")
    PrdPO selectLatestByProjectId(Long projectId);
}
