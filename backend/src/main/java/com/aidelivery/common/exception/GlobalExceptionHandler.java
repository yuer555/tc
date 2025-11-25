package com.aidelivery.common.exception;

import com.aidelivery.common.result.Result;
import com.aidelivery.common.result.ResultCode;
import com.aidelivery.sdd.exception.PreconditionViolationException;
import com.aidelivery.sdd.exception.PostconditionViolationException;
import com.aidelivery.sdd.exception.InvariantViolationException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.validation.BindException;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

import java.util.stream.Collectors;

/**
 * 全局异常处理器
 *
 * @author AI Delivery Team
 * @version 1.0.0
 */
@Slf4j
@RestControllerAdvice
public class GlobalExceptionHandler {

    /**
     * 处理业务异常
     */
    @ExceptionHandler(BusinessException.class)
    @ResponseStatus(HttpStatus.OK)
    public Result<?> handleBusinessException(BusinessException e) {
        log.error("业务异常: code={}, message={}", e.getCode(), e.getMessage(), e);
        return Result.error(e.getCode(), e.getMessage());
    }

    /**
     * 处理SDD前置条件违反异常
     */
    @ExceptionHandler(PreconditionViolationException.class)
    @ResponseStatus(HttpStatus.OK)
    public Result<?> handlePreconditionViolation(PreconditionViolationException e) {
        log.error("SDD前置条件违反: {}", e.getMessage(), e);
        return Result.error(ResultCode.SDD_PRECONDITION_VIOLATED.getCode(), e.getMessage());
    }

    /**
     * 处理SDD后置条件违反异常
     */
    @ExceptionHandler(PostconditionViolationException.class)
    @ResponseStatus(HttpStatus.OK)
    public Result<?> handlePostconditionViolation(PostconditionViolationException e) {
        log.error("SDD后置条件违反: {}", e.getMessage(), e);
        return Result.error(ResultCode.SDD_POSTCONDITION_VIOLATED.getCode(), e.getMessage());
    }

    /**
     * 处理SDD不变量违反异常
     */
    @ExceptionHandler(InvariantViolationException.class)
    @ResponseStatus(HttpStatus.OK)
    public Result<?> handleInvariantViolation(InvariantViolationException e) {
        log.error("SDD不变量违反: {}", e.getMessage(), e);
        return Result.error(ResultCode.SDD_INVARIANT_VIOLATED.getCode(), e.getMessage());
    }

    /**
     * 处理参数校验异常
     */
    @ExceptionHandler(MethodArgumentNotValidException.class)
    @ResponseStatus(HttpStatus.OK)
    public Result<?> handleValidationException(MethodArgumentNotValidException e) {
        String errorMessage = e.getBindingResult().getFieldErrors().stream()
                .map(FieldError::getDefaultMessage)
                .collect(Collectors.joining("; "));
        log.error("参数校验失败: {}", errorMessage);
        return Result.error(ResultCode.PARAM_INVALID.getCode(), errorMessage);
    }

    /**
     * 处理绑定异常
     */
    @ExceptionHandler(BindException.class)
    @ResponseStatus(HttpStatus.OK)
    public Result<?> handleBindException(BindException e) {
        String errorMessage = e.getFieldErrors().stream()
                .map(FieldError::getDefaultMessage)
                .collect(Collectors.joining("; "));
        log.error("参数绑定失败: {}", errorMessage);
        return Result.error(ResultCode.PARAM_ERROR.getCode(), errorMessage);
    }

    /**
     * 处理类型不匹配异常
     */
    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    @ResponseStatus(HttpStatus.OK)
    public Result<?> handleTypeMismatch(MethodArgumentTypeMismatchException e) {
        String errorMessage = String.format("参数 '%s' 类型不匹配，期望类型: %s",
                e.getName(), e.getRequiredType() != null ? e.getRequiredType().getSimpleName() : "Unknown");
        log.error(errorMessage, e);
        return Result.error(ResultCode.PARAM_INVALID.getCode(), errorMessage);
    }

    /**
     * 处理空指针异常
     */
    @ExceptionHandler(NullPointerException.class)
    @ResponseStatus(HttpStatus.INTERNAL_SERVER_ERROR)
    public Result<?> handleNullPointerException(NullPointerException e) {
        log.error("空指针异常", e);
        return Result.error(ResultCode.INTERNAL_SERVER_ERROR.getCode(), "系统内部错误: 空指针异常");
    }

    /**
     * 处理IllegalArgumentException
     */
    @ExceptionHandler(IllegalArgumentException.class)
    @ResponseStatus(HttpStatus.OK)
    public Result<?> handleIllegalArgumentException(IllegalArgumentException e) {
        log.error("非法参数异常: {}", e.getMessage(), e);
        return Result.error(ResultCode.PARAM_INVALID.getCode(), e.getMessage());
    }

    /**
     * 处理IllegalStateException
     */
    @ExceptionHandler(IllegalStateException.class)
    @ResponseStatus(HttpStatus.OK)
    public Result<?> handleIllegalStateException(IllegalStateException e) {
        log.error("非法状态异常: {}", e.getMessage(), e);
        return Result.error(ResultCode.BUSINESS_ERROR.getCode(), e.getMessage());
    }

    /**
     * 处理其他未捕获异常
     */
    @ExceptionHandler(Exception.class)
    @ResponseStatus(HttpStatus.INTERNAL_SERVER_ERROR)
    public Result<?> handleException(Exception e) {
        log.error("系统异常", e);
        return Result.error(ResultCode.INTERNAL_SERVER_ERROR);
    }
}
