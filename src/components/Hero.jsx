import React from 'react';
import { motion } from 'framer-motion';

function Hero() {
  return (
    <div className="relative w-full overflow-hidden bg-slate-950 text-white">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1.5 }}
        className="min-h-screen flex items-center justify-center pt-20 relative"
      >
        {/* --- Background Elements --- */}
        
        {/* Base Gradient - Deep Dark */}
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,_var(--tw-gradient-stops))] from-emerald-900/20 via-slate-950 to-slate-950" />

        {/* Top Spotlight Source */}
        <div className="absolute -top-40 left-1/2 -translate-x-1/2 w-[600px] h-[600px] bg-emerald-500/20 blur-[120px] rounded-full pointer-events-none" />

        {/* Animated Grid Pattern with Perspective */}
        <div 
          className="absolute inset-0 bg-[linear-gradient(rgba(16,185,129,0.05)_1px,transparent_1px),linear-gradient(90deg,rgba(16,185,129,0.05)_1px,transparent_1px)] bg-[size:64px_64px] [mask-image:radial-gradient(ellipse_60%_60%_at_50%_50%,#000_10%,transparent_100%)]" 
          style={{ transform: 'perspective(1000px) rotateX(10deg) scale(1.1)' }}
        />

        {/* Floating Energy Orbs - Refined Colors */}
        {[...Array(6)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute rounded-full blur-3xl mix-blend-screen"
            style={{
              width: `${300 + i * 50}px`,
              height: `${300 + i * 50}px`,
              background: `radial-gradient(circle, rgba(52, 211, 153, ${0.15 - i * 0.02}) 0%, transparent 70%)`,
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
            }}
            animate={{
              y: [0, -40, 0],
              x: [0, 30, 0],
              scale: [1, 1.2, 1],
              opacity: [0.3, 0.5, 0.3],
            }}
            transition={{
              duration: 8 + i * 2,
              repeat: Infinity,
              ease: "easeInOut",
            }}
          />
        ))}

        {/* Particle System - Crisper */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          {[...Array(40)].map((_, i) => (
            <motion.div
              key={i}
              className="absolute w-1 h-1 bg-teal-400 rounded-full shadow-[0_0_10px_rgba(45,212,191,0.8)]"
              style={{
                left: `${Math.random() * 100}%`,
                top: `${Math.random() * 100}%`,
              }}
              animate={{
                y: [0, -150, 0],
                opacity: [0, 1, 0],
                scale: [0, 1.5, 0],
              }}
              transition={{
                duration: 4 + Math.random() * 3,
                repeat: Infinity,
                delay: Math.random() * 2,
                ease: "linear",
              }}
            />
          ))}
        </div>

        {/* --- Main Content --- */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
          
          {/* Animated Badge - Glass Pill Style */}
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2, duration: 0.8 }}
            className="inline-flex items-center gap-2 px-6 py-2 mb-10 rounded-full bg-slate-900/50 border border-emerald-500/30 backdrop-blur-md shadow-[0_0_20px_rgba(16,185,129,0.1)] hover:border-emerald-400/50 transition-colors"
          >
            <motion.span
              animate={{ rotate: 360 }}
              transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
              className="text-lg"
            >
              🌍
            </motion.span>
            <span className="text-emerald-300 font-medium tracking-wide text-xs sm:text-sm uppercase">
              Blockchain-Powered Carbon Credits
            </span>
          </motion.div>

          {/* Hero Headline */}
          <motion.div className="mb-8 relative">
            <motion.h2
              initial={{ y: 50, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.3, duration: 0.8, ease: 'easeOut' }}
              className="text-6xl md:text-8xl lg:text-9xl font-black tracking-tighter leading-[0.9]"
            >
              <span className="block text-white drop-shadow-2xl">
                Redefining
              </span>
              <motion.span
                className="block text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 via-teal-300 to-cyan-400 pb-4"
                animate={{
                  backgroundPosition: ['0% 50%', '100% 50%', '0% 50%'],
                }}
                transition={{
                  duration: 6,
                  repeat: Infinity,
                  ease: "linear"
                }}
                style={{ backgroundSize: '200% 200%' }}
              >
                Carbon Finance
              </motion.span>
            </motion.h2>
          </motion.div>
          
          {/* Subtext */}
          <motion.p
            initial={{ y: 30, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.5, duration: 0.8 }}
            className="text-lg md:text-xl lg:text-2xl text-slate-300 mb-12 max-w-3xl mx-auto leading-relaxed font-light tracking-wide"
          >
            Empowering a <span className="text-emerald-400 font-semibold glow-text">sustainable future</span> with transparent, innovative{' '}
            <span className="text-teal-400 font-semibold glow-text">carbon credit solutions</span> powered by Solana.
          </motion.p>
          
          {/* CTA Buttons */}
          <motion.div
            initial={{ y: 30, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.7, duration: 0.8 }}
            className="flex flex-col sm:flex-row gap-6 justify-center items-center"
          >
            {/* Primary Button */}
            <motion.button
              whileHover={{ scale: 1.05, boxShadow: '0 0 30px rgba(16,185,129,0.5)' }}
              whileTap={{ scale: 0.98 }}
              className="relative group bg-emerald-500 text-slate-950 px-12 py-5 rounded-full text-lg font-bold overflow-hidden transition-all hover:bg-emerald-400"
            >
              <span className="relative z-10 flex items-center gap-3">
                <motion.span
                  animate={{ rotate: [0, 15, -15, 0] }}
                  transition={{ duration: 2, repeat: Infinity, repeatDelay: 3 }}
                >
                  ⚡
                </motion.span>
                Join the Revolution
              </span>
              {/* Shine Effect */}
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/50 to-transparent skew-x-12 translate-x-[-150%] group-hover:translate-x-[150%] transition-transform duration-700 ease-in-out" />
            </motion.button>
            
            {/* Secondary Button */}
            <motion.button
              whileHover={{ scale: 1.05, backgroundColor: 'rgba(16,185,129,0.1)' }}
              whileTap={{ scale: 0.98 }}
              className="px-12 py-5 rounded-full text-lg font-bold border border-emerald-500/30 text-emerald-300 backdrop-blur-sm transition-all hover:border-emerald-400/80 hover:shadow-[0_0_20px_rgba(16,185,129,0.2)]"
            >
              Learn More →
            </motion.button>
          </motion.div>

          {/* Stats Bar - Frosted Glass Cards */}
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.9, duration: 0.8 }}
            className="mt-20 grid grid-cols-1 sm:grid-cols-3 gap-6 max-w-4xl mx-auto"
          >
            {[
              { label: 'Credits Traded', value: '10M+', icon: '🌱' },
              { label: 'CO₂ Offset', value: '500K+', icon: '🌍' },
              { label: 'Active Firms', value: '1K+', icon: '🏢' },
            ].map((stat, i) => (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 1 + i * 0.1 }}
                whileHover={{ y: -5, backgroundColor: 'rgba(16,185,129,0.08)' }}
                className="relative group p-6 rounded-2xl bg-slate-900/40 border border-white/5 backdrop-blur-xl overflow-hidden"
              >
                {/* Card Gradient Hover Effect */}
                <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                
                <div className="relative z-10">
                  <div className="text-4xl mb-3 drop-shadow-lg">{stat.icon}</div>
                  <div className="text-3xl font-black text-white tracking-tight mb-1">
                    {stat.value}
                  </div>
                  <div className="text-sm text-slate-400 font-medium uppercase tracking-wider group-hover:text-emerald-300 transition-colors">
                    {stat.label}
                  </div>
                </div>
              </motion.div>
            ))}
          </motion.div>
        </div>
        
        {/* Bottom Fade to blend with next section */}
        <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-slate-950 via-slate-950/80 to-transparent pointer-events-none" />
      </motion.div>
    </div>
  );
}

export default Hero;