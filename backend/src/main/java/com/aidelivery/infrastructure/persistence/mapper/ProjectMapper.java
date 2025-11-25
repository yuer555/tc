package com.aidelivery.infrastructure.persistence.mapper;

import com.aidelivery.infrastructure.persistence.entity.ProjectPO;
import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Select;

import java.util.List;

/**
 * 项目Mapper接口
 *
 * @author AI Delivery Team
 * @version 1.0.0
 */
@Mapper
public interface ProjectMapper extends BaseMapper<ProjectPO> {

    /**
     * 根据状态查询项目列表
     *
     * @param status 项目状态
     * @return 项目列表
     */
    @Select("SELECT * FROM project WHERE status = #{status} AND deleted = 0 ORDER BY created_at DESC")
    List<ProjectPO> selectByStatus(String status);

    /**
     * 根据SDD级别查询项目列表
     *
     * @param sddLevel SDD级别
     * @return 项目列表
     */
    @Select("SELECT * FROM project WHERE sdd_level = #{sddLevel} AND deleted = 0 ORDER BY created_at DESC")
    List<ProjectPO> selectBySddLevel(String sddLevel);

    /**
     * 查询用户创建的项目
     *
     * @param createdBy 创建人ID
     * @return 项目列表
     */
    @Select("SELECT * FROM project WHERE created_by = #{createdBy} AND deleted = 0 ORDER BY created_at DESC")
    List<ProjectPO> selectByCreatedBy(Long createdBy);
}
