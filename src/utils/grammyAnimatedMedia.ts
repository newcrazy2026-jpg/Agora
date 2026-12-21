// Helpers for animated GIF decoding (ImageDecoder) and media type detection
// used by GrammyNomineeVideoPlayer for both live canvas playback and 4K MP4 export.

export interface DecodedGifData {
  frames: Array<{ bitmap: ImageBitmap; timestampSec: number; durationSec: number }>;
  totalDurationSec: number;
}

const gifCache = new Map<string, DecodedGifData>();
const gifDecodePromises = new Map<string, Promise<DecodedGifData | null>>();

export function isVideoSourceUrl(url: string | null | undefined): boolean {
  if (!url || typeof url !== 'string') return false;
  const s = url.toLowerCase().trim();
  if (s.startsWith('data:video/')) return true;
  if (s.startsWith('video:')) return true;
  const clean = s.split('?')[0].split('#')[0];
  return (
    clean.endsWith('.mp4') ||
    clean.endsWith('.webm') ||
    clean.endsWith('.mov') ||
    clean.endsWith('.m4v') ||
    clean.endsWith('.ogg')
  );
}

export function isGifSourceUrl(url: string | null | undefined): boolean {
  if (!url || typeof url !== 'string') return false;
  const s = url.toLowerCase().trim();
  if (s.startsWith('data:image/gif')) return true;
  const clean = s.split('?')[0].split('#')[0];
  return clean.endsWith('.gif');
}

export function getCachedDecodedGif(url: string | null | undefined): DecodedGifData | null {
  if (!url) return null;
  return gifCache.get(url) || null;
}

export function getAnimatedGifFrameAtTime(
  url: string | null | undefined,
  timeSec: number
): ImageBitmap | null {
  if (!url) return null;
  const data = gifCache.get(url);
  if (!data || data.frames.length === 0) return null;
  const total = Math.max(0.1, data.totalDurationSec);
  const t = ((timeSec % total) + total) % total;

  // Binary search by timestampSec
  const frames = data.frames;
  let lo = 0;
  let hi = frames.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (frames[mid].timestampSec <= t) lo = mid;
    else hi = mid - 1;
  }
  return frames[lo]?.bitmap || frames[0]?.bitmap || null;
}

/**
 * Decodes an animated GIF into ImageBitmaps with frame timestamps using WebCodecs ImageDecoder.
 * Gracefully returns null on browsers without ImageDecoder (falls back to static <img>).
 */
export async function decodeAnimatedGif(url: string): Promise<DecodedGifData | null> {
  if (!url) return null;
  const existing = gifCache.get(url);
  if (existing) return existing;

  const inflight = gifDecodePromises.get(url);
  if (inflight) return inflight;

  const ImgDecoderCtor = (typeof window !== 'undefined' ? (window as any).ImageDecoder : undefined);
  if (!ImgDecoderCtor) return null;

  const task = (async (): Promise<DecodedGifData | null> => {
    let decoder: any = null;
    try {
      const resp = await fetch(url);
      if (!resp.ok) return null;
      const buf = await resp.arrayBuffer();
      decoder = new ImgDecoderCtor({
        data: buf,
        type: 'image/gif',
      });
      await decoder.tracks.ready;
      const track = decoder.tracks.selectedTrack;
      const frameCount = Math.min(240, Math.max(1, track?.frameCount || 1));

      const frames: DecodedGifData['frames'] = [];
      let cursorSec = 0;

      for (let i = 0; i < frameCount; i++) {
        const result = await decoder.decode({ frameIndex: i });
        const vFrame = result.image;
        const rawDurUs = typeof vFrame.duration === 'number' && vFrame.duration > 0 ? vFrame.duration : 80_000;
        const durationSec = Math.max(0.02, rawDurUs / 1_000_000);
        const bitmap = await createImageBitmap(vFrame);
        try {
          vFrame.close();
        } catch {}

        frames.push({
          bitmap,
          timestampSec: cursorSec,
          durationSec,
        });
        cursorSec += durationSec;
      }

      if (frames.length === 0) return null;
      const decoded: DecodedGifData = {
        frames,
        totalDurationSec: Math.max(0.1, cursorSec),
      };
      gifCache.set(url, decoded);
      return decoded;
    } catch {
      return null;
    } finally {
      try {
        decoder?.close?.();
      } catch {}
      gifDecodePromises.delete(url);
    }
  })();

  gifDecodePromises.set(url, task);
  return task;
}
