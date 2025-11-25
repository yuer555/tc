package com.aidelivery.sdd.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.lang.reflect.Method;
import java.util.Map;

/**
 * SDD验证上下文
 * 包含验证所需的所有信息
 *
 * @author AI Delivery Team
 * @version 1.0.0
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class VerificationContext {

    /**
     * 目标对象（this）
     */
    private Object target;

    /**
     * 被调用的方法
     */
    private Method method;

    /**
     * 方法参数
     */
    private Object[] arguments;

    /**
     * 方法返回值（用于后置条件验证）
     */
    private Object returnValue;

    /**
     * 方法执行前的状态（用于old()函数）
     * 字段名 -> 字段值
     */
    private Map<String, Object> oldState;

    /**
     * 验证类型
     */
    private VerificationType verificationType;

    /**
     * 额外的上下文信息
     */
    private Map<String, Object> metadata;

    /**
     * 验证类型枚举
     */
    public enum VerificationType {
        PRECONDITION,
        POSTCONDITION,
        INVARIANT
    }
}
