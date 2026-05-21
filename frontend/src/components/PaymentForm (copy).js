import React, { useState } from 'react';
import { ethers } from 'ethers';
import { contractAddress, contractAbi } from '../constants/contract';

const PaymentForm = () => {
  const [paymentAmount, setPaymentAmount] = useState('');
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [transactionStatus, setTransactionStatus] = useState('');
  const [walletAddress, setWalletAddress] = useState('');
  const [balance, setBalance] = useState('');

  // أنماط عامة لتحسين الواجهة
  const containerStyle = {
    maxWidth: '600px',
    margin: '30px auto',
    padding: '30px',
    background: '#f9f9f9',
    borderRadius: '8px',
    boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)',
    fontFamily: 'Montserrat, sans-serif'
  };

  const headerStyle = {
    textAlign: 'center',
    marginBottom: '25px',
    color: '#333'
  };

  const sectionStyle = {
    marginBottom: '25px'
  };

  const inputStyle = {
    padding: '10px',
    borderRadius: '4px',
    border: '1px solid #ccc',
    flex: 1,
    fontSize: '1rem'
  };

  const buttonStyle = {
    padding: '10px 20px',
    border: 'none',
    borderRadius: '4px',
    backgroundColor: '#3f51b5',
    color: '#fff',
    cursor: 'pointer',
    fontSize: '1rem',
    fontWeight: '500',
    transition: 'background-color 0.3s ease'
  };

//  const secondaryButtonStyle = {
  //  ...buttonStyle,
  //  backgroundColor: '#00897b'
 // };

  const smallButtonStyle = {
    padding: '5px 10px',
    border: 'none',
    borderRadius: '4px',
    backgroundColor: '#607d8b',
    color: '#fff',
    cursor: 'pointer',
    fontSize: '0.9rem',
    marginTop: '8px',
    transition: 'background-color 0.3s ease'
  };

  const statusMessageStyle = {
    color: '#3f51b5',
    fontWeight: '500',
    marginTop: '15px'
  };

  // دالة للتحقق من الشبكة المستخدمة
  const checkNetwork = async (provider) => {
    try {
      const network = await provider.getNetwork();
      console.log("الشبكة المتصلة:", network);
      if (network.chainId !== 31337 && network.chainId !== 1337) {
        alert("الرجاء التأكد من أنك متصل بشبكة Hardhat المحلية.");
        return false;
      }
      return true;
    } catch (error) {
      console.error("خطأ في التحقق من الشبكة:", error);
      return false;
    }
  };

  // دالة الاتصال بمحفظة MetaMask
  const connectWallet = async () => {
    if (!window.ethereum) {
      alert("MetaMask غير مثبت. يرجى تثبيته!");
      return null;
    }
    try {
      await window.ethereum.request({ method: 'eth_requestAccounts' });
      const provider = new ethers.providers.Web3Provider(window.ethereum);
      const isCorrectNetwork = await checkNetwork(provider);
      if (!isCorrectNetwork) return null;
      const signer = provider.getSigner();
      const userAddress = await signer.getAddress();
      setWalletAddress(userAddress);
      console.log("تم الاتصال بالمحفظة:", userAddress);
      return userAddress;
    } catch (error) {
      console.error(error);
      setTransactionStatus("فشل الاتصال: " + error.message);
      return null;
    }
  };

  // دالة الدفع
  const handlePayment = async () => {
    if (!walletAddress) {
      const addr = await connectWallet();
      if (!addr) return;
    }
    try {
      setTransactionStatus("جارٍ معالجة المعاملة...");
      const provider = new ethers.providers.Web3Provider(window.ethereum);
      const signer = provider.getSigner();
      const paymentGateway = new ethers.Contract(contractAddress, contractAbi, signer);
      const tx = await paymentGateway.pay({
        value: ethers.utils.parseEther(paymentAmount)
      });
      await tx.wait();
      setTransactionStatus("تمت عملية الدفع بنجاح!");
    } catch (error) {
      console.error(error);
      setTransactionStatus("فشل المعاملة: " + error.message);
    }
  };

  // دالة استعلام رصيد المستخدم
  const handleGetBalance = async () => {
    if (!walletAddress) {
      const addr = await connectWallet();
      if (!addr) return;
    }
    try {
      console.log("بدء استعلام الرصيد للحساب:", walletAddress);
      const provider = new ethers.providers.Web3Provider(window.ethereum);
      const signer = provider.getSigner();
      const paymentGateway = new ethers.Contract(contractAddress, contractAbi, signer);
      // استدعاء دالة getBalance بدون معلمة (تستخدم msg.sender)
      const bal = await paymentGateway.getBalance();
      console.log("النتيجة الخام من getBalance:", bal.toString());
      const formattedBalance = ethers.utils.formatEther(bal);
      setBalance(formattedBalance);
      setTransactionStatus("الرصيد الحالي في المحفظة: " + formattedBalance + " ETH");
    } catch (error) {
      console.error(error);
      setTransactionStatus("فشل استعلام الرصيد: " + error.message);
    }
  };

  // دالة للسحب
  const handleWithdraw = async () => {
    if (!walletAddress) {
      const addr = await connectWallet();
      if (!addr) return;
    }
    try {
      setTransactionStatus("جارٍ معالجة عملية السحب...");
      const provider = new ethers.providers.Web3Provider(window.ethereum);
      const signer = provider.getSigner();
      const paymentGateway = new ethers.Contract(contractAddress, contractAbi, signer);
      const tx = await paymentGateway.withdraw(ethers.utils.parseEther(withdrawAmount));
      await tx.wait();
      setTransactionStatus("تمت عملية السحب بنجاح!");
      // تحديث الرصيد بعد السحب
      handleGetBalance();
    } catch (error) {
      console.error(error);
      setTransactionStatus("فشل عملية السحب: " + error.message);
    }
  };

  // دالة لتقصير عنوان المحفظة للعرض
  const shortenAddress = (addr) => {
    return addr ? `${addr.substring(0, 6)}...${addr.substring(addr.length - 4)}` : "";
  };

  // دالة لنسخ عنوان المحفظة
  const handleCopyAddress = () => {
    if (walletAddress) {
      navigator.clipboard.writeText(walletAddress);
      alert("تم نسخ العنوان!");
    }
  };

  return (
    <div style={containerStyle}>
      <h2 style={headerStyle}>
        A secure digital payment gateway based on blockchain technology.<br />
        Designed by Dr. Bassam Hassan.
      </h2>

      {/* قسم الاتصال بالمحفظة */}
      {!walletAddress ? (
        <button onClick={connectWallet} style={{ ...buttonStyle, marginBottom: '20px' }}>
          اتصال المحفظة
        </button>
      ) : (
        <div style={sectionStyle}>
          <p style={{ marginBottom: '10px' }}>
            <strong>المحفظة المتصلة:</strong> {shortenAddress(walletAddress)}
          </p>
          <button onClick={handleCopyAddress} style={smallButtonStyle}>
            نسخ العنوان
          </button>
        </div>
      )}

      {/* نموذج الدفع */}
      <div style={sectionStyle}>
        <h3 style={{ color: '#333', marginBottom: '10px' }}>إجراء دفعة</h3>
        <div style={{ display: 'flex', alignItems: 'center' }}>
          <input
            type="text"
            placeholder="المبلغ (ETH)"
            value={paymentAmount}
            onChange={(e) => setPaymentAmount(e.target.value)}
            style={inputStyle}
          />
          <button onClick={handlePayment} style={{ ...buttonStyle, marginLeft: '10px' }}>
            دفع
          </button>
        </div>
      </div>

      {/* استعلام الرصيد */}
      <div style={sectionStyle}>
        <div style={{ display: 'flex', alignItems: 'center' }}>
          <button onClick={handleGetBalance} style={buttonStyle}>
            عرض الرصيد
          </button>
          {balance && (
            <span style={{ marginLeft: '10px', fontWeight: '500', color: '#3f51b5' }}>
              <strong>الرصيد:</strong> {balance} ETH
            </span>
          )}
        </div>
      </div>

      {/* نموذج السحب */}
      <div style={sectionStyle}>
        <h3 style={{ color: '#333', marginBottom: '10px' }}>سحب الأموال</h3>
        <div style={{ display: 'flex', alignItems: 'center' }}>
          <input
            type="text"
            placeholder="مبلغ السحب (ETH)"
            value={withdrawAmount}
            onChange={(e) => setWithdrawAmount(e.target.value)}
            style={inputStyle}
          />
          <button onClick={handleWithdraw} style={{ ...buttonStyle, marginLeft: '10px' }}>
            سحب
          </button>
        </div>
      </div>

      {/* عرض رسالة الحالة */}
      {transactionStatus && (
        <p style={statusMessageStyle}>{transactionStatus}</p>
      )}
    </div>
  );
};

export default PaymentForm;

