import React, { useState, useEffect, useContext } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { checkFirm, analyzeCredits, getPoolStatus, calculateTradePreview, showMarketInfo } from '../utils/blockchain2';
import { WalletContext } from '../contexts/WalletContext';
import CreditHistory from './CreditHistory';

function Dashboard() {
  const { walletAddress } = useContext(WalletContext);
  const navigate = useNavigate();
  const [firmDetails, setFirmDetails] = useState(null);
  const [creditsAnalysis, setCreditsAnalysis] = useState([]);
  const [poolStatus, setPoolStatus] = useState(null);
  const [poolTier, setPoolTier] = useState('');
  const [marketData, setMarketData] = useState({ tradePreviews: null, marketInfo: null });
  const [isMarketLoading, setIsMarketLoading] = useState(false);
  const [status, setStatus] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  // --- HELPER: FORMAT RAW 18-DECIMAL TOKENS ---
  const formatTokenBalance = (rawValue) => {
    if (!rawValue) return '0.00';
    
    // Ensure input is a string
    const valStr = String(rawValue);
    
    // If it's a small number (normal float/int), just format it
    if (valStr.length <= 6 && !valStr.includes('e')) {
       return Number(valStr).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 3 });
    }

    // BLOCKCHAIN MATH: Handle 18 decimals manually string-wise to avoid overflow
    // Case 1: Less than 1 whole token (length <= 18)
    if (valStr.length <= 18) {
       const padded = valStr.padStart(19, '0'); // 0.xxxx
       const decimalPart = padded.slice(1); // after the imaginary dot
       // return "0." + first 3 decimals
       return `0.${decimalPart.slice(0, 3)}`; 
    }

    // Case 2: More than 1 whole token
    const integerPart = valStr.slice(0, valStr.length - 18);
    const decimalPart = valStr.slice(valStr.length - 18);
    
    // Format integer part with commas (e.g., 998,776)
    const formattedInteger = Number(integerPart).toLocaleString();
    
    // Combine: 998,776 + . + 299
    return `${formattedInteger}.${decimalPart.slice(0, 3)}`;
  };

  // --- LOGIC (UNTOUCHED) ---
  const fetchFirmData = async () => {
    if (!walletAddress) {
      setStatus({ success: false, error: 'No wallet address found' });
      setIsLoading(false);
      return;
    }
    try {
      const firmResult = await checkFirm(walletAddress);
      setFirmDetails(firmResult);
      const creditsResult = await analyzeCredits(walletAddress);
      setCreditsAnalysis(creditsResult.success ? creditsResult.data : []);
      setStatus({ success: true, message: 'Data updated' });
    } catch (error) {
      setStatus({ success: false, error: error.message });
    } finally {
      setIsLoading(false);
    }
  };

  const handleGetPoolStatus = async () => {
    if (!poolTier) {
      setStatus({ success: false, error: 'Please select a tier' });
      return;
    }
    try {
      const result = await getPoolStatus(poolTier);
      setPoolStatus(result);
      setStatus({ success: true, message: `Status retrieved` });
    } catch (error) {
      setStatus({ success: false, error: error.message });
    }
  };

  const fetchMarketData = async () => {
    setIsMarketLoading(true);
    try {
      const usdcToBct = await calculateTradePreview(false, 1);
      const bctToUsdc = await calculateTradePreview(true, 1);
      const marketInfo = await showMarketInfo();
      setMarketData({ tradePreviews: { usdcToBct, bctToUsdc }, marketInfo });
      setStatus({ success: true, message: 'Market data updated' });
    } catch (error) {
      setStatus({ success: false, error: `Failed: ${error.message}` });
    } finally {
      setIsMarketLoading(false);
    }
  };

  useEffect(() => {
    fetchFirmData();
    const interval = setInterval(fetchFirmData, 5000);
    return () => clearInterval(interval);
  }, [walletAddress]);

  useEffect(() => {
    fetchMarketData();
  }, []);

  // --- ANIMATION VARIANTS ---
  const containerVariants = { visible: { transition: { staggerChildren: 0.1 } } };
  const itemVariants = { hidden: { y: 20, opacity: 0 }, visible: { y: 0, opacity: 1 } };

  return (
    <div className="min-h-screen bg-slate-950 text-white font-sans selection:bg-emerald-500/30 relative overflow-hidden">
      
      {/* --- BACKGROUND VFX --- */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_var(--tw-gradient-stops))] from-emerald-900/20 via-slate-950 to-slate-950" />
        <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.02)_1px,transparent_1px)] bg-[size:40px_40px] [mask-image:radial-gradient(ellipse_80%_80%_at_50%_50%,#000_10%,transparent_100%)]" />
      </div>

      <div className="relative z-10 max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-12 pt-24">
        
        {/* --- HEADER --- */}
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col md:flex-row justify-between items-start md:items-end mb-10 border-b border-white/5 pb-6"
        >
          <div>
            <h2 className="text-4xl md:text-5xl font-black tracking-tight text-white mb-2 flex items-center gap-3">
              <span className="w-3 h-3 bg-emerald-500 rounded-full animate-pulse shadow-[0_0_10px_#10b981]" />
              Command <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-teal-400">Center</span>
            </h2>
            <p className="text-slate-400 font-mono text-sm flex items-center gap-2">
              WALLET: <span className="text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">{walletAddress ? `${walletAddress.slice(0,6)}...${walletAddress.slice(-4)}` : 'DISCONNECTED'}</span>
            </p>
          </div>
          <div className="mt-4 md:mt-0 flex items-center gap-2 text-[10px] font-mono text-emerald-500/80 bg-emerald-900/20 px-3 py-1 rounded-full border border-emerald-500/20">
             SYSTEM ONLINE • SYNCING
          </div>
        </motion.div>

        {isLoading ? (
          <div className="h-96 flex items-center justify-center">
             <div className="flex flex-col items-center gap-4">
                <div className="w-12 h-12 border-4 border-emerald-500/20 border-t-emerald-500 rounded-full animate-spin" />
                <span className="font-mono text-xs text-emerald-500 animate-pulse">INITIALIZING DATA STREAMS...</span>
             </div>
          </div>
        ) : (
          <motion.div 
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            className="grid grid-cols-1 lg:grid-cols-12 gap-6"
          >
            
            {/* --- COLUMN 1: FIRM IDENTITY (Left - Span 7) --- */}
            <motion.div variants={itemVariants} className="lg:col-span-7 flex flex-col gap-6">
              
              {/* --- HERO STATS CARD --- */}
              <div className="bg-slate-900/40 backdrop-blur-xl rounded-3xl border border-white/10 p-1 shadow-2xl relative group">
                <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/20 to-transparent rounded-3xl opacity-50 pointer-events-none" />
                
                <div className="bg-slate-950/80 rounded-[22px] p-6 h-full relative z-10">
                   <div className="flex justify-between items-center mb-6">
                      <h3 className="text-lg font-bold text-white flex items-center gap-2">
                        <span className="text-emerald-500">◈</span> Firm Overview
                      </h3>
                      {firmDetails?.registered ? (
                         <span className="px-2 py-1 rounded bg-emerald-500/20 text-emerald-400 text-[10px] font-bold border border-emerald-500/30 tracking-widest">VERIFIED</span>
                      ) : (
                         <span className="px-2 py-1 rounded bg-red-500/20 text-red-400 text-[10px] font-bold border border-red-500/30 tracking-widest">UNREGISTERED</span>
                      )}
                   </div>

                   {/* STATS GRID */}
                   <div className="grid grid-cols-2 gap-4">
                      
                      {/* Reputation */}
                      <div className="p-4 rounded-xl bg-slate-900/50 border border-white/5 relative overflow-hidden">
                         <p className="text-slate-500 text-[10px] font-bold uppercase tracking-wider mb-1">Reputation Score</p>
                         <p className="text-2xl lg:text-3xl font-mono font-bold text-white truncate">
                           {firmDetails?.reputation || 0}
                         </p>
                      </div>

                      {/* Avg Tier */}
                      <div className="p-4 rounded-xl bg-slate-900/50 border border-white/5 relative overflow-hidden">
                         <p className="text-slate-500 text-[10px] font-bold uppercase tracking-wider mb-1">Avg Tier</p>
                         <p className="text-2xl lg:text-3xl font-mono font-bold text-teal-400 truncate">
                           {firmDetails?.averageContributionTier || '-'}
                         </p>
                      </div>

                      {/* BCT Balance (FIXED DISPLAY) */}
                      <div className="col-span-2 p-4 rounded-xl bg-slate-900/50 border border-white/5 relative overflow-hidden group/card hover:border-emerald-500/30 transition-colors">
                         <div className="absolute -right-4 -bottom-4 text-6xl opacity-5 grayscale group-hover/card:grayscale-0 transition-all">🪙</div>
                         <p className="text-slate-500 text-[10px] font-bold uppercase tracking-wider mb-1">BCT Balance (Wallet)</p>
                         <div className="flex items-baseline gap-2">
                            <p className="text-3xl lg:text-5xl font-mono font-bold text-emerald-400 truncate max-w-full tracking-tight">
                               {formatTokenBalance(firmDetails?.bctBalance)}
                            </p>
                            <span className="text-xs text-emerald-500/50 font-bold mb-1">FCT</span>
                         </div>
                      </div>

                      {/* Total TCO2 */}
                      <div className="col-span-2 p-4 rounded-xl bg-slate-900/50 border border-white/5 flex justify-between items-center group/card hover:border-white/20 transition-colors">
                         <div>
                            <p className="text-slate-500 text-[10px] font-bold uppercase tracking-wider mb-1">Total Impact Deposited</p>
                            <p className="text-xl font-mono text-white">
                              {firmDetails?.totalTCO2Deposited || 0} <span className="text-sm text-slate-500">TONNES CO₂</span>
                            </p>
                         </div>
                         <div className="text-3xl bg-slate-800 rounded-lg p-2 group-hover/card:bg-emerald-500/20 transition-colors">🌱</div>
                      </div>
                   </div>
                </div>
              </div>

              {/* --- CREDITS TABLE --- */}
              <div className="bg-slate-900/40 backdrop-blur-xl rounded-3xl border border-white/10 p-6 flex-1 min-h-[300px]">
                 <h3 className="text-lg font-bold text-white mb-6 flex items-center gap-2 px-2">
                    <span className="text-emerald-500">▤</span> Credit Portfolio
                 </h3>
                 {creditsAnalysis.length > 0 ? (
                    <div className="overflow-hidden rounded-xl border border-white/5 bg-slate-950/30">
                       <table className="w-full text-left">
                          <thead className="bg-white/5 text-slate-400 text-[10px] uppercase font-bold tracking-wider">
                             <tr>
                                <th className="p-4">Tier</th>
                                <th className="p-4">Quantity</th>
                                <th className="p-4 text-right">Volume</th>
                             </tr>
                          </thead>
                          <tbody className="divide-y divide-white/5 text-sm font-mono text-slate-300">
                             {creditsAnalysis.map((tier, idx) => (
                                <motion.tr 
                                  key={idx} 
                                  initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: idx * 0.05 }}
                                  className="hover:bg-white/5 transition-colors"
                                >
                                   <td className="p-4 flex items-center gap-2">
                                      <div className={`w-1.5 h-1.5 rounded-full shadow-[0_0_5px] ${['Platinum','Gold'].includes(tier.tier) ? 'bg-yellow-400 shadow-yellow-400' : 'bg-slate-400 shadow-slate-400'}`} />
                                      {tier.tier}
                                   </td>
                                   <td className="p-4 font-bold text-white">{tier.num}</td>
                                   <td className="p-4 text-right text-emerald-400">{tier.available}</td>
                                </motion.tr>
                             ))}
                          </tbody>
                       </table>
                    </div>
                 ) : (
                    <div className="h-40 flex items-center justify-center text-slate-500 text-sm border border-dashed border-white/10 rounded-xl">
                       Portfolio Empty
                    </div>
                 )}
              </div>
            </motion.div>

            {/* --- COLUMN 2: MARKET & ACTIONS (Right - Span 5) --- */}
            <motion.div variants={itemVariants} className="lg:col-span-5 flex flex-col gap-6">
               
               {/* --- LIQUIDITY POOL CARD --- */}
               <div className="bg-gradient-to-b from-slate-900/80 to-slate-950/80 backdrop-blur-xl rounded-3xl border border-white/10 p-6 shadow-2xl">
                  <div className="flex justify-between items-center mb-6">
                     <h3 className="text-lg font-bold text-white">Live Market</h3>
                     <button 
                        onClick={fetchMarketData} 
                        disabled={isMarketLoading}
                        className="text-[10px] bg-slate-800 hover:bg-emerald-500 text-white px-3 py-1.5 rounded transition-all"
                     >
                        {isMarketLoading ? "SYNCING..." : "REFRESH"}
                     </button>
                  </div>

                  {marketData.marketInfo?.success ? (
                     <div className="space-y-5">
                        {/* USDC POOL */}
                        <div className="space-y-1">
                           <div className="flex justify-between text-[10px] font-bold text-slate-400 uppercase">
                              <span>mUSDT Pool</span>
                              <span>{formatTokenBalance(marketData.marketInfo.liquidity.usdcPool)}</span>
                           </div>
                           <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                              <motion.div 
                                initial={{ width: 0 }}
                                animate={{ width: `${Math.min(Number(marketData.marketInfo.liquidity.usdcPool) / 10000 * 100, 100)}%` }}
                                className="h-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)]"
                              />
                           </div>
                        </div>
                        {/* FCT POOL */}
                        <div className="space-y-1">
                           <div className="flex justify-between text-[10px] font-bold text-slate-400 uppercase">
                              <span>FCT Pool</span>
                              <span>{formatTokenBalance(marketData.marketInfo.liquidity.bctPool)}</span>
                           </div>
                           <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                              <motion.div 
                                initial={{ width: 0 }}
                                animate={{ width: `${Math.min(Number(marketData.marketInfo.liquidity.bctPool) / 1000 * 100, 100)}%` }}
                                className="h-full bg-teal-500 shadow-[0_0_8px_rgba(20,184,166,0.8)]"
                              />
                           </div>
                        </div>

                        {/* PRICE TICKERS */}
                        <div className="grid grid-cols-2 gap-3 mt-4">
                           <div className="bg-black/40 p-3 rounded-lg border border-white/5 text-center">
                              <div className="text-[9px] text-slate-500 font-bold uppercase mb-1">1 FCT Price</div>
                              <div className="text-lg font-mono text-emerald-300 truncate">{marketData.marketInfo.prices.bctToUsdc} <span className="text-[10px] text-slate-500">USDT</span></div>
                           </div>
                           <div className="bg-black/40 p-3 rounded-lg border border-white/5 text-center">
                              <div className="text-[9px] text-slate-500 font-bold uppercase mb-1">1 mUSDT Price</div>
                              <div className="text-lg font-mono text-teal-300 truncate">{marketData.marketInfo.prices.usdcToBct} <span className="text-[10px] text-slate-500">FCT</span></div>
                           </div>
                        </div>
                     </div>
                  ) : (
                     <div className="text-center text-red-400/80 text-xs py-8 border border-red-500/10 bg-red-500/5 rounded-xl">
                        ⚠ Market Data Unavailable
                     </div>
                  )}
               </div>

               {/* --- TIER ANALYSIS TOOL --- */}
               <div className="bg-slate-900/40 backdrop-blur-xl rounded-3xl border border-white/10 p-6 flex-1">
                  <h3 className="text-lg font-bold text-white mb-4">Tier Scanner</h3>
                  
                  <div className="flex gap-2 mb-4">
                     <select 
                        value={poolTier}
                        onChange={(e) => setPoolTier(e.target.value)}
                        className="flex-1 bg-slate-950 text-white text-sm border border-white/10 rounded-lg px-3 py-2 focus:outline-none focus:border-emerald-500 transition-colors"
                     >
                        <option value="">Select Tier...</option>
                        {['Platinum', 'Gold', 'Silver', 'Bronze', 'Grey'].map(t => (
                           <option key={t} value={t}>{t}</option>
                        ))}
                     </select>
                     <button 
                        onClick={handleGetPoolStatus}
                        className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold px-4 rounded-lg transition-transform active:scale-95"
                     >
                        SCAN
                     </button>
                  </div>

                  <AnimatePresence>
                     {poolStatus && (
                        <motion.div 
                           initial={{ opacity: 0, height: 0 }}
                           animate={{ opacity: 1, height: 'auto' }}
                           exit={{ opacity: 0, height: 0 }}
                           className="bg-black/40 rounded-xl p-4 border border-white/5 overflow-hidden"
                        >
                           <h4 className="text-xs font-bold text-emerald-400 uppercase mb-3 border-b border-white/5 pb-2">
                              {poolStatus.tier} Report
                           </h4>
                           <div className="grid grid-cols-2 gap-y-3 text-xs">
                              <div>
                                 <p className="text-slate-500 text-[9px] uppercase font-bold">General Pool</p>
                                 <p className="font-mono text-white">{poolStatus.generalPoolCount}</p>
                              </div>
                              <div>
                                 <p className="text-slate-500 text-[9px] uppercase font-bold">Priority Reserve</p>
                                 <p className="font-mono text-white">{poolStatus.priorityReserveCount}</p>
                              </div>
                              <div>
                                 <p className="text-slate-500 text-[9px] uppercase font-bold">Capacity</p>
                                 <p className="font-mono text-white">{poolStatus.totalCapacity}</p>
                              </div>
                              <div>
                                 <p className="text-slate-500 text-[9px] uppercase font-bold">Conv. Rate</p>
                                 <p className="font-mono text-emerald-400">{poolStatus.conversionRate}x</p>
                              </div>
                           </div>
                        </motion.div>
                     )}
                  </AnimatePresence>
               </div>
            </motion.div>

            {/* --- COLUMN 3: HISTORICAL DATA (Full Width) --- */}
            <motion.div variants={itemVariants} className="col-span-1 lg:col-span-12">
               <div className="bg-slate-900/40 backdrop-blur-xl rounded-3xl border border-white/10 p-8">
                  <h3 className="text-lg font-bold text-white mb-6">Transaction History</h3>
                  <div className="bg-slate-950/30 rounded-2xl p-4 border border-white/5">
                     <CreditHistory />
                  </div>
               </div>
            </motion.div>

          </motion.div>
        )}

        {/* --- TOAST NOTIFICATIONS --- */}
        <AnimatePresence>
          {status && (
             <motion.div
               initial={{ opacity: 0, y: 50, x: '-50%' }}
               animate={{ opacity: 1, y: 0, x: '-50%' }}
               exit={{ opacity: 0, y: 50, x: '-50%' }}
               className={`fixed bottom-8 left-1/2 px-6 py-3 rounded-full border backdrop-blur-xl shadow-2xl z-50 flex items-center gap-3 ${
                 status.success 
                   ? 'bg-emerald-950/90 border-emerald-500/30 text-emerald-400' 
                   : 'bg-red-950/90 border-red-500/30 text-red-400'
               }`}
             >
                <div className={`w-2 h-2 rounded-full ${status.success ? 'bg-emerald-400 shadow-[0_0_8px_#34d399] animate-pulse' : 'bg-red-400'}`} />
                <span className="text-xs font-mono font-bold">{status.success ? status.message : `ERROR: ${status.error}`}</span>
             </motion.div>
          )}
        </AnimatePresence>

      </div>
    </div>
  );
}

export default Dashboard;