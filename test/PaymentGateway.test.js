const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("PaymentGateway Contract", function () {
  let paymentGatewayContract;
  let admin, addr1, addr2, others;
  let WAIT = 2 * 24 * 60 * 60; // فترة الانتظار: يومين (2days)
  let initialDeposit = ethers.BigNumber.from("10000000000"); // مثال لقيمة الإيداع (بالـ gwei)

  beforeEach(async function () {
    // الحصول على حسابات التشغيل
    [admin, addr1, addr2, ...others] = await ethers.getSigners();

    // نشر العقد الذكي
    const PaymentGateway = await ethers.getContractFactory("PaymentGateway");
    paymentGatewayContract = await PaymentGateway.deploy();
    await paymentGatewayContract.deployed();

    // مثال لإجراء إيداع أولي من قبل الحسابات المختلفة (يمكن تعديل التفاصيل حسب منطق العقد)
    await paymentGatewayContract.deposit("ipfs://before", 5000, { value: initialDeposit });
    await paymentGatewayContract.connect(addr1).deposit("ipfs://before", 5000, {
      value: initialDeposit.mul(2),
    });
    await paymentGatewayContract.connect(addr2).deposit("ipfs://before", 5000, {
      value: initialDeposit.mul(3),
    });
  });

  describe("Payment Flow", function () {
    it("Admin must release funds for users to claim their winnings", async function () {
      // المستخدمون يقدمون نتائجهم: بعضهم ناجح وبعضهم فاشل حسب معايير معينة (مثلاً: أقل من 5000 نجاح)
      await paymentGatewayContract.submitResult("ipfs://after", 4999); // نجاح
      await paymentGatewayContract.connect(addr1).submitResult("ipfs://after", 6000); // فشل
      await paymentGatewayContract.connect(addr2).submitResult("ipfs://after", 4600); // نجاح

      // محاولة السحب قبل تحرير الأموال يجب أن تفشل
      await expect(paymentGatewayContract.withdraw()).to.be.revertedWith("NOT_ELIGITBLE_TO_WITHDRAW");

      // يجب على المدير انتظار الفترة المحددة لإطلاق عملية تحرير الأموال
      await ethers.provider.send("evm_increaseTime", [WAIT + 1]);
      await paymentGatewayContract.releaseFunds();

      // يتم التحقق من إطلاق الحدث المناسب مع القيم الصحيحة عند عملية السحب
      await expect(paymentGatewayContract.withdraw())
        .to.emit(paymentGatewayContract, "WithdrawCreated")
        .withArgs(30000000000, 30000000000);
    });

    it("If 2 days (wait period) have passed since the end of the game, users can claim their winnings", async function () {
      await paymentGatewayContract.submitResult("ipfs://after", 4999); // نجاح

      // زيادة الزمن لإتمام فترة الانتظار وعملية تحرير الأموال
      await ethers.provider.send("evm_increaseTime", [WAIT + 1]);
      await paymentGatewayContract.releaseFunds();

      // التحقق من أن قيمة المكاسب المحسوبة صحيحة
      expect(await paymentGatewayContract.winningAmount()).to.equal(60000000000);
      // انتظار مرور فترة إضافية قبل السحب
      await ethers.provider.send("evm_increaseTime", [WAIT]);
      await paymentGatewayContract.withdraw();

      // التأكيد على أن الأموال المحجوزة أصبحت صفر بعد عملية السحب
      expect(await paymentGatewayContract.totalValueLocked()).to.equal(0);

      // محاولة سحب من عناوين غير مؤهلة يجب أن تُرفض
      await expect(paymentGatewayContract.connect(addr1).withdraw()).to.be.revertedWith("You are not eligible for withdraw");
    });

    it("When funds are released, DIET_CHALLENGE_ENDED event is emitted", async function () {
      await paymentGatewayContract.submitResult("ipfs://after", 4999); // نجاح

      await ethers.provider.send("evm_increaseTime", [WAIT]); // مرور فترة الانتظار
      await paymentGatewayContract.releaseFunds(); // حساب وتوزيع الأموال
      await paymentGatewayContract.withdraw();

      const [status, isLocked, isRoundOver] = await paymentGatewayContract.getWorkflowStatus();
      expect(status).to.equal(2);
      expect(isLocked).to.equal(false);
      expect(isRoundOver).to.equal(true);
    });

    it("If no user has won, the funds are saved for the next round", async function () {
      await paymentGatewayContract.submitResult("ipfs://after", 5001); // نتيجة فاشلة
      await ethers.provider.send("evm_increaseTime", [WAIT]); // مرور فترة الانتظار
      await paymentGatewayContract.releaseFunds(); // توزيع الأموال

      const tvl = await paymentGatewayContract.totalValueLocked();
      expect(await paymentGatewayContract.winningAmount()).to.equal(tvl);
      expect(await paymentGatewayContract.totalWinners()).to.equal(0);
      expect(await paymentGatewayContract.totalResultsSubmitted()).to.equal(1);
      expect(await paymentGatewayContract.totalUsers()).to.equal(3);

      await paymentGatewayContract.restart();
      expect(await paymentGatewayContract.totalValueLocked()).to.equal(tvl);
    });

    it("Winner cannot withdraw more than once", async function () {
      await paymentGatewayContract.submitResult("ipfs://after", 4990); // نجاح
      await ethers.provider.send("evm_increaseTime", [WAIT]); // مرور فترة الانتظار
      await paymentGatewayContract.releaseFunds(); // توزيع الأموال

      expect(await paymentGatewayContract.totalWinners()).to.equal(1);

      // يسحب المستخدم المكسب الخاص به
      await paymentGatewayContract.withdraw();
      // محاولة السحب مرة ثانية يجب أن تُرفض برسالة خطأ
      await expect(paymentGatewayContract.withdraw()).to.be.revertedWith("You have already made your withdrawal");
    });

    it("Admin can withdraw all the funds", async function () {
      await paymentGatewayContract.submitResult("ipfs://after", 5001); // نتيجة فاشلة
      await ethers.provider.send("evm_increaseTime", [WAIT]); // مرور فترة الانتظار
      await paymentGatewayContract.releaseFunds(); // توزيع الأموال

      expect(await paymentGatewayContract.totalValueLocked()).to.equal(60000000000);
      // المدير يسحب جميع الأموال
      await paymentGatewayContract.withdrawAll();
      expect(await paymentGatewayContract.totalValueLocked()).to.equal(0);
    });

    it("If there is no more funds left, attempts to withdraw should return an error", async function () {
      await paymentGatewayContract.submitResult("ipfs://after", 4999); // نجاح
      await ethers.provider.send("evm_increaseTime", [WAIT]); // مرور فترة الانتظار
      await paymentGatewayContract.releaseFunds(); // توزيع الأموال
      await paymentGatewayContract.withdrawAll();

      await expect(paymentGatewayContract.withdraw()).to.be.revertedWith("There is no funds left to claim");
    });
  });

  describe("Restart", function () {
    it("Should reset user goals and addresses, but keep the total value locked leftover from the previous round", async function () {
      // إدخالات إضافية لإعداد بيانات الجولة الأولى
      await paymentGatewayContract.deposit("ipfs://before", 5000, { value: initialDeposit });
      await paymentGatewayContract.connect(addr1).deposit("ipfs://before", 5000, { value: initialDeposit.mul(2) });
      await paymentGatewayContract.connect(addr2).deposit("ipfs://before", 5000, { value: initialDeposit.mul(3) });
      
      await paymentGatewayContract.freezeFunds();
      const dueDate = await paymentGatewayContract.dueDate(); // تاريخ الاستحقاق (block timestamp + 30 days)
      const latestBlock = await ethers.provider.getBlock("latest");
      const diff = dueDate - latestBlock.timestamp;
      await ethers.provider.send("evm_increaseTime", [diff]);
      await ethers.provider.send("evm_mine", []); // تعدين كتلة جديدة لإجبار تنفيذ الوقت

      // تقديم النتائج
      await paymentGatewayContract.submitResult("ipfs://after", 5001); // نتيجة فاشلة
      await ethers.provider.send("evm_increaseTime", [WAIT]); // مرور فترة الانتظار
      await paymentGatewayContract.releaseFunds(); // توزيع الأموال

      // لا أحد يسحب مكاسبه، لذا تبقى الأموال المحجوزة
      expect(await paymentGatewayContract.totalValueLocked()).to.equal(60000000000);

      // إعادة تشغيل الجولة الجديدة
      await paymentGatewayContract.restart();
      expect(await paymentGatewayContract.totalUsers()).to.equal(0);
      expect(await paymentGatewayContract.totalResultsSubmitted()).to.equal(0);
      expect(await paymentGatewayContract.totalWinners()).to.equal(0);
      expect(await paymentGatewayContract.winningAmount()).to.equal(0);
      expect(await paymentGatewayContract.dueDate()).to.equal(0);
      expect(await paymentGatewayContract.totalValueLocked()).to.equal(60000000000);

      // بدء جولة جديدة بإيداع جديد
      await paymentGatewayContract.deposit("ipfs://before", 5000, { value: initialDeposit });
      const [status, isLocked, isRoundOver] = await paymentGatewayContract.getWorkflowStatus();
      expect(status).to.equal(0);
      expect(isLocked).to.equal(false);
      expect(isRoundOver).to.equal(false);
    });
  });
});

