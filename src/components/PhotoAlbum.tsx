import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight, BookOpen, Heart, ZoomIn, X, RotateCcw } from 'lucide-react';
import { ALBUM_SPREADS, MemorySpread } from '../data/memories';
import { soundEngine } from '../engine/soundEngine';

interface PhotoAlbumProps {
  onRestart: () => void;
}

export const PhotoAlbum: React.FC<PhotoAlbumProps> = ({ onRestart }) => {
  // pageIndex: -1 = Cover, 0..ALBUM_SPREADS.length-1 = Spreads, ALBUM_SPREADS.length = Back Cover
  const [pageIndex, setPageIndex] = useState<number>(-1);
  const [direction, setDirection] = useState<number>(1);
  const [zoomPhoto, setZoomPhoto] = useState<{ src: string; alt: string; caption?: string } | null>(
    null
  );
  const touchStartX = useRef<number | null>(null);

  const totalSpreads = ALBUM_SPREADS.length;

  const goToPage = (next: number) => {
    if (next < -1 || next > totalSpreads || next === pageIndex) return;
    setDirection(next > pageIndex ? 1 : -1);
    setPageIndex(next);
    soundEngine.playPageFlip();
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(dx) > 48) {
      if (dx < 0) goToPage(pageIndex + 1);
      else goToPage(pageIndex - 1);
    }
  };

  const spread: MemorySpread | null =
    pageIndex >= 0 && pageIndex < totalSpreads ? ALBUM_SPREADS[pageIndex] : null;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
      className="relative z-10 w-full min-h-dvh flex flex-col items-center justify-between px-3 sm:px-6 pt-[max(3.2rem,env(safe-area-inset-top))] pb-[max(0.85rem,env(safe-area-inset-bottom))]"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* Album Page Container (no blocking mode="wait" so rapid clicks never stall) */}
      <div className="flex-1 w-full max-w-4xl flex items-center justify-center my-auto py-2">
        {pageIndex === -1 ? (
          /* ================= ALBUM COVER ================= */
          <motion.div
            key="cover"
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
            className="relative w-full max-w-md sm:max-w-lg paper-surface rounded-[30px] p-4 sm:p-6 shadow-album border-2 border-blush-300"
          >
            <div className="relative rounded-[22px] border-2 border-dashed border-blush-400/75 bg-milk-50/70 px-5 py-7 sm:py-9 flex flex-col items-center text-center overflow-hidden">
              <Heart className="w-4 h-4 text-blush-400 fill-blush-200 absolute top-3.5 left-3.5" />
              <Heart className="w-4 h-4 text-blush-400 fill-blush-200 absolute top-3.5 right-3.5" />
              <Heart className="w-4 h-4 text-blush-400 fill-blush-200 absolute bottom-3.5 left-3.5" />
              <Heart className="w-4 h-4 text-blush-400 fill-blush-200 absolute bottom-3.5 right-3.5" />

              <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-blush-100 border border-blush-300 font-mono text-xs font-bold text-cocoa-900 mb-4 tabular-nums">
                04.09.2026
              </span>

              <div className="relative w-44 h-44 sm:w-56 sm:h-56 flex items-center justify-center mb-4">
                <div className="absolute inset-4 rounded-full bg-blush-200/55 blur-xl" />
                <motion.img
                  src="./stickers/pusheen_letter.png"
                  alt="Пушин с любовным письмом на обложке альбома"
                  animate={{ y: [0, -6, 0] }}
                  transition={{ repeat: Infinity, duration: 3.6, ease: 'easeInOut' }}
                  className="relative z-10 w-40 h-40 sm:w-52 sm:h-52 object-contain drop-shadow-[0_10px_18px_rgba(120,75,85,0.16)]"
                />
              </div>

              <h1 className="font-script text-4xl sm:text-5xl font-bold text-cocoa-900 leading-tight mb-1.5">
                Наш альбом
              </h1>
              <p className="text-sm sm:text-base font-bold text-cocoa-700 mb-6">
                Егор &amp; Алина • тёплые воспоминания
              </p>

              <button
                type="button"
                onClick={() => goToPage(0)}
                className="min-h-[50px] px-7 rounded-2xl bg-blush-500 text-white font-extrabold text-sm sm:text-base shadow-[0_4px_0_0_#DB4C77] active:translate-y-[3px] active:shadow-none sm:hover:bg-blush-600 transition-all inline-flex items-center gap-2"
              >
                <BookOpen className="w-4 h-4" />
                Листать страницы
              </button>
            </div>
          </motion.div>
        ) : spread ? (
          /* ================= MEMORY SPREAD ================= */
          <motion.div
            key={spread.id}
            initial={{ opacity: 0, x: direction > 0 ? 28 : -28 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="relative w-full paper-surface rounded-[28px] shadow-album border-2 border-blush-300 overflow-hidden"
          >
            {/* Subtle center book spine shadow on desktop */}
            <div className="hidden md:block absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-8 bg-gradient-to-r from-transparent via-blush-300/25 to-transparent pointer-events-none z-10" />

            <div className="relative grid grid-cols-1 md:grid-cols-2 min-h-[400px] sm:min-h-[470px]">
              {/* LEFT PAGE: Photos in pastel pink frames */}
              <div className="relative p-5 sm:p-7 flex flex-col items-center justify-center border-b md:border-b-0 md:border-r border-blush-200/80 bg-milk-50/40">
                {spread.photos.length === 0 ? (
                  <div className="relative flex flex-col items-center text-center max-w-xs">
                    <div className="p-4 sm:p-5 rounded-[26px] bg-blush-100/75 border-2 border-blush-300 shadow-pastel mb-3">
                      <img
                        src={spread.accentSticker?.src}
                        alt={spread.accentSticker?.alt}
                        className="w-44 h-40 sm:w-52 sm:h-44 object-contain animate-sticker-float"
                      />
                    </div>
                    <span className="font-script text-2xl sm:text-3xl font-bold text-blush-600">
                      С этого дня всё и началось
                    </span>
                  </div>
                ) : spread.photos.length === 1 ? (
                  <button
                    type="button"
                    onClick={() => setZoomPhoto(spread.photos[0])}
                    aria-label={`Увеличить фото: ${spread.photos[0].alt}`}
                    style={{ transform: `rotate(${spread.photos[0].tilt ?? 0}deg)` }}
                    className="group relative bg-blush-200/90 p-2.5 sm:p-3 pb-7 sm:pb-8 rounded-[20px] border-2 border-blush-300 shadow-pastel transition-transform active:scale-[0.98] sm:hover:scale-[1.02] max-w-[280px] sm:max-w-[330px] w-full text-left"
                  >
                    <div className="absolute -top-2.5 left-1/2 -translate-x-1/2 w-16 h-4 rounded-sm bg-blush-400/55 rotate-[-2deg] border border-white/50" />

                    <div className="relative overflow-hidden rounded-[12px] bg-white aspect-[4/3] w-full">
                      <img
                        src={spread.photos[0].src}
                        alt={spread.photos[0].alt}
                        className="w-full h-full object-cover"
                      />
                      <span className="absolute bottom-2 right-2 w-7 h-7 rounded-full bg-white/85 backdrop-blur-sm flex items-center justify-center text-cocoa-900 opacity-80 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity shadow-sm">
                        <ZoomIn className="w-3.5 h-3.5" />
                      </span>
                    </div>

                    {spread.photos[0].caption && (
                      <p className="font-script text-xl sm:text-2xl text-cocoa-900 text-center mt-2 leading-none">
                        {spread.photos[0].caption}
                      </p>
                    )}
                  </button>
                ) : (
                  <div className="grid grid-cols-2 gap-3 w-full max-w-md items-center">
                    {spread.photos.map((ph) => (
                      <button
                        key={ph.src}
                        type="button"
                        onClick={() => setZoomPhoto(ph)}
                        aria-label={`Увеличить фото: ${ph.alt}`}
                        style={{ transform: `rotate(${ph.tilt ?? 0}deg)` }}
                        className="group relative bg-blush-200/90 p-2 pb-6 rounded-[18px] border-2 border-blush-300 shadow-pastel transition-transform active:scale-[0.98] sm:hover:scale-[1.03] text-left"
                      >
                        <div className="absolute -top-2 left-1/2 -translate-x-1/2 w-10 h-3 rounded-sm bg-blush-400/55 border border-white/50" />
                        <div className="relative overflow-hidden rounded-[10px] bg-white aspect-[3/4] w-full">
                          <img
                            src={ph.src}
                            alt={ph.alt}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        {ph.caption && (
                          <p className="font-script text-lg sm:text-xl text-cocoa-900 text-center mt-1.5 leading-none">
                            {ph.caption}
                          </p>
                        )}
                      </button>
                    ))}
                  </div>
                )}

                {spread.accentSticker && spread.photos.length > 0 && (
                  <img
                    src={spread.accentSticker.src}
                    alt={spread.accentSticker.alt}
                    className="hidden sm:block absolute bottom-3 left-3 w-16 h-16 object-contain opacity-95 pointer-events-none rotate-[-6deg]"
                  />
                )}
              </div>

              {/* RIGHT PAGE: Warm Text + Corner Pusheen Sticker */}
              <div className="relative p-5 sm:p-8 flex flex-col justify-between bg-milk-100/65">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="inline-flex items-center px-3 py-1 rounded-full bg-blush-100 border border-blush-300 font-mono text-xs font-bold text-cocoa-900 tabular-nums">
                      {spread.dateBadge}
                    </span>
                    <span className="font-mono text-xs font-bold text-cocoa-500 tabular-nums">
                      {pageIndex + 1} / {totalSpreads}
                    </span>
                  </div>

                  <h2 className="font-script text-3xl sm:text-4xl font-bold text-cocoa-900 mb-3 leading-tight">
                    {spread.title}
                  </h2>

                  <div className="h-[2px] w-full album-stitch mb-4 opacity-70" />

                  <p className="text-[15px] sm:text-base font-semibold text-cocoa-900 whitespace-pre-line leading-relaxed max-w-prose">
                    {spread.text}
                  </p>
                </div>

                {/* Corner Pusheen Sticker */}
                <div className="flex items-end justify-between mt-4 pt-2">
                  <span className="font-script text-lg text-cocoa-500 select-none">
                    ♥ для Алины
                  </span>
                  <motion.img
                    src={spread.cornerSticker.src}
                    alt={spread.cornerSticker.alt}
                    initial={{ scale: 0.85, rotate: -4 }}
                    animate={{ scale: 1, rotate: 3 }}
                    transition={{ type: 'spring', stiffness: 280, damping: 18 }}
                    className="w-24 h-24 sm:w-28 sm:h-28 object-contain drop-shadow-[0_6px_12px_rgba(120,70,80,0.14)] select-none pointer-events-none"
                  />
                </div>
              </div>
            </div>
          </motion.div>
        ) : (
          /* ================= BACK COVER / FINALE ================= */
          <motion.div
            key="back-cover"
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.32 }}
            className="relative w-full max-w-md sm:max-w-lg paper-surface rounded-[30px] p-5 sm:p-7 shadow-album border-2 border-blush-300 text-center"
          >
            <div className="rounded-[22px] border-2 border-dashed border-blush-400/75 bg-milk-50/75 px-5 py-8 flex flex-col items-center">
              <img
                src="./stickers/pusheen_iloveyou.png"
                alt="Любящие Пушины"
                className="w-44 h-40 object-contain mb-3 animate-sticker-float"
              />
              <h2 className="font-script text-4xl font-bold text-cocoa-900 mb-2">
                Люблю тебя бесконечно :3
              </h2>
              <p className="text-sm sm:text-base font-semibold text-cocoa-700 max-w-sm mb-6 leading-relaxed">
                И это только самые первые страницы нашего альбома — впереди ещё столько тёплых моментов вместе.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3 w-full">
                <button
                  type="button"
                  onClick={() => goToPage(-1)}
                  className="min-h-[48px] px-5 rounded-2xl bg-white border-2 border-blush-300 text-cocoa-900 font-bold text-sm active:scale-95 transition-transform inline-flex items-center gap-1.5"
                >
                  <BookOpen className="w-4 h-4" />К обложке
                </button>
                <button
                  type="button"
                  onClick={onRestart}
                  className="min-h-[48px] px-5 rounded-2xl bg-blush-500 text-white font-extrabold text-sm shadow-[0_3px_0_0_#DB4C77] active:translate-y-[2px] active:shadow-none transition-all inline-flex items-center gap-1.5"
                >
                  <RotateCcw className="w-4 h-4" />
                  Погладить снова
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </div>

      {/* Bottom Navigation Bar */}
      <div className="w-full max-w-lg flex items-center justify-between gap-2 bg-milk-50/92 backdrop-blur-md border border-blush-300/90 rounded-2xl px-3 py-2 shadow-pastel">
        <button
          type="button"
          onClick={() => goToPage(pageIndex - 1)}
          disabled={pageIndex <= -1}
          aria-label="Предыдущая страница"
          className="min-w-[48px] min-h-[48px] px-3 rounded-xl flex items-center justify-center gap-1 font-bold text-sm text-cocoa-900 disabled:opacity-35 active:scale-95 transition-all sm:hover:bg-blush-100"
        >
          <ChevronLeft className="w-5 h-5" />
          <span className="hidden sm:inline">Назад</span>
        </button>

        <div className="flex items-center gap-1.5 overflow-x-auto py-1 px-1">
          {[-1, ...ALBUM_SPREADS.map((_, i) => i), totalSpreads].map((idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => goToPage(idx)}
              aria-label={`Страница ${idx + 2}`}
              className={`h-2.5 rounded-full transition-all ${
                pageIndex === idx
                  ? 'w-6 bg-blush-500'
                  : 'w-2.5 bg-blush-200 hover:bg-blush-300'
              }`}
            />
          ))}
        </div>

        <button
          type="button"
          onClick={() => goToPage(pageIndex + 1)}
          disabled={pageIndex >= totalSpreads}
          aria-label="Следующая страница"
          className="min-w-[48px] min-h-[48px] px-3 rounded-xl flex items-center justify-center gap-1 font-bold text-sm text-cocoa-900 disabled:opacity-35 active:scale-95 transition-all sm:hover:bg-blush-100"
        >
          <span className="hidden sm:inline">Дальше</span>
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>

      {/* Photo Zoom Lightbox Modal */}
      <AnimatePresence>
        {zoomPhoto && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setZoomPhoto(null)}
            className="fixed inset-0 z-50 bg-cocoa-900/75 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.88, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="relative max-w-lg w-full bg-blush-100 p-3 pb-5 rounded-[24px] border-2 border-blush-300 shadow-2xl"
            >
              <button
                type="button"
                onClick={() => setZoomPhoto(null)}
                aria-label="Закрыть фото"
                className="absolute -top-3 -right-3 w-11 h-11 rounded-full bg-white border-2 border-blush-300 text-cocoa-900 flex items-center justify-center shadow-md active:scale-90 transition-transform"
              >
                <X className="w-5 h-5" />
              </button>
              <img
                src={zoomPhoto.src}
                alt={zoomPhoto.alt}
                className="w-full max-h-[70dvh] object-contain rounded-[16px] bg-white"
              />
              {zoomPhoto.caption && (
                <p className="font-script text-2xl sm:text-3xl text-cocoa-900 text-center mt-2.5">
                  {zoomPhoto.caption}
                </p>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};
