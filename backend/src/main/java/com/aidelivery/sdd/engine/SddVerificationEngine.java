package com.aidelivery.sdd.engine;

import com.aidelivery.sdd.exception.SddVerificationException;
import com.aidelivery.sdd.model.VerificationContext;
import com.aidelivery.sdd.model.VerificationResult;
import lombok.extern.slf4j.Slf4j;
import org.springframework.expression.Expression;
import org.springframework.expression.ExpressionParser;
import org.springframework.expression.spel.standard.SpelExpressionParser;
import org.springframework.expression.spel.support.StandardEvaluationContext;
import org.springframework.stereotype.Component;

import java.lang.reflect.Method;
import java.lang.reflect.Parameter;
import java.util.HashMap;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * SDD验证引擎
 * 负责解析和执行SDD规范的核心引擎
 *
 * @author AI Delivery Team
 * @version 1.0.0
 */
@Slf4j
@Component
public class SddVerificationEngine {

    private final ExpressionParser parser = new SpelExpressionParser();

    private static final Pattern OLD_FUNCTION_PATTERN = Pattern.compile("old\\(([^)]+)\\)");

    /**
     * 验证前置条件
     *
     * @param condition 条件表达式
     * @param context 验证上下文
     * @return 验证结果
     */
    public VerificationResult verifyPrecondition(String condition, VerificationContext context) {
        try {
            log.debug("验证前置条件: {}", condition);

            StandardEvaluationContext evalContext = createEvaluationContext(context);
            Expression expression = parser.parseExpression(condition);

            Boolean result = expression.getValue(evalContext, Boolean.class);

            if (result == null) {
                return VerificationResult.builder()
                        .passed(false)
                        .condition(condition)
                        .errorMessage("条件表达式返回null")
                        .build();
            }

            return VerificationResult.builder()
                    .passed(result)
                    .condition(condition)
                    .evaluatedValue(result)
                    .build();

        } catch (Exception e) {
            log.error("前置条件验证失败: {}", condition, e);
            return VerificationResult.builder()
                    .passed(false)
                    .condition(condition)
                    .errorMessage(e.getMessage())
                    .exception(e)
                    .build();
        }
    }

    /**
     * 验证后置条件
     *
     * @param condition 条件表达式（可能包含old()函数和result关键字）
     * @param context 验证上下文
     * @return 验证结果
     */
    public VerificationResult verifyPostcondition(String condition, VerificationContext context) {
        try {
            log.debug("验证后置条件: {}", condition);

            // 处理old()函数
            String processedCondition = processOldFunction(condition, context.getOldState());

            // 处理result关键字
            processedCondition = processedCondition.replace("result", "#result");

            StandardEvaluationContext evalContext = createEvaluationContext(context);

            // 注册返回值变量
            if (context.getReturnValue() != null) {
                evalContext.setVariable("result", context.getReturnValue());
            }

            Expression expression = parser.parseExpression(processedCondition);
            Boolean result = expression.getValue(evalContext, Boolean.class);

            if (result == null) {
                return VerificationResult.builder()
                        .passed(false)
                        .condition(condition)
                        .processedCondition(processedCondition)
                        .errorMessage("条件表达式返回null")
                        .build();
            }

            return VerificationResult.builder()
                    .passed(result)
                    .condition(condition)
                    .processedCondition(processedCondition)
                    .evaluatedValue(result)
                    .build();

        } catch (Exception e) {
            log.error("后置条件验证失败: {}", condition, e);
            return VerificationResult.builder()
                    .passed(false)
                    .condition(condition)
                    .errorMessage(e.getMessage())
                    .exception(e)
                    .build();
        }
    }

    /**
     * 验证不变量
     *
     * @param condition 条件表达式
     * @param context 验证上下文
     * @return 验证结果
     */
    public VerificationResult verifyInvariant(String condition, VerificationContext context) {
        try {
            log.debug("验证不变量: {}", condition);

            StandardEvaluationContext evalContext = createEvaluationContext(context);
            Expression expression = parser.parseExpression(condition);

            Boolean result = expression.getValue(evalContext, Boolean.class);

            if (result == null) {
                return VerificationResult.builder()
                        .passed(false)
                        .condition(condition)
                        .errorMessage("条件表达式返回null")
                        .build();
            }

            return VerificationResult.builder()
                    .passed(result)
                    .condition(condition)
                    .evaluatedValue(result)
                    .build();

        } catch (Exception e) {
            log.error("不变量验证失败: {}", condition, e);
            return VerificationResult.builder()
                    .passed(false)
                    .condition(condition)
                    .errorMessage(e.getMessage())
                    .exception(e)
                    .build();
        }
    }

    /**
     * 创建SpEL评估上下文
     */
    private StandardEvaluationContext createEvaluationContext(VerificationContext context) {
        Object target = context.getTarget();
        StandardEvaluationContext evalContext = new StandardEvaluationContext(target);

        // 注册方法参数
        if (context.getMethod() != null && context.getArguments() != null) {
            Method method = context.getMethod();
            Parameter[] parameters = method.getParameters();
            Object[] args = context.getArguments();

            for (int i = 0; i < parameters.length && i < args.length; i++) {
                String paramName = parameters[i].getName();
                evalContext.setVariable(paramName, args[i]);
            }
        }

        // 注册old状态
        if (context.getOldState() != null) {
            evalContext.setVariable("oldState", context.getOldState());
        }

        return evalContext;
    }

    /**
     * 处理old()函数
     * 将 old(fieldName) 转换为 #oldState['fieldName']
     */
    private String processOldFunction(String condition, Map<String, Object> oldState) {
        if (oldState == null || oldState.isEmpty()) {
            return condition;
        }

        Matcher matcher = OLD_FUNCTION_PATTERN.matcher(condition);
        StringBuffer sb = new StringBuffer();

        while (matcher.find()) {
            String fieldName = matcher.group(1).trim();
            // 转换为SpEL变量访问语法
            matcher.appendReplacement(sb, "#oldState['" + fieldName + "']");
        }
        matcher.appendTail(sb);

        return sb.toString();
    }

    /**
     * 捕获对象的当前状态（用于后置条件验证）
     *
     * @param target 目标对象
     * @return 字段名到值的映射
     */
    public Map<String, Object> captureState(Object target) {
        if (target == null) {
            return new HashMap<>();
        }

        Map<String, Object> state = new HashMap<>();

        try {
            Class<?> clazz = target.getClass();

            // 获取所有字段
            java.lang.reflect.Field[] fields = clazz.getDeclaredFields();

            for (java.lang.reflect.Field field : fields) {
                field.setAccessible(true);
                String fieldName = field.getName();
                Object fieldValue = field.get(target);

                // 深拷贝基本类型和String，其他类型保存引用
                if (fieldValue == null ||
                    fieldValue instanceof String ||
                    fieldValue instanceof Number ||
                    fieldValue instanceof Boolean ||
                    fieldValue instanceof Character) {
                    state.put(fieldName, fieldValue);
                } else {
                    // 对于复杂对象，保存toString()结果或引用
                    state.put(fieldName, fieldValue);
                }
            }

            log.debug("捕获状态: {} 个字段", state.size());

        } catch (Exception e) {
            log.error("捕获对象状态失败", e);
            throw new SddVerificationException("状态捕获失败: " + e.getMessage(), e);
        }

        return state;
    }
}
