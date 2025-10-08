import React, { useEffect, useState } from "react";
import { ethers } from "ethers";
import { CONTRACT_ADDRESS } from "./config";
import BuilderPayABI from "./BuilderPayABI.json";
import "./App.css";

function App() {
  const [contract, setContract] = useState(null);
  const [account, setAccount] = useState(null);
  const [builderName, setBuilderName] = useState("");
  const [builderProject, setBuilderProject] = useState("");
  const [donateAmount, setDonateAmount] = useState("");
  const [builders, setBuilders] = useState([]);
  const [totalFunds, setTotalFunds] = useState("0");
  const [transactions, setTransactions] = useState([]);

  useEffect(() => {
    const init = async () => {
      if (window.ethereum) {
        const accounts = await window.ethereum.request({ method: "eth_requestAccounts" });
        setAccount(accounts[0]);
        const provider = new ethers.BrowserProvider(window.ethereum);
        const signer = await provider.getSigner();
        const contr = new ethers.Contract(CONTRACT_ADDRESS, BuilderPayABI, signer);
        setContract(contr);
        await loadBuilders(contr);
        await loadTotalFunds(contr);
        await loadTransactions(contr);
      } else {
        alert("Please install MetaMask!");
      }
    };
    init();
  }, []);

  // Load builders
  const loadBuilders = async (contr) => {
    const count = await contr.getBuilderCount();
    const tempBuilders = [];
    for (let i = 0; i < count; i++) {
      const b = await contr.builders(i);
      tempBuilders.push({
        wallet: b.wallet,
        name: b.name,
        project: b.project,
        totalReceived: ethers.formatEther(b.totalReceived),
      });
    }
    setBuilders(tempBuilders);
  };

  // Load total funds raised
  const loadTotalFunds = async (contr) => {
    try {
      let total = ethers.parseEther("0");
      const count = await contr.getBuilderCount();
      for (let i = 0; i < count; i++) {
        const b = await contr.builders(i);
        total += b.totalReceived;
      }
      setTotalFunds(ethers.formatEther(total));
    } catch (err) {
      console.error(err);
    }
  };

  // Load transaction history
  const loadTransactions = async (contr) => {
    try {
      const txCount = await contr.getTransactionCount();
      const txs = [];
      for (let i = 0; i < txCount; i++) {
        const t = await contr.transactions(i);
        txs.push({
          donor: t.donor,
          builder: t.builder,
          amount: ethers.formatEther(t.amount),
          timestamp: new Date(t.timestamp * 1000).toLocaleString(),
        });
      }
      setTransactions(txs.reverse()); // latest first
    } catch (err) {
      console.error(err);
    }
  };

  // Register builder
  const registerBuilder = async () => {
    if (!builderName || !builderProject) return alert("Fill all fields");
    try {
      const tx = await contract.registerBuilder(account, builderName, builderProject);
      await tx.wait();
      alert("Builder registered!");
      setBuilderName("");
      setBuilderProject("");
      loadBuilders(contract);
      loadTotalFunds(contract);
    } catch (err) {
      console.error(err);
      alert("Registration failed");
    }
  };

  // Donate to builder
  const donate = async (builderWallet) => {
    if (!donateAmount) return alert("Enter amount");
    try {
      const tx = await contract.donateToBuilder(builderWallet, {
        value: ethers.parseEther(donateAmount),
      });
      await tx.wait();
      alert("Donation successful!");
      setDonateAmount("");
      loadBuilders(contract);
      loadTotalFunds(contract);
      loadTransactions(contract);
    } catch (err) {
      console.error(err);
      alert("Donation failed");
    }
  };

  return (
    <div className="app-container">
      <h1>BuilderPay SDG Dashboard</h1>
      <p className="account">Connected Account: {account}</p>
      <h2>Total Funds Raised: {totalFunds} ETH</h2>

      <div className="card">
        <h2>Register Builder</h2>
        <input
          type="text"
          placeholder="Builder Name"
          value={builderName}
          onChange={(e) => setBuilderName(e.target.value)}
        />
        <input
          type="text"
          placeholder="Project Name"
          value={builderProject}
          onChange={(e) => setBuilderProject(e.target.value)}
        />
        <button onClick={registerBuilder}>Register</button>
      </div>

      <div className="card">
        <h2>Builders List</h2>
        {builders.length === 0 && <p>No builders registered yet.</p>}
        {builders.map((b, index) => (
          <div key={index} className="builder-card">
            <p><strong>Name:</strong> {b.name}</p>
            <p><strong>Project:</strong> {b.project}</p>
            <p><strong>Total Received:</strong> {b.totalReceived} ETH</p>
            <input
              type="text"
              placeholder="Amount in ETH"
              value={donateAmount}
              onChange={(e) => setDonateAmount(e.target.value)}
            />
            <button onClick={() => donate(b.wallet)}>Donate</button>
          </div>
        ))}
      </div>

      <div className="card">
        <h2>Transaction History</h2>
        {transactions.length === 0 && <p>No transactions yet.</p>}
        {transactions.map((tx, index) => (
          <div key={index} className="builder-card">
            <p><strong>Donor:</strong> {tx.donor}</p>
            <p><strong>Builder:</strong> {tx.builder}</p>
            <p><strong>Amount:</strong> {tx.amount} ETH</p>
            <p><strong>Timestamp:</strong> {tx.timestamp}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export default App;

