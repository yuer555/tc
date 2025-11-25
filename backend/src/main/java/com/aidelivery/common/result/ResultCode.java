package com.aidelivery.common.result;

import lombok.Getter;

/**
 * 响应状态码枚举
 *
 * @author AI Delivery Team
 * @version 1.0.0
 */
@Getter
public enum ResultCode {

    // 成功
    SUCCESS(200, "操作成功"),

    // 客户端错误 4xx
    ERROR(400, "操作失败"),
    PARAM_ERROR(400, "参数错误"),
    PARAM_MISSING(400, "缺少必需参数"),
    PARAM_INVALID(400, "参数格式不正确"),

    UNAUTHORIZED(401, "未授权"),
    FORBIDDEN(403, "禁止访问"),
    NOT_FOUND(404, "资源不存在"),
    METHOD_NOT_ALLOWED(405, "请求方法不支持"),
    CONFLICT(409, "资源冲突"),

    // 服务端错误 5xx
    INTERNAL_SERVER_ERROR(500, "服务器内部错误"),
    SERVICE_UNAVAILABLE(503, "服务暂时不可用"),

    // 业务错误 1xxx
    BUSINESS_ERROR(1000, "业务处理失败"),

    // 项目相关 10xx
    PROJECT_NOT_FOUND(1001, "项目不存在"),
    PROJECT_NAME_DUPLICATE(1002, "项目名称已存在"),
    PROJECT_STATUS_INVALID(1003, "项目状态不正确"),

    // Idea相关 11xx
    IDEA_NOT_FOUND(1101, "Idea不存在"),
    IDEA_ALREADY_APPROVED(1102, "Idea已被审批"),

    // PRD相关 12xx
    PRD_NOT_FOUND(1201, "PRD不存在"),
    PRD_GENERATION_FAILED(1202, "PRD生成失败"),
    PRD_VERSION_CONFLICT(1203, "PRD版本冲突"),
    PRD_ALREADY_APPROVED(1204, "PRD已被审批"),

    // 技术方案相关 13xx
    TECH_DESIGN_NOT_FOUND(1301, "技术方案不存在"),
    TECH_DESIGN_GENERATION_FAILED(1302, "技术方案生成失败"),
    TECH_DESIGN_ALREADY_APPROVED(1303, "技术方案已被审批"),

    // 任务相关 14xx
    TASK_NOT_FOUND(1401, "任务不存在"),
    TASK_DEPENDENCY_CYCLE(1402, "任务存在循环依赖"),
    TASK_STATUS_INVALID(1403, "任务状态不正确"),

    // 测试用例相关 15xx
    TEST_CASE_NOT_FOUND(1501, "测试用例不存在"),
    TEST_EXECUTION_FAILED(1502, "测试执行失败"),

    // SDD验证相关 16xx
    SDD_VERIFICATION_FAILED(1601, "SDD验证失败"),
    SDD_PRECONDITION_VIOLATED(1602, "前置条件验证失败"),
    SDD_POSTCONDITION_VIOLATED(1603, "后置条件验证失败"),
    SDD_INVARIANT_VIOLATED(1604, "不变量验证失败"),
    SDD_COMPLIANCE_CHECK_FAILED(1605, "SDD合规性检查失败"),

    // 工作流相关 17xx
    WORKFLOW_NOT_FOUND(1701, "工作流不存在"),
    WORKFLOW_STAGE_ERROR(1702, "工作流阶段错误"),
    WORKFLOW_TRANSITION_INVALID(1703, "工作流状态转换不合法"),

    // AI服务相关 18xx
    AI_SERVICE_ERROR(1801, "AI服务调用失败"),
    AI_MODEL_NOT_FOUND(1802, "AI模型不存在"),
    AI_QUOTA_EXCEEDED(1803, "AI配额已超限"),
    AI_TIMEOUT(1804, "AI服务调用超时"),
    AI_RESPONSE_INVALID(1805, "AI响应格式不正确"),

    // 数据库相关 19xx
    DATABASE_ERROR(1901, "数据库操作失败"),
    DATA_NOT_FOUND(1902, "数据不存在"),
    DATA_DUPLICATE(1903, "数据重复"),
    DATA_INTEGRITY_VIOLATION(1904, "数据完整性约束违反");

    /**
     * 响应码
     */
    private final Integer code;

    /**
     * 响应消息
     */
    private final String message;

    ResultCode(Integer code, String message) {
        this.code = code;
        this.message = message;
    }
}
