package com.aidelivery.sdd.example;

import com.aidelivery.sdd.annotations.*;
import lombok.Data;
import lombok.extern.slf4j.Slf4j;

/**
 * SDD使用示例 - 银行账户
 * 演示如何使用@Requires、@Ensures、@Invariant注解
 *
 * @author AI Delivery Team
 * @version 1.0.0
 */
@Slf4j
@Data
@FormalSpec(
    description = "银行账户余额管理",
    version = "1.0",
    author = "AI Delivery System",
    critical = true
)
@Invariant("balance >= 0")
@Invariant("accountNumber != null && accountNumber.length() > 0")
public class BankAccountExample {

    /**
     * 账户号码
     */
    private String accountNumber;

    /**
     * 账户余额
     */
    @Invariant("this >= 0")
    private double balance;

    /**
     * 账户状态
     */
    private AccountStatus status;

    /**
     * 账户状态枚举
     */
    public enum AccountStatus {
        ACTIVE,
        FROZEN,
        CLOSED
    }

    /**
     * 构造函数
     */
    public BankAccountExample(String accountNumber, double initialBalance) {
        if (accountNumber == null || accountNumber.trim().isEmpty()) {
            throw new IllegalArgumentException("账户号码不能为空");
        }
        if (initialBalance < 0) {
            throw new IllegalArgumentException("初始余额不能为负数");
        }

        this.accountNumber = accountNumber;
        this.balance = initialBalance;
        this.status = AccountStatus.ACTIVE;

        log.info("创建银行账户: {} , 初始余额: {}", accountNumber, initialBalance);
    }

    /**
     * 取款
     * 演示前置条件和后置条件
     *
     * @param amount 取款金额
     * @return 是否成功
     */
    @Requires("amount > 0")
    @Requires("balance >= amount")
    @Requires("status == T(com.aidelivery.sdd.example.BankAccountExample.AccountStatus).ACTIVE")
    @Ensures("balance == old(balance) - amount")
    @Ensures("result == true")
    public boolean withdraw(double amount) {
        log.info("取款: {} 元，当前余额: {} 元", amount, balance);

        balance -= amount;

        log.info("取款成功，剩余余额: {} 元", balance);
        return true;
    }

    /**
     * 存款
     *
     * @param amount 存款金额
     */
    @Requires("amount > 0")
    @Requires("status == T(com.aidelivery.sdd.example.BankAccountExample.AccountStatus).ACTIVE")
    @Ensures("balance == old(balance) + amount")
    public void deposit(double amount) {
        log.info("存款: {} 元，当前余额: {} 元", amount, balance);

        balance += amount;

        log.info("存款成功，新余额: {} 元", balance);
    }

    /**
     * 转账
     *
     * @param toAccount 目标账户
     * @param amount 转账金额
     * @return 是否成功
     */
    @Requires("toAccount != null")
    @Requires("amount > 0")
    @Requires("balance >= amount")
    @Requires("status == T(com.aidelivery.sdd.example.BankAccountExample.AccountStatus).ACTIVE")
    @Requires("toAccount.status == T(com.aidelivery.sdd.example.BankAccountExample.AccountStatus).ACTIVE")
    @Ensures("balance == old(balance) - amount")
    @Ensures("toAccount.balance == old(toAccount.balance) + amount")
    @Ensures("result == true")
    public boolean transfer(BankAccountExample toAccount, double amount) {
        log.info("转账: 从 {} 到 {}, 金额: {} 元", accountNumber, toAccount.getAccountNumber(), amount);

        // 执行转账
        this.balance -= amount;
        toAccount.setBalance(toAccount.getBalance() + amount);

        log.info("转账成功");
        return true;
    }

    /**
     * 查询余额
     * 简单的查询方法，只有后置条件
     *
     * @return 账户余额
     */
    @Ensures("result >= 0")
    public double getBalance() {
        return balance;
    }

    /**
     * 冻结账户
     */
    @Requires("status == T(com.aidelivery.sdd.example.BankAccountExample.AccountStatus).ACTIVE")
    @Ensures("status == T(com.aidelivery.sdd.example.BankAccountExample.AccountStatus).FROZEN")
    public void freeze() {
        log.info("冻结账户: {}", accountNumber);
        this.status = AccountStatus.FROZEN;
    }

    /**
     * 解冻账户
     */
    @Requires("status == T(com.aidelivery.sdd.example.BankAccountExample.AccountStatus).FROZEN")
    @Ensures("status == T(com.aidelivery.sdd.example.BankAccountExample.AccountStatus).ACTIVE")
    public void unfreeze() {
        log.info("解冻账户: {}", accountNumber);
        this.status = AccountStatus.ACTIVE;
    }

    /**
     * 关闭账户
     */
    @Requires("balance == 0")
    @Ensures("status == T(com.aidelivery.sdd.example.BankAccountExample.AccountStatus).CLOSED")
    public void close() {
        log.info("关闭账户: {}", accountNumber);
        this.status = AccountStatus.CLOSED;
    }
}
