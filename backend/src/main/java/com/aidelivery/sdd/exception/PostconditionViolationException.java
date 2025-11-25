package com.aidelivery.sdd.exception;

/**
 * SDD后置条件违反异常
 *
 * @author AI Delivery Team
 * @version 1.0.0
 */
public class PostconditionViolationException extends SddViolationException {

    private static final long serialVersionUID = 1L;

    public PostconditionViolationException(String message) {
        super(message);
    }

    public PostconditionViolationException(String condition, String message) {
        super(String.format("Postcondition '%s' violated: %s", condition, message));
        this.condition = condition;
    }

    public PostconditionViolationException(String condition, Object expectedValue, Object actualValue) {
        super(String.format("Postcondition '%s' violated: expected=%s, actual=%s",
                condition, expectedValue, actualValue));
        this.condition = condition;
        this.expectedValue = expectedValue;
        this.actualValue = actualValue;
    }
}
