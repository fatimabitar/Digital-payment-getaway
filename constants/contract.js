// src/constants/contract.js

// تأكد من تحديث هذا العنوان إلى عنوان العقد المنشور من Hardhat
export const contractAddress = "0x5FbDB2315678afecb367f032d93F642f64180aa3";

// الـ ABI الخاص بالعقد (PaymentGateway)
export const contractAbi = [
  {
    "inputs": [],
    "name": "getBalance",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "pay",
    "outputs": [],
    "stateMutability": "payable",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "uint256",
        "name": "amount",
        "type": "uint256"
      }
    ],
    "name": "withdraw",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  }
];

