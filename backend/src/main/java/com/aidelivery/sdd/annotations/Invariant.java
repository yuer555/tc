package com.aidelivery.sdd.annotations;

import java.lang.annotation.*;

/**
 * SDD不变量注解
 * 用于定义类或字段必须始终满足的条件
 *
 * 类级别示例:
 * <pre>
 * @Invariant("balance >= 0")
 * @Invariant("status != null")
 * public class BankAccount {
 *     private double balance;
 *     private AccountStatus status;
 * }
 * </pre>
 *
 * 字段级别示例:
 * <pre>
 * @Invariant("this >= 0")
 * private double balance;
 * </pre>
 *
 * @author AI Delivery Team
 * @version 1.0.0
 */
@Target({ElementType.TYPE, ElementType.FIELD})
@Retention(RetentionPolicy.RUNTIME)
@Documented
@Repeatable(InvariantContainer.class)
public @interface Invariant {

    /**
     * 不变量表达式 (使用SpEL语法)
     * 类级别: 可访问所有字段
     * 字段级别: this表示字段本身
     *
     * @return 不变量表达式
     */
    String value();

    /**
     * 不变量描述
     *
     * @return 描述信息
     */
    String description() default "";

    /**
     * 条件违反时的错误消息
     *
     * @return 错误消息
     */
    String message() default "Invariant violated";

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

    /**
     * 检查时机
     *
     * @return 检查时机
     */
    CheckTiming timing() default CheckTiming.AFTER_PUBLIC_METHOD;

    /**
     * 检查时机枚举
     */
    enum CheckTiming {
        AFTER_CONSTRUCTION,      // 构造后检查
        AFTER_PUBLIC_METHOD,     // 每个public方法后检查
        BEFORE_AND_AFTER_METHOD, // 方法前后都检查
        MANUAL                   // 手动检查
    }
}
