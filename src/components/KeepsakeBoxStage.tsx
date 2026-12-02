import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Lock, Unlock, Delete, Sparkles, KeyRound } from 'lucide-react';
import { soundEngine } from '../engine/soundEngine';

interface KeepsakeBoxStageProps {
  onOpenAlbum: () => void;
  onUnlockBurst: () => void;
}

const SECRET_CODE = '04092026';

export const KeepsakeBoxStage: React.FC<KeepsakeBoxStageProps> = ({
  onOpenAlbum,
  onUnlockBurst,
}) => {
  const [digits, setDigits] = useState<string>('');
  const [isWrong, setIsWrong] = useState(false);
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [hintError, setHintError] = useState<string | null>(null);

  const handleInputDigit = useCallback(
    (d: string) => {
      if (isUnlocked) return;
      soundEngine.unlock();

      setDigits((prev) => {
        if (prev.length >= 8) return prev;
        const next = prev + d;
        soundEngine.playKeyClick(next.length);
        setHintError(null);

        if (next.length === 8) {
          if (next === SECRET_CODE) {
            setTimeout(() => {
              setIsUnlocked(true);
              soundEngine.playUnlockSuccess();
              onUnlockBurst();
            }, 140);
          } else {
            setTimeout(() => {
              soundEngine.playWrongCode();
              setIsWrong(true);
              setHintError('Почти! Вспомни день нашего начала (ДДММГГГГ) :3');
              setTimeout(() => {
                setIsWrong(false);
                setDigits('');
              }, 520);
            }, 120);
          }
        }
        return next;
      });
    },
    [isUnlocked, onUnlockBurst]
  );

  const handleBackspace = useCallback(() => {
    if (isUnlocked) return;
    soundEngine.playKeyClick(-1);
    setHintError(null);
    setDigits((prev) => prev.slice(0, -1));
  }, [isUnlocked]);

  // Physical keyboard support (0-9, Backspace)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isUnlocked) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onOpenAlbum();
        }
        return;
      }
      if (/^[0-9]$/.test(e.key)) {
        handleInputDigit(e.key);
      } else if (e.key === 'Backspace') {
        handleBackspace();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleInputDigit, handleBackspace, isUnlocked, onOpenAlbum]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className="relative z-10 w-full max-w-md mx-auto px-4 py-3 flex flex-col items-center justify-center min-h-dvh pb-[max(1rem,env(safe-area-inset-bottom))]"
    >
      {/* Top Pusheen congratulation pill */}
      <motion.div
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="flex items-center gap-2.5 bg-milk-50/95 border border-blush-300/80 rounded-full pl-2 pr-4 py-1.5 shadow-pastel mb-3"
      >
        <img
          src="./stickers/pusheen_heart.png"
          alt="Радостный Пушин"
          className="w-9 h-9 object-contain"
        />
        <span className="text-xs sm:text-sm font-bold text-cocoa-900">
          {isUnlocked
            ? 'Ура!! Шкатулка открыта! :3'
            : 'Пушин очень рад и дарит тебе шкатулку!'}
        </span>
      </motion.div>

      {/* Keepsake Box Illustration (Closed -> Open transition) */}
      <div className="relative w-44 h-36 sm:w-56 sm:h-44 flex items-center justify-center mb-2">
        {/* Soft radiant glow behind box */}
        <motion.div
          animate={{
            scale: isUnlocked ? [1, 1.25, 1.15] : [1, 1.06, 1],
            opacity: isUnlocked ? 0.9 : 0.45,
          }}
          transition={{ duration: isUnlocked ? 0.8 : 3, repeat: isUnlocked ? 0 : Infinity }}
          className="absolute w-44 h-44 rounded-full bg-radial from-blush-300/60 via-blush-200/30 to-transparent blur-xl pointer-events-none"
          style={{
            background:
              'radial-gradient(circle, rgba(255,155,180,0.48) 0%, rgba(253,226,232,0.18) 60%, transparent 100%)',
          }}
        />

        <AnimatePresence mode="wait">
          {!isUnlocked ? (
            <motion.img
              key="closed-box"
              src="./sprites/box_closed.png"
              alt="Закрытая пастельная шкатулка с замочком"
              initial={{ scale: 0.85, opacity: 0 }}
              animate={{ scale: 1, opacity: 1, y: [0, -5, 0] }}
              exit={{ scale: 1.08, opacity: 0 }}
              transition={{
                y: { repeat: Infinity, duration: 3.4, ease: 'easeInOut' },
                duration: 0.35,
              }}
              className={`relative z-10 w-full h-full object-contain drop-shadow-[0_12px_20px_rgba(120,70,80,0.18)] ${
                isWrong ? 'animate-shake' : ''
              }`}
            />
          ) : (
            <motion.img
              key="open-box"
              src="./sprites/box_open.png"
              alt="Открытая пастельная шкатулка с альбомом внутри"
              initial={{ scale: 0.88, opacity: 0, y: 8 }}
              animate={{ scale: 1.05, opacity: 1, y: 0 }}
              transition={{ type: 'spring', stiffness: 280, damping: 20 }}
              className="relative z-10 w-full h-full object-contain drop-shadow-[0_14px_26px_rgba(255,105,145,0.28)]"
            />
          )}
        </AnimatePresence>
      </div>

      {/* Password Card OR Open Album CTA */}
      <AnimatePresence mode="wait">
        {!isUnlocked ? (
          <motion.div
            key="lock-panel"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            className={`w-full bg-milk-50/92 backdrop-blur-md border border-blush-300/90 rounded-[24px] p-4 sm:p-5 shadow-pastel ${
              isWrong ? 'animate-shake' : ''
            }`}
          >
            {/* Hint Banner */}
            <div className="flex items-center justify-center gap-2 text-cocoa-900 mb-3">
              <div className="w-7 h-7 rounded-full bg-blush-100 flex items-center justify-center text-blush-600 flex-shrink-0">
                <KeyRound className="w-3.5 h-3.5" />
              </div>
              <p className="text-xs sm:text-sm font-bold text-center">
                Подсказка: <span className="text-blush-600">День нашего начала</span>
              </p>
            </div>

            {/* 8-Digit Date Slots (DD.MM.YYYY) */}
            <div
              className="flex items-center justify-center gap-1 sm:gap-1.5 mb-2"
              aria-label="Поле ввода 8-значного пароля"
            >
              {Array.from({ length: 8 }).map((_, idx) => {
                const char = digits[idx] || '';
                const isActive = idx === digits.length;
                return (
                  <React.Fragment key={idx}>
                    {(idx === 2 || idx === 4) && (
                      <span className="text-blush-400 font-bold text-base px-0.5 select-none">
                        .
                      </span>
                    )}
                    <div
                      className={`w-8 h-10 sm:w-9 sm:h-11 rounded-xl border-2 flex items-center justify-center font-mono text-base sm:text-lg font-bold tabular-nums transition-all ${
                        isWrong
                          ? 'border-red-400 bg-red-50 text-red-600'
                          : char
                          ? 'border-blush-500 bg-blush-50 text-cocoa-900 shadow-sm'
                          : isActive
                          ? 'border-blush-400 bg-white ring-2 ring-blush-200'
                          : 'border-blush-200 bg-milk-100 text-cocoa-500'
                      }`}
                    >
                      {char || (isActive ? '_' : '')}
                    </div>
                  </React.Fragment>
                );
              })}
            </div>

            <div className="min-h-[20px] mb-2.5 text-center">
              {hintError ? (
                <p className="text-xs font-bold text-blush-600">{hintError}</p>
              ) : (
                <p className="text-[11px] font-semibold text-cocoa-500 flex items-center justify-center gap-1">
                  <Lock className="w-3 h-3" /> Введи дату в формате ДДММГГГГ
                </p>
              )}
            </div>

            {/* Tactile Mobile-First Keypad */}
            <div className="grid grid-cols-3 gap-2 max-w-[272px] mx-auto">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => handleInputDigit(num)}
                  className="min-h-[48px] rounded-2xl bg-white border border-blush-200 font-mono text-lg font-bold text-cocoa-900 shadow-[0_2px_0_0_#F3D5DE] active:translate-y-[2px] active:shadow-none hover-lift sm:hover:bg-blush-50 transition-transform"
                >
                  {num}
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  setDigits('');
                  setHintError(null);
                  soundEngine.playKeyClick(-2);
                }}
                className="min-h-[48px] rounded-2xl bg-milk-200/70 border border-blush-200 text-xs font-bold text-cocoa-700 active:scale-95 transition-transform"
              >
                Сброс
              </button>
              <button
                type="button"
                onClick={() => handleInputDigit('0')}
                className="min-h-[48px] rounded-2xl bg-white border border-blush-200 font-mono text-lg font-bold text-cocoa-900 shadow-[0_2px_0_0_#F3D5DE] active:translate-y-[2px] active:shadow-none hover-lift sm:hover:bg-blush-50 transition-transform"
              >
                0
              </button>
              <button
                type="button"
                aria-label="Удалить цифру"
                onClick={handleBackspace}
                className="min-h-[48px] rounded-2xl bg-blush-100/80 border border-blush-200 flex items-center justify-center text-cocoa-900 active:scale-95 transition-transform"
              >
                <Delete className="w-5 h-5" />
              </button>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="unlocked-panel"
            initial={{ opacity: 0, y: 16, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ type: 'spring', stiffness: 320, damping: 22 }}
            className="w-full bg-milk-50/95 backdrop-blur-md border border-blush-300 rounded-[24px] p-5 text-center shadow-pastel"
          >
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blush-100 text-blush-600 text-xs font-extrabold mb-2">
              <Unlock className="w-3.5 h-3.5" /> 04.09.2026 • Пароль верный!
            </div>
            <h2 className="font-script text-3xl sm:text-4xl font-bold text-cocoa-900 mb-1.5">
              Внутри наш альбом
            </h2>
            <p className="text-sm text-cocoa-700 mb-4 leading-relaxed">
              Самые тёплые моменты, которые мы уже успели прожить вместе
            </p>
            <button
              type="button"
              onClick={() => {
                soundEngine.playPageFlip();
                onOpenAlbum();
              }}
              className="w-full min-h-[52px] rounded-2xl bg-blush-500 text-white font-extrabold text-base shadow-[0_4px_0_0_#DB4C77] active:translate-y-[3px] active:shadow-none sm:hover:bg-blush-600 transition-all flex items-center justify-center gap-2"
            >
              <Sparkles className="w-4 h-4" />
              Открыть альбом
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};
