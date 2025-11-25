package com.aidelivery.infrastructure.persistence.mapper;

import com.aidelivery.infrastructure.persistence.entity.IdeaPO;
import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Select;

import java.util.List;

/**
 * Idea Mapper接口
 *
 * @author AI Delivery Team
 * @version 1.0.0
 */
@Mapper
public interface IdeaMapper extends BaseMapper<IdeaPO> {

    /**
     * 根据项目ID查询Idea列表
     *
     * @param projectId 项目ID
     * @return Idea列表
     */
    @Select("SELECT * FROM idea WHERE project_id = #{projectId} AND deleted = 0 ORDER BY created_at DESC")
    List<IdeaPO> selectByProjectId(Long projectId);

    /**
     * 根据状态查询Idea列表
     *
     * @param status 状态
     * @return Idea列表
     */
    @Select("SELECT * FROM idea WHERE status = #{status} AND deleted = 0 ORDER BY created_at DESC")
    List<IdeaPO> selectByStatus(String status);

    /**
     * 查询项目下指定状态的Idea列表
     *
     * @param projectId 项目ID
     * @param status 状态
     * @return Idea列表
     */
    @Select("SELECT * FROM idea WHERE project_id = #{projectId} AND status = #{status} AND deleted = 0 ORDER BY created_at DESC")
    List<IdeaPO> selectByProjectIdAndStatus(Long projectId, String status);
}
