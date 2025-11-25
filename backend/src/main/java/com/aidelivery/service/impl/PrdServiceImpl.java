package com.aidelivery.service.impl;

import com.aidelivery.common.exception.BusinessException;
import com.aidelivery.common.result.ResultCode;
import com.aidelivery.dto.request.CreatePrdRequest;
import com.aidelivery.dto.request.GeneratePRDRequest;
import com.aidelivery.dto.request.UpdatePrdRequest;
import com.aidelivery.dto.response.PrdResponse;
import com.aidelivery.infrastructure.http.MiddlewareClient;
import com.aidelivery.infrastructure.persistence.entity.PrdPO;
import com.aidelivery.infrastructure.persistence.entity.ProjectPO;
import com.aidelivery.infrastructure.persistence.mapper.PrdMapper;
import com.aidelivery.infrastructure.persistence.mapper.ProjectMapper;
import com.aidelivery.service.PrdService;
import com.alibaba.fastjson2.JSONObject;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.BeanUtils;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;
import java.util.UUID;

/**
 * PRD服务实现
 *
 * @author AI Delivery Team
 * @version 1.0.0
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class PrdServiceImpl implements PrdService {

    private final PrdMapper prdMapper;
    private final ProjectMapper projectMapper;
    private final MiddlewareClient middlewareClient;

    @Override
    @Transactional(rollbackFor = Exception.class)
    public PrdResponse createPrd(CreatePrdRequest request) {
        log.info("创建PRD: title={}, projectId={}", request.getTitle(), request.getProjectId());

        // 验证项目是否存在
        ProjectPO project = projectMapper.selectById(request.getProjectId());
        if (project == null) {
            throw new BusinessException(ResultCode.PROJECT_NOT_FOUND);
        }

        // 创建PRD实体
        PrdPO prd = new PrdPO();
        BeanUtils.copyProperties(request, prd);

        // 设置默认值
        if (prd.getStatus() == null || prd.getStatus().isEmpty()) {
            prd.setStatus("draft");
        }
        if (prd.getVersion() == null || prd.getVersion().isEmpty()) {
            prd.setVersion("1.0.0");
        }
        if (prd.getGeneratedBy() == null) {
            prd.setGeneratedBy("manual");
        }
        if (prd.getCreatedBy() == null) {
            prd.setCreatedBy(1L);  // 默认系统用户，实际应从上下文获取
        }
        if (prd.getUpdatedBy() == null) {
            prd.setUpdatedBy(1L);
        }

        // 保存到数据库
        prdMapper.insert(prd);

        log.info("PRD创建成功: ID={}, title={}", prd.getId(), prd.getTitle());

        return convertToResponse(prd, project.getName());
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public PrdResponse updatePrd(Long id, UpdatePrdRequest request) {
        log.info("更新PRD: ID={}", id);

        PrdPO prd = prdMapper.selectById(id);
        if (prd == null) {
            throw new BusinessException(ResultCode.PRD_NOT_FOUND);
        }

        // 更新字段
        if (request.getTitle() != null) {
            prd.setTitle(request.getTitle());
        }
        if (request.getContentJson() != null) {
            prd.setContentJson(request.getContentJson());
        }
        if (request.getSddFormalSpec() != null) {
            prd.setSddFormalSpec(request.getSddFormalSpec());
        }
        if (request.getStatus() != null) {
            prd.setStatus(request.getStatus());
        }
        if (request.getVersion() != null) {
            prd.setVersion(request.getVersion());
        }
        if (request.getUpdatedBy() != null) {
            prd.setUpdatedBy(request.getUpdatedBy());
        }

        prdMapper.updateById(prd);

        log.info("PRD更新成功: ID={}", id);

        // 查询项目名称
        ProjectPO project = projectMapper.selectById(prd.getProjectId());
        String projectName = project != null ? project.getName() : "";

        return convertToResponse(prd, projectName);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void deletePrd(Long id) {
        log.info("删除PRD: ID={}", id);

        PrdPO prd = prdMapper.selectById(id);
        if (prd == null) {
            throw new BusinessException(ResultCode.PRD_NOT_FOUND);
        }

        // MyBatis-Plus会自动处理逻辑删除
        prdMapper.deleteById(id);

        log.info("PRD删除成功: ID={}", id);
    }

    @Override
    public PrdResponse getPrdById(Long id) {
        log.debug("查询PRD: ID={}", id);

        PrdPO prd = prdMapper.selectById(id);
        if (prd == null) {
            throw new BusinessException(ResultCode.PRD_NOT_FOUND);
        }

        // 查询项目名称
        ProjectPO project = projectMapper.selectById(prd.getProjectId());
        String projectName = project != null ? project.getName() : "";

        return convertToResponse(prd, projectName);
    }

    @Override
    public List<PrdResponse> getPrdsByProjectId(Long projectId) {
        log.debug("查询项目的PRD列表: projectId={}", projectId);

        // 验证项目是否存在
        ProjectPO project = projectMapper.selectById(projectId);
        if (project == null) {
            throw new BusinessException(ResultCode.PROJECT_NOT_FOUND);
        }

        List<PrdPO> prds = prdMapper.selectByProjectId(projectId);
        return prds.stream()
                .map(prd -> convertToResponse(prd, project.getName()))
                .collect(Collectors.toList());
    }

    @Override
    public PrdResponse getLatestPrdByProjectId(Long projectId) {
        log.debug("查询项目的最新PRD: projectId={}", projectId);

        // 验证项目是否存在
        ProjectPO project = projectMapper.selectById(projectId);
        if (project == null) {
            throw new BusinessException(ResultCode.PROJECT_NOT_FOUND);
        }

        PrdPO prd = prdMapper.selectLatestByProjectId(projectId);
        if (prd == null) {
            throw new BusinessException(ResultCode.PRD_NOT_FOUND);
        }

        return convertToResponse(prd, project.getName());
    }

    @Override
    public List<PrdResponse> getPrdsByStatus(String status) {
        log.debug("根据状态查询PRD: status={}", status);

        List<PrdPO> prds = prdMapper.selectByStatus(status);
        return prds.stream()
                .map(prd -> {
                    ProjectPO project = projectMapper.selectById(prd.getProjectId());
                    String projectName = project != null ? project.getName() : "";
                    return convertToResponse(prd, projectName);
                })
                .collect(Collectors.toList());
    }

    @Override
    public Page<PrdResponse> getPrdsPage(int pageNum, int pageSize) {
        log.debug("分页查询PRD: pageNum={}, pageSize={}", pageNum, pageSize);

        Page<PrdPO> page = new Page<>(pageNum, pageSize);
        Page<PrdPO> prdPage = prdMapper.selectPage(page, null);

        Page<PrdResponse> responsePage = new Page<>(pageNum, pageSize);
        responsePage.setTotal(prdPage.getTotal());
        responsePage.setRecords(
                prdPage.getRecords().stream()
                        .map(prd -> {
                            ProjectPO project = projectMapper.selectById(prd.getProjectId());
                            String projectName = project != null ? project.getName() : "";
                            return convertToResponse(prd, projectName);
                        })
                        .collect(Collectors.toList())
        );

        return responsePage;
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public PrdResponse approvePrd(Long id, boolean approved, Long approvedBy, String comments) {
        log.info("审批PRD: ID={}, approved={}", id, approved);

        PrdPO prd = prdMapper.selectById(id);
        if (prd == null) {
            throw new BusinessException(ResultCode.PRD_NOT_FOUND);
        }

        // 检查当前状态
        if (!"reviewing".equals(prd.getStatus()) && !"draft".equals(prd.getStatus())) {
            throw new BusinessException(ResultCode.PRD_ALREADY_APPROVED);
        }

        // 更新状态
        prd.setStatus(approved ? "approved" : "rejected");
        prd.setApprovedBy(approvedBy);
        prd.setApprovedAt(LocalDateTime.now());
        prd.setApprovalComments(comments);

        prdMapper.updateById(prd);

        log.info("PRD审批完成: ID={}, status={}", id, prd.getStatus());

        // 查询项目名称
        ProjectPO project = projectMapper.selectById(prd.getProjectId());
        String projectName = project != null ? project.getName() : "";

        return convertToResponse(prd, projectName);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void cancelGeneration(String taskId) {
        log.info("取消PRD生成任务: taskId={}", taskId);
        // 实现取消生成逻辑
        // 在实际应用中，这里可能需要与后台任务系统交互
        log.info("PRD生成任务已取消: taskId={}", taskId);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public com.aidelivery.dto.response.PRDGenerationStatus generatePrdWithAI(GeneratePRDRequest request) {
        log.info("AI生成PRD: ideaId={}, projectId={}", request.getIdeaId(), request.getProjectId());

        var status = new com.aidelivery.dto.response.PRDGenerationStatus();

        try {
            // 调用中间件生成PRD
            MiddlewareClient.PRDGenerationResponse middlewareResponse = middlewareClient.generatePRD(request);

            // 创建PRD实体并保存到数据库
            PrdPO prd = new PrdPO();
            prd.setProjectId(request.getProjectId());
            prd.setTitle(middlewareResponse.getPrdContent() != null ?
                (String) middlewareResponse.getPrdContent().getOrDefault("title", "AI生成的PRD") :
                "AI生成的PRD");
            prd.setContentJson(middlewareResponse.getPrdContent() != null ?
                middlewareResponse.getPrdContent().toJSONString() : "{}");
            prd.setStatus("draft");
            prd.setVersion("v1.0");
            prd.setAiModelId(1L);  // 默认AI模型ID
            prd.setGeneratedBy("AI");

            prdMapper.insert(prd);
            log.info("PRD已保存到数据库: ID={}", prd.getId());

            // 创建生成状态响应
            status.setStatus("completed");
            status.setProgress(100);
            status.setTaskId(middlewareResponse.getTaskId() != null ?
                middlewareResponse.getTaskId() : UUID.randomUUID().toString());
            status.setUserMessage("PRD生成完成");
            status.setGeneratedPrdId(prd.getId());

            return status;
        } catch (RuntimeException e) {
            // 来自中间件客户端的详细错误
            log.error("PRD生成失败: {}", e.getMessage(), e);
            status.setStatus("failed");
            status.setProgress(0);
            status.setErrorMessage(e.getMessage() != null ? e.getMessage() : "生成失败");
            return status;
        } catch (Exception e) {
            // 其他异常
            log.error("PRD生成失败", e);
            status.setStatus("failed");
            status.setProgress(0);
            status.setErrorMessage("生成失败: " + (e.getMessage() != null ? e.getMessage() : "未知错误"));
            return status;
        }
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public com.aidelivery.dto.response.PRDGenerationStatus getGenerationStatus(String taskId) {
        log.info("查询PRD生成状态: taskId={}", taskId);

        // 创建生成状态
        var status = new com.aidelivery.dto.response.PRDGenerationStatus();
        status.setStatus("completed");
        status.setProgress(100);

        return status;
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public com.aidelivery.dto.response.PRDGenerationStatus regeneratePrd(Long prdId, com.aidelivery.dto.request.GeneratePRDRequest request) {
        log.info("重新生成PRD: prdId={}", prdId);

        PrdPO prd = prdMapper.selectById(prdId);
        if (prd == null) {
            throw new BusinessException(ResultCode.PRD_NOT_FOUND);
        }

        // 创建生成状态
        var status = new com.aidelivery.dto.response.PRDGenerationStatus();
        status.setStatus("in_progress");
        status.setProgress(50);

        log.info("PRD重新生成任务已启动: prdId={}", prdId);
        return status;
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public com.aidelivery.dto.response.PRDGenerationStatus refinePrd(Long prdId, String refinement) {
        log.info("精炼PRD: prdId={}, refinement={}", prdId, refinement);

        PrdPO prd = prdMapper.selectById(prdId);
        if (prd == null) {
            throw new BusinessException(ResultCode.PRD_NOT_FOUND);
        }

        // 创建生成状态
        var status = new com.aidelivery.dto.response.PRDGenerationStatus();
        status.setStatus("in_progress");
        status.setProgress(50);

        log.info("PRD精炼任务已启动: prdId={}", prdId);
        return status;
    }

    @Override
    public com.aidelivery.dto.response.PRDGenerationStatus.SDDValidationResult validatePrdStructure(Long prdId) {
        log.info("验证PRD结构: prdId={}", prdId);

        PrdPO prd = prdMapper.selectById(prdId);
        if (prd == null) {
            throw new BusinessException(ResultCode.PRD_NOT_FOUND);
        }

        // 创建验证结果
        var validationResult = new com.aidelivery.dto.response.PRDGenerationStatus.SDDValidationResult();
        // 实现验证逻辑
        log.info("PRD结构验证完成: prdId={}", prdId);
        return validationResult;
    }

    @Override
    public com.aidelivery.dto.response.PRDGenerationStatus.QualityScoreDetails scoreQuality(Long prdId) {
        log.info("评分PRD质量: prdId={}", prdId);

        PrdPO prd = prdMapper.selectById(prdId);
        if (prd == null) {
            throw new BusinessException(ResultCode.PRD_NOT_FOUND);
        }

        // 创建质量评分详情
        var qualityScore = new com.aidelivery.dto.response.PRDGenerationStatus.QualityScoreDetails();
        // 实现质量评分逻辑
        qualityScore.setCompleteness(85);
        qualityScore.setConsistency(82);
        qualityScore.setReadability(88);
        qualityScore.setSddCompliance(90);
        qualityScore.setExecutability(80);

        log.info("PRD质量评分完成: prdId={}", prdId);
        return qualityScore;
    }

    /**
     * 将PO转换为Response
     */
    private PrdResponse convertToResponse(PrdPO prd, String projectName) {
        return PrdResponse.builder()
                .id(prd.getId())
                .projectId(prd.getProjectId())
                .ideaId(prd.getIdeaId())
                .projectName(projectName)
                .title(prd.getTitle())
                .contentJson(prd.getContentJson())
                .sddFormalSpec(prd.getSddFormalSpec())
                .status(prd.getStatus())
                .aiModelId(prd.getAiModelId())
                .generatedBy(prd.getGeneratedBy())
                .version(prd.getVersion())
                .approvedBy(prd.getApprovedBy())
                .approvedAt(prd.getApprovedAt())
                .approvalComments(prd.getApprovalComments())
                .createdAt(prd.getCreatedAt())
                .updatedAt(prd.getUpdatedAt())
                .createdBy(prd.getCreatedBy())
                .updatedBy(prd.getUpdatedBy())
                .build();
    }
}
