import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import confetti from 'canvas-confetti';
import { X, ChevronLeft, ChevronRight, Sparkles } from 'lucide-react';
import type { DayEntry } from '../types/calendar';
import { resolveAssetUrl } from '../utils/dateUnlock';

interface DayModalProps {
  entry: DayEntry | null;
  recipientName: string;
  year: number;
  isFirstOpen: boolean;
  onClose: () => void;
}

export function DayModal({
  entry,
  recipientName,
  year,
  isFirstOpen,
  onClose,
}: DayModalProps) {
  const [slideIndex, setSlideIndex] = useState(0);

  useEffect(() => {
    setSlideIndex(0);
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
      if (e.key === 'Escape') onClose();
      if (total > 1 && e.key === 'ArrowRight') {
        setSlideIndex((i) => (i + 1) % total);
      }
      if (total > 1 && e.key === 'ArrowLeft') {
        setSlideIndex((i) => (i - 1 + total) % total);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [entry, onClose]);

  if (!entry) return null;

  const media = entry.media;
  const current = media[slideIndex];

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
          className="relative max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-[#d4af37]/40 bg-gradient-to-b from-[#112820] via-[#0b1b15] to-[#07120e] p-5 shadow-[0_30px_90px_rgba(0,0,0,0.85)] sm:p-8"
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
          {media.length > 0 && (
            <div className="mt-6">
              <div className="relative overflow-hidden rounded-2xl border border-[#d4af37]/25 bg-black/50">
                <div className="relative flex aspect-[16/10] w-full items-center justify-center bg-[#050d0a]">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={current.id}
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -20 }}
                      transition={{ duration: 0.25 }}
                      className="flex h-full w-full items-center justify-center"
                    >
                      {current.type === 'video' ? (
                        <video
                          src={resolveAssetUrl(current.url)}
                          controls
                          playsInline
                          className="max-h-full max-w-full rounded-xl object-contain"
                        />
                      ) : (
                        <img
                          src={resolveAssetUrl(current.url)}
                          alt={current.caption || entry.title}
                          className="h-full w-full object-contain"
                        />
                      )}
                    </motion.div>
                  </AnimatePresence>
                </div>

                {media.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        setSlideIndex((i) => (i - 1 + media.length) % media.length)
                      }
                      aria-label="Média précédent"
                      className="absolute top-1/2 left-2.5 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-black/55 text-white backdrop-blur-sm transition hover:border-[#d4af37] hover:text-[#f7e7b4]"
                    >
                      <ChevronLeft className="h-5 w-5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setSlideIndex((i) => (i + 1) % media.length)}
                      aria-label="Média suivant"
                      className="absolute top-1/2 right-2.5 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-black/55 text-white backdrop-blur-sm transition hover:border-[#d4af37] hover:text-[#f7e7b4]"
                    >
                      <ChevronRight className="h-5 w-5" />
                    </button>

                    <div className="absolute right-3 bottom-2.5 rounded-full bg-black/60 px-2.5 py-0.5 text-[11px] text-[#f6f1e7]/85 backdrop-blur-sm">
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
    </AnimatePresence>
  );
}
