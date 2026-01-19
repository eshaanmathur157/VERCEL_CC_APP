import React, { useEffect, useState, useContext } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { WalletContext } from '../contexts/WalletContext';
import { getFirmComprehensiveStats, getTCO2Credit } from '../utils/blockchain2'; // Added getTCO2Credit
import { Award, Star, Sparkles, TrendingUp, Zap, Loader, RefreshCw, MapPin, Globe, User, ChevronDown, ChevronUp } from 'lucide-react';

// --- SUB-COMPONENT: INDIVIDUAL CREDIT CARD ---
const CreditItem = ({ id, themeColor, themeBg, themeBorder }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(false);

  const toggleOpen = async () => {
    if (!isOpen && !details) {
      setLoading(true);
      try {
        const data = await getTCO2Credit(id);
        setDetails(data);
      } catch (error) {
        console.error(`Failed to fetch credit ${id}:`, error);
      } finally {
        setLoading(false);
      }
    }
    setIsOpen(!isOpen);
  };

  return (
    <div className="mb-2">
      {/* Clickable ID Badge */}
      <motion.button
        onClick={toggleOpen}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        className={`inline-flex items-center gap-2 px-3 py-2 rounded-lg border font-mono font-bold text-sm transition-all w-full justify-between ${
          isOpen 
            ? `bg-gray-800 border-gray-600 text-white shadow-lg` 
            : `${themeBg} ${themeBorder} ${themeColor}`
        }`}
      >
        <span>#{id}</span>
        {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4 opacity-50" />}
      </motion.button>

      {/* Expandable Details Panel */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="mt-2 p-3 bg-gray-900/90 rounded-xl border border-gray-700/50 text-xs text-gray-300 space-y-2 shadow-inner">
              {loading ? (
                <div className="flex justify-center py-2">
                  <Loader className="w-4 h-4 animate-spin text-emerald-400" />
                </div>
              ) : details ? (
                <>
                  <div className="flex items-start gap-2">
                    <MapPin className="w-3 h-3 mt-0.5 text-emerald-400 shrink-0" />
                    <div>
                      <span className="block text-gray-500 text-[10px] uppercase">Location</span>
                      <span className="font-medium text-white">{details.location}</span>
                    </div>
                  </div>
                  
                  <div className="flex items-start gap-2">
                    <Globe className="w-3 h-3 mt-0.5 text-blue-400 shrink-0" />
                    <div>
                      <span className="block text-gray-500 text-[10px] uppercase">Coordinates</span>
                      <span className="font-mono text-white/80">
                        {Array.isArray(details.coordinates) ? details.coordinates.join(', ') : details.coordinates}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-start gap-2 pt-2 border-t border-gray-800">
                    <User className="w-3 h-3 mt-0.5 text-purple-400 shrink-0" />
                    <div className="overflow-hidden">
                      <span className="block text-gray-500 text-[10px] uppercase">Owner</span>
                      <span className="font-mono text-[10px] text-gray-400 truncate block w-full" title={details.owner}>
                        {details.owner === "0x0000000000000000000000000000000000000000" 
                          ? "Burned / Null" 
                          : `${details.owner.slice(0, 6)}...${details.owner.slice(-4)}`}
                      </span>
                    </div>
                  </div>
                </>
              ) : (
                <div className="text-red-400">Failed to load details</div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

// --- MAIN COMPONENT ---
const FirmCreditDetail = () => {
  const { walletAddress } = useContext(WalletContext);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(new Date());

  const tiers = [
    { name: 'platinum', label: 'Platinum', icon: Award, color: 'text-slate-300', bg: 'bg-slate-900/50', border: 'border-slate-500/30', pillBg: 'bg-slate-500/10', pillBorder: 'border-slate-500/30' },
    { name: 'gold', label: 'Gold', icon: Star, color: 'text-yellow-300', bg: 'bg-yellow-900/20', border: 'border-yellow-500/30', pillBg: 'bg-yellow-500/10', pillBorder: 'border-yellow-500/30' },
    { name: 'silver', label: 'Silver', icon: Sparkles, color: 'text-gray-300', bg: 'bg-gray-800/50', border: 'border-gray-500/30', pillBg: 'bg-gray-500/10', pillBorder: 'border-gray-500/30' },
    { name: 'bronze', label: 'Bronze', icon: TrendingUp, color: 'text-orange-300', bg: 'bg-orange-900/20', border: 'border-orange-500/30', pillBg: 'bg-orange-500/10', pillBorder: 'border-orange-500/30' },
    { name: 'grey', label: 'Grey', icon: Zap, color: 'text-purple-300', bg: 'bg-purple-900/20', border: 'border-purple-500/30', pillBg: 'bg-purple-500/10', pillBorder: 'border-purple-500/30' }
  ];

  const fetchData = async () => {
    if (!walletAddress) return;
    try {
      const data = await getFirmComprehensiveStats(walletAddress);
      setStats(data);
      setLastUpdated(new Date());
    } catch (error) {
      console.error("Failed to load details:", error);
    }
  };

  useEffect(() => {
    const loadInitial = async () => {
      setLoading(true);
      await fetchData();
      setLoading(false);
    };
    
    if (walletAddress) {
      loadInitial();
      const interval = setInterval(fetchData, 10000); 
      return () => clearInterval(interval);
    }
  }, [walletAddress]);

  if (!walletAddress) return null;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-gray-900/80 backdrop-blur-xl rounded-3xl border border-gray-700/50 p-8 shadow-2xl"
      >
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-emerald-400 to-blue-400">
              Firm Credit Portfolio
            </h2>
            <p className="text-gray-500 text-sm mt-1 flex items-center gap-2">
              <RefreshCw className="w-3 h-3" /> Auto-refreshing every 10s. Last updated: {lastUpdated.toLocaleTimeString()}
            </p>
          </div>
          {loading && <Loader className="w-6 h-6 text-emerald-400 animate-spin" />}
        </div>

        <div className="space-y-8">
          {tiers.map((tier) => {
            const tierData = stats ? stats[tier.name] : null;
            if (!tierData) return null;

            const hasData = 
              tierData.retiredGeneralIds.length > 0 || 
              tierData.retiredPriorityIds.length > 0 || 
              tierData.unretiredPriorityIds.length > 0;

            if (!hasData) return null;

            return (
              <motion.div 
                key={tier.name}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className={`rounded-2xl border ${tier.border} ${tier.bg} p-6 overflow-hidden relative`}
              >
                {/* Tier Header */}
                <div className="flex items-center gap-3 mb-6 border-b border-white/10 pb-4">
                  <div className={`p-2 rounded-lg bg-white/5 ${tier.color}`}>
                    <tier.icon className="w-6 h-6" />
                  </div>
                  <h3 className={`text-xl font-bold ${tier.color}`}>{tier.label} Tier</h3>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  
                  {/* 1. UNRETIRED PRIORITY */}
                  <div className="bg-black/20 rounded-xl p-4 border border-green-500/20">
                    <div className="flex justify-between items-center mb-4">
                      <h4 className="text-sm font-semibold text-green-400 uppercase tracking-wider">Unretired Priority</h4>
                      <span className="bg-green-500/20 text-green-400 text-xs px-2 py-1 rounded-full">Available</span>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {tierData.unretiredPriorityIds.length > 0 ? (
                        tierData.unretiredPriorityIds.map(id => (
                          <CreditItem 
                            key={id} id={id} 
                            themeColor="text-green-400" 
                            themeBg="bg-green-500/10" 
                            themeBorder="border-green-500/30" 
                          />
                        ))
                      ) : <span className="text-gray-500 text-sm italic col-span-2">None available</span>}
                    </div>
                  </div>

                  {/* 2. RETIRED PRIORITY */}
                  <div className="bg-black/20 rounded-xl p-4 border border-orange-500/20">
                    <div className="flex justify-between items-center mb-4">
                      <h4 className="text-sm font-semibold text-orange-400 uppercase tracking-wider">Retired Priority</h4>
                      <span className="bg-orange-500/20 text-orange-400 text-xs px-2 py-1 rounded-full">Burned</span>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {tierData.retiredPriorityIds.length > 0 ? (
                        tierData.retiredPriorityIds.map(id => (
                          <CreditItem 
                            key={id} id={id} 
                            themeColor="text-orange-400" 
                            themeBg="bg-orange-500/10" 
                            themeBorder="border-orange-500/30" 
                          />
                        ))
                      ) : <span className="text-gray-500 text-sm italic col-span-2">None retired</span>}
                    </div>
                  </div>

                  {/* 3. RETIRED GENERAL */}
                  <div className="bg-black/20 rounded-xl p-4 border border-blue-500/20">
                    <div className="flex justify-between items-center mb-4">
                      <h4 className="text-sm font-semibold text-blue-400 uppercase tracking-wider">Retired General</h4>
                      <span className="bg-blue-500/20 text-blue-400 text-xs px-2 py-1 rounded-full">Community</span>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {tierData.retiredGeneralIds.length > 0 ? (
                        tierData.retiredGeneralIds.map(id => (
                          <CreditItem 
                            key={id} id={id} 
                            themeColor="text-blue-400" 
                            themeBg="bg-blue-500/10" 
                            themeBorder="border-blue-500/30" 
                          />
                        ))
                      ) : <span className="text-gray-500 text-sm italic col-span-2">None retired</span>}
                    </div>
                  </div>

                </div>
              </motion.div>
            );
          })}
        </div>
      </motion.div>
    </div>
  );
};

export default FirmCreditDetail;