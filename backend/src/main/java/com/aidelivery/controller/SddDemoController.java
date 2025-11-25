package com.aidelivery.controller;

import com.aidelivery.common.result.Result;
import com.aidelivery.sdd.example.BankAccountExample;
import com.aidelivery.sdd.service.SddResultRecorder;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.web.bind.annotation.*;

/**
 * SDD演示Controller
 * 用于演示SDD验证功能
 *
 * @author AI Delivery Team
 * @version 1.0.0
 */
@Slf4j
@RestController
@RequestMapping("/sdd/demo")
@RequiredArgsConstructor
@Tag(name = "SDD演示", description = "SDD功能演示和测试接口")
public class SddDemoController {

    private final SddResultRecorder resultRecorder;

    @GetMapping("/test-success")
    @Operation(summary = "测试SDD验证成功", description = "执行符合所有SDD规范的操作")
    public Result<String> testSuccess() {
        try {
            // 创建账户
            BankAccountExample account = new BankAccountExample("ACC001", 1000.0);

            // 存款 - 应该成功
            account.deposit(500.0);
            log.info("存款成功，当前余额: {}", account.getBalance());

            // 取款 - 应该成功
            account.withdraw(200.0);
            log.info("取款成功，当前余额: {}", account.getBalance());

            return Result.success("SDD验证测试通过！所有操作符合规范。当前余额: " + account.getBalance());

        } catch (Exception e) {
            log.error("SDD测试失败", e);
            return Result.error("SDD验证失败: " + e.getMessage());
        }
    }

    @GetMapping("/test-precondition-violation")
    @Operation(summary = "测试前置条件违反", description = "尝试取款超过余额，触发前置条件违反")
    public Result<String> testPreconditionViolation() {
        try {
            BankAccountExample account = new BankAccountExample("ACC002", 100.0);

            // 尝试取款超过余额 - 应该失败
            account.withdraw(200.0);

            return Result.error("预期应该抛出异常");

        } catch (Exception e) {
            log.info("成功捕获前置条件违反: {}", e.getMessage());
            return Result.success("成功演示前置条件违反: " + e.getMessage());
        }
    }

    @GetMapping("/test-postcondition-violation")
    @Operation(summary = "测试后置条件违反", description = "模拟后置条件验证失败的场景")
    public Result<String> testPostconditionViolation() {
        return Result.success("后置条件违反需要在方法内部模拟错误逻辑");
    }

    @GetMapping("/test-invariant-violation")
    @Operation(summary = "测试不变量违反", description = "尝试创建负余额账户，触发不变量违反")
    public Result<String> testInvariantViolation() {
        try {
            // 尝试创建负余额账户 - 应该在构造函数中被拒绝
            BankAccountExample account = new BankAccountExample("ACC003", -100.0);

            return Result.error("预期应该抛出异常");

        } catch (Exception e) {
            log.info("成功捕获不变量违反: {}", e.getMessage());
            return Result.success("成功演示不变量违反: " + e.getMessage());
        }
    }

    @GetMapping("/test-transfer")
    @Operation(summary = "测试转账", description = "测试转账操作的SDD验证")
    public Result<String> testTransfer() {
        try {
            BankAccountExample account1 = new BankAccountExample("ACC004", 1000.0);
            BankAccountExample account2 = new BankAccountExample("ACC005", 500.0);

            log.info("转账前 - 账户1余额: {}, 账户2余额: {}", account1.getBalance(), account2.getBalance());

            // 转账
            account1.transfer(account2, 300.0);

            log.info("转账后 - 账户1余额: {}, 账户2余额: {}", account1.getBalance(), account2.getBalance());

            return Result.success(String.format("转账成功！账户1余额: %.2f, 账户2余额: %.2f",
                    account1.getBalance(), account2.getBalance()));

        } catch (Exception e) {
            log.error("转账测试失败", e);
            return Result.error("转账失败: " + e.getMessage());
        }
    }

    @GetMapping("/test-freeze-unfreeze")
    @Operation(summary = "测试账户冻结解冻", description = "测试账户状态转换的SDD验证")
    public Result<String> testFreezeUnfreeze() {
        try {
            BankAccountExample account = new BankAccountExample("ACC006", 1000.0);

            // 冻结账户
            account.freeze();
            log.info("账户已冻结");

            // 尝试在冻结状态下取款 - 应该失败
            try {
                account.withdraw(100.0);
                return Result.error("预期应该抛出异常");
            } catch (Exception e) {
                log.info("冻结账户取款被拒绝: {}", e.getMessage());
            }

            // 解冻账户
            account.unfreeze();
            log.info("账户已解冻");

            // 解冻后取款 - 应该成功
            account.withdraw(100.0);
            log.info("解冻后取款成功");

            return Result.success("冻结/解冻测试通过！");

        } catch (Exception e) {
            log.error("冻结/解冻测试失败", e);
            return Result.error("测试失败: " + e.getMessage());
        }
    }

    @GetMapping("/statistics")
    @Operation(summary = "获取SDD验证统计", description = "查看SDD验证的统计信息")
    public Result<SddResultRecorder.VerificationStatistics> getStatistics() {
        SddResultRecorder.VerificationStatistics statistics = resultRecorder.getStatistics();
        return Result.success(statistics);
    }

    @PostMapping("/statistics/reset")
    @Operation(summary = "重置SDD验证统计", description = "清空所有验证统计数据")
    public Result<String> resetStatistics() {
        resultRecorder.resetStatistics();
        return Result.success("统计数据已重置");
    }
}
