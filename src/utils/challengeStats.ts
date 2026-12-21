import {
  ArtistProfile,
  ChallengeAlbumStat,
  ChallengeHot100SongStat,
  ChallengePlayerSnapshot,
  ChallengeSongStat,
  ChallengeVideoStat,
  ReleaseType,
} from '../../types';
import { getArtistNamesList, matchPlayerSongEntry } from './chartFilterUtils';

const ALBUM_RELEASE_TYPES = new Set<string>([
  ReleaseType.EP,
  ReleaseType.ALBUM,
  ReleaseType.DELUXE,
  ReleaseType.RE_UP,
  ReleaseType.MIXTAPE,
  ReleaseType.LIVE_ALBUM,
  ReleaseType.COMPILATION,
  ReleaseType.COLLAB_ALBUM,
]);

const MAX_REMOTE_URL_LEN = 500;
const MAX_INLINE_THUMB_LEN = 22000;
const MAX_TOTAL_SNAPSHOT_BYTES = 350000;

export function isValidChallengeCode(code: string): boolean {
  return /^[1-9][0-9]{3}$/.test(code.trim());
}

/**
 * Produces a canonical Firestore-safe ID slug for enforcing unique artist names per Challenge server.
 * Matches firestore.rules isValidId(): ^[a-zA-Z0-9_-]+$, length 1..128.
 */
export function normalizeArtistNameSlug(name: string): string {
  const cleaned = String(name || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
  if (cleaned) return cleaned;
  // Deterministic fallback for non-Latin names (e.g. Korean/Japanese)
  const raw = String(name || '').trim().toLowerCase();
  if (!raw) return '';
  let h1 = 2166136261;
  let h2 = 31325;
  for (let i = 0; i < raw.length; i++) {
    const ch = raw.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 16777619);
    h2 = (h2 * 31 + ch) >>> 0;
  }
  return `name-${(h1 >>> 0).toString(36)}-${(h2 >>> 0).toString(36)}`;
}

/**
 * Strips Challenge Mode server metadata from an artist profile.
 * Used on BOTH export and import so exported files become standalone Solo saves.
 */
export function stripChallengeServer<T extends Partial<ArtistProfile> | null | undefined>(profile: T): T {
  if (!profile || typeof profile !== 'object') return profile;
  if ('challengeServer' in profile) {
    const copy = { ...(profile as Record<string, any>) };
    delete copy.challengeServer;
    return copy as T;
  }
  return profile;
}

function safeNonNeg(val: unknown): number {
  const num = Number(val);
  if (!Number.isFinite(num) || num < 0) return 0;
  return Math.round(num);
}

function safeString(val: unknown, maxLen: number, fallback = ''): string {
  const str = typeof val === 'string' ? val.trim() : fallback;
  return (str || fallback).slice(0, maxLen);
}

function isAllowedRemoteUrl(val: unknown): boolean {
  if (typeof val !== 'string') return false;
  const trimmed = val.trim();
  return (
    trimmed.length > 0 &&
    trimmed.length <= MAX_REMOTE_URL_LEN &&
    (trimmed.startsWith('https://') || trimmed.startsWith('http://'))
  );
}

function isAllowedInlineImage(val: unknown): boolean {
  if (typeof val !== 'string') return false;
  const trimmed = val.trim();
  return (
    trimmed.length > 0 &&
    trimmed.length <= MAX_INLINE_THUMB_LEN &&
    /^data:image\/(jpeg|jpg|png|webp);base64,/.test(trimmed)
  );
}

function getSafeSyncImageUrl(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  if (isAllowedRemoteUrl(raw) || isAllowedInlineImage(raw)) return raw.trim();
  return null;
}

function getDisplayImageUrl(raw: unknown, allowRawDataUri: boolean): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('https://') || trimmed.startsWith('http://')) return trimmed;
  if (allowRawDataUri && trimmed.startsWith('data:image/')) return trimmed;
  if (isAllowedInlineImage(trimmed)) return trimmed;
  return null;
}

// Cache compressed thumbnails in memory so we only encode each unique image once
const thumbCache = new Map<string, string | null>();

function makeImageCacheKey(raw: string, kind: 'square' | 'wide'): string {
  const len = raw.length;
  const head = raw.slice(0, 64);
  const tail = raw.slice(-48);
  return `${kind}:${len}:${head}:${tail}`;
}

async function compressDataUriToThumbnail(
  rawUrl: string | null | undefined,
  kind: 'square' | 'wide'
): Promise<string | null> {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  if (isAllowedRemoteUrl(trimmed)) return trimmed;
  if (isAllowedInlineImage(trimmed)) return trimmed;
  if (!trimmed.startsWith('data:image/')) return null;

  if (typeof document === 'undefined' || typeof Image === 'undefined') {
    return null;
  }

  const key = makeImageCacheKey(trimmed, kind);
  if (thumbCache.has(key)) {
    return thumbCache.get(key) ?? null;
  }

  const result = await new Promise<string | null>((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const targetW = kind === 'wide' ? 208 : 128;
        const targetH = kind === 'wide' ? 117 : 128;
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }

        // Center-crop ("object-cover") so covers, avatars, and 16:9 thumbnails stay crisp
        const srcW = img.naturalWidth || img.width || targetW;
        const srcH = img.naturalHeight || img.height || targetH;
        const srcAspect = srcW / Math.max(1, srcH);
        const dstAspect = targetW / targetH;
        let sx = 0;
        let sy = 0;
        let sw = srcW;
        let sh = srcH;
        if (srcAspect > dstAspect) {
          sw = srcH * dstAspect;
          sx = (srcW - sw) / 2;
        } else {
          sh = srcW / dstAspect;
          sy = (srcH - sh) / 2;
        }

        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, targetW, targetH);

        // Try progressively lower quality until strictly under Firestore rule cap
        const qualities = [0.68, 0.54, 0.42];
        for (const q of qualities) {
          const out = canvas.toDataURL('image/jpeg', q);
          if (out.length <= MAX_INLINE_THUMB_LEN) {
            resolve(out);
            return;
          }
        }
        resolve(null);
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = trimmed;
  });

  if (thumbCache.size > 150) {
    thumbCache.clear();
  }
  thumbCache.set(key, result);
  return result;
}

/**
 * Computes Billboard Hot 100 entries count and longest-charting Hot 100 songs
 * using the exact same matching rules as ChartHistoryApp.tsx.
 */
function computeHot100Stats(artist: ArtistProfile, allowRawDataUri: boolean): {
  hot100Entries: number;
  topHot100Songs: ChallengeHot100SongStat[];
} {
  const songs = Array.isArray(artist.songs) ? artist.songs : [];
  const releasedSongs = songs.filter((s) => s && s.status === 'Released');
  const artistNamesList = getArtistNamesList(artist);
  const history = Array.isArray(artist.billboardHistory) ? artist.billboardHistory : [];

  const songMap = new Map<
    string,
    { title: string; peak: number; weekDates: Set<string>; maxRecordedWeeks: number; coverRaw: string | null }
  >();

  for (const chart of history) {
    if (!chart || !Array.isArray(chart.entries)) continue;
    const weekDate = String(chart.weekDate || '');
    for (const entry of chart.entries) {
      if (!entry) continue;
      const matched = matchPlayerSongEntry(entry, releasedSongs, artistNamesList);
      if (!matched) continue;
      const key = matched.id;
      const rank = Math.max(1, Math.min(100, Number(entry.rank) || 100));
      const reportedWeeks = safeNonNeg(entry.weeksOnChart);
      const coverRaw = matched.coverArt || matched.originalCoverArt || entry.coverArt || artist.profilePic || null;
      const existing = songMap.get(key);
      if (!existing) {
        const weekDates = new Set<string>();
        if (weekDate) weekDates.add(weekDate);
        songMap.set(key, {
          title: safeString(matched.title, 100, 'Untitled Song'),
          peak: rank,
          weekDates,
          maxRecordedWeeks: Math.max(1, reportedWeeks),
          coverRaw,
        });
      } else {
        if (weekDate) existing.weekDates.add(weekDate);
        if (reportedWeeks > existing.maxRecordedWeeks) existing.maxRecordedWeeks = reportedWeeks;
        if (rank < existing.peak) existing.peak = rank;
        if (!existing.coverRaw && coverRaw) existing.coverRaw = coverRaw;
      }
    }
  }

  // Fallback for songs whose peakHot100Rank exists in tweets even if missing from pruned history
  for (const t of Array.isArray(artist.tweets) ? artist.tweets : []) {
    if (!t || !t.content) continue;
    const isHot100Tweet =
      (t.authorHandle === 'chartdata' || (t.id && t.id.startsWith('cd-hot100'))) &&
      (t.content.toLowerCase().includes('#hot100') || t.content.toLowerCase().includes('hot 100'));
    if (!isHot100Tweet) continue;
    const match = t.content.match(/["“]([^"”]+)["”]/);
    if (!match) continue;
    const songTitle = match[1].trim().toLowerCase();
    const matched = releasedSongs.find((s) => s.title.toLowerCase().trim() === songTitle);
    if (matched && !songMap.has(matched.id)) {
      const peakMatch = t.content.match(/#(\d{1,3})/);
      const parsedPeak = peakMatch ? Math.max(1, Math.min(100, parseInt(peakMatch[1], 10))) : 100;
      const weekDates = new Set<string>();
      songMap.set(matched.id, {
        title: safeString(matched.title, 100, 'Untitled Song'),
        peak: parsedPeak,
        weekDates,
        maxRecordedWeeks: 1,
        coverRaw: matched.coverArt || matched.originalCoverArt || artist.profilePic || null,
      });
    }
  }

  const topHot100Songs: ChallengeHot100SongStat[] = Array.from(songMap.values())
    .map((item) => ({
      title: item.title,
      weeks: Math.max(1, item.weekDates.size, item.maxRecordedWeeks),
      peak: item.peak,
      coverUrl: getDisplayImageUrl(item.coverRaw, allowRawDataUri),
    }))
    .sort((a, b) => (b.weeks !== a.weeks ? b.weeks - a.weeks : a.peak - b.peak))
    .slice(0, 3);

  return {
    hot100Entries: songMap.size,
    topHot100Songs,
  };
}

/**
 * Computes a Challenge Mode leaderboard snapshot from an ArtistProfile.
 * Pass { includeFullLocalArtwork: true } when displaying the local player's own stats for full-resolution covers.
 */
export function computeChallengePlayerSnapshot(
  artist: ArtistProfile,
  serverCode: string,
  uid: string,
  options?: { includeFullLocalArtwork?: boolean }
): ChallengePlayerSnapshot {
  const allowRawDataUri = Boolean(options?.includeFullLocalArtwork);
  const stats = artist.stats || ({} as ArtistProfile['stats']);
  const songs = Array.isArray(artist.songs) ? artist.songs : [];
  const releasedSongs = songs.filter((s) => s && s.status === 'Released');

  const netWorth = safeNonNeg(stats.money);

  const totalFollowers = safeNonNeg(
    (stats.followers || 0) +
      (stats.instagramFollowers || 0) +
      (stats.tiktokFollowers || 0) +
      (stats.twitterFollowers || 0) +
      (stats.youtubeSubscribers || 0) +
      (stats.soundCloudFollowers || 0)
  );

  const totalSingleSales = safeNonNeg(
    releasedSongs
      .filter((s) => s.releaseType === ReleaseType.SINGLE || s.wasSingle)
      .reduce((acc, s) => acc + (Number(s.sales) || 0) + (Number(s.itunesSales) || 0), 0)
  );

  const totalAlbumSales = safeNonNeg(
    releasedSongs
      .filter((s) => ALBUM_RELEASE_TYPES.has(String(s.releaseType)))
      .reduce((acc, s) => acc + (Number(s.sales) || 0) + (Number(s.itunesSales) || 0), 0)
  );

  const totalSpotifyStreams = safeNonNeg(
    releasedSongs.reduce((acc, s) => acc + (Number(s.streams) || 0), 0)
  );

  // Top 5 Albums / EPs / Mixtapes by total Spotify streams (with album cover art)
  const albumMap = new Map<string, { title: string; streams: number; releaseType: string; coverRaw: string | null }>();
  for (const s of releasedSongs) {
    if (!ALBUM_RELEASE_TYPES.has(String(s.releaseType))) continue;
    const rawTitle = (s.projectTitle || s.title || '').trim();
    if (!rawTitle) continue;
    const key = rawTitle.toLowerCase();
    const existing = albumMap.get(key);
    const streamVal = safeNonNeg(s.streams);
    const coverCandidate = s.coverArt || s.originalCoverArt || artist.profilePic || null;
    if (existing) {
      existing.streams += streamVal;
      if (!existing.coverRaw && coverCandidate) existing.coverRaw = coverCandidate;
    } else {
      albumMap.set(key, {
        title: safeString(rawTitle, 100, 'Untitled Album'),
        streams: streamVal,
        releaseType: safeString(String(s.releaseType || 'Album'), 30, 'Album'),
        coverRaw: coverCandidate,
      });
    }
  }
  const topAlbums: ChallengeAlbumStat[] = Array.from(albumMap.values())
    .sort((a, b) => b.streams - a.streams)
    .slice(0, 5)
    .map((a) => ({
      title: a.title,
      streams: a.streams,
      releaseType: a.releaseType,
      coverUrl: getDisplayImageUrl(a.coverRaw, allowRawDataUri),
    }));

  // Top 5 Songs by Spotify streams (with song cover art)
  const topSongs: ChallengeSongStat[] = releasedSongs
    .map((s) => ({
      title: safeString(s.title, 100, 'Untitled Song'),
      streams: safeNonNeg(s.streams),
      coverUrl: getDisplayImageUrl(s.coverArt || s.originalCoverArt || artist.profilePic || null, allowRawDataUri),
    }))
    .sort((a, b) => b.streams - a.streams)
    .slice(0, 5);

  // Highest-viewed Official Music Video (with video thumbnail, fallback to matching song cover art)
  const videos = Array.isArray(artist.youtubeVideos) ? artist.youtubeVideos.filter(Boolean) : [];
  const officialMvs = videos.filter((v) => v.type === 'Official Music Video');
  const videoPool = officialMvs.length > 0 ? officialMvs : videos;
  let topMusicVideo: ChallengeVideoStat | null = null;
  if (videoPool.length > 0) {
    const best = videoPool.reduce((prev, curr) =>
      (Number(curr.views) || 0) > (Number(prev.views) || 0) ? curr : prev
    );
    if (best && safeNonNeg(best.views) > 0) {
      const matchedSong = best.songId ? songs.find((s) => s.id === best.songId) : undefined;
      const thumbRaw =
        best.thumbnail ||
        matchedSong?.coverArt ||
        matchedSong?.originalCoverArt ||
        artist.profilePic ||
        null;
      topMusicVideo = {
        title: safeString(best.title, 140, 'Untitled Video'),
        views: safeNonNeg(best.views),
        videoType: safeString(best.type, 60, 'Official Music Video'),
        thumbnailUrl: getDisplayImageUrl(thumbRaw, allowRawDataUri),
      };
    }
  }

  // Hot 100 stats (entries + top 3 longest charting songs)
  const { hot100Entries, topHot100Songs } = computeHot100Stats(artist, allowRawDataUri);

  const rawYear = Math.round(Number(artist.currentYear) || 2024);
  const rawMonth = Math.round(Number(artist.currentMonth) || 0);
  const rawDay = Math.round(Number(artist.currentDay) || 1);

  return {
    uid: safeString(uid, 128, ''),
    serverCode: serverCode.trim(),
    artistName: safeString(artist.name, 80, 'New Artist'),
    genre: safeString(String(artist.mainGenre || 'Pop'), 40, 'Pop'),
    groupType: safeString(String(artist.groupType || 'Solo'), 30, 'Solo'),
    avatarUrl: getDisplayImageUrl(artist.profilePic, allowRawDataUri),
    netWorth,
    totalFollowers,
    totalAlbumSales,
    totalSingleSales,
    totalSpotifyStreams,
    hot100Entries,
    topHot100Songs,
    topAlbums,
    topSongs,
    topMusicVideo,
    careerYear: Math.min(3000, Math.max(1900, rawYear)),
    careerMonth: Math.min(11, Math.max(0, rawMonth)),
    careerDay: Math.min(31, Math.max(1, rawDay)),
    updatedAt: new Date().toISOString(),
  };
}

/**
 * Builds a Firestore-safe ChallengePlayerSnapshot with compact compressed thumbnails
 * so real cover art, profile pics, and MV thumbnails show up for everyone in the server.
 */
export async function buildSyncableChallengePlayerSnapshot(
  artist: ArtistProfile,
  serverCode: string,
  uid: string
): Promise<ChallengePlayerSnapshot> {
  const full = computeChallengePlayerSnapshot(artist, serverCode, uid, {
    includeFullLocalArtwork: true,
  });

  const [avatarUrl, topAlbums, topSongs, topHot100Songs, topMusicVideo] = await Promise.all([
    compressDataUriToThumbnail(full.avatarUrl, 'square'),
    Promise.all(
      full.topAlbums.map(async (alb) => ({
        title: alb.title,
        streams: alb.streams,
        releaseType: alb.releaseType,
        coverUrl: await compressDataUriToThumbnail(alb.coverUrl, 'square'),
      }))
    ),
    Promise.all(
      full.topSongs.map(async (s) => ({
        title: s.title,
        streams: s.streams,
        coverUrl: await compressDataUriToThumbnail(s.coverUrl, 'square'),
      }))
    ),
    Promise.all(
      (full.topHot100Songs || []).map(async (s) => ({
        title: s.title,
        weeks: s.weeks,
        peak: s.peak,
        coverUrl: await compressDataUriToThumbnail(s.coverUrl, 'square'),
      }))
    ),
    full.topMusicVideo
      ? (async () => ({
          title: full.topMusicVideo!.title,
          views: full.topMusicVideo!.views,
          videoType: full.topMusicVideo!.videoType,
          thumbnailUrl: await compressDataUriToThumbnail(full.topMusicVideo!.thumbnailUrl, 'wide'),
        }))()
      : Promise.resolve(null),
  ]);

  const snapshot: ChallengePlayerSnapshot = {
    ...full,
    avatarUrl: getSafeSyncImageUrl(avatarUrl),
    topAlbums: topAlbums.map((a) => ({ ...a, coverUrl: getSafeSyncImageUrl(a.coverUrl) })),
    topSongs: topSongs.map((s) => ({ ...s, coverUrl: getSafeSyncImageUrl(s.coverUrl) })),
    topHot100Songs: topHot100Songs.map((s) => ({ ...s, coverUrl: getSafeSyncImageUrl(s.coverUrl) })),
    topMusicVideo: topMusicVideo
      ? { ...topMusicVideo, thumbnailUrl: getSafeSyncImageUrl(topMusicVideo.thumbnailUrl) }
      : null,
  };

  // Extra safety guard against document bloat
  try {
    if (JSON.stringify(snapshot).length > MAX_TOTAL_SNAPSHOT_BYTES) {
      snapshot.topSongs = snapshot.topSongs.map((s) => ({ ...s, coverUrl: isAllowedRemoteUrl(s.coverUrl) ? s.coverUrl : null }));
      snapshot.topAlbums = snapshot.topAlbums.map((a) => ({ ...a, coverUrl: isAllowedRemoteUrl(a.coverUrl) ? a.coverUrl : null }));
    }
  } catch {}

  return snapshot;
}

/**
 * Deterministic fingerprint excluding updatedAt so we skip redundant no-op Firestore writes.
 */
export function getSnapshotFingerprint(snapshot: ChallengePlayerSnapshot): string {
  const { updatedAt: _ignored, ...comparable } = snapshot;
  return JSON.stringify(comparable);
}

export function createPlaceholderPlayerSnapshot(
  serverCode: string,
  uid: string,
  displayName?: string | null,
  photoURL?: string | null
): ChallengePlayerSnapshot {
  const safeAvatar = getSafeSyncImageUrl(photoURL);
  return {
    uid: safeString(uid, 128, ''),
    serverCode: serverCode.trim(),
    artistName: safeString(displayName, 80, 'New Artist'),
    genre: 'Pop',
    groupType: 'Solo',
    avatarUrl: safeAvatar,
    netWorth: 0,
    totalFollowers: 0,
    totalAlbumSales: 0,
    totalSingleSales: 0,
    totalSpotifyStreams: 0,
    hot100Entries: 0,
    topHot100Songs: [],
    topAlbums: [],
    topSongs: [],
    topMusicVideo: null,
    careerYear: 2024,
    careerMonth: 0,
    careerDay: 1,
    updatedAt: new Date().toISOString(),
  };
}
