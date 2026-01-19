import React from 'react';
import { motion } from 'framer-motion';

function Features() {
  const features = [
    {
      title: "Precision Credit Validation",
      description: "Validate carbon credits with advanced satellite imagery, assigning tiers based on environmental impact.",
      icon: "📡",
    },
    {
      title: "Dynamic Trading Ecosystem",
      description: "Trade Base Carbon Tonnes (BCT) via our AMM system, inspired by Uniswap, with seamless exchange integration.",
      icon: "🔄",
    },
    {
      title: "Equitable Retirement System",
      description: "Retire BCT with TCO2 fairly assigned based on firm reputation for transparency and impact.",
      icon: "🌱",
    },
    {
      title: "Reputation Through Impact",
      description: "Earn reputation by staking BCT and contributing high-quality TCO2 credits, validated by satellite imagery.",
      icon: "⭐",
    },
    {
      title: "Priority Credit Access",
      description: "Control 40% of top-tier TCO2 credits in a priority pool, with general pool access based on reputation.",
      icon: "🔑",
    },
    {
      title: "Verified Emissions Boost",
      description: "Validate emissions via satellite imagery to enhance firm reputation, rewarding transparency.",
      icon: "✅",
    },
    {
      title: "Market Integrity Shield",
      description: "Cap staking points to prevent manipulation, ensuring high-quality TCO2 credits dominate the ecosystem.",
      icon: "🛡️",
    },
  ];

  return (
    <section className="py-32 relative bg-slate-950 overflow-hidden">
      
      {/* --- Background VFX --- */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-emerald-900/10 via-slate-950 to-slate-950" />
      
      {/* Subtle Grid */}
      <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.02)_1px,transparent_1px)] bg-[size:32px_32px] [mask-image:radial-gradient(ellipse_60%_60%_at_50%_50%,#000_10%,transparent_100%)]" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        
        {/* --- Section Header --- */}
        <div className="text-center mb-20">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            className="inline-block mb-4 px-4 py-1.5 rounded-full border border-emerald-500/20 bg-emerald-500/5 backdrop-blur-md"
          >
            <span className="text-emerald-400 text-xs font-semibold tracking-widest uppercase">
              Ecosystem Features
            </span>
          </motion.div>

          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="text-4xl md:text-5xl lg:text-6xl font-black text-white tracking-tight mb-6"
          >
            Built for <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-teal-400">Transparency</span>
          </motion.h2>
          
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1, duration: 0.6 }}
            className="text-slate-400 text-lg max-w-2xl mx-auto font-light leading-relaxed"
          >
            A decentralized architecture ensuring every credit traded represents real-world environmental impact.
          </motion.p>
        </div>

        {/* --- Features Grid --- */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feature, index) => {
            // Determine if this is the last item to make it span full width
            const isLastItem = index === features.length - 1;
            
            return (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.05, duration: 0.5 }}
                whileHover={{ y: -5 }}
                className={`
                  group relative p-8 rounded-3xl 
                  bg-slate-900/40 border border-white/5 
                  backdrop-blur-sm hover:bg-slate-800/40 
                  transition-all duration-300 ease-out
                  ${isLastItem ? 'md:col-span-2 lg:col-span-3 flex flex-col md:flex-row md:items-center gap-6 text-center md:text-left bg-gradient-to-r from-emerald-900/10 to-slate-900/40' : ''}
                `}
              >
                {/* Hover Glow Effect (Gradient Border via Box Shadow approximation) */}
                <div className="absolute inset-0 rounded-3xl ring-1 ring-inset ring-transparent group-hover:ring-emerald-500/20 transition-all duration-300" />
                
                {/* Icon Container */}
                <div className={`
                  relative z-10 shrink-0
                  ${isLastItem ? 'mx-auto md:mx-0' : 'mb-6'}
                `}>
                  <div className="w-16 h-16 rounded-2xl bg-slate-950 border border-emerald-500/20 flex items-center justify-center shadow-[0_0_15px_rgba(16,185,129,0.1)] group-hover:scale-110 group-hover:shadow-[0_0_25px_rgba(16,185,129,0.2)] transition-all duration-300">
                    <span className="text-3xl filter drop-shadow-md">
                      {feature.icon}
                    </span>
                  </div>
                </div>

                {/* Text Content */}
                <div className="relative z-10">
                  <h3 className={`
                    text-xl font-bold text-white mb-3 group-hover:text-emerald-300 transition-colors
                    ${isLastItem ? 'text-2xl md:text-3xl' : ''}
                  `}>
                    {feature.title}
                  </h3>
                  <p className={`
                    text-slate-400 leading-relaxed group-hover:text-slate-300 transition-colors
                    ${isLastItem ? 'text-lg max-w-3xl' : 'text-sm'}
                  `}>
                    {feature.description}
                  </p>
                </div>

                {/* Decorative corner flash */}
                <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-br from-emerald-500/10 to-transparent rounded-tr-3xl opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export default Features;