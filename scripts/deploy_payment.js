const hre = require("hardhat");

async function main() {
  // الحصول على مصنع العقد (ContractFactory) لعقد PaymentGateway
  const PaymentGateway = await hre.ethers.getContractFactory("PaymentGateway");
  console.log("جاري نشر عقد بوابة الدفع...");
  // نشر العقد
  const paymentGateway = await PaymentGateway.deploy();
  // انتظار نشر العقد
  await paymentGateway.deployed();
  console.log("تم نشر عقد بوابة الدفع على العنوان:", paymentGateway.address);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
