package com.aidelivery.sdd.annotations;

import java.lang.annotation.*;

/**
 * @Requires注解的容器,支持多个前置条件
 *
 * @author AI Delivery Team
 * @version 1.0.0
 */
@Target({ElementType.METHOD, ElementType.CONSTRUCTOR})
@Retention(RetentionPolicy.RUNTIME)
@Documented
public @interface RequiresContainer {
    Requires[] value();
}
