package com.aidelivery.infrastructure.persistence.mapper;

import com.aidelivery.infrastructure.persistence.entity.TechDesignPO;
import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Select;

import java.util.List;

/**
 * 技术方案Mapper
 *
 * @author AI Delivery Team
 * @version 1.0.0
 */
@Mapper
public interface TechDesignMapper extends BaseMapper<TechDesignPO> {

    /**
     * 根据PRD ID查询技术方案列表
     *
     * @param prdId PRD ID
     * @return 技术方案列表
     */
    @Select("SELECT * FROM tech_design WHERE prd_id = #{prdId} AND deleted = 0 ORDER BY created_at DESC")
    List<TechDesignPO> selectByPrdId(Long prdId);

    /**
     * 根据项目ID查询技术方案列表
     *
     * @param projectId 项目ID
     * @return 技术方案列表
     */
    @Select("SELECT * FROM tech_design WHERE project_id = #{projectId} AND deleted = 0 ORDER BY created_at DESC")
    List<TechDesignPO> selectByProjectId(Long projectId);

    /**
     * 根据状态查询技术方案列表
     *
     * @param status 状态
     * @return 技术方案列表
     */
    @Select("SELECT * FROM tech_design WHERE status = #{status} AND deleted = 0 ORDER BY created_at DESC")
    List<TechDesignPO> selectByStatus(String status);

    /**
     * 根据PRD ID和状态查询技术方案列表
     *
     * @param prdId  PRD ID
     * @param status 状态
     * @return 技术方案列表
     */
    @Select("SELECT * FROM tech_design WHERE prd_id = #{prdId} AND status = #{status} AND deleted = 0 ORDER BY created_at DESC")
    List<TechDesignPO> selectByPrdIdAndStatus(Long prdId, String status);

    /**
     * 根据PRD ID查询最新的技术方案
     *
     * @param prdId PRD ID
     * @return 最新的技术方案
     */
    @Select("SELECT * FROM tech_design WHERE prd_id = #{prdId} AND deleted = 0 ORDER BY created_at DESC LIMIT 1")
    TechDesignPO selectLatestByPrdId(Long prdId);

    /**
     * 根据项目ID查询最新的技术方案
     *
     * @param projectId 项目ID
     * @return 最新的技术方案
     */
    @Select("SELECT * FROM tech_design WHERE project_id = #{projectId} AND deleted = 0 ORDER BY created_at DESC LIMIT 1")
    TechDesignPO selectLatestByProjectId(Long projectId);
}
