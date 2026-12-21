import { initializeApp } from 'firebase/app';
import { 
  getAuth, 
  GoogleAuthProvider, 
  signInWithPopup, 
  signInAnonymously,
  signOut, 
  onAuthStateChanged,
  User as FirebaseUser 
} from 'firebase/auth';
import {
  Firestore,
  getFirestore,
  initializeFirestore,
  doc,
  getDoc,
  setDoc,
  collection,
  getDocs,
  getDocFromServer,
} from 'firebase/firestore';
import { SaveSlotData } from '../../types';

import firebaseConfig from '../../firebase-applet-config.json';

let app: any = null;
let auth: any = null;
let db: Firestore | null = null;
let googleProvider: GoogleAuthProvider | null = null;

try {
  app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  googleProvider = new GoogleAuthProvider();
  // Force long-polling transport so iframe / proxy / mobile environments never stall for 10s on chunked WebChannel streams
  try {
    db = initializeFirestore(
      app,
      {
        experimentalForceLongPolling: true,
        ignoreUndefinedProperties: true,
      },
      firebaseConfig.firestoreDatabaseId
    );
  } catch {
    db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
  }
} catch (initErr) {
  console.warn('Firebase initialization skipped (running in offline/local mode):', initErr);
}

const safeOnAuthStateChanged = (
  authInstance: any,
  callback: (user: FirebaseUser | null) => void
): (() => void) => {
  if (!authInstance) {
    try {
      callback(null);
    } catch {}
    return () => {};
  }
  try {
    return onAuthStateChanged(authInstance, callback);
  } catch (err) {
    console.warn('Firebase auth listener failed, falling back to local mode:', err);
    try {
      callback(null);
    } catch {}
    return () => {};
  }
};

// Validate Firestore connectivity on boot without hanging offline clients or leaking unhandled rejections
async function testConnection() {
  if (!db) return;
  if (typeof navigator !== 'undefined' && !navigator.onLine) return;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
testConnection().catch(() => {});

export { app, auth, db, googleProvider, safeOnAuthStateChanged as onAuthStateChanged, testConnection };
export type { FirebaseUser };

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  }
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth?.currentUser?.uid,
      email: auth?.currentUser?.email,
      emailVerified: auth?.currentUser?.emailVerified,
      isAnonymous: auth?.currentUser?.isAnonymous,
      tenantId: auth?.currentUser?.tenantId,
      providerInfo: auth?.currentUser?.providerData?.map((provider: any) => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

function safeMeasureJsonLength(obj: any): number {
  try {
    return JSON.stringify(obj).length;
  } catch {
    return Number.MAX_SAFE_INTEGER;
  }
}

function pruneArtistProfile(artist: any) {
  if (!artist || typeof artist !== 'object') return null;

  // Shallow-clone first so we NEVER run JSON.parse(JSON.stringify) on a huge unpruned profile with repeated base64 images
  const isLargeDataUri = (val: unknown, threshold = 45000): boolean =>
    typeof val === 'string' && val.startsWith('data:') && val.length > threshold;

  const pruned: any = { ...artist, _prunedForCloud: true };
  // Never leak internal media maps or fallback flags into Firestore
  delete pruned._mediaMap;
  delete pruned.__mediaMap;
  delete pruned._isMinimalFallback;
  delete pruned._idbLoadFailed;

  const pruneChartHistory = (historyArray: any[] | undefined) => {
    if (!Array.isArray(historyArray) || historyArray.length === 0) return [];
    // NEVER slice or drop weeks: preserve 100% of career timeline and all weeks
    return historyArray.map((week, idx) => {
      if (!week || typeof week !== 'object') return week;
      const isLatestWeek = idx === historyArray.length - 1;
      const entries = Array.isArray(week.entries) ? week.entries : [];
      if (isLatestWeek) {
        // Keep full chart for the latest active week
        return {
          ...week,
          entries: entries
            .filter((e: any) => e && (e.isPlayer === true || (e.rank && e.rank <= 50)))
            .map((e: any) => (isLargeDataUri(e.coverArt, 30000) ? { ...e, coverArt: null } : e))
        };
      }
      // For past weeks, preserve all player entries and top 10 competitors for context
      return {
        ...week,
        entries: entries
          .filter((e: any) => e && (e.isPlayer === true || (e.rank && e.rank <= 10)))
          .map((e: any) => {
            if (e.isPlayer) {
              return isLargeDataUri(e.coverArt, 30000) ? { ...e, coverArt: null } : e;
            }
            const { breakdown, ...rest } = e;
            return isLargeDataUri(rest.coverArt, 15000) ? { ...rest, coverArt: null } : rest;
          })
      };
    });
  };

  pruned.billboardHistory = pruneChartHistory(pruned.billboardHistory);
  pruned.billboard200History = pruneChartHistory(pruned.billboard200History);
  pruned.billboardAlternativeHistory = pruneChartHistory(pruned.billboardAlternativeHistory);
  pruned.billboardAlternative200History = pruneChartHistory(pruned.billboardAlternative200History);
  pruned.billboardRapHistory = pruneChartHistory(pruned.billboardRapHistory);
  pruned.billboardRap200History = pruneChartHistory(pruned.billboardRap200History);
  pruned.billboardCountryHistory = pruneChartHistory(pruned.billboardCountryHistory);
  pruned.billboardCountry200History = pruneChartHistory(pruned.billboardCountry200History);
  pruned.billboardGlobalHistory = pruneChartHistory(pruned.billboardGlobalHistory);
  pruned.billboardGlobalExclUsHistory = pruneChartHistory(pruned.billboardGlobalExclUsHistory);
  pruned.ukSinglesHistory = pruneChartHistory(pruned.ukSinglesHistory);
  pruned.ukAlbumsHistory = pruneChartHistory(pruned.ukAlbumsHistory);
  pruned.billboardKoreaHistory = pruneChartHistory(pruned.billboardKoreaHistory);
  pruned.canadianHot100History = pruneChartHistory(pruned.canadianHot100History);
  pruned.canadianAlbumsHistory = pruneChartHistory(pruned.canadianAlbumsHistory);
  pruned.circleDigitalHistory = pruneChartHistory(pruned.circleDigitalHistory);
  pruned.circleAlbumHistory = pruneChartHistory(pruned.circleAlbumHistory);

  // Truncate top-level artist daily gain arrays to prevent unbounded growth
  pruned.dailyStreamGains = (pruned.dailyStreamGains || []).slice(-10);
  pruned.dailyAppleMusicStreamGains = (pruned.dailyAppleMusicStreamGains || []).slice(-10);
  pruned.dailyYoutubeMusicStreamGains = (pruned.dailyYoutubeMusicStreamGains || []).slice(-10);
  pruned.dailyAmazonMusicStreamGains = (pruned.dailyAmazonMusicStreamGains || []).slice(-10);
  pruned.dailySoundCloudStreamGains = (pruned.dailySoundCloudStreamGains || []).slice(-10);
  pruned.snapchatRevenueHistory = (pruned.snapchatRevenueHistory || []).slice(-30);

  // Truncate every song's daily gains to a compact rolling 90-day window (ample for all in-game graphs)
  if (pruned.songs && Array.isArray(pruned.songs)) {
    pruned.songs = pruned.songs.map((song: any) => {
      if (!song) return song;
      return {
        ...song,
        dailyStreamGains: (song.dailyStreamGains || []).slice(-90),
        dailyFilteredStreamGains: (song.dailyFilteredStreamGains || []).slice(-90),
        dailyAppleMusicStreamGains: (song.dailyAppleMusicStreamGains || []).slice(-90),
        dailyAmazonMusicStreamGains: (song.dailyAmazonMusicStreamGains || []).slice(-90),
        dailyYoutubeMusicStreamGains: (song.dailyYoutubeMusicStreamGains || []).slice(-90),
        dailySoundCloudStreamGains: (song.dailySoundCloudStreamGains || []).slice(-90),
        dailyItunesSalesGains: (song.dailyItunesSalesGains || []).slice(-90),
        dailySalesGains: (song.dailySalesGains || []).slice(-90),
        dailyUsaSalesGains: (song.dailyUsaSalesGains || []).slice(-90),
        dailyUkSalesGains: (song.dailyUkSalesGains || []).slice(-90),
        dailyRadioSpins: (song.dailyRadioSpins || []).slice(-90),
        dailyPreSaveGains: (song.dailyPreSaveGains || []).slice(-90)
      };
    });
  }

  // Optimize completed tours in long-running careers to avoid storing hundreds of past individual show sub-documents
  if (pruned.tours && Array.isArray(pruned.tours)) {
    pruned.tours = pruned.tours.map((t: any, idx: number) => {
      // Keep full show arrays for the most recent 2 tours and any active tour
      if (t.status === 'Active' || idx >= pruned.tours.length - 2) {
        return t;
      }
      return {
        ...t,
        shows: [] // Strip historical per-show breakdown to preserve storage while keeping headline stats
      };
    });
  }

  // Truncate notifications and social feeds to recent activity (strip inline base64 videos from Firestore copy)
  if (pruned.notifications && pruned.notifications.length > 40) {
    pruned.notifications = pruned.notifications.slice(-40);
  }
  if (pruned.tweets && Array.isArray(pruned.tweets)) {
    pruned.tweets = pruned.tweets.slice(0, 50).map((tw: any) => {
      if (!tw) return tw;
      const cleanTw = { ...tw };
      if (typeof cleanTw.media === 'string' && (cleanTw.media.startsWith('data:video') || cleanTw.media.length > 60000)) {
        cleanTw.media = undefined;
      }
      if (typeof cleanTw.headerMedia === 'string' && (cleanTw.headerMedia.startsWith('data:video') || cleanTw.headerMedia.length > 60000)) {
        cleanTw.headerMedia = undefined;
      }
      if (cleanTw.quotedTweet && typeof cleanTw.quotedTweet.media === 'string' && (cleanTw.quotedTweet.media.startsWith('data:video') || cleanTw.quotedTweet.media.length > 60000)) {
        cleanTw.quotedTweet = { ...cleanTw.quotedTweet, media: undefined };
      }
      return cleanTw;
    });
  }
  if (pruned.instagramPosts && pruned.instagramPosts.length > 30) {
    pruned.instagramPosts = pruned.instagramPosts.slice(0, 30);
  }

  // Failsafe document size guard against Firestore 1,048,576 byte hard limit
  try {
    let payloadSize = safeMeasureJsonLength(pruned);
    if (payloadSize > 750000 && pruned.songs) {
      // Deep prune emergency pass for mega-discographies
      pruned.songs = pruned.songs.map((song: any) => {
        if (!song || typeof song !== 'object') return song;
        return {
          ...song,
          dailyStreamGains: (song.dailyStreamGains || []).slice(-30),
          dailyFilteredStreamGains: (song.dailyFilteredStreamGains || []).slice(-30),
          dailyAppleMusicStreamGains: (song.dailyAppleMusicStreamGains || []).slice(-30),
          dailyAmazonMusicStreamGains: (song.dailyAmazonMusicStreamGains || []).slice(-30),
          dailyYoutubeMusicStreamGains: (song.dailyYoutubeMusicStreamGains || []).slice(-30),
          dailySoundCloudStreamGains: (song.dailySoundCloudStreamGains || []).slice(-30),
          dailyItunesSalesGains: (song.dailyItunesSalesGains || []).slice(-30),
          dailySalesGains: (song.dailySalesGains || []).slice(-30),
          dailyUsaSalesGains: (song.dailyUsaSalesGains || []).slice(-30),
          dailyUkSalesGains: (song.dailyUkSalesGains || []).slice(-30),
          dailyRadioSpins: (song.dailyRadioSpins || []).slice(-30),
          dailyPreSaveGains: (song.dailyPreSaveGains || []).slice(-30)
        };
      });
      // If payload is still heavy, strip all non-player entries from older weeks to keep size small while retaining 100% of player history
      const stripCompetitors = (arr: any[] | undefined) => {
        if (!arr) return [];
        return arr.map((week: any) => ({
          ...week,
          entries: (week.entries || []).filter((e: any) => e && e.isPlayer === true)
        }));
      };
      pruned.billboardHistory = stripCompetitors(pruned.billboardHistory);
      pruned.billboard200History = stripCompetitors(pruned.billboard200History);
      pruned.billboardAlternativeHistory = stripCompetitors(pruned.billboardAlternativeHistory);
      pruned.billboardAlternative200History = stripCompetitors(pruned.billboardAlternative200History);
      pruned.billboardRapHistory = stripCompetitors(pruned.billboardRapHistory);
      pruned.billboardRap200History = stripCompetitors(pruned.billboardRap200History);
      pruned.billboardCountryHistory = stripCompetitors(pruned.billboardCountryHistory);
      pruned.billboardCountry200History = stripCompetitors(pruned.billboardCountry200History);
      pruned.billboardGlobalHistory = stripCompetitors(pruned.billboardGlobalHistory);
      pruned.billboardGlobalExclUsHistory = stripCompetitors(pruned.billboardGlobalExclUsHistory);
      pruned.ukSinglesHistory = stripCompetitors(pruned.ukSinglesHistory);
      pruned.ukAlbumsHistory = stripCompetitors(pruned.ukAlbumsHistory);
      pruned.billboardKoreaHistory = stripCompetitors(pruned.billboardKoreaHistory);
      pruned.circleDigitalHistory = stripCompetitors(pruned.circleDigitalHistory);
      pruned.circleAlbumHistory = stripCompetitors(pruned.circleAlbumHistory);
      pruned.canadianHot100History = stripCompetitors(pruned.canadianHot100History);
      pruned.canadianAlbumsHistory = stripCompetitors(pruned.canadianAlbumsHistory);
      pruned.tweets = (pruned.tweets || []).slice(0, 40);
      payloadSize = safeMeasureJsonLength(pruned);
    }

    // Strip heavy inline base64 images from Firestore copy only (IndexedDB & exported save files retain 100% of images)
    if (payloadSize > 850000) {
      if (Array.isArray(pruned.youtubeVideos)) {
        pruned.youtubeVideos = pruned.youtubeVideos.map((v: any) => {
          if (!v || typeof v !== 'object') return v;
          if (isLargeDataUri(v.thumbnail, 10000)) {
            return { ...v, thumbnail: null };
          }
          return v;
        });
      }
      if (Array.isArray(pruned.instagramPosts)) {
        pruned.instagramPosts = pruned.instagramPosts.map((p: any) =>
          p && typeof p === 'object' && isLargeDataUri(p.media, 10000) ? { ...p, media: null } : p
        );
      }
      if (Array.isArray(pruned.instagramStories)) {
        pruned.instagramStories = pruned.instagramStories.map((s: any) =>
          s && typeof s === 'object' && isLargeDataUri(s.media, 10000) ? { ...s, media: null } : s
        );
      }
      if (Array.isArray(pruned.merch)) {
        pruned.merch = pruned.merch.map((m: any) =>
          m && typeof m === 'object' && isLargeDataUri(m.image, 10000) ? { ...m, image: null } : m
        );
      }
      if (Array.isArray(pruned.songs)) {
        pruned.songs = pruned.songs.map((song: any) => {
          if (!song || typeof song !== 'object') return song;
          return {
            ...song,
            coverArt: isLargeDataUri(song.coverArt, 30000) ? null : song.coverArt,
            originalCoverArt: isLargeDataUri(song.originalCoverArt, 10000) ? null : song.originalCoverArt,
          };
        });
      }
      if (Array.isArray(pruned.groupMembers)) {
        pruned.groupMembers = pruned.groupMembers.map((m: any) => {
          if (!m || typeof m !== 'object') return m;
          return {
            ...m,
            avatar: isLargeDataUri(m.avatar, 30000) ? null : m.avatar,
            headerPic: isLargeDataUri(m.headerPic, 30000) ? null : m.headerPic,
          };
        });
      }
      payloadSize = safeMeasureJsonLength(pruned);
    }

    if (payloadSize > 850000) {
      if (isLargeDataUri(pruned.storeBanner, 10000)) pruned.storeBanner = null;
      if (isLargeDataUri(pruned.youtubeHeaderPic, 10000)) pruned.youtubeHeaderPic = null;
      if (isLargeDataUri(pruned.youtubeProfilePic, 10000)) pruned.youtubeProfilePic = null;
      if (isLargeDataUri(pruned.headerPic, 20000)) pruned.headerPic = null;
      if (isLargeDataUri(pruned.profilePic, 20000)) pruned.profilePic = null;
      if (Array.isArray(pruned.songs)) {
        pruned.songs = pruned.songs.map((song: any) =>
          song && typeof song === 'object' && isLargeDataUri(song.coverArt, 1000)
            ? { ...song, coverArt: null, originalCoverArt: null }
            : song
        );
      }
      payloadSize = safeMeasureJsonLength(pruned);
    }

    if (payloadSize > 880000) {
      pruned.tweets = (pruned.tweets || []).slice(0, 15);
      pruned.emails = (pruned.emails || []).slice(-25);
      pruned.notifications = [];
    }
  } catch (e) {
    // Non-blocking catch
  }

  return pruned;
}

/**
 * Sync user profile details in Firestore
 */
export async function syncUserProfile(user: FirebaseUser) {
  if (!db) return;
  const userRef = doc(db, 'users', user.uid);
  try {
    await setDoc(userRef, {
      uid: user.uid,
      email: user.email || '',
      displayName: user.displayName || '',
      photoURL: user.photoURL || '',
      createdAt: new Date().toISOString()
    }, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}`);
  }
}

/**
 * Fetch all slots for a given user from Firestore
 */
export async function getUserSlots(userId: string): Promise<SaveSlotData[]> {
  const defaultSlots: SaveSlotData[] = [
    { id: 0, isEmpty: true },
    { id: 1, isEmpty: true },
    { id: 2, isEmpty: true }
  ];

  if (!db || (typeof navigator !== 'undefined' && !navigator.onLine)) {
    return defaultSlots;
  }

  const slotsRef = collection(db, 'users', userId, 'slots');

  try {
    const fetchPromise = getDocs(slotsRef);
    fetchPromise.catch(() => {});
    const timeoutPromise = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error("Firestore slots fetch timeout")), 8000)
    );
    const snapshot = await Promise.race([fetchPromise, timeoutPromise]);
    
    const slots: SaveSlotData[] = [
      { id: 0, isEmpty: true },
      { id: 1, isEmpty: true },
      { id: 2, isEmpty: true }
    ];

    snapshot.forEach(docSnap => {
      const data = docSnap.data();
      const id = parseInt(docSnap.id, 10);
      if (id >= 0 && id < 3) {
        slots[id] = {
          id,
          isEmpty: data.isEmpty ?? (!data.artist),
          artist: data.artist || null,
          lastPlayed: data.lastPlayed || null
        };
      }
    });

    return slots;
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.toLowerCase().includes('permission') || msg.toLowerCase().includes('insufficient')) {
      handleFirestoreError(error, OperationType.LIST, `users/${userId}/slots`);
    }
    console.warn("getUserSlots failed or timed out, returning fallback slots:", error);
    return defaultSlots;
  }
}

// In-flight save tracker & last-saved ref cache to prevent redundant full-profile pruning on large saves
const inFlightSaves = new Map<string, Promise<void>>();
const lastCloudSavedRef = new Map<string, { isEmpty: boolean; artist: any }>();

/**
 * Save a single slot to Firestore cleanly and swiftly without ever crashing on oversized saves
 */
export async function saveUserSlot(userId: string, slotId: number, slotData: SaveSlotData) {
  if (!db || (typeof navigator !== 'undefined' && !navigator.onLine)) {
    return;
  }

  // Never overwrite cloud saves with a stripped local preview stub or transiently failed IDB slot
  if ((slotData as any)?._idbLoadFailed) {
    return;
  }
  if (!slotData.isEmpty && slotData.artist && (slotData.artist as any)._isMinimalFallback) {
    return;
  }

  const saveKey = `${userId}_${slotId}`;
  const isEmpty = Boolean(slotData.isEmpty || !slotData.artist);
  const prev = lastCloudSavedRef.get(saveKey);
  if (prev && prev.isEmpty === isEmpty && prev.artist === (slotData.artist ?? null)) {
    return;
  }

  if (inFlightSaves.has(saveKey)) {
    try {
      await inFlightSaves.get(saveKey);
    } catch {}
  }

  let cleanData: any;
  try {
    const prunedArtist = isEmpty ? null : pruneArtistProfile(slotData.artist);
    const serialized = JSON.stringify({
      id: slotId,
      isEmpty,
      artist: prunedArtist,
      lastPlayed: isEmpty ? null : (slotData.lastPlayed || null)
    });
    if (serialized.length > 980000) {
      // Skip Firestore write if pruned payload still exceeds Firestore's 1MB document cap; full save remains safely in IndexedDB
      console.warn(`Skipping cloud sync for slot ${slotId}: pruned save (${serialized.length} bytes) exceeds 1MB Firestore limit.`);
      return;
    }
    cleanData = JSON.parse(serialized);
  } catch (prepErr) {
    console.warn(`Skipping cloud sync for slot ${slotId} due to serialization error:`, prepErr);
    return;
  }

  const slotRef = doc(db, 'users', userId, 'slots', slotId.toString());

  const savePromise = (async () => {
    try {
      const dbPromise = isEmpty
        ? setDoc(slotRef, cleanData)
        : setDoc(slotRef, cleanData, { merge: true });
      dbPromise.catch(() => {});
      const timeoutPromise = new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error("Save timeout")), 8000)
      );
      await Promise.race([dbPromise, timeoutPromise]);
      lastCloudSavedRef.set(saveKey, { isEmpty, artist: slotData.artist ?? null });
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      if (msg.toLowerCase().includes('permission') || msg.toLowerCase().includes('insufficient')) {
        handleFirestoreError(error, OperationType.WRITE, `users/${userId}/slots/${slotId}`);
      }
      console.warn(`saveUserSlot error on slot ${slotId}:`, error);
    }
  })();

  inFlightSaves.set(saveKey, savePromise);
  try {
    await savePromise;
  } finally {
    if (inFlightSaves.get(saveKey) === savePromise) {
      inFlightSaves.delete(saveKey);
    }
  }
}

/**
 * Sign In with Google popup
 */
export async function signInWithGoogle(): Promise<FirebaseUser> {
  if (!auth || !googleProvider) {
    throw new Error('Firebase authentication is unavailable in this browser.');
  }
  const result = await signInWithPopup(auth, googleProvider);
  await syncUserProfile(result.user);
  return result.user;
}

/**
 * Silent Anonymous sign-in for code-only Challenge Mode (no Google login popup needed)
 */
let pendingAnonSignIn: Promise<FirebaseUser> | null = null;
export async function signInAnonymouslyForChallenge(): Promise<FirebaseUser> {
  if (!auth) {
    throw new Error('Firebase authentication is unavailable in this browser.');
  }
  if (auth.currentUser) {
    return auth.currentUser;
  }
  if (pendingAnonSignIn) {
    return pendingAnonSignIn;
  }
  pendingAnonSignIn = (async () => {
    try {
      const result = await signInAnonymously(auth);
      return result.user;
    } finally {
      pendingAnonSignIn = null;
    }
  })();
  return pendingAnonSignIn;
}

/**
 * Log out
 */
export async function logOut() {
  if (!auth) return;
  await signOut(auth);
}
