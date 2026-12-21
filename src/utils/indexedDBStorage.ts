import { SaveSlotData } from '../../types';
import { deduplicateProfileImages, restoreDeduplicatedImages } from './mediaDeduplication';
import { createChunkedJsonChunks } from './chunkedBlobWriter';
import { compressChunksToBuffers, gunzipBytesWithNativeFallback } from './compressionUtils';

const DB_NAME = 'AgoraMusicDatabase';
const DB_VERSION = 2;
const STORE_SLOTS = 'slots';
const STORE_META = 'metadata';
const STORE_SLOT_CHUNKS = 'slot_chunks';

// Keep direct STORE_SLOTS records compact (<=1.5MB) so WebKit/Chromium IPC never stalls or aborts on big saves
const DIRECT_PUT_MAX_BYTES = 1536 * 1024;
const IDB_CHUNK_SIZE = 1024 * 1024; // 1MB per chunk for reliable mobile Safari / Chrome / WebView persistence

let dbPromise: Promise<IDBDatabase> | null = null;
let persistenceRequested = false;

function resetDB() {
  dbPromise = null;
}

function requestPersistentStorageOnce() {
  if (persistenceRequested || typeof navigator === 'undefined') return;
  persistenceRequested = true;
  try {
    if (navigator.storage && typeof navigator.storage.persist === 'function') {
      navigator.storage.persist().catch(() => {});
    }
  } catch {}
}

function getDB(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;

  requestPersistentStorageOnce();

  dbPromise = new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      dbPromise = null;
      return reject(new Error('IndexedDB not supported in this environment'));
    }

    const request = window.indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(STORE_SLOTS)) {
        db.createObjectStore(STORE_SLOTS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_META)) {
        db.createObjectStore(STORE_META, { keyPath: 'key' });
      }
      if (!db.objectStoreNames.contains(STORE_SLOT_CHUNKS)) {
        db.createObjectStore(STORE_SLOT_CHUNKS, { keyPath: 'chunkKey' });
      }
    };

    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => {
        try {
          db.close();
        } catch {}
        resetDB();
      };
      db.onclose = () => {
        resetDB();
      };
      resolve(db);
    };

    request.onerror = () => {
      resetDB();
      reject(request.error || new Error('Failed to open IndexedDB'));
    };

    request.onblocked = () => {
      resetDB();
      reject(new Error('IndexedDB open blocked'));
    };
  });

  return dbPromise;
}

function toCloneableSlot(slot: SaveSlotData): SaveSlotData {
  try {
    const seen = new WeakSet();
    const json = JSON.stringify(slot, (_key, value) => {
      if (typeof value === 'bigint') return value.toString();
      if (typeof value === 'function' || typeof value === 'symbol') return undefined;
      if (typeof value === 'object' && value !== null) {
        if (typeof window !== 'undefined' && (value instanceof HTMLElement || value === window || value === document)) {
          return undefined;
        }
        if (seen.has(value)) return undefined;
        seen.add(value);
      }
      return value;
    });
    return JSON.parse(json) as SaveSlotData;
  } catch {
    return slot;
  }
}

function estimateQuickSize(val: any, maxProbe = DIRECT_PUT_MAX_BYTES + 100000, seen = new WeakSet<object>(), depth = 0): number {
  if (val === null || val === undefined) return 4;
  const t = typeof val;
  if (t === 'string') return val.length + 2;
  if (t === 'number' || t === 'boolean') return 10;
  if (t !== 'object' || depth > 24) return 4;
  if (seen.has(val)) return 4;
  seen.add(val);
  let total = 2;
  if (Array.isArray(val)) {
    for (let i = 0; i < val.length; i++) {
      total += estimateQuickSize(val[i], maxProbe, seen, depth + 1) + 1;
      if (total > maxProbe) return total;
    }
    return total;
  }
  const keys = Object.keys(val);
  for (let i = 0; i < keys.length; i++) {
    const k = keys[i];
    total += k.length + 4 + estimateQuickSize(val[k], maxProbe, seen, depth + 1);
    if (total > maxProbe) return total;
  }
  return total;
}

/**
 * Repacks an array of ArrayBuffer or Uint8Array segments directly into fixed-size chunk Uint8Arrays
 * without allocating a single giant contiguous buffer for the entire save payload.
 * Releases references to consumed source segments immediately so GC can reclaim memory mid-write.
 */
function packSegmentsIntoChunks(
  segments: Array<ArrayBuffer | Uint8Array>,
  chunkSize: number
): Uint8Array[] {
  const pieces: Uint8Array[] = [];
  let current = new Uint8Array(chunkSize);
  let currentOffset = 0;

  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i];
    (segments as any)[i] = null;
    if (!seg) continue;
    const src = seg instanceof Uint8Array ? seg : new Uint8Array(seg);
    let srcOffset = 0;
    while (srcOffset < src.byteLength) {
      const space = chunkSize - currentOffset;
      const toCopy = Math.min(space, src.byteLength - srcOffset);
      current.set(src.subarray(srcOffset, srcOffset + toCopy), currentOffset);
      currentOffset += toCopy;
      srcOffset += toCopy;
      if (currentOffset === chunkSize) {
        pieces.push(current);
        current = new Uint8Array(chunkSize);
        currentOffset = 0;
      }
    }
  }

  if (currentOffset > 0 || pieces.length === 0) {
    pieces.push(current.subarray(0, currentOffset).slice());
  }
  return pieces;
}

function concatUint8ArraysLocal(chunks: Uint8Array[]): Uint8Array {
  if (chunks.length === 0) return new Uint8Array(0);
  if (chunks.length === 1) return chunks[0];
  let total = 0;
  for (let i = 0; i < chunks.length; i++) total += chunks[i].byteLength;
  const out = new Uint8Array(total);
  let offset = 0;
  for (let i = 0; i < chunks.length; i++) {
    out.set(chunks[i], offset);
    offset += chunks[i].byteLength;
    (chunks as any)[i] = null;
  }
  return out;
}

/**
 * Deletes ONLY chunks belonging to one specific generation (used to roll back a failed write
 * without ever touching the previously committed working save).
 */
async function deleteGenerationChunks(db: IDBDatabase, slotId: number, targetGen: string): Promise<void> {
  if (!targetGen || !db.objectStoreNames.contains(STORE_SLOT_CHUNKS)) return;
  try {
    await new Promise<void>((resolve) => {
      const tx = db.transaction([STORE_SLOT_CHUNKS], 'readwrite');
      const store = tx.objectStore(STORE_SLOT_CHUNKS);
      const genPrefix = `slot_${slotId}_${targetGen}_`;
      const range = IDBKeyRange.bound(genPrefix, `${genPrefix}\uffff`);
      const req = store.delete(range);
      req.onsuccess = () => resolve();
      req.onerror = () => resolve();
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
      tx.onabort = () => resolve();
    });
  } catch {}
}

/**
 * Deletes chunks for a slot. When keepGen is specified, keeps ONLY chunks matching keepGen
 * and removes older superseded generations.
 */
async function deleteChunksForSlot(db: IDBDatabase, slotId: number, keepGen?: string): Promise<void> {
  if (!db.objectStoreNames.contains(STORE_SLOT_CHUNKS)) return;
  try {
    await new Promise<void>((resolve) => {
      const tx = db.transaction([STORE_SLOT_CHUNKS], 'readwrite');
      const store = tx.objectStore(STORE_SLOT_CHUNKS);
      const prefix = `slot_${slotId}_`;
      const range = IDBKeyRange.bound(prefix, `${prefix}\uffff`);
      if (!keepGen) {
        const req = store.delete(range);
        req.onsuccess = () => resolve();
        req.onerror = () => resolve();
      } else {
        const keepPrefix = `slot_${slotId}_${keepGen}_`;
        const cursorReq = store.openCursor(range);
        cursorReq.onsuccess = () => {
          const cursor = cursorReq.result;
          if (!cursor) return;
          const keyStr = String(cursor.key || '');
          if (!keyStr.startsWith(keepPrefix)) {
            cursor.delete();
          }
          cursor.continue();
        };
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
      tx.onabort = () => resolve();
    });
  } catch {}
}

async function putDirectSlot(db: IDBDatabase, record: any, allowJsonFallback = true): Promise<boolean> {
  return new Promise<boolean>((resolve) => {
    let tx: IDBTransaction;
    try {
      tx = db.transaction([STORE_SLOTS], 'readwrite');
    } catch {
      resetDB();
      resolve(false);
      return;
    }
    const store = tx.objectStore(STORE_SLOTS);
    try {
      store.put(record);
    } catch {
      if (!allowJsonFallback) {
        resolve(false);
        return;
      }
      try {
        store.put(toCloneableSlot(record));
      } catch {
        resolve(false);
        return;
      }
    }
    tx.oncomplete = () => resolve(true);
    tx.onerror = () => resolve(false);
    tx.onabort = () => resolve(false);
  });
}

async function putChunkedSlot(db: IDBDatabase, compactSlot: SaveSlotData): Promise<boolean> {
  if (!db.objectStoreNames.contains(STORE_SLOT_CHUNKS)) {
    return putDirectSlot(db, compactSlot, false);
  }

  let jsonChunks: Uint8Array[] | null = createChunkedJsonChunks(compactSlot);
  let pieces: Uint8Array[] | null = null;
  let compressed = false;

  const compressedBuffers = await compressChunksToBuffers(jsonChunks, { releaseInput: true });
  jsonChunks = null;

  if (compressedBuffers && compressedBuffers.length > 0) {
    pieces = packSegmentsIntoChunks(compressedBuffers, IDB_CHUNK_SIZE);
    compressed = true;
  } else {
    // Re-serialize only on the rare path where CompressionStream is unavailable or failed
    const fallbackChunks = createChunkedJsonChunks(compactSlot);
    pieces = packSegmentsIntoChunks(fallbackChunks, IDB_CHUNK_SIZE);
  }

  const chunkCount = pieces.length;
  const gen = `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;

  const writeBatch = (start: number, end: number): Promise<boolean> =>
    new Promise<boolean>((resolve) => {
      let tx: IDBTransaction;
      try {
        tx = db.transaction([STORE_SLOT_CHUNKS], 'readwrite');
      } catch {
        resolve(false);
        return;
      }
      const store = tx.objectStore(STORE_SLOT_CHUNKS);
      try {
        for (let i = start; i < end; i++) {
          const data = pieces![i];
          if (!data) continue;
          store.put({
            chunkKey: `slot_${compactSlot.id}_${gen}_${String(i).padStart(5, '0')}`,
            slotId: compactSlot.id,
            gen,
            index: i,
            data,
          });
        }
      } catch {
        resolve(false);
        return;
      }
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
      tx.onabort = () => resolve(false);
    });

  // Write new generation chunks in small batches WITHOUT touching the previous committed save
  for (let i = 0; i < chunkCount; i += 2) {
    const end = Math.min(chunkCount, i + 2);
    let ok = await writeBatch(i, end);
    if (!ok && end - i > 1) {
      ok = true;
      for (let j = i; j < end; j++) {
        if (!(await writeBatch(j, j + 1))) {
          ok = false;
          break;
        }
      }
    }
    if (!ok) {
      // CRITICAL: Roll back ONLY the failed incomplete generation; previous committed save stays 100% intact
      await deleteGenerationChunks(db, compactSlot.id, gen).catch(() => {});
      return false;
    }
    // Release written chunk buffers immediately to keep peak RAM low
    for (let j = i; j < end; j++) {
      (pieces as any)[j] = null;
    }
  }
  pieces = null;

  // Atomically flip the manifest in STORE_SLOTS to point to the new committed generation
  const manifest = {
    id: compactSlot.id,
    isEmpty: false,
    lastPlayed: compactSlot.lastPlayed || null,
    _chunked: true,
    compressed,
    chunkCount,
    gen,
  };
  const manifestOk = await putDirectSlot(db, manifest, false);
  if (!manifestOk) {
    // Clean up orphaned chunks from this failed manifest commit so quota never leaks
    await deleteGenerationChunks(db, compactSlot.id, gen).catch(() => {});
    return false;
  }

  // Only AFTER the new manifest is safely committed, purge superseded older generation chunks
  await deleteChunksForSlot(db, compactSlot.id, gen);
  return true;
}

async function saveSingleSlotToIDB(db: IDBDatabase, slot: SaveSlotData): Promise<boolean> {
  // Never overwrite or erase an existing IndexedDB slot whose startup load failed transiently
  if ((slot as any)._idbLoadFailed) {
    return false;
  }

  if (slot.isEmpty || !slot.artist) {
    await deleteChunksForSlot(db, slot.id);
    return putDirectSlot(db, { id: slot.id, isEmpty: true }, false);
  }

  // Never overwrite a full save with a stripped localStorage preview stub
  if ((slot.artist as any)._isMinimalFallback) {
    return false;
  }

  // Low-memory copy-on-write deduplication: never structuredClone huge profiles on the main thread
  let compactArtist = slot.artist;
  try {
    compactArtist = deduplicateProfileImages(slot.artist, { copyOnWrite: true }).profile;
  } catch {
    compactArtist = slot.artist;
  }

  const compactSlot: SaveSlotData = {
    id: slot.id,
    isEmpty: false,
    artist: compactArtist,
    lastPlayed: slot.lastPlayed || undefined,
  };

  const approxBytes = estimateQuickSize(compactSlot);
  if (approxBytes <= DIRECT_PUT_MAX_BYTES) {
    const directOk = await putDirectSlot(db, compactSlot, false);
    if (directOk) {
      await deleteChunksForSlot(db, slot.id);
      return true;
    }
  }

  // Store medium/large saves as compressed 1MB chunks with atomic generation flipping
  return putChunkedSlot(db, compactSlot);
}

const lastSavedArtistRef = new Map<number, { isEmpty: boolean; artist: any; lastPlayed?: string | null }>();
let idbWriteQueue: Promise<boolean> = Promise.resolve(true);

/**
 * Records that the given slots already match what is stored in IndexedDB so startup
 * hydration does not immediately trigger a redundant full re-write of huge saves.
 */
export function markSlotsPersistedInIDB(slots: SaveSlotData[]): void {
  for (const slot of slots) {
    if (!slot || typeof slot.id !== 'number') continue;
    if ((slot as any)._idbLoadFailed) continue;
    if (slot.artist && (slot.artist as any)._isMinimalFallback) continue;
    lastSavedArtistRef.set(slot.id, {
      isEmpty: Boolean(slot.isEmpty || !slot.artist),
      artist: slot.artist ?? null,
      lastPlayed: slot.lastPlayed ?? null,
    });
  }
}

export function clearPersistedRefForSlot(slotId: number): void {
  lastSavedArtistRef.delete(slotId);
}

/**
 * Saves save slots to IndexedDB per-slot in isolated transactions.
 * Serializes concurrent writes to prevent chunk-write races and skips slots whose artist reference is unchanged.
 */
export function saveSlotsToIDB(slots: SaveSlotData[], force = false): Promise<boolean> {
  const run = async (): Promise<boolean> => {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const db = await getDB();
        let allOk = true;
        for (const slot of slots) {
          if (!slot || typeof slot.id !== 'number') continue;
          if ((slot as any)._idbLoadFailed) continue;
          if (slot.artist && (slot.artist as any)._isMinimalFallback) continue;
          const prev = lastSavedArtistRef.get(slot.id);
          const isEmpty = Boolean(slot.isEmpty || !slot.artist);
          if (
            !force &&
            prev &&
            prev.isEmpty === isEmpty &&
            prev.artist === (slot.artist ?? null) &&
            prev.lastPlayed === (slot.lastPlayed ?? null)
          ) {
            continue;
          }
          const ok = await saveSingleSlotToIDB(db, slot);
          if (ok) {
            lastSavedArtistRef.set(slot.id, {
              isEmpty,
              artist: slot.artist ?? null,
              lastPlayed: slot.lastPlayed ?? null,
            });
          } else {
            allOk = false;
          }
        }
        if (allOk) return true;
        if (attempt === 0) {
          // Only retry once on transient DB errors; keep any previously succeeded slot refs cached
          resetDB();
        }
      } catch (err) {
        resetDB();
        if (attempt === 1) {
          console.warn('saveSlotsToIDB failed:', err);
          return false;
        }
      }
    }
    return false;
  };

  const next = idbWriteQueue.then(run, run);
  idbWriteQueue = next.catch(() => false);
  return next;
}

async function getSingleSlotRecord(db: IDBDatabase, slotId: number): Promise<any | undefined> {
  return new Promise<any>((resolve, reject) => {
    let tx: IDBTransaction;
    try {
      tx = db.transaction([STORE_SLOTS], 'readonly');
    } catch (err) {
      reject(err);
      return;
    }
    const store = tx.objectStore(STORE_SLOTS);
    const req = store.get(slotId);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error(`Failed to read slot ${slotId}`));
  });
}

async function readChunkKeyOnce(db: IDBDatabase, chunkKey: string): Promise<any> {
  return new Promise<any>((resolve, reject) => {
    let tx: IDBTransaction;
    try {
      tx = db.transaction([STORE_SLOT_CHUNKS], 'readonly');
    } catch (err) {
      reject(err);
      return;
    }
    const store = tx.objectStore(STORE_SLOT_CHUNKS);
    const req = store.get(chunkKey);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error(`Failed reading chunk ${chunkKey}`));
  });
}

async function readChunkKeyWithRetry(db: IDBDatabase, chunkKey: string): Promise<any> {
  try {
    return await readChunkKeyOnce(db, chunkKey);
  } catch (err) {
    await new Promise((r) => setTimeout(r, 80));
    return readChunkKeyOnce(db, chunkKey);
  }
}

async function listSlotChunkKeys(db: IDBDatabase, slotId: number): Promise<Array<{ gen: string; index: number; key: string }>> {
  if (!db.objectStoreNames.contains(STORE_SLOT_CHUNKS)) return [];
  return new Promise((resolve) => {
    try {
      const tx = db.transaction([STORE_SLOT_CHUNKS], 'readonly');
      const store = tx.objectStore(STORE_SLOT_CHUNKS);
      const prefix = `slot_${slotId}_`;
      const range = IDBKeyRange.bound(prefix, `${prefix}\uffff`);
      const found: Array<{ gen: string; index: number; key: string }> = [];
      const cursorReq = store.openKeyCursor(range);
      cursorReq.onsuccess = () => {
        const cursor = cursorReq.result;
        if (!cursor) {
          resolve(found);
          return;
        }
        const keyStr = String(cursor.key || '');
        const rest = keyStr.slice(prefix.length);
        const lastUnderscore = rest.lastIndexOf('_');
        const gen = lastUnderscore === -1 ? '' : rest.slice(0, lastUnderscore);
        const idxStr = lastUnderscore === -1 ? rest : rest.slice(lastUnderscore + 1);
        const idx = parseInt(idxStr, 10);
        if (!isNaN(idx) && idx >= 0) {
          found.push({ gen, index: idx, key: keyStr });
        }
        cursor.continue();
      };
      cursorReq.onerror = () => resolve(found);
      tx.onabort = () => resolve(found);
    } catch {
      resolve([]);
    }
  });
}

async function decodeChunkKeysToJsonText(
  db: IDBDatabase,
  keys: string[],
  compressed: boolean
): Promise<string | null> {
  if (keys.length === 0) return null;

  // Fast streaming path: reads one 1MB chunk at a time directly into DecompressionStream + TextDecoder
  // so huge saves never hold multiple full copies of the payload in RAM simultaneously.
  const DS = (globalThis as any).DecompressionStream;
  if (compressed && DS && typeof DS === 'function' && typeof ReadableStream !== 'undefined') {
    let reader: ReadableStreamDefaultReader<Uint8Array> | null = null;
    try {
      let i = 0;
      const sourceStream = new ReadableStream<Uint8Array>({
        async pull(controller) {
          try {
            if (i >= keys.length) {
              controller.close();
              return;
            }
            const chunkRec = await readChunkKeyWithRetry(db, keys[i++]);
            if (!chunkRec || !chunkRec.data) {
              controller.error(new Error(`Missing chunk at index ${i - 1}`));
              return;
            }
            const bytes = chunkRec.data instanceof Uint8Array ? chunkRec.data : new Uint8Array(chunkRec.data);
            controller.enqueue(bytes);
          } catch (err) {
            controller.error(err);
          }
        },
      });
      const decompressedStream = sourceStream.pipeThrough(new DS('gzip')) as ReadableStream<Uint8Array>;
      reader = decompressedStream.getReader();
      const decoder = new TextDecoder('utf-8', { fatal: false });
      const textParts: string[] = [];
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value && value.byteLength > 0) {
          textParts.push(decoder.decode(value, { stream: true }));
        }
      }
      const tail = decoder.decode();
      if (tail) textParts.push(tail);
      return textParts.join('');
    } catch (streamErr) {
      console.warn('Streaming chunk decompression fell back to buffered path:', streamErr);
    } finally {
      if (reader) {
        try {
          reader.releaseLock();
        } catch {}
      }
    }
  }

  // Uncompressed streaming decode (one chunk in RAM at a time)
  if (!compressed && typeof TextDecoder !== 'undefined') {
    const decoder = new TextDecoder('utf-8', { fatal: false });
    const textParts: string[] = [];
    for (let i = 0; i < keys.length; i++) {
      const chunkRec = await readChunkKeyWithRetry(db, keys[i]);
      if (!chunkRec || !chunkRec.data) return null;
      const bytes = chunkRec.data instanceof Uint8Array ? chunkRec.data : new Uint8Array(chunkRec.data);
      textParts.push(decoder.decode(bytes, { stream: true }));
    }
    const tail = decoder.decode();
    if (tail) textParts.push(tail);
    return textParts.join('');
  }

  // Buffered fallback (for older browsers without DecompressionStream)
  const chunkBuffers: Uint8Array[] = [];
  for (let i = 0; i < keys.length; i++) {
    const chunkRec = await readChunkKeyWithRetry(db, keys[i]);
    if (!chunkRec || !chunkRec.data) return null;
    const bytes = chunkRec.data instanceof Uint8Array ? chunkRec.data : new Uint8Array(chunkRec.data);
    chunkBuffers.push(bytes);
  }
  let fullBytes = concatUint8ArraysLocal(chunkBuffers);
  if (compressed) {
    fullBytes = await gunzipBytesWithNativeFallback(fullBytes);
  }
  return new TextDecoder('utf-8', { fatal: false }).decode(fullBytes);
}

async function parseSlotJsonText(jsonText: string): Promise<SaveSlotData | null> {
  if (!jsonText) return null;
  const parsed = JSON.parse(jsonText) as SaveSlotData;
  if (parsed && parsed.artist && ((parsed.artist as any)._mediaMap || (parsed.artist as any).__mediaMap)) {
    parsed.artist = restoreDeduplicatedImages(parsed.artist);
  }
  return parsed;
}

async function loadChunkedSlotRecord(db: IDBDatabase, manifest: any): Promise<SaveSlotData | null> {
  const slotId = manifest.id;
  const chunkCount = Number(manifest.chunkCount) || 0;
  if (chunkCount <= 0 || !db.objectStoreNames.contains(STORE_SLOT_CHUNKS)) {
    return null;
  }

  // 1. Primary path: read exact manifest generation keys
  const genPrefix = manifest.gen ? `${manifest.gen}_` : '';
  const primaryKeys: string[] = [];
  for (let i = 0; i < chunkCount; i++) {
    primaryKeys.push(`slot_${slotId}_${genPrefix}${String(i).padStart(5, '0')}`);
  }

  try {
    const jsonText = await decodeChunkKeysToJsonText(db, primaryKeys, Boolean(manifest.compressed));
    if (jsonText) {
      const parsed = await parseSlotJsonText(jsonText);
      if (parsed && parsed.artist) return parsed;
    }
  } catch (primaryErr) {
    console.warn(`Primary generation read failed for slot ${slotId}:`, primaryErr);
  }

  // 2. Fallback: legacy un-prefixed keys if manifest had gen
  if (genPrefix) {
    const legacyKeys: string[] = [];
    for (let i = 0; i < chunkCount; i++) {
      legacyKeys.push(`slot_${slotId}_${String(i).padStart(5, '0')}`);
    }
    try {
      const jsonText = await decodeChunkKeysToJsonText(db, legacyKeys, Boolean(manifest.compressed));
      if (jsonText) {
        const parsed = await parseSlotJsonText(jsonText);
        if (parsed && parsed.artist) return parsed;
      }
    } catch {}
  }

  // 3. Recovery scan: check if an older complete generation still exists in STORE_SLOT_CHUNKS
  try {
    const allKeys = await listSlotChunkKeys(db, slotId);
    const byGen = new Map<string, Array<{ index: number; key: string }>>();
    for (const item of allKeys) {
      if (item.gen === (manifest.gen || '')) continue;
      let arr = byGen.get(item.gen);
      if (!arr) {
        arr = [];
        byGen.set(item.gen, arr);
      }
      arr.push({ index: item.index, key: item.key });
    }

    const candidates = Array.from(byGen.entries())
      .filter(([, items]) => {
        if (items.length === 0) return false;
        items.sort((a, b) => a.index - b.index);
        for (let i = 0; i < items.length; i++) {
          if (items[i].index !== i) return false;
        }
        return true;
      })
      .sort((a, b) => {
        // Prefer highest generation id (base36 timestamp prefix)
        const aTs = parseInt(a[0].split('_')[0], 36) || 0;
        const bTs = parseInt(b[0].split('_')[0], 36) || 0;
        return bTs - aTs;
      });

    for (const [, items] of candidates) {
      const sortedKeys = items.map((x) => x.key);
      for (const tryCompressed of [Boolean(manifest.compressed), !manifest.compressed]) {
        try {
          const jsonText = await decodeChunkKeysToJsonText(db, sortedKeys, tryCompressed);
          if (jsonText) {
            const parsed = await parseSlotJsonText(jsonText);
            if (parsed && parsed.artist) return parsed;
          }
        } catch {}
      }
    }
  } catch {}

  return null;
}

/**
 * Loads slots 0..2 from IndexedDB individually (preventing one huge slot from failing a single getAll() IPC),
 * transparently reassembling chunked/compressed saves via streaming decompression and restoring deduplicated images.
 */
export async function loadSlotsFromIDB(): Promise<SaveSlotData[] | null> {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const db = await getDB();
      let foundAnyRecord = false;
      const slots: SaveSlotData[] = [];
      let hadTransientChunkError = false;

      for (const id of [0, 1, 2]) {
        try {
          const rec = await getSingleSlotRecord(db, id);
          if (!rec) {
            slots.push({ id, isEmpty: true });
            continue;
          }
          foundAnyRecord = true;

          if (rec._chunked) {
            try {
              const reassembled = await loadChunkedSlotRecord(db, rec);
              if (reassembled && reassembled.artist) {
                slots.push(reassembled);
                continue;
              }
            } catch (chunkErr) {
              console.warn(`Failed to reassemble chunked slot ${id}:`, chunkErr);
              hadTransientChunkError = true;
            }
            slots.push({
              id,
              isEmpty: true,
              lastPlayed: rec.lastPlayed || null,
              _idbLoadFailed: true,
            } as any);
            continue;
          }

          if (!rec.isEmpty && rec.artist && (rec.artist._mediaMap || rec.artist.__mediaMap)) {
            try {
              rec.artist = restoreDeduplicatedImages(rec.artist);
            } catch (restoreErr) {
              console.warn(`Failed to restore media map for slot ${id}:`, restoreErr);
            }
          }
          slots.push(rec as SaveSlotData);
        } catch (slotErr) {
          console.warn(`loadSlotsFromIDB slot ${id} error:`, slotErr);
          hadTransientChunkError = true;
          slots.push({ id, isEmpty: true, _idbLoadFailed: true } as any);
        }
      }

      if (hadTransientChunkError && attempt === 0) {
        resetDB();
        await new Promise((r) => setTimeout(r, 120));
        continue;
      }

      return foundAnyRecord ? slots : null;
    } catch (err) {
      resetDB();
      if (attempt === 1) {
        console.warn('loadSlotsFromIDB failed:', err);
        return null;
      }
    }
  }
  return null;
}

/**
 * Saves a key-value pair in IndexedDB metadata store (e.g. activeSlotId, current view).
 */
export async function saveMetaToIDB(key: string, value: any): Promise<boolean> {
  try {
    const db = await getDB();
    return new Promise((resolve) => {
      const transaction = db.transaction([STORE_META], 'readwrite');
      const store = transaction.objectStore(STORE_META);
      store.put({ key, value });

      transaction.oncomplete = () => resolve(true);
      transaction.onerror = () => resolve(false);
    });
  } catch (err) {
    return false;
  }
}

/**
 * Loads a key-value pair from IndexedDB metadata store.
 */
export async function loadMetaFromIDB<T>(key: string): Promise<T | null> {
  try {
    const db = await getDB();
    return new Promise((resolve) => {
      const transaction = db.transaction([STORE_META], 'readonly');
      const store = transaction.objectStore(STORE_META);
      const request = store.get(key);

      request.onsuccess = () => {
        if (request.result && 'value' in request.result) {
          resolve(request.result.value as T);
        } else {
          resolve(null);
        }
      };

      request.onerror = () => resolve(null);
    });
  } catch (err) {
    return null;
  }
}
