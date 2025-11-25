package com.aidelivery.service;

import com.aidelivery.dto.request.CreatePrdRequest;
import com.aidelivery.dto.request.GeneratePRDRequest;
import com.aidelivery.dto.request.UpdatePrdRequest;
import com.aidelivery.dto.response.PrdResponse;
import com.aidelivery.dto.response.PRDGenerationStatus;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;

import java.util.List;

/**
 * PRD服务接口
 *
 * @author AI Delivery Team
 * @version 1.0.0
 */
public interface PrdService {

    /**
     * 创建PRD
     *
     * @param request 创建请求
     * @return PRD响应
     */
    PrdResponse createPrd(CreatePrdRequest request);

    /**
     * 更新PRD
     *
     * @param id PRD ID
     * @param request 更新请求
     * @return PRD响应
     */
    PrdResponse updatePrd(Long id, UpdatePrdRequest request);

    /**
     * 删除PRD（逻辑删除）
     *
     * @param id PRD ID
     */
    void deletePrd(Long id);

    /**
     * 根据ID查询PRD
     *
     * @param id PRD ID
     * @return PRD响应
     */
    PrdResponse getPrdById(Long id);

    /**
     * 查询项目的所有PRD
     *
     * @param projectId 项目ID
     * @return PRD列表
     */
    List<PrdResponse> getPrdsByProjectId(Long projectId);

    /**
     * 查询项目的最新PRD
     *
     * @param projectId 项目ID
     * @return PRD响应
     */
    PrdResponse getLatestPrdByProjectId(Long projectId);

    /**
     * 根据状态查询PRD
     *
     * @param status 状态
     * @return PRD列表
     */
    List<PrdResponse> getPrdsByStatus(String status);

    /**
     * 分页查询PRD
     *
     * @param pageNum 页码
     * @param pageSize 每页大小
     * @return 分页结果
     */
    Page<PrdResponse> getPrdsPage(int pageNum, int pageSize);

    /**
     * 审批PRD
     *
     * @param id PRD ID
     * @param approved 是否批准
     * @param approvedBy 审批人ID
     * @param comments 审批意见
     * @return PRD响应
     */
    PrdResponse approvePrd(Long id, boolean approved, Long approvedBy, String comments);

    /**
     * 通过AI生成PRD
     *
     * @param request 生成请求
     * @return 生成状态
     */
    PRDGenerationStatus generatePrdWithAI(GeneratePRDRequest request);

    /**
     * 查询PRD生成状态
     *
     * @param taskId 任务ID
     * @return 生成状态
     */
    PRDGenerationStatus getGenerationStatus(String taskId);

    /**
     * 重新生成PRD
     *
     * @param prdId PRD ID
     * @param request 生成请求
     * @return 生成状态
     */
    PRDGenerationStatus regeneratePrd(Long prdId, GeneratePRDRequest request);

    /**
     * 精炼PRD（多轮对话）
     *
     * @param prdId PRD ID
     * @param refinement 精炼请求
     * @return 生成状态
     */
    PRDGenerationStatus refinePrd(Long prdId, String refinement);

    /**
     * 验证PRD结构和SDD规范
     *
     * @param prdId PRD ID
     * @return 验证结果
     */
    PRDGenerationStatus.SDDValidationResult validatePrdStructure(Long prdId);

    /**
     * 对PRD进行质量评分
     *
     * @param prdId PRD ID
     * @return 质量评分结果
     */
    PRDGenerationStatus.QualityScoreDetails scoreQuality(Long prdId);

    /**
     * 取消正在进行的PRD生成任务
     *
     * @param taskId 任务ID
     */
    void cancelGeneration(String taskId);
}
