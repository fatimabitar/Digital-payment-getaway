import * as React from "react";

import { useNetwork, useWallet } from "../../hooks";
import PaymentForm from "../PaymentForm";

const DietTracker = () => {
  const { selectedAddress, setSelectedAddress } = useWallet();
  const { networkError, _checkNetwork, _dismissNetworkError } = useNetwork();

  const connectWallet = async () => {
    if (!window.ethereum) {
      return null;
    }

    try {
      const [nextAddress] = await window.ethereum.request({
        method: "eth_requestAccounts",
      });

      if (!_checkNetwork()) {
        return null;
      }

      setSelectedAddress(nextAddress);
      return nextAddress;
    } catch (error) {
      console.error(error);
      return null;
    }
  };

  if (window.ethereum === undefined) {
    return (
      <main className="app-main">
        <section className="surface-card empty-state fade-in">
          <span className="eyebrow">Wallet required</span>
          <h2>MetaMask was not detected</h2>
          <p>
            Install MetaMask to connect your wallet, sign transactions, and interact with the
            payment smart contract from this dashboard.
          </p>
          <a
            className="button button--primary"
            href="https://metamask.io"
            target="_blank"
            rel="noopener noreferrer"
          >
            Install MetaMask
          </a>
        </section>
      </main>
    );
  }

  return (
    <main className="app-main">
      <PaymentForm
        connectedAddress={selectedAddress}
        connectWallet={connectWallet}
        networkError={networkError}
        dismissNetworkError={_dismissNetworkError}
      />
    </main>
  );
};

export default DietTracker;
