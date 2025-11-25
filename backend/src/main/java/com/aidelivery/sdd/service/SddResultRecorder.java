package com.aidelivery.sdd.service;

import com.aidelivery.sdd.annotations.Ensures;
import com.aidelivery.sdd.annotations.Invariant;
import com.aidelivery.sdd.annotations.Requires;
import com.aidelivery.sdd.model.VerificationResult;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.lang.annotation.Annotation;
import java.lang.reflect.Method;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicLong;

/**
 * SDD验证结果记录器
 * 记录验证结果，用于统计和分析
 *
 * @author AI Delivery Team
 * @version 1.0.0
 */
@Slf4j
@Service
public class SddResultRecorder {

    @Value("${ai-delivery.sdd.save-violations:true}")
    private boolean saveViolations;

    // 统计信息
    private final AtomicLong totalVerifications = new AtomicLong(0);
    private final AtomicLong passedVerifications = new AtomicLong(0);
    private final AtomicLong failedVerifications = new AtomicLong(0);

    // 验证结果缓存（用于实时统计）
    private final ConcurrentHashMap<String, VerificationSummary> summaryCache = new ConcurrentHashMap<>();

    /**
     * 记录方法级别的验证结果
     */
    public void record(Method method, Annotation annotation, VerificationResult result) {
        totalVerifications.incrementAndGet();

        if (result.isPassed()) {
            passedVerifications.incrementAndGet();
        } else {
            failedVerifications.incrementAndGet();
        }

        // 生成唯一键
        String key = generateKey(method, annotation);

        // 更新摘要
        summaryCache.compute(key, (k, summary) -> {
            if (summary == null) {
                summary = new VerificationSummary();
                summary.setMethodName(method.getDeclaringClass().getSimpleName() + "." + method.getName());
                summary.setAnnotationType(annotation.annotationType().getSimpleName());
                summary.setCondition(getCondition(annotation));
            }
            summary.incrementTotal();
            if (result.isPassed()) {
                summary.incrementPassed();
            } else {
                summary.incrementFailed();
            }
            return summary;
        });

        // 如果启用保存且验证失败，记录详细信息
        if (saveViolations && !result.isPassed()) {
            logViolation(method, annotation, result);
        }

        log.debug("验证结果记录: {} - {}", key, result.isPassed() ? "通过" : "失败");
    }

    /**
     * 记录类级别的验证结果（不变量）
     */
    public void record(Class<?> clazz, Invariant invariant, VerificationResult result) {
        totalVerifications.incrementAndGet();

        if (result.isPassed()) {
            passedVerifications.incrementAndGet();
        } else {
            failedVerifications.incrementAndGet();
        }

        String key = clazz.getSimpleName() + "#" + invariant.value();

        summaryCache.compute(key, (k, summary) -> {
            if (summary == null) {
                summary = new VerificationSummary();
                summary.setMethodName(clazz.getSimpleName());
                summary.setAnnotationType("Invariant");
                summary.setCondition(invariant.value());
            }
            summary.incrementTotal();
            if (result.isPassed()) {
                summary.incrementPassed();
            } else {
                summary.incrementFailed();
            }
            return summary;
        });

        if (saveViolations && !result.isPassed()) {
            log.warn("不变量违反: {} - {} | 详细: {}",
                    clazz.getSimpleName(),
                    invariant.value(),
                    result.getDetailedError());
        }
    }

    /**
     * 记录违反详情
     */
    private void logViolation(Method method, Annotation annotation, VerificationResult result) {
        log.warn("SDD验证失败: {}.{} | 注解: {} | 条件: {} | 详细: {}",
                method.getDeclaringClass().getSimpleName(),
                method.getName(),
                annotation.annotationType().getSimpleName(),
                getCondition(annotation),
                result.getDetailedError());
    }

    /**
     * 生成唯一键
     */
    private String generateKey(Method method, Annotation annotation) {
        return method.getDeclaringClass().getSimpleName() + "." +
               method.getName() + "#" +
               annotation.annotationType().getSimpleName() + "#" +
               getCondition(annotation);
    }

    /**
     * 从注解中提取条件表达式
     */
    private String getCondition(Annotation annotation) {
        if (annotation instanceof Requires) {
            return ((Requires) annotation).value();
        } else if (annotation instanceof Ensures) {
            return ((Ensures) annotation).value();
        } else if (annotation instanceof Invariant) {
            return ((Invariant) annotation).value();
        }
        return "";
    }

    /**
     * 获取验证统计
     */
    public VerificationStatistics getStatistics() {
        return VerificationStatistics.builder()
                .totalVerifications(totalVerifications.get())
                .passedVerifications(passedVerifications.get())
                .failedVerifications(failedVerifications.get())
                .passRate(calculatePassRate())
                .summaries(summaryCache)
                .build();
    }

    /**
     * 计算通过率
     */
    private double calculatePassRate() {
        long total = totalVerifications.get();
        if (total == 0) {
            return 0.0;
        }
        return (double) passedVerifications.get() / total * 100.0;
    }

    /**
     * 重置统计
     */
    public void resetStatistics() {
        totalVerifications.set(0);
        passedVerifications.set(0);
        failedVerifications.set(0);
        summaryCache.clear();
        log.info("SDD验证统计已重置");
    }

    /**
     * 验证摘要内部类
     */
    @lombok.Data
    public static class VerificationSummary {
        private String methodName;
        private String annotationType;
        private String condition;
        private long totalCount = 0;
        private long passedCount = 0;
        private long failedCount = 0;

        public void incrementTotal() {
            totalCount++;
        }

        public void incrementPassed() {
            passedCount++;
        }

        public void incrementFailed() {
            failedCount++;
        }

        public double getPassRate() {
            return totalCount == 0 ? 0.0 : (double) passedCount / totalCount * 100.0;
        }
    }

    /**
     * 验证统计
     */
    @lombok.Data
    @lombok.Builder
    public static class VerificationStatistics {
        private long totalVerifications;
        private long passedVerifications;
        private long failedVerifications;
        private double passRate;
        private ConcurrentHashMap<String, VerificationSummary> summaries;
    }
}
