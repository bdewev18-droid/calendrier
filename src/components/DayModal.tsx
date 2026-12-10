import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import confetti from 'canvas-confetti';
import { X, ChevronLeft, ChevronRight, Sparkles, Maximize2, Minimize2 } from 'lucide-react';
import type { DayEntry } from '../types/calendar';
import { getMediaRenderInfo } from '../utils/mediaUrl';

interface DayModalProps {
  entry: DayEntry | null;
  recipientName: string;
  year: number;
  isFirstOpen: boolean;
  onClose: () => void;
}

interface ScreenOrientationWithLock extends ScreenOrientation {
  lock?: (orientation: 'portrait' | 'landscape' | 'any' | 'natural') => Promise<void>;
}

async function enterLandscapeFullscreen(el: HTMLElement | null) {
  if (!el) return;
  try {
    const anyEl = el as HTMLElement & {
      webkitRequestFullscreen?: () => Promise<void> | void;
      webkitEnterFullscreen?: () => void;
    };
    if (el.requestFullscreen) {
      await el.requestFullscreen();
    } else if (anyEl.webkitRequestFullscreen) {
      await anyEl.webkitRequestFullscreen();
    } else if (anyEl.webkitEnterFullscreen) {
      anyEl.webkitEnterFullscreen();
    }
  } catch {
    // Fullscreen may be blocked by browser policy
  }

  try {
    const orientation = window.screen?.orientation as ScreenOrientationWithLock | undefined;
    await orientation?.lock?.('landscape');
  } catch {
    // Landscape lock is only supported on some mobile browsers (e.g. Android Chrome) in fullscreen
  }
}

function exitFullscreenIfActive() {
  try {
    if (document.fullscreenElement) {
      void document.exitFullscreen();
    }
    const orientation = window.screen?.orientation as ScreenOrientationWithLock | undefined;
    orientation?.unlock?.();
  } catch {
    // ignore
  }
}

export function DayModal({
  entry,
  recipientName,
  year,
  isFirstOpen,
  onClose,
}: DayModalProps) {
  const [slideIndex, setSlideIndex] = useState(0);
  const [isZoomed, setIsZoomed] = useState(false);
  const [usedFallback, setUsedFallback] = useState(false);
  const [imgLoading, setImgLoading] = useState(false);

  const swipeStart = useRef<{ x: number; y: number } | null>(null);
  const didSwipe = useRef(false);
  const lightboxRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setSlideIndex(0);
    setIsZoomed(false);
    if (entry && isFirstOpen) {
      confetti({
        particleCount: 55,
        spread: 68,
        origin: { y: 0.55 },
        colors: ['#d4af37', '#f7e7b4', '#7c1d32', '#ffffff'],
      });
    }
  }, [entry, isFirstOpen]);

  useEffect(() => {
    if (!entry) return;
    const total = entry.media.length;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isZoomed) setIsZoomed(false);
        else onClose();
      }
      if (total > 1 && e.key === 'ArrowRight') {
        setSlideIndex((i) => (i + 1) % total);
      }
      if (total > 1 && e.key === 'ArrowLeft') {
        setSlideIndex((i) => (i - 1 + total) % total);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [entry, isZoomed, onClose]);

  const media = entry?.media ?? [];
  const current = media[slideIndex];
  const currentInfo = current
    ? getMediaRenderInfo(current.url, current.type)
    : null;
  const activeImgSrc =
    usedFallback && currentInfo?.fallbackSrc
      ? currentInfo.fallbackSrc
      : currentInfo?.src ?? '';

  useEffect(() => {
    setUsedFallback(false);
    setImgLoading(currentInfo?.kind === 'image');
  }, [slideIndex, entry?.day, currentInfo?.kind]);

  // Preload adjacent images with no-referrer for instant swiping
  useEffect(() => {
    if (media.length < 2) return;
    const neighbors = [
      media[(slideIndex + 1) % media.length],
      media[(slideIndex - 1 + media.length) % media.length],
    ];
    neighbors.forEach((m) => {
      const info = getMediaRenderInfo(m.url, m.type);
      if (info.kind === 'image') {
        const img = new Image();
        img.referrerPolicy = 'no-referrer';
        img.src = info.src;
      }
    });
  }, [slideIndex, media]);

  useEffect(() => {
    const onFsChange = () => {
      if (!document.fullscreenElement) {
        try {
          (window.screen?.orientation as ScreenOrientationWithLock | undefined)?.unlock?.();
        } catch {
          // ignore
        }
      }
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  if (!entry) return null;

  const goPrev = () => {
    if (media.length > 1) {
      setSlideIndex((i) => (i - 1 + media.length) % media.length);
    }
  };

  const goNext = () => {
    if (media.length > 1) {
      setSlideIndex((i) => (i + 1) % media.length);
    }
  };

  const onSwipeStart = (x: number, y: number) => {
    swipeStart.current = { x, y };
    didSwipe.current = false;
  };

  const onSwipeEnd = (x: number, y: number) => {
    if (!swipeStart.current) return;
    const dx = x - swipeStart.current.x;
    const dy = y - swipeStart.current.y;
    swipeStart.current = null;

    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) {
      didSwipe.current = true;
      if (dx < 0) goNext();
      else goPrev();
    }
  };

  const handleMediaClick = () => {
    if (didSwipe.current) {
      didSwipe.current = false;
      return;
    }
    setIsZoomed(true);
  };

  return (
    <AnimatePresence>
      <motion.div
        key="modal-backdrop"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 backdrop-blur-md sm:p-6"
      >
        <motion.div
          key={`modal-card-${entry.day}`}
          initial={{ opacity: 0, scale: 0.88, y: 24 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.92, y: 16 }}
          transition={{ type: 'spring', damping: 24, stiffness: 260 }}
          onClick={(e) => e.stopPropagation()}
          className="relative max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-3xl border border-[#d4af37]/40 bg-gradient-to-b from-[#112820] via-[#0b1b15] to-[#07120e] p-5 shadow-[0_30px_90px_rgba(0,0,0,0.85)] sm:p-8"
        >
          {/* Close button */}
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="absolute top-4 right-4 z-20 flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-black/30 text-[#f6f1e7]/80 transition hover:border-[#d4af37]/60 hover:text-[#f7e7b4]"
          >
            <X className="h-4 w-4" />
          </button>

          {/* Header */}
          <div className="text-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#d4af37]/30 bg-[#d4af37]/10 px-3 py-1 text-[11px] tracking-[0.24em] text-[#e6c975] uppercase">
              <Sparkles className="h-3 w-3 text-[#d4af37]" />
              <span>
                Jour {String(entry.day).padStart(2, '0')} • Décembre {year}
              </span>
            </div>

            <h2 className="font-serif-editorial mt-3 text-3xl font-semibold text-[#f6f1e7] sm:text-4xl">
              {entry.title}
            </h2>
          </div>

          {/* Media Carousel */}
          {media.length > 0 && current && (
            <div className="mt-6">
              <div
                onTouchStart={(e) =>
                  onSwipeStart(e.touches[0].clientX, e.touches[0].clientY)
                }
                onTouchEnd={(e) =>
                  onSwipeEnd(
                    e.changedTouches[0].clientX,
                    e.changedTouches[0].clientY
                  )
                }
                onPointerDown={(e) => {
                  if (e.pointerType === 'mouse') onSwipeStart(e.clientX, e.clientY);
                }}
                onPointerUp={(e) => {
                  if (e.pointerType === 'mouse') onSwipeEnd(e.clientX, e.clientY);
                }}
                className="group relative overflow-hidden rounded-2xl border border-[#d4af37]/25 bg-black/50 select-none"
              >
                <div className="relative flex h-[44vh] min-h-[260px] max-h-[520px] w-full items-center justify-center bg-[#050d0a]">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={current.id}
                      initial={{ opacity: 0, x: 24 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -24 }}
                      transition={{ duration: 0.25 }}
                      className="flex h-full w-full items-center justify-center"
                    >
                      {currentInfo?.kind === 'iframe' ? (
                        <iframe
                          src={currentInfo.src}
                          title={current.caption || entry.title}
                          allow="autoplay; fullscreen"
                          allowFullScreen
                          className="h-full w-full rounded-xl border-0"
                        />
                      ) : currentInfo?.kind === 'video' ? (
                        <video
                          src={currentInfo.src}
                          controls
                          onPlay={(e) => void enterLandscapeFullscreen(e.currentTarget)}
                          className="max-h-full max-w-full rounded-xl object-contain"
                        />
                      ) : (
                        <>
                          {imgLoading && (
                            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                              <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#d4af37]/30 border-t-[#d4af37]" />
                            </div>
                          )}
                          <img
                            src={activeImgSrc}
                            alt={current.caption || entry.title}
                            referrerPolicy="no-referrer"
                            onLoad={() => setImgLoading(false)}
                            onError={() => {
                              if (!usedFallback && currentInfo?.fallbackSrc) {
                                setUsedFallback(true);
                              } else {
                                setImgLoading(false);
                              }
                            }}
                            onClick={handleMediaClick}
                            draggable={false}
                            className="h-full w-full cursor-zoom-in object-contain transition-transform duration-300 group-hover:scale-[1.01]"
                          />
                        </>
                      )}
                    </motion.div>
                  </AnimatePresence>
                </div>

                {/* Zoom button */}
                <button
                  type="button"
                  onClick={() => {
                    setIsZoomed(true);
                    if (current.type === 'video') {
                      requestAnimationFrame(() => {
                        void enterLandscapeFullscreen(lightboxRef.current);
                      });
                    }
                  }}
                  aria-label="Agrandir en plein écran"
                  title="Afficher en grand"
                  className="absolute top-3 right-3 z-10 flex items-center gap-1.5 rounded-full border border-white/20 bg-black/60 px-3 py-1.5 text-xs text-[#f6f1e7]/90 backdrop-blur-sm transition hover:border-[#d4af37] hover:text-[#f7e7b4]"
                >
                  <Maximize2 className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Agrandir</span>
                </button>

                {media.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={goPrev}
                      aria-label="Média précédent"
                      className="absolute top-1/2 left-2.5 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-black/55 text-white backdrop-blur-sm transition hover:border-[#d4af37] hover:text-[#f7e7b4]"
                    >
                      <ChevronLeft className="h-5 w-5" />
                    </button>
                    <button
                      type="button"
                      onClick={goNext}
                      aria-label="Média suivant"
                      className="absolute top-1/2 right-2.5 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-black/55 text-white backdrop-blur-sm transition hover:border-[#d4af37] hover:text-[#f7e7b4]"
                    >
                      <ChevronRight className="h-5 w-5" />
                    </button>

                    <div className="absolute right-3 bottom-2.5 rounded-full bg-black/65 px-2.5 py-0.5 text-[11px] text-[#f6f1e7]/85 backdrop-blur-sm">
                      {slideIndex + 1} / {media.length}
                    </div>
                  </>
                )}
              </div>

              {current.caption && (
                <p className="mt-2 text-center text-xs italic text-[#f6f1e7]/70">
                  {current.caption}
                </p>
              )}

              {media.length > 1 && (
                <div className="mt-3 flex justify-center gap-1.5">
                  {media.map((m, idx) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setSlideIndex(idx)}
                      aria-label={`Aller au média ${idx + 1}`}
                      className={`h-1.5 rounded-full transition-all ${
                        idx === slideIndex
                          ? 'w-6 bg-[#d4af37]'
                          : 'w-1.5 bg-white/25 hover:bg-white/50'
                      }`}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Message */}
          <div className="mt-6 rounded-2xl border border-[#d4af37]/20 bg-white/[0.03] p-5 sm:p-6">
            <p className="whitespace-pre-line text-center font-serif-editorial text-xl leading-relaxed text-[#f6f1e7]/95 sm:text-2xl">
              {entry.message}
            </p>
            <p className="mt-4 text-center text-xs tracking-[0.2em] text-[#d4af37]/75 uppercase">
              Avec tout mon amour • Pour {recipientName}
            </p>
          </div>
        </motion.div>
      </motion.div>

      {/* Fullscreen Zoom Lightbox with Swipe & Carousel */}
      {isZoomed && current && (
        <motion.div
          ref={lightboxRef}
          key="zoom-lightbox"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => {
            exitFullscreenIfActive();
            setIsZoomed(false);
          }}
          onTouchStart={(e) =>
            onSwipeStart(e.touches[0].clientX, e.touches[0].clientY)
          }
          onTouchEnd={(e) =>
            onSwipeEnd(
              e.changedTouches[0].clientX,
              e.changedTouches[0].clientY
            )
          }
          onPointerDown={(e) => {
            if (e.pointerType === 'mouse') onSwipeStart(e.clientX, e.clientY);
          }}
          onPointerUp={(e) => {
            if (e.pointerType === 'mouse') onSwipeEnd(e.clientX, e.clientY);
          }}
          className="fixed inset-0 z-[60] flex flex-col items-center justify-center bg-black/95 p-3 backdrop-blur-xl select-none sm:p-6"
        >
          {/* Top bar */}
          <div
            onClick={(e) => e.stopPropagation()}
            className="mb-3 flex w-full max-w-6xl items-center justify-between text-xs text-[#f6f1e7]/80"
          >
            <span className="rounded-full border border-[#d4af37]/30 bg-[#0d221b]/80 px-3 py-1 text-[#f7e7b4]">
              {media.length > 1
                ? `${slideIndex + 1} / ${media.length} — Glissez pour naviguer`
                : entry.title}
            </span>

            <button
              type="button"
              onClick={() => {
                exitFullscreenIfActive();
                setIsZoomed(false);
              }}
              aria-label="Réduire"
              className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs text-white transition hover:border-[#d4af37] hover:text-[#f7e7b4]"
            >
              <Minimize2 className="h-3.5 w-3.5" />
              <span>Fermer le zoom</span>
            </button>
          </div>

          {/* Zoomed media */}
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative flex flex-1 w-full max-w-6xl items-center justify-center overflow-hidden"
          >
            <AnimatePresence mode="wait">
              <motion.div
                key={`zoom-${current.id}`}
                initial={{ opacity: 0, scale: 0.96, x: 30 }}
                animate={{ opacity: 1, scale: 1, x: 0 }}
                exit={{ opacity: 0, scale: 0.96, x: -30 }}
                transition={{ duration: 0.22 }}
                className="flex max-h-[82vh] w-full items-center justify-center"
              >
                {currentInfo?.kind === 'iframe' ? (
                  <iframe
                    src={currentInfo.src}
                    title={current.caption || entry.title}
                    allow="autoplay; fullscreen"
                    allowFullScreen
                    className="h-[78vh] w-[92vw] max-w-5xl rounded-2xl border-0 shadow-2xl"
                  />
                ) : currentInfo?.kind === 'video' ? (
                  <video
                    src={currentInfo.src}
                    controls
                    onPlay={(e) => void enterLandscapeFullscreen(e.currentTarget)}
                    className="max-h-[82vh] max-w-full rounded-2xl shadow-2xl"
                  />
                ) : (
                  <img
                    src={activeImgSrc}
                    alt={current.caption || entry.title}
                    referrerPolicy="no-referrer"
                    onError={() => {
                      if (!usedFallback && currentInfo?.fallbackSrc) {
                        setUsedFallback(true);
                      }
                    }}
                    draggable={false}
                    className="max-h-[82vh] max-w-full rounded-xl object-contain shadow-2xl"
                  />
                )}
              </motion.div>
            </AnimatePresence>

            {media.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={goPrev}
                  aria-label="Média précédent"
                  className="absolute top-1/2 left-2 -translate-y-1/2 flex h-12 w-12 items-center justify-center rounded-full border border-white/20 bg-black/60 text-white backdrop-blur-md transition hover:border-[#d4af37] hover:text-[#f7e7b4] sm:left-4"
                >
                  <ChevronLeft className="h-6 w-6" />
                </button>
                <button
                  type="button"
                  onClick={goNext}
                  aria-label="Média suivant"
                  className="absolute top-1/2 right-2 -translate-y-1/2 flex h-12 w-12 items-center justify-center rounded-full border border-white/20 bg-black/60 text-white backdrop-blur-md transition hover:border-[#d4af37] hover:text-[#f7e7b4] sm:right-4"
                >
                  <ChevronRight className="h-6 w-6" />
                </button>
              </>
            )}
          </div>

          {/* Caption & dots */}
          <div
            onClick={(e) => e.stopPropagation()}
            className="mt-3 flex flex-col items-center gap-2"
          >
            {current.caption && (
              <p className="text-center text-sm italic text-[#f6f1e7]/85">
                {current.caption}
              </p>
            )}
            {media.length > 1 && (
              <div className="flex justify-center gap-2">
                {media.map((m, idx) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setSlideIndex(idx)}
                    aria-label={`Aller au média ${idx + 1}`}
                    className={`h-2 rounded-full transition-all ${
                      idx === slideIndex
                        ? 'w-7 bg-[#d4af37]'
                        : 'w-2 bg-white/30 hover:bg-white/60'
                    }`}
                  />
                ))}
              </div>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
