import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';

function Navbar() {
  const navItems = [
    'Top Contributors',
    'About Us',
    'Our Model',
    'Current BCT Prices',
  ];

  return (
    <motion.nav
      initial={{ y: -100 }}
      animate={{ y: 0 }}
      transition={{ duration: 0.6, ease: 'easeOut' }}
      className="fixed top-0 left-0 right-0 z-50"
    >
      {/* Glassmorphism Background with Energy Glow */}
      <div className="absolute inset-0 bg-gradient-to-r from-emerald-900/20 via-green-900/30 to-teal-900/20 backdrop-blur-xl border-b border-emerald-500/20 shadow-[0_8px_32px_rgba(16,185,129,0.3)]" />
      
      {/* Animated Energy Particles */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {[...Array(6)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute w-1 h-1 bg-emerald-400 rounded-full"
            style={{
              left: `${20 + i * 15}%`,
              top: '50%',
            }}
            animate={{
              y: [0, -20, 0],
              opacity: [0.3, 1, 0.3],
              scale: [1, 1.5, 1],
            }}
            transition={{
              duration: 2 + i * 0.3,
              repeat: Infinity,
              delay: i * 0.2,
            }}
          />
        ))}
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
        <div className="flex justify-between h-20 items-center">
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.2, duration: 0.5 }}
            className="flex-shrink-0 relative group"
          >
            <motion.h1 
              className="text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 via-green-300 to-teal-400 tracking-tight relative z-10"
              animate={{
                backgroundPosition: ['0% 50%', '100% 50%', '0% 50%'],
              }}
              transition={{
                duration: 3,
                repeat: Infinity,
                ease: "linear"
              }}
            >
              CarbonTrust
            </motion.h1>
            {/* Glow effect */}
            <div className="absolute inset-0 blur-xl bg-emerald-400/30 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
          </motion.div>
          
          <div className="flex space-x-4 items-center">
            {navItems.map((item, index) => (
              <motion.button
                key={item}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 * (index + 1), duration: 0.4 }}
                whileHover={{ 
                  scale: 1.05, 
                  y: -2,
                  textShadow: '0 0 10px rgba(16,185,129,0.8)'
                }}
                className="relative text-gray-300 hover:text-emerald-400 px-4 py-2 rounded-lg text-sm font-semibold transition-all duration-300 group"
              >
                {item}
                <motion.div
                  className="absolute bottom-0 left-0 right-0 h-0.5 bg-gradient-to-r from-transparent via-emerald-400 to-transparent"
                  initial={{ scaleX: 0 }}
                  whileHover={{ scaleX: 1 }}
                  transition={{ duration: 0.3 }}
                />
              </motion.button>
            ))}
            
            <Link to="/login">
              <motion.button
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.6, duration: 0.4 }}
                whileHover={{ 
                  scale: 1.05, 
                  y: -2,
                  boxShadow: '0 10px 30px rgba(16,185,129,0.4)' 
                }}
                whileTap={{ scale: 0.95 }}
                className="relative bg-gradient-to-r from-emerald-500 via-green-500 to-teal-500 text-white px-6 py-2.5 rounded-full font-bold text-sm hover:from-emerald-400 hover:via-green-400 hover:to-teal-400 transition-all duration-300 overflow-hidden group"
              >
                <span className="relative z-10 flex items-center gap-2">
                  <span>⚡</span> Firm Login
                </span>
                <motion.div
                  className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent"
                  initial={{ x: '-100%' }}
                  whileHover={{ x: '100%' }}
                  transition={{ duration: 0.6 }}
                />
              </motion.button>
            </Link>
            
            <Link to="/credits">
              <motion.button
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.7, duration: 0.4 }}
                whileHover={{ 
                  scale: 1.05, 
                  y: -2,
                  boxShadow: '0 10px 30px rgba(16,185,129,0.4)' 
                }}
                whileTap={{ scale: 0.95 }}
                className="relative bg-gradient-to-r from-teal-500 via-emerald-500 to-green-500 text-white px-6 py-2.5 rounded-full font-bold text-sm hover:from-teal-400 hover:via-emerald-400 hover:to-green-400 transition-all duration-300 overflow-hidden group"
              >
                <span className="relative z-10 flex items-center gap-2">
                  <span>🌱</span> All Credits
                </span>
                <motion.div
                  className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent"
                  initial={{ x: '-100%' }}
                  whileHover={{ x: '100%' }}
                  transition={{ duration: 0.6 }}
                />
              </motion.button>
            </Link>
          </div>
        </div>
      </div>
    </motion.nav>
  );
}

export default Navbar;