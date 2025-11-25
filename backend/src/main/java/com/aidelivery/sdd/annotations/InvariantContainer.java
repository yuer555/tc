package com.aidelivery.sdd.annotations;

import java.lang.annotation.*;

/**
 * @Invariant注解的容器,支持多个不变量
 *
 * @author AI Delivery Team
 * @version 1.0.0
 */
@Target({ElementType.TYPE, ElementType.FIELD})
@Retention(RetentionPolicy.RUNTIME)
@Documented
public @interface InvariantContainer {
    Invariant[] value();
}
