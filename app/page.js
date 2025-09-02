"use client";

import Image from "next/image";
import { useState, useEffect } from "react";
import { ethers } from "ethers";

export default function Home() {
  const [systemInfo, setSystemInfo] = useState({
    os: "Detecting...",
    browser: "Detecting...",
    network: "Checking...",
    chainId: "Checking...",
    userAddress: "Not connected",
    contracts: {
      token: "0x4948325f7b1efe2e66bced2d462dd20d9aaba5a2",
      wallet: "0x9991d5bd78e8d2c229816aca44ef4698944f3aa6",
    },
    nodeVersion: process.env.NODE_VERSION || "Unknown",
    nextVersion: process.env.NEXT_PUBLIC_VERSION || "Unknown",
  });

  const [balances, setBalances] = useState({
    eth: "0",
    token: "0",
    walletDeposit: "0",
    isLoading: false,
  });

  const [deposits, setDeposits] = useState([]);

  const [mintAmount, setMintAmount] = useState("10000");
  const [transferAmount, setTransferAmount] = useState("10");
  const [recipientAddress, setRecipientAddress] = useState("");
  const [withdrawAmount, setWithdrawAmount] = useState("10");
  const [depositAmount, setDepositAmount] = useState("10");
  const [isProcessing, setIsProcessing] = useState(false);

  const connectMetaMask = async () => {
    if (window.ethereum) {
      try {
        // Force MetaMask to refresh connection
        await window.ethereum.request({
          method: "wallet_requestPermissions",
          params: [{ eth_accounts: {} }],
        });

        // Get accounts
        const accounts = await window.ethereum.request({
          method: "eth_accounts",
        });
        const userAddress = accounts.length > 0 ? accounts[0] : "Not connected";

        // Get network info
        const chainId = await window.ethereum.request({
          method: "eth_chainId",
        });
        const chainIdDecimal = parseInt(chainId, 16);
        let network = "Unknown";

        // Identify network
        if (chainIdDecimal === 1) network = "Ethereum Mainnet";
        else if (chainIdDecimal === 11155111) network = "Sepolia Testnet";
        else if (chainIdDecimal === 1337) network = "Local Network";
        else network = `Chain ID: ${chainIdDecimal}`;

        setSystemInfo((prev) => ({
          ...prev,
          userAddress,
          chainId: chainIdDecimal.toString(),
          network,
          isConnected: true,
        }));

        if (accounts.length > 0) {
          fetchBalances(accounts[0]);
        }

        // Setup event listeners for account and chain changes
        window.ethereum.on("accountsChanged", (newAccounts) => {
          const newAddress =
            newAccounts.length > 0 ? newAccounts[0] : "Not connected";
          setSystemInfo((prev) => ({
            ...prev,
            userAddress: newAddress,
            isConnected: newAccounts.length > 0,
          }));
          if (newAccounts.length > 0) fetchBalances(newAccounts[0]);
        });

        window.ethereum.on("chainChanged", (chainId) => {
          window.location.reload();
        });
      } catch (error) {
        console.error("Error connecting to MetaMask", error);
        alert("Error connecting to MetaMask: " + error.message);
      }
    } else {
      alert(
        "MetaMask is not installed. Please install it to use this feature."
      );
    }
  };

  const disconnectMetaMask = () => {
    setSystemInfo((prev) => ({
      ...prev,
      userAddress: "Not connected",
    }));
    setBalances({
      eth: "0",
      token: "0",
      isLoading: false,
    });
    alert(
      "Note: MetaMask does not allow programmatic disconnection. To fully disconnect, please use the MetaMask extension directly."
    );
  };

  useEffect(() => {
    // Detect OS and Browser
    const detectSystem = () => {
      const userAgent = navigator.userAgent;
      let os = "Unknown OS";
      let browser = "Unknown Browser";

      // Detect OS
      if (userAgent.indexOf("Win") !== -1) os = "Windows";
      else if (userAgent.indexOf("Mac") !== -1) os = "MacOS";
      else if (userAgent.indexOf("Linux") !== -1) os = "Linux";
      else if (userAgent.indexOf("Android") !== -1) os = "Android";
      else if (userAgent.indexOf("iOS") !== -1) os = "iOS";

      // Detect Browser
      if (userAgent.indexOf("Chrome") !== -1) browser = "Chrome";
      else if (userAgent.indexOf("Firefox") !== -1) browser = "Firefox";
      else if (userAgent.indexOf("Safari") !== -1) browser = "Safari";
      else if (userAgent.indexOf("Edge") !== -1) browser = "Edge";
      else if (userAgent.indexOf("Opera") !== -1) browser = "Opera";

      setSystemInfo((prev) => ({
        ...prev,
        os,
        browser,
      }));
    };

    // Check if Web3 is available
    const checkWeb3 = async () => {
      if (window.ethereum) {
        try {
          // Get network info
          const chainId = await window.ethereum.request({
            method: "eth_chainId",
          });
          let network = "Unknown";

          // Map chain ID to network name
          switch (chainId) {
            case "0x1":
              network = "Ethereum Mainnet";
              break;
            case "0x5":
              network = "Goerli Testnet";
              break;
            case "0xaa36a7":
              network = "Sepolia Testnet";
              break;
            default:
              network = `Chain ID: ${chainId}`;
          }

          // Get accounts
          const accounts = await window.ethereum.request({
            method: "eth_accounts",
          });
          const userAddress =
            accounts.length > 0 ? accounts[0] : "Not connected";

          setSystemInfo((prev) => ({
            ...prev,
            network,
            chainId,
            userAddress,
          }));

          // If user is connected, fetch balances
          if (accounts.length > 0) {
            fetchBalances(accounts[0]);
          }

          // Listen for account changes
          window.ethereum.on("accountsChanged", (accounts) => {
            const userAddress =
              accounts.length > 0 ? accounts[0] : "Not connected";
            setSystemInfo((prev) => ({
              ...prev,
              userAddress,
            }));

            if (accounts.length > 0) {
              fetchBalances(accounts[0]);
            } else {
              setBalances({
                eth: "0",
                token: "0",
                isLoading: false,
              });
            }
          });

          // Listen for chain changes
          window.ethereum.on("chainChanged", (chainId) => {
            window.location.reload();
          });
        } catch (error) {
          console.error("Error checking Web3:", error);
        }
      }
    };

    detectSystem();
    checkWeb3();

    // Cleanup function
    return () => {
      if (window.ethereum) {
        window.ethereum.removeAllListeners("accountsChanged");
        window.ethereum.removeAllListeners("chainChanged");
      }
    };
  }, []);

  const fetchBalances = async (address) => {
    if (!address || address === "Not connected") return;

    setBalances((prev) => ({
      ...prev,
      isLoading: true,
    }));

    try {
      // Fetch ETH balance
      const ethBalanceHex = await window.ethereum.request({
        method: "eth_getBalance",
        params: [address, "latest"],
      });
      console.log(ethBalanceHex, "Eth Balance Hex");

      const ethBalance = (parseInt(ethBalanceHex, 16) / 1e18).toFixed(4);

      // Fetch token balance using ethers.js v6
      const provider = new ethers.BrowserProvider(window.ethereum);
      const tokenAbi = [
        "function balanceOf(address owner) view returns (uint256)",
        "function decimals() view returns (uint8)",
      ];
      const tokenContract = new ethers.Contract(
        systemInfo.contracts.token,
        tokenAbi,
        provider
      );

      const decimals = await tokenContract.decimals();
      const tokenBalance = await tokenContract.balanceOf(address);
      const formattedTokenBalance = ethers.formatUnits(tokenBalance, decimals);

      // Fetch wallet deposit balance
      const walletAbi = ["function balances(address) view returns (uint256)"];
      const walletContract = new ethers.Contract(
        systemInfo.contracts.wallet,
        walletAbi,
        provider
      );

      // Get the wallet balance using the public balances mapping
      const walletBalance = await walletContract.balances(address);
      const formattedWalletBalance = ethers.formatUnits(
        walletBalance,
        decimals
      );

      setBalances({
        eth: ethBalance,
        token: formattedTokenBalance,
        walletDeposit: formattedWalletBalance,
        isLoading: false,
      });
    } catch (error) {
      console.error("Error fetching balances:", error);
      setBalances((prev) => ({
        ...prev,
        isLoading: false,
      }));
    }
  };

  const mintTokens = async () => {
    if (!systemInfo.userAddress || systemInfo.userAddress === "Not connected") {
      alert("Please connect your wallet first");
      return;
    }

    setIsProcessing(true);

    try {
      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();

      // Wallet contract ABI (only the mint function)
      const walletAbi = ["function mint(uint256 amount) external"];

      const walletContract = new ethers.Contract(
        systemInfo.contracts.wallet,
        walletAbi,
        signer
      );

      // Convert amount to wei (assuming 18 decimals)
      const amount = ethers.parseUnits(mintAmount, 18);

      // Call mint function
      const tx = await walletContract.mint(amount);
      await tx.wait();

      alert(`Successfully minted ${mintAmount} tokens!`);

      // Refresh balances
      fetchBalances(systemInfo.userAddress);
    } catch (error) {
      console.error("Error minting tokens:", error);
      alert("Error minting tokens: " + error.message);
    } finally {
      setIsProcessing(false);
    }
  };

  const transferTokens = async () => {
    if (!systemInfo.userAddress || systemInfo.userAddress === "Not connected") {
      alert("Please connect your wallet first");
      return;
    }

    if (!recipientAddress || !ethers.isAddress(recipientAddress)) {
      alert("Please enter a valid recipient address");
      return;
    }

    setIsProcessing(true);

    try {
      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();

      // Token contract ABI (only the transfer function)
      const tokenAbi = [
        "function transfer(address to, uint256 amount) external returns (bool)",
      ];

      const tokenContract = new ethers.Contract(
        systemInfo.contracts.token,
        tokenAbi,
        signer
      );

      // Convert amount to wei (assuming 18 decimals)
      const amount = ethers.parseUnits(transferAmount, 18);

      // Call transfer function
      const tx = await tokenContract.transfer(recipientAddress, amount);
      await tx.wait();

      alert(
        `Successfully transferred ${transferAmount} tokens to ${recipientAddress}!`
      );

      // Refresh balances
      fetchBalances(systemInfo.userAddress);
    } catch (error) {
      console.error("Error transferring tokens:", error);
      alert("Error transferring tokens: " + error.message);
    } finally {
      setIsProcessing(false);
    }
  };

  const withdrawTokens = async () => {
    if (!systemInfo.userAddress || systemInfo.userAddress === "Not connected") {
      alert("Please connect your wallet first");
      return;
    }

    setIsProcessing(true);

    try {
      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();

      // Wallet contract ABI (only the withdraw function)
      const walletAbi = ["function withdraw(uint256 amount) external"];

      const walletContract = new ethers.Contract(
        systemInfo.contracts.wallet,
        walletAbi,
        signer
      );

      // Convert amount to wei (assuming 18 decimals)
      const amount = ethers.parseUnits(withdrawAmount, 18);

      // Call withdraw function
      const tx = await walletContract.withdraw(amount);
      await tx.wait();

      alert(`Successfully withdrew ${withdrawAmount} tokens!`);

      // Refresh balances
      fetchBalances(systemInfo.userAddress);
    } catch (error) {
      console.error("Error withdrawing tokens:", error);
      alert("Error withdrawing tokens: " + error.message);
    } finally {
      setIsProcessing(false);
    }
  };

  const depositTokens = async () => {
    if (!systemInfo.userAddress || systemInfo.userAddress === "Not connected") {
      alert("Please connect your wallet first");
      return;
    }

    setIsProcessing(true);

    try {
      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();

      // First approve the wallet contract to spend tokens
      const tokenAbi = [
        "function approve(address spender, uint256 amount) external returns (bool)",
      ];

      const tokenContract = new ethers.Contract(
        systemInfo.contracts.token,
        tokenAbi,
        signer
      );

      // Convert amount to wei (assuming 18 decimals)
      const amount = ethers.parseUnits(depositAmount, 18);

      // Approve wallet to spend tokens
      const approvalTx = await tokenContract.approve(
        systemInfo.contracts.wallet,
        amount
      );
      await approvalTx.wait();

      // Then deposit tokens to wallet
      const walletAbi = ["function deposit(uint256 amount) external"];

      const walletContract = new ethers.Contract(
        systemInfo.contracts.wallet,
        walletAbi,
        signer
      );

      // Call deposit function
      const depositTx = await walletContract.deposit(amount);
      await depositTx.wait();

      // Add deposit to history
      const newDeposit = {
        id: Date.now().toString(),
        amount: depositAmount,
        timestamp: new Date().toLocaleString(),
        txHash: depositTx.hash,
      };

      setDeposits((prevDeposits) => [...prevDeposits, newDeposit]);

      alert(`Successfully deposited ${depositAmount} tokens!`);

      // Refresh balances
      fetchBalances(systemInfo.userAddress);
    } catch (error) {
      console.error("Error depositing tokens:", error);
      alert("Error depositing tokens: " + error.message);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800 text-gray-800 dark:text-gray-200">
      <header className="sticky top-0 z-10 bg-gradient-to-r from-blue-500 to-purple-600 text-white shadow-lg py-4 sm:py-6 px-4">
        <div className="container mx-auto">
          <h1 className="text-2xl sm:text-3xl font-bold">
            Fintech ITI Dashboard
          </h1>
          <p className="text-sm sm:text-base mt-1 sm:mt-2 opacity-80">
            Web3 Token Management System
          </p>
        </div>
      </header>

      <main className="container mx-auto px-4 py-6 space-y-8">
        {/* System Information Section */}
        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
          {/* Device Information */}
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-md hover:shadow-lg transition-shadow p-5 border border-gray-200 dark:border-gray-700">
            <h2 className="text-xl font-semibold mb-4 flex items-center">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-5 w-5 mr-2 text-blue-500"
                viewBox="0 0 20 20"
                fill="currentColor"
              >
                <path
                  fillRule="evenodd"
                  d="M3 5a2 2 0 012-2h10a2 2 0 012 2v8a2 2 0 01-2 2h-2.22l.123.489.804.804A1 1 0 0113 18H7a1 1 0 01-.707-1.707l.804-.804L7.22 15H5a2 2 0 01-2-2V5zm5.771 7H5V5h10v7H8.771z"
                  clipRule="evenodd"
                />
              </svg>
              Device Information
            </h2>
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-gray-600 dark:text-gray-400">
                  Operating System:
                </span>
                <span className="font-medium">{systemInfo.os}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600 dark:text-gray-400">
                  Browser:
                </span>
                <span className="font-medium">{systemInfo.browser}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600 dark:text-gray-400">
                  Node Version:
                </span>
                <span className="font-medium">{systemInfo.nodeVersion}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600 dark:text-gray-400">
                  Next.js Version:
                </span>
                <span className="font-medium">{systemInfo.nextVersion}</span>
              </div>
            </div>
          </div>

          {/* Web3 Information */}
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-md hover:shadow-lg transition-shadow p-5 border border-gray-200 dark:border-gray-700">
            <h2 className="text-xl font-semibold mb-4 flex items-center">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-5 w-5 mr-2 text-purple-500"
                viewBox="0 0 20 20"
                fill="currentColor"
              >
                <path
                  fillRule="evenodd"
                  d="M4 4a2 2 0 00-2 2v4a2 2 0 002 2V6h10a2 2 0 00-2-2H4zm2 6a2 2 0 012-2h8a2 2 0 012 2v4a2 2 0 01-2 2H8a2 2 0 01-2-2v-4zm6 4a2 2 0 100-4 2 2 0 000 4z"
                  clipRule="evenodd"
                />
              </svg>
              Web3 Information
            </h2>
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-gray-600 dark:text-gray-400">
                  Connection Status:
                </span>
                <span
                  className={`font-medium ${
                    systemInfo.userAddress !== "Not connected"
                      ? "text-green-500"
                      : "text-red-500"
                  }`}
                >
                  {systemInfo.userAddress !== "Not connected"
                    ? "Connected"
                    : "Not Connected"}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600 dark:text-gray-400">
                  Network:
                </span>
                <span className="font-medium">{systemInfo.network}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600 dark:text-gray-400">
                  Chain ID:
                </span>
                <span className="font-medium">{systemInfo.chainId}</span>
              </div>
              <div className="flex flex-col">
                <span className="text-gray-600 dark:text-gray-400 mb-1">
                  Address:
                </span>
                <span className="font-medium text-sm break-all">
                  {systemInfo.userAddress}
                </span>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              {systemInfo.userAddress === "Not connected" ? (
                <button
                  onClick={connectMetaMask}
                  className="bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white px-4 py-2 rounded-lg shadow transition-all flex items-center"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="h-5 w-5 mr-2"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                  >
                    <path
                      fillRule="evenodd"
                      d="M3.172 5.172a4 4 0 015.656 0L10 6.343l1.172-1.171a4 4 0 115.656 5.656L10 17.657l-6.828-6.829a4 4 0 010-5.656z"
                      clipRule="evenodd"
                    />
                  </svg>
                  Connect MetaMask
                </button>
              ) : (
                <>
                  <button
                    onClick={disconnectMetaMask}
                    className="bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white px-4 py-2 rounded-lg shadow transition-all flex items-center"
                  >
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      className="h-5 w-5 mr-2"
                      viewBox="0 0 20 20"
                      fill="currentColor"
                    >
                      <path
                        fillRule="evenodd"
                        d="M13.477 14.89A6 6 0 015.11 6.524l8.367 8.368zm1.414-1.414L6.524 5.11a6 6 0 018.367 8.367zM18 10a8 8 0 11-16 0 8 8 0 0116 0z"
                        clipRule="evenodd"
                      />
                    </svg>
                    Disconnect
                  </button>
                  <button
                    onClick={() => fetchBalances(systemInfo.userAddress)}
                    className="bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white px-4 py-2 rounded-lg shadow transition-all flex items-center"
                    disabled={balances.isLoading}
                  >
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      className={`h-5 w-5 mr-2 ${
                        balances.isLoading ? "animate-spin" : ""
                      }`}
                      viewBox="0 0 20 20"
                      fill="currentColor"
                    >
                      <path
                        fillRule="evenodd"
                        d="M4 2a1 1 0 011 1v2.101a7.002 7.002 0 0111.601 2.566 1 1 0 11-1.885.666A5.002 5.002 0 005.999 7H9a1 1 0 010 2H4a1 1 0 01-1-1V3a1 1 0 011-1zm.008 9.057a1 1 0 011.276.61A5.002 5.002 0 0014.001 13H11a1 1 0 110-2h5a1 1 0 011 1v5a1 1 0 11-2 0v-2.101a7.002 7.002 0 01-11.601-2.566 1 1 0 01.61-1.276z"
                        clipRule="evenodd"
                      />
                    </svg>
                    {balances.isLoading ? "Refreshing..." : "Refresh Balances"}
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Balances */}
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-md hover:shadow-lg transition-shadow p-5 border border-gray-200 dark:border-gray-700">
            <h2 className="text-xl font-semibold mb-4 flex items-center">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-5 w-5 mr-2 text-green-500"
                viewBox="0 0 20 20"
                fill="currentColor"
              >
                <path d="M8.433 7.418c.155-.103.346-.196.567-.267v1.698a2.305 2.305 0 01-.567-.267C8.07 8.34 8 8.114 8 8c0-.114.07-.34.433-.582zM11 12.849v-1.698c.22.071.412.164.567.267.364.243.433.468.433.582 0 .114-.07.34-.433.582a2.305 2.305 0 01-.567.267z" />
                <path
                  fillRule="evenodd"
                  d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-13a1 1 0 10-2 0v.092a4.535 4.535 0 00-1.676.662C6.602 6.234 6 7.009 6 8c0 .99.602 1.765 1.324 2.246.48.32 1.054.545 1.676.662v1.941c-.391-.127-.68-.317-.843-.504a1 1 0 10-1.51 1.31c.562.649 1.413 1.076 2.353 1.253V15a1 1 0 102 0v-.092a4.535 4.535 0 001.676-.662C13.398 13.766 14 12.991 14 12c0-.99-.602-1.765-1.324-2.246A4.535 4.535 0 0011 9.092V7.151c.391.127.68.317.843.504a1 1 0 101.511-1.31c-.563-.649-1.413-1.076-2.354-1.253V5z"
                  clipRule="evenodd"
                />
              </svg>
              Balances
            </h2>
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-gray-600 dark:text-gray-400">
                  ETH Balance:
                </span>
                <span className="font-medium">{balances.eth} ETH</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600 dark:text-gray-400">
                  Token Balance:
                </span>
                <span className="font-medium">{balances.token} ITI</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600 dark:text-gray-400">
                  Wallet Deposit:
                </span>
                <span className="font-medium">
                  {balances.walletDeposit} ITI
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Token Operations Section */}
        {systemInfo.userAddress !== "Not connected" && (
          <section className="bg-white dark:bg-gray-800 rounded-xl shadow-md p-5 border border-gray-200 dark:border-gray-700">
            <h2 className="text-xl font-semibold mb-6 flex items-center">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-6 w-6 mr-2 text-indigo-500"
                viewBox="0 0 20 20"
                fill="currentColor"
              >
                <path d="M13 7H7v6h6V7z" />
                <path
                  fillRule="evenodd"
                  d="M7 2a1 1 0 012 0v1h2V2a1 1 0 112 0v1h2a2 2 0 012 2v2h1a1 1 0 110 2h-1v2h1a1 1 0 110 2h-1v2a2 2 0 01-2 2h-2v1a1 1 0 11-2 0v-1H9v1a1 1 0 11-2 0v-1H5a2 2 0 01-2-2v-2H2a1 1 0 110-2h1V9H2a1 1 0 010-2h1V5a2 2 0 012-2h2V2zM5 5h10v10H5V5z"
                  clipRule="evenodd"
                />
              </svg>
              Token Operations
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Mint Tokens */}
              <div className="bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/30 dark:to-blue-800/30 p-4 rounded-lg border border-blue-200 dark:border-blue-800">
                <h3 className="text-lg font-medium text-blue-700 dark:text-blue-300 mb-3 flex items-center">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="h-5 w-5 mr-2"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                  >
                    <path d="M4 4a2 2 0 00-2 2v1h16V6a2 2 0 00-2-2H4z" />
                    <path
                      fillRule="evenodd"
                      d="M18 9H2v5a2 2 0 002 2h12a2 2 0 002-2V9zM4 13a1 1 0 011-1h1a1 1 0 110 2H5a1 1 0 01-1-1zm5-1a1 1 0 100 2h1a1 1 0 100-2H9z"
                      clipRule="evenodd"
                    />
                  </svg>
                  Mint Tokens
                </h3>
                <div className="space-y-4">
                  <div>
                    <label
                      htmlFor="mintAmount"
                      className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1"
                    >
                      Amount to Mint
                    </label>
                    <input
                      type="number"
                      id="mintAmount"
                      value={mintAmount}
                      onChange={(e) => setMintAmount(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700"
                      placeholder="Enter amount"
                    />
                  </div>
                  <button
                    onClick={mintTokens}
                    disabled={isProcessing}
                    className="w-full bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white py-2 px-4 rounded-md shadow transition-all flex items-center justify-center disabled:opacity-70"
                  >
                    {isProcessing ? (
                      <>
                        <svg
                          className="animate-spin -ml-1 mr-2 h-4 w-4 text-white"
                          xmlns="http://www.w3.org/2000/svg"
                          fill="none"
                          viewBox="0 0 24 24"
                        >
                          <circle
                            className="opacity-25"
                            cx="12"
                            cy="12"
                            r="10"
                            stroke="currentColor"
                            strokeWidth="4"
                          ></circle>
                          <path
                            className="opacity-75"
                            fill="currentColor"
                            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                          ></path>
                        </svg>
                        Processing...
                      </>
                    ) : (
                      <>
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          className="h-5 w-5 mr-2"
                          viewBox="0 0 20 20"
                          fill="currentColor"
                        >
                          <path
                            fillRule="evenodd"
                            d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-11a1 1 0 10-2 0v2H7a1 1 0 100 2h2v2a1 1 0 102 0v-2h2a1 1 0 100-2h-2V7z"
                            clipRule="evenodd"
                          />
                        </svg>
                        Mint Tokens
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Transfer Tokens */}
              <div className="bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-900/30 dark:to-purple-800/30 p-4 rounded-lg border border-purple-200 dark:border-purple-800">
                <h3 className="text-lg font-medium text-purple-700 dark:text-purple-300 mb-3 flex items-center">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="h-5 w-5 mr-2"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                  >
                    <path d="M8 5a1 1 0 100 2h5.586l-1.293 1.293a1 1 0 001.414 1.414l3-3a1 1 0 000-1.414l-3-3a1 1 0 10-1.414 1.414L13.586 5H8zM12 15a1 1 0 100-2H6.414l1.293-1.293a1 1 0 10-1.414-1.414l-3 3a1 1 0 000 1.414l3 3a1 1 0 001.414-1.414L6.414 15H12z" />
                  </svg>
                  Transfer Tokens
                </h3>
                <div className="space-y-4">
                  <div>
                    <label
                      htmlFor="recipientAddress"
                      className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1"
                    >
                      Recipient Address
                    </label>
                    <input
                      type="text"
                      id="recipientAddress"
                      value={recipientAddress}
                      onChange={(e) => setRecipientAddress(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500 bg-white dark:bg-gray-700"
                      placeholder="0x..."
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="transferAmount"
                      className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1"
                    >
                      Amount to Transfer
                    </label>
                    <input
                      type="number"
                      id="transferAmount"
                      value={transferAmount}
                      onChange={(e) => setTransferAmount(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500 bg-white dark:bg-gray-700"
                      placeholder="Enter amount"
                    />
                  </div>
                  <button
                    onClick={transferTokens}
                    disabled={isProcessing}
                    className="w-full bg-gradient-to-r from-purple-500 to-purple-600 hover:from-purple-600 hover:to-purple-700 text-white py-2 px-4 rounded-md shadow transition-all flex items-center justify-center disabled:opacity-70"
                  >
                    {isProcessing ? (
                      <>
                        <svg
                          className="animate-spin -ml-1 mr-2 h-4 w-4 text-white"
                          xmlns="http://www.w3.org/2000/svg"
                          fill="none"
                          viewBox="0 0 24 24"
                        >
                          <circle
                            className="opacity-25"
                            cx="12"
                            cy="12"
                            r="10"
                            stroke="currentColor"
                            strokeWidth="4"
                          ></circle>
                          <path
                            className="opacity-75"
                            fill="currentColor"
                            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                          ></path>
                        </svg>
                        Processing...
                      </>
                    ) : (
                      <>
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          className="h-5 w-5 mr-2"
                          viewBox="0 0 20 20"
                          fill="currentColor"
                        >
                          <path d="M8 5a1 1 0 100 2h5.586l-1.293 1.293a1 1 0 001.414 1.414l3-3a1 1 0 000-1.414l-3-3a1 1 0 10-1.414 1.414L13.586 5H8zM12 15a1 1 0 100-2H6.414l1.293-1.293a1 1 0 10-1.414-1.414l-3 3a1 1 0 000 1.414l3 3a1 1 0 001.414-1.414L6.414 15H12z" />
                        </svg>
                        Transfer Tokens
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Deposit Tokens */}
              <div className="bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/30 dark:to-blue-800/30 p-4 rounded-lg border border-blue-200 dark:border-blue-800">
                <h3 className="text-lg font-medium text-blue-700 dark:text-blue-300 mb-3 flex items-center">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="h-5 w-5 mr-2"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                  >
                    <path
                      fillRule="evenodd"
                      d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-11a1 1 0 10-2 0v2H7a1 1 0 100 2h2v2a1 1 0 102 0v-2h2a1 1 0 100-2h-2V7z"
                      clipRule="evenodd"
                    />
                  </svg>
                  Deposit Tokens
                </h3>

                {/* Deposits Table */}
                <div className="mb-4 overflow-x-auto">
                  <h4 className="text-md font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Deposit History
                  </h4>
                  <table className="min-w-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden">
                    <thead className="bg-gray-50 dark:bg-gray-700">
                      <tr>
                        <th className="py-2 px-4 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                          Amount
                        </th>
                        <th className="py-2 px-4 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                          Time
                        </th>
                        <th className="py-2 px-4 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                          Transaction
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                      {deposits.length > 0 ? (
                        deposits.map((deposit) => (
                          <tr
                            key={deposit.id}
                            className="hover:bg-gray-50 dark:hover:bg-gray-700"
                          >
                            <td className="py-2 px-4 text-sm text-gray-900 dark:text-gray-100">
                              {deposit.amount} ITI
                            </td>
                            <td className="py-2 px-4 text-sm text-gray-500 dark:text-gray-400">
                              {deposit.timestamp}
                            </td>
                            <td className="py-2 px-4 text-sm text-blue-500">
                              <a
                                href={`https://sepolia.etherscan.io/tx/${deposit.txHash}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="hover:underline"
                              >
                                {deposit.txHash.substring(0, 8)}...
                              </a>
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td
                            colSpan="3"
                            className="py-4 px-4 text-sm text-center text-gray-500 dark:text-gray-400"
                          >
                            No deposits yet. Make a deposit to see it here.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
                <div className="space-y-4">
                  <div>
                    <label
                      htmlFor="depositAmount"
                      className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1"
                    >
                      Amount to Deposit
                    </label>
                    <input
                      type="number"
                      id="depositAmount"
                      value={depositAmount}
                      onChange={(e) => setDepositAmount(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700"
                      placeholder="Enter amount"
                    />
                  </div>
                  <button
                    onClick={depositTokens}
                    disabled={isProcessing}
                    className="w-full bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white py-2 px-4 rounded-md shadow transition-all flex items-center justify-center disabled:opacity-70"
                  >
                    {isProcessing ? (
                      <>
                        <svg
                          className="animate-spin -ml-1 mr-2 h-4 w-4 text-white"
                          xmlns="http://www.w3.org/2000/svg"
                          fill="none"
                          viewBox="0 0 24 24"
                        >
                          <circle
                            className="opacity-25"
                            cx="12"
                            cy="12"
                            r="10"
                            stroke="currentColor"
                            strokeWidth="4"
                          ></circle>
                          <path
                            className="opacity-75"
                            fill="currentColor"
                            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                          ></path>
                        </svg>
                        Processing...
                      </>
                    ) : (
                      <>
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          className="h-5 w-5 mr-2"
                          viewBox="0 0 20 20"
                          fill="currentColor"
                        >
                          <path
                            fillRule="evenodd"
                            d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-11a1 1 0 10-2 0v2H7a1 1 0 100 2h2v2a1 1 0 102 0v-2h2a1 1 0 100-2h-2V7z"
                            clipRule="evenodd"
                          />
                        </svg>
                        Deposit Tokens
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Withdraw Tokens */}
              <div className="bg-gradient-to-br from-green-50 to-green-100 dark:from-green-900/30 dark:to-green-800/30 p-4 rounded-lg border border-green-200 dark:border-green-800">
                <h3 className="text-lg font-medium text-green-700 dark:text-green-300 mb-3 flex items-center">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="h-5 w-5 mr-2"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                  >
                    <path
                      fillRule="evenodd"
                      d="M5 2a2 2 0 00-2 2v14l3.5-2 3.5 2 3.5-2 3.5 2V4a2 2 0 00-2-2H5zm4.707 3.707a1 1 0 00-1.414-1.414l-3 3a1 1 0 000 1.414l3 3a1 1 0 001.414-1.414L8.414 9H10a3 3 0 013 3v1a1 1 0 102 0v-1a5 5 0 00-5-5H8.414l1.293-1.293z"
                      clipRule="evenodd"
                    />
                  </svg>
                  Withdraw Tokens
                </h3>
                <div className="space-y-4">
                  <div>
                    <label
                      htmlFor="withdrawAmount"
                      className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1"
                    >
                      Amount to Withdraw
                    </label>
                    <input
                      type="number"
                      id="withdrawAmount"
                      value={withdrawAmount}
                      onChange={(e) => setWithdrawAmount(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 bg-white dark:bg-gray-700"
                      placeholder="Enter amount"
                    />
                  </div>
                  <button
                    onClick={withdrawTokens}
                    disabled={isProcessing}
                    className="w-full bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white py-2 px-4 rounded-md shadow transition-all flex items-center justify-center disabled:opacity-70"
                  >
                    {isProcessing ? (
                      <>
                        <svg
                          className="animate-spin -ml-1 mr-2 h-4 w-4 text-white"
                          xmlns="http://www.w3.org/2000/svg"
                          fill="none"
                          viewBox="0 0 24 24"
                        >
                          <circle
                            className="opacity-25"
                            cx="12"
                            cy="12"
                            r="10"
                            stroke="currentColor"
                            strokeWidth="4"
                          ></circle>
                          <path
                            className="opacity-75"
                            fill="currentColor"
                            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                          ></path>
                        </svg>
                        Processing...
                      </>
                    ) : (
                      <>
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          className="h-5 w-5 mr-2"
                          viewBox="0 0 20 20"
                          fill="currentColor"
                        >
                          <path
                            fillRule="evenodd"
                            d="M5 2a2 2 0 00-2 2v14l3.5-2 3.5 2 3.5-2 3.5 2V4a2 2 0 00-2-2H5zm4.707 3.707a1 1 0 00-1.414-1.414l-3 3a1 1 0 000 1.414l3 3a1 1 0 001.414-1.414L8.414 9H10a3 3 0 013 3v1a1 1 0 102 0v-1a5 5 0 00-5-5H8.414l1.293-1.293z"
                            clipRule="evenodd"
                          />
                        </svg>
                        Withdraw Tokens
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Contract Addresses */}
        <section className="bg-white dark:bg-gray-800 rounded-xl shadow-md p-5 border border-gray-200 dark:border-gray-700">
          <h2 className="text-xl font-semibold mb-4 flex items-center">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-5 w-5 mr-2 text-yellow-500"
              viewBox="0 0 20 20"
              fill="currentColor"
            >
              <path
                fillRule="evenodd"
                d="M12.316 3.051a1 1 0 01.633 1.265l-4 12a1 1 0 11-1.898-.632l4-12a1 1 0 011.265-.633zM5.707 6.293a1 1 0 010 1.414L3.414 10l2.293 2.293a1 1 0 11-1.414 1.414l-3-3a1 1 0 010-1.414l3-3a1 1 0 011.414 0zm8.586 0a1 1 0 011.414 0l3 3a1 1 0 010 1.414l-3 3a1 1 0 11-1.414-1.414L16.586 10l-2.293-2.293a1 1 0 010-1.414z"
                clipRule="evenodd"
              />
            </svg>
            Contract Addresses
          </h2>
          <div className="space-y-3">
            <div className="flex flex-col">
              <span className="text-gray-600 dark:text-gray-400 mb-1">
                Token Contract:
              </span>
              <code className="bg-gray-100 dark:bg-gray-700 px-2 py-1 rounded text-sm break-all">
                {systemInfo.contracts.token}
              </code>
            </div>
            <div className="flex flex-col">
              <span className="text-gray-600 dark:text-gray-400 mb-1">
                Wallet Contract:
              </span>
              <code className="bg-gray-100 dark:bg-gray-700 px-2 py-1 rounded text-sm break-all">
                {systemInfo.contracts.wallet}
              </code>
            </div>
          </div>
        </section>

        {/* Project Information */}
        <section className="bg-white dark:bg-gray-800 rounded-xl shadow-md p-5 border border-gray-200 dark:border-gray-700">
          <h2 className="text-xl font-semibold mb-4 flex items-center">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-5 w-5 mr-2 text-indigo-500"
              viewBox="0 0 20 20"
              fill="currentColor"
            >
              <path
                fillRule="evenodd"
                d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
                clipRule="evenodd"
              />
            </svg>
            Project Information
          </h2>
          <div className="prose dark:prose-invert max-w-none">
            <p>
              This is a demo project for the Fintech ITI course. It demonstrates
              how to interact with Ethereum smart contracts using ethers.js and
              Next.js.
            </p>
            <p>
              The project includes functionality for connecting to MetaMask,
              viewing balances, and performing token operations such as minting,
              transferring, and withdrawing.
            </p>
          </div>
        </section>
      </main>

      <footer className="bg-gray-800 text-gray-300 py-4 text-center text-sm">
        &copy; {new Date().getFullYear()} Fintech ITI. All rights reserved.
      </footer>
    </div>
  );
}
