package com.aidelivery.sdd.exception;

/**
 * SDD不变量违反异常
 *
 * @author AI Delivery Team
 * @version 1.0.0
 */
public class InvariantViolationException extends SddViolationException {

    private static final long serialVersionUID = 1L;

    public InvariantViolationException(String message) {
        super(message);
    }

    public InvariantViolationException(String condition, String message) {
        super(String.format("Invariant '%s' violated: %s", condition, message));
        this.condition = condition;
    }

    public InvariantViolationException(String className, String condition, Object actualValue) {
        super(String.format("Invariant '%s' violated in class %s: actual=%s",
                condition, className, actualValue));
        this.condition = condition;
        this.actualValue = actualValue;
    }
}
