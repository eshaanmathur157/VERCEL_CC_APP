import React, { useState, useContext, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { WalletContext } from '../contexts/WalletContext';
import { buyBCT, getFirmUSDCBalance, calculateUSDCOutput, getTransactionHistory, getAllFirmsStakingInfo, getPoolState, getFirmBCTBalance } from '../utils/blockchain2';
import Chart from 'chart.js/auto';

function Buy() {
  const { walletAddress } = useContext(WalletContext);
  const [firmAddress, setFirmAddress] = useState(walletAddress || '');
  const [bctAmount, setBctAmount] = useState('');
  const [usdcCost, setUsdcCost] = useState(null);
  const [status, setStatus] = useState(null);
  const [buyInfo, setBuyInfo] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [allFirmsStats, setAllFirmsStats] = useState([]);
  const [currentTickerIndex, setCurrentTickerIndex] = useState(0);
  const [historicalData, setHistoricalData] = useState({ labels: [], usdcSpent: [], bctReceived: [] });
  const [priceTrendData, setPriceTrendData] = useState({ labels: [], prices: [] });
  const [poolState, setPoolState] = useState(null);
  const [timeframe, setTimeframe] = useState('7d');

  // Refs for chart instances
  const lineChartRef = useRef(null);
  const barChartRef = useRef(null);
  const priceChartRef = useRef(null);

  // Fetch buy info, all firms stats, historical data, price trend, and pool state
  useEffect(() => {
    setFirmAddress(walletAddress || '');
    if (walletAddress) {
      fetchBuyInfo(walletAddress);
      fetchAllFirmsStats();
      fetchHistoricalData(walletAddress);
      fetchPoolState();
    }

    // Poll every 30 seconds for all firms stats and pool state
    const pollInterval = setInterval(() => {
      if (walletAddress) {
        fetchAllFirmsStats();
        fetchPoolState();
      }
    }, 30000);

    // Cycle ticker every 5 seconds
    const tickerInterval = setInterval(() => {
      setCurrentTickerIndex((prev) => (prev + 1) % (allFirmsStats.length + 1));
    }, 5000);

    return () => {
      clearInterval(pollInterval);
      clearInterval(tickerInterval);
    };
  }, [walletAddress, allFirmsStats.length]);

  // Calculate USDC cost when BCT amount changes
  useEffect(() => {
    async function fetchUsdcCost() {
      if (bctAmount && !isNaN(bctAmount) && parseFloat(bctAmount) > 0) {
        const result = await calculateUSDCOutput(parseFloat(bctAmount));
        if (result.success) {
          setUsdcCost(result.data);
        } else {
          setUsdcCost(null);
          setStatus({ type: 'error', message: result.error });
        }
      } else {
        setUsdcCost(null);
      }
    }
    fetchUsdcCost();
  }, [bctAmount]);

  // Initialize line chart for historical buy data
  useEffect(() => {
    console.log('Historical Data:', historicalData); // Debug log
    if (historicalData.labels.length > 0) {
      if (lineChartRef.current) lineChartRef.current.destroy();

      const lineCtx = document.getElementById('buyLineChart')?.getContext('2d');
      if (lineCtx) {
        lineChartRef.current = new Chart(lineCtx, {
          type: 'line',
          data: {
            labels: historicalData.labels,
            datasets: [
              {
                label: 'USDC Spent',
                data: historicalData.usdcSpent,
                borderColor: 'rgba(34, 197, 94, 1)',
                backgroundColor: 'rgba(34, 197, 94, 0.1)',
                borderWidth: 3,
                tension: 0.4,
                fill: true,
                pointRadius: 4,
                pointBackgroundColor: 'rgba(34, 197, 94, 1)',
              },
              {
                label: 'BCT Received',
                data: historicalData.bctReceived,
                borderColor: 'rgba(234, 179, 8, 1)',
                backgroundColor: 'rgba(234, 179, 8, 0.1)',
                borderWidth: 3,
                tension: 0.4,
                fill: true,
                pointRadius: 4,
                pointBackgroundColor: 'rgba(234, 179, 8, 1)',
              },
            ],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
              legend: {
                position: 'top',
                labels: { color: '#d1d5db', font: { size: 14 } },
              },
              tooltip: {
                mode: 'index',
                intersect: false,
                callbacks: {
                  label: function (context) {
                    return `${context.dataset.label}: ${context.raw}`;
                  },
                },
              },
            },
            scales: {
              x: {
                ticks: { color: '#d1d5db', font: { size: 12 } },
                grid: { color: 'rgba(209, 213, 219, 0.1)', display: false },
              },
              y: {
                ticks: { color: '#d1d5db', font: { size: 12 } },
                grid: { color: 'rgba(209, 213, 219, 0.1)', drawBorder: false },
              },
            },
          },
        });
      }
    }

    return () => {
      if (lineChartRef.current) lineChartRef.current.destroy();
    };
  }, [historicalData]);

  // Initialize bar chart for buy comparison
  useEffect(() => {
    console.log('Buy Info:', buyInfo, 'All Firms Stats:', allFirmsStats); // Debug log
    if (buyInfo && allFirmsStats.length > 0) {
      if (barChartRef.current) barChartRef.current.destroy();

      const barCtx = document.getElementById('buyBarChart')?.getContext('2d');
      if (barCtx) {
        barChartRef.current = new Chart(barCtx, {
          type: 'bar',
          data: {
            labels: ['Your BCT Bought', 'Others\' BCT Bought'],
            datasets: [{
              label: 'BCT Bought',
              data: [
                Number(buyInfo.totalBCTBought) || 0,
                allFirmsStats.reduce((sum, firm) => sum + (Number(firm.totalBCTBought) || 0), 0) - (Number(buyInfo.totalBCTBought) || 0),
              ],
              backgroundColor: ['rgba(34, 197, 94, 0.8)', 'rgba(59, 130, 246, 0.8)'],
              borderColor: ['rgba(34, 197, 94, 1)', 'rgba(59, 130, 246, 1)'],
              borderWidth: 2,
            }],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
              legend: { display: false },
              tooltip: {
                callbacks: {
                  label: function (context) {
                    return `${context.label}: ${context.raw} BCT`;
                  },
                },
              },
            },
            scales: {
              x: {
                ticks: { color: '#d1d5db', font: { size: 14 } },
                grid: { color: 'rgba(209, 213, 219, 0.1)', display: false },
              },
              y: {
                ticks: { color: '#d1d5db', font: { size: 12 } },
                grid: { color: 'rgba(209, 213, 219, 0.1)', drawBorder: false },
              },
            },
          },
        });
      }
    }

    return () => {
      if (barChartRef.current) barChartRef.current.destroy();
    };
  }, [buyInfo, allFirmsStats]);

  // Initialize price trend chart
  useEffect(() => {
    console.log('Price Trend Data:', priceTrendData); // Debug log
    if (priceTrendData.labels.length > 0) {
      if (priceChartRef.current) priceChartRef.current.destroy();

      const priceCtx = document.getElementById('priceTrendChart')?.getContext('2d');
      if (priceCtx) {
        priceChartRef.current = new Chart(priceCtx, {
          type: 'line',
          data: {
            labels: priceTrendData.labels,
            datasets: [{
              label: 'USDC/BCT Price',
              data: priceTrendData.prices,
              borderColor: 'rgba(34, 197, 94, 1)',
              backgroundColor: 'rgba(34, 197, 94, 0.1)',
              borderWidth: 3,
              tension: 0.4,
              fill: true,
              pointRadius: 4,
              pointBackgroundColor: 'rgba(34, 197, 94, 1)',
            }],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
              legend: {
                position: 'top',
                labels: { color: '#d1d5db', font: { size: 14 } },
              },
              tooltip: {
                callbacks: {
                  label: function (context) {
                    return `${context.dataset.label}: ${context.raw.toFixed(4)} USDC/BCT`;
                  },
                },
              },
            },
            scales: {
              x: {
                ticks: { color: '#d1d5db', font: { size: 12 } },
                grid: { color: 'rgba(209, 213, 219, 0.1)', display: false },
              },
              y: {
                ticks: { color: '#d1d5db', font: { size: 12 } },
                grid: { color: 'rgba(209, 213, 219, 0.1)', drawBorder: false },
              },
            },
          },
        });
      }
    }

    return () => {
      if (priceChartRef.current) priceChartRef.current.destroy();
    };
  }, [priceTrendData]);

  const fetchBuyInfo = async (address) => {
    try {
      // Initialize buyInfo with defaults to prevent undefined errors
      setBuyInfo({ usdcBalance: 0, bctBalance: 0, totalBCTBought: 0, totalUsdcSpent: 0 });

      // Fetch USDC balance
      const usdcResult = await getFirmUSDCBalance(address);
      if (!usdcResult.success) {
        setStatus({ type: 'error', message: usdcResult.error });
        return;
      }

      // Fetch transaction history
      const txResult = await getTransactionHistory();
      if (!txResult.success) {
        setStatus({ type: 'error', message: txResult.error });
        return;
      }
      const buyEvents = txResult.data.filter((tx) => tx.type === 'Buy');
      const totalBCTBought = buyEvents.reduce((sum, tx) => sum + Number(tx.amount), 0);
      const totalUsdcSpent = buyEvents.reduce((sum, tx) => sum + Number(tx.secondaryAmount), 0);

      // Fetch BCT balance
      let bctBalance = 0;
      try {
        const bctResult = await getFirmBCTBalance(address);
        if (bctResult.success) {
          bctBalance = Number(bctResult.data);
        } else {
          console.warn(`Failed to fetch BCT balance: ${bctResult.error}`);
          setStatus({ type: 'warning', message: 'Could not fetch BCT balance, defaulting to 0' });
        }
      } catch (error) {
        console.error(`Error fetching BCT balance: ${error.message}`);
        setStatus({ type: 'warning', message: 'Could not fetch BCT balance, defaulting to 0' });
      }

      // Update buyInfo
      setBuyInfo({
        usdcBalance: Number(usdcResult.data),
        bctBalance,
        totalBCTBought,
        totalUsdcSpent,
      });
    } catch (error) {
      console.error(`Error in fetchBuyInfo: ${error.message}`);
      setStatus({ type: 'error', message: `Error fetching buy info: ${error.message}` });
    }
  };

  const fetchAllFirmsStats = async () => {
    try {
      const result = await getAllFirmsStakingInfo();
      if (result.success) {
        const txResult = await getTransactionHistory();
        if (txResult.success) {
          const firms = await Promise.all(result.data.firms.map(async (firm) => {
            const buyEvents = txResult.data.filter((tx) => tx.type === 'Buy');
            const totalBCTBought = buyEvents.reduce((sum, tx) => sum + Number(tx.amount), 0);
            const usdcResult = await getFirmUSDCBalance(firm.address);
            let bctBalance = 0;
            try {
              const bctResult = await getFirmBCTBalance(firm.address);
              bctBalance = bctResult.success ? Number(bctResult.data) : 0;
            } catch (error) {
              console.warn(`Error fetching BCT balance for firm ${firm.address}: ${error.message}`);
            }
            return {
              ...firm,
              totalBCTBought,
              usdcBalance: usdcResult.success ? Number(usdcResult.data) : 0,
              bctBalance,
            };
          }));
          setAllFirmsStats(firms);
        } else {
          setAllFirmsStats(result.data.firms);
          setStatus({ type: 'error', message: txResult.error });
        }
      } else {
        setStatus({ type: 'error', message: result.error });
      }
    } catch (error) {
      console.error(`Error fetching all firms stats: ${error.message}`);
      setStatus({ type: 'error', message: `Error fetching all firms stats: ${error.message}` });
    }
  };

  const fetchHistoricalData = async (address) => {
    try {
      const txResult = await getTransactionHistory();
      if (!txResult.success) {
        setStatus({ type: 'error', message: txResult.error });
        return;
      }

      const buyEvents = txResult.data.filter((tx) => tx.type === 'Buy');
      const cutoffDate = timeframe === '7d' ? Date.now() - 7 * 24 * 60 * 60 * 1000 : Date.now() - 30 * 24 * 60 * 60 * 1000;
      const filteredEvents = buyEvents.filter((tx) => new Date(tx.timestamp).getTime() >= cutoffDate);

      const labels = [];
      const usdcSpent = [];
      const bctReceived = [];
      const prices = [];

      for (const event of filteredEvents) {
        labels.push(new Date(event.timestamp).toLocaleDateString());
        usdcSpent.push(Number(event.secondaryAmount));
        bctReceived.push(Number(event.amount));
        prices.push(event.amount > 0 ? Number(event.secondaryAmount) / Number(event.amount) : 0);
      }

      setHistoricalData({ labels, usdcSpent, bctReceived });
      setPriceTrendData({ labels, prices });
    } catch (error) {
      console.error(`Error fetching historical data: ${error.message}`);
      setStatus({ type: 'error', message: `Error fetching historical data: ${error.message}` });
    }
  };

  const fetchPoolState = async () => {
    try {
      const result = await getPoolState();
      if (result.success) {
        setPoolState(result.data);
      } else {
        setStatus({ type: 'error', message: result.error });
      }
    } catch (error) {
      console.error(`Error fetching pool state: ${error.message}`);
      setStatus({ type: 'error', message: `Error fetching pool state: ${error.message}` });
    }
  };

  const handleBuy = async () => {
    if (!walletAddress) {
      setStatus({ type: 'error', message: 'Connect a wallet to proceed' });
      return;
    }
    if (firmAddress.toLowerCase() !== walletAddress.toLowerCase()) {
      setStatus({ type: 'error', message: 'Firm address must match connected wallet' });
      return;
    }
    if (!bctAmount || isNaN(bctAmount) || parseFloat(bctAmount) <= 0) {
      setStatus({ type: 'error', message: 'Enter a valid BCT amount' });
      return;
    }
    if (!usdcCost) {
      setStatus({ type: 'error', message: 'Unable to calculate USDC cost' });
      return;
    }
    setIsLoading(true);
    setStatus(null);
    try {
      const result = await buyBCT(firmAddress, usdcCost);
      setStatus({ type: result.success ? 'success' : 'error', message: result.message || result.error });
      if (result.success) {
        await fetchBuyInfo(firmAddress);
        await fetchAllFirmsStats();
        await fetchHistoricalData(firmAddress);
        setBctAmount('');
        setUsdcCost(null);
      }
    } catch (error) {
      console.error(`Error in handleBuy: ${error.message}`);
      setStatus({ type: 'error', message: `Error: ${error.message}` });
    } finally {
      setIsLoading(false);
    }
  };

  const resetFirmAddress = () => {
    setFirmAddress(walletAddress || '');
    setStatus(null);
  };

  const getStatusBorderColor = (type) => {
    switch (type) {
      case 'success': return 'border-green-500/30';
      case 'warning': return 'border-yellow-500/30';
      case 'error': return 'border-red-500/30';
      default: return 'border-gray-500/30';
    }
  };

  const formatCountdown = (seconds) => {
    const min = Math.floor(seconds / 60);
    const sec = seconds % 60;
    return `${min}m ${sec}s`;
  };

  const truncateAddress = (address) => {
    if (!address) return '';
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  };

  const getAggregatedStats = () => {
    const totalBCTBought = allFirmsStats.reduce((sum, firm) => sum + (Number(firm.totalBCTBought) || 0), 0);
    const avgBuy = allFirmsStats.length > 0 ? totalBCTBought / allFirmsStats.length : 0;
    const currentPrice = poolState && poolState.bctPool > 0 ? Number(poolState.usdcPool) / Number(poolState.bctPool) : 0;
    return {
      totalBCTBought,
      avgBuy,
      numFirms: allFirmsStats.length,
      nextUpdate: 300,
      currentPrice,
    };
  };

  const getUserRank = () => {
    if (!buyInfo || !allFirmsStats.length) return 'N/A';
    const sortedFirms = [...allFirmsStats].sort((a, b) => (Number(b.totalBCTBought) || 0) - (Number(a.totalBCTBought) || 0));
    const userIndex = sortedFirms.findIndex(firm => firm.address.toLowerCase() === walletAddress.toLowerCase());
    return userIndex >= 0 ? userIndex + 1 : 'N/A';
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 1.2, ease: 'easeOut' }}
      className="min-h-screen bg-gradient-to-br from-gray-950 via-indigo-950 to-emerald-950 pt-24 relative overflow-hidden"
    >
      {/* Enhanced Background Effects */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_rgba(16,185,129,0.15),_transparent)] opacity-50" />
      <div className="absolute inset-0 pointer-events-none">
        {[...Array(30)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute bg-emerald-400/10 rounded-full blur-md"
            style={{
              width: `${Math.random() * 20 + 10}px`,
              height: `${Math.random() * 20 + 10}px`,
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
            }}
            animate={{
              y: [0, -20, 0],
              opacity: [0.3, 0.6, 0.3],
            }}
            transition={{
              duration: Math.random() * 8 + 12,
              repeat: Infinity,
              ease: 'easeInOut',
              delay: Math.random() * 2,
            }}
          />
        ))}
        <div className="absolute inset-0 opacity-15">
          {[...Array(15)].map((_, i) => (
            <motion.div
              key={i}
              className="absolute border border-emerald-400/40 rounded-full animate-pulse"
              style={{
                width: `${Math.random() * 40 + 20}px`,
                height: `${Math.random() * 40 + 20}px`,
                left: `${Math.random() * 100}%`,
                top: `${Math.random() * 100}%`,
              }}
              animate={{ scale: [1, 1.2, 1], opacity: [0.2, 0.4, 0.2] }}
              transition={{ duration: 3 + Math.random() * 2, repeat: Infinity, delay: Math.random() * 3 }}
            />
          ))}
        </div>
      </div>

      {/* Enhanced Real-Time Stats Ticker */}
      {allFirmsStats.length > 0 && (
        <motion.div
          className="bg-gray-900/70 backdrop-blur-lg border-b border-emerald-500/40 py-3 overflow-hidden shadow-[0_4px_20px_rgba(16,185,129,0.2)]"
          initial={{ opacity: 0, y: -50 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
        >
          <motion.div
            key={currentTickerIndex}
            initial={{ x: '100%' }}
            animate={{ x: '0%' }}
            exit={{ x: '-100%' }}
            transition={{ duration: 0.6, ease: 'easeInOut' }}
            className="flex space-x-12 whitespace-nowrap text-emerald-300 text-base font-mono px-6 items-center"
          >
            {currentTickerIndex < allFirmsStats.length ? (
              <>
                <span className="flex items-center gap-2">
                  <svg className="w-4 h-4 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5.121 5.121A3 3 0 017.243 4h9.514a3 3 0 012.122 5.121l-7.071 7.071a3 3 0 01-4.243 0L5.121 5.121z" />
                  </svg>
                  Firm: {truncateAddress(allFirmsStats[currentTickerIndex].address)}
                </span>
                <span className="flex items-center gap-2">
                  <svg className="w-4 h-4 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 1.343-3 3v2c0 1.657 1.343 3 3 3s3-1.343 3-3v-2c0-1.657-1.343-3-3-3z" />
                  </svg>
                  BCT Bought: {(allFirmsStats[currentTickerIndex].totalBCTBought || 0)} BCT
                </span>
                <span className="flex items-center gap-2">
                  <svg className="w-4 h-4 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 11c0-1.1.9-2 2-2h2a2 2 0 012 2v4a2 2 0 01-2 2h-2a2 2 0 01-2-2v-4z" />
                  </svg>
                  USDC Balance: {(allFirmsStats[currentTickerIndex].usdcBalance || 0)} USDC
                </span>
                <span className="flex items-center gap-2">
                  <svg className="w-4 h-4 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                  </svg>
                  BCT Balance: {(allFirmsStats[currentTickerIndex].bctBalance || 0)} BCT
                </span>
              </>
            ) : (
              <>
                <span className="flex items-center gap-2">
                  <svg className="w-4 h-4 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                  </svg>
                  Total BCT Bought: {getAggregatedStats().totalBCTBought.toLocaleString()} BCT
                </span>
                <span className="flex items-center gap-2">
                  <svg className="w-4 h-4 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                  </svg>
                  Average Buy: {getAggregatedStats().avgBuy.toFixed(2)} BCT
                </span>
                <span className="flex items-center gap-2">
                  <svg className="w-4 h-4 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                  </svg>
                  Registered Firms: {getAggregatedStats().numFirms}
                </span>
                <span className="flex items-center gap-2">
                  <svg className="w-4 h-4 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                  </svg>
                  Current Price: {getAggregatedStats().currentPrice.toFixed(4)} USDC/BCT
                </span>
                <span className="flex items-center gap-2">
                  <svg className="w-4 h-4 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  Next Pool Update: {formatCountdown(getAggregatedStats().nextUpdate)}
                </span>
              </>
            )}
          </motion.div>
        </motion.div>
      )}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <motion.div
          initial={{ y: 100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.3, duration: 0.8, ease: 'easeOut' }}
          className="text-center mb-16"
        >
          <h2 className="text-5xl font-black text-emerald-400 tracking-wide flex items-center justify-center gap-3">
            <span>Acquire BCT</span>
            <motion.svg 
              className="w-10 h-10 text-emerald-300" 
              fill="none" 
              stroke="currentColor" 
              viewBox="0 0 24 24"
              animate={{ scale: [1, 1.1, 1], opacity: [1, 0.7, 1] }}
              transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 11c0-1.1.9-2 2-2h2a2 2 0 012 2v4a2 2 0 01-2 2h-2a2 2 0 01-2-2v-4z" />
            </motion.svg>
          </h2>
          <p className="text-gray-300 mt-3 text-lg font-light tracking-wider">Secure your position in the CarbonTrust ecosystem with seamless USDC to BCT conversion</p>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
          {/* Enhanced Buy Form */}
          <motion.div
            initial={{ y: 100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.5, duration: 0.8, ease: 'easeOut' }}
            className="bg-gray-900/60 backdrop-blur-xl rounded-2xl p-10 border border-emerald-500/20 shadow-[0_0_40px_rgba(16,185,129,0.3)] col-span-1 overflow-hidden relative"
          >
            <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/5 to-indigo-500/5" />
            <h3 className="text-3xl font-bold text-emerald-300 mb-8 flex items-center gap-3">
              Initiate Purchase
              <svg className="w-6 h-6 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 11c0-1.1.9-2 2-2h2a2 2 0 012 2v4a2 2 0 01-2 2h-2a2 2 0 01-2-2v-4z" />
              </svg>
            </h3>
            <div className="mb-8">
              <label className="block text-gray-200 text-sm font-semibold mb-3" htmlFor="firmAddress">
                Firm Wallet Address
              </label>
              <div className="flex items-center gap-4">
                <input
                  id="firmAddress"
                  type="text"
                  value={firmAddress}
                  onChange={(e) => setFirmAddress(e.target.value)}
                  placeholder="Enter your firm address"
                  className="flex-1 px-5 py-4 bg-gray-800/50 text-gray-100 border border-emerald-500/30 rounded-xl focus:outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/50 focus:shadow-[0_0_20px_rgba(16,185,129,0.4)] transition-all duration-300"
                  aria-describedby="firmAddressHelp"
                />
                <motion.button
                  whileHover={{ scale: 1.05, boxShadow: '0 0 15px rgba(16,185,129,0.6)' }}
                  whileTap={{ scale: 0.95 }}
                  onClick={resetFirmAddress}
                  className="bg-gradient-to-r from-emerald-600 to-teal-600 text-white px-5 py-4 rounded-xl font-semibold hover:from-emerald-700 hover:to-teal-700 transition duration-300 shadow-md"
                >
                  Sync Wallet
                </motion.button>
              </div>
              <p id="firmAddressHelp" className="text-gray-400 text-xs mt-2 font-light">
                Ensure alignment with: <span className="font-mono text-emerald-300">{walletAddress || 'Wallet not connected'}</span>
              </p>
            </div>
            <div className="mb-8">
              <label className="block text-gray-200 text-sm font-semibold mb-3" htmlFor="bctAmount">
                Target BCT Volume
              </label>
              <input
                id="bctAmount"
                type="number"
                min="0"
                step="0.01"
                value={bctAmount}
                onChange={(e) => setBctAmount(e.target.value)}
                placeholder="Specify BCT quantity"
                className="w-full px-5 py-4 bg-gray-800/50 text-gray-100 border border-emerald-500/30 rounded-xl focus:outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/50 focus:shadow-[0_0_20px_rgba(16,185,129,0.4)] transition-all duration-300"
                aria-label="BCT amount"
              />
              {usdcCost !== null && (
                <p className="text-gray-300 text-sm mt-3 font-light">
                  Projected Expense: <span className="text-emerald-300 font-medium">{usdcCost.toFixed(2)} USDC</span>
                </p>
              )}
            </div>
            <motion.button
              whileHover={{ scale: 1.02, boxShadow: '0 0 25px rgba(16,185,129,0.7)' }}
              whileTap={{ scale: 0.98 }}
              onClick={handleBuy}
              disabled={isLoading || !usdcCost}
              className="w-full bg-gradient-to-r from-emerald-500 to-teal-500 text-white px-8 py-5 rounded-xl font-bold text-xl hover:from-emerald-600 hover:to-teal-600 transition duration-300 relative overflow-hidden disabled:opacity-60 disabled:cursor-not-allowed shadow-lg"
            >
              <span className="relative z-10 flex items-center justify-center gap-3">
                {isLoading ? 'Executing...' : 'Execute Purchase'}
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 11c0-1.1.9-2 2-2h2a2 2 0 012 2v4a2 2 0 01-2 2h-2a2 2 0 01-2-2v-4z" />
                </svg>
              </span>
              <motion.div 
                className="absolute inset-0 bg-emerald-400/40"
                animate={{ x: ['-100%', '100%'] }}
                transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
              />
            </motion.button>
            {status && (
              <motion.div
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, ease: 'easeOut' }}
                className={`mt-8 p-5 rounded-xl text-center ${
                  status.type === 'success'
                    ? 'bg-emerald-900/30 text-emerald-200'
                    : status.type === 'warning'
                    ? 'bg-amber-900/30 text-amber-200'
                    : 'bg-rose-900/30 text-rose-200'
                } border ${getStatusBorderColor(status.type)} shadow-md`}
              >
                <span className="block animate-pulse font-medium">{status.message}</span>
              </motion.div>
            )}
          </motion.div>

          {/* Enhanced Buy Info and Charts */}
          <motion.div
            initial={{ y: 100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.7, duration: 0.8, ease: 'easeOut' }}
            className="col-span-2 space-y-10"
          >
            {buyInfo && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.2, duration: 0.5 }}
                    className="bg-gray-900/50 backdrop-blur-md p-8 rounded-2xl border border-emerald-500/20 text-center shadow-[0_0_25px_rgba(16,185,129,0.2)] relative overflow-hidden"
                  >
                    <div className="absolute inset-0 bg-gradient-to-t from-emerald-500/10 to-transparent" />
                    <p className="text-gray-200 font-semibold mb-2">USDC Reserves</p>
                    <p className="text-emerald-300 text-3xl font-black">{buyInfo.usdcBalance || 0} USDC</p>
                  </motion.div>
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.3, duration: 0.5 }}
                    className="bg-gray-900/50 backdrop-blur-md p-8 rounded-2xl border border-emerald-500/20 text-center shadow-[0_0_25px_rgba(16,185,129,0.2)] relative overflow-hidden"
                  >
                    <div className="absolute inset-0 bg-gradient-to-t from-emerald-500/10 to-transparent" />
                    <p className="text-gray-200 font-semibold mb-2">BCT Holdings</p>
                    <p className="text-emerald-300 text-3xl font-black">{typeof buyInfo.bctBalance === 'number' ? buyInfo.bctBalance : 0} BCT</p>
                  </motion.div>
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.4, duration: 0.5 }}
                    className="bg-gray-900/50 backdrop-blur-md p-8 rounded-2xl border border-emerald-500/20 text-center shadow-[0_0_25px_rgba(16,185,129,0.2)] relative overflow-hidden"
                  >
                    <div className="absolute inset-0 bg-gradient-to-t from-emerald-500/10 to-transparent" />
                    <p className="text-gray-200 font-semibold mb-2">Cumulative BCT Acquired</p>
                    <p className="text-emerald-300 text-3xl font-black">{buyInfo.totalBCTBought || 0} BCT</p>
                  </motion.div>
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.5, duration: 0.5 }}
                    className="bg-gray-900/50 backdrop-blur-md p-8 rounded-2xl border border-emerald-500/20 text-center shadow-[0_0_25px_rgba(16,185,129,0.2)] relative overflow-hidden"
                  >
                    <div className="absolute inset-0 bg-gradient-to-t from-emerald-500/10 to-transparent" />
                    <p className="text-gray-200 font-semibold mb-2">Portfolio Allocation</p>
                    <p className="text-emerald-300 text-3xl font-black">
                      {getAggregatedStats().totalBCTBought > 0
                        ? ((Number(buyInfo.totalBCTBought) / getAggregatedStats().totalBCTBought * 100).toFixed(2))
                        : '0.00'}%
                    </p>
                  </motion.div>
                </div>

                {/* Enhanced Historical Buy Data Chart */}
                <motion.div
                  initial={{ opacity: 0, y: 50 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.9, duration: 0.8, ease: 'easeOut' }}
                  className="bg-gray-900/60 backdrop-blur-xl rounded-2xl p-8 border border-emerald-500/20 shadow-[0_0_30px_rgba(16,185,129,0.25)] relative overflow-hidden"
                >
                  <div className="absolute inset-0 bg-gradient-to-r from-emerald-500/5 to-indigo-500/5" />
                  <div className="flex justify-between items-center mb-6">
                    <h4 className="text-2xl font-bold text-emerald-300 flex items-center gap-3">
                      Acquisition History
                      <svg className="w-6 h-6 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                      </svg>
                    </h4>
                    <div className="flex gap-3">
                      <button
                        onClick={() => { setTimeframe('7d'); fetchHistoricalData(walletAddress); }}
                        className={`px-4 py-2 rounded-xl text-sm font-semibold ${timeframe === '7d' ? 'bg-emerald-600 text-white shadow-md' : 'bg-gray-800/50 text-gray-300 hover:bg-gray-700/50 transition duration-300'}`}
                      >
                        7 Days
                      </button>
                      <button
                        onClick={() => { setTimeframe('30d'); fetchHistoricalData(walletAddress); }}
                        className={`px-4 py-2 rounded-xl text-sm font-semibold ${timeframe === '30d' ? 'bg-emerald-600 text-white shadow-md' : 'bg-gray-800/50 text-gray-300 hover:bg-gray-700/50 transition duration-300'}`}
                      >
                        30 Days
                      </button>
                    </div>
                  </div>
                  <div className="relative h-[400px]">
                    <canvas id="buyLineChart" />
                  </div>
                  {historicalData.labels.length === 0 && (
                    <p className="text-gray-300 text-center mt-6 font-light">No acquisition records for this period.</p>
                  )}
                </motion.div>

                {/* Enhanced Buy Comparison Bar Chart and Stats */}
                <motion.div
                  initial={{ opacity: 0, y: 50 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 1.0, duration: 0.8, ease: 'easeOut' }}
                  className="bg-gray-900/60 backdrop-blur-xl rounded-2xl p-8 border border-emerald-500/20 shadow-[0_0_30px_rgba(16,185,129,0.25)] relative overflow-hidden"
                >
                  <div className="absolute inset-0 bg-gradient-to-r from-emerald-500/5 to-indigo-500/5" />
                  <h4 className="text-2xl font-bold text-emerald-300 mb-6 flex items-center gap-3">
                    Market Position Analysis
                    <svg className="w-6 h-6 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                    </svg>
                  </h4>
                  <div className="relative h-[400px] mb-8">
                    <canvas id="buyBarChart" />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                    <div className="bg-gray-800/50 p-6 rounded-xl border border-emerald-500/20 text-center shadow-md relative overflow-hidden">
                      <div className="absolute inset-0 bg-gradient-to-t from-emerald-500/10 to-transparent" />
                      <p className="text-gray-200 font-semibold mb-2">Portfolio Share</p>
                      <p className="text-emerald-300 text-2xl font-black">
                        {getAggregatedStats().totalBCTBought > 0
                          ? ((Number(buyInfo.totalBCTBought) / getAggregatedStats().totalBCTBought * 100).toFixed(2))
                          : '0.00'}%
                      </p>
                    </div>
                    <div className="bg-gray-800/50 p-6 rounded-xl border border-emerald-500/20 text-center shadow-md relative overflow-hidden">
                      <div className="absolute inset-0 bg-gradient-to-t from-emerald-500/10 to-transparent" />
                      <p className="text-gray-200 font-semibold mb-2">Leaderboard Position</p>
                      <p className="text-emerald-300 text-2xl font-black">{getUserRank()}</p>
                    </div>
                    <div className="bg-gray-800/50 p-6 rounded-xl border border-emerald-500/20 text-center shadow-md relative overflow-hidden">
                      <div className="absolute inset-0 bg-gradient-to-t from-emerald-500/10 to-transparent" />
                      <p className="text-gray-200 font-semibold mb-2">Market Average Acquisition</p>
                      <p className="text-emerald-300 text-2xl font-black">{getAggregatedStats().avgBuy.toFixed(2)} BCT</p>
                    </div>
                  </div>
                </motion.div>

                {/* Enhanced USDC/BCT Price Trend Chart */}
                <motion.div
                  initial={{ opacity: 0, y: 50 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 1.1, duration: 0.8, ease: 'easeOut' }}
                  className="bg-gray-900/60 backdrop-blur-xl rounded-2xl p-8 border border-emerald-500/20 shadow-[0_0_30px_rgba(16,185,129,0.25)] relative overflow-hidden"
                >
                  <div className="absolute inset-0 bg-gradient-to-r from-emerald-500/5 to-indigo-500/5" />
                  <h4 className="text-2xl font-bold text-emerald-300 mb-6 flex items-center gap-3">
                    Valuation Trajectory
                    <svg className="w-6 h-6 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                    </svg>
                  </h4>
                  <div className="relative h-[400px]">
                    <canvas id="priceTrendChart" />
                  </div>
                  {priceTrendData.labels.length === 0 && (
                    <p className="text-gray-300 text-center mt-6 font-light">No valuation data for this period.</p>
                  )}
                </motion.div>
              </>
            )}
          </motion.div>
        </div>
      </div>
    </motion.div>
  );
}

export default Buy;