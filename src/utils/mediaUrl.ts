import { resolveAssetUrl } from './dateUnlock';

export interface MediaRenderInfo {
  kind: 'image' | 'video' | 'iframe';
  src: string;
  thumbnailUrl?: string;
}

export function extractGoogleDriveId(url: string): string | null {
  if (!url) return null;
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
    const thumb = `https://drive.google.com/thumbnail?id=${driveId}&sz=w1600`;
    if (type === 'video') {
      const startSec = extractStartSeconds(url);
      const previewUrl = startSec
        ? `https://drive.google.com/file/d/${driveId}/preview?t=${startSec}`
        : `https://drive.google.com/file/d/${driveId}/preview`;
      return {
        kind: 'iframe',
        src: previewUrl,
        thumbnailUrl: `https://drive.google.com/thumbnail?id=${driveId}&sz=w600`,
      };
    }
    return {
      kind: 'image',
      src: thumb,
      thumbnailUrl: `https://drive.google.com/thumbnail?id=${driveId}&sz=w600`,
    };
  }

  const resolved = resolveAssetUrl(url);
  return {
    kind: type === 'video' ? 'video' : 'image',
    src: resolved,
  };
}
