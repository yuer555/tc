package com.aidelivery.service;

import com.aidelivery.dto.request.CreateProjectRequest;
import com.aidelivery.dto.request.UpdateProjectRequest;
import com.aidelivery.dto.response.ProjectResponse;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;

import java.util.List;

/**
 * 项目服务接口
 *
 * @author AI Delivery Team
 * @version 1.0.0
 */
public interface ProjectService {

    /**
     * 创建项目
     *
     * @param request 创建请求
     * @return 项目响应
     */
    ProjectResponse createProject(CreateProjectRequest request);

    /**
     * 更新项目
     *
     * @param id 项目ID
     * @param request 更新请求
     * @return 项目响应
     */
    ProjectResponse updateProject(Long id, UpdateProjectRequest request);

    /**
     * 删除项目（逻辑删除）
     *
     * @param id 项目ID
     */
    void deleteProject(Long id);

    /**
     * 根据ID查询项目
     *
     * @param id 项目ID
     * @return 项目响应
     */
    ProjectResponse getProjectById(Long id);

    /**
     * 查询所有项目
     *
     * @return 项目列表
     */
    List<ProjectResponse> getAllProjects();

    /**
     * 分页查询项目
     *
     * @param pageNum 页码
     * @param pageSize 每页大小
     * @return 分页结果
     */
    Page<ProjectResponse> getProjectsPage(int pageNum, int pageSize);

    /**
     * 根据状态查询项目
     *
     * @param status 项目状态
     * @return 项目列表
     */
    List<ProjectResponse> getProjectsByStatus(String status);

    /**
     * 根据SDD级别查询项目
     *
     * @param sddLevel SDD级别
     * @return 项目列表
     */
    List<ProjectResponse> getProjectsBySddLevel(String sddLevel);
}
