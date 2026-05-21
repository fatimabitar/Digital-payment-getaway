import React from 'react';
import { WalletButton } from "../Button";
import { trimAddress } from "../../utils";

const Header = ({ address }) => {
  const addressTrimmed = React.useMemo(() => trimAddress(address), [address]);

  // أنماط مخصصة لرأس الصفحة
  const headerStyles = {
    background: 'linear-gradient(90deg, #4b6cb7, #182848)', // تدرج لوني جذاب
    padding: '20px',
    color: '#fff',
    textAlign: 'center',
    boxShadow: '0 2px 8px rgba(0, 0, 0, 0.2)',
  };

  const walletContainerStyles = {
    marginTop: '15px',
  };

  return (
    <header style={headerStyles}>
      <h1 style={{ margin: 0, fontSize: '2em', fontWeight: 'bold' }}>
        بوابة الدفع الرقمية
      </h1>
      <div style={walletContainerStyles}>
        <WalletButton address={addressTrimmed} fullAdddress={address} />
      </div>
    </header>
  );
};

export default React.memo(Header);

