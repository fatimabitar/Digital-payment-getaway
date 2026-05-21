import React, { useEffect, useMemo, useState } from "react";
import { ethers } from "ethers";
import { contractAddress, contractAbi } from "../constants/contract";

const INITIAL_ALERT = { type: "", title: "", message: "" };

function Spinner({ label = "Loading" }) {
  return (
    <span className="spinner-wrap" aria-live="polite">
      <span className="spinner" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}

function AlertMessage({ alert }) {
  if (!alert?.message) {
    return null;
  }

  return (
    <div className={`status-banner status-banner--${alert.type}`} role="status">
      <div>
        <strong>{alert.title}</strong>
        <p>{alert.message}</p>
      </div>
    </div>
  );
}

const PaymentForm = ({ connectedAddress, connectWallet, networkError, dismissNetworkError }) => {
  const [walletAddress, setWalletAddress] = useState(connectedAddress || "");
  const [recipientAddress, setRecipientAddress] = useState("");
  const [paymentAmount, setPaymentAmount] = useState("");
  const [withdrawAmount, setWithdrawAmount] = useState("");
  const [balance, setBalance] = useState("");
  const [alert, setAlert] = useState(INITIAL_ALERT);
  const [busyAction, setBusyAction] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});

  useEffect(() => {
    setWalletAddress(connectedAddress || "");
  }, [connectedAddress]);

  const isBusy = Boolean(busyAction);
  const shortWalletAddress = useMemo(() => {
    if (!walletAddress) {
      return "Not connected";
    }

    return `${walletAddress.slice(0, 6)}...${walletAddress.slice(-4)}`;
  }, [walletAddress]);

  const createContract = () => {
    const provider = new ethers.providers.Web3Provider(window.ethereum);
    const signer = provider.getSigner();

    return new ethers.Contract(contractAddress, contractAbi, signer);
  };

  const showError = (title, message) => {
    setAlert({
      type: "error",
      title,
      message,
    });
  };

  const showSuccess = (title, message) => {
    setAlert({
      type: "success",
      title,
      message,
    });
  };

  const clearFieldError = (field) => {
    setFieldErrors((previous) => ({ ...previous, [field]: "" }));
  };

  const ensureConnectedWallet = async () => {
    if (walletAddress) {
      return walletAddress;
    }

    const nextAddress = await connectWallet();
    if (nextAddress) {
      setWalletAddress(nextAddress);
      return nextAddress;
    }

    return null;
  };

  const validatePositiveAmount = (value, fieldName) => {
    if (!value) {
      return `${fieldName} is required.`;
    }

    const parsedValue = Number(value);
    if (Number.isNaN(parsedValue) || parsedValue <= 0) {
      return `${fieldName} must be greater than 0.`;
    }

    return "";
  };

  const validatePaymentForm = () => {
    const nextErrors = {};

    const amountError = validatePositiveAmount(paymentAmount, "Payment amount");
    if (amountError) {
      nextErrors.paymentAmount = amountError;
    }

    if (!recipientAddress) {
      nextErrors.recipientAddress = "Recipient address is required.";
    } else if (!ethers.utils.isAddress(recipientAddress)) {
      nextErrors.recipientAddress = "Enter a valid Ethereum address.";
    }

    setFieldErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const validateWithdrawForm = () => {
    const nextErrors = {};

    const amountError = validatePositiveAmount(withdrawAmount, "Withdraw amount");
    if (amountError) {
      nextErrors.withdrawAmount = amountError;
    }

    setFieldErrors((previous) => ({
      ...previous,
      withdrawAmount: nextErrors.withdrawAmount || "",
    }));

    return Object.keys(nextErrors).length === 0;
  };

  const handleCopyAddress = async () => {
    if (!walletAddress) {
      return;
    }

    try {
      await navigator.clipboard.writeText(walletAddress);
      showSuccess("Wallet copied", "Your connected wallet address has been copied.");
    } catch (error) {
      showError("Copy failed", "The wallet address could not be copied.");
    }
  };

  const handleGetBalance = async (showStatus = true) => {
    const ensuredAddress = await ensureConnectedWallet();
    if (!ensuredAddress) {
      return;
    }

    try {
      setBusyAction("balance");
      setAlert(INITIAL_ALERT);

      const paymentGateway = createContract();
      const rawBalance = await paymentGateway.getBalance();
      const formattedBalance = ethers.utils.formatEther(rawBalance);

      setBalance(formattedBalance);

      if (showStatus) {
        showSuccess("Balance updated", `Current available balance: ${formattedBalance} ETH.`);
      }
    } catch (error) {
      console.error(error);
      showError("Balance check failed", error.message || "Unable to fetch balance.");
    } finally {
      setBusyAction("");
    }
  };

  const handlePayment = async () => {
    if (!validatePaymentForm()) {
      showError("Validation required", "Please fix the highlighted payment fields.");
      return;
    }

    const ensuredAddress = await ensureConnectedWallet();
    if (!ensuredAddress) {
      return;
    }

    try {
      setBusyAction("pay");
      setAlert({
        type: "info",
        title: "Transaction pending",
        message: "Payment is waiting for wallet confirmation and blockchain settlement.",
      });

      const paymentGateway = createContract();
      const tx = await paymentGateway.pay({
        value: ethers.utils.parseEther(paymentAmount),
      });

      await tx.wait();

      showSuccess(
        "Payment completed",
        `Successfully deposited ${paymentAmount} ETH. Recipient reference ${recipientAddress} was validated locally for UX only.`
      );
      setPaymentAmount("");
      await handleGetBalance(false);
    } catch (error) {
      console.error(error);
      showError("Payment failed", error.message || "Transaction could not be completed.");
    } finally {
      setBusyAction("");
    }
  };

  const handleWithdraw = async () => {
    if (!validateWithdrawForm()) {
      showError("Validation required", "Please enter a valid withdraw amount.");
      return;
    }

    const ensuredAddress = await ensureConnectedWallet();
    if (!ensuredAddress) {
      return;
    }

    try {
      setBusyAction("withdraw");
      setAlert({
        type: "info",
        title: "Withdrawal in progress",
        message: "Confirm the withdrawal in MetaMask and wait for the transaction receipt.",
      });

      const paymentGateway = createContract();
      const tx = await paymentGateway.withdraw(ethers.utils.parseEther(withdrawAmount));

      await tx.wait();

      showSuccess(
        "Withdrawal completed",
        `Successfully withdrew ${withdrawAmount} ETH back to the connected wallet.`
      );
      setWithdrawAmount("");
      await handleGetBalance(false);
    } catch (error) {
      console.error(error);
      showError("Withdrawal failed", error.message || "Transaction could not be completed.");
    } finally {
      setBusyAction("");
    }
  };

  return (
    <div className="dashboard-shell">
      <section className="hero-card fade-in">
        <div className="hero-copy">
          <span className="eyebrow">Fintech dashboard</span>
          <h1>Decentralized Payment Gateway</h1>
          <p>
            Connect MetaMask, deposit funds into the smart contract, review your on-chain
            balance, and withdraw securely from one streamlined interface.
          </p>
        </div>

        <div className="hero-panel">
          <div className="wallet-chip">
            <span className="wallet-chip__label">Connected wallet</span>
            <strong>{shortWalletAddress}</strong>
          </div>

          <div className="hero-actions">
            <button
              type="button"
              className="button button--primary"
              onClick={connectWallet}
              disabled={isBusy}
            >
              {busyAction === "connect" ? <Spinner label="Connecting" /> : "Connect MetaMask"}
            </button>

            <button
              type="button"
              className="button button--ghost"
              onClick={handleCopyAddress}
              disabled={!walletAddress || isBusy}
            >
              Copy address
            </button>
          </div>
        </div>
      </section>

      {networkError && (
        <div className="status-banner status-banner--error" role="alert">
          <div>
            <strong>Network mismatch</strong>
            <p>{networkError}</p>
          </div>
          <button type="button" className="button button--ghost" onClick={dismissNetworkError}>
            Dismiss
          </button>
        </div>
      )}

      <AlertMessage alert={alert} />

      <section className="dashboard-grid">
        <article className="surface-card fade-in">
          <div className="section-heading">
            <div>
              <span className="section-kicker">Portfolio</span>
              <h2>Contract balance</h2>
            </div>
            <button
              type="button"
              className="button button--secondary"
              onClick={() => handleGetBalance(true)}
              disabled={isBusy}
            >
              {busyAction === "balance" ? <Spinner label="Refreshing" /> : "Check Balance"}
            </button>
          </div>

          <div className="balance-card">
            <span className="balance-card__label">Available funds</span>
            <strong className="balance-card__value">
              {busyAction === "balance" ? "Fetching..." : `${balance || "0.0000"} ETH`}
            </strong>
            <p className="balance-card__meta">
              Balance is read directly from the smart contract for the connected wallet.
            </p>
          </div>
        </article>

        <article className="surface-card fade-in">
          <div className="section-heading">
            <div>
              <span className="section-kicker">Payments</span>
              <h2>Send funds into the gateway</h2>
            </div>
          </div>

          <div className="form-grid">
            <label className="input-group">
              <span>Recipient address</span>
              <input
                type="text"
                placeholder="0x1234...abcd"
                value={recipientAddress}
                onChange={(event) => {
                  setRecipientAddress(event.target.value.trim());
                  clearFieldError("recipientAddress");
                }}
                disabled={isBusy}
              />
              <small>
                UI reference only. The current smart contract accepts ETH deposits without a
                recipient parameter.
              </small>
              {fieldErrors.recipientAddress && (
                <span className="field-error">{fieldErrors.recipientAddress}</span>
              )}
            </label>

            <label className="input-group">
              <span>Amount (ETH)</span>
              <input
                type="number"
                min="0"
                step="0.0001"
                placeholder="0.10"
                value={paymentAmount}
                onChange={(event) => {
                  setPaymentAmount(event.target.value);
                  clearFieldError("paymentAmount");
                }}
                disabled={isBusy}
              />
              {fieldErrors.paymentAmount && (
                <span className="field-error">{fieldErrors.paymentAmount}</span>
              )}
            </label>

            <button
              type="button"
              className="button button--primary button--full"
              onClick={handlePayment}
              disabled={isBusy}
            >
              {busyAction === "pay" ? <Spinner label="Processing payment" /> : "Pay"}
            </button>
          </div>
        </article>

        <article className="surface-card fade-in">
          <div className="section-heading">
            <div>
              <span className="section-kicker">Withdrawals</span>
              <h2>Move funds back to your wallet</h2>
            </div>
          </div>

          <div className="form-grid">
            <label className="input-group">
              <span>Withdraw amount (ETH)</span>
              <input
                type="number"
                min="0"
                step="0.0001"
                placeholder="0.05"
                value={withdrawAmount}
                onChange={(event) => {
                  setWithdrawAmount(event.target.value);
                  clearFieldError("withdrawAmount");
                }}
                disabled={isBusy}
              />
              {fieldErrors.withdrawAmount && (
                <span className="field-error">{fieldErrors.withdrawAmount}</span>
              )}
            </label>

            <button
              type="button"
              className="button button--secondary button--full"
              onClick={handleWithdraw}
              disabled={isBusy}
            >
              {busyAction === "withdraw" ? <Spinner label="Withdrawing" /> : "Withdraw"}
            </button>
          </div>
        </article>
      </section>
    </div>
  );
};

export default PaymentForm;
