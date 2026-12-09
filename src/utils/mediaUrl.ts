import { resolveAssetUrl } from './dateUnlock';

export interface MediaRenderInfo {
  kind: 'image' | 'video' | 'iframe';
  src: string;
  fallbackSrc?: string;
  thumbnailUrl?: string;
}

export function extractGoogleDriveId(url: string): string | null {
  if (!url) return null;

  if (/lh3\.googleusercontent\.com/i.test(url)) {
    const lh3Match = url.match(/\/d\/([a-zA-Z0-9_-]+)/);
    if (lh3Match) return lh3Match[1];
  }

  if (!/drive\.google\.com|docs\.google\.com/i.test(url)) return null;

  const fileMatch = url.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (fileMatch) return fileMatch[1];

  const idMatch = url.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  if (idMatch) return idMatch[1];

  return null;
}

export function extractStartSeconds(url: string): number | null {
  try {
    const parsed = new URL(url, 'https://example.com');
    const raw = parsed.searchParams.get('t') ?? parsed.searchParams.get('start');
    if (!raw) return null;
    const num = parseFloat(raw);
    if (!Number.isNaN(num) && num > 0) return Math.floor(num);
  } catch {
    // ignore malformed URL
  }
  return null;
}

export function getMediaRenderInfo(
  url: string,
  type: 'image' | 'video'
): MediaRenderInfo {
  const driveId = extractGoogleDriveId(url);
  if (driveId) {
    const driveThumbLarge = `https://drive.google.com/thumbnail?id=${driveId}&sz=w1600`;
    const driveThumbSmall = `https://drive.google.com/thumbnail?id=${driveId}&sz=w400`;

    if (type === 'video') {
      const startSec = extractStartSeconds(url);
      const previewUrl = startSec
        ? `https://drive.google.com/file/d/${driveId}/preview?t=${startSec}`
        : `https://drive.google.com/file/d/${driveId}/preview`;
      return {
        kind: 'iframe',
        src: previewUrl,
        thumbnailUrl: driveThumbSmall,
      };
    }

    // Keep lh3 as primary (with no-referrer) and fallback to Drive thumbnail if needed
    const isLh3 = /lh3\.googleusercontent\.com/i.test(url);
    return {
      kind: 'image',
      src: isLh3 ? url : driveThumbLarge,
      fallbackSrc: isLh3 ? driveThumbLarge : `https://lh3.googleusercontent.com/d/${driveId}=w1600`,
      thumbnailUrl: driveThumbSmall,
    };
  }

  const resolved = resolveAssetUrl(url);
  return {
    kind: type === 'video' ? 'video' : 'image',
    src: resolved,
  };
}
