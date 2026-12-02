import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Volume2, VolumeX, Heart, Sparkles } from 'lucide-react';
import { PusheenStage } from './engine/PusheenStage';
import { soundEngine } from './engine/soundEngine';
import { HeartLoveMeter } from './components/HeartLoveMeter';
import { KeepsakeBoxStage } from './components/KeepsakeBoxStage';
import { PhotoAlbum } from './components/PhotoAlbum';

type AppStage = 'greeting' | 'yes-celebrate' | 'minigame' | 'burst' | 'box' | 'album';

interface FloatingTapBadge {
  id: number;
  x: number;
  y: number;
  label: string;
}

const MAX_TAPS = 12;
const TAP_WORDS = ['Мур!', '♥', 'Ещё!', 'Нежно~', 'Люблю!', 'Тык ♥', 'Уии!'];

export function App() {
  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<PusheenStage | null>(null);
  const noBtnRef = useRef<HTMLButtonElement | null>(null);
  const tapIdRef = useRef(0);

  const [stage, setStage] = useState<AppStage>('greeting');
  const [muted, setMuted] = useState(false);

  // Stage 1: No button paw slap & scratched state
  const [noScratched, setNoScratched] = useState(false);
  const [pawTarget, setPawTarget] = useState<{ x: number; y: number } | null>(null);
  const [noImpact, setNoImpact] = useState(false);

  // Stage 2: Mini-game taps
  const [taps, setTaps] = useState(0);
  const [tapBadges, setTapBadges] = useState<FloatingTapBadge[]>([]);

  // Background music + Web Audio autoplay unlock on first user gesture
  useEffect(() => {
    soundEngine.startMusic();

    const handleFirstGesture = () => {
      if (!soundEngine.muted) {
        soundEngine.unlock();
      }
      if (soundEngine.isMusicPlaying() || soundEngine.muted) {
        window.removeEventListener('pointerdown', handleFirstGesture, true);
        window.removeEventListener('keydown', handleFirstGesture, true);
      }
    };

    const handleVisibility = () => {
      soundEngine.handleVisibilityChange(document.hidden);
    };

    window.addEventListener('pointerdown', handleFirstGesture, { capture: true, passive: true });
    window.addEventListener('keydown', handleFirstGesture, { capture: true, passive: true });
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.removeEventListener('pointerdown', handleFirstGesture, true);
      window.removeEventListener('keydown', handleFirstGesture, true);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  // Initialize Three.js WebGL Engine once
  useEffect(() => {
    if (!canvasHostRef.current) return;
    const engine = new PusheenStage(canvasHostRef.current);
    stageRef.current = engine;

    const handlePointerMove = (e: PointerEvent) => {
      const normX = (e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1;
      engine.setPointer(normX);
    };
    window.addEventListener('pointermove', handlePointerMove, { passive: true });

    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      engine.dispose();
      stageRef.current = null;
    };
  }, []);

  // Sync WebGL stage mood
  useEffect(() => {
    const engine = stageRef.current;
    if (!engine) return;
    if (stage === 'greeting' || stage === 'yes-celebrate') {
      engine.setMood('greeting');
    } else if (stage === 'minigame') {
      engine.setMood('minigame');
    } else if (stage === 'burst') {
      engine.setMood('burst');
    } else if (stage === 'box') {
      engine.setMood('box');
    } else {
      engine.setMood('album');
    }
  }, [stage]);

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    soundEngine.setMuted(next);
  };

  const handleClickNo = () => {
    if (noScratched) return;
    soundEngine.unlock();

    const rect = noBtnRef.current?.getBoundingClientRect();
    if (rect) {
      setPawTarget({
        x: rect.left + rect.width / 2,
        y: rect.top + rect.height / 2,
      });
    }

    // Impact right as paw lands on the button
    setTimeout(() => {
      soundEngine.playPawSlap();
      setNoImpact(true);
      setNoScratched(true);
      stageRef.current?.triggerSadWiggle();
    }, 170);

    setTimeout(() => {
      setNoImpact(false);
    }, 500);

    setTimeout(() => {
      setPawTarget(null);
    }, 780);
  };

  const handleClickYes = () => {
    if (stage !== 'greeting') return;
    soundEngine.unlock();
    soundEngine.playYesJump();
    stageRef.current?.triggerYesJump();
    setStage('yes-celebrate');

    setTimeout(() => {
      setTaps(0);
      setStage('minigame');
    }, 1050);
  };

  const handlePetPusheen = (e: React.MouseEvent | React.KeyboardEvent) => {
    if (stage !== 'minigame') return;
    soundEngine.unlock();

    const nextTaps = Math.min(MAX_TAPS, taps + 1);
    const progress = nextTaps / MAX_TAPS;
    setTaps(nextTaps);

    // Floating badge at tap position (or center if triggered via keyboard)
    let bx = window.innerWidth / 2;
    let by = window.innerHeight / 2 - 40;
    if ('clientX' in e && e.clientX > 0) {
      bx = e.clientX;
      by = e.clientY - 18;
    }
    const id = ++tapIdRef.current;
    const label = TAP_WORDS[nextTaps % TAP_WORDS.length];
    setTapBadges((prev) => [...prev.slice(-8), { id, x: bx, y: by, label }]);
    setTimeout(() => {
      setTapBadges((prev) => prev.filter((b) => b.id !== id));
    }, 750);

    if (nextTaps < MAX_TAPS) {
      soundEngine.playBoop(progress);
      stageRef.current?.triggerPetTap(progress);
    } else {
      // 100% -> Love Meter Bursts & Screen-wide Heart Explosion!
      soundEngine.playBurstPop();
      stageRef.current?.triggerPetTap(1);
      stageRef.current?.triggerHeartExplosion();
      setStage('burst');

      setTimeout(() => {
        setStage('box');
      }, 1750);
    }
  };

  const handleRestart = () => {
    setNoScratched(false);
    setTaps(0);
    setStage('greeting');
  };

  return (
    <div className="relative w-full min-h-dvh overflow-hidden select-none">
      {/* Persistent Three.js WebGL 2.5D Canvas */}
      <div
        ref={canvasHostRef}
        className="fixed inset-0 z-0 pointer-events-none"
        aria-hidden="true"
      />

      {/* Top-right Sound & Music Toggle */}
      <div className="fixed top-[max(0.75rem,env(safe-area-inset-top))] right-[max(0.75rem,env(safe-area-inset-right))] z-40">
        <button
          type="button"
          onClick={toggleMute}
          aria-label={muted ? 'Включить звук и музыку' : 'Выключить звук и музыку'}
          className="w-11 h-11 rounded-full bg-milk-50/90 backdrop-blur-md border border-blush-300 text-cocoa-900 flex items-center justify-center shadow-pastel active:scale-95 transition-transform"
        >
          {muted ? <VolumeX className="w-5 h-5 text-cocoa-500" /> : <Volume2 className="w-5 h-5" />}
        </button>
      </div>

      {/* ================= STAGE 1: GREETING & YES/NO ================= */}
      <AnimatePresence>
        {(stage === 'greeting' || stage === 'yes-celebrate') && (
          <motion.div
            key="greeting-ui"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.35 }}
            className="relative z-10 w-full min-h-dvh flex flex-col items-center justify-between px-4 pt-[max(3.2rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))]"
          >
            {/* Pusheen Speech Bubble */}
            <motion.div
              key={stage === 'yes-celebrate' ? 'yes-msg' : noScratched ? 'no-msg' : 'ask-msg'}
              initial={{ opacity: 0, y: -10, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ type: 'spring', stiffness: 320, damping: 24 }}
              className="relative max-w-sm w-full bg-milk-50/95 backdrop-blur-md border-2 border-blush-300 rounded-[24px] px-5 py-3.5 shadow-pastel text-center mt-2"
            >
              <p className="text-base sm:text-lg font-extrabold text-cocoa-900 leading-snug">
                {stage === 'yes-celebrate'
                  ? 'Урааа! Как приятно! :3'
                  : noScratched
                  ? 'Хмф! Лапка запрещает «Нет» — нажимай «Да»! :3'
                  : 'Сижу тут и жду тебя… Погладишь меня? :3'}
              </p>
              {/* Speech bubble tail */}
              <div className="absolute -bottom-2.5 left-1/2 -translate-x-1/2 w-4 h-4 bg-milk-50 border-r-2 border-b-2 border-blush-300 rotate-45" />
            </motion.div>

            {/* Center Spacer over WebGL Pusheen */}
            <div className="flex-1 w-full" />

            {/* Action Buttons: Да / Нет */}
            <div className="w-full max-w-sm flex items-center justify-center gap-3.5 sm:gap-4 mb-2">
              <button
                type="button"
                onClick={handleClickYes}
                disabled={stage === 'yes-celebrate'}
                className="flex-1 min-h-[54px] rounded-2xl bg-blush-500 text-white font-extrabold text-base sm:text-lg shadow-[0_4px_0_0_#DB4C77] active:translate-y-[3px] active:shadow-none sm:hover:bg-blush-600 transition-all flex items-center justify-center gap-2 disabled:opacity-70"
              >
                <Heart className="w-5 h-5 fill-white" />
                <span>Да</span>
              </button>

              <button
                ref={noBtnRef}
                type="button"
                onClick={handleClickNo}
                disabled={noScratched || stage === 'yes-celebrate'}
                className={`relative flex-1 min-h-[54px] rounded-2xl font-extrabold text-base sm:text-lg overflow-hidden transition-all flex items-center justify-center ${
                  noScratched
                    ? 'bg-milk-200/80 text-cocoa-500/75 border-2 border-cocoa-500/30 rotate-[-3deg] cursor-not-allowed shadow-inner'
                    : 'bg-white text-cocoa-900 border-2 border-blush-300 shadow-[0_4px_0_0_#F3D5DE] active:translate-y-[3px] active:shadow-none sm:hover:bg-blush-50'
                } ${noImpact ? 'animate-shake' : ''}`}
              >
                <span className={noScratched ? 'line-through decoration-2' : ''}>Нет</span>

                {/* 3 Claw Scratch Marks SVG etched on "Нет" after paw slap */}
                {noScratched && (
                  <svg
                    viewBox="0 0 120 54"
                    className="absolute inset-0 w-full h-full pointer-events-none"
                    aria-hidden="true"
                  >
                    <motion.path
                      d="M 22 6 Q 42 26 56 48"
                      fill="none"
                      stroke="#9F3B4D"
                      strokeWidth="3.2"
                      strokeLinecap="round"
                      strokeDasharray="80"
                      initial={{ strokeDashoffset: 80 }}
                      animate={{ strokeDashoffset: 0 }}
                      transition={{ duration: 0.16 }}
                    />
                    <motion.path
                      d="M 46 4 Q 64 25 78 50"
                      fill="none"
                      stroke="#9F3B4D"
                      strokeWidth="3.6"
                      strokeLinecap="round"
                      strokeDasharray="80"
                      initial={{ strokeDashoffset: 80 }}
                      animate={{ strokeDashoffset: 0 }}
                      transition={{ duration: 0.16, delay: 0.04 }}
                    />
                    <motion.path
                      d="M 70 6 Q 88 26 100 47"
                      fill="none"
                      stroke="#9F3B4D"
                      strokeWidth="3.0"
                      strokeLinecap="round"
                      strokeDasharray="80"
                      initial={{ strokeDashoffset: 80 }}
                      animate={{ strokeDashoffset: 0 }}
                      transition={{ duration: 0.16, delay: 0.08 }}
                    />
                  </svg>
                )}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Paw Slap Overlay Animation */}
      <AnimatePresence>
        {pawTarget && (
          <motion.div
            initial={{
              x: pawTarget.x + 120,
              y: pawTarget.y - 240,
              rotate: 18,
              scale: 0.9,
              opacity: 0,
            }}
            animate={{
              x: [pawTarget.x + 90, pawTarget.x - 52, pawTarget.x - 52, pawTarget.x + 140],
              y: [pawTarget.y - 220, pawTarget.y - 98, pawTarget.y - 92, pawTarget.y - 240],
              rotate: [14, -8, -4, 20],
              scale: [0.95, 1.08, 1.04, 0.9],
              opacity: [0, 1, 1, 0],
            }}
            transition={{
              duration: 0.74,
              times: [0, 0.25, 0.55, 1],
              ease: 'easeOut',
            }}
            className="fixed top-0 left-0 z-50 w-36 h-36 pointer-events-none"
          >
            <img
              src="./sprites/pusheen_paw.png"
              alt="Лапка Пушина"
              className="w-full h-full object-contain drop-shadow-[0_10px_18px_rgba(74,53,49,0.28)]"
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* ================= STAGE 2: LOVE METER MINI-GAME ================= */}
      <AnimatePresence>
        {(stage === 'minigame' || stage === 'burst') && (
          <motion.div
            key="minigame-ui"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="relative z-10 w-full min-h-dvh flex flex-col items-center justify-between px-4 pt-[max(1.25rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))]"
          >
            {/* Top Heart Love Meter */}
            <HeartLoveMeter
              progress={taps / MAX_TAPS}
              bursting={stage === 'burst'}
              taps={taps}
              maxTaps={MAX_TAPS}
            />

            {/* Generous Invisible Interactive Hitbox Over Pusheen */}
            <button
              type="button"
              onClick={handlePetPusheen}
              disabled={stage === 'burst'}
              aria-label="Погладить Пушина (нажимай, чтобы заполнить шкалу любви)"
              className="flex-1 w-full max-w-md my-2 rounded-full cursor-pointer focus:outline-none focus-visible:ring-4 focus-visible:ring-blush-300/60"
            />

            {/* Bottom Prompt Pill */}
            <motion.div
              animate={{ scale: stage === 'burst' ? 1.06 : [1, 1.02, 1] }}
              transition={{ repeat: stage === 'burst' ? 0 : Infinity, duration: 1.8 }}
              className="bg-milk-50/92 backdrop-blur-md border-2 border-blush-300 rounded-2xl px-5 py-3 shadow-pastel text-center max-w-xs sm:max-w-sm"
            >
              <p className="text-sm sm:text-base font-extrabold text-cocoa-900 flex items-center justify-center gap-2">
                <Sparkles className="w-4 h-4 text-blush-500 flex-shrink-0" />
                <span>
                  {stage === 'burst'
                    ? 'Любовь переполнила шкалу!! ♥'
                    : 'Тапай по Пушину, чтобы он рос!'}
                </span>
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Tap Feedback Hearts */}
      <div className="fixed inset-0 z-30 pointer-events-none overflow-hidden">
        <AnimatePresence>
          {tapBadges.map((b) => (
            <motion.div
              key={b.id}
              initial={{ opacity: 1, x: b.x - 24, y: b.y, scale: 0.7 }}
              animate={{ opacity: 0, y: b.y - 72, scale: 1.25 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.7, ease: 'easeOut' }}
              className="absolute font-script text-2xl sm:text-3xl font-bold text-blush-600 drop-shadow-[0_2px_4px_rgba(255,255,255,0.9)]"
            >
              {b.label}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* ================= STAGE 3: KEEPSAKE BOX & PASSWORD ================= */}
      <AnimatePresence>
        {stage === 'box' && (
          <KeepsakeBoxStage
            onUnlockBurst={() => stageRef.current?.triggerHeartExplosion()}
            onOpenAlbum={() => setStage('album')}
          />
        )}
      </AnimatePresence>

      {/* ================= STAGE 4: PASTEL PHOTO ALBUM ================= */}
      <AnimatePresence>
        {stage === 'album' && <PhotoAlbum onRestart={handleRestart} />}
      </AnimatePresence>
    </div>
  );
}

export default App;
