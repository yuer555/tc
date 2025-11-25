package com.aidelivery.sdd.annotations;

import java.lang.annotation.*;

/**
 * SDD后置条件注解
 * 用于定义方法执行后必须满足的条件
 *
 * 示例:
 * <pre>
 * @Ensures("result != null")
 * @Ensures("balance == old(balance) - amount")
 * public Transaction withdraw(double amount) {
 *     // 实现代码
 * }
 * </pre>
 *
 * 特殊关键字:
 * - result: 方法返回值
 * - old(expr): 方法执行前的值
 *
 * @author AI Delivery Team
 * @version 1.0.0
 */
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
@Documented
@Repeatable(EnsuresContainer.class)
public @interface Ensures {

    /**
     * 后置条件表达式 (使用SpEL语法)
     * 支持:
     * - result: 返回值
     * - old(fieldName): 执行前的字段值
     * - #paramName: 参数值
     *
     * @return 后置条件表达式
     */
    String value();

    /**
     * 条件违反时的错误消息
     *
     * @return 错误消息
     */
    String message() default "Postcondition violated";

    /**
     * 是否启用验证
     *
     * @return 是否启用
     */
    boolean enabled() default true;

    /**
     * 严重级别
     *
     * @return 严重级别
     */
    Requires.Severity severity() default Requires.Severity.ERROR;
}
