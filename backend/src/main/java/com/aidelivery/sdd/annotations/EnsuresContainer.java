package com.aidelivery.sdd.annotations;

import java.lang.annotation.*;

/**
 * @Ensures注解的容器,支持多个后置条件
 *
 * @author AI Delivery Team
 * @version 1.0.0
 */
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
@Documented
public @interface EnsuresContainer {
    Ensures[] value();
}
