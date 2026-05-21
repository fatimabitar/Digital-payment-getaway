// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

contract PaymentGateway {
    // أحداث لتسجيل عمليات الدفع والسحب
    event PaymentReceived(address indexed from, uint256 amount, uint256 timestamp);
    event Withdrawal(address indexed to, uint256 amount, uint256 timestamp);

    // تخزين رصيد كل مستخدم (تعيين الـ mapping كـ private يمنع إنشاء getter تلقائي)
    mapping(address => uint256) private balances;

    // دالة استقبال المدفوعات
    function pay() public payable {
        require(msg.value > 0, "Value must be positive.");
        balances[msg.sender] += msg.value;
        emit PaymentReceived(msg.sender, msg.value, block.timestamp);
    }

    // دالة استعلام الرصيد للمتصل (بدون معلمة)
    function getBalance() public view returns (uint256) {
        return balances[msg.sender];
    }

    // دالة سحب الأموال
    function withdraw(uint256 amount) public {
        require(amount > 0, "Withdrawal amount must be greater than zero.");
        require(balances[msg.sender] >= amount, "Insufficient balance.");
        
        balances[msg.sender] -= amount;
        payable(msg.sender).transfer(amount);
        emit Withdrawal(msg.sender, amount, block.timestamp);
    }
}

