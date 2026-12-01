/**
 * Resolves a relative asset path (e.g. "images/sapin-noel.png" or "media/day-01/a.jpg")
 * against Vite's BASE_URL so it works both in local dev and on GitHub Pages (/calendrier/).
 */
export function resolveAssetUrl(url: string): string {
  if (!url) return '';
  if (/^(https?:|data:|blob:)/i.test(url)) return url;
  const base = import.meta.env.BASE_URL || '/';
  const cleanBase = base.endsWith('/') ? base : `${base}/`;
  const cleanUrl = url.startsWith('/') ? url.slice(1) : url;
  return `${cleanBase}${cleanUrl}`;
}

interface ParisParts {
  year: number;
  month: number; // 1..12
  day: number;   // 1..31
  hour: number;  // 0..23
  minute: number;
  second: number;
}

export function getTimeInZone(date: Date, timeZone = 'Europe/Paris'): ParisParts {
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
  const parts = Object.fromEntries(fmt.formatToParts(date).map((p) => [p.type, p.value]));
  return {
    year: Number(parts.year),
    month: Number(parts.month),
    day: Number(parts.day),
    hour: Number(parts.hour) % 24,
    minute: Number(parts.minute),
    second: Number(parts.second),
  };
}

export type DayStatus = 'unlocked' | 'today' | 'locked';

/**
 * Determines if day `dayNum` (1..24) of December `year` is unlocked at `unlockHour` (default 5:00 AM).
 */
export function getDayStatus(
  dayNum: number,
  year: number,
  unlockHour: number,
  now: Date,
  timeZone = 'Europe/Paris',
  previewAll = false
): DayStatus {
  if (previewAll) return 'unlocked';
  if (dayNum === 2) return 'today';

  const p = getTimeInZone(now, timeZone);

  if (p.year > year) return 'unlocked';
  if (p.year < year || p.month < 12) return 'locked';

  if (p.day > dayNum) return 'unlocked';
  if (p.day === dayNum) {
    return p.hour >= unlockHour ? 'today' : 'locked';
  }
  return 'locked';
}

/**
 * Returns a human-readable French countdown string until `dayNum` December `year` at `unlockHour`:00.
 */
export function getCountdownLabel(
  dayNum: number,
  year: number,
  unlockHour: number,
  now: Date,
  timeZone = 'Europe/Paris'
): string {
  const p = getTimeInZone(now, timeZone);

  // Build approximate Paris wall-clock UTC timestamps to compute exact remaining hours/days
  const nowWallMs = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  const targetWallMs = Date.UTC(year, 11, dayNum, unlockHour, 0, 0);
  const diffSec = Math.max(0, Math.floor((targetWallMs - nowWallMs) / 1000));

  const days = Math.floor(diffSec / 86400);
  const hours = Math.floor((diffSec % 86400) / 3600);
  const minutes = Math.floor((diffSec % 3600) / 60);

  if (days >= 1) {
    return `Dans ${days} j ${hours}h`;
  }
  if (hours >= 1) {
    return `À ${String(unlockHour).padStart(2, '0')}h00 (${hours}h${String(minutes).padStart(2, '0')})`;
  }
  return `Dans ${minutes} min`;
}
