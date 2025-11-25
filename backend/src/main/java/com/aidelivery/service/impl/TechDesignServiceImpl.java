package com.aidelivery.service.impl;

import com.aidelivery.common.exception.BusinessException;
import com.aidelivery.common.result.ResultCode;
import com.aidelivery.dto.request.CreateTechDesignRequest;
import com.aidelivery.dto.request.UpdateTechDesignRequest;
import com.aidelivery.dto.response.TechDesignResponse;
import com.aidelivery.infrastructure.persistence.entity.PrdPO;
import com.aidelivery.infrastructure.persistence.entity.ProjectPO;
import com.aidelivery.infrastructure.persistence.entity.TechDesignPO;
import com.aidelivery.infrastructure.persistence.mapper.PrdMapper;
import com.aidelivery.infrastructure.persistence.mapper.ProjectMapper;
import com.aidelivery.infrastructure.persistence.mapper.TechDesignMapper;
import com.aidelivery.service.TechDesignService;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.BeanUtils;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

/**
 * 技术方案服务实现
 *
 * @author AI Delivery Team
 * @version 1.0.0
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class TechDesignServiceImpl implements TechDesignService {

    private final TechDesignMapper techDesignMapper;
    private final PrdMapper prdMapper;
    private final ProjectMapper projectMapper;

    @Override
    @Transactional(rollbackFor = Exception.class)
    public TechDesignResponse createTechDesign(CreateTechDesignRequest request) {
        log.info("创建技术方案: title={}, prdId={}, projectId={}",
                request.getTitle(), request.getPrdId(), request.getProjectId());

        // 验证PRD是否存在
        PrdPO prd = prdMapper.selectById(request.getPrdId());
        if (prd == null) {
            throw new BusinessException(ResultCode.PRD_NOT_FOUND);
        }

        // 验证项目是否存在
        ProjectPO project = projectMapper.selectById(request.getProjectId());
        if (project == null) {
            throw new BusinessException(ResultCode.PROJECT_NOT_FOUND);
        }

        // 创建技术方案实体
        TechDesignPO techDesign = new TechDesignPO();
        BeanUtils.copyProperties(request, techDesign);
        techDesign.setStatus("draft"); // 初始状态为草稿

        // 保存到数据库
        techDesignMapper.insert(techDesign);

        log.info("技术方案创建成功: ID={}, title={}", techDesign.getId(), techDesign.getTitle());

        return convertToResponse(techDesign, prd.getTitle(), project.getName());
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public TechDesignResponse updateTechDesign(Long id, UpdateTechDesignRequest request) {
        log.info("更新技术方案: ID={}", id);

        TechDesignPO techDesign = techDesignMapper.selectById(id);
        if (techDesign == null) {
            throw new BusinessException(ResultCode.TECH_DESIGN_NOT_FOUND);
        }

        // 更新字段
        if (request.getTitle() != null) {
            techDesign.setTitle(request.getTitle());
        }
        if (request.getContentJson() != null) {
            techDesign.setContentJson(request.getContentJson());
        }
        if (request.getArchitectureDesign() != null) {
            techDesign.setArchitectureDesign(request.getArchitectureDesign());
        }
        if (request.getTechStack() != null) {
            techDesign.setTechStack(request.getTechStack());
        }
        if (request.getApiDesign() != null) {
            techDesign.setApiDesign(request.getApiDesign());
        }
        if (request.getDatabaseDesign() != null) {
            techDesign.setDatabaseDesign(request.getDatabaseDesign());
        }
        if (request.getSddFormalSpec() != null) {
            techDesign.setSddFormalSpec(request.getSddFormalSpec());
        }
        if (request.getStatus() != null) {
            techDesign.setStatus(request.getStatus());
        }
        if (request.getVersion() != null) {
            techDesign.setVersion(request.getVersion());
        }
        if (request.getUpdatedBy() != null) {
            techDesign.setUpdatedBy(request.getUpdatedBy());
        }

        techDesignMapper.updateById(techDesign);

        log.info("技术方案更新成功: ID={}", id);

        // 查询关联信息
        PrdPO prd = prdMapper.selectById(techDesign.getPrdId());
        ProjectPO project = projectMapper.selectById(techDesign.getProjectId());
        String prdTitle = prd != null ? prd.getTitle() : "";
        String projectName = project != null ? project.getName() : "";

        return convertToResponse(techDesign, prdTitle, projectName);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void deleteTechDesign(Long id) {
        log.info("删除技术方案: ID={}", id);

        TechDesignPO techDesign = techDesignMapper.selectById(id);
        if (techDesign == null) {
            throw new BusinessException(ResultCode.TECH_DESIGN_NOT_FOUND);
        }

        // MyBatis-Plus会自动处理逻辑删除
        techDesignMapper.deleteById(id);

        log.info("技术方案删除成功: ID={}", id);
    }

    @Override
    public TechDesignResponse getTechDesignById(Long id) {
        log.debug("查询技术方案: ID={}", id);

        TechDesignPO techDesign = techDesignMapper.selectById(id);
        if (techDesign == null) {
            throw new BusinessException(ResultCode.TECH_DESIGN_NOT_FOUND);
        }

        // 查询关联信息
        PrdPO prd = prdMapper.selectById(techDesign.getPrdId());
        ProjectPO project = projectMapper.selectById(techDesign.getProjectId());
        String prdTitle = prd != null ? prd.getTitle() : "";
        String projectName = project != null ? project.getName() : "";

        return convertToResponse(techDesign, prdTitle, projectName);
    }

    @Override
    public List<TechDesignResponse> getTechDesignsByPrdId(Long prdId) {
        log.debug("查询PRD的技术方案列表: prdId={}", prdId);

        // 验证PRD是否存在
        PrdPO prd = prdMapper.selectById(prdId);
        if (prd == null) {
            throw new BusinessException(ResultCode.PRD_NOT_FOUND);
        }

        // 获取项目信息
        ProjectPO project = projectMapper.selectById(prd.getProjectId());
        String projectName = project != null ? project.getName() : "";

        List<TechDesignPO> techDesigns = techDesignMapper.selectByPrdId(prdId);
        return techDesigns.stream()
                .map(td -> convertToResponse(td, prd.getTitle(), projectName))
                .collect(Collectors.toList());
    }

    @Override
    public List<TechDesignResponse> getTechDesignsByProjectId(Long projectId) {
        log.debug("查询项目的技术方案列表: projectId={}", projectId);

        // 验证项目是否存在
        ProjectPO project = projectMapper.selectById(projectId);
        if (project == null) {
            throw new BusinessException(ResultCode.PROJECT_NOT_FOUND);
        }

        List<TechDesignPO> techDesigns = techDesignMapper.selectByProjectId(projectId);
        return techDesigns.stream()
                .map(td -> {
                    PrdPO prd = prdMapper.selectById(td.getPrdId());
                    String prdTitle = prd != null ? prd.getTitle() : "";
                    return convertToResponse(td, prdTitle, project.getName());
                })
                .collect(Collectors.toList());
    }

    @Override
    public TechDesignResponse getLatestTechDesignByPrdId(Long prdId) {
        log.debug("查询PRD的最新技术方案: prdId={}", prdId);

        // 验证PRD是否存在
        PrdPO prd = prdMapper.selectById(prdId);
        if (prd == null) {
            throw new BusinessException(ResultCode.PRD_NOT_FOUND);
        }

        TechDesignPO techDesign = techDesignMapper.selectLatestByPrdId(prdId);
        if (techDesign == null) {
            throw new BusinessException(ResultCode.TECH_DESIGN_NOT_FOUND);
        }

        // 获取项目信息
        ProjectPO project = projectMapper.selectById(prd.getProjectId());
        String projectName = project != null ? project.getName() : "";

        return convertToResponse(techDesign, prd.getTitle(), projectName);
    }

    @Override
    public TechDesignResponse getLatestTechDesignByProjectId(Long projectId) {
        log.debug("查询项目的最新技术方案: projectId={}", projectId);

        // 验证项目是否存在
        ProjectPO project = projectMapper.selectById(projectId);
        if (project == null) {
            throw new BusinessException(ResultCode.PROJECT_NOT_FOUND);
        }

        TechDesignPO techDesign = techDesignMapper.selectLatestByProjectId(projectId);
        if (techDesign == null) {
            throw new BusinessException(ResultCode.TECH_DESIGN_NOT_FOUND);
        }

        // 获取PRD信息
        PrdPO prd = prdMapper.selectById(techDesign.getPrdId());
        String prdTitle = prd != null ? prd.getTitle() : "";

        return convertToResponse(techDesign, prdTitle, project.getName());
    }

    @Override
    public List<TechDesignResponse> getTechDesignsByStatus(String status) {
        log.debug("根据状态查询技术方案: status={}", status);

        List<TechDesignPO> techDesigns = techDesignMapper.selectByStatus(status);
        return techDesigns.stream()
                .map(td -> {
                    PrdPO prd = prdMapper.selectById(td.getPrdId());
                    ProjectPO project = projectMapper.selectById(td.getProjectId());
                    String prdTitle = prd != null ? prd.getTitle() : "";
                    String projectName = project != null ? project.getName() : "";
                    return convertToResponse(td, prdTitle, projectName);
                })
                .collect(Collectors.toList());
    }

    @Override
    public Page<TechDesignResponse> getTechDesignsPage(int pageNum, int pageSize) {
        log.debug("分页查询技术方案: pageNum={}, pageSize={}", pageNum, pageSize);

        Page<TechDesignPO> page = new Page<>(pageNum, pageSize);
        Page<TechDesignPO> techDesignPage = techDesignMapper.selectPage(page, null);

        Page<TechDesignResponse> responsePage = new Page<>(pageNum, pageSize);
        responsePage.setTotal(techDesignPage.getTotal());
        responsePage.setRecords(
                techDesignPage.getRecords().stream()
                        .map(td -> {
                            PrdPO prd = prdMapper.selectById(td.getPrdId());
                            ProjectPO project = projectMapper.selectById(td.getProjectId());
                            String prdTitle = prd != null ? prd.getTitle() : "";
                            String projectName = project != null ? project.getName() : "";
                            return convertToResponse(td, prdTitle, projectName);
                        })
                        .collect(Collectors.toList())
        );

        return responsePage;
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public TechDesignResponse approveTechDesign(Long id, boolean approved, Long approvedBy, String comments) {
        log.info("审批技术方案: ID={}, approved={}", id, approved);

        TechDesignPO techDesign = techDesignMapper.selectById(id);
        if (techDesign == null) {
            throw new BusinessException(ResultCode.TECH_DESIGN_NOT_FOUND);
        }

        // 检查当前状态
        if (!"reviewing".equals(techDesign.getStatus()) && !"draft".equals(techDesign.getStatus())) {
            throw new BusinessException(ResultCode.TECH_DESIGN_ALREADY_APPROVED);
        }

        // 更新状态
        techDesign.setStatus(approved ? "approved" : "rejected");
        techDesign.setApprovedBy(approvedBy);
        techDesign.setApprovedAt(LocalDateTime.now());
        techDesign.setApprovalComments(comments);

        techDesignMapper.updateById(techDesign);

        log.info("技术方案审批完成: ID={}, status={}", id, techDesign.getStatus());

        // 查询关联信息
        PrdPO prd = prdMapper.selectById(techDesign.getPrdId());
        ProjectPO project = projectMapper.selectById(techDesign.getProjectId());
        String prdTitle = prd != null ? prd.getTitle() : "";
        String projectName = project != null ? project.getName() : "";

        return convertToResponse(techDesign, prdTitle, projectName);
    }

    /**
     * 将PO转换为Response
     */
    private TechDesignResponse convertToResponse(TechDesignPO techDesign, String prdTitle, String projectName) {
        return TechDesignResponse.builder()
                .id(techDesign.getId())
                .prdId(techDesign.getPrdId())
                .prdTitle(prdTitle)
                .projectId(techDesign.getProjectId())
                .projectName(projectName)
                .title(techDesign.getTitle())
                .contentJson(techDesign.getContentJson())
                .architectureDesign(techDesign.getArchitectureDesign())
                .techStack(techDesign.getTechStack())
                .apiDesign(techDesign.getApiDesign())
                .databaseDesign(techDesign.getDatabaseDesign())
                .sddFormalSpec(techDesign.getSddFormalSpec())
                .status(techDesign.getStatus())
                .aiModelId(techDesign.getAiModelId())
                .generatedBy(techDesign.getGeneratedBy())
                .version(techDesign.getVersion())
                .approvedBy(techDesign.getApprovedBy())
                .approvedAt(techDesign.getApprovedAt())
                .approvalComments(techDesign.getApprovalComments())
                .createdAt(techDesign.getCreatedAt())
                .updatedAt(techDesign.getUpdatedAt())
                .createdBy(techDesign.getCreatedBy())
                .updatedBy(techDesign.getUpdatedBy())
                .build();
    }
}
