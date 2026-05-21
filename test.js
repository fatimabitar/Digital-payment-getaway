const fs = require("fs");
const path = require("path");
const { ethers } = require("ethers");

const RPC_URL = "http://127.0.0.1:8545";
const DEFAULT_PRIVATE_KEY =
  "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80";
const DEFAULT_CONTRACT_ADDRESS =
  process.env.PAYMENT_GATEWAY_ADDRESS ||
  "0x5FbDB2315678afecb367f032d93F642f64180aa3";

const RESULTS_JSON_PATH = path.join(__dirname, "results.json");
const RESULTS_CSV_PATH = path.join(__dirname, "results.csv");
const ARTIFACT_PATH = path.join(
  __dirname,
  "artifacts",
  "contracts",
  "PaymentGateway.sol",
  "PaymentGateway.json"
);

const FALLBACK_ABI = [
  {
    inputs: [],
    name: "getBalance",
    outputs: [{ internalType: "uint256", name: "", type: "uint256" }],
    stateMutability: "view",
    type: "function",
  },
  {
    inputs: [],
    name: "pay",
    outputs: [],
    stateMutability: "payable",
    type: "function",
  },
  {
    inputs: [{ internalType: "uint256", name: "amount", type: "uint256" }],
    name: "withdraw",
    outputs: [],
    stateMutability: "nonpayable",
    type: "function",
  },
];

function loadAbi() {
  try {
    const artifact = JSON.parse(fs.readFileSync(ARTIFACT_PATH, "utf8"));
    if (Array.isArray(artifact.abi) && artifact.abi.length > 0) {
      return artifact.abi;
    }
  } catch (error) {
    console.warn(
      `Could not load ABI from artifacts, using fallback ABI instead: ${error.message}`
    );
  }

  return FALLBACK_ABI;
}

function formatEth(value) {
  if (value === null || value === undefined || value === "") {
    return "";
  }

  try {
    return ethers.utils.formatEther(value.toString());
  } catch (error) {
    return String(value);
  }
}

function toCsvValue(value) {
  const stringValue =
    value === null || value === undefined ? "" : String(value);
  return `"${stringValue.replace(/"/g, '""')}"`;
}

function buildCsv(rows) {
  const headers = [
    "operationName",
    "attemptNumber",
    "inputAmountWei",
    "inputAmountEth",
    "startTime",
    "endTime",
    "executionTimeMs",
    "gasUsed",
    "transactionHash",
    "success",
    "returnedBalanceWei",
    "returnedBalanceEth",
    "errorMessage",
  ];

  const lines = [headers.join(",")];

  for (const row of rows) {
    lines.push(
      [
        row.operationName,
        row.attemptNumber,
        row.inputAmountWei,
        row.inputAmountEth,
        row.startTime,
        row.endTime,
        row.executionTimeMs,
        row.gasUsed,
        row.transactionHash,
        row.success,
        row.returnedBalanceWei,
        row.returnedBalanceEth,
        row.errorMessage,
      ]
        .map(toCsvValue)
        .join(",")
    );
  }

  return lines.join("\n");
}

function calculateAverages(results) {
  const grouped = new Map();

  for (const result of results) {
    if (!grouped.has(result.operationName)) {
      grouped.set(result.operationName, {
        operationName: result.operationName,
        totalExecutionTimeMs: 0,
        executionCount: 0,
        totalGasUsed: 0n,
        gasCount: 0,
      });
    }

    const group = grouped.get(result.operationName);
    group.totalExecutionTimeMs += result.executionTimeMs;
    group.executionCount += 1;

    if (result.gasUsed !== "") {
      group.totalGasUsed += BigInt(result.gasUsed);
      group.gasCount += 1;
    }
  }

  return Array.from(grouped.values()).map((group) => ({
    operationName: group.operationName,
    averageExecutionTimeMs:
      group.executionCount === 0
        ? 0
        : Number((group.totalExecutionTimeMs / group.executionCount).toFixed(2)),
    averageGasUsed:
      group.gasCount === 0
        ? "N/A"
        : (group.totalGasUsed / BigInt(group.gasCount)).toString(),
  }));
}

function normalizeResult(rawResult) {
  return {
    operationName: rawResult.operationName,
    attemptNumber: rawResult.attemptNumber,
    inputAmountWei: rawResult.inputAmountWei ?? "",
    inputAmountEth: rawResult.inputAmountEth ?? "",
    startTime: rawResult.startTime,
    endTime: rawResult.endTime,
    executionTimeMs: rawResult.executionTimeMs,
    gasUsed: rawResult.gasUsed ?? "",
    transactionHash: rawResult.transactionHash ?? "",
    success: rawResult.success,
    returnedBalanceWei: rawResult.returnedBalanceWei ?? "",
    returnedBalanceEth: rawResult.returnedBalanceEth ?? "",
    errorMessage: rawResult.errorMessage ?? "",
  };
}

async function runPayTest(contract, amountWei, attemptNumber) {
  const startTimestamp = new Date();
  const startMs = Date.now();

  try {
    const tx = await contract.pay({ value: amountWei });
    const receipt = await tx.wait();
    const endTimestamp = new Date();

    return normalizeResult({
      operationName: "pay",
      attemptNumber,
      inputAmountWei: amountWei.toString(),
      inputAmountEth: formatEth(amountWei),
      startTime: startTimestamp.toISOString(),
      endTime: endTimestamp.toISOString(),
      executionTimeMs: endTimestamp.getTime() - startMs,
      gasUsed: receipt.gasUsed.toString(),
      transactionHash: receipt.transactionHash,
      success: true,
    });
  } catch (error) {
    const endTimestamp = new Date();

    return normalizeResult({
      operationName: "pay",
      attemptNumber,
      inputAmountWei: amountWei.toString(),
      inputAmountEth: formatEth(amountWei),
      startTime: startTimestamp.toISOString(),
      endTime: endTimestamp.toISOString(),
      executionTimeMs: endTimestamp.getTime() - startMs,
      success: false,
      errorMessage: error.message,
    });
  }
}

async function runWithdrawTest(contract, amountWei, attemptNumber) {
  const startTimestamp = new Date();
  const startMs = Date.now();

  try {
    const tx = await contract.withdraw(amountWei);
    const receipt = await tx.wait();
    const endTimestamp = new Date();

    return normalizeResult({
      operationName: "withdraw",
      attemptNumber,
      inputAmountWei: amountWei.toString(),
      inputAmountEth: formatEth(amountWei),
      startTime: startTimestamp.toISOString(),
      endTime: endTimestamp.toISOString(),
      executionTimeMs: endTimestamp.getTime() - startMs,
      gasUsed: receipt.gasUsed.toString(),
      transactionHash: receipt.transactionHash,
      success: true,
    });
  } catch (error) {
    const endTimestamp = new Date();

    return normalizeResult({
      operationName: "withdraw",
      attemptNumber,
      inputAmountWei: amountWei.toString(),
      inputAmountEth: formatEth(amountWei),
      startTime: startTimestamp.toISOString(),
      endTime: endTimestamp.toISOString(),
      executionTimeMs: endTimestamp.getTime() - startMs,
      success: false,
      errorMessage: error.message,
    });
  }
}

async function runGetBalanceTest(contract, attemptNumber) {
  const startTimestamp = new Date();
  const startMs = Date.now();

  try {
    const balance = await contract.getBalance();
    const endTimestamp = new Date();

    return normalizeResult({
      operationName: "getBalance",
      attemptNumber,
      inputAmountWei: "",
      inputAmountEth: "",
      startTime: startTimestamp.toISOString(),
      endTime: endTimestamp.toISOString(),
      executionTimeMs: endTimestamp.getTime() - startMs,
      gasUsed: "",
      transactionHash: "",
      success: true,
      returnedBalanceWei: balance.toString(),
      returnedBalanceEth: formatEth(balance),
    });
  } catch (error) {
    const endTimestamp = new Date();

    return normalizeResult({
      operationName: "getBalance",
      attemptNumber,
      inputAmountWei: "",
      inputAmountEth: "",
      startTime: startTimestamp.toISOString(),
      endTime: endTimestamp.toISOString(),
      executionTimeMs: endTimestamp.getTime() - startMs,
      success: false,
      errorMessage: error.message,
    });
  }
}

async function main() {
  const abi = loadAbi();
  const provider = new ethers.providers.JsonRpcProvider(RPC_URL);
  const wallet = new ethers.Wallet(
    process.env.HARDHAT_PRIVATE_KEY || DEFAULT_PRIVATE_KEY,
    provider
  );
  const contract = new ethers.Contract(DEFAULT_CONTRACT_ADDRESS, abi, wallet);

  const payAmounts = ["0.01", "0.02", "0.03", "0.04", "0.05"].map((value) =>
    ethers.utils.parseEther(value)
  );
  const withdrawAmounts = [...payAmounts];
  const results = [];

  console.log("Connecting to local Hardhat network...");
  const network = await provider.getNetwork();
  console.log(
    `Connected to chainId ${network.chainId} with wallet ${wallet.address}`
  );
  console.log(`Using PaymentGateway at ${DEFAULT_CONTRACT_ADDRESS}\n`);

  for (let index = 0; index < payAmounts.length; index += 1) {
    results.push(await runPayTest(contract, payAmounts[index], index + 1));
  }

  for (let index = 0; index < withdrawAmounts.length; index += 1) {
    results.push(
      await runWithdrawTest(contract, withdrawAmounts[index], index + 1)
    );
  }

  for (let index = 0; index < 5; index += 1) {
    results.push(await runGetBalanceTest(contract, index + 1));
  }

  fs.writeFileSync(RESULTS_JSON_PATH, JSON.stringify(results, null, 2));
  fs.writeFileSync(RESULTS_CSV_PATH, `${buildCsv(results)}\n`);

  console.log("Detailed results");
  console.table(
    results.map((result) => ({
      operation: result.operationName,
      attempt: result.attemptNumber,
      inputEth: result.inputAmountEth || "-",
      returnedBalanceEth: result.returnedBalanceEth || "-",
      executionMs: result.executionTimeMs,
      gasUsed: result.gasUsed || "-",
      txHash: result.transactionHash
        ? `${result.transactionHash.slice(0, 10)}...`
        : "-",
      success: result.success,
    }))
  );

  const averages = calculateAverages(results);
  console.log("Average metrics");
  console.table(averages);

  console.log(`Saved JSON results to ${RESULTS_JSON_PATH}`);
  console.log(`Saved CSV results to ${RESULTS_CSV_PATH}`);
}

main().catch((error) => {
  console.error("Fatal error while running PaymentGateway tests:");
  console.error(error);
  process.exit(1);
});
