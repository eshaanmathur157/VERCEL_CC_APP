import React, { useState, useContext, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { WalletContext } from '../contexts/WalletContext';
import { retireBCT, getFirmAvailablePriorityCredits, getFirmComprehensiveStats } from '../utils/blockchain2';
import { Flame, Sparkles, TrendingUp, Zap, Award, Star, CheckCircle, XCircle } from 'lucide-react';
import FirmCreditDetail from './FirmCreditDetail';

const Retire = () => {
  const { walletAddress } = useContext(WalletContext);
  
  // --- STATE MANAGEMENT ---
  const [totalAmount, setTotalAmount] = useState(3.75); 
  const [allocations, setAllocations] = useState({ platinum: 0, gold: 0, silver: 0, bronze: 0, grey: 0 });
  
  // New split state to prevent conflicts
  const [validationStatus, setValidationStatus] = useState({ message: '', type: '' });
  const [auditResult, setAuditResult] = useState(null); 
  
  const [isLoading, setIsLoading] = useState(false);
  const [poolCredits, setPoolCredits] = useState({});

  // Constants
  const tierConversionRates = { platinum: 150, gold: 125, silver: 100, bronze: 75, grey: 50 };
  const tiers = [
    { name: 'platinum', label: 'Platinum', icon: Award, rate: 150, bct: 1.5 },
    { name: 'gold', label: 'Gold', icon: Star, rate: 125, bct: 1.25 },
    { name: 'silver', label: 'Silver', icon: Sparkles, rate: 100, bct: 1.0 },
    { name: 'bronze', label: 'Bronze', icon: TrendingUp, rate: 75, bct: 0.75 },
    { name: 'grey', label: 'Grey', icon: Zap, rate: 50, bct: 0.5 }
  ];

  // Derived Values
  const priorityAmount = totalAmount * 0.4;
  const generalAmount = totalAmount * 0.6;
  const totalBCTAllocated = Object.entries(allocations).reduce(
    (sum, [tier, count]) => sum + (count * tierConversionRates[tier] / 100), 0
  );

  const TOLERANCE = 0.01;
  const isExactMatch = () => Math.abs(totalBCTAllocated - priorityAmount) < TOLERANCE;

  // --- 1. FETCH CREDITS ---
  useEffect(() => {
    const fetchCredits = async () => {
      if (!walletAddress) { setPoolCredits({}); return; }
      try {
        // Use comprehensive stats for accuracy
        const stats = await getFirmComprehensiveStats(walletAddress);
        const formatted = {};
        Object.keys(stats).forEach(tier => {
          formatted[tier] = {
            priorityReserveCount: stats[tier].unretiredPriorityIds.length,
            creditIds: stats[tier].unretiredPriorityIds
          };
        });
        setPoolCredits(formatted);
      } catch (error) { console.error(error); }
    };

    fetchCredits();
    const interval = setInterval(fetchCredits, 10000);
    return () => clearInterval(interval);
  }, [walletAddress]);

  // --- 2. VALIDATION LOGIC ---
  useEffect(() => {
    // If a success result is shown, stop validating until user changes something
    if (auditResult && auditResult.type === 'success') return;

    if (totalAmount <= 0) {
      setValidationStatus({ message: 'Please enter a valid total BCT amount', type: 'error' });
      return;
    }
    if (totalBCTAllocated > priorityAmount + TOLERANCE) {
      setValidationStatus({ message: `❌ Allocation exceeds priority limit. Max: ${priorityAmount.toFixed(2)} BCT`, type: 'error' });
      return;
    }
    if (totalBCTAllocated > 0 && totalBCTAllocated < priorityAmount - TOLERANCE) {
      setValidationStatus({ message: `⚠️ Allocate ${(priorityAmount - totalBCTAllocated).toFixed(2)} more BCT`, type: 'warning' });
      return;
    }
    if (isExactMatch()) {
      setValidationStatus({ message: `✅ Perfect! Priority allocation matched.`, type: 'success' });
      return;
    }
    setValidationStatus({ message: '', type: '' });
  }, [totalAmount, allocations, totalBCTAllocated, priorityAmount, auditResult]);

  // --- 3. HANDLERS ---
  const handleInputInteraction = () => {
    if (auditResult) setAuditResult(null); // Clear success message on new input
  };

  const handleAllocationChange = (tier, value) => {
    handleInputInteraction();
    const numValue = Math.max(0, parseInt(value) || 0);
    setAllocations(prev => ({ ...prev, [tier]: numValue }));
  };

  const handleTotalAmountChange = (value) => {
    handleInputInteraction();
    const numValue = Math.max(0, parseFloat(value) || 0);
    setTotalAmount(numValue);
  };

  // --- 4. THE RETIRE FUNCTION (With Audit) ---
  const handleRetire = async () => {
    if (!walletAddress) return;
    
    setAuditResult(null);
    setIsLoading(true);

    try {
      // A. SNAPSHOT BEFORE
      const prevStats = await getFirmComprehensiveStats(walletAddress);
      
      const getRetiredCount = (statsObj, tierName) => 
        (statsObj?.[tierName]?.retiredGeneralIds?.length || 0) + 
        (statsObj?.[tierName]?.retiredPriorityIds?.length || 0);

      // B. EXECUTE TRANSACTION
      const result = await retireBCT(
        walletAddress,
        totalAmount,
        allocations.platinum,
        allocations.gold,
        allocations.silver,
        allocations.bronze,
        allocations.grey
      );

      if (result.success) {
        // C. SNAPSHOT AFTER (Delay for indexing)
        await new Promise(r => setTimeout(r, 2000));
        const newStats = await getFirmComprehensiveStats(walletAddress);

        // D. CALCULATE AUDIT
        let totalBurned = 0;
        let breakdown = [];
        const r = { platinum: 1.5, gold: 1.25, silver: 1.0, bronze: 0.75, grey: 0.5 };

        Object.keys(r).forEach(tier => {
          const diff = getRetiredCount(newStats, tier) - getRetiredCount(prevStats, tier);
          if (diff > 0) {
            const val = diff * r[tier];
            totalBurned += val;
            breakdown.push(`${diff} ${tier.charAt(0).toUpperCase() + tier.slice(1)} (${val.toFixed(2)} BCT)`);
          }
        });

        // E. SET FINAL RESULT
        setAuditResult({
          type: 'success',
          message: `🎉 SUCCESS! Retired ${totalAmount.toFixed(2)} BCT.`,
          subMessage: `Audited Burn: ${totalBurned.toFixed(2)} BCT removed from circulation!`,
          details: breakdown.length > 0 ? `Breakdown: ${breakdown.join(', ')}` : "Burn confirmed on-chain."
        });

        // F. RESET FORM VALUES
        setTotalAmount(3.75);
        setAllocations({ platinum: 0, gold: 0, silver: 0, bronze: 0, grey: 0 });
        
        // Refresh credits immediately
        const freshCredits = await getFirmAvailablePriorityCredits(walletAddress);
        setPoolCredits(freshCredits);

      } else {
        throw new Error(result.error || 'Transaction failed');
      }

    } catch (error) {
      console.error(error);
      setAuditResult({ type: 'error', message: `❌ Error: ${error.message}` });
    } finally {
      setIsLoading(false);
    }
  };

  // --- HELPER FUNCTIONS ---
  const distributeEvenly = () => {
    handleInputInteraction();
    const targetBCT = priorityAmount;
    let remainingBCT = targetBCT;
    const newAllocations = { platinum: 0, gold: 0, silver: 0, bronze: 0, grey: 0 };
    
    for (const tier of tiers) {
      const available = poolCredits[tier.name]?.priorityReserveCount || 0;
      const bctPerCred = tier.bct;
      const maxCreditsForBudget = Math.floor(remainingBCT / bctPerCred);
      const creditsToUse = Math.min(available, maxCreditsForBudget);
      
      if (creditsToUse > 0) {
        newAllocations[tier.name] = creditsToUse;
        remainingBCT -= creditsToUse * bctPerCred;
      }
    }
    setAllocations(newAllocations);
  };

  const smartFill = () => {
    handleInputInteraction();
    const targetBCT = priorityAmount;
    const newAllocations = { platinum: 0, gold: 0, silver: 0, bronze: 0, grey: 0 };
    let remaining = targetBCT;
    
    for (const tier of tiers) {
      const available = poolCredits[tier.name]?.priorityReserveCount || 0;
      const bctPerCred = tier.bct;
      const maxCredits = Math.floor(remaining / bctPerCred);
      const creditsToUse = Math.min(available, maxCredits);
      
      newAllocations[tier.name] = creditsToUse;
      remaining -= creditsToUse * bctPerCred;
      remaining = Math.round(remaining * 100) / 100;
    }
    setAllocations(newAllocations);
  };

  const getTierColor = (tier) => {
    switch (tier?.toLowerCase()) {
      case 'platinum': return 'from-slate-200 to-slate-400';
      case 'gold': return 'from-yellow-300 to-yellow-500';
      case 'silver': return 'from-gray-200 to-gray-400';
      case 'bronze': return 'from-orange-300 to-orange-500';
      default: return 'from-gray-300 to-gray-500';
    }
  };

  // --- RENDER ---
  const isButtonEnabled = walletAddress && !isLoading;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.8 }}
      className="min-h-screen bg-gradient-to-br from-gray-950 via-emerald-950 to-blue-950 pt-20 relative overflow-hidden"
    >
      <div className="absolute inset-0 bg-gradient-to-br from-emerald-900/20 via-transparent to-blue-900/20 animate-pulse opacity-50" />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 relative z-10">
        <motion.div
          initial={{ y: 50, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="text-center mb-12"
        >
          <h1 className="text-6xl font-black text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 via-green-300 to-blue-400 tracking-tight mb-4 drop-shadow-lg">
            Retire BCT Tokens
          </h1>
          <p className="text-gray-300 text-lg max-w-2xl mx-auto font-medium">
            Transform your BCT tokens into carbon credits across premium tiers.
          </p>
        </motion.div>

        <div className="grid lg:grid-cols-2 gap-8">
          {/* LEFT PANEL */}
          <div className="space-y-6">
            <motion.div 
              initial={{ x: -50, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              transition={{ duration: 0.5, delay: 0.3 }}
              className="bg-gray-900/90 backdrop-blur-xl rounded-2xl border border-emerald-500/20 p-6 shadow-2xl shadow-emerald-900/30"
            >
              <div className="flex items-center gap-3 mb-4">
                <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-purple-600 rounded-xl flex items-center justify-center shadow-md">
                  <TrendingUp className="w-6 h-6 text-white" />
                </div>
                <h2 className="text-2xl font-bold text-emerald-400">Total BCT Amount</h2>
              </div>
              <div className="relative">
                <input
                  type="number"
                  step="0.01"
                  value={totalAmount}
                  onChange={(e) => handleTotalAmountChange(e.target.value)}
                  className="w-full px-6 py-4 bg-gray-800/50 border border-emerald-500/30 rounded-xl text-white text-xl font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500 placeholder-gray-400 transition-all duration-300 hover:border-emerald-500/50"
                  min="0"
                />
                <div className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-400 font-medium">BCT</div>
              </div>
            </motion.div>

            <motion.div 
              initial={{ x: -50, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              transition={{ duration: 0.5, delay: 0.4 }}
              className="bg-gray-900/90 backdrop-blur-xl rounded-2xl border border-emerald-500/20 p-6 shadow-2xl shadow-emerald-900/30"
            >
              <div className="flex items-center gap-3 mb-4">
                <div className="w-12 h-12 bg-gradient-to-r from-emerald-500 to-teal-600 rounded-xl flex items-center justify-center shadow-md">
                  <Sparkles className="w-6 h-6 text-white" />
                </div>
                <h2 className="text-2xl font-bold text-emerald-400">Priority Pool Summary</h2>
              </div>
              <div className="space-y-4">
                <div className="flex justify-between items-center p-4 bg-gray-800/50 rounded-xl border border-emerald-500/30 transition-all duration-300 hover:shadow-emerald-500/20">
                  <span className="text-emerald-300 font-semibold">Priority Amount (40%)</span>
                  <span className="text-emerald-400 font-bold text-xl">{priorityAmount.toFixed(2)} BCT</span>
                </div>
                <div className="flex justify-between items-center p-4 bg-gray-800/50 rounded-xl border border-blue-500/30 transition-all duration-300 hover:shadow-blue-500/20">
                  <span className="text-blue-300 font-semibold">General Amount (60%)</span>
                  <span className="text-blue-400 font-bold text-xl">{generalAmount.toFixed(2)} BCT</span>
                </div>
                <div className={`flex justify-between items-center p-4 bg-gray-800/50 rounded-xl border transition-all duration-300 ${
                  isExactMatch() ? 'border-green-500/50 bg-green-900/20 hover:shadow-green-500/20' : 
                  totalBCTAllocated > priorityAmount ? 'border-red-500/50 bg-red-900/20 hover:shadow-red-500/20' : 
                  'border-purple-500/30 hover:shadow-purple-500/20'
                }`}>
                  <span className="text-purple-300 font-semibold">BCT Allocated</span>
                  <span className={`font-bold text-xl ${
                    isExactMatch() ? 'text-green-400' : 
                    totalBCTAllocated > priorityAmount ? 'text-red-400' : 
                    'text-purple-400'
                  }`}>{totalBCTAllocated.toFixed(2)} BCT</span>
                </div>
              </div>
            </motion.div>

            <motion.div 
              initial={{ x: -50, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              transition={{ duration: 0.5, delay: 0.5 }}
              className="bg-gray-900/90 backdrop-blur-xl rounded-2xl border border-emerald-500/20 p-6 shadow-2xl shadow-emerald-900/30"
            >
              <h3 className="text-xl font-bold text-emerald-400 mb-4">Quick Actions</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <button onClick={smartFill} className="py-3 px-4 bg-gradient-to-r from-emerald-500 to-teal-500 rounded-xl text-white font-semibold hover:scale-105 transition-transform duration-300 shadow-md hover:shadow-emerald-500/30">🎯 Smart Fill</button>
                <button onClick={distributeEvenly} className="py-3 px-4 bg-gradient-to-r from-purple-500 to-pink-500 rounded-xl text-white font-semibold hover:scale-105 transition-transform duration-300 shadow-md hover:shadow-purple-500/30">Distribute</button>
                <button onClick={() => { handleInputInteraction(); setAllocations({ platinum: 0, gold: 0, silver: 0, bronze: 0, grey: 0 }); }} className="py-3 px-4 bg-gradient-to-r from-gray-500 to-gray-600 rounded-xl text-white font-semibold hover:scale-105 transition-transform duration-300 shadow-md hover:shadow-gray-500/30">Clear</button>
              </div>
            </motion.div>
          </div>

          {/* RIGHT PANEL */}
          <div className="space-y-4">
            <motion.div 
              initial={{ x: 50, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              transition={{ duration: 0.5, delay: 0.3 }}
              className="bg-gray-900/90 backdrop-blur-xl rounded-2xl border border-emerald-500/20 p-6 shadow-2xl shadow-emerald-900/30"
            >
              <h4 className="text-2xl font-bold text-emerald-400 mb-6 text-center">🎯 Priority Tier Allocation</h4>
              <div className="space-y-4">
                {tiers.map((tier, index) => {
                  const availableCredits = poolCredits[tier.name]?.priorityReserveCount || 0;
                  const requestedCredits = allocations[tier.name];
                  const hasError = requestedCredits > availableCredits;
                  const bctValue = requestedCredits * tier.bct;
                  
                  return (
                    <motion.div 
                      key={tier.name} 
                      initial={{ y: 20, opacity: 0 }}
                      animate={{ y: 0, opacity: 1 }}
                      transition={{ duration: 0.3, delay: 0.1 * index }}
                      className={`bg-gradient-to-r ${getTierColor(tier.name)} p-4 rounded-xl shadow-lg ${hasError ? 'ring-2 ring-red-500 animate-pulse' : 'hover:shadow-xl transition-shadow duration-300'}`}
                    >
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-3">
                          <tier.icon className="w-6 h-6 text-white" />
                          <div>
                            <span className="text-white font-bold text-lg">{tier.label}</span>
                            <span className="text-white/70 text-sm ml-2">({tier.bct} BCT)</span>
                          </div>
                        </div>
                        <div className="text-right text-white">
                          <div className="font-bold">{availableCredits} available</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <input
                          type="number"
                          min="0"
                          max={availableCredits}
                          value={allocations[tier.name]}
                          onChange={(e) => handleAllocationChange(tier.name, e.target.value)}
                          className={`flex-1 px-4 py-2 bg-gray-800/50 border ${hasError ? 'border-red-500' : 'border-white/30'} rounded-xl text-white font-semibold focus:outline-none focus:ring-2 focus:ring-white/50 transition-all duration-300`}
                        />
                        <div className="text-white font-semibold min-w-[80px] text-right">= {bctValue.toFixed(2)} BCT</div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>

              {/* MESSAGES & STATUS */}
              <div className="mt-6 space-y-4">
                <AnimatePresence mode='wait'>
                  {isLoading && (
                    <motion.div 
                      initial={{ opacity: 0, scale: 0.95 }} 
                      animate={{ opacity: 1, scale: 1 }} 
                      exit={{ opacity: 0, scale: 0.95 }}
                      className="p-4 bg-blue-900/30 border border-blue-500/30 rounded-xl text-center text-blue-300 flex items-center justify-center gap-2 shadow-md"
                    >
                      <div className="w-5 h-5 border-2 border-current border-t-transparent rounded-full animate-spin" />
                      Processing Transaction...
                    </motion.div>
                  )}

                  {!isLoading && auditResult && (
                    <motion.div 
                      initial={{ opacity: 0, scale: 0.95 }} 
                      animate={{ opacity: 1, scale: 1 }} 
                      exit={{ opacity: 0, scale: 0.95 }}
                      className={`p-6 rounded-2xl border ${auditResult.type === 'success' ? 'bg-emerald-900/40 border-emerald-500/50 text-emerald-100 shadow-emerald-500/20' : 'bg-red-900/40 border-red-500/50 text-red-100 shadow-red-500/20'} shadow-lg`}
                    >
                      <div className="flex items-start gap-3">
                        {auditResult.type === 'success' ? <CheckCircle className="w-6 h-6 text-emerald-400 mt-1" /> : <XCircle className="w-6 h-6 text-red-400 mt-1" />}
                        <div>
                          <h4 className="text-lg font-bold">{auditResult.message}</h4>
                          {auditResult.subMessage && <p className="mt-1 font-mono text-emerald-300">{auditResult.subMessage}</p>}
                          {auditResult.details && <p className="mt-1 text-sm opacity-80">{auditResult.details}</p>}
                        </div>
                      </div>
                    </motion.div>
                  )}

                  {!isLoading && !auditResult && validationStatus.message && (
                    <motion.div 
                      initial={{ opacity: 0, scale: 0.95 }} 
                      animate={{ opacity: 1, scale: 1 }} 
                      exit={{ opacity: 0, scale: 0.95 }}
                      className={`p-4 rounded-xl text-center font-semibold ${validationStatus.type === 'error' ? 'bg-red-900/20 text-red-400 border border-red-500/20 shadow-red-500/20' : validationStatus.type === 'success' ? 'bg-green-900/20 text-green-400 border border-green-500/20 shadow-green-500/20' : 'bg-yellow-900/20 text-yellow-400 border border-yellow-500/20 shadow-yellow-500/20'} shadow-md`}
                    >
                      {validationStatus.message}
                    </motion.div>
                  )}
                </AnimatePresence>

                <motion.button
                  onClick={handleRetire}
                  disabled={!isButtonEnabled || (validationStatus.type === 'error' && !auditResult)}
                  className={`w-full py-6 px-8 rounded-xl font-bold text-xl transition-all duration-300 ${!isButtonEnabled ? 'bg-gray-700/50 text-gray-400 cursor-not-allowed' : 'bg-gradient-to-r from-orange-500 via-red-500 to-pink-500 text-white shadow-lg hover:shadow-orange-500/30'}`}
                  whileHover={isButtonEnabled ? { scale: 1.02 } : {}}
                  whileTap={isButtonEnabled ? { scale: 0.98 } : {}}
                >
                  <div className="flex items-center justify-center gap-3">
                    <Flame className="w-6 h-6" /> 🔥 Retire BCT Tokens <Flame className="w-6 h-6" />
                  </div>
                </motion.button>
              </div>

            </motion.div>
          </div>
        </div>
      </div>
      <FirmCreditDetail />
    </motion.div>
  );
};

export default Retire;