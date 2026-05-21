require("dotenv").config();
require("@nomiclabs/hardhat-ethers");

// يتم استيراد المهام الخاصة بالمشروع (للتفاعل مع الواجهة الأمامية)
require("./tasks/faucet");
require("./tasks/freeze");

module.exports = {
  solidity: "0.8.0",
  networks: {
    hardhat: {
      chainId: 1337 // الافتراضي مع حل مشكلة Metamask، يعامل 31337 كـ 1337
    },
    localhost: {
      url: "http://localhost:8545",
      chainId: 1337,
    },
    // يمكنك تفعيل أو تعديل الشبكات الأخرى عند الحاجة:
    // rinkeby: {
    //   chainId: 4,
    //   url: process.env.ALCHEMY_RINKEBY_RPC_URL,
    //   accounts: [process.env.RINKEBY_PRIVATE_KEY],
    // },
    // kovan: {
    //   chainId: 42,
    //   url: process.env.ALCHEMY_KOVAN_RPC_URL,
    //   accounts: [process.env.KOVAN_PRIVATE_KEY],
    //   saveDeployments: true,
    // },
    
    //mumbai: {
      //url: `https://polygon-mumbai.infura.io/v3/${process.env.INFURA_API_KEY}`,
      //accounts: [`0x${process.env.PRIVATE_KEY}`],
   // },
    // polygon: {
    //   chainId: 137,
    //   url: process.env.ALCHEMY_POLYGON_RPC_URL,
    //   accounts: [process.env.POLYGON_PRIVATE_KEY],
    // },
    // ethereum: {
    //   chainId: 1,
    //   url: process.env.ALCHEMY_RINKEBY_RPC_URL,
    //   accounts: [process.env.RINKEBY_PRIVATE_KEY],
    // },
  },
};

