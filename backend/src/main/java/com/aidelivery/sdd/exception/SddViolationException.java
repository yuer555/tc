package com.aidelivery.sdd.exception;

import lombok.Getter;

/**
 * SDD验证违反异常基类
 *
 * @author AI Delivery Team
 * @version 1.0.0
 */
@Getter
public abstract class SddViolationException extends RuntimeException {

    private static final long serialVersionUID = 1L;

    /**
     * 违反的条件表达式
     */
    protected String condition;

    /**
     * 期望值
     */
    protected Object expectedValue;

    /**
     * 实际值
     */
    protected Object actualValue;

    /**
     * 实际参数值（用于前置条件）
     */
    protected Object[] actualValues;

    /**
     * 违反时的堆栈跟踪
     */
    protected String stackTraceString;

    public SddViolationException(String message) {
        super(message);
        this.stackTraceString = getStackTraceAsString();
    }

    public SddViolationException(String message, Throwable cause) {
        super(message, cause);
        this.stackTraceString = getStackTraceAsString();
    }

    /**
     * 获取堆栈跟踪字符串
     */
    private String getStackTraceAsString() {
        StringBuilder sb = new StringBuilder();
        for (StackTraceElement element : getStackTrace()) {
            sb.append("\tat ").append(element.toString()).append("\n");
        }
        return sb.toString();
    }
}
