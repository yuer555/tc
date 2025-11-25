package com.aidelivery.sdd.exception;

/**
 * SDD验证过程异常（非违反条件，而是验证机制本身的错误）
 *
 * @author AI Delivery Team
 * @version 1.0.0
 */
public class SddVerificationException extends RuntimeException {

    private static final long serialVersionUID = 1L;

    public SddVerificationException(String message) {
        super(message);
    }

    public SddVerificationException(String message, Throwable cause) {
        super(message, cause);
    }
}
