package com.aidelivery.sdd.annotations;

import java.lang.annotation.*;

/**
 * SDD形式化规范标记注解
 * 用于标记包含SDD规范的类或方法
 *
 * 示例:
 * <pre>
 * @FormalSpec(
 *     description = "银行账户管理",
 *     version = "1.0",
 *     author = "AI Delivery System"
 * )
 * @Invariant("balance >= 0")
 * public class BankAccount {
 *     // 实现代码
 * }
 * </pre>
 *
 * @author AI Delivery Team
 * @version 1.0.0
 */
@Target({ElementType.TYPE, ElementType.METHOD})
@Retention(RetentionPolicy.RUNTIME)
@Documented
public @interface FormalSpec {

    /**
     * 规范描述
     *
     * @return 描述
     */
    String description() default "";

    /**
     * 规范版本
     *
     * @return 版本号
     */
    String version() default "1.0";

    /**
     * 作者
     *
     * @return 作者
     */
    String author() default "";

    /**
     * 参考文档
     *
     * @return 文档链接或引用
     */
    String reference() default "";

    /**
     * 是否为关键规范(影响系统核心功能)
     *
     * @return 是否关键
     */
    boolean critical() default false;
}
