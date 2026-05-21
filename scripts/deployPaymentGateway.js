require("@nomiclabs/hardhat-ethers");

const hre = require("hardhat");

async function main() {
  // الحصول على الحساب الذي سيتم استخدامه للنشر
  const [deployer] = await hre.ethers.getSigners();
  console.log("Deploying contract with the account:", deployer.address);

  // الحصول على كائن مصنع العقد باستخدام اسم العقد (PaymentGateway)
  const PaymentGateway = await hre.ethers.getContractFactory("PaymentGateway");

  // نشر العقد
  const paymentGateway = await PaymentGateway.deploy();
  await paymentGateway.deployed();

  console.log("PaymentGateway deployed to:", paymentGateway.address);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });

