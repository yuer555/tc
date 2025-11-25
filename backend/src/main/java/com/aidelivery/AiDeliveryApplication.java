package com.aidelivery;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.EnableAspectJAutoProxy;
import org.springframework.scheduling.annotation.EnableAsync;

/**
 * AI项目交付流程系统 - 主应用类
 *
 * @author AI Delivery Team
 * @version 1.0.0
 */
@SpringBootApplication
@EnableAspectJAutoProxy(exposeProxy = true)
@EnableAsync
public class AiDeliveryApplication {

    public static void main(String[] args) {
        SpringApplication.run(AiDeliveryApplication.class, args);
        System.out.println("""

            ==========================================
            AI Delivery System Started Successfully!
            ==========================================
            Swagger UI: http://localhost:8080/swagger-ui.html
            API Docs: http://localhost:8080/v3/api-docs
            ==========================================
            """);
    }
}
