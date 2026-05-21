const hre = require("hardhat");

async function main() {
  // الحصول على الحساب الذي سيتم استخدامه للنشر
  const [deployer] = await hre.ethers.getSigners();
  console.log("Deploying contracts with the account:", deployer.address);

  // الحصول على مصنع العقد
  const ContractFactory = await hre.ethers.getContractFactory("YourContractName");
  
  // نشر العقد
  const contract = await ContractFactory.deploy();
  await contract.deployed(); // التأكد من اكتمال النشر
  
  console.log("Contract deployed to address:", contract.address);
}

// تنفيذ الدالة الرئيسية والتعامل مع الأخطاء    
main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });

