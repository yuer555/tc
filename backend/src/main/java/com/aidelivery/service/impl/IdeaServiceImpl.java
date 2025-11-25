package com.aidelivery.service.impl;

import com.aidelivery.common.exception.BusinessException;
import com.aidelivery.common.result.ResultCode;
import com.aidelivery.dto.request.CreateIdeaRequest;
import com.aidelivery.dto.response.IdeaResponse;
import com.aidelivery.infrastructure.persistence.entity.IdeaPO;
import com.aidelivery.infrastructure.persistence.entity.ProjectPO;
import com.aidelivery.infrastructure.persistence.mapper.IdeaMapper;
import com.aidelivery.infrastructure.persistence.mapper.ProjectMapper;
import com.aidelivery.service.IdeaService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.BeanUtils;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

/**
 * Idea服务实现
 *
 * @author AI Delivery Team
 * @version 1.0.0
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class IdeaServiceImpl implements IdeaService {

    private final IdeaMapper ideaMapper;
    private final ProjectMapper projectMapper;

    @Override
    @Transactional(rollbackFor = Exception.class)
    public IdeaResponse createIdea(CreateIdeaRequest request) {
        log.info("创建Idea: title={}, projectId={}", request.getTitle(), request.getProjectId());

        // 验证项目是否存在
        ProjectPO project = projectMapper.selectById(request.getProjectId());
        if (project == null) {
            throw new BusinessException(ResultCode.PROJECT_NOT_FOUND);
        }

        // 创建Idea实体
        IdeaPO idea = new IdeaPO();
        BeanUtils.copyProperties(request, idea);
        idea.setStatus("draft"); // 初始状态为草稿

        // 保存到数据库
        ideaMapper.insert(idea);

        log.info("Idea创建成功: ID={}, title={}", idea.getId(), idea.getTitle());

        return convertToResponse(idea, project.getName());
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void deleteIdea(Long id) {
        log.info("删除Idea: ID={}", id);

        IdeaPO idea = ideaMapper.selectById(id);
        if (idea == null) {
            throw new BusinessException(ResultCode.IDEA_NOT_FOUND);
        }

        // MyBatis-Plus会自动处理逻辑删除
        ideaMapper.deleteById(id);

        log.info("Idea删除成功: ID={}", id);
    }

    @Override
    public IdeaResponse getIdeaById(Long id) {
        log.debug("查询Idea: ID={}", id);

        IdeaPO idea = ideaMapper.selectById(id);
        if (idea == null) {
            throw new BusinessException(ResultCode.IDEA_NOT_FOUND);
        }

        // 查询项目名称
        ProjectPO project = projectMapper.selectById(idea.getProjectId());
        String projectName = project != null ? project.getName() : "";

        return convertToResponse(idea, projectName);
    }

    @Override
    public List<IdeaResponse> getIdeasByProjectId(Long projectId) {
        log.debug("查询项目下的Idea: projectId={}", projectId);

        // 验证项目是否存在
        ProjectPO project = projectMapper.selectById(projectId);
        if (project == null) {
            throw new BusinessException(ResultCode.PROJECT_NOT_FOUND);
        }

        List<IdeaPO> ideas = ideaMapper.selectByProjectId(projectId);
        return ideas.stream()
                .map(idea -> convertToResponse(idea, project.getName()))
                .collect(Collectors.toList());
    }

    @Override
    public List<IdeaResponse> getIdeasByStatus(String status) {
        log.debug("根据状态查询Idea: status={}", status);

        List<IdeaPO> ideas = ideaMapper.selectByStatus(status);
        return ideas.stream()
                .map(idea -> {
                    ProjectPO project = projectMapper.selectById(idea.getProjectId());
                    String projectName = project != null ? project.getName() : "";
                    return convertToResponse(idea, projectName);
                })
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public IdeaResponse approveIdea(Long id, boolean approved) {
        log.info("审批Idea: ID={}, approved={}", id, approved);

        IdeaPO idea = ideaMapper.selectById(id);
        if (idea == null) {
            throw new BusinessException(ResultCode.IDEA_NOT_FOUND);
        }

        // 检查当前状态
        if (!"submitted".equals(idea.getStatus()) && !"draft".equals(idea.getStatus())) {
            throw new BusinessException(ResultCode.IDEA_ALREADY_APPROVED);
        }

        // 更新状态
        idea.setStatus(approved ? "approved" : "rejected");
        ideaMapper.updateById(idea);

        log.info("Idea审批完成: ID={}, status={}", id, idea.getStatus());

        // 查询项目名称
        ProjectPO project = projectMapper.selectById(idea.getProjectId());
        String projectName = project != null ? project.getName() : "";

        return convertToResponse(idea, projectName);
    }

    @Override
    public List<IdeaResponse> getAllIdeas() {
        log.debug("查询所有Idea");

        List<IdeaPO> ideas = ideaMapper.selectList(null);
        return ideas.stream()
                .map(idea -> {
                    ProjectPO project = projectMapper.selectById(idea.getProjectId());
                    String projectName = project != null ? project.getName() : "";
                    return convertToResponse(idea, projectName);
                })
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public IdeaResponse updateIdea(Long id, CreateIdeaRequest request) {
        log.info("更新Idea: ID={}, title={}", id, request.getTitle());

        IdeaPO idea = ideaMapper.selectById(id);
        if (idea == null) {
            throw new BusinessException(ResultCode.IDEA_NOT_FOUND);
        }

        // 验证项目是否存在
        ProjectPO project = projectMapper.selectById(request.getProjectId());
        if (project == null) {
            throw new BusinessException(ResultCode.PROJECT_NOT_FOUND);
        }

        // 更新Idea实体
        BeanUtils.copyProperties(request, idea);
        ideaMapper.updateById(idea);

        log.info("Idea更新成功: ID={}, title={}", idea.getId(), idea.getTitle());

        return convertToResponse(idea, project.getName());
    }

    /**
     * 将PO转换为Response
     */
    private IdeaResponse convertToResponse(IdeaPO idea, String projectName) {
        return IdeaResponse.builder()
                .id(idea.getId())
                .projectId(idea.getProjectId())
                .projectName(projectName)
                .title(idea.getTitle())
                .description(idea.getDescription())
                .source(idea.getSource())
                .sourceFile(idea.getSourceFile())
                .status(idea.getStatus())
                .notes(idea.getNotes())
                .createdAt(idea.getCreatedAt())
                .updatedAt(idea.getUpdatedAt())
                .build();
    }
}
