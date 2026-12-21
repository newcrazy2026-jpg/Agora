import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  runTransaction,
  setDoc,
  where,
} from 'firebase/firestore';
import { db, auth } from './firebaseService';
import { isSupabaseConfigured, supabase } from './supabaseService';
import { ArtistProfile, ChallengePlayerSnapshot, ChallengeServerInfo } from '../../types';
import {
  buildSyncableChallengePlayerSnapshot,
  createPlaceholderPlayerSnapshot,
  getSnapshotFingerprint,
  isValidChallengeCode,
  normalizeArtistNameSlug,
} from '../utils/challengeStats';

export interface ChallengeUserLike {
  uid: string;
  displayName?: string | null;
  photoURL?: string | null;
  isAnonymous?: boolean;
}

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null): never {
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth?.currentUser?.uid,
      email: auth?.currentUser?.email,
      emailVerified: auth?.currentUser?.emailVerified,
      isAnonymous: auth?.currentUser?.isAnonymous,
      tenantId: auth?.currentUser?.tenantId,
      providerInfo:
        auth?.currentUser?.providerData?.map((provider: any) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

function randomFourDigitCode(): string {
  // 1000..9999 inclusive — matches ^[1-9][0-9]{3}$
  return String(1000 + Math.floor(Math.random() * 9000));
}

// Track last successfully synced snapshot fingerprint per server+user to suppress redundant writes
const lastSyncedFingerprint = new Map<string, string>();

// ---------------------------------------------------------------------------
// Supabase Row <-> ChallengePlayerSnapshot mapping
// ---------------------------------------------------------------------------
interface SupabaseChallengePlayerRow {
  server_code: string;
  uid: string;
  artist_name: string;
  artist_name_slug?: string | null;
  genre: string;
  group_type: string;
  avatar_url: string | null;
  net_worth: number;
  total_followers: number;
  total_album_sales: number;
  total_single_sales: number;
  total_spotify_streams: number;
  hot100_entries: number;
  top_hot100_songs: any;
  top_albums: any;
  top_songs: any;
  top_music_video: any;
  career_year: number;
  career_month: number;
  career_day: number;
  updated_at: string;
}

function mapRowToSnapshot(row: SupabaseChallengePlayerRow): ChallengePlayerSnapshot {
  return {
    uid: row.uid,
    serverCode: row.server_code,
    artistName: row.artist_name,
    genre: row.genre || 'Pop',
    groupType: row.group_type || 'Solo',
    avatarUrl: row.avatar_url || null,
    netWorth: Number(row.net_worth) || 0,
    totalFollowers: Number(row.total_followers) || 0,
    totalAlbumSales: Number(row.total_album_sales) || 0,
    totalSingleSales: Number(row.total_single_sales) || 0,
    totalSpotifyStreams: Number(row.total_spotify_streams) || 0,
    hot100Entries: Number(row.hot100_entries) || 0,
    topHot100Songs: Array.isArray(row.top_hot100_songs) ? row.top_hot100_songs : [],
    topAlbums: Array.isArray(row.top_albums) ? row.top_albums : [],
    topSongs: Array.isArray(row.top_songs) ? row.top_songs : [],
    topMusicVideo: row.top_music_video || null,
    careerYear: Number(row.career_year) || 2024,
    careerMonth: Number(row.career_month) || 0,
    careerDay: Number(row.career_day) || 1,
    updatedAt: row.updated_at || new Date().toISOString(),
  };
}

function mapSnapshotToRow(
  snapshot: ChallengePlayerSnapshot,
  includeNameSlug: boolean
): Record<string, any> {
  const row: Record<string, any> = {
    server_code: snapshot.serverCode,
    uid: snapshot.uid,
    artist_name: snapshot.artistName,
    genre: snapshot.genre,
    group_type: snapshot.groupType,
    avatar_url: snapshot.avatarUrl || null,
    net_worth: Math.max(0, Math.round(Number(snapshot.netWorth) || 0)),
    total_followers: Math.max(0, Math.round(Number(snapshot.totalFollowers) || 0)),
    total_album_sales: Math.max(0, Math.round(Number(snapshot.totalAlbumSales) || 0)),
    total_single_sales: Math.max(0, Math.round(Number(snapshot.totalSingleSales) || 0)),
    total_spotify_streams: Math.max(0, Math.round(Number(snapshot.totalSpotifyStreams) || 0)),
    hot100_entries: Math.max(0, Math.round(Number(snapshot.hot100Entries) || 0)),
    top_hot100_songs: Array.isArray(snapshot.topHot100Songs) ? snapshot.topHot100Songs : [],
    top_albums: Array.isArray(snapshot.topAlbums) ? snapshot.topAlbums : [],
    top_songs: Array.isArray(snapshot.topSongs) ? snapshot.topSongs : [],
    top_music_video: snapshot.topMusicVideo || null,
    career_year: Math.min(3000, Math.max(1900, Math.round(Number(snapshot.careerYear) || 2024))),
    career_month: Math.min(11, Math.max(0, Math.round(Number(snapshot.careerMonth) || 0))),
    career_day: Math.min(31, Math.max(1, Math.round(Number(snapshot.careerDay) || 1))),
    updated_at: snapshot.updatedAt || new Date().toISOString(),
  };
  if (includeNameSlug) {
    row.artist_name_slug = normalizeArtistNameSlug(snapshot.artistName) || null;
  }
  return row;
}

/**
 * Creates a brand-new Challenge Mode server with a guaranteed unique unused 4-digit code.
 */
export async function createChallengeServer(
  user: ChallengeUserLike,
  rawServerName?: string
): Promise<ChallengeServerInfo> {
  const serverName = (rawServerName || '').trim().slice(0, 60) || `${user.displayName || 'Artist'}'s Server`;
  const maxAttempts = 20;

  if (isSupabaseConfigured && supabase) {
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      const candidateCode = randomFourDigitCode();
      const { error: serverError } = await supabase.from('challenge_servers').insert({
        code: candidateCode,
        host_uid: user.uid,
        server_name: serverName,
      });

      if (serverError) {
        if (serverError.code === '23505') {
          continue; // Code already taken, retry
        }
        throw new Error(serverError.message || 'Could not create Challenge server.');
      }

      const placeholder = createPlaceholderPlayerSnapshot(
        candidateCode,
        user.uid,
        user.displayName,
        user.photoURL
      );
      const { error: playerError } = await supabase
        .from('challenge_players')
        .upsert(
          { ...mapSnapshotToRow(placeholder, false), artist_name_slug: null },
          { onConflict: 'server_code,uid' }
        );
      if (playerError) {
        throw new Error(playerError.message || 'Server was created, but joining failed.');
      }

      lastSyncedFingerprint.delete(`${candidateCode}_${user.uid}`);
      return {
        code: candidateCode,
        role: 'host',
        serverName,
        joinedAt: new Date().toISOString(),
      };
    }
    throw new Error('Could not generate a unique 4-digit server code. Please try again.');
  }

  if (!db) {
    throw new Error('Online Challenge Mode is unavailable right now. Check your internet connection.');
  }

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const candidateCode = randomFourDigitCode();
    const serverRef = doc(db, 'challengeServers', candidateCode);
    const playerRef = doc(db, 'challengeServers', candidateCode, 'players', user.uid);

    try {
      const created = await runTransaction(db, async (tx) => {
        const existingServer = await tx.get(serverRef);
        if (existingServer.exists()) {
          return false;
        }
        const nowIso = new Date().toISOString();
        tx.set(serverRef, {
          code: candidateCode,
          hostUid: user.uid,
          serverName,
          createdAt: nowIso,
        });
        tx.set(
          playerRef,
          createPlaceholderPlayerSnapshot(candidateCode, user.uid, user.displayName, user.photoURL)
        );
        return true;
      });

      if (created) {
        lastSyncedFingerprint.delete(`${candidateCode}_${user.uid}`);
        return {
          code: candidateCode,
          role: 'host',
          serverName,
          joinedAt: new Date().toISOString(),
        };
      }
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      if (msg.toLowerCase().includes('permission') || msg.toLowerCase().includes('insufficient')) {
        handleFirestoreError(error, OperationType.CREATE, `challengeServers/${candidateCode}`);
      }
      throw error;
    }
  }

  throw new Error('Could not generate a unique 4-digit server code. Please try again.');
}

/**
 * Joins an existing Challenge Mode server by its 4-digit code.
 */
export async function joinChallengeServer(
  user: ChallengeUserLike,
  rawCode: string
): Promise<ChallengeServerInfo> {
  const code = rawCode.trim();
  if (!isValidChallengeCode(code)) {
    throw new Error('Enter a valid 4-digit server code (1000–9999).');
  }

  if (isSupabaseConfigured && supabase) {
    const { data: serverData, error: serverError } = await supabase
      .from('challenge_servers')
      .select('code, server_name, host_uid')
      .eq('code', code)
      .maybeSingle();

    if (serverError) {
      throw new Error(serverError.message || 'Could not check that server code.');
    }
    if (!serverData) {
      throw new Error(`No Challenge server found with code #${code}. Double-check the code and try again.`);
    }

    const { data: existingPlayer } = await supabase
      .from('challenge_players')
      .select('uid')
      .eq('server_code', code)
      .eq('uid', user.uid)
      .maybeSingle();

    if (!existingPlayer) {
      const placeholder = createPlaceholderPlayerSnapshot(
        code,
        user.uid,
        user.displayName,
        user.photoURL
      );
      const { error: joinError } = await supabase
        .from('challenge_players')
        .insert({ ...mapSnapshotToRow(placeholder, false), artist_name_slug: null });
      if (joinError && joinError.code !== '23505') {
        throw new Error(joinError.message || 'Could not join that server.');
      }
    }

    lastSyncedFingerprint.delete(`${code}_${user.uid}`);
    return {
      code,
      role: serverData.host_uid === user.uid ? 'host' : 'member',
      serverName: serverData.server_name || `Server #${code}`,
      joinedAt: new Date().toISOString(),
    };
  }

  if (!db) {
    throw new Error('Online Challenge Mode is unavailable right now. Check your internet connection.');
  }

  const serverRef = doc(db, 'challengeServers', code);
  let serverSnap;
  try {
    serverSnap = await getDoc(serverRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `challengeServers/${code}`);
  }

  if (!serverSnap.exists()) {
    throw new Error(`No Challenge server found with code #${code}. Double-check the code and try again.`);
  }

  const serverData = serverSnap.data() as { serverName?: string; hostUid?: string };
  const playerRef = doc(db, 'challengeServers', code, 'players', user.uid);

  try {
    const existingPlayer = await getDoc(playerRef);
    if (!existingPlayer.exists()) {
      await setDoc(
        playerRef,
        createPlaceholderPlayerSnapshot(code, user.uid, user.displayName, user.photoURL)
      );
    }
    lastSyncedFingerprint.delete(`${code}_${user.uid}`);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `challengeServers/${code}/players/${user.uid}`);
  }

  return {
    code,
    role: serverData.hostUid === user.uid ? 'host' : 'member',
    serverName: serverData.serverName || `Server #${code}`,
    joinedAt: new Date().toISOString(),
  };
}

/**
 * Checks whether a normalized artist name is already claimed by another player in a Challenge server.
 */
export async function isChallengeArtistNameTaken(
  serverCode: string,
  artistName: string,
  excludeUid?: string
): Promise<boolean> {
  if (!isValidChallengeCode(serverCode)) return false;
  const slug = normalizeArtistNameSlug(artistName);
  if (!slug) return false;
  const code = serverCode.trim();

  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('challenge_players')
      .select('uid')
      .eq('server_code', code)
      .eq('artist_name_slug', slug)
      .maybeSingle();
    if (error) {
      throw new Error(error.message || 'Could not check artist name availability.');
    }
    return Boolean(data?.uid && data.uid !== excludeUid);
  }

  if (!db) return false;
  const claimRef = doc(db, 'challengeServers', code, 'claimedNames', slug);
  try {
    const snap = await getDoc(claimRef);
    if (!snap.exists()) return false;
    const data = snap.data() as { uid?: string };
    return Boolean(data?.uid && data.uid !== excludeUid);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `challengeServers/${code}/claimedNames/${slug}`);
  }
}

/**
 * Atomically claims a unique artist name inside a Challenge Mode server.
 * Prevents two players in the same server from sharing the same normalized name.
 */
export async function claimChallengeArtistName(
  serverCode: string,
  userId: string,
  artistName: string,
  previousArtistName?: string
): Promise<void> {
  const code = serverCode.trim();
  if (!isValidChallengeCode(code)) {
    throw new Error('Invalid Challenge server code.');
  }
  if (!userId) {
    throw new Error('Unable to verify your Challenge Mode session. Please try again.');
  }
  const trimmed = artistName.trim().slice(0, 80);
  const slug = normalizeArtistNameSlug(trimmed);
  if (!trimmed || !slug) {
    throw new Error('Please enter a valid artist name.');
  }

  if (isSupabaseConfigured && supabase) {
    const placeholder = createPlaceholderPlayerSnapshot(code, userId, trimmed, null);
    const { error } = await supabase.from('challenge_players').upsert(
      {
        ...mapSnapshotToRow(placeholder, false),
        artist_name: trimmed,
        artist_name_slug: slug,
      },
      { onConflict: 'server_code,uid' }
    );

    if (error) {
      if (error.code === '23505') {
        throw new Error(
          `The artist name "${trimmed}" is already taken in Challenge server #${code}. Please choose another name.`
        );
      }
      throw new Error(error.message || 'Could not claim artist name. Please try again.');
    }
    return;
  }

  if (!db) {
    throw new Error('Online Challenge Mode is unavailable right now. Check your internet connection.');
  }

  const prevSlug = previousArtistName ? normalizeArtistNameSlug(previousArtistName) : '';
  const claimRef = doc(db, 'challengeServers', code, 'claimedNames', slug);
  const prevClaimRef =
    prevSlug && prevSlug !== slug
      ? doc(db, 'challengeServers', code, 'claimedNames', prevSlug)
      : null;

  try {
    await runTransaction(db, async (tx) => {
      const existingClaim = await tx.get(claimRef);
      const prevClaim = prevClaimRef ? await tx.get(prevClaimRef) : null;

      if (existingClaim.exists()) {
        const data = existingClaim.data() as { uid?: string };
        if (data?.uid && data.uid !== userId) {
          throw new Error(
            `The artist name "${trimmed}" is already taken in Challenge server #${code}. Please choose another name.`
          );
        }
      }

      if (prevClaimRef && prevClaim?.exists()) {
        const prevData = prevClaim.data() as { uid?: string };
        if (prevData?.uid === userId) {
          tx.delete(prevClaimRef);
        }
      }

      if (!existingClaim.exists()) {
        tx.set(claimRef, {
          uid: userId,
          serverCode: code,
          artistName: trimmed,
          nameSlug: slug,
          claimedAt: new Date().toISOString(),
        });
      }
    });
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.includes('is already taken in Challenge server')) {
      throw error;
    }
    if (msg.toLowerCase().includes('permission') || msg.toLowerCase().includes('insufficient')) {
      handleFirestoreError(error, OperationType.WRITE, `challengeServers/${code}/claimedNames/${slug}`);
    }
    throw error;
  }
}

/**
 * Automatically pushes compact live stats for a Challenge Mode artist.
 * Skips redundant no-op writes when nothing relevant changed since the last sync.
 */
export async function syncChallengePlayerStats(
  userId: string,
  artist: ArtistProfile,
  options?: { force?: boolean }
): Promise<boolean> {
  if (!userId || !artist?.challengeServer?.code) return false;
  if (typeof navigator !== 'undefined' && !navigator.onLine) return false;

  const code = artist.challengeServer.code.trim();
  if (!isValidChallengeCode(code)) return false;

  const snapshot = await buildSyncableChallengePlayerSnapshot(artist, code, userId);
  const cacheKey = `${code}_${userId}`;
  const fingerprint = getSnapshotFingerprint(snapshot);

  if (!options?.force && lastSyncedFingerprint.get(cacheKey) === fingerprint) {
    return false;
  }

  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase
      .from('challenge_players')
      .upsert(mapSnapshotToRow(snapshot, true), { onConflict: 'server_code,uid' });
    if (error) {
      console.warn('Supabase challenge stats sync skipped:', error.message);
      return false;
    }
    lastSyncedFingerprint.set(cacheKey, fingerprint);
    return true;
  }

  if (!db) return false;
  const playerRef = doc(db, 'challengeServers', code, 'players', userId);
  try {
    await setDoc(playerRef, snapshot);
    lastSyncedFingerprint.set(cacheKey, fingerprint);
    return true;
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.toLowerCase().includes('permission') || msg.toLowerCase().includes('insufficient')) {
      handleFirestoreError(error, OperationType.WRITE, `challengeServers/${code}/players/${userId}`);
    }
    console.warn('Challenge stats sync skipped:', error);
    return false;
  }
}

/**
 * Removes a player's leaderboard entry (and releases their claimed artist name)
 * when they delete their Challenge Mode career slot.
 */
export async function removeChallengePlayer(
  userId: string,
  serverCode: string,
  artistName?: string
): Promise<void> {
  if (!userId || !isValidChallengeCode(serverCode)) return;
  const code = serverCode.trim();

  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase
      .from('challenge_players')
      .delete()
      .eq('server_code', code)
      .eq('uid', userId);
    if (error) {
      console.warn('Failed to remove player from Supabase Challenge server:', error.message);
    }
    lastSyncedFingerprint.delete(`${code}_${userId}`);
    return;
  }

  if (!db) return;
  const playerRef = doc(db, 'challengeServers', code, 'players', userId);
  try {
    await deleteDoc(playerRef);
    lastSyncedFingerprint.delete(`${code}_${userId}`);
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.toLowerCase().includes('permission') || msg.toLowerCase().includes('insufficient')) {
      handleFirestoreError(error, OperationType.DELETE, `challengeServers/${code}/players/${userId}`);
    }
    console.warn('Failed to remove player from Challenge server:', error);
  }

  if (artistName && artistName.trim()) {
    const slug = normalizeArtistNameSlug(artistName);
    if (slug) {
      const claimRef = doc(db, 'challengeServers', code, 'claimedNames', slug);
      try {
        const claimSnap = await getDoc(claimRef);
        if (claimSnap.exists() && (claimSnap.data() as { uid?: string })?.uid === userId) {
          await deleteDoc(claimRef);
        }
      } catch (claimErr) {
        console.warn('Failed to release claimed artist name:', claimErr);
      }
    }
  }
}

/**
 * Subscribes to live leaderboard updates for a Challenge Mode server.
 * Only attach while the Stats screen is mounted, and always clean up on unmount.
 */
export function subscribeToChallengeServer(
  serverCode: string,
  onPlayers: (players: ChallengePlayerSnapshot[]) => void,
  onError?: (err: Error) => void
): () => void {
  if (!isValidChallengeCode(serverCode)) {
    onPlayers([]);
    return () => {};
  }
  const code = serverCode.trim();

  if (isSupabaseConfigured && supabase) {
    let active = true;
    const loadLatest = async () => {
      try {
        const list = await fetchChallengeServerPlayersOnce(code);
        if (active) onPlayers(list);
      } catch (err) {
        if (active && onError && err instanceof Error) onError(err);
      }
    };

    loadLatest();

    const channel = supabase
      .channel(`challenge-server-${code}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'challenge_players',
          filter: `server_code=eq.${code}`,
        },
        () => {
          loadLatest();
        }
      )
      .subscribe();

    return () => {
      active = false;
      supabase?.removeChannel(channel);
    };
  }

  if (!db) {
    onPlayers([]);
    return () => {};
  }

  const path = `challengeServers/${code}/players`;
  const playersQuery = query(
    collection(db, 'challengeServers', code, 'players'),
    where('serverCode', '==', code),
    limit(100)
  );

  return onSnapshot(
    playersQuery,
    (snapshot) => {
      const list: ChallengePlayerSnapshot[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data() as ChallengePlayerSnapshot;
        if (data && data.uid) {
          list.push(data);
        }
      });
      onPlayers(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrappedErr) {
        if (onError && wrappedErr instanceof Error) {
          onError(wrappedErr);
        }
      }
    }
  );
}

/**
 * One-time manual refresh of all players inside a Challenge Mode server.
 */
export async function fetchChallengeServerPlayersOnce(
  serverCode: string
): Promise<ChallengePlayerSnapshot[]> {
  if (!isValidChallengeCode(serverCode)) return [];
  const code = serverCode.trim();

  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('challenge_players')
      .select('*')
      .eq('server_code', code)
      .limit(100);
    if (error) {
      throw new Error(error.message || 'Could not load Challenge server leaderboard.');
    }
    return (data || []).map((row) => mapRowToSnapshot(row as SupabaseChallengePlayerRow));
  }

  if (!db) return [];
  const path = `challengeServers/${code}/players`;
  try {
    const playersQuery = query(
      collection(db, 'challengeServers', code, 'players'),
      where('serverCode', '==', code),
      limit(100)
    );
    const snapshot = await getDocs(playersQuery);
    const list: ChallengePlayerSnapshot[] = [];
    snapshot.forEach((docSnap) => {
      const data = docSnap.data() as ChallengePlayerSnapshot;
      if (data && data.uid) list.push(data);
    });
    return list;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

/**
 * Reads metadata (server name) for a specific Challenge server code.
 */
export async function fetchChallengeServerMeta(
  serverCode: string
): Promise<{ serverName?: string; hostUid?: string } | null> {
  if (!isValidChallengeCode(serverCode)) return null;
  const code = serverCode.trim();

  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('challenge_servers')
      .select('server_name, host_uid')
      .eq('code', code)
      .maybeSingle();
    if (error) {
      throw new Error(error.message || 'Could not load Challenge server details.');
    }
    if (!data) return null;
    return { serverName: data.server_name, hostUid: data.host_uid };
  }

  if (!db) return null;
  try {
    const snap = await getDoc(doc(db, 'challengeServers', code));
    if (!snap.exists()) return null;
    return snap.data() as { serverName?: string; hostUid?: string };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `challengeServers/${code}`);
  }
}
