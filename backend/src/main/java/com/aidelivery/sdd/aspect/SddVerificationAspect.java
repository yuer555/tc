package com.aidelivery.sdd.aspect;

import com.aidelivery.sdd.annotations.Ensures;
import com.aidelivery.sdd.annotations.Invariant;
import com.aidelivery.sdd.annotations.Requires;
import com.aidelivery.sdd.engine.SddVerificationEngine;
import com.aidelivery.sdd.exception.InvariantViolationException;
import com.aidelivery.sdd.exception.PostconditionViolationException;
import com.aidelivery.sdd.exception.PreconditionViolationException;
import com.aidelivery.sdd.model.VerificationContext;
import com.aidelivery.sdd.model.VerificationResult;
import com.aidelivery.sdd.service.SddResultRecorder;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.aspectj.lang.JoinPoint;
import org.aspectj.lang.annotation.*;
import org.aspectj.lang.reflect.MethodSignature;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.lang.reflect.Method;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * SDD验证切面
 * 使用AspectJ拦截带有SDD注解的方法，执行前置/后置条件和不变量验证
 *
 * @author AI Delivery Team
 * @version 1.0.0
 */
@Slf4j
@Aspect
@Component
@RequiredArgsConstructor
public class SddVerificationAspect {

    private final SddVerificationEngine verificationEngine;
    private final SddResultRecorder resultRecorder;

    @Value("${ai-delivery.sdd.verification-enabled:true}")
    private boolean verificationEnabled;

    @Value("${ai-delivery.sdd.runtime-check:true}")
    private boolean runtimeCheck;

    // 存储方法执行前的状态，用于后置条件验证
    private final ThreadLocal<Map<String, Object>> oldStateHolder = ThreadLocal.withInitial(ConcurrentHashMap::new);

    /**
     * 前置条件验证 - 在方法执行前
     */
    @Before("@annotation(requires)")
    public void verifyPrecondition(JoinPoint joinPoint, Requires requires) {
        if (!shouldVerify(requires.enabled())) {
            return;
        }

        try {
            Method method = getMethod(joinPoint);
            Object target = joinPoint.getTarget();
            Object[] args = joinPoint.getArgs();

            // 构建验证上下文
            VerificationContext context = VerificationContext.builder()
                    .target(target)
                    .method(method)
                    .arguments(args)
                    .verificationType(VerificationContext.VerificationType.PRECONDITION)
                    .build();

            // 执行验证
            long startTime = System.currentTimeMillis();
            VerificationResult result = verificationEngine.verifyPrecondition(requires.value(), context);
            result.setDurationMs(System.currentTimeMillis() - startTime);

            // 记录验证结果
            resultRecorder.record(method, requires, result);

            // 如果验证失败，根据严重级别处理
            if (!result.isPassed()) {
                handlePreconditionViolation(requires, result, method);
            }

        } catch (Exception e) {
            log.error("前置条件验证异常", e);
            throw new PreconditionViolationException("前置条件验证异常: " + e.getMessage());
        }
    }

    /**
     * 在方法执行前捕获状态（用于后置条件的old()函数）
     */
    @Before("@annotation(ensures)")
    public void captureOldState(JoinPoint joinPoint, Ensures ensures) {
        if (!shouldVerify(ensures.enabled())) {
            return;
        }

        try {
            Object target = joinPoint.getTarget();
            if (target != null) {
                // 捕获当前状态
                Map<String, Object> oldState = verificationEngine.captureState(target);
                oldStateHolder.get().putAll(oldState);
                log.debug("已捕获对象状态，字段数: {}", oldState.size());
            }
        } catch (Exception e) {
            log.error("捕获old状态失败", e);
        }
    }

    /**
     * 后置条件验证 - 在方法正常返回后
     */
    @AfterReturning(pointcut = "@annotation(ensures)", returning = "returnValue")
    public void verifyPostcondition(JoinPoint joinPoint, Ensures ensures, Object returnValue) {
        if (!shouldVerify(ensures.enabled())) {
            return;
        }

        try {
            Method method = getMethod(joinPoint);
            Object target = joinPoint.getTarget();

            // 获取之前保存的old状态
            Map<String, Object> oldState = oldStateHolder.get();

            // 构建验证上下文
            VerificationContext context = VerificationContext.builder()
                    .target(target)
                    .method(method)
                    .returnValue(returnValue)
                    .oldState(oldState)
                    .verificationType(VerificationContext.VerificationType.POSTCONDITION)
                    .build();

            // 执行验证
            long startTime = System.currentTimeMillis();
            VerificationResult result = verificationEngine.verifyPostcondition(ensures.value(), context);
            result.setDurationMs(System.currentTimeMillis() - startTime);

            // 记录验证结果
            resultRecorder.record(method, ensures, result);

            // 如果验证失败，根据严重级别处理
            if (!result.isPassed()) {
                handlePostconditionViolation(ensures, result, method);
            }

        } catch (Exception e) {
            log.error("后置条件验证异常", e);
            throw new PostconditionViolationException("后置条件验证异常: " + e.getMessage());
        } finally {
            // 清理ThreadLocal
            oldStateHolder.remove();
        }
    }

    /**
     * 不变量验证 - 在public方法执行后
     */
    @AfterReturning("execution(public * com.aidelivery..*(..)) && @within(invariant)")
    public void verifyInvariant(JoinPoint joinPoint, Invariant invariant) {
        if (!shouldVerify(invariant.enabled())) {
            return;
        }

        // 只在配置的时机检查
        if (invariant.timing() != Invariant.CheckTiming.AFTER_PUBLIC_METHOD &&
            invariant.timing() != Invariant.CheckTiming.BEFORE_AND_AFTER_METHOD) {
            return;
        }

        try {
            Object target = joinPoint.getTarget();
            Method method = getMethod(joinPoint);
            Class<?> targetClass = target.getClass();

            // 获取类级别的所有不变量
            Invariant[] invariants = targetClass.getAnnotationsByType(Invariant.class);

            for (Invariant inv : invariants) {
                if (!inv.enabled()) {
                    continue;
                }

                // 构建验证上下文
                VerificationContext context = VerificationContext.builder()
                        .target(target)
                        .method(method)
                        .verificationType(VerificationContext.VerificationType.INVARIANT)
                        .build();

                // 执行验证
                long startTime = System.currentTimeMillis();
                VerificationResult result = verificationEngine.verifyInvariant(inv.value(), context);
                result.setDurationMs(System.currentTimeMillis() - startTime);

                // 记录验证结果
                resultRecorder.record(targetClass, inv, result);

                // 如果验证失败，根据严重级别处理
                if (!result.isPassed()) {
                    handleInvariantViolation(inv, result, targetClass);
                }
            }

        } catch (Exception e) {
            log.error("不变量验证异常", e);
            throw new InvariantViolationException("不变量验证异常: " + e.getMessage());
        }
    }

    /**
     * 处理前置条件违反
     */
    private void handlePreconditionViolation(Requires requires, VerificationResult result, Method method) {
        String message = String.format("前置条件违反 [%s.%s]: %s - %s",
                method.getDeclaringClass().getSimpleName(),
                method.getName(),
                requires.value(),
                requires.message());

        log.error(message + "\n详细: " + result.getDetailedError());

        if (requires.severity() == Requires.Severity.WARNING) {
            log.warn("前置条件违反（警告级别），继续执行");
            return;
        }

        throw new PreconditionViolationException(requires.value(), message);
    }

    /**
     * 处理后置条件违反
     */
    private void handlePostconditionViolation(Ensures ensures, VerificationResult result, Method method) {
        String message = String.format("后置条件违反 [%s.%s]: %s - %s",
                method.getDeclaringClass().getSimpleName(),
                method.getName(),
                ensures.value(),
                ensures.message());

        log.error(message + "\n详细: " + result.getDetailedError());

        if (ensures.severity() == Requires.Severity.WARNING) {
            log.warn("后置条件违反（警告级别），继续执行");
            return;
        }

        throw new PostconditionViolationException(ensures.value(), message);
    }

    /**
     * 处理不变量违反
     */
    private void handleInvariantViolation(Invariant invariant, VerificationResult result, Class<?> clazz) {
        String message = String.format("不变量违反 [%s]: %s - %s",
                clazz.getSimpleName(),
                invariant.value(),
                invariant.message());

        log.error(message + "\n详细: " + result.getDetailedError());

        if (invariant.severity() == Requires.Severity.WARNING) {
            log.warn("不变量违反（警告级别），继续执行");
            return;
        }

        throw new InvariantViolationException(clazz.getSimpleName(), invariant.value(), result.getEvaluatedValue());
    }

    /**
     * 获取被拦截的方法
     */
    private Method getMethod(JoinPoint joinPoint) {
        MethodSignature signature = (MethodSignature) joinPoint.getSignature();
        return signature.getMethod();
    }

    /**
     * 判断是否应该执行验证
     */
    private boolean shouldVerify(boolean annotationEnabled) {
        return verificationEnabled && runtimeCheck && annotationEnabled;
    }
}
