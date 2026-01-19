import React, { useState, useContext, useEffect } from 'react';
import { motion, useAnimation } from 'framer-motion';
import { WalletContext } from '../contexts/WalletContext';
import { mintBCT, getAvailableTCO2, getTransactionHistory, getFirmBCTBalance } from '../utils/blockchain2';
import { useInView } from 'react-intersection-observer';
import { Line, Pie } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  ArcElement,
  Title,
  Tooltip,
  Legend
);

function Mint() {
  const { walletAddress } = useContext(WalletContext);
  const [firmAddress, setFirmAddress] = useState(walletAddress || '');
  const [tiers, setTiers] = useState({
    Platinum: 0,
    Gold: 0,
    Silver: 0,
    Bronze: 0,
    Grey: 0,
  });
  const [status, setStatus] = useState(null);
  const [results, setResults] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [availableTCO2, setAvailableTCO2] = useState(null);
  const [bctBalance, setBctBalance] = useState(null);
  const [transactionHistory, setTransactionHistory] = useState([]);
  const controls = useAnimation();
  const [historyRef, historyInView] = useInView({ triggerOnce: true, threshold: 0.1 });

  // Enhanced fake market data for ticker with more crypto flair
  const [marketData, setMarketData] = useState([
    'BCT: $12.34 +2.5% | 24h Vol: 1.2M | MCAP: $150M',
    'USDC/BCT: 0.0812 -1.3% | Liquidity: $5.6M | TVL: $20M',
    'TCO2 Pool: 10,234 TCO2 | Depth: $3.2M | APR: 15.7%',
    'ETH/BCT Pair: 0.0034 +0.8% | Vol: 500K | Slippage: 0.5%',
  ]);

  // Fake trade alerts with more variety
  const [tradeAlerts, setTradeAlerts] = useState([
    '🚀 100 BCT minted @ $12.34',
    '💎 50 Platinum TCO2 traded @ $15.67',
    '🔄 200 BCT swapped for USDC @ 0.082',
    '📈 Large buy: 500 BCT @ $12.45',
    '🔥 Burn: 100 TCO2 retired',
  ]);

  useEffect(() => {
    setFirmAddress(walletAddress || '');
    if (walletAddress) {
      fetchAvailableTCO2(walletAddress);
      fetchTransactionHistory(walletAddress);
      fetchBCTBalance(walletAddress);
    }
    // Simulate live market updates like DEX Screener
    const interval = setInterval(() => {
      setMarketData(prev => prev.map(item => {
        const randChange = (Math.random() * 2 - 1).toFixed(2);
        return item.replace(/([+-]?\d+\.\d+%)/, `${randChange > 0 ? '+' : ''}${randChange}%`);
      }));
      setTradeAlerts(prev => [...prev.slice(1), `🔔 New trade: ${Math.floor(Math.random() * 1000)} BCT @ $${(Math.random() * 5 + 10).toFixed(2)}`]);
    }, 5000);
    return () => clearInterval(interval);
  }, [walletAddress]);

  useEffect(() => {
    if (historyInView && walletAddress) {
      fetchTransactionHistory(walletAddress);
    }
  }, [historyInView, walletAddress]);

  const fetchAvailableTCO2 = async (address) => {
    try {
      const result = await getAvailableTCO2(address);
      if (result.success) {
        setAvailableTCO2(result.data);
      } else {
        setStatus({ type: 'error', message: result.error });
      }
    } catch (error) {
      setStatus({ type: 'error', message: `Error fetching available TCO2: ${error.message}` });
    }
  };

  const fetchBCTBalance = async (address) => {
    try {
      const result = await getFirmBCTBalance(address);
      if (result.success) {
        setBctBalance(result.data);
      } else {
        setStatus({ type: 'error', message: result.error });
      }
    } catch (error) {
      setStatus({ type: 'error', message: `Error fetching BCT balance: ${error.message}` });
    }
  };

  const fetchTransactionHistory = async (address) => {
    try {
      const result = await getTransactionHistory();
      if (result.success) {
        const mintTxs = result.data.filter((tx) => tx.type === 'Mint');
        setTransactionHistory(mintTxs);
      } else {
        setStatus({ type: 'error', message: result.error });
      }
    } catch (error) {
      setStatus({ type: 'error', message: `Error fetching transaction history: ${error.message}` });
    }
  };

  const handleTierChange = (tier, value) => {
    setTiers((prev) => ({ ...prev, [tier]: Math.max(0, parseInt(value) || 0) }));
  };

  const handleMint = async () => {
    if (!walletAddress) {
      setStatus({ type: 'error', message: 'Connect a wallet to proceed' });
      return;
    }
    setIsLoading(true);
    setStatus(null);
    setResults(null);
    try {
      const result = await mintBCT(firmAddress, tiers);
      const calculatedBCT = (
        150 * (tiers.Platinum || 0) +
        125 * (tiers.Gold || 0) +
        100 * (tiers.Silver || 0) +
        75 * (tiers.Bronze || 0) +
        50 * (tiers.Grey || 0)
      );
      setStatus({ 
        type: result.status, 
        message: `Successfully minted: ${calculatedBCT} BCT`
      });
      setResults(result.results);
      controls.start({ scale: [1, 1.2, 1], transition: { duration: 0.3 } });
      await Promise.all([
        fetchAvailableTCO2(firmAddress),
        fetchTransactionHistory(firmAddress),
        fetchBCTBalance(firmAddress)
      ]);
      // Add new alert on success
      setTradeAlerts(prev => [...prev, `🎉 You minted ${calculatedBCT} BCT!`]);
    } catch (error) {
      setStatus({ type: 'error', message: `Error: ${error.message}` });
    } finally {
      setIsLoading(false);
    }
  };

  const resetFirmAddress = () => {
    setFirmAddress(walletAddress || '');
    setStatus(null);
  };

  // Prepare chart data with more dynamic colors and options
  const bctMintedOverTime = {
    labels: transactionHistory.map((tx) => new Date(tx.timestamp).toLocaleDateString()),
    datasets: [
      {
        label: 'BCT Minted',
        data: transactionHistory.map((tx) => tx.amount),
        borderColor: 'rgba(34, 197, 94, 1)',
        backgroundColor: 'rgba(34, 197, 94, 0.2)',
        fill: true,
        tension: 0.4,
        pointBackgroundColor: 'rgba(255, 255, 255, 1)',
        pointBorderColor: 'rgba(34, 197, 94, 1)',
        pointRadius: 5,
        pointHoverRadius: 8,
      },
    ],
  };

  const tco2ByTier = {
    labels: ['Platinum', 'Gold', 'Silver', 'Bronze', 'Grey'],
    datasets: [
      {
        label: 'TCO2 Used by Tier',
        data: ['Platinum', 'Gold', 'Silver', 'Bronze', 'Grey'].map(
          (tier) =>
            transactionHistory
              .filter((tx) => tx.detail && tx.detail.includes(tier))
              .reduce((sum, tx) => sum + (tx.secondaryAmount || 0), 0)
        ),
        backgroundColor: [
          'rgba(229, 228, 226, 0.8)', // Platinum
          'rgba(255, 215, 0, 0.8)',   // Gold
          'rgba(192, 192, 192, 0.8)', // Silver
          'rgba(205, 127, 50, 0.8)',  // Bronze
          'rgba(128, 128, 128, 0.8)', // Grey
        ],
        borderColor: 'rgba(34, 197, 94, 1)',
        borderWidth: 1,
        hoverOffset: 10,
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    plugins: {
      legend: { position: 'top', labels: { color: 'rgba(209, 213, 219, 1)', font: { family: 'monospace' } } },
      title: { display: true, color: 'rgba(209, 213, 219, 1)', font: { size: 16, family: 'monospace' } },
      tooltip: { backgroundColor: 'rgba(0,0,0,0.8)', titleFont: { family: 'monospace' }, bodyFont: { family: 'monospace' } },
    },
    scales: {
      x: { ticks: { color: 'rgba(209, 213, 219, 1)', font: { family: 'monospace' } }, grid: { color: 'rgba(75, 85, 99, 0.2)' } },
      y: { ticks: { color: 'rgba(209, 213, 219, 1)', font: { family: 'monospace' } }, grid: { color: 'rgba(75, 85, 99, 0.2)' } },
    },
    animation: {
      duration: 2000,
      easing: 'easeInOutCubic',
    },
  };

  return (

    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.8 }}
      className="min-h-screen bg-gradient-to-br from-gray-950 via-green-950 to-blue-950 pt-20 relative overflow-hidden font-mono"
    >
      {/* Enhanced Background Effects - More particles, neon grid, cyberpunk vibe */}
      <div className="absolute inset-0 bg-[url('https://source.unsplash.com/random/1920x1080/?cyberpunk,neon')] opacity-5 bg-cover bg-center mix-blend-overlay" />
      <div className="absolute inset-0 pointer-events-none">
        {[...Array(50)].map((_, i) => (
          <div
            key={i}
            className="absolute bg-green-400/30 rounded-full blur-sm animate-float"
            style={{
              width: `${Math.random() * 20 + 5}px`,
              height: `${Math.random() * 20 + 5}px`,
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
              animationDelay: `${Math.random() * 5}s`,
              animationDuration: `${Math.random() * 15 + 10}s`,
            }}
          />
        ))}
        {/* Neon Hexagon Grid */}
        <div className="absolute inset-0 opacity-15 grid grid-cols-12 grid-rows-12 gap-4">
          {[...Array(144)].map((_, i) => (
            <div
              key={i}
              className="border border-green-500/20 rounded-[12px] rotate-45 animate-pulse-neon"
              style={{
                animationDelay: `${Math.random() * 5}s`,
                boxShadow: Math.random() > 0.7 ? '0 0 10px rgba(34,197,94,0.5)' : 'none',
              }}
            />
          ))}
        </div>
      </div>

      {/* Enhanced Market Ticker - Faster, more items, neon glow */}
      <div className="bg-gray-900/90 backdrop-blur-lg border-b border-green-500/50 py-3 overflow-hidden shadow-[0_0_20px_rgba(34,197,94,0.3)]">
        <motion.div
          animate={{ x: ['0%', '-100%'] }}
          transition={{ repeat: Infinity, duration: 30, ease: 'linear' }}
          className="flex space-x-12 whitespace-nowrap text-green-300 text-sm font-mono uppercase tracking-wider"
        >
          {marketData.map((item, index) => (
            <span key={index} className="animate-glow-text">{item}</span>
          ))}
          {marketData.map((item, index) => (
            <span key={`dup-${index}`} className="animate-glow-text">{item}</span>
          ))}
        </motion.div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* Main Content Column - Mint Interface */}
        <div className="lg:col-span-3 space-y-8">
          <motion.div
            initial={{ y: 50, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.2, duration: 0.6 }}
            className="text-center mb-12"
          >
            <h2 className="text-5xl font-extrabold text-green-400 tracking-tight flex items-center justify-center gap-3 uppercase">
              <span>Green Trade Terminal</span>
              <svg className="w-10 h-10 text-green-500 animate-spin-slow" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
            </h2>
            <p className="text-gray-300 mt-3 text-lg">Mint BCT from TCO2 on CarbonTrust DEX - Live Liquidity Pool</p>
          </motion.div>

          {/* BCT Balance Display - With neon border and pulse */}
          {bctBalance !== null && (
            <motion.div
              initial={{ opacity: 0, y: 50 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3, duration: 0.6 }}
              className="bg-gray-800/80 backdrop-blur-md rounded-2xl p-8 border-2 border-green-500/40 shadow-[0_0_30px_rgba(34,197,94,0.4)] animate-pulse-border"
            >
              <h4 className="text-2xl font-semibold text-green-400 mb-4 flex items-center gap-2 uppercase">
                BCT Holdings
                <svg className="w-6 h-6 text-green-500 animate-bounce" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </h4>
              <p className="text-green-400 text-4xl font-bold text-center animate-glow-text">{bctBalance} BCT</p>
            </motion.div>
          )}

          <motion.div
            initial={{ y: 50, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.4, duration: 0.6 }}
            className="bg-gray-800/80 backdrop-blur-md rounded-2xl p-8 border-2 border-green-500/40 shadow-[0_0_40px_rgba(34,197,94,0.5)]"
          >
            {/* Firm Address Input - With holographic effect */}
            <div className="mb-8">
              <label className="block text-gray-300 text-sm font-medium mb-2 uppercase tracking-wide" htmlFor="firmAddress">
                Trading Account (Firm Address)
              </label>
              <div className="flex items-center gap-4">
                <input
                  id="firmAddress"
                  type="text"
                  value={firmAddress}
                  onChange={(e) => setFirmAddress(e.target.value)}
                  placeholder="0x... Enter firm address"
                  className="flex-1 px-4 py-3 bg-gray-900/60 text-white border border-green-500/50 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-400 focus:shadow-[0_0_20px_rgba(34,197,94,0.7)] transition-all duration-300"
                  aria-describedby="firmAddressHelp"
                />
                <motion.button
                  whileHover={{ scale: 1.05, boxShadow: '0 0 15px rgba(34,197,94,0.8)' }}
                  whileTap={{ scale: 0.95 }}
                  onClick={resetFirmAddress}
                  className="bg-gradient-to-r from-green-600 to-green-700 text-white px-6 py-3 rounded-lg font-semibold uppercase tracking-wide hover:from-green-700 hover:to-green-800 transition duration-300"
                >
                  Sync Wallet
                </motion.button>
              </div>
              <p id="firmAddressHelp" className="text-gray-400 text-xs mt-1">
                Linked to: <span className="font-mono text-green-400 animate-pulse">{walletAddress || 'Wallet Offline'}</span>
              </p>
            </div>

            {/* Tier Inputs - Grid with glow on hover */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
              {Object.keys(tiers).map((tier) => (
                <motion.div
                  key={tier}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.2 * Object.keys(tiers).indexOf(tier), duration: 0.4 }}
                  className="relative group"
                >
                  <label className="block text-gray-300 text-sm font-medium mb-2 uppercase" htmlFor={`tier-${tier}`}>
                    {tier} TCO2
                  </label>
                  <input
                    id={`tier-${tier}`}
                    type="number"
                    min="0"
                    value={tiers[tier]}
                    onChange={(e) => handleTierChange(tier, e.target.value)}
                    className="w-full px-4 py-3 bg-gray-900/60 text-white border border-green-500/50 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-400 focus:shadow-[0_0_20px_rgba(34,197,94,0.7)] transition-all duration-300 group-hover:shadow-[0_0_10px_rgba(34,197,94,0.3)]"
                    aria-label={`${tier} TCO2 amount`}
                  />
                </motion.div>
              ))}
            </div>

            {/* Mint Button - Crazy glow, particles on click */}
            <motion.button
              whileHover={{ scale: 1.05, boxShadow: '0 0 30px rgba(34,197,94,1)' }}
              whileTap={{ scale: 0.95 }}
              onClick={handleMint}
              disabled={isLoading}
              className="w-full bg-gradient-to-r from-green-500 to-blue-600 text-white px-6 py-4 rounded-lg font-bold text-xl uppercase tracking-wider hover:from-green-600 hover:to-blue-700 transition duration-300 relative overflow-hidden disabled:opacity-50 disabled:cursor-not-allowed shadow-[0_0_20px_rgba(34,197,94,0.6)]"
              animate={controls}
            >
              <span className="relative z-10 flex items-center justify-center gap-3">
                {isLoading ? 'Executing...' : 'Mint BCT Now'}
                <svg className="w-6 h-6 animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                </svg>
              </span>
              <div className="absolute inset-0 bg-green-400/40 animate-pulse-slow" />
              <div className="absolute inset-0 bg-[url('https://source.unsplash.com/random/100x100/?neon,cyber')] opacity-10 bg-cover mix-blend-screen" />
            </motion.button>

            {/* Status Message - With emoji and glow */}
            {status && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4 }}
                className={`mt-6 p-4 rounded-lg text-center font-bold uppercase ${
                  status.type === 'success'
                    ? 'bg-green-600/30 text-green-300 shadow-[0_0_15px_rgba(34,197,94,0.5)]'
                    : status.type === 'warning'
                    ? 'bg-yellow-600/30 text-yellow-300 shadow-[0_0_15px_rgba(255,193,7,0.5)]'
                    : 'bg-red-600/30 text-red-300 shadow-[0_0_15px_rgba(239,68,68,0.5)]'
                } border border-current/50 animate-pulse`}
              >
                <span className="block">{status.type === 'success' ? '✅ ' : status.type === 'warning' ? '⚠️ ' : '❌ '}{status.message}</span>
              </motion.div>
            )}

            {/* Results - Holographic card */}
            {results && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2, duration: 0.4 }}
                className="mt-8 bg-gray-900/70 backdrop-blur-sm rounded-2xl p-6 border-2 border-green-500/30 shadow-[0_0_20px_rgba(34,197,94,0.4)]"
              >
                <h4 className="text-2xl font-semibold text-green-400 mb-4 flex items-center gap-2 uppercase">
                  Execution Log
                  <svg className="w-6 h-6 text-green-500 animate-spin-slow" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                </h4>
                <div className="space-y-3 text-gray-300 text-sm">
                  {results.map((result, index) => (
                    <motion.p
                      key={index}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.1 * index }}
                      dangerouslySetInnerHTML={{ __html: result }}
                      className="animate-glow-text"
                    />
                  ))}
                </div>
              </motion.div>
            )}
          </motion.div>

          {/* Available TCO2 - DEX-like pool stats */}
          {availableTCO2 && (
            <motion.div
              initial={{ opacity: 0, y: 50 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6, duration: 0.6 }}
              className="bg-gray-800/80 backdrop-blur-md rounded-2xl p-8 border-2 border-green-500/40 shadow-[0_0_30px_rgba(34,197,94,0.4)]"
            >
              <h4 className="text-2xl font-semibold text-green-400 mb-6 flex items-center gap-2 uppercase">
                Liquidity Pools
                <svg className="w-6 h-6 text-green-500 animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 6l3 1m0 0l-3 9a5.002 5.002 0 006.001 0M6 7l3 9M6 7l6-2m6 2l3-1m-3 1l-3 9a5.002 5.002 0 006.001 0M18 7l3 9m-3-9l-6-2m0-2v2m0 16V5m0 16H9m3 0h3" />
                </svg>
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                {Object.entries(availableTCO2).map(([tier, amount]) => (
                  <motion.div
                    key={tier}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.2 * Object.keys(availableTCO2).indexOf(tier) }}
                    className="bg-gray-900/60 p-4 rounded-lg border border-green-500/30 text-center shadow-[0_0_10px_rgba(34,197,94,0.2)] hover:shadow-[0_0_20px_rgba(34,197,94,0.5)] transition duration-300"
                  >
                    <p className="text-gray-300 font-medium uppercase">{tier}</p>
                    <p className="text-green-400 text-xl font-bold animate-glow-text">{amount} TCO2</p>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          )}

          {/* Transaction History - Like DEX trades table with charts below */}
          <motion.div
            ref={historyRef}
            initial={{ opacity: 0, y: 50 }}
            animate={historyInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 50 }}
            transition={{ duration: 0.6 }}
            className="bg-gray-800/80 backdrop-blur-md rounded-2xl p-8 border-2 border-green-500/40 shadow-[0_0_30px_rgba(34,197,94,0.4)]"
          >
            <h4 className="text-2xl font-semibold text-green-400 mb-6 flex items-center gap-2 uppercase">
              Trade History
              <svg className="w-6 h-6 text-green-500 animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v13m0-13V6a2 2 0 00-2-2H4a2 2 0 00-2 2v7m10-9h6a2 2 0 012 2v9m-10 4H8a2 2 0 01-2-2v-3a2 2 0 00-2-2H2" />
              </svg>
            </h4>
            {transactionHistory.length > 0 ? (
              <div className="space-y-6">
                <div className="overflow-x-auto rounded-lg border border-green-500/20">
                  <table className="w-full min-w-full text-gray-300 text-sm">
                    <thead className="bg-gray-900/80">
                      <tr className="border-b border-green-500/30">
                        <th className="py-3 px-4 text-left uppercase">Date</th>
                        <th className="py-3 px-4 text-left uppercase">Firm</th>
                        <th className="py-3 px-4 text-left uppercase">BCT Minted</th>
                        <th className="py-3 px-4 text-left uppercase">TCO2 Used</th>
                        <th className="py-3 px-4 text-left uppercase">Tier</th>
                        <th className="py-3 px-4 text-left uppercase">Tx Hash</th>
                      </tr>
                    </thead>
                    <tbody>
                      {transactionHistory.map((tx, index) => (
                        <motion.tr
                          key={tx.transactionHash}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: index * 0.1 }}
                          className="border-b border-gray-700/50 hover:bg-green-500/20 transition duration-200"
                        >
                          <td className="py-3 px-4">{new Date(tx.timestamp).toLocaleString()}</td>
                          <td className="py-3 px-4 font-mono text-green-400">
                            {`${tx.firm.slice(0, 6)}...${tx.firm.slice(-4)}`}
                          </td>
                          <td className="py-3 px-4 text-green-300">{tx.amount}</td>
                          <td className="py-3 px-4 text-yellow-300">{tx.secondaryAmount}</td>
                          <td className="py-3 px-4 text-blue-300">{tx.detail ? tx.detail.split(': ')[1] : '-'}</td>
                          <td className="py-3 px-4 font-mono text-green-400">
                            <a
                              href={`https://etherscan.io/tx/${tx.transactionHash}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="hover:underline hover:text-green-200 transition"
                            >
                              {`${tx.transactionHash.slice(0, 6)}...${tx.transactionHash.slice(-4)}`}
                            </a>
                          </td>
                        </motion.tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {/* Charts - Side by side with glow */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-8">
                  <motion.div
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.2 }}
                    className="bg-gray-900/60 p-4 rounded-lg border border-green-500/30 shadow-[0_0_15px_rgba(34,197,94,0.3)]"
                  >
                    <Line
                      data={bctMintedOverTime}
                      options={{
                        ...chartOptions,
                        plugins: { ...chartOptions.plugins, title: { ...chartOptions.plugins.title, text: 'BCT Mint Volume' } },
                      }}
                    />
                  </motion.div>
                  <motion.div
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.4 }}
                    className="bg-gray-900/60 p-4 rounded-lg border border-green-500/30 shadow-[0_0_15px_rgba(34,197,94,0.3)]"
                  >
                    <Pie
                      data={tco2ByTier}
                      options={{
                        ...chartOptions,
                        plugins: { ...chartOptions.plugins, title: { ...chartOptions.plugins.title, text: 'TCO2 Tier Distribution' } },
                      }}
                    />
                  </motion.div>
                </div>
              </div>
            ) : (
              <p className="text-gray-300 text-center uppercase">No trades detected - start minting!</p>
            )}
          </motion.div>
        </div>

        {/* Sidebar - Trade Alerts like DEX Screener's live trades */}
        <motion.div
          initial={{ opacity: 0, x: 100 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.8, duration: 0.6 }}
          className="lg:col-span-1 bg-gray-800/80 backdrop-blur-md rounded-2xl p-6 border-2 border-green-500/40 shadow-[0_0_30px_rgba(34,197,94,0.4)] sticky top-24 h-fit space-y-4"
        >
          <h4 className="text-xl font-semibold text-green-400 mb-4 flex items-center gap-2 uppercase">
            Live Alerts
            <svg className="w-5 h-5 text-green-500 animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1-1m-1 0V8m0 0L9 3l-4 9m4-4h6" />
            </svg>
          </h4>
          <div className="space-y-3 overflow-y-auto max-h-96 pr-2">
            {tradeAlerts.map((alert, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className="bg-green-600/20 text-green-300 p-3 rounded-lg border border-green-500/30 shadow-[0_0_10px_rgba(34,197,94,0.3)] animate-fade-in"
              >
                <span className="block text-sm font-mono">{alert}</span>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
}

export default Mint;