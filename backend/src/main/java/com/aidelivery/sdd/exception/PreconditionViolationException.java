package com.aidelivery.sdd.exception;

/**
 * SDD前置条件违反异常
 *
 * @author AI Delivery Team
 * @version 1.0.0
 */
public class PreconditionViolationException extends SddViolationException {

    private static final long serialVersionUID = 1L;

    public PreconditionViolationException(String message) {
        super(message);
    }

    public PreconditionViolationException(String condition, String message) {
        super(String.format("Precondition '%s' violated: %s", condition, message));
        this.condition = condition;
    }

    public PreconditionViolationException(String condition, Object[] actualValues) {
        super(String.format("Precondition '%s' violated", condition));
        this.condition = condition;
        this.actualValues = actualValues;
    }
}
