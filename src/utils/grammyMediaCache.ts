// Shared persistent session cache & priority preloader for Grammy broadcast reels and thumbnails.
// Guarantees each MP4/image is downloaded ONCE across the entire app session and stays warm in RAM.

export interface CachedVideoMedia {
  blob: Blob;
  blobUrl: string;
}

const videoMediaCache = new Map<string, CachedVideoMedia>();
const videoFetchPromises = new Map<string, Promise<CachedVideoMedia | null>>();

const warmVideoElements = new Map<string, HTMLVideoElement>();
const warmVideoPromises = new Map<string, Promise<HTMLVideoElement | null>>();
const warmVideoPosters = new Map<string, HTMLCanvasElement>();
const lastVideoFrameCanvases = new Map<string, HTMLCanvasElement>();
const lastVideoTimeMap = new Map<string, number>();

const safeImageCache = new Map<string, HTMLImageElement>();
const safeImagePromises = new Map<string, Promise<boolean>>();

export const globalResolvedCoverMap = new Map<string, string>();
export const globalAudioUrlMap = new Map<string, string | null>();

let hiddenWarmHost: HTMLDivElement | null = null;

function getDefaultWarmHost(): HTMLElement | null {
  if (typeof document === 'undefined') return null;
  if (!hiddenWarmHost || !hiddenWarmHost.isConnected) {
    hiddenWarmHost = document.createElement('div');
    hiddenWarmHost.setAttribute('aria-hidden', 'true');
    hiddenWarmHost.style.cssText =
      'position:fixed;top:0;left:0;width:8px;height:8px;opacity:0.002;pointer-events:none;overflow:hidden;z-index:-1;';
    document.body?.appendChild(hiddenWarmHost);
  }
  return hiddenWarmHost;
}

export function getCachedVideoBlobUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  if (url.startsWith('data:') || url.startsWith('blob:')) return url;
  return videoMediaCache.get(url)?.blobUrl || null;
}

export function getCachedVideoElement(url: string): HTMLVideoElement | undefined {
  return warmVideoElements.get(url);
}

export function getCachedVideoPoster(url: string): HTMLCanvasElement | undefined {
  return warmVideoPosters.get(url);
}

export function getCachedVideoFrameCanvas(url: string): HTMLCanvasElement | undefined {
  return lastVideoFrameCanvases.get(url);
}

export function setCachedVideoFrameCanvas(url: string, canvas: HTMLCanvasElement): void {
  lastVideoFrameCanvases.set(url, canvas);
}

export function getLastVideoTime(url: string): number | undefined {
  return lastVideoTimeMap.get(url);
}

export function setLastVideoTime(url: string, time: number): void {
  lastVideoTimeMap.set(url, time);
}

export function getCachedImageSafe(url: string): HTMLImageElement | undefined {
  return safeImageCache.get(url);
}

export function pauseAllCachedVideos(): void {
  warmVideoElements.forEach((v) => {
    try {
      if (!v.paused) v.pause();
    } catch {}
  });
}

/**
 * Fetches an MP4 once per session and creates a persistent in-memory Blob URL.
 * Shared across <video> playback, WebAudio decoding, thumbnails, and 4K MP4 export.
 */
export async function fetchSingleVideoMedia(url: string): Promise<CachedVideoMedia | null> {
  if (!url) return null;

  const existing = videoMediaCache.get(url);
  if (existing) return existing;

  const inflight = videoFetchPromises.get(url);
  if (inflight) return inflight;

  const task = (async (): Promise<CachedVideoMedia | null> => {
    try {
      const resp = await fetch(url);
      if (!resp.ok) return null;
      const blob = await resp.blob();
      const blobUrl = url.startsWith('blob:') ? url : URL.createObjectURL(blob);
      const entry: CachedVideoMedia = { blob, blobUrl };
      videoMediaCache.set(url, entry);
      return entry;
    } catch {
      return null;
    } finally {
      videoFetchPromises.delete(url);
    }
  })();

  videoFetchPromises.set(url, task);
  return task;
}

function captureFullResPoster(url: string, vid: HTMLVideoElement): void {
  if (warmVideoPosters.has(url)) return;
  if (vid.videoWidth <= 0 || vid.videoHeight <= 0) return;
  try {
    const pw = Math.max(2, Math.round(vid.videoWidth));
    const ph = Math.max(2, Math.round(vid.videoHeight));
    const c = document.createElement('canvas');
    c.width = pw;
    c.height = ph;
    const cctx = c.getContext('2d');
    if (cctx) {
      cctx.imageSmoothingEnabled = true;
      cctx.imageSmoothingQuality = 'high';
      cctx.drawImage(vid, 0, 0, pw, ph);
      warmVideoPosters.set(url, c);
    }
  } catch {}
}

/**
 * Ensures a pre-decoded, Blob-backed HTMLVideoElement + full-res frame-0 poster exist in cache.
 */
export async function ensureWarmVideoElement(
  url: string,
  hostContainer?: HTMLElement | null
): Promise<HTMLVideoElement | null> {
  if (!url || typeof document === 'undefined') return null;

  const targetHost = hostContainer || getDefaultWarmHost();
  const existing = warmVideoElements.get(url);
  if (existing) {
    if (targetHost && existing.parentElement !== targetHost) {
      targetHost.appendChild(existing);
    }
    if (existing.readyState >= 2 && existing.videoWidth > 0) {
      captureFullResPoster(url, existing);
      return existing;
    }
  }

  const inflight = warmVideoPromises.get(url);
  if (inflight) {
    const v = await inflight;
    if (v && targetHost && v.parentElement !== targetHost) {
      targetHost.appendChild(v);
    }
    return v;
  }

  const loadPromise = (async (): Promise<HTMLVideoElement | null> => {
    let playableSrc = getCachedVideoBlobUrl(url) || url;
    if (!url.startsWith('data:') && !url.startsWith('blob:')) {
      const media = await fetchSingleVideoMedia(url);
      if (media?.blobUrl) {
        playableSrc = media.blobUrl;
      }
    }

    return await new Promise<HTMLVideoElement | null>((resolve) => {
      const vid = existing || document.createElement('video');
      vid.muted = true;
      vid.defaultMuted = true;
      vid.playsInline = true;
      vid.setAttribute('playsinline', '');
      vid.setAttribute('webkit-playsinline', '');
      vid.loop = true;
      vid.preload = 'auto';
      vid.className = 'w-6 h-6 object-cover';
      if (!playableSrc.startsWith('data:') && !playableSrc.startsWith('blob:') && !playableSrc.startsWith('/')) {
        vid.crossOrigin = 'anonymous';
      }
      const mountTarget = hostContainer || getDefaultWarmHost();
      if (mountTarget && vid.parentElement !== mountTarget) {
        mountTarget.appendChild(vid);
      }

      let settled = false;
      const finish = (ok: boolean) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        if (ok && vid.videoWidth > 0 && vid.videoHeight > 0) {
          warmVideoElements.set(url, vid);
          captureFullResPoster(url, vid);
          resolve(vid);
        } else {
          resolve(vid.readyState >= 2 ? vid : null);
        }
      };

      const timer = setTimeout(() => finish(vid.readyState >= 2), 6000);
      const onReady = () => {
        warmVideoElements.set(url, vid);
        captureFullResPoster(url, vid);
        finish(true);
      };

      vid.addEventListener('canplay', onReady, { once: true });
      vid.addEventListener('loadeddata', onReady, { once: true });
      vid.addEventListener('error', () => finish(false), { once: true });

      if (!existing || vid.src !== playableSrc) {
        vid.src = playableSrc;
        vid.load();
      } else if (vid.readyState >= 2) {
        onReady();
      }
    });
  })().finally(() => {
    warmVideoPromises.delete(url);
  });

  warmVideoPromises.set(url, loadPromise);
  return loadPromise;
}

export function loadCachedImageSafe(url: string): Promise<boolean> {
  if (!url) return Promise.resolve(false);
  const existing = safeImageCache.get(url);
  if (existing && existing.complete && existing.naturalWidth > 0) {
    return Promise.resolve(true);
  }
  const inflight = safeImagePromises.get(url);
  if (inflight) return inflight;

  const p = new Promise<boolean>((resolve) => {
    const img = new Image();
    if (!url.startsWith('data:') && !url.startsWith('blob:') && !url.startsWith('/')) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => {
      safeImageCache.set(url, img);
      safeImagePromises.delete(url);
      resolve(true);
    };
    img.onerror = () => {
      safeImagePromises.delete(url);
      resolve(false);
    };
    img.src = url;
  });

  safeImagePromises.set(url, p);
  return p;
}

const prewarmedQueuedSet = new Set<string>();
const pendingPrewarmQueue: string[] = [];
let activePrewarmWorkers = 0;
let maxPrewarmWorkers = 2;

function pumpPrewarmQueue() {
  while (activePrewarmWorkers < maxPrewarmWorkers && pendingPrewarmQueue.length > 0) {
    const nextUrl = pendingPrewarmQueue.shift();
    if (!nextUrl) break;
    if (videoMediaCache.has(nextUrl)) continue;
    activePrewarmWorkers++;
    fetchSingleVideoMedia(nextUrl)
      .catch(() => null)
      .finally(() => {
        activePrewarmWorkers--;
        pumpPrewarmQueue();
      });
  }
}

/**
 * Quietly pre-warms Grammy nominee MP4 files into the shared session Blob cache
 * without saturating browser HTTP connections or video decoders.
 */
export function prewarmGrammyVideoUrls(
  urls: Array<string | null | undefined>,
  options?: { priority?: boolean; concurrency?: number }
): void {
  if (typeof window === 'undefined') return;
  if (options?.concurrency && options.concurrency > maxPrewarmWorkers) {
    maxPrewarmWorkers = Math.min(4, options.concurrency);
  }

  const valid = urls.filter((u): u is string => Boolean(u && !videoMediaCache.has(u)));
  if (options?.priority) {
    // Move priority URLs to front of queue
    for (let i = valid.length - 1; i >= 0; i--) {
      const u = valid[i];
      const idx = pendingPrewarmQueue.indexOf(u);
      if (idx >= 0) pendingPrewarmQueue.splice(idx, 1);
      prewarmedQueuedSet.add(u);
      pendingPrewarmQueue.unshift(u);
    }
  } else {
    valid.forEach((u) => {
      if (!prewarmedQueuedSet.has(u)) {
        prewarmedQueuedSet.add(u);
        pendingPrewarmQueue.push(u);
      }
    });
  }

  pumpPrewarmQueue();
}
