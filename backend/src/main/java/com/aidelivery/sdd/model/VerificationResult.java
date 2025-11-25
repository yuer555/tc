package com.aidelivery.sdd.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * SDD验证结果
 *
 * @author AI Delivery Team
 * @version 1.0.0
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class VerificationResult {

    /**
     * 是否验证通过
     */
    private boolean passed;

    /**
     * 原始条件表达式
     */
    private String condition;

    /**
     * 处理后的条件表达式（替换old()等）
     */
    private String processedCondition;

    /**
     * 计算结果
     */
    private Object evaluatedValue;

    /**
     * 错误消息（如果验证失败）
     */
    private String errorMessage;

    /**
     * 异常信息（如果有）
     */
    private Exception exception;

    /**
     * 验证耗时（毫秒）
     */
    private Long durationMs;

    /**
     * 获取详细错误信息
     */
    public String getDetailedError() {
        StringBuilder sb = new StringBuilder();

        if (errorMessage != null) {
            sb.append(errorMessage);
        }

        if (exception != null) {
            sb.append("\nException: ").append(exception.getClass().getSimpleName());
            sb.append(": ").append(exception.getMessage());
        }

        if (processedCondition != null && !processedCondition.equals(condition)) {
            sb.append("\nProcessed condition: ").append(processedCondition);
        }

        return sb.toString();
    }
}
