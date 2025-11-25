package com.aidelivery.service.impl;

import com.aidelivery.common.exception.BusinessException;
import com.aidelivery.common.result.ResultCode;
import com.aidelivery.dto.request.CreateProjectRequest;
import com.aidelivery.dto.request.UpdateProjectRequest;
import com.aidelivery.dto.response.ProjectResponse;
import com.aidelivery.infrastructure.persistence.entity.ProjectPO;
import com.aidelivery.infrastructure.persistence.mapper.ProjectMapper;
import com.aidelivery.service.ProjectService;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.BeanUtils;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

/**
 * 项目服务实现
 *
 * @author AI Delivery Team
 * @version 1.0.0
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class ProjectServiceImpl implements ProjectService {

    private final ProjectMapper projectMapper;

    @Override
    @Transactional(rollbackFor = Exception.class)
    public ProjectResponse createProject(CreateProjectRequest request) {
        log.info("创建项目: {}", request.getName());

        // 检查项目名称是否重复
        ProjectPO existingProject = projectMapper.selectOne(
                new com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper<ProjectPO>()
                        .eq(ProjectPO::getName, request.getName())
        );
        if (existingProject != null) {
            throw new BusinessException(ResultCode.PROJECT_NAME_DUPLICATE);
        }

        // 创建项目实体
        ProjectPO project = new ProjectPO();
        BeanUtils.copyProperties(request, project);
        project.setStatus("planning"); // 初始状态为规划中

        // 保存到数据库
        projectMapper.insert(project);

        log.info("项目创建成功: ID={}, Name={}", project.getId(), project.getName());

        return convertToResponse(project);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public ProjectResponse updateProject(Long id, UpdateProjectRequest request) {
        log.info("更新项目: ID={}", id);

        // 查询项目
        ProjectPO project = projectMapper.selectById(id);
        if (project == null) {
            throw new BusinessException(ResultCode.PROJECT_NOT_FOUND);
        }

        // 更新字段
        if (request.getName() != null) {
            project.setName(request.getName());
        }
        if (request.getDescription() != null) {
            project.setDescription(request.getDescription());
        }
        if (request.getTechStack() != null) {
            project.setTechStack(request.getTechStack());
        }
        if (request.getSddLevel() != null) {
            project.setSddLevel(request.getSddLevel());
        }
        if (request.getStatus() != null) {
            project.setStatus(request.getStatus());
        }

        // 保存更新
        projectMapper.updateById(project);

        log.info("项目更新成功: ID={}", id);

        return convertToResponse(project);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void deleteProject(Long id) {
        log.info("删除项目: ID={}", id);

        ProjectPO project = projectMapper.selectById(id);
        if (project == null) {
            throw new BusinessException(ResultCode.PROJECT_NOT_FOUND);
        }

        // MyBatis-Plus会自动处理逻辑删除
        projectMapper.deleteById(id);

        log.info("项目删除成功: ID={}", id);
    }

    @Override
    public ProjectResponse getProjectById(Long id) {
        log.debug("查询项目: ID={}", id);

        ProjectPO project = projectMapper.selectById(id);
        if (project == null) {
            throw new BusinessException(ResultCode.PROJECT_NOT_FOUND);
        }

        return convertToResponse(project);
    }

    @Override
    public List<ProjectResponse> getAllProjects() {
        log.debug("查询所有项目");

        List<ProjectPO> projects = projectMapper.selectList(null);
        return projects.stream()
                .map(this::convertToResponse)
                .collect(Collectors.toList());
    }

    @Override
    public Page<ProjectResponse> getProjectsPage(int pageNum, int pageSize) {
        log.debug("分页查询项目: pageNum={}, pageSize={}", pageNum, pageSize);

        Page<ProjectPO> page = new Page<>(pageNum, pageSize);
        Page<ProjectPO> projectPage = projectMapper.selectPage(page, null);

        // 转换为响应对象
        Page<ProjectResponse> responsePage = new Page<>(pageNum, pageSize);
        responsePage.setTotal(projectPage.getTotal());
        responsePage.setRecords(
                projectPage.getRecords().stream()
                        .map(this::convertToResponse)
                        .collect(Collectors.toList())
        );

        return responsePage;
    }

    @Override
    public List<ProjectResponse> getProjectsByStatus(String status) {
        log.debug("根据状态查询项目: status={}", status);

        List<ProjectPO> projects = projectMapper.selectByStatus(status);
        return projects.stream()
                .map(this::convertToResponse)
                .collect(Collectors.toList());
    }

    @Override
    public List<ProjectResponse> getProjectsBySddLevel(String sddLevel) {
        log.debug("根据SDD级别查询项目: sddLevel={}", sddLevel);

        List<ProjectPO> projects = projectMapper.selectBySddLevel(sddLevel);
        return projects.stream()
                .map(this::convertToResponse)
                .collect(Collectors.toList());
    }

    /**
     * 将PO转换为Response
     */
    private ProjectResponse convertToResponse(ProjectPO project) {
        return ProjectResponse.builder()
                .id(project.getId())
                .name(project.getName())
                .description(project.getDescription())
                .techStack(project.getTechStack())
                .sddLevel(project.getSddLevel())
                .status(project.getStatus())
                .createdBy(project.getCreatedBy())
                .createdAt(project.getCreatedAt())
                .updatedAt(project.getUpdatedAt())
                .build();
    }
}
