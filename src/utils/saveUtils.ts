import { ArtistProfile } from '../../types';
import { deduplicateProfileImages, restoreDeduplicatedImages } from './mediaDeduplication';
import { createChunkedJsonBlob, safeJsonStringify } from './chunkedBlobWriter';
import { compressBlob, decompressBlob, isGzipBlob, supportsCompression, supportsDecompression } from './compressionUtils';

export { 
  deduplicateProfileImages, 
  restoreDeduplicatedImages, 
  createChunkedJsonBlob, 
  safeJsonStringify,
  compressBlob, 
  decompressBlob, 
  isGzipBlob, 
  supportsCompression, 
  supportsDecompression 
};

/**
 * Ensures the artist profile is safe for export and storage while preserving
 * 100% of all career progress, all songs, all chart histories, all daily gains,
 * all tweets, social media, tours, and stats without anything missing.
 */
export function sanitizeProfileForExport(
  profile: ArtistProfile,
  options?: { mutateInPlace?: boolean }
): ArtistProfile {
  if (!profile || typeof profile !== 'object') return profile;

  try {
    const mutateInPlace = Boolean(options?.mutateInPlace);
    const safeArray = (arr: any) => (Array.isArray(arr) ? arr : []);

    // Clean duplicate base64 string pointers if identical to root profilePic / headerPic
    const rootProfilePic = profile.profilePic || null;
    const rootHeaderPic = profile.headerPic || null;

    const rawSongs = safeArray(profile.songs).filter((s: any) => s && typeof s === 'object');
    const cleanSongs = rawSongs.map((s: any) => {
      const target = mutateInPlace ? s : { ...s };
      if (target.originalCoverArt && target.originalCoverArt === target.coverArt) {
        delete target.originalCoverArt;
      }
      return target;
    });

    const rawTweets = safeArray(profile.tweets).filter((t: any) => t && typeof t === 'object');
    const cleanTweets = rawTweets.map((t: any) => {
      const target = mutateInPlace ? t : { ...t };
      if (rootProfilePic && target.media === rootProfilePic && typeof target.media === 'string' && target.media.length > 50000) {
        target.media = '__ROOT_PROFILE_PIC__';
      }
      if (rootHeaderPic && target.headerMedia === rootHeaderPic && typeof target.headerMedia === 'string' && target.headerMedia.length > 50000) {
        target.headerMedia = '__ROOT_HEADER_PIC__';
      }
      return target;
    });

    const normalizedFields = {
      songs: cleanSongs,
      tweets: cleanTweets,
      billboardHistory: safeArray(profile.billboardHistory),
      billboard200History: safeArray(profile.billboard200History),
      billboardAlternativeHistory: safeArray(profile.billboardAlternativeHistory),
      billboardAlternative200History: safeArray(profile.billboardAlternative200History),
      billboardRapHistory: safeArray(profile.billboardRapHistory),
      billboardRap200History: safeArray(profile.billboardRap200History),
      billboardCountryHistory: safeArray(profile.billboardCountryHistory),
      billboardCountry200History: safeArray(profile.billboardCountry200History),
      billboardGlobalHistory: safeArray(profile.billboardGlobalHistory),
      billboardGlobalExclUsHistory: safeArray(profile.billboardGlobalExclUsHistory),
      ukSinglesHistory: safeArray(profile.ukSinglesHistory),
      ukAlbumsHistory: safeArray(profile.ukAlbumsHistory),
      billboardKoreaHistory: safeArray(profile.billboardKoreaHistory),
      circleDigitalHistory: safeArray(profile.circleDigitalHistory),
      circleAlbumHistory: safeArray(profile.circleAlbumHistory),
      dailyStreamGains: safeArray(profile.dailyStreamGains),
      dailyAppleMusicStreamGains: safeArray(profile.dailyAppleMusicStreamGains),
      dailyAmazonMusicStreamGains: safeArray(profile.dailyAmazonMusicStreamGains),
      dailyYoutubeMusicStreamGains: safeArray(profile.dailyYoutubeMusicStreamGains),
      dailySoundCloudStreamGains: safeArray(profile.dailySoundCloudStreamGains),
      instagramPosts: safeArray(profile.instagramPosts),
      instagramStories: safeArray(profile.instagramStories),
      snapchatStories: safeArray(profile.snapchatStories),
      snapchatRevenueHistory: safeArray(profile.snapchatRevenueHistory),
      youtubeShorts: safeArray(profile.youtubeShorts),
      youtubeReactions: safeArray(profile.youtubeReactions),
      emails: safeArray(profile.emails),
      merch: safeArray(profile.merch),
      tours: safeArray(profile.tours),
      concertFilms: safeArray(profile.concertFilms),
    };

    if (mutateInPlace) {
      delete (profile as any).challengeServer;
      return Object.assign(profile, normalizedFields);
    }

    // Return the complete, unpruned profile with 100% of data preserved (always strip Challenge Mode server membership)
    const cleanProfile: any = {
      ...profile,
      ...normalizedFields,
    };
    delete cleanProfile.challengeServer;
    return cleanProfile;
  } catch (err) {
    console.warn("sanitizeProfileForExport encountered error, returning profile as-is:", err);
    return profile;
  }
}

/**
 * Creates a Blob directly from the artist profile using chunked serialization.
 * Wrapped for backward compatibility.
 */
export function createProfileBlob(profile: ArtistProfile): Blob {
  return createChunkedJsonBlob(profile);
}

// Singleton Web Worker instance for offloading background serialization & parsing
let saveWorker: Worker | null = null;
let saveWorkerFailed = false;
let saveWorkerReady = false;
let saveWorkerPingPromise: Promise<boolean> | null = null;
const pendingWorkerRequests = new Map<
  string,
  {
    resolve: (val: any) => void;
    reject: (err: Error) => void;
    timer: ReturnType<typeof setTimeout>;
  }
>();

function rejectAllPendingWorkerRequests(reason: string) {
  for (const [id, entry] of pendingWorkerRequests.entries()) {
    clearTimeout(entry.timer);
    entry.reject(new Error(reason));
    pendingWorkerRequests.delete(id);
  }
}

function getSaveWorker(): Worker | null {
  if (saveWorkerFailed || typeof window === 'undefined' || typeof Worker === 'undefined') {
    return null;
  }
  if (!saveWorker) {
    try {
      saveWorker = new Worker(new URL('../workers/saveWorker.ts', import.meta.url), { type: 'module' });
      saveWorker.onmessage = (e: MessageEvent) => {
        const data = e.data;
        if (!data || !data.id) return;
        const pending = pendingWorkerRequests.get(data.id);
        if (!pending) return;
        clearTimeout(pending.timer);
        pendingWorkerRequests.delete(data.id);
        if (data.success) {
          pending.resolve(data);
        } else {
          pending.reject(new Error(data.error || 'Worker error'));
        }
      };
      saveWorker.onerror = (e) => {
        console.warn("Save Web Worker error, falling back to main thread:", e);
        saveWorkerFailed = true;
        saveWorkerReady = false;
        saveWorkerPingPromise = null;
        saveWorker?.terminate();
        saveWorker = null;
        rejectAllPendingWorkerRequests('Save Web Worker encountered an error');
      };
      saveWorker.onmessageerror = () => {
        console.warn("Save Web Worker message error, falling back to main thread");
        rejectAllPendingWorkerRequests('Save Web Worker failed to deserialize message');
      };
    } catch (err) {
      console.warn("Could not instantiate Save Web Worker, using main thread fallback:", err);
      saveWorkerFailed = true;
      saveWorkerReady = false;
      return null;
    }
  }
  return saveWorker;
}

function runWorkerRequestRaw<T = any>(
  worker: Worker,
  payload: Record<string, any>,
  timeoutMs: number
): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const id = `${Date.now().toString(36)}_${Math.random().toString(36).substring(2)}`;
    const timer = setTimeout(() => {
      pendingWorkerRequests.delete(id);
      reject(new Error('Worker request timed out'));
    }, timeoutMs);
    pendingWorkerRequests.set(id, { resolve, reject, timer });
    try {
      worker.postMessage({ id, ...payload });
    } catch (postErr: any) {
      clearTimeout(timer);
      pendingWorkerRequests.delete(id);
      reject(postErr instanceof Error ? postErr : new Error(String(postErr)));
    }
  });
}

async function ensureWorkerReady(): Promise<Worker | null> {
  const worker = getSaveWorker();
  if (!worker) return null;
  if (saveWorkerReady) return worker;
  if (!saveWorkerPingPromise) {
    saveWorkerPingPromise = runWorkerRequestRaw(worker, { type: 'PING' }, 2500)
      .then(() => {
        saveWorkerReady = true;
        return true;
      })
      .catch(() => {
        saveWorkerFailed = true;
        saveWorkerReady = false;
        try {
          saveWorker?.terminate();
        } catch {}
        saveWorker = null;
        rejectAllPendingWorkerRequests('Save Web Worker failed readiness handshake');
        return false;
      })
      .finally(() => {
        saveWorkerPingPromise = null;
      });
  }
  const ok = await saveWorkerPingPromise;
  return ok ? saveWorker : null;
}

async function runWorkerRequest<T = any>(
  payload: Record<string, any>,
  timeoutMs = 120000
): Promise<T> {
  const worker = await ensureWorkerReady();
  if (!worker) {
    throw new Error('Save Web Worker unavailable');
  }
  return runWorkerRequestRaw<T>(worker, payload, timeoutMs);
}

export interface SaveFileOptions {
  compress?: boolean;
  filename?: string;
}

export interface SaveResult {
  success: boolean;
  filename: string;
  isCompressed?: boolean;
  copiedToClipboard?: boolean;
  error?: string;
  sizeBytes?: number;
}

/**
 * Packages and serializes the save data into a Blob.
 * Offloads to a background Web Worker (Zero UI Freezing).
 * Falls back to main thread execution if workers are unsupported in the environment.
 */
export async function packageSaveData(
  profile: ArtistProfile,
  compress: boolean
): Promise<{ blob: Blob; isCompressed: boolean }> {
  try {
    const res = await runWorkerRequest<{
      buffers?: ArrayBuffer[];
      buffer?: ArrayBuffer;
      type: string;
      isCompressed: boolean;
    }>({ type: 'EXPORT_SAVE', profile, compress }, 120000);

    const buffers = Array.isArray(res.buffers)
      ? res.buffers
      : res.buffer
      ? [res.buffer]
      : [];

    return {
      blob: new Blob(buffers, { type: res.type }),
      isCompressed: res.isCompressed,
    };
  } catch (workerErr) {
    console.warn("Web Worker packaging failed, running on main thread fallback:", workerErr);
  }

  // Main thread fallback
  const clean = sanitizeProfileForExport(profile);
  const { profile: deduplicated } = deduplicateProfileImages(clean);
  const uncompressedBlob = createChunkedJsonBlob(deduplicated);

  if (compress && supportsCompression()) {
    try {
      const compressed = await compressBlob(uncompressedBlob);
      if (compressed && compressed.size < uncompressedBlob.size) {
        return { blob: compressed, isCompressed: true };
      }
    } catch (compErr) {
      console.warn("Compression failed on main thread:", compErr);
    }
  }

  return { blob: uncompressedBlob, isCompressed: false };
}

/**
 * Downloads a complete save file quickly, reliably, and with 100% data preservation.
 * Utilizes:
 * 1. Web Worker offloading (Zero UI Freezing)
 * 2. Image Asset Pointer Deduplication (zero-clone in worker)
 * 3. Direct Compact Chunked JSON Encoding (native V8 batch serialization)
 * 4. Native Browser Compression (CompressionStream gzip, lossless .json.gz by default)
 */
export async function downloadSaveFile(
  profile: ArtistProfile,
  options: SaveFileOptions = {}
): Promise<SaveResult> {
  try {
    if (!profile) {
      return { success: false, filename: '', error: 'No active save data found to export.' };
    }

    const safeName = (profile?.name || "artist")
      .trim()
      .replace(/[^a-zA-Z0-9_-]/g, '_') || "artist";

    const wantsCompression = options.compress !== undefined ? options.compress : true;

    // Package save data via Web Worker (or main thread fallback)
    const { blob, isCompressed } = await packageSaveData(profile, wantsCompression);

    const defaultFilename = isCompressed ? `${safeName}_save.json.gz` : `${safeName}_save.json`;
    const filename = options.filename || defaultFilename;

    let downloadInitiated = false;

    // Trigger download via Blob URL
    if (typeof window !== 'undefined' && window.URL && typeof window.URL.createObjectURL === 'function') {
      try {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.style.display = 'none';
        a.href = url;
        a.download = filename;
        a.setAttribute('download', filename);
        const container = document.body || document.documentElement;
        container.appendChild(a);
        a.click();
        setTimeout(() => {
          try {
            a.remove();
            window.URL.revokeObjectURL(url);
          } catch {}
        }, 8000);
        downloadInitiated = true;
      } catch (clickErr) {
        console.warn("Anchor click with Blob URL failed:", clickErr);
        downloadInitiated = false;
      }
    }

    if (downloadInitiated) {
      return { 
        success: true, 
        filename, 
        isCompressed, 
        sizeBytes: blob.size 
      };
    }

    // Fallback: If Blob URL download failed and file is not compressed, attempt clipboard copy
    let copied = false;
    if (!isCompressed) {
      try {
        const jsonString = await blob.text();
        if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
          navigator.clipboard.writeText(jsonString).catch(() => {});
          copied = true;
        }
      } catch {}
    }

    return { 
      success: true, 
      filename, 
      isCompressed, 
      copiedToClipboard: copied, 
      sizeBytes: blob.size 
    };
  } catch (err: any) {
    console.error("downloadSaveFile critical error:", err);
    return { success: false, filename: '', error: err?.message || String(err) };
  }
}

function isIdentChar(ch: string): boolean {
  if (!ch) return false;
  const code = ch.charCodeAt(0);
  return (
    (code >= 48 && code <= 57) || // 0-9
    (code >= 65 && code <= 90) || // A-Z
    (code >= 97 && code <= 122) || // a-z
    code === 95 || // _
    code === 36 // $
  );
}

function isHexChar(code: number): boolean {
  return (
    (code >= 48 && code <= 57) ||
    (code >= 65 && code <= 70) ||
    (code >= 97 && code <= 102)
  );
}

/**
 * Single-pass contiguous-slice JSON repair (zero per-character allocations so 30MB+
 * legacy saves do not OOM mobile browsers). Repairs:
 * - Unescaped control chars & invalid backslash escapes inside strings
 * - Bare undefined / NaN / Infinity / -Infinity tokens outside strings
 * - JS comments outside strings
 * - Trailing commas before } or ] outside strings
 */
function repairSaveJsonText(raw: string): string {
  const out: string[] = [];
  const len = raw.length;
  let segStart = 0;
  let i = 0;

  while (i < len) {
    const ch = raw[i];

    if (ch === '"') {
      i++;
      while (i < len) {
        const c = raw[i];
        if (c === '\\') {
          if (i + 1 >= len) {
            out.push(raw.slice(segStart, i), '\\\\');
            i++;
            segStart = i;
            break;
          }
          const next = raw[i + 1];
          if (
            next === '"' ||
            next === '\\' ||
            next === '/' ||
            next === 'b' ||
            next === 'f' ||
            next === 'n' ||
            next === 'r' ||
            next === 't'
          ) {
            i += 2;
          } else if (next === 'u') {
            if (
              i + 5 < len &&
              isHexChar(raw.charCodeAt(i + 2)) &&
              isHexChar(raw.charCodeAt(i + 3)) &&
              isHexChar(raw.charCodeAt(i + 4)) &&
              isHexChar(raw.charCodeAt(i + 5))
            ) {
              i += 6;
            } else {
              out.push(raw.slice(segStart, i), '\\\\u');
              i += 2;
              segStart = i;
            }
          } else {
            out.push(raw.slice(segStart, i), next === "'" ? "'" : `\\\\${next}`);
            i += 2;
            segStart = i;
          }
        } else if (c === '"') {
          i++;
          break;
        } else {
          const code = c.charCodeAt(0);
          if (code < 0x20) {
            out.push(raw.slice(segStart, i));
            if (c === '\n') out.push('\\n');
            else if (c === '\r') out.push('\\r');
            else if (c === '\t') out.push('\\t');
            else if (c === '\b') out.push('\\b');
            else if (c === '\f') out.push('\\f');
            i++;
            segStart = i;
          } else {
            i++;
          }
        }
      }
      continue;
    }

    const code = raw.charCodeAt(i);
    if (code === 0 || code === 0x200b || code === 0x200c || code === 0x200d || code === 0xfeff) {
      out.push(raw.slice(segStart, i));
      i++;
      segStart = i;
      continue;
    }
    if (code === 0x00a0 || code === 0x2007 || code === 0x202f) {
      out.push(raw.slice(segStart, i), ' ');
      i++;
      segStart = i;
      continue;
    }

    // Strip JS-style comments outside strings
    if (ch === '/' && i + 1 < len) {
      const next = raw[i + 1];
      if (next === '/') {
        out.push(raw.slice(segStart, i));
        i += 2;
        while (i < len && raw[i] !== '\n' && raw[i] !== '\r') i++;
        segStart = i;
        continue;
      }
      if (next === '*') {
        out.push(raw.slice(segStart, i));
        const endComment = raw.indexOf('*/', i + 2);
        i = endComment === -1 ? len : endComment + 2;
        segStart = i;
        continue;
      }
    }

    // Strip trailing commas before } or ] outside strings
    if (ch === ',') {
      let k = i + 1;
      while (k < len) {
        const wc = raw.charCodeAt(k);
        if (wc === 32 || wc === 10 || wc === 13 || wc === 9 || wc === 0x00a0 || wc === 0x2007 || wc === 0x202f) k++;
        else break;
      }
      if (k < len && (raw[k] === '}' || raw[k] === ']')) {
        out.push(raw.slice(segStart, i));
        i++;
        segStart = i;
        continue;
      }
    }

    // Replace bare undefined / NaN / Infinity / -Infinity tokens outside strings
    if (
      (ch === 'u' || ch === 'N' || ch === 'I' || ch === '-') &&
      (i === 0 || !isIdentChar(raw[i - 1]))
    ) {
      if (raw.startsWith('undefined', i) && !isIdentChar(raw[i + 9] || '')) {
        out.push(raw.slice(segStart, i), 'null');
        i += 9;
        segStart = i;
        continue;
      }
      if (raw.startsWith('NaN', i) && !isIdentChar(raw[i + 3] || '')) {
        out.push(raw.slice(segStart, i), 'null');
        i += 3;
        segStart = i;
        continue;
      }
      if (raw.startsWith('Infinity', i) && !isIdentChar(raw[i + 8] || '')) {
        out.push(raw.slice(segStart, i), 'null');
        i += 8;
        segStart = i;
        continue;
      }
      if (raw.startsWith('-Infinity', i) && !isIdentChar(raw[i + 9] || '')) {
        out.push(raw.slice(segStart, i), 'null');
        i += 9;
        segStart = i;
        continue;
      }
    }

    i++;
  }

  if (segStart === 0) return raw;
  out.push(raw.slice(segStart));
  return out.join('');
}

function findJsonStartIndex(text: string): number {
  const firstBrace = text.indexOf('{');
  const firstBracket = text.indexOf('[');
  if (firstBrace !== -1 && firstBracket !== -1) {
    return Math.min(firstBrace, firstBracket);
  }
  return Math.max(firstBrace, firstBracket);
}

function extractBalancedJson(text: string, startIdx: number): string | null {
  const len = text.length;
  let depth = 0;
  let inString = false;

  for (let i = startIdx; i < len; i++) {
    const ch = text[i];
    if (inString) {
      if (ch === '\\') {
        i++;
      } else if (ch === '"') {
        inString = false;
      }
      continue;
    }
    if (ch === '"') {
      inString = true;
    } else if (ch === '{' || ch === '[') {
      depth++;
    } else if (ch === '}' || ch === ']') {
      depth--;
      if (depth === 0) {
        return text.slice(startIdx, i + 1);
      }
    }
  }
  return null;
}

function salvageTruncatedJson(text: string): string | null {
  const startIdx = findJsonStartIndex(text);
  if (startIdx === -1) return null;

  const stack: string[] = [];
  let inString = false;
  let escaped = false;

  for (let i = startIdx; i < text.length; i++) {
    const ch = text[i];
    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (ch === '\\') {
        escaped = true;
      } else if (ch === '"') {
        inString = false;
      }
      continue;
    }
    if (ch === '"') {
      inString = true;
    } else if (ch === '{') {
      stack.push('}');
    } else if (ch === '[') {
      stack.push(']');
    } else if ((ch === '}' || ch === ']') && stack.length > 0) {
      stack.pop();
    }
  }

  if (stack.length === 0 && !inString) return null;

  let truncated = text.slice(startIdx);
  if (inString) {
    if (escaped) truncated = truncated.slice(0, -1);
    truncated += '"';
  }

  // Trim incomplete trailing syntax on only the tail window so 50MB+ saves never hang
  const tailStart = Math.max(0, truncated.length - 4096);
  const head = truncated.slice(0, tailStart);
  let tail = truncated.slice(tailStart);
  tail = tail
    .replace(/,\s*("[^"\\]*(?:\\.[^"\\]*)*"\s*:?\s*)?$/, '')
    .replace(/:\s*$/, ':null')
    .replace(/,\s*$/, '');
  truncated = head + tail;

  // Recalculate stack after cleanup
  const cleanStack: string[] = [];
  let sIn = false;
  let sEsc = false;
  for (let i = 0; i < truncated.length; i++) {
    const ch = truncated[i];
    if (sIn) {
      if (sEsc) sEsc = false;
      else if (ch === '\\') sEsc = true;
      else if (ch === '"') sIn = false;
      continue;
    }
    if (ch === '"') sIn = true;
    else if (ch === '{') cleanStack.push('}');
    else if (ch === '[') cleanStack.push(']');
    else if ((ch === '}' || ch === ']') && cleanStack.length > 0) cleanStack.pop();
  }

  if (cleanStack.length > 0) {
    truncated += cleanStack.reverse().join('');
  }
  return truncated;
}

function tryParseSingleVariant(candidateText: string): any {
  const repaired = repairSaveJsonText(candidateText);
  try {
    return JSON.parse(repaired);
  } catch {}

  const startIdx = findJsonStartIndex(repaired);
  if (startIdx !== -1) {
    const balanced = extractBalancedJson(repaired, startIdx);
    if (balanced) {
      try {
        const parsedBalanced = JSON.parse(balanced);
        const isSubstantial = balanced.length >= repaired.length * 0.5;
        const looksLikeRootSave =
          isArtistLikeObject(parsedBalanced) ||
          (parsedBalanced &&
            typeof parsedBalanced === 'object' &&
            ('artist' in parsedBalanced ||
              'slots' in parsedBalanced ||
              'data' in parsedBalanced ||
              'profile' in parsedBalanced));
        if (isSubstantial || looksLikeRootSave) {
          return parsedBalanced;
        }
      } catch {}
    }

    const endChar = repaired[startIdx] === '{' ? '}' : ']';
    const lastEnd = repaired.lastIndexOf(endChar);
    if (lastEnd > startIdx) {
      const sliced = repaired.slice(startIdx, lastEnd + 1);
      try {
        return JSON.parse(sliced);
      } catch {}
    }

    const salvaged = salvageTruncatedJson(repaired);
    if (salvaged) {
      try {
        const parsedSalvaged = JSON.parse(repairSaveJsonText(salvaged));
        if (parsedSalvaged && typeof parsedSalvaged === 'object') {
          return parsedSalvaged;
        }
      } catch {}
    }
  }
  return undefined;
}

function tryParseWithRepair(text: string): any {
  try {
    return JSON.parse(text);
  } catch (initialErr) {
    const direct = tryParseSingleVariant(text);
    if (direct !== undefined) return direct;

    // Mobile text editors / iOS Notes often replace straight quotes with smart curly quotes
    if (/[\u201C\u201D\u201E\u2018\u2019]/.test(text)) {
      const straightQuotes = text
        .replace(/[\u201C\u201D\u201E]/g, '"')
        .replace(/[\u2018\u2019]/g, "'");
      const smartResult = tryParseSingleVariant(straightQuotes);
      if (smartResult !== undefined) return smartResult;
    }

    // HTML-copied JSON snippets sometimes encode quotes as &quot;
    if (text.includes('&quot;')) {
      const unescaped = text
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&amp;/g, '&');
      const entityResult = tryParseSingleVariant(unescaped);
      if (entityResult !== undefined) return entityResult;
    }

    throw initialErr;
  }
}

function isArtistLikeObject(obj: any): boolean {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return false;
  return Boolean(
    obj.name ||
    obj.artistName ||
    obj.groupName ||
    obj.stageName ||
    obj.stats ||
    obj.artistStats ||
    Array.isArray(obj.songs) ||
    Array.isArray(obj.albums) ||
    Array.isArray(obj.singles) ||
    Array.isArray(obj.discography) ||
    Array.isArray(obj.releases) ||
    Array.isArray(obj.tours) ||
    Array.isArray(obj.billboardHistory) ||
    Array.isArray(obj.tweets) ||
    Array.isArray(obj.youtubeVideos) ||
    Array.isArray(obj.groupMembers) ||
    Array.isArray(obj.members) ||
    typeof obj.streams === 'number' ||
    typeof obj.followers === 'number' ||
    typeof obj.currentYear === 'number' ||
    typeof obj.startYear === 'number' ||
    typeof obj.recordLabel === 'string'
  );
}

function pickBestSlotCandidate(items: any[]): any | null {
  const validItems = items.filter((item) => item && typeof item === 'object');
  const resolvedArtists: any[] = [];

  for (const item of validItems) {
    if (item.artist && typeof item.artist === 'object' && !Array.isArray(item.artist)) {
      resolvedArtists.push({ artist: item.artist, isEmpty: Boolean(item.isEmpty) });
    } else if (typeof item.artist === 'string') {
      try {
        const parsedArtist = tryParseWithRepair(item.artist);
        if (parsedArtist && typeof parsedArtist === 'object') {
          resolvedArtists.push({ artist: parsedArtist, isEmpty: Boolean(item.isEmpty) });
        }
      } catch {}
    } else if (isArtistLikeObject(item)) {
      resolvedArtists.push({ artist: item, isEmpty: false });
    }
  }

  if (resolvedArtists.length === 0) return null;

  resolvedArtists.sort((a, b) => {
    const aMin = Boolean(a.artist._isMinimalFallback) ? 1 : 0;
    const bMin = Boolean(b.artist._isMinimalFallback) ? 1 : 0;
    if (aMin !== bMin) return aMin - bMin;
    if (a.isEmpty !== b.isEmpty) return a.isEmpty ? 1 : -1;
    const aScore = (Array.isArray(a.artist.songs) ? a.artist.songs.length : 0) * 1000000 + (Number(a.artist.stats?.streams ?? a.artist.streams) || 0);
    const bScore = (Array.isArray(b.artist.songs) ? b.artist.songs.length : 0) * 1000000 + (Number(b.artist.stats?.streams ?? b.artist.streams) || 0);
    return bScore - aScore;
  });

  return resolvedArtists[0].artist;
}

/**
 * Parses decompressed JSON text into a candidate artist object (keeping _mediaMap intact
 * when present so callers/workers can transfer compactly before restoring images).
 */
export function parseSaveTextToCandidate(rawJsonText: string): any {
  let jsonText = rawJsonText;
  if (!jsonText || typeof jsonText !== 'string') {
    throw new Error('Save file is empty or unreadable.');
  }

  // Strip BOM, NUL bytes & outer whitespace without duplicating huge clean strings unnecessarily
  if (jsonText.indexOf('\u0000') !== -1) {
    jsonText = jsonText.replace(/\u0000/g, '');
  }
  jsonText = jsonText.trim();
  if (jsonText.charCodeAt(0) === 0xfeff) {
    jsonText = jsonText.slice(1).trim();
  }

  if (jsonText.startsWith('%7B') || jsonText.startsWith('%5B')) {
    try {
      jsonText = decodeURIComponent(jsonText).trim();
    } catch {}
  }

  let parsed: any;
  try {
    parsed = tryParseWithRepair(jsonText);
  } catch (err: any) {
    throw new Error(`Failed to parse save file JSON: ${err?.message || String(err)}`);
  }

  for (let depth = 0; depth < 3 && typeof parsed === 'string'; depth++) {
    try {
      parsed = tryParseWithRepair(parsed);
    } catch {
      break;
    }
  }

  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Invalid save file structure.');
  }

  // Preserve outer-level media map if an envelope wrapper stored it at root
  const outerMediaMap = parsed._mediaMap || parsed.__mediaMap || null;

  let candidate: any = parsed;

  // Support importing wrapped slot objects, slot arrays/maps, or envelopes
  for (let depth = 0; depth < 6 && candidate && typeof candidate === 'object'; depth++) {
    if (Array.isArray(candidate)) {
      const picked = pickBestSlotCandidate(candidate);
      if (picked) {
        candidate = picked;
        continue;
      }
      break;
    }

    if (Array.isArray(candidate.slots)) {
      const picked = pickBestSlotCandidate(candidate.slots);
      if (picked) {
        candidate = picked;
        continue;
      }
    } else if (candidate.slots && typeof candidate.slots === 'object') {
      const picked = pickBestSlotCandidate(Object.values(candidate.slots));
      if (picked) {
        candidate = picked;
        continue;
      }
    }

    if (!isArtistLikeObject(candidate)) {
      const envelopeKeys = [
        'artist',
        'artistProfile',
        'artistData',
        'artistInfo',
        'agora_artist',
        'agora_slots',
        'profile',
        'profileData',
        'career',
        'careerData',
        'player',
        'gameState',
        'gameData',
        'save',
        'saveData',
        'savedData',
        'saveSlot',
        'slot',
        'export',
        'data',
        'payload',
        'result',
        'value',
        'state',
      ];
      let unwrapped = false;
      for (const key of envelopeKeys) {
        const inner = candidate[key];
        if (!inner) continue;
        if (typeof inner === 'string') {
          try {
            const innerParsed = tryParseWithRepair(inner);
            if (innerParsed && typeof innerParsed === 'object') {
              candidate = innerParsed;
              unwrapped = true;
              break;
            }
          } catch {}
        } else if (typeof inner === 'object') {
          candidate = inner;
          unwrapped = true;
          break;
        }
      }
      if (unwrapped) continue;

      // Support numeric-keyed slot dictionary: { "0": { artist: ... }, "1": ... }
      const objValues = Object.values(candidate);
      if (objValues.length > 0 && objValues.every((v) => v && typeof v === 'object')) {
        const picked = pickBestSlotCandidate(objValues);
        if (picked) {
          candidate = picked;
          continue;
        }
      }
    }
    break;
  }

  if (!candidate || typeof candidate !== 'object' || Array.isArray(candidate)) {
    throw new Error('Invalid save file structure.');
  }

  if (outerMediaMap && !candidate._mediaMap && !candidate.__mediaMap) {
    candidate._mediaMap = outerMediaMap;
  }

  // Imported save files must never remain linked to a Challenge Mode server
  delete candidate.challengeServer;

  return candidate;
}

/**
 * Parses and restores an imported save file (either standard .json or gzip-compressed .json.gz).
 * Offloads decompression, JSON parsing/repair, and pointer deduplication to a Web Worker when available
 * so large saves never freeze or crash the UI thread, then restores image pointers cleanly.
 */
export async function parseSaveFile(fileOrBlob: Blob): Promise<ArtistProfile> {
  let candidate: any = null;

  try {
    const workerRes = await runWorkerRequest<{ candidate: any }>(
      { type: 'IMPORT_SAVE', blob: fileOrBlob },
      120000
    );
    if (workerRes && workerRes.candidate && typeof workerRes.candidate === 'object') {
      candidate = workerRes.candidate;
    }
  } catch (workerErr) {
    console.warn('Web Worker save import fallback to main thread:', workerErr);
  }

  if (!candidate) {
    try {
      let jsonText: string | null = await decompressBlob(fileOrBlob);
      candidate = parseSaveTextToCandidate(jsonText);
      jsonText = null;
    } catch (parseErr: any) {
      const msg = parseErr?.message || String(parseErr);
      if (parseErr instanceof RangeError || /invalid string length|out of memory|allocation/i.test(msg)) {
        throw new Error('This save file is too large for this browser tab to open in one pass. Try closing other tabs or using the compressed .json.gz version.');
      }
      throw parseErr;
    }
  }

  // Restore any deduplicated image pointers on the unwrapped profile once
  try {
    if (candidate._mediaMap || candidate.__mediaMap) {
      return restoreDeduplicatedImages(candidate) as ArtistProfile;
    }
    return candidate as ArtistProfile;
  } catch (err) {
    console.warn('Profile restoreDeduplicatedImages failed, returning candidate:', err);
    return candidate as ArtistProfile;
  }
}

/**
 * Merges two versions of an artist profile without ever losing weeks of chart history,
 * songs, tweets, stats, or career progress.
 */
export function mergeArtistProfiles(a: ArtistProfile | null | undefined, b: ArtistProfile | null | undefined): ArtistProfile | null {
  if (!a && !b) return null;
  if (!a) return b!;
  if (!b) return a!;

  // Never let a stripped localStorage quota fallback overwrite or outrank a full save
  const aIsFallback = Boolean((a as any)._isMinimalFallback);
  const bIsFallback = Boolean((b as any)._isMinimalFallback);
  if (aIsFallback && !bIsFallback) return b!;
  if (bIsFallback && !aIsFallback) return a!;

  const aDays = ((a.currentYear || 2024) * 365) + ((a.currentMonth || 0) * 30) + (a.currentDay || 1);
  const bDays = ((b.currentYear || 2024) * 365) + ((b.currentMonth || 0) * 30) + (b.currentDay || 1);

  // Pick primary base: whichever has more game days, or if tied, whichever has more streams/songs
  let primary = aDays >= bDays ? a : b;
  let secondary = aDays >= bDays ? b : a;

  if (aDays === bDays) {
    const aScore = (a.songs?.length || 0) * 1000000 + (a.stats?.streams || 0);
    const bScore = (b.songs?.length || 0) * 1000000 + (b.stats?.streams || 0);
    if (bScore > aScore) {
      primary = b;
      secondary = a;
    }
  }

  // Merge chart histories by weekDate, keeping the version with the most entries
  const mergeHistory = (h1: any[] = [], h2: any[] = []): any[] => {
    const map = new Map<string, any>();
    [...(Array.isArray(h1) ? h1 : []), ...(Array.isArray(h2) ? h2 : [])].forEach(chart => {
      if (!chart || !chart.weekDate) return;
      const existing = map.get(chart.weekDate);
      if (!existing) {
        map.set(chart.weekDate, chart);
      } else {
        const existingEntries = Array.isArray(existing.entries) ? existing.entries : [];
        const newEntries = Array.isArray(chart.entries) ? chart.entries : [];
        if (newEntries.length > existingEntries.length) {
          map.set(chart.weekDate, chart);
        } else {
          const existingIds = new Set(
            existingEntries
              .filter((e: any) => e && typeof e === 'object')
              .map((e: any) => e.songId || e.albumId || e.title)
          );
          const playerExtras = newEntries.filter(
            (e: any) => e && typeof e === 'object' && e.isPlayer && !existingIds.has(e.songId || e.albumId || e.title)
          );
          if (playerExtras.length > 0) {
            existing.entries = [...existingEntries, ...playerExtras];
          }
        }
      }
    });

    return Array.from(map.values());
  };

  // Merge songs: keep all songs from both without letting cloud-pruned arrays wipe longer local daily gains
  const pickLongerArray = <T>(aArr?: T[], bArr?: T[]): T[] => {
    const first = Array.isArray(aArr) ? aArr : [];
    const second = Array.isArray(bArr) ? bArr : [];
    return first.length >= second.length ? first : second;
  };

  const mergedSongsMap = new Map<string, any>();
  (Array.isArray(secondary.songs) ? secondary.songs : []).forEach(s => {
    if (s && s.id) mergedSongsMap.set(s.id, s);
    else if (s && typeof s.title === 'string' && s.title.trim()) mergedSongsMap.set(s.title.toLowerCase().trim(), s);
  });
  (Array.isArray(primary.songs) ? primary.songs : []).forEach(s => {
    if (!s) return;
    const key = s.id || (typeof s.title === 'string' && s.title.trim() ? s.title.toLowerCase().trim() : null);
    if (!key) return;
    const existing = mergedSongsMap.get(key);
    if (!existing) {
      mergedSongsMap.set(key, s);
    } else {
      mergedSongsMap.set(key, {
        ...existing,
        ...s,
        coverArt: s.coverArt || existing.coverArt || null,
        originalCoverArt: s.originalCoverArt || existing.originalCoverArt,
        streams: Math.max(Number(s.streams) || 0, Number(existing.streams) || 0),
        sales: Math.max(Number(s.sales) || 0, Number(existing.sales) || 0),
        dailyStreamGains: pickLongerArray(s.dailyStreamGains, existing.dailyStreamGains),
        dailyFilteredStreamGains: pickLongerArray(s.dailyFilteredStreamGains, existing.dailyFilteredStreamGains),
        dailyAppleMusicStreamGains: pickLongerArray(s.dailyAppleMusicStreamGains, existing.dailyAppleMusicStreamGains),
        dailyAmazonMusicStreamGains: pickLongerArray(s.dailyAmazonMusicStreamGains, existing.dailyAmazonMusicStreamGains),
        dailyYoutubeMusicStreamGains: pickLongerArray(s.dailyYoutubeMusicStreamGains, existing.dailyYoutubeMusicStreamGains),
        dailySoundCloudStreamGains: pickLongerArray(s.dailySoundCloudStreamGains, existing.dailySoundCloudStreamGains),
        dailyItunesSalesGains: pickLongerArray(s.dailyItunesSalesGains, existing.dailyItunesSalesGains),
        dailySalesGains: pickLongerArray(s.dailySalesGains, existing.dailySalesGains),
        dailyUsaSalesGains: pickLongerArray(s.dailyUsaSalesGains, existing.dailyUsaSalesGains),
        dailyUkSalesGains: pickLongerArray(s.dailyUkSalesGains, existing.dailyUkSalesGains),
        dailyRadioSpins: pickLongerArray(s.dailyRadioSpins, existing.dailyRadioSpins),
        dailyPreSaveGains: pickLongerArray(s.dailyPreSaveGains, existing.dailyPreSaveGains),
      });
    }
  });

  // Preserve non-null artwork/thumbnails and historical show breakdowns against cloud-pruned copies
  const mergeMediaItems = (pArr?: any[], sArr?: any[], mediaFields: string[] = []): any[] => {
    const pList = Array.isArray(pArr) ? pArr : [];
    const sList = Array.isArray(sArr) ? sArr : [];
    const base = pList.length >= sList.length ? pList : sList;
    const alt = pList.length >= sList.length ? sList : pList;
    const altById = new Map<string, any>();
    alt.forEach((item) => {
      if (item && typeof item === 'object' && item.id) {
        altById.set(String(item.id), item);
      }
    });
    return base.map((item, idx) => {
      if (!item || typeof item !== 'object') return item;
      const match = (item.id && altById.get(String(item.id))) || alt[idx];
      if (!match || typeof match !== 'object') return item;
      const merged = { ...match, ...item };
      for (const field of mediaFields) {
        merged[field] = item[field] || match[field] || null;
      }
      if (Array.isArray(item.shows) || Array.isArray(match.shows)) {
        merged.shows = pickLongerArray(item.shows, match.shows);
      }
      return merged;
    });
  };

  const mergedResult: any = {
    ...secondary,
    ...primary,
    profilePic: primary.profilePic || secondary.profilePic || null,
    headerPic: primary.headerPic || secondary.headerPic || null,
    youtubeProfilePic: primary.youtubeProfilePic || secondary.youtubeProfilePic || null,
    youtubeHeaderPic: primary.youtubeHeaderPic || secondary.youtubeHeaderPic || null,
    storeBanner: primary.storeBanner || secondary.storeBanner || null,
    groupMembers: mergeMediaItems(primary.groupMembers, secondary.groupMembers, ['avatar', 'headerPic']),
    songs: Array.from(mergedSongsMap.values()),
    dailyStreamGains: pickLongerArray(primary.dailyStreamGains, secondary.dailyStreamGains),
    dailyAppleMusicStreamGains: pickLongerArray(primary.dailyAppleMusicStreamGains, secondary.dailyAppleMusicStreamGains),
    dailyAmazonMusicStreamGains: pickLongerArray(primary.dailyAmazonMusicStreamGains, secondary.dailyAmazonMusicStreamGains),
    dailyYoutubeMusicStreamGains: pickLongerArray(primary.dailyYoutubeMusicStreamGains, secondary.dailyYoutubeMusicStreamGains),
    dailySoundCloudStreamGains: pickLongerArray(primary.dailySoundCloudStreamGains, secondary.dailySoundCloudStreamGains),
    tweets: pickLongerArray(primary.tweets, secondary.tweets),
    emails: pickLongerArray(primary.emails, secondary.emails),
    notifications: pickLongerArray((primary as any).notifications, (secondary as any).notifications),
    youtubeVideos: mergeMediaItems(primary.youtubeVideos, secondary.youtubeVideos, ['thumbnail']),
    instagramPosts: mergeMediaItems(primary.instagramPosts, secondary.instagramPosts, ['media']),
    instagramStories: mergeMediaItems(primary.instagramStories, secondary.instagramStories, ['media']),
    tiktokVideos: pickLongerArray(primary.tiktokVideos, secondary.tiktokVideos),
    tiktokSounds: pickLongerArray(primary.tiktokSounds, secondary.tiktokSounds),
    aotyUserReviews: pickLongerArray(primary.aotyUserReviews, secondary.aotyUserReviews),
    billboardHistory: mergeHistory(primary.billboardHistory, secondary.billboardHistory),
    billboard200History: mergeHistory(primary.billboard200History, secondary.billboard200History),
    billboardAlternativeHistory: mergeHistory(primary.billboardAlternativeHistory, secondary.billboardAlternativeHistory),
    billboardAlternative200History: mergeHistory(primary.billboardAlternative200History, secondary.billboardAlternative200History),
    billboardRapHistory: mergeHistory(primary.billboardRapHistory, secondary.billboardRapHistory),
    billboardRap200History: mergeHistory(primary.billboardRap200History, secondary.billboardRap200History),
    billboardCountryHistory: mergeHistory(primary.billboardCountryHistory, secondary.billboardCountryHistory),
    billboardCountry200History: mergeHistory(primary.billboardCountry200History, secondary.billboardCountry200History),
    billboardGlobalHistory: mergeHistory(primary.billboardGlobalHistory, secondary.billboardGlobalHistory),
    billboardGlobalExclUsHistory: mergeHistory(primary.billboardGlobalExclUsHistory, secondary.billboardGlobalExclUsHistory),
    ukSinglesHistory: mergeHistory(primary.ukSinglesHistory, secondary.ukSinglesHistory),
    ukAlbumsHistory: mergeHistory(primary.ukAlbumsHistory, secondary.ukAlbumsHistory),
    billboardKoreaHistory: mergeHistory(primary.billboardKoreaHistory, secondary.billboardKoreaHistory),
    canadianHot100History: mergeHistory(primary.canadianHot100History, secondary.canadianHot100History),
    canadianAlbumsHistory: mergeHistory(primary.canadianAlbumsHistory, secondary.canadianAlbumsHistory),
    circleDigitalHistory: mergeHistory(primary.circleDigitalHistory, secondary.circleDigitalHistory),
    circleAlbumHistory: mergeHistory(primary.circleAlbumHistory, secondary.circleAlbumHistory),
    tours: mergeMediaItems(primary.tours, secondary.tours),
    merch: mergeMediaItems(primary.merch, secondary.merch, ['image']),
  };

  delete mergedResult._prunedForCloud;
  return mergedResult as ArtistProfile;
}
