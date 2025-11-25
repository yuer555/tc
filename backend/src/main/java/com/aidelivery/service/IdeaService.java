package com.aidelivery.service;

import com.aidelivery.dto.request.CreateIdeaRequest;
import com.aidelivery.dto.response.IdeaResponse;

import java.util.List;

/**
 * Idea服务接口
 *
 * @author AI Delivery Team
 * @version 1.0.0
 */
public interface IdeaService {

    /**
     * 创建Idea
     *
     * @param request 创建请求
     * @return Idea响应
     */
    IdeaResponse createIdea(CreateIdeaRequest request);

    /**
     * 删除Idea（逻辑删除）
     *
     * @param id Idea ID
     */
    void deleteIdea(Long id);

    /**
     * 根据ID查询Idea
     *
     * @param id Idea ID
     * @return Idea响应
     */
    IdeaResponse getIdeaById(Long id);

    /**
     * 查询项目下的所有Idea
     *
     * @param projectId 项目ID
     * @return Idea列表
     */
    List<IdeaResponse> getIdeasByProjectId(Long projectId);

    /**
     * 根据状态查询Idea
     *
     * @param status 状态
     * @return Idea列表
     */
    List<IdeaResponse> getIdeasByStatus(String status);

    /**
     * 审批Idea
     *
     * @param id Idea ID
     * @param approved 是否通过
     * @return Idea响应
     */
    IdeaResponse approveIdea(Long id, boolean approved);

    /**
     * 查询所有Idea
     *
     * @return Idea列表
     */
    List<IdeaResponse> getAllIdeas();

    /**
     * 更新Idea
     *
     * @param id Idea ID
     * @param request 更新请求
     * @return Idea响应
     */
    IdeaResponse updateIdea(Long id, CreateIdeaRequest request);
}
