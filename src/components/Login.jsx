import React, { useState, useContext, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { connectWallet, registerFirm, checkFirm } from '../utils/blockchain2';
import { WalletContext } from '../contexts/WalletContext';

// MetaMask Fox Logo SVG Component
const MetaMaskLogo = ({ className }) => (
  <svg className={className} viewBox="0 0 318.6 318.6" fill="none" xmlns="http://www.w3.org/2000/svg">
    <polygon fill="#E2761B" stroke="#E2761B" strokeLinecap="round" strokeLinejoin="round" points="274.1,35.5 174.6,109.4 193,65.8"/>
    <polygon fill="#E4761B" stroke="#E4761B" strokeLinecap="round" strokeLinejoin="round" points="44.4,35.5 143.1,110.1 125.6,65.8"/>
    <polygon fill="#E4761B" stroke="#E4761B" strokeLinecap="round" strokeLinejoin="round" points="238.3,206.8 211.8,247.4 268.5,263 284.8,207.7"/>
    <polygon fill="#E4761B" stroke="#E4761B" strokeLinecap="round" strokeLinejoin="round" points="33.9,207.7 50.1,263 106.8,247.4 80.3,206.8"/>
    <polygon fill="#E4761B" stroke="#E4761B" strokeLinecap="round" strokeLinejoin="round" points="103.6,138.2 87.8,162.1 144.1,164.6 142.1,104.1"/>
    <polygon fill="#E4761B" stroke="#E4761B" strokeLinecap="round" strokeLinejoin="round" points="214.9,138.2 175.9,103.4 174.6,164.6 230.8,162.1"/>
    <polygon fill="#E4761B" stroke="#E4761B" strokeLinecap="round" strokeLinejoin="round" points="106.8,247.4 140.6,230.9 111.4,208.1"/>
    <polygon fill="#E4761B" stroke="#E4761B" strokeLinecap="round" strokeLinejoin="round" points="177.9,230.9 211.8,247.4 207.1,208.1"/>
    <polygon fill="#D7C1B3" stroke="#D7C1B3" strokeLinecap="round" strokeLinejoin="round" points="211.8,247.4 177.9,230.9 180.6,253 180.3,262.3"/>
    <polygon fill="#D7C1B3" stroke="#D7C1B3" strokeLinecap="round" strokeLinejoin="round" points="106.8,247.4 138.3,262.3 138.1,253 140.6,230.9"/>
    <polygon fill="#233447" stroke="#233447" strokeLinecap="round" strokeLinejoin="round" points="138.8,193.5 110.6,185.2 130.5,176.1"/>
    <polygon fill="#233447" stroke="#233447" strokeLinecap="round" strokeLinejoin="round" points="179.7,193.5 188,176.1 208,185.2"/>
    <polygon fill="#CD6116" stroke="#CD6116" strokeLinecap="round" strokeLinejoin="round" points="106.8,247.4 111.6,206.8 80.3,207.7"/>
    <polygon fill="#CD6116" stroke="#CD6116" strokeLinecap="round" strokeLinejoin="round" points="207,206.8 211.8,247.4 238.3,207.7"/>
    <polygon fill="#CD6116" stroke="#CD6116" strokeLinecap="round" strokeLinejoin="round" points="230.8,162.1 174.6,164.6 179.8,193.5 188.1,176.1 208.1,185.2"/>
    <polygon fill="#CD6116" stroke="#CD6116" strokeLinecap="round" strokeLinejoin="round" points="110.6,185.2 130.6,176.1 138.8,193.5 144.1,164.6 87.8,162.1"/>
    <polygon fill="#E4751F" stroke="#E4751F" strokeLinecap="round" strokeLinejoin="round" points="87.8,162.1 111.4,208.1 110.6,185.2"/>
    <polygon fill="#E4751F" stroke="#E4751F" strokeLinecap="round" strokeLinejoin="round" points="208.1,185.2 207.1,208.1 230.8,162.1"/>
    <polygon fill="#E4751F" stroke="#E4751F" strokeLinecap="round" strokeLinejoin="round" points="144.1,164.6 138.8,193.5 145.4,227.6 146.9,182.7"/>
    <polygon fill="#E4751F" stroke="#E4751F" strokeLinecap="round" strokeLinejoin="round" points="174.6,164.6 171.9,182.6 173.1,227.6 179.8,193.5"/>
    <polygon fill="#F6851B" stroke="#F6851B" strokeLinecap="round" strokeLinejoin="round" points="179.8,193.5 173.1,227.6 177.9,230.9 207.1,208.1 208.1,185.2"/>
    <polygon fill="#F6851B" stroke="#F6851B" strokeLinecap="round" strokeLinejoin="round" points="110.6,185.2 111.4,208.1 140.6,230.9 145.4,227.6 138.8,193.5"/>
    <polygon fill="#C0AD9E" stroke="#C0AD9E" strokeLinecap="round" strokeLinejoin="round" points="180.3,262.3 180.6,253 178.1,250.8 140.4,250.8 138.1,253 138.3,262.3 106.8,247.4 117.8,256.4 140.1,271.9 178.4,271.9 200.8,256.4 211.8,247.4"/>
    <polygon fill="#161616" stroke="#161616" strokeLinecap="round" strokeLinejoin="round" points="177.9,230.9 173.1,227.6 145.4,227.6 140.6,230.9 138.1,253 140.4,250.8 178.1,250.8 180.6,253"/>
    <polygon fill="#763D16" stroke="#763D16" strokeLinecap="round" strokeLinejoin="round" points="278.3,114.2 286.8,73.4 274.1,35.5 177.9,106.9 214.9,138.2 267.2,153.5 278.8,140 273.8,136.4 281.8,129.1 275.6,124.3 283.6,118.2"/>
    <polygon fill="#763D16" stroke="#763D16" strokeLinecap="round" strokeLinejoin="round" points="31.8,73.4 40.3,114.2 34.9,118.2 42.9,124.3 36.8,129.1 44.8,136.4 39.8,140 51.3,153.5 103.6,138.2 140.6,106.9 44.4,35.5"/>
    <polygon fill="#F6851B" stroke="#F6851B" strokeLinecap="round" strokeLinejoin="round" points="267.2,153.5 214.9,138.2 230.8,162.1 207.1,208.1 238.3,207.7 284.8,207.7"/>
    <polygon fill="#F6851B" stroke="#F6851B" strokeLinecap="round" strokeLinejoin="round" points="103.6,138.2 51.3,153.5 33.9,207.7 80.3,207.7 111.4,208.1 87.8,162.1"/>
    <polygon fill="#F6851B" stroke="#F6851B" strokeLinecap="round" strokeLinejoin="round" points="174.6,164.6 177.9,106.9 193.1,65.8 125.6,65.8 140.6,106.9 144.1,164.6 145.3,182.8 145.4,227.6 173.1,227.6 173.3,182.8"/>
  </svg>
);

function Login() {
  const [status, setStatus] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [hasMetaMask, setHasMetaMask] = useState(true);
  const { setWalletAddress: setGlobalWalletAddress, walletAddress } = useContext(WalletContext);
  const navigate = useNavigate();

  // Check if MetaMask is installed
  useEffect(() => {
    setHasMetaMask(typeof window.ethereum !== 'undefined');
  }, []);

  // Auto-redirect if already connected
  useEffect(() => {
    if (walletAddress) {
      navigate('/dashboard');
    }
  }, [walletAddress, navigate]);

  const handleConnect = async () => {
    if (!hasMetaMask) {
      setStatus({ success: false, error: 'MetaMask not detected. Please install MetaMask extension.' });
      return;
    }

    setIsLoading(true);
    setStatus(null);
    
    try {
      // Connect to MetaMask (Sepolia Network)
      const connectResult = await connectWallet();
      
      if (!connectResult.success) {
        throw new Error(connectResult.error);
      }

      const walletAddr = connectResult.address;
      
      // Check if firm is registered
      const firmResult = await checkFirm(walletAddr);
      
      if (firmResult.success && firmResult.registered) {
        // Firm already registered, proceed to dashboard
        setGlobalWalletAddress(walletAddr);
        setStatus({ 
          success: true, 
          message: `Welcome back! Redirecting to dashboard...`,
          registered: true,
          walletAddress: walletAddr
        });
        setTimeout(() => navigate('/dashboard'), 1500);
      } else {
        // Firm not registered, offer registration
        setGlobalWalletAddress(walletAddr);
        setStatus({ 
          success: true, 
          message: `Wallet connected: ${walletAddr.slice(0, 6)}...${walletAddr.slice(-4)}`,
          registered: false,
          walletAddress: walletAddr
        });
      }
    } catch (error) {
      setStatus({ success: false, error: error.message });
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegister = async () => {
    setIsLoading(true);
    try {
      const result = await registerFirm();
      
      if (result.success) {
        setStatus({ 
          success: true, 
          message: 'Firm registered successfully! Redirecting to dashboard...',
          registered: true
        });
        setTimeout(() => navigate('/dashboard'), 1500);
      } else {
        throw new Error(result.error);
      }
    } catch (error) {
      setStatus({ success: false, error: error.message });
    } finally {
      setIsLoading(false);
    }
  };

  const openMetaMaskInstall = () => {
    window.open('https://metamask.io/download/', '_blank');
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.8 }}
      className="min-h-screen flex items-center justify-center pt-20 relative overflow-hidden"
    >
      {/* Enhanced Gradient Background */}
      <div className="absolute inset-0 bg-gradient-to-br from-slate-950 via-emerald-950 via-teal-950 to-cyan-950" />
      
      {/* Animated Grid Pattern */}
      <div className="absolute inset-0 bg-[linear-gradient(rgba(16,185,129,0.1)_1px,transparent_1px),linear-gradient(90deg,rgba(16,185,129,0.1)_1px,transparent_1px)] bg-[size:60px_60px] [mask-image:radial-gradient(ellipse_80%_50%_at_50%_50%,#000_40%,transparent_100%)]" />
      
      {/* Floating Energy Orbs */}
      {[...Array(6)].map((_, i) => (
        <motion.div
          key={i}
          className="absolute rounded-full blur-3xl opacity-20"
          style={{
            width: `${200 + i * 60}px`,
            height: `${200 + i * 60}px`,
            background: `radial-gradient(circle, rgba(16,185,129,0.4) 0%, transparent 70%)`,
            left: `${10 + i * 15}%`,
            top: `${15 + (i % 3) * 30}%`,
          }}
          animate={{
            scale: [1, 1.2, 1],
            opacity: [0.1, 0.3, 0.1],
          }}
          transition={{
            duration: 5 + i * 0.5,
            repeat: Infinity,
            delay: i * 0.8,
          }}
        />
      ))}
      
      {/* Particle System */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {[...Array(30)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute w-1 h-1 bg-emerald-400/40 rounded-full"
            style={{
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
            }}
            animate={{
              y: [0, -100, 0],
              opacity: [0, 0.8, 0],
              scale: [0, 1, 0],
            }}
            transition={{
              duration: 3 + Math.random() * 2,
              repeat: Infinity,
              delay: Math.random() * 2,
            }}
          />
        ))}
      </div>

      <motion.div
        initial={{ y: 50, opacity: 0, scale: 0.9 }}
        animate={{ y: 0, opacity: 1, scale: 1 }}
        transition={{ delay: 0.2, duration: 0.6, type: "spring", stiffness: 100 }}
        className="max-w-md w-full mx-4 relative z-10 group"
      >
        {/* Glassmorphism Card */}
        <div className="relative bg-gradient-to-br from-emerald-900/30 via-teal-900/30 to-cyan-900/30 backdrop-blur-2xl rounded-3xl p-10 border border-emerald-500/40 shadow-[0_8px_32px_rgba(16,185,129,0.3)] overflow-hidden">
          {/* Animated Border Glow */}
          <div className="absolute inset-0 rounded-3xl bg-gradient-to-r from-emerald-500/0 via-emerald-500/30 to-emerald-500/0 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
          
          {/* Inner Glow */}
          <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/5 via-transparent to-teal-500/5 rounded-3xl" />
          
          <div className="relative z-10">
            {/* Logo and Title */}
            <div className="text-center mb-10">
              <motion.div
                initial={{ scale: 0, rotate: -180 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ delay: 0.3, type: "spring", stiffness: 200 }}
                className="relative mx-auto mb-6"
              >
                <motion.div
                  className="w-24 h-24 mx-auto bg-gradient-to-br from-orange-400 via-orange-500 to-orange-600 rounded-3xl p-4 shadow-[0_10px_40px_rgba(249,115,22,0.4)] relative"
                  whileHover={{ scale: 1.1, rotate: [0, -5, 5, 0] }}
                  transition={{ duration: 0.5 }}
                >
                  <MetaMaskLogo className="w-full h-full" />
                  {/* Glow effect */}
                  <div className="absolute inset-0 rounded-3xl bg-orange-400/30 blur-xl opacity-0 group-hover:opacity-100 transition-opacity" />
                </motion.div>
              </motion.div>
              
              <motion.h2 
                className="text-4xl font-black mb-3"
                animate={{
                  backgroundPosition: ['0% 50%', '100% 50%', '0% 50%'],
                }}
                transition={{
                  duration: 5,
                  repeat: Infinity,
                  ease: "linear"
                }}
                style={{ backgroundSize: '200% 200%' }}
              >
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 via-green-300 to-teal-400">
                  Carbon Credit Platform
                </span>
              </motion.h2>
              
              <p className="text-gray-300 mt-2 text-lg">Connect your wallet to get started</p>
            </div>

            {/* Network Badge */}
            <motion.div 
              className="flex justify-center mb-8"
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
            >
              <div className="flex items-center gap-3 px-5 py-2.5 bg-gradient-to-r from-purple-900/40 to-indigo-900/40 rounded-full border border-purple-500/40 backdrop-blur-sm shadow-lg">
                <motion.div
                  className="w-3 h-3 bg-purple-400 rounded-full"
                  animate={{ 
                    scale: [1, 1.3, 1],
                    opacity: [1, 0.7, 1]
                  }}
                  transition={{ duration: 2, repeat: Infinity }}
                />
                <span className="text-purple-200 text-sm font-bold">Sepolia Testnet</span>
              </div>
            </motion.div>

            {/* MetaMask Not Installed Warning */}
            {!hasMetaMask && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="mb-6 p-5 bg-gradient-to-br from-yellow-900/40 to-orange-900/40 border border-yellow-500/40 rounded-2xl backdrop-blur-sm"
              >
                <p className="text-yellow-200 text-sm text-center mb-4 font-semibold flex items-center justify-center gap-2">
                  <span className="text-xl">⚠️</span>
                  MetaMask extension not detected
                </p>
                <motion.button
                  onClick={openMetaMaskInstall}
                  whileHover={{ scale: 1.05, y: -2 }}
                  whileTap={{ scale: 0.95 }}
                  className="w-full py-3 bg-gradient-to-r from-yellow-500 to-orange-500 hover:from-yellow-400 hover:to-orange-400 text-black font-bold rounded-xl transition-all shadow-lg shadow-yellow-500/30"
                >
                  Install MetaMask →
                </motion.button>
              </motion.div>
            )}

            {/* Connect Button */}
            <motion.button
              whileHover={{ 
                scale: 1.03, 
                y: -3,
                boxShadow: '0 15px 40px rgba(249,115,22,0.5)' 
              }}
              whileTap={{ scale: 0.97 }}
              onClick={handleConnect}
              disabled={isLoading || !hasMetaMask}
              className={`relative w-full bg-gradient-to-r from-orange-500 via-orange-600 to-red-500 text-white px-8 py-5 rounded-2xl font-black text-lg transition-all flex items-center justify-center gap-3 shadow-[0_10px_30px_rgba(249,115,22,0.4)] overflow-hidden group ${
                (isLoading || !hasMetaMask) ? 'opacity-50 cursor-not-allowed' : ''
              }`}
            >
              {/* Shine effect */}
              <motion.div
                className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent"
                initial={{ x: '-100%' }}
                whileHover={{ x: '100%' }}
                transition={{ duration: 0.6 }}
              />
              
              <MetaMaskLogo className="w-8 h-8 relative z-10" />
              {isLoading ? (
                <span className="flex items-center gap-3 relative z-10">
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                    className="w-6 h-6 border-3 border-white/30 border-t-white rounded-full"
                  />
                  Connecting...
                </span>
              ) : (
                <span className="relative z-10">Connect with MetaMask</span>
              )}
            </motion.button>

            {/* Registration Button (shown when wallet connected but not registered) */}
            <AnimatePresence>
              {status && status.success && !status.registered && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.3 }}
                  className="mt-6"
                >
                  <div className="p-5 bg-gradient-to-br from-emerald-900/40 to-teal-900/40 border border-emerald-500/40 rounded-2xl mb-5 backdrop-blur-sm">
                    <p className="text-emerald-200 text-center text-sm font-semibold flex items-center justify-center gap-2">
                      <motion.span
                        animate={{ rotate: [0, 360] }}
                        transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                      >
                        ✨
                      </motion.span>
                      New here? Register your wallet as a firm to start trading carbon credits!
                    </p>
                  </div>
                  <motion.button
                    whileHover={{ 
                      scale: 1.03, 
                      y: -3,
                      boxShadow: '0 15px 40px rgba(16,185,129,0.5)' 
                    }}
                    whileTap={{ scale: 0.97 }}
                    onClick={handleRegister}
                    disabled={isLoading}
                    className={`relative w-full bg-gradient-to-r from-emerald-500 via-green-500 to-teal-500 text-white px-8 py-5 rounded-2xl font-black text-lg transition-all shadow-[0_10px_30px_rgba(16,185,129,0.4)] overflow-hidden group ${
                      isLoading ? 'opacity-50 cursor-not-allowed' : ''
                    }`}
                  >
                    {/* Shine effect */}
                    <motion.div
                      className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent"
                      initial={{ x: '-100%' }}
                      whileHover={{ x: '100%' }}
                      transition={{ duration: 0.6 }}
                    />
                    {isLoading ? (
                      <span className="flex items-center justify-center gap-3 relative z-10">
                        <motion.div
                          animate={{ rotate: 360 }}
                          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                          className="w-6 h-6 border-3 border-white/30 border-t-white rounded-full"
                        />
                        Registering on Blockchain...
                      </span>
                    ) : (
                      <span className="relative z-10 flex items-center gap-2">
                        <motion.span
                          animate={{ y: [0, -5, 0] }}
                          transition={{ duration: 1.5, repeat: Infinity }}
                        >
                          🚀
                        </motion.span>
                        Register as Firm
                      </span>
                    )}
                  </motion.button>
            </motion.div>
          )}
        </AnimatePresence>

            {/* Status Messages */}
            <AnimatePresence>
              {status && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  transition={{ duration: 0.3 }}
                  className={`mt-6 p-5 rounded-2xl text-center backdrop-blur-sm border-2 ${
                    status.success 
                      ? 'bg-gradient-to-br from-emerald-900/40 to-green-900/40 border-emerald-500/50 text-emerald-200 shadow-[0_8px_32px_rgba(16,185,129,0.3)]' 
                      : 'bg-gradient-to-br from-red-900/40 to-orange-900/40 border-red-500/50 text-red-200 shadow-[0_8px_32px_rgba(239,68,68,0.3)]'
                  }`}
                >
                  {status.success ? (
                    <div className="flex items-center justify-center gap-3">
                      <motion.div
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={{ type: "spring", stiffness: 200 }}
                        className="w-6 h-6 rounded-full bg-emerald-400 flex items-center justify-center"
                      >
                        <svg className="w-4 h-4 text-emerald-900" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                        </svg>
                      </motion.div>
                      <span className="font-semibold">{status.message}</span>
                    </div>
                  ) : (
                    <div className="flex items-center justify-center gap-3">
                      <motion.div
                        animate={{ rotate: [0, -10, 10, 0] }}
                        transition={{ duration: 0.5 }}
                        className="text-2xl"
                      >
                        ⚠️
                      </motion.div>
                      <span className="font-semibold">{status.error}</span>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>

            {/* Footer Info */}
            <div className="mt-8 text-center space-y-2">
              <p className="text-gray-400 text-xs">
                By connecting, you agree to interact with smart contracts on the Sepolia network.
              </p>
              <p className="text-gray-500 text-xs">
                Need Sepolia ETH? Get some from a{' '}
                <a 
                  href="https://sepoliafaucet.com" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="text-emerald-400 hover:text-emerald-300 underline font-semibold transition-colors"
                >
                  faucet
                </a>
              </p>
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

export default Login;