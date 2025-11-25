package com.aidelivery.infrastructure.http;

import com.alibaba.fastjson2.JSONObject;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestTemplate;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;

import java.util.HashMap;
import java.util.Map;

/**
 * 中间件HTTP客户端 - 用于调用Node.js中间层AI生成服务
 *
 * @author AI Delivery Team
 * @version 1.0.0
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class MiddlewareClient {

    private final RestTemplate restTemplate;

    @Value("${ai-delivery.nodejs-service.base-url:http://localhost:3000}")
    private String middlewareUrl;

    /**
     * 调用中间件生成PRD
     */
    public PRDGenerationResponse generatePRD(com.aidelivery.dto.request.GeneratePRDRequest request) {
        String url = middlewareUrl + "/api/ai/prd/generate";
        log.info("调用中间件生成PRD: {} (ideaId={}, projectId={})",
                 url, request.getIdeaId(), request.getProjectId());

        try {
            Map<String, Object> payload = new HashMap<>();
            payload.put("ideaId", request.getIdeaId());
            payload.put("projectId", request.getProjectId());
            payload.put("modelType", request.getModelType() != null ? request.getModelType() : "claude-sonnet-4-5");
            payload.put("detailLevel", request.getDetailLevel() != null ? request.getDetailLevel() : 7);
            payload.put("sddLevel", request.getSddLevel() != null ? request.getSddLevel() : "strict");
            payload.put("language", request.getLanguage() != null ? request.getLanguage() : "zh");

            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);

            HttpEntity<Map<String, Object>> entity = new HttpEntity<>(payload, headers);

            log.debug("发送请求到中间层: {}", payload);
            PRDGenerationResponse response = restTemplate.postForObject(url, entity, PRDGenerationResponse.class);

            if (response == null) {
                throw new RuntimeException("中间层返回空响应");
            }

            log.info("PRD生成成功: taskId={}, cost={}", response.getTaskId(), response.getCost());
            return response;
        } catch (org.springframework.web.client.ResourceAccessException e) {
            log.error("无法连接到中间层服务: {} ({})", url, e.getMessage());
            throw new RuntimeException("无法连接到中间层服务，请确保中间层运行在 " + middlewareUrl, e);
        } catch (org.springframework.web.client.HttpClientErrorException e) {
            log.error("中间层返回客户端错误: {} - {}", e.getStatusCode(), e.getResponseBodyAsString());
            throw new RuntimeException("中间层服务错误: " + e.getResponseBodyAsString(), e);
        } catch (org.springframework.web.client.HttpServerErrorException e) {
            log.error("中间层返回服务器错误: {} - {}", e.getStatusCode(), e.getResponseBodyAsString());
            throw new RuntimeException("中间层服务器错误: " + e.getResponseBodyAsString(), e);
        } catch (Exception e) {
            log.error("调用中间层生成PRD时发生异常", e);
            throw new RuntimeException("调用中间层失败: " + e.getMessage(), e);
        }
    }

    /**
     * PRD生成响应
     */
    public static class PRDGenerationResponse {
        private String taskId;
        private JSONObject prdContent;
        private JSONObject tokensUsed;
        private Long generationTime;
        private Double cost;
        private String model;

        public String getTaskId() { return taskId; }
        public void setTaskId(String taskId) { this.taskId = taskId; }
        public JSONObject getPrdContent() { return prdContent; }
        public void setPrdContent(JSONObject prdContent) { this.prdContent = prdContent; }
        public JSONObject getTokensUsed() { return tokensUsed; }
        public void setTokensUsed(JSONObject tokensUsed) { this.tokensUsed = tokensUsed; }
        public Long getGenerationTime() { return generationTime; }
        public void setGenerationTime(Long generationTime) { this.generationTime = generationTime; }
        public Double getCost() { return cost; }
        public void setCost(Double cost) { this.cost = cost; }
        public String getModel() { return model; }
        public void setModel(String model) { this.model = model; }
    }
}
