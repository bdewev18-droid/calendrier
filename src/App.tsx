import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Lock } from 'lucide-react';
import type { CalendarConfig, DayEntry } from './types/calendar';
import { getDayStatus, resolveAssetUrl } from './utils/dateUnlock';
import { SnowfallGold } from './components/SnowfallGold';
import { HeroChristmasTree } from './components/HeroChristmasTree';
import { DayCard } from './components/DayCard';
import { DayModal } from './components/DayModal';
import { AdminPage } from './components/AdminPage';

const OPENED_STORAGE_KEY = 'emeline_advent_2026_opened';

function isAdminPath(): boolean {
  const p = window.location.pathname.replace(/\/+$/, '');
  const h = window.location.hash;
  return p.endsWith('/admin') || h === '#/admin';
}

export function App() {
  const [config, setConfig] = useState<CalendarConfig | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState<boolean>(isAdminPath);
  const [now, setNow] = useState<Date>(() => new Date());
  const [previewAll, setPreviewAll] = useState(false);

  const [openedDays, setOpenedDays] = useState<number[]>(() => {
    try {
      const raw = localStorage.getItem(OPENED_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as number[]) : [];
    } catch {
      return [];
    }
  });

  const [activeModal, setActiveModal] = useState<{
    entry: DayEntry;
    isFirstOpen: boolean;
  } | null>(null);

  const [lockedToast, setLockedToast] = useState<string | null>(null);

  // Load calendar.json
  useEffect(() => {
    fetch(resolveAssetUrl('data/calendar.json'), { cache: 'no-store' })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<CalendarConfig>;
      })
      .then(setConfig)
      .catch((err) => setError(`Impossible de charger le calendrier : ${String(err)}`));
  }, []);

  // Tick every 30s so 05:00 unlock happens live
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(id);
  }, []);

  // Browser back/forward navigation
  useEffect(() => {
    const onPop = () => setIsAdmin(isAdminPath());
    window.addEventListener('popstate', onPop);
    window.addEventListener('hashchange', onPop);
    return () => {
      window.removeEventListener('popstate', onPop);
      window.removeEventListener('hashchange', onPop);
    };
  }, []);

  const navigateToHome = () => {
    const base = import.meta.env.BASE_URL || '/';
    window.history.pushState({}, '', base);
    setIsAdmin(false);
  };

  const handleOpenDay = (entry: DayEntry) => {
    const wasOpened = openedDays.includes(entry.day);
    if (!wasOpened) {
      const next = [...openedDays, entry.day];
      setOpenedDays(next);
      try {
        localStorage.setItem(OPENED_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
    }
    setActiveModal({ entry, isFirstOpen: !wasOpened });
  };

  const handleLockedClick = (day: number, countdown: string) => {
    const hourStr = String(config?.unlockHour ?? 5).padStart(2, '0');
    setLockedToast(
      `Patience ${config?.recipientName ?? 'Emeline'}… Le ${day} décembre s'ouvrira à ${hourStr}h00 (${countdown}).`
    );
    setTimeout(() => setLockedToast(null), 3500);
  };

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#07130f] p-6 text-center text-[#f6f1e7]">
        <p className="rounded-2xl border border-red-500/30 bg-red-950/40 px-6 py-4 text-sm">
          {error}
        </p>
      </div>
    );
  }

  if (!config) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#07130f] text-[#d4af37]">
        <span className="font-serif-editorial animate-pulse text-2xl tracking-wide">
          Préparation du calendrier…
        </span>
      </div>
    );
  }

  if (isAdmin) {
    return (
      <AdminPage
        config={config}
        onConfigSaved={(next) => setConfig(next)}
        onNavigateHome={navigateToHome}
      />
    );
  }

  return (
    <div className="relative min-h-screen bg-[#07130f] text-[#f6f1e7]">
      <SnowfallGold />

      <div className="relative z-20">
        <HeroChristmasTree
          recipientName={config.recipientName}
          year={config.year}
          subtitle={config.subtitle}
          unlockHour={config.unlockHour}
          openedCount={openedDays.length}
          previewAll={previewAll}
          onTogglePreview={() => setPreviewAll((v) => !v)}
        />

        {/* 24 Days Grid */}
        <main className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="mb-8 flex items-end justify-between border-b border-[#d4af37]/15 pb-4">
            <div>
              <h2 className="font-serif-editorial text-2xl font-semibold text-[#f6f1e7] sm:text-3xl">
                Les 24 Jours de l&apos;Avent
              </h2>
              <p className="mt-1 text-xs text-[#f6f1e7]/60">
                Cliquez sur une case disponible pour découvrir votre surprise du jour.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 sm:gap-5 md:grid-cols-4 lg:grid-cols-6">
            {config.days.map((entry) => {
              const status = getDayStatus(
                entry.day,
                config.year,
                config.unlockHour,
                now,
                config.timezone,
                previewAll
              );
              return (
                <DayCard
                  key={entry.day}
                  entry={entry}
                  status={status}
                  isOpened={openedDays.includes(entry.day)}
                  year={config.year}
                  unlockHour={config.unlockHour}
                  now={now}
                  timezone={config.timezone}
                  onOpen={handleOpenDay}
                  onLockedClick={handleLockedClick}
                />
              );
            })}
          </div>
        </main>

        <footer className="border-t border-[#d4af37]/15 py-8 text-center text-xs text-[#f6f1e7]/45">
          <p>
            Calendrier de l&apos;Avent {config.year} • Créé avec amour pour{' '}
            <span className="text-[#d4af37]">{config.recipientName}</span>
          </p>
        </footer>
      </div>

      {/* Locked day toast */}
      <AnimatePresence>
        {lockedToast && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            className="fixed bottom-6 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2.5 rounded-full border border-[#d4af37]/40 bg-[#0d221b]/95 px-5 py-3 text-xs font-medium text-[#f7e7b4] shadow-2xl backdrop-blur-md"
          >
            <Lock className="h-3.5 w-3.5 shrink-0 text-[#d4af37]" />
            <span>{lockedToast}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Surprise Reveal Modal */}
      <DayModal
        entry={activeModal?.entry ?? null}
        recipientName={config.recipientName}
        year={config.year}
        isFirstOpen={activeModal?.isFirstOpen ?? false}
        onClose={() => setActiveModal(null)}
      />
    </div>
  );
}

export default App;
