import React from 'react';
import { motion } from 'framer-motion';

interface HeartLoveMeterProps {
  progress: number; // 0..1
  bursting: boolean;
  taps: number;
  maxTaps: number;
}

export const HeartLoveMeter: React.FC<HeartLoveMeterProps> = ({
  progress,
  bursting,
  taps,
  maxTaps,
}) => {
  const pct = Math.min(100, Math.round(progress * 100));
  // Liquid y goes from 108 (empty at bottom of heart) up to 4 (full)
  const fillY = 104 - progress * 98;

  return (
    <motion.div
      initial={{ opacity: 0, y: -18, scale: 0.85 }}
      animate={
        bursting
          ? {
              opacity: [1, 1, 0],
              scale: [1, 1.45, 1.85],
              rotate: [0, -4, 6, 0],
            }
          : {
              opacity: 1,
              y: 0,
              scale: 1 + progress * 0.08,
            }
      }
      transition={
        bursting
          ? { duration: 0.55, ease: [0.22, 1, 0.36, 1] }
          : { type: 'spring', stiffness: 360, damping: 22 }
      }
      className="relative flex flex-col items-center select-none pointer-events-none"
    >
      {/* Burst shockwave ring */}
      {bursting && (
        <motion.div
          initial={{ scale: 0.6, opacity: 0.9 }}
          animate={{ scale: 3.1, opacity: 0 }}
          transition={{ duration: 0.65, ease: 'easeOut' }}
          className="absolute inset-0 m-auto w-28 h-28 rounded-full border-4 border-blush-500/80"
        />
      )}

      <div className="relative w-28 h-26 sm:w-32 sm:h-28 drop-shadow-[0_10px_22px_rgba(255,92,138,0.28)]">
        <svg
          viewBox="0 0 120 110"
          className="w-full h-full overflow-visible"
          aria-label={`Шкала любви: ${pct}%`}
        >
          <defs>
            <clipPath id="heartVesselClip">
              <path d="M60 98 C60 98 10 68 10 34 C10 16 24 6 39 6 C49 6 56 12 60 19 C64 12 71 6 81 6 C96 6 110 16 110 34 C110 68 60 98 60 98 Z" />
            </clipPath>
            <linearGradient id="loveLiquidGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FF8FA8" />
              <stop offset="55%" stopColor="#FF6B92" />
              <stop offset="100%" stopColor="#FF4F7E" />
            </linearGradient>
            <linearGradient id="heartGlassGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.85" />
              <stop offset="100%" stopColor="#FFE5EC" stopOpacity="0.65" />
            </linearGradient>
          </defs>

          {/* Heart milky glass backdrop */}
          <path
            d="M60 98 C60 98 10 68 10 34 C10 16 24 6 39 6 C49 6 56 12 60 19 C64 12 71 6 81 6 C96 6 110 16 110 34 C110 68 60 98 60 98 Z"
            fill="url(#heartGlassGrad)"
            stroke="#4A3531"
            strokeWidth="4.2"
            strokeLinejoin="round"
          />

          {/* Animated sloshing liquid inside clipped heart */}
          <g clipPath="url(#heartVesselClip)">
            <motion.g
              animate={{ y: fillY }}
              transition={{ type: 'spring', stiffness: 220, damping: 24 }}
            >
              {/* Back lighter wave */}
              <motion.path
                d="M-60 0 Q -30 -8 0 0 T 60 0 T 120 0 T 180 0 V 120 H -60 Z"
                fill="#FFB6C9"
                opacity="0.7"
                animate={{ x: [0, -60] }}
                transition={{ repeat: Infinity, duration: 2.2, ease: 'linear' }}
              />
              {/* Front rich strawberry wave */}
              <motion.path
                d="M-60 2 Q -30 9 0 2 T 60 2 T 120 2 T 180 2 V 120 H -60 Z"
                fill="url(#loveLiquidGrad)"
                animate={{ x: [-60, 0] }}
                transition={{ repeat: Infinity, duration: 1.7, ease: 'linear' }}
              />
            </motion.g>

            {/* Glossy glass highlight */}
            <path
              d="M24 28 C24 20 31 14 39 14"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="4"
              strokeLinecap="round"
              opacity="0.75"
            />
          </g>

          {/* Crisp outline re-stroke so liquid sits cleanly inside */}
          <path
            d="M60 98 C60 98 10 68 10 34 C10 16 24 6 39 6 C49 6 56 12 60 19 C64 12 71 6 81 6 C96 6 110 16 110 34 C110 68 60 98 60 98 Z"
            fill="none"
            stroke="#4A3531"
            strokeWidth="4.2"
            strokeLinejoin="round"
          />
        </svg>

        {/* Center percentage label */}
        <div className="absolute inset-0 flex flex-col items-center justify-center pb-2">
          <span
            className={`font-mono text-sm sm:text-base font-bold tabular-nums transition-colors ${
              pct > 52 ? 'text-white drop-shadow-[0_1px_2px_rgba(74,53,49,0.55)]' : 'text-cocoa-900'
            }`}
          >
            {pct}%
          </span>
        </div>
      </div>

      <div className="mt-1.5 px-3.5 py-1 rounded-full bg-milk-50/90 border border-blush-300/80 shadow-sm backdrop-blur-sm">
        <span className="text-xs sm:text-sm font-bold text-cocoa-900 tabular-nums">
          Шкала любви • {taps}/{maxTaps}
        </span>
      </div>
    </motion.div>
  );
};
