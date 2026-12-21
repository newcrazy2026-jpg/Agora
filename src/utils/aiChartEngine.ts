import { Genre } from '../../types';
import { REAL_ARTISTS, COLLAB_REAL_ARTISTS, KOREAN_TOP_ARTISTS, REAL_KOREAN_ARTISTS } from '../../constants';
import { normalizeArtistNameSlug } from './challengeStats';

export interface CatalogSongItem {
  artistName: string;
  title: string;
  genreTag: string;
  popularity: number;
  isKorean?: boolean;
}

export interface CatalogAlbumItem {
  artistName: string;
  title: string;
  genreTag: string;
  popularity: number;
  albumSalesHint: number;
  isKorean?: boolean;
}

export interface RankedChartCandidate<T> {
  item: T;
  score: number;
  isNewReleaseThisWeek: boolean;
  eraWeekIndex: number; // 0-based position in current active run
  maxRunWeeks: number;
  rawRankFraction: number;
}

const ARTIST_ALIAS_MAP: Record<string, string> = {
  'sexxy red': 'Sexyy Red',
  'chxrry22': 'Chxrry',
  'chappel roan': 'Chappell Roan',
};

export function canonicalizeRealArtistName(name: string): string {
  const trimmed = String(name || '').trim();
  const alias = ARTIST_ALIAS_MAP[trimmed.toLowerCase()];
  return alias || trimmed;
}

export function normalizeSlug(value: string): string {
  return String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Compares two artist names ignoring case, diacritics, punctuation, spacing,
 * and known catalog aliases so a player sharing an AI artist's name removes
 * that AI artist only from that player's game.
 */
export function isSameArtistName(a?: string | null, b?: string | null): boolean {
  const canonA = canonicalizeRealArtistName(a || '');
  const canonB = canonicalizeRealArtistName(b || '');
  if (!canonA || !canonB) return false;
  const slugA = normalizeArtistNameSlug(canonA);
  const slugB = normalizeArtistNameSlug(canonB);
  return Boolean(slugA && slugB && slugA === slugB);
}

export function filterOutPlayerAiArtist<T extends { name: string }>(
  artists: T[],
  playerName?: string | null
): T[] {
  if (!playerName || !String(playerName).trim()) return artists;
  return artists.filter((a) => !isSameArtistName(a?.name, playerName));
}

export function filterOutPlayerAiItems<T extends { artistName: string }>(
  items: T[],
  playerName?: string | null
): T[] {
  if (!playerName || !String(playerName).trim()) return items;
  return items.filter((item) => !isSameArtistName(item?.artistName, playerName));
}

export function stableHash(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const collabLookup = new Map<string, { genre: string; popularity: number }>();
COLLAB_REAL_ARTISTS.forEach((c) => {
  const canon = canonicalizeRealArtistName(c.name).toLowerCase();
  if (!collabLookup.has(canon)) {
    collabLookup.set(canon, { genre: c.genre || 'Pop', popularity: c.popularity || 88 });
  }
});

const EXTRA_GENRE_HINTS: Record<string, { genre: string; popularity: number }> = {
  'the weeknd': { genre: 'Pop / R&B', popularity: 98 },
  'sabrina carpenter': { genre: 'Pop', popularity: 96 },
  'chappell roan': { genre: 'Pop / Alternative', popularity: 95 },
  'olivia rodrigo': { genre: 'Pop / Alternative', popularity: 96 },
  'sza': { genre: 'R&B / Pop', popularity: 97 },
  'kendrick lamar': { genre: 'Rap', popularity: 98 },
  'post malone': { genre: 'Country / Pop / Rap', popularity: 96 },
  'dua lipa': { genre: 'Pop', popularity: 95 },
  'benson boone': { genre: 'Pop / Alternative', popularity: 92 },
  'hozier': { genre: 'Alternative / Folk', popularity: 93 },
  'teddy swims': { genre: 'R&B / Pop', popularity: 92 },
  'future': { genre: 'Rap', popularity: 96 },
  'metro boomin': { genre: 'Rap', popularity: 94 },
  'future & metro boomin': { genre: 'Rap', popularity: 95 },
  'noah kahan': { genre: 'Alternative / Folk / Country', popularity: 92 },
  'luke combs': { genre: 'Country', popularity: 95 },
  'chris stapleton': { genre: 'Country', popularity: 93 },
  'shaboozey': { genre: 'Country / Pop', popularity: 91 },
  'jelly roll': { genre: 'Country / Rock', popularity: 92 },
  'lainey wilson': { genre: 'Country', popularity: 90 },
  'linkin park': { genre: 'Alternative / Rock', popularity: 94 },
  'twenty one pilots': { genre: 'Alternative / Rock', popularity: 92 },
  'tame impala': { genre: 'Alternative / Indie', popularity: 92 },
  'arctic monkeys': { genre: 'Alternative / Rock', popularity: 93 },
  'coldplay': { genre: 'Alternative / Pop', popularity: 95 },
  'ed sheeran': { genre: 'Pop', popularity: 96 },
  'bruno mars': { genre: 'Pop / R&B', popularity: 98 },
  'miley cyrus': { genre: 'Pop / Rock', popularity: 94 },
  'kanye west': { genre: 'Rap', popularity: 96 },
  'j. cole': { genre: 'Rap', popularity: 95 },
  '21 savage': { genre: 'Rap', popularity: 94 },
  'lil baby': { genre: 'Rap', popularity: 93 },
  'gunna': { genre: 'Rap', popularity: 93 },
  'central cee': { genre: 'Rap', popularity: 92 },
  'doechii': { genre: 'Rap / R&B', popularity: 92 },
  'glorilla': { genre: 'Rap', popularity: 91 },
  'pinkpantheress': { genre: 'Pop / Alternative', popularity: 92 },
  'charli xcx': { genre: 'Pop / Alternative', popularity: 94 },
  'zara larsson': { genre: 'Pop', popularity: 90 },
  'chris brown': { genre: 'R&B / Pop', popularity: 93 },
};

function getArtistMeta(name: string): { genre: string; popularity: number } {
  const key = canonicalizeRealArtistName(name).toLowerCase();
  return collabLookup.get(key) || EXTRA_GENRE_HINTS[key] || { genre: 'Pop', popularity: 89 };
}

const CANADIAN_CORE_NAMES = new Set([
  'drake', 'the weeknd', 'justin bieber', 'tate mcrae', 'shawn mendes',
  'carly rae jepsen', 'avril lavigne', 'shania twain', 'celine dion',
  'michael bublé', 'partynextdoor', 'daniel caesar', 'tory lanez', 'kaytranada'
]);

const CANADIAN_FAV_NAMES = new Set([
  'morgan wallen', 'zach bryan', 'noah kahan', 'taylor swift', 'sabrina carpenter',
  'billie eilish', 'chappell roan', 'benson boone', 'hozier', 'gracie abrams',
  'olivia rodrigo', 'teddy swims', 'sza', 'post malone', 'kendrick lamar',
  'travis scott', 'dua lipa', 'lady gaga', 'ariana grande', 'charli xcx'
]);

const UK_FAV_NAMES = new Set([
  'dua lipa', 'harry styles', 'adele', 'central cee', 'pinkpantheress',
  'charli xcx', 'zara larsson', 'ed sheeran', 'coldplay', 'stormzy',
  'raye', 'lola young', 'trim', 'fred again..', 'mark ronson', 'olivia dean',
  'dave', 'sam fender', 'little mix', 'elton john'
]);

let cachedAllRealSongs: CatalogSongItem[] | null = null;
let cachedAllRealAlbums: CatalogAlbumItem[] | null = null;
let cachedKoreanSongs: CatalogSongItem[] | null = null;
let cachedKoreanAlbums: CatalogAlbumItem[] | null = null;

export function getDeduplicatedRealSongs(): CatalogSongItem[] {
  if (cachedAllRealSongs) return cachedAllRealSongs;
  const seen = new Set<string>();
  const out: CatalogSongItem[] = [];

  REAL_ARTISTS.forEach((ra) => {
    const artistName = canonicalizeRealArtistName(ra.name);
    const meta = getArtistMeta(artistName);
    (ra.songs || []).forEach((rawTitle) => {
      const title = String(rawTitle || '').trim();
      if (!title) return;
      const key = `${artistName.toLowerCase()}::${title.toLowerCase()}`;
      if (seen.has(key)) return;
      seen.add(key);
      out.push({
        artistName,
        title,
        genreTag: meta.genre,
        popularity: meta.popularity,
      });
    });
  });

  cachedAllRealSongs = out;
  return out;
}

export function getDeduplicatedRealAlbums(): CatalogAlbumItem[] {
  if (cachedAllRealAlbums) return cachedAllRealAlbums;
  const seen = new Set<string>();
  const out: CatalogAlbumItem[] = [];

  REAL_ARTISTS.forEach((ra) => {
    const artistName = canonicalizeRealArtistName(ra.name);
    const meta = getArtistMeta(artistName);
    (ra.albums || []).forEach((rawTitle) => {
      const title = String(rawTitle || '').trim();
      if (!title) return;
      const key = `${artistName.toLowerCase()}::${title.toLowerCase()}`;
      if (seen.has(key)) return;
      seen.add(key);
      out.push({
        artistName,
        title,
        genreTag: meta.genre,
        popularity: meta.popularity,
        albumSalesHint: 500000,
      });
    });
  });

  cachedAllRealAlbums = out;
  return out;
}

export function getDeduplicatedKoreanSongs(): CatalogSongItem[] {
  if (cachedKoreanSongs) return cachedKoreanSongs;
  const seen = new Set<string>();
  const out: CatalogSongItem[] = [];

  KOREAN_TOP_ARTISTS.forEach((ka) => {
    const artistName = String(ka.name || '').trim();
    const title = String(ka.song || '').trim();
    if (!artistName || !title) return;
    const key = `${artistName.toLowerCase()}::${title.toLowerCase()}`;
    if (seen.has(key)) return;
    seen.add(key);
    out.push({
      artistName,
      title,
      genreTag: 'K-Pop',
      popularity: 95,
      isKorean: true,
    });
  });

  REAL_KOREAN_ARTISTS.forEach((ka) => {
    const artistName = String(ka.name || '').trim();
    (ka.songs || []).forEach((rawTitle) => {
      const title = String(rawTitle || '').trim();
      if (!artistName || !title) return;
      const key = `${artistName.toLowerCase()}::${title.toLowerCase()}`;
      if (seen.has(key)) return;
      seen.add(key);
      out.push({
        artistName,
        title,
        genreTag: 'K-Pop',
        popularity: 92,
        isKorean: true,
      });
    });
  });

  cachedKoreanSongs = out;
  return out;
}

export function getDeduplicatedKoreanAlbums(): CatalogAlbumItem[] {
  if (cachedKoreanAlbums) return cachedKoreanAlbums;
  const seen = new Set<string>();
  const out: CatalogAlbumItem[] = [];

  KOREAN_TOP_ARTISTS.forEach((ka) => {
    const artistName = String(ka.name || '').trim();
    const title = String(ka.album || '').trim();
    if (!artistName || !title) return;
    const key = `${artistName.toLowerCase()}::${title.toLowerCase()}`;
    if (seen.has(key)) return;
    seen.add(key);
    out.push({
      artistName,
      title,
      genreTag: 'K-Pop',
      popularity: 95,
      albumSalesHint: ka.albumSales || 900000,
      isKorean: true,
    });
  });

  REAL_KOREAN_ARTISTS.forEach((ka) => {
    const artistName = String(ka.name || '').trim();
    (ka.albums || []).forEach((rawTitle) => {
      const title = String(rawTitle || '').trim();
      if (!artistName || !title) return;
      const key = `${artistName.toLowerCase()}::${title.toLowerCase()}`;
      if (seen.has(key)) return;
      seen.add(key);
      out.push({
        artistName,
        title,
        genreTag: 'K-Pop',
        popularity: 92,
        albumSalesHint: 850000,
        isKorean: true,
      });
    });
  });

  cachedKoreanAlbums = out;
  return out;
}

function matchesGenreHint(genreTag: string, genreFilter?: Genre): number {
  if (!genreFilter) return 0;
  const g = genreTag.toLowerCase();
  if (genreFilter === Genre.RAP) {
    if (g.includes('rap') || g.includes('hip hop') || g.includes('hip-hop') || g.includes('trap') || g.includes('grime')) return 44;
    if (g.includes('r&b')) return 12;
    return -18;
  }
  if (genreFilter === Genre.COUNTRY) {
    if (g.includes('country')) return 48;
    if (g.includes('folk') || g.includes('americana')) return 16;
    return -22;
  }
  if (genreFilter === Genre.ALTERNATIVE) {
    if (g.includes('alternative') || g.includes('indie') || g.includes('rock') || g.includes('folk')) return 44;
    if (g.includes('pop')) return 6;
    return -16;
  }
  return 0;
}

export interface RankCatalogOptions {
  chartKey: string;
  weekNumber: number;
  limit: number;
  genreFilter?: Genre;
  isUk?: boolean;
  isCanada?: boolean;
  isGlobal?: boolean;
  isKorea?: boolean;
  excludedKeys?: Set<string>;
  excludeArtistName?: string;
}

/**
 * Generates deterministically rotating weekly ranked catalog items where:
 * - Every week has natural NEW debuts (songs & albums).
 * - Every item has a capped active run (< 42 weeks max, well below 50 weeks).
 * - Off-chart items rest for several weeks and can come back fresh as NEW.
 * - Zero index-of-array bias (Chris Brown competes fairly with everyone else).
 * - Regional tastes (Canada, UK, Korea, Genre) affect rankings realistically without freezing charts.
 */
export function rankCatalogForWeek<T extends { artistName: string; title: string; genreTag: string; popularity: number; isKorean?: boolean }>(
  pool: T[],
  options: RankCatalogOptions
): RankedChartCandidate<T>[] {
  const { chartKey, weekNumber, limit, genreFilter, isUk, isCanada, isGlobal, isKorea, excludedKeys, excludeArtistName } = options;
  const chartSalt = stableHash(chartKey) % 1009;

  // Give each item a deterministic release cycle so every week features fresh drops & smooth climbers/decliners.
  const scored: RankedChartCandidate<T>[] = [];

  for (let i = 0; i < pool.length; i++) {
    const item = pool[i];
    if (excludeArtistName && isSameArtistName(item.artistName, excludeArtistName)) continue;
    const itemKey = `${item.artistName.toLowerCase()}::${item.title.toLowerCase()}`;
    if (excludedKeys && excludedKeys.has(itemKey)) continue;

    // Combine artist+title hash for core release rhythm + tiny regional phase shift
    const coreHash = stableHash(itemKey);
    const regionShift = (stableHash(`${chartKey}:${item.artistName}`) % 7);

    // Cycle length: 44 to 86 weeks total (active era + hiatus before eligible comeback)
    const cycleLen = 44 + (coreHash % 43);
    // Active run strictly capped between 14 and 38 weeks (NEVER reaches 50!)
    const maxRunWeeks = Math.min(38, 14 + ((coreHash >>> 6) % 25));

    const phase = (coreHash >>> 11) + regionShift;
    const cyclePos = ((weekNumber + phase) % cycleLen + cycleLen) % cycleLen;

    const isInActiveCycle = cyclePos < maxRunWeeks;
    const isNewReleaseThisWeek = cyclePos === 0;

    // Base appeal from artist popularity + per-song hash variance (no array-order bias!)
    const itemStarPower = ((coreHash >>> 16) % 28); // 0..27 intrinsic track appeal
    const popComponent = (item.popularity - 85) * 1.1; // ~0..16

    // Genre & regional preference
    const genreBoost = matchesGenreHint(item.genreTag, genreFilter);
    const artistLower = item.artistName.toLowerCase();
    let regionalBoost = 0;
    if (isCanada) {
      if (CANADIAN_CORE_NAMES.has(artistLower)) regionalBoost += 18;
      else if (CANADIAN_FAV_NAMES.has(artistLower)) regionalBoost += 9;
    } else if (isUk) {
      if (UK_FAV_NAMES.has(artistLower)) regionalBoost += 16;
    } else if (isGlobal) {
      if (artistLower === 'bad bunny' || artistLower === 'taylor swift' || artistLower === 'the weeknd' || artistLower === 'billie eilish' || artistLower === 'bruno mars' || artistLower === 'ariana grande' || artistLower === 'drake' || artistLower === 'rosalía') {
        regionalBoost += 10;
      }
    }
    if (isKorea && item.isKorean) {
      regionalBoost += 65;
    }

    // Weekly organic fluctuation so songs move up/down cleanly every Friday
    const weeklyWave =
      Math.sin((weekNumber * 0.62) + (coreHash % 97) * 0.37 + chartSalt * 0.01) * 13 +
      (((coreHash + weekNumber * 31 + chartSalt) % 17) - 8) * 0.9;

    // Trajectory envelope over the active era
    let lifecycleScore = 0;
    if (isInActiveCycle) {
      const progress = cyclePos / Math.max(1, maxRunWeeks - 1); // 0 -> 1
      if (cyclePos === 0) {
        // Debut week! Strong debut boost, with blockbuster potential for top hits
        const blockbusterRoll = ((coreHash + weekNumber * 13) % 10);
        lifecycleScore = blockbusterRoll < 3 ? 62 : blockbusterRoll < 6 ? 44 : 28;
      } else if (cyclePos <= 3) {
        // Post-debut surge / hold
        lifecycleScore = 44 - cyclePos * 2.5;
      } else {
        // Gradual chart descent so items naturally cycle off before 40 weeks
        lifecycleScore = 38 * Math.pow(1 - progress, 1.35);
      }
    } else {
      // Resting / off-chart deep catalog (very low score, only used as last-resort deep filler)
      lifecycleScore = -45 - (cyclePos - maxRunWeeks) * 0.5;
    }

    const totalScore = popComponent + itemStarPower + genreBoost + regionalBoost + lifecycleScore + weeklyWave;

    scored.push({
      item,
      score: totalScore,
      isNewReleaseThisWeek,
      eraWeekIndex: isInActiveCycle ? cyclePos : 0,
      maxRunWeeks,
      rawRankFraction: 0,
    });
  }

  scored.sort((a, b) => b.score - a.score);

  const count = Math.max(1, Math.min(limit, scored.length));
  return scored.slice(0, count).map((entry, idx) => ({
    ...entry,
    rawRankFraction: Math.max(0, 1 - idx / Math.max(1, count)),
  }));
}
