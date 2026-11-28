import { useState } from 'react';
import { motion } from 'framer-motion';
import { Lock, Sparkles, Check, Image as ImageIcon, Film } from 'lucide-react';
import type { DayEntry } from '../types/calendar';
import type { DayStatus } from '../utils/dateUnlock';
import { getCountdownLabel } from '../utils/dateUnlock';

interface DayCardProps {
  entry: DayEntry;
  status: DayStatus;
  isOpened: boolean;
  year: number;
  unlockHour: number;
  now: Date;
  timezone: string;
  onOpen: (entry: DayEntry) => void;
  onLockedClick: (day: number, countdown: string) => void;
}

export function DayCard({
  entry,
  status,
  isOpened,
  year,
  unlockHour,
  now,
  timezone,
  onOpen,
  onLockedClick,
}: DayCardProps) {
  const [shaking, setShaking] = useState(false);
  const [openingDoors, setOpeningDoors] = useState(false);

  const isLocked = status === 'locked';
  const isToday = status === 'today';
  const countdown = isLocked
    ? getCountdownLabel(entry.day, year, unlockHour, now, timezone)
    : '';

  const imageCount = entry.media.filter((m) => m.type === 'image').length;
  const videoCount = entry.media.filter((m) => m.type === 'video').length;

  const handleClick = () => {
    if (isLocked) {
      setShaking(true);
      setTimeout(() => setShaking(false), 500);
      onLockedClick(entry.day, countdown);
      return;
    }

    if (!isOpened) {
      setOpeningDoors(true);
      setTimeout(() => {
        setOpeningDoors(false);
        onOpen(entry);
      }, 520);
    } else {
      onOpen(entry);
    }
  };

  return (
    <motion.button
      type="button"
      onClick={handleClick}
      whileHover={isLocked ? { scale: 1.01 } : { y: -4, scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      animate={shaking ? { x: [0, -6, 6, -4, 4, 0] } : {}}
      transition={{ duration: 0.4 }}
      className={`group perspective-1200 relative flex aspect-[4/4.3] w-full flex-col justify-between overflow-hidden rounded-2xl border p-4 text-left transition-colors duration-300 ${
        isLocked
          ? 'cursor-not-allowed border-[#d4af37]/15 bg-gradient-to-br from-[#0b1c16] via-[#091712] to-[#06100d] opacity-85'
          : isToday && !isOpened
          ? 'cursor-pointer border-[#d4af37]/80 bg-gradient-to-br from-[#163329] via-[#10261e] to-[#0b1b15] shadow-[0_0_32px_-6px_rgba(212,175,55,0.45)]'
          : 'cursor-pointer border-[#d4af37]/40 bg-gradient-to-br from-[#122b22] via-[#0d2019] to-[#091611] hover:border-[#d4af37]/75'
      }`}
    >
      {/* Animated 3D double-door reveal overlay when opening for the first time */}
      {openingDoors && (
        <div className="pointer-events-none absolute inset-0 z-20 flex overflow-hidden rounded-2xl">
          <motion.div
            initial={{ rotateY: 0 }}
            animate={{ rotateY: -105 }}
            transition={{ duration: 0.5, ease: 'easeInOut' }}
            style={{ transformOrigin: 'left center' }}
            className="h-full w-1/2 border-r border-[#d4af37]/50 bg-[#0d241c]"
          />
          <motion.div
            initial={{ rotateY: 0 }}
            animate={{ rotateY: 105 }}
            transition={{ duration: 0.5, ease: 'easeInOut' }}
            style={{ transformOrigin: 'right center' }}
            className="h-full w-1/2 border-l border-[#d4af37]/50 bg-[#0d241c]"
          />
        </div>
      )}

      {/* Subtle corner filigree */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-2 rounded-xl border border-[#d4af37]/15 transition-colors group-hover:border-[#d4af37]/30"
      />

      {/* Top row: status badge */}
      <div className="relative z-10 flex items-center justify-between">
        <span className="text-[10px] font-medium tracking-[0.22em] text-[#d4af37]/80 uppercase">
          Déc.
        </span>

        {isLocked ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-black/30 px-2 py-0.5 text-[10px] text-[#f6f1e7]/55">
            <Lock className="h-2.5 w-2.5 text-[#d4af37]/60" />
          </span>
        ) : isOpened ? (
          <span className="inline-flex items-center gap-1 rounded-full border border-[#d4af37]/30 bg-[#d4af37]/15 px-2 py-0.5 text-[10px] text-[#f7e7b4]">
            <Check className="h-2.5 w-2.5" />
            <span>Ouvert</span>
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 rounded-full bg-[#d4af37] px-2 py-0.5 text-[10px] font-semibold text-[#07130f] shadow-[0_0_12px_rgba(212,175,55,0.6)]">
            <Sparkles className="h-2.5 w-2.5" />
            <span>{isToday ? "Aujourd'hui" : 'À ouvrir'}</span>
          </span>
        )}
      </div>

      {/* Center: Day number */}
      <div className="relative z-10 my-auto flex flex-col items-center justify-center py-2">
        <span
          className={`font-serif-editorial text-5xl leading-none font-semibold transition-transform duration-300 group-hover:scale-105 sm:text-6xl ${
            isLocked ? 'text-[#f6f1e7]/35' : 'gold-shimmer-text'
          }`}
        >
          {String(entry.day).padStart(2, '0')}
        </span>

        {!isLocked && (
          <p className="mt-2 line-clamp-1 max-w-full px-1 text-center text-xs font-medium text-[#f6f1e7]/80">
            {entry.title}
          </p>
        )}
      </div>

      {/* Bottom row */}
      <div className="relative z-10 flex items-center justify-between text-[11px]">
        {isLocked ? (
          <span className="mx-auto text-center text-[10px] tracking-wide text-[#f6f1e7]/45">
            {countdown}
          </span>
        ) : (
          <>
            <span className="text-[#d4af37]/80 group-hover:text-[#f7e7b4]">
              {isOpened ? 'Relire →' : 'Découvrir →'}
            </span>
            <div className="flex items-center gap-1.5 text-[#f6f1e7]/60">
              {imageCount > 0 && (
                <span className="inline-flex items-center gap-0.5">
                  <ImageIcon className="h-3 w-3" />
                  <span>{imageCount}</span>
                </span>
              )}
              {videoCount > 0 && (
                <span className="inline-flex items-center gap-0.5">
                  <Film className="h-3 w-3" />
                  <span>{videoCount}</span>
                </span>
              )}
            </div>
          </>
        )}
      </div>
    </motion.button>
  );
}
