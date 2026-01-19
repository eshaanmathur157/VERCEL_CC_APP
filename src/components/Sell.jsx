import React, { useState, useContext, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { WalletContext } from '../contexts/WalletContext';
import Chart from 'chart.js/auto';
import { LineController, LineElement, PointElement, LinearScale, Title, Tooltip, Legend, CategoryScale, BarController, BarElement, DoughnutController, ArcElement, PieController } from 'chart.js';
import Tilt from 'react-parallax-tilt';
import SellHistory from './SellHistory';
import {
  sellBCT,
  updateFirmBalances,
  calculateTradePreview,
  getPoolState,
  getBCTPrice,
  getUSDCPrice,
  getTransactionHistory,
} from '../utils/blockchain2';

Chart.register(LineController, LineElement, PointElement, LinearScale, Title, Tooltip, Legend, CategoryScale, BarController, BarElement, DoughnutController, ArcElement, PieController);

function Sell() {
  const { walletAddress } = useContext(WalletContext);
  const [bctAmount, setBctAmount] = useState('');
  const [status, setStatus] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [poolState, setPoolState] = useState({ usdcPool: 0, bctPool: 0, invariant: 0 });
  const [bctPrice, setBctPrice] = useState(0);
  const [usdcPrice, setUsdcPrice] = useState(0);
  const [bctBalance, setBctBalance] = useState(0);
  const [usdcBalance, setUsdcBalance] = useState(0);
  const [expectedUSDC, setExpectedUSDC] = useState(0);
  const [sellTransactions, setSellTransactions] = useState([]);
  const [priceHistory, setPriceHistory] = useState([]);
  const [volumeHistory, setVolumeHistory] = useState([]);
  const [firmDistribution, setFirmDistribution] = useState([]);
  const [priceChange24h, setPriceChange24h] = useState(0);
  const [volume24h, setVolume24h] = useState(0);
  const [fdv, setFdv] = useState(0); // Assuming some total supply for FDV calculation

  const priceChartRef = useRef(null);
  const liquidityChartRef = useRef(null);
  const volumeChartRef = useRef(null);
  const distributionChartRef = useRef(null);

  // Fetch data and set up polling
  useEffect(() => {
    if (walletAddress) {
      fetchMarketData();
      updateBalances(walletAddress);
      fetchTransactionHistory();
    }

    const pollInterval = setInterval(() => {
      if (walletAddress) {
        fetchMarketData();
        updateBalances(walletAddress);
        fetchTransactionHistory();
      }
    }, 20000);

    return () => clearInterval(pollInterval);
  }, [walletAddress]);

  // Initialize charts with more DEXScreener-like styling
  useEffect(() => {
    // Price Chart - Enhanced with candlestick-like feel using line with fills
    if (priceChartRef.current) priceChartRef.current.destroy();
    const priceCtx = document.getElementById('priceChart')?.getContext('2d');
    if (priceCtx) {
      const gradient = priceCtx.createLinearGradient(0, 0, 0, 400);
      gradient.addColorStop(0, 'rgba(0, 255, 255, 0.4)'); // Cyan for DEXScreener vibe
      gradient.addColorStop(1, 'rgba(0, 255, 255, 0)');
      priceChartRef.current = new Chart(priceCtx, {
        type: 'line',
        data: {
          labels: priceHistory.map((entry) => new Date(entry.timestamp).toLocaleTimeString()),
          datasets: [{
            label: 'BCT/USDC Price',
            data: priceHistory.map((entry) => entry.price),
            borderColor: '#00FFFF',
            backgroundColor: gradient,
            fill: true,
            tension: 0.4,
            pointRadius: 0,
            pointHoverRadius: 5,
            borderWidth: 2,
          }],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { display: false },
            tooltip: {
              backgroundColor: 'rgba(0,0,0,0.8)',
              titleColor: '#00FFFF',
              bodyColor: '#FFFFFF',
              mode: 'index',
              intersect: false,
            },
          },
          interaction: {
            mode: 'index',
            intersect: false,
          },
          scales: {
            x: { 
              display: false, 
              grid: { display: false } 
            },
            y: { 
              ticks: { color: '#FFFFFF' }, 
              grid: { color: 'rgba(255,255,255,0.1)' },
              border: { display: false }
            },
          },
          elements: {
            line: { borderWidth: 2 },
            point: { radius: 0 },
          },
        },
      });
    }

    // Liquidity Chart - Doughnut with inner text
    if (liquidityChartRef.current) liquidityChartRef.current.destroy();
    const liquidityCtx = document.getElementById('liquidityChart')?.getContext('2d');
    if (liquidityCtx) {
      liquidityChartRef.current = new Chart(liquidityCtx, {
        type: 'doughnut',
        data: {
          labels: ['USDC Pool', 'BCT Pool'],
          datasets: [{
            data: [poolState.usdcPool || 0, poolState.bctPool || 0],
            backgroundColor: ['#00FFFF', '#FF00FF'],
            borderWidth: 0,
          }],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: '70%',
          plugins: {
            legend: { display: false },
            tooltip: { enabled: false },
          },
        },
        plugins: [{
          id: 'textCenter',
          beforeDraw: (chart) => {
            const { ctx, width, height } = chart;
            ctx.restore();
            ctx.font = 'bold 18px sans-serif';
            ctx.textBaseline = 'middle';
            ctx.textAlign = 'center';
            ctx.fillStyle = '#FFFFFF';
            ctx.fillText(`$${poolState.usdcPool + poolState.bctPool * bctPrice}`, width / 2, height / 2);
            ctx.save();
          }
        }]
      });
    }

    // Volume Chart - Bar with gradient
    if (volumeChartRef.current) volumeChartRef.current.destroy();
    const volumeCtx = document.getElementById('volumeChart')?.getContext('2d');
    if (volumeCtx) {
      const gradient = volumeCtx.createLinearGradient(0, 0, 0, 400);
      gradient.addColorStop(0, '#00FFFF');
      gradient.addColorStop(1, '#00FFFF50');
      volumeChartRef.current = new Chart(volumeCtx, {
        type: 'bar',
        data: {
          labels: volumeHistory.map((entry) => new Date(entry.timestamp).toLocaleTimeString()),
          datasets: [{
            label: 'Sell Volume (BCT)',
            data: volumeHistory.map((entry) => entry.amount),
            backgroundColor: gradient,
            borderWidth: 0,
            borderRadius: 4,
          }],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { display: false },
            tooltip: {
              backgroundColor: 'rgba(0,0,0,0.8)',
              titleColor: '#00FFFF',
              bodyColor: '#FFFFFF',
            },
          },
          scales: {
            x: { 
              display: false, 
              grid: { display: false } 
            },
            y: { 
              display: false, 
              grid: { display: false } 
            },
          },
        },
      });
    }

    // Distribution Chart - Pie with labels
    if (distributionChartRef.current) distributionChartRef.current.destroy();
    const distributionCtx = document.getElementById('distributionChart')?.getContext('2d');
    if (distributionCtx) {
      distributionChartRef.current = new Chart(distributionCtx, {
        type: 'pie',
        data: {
          labels: firmDistribution.map((f) => f.firm.slice(0, 6) + '...'),
          datasets: [{
            data: firmDistribution.map((f) => f.totalBCT),
            backgroundColor: ['#00FFFF', '#FF00FF', '#FFFF00', '#00FF00', '#FF0000'],
            borderWidth: 0,
          }],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { 
              position: 'right',
              labels: { color: '#FFFFFF', font: { size: 12 } } 
            },
            tooltip: {
              backgroundColor: 'rgba(0,0,0,0.8)',
              titleColor: '#00FFFF',
              bodyColor: '#FFFFFF',
            },
          },
        },
      });
    }

    return () => {
      if (priceChartRef.current) priceChartRef.current.destroy();
      if (liquidityChartRef.current) liquidityChartRef.current.destroy();
      if (volumeChartRef.current) volumeChartRef.current.destroy();
      if (distributionChartRef.current) distributionChartRef.current.destroy();
    };
  }, [poolState, priceHistory, volumeHistory, firmDistribution]);

  const fetchMarketData = async () => {
    try {
      const poolResult = await getPoolState();
      const bctPriceResult = await getBCTPrice();
      const usdcPriceResult = await getUSDCPrice();

      if (!poolResult.success || !bctPriceResult.success || !usdcPriceResult.success) {
        throw new Error(
          poolResult.error || bctPriceResult.error || usdcPriceResult.error || 'Failed to fetch market data'
        );
      }

      setPoolState({
        usdcPool: Number(poolResult.data.usdcPool) || 0,
        bctPool: Number(poolResult.data.bctPool) || 0,
        invariant: Number(poolResult.data.invariant) || 0,
      });
      setBctPrice(Number(bctPriceResult.data) || 0);
      setUsdcPrice(Number(usdcPriceResult.data) || 0);

      // Mock FDV - assume total supply 1e9 for example
      setFdv((Number(bctPriceResult.data) || 0) * 1e9);
    } catch (error) {
      console.error('Fetch market data error:', error);
      setStatus({ type: 'error', message: `Error fetching market data: ${error.message}` });
    }
  };

  const updateBalances = async (addr) => {
    try {
      const balanceResult = await updateFirmBalances(addr);
      if (!balanceResult.success) {
        throw new Error(balanceResult.error || 'Failed to fetch balances');
      }
      setBctBalance(Number(balanceResult.data.bctBalance) || 0);
      setUsdcBalance(Number(balanceResult.data.usdcBalance) || 0);
    } catch (error) {
      console.error('Update balances error:', error);
      setStatus({ type: 'error', message: `Error fetching balances: ${error.message}` });
    }
  };

  const fetchTransactionHistory = async () => {
    try {
      const result = await getTransactionHistory();
      if (!result.success) {
        throw new Error(result.error || 'Failed to fetch transaction history');
      }
      const transactions = result.data || [];
      const sells = transactions.filter((tx) => tx.type === 'Sell');
      setSellTransactions(sells);

      const prices = sells
        .map((tx) => {
          const amount = Number(tx.amount || 0);
          const secondaryAmount = Number(tx.secondaryAmount || 0);
          if (amount === 0) return { price: 0, timestamp: tx.timestamp };
          const price = secondaryAmount / amount;
          return { price: Number.isFinite(price) ? price : 0, timestamp: tx.timestamp };
        })
        .filter((p) => p.price > 0);
      setPriceHistory(prices.slice(-60));

      // Calculate 24h change
      if (prices.length >= 2) {
        const latest = prices[prices.length - 1].price;
        const oldest = prices[0].price;
        setPriceChange24h(((latest - oldest) / oldest * 100).toFixed(2));
      }

      const volumes = sells
        .map((tx) => ({
          amount: Number(tx.amount || 0),
          timestamp: tx.timestamp,
        }))
        .filter((v) => v.amount > 0);
      setVolumeHistory(volumes.slice(-60));

      // Calculate 24h volume
      const now = Date.now();
      const vol24h = volumes
        .filter((v) => now - new Date(v.timestamp).getTime() < 24 * 60 * 60 * 1000)
        .reduce((sum, v) => sum + v.amount, 0);
      setVolume24h(vol24h);

      const firmMap = sells.reduce((acc, tx) => {
        const amount = Number(tx.amount || 0);
        if (amount > 0) {
          acc[tx.firm] = (acc[tx.firm] || 0) + amount;
        }
        return acc;
      }, {});
      const distribution = Object.entries(firmMap).map(([firm, totalBCT]) => ({ firm, totalBCT }));
      setFirmDistribution(distribution.slice(0, 5));
    } catch (error) {
      console.error('Error in fetchTransactionHistory:', error);
      setStatus({ type: 'error', message: `Error fetching transaction history: ${error.message}` });
    }
  };

  const handleSell = async () => {
    if (!walletAddress) {
      setStatus({ type: 'error', message: 'Connect a wallet to proceed' });
      return;
    }
    if (!bctAmount || isNaN(bctAmount) || parseFloat(bctAmount) <= 0) {
      setStatus({ type: 'error', message: 'Enter a valid BCT amount' });
      return;
    }
    setIsLoading(true);
    setStatus(null);
    try {
      const result = await sellBCT(walletAddress, bctAmount);
      if (!result.success) {
        throw new Error(result.error || 'Failed to sell BCT');
      }
      setStatus({ type: 'success', message: result.message });
      await Promise.all([
        updateBalances(walletAddress),
        fetchMarketData(),
        fetchTransactionHistory(),
      ]);
      setBctAmount('');
      setExpectedUSDC(0);
    } catch (error) {
      console.error('Sell error:', error);
      setStatus({ type: 'error', message: `Error selling BCT: ${error.message}` });
    } finally {
      setIsLoading(false);
    }
  };

  const calculatePreview = async () => {
    if (bctAmount && !isNaN(bctAmount) && parseFloat(bctAmount) > 0) {
      try {
        const previewResult = await calculateTradePreview(true, parseFloat(bctAmount));
        if (!previewResult.success) {
          throw new Error(previewResult.error || 'Failed to calculate preview');
        }
        setExpectedUSDC(Number(previewResult.output) || 0);
      } catch (error) {
        console.error('Calculate preview error:', error);
        setExpectedUSDC(0);
        setStatus({ type: 'error', message: `Error calculating preview: ${error.message}` });
      }
    } else {
      setExpectedUSDC(0);
    }
  };

  useEffect(() => {
    calculatePreview();
  }, [bctAmount]);

  // Calculate slippage
  const calculateSlippage = () => {
    if (!bctAmount || !expectedUSDC || !poolState.bctPool || !poolState.usdcPool) {
      return '0.00';
    }
    const currentPrice = poolState.usdcPool / poolState.bctPool;
    const effectivePrice = expectedUSDC / parseFloat(bctAmount);
    const slippagePercent = Math.abs(((currentPrice - effectivePrice) / currentPrice) * 100).toFixed(2);
    return Number.isFinite(slippagePercent) ? slippagePercent : '0.00';
  };
  const slippage = calculateSlippage();

  // Calculate advanced stats
  const priceImpact = bctAmount && poolState.bctPool
    ? ((parseFloat(bctAmount) / (poolState.bctPool + parseFloat(bctAmount))) * 100).toFixed(2)
    : '0.00';
  const poolShare = bctBalance && poolState.bctPool
    ? ((bctBalance / (poolState.bctPool + bctBalance)) * 100).toFixed(2)
    : '0.00';
  const totalBCTSold = sellTransactions.reduce((sum, tx) => sum + Number(tx.amount || 0), 0);
  const totalUSDCEarned = sellTransactions.reduce((sum, tx) => sum + Number(tx.secondaryAmount || 0), 0);
  const avgSellPrice = totalBCTSold ? (totalUSDCEarned / totalBCTSold).toFixed(3) : '0.000';
  const maxSell = sellTransactions.length
    ? Math.max(...sellTransactions.map((tx) => Number(tx.amount || 0)))
    : 0;
  const poolDepth = poolState.bctPool ? (poolState.usdcPool / poolState.bctPool).toFixed(3) : '0.000';
  const recentSells = sellTransactions.filter((tx) => {
    const txTime = new Date(tx.timestamp).getTime();
    const now = Date.now();
    return now - txTime < 24 * 60 * 60 * 1000; // Last 24 hours
  }).length;

  const getStatusBorderColor = (type) => {
    switch (type) {
      case 'success':
        return 'border-green-500/30';
      case 'error':
        return 'border-red-500/30';
      default:
        return 'border-gray-500/30';
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.8 }}
      className="min-h-screen bg-black text-white font-sans overflow-hidden"
    >
      {/* DEXScreener-like Header */}
      <div className="bg-gray-900 border-b border-gray-800 p-4 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <img src="https://via.placeholder.com/32?text=BCT" alt="BCT" className="w-8 h-8 rounded-full" />
          <div>
            <h1 className="text-xl font-bold">BCT / USDC</h1>
            <p className="text-sm text-gray-400">Base Carbon Ton / USD Coin</p>
          </div>
        </div>
        <div className="flex gap-6">
          <div>
            <p className="text-sm text-gray-400">Price</p>
            <p className="font-bold">${bctPrice.toFixed(4)}</p>
          </div>
          <div>
            <p className="text-sm text-gray-400">24h</p>
            <p className={`font-bold ${priceChange24h > 0 ? 'text-green-500' : 'text-red-500'}`}>{priceChange24h}%</p>
          </div>
          <div>
            <p className="text-sm text-gray-400">Volume</p>
            <p className="font-bold">${volume24h.toFixed(2)}</p>
          </div>
          <div>
            <p className="text-sm text-gray-400">Liquidity</p>
            <p className="font-bold">${(poolState.usdcPool + poolState.bctPool * bctPrice).toFixed(2)}</p>
          </div>
          <div>
            <p className="text-sm text-gray-400">FDV</p>
            <p className="font-bold">${fdv.toLocaleString()}</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 p-4">
        {/* Main Chart Area - Like DEXScreener's big chart */}
        <div className="lg:col-span-2 bg-gray-900 rounded-lg p-4">
          <div className="flex justify-between mb-2">
            <h2 className="text-lg font-bold">Price Chart</h2>
            <div className="flex gap-2 text-sm">
              <button className="px-2 py-1 bg-gray-800 rounded">1H</button>
              <button className="px-2 py-1 bg-gray-800 rounded">6H</button>
              <button className="px-2 py-1 bg-gray-800 rounded">24H</button>
              <button className="px-2 py-1 bg-gray-800 rounded">1W</button>
            </div>
          </div>
          <div className="h-96">
            <canvas id="priceChart" />
          </div>
        </div>

        {/* Sell Panel - Styled like swap widget */}
        <Tilt tiltMaxAngleX={10} tiltMaxAngleY={10}>
          <div className="bg-gray-900 rounded-lg p-6 border border-gray-800">
            <h3 className="text-lg font-bold mb-4">Sell BCT</h3>
            <div className="mb-4">
              <div className="flex justify-between text-sm mb-1">
                <span>BCT</span>
                <span>Balance: {bctBalance}</span>
              </div>
              <input
                type="number"
                value={bctAmount}
                onChange={(e) => setBctAmount(e.target.value)}
                className="w-full bg-gray-800 p-3 rounded text-white"
                placeholder="0.0"
              />
            </div>
            <div className="text-center my-2">
              <svg className="w-6 h-6 mx-auto text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
              </svg>
            </div>
            <div className="mb-4">
              <div className="flex justify-between text-sm mb-1">
                <span>USDC</span>
                <span>Balance: {usdcBalance}</span>
              </div>
              <input
                type="text"
                value={expectedUSDC}
                readOnly
                className="w-full bg-gray-800 p-3 rounded text-white"
                placeholder="0.0"
              />
            </div>
            <div className="grid grid-cols-2 gap-2 text-sm mb-4">
              <div>
                <p className="text-gray-400">Price Impact</p>
                <p>{priceImpact}%</p>
              </div>
              <div>
                <p className="text-gray-400">Slippage</p>
                <p>{slippage}%</p>
              </div>
            </div>
            <button
              onClick={handleSell}
              disabled={isLoading || !walletAddress}
              className="w-full bg-cyan-500 text-black font-bold py-3 rounded hover:bg-cyan-400 disabled:opacity-50"
            >
              {isLoading ? 'Processing...' : 'Sell'}
            </button>
            {status && (
              <p className={`mt-2 text-center ${status.type === 'success' ? 'text-green-500' : 'text-red-500'}`}>
                {status.message}
              </p>
            )}
          </div>
        </Tilt>
      </div>

      {/* Additional Sections - Charts and Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 p-4">
        <div className="bg-gray-900 rounded-lg p-4">
          <h4 className="text-sm font-bold mb-2">Liquidity</h4>
          <div className="h-40">
            <canvas id="liquidityChart" />
          </div>
        </div>
        <div className="bg-gray-900 rounded-lg p-4">
          <h4 className="text-sm font-bold mb-2">Volume</h4>
          <div className="h-40">
            <canvas id="volumeChart" />
          </div>
        </div>
        <div className="bg-gray-900 rounded-lg p-4">
          <h4 className="text-sm font-bold mb-2">Distribution</h4>
          <div className="h-40">
            <canvas id="distributionChart" />
          </div>
        </div>
        <div className="bg-gray-900 rounded-lg p-4">
          <h4 className="text-sm font-bold mb-2">Stats</h4>
          <div className="space-y-2 text-sm">
            <p>Total Sold: {totalBCTSold} BCT</p>
            <p>Avg Price: ${avgSellPrice}</p>
            <p>Largest Sell: {maxSell} BCT</p>
            <p>Recent Sells (24h): {recentSells}</p>
          </div>
        </div>
      </div>

      {/* Transaction History */}
      <div className="p-4 bg-gray-900 rounded-lg m-4">
        <h4 className="text-lg font-bold mb-4">Recent Sells</h4>
        <SellHistory transactions={sellTransactions.slice(0, 10)} /> {/* Limit to recent */}
      </div>
    </motion.div>
  );
}

export default Sell;