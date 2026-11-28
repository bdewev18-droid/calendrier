import { motion } from 'framer-motion';
import { Sparkles, LockKeyhole, Eye } from 'lucide-react';
import { resolveAssetUrl } from '../utils/dateUnlock';

interface HeroChristmasTreeProps {
  recipientName: string;
  year: number;
  subtitle: string;
  unlockHour: number;
  openedCount: number;
  previewAll: boolean;
  onTogglePreview: () => void;
}

const TWINKLE_SPOTS = [
  { top: '20%', left: '50%', delay: 0.0 },
  { top: '31%', left: '46%', delay: 0.7 },
  { top: '34%', left: '54%', delay: 1.3 },
  { top: '45%', left: '43%', delay: 0.4 },
  { top: '48%', left: '52%', delay: 1.8 },
  { top: '57%', left: '48%', delay: 1.1 },
  { top: '61%', left: '56%', delay: 0.3 },
  { top: '70%', left: '41%', delay: 1.5 },
  { top: '73%', left: '53%', delay: 0.9 },
  { top: '80%', left: '46%', delay: 2.1 },
];

export function HeroChristmasTree({
  recipientName,
  year,
  subtitle,
  unlockHour,
  openedCount,
  previewAll,
  onTogglePreview,
}: HeroChristmasTreeProps) {
  return (
    <header className="relative overflow-hidden border-b border-[#d4af37]/15">
      {/* Ambient radial light */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(212,175,55,0.12),transparent_62%)]"
      />

      <div className="relative mx-auto max-w-6xl px-4 pt-8 pb-10 sm:px-6 lg:px-8">
        {/* Top bar */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#d4af37]/30 bg-[#0d221b]/80 px-3.5 py-1.5 text-xs tracking-widest text-[#e6c975] uppercase backdrop-blur-md">
            <Sparkles className="h-3.5 w-3.5 text-[#d4af37]" />
            <span>Édition {year} • Pour {recipientName}</span>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-[#f6f1e7]/80">
              {openedCount} / 24 ouverts
            </span>
            {import.meta.env.DEV && (
              <button
                type="button"
                onClick={onTogglePreview}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs transition ${
                  previewAll
                    ? 'border-[#d4af37] bg-[#d4af37]/20 text-[#f7e7b4]'
                    : 'border-white/15 bg-white/5 text-[#f6f1e7]/75 hover:border-[#d4af37]/50'
                }`}
                title="Mode développeur : débloquer toutes les cases pour tester"
              >
                {previewAll ? <Eye className="h-3.5 w-3.5" /> : <LockKeyhole className="h-3.5 w-3.5" />}
                <span>{previewAll ? 'Aperçu complet actif' : 'Mode Aperçu'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Centerpiece: Bespoke Christmas Tree + Editorial Title */}
        <div className="grid items-center gap-8 lg:grid-cols-12">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="text-center lg:col-span-5 lg:text-left"
          >
            <p className="mb-2 text-xs font-medium tracking-[0.28em] text-[#d4af37] uppercase">
              Décembre {year}
            </p>
            <h1 className="font-serif-editorial text-4xl leading-[1.08] font-semibold tracking-tight text-[#f6f1e7] sm:text-5xl lg:text-6xl">
              Le Calendrier de{' '}
              <span className="gold-shimmer-text italic">{recipientName}</span>
            </h1>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-[#f6f1e7]/75 sm:text-base mx-auto lg:mx-0">
              {subtitle}
            </p>

            <div className="mt-6 inline-flex items-center gap-2.5 rounded-2xl border border-[#d4af37]/25 bg-[#0c2019]/75 px-4 py-2.5 text-xs text-[#f6f1e7]/85 backdrop-blur-sm">
              <span className="h-2 w-2 rounded-full bg-[#d4af37] shadow-[0_0_10px_#d4af37]" />
              <span>
                Nouvelle case déverrouillée chaque matin à{' '}
                <strong className="text-[#f7e7b4]">
                  {String(unlockHour).padStart(2, '0')}h00
                </strong>
              </span>
            </div>
          </motion.div>

          {/* Luxury Christmas Tree Artwork with subtle twinkling lights */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1, ease: 'easeOut' }}
            className="relative lg:col-span-7"
          >
            <div className="relative mx-auto max-w-2xl overflow-hidden rounded-3xl border border-[#d4af37]/20 bg-[#07130f] shadow-[0_25px_70px_-15px_rgba(0,0,0,0.8)]">
              <img
                src={resolveAssetUrl('images/sapin-noel.jpg')}
                alt={`Sapin de Noël du calendrier de ${recipientName}`}
                className="block h-auto w-full object-cover"
              />
              {/* Soft vignette to blend edges */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_48%,rgba(7,19,15,0.68)_100%)]"
              />
              {/* Animated warm twinkling lights over the tree */}
              {TWINKLE_SPOTS.map((spot, idx) => (
                <motion.span
                  key={idx}
                  aria-hidden="true"
                  style={{ top: spot.top, left: spot.left }}
                  animate={{
                    opacity: [0.15, 0.95, 0.25],
                    scale: [0.8, 1.35, 0.85],
                  }}
                  transition={{
                    duration: 2.6 + (idx % 3) * 0.7,
                    repeat: Infinity,
                    delay: spot.delay,
                    ease: 'easeInOut',
                  }}
                  className="pointer-events-none absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#fde68a] blur-[2px]"
                />
              ))}
            </div>
          </motion.div>
        </div>
      </div>
    </header>
  );
}
