import * as React from "react";
import styles from "./Layout.module.css";

const Layout = ({ children }) => {
  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <div>
          <span className={styles.kicker}>Web3 finance</span>
          <h1 className={styles.title}>Decentralized Payment Gateway</h1>
        </div>
        <p className={styles.subtitle}>
          A modern blockchain payment experience built with React, ethers.js, and MetaMask.
        </p>
      </header>

      {children}
    </div>
  );
};

export default Layout;
