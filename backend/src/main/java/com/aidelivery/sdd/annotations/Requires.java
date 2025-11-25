package com.aidelivery.sdd.annotations;

import java.lang.annotation.*;

/**
 * SDD前置条件注解
 * 用于定义方法执行前必须满足的条件
 *
 * 示例:
 * <pre>
 * @Requires("amount > 0")
 * @Requires("balance >= amount")
 * public boolean withdraw(double amount) {
 *     // 实现代码
 * }
 * </pre>
 *
 * @author AI Delivery Team
 * @version 1.0.0
 */
@Target({ElementType.METHOD, ElementType.CONSTRUCTOR})
@Retention(RetentionPolicy.RUNTIME)
@Documented
@Repeatable(RequiresContainer.class)
public @interface Requires {

    /**
     * 前置条件表达式 (使用SpEL语法)
     * 支持的表达式:
     * - 参数引用: #paramName
     * - 逻辑运算: && || !
     * - 比较运算: > < >= <= == !=
     * - 方法调用: object.method()
     *
     * @return 前置条件表达式
     */
    String value();

    /**
     * 条件违反时的错误消息
     *
     * @return 错误消息
     */
    String message() default "Precondition violated";

    /**
     * 是否启用验证 (可用于临时禁用某个条件)
     *
     * @return 是否启用
     */
    boolean enabled() default true;

    /**
     * 严重级别
     *
     * @return 严重级别
     */
    Severity severity() default Severity.ERROR;

    /**
     * 严重级别枚举
     */
    enum Severity {
        WARNING,  // 警告级别,记录但不抛异常
        ERROR,    // 错误级别,抛出异常
        CRITICAL  // 严重错误,抛出异常并记录
    }
}
