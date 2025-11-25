package com.aidelivery.service;

import com.aidelivery.dto.request.CreateTechDesignRequest;
import com.aidelivery.dto.request.UpdateTechDesignRequest;
import com.aidelivery.dto.response.TechDesignResponse;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;

import java.util.List;

/**
 * 技术方案服务接口
 *
 * @author AI Delivery Team
 * @version 1.0.0
 */
public interface TechDesignService {

    /**
     * 创建技术方案
     *
     * @param request 创建请求
     * @return 技术方案响应
     */
    TechDesignResponse createTechDesign(CreateTechDesignRequest request);

    /**
     * 更新技术方案
     *
     * @param id      技术方案ID
     * @param request 更新请求
     * @return 技术方案响应
     */
    TechDesignResponse updateTechDesign(Long id, UpdateTechDesignRequest request);

    /**
     * 删除技术方案
     *
     * @param id 技术方案ID
     */
    void deleteTechDesign(Long id);

    /**
     * 根据ID查询技术方案
     *
     * @param id 技术方案ID
     * @return 技术方案响应
     */
    TechDesignResponse getTechDesignById(Long id);

    /**
     * 根据PRD ID查询技术方案列表
     *
     * @param prdId PRD ID
     * @return 技术方案列表
     */
    List<TechDesignResponse> getTechDesignsByPrdId(Long prdId);

    /**
     * 根据项目ID查询技术方案列表
     *
     * @param projectId 项目ID
     * @return 技术方案列表
     */
    List<TechDesignResponse> getTechDesignsByProjectId(Long projectId);

    /**
     * 根据PRD ID查询最新的技术方案
     *
     * @param prdId PRD ID
     * @return 技术方案响应
     */
    TechDesignResponse getLatestTechDesignByPrdId(Long prdId);

    /**
     * 根据项目ID查询最新的技术方案
     *
     * @param projectId 项目ID
     * @return 技术方案响应
     */
    TechDesignResponse getLatestTechDesignByProjectId(Long projectId);

    /**
     * 根据状态查询技术方案列表
     *
     * @param status 状态
     * @return 技术方案列表
     */
    List<TechDesignResponse> getTechDesignsByStatus(String status);

    /**
     * 分页查询技术方案
     *
     * @param pageNum  页码
     * @param pageSize 每页大小
     * @return 分页结果
     */
    Page<TechDesignResponse> getTechDesignsPage(int pageNum, int pageSize);

    /**
     * 审批技术方案
     *
     * @param id         技术方案ID
     * @param approved   是否批准
     * @param approvedBy 审批人ID
     * @param comments   审批意见
     * @return 技术方案响应
     */
    TechDesignResponse approveTechDesign(Long id, boolean approved, Long approvedBy, String comments);
}
