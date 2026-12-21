import { ArtistProfile, Song, Genre } from '../../types';
import { APPLE_MUSIC_TWEET_LOGO, getAIChartCoverArt } from '../../constants';
import {
  getDeduplicatedRealSongs,
  getDeduplicatedRealAlbums,
  getDeduplicatedKoreanSongs,
  getDeduplicatedKoreanAlbums,
  rankCatalogForWeek,
  normalizeSlug,
} from './aiChartEngine';

export const APPLE_MUSIC_REGIONS = ['Global', 'USA', 'UK', 'Canada'] as const;
export type AppleMusicRegion = (typeof APPLE_MUSIC_REGIONS)[number];

export const APPLE_MUSIC_GENRES = [
  'All',
  'Pop',
  'Hip-Hop/Rap',
  'R&B/Soul',
  'Country',
  'Alternative',
  'Rock',
  'K-Pop',
] as const;
export type AppleMusicGenreFilter = (typeof APPLE_MUSIC_GENRES)[number];

// Retained empty export so legacy references/imports never break
export interface AppleMusicCity {
  id: string;
  name: string;
  country: string;
  countryCode: string;
  flag: string;
  headline: string;
  primaryGenres: { genre: Genre | string; boost: number }[];
  radioStationId?: string;
  radioStationName?: string;
}
export const APPLE_MUSIC_CITIES: AppleMusicCity[] = [];

export interface AppleMusicChartEntry {
  rank: number;
  lastRank: number | null;
  title: string;
  artistName: string;
  streams: number; // Internal ranking score only — NEVER displayed in Apple Music UI
  coverArt: string | null;
  isPlayer: boolean;
  peak: number;
  id: string;
  genre?: string;
  type: 'song' | 'album';
  releaseDateStr?: string;
  audioBadge?: 'Lossless' | 'Dolby Atmos';
}

function matchesAppleMusicGenre(rawGenre: string | undefined, target: AppleMusicGenreFilter | string): boolean {
  if (!target || target === 'All') return true;
  const g = String(rawGenre || '').toLowerCase();
  const t = String(target).toLowerCase();

  if (t === 'pop') return g.includes('pop') && !g.includes('k-pop') && !g.includes('kpop');
  if (t === 'hip-hop/rap' || t === 'rap') {
    return g.includes('rap') || g.includes('hip-hop') || g.includes('hip hop') || g.includes('trap') || g.includes('grime') || g.includes('drill');
  }
  if (t === 'r&b/soul' || t === 'r&b' || t === 'rb') {
    return g.includes('r&b') || g.includes('rb') || g.includes('soul');
  }
  if (t === 'country') {
    return g.includes('country') || g.includes('americana');
  }
  if (t === 'alternative') {
    return g.includes('alternative') || g.includes('indie') || g.includes('folk') || g.includes('alt');
  }
  if (t === 'rock') {
    return g.includes('rock') || g.includes('metal') || g.includes('punk');
  }
  if (t === 'k-pop' || t === 'kpop') {
    return g.includes('k-pop') || g.includes('kpop');
  }
  return g.includes(t);
}

function normalizeDisplayGenre(rawTag: string, fallbackGenre?: AppleMusicGenreFilter): string {
  if (fallbackGenre && fallbackGenre !== 'All') return fallbackGenre;
  const low = rawTag.toLowerCase();
  if (low.includes('k-pop') || low.includes('kpop')) return 'K-Pop';
  if (low.includes('rap') || low.includes('hip') || low.includes('trap') || low.includes('grime')) return 'Hip-Hop/Rap';
  if (low.includes('r&b') || low.includes('soul')) return 'R&B/Soul';
  if (low.includes('country') || low.includes('americana')) return 'Country';
  if (low.includes('alternative') || low.includes('indie')) return 'Alternative';
  if (low.includes('rock') || low.includes('punk') || low.includes('metal')) return 'Rock';
  if (low.includes('afrobeats')) return 'Afrobeats';
  return 'Pop';
}

export function getAppleMusicGenreMultiplier(genre: Genre | string, region = 'Global'): number {
  const g = String(genre).toLowerCase();
  const isUs = region === 'USA' || region === 'US';
  const isUk = region === 'UK';
  const isCa = region === 'Canada';
  if (g.includes('rap') || g.includes('hip-hop') || g.includes('hip hop')) return isUs ? 1.52 : 1.38;
  if (g.includes('r&b') || g.includes('rb') || g.includes('soul')) return isUs ? 1.44 : 1.28;
  if (g.includes('country')) return isUs ? 1.68 : isCa ? 1.35 : 0.85;
  if (g.includes('pop')) return isUk ? 1.40 : 1.32;
  if (g.includes('alternative') || g.includes('indie')) return isUk ? 1.26 : 1.15;
  if (g.includes('rock')) return isUk ? 1.28 : 1.18;
  if (g.includes('k-pop') || g.includes('kpop')) return 1.12;
  return 1.0;
}

export interface AppleMusicChartParams {
  artist: ArtistProfile;
  chartType: 'songs' | 'albums' | 'city' | 'genre';
  region?: AppleMusicRegion | string; // 'Global', 'USA', 'UK', 'Canada'
  cityId?: string;
  genre?: AppleMusicGenreFilter | 'Rap' | 'Pop' | 'Country' | 'R&B' | string;
  seedDay?: number;
}

export function generateAppleMusicChartData(params: AppleMusicChartParams): AppleMusicChartEntry[] {
  const { artist, chartType, region = 'Global', genre = 'All', seedDay } = params;
  const effectiveType: 'songs' | 'albums' = chartType === 'albums' ? 'albums' : 'songs';
  const activeGenre: AppleMusicGenreFilter = (
    genre === 'Rap' ? 'Hip-Hop/Rap'
    : genre === 'R&B' ? 'R&B/Soul'
    : (APPLE_MUSIC_GENRES.includes(genre as AppleMusicGenreFilter) ? (genre as AppleMusicGenreFilter) : 'All')
  );
  const effectiveRegion: AppleMusicRegion =
    region === 'USA' || region === 'UK' || region === 'Canada' ? region : 'Global';

  const currentTotalDays = seedDay !== undefined
    ? seedDay
    : ((artist.currentYear * 365) + (artist.currentMonth * 30) + artist.currentDay);

  const entries: AppleMusicChartEntry[] = [];

  // Internal scoring bounds (used ONLY for realistic ordering, never displayed to the user)
  let maxScore = 4_500_000;
  let minScore = 180_000;
  if (effectiveRegion === 'USA') {
    maxScore = 2_800_000;
    minScore = 120_000;
  } else if (effectiveRegion === 'UK') {
    maxScore = 750_000;
    minScore = 45_000;
  } else if (effectiveRegion === 'Canada') {
    maxScore = 550_000;
    minScore = 35_000;
  }

  // 1. Player entries
  if (effectiveType === 'albums') {
    const albumMap = new Map<string, { title: string; cover: string | null; songs: Song[]; score: number }>();
    (artist.songs || [])
      .filter(s => s.status === 'Released' && s.projectTitle)
      .forEach(s => {
        const pTitle = s.projectTitle!;
        if (!albumMap.has(pTitle)) {
          albumMap.set(pTitle, {
            title: pTitle,
            cover: s.coverArt || s.originalCoverArt || artist.profilePic,
            songs: [],
            score: 0,
          });
        }
        const data = albumMap.get(pTitle)!;
        data.songs.push(s);
        const appleGains = s.dailyAppleMusicStreamGains || [];
        const latestAmGain =
          appleGains.length > 0
            ? appleGains[appleGains.length - 1]
            : Math.floor((s.dailyStreamGains?.[s.dailyStreamGains.length - 1] || 1000) * 0.55);
        data.score += latestAmGain;
      });

    albumMap.forEach((albumData, title) => {
      const leadSong = albumData.songs[0];
      const leadGenre = String(leadSong?.genre || 'Pop');
      if (activeGenre !== 'All' && !matchesAppleMusicGenre(leadGenre, activeGenre)) {
        return;
      }

      let score = albumData.score;
      if (effectiveRegion === 'USA') score = Math.floor(score * 0.65 * getAppleMusicGenreMultiplier(leadGenre, 'USA'));
      else if (effectiveRegion === 'UK') score = Math.floor(score * 0.15 * getAppleMusicGenreMultiplier(leadGenre, 'UK'));
      else if (effectiveRegion === 'Canada') score = Math.floor(score * 0.12 * getAppleMusicGenreMultiplier(leadGenre, 'Canada'));
      else score = Math.floor(score * getAppleMusicGenreMultiplier(leadGenre, 'Global'));

      entries.push({
        rank: 0,
        lastRank: null,
        title,
        artistName: artist.name,
        streams: Math.max(1, score),
        coverArt: albumData.cover,
        isPlayer: true,
        peak: 1,
        id: `player-am-album-${title}`,
        type: 'album',
        genre: normalizeDisplayGenre(leadGenre),
        audioBadge: 'Dolby Atmos',
      });
    });
  } else {
    (artist.songs || [])
      .filter(s => s.status === 'Released')
      .forEach(s => {
        if (activeGenre !== 'All' && !matchesAppleMusicGenre(String(s.genre), activeGenre)) {
          return;
        }

        const appleGains = s.dailyAppleMusicStreamGains || [];
        const baseAmGain =
          appleGains.length > 0
            ? appleGains[appleGains.length - 1]
            : Math.floor((s.dailyStreamGains?.[s.dailyStreamGains.length - 1] || (s.streams / 30)) * 0.55);

        let finalScore = baseAmGain;
        if (effectiveRegion === 'USA') {
          finalScore = Math.floor(baseAmGain * 0.62 * getAppleMusicGenreMultiplier(s.genre, 'USA'));
        } else if (effectiveRegion === 'UK') {
          finalScore = Math.floor(baseAmGain * 0.15 * getAppleMusicGenreMultiplier(s.genre, 'UK'));
        } else if (effectiveRegion === 'Canada') {
          finalScore = Math.floor(baseAmGain * 0.12 * getAppleMusicGenreMultiplier(s.genre, 'Canada'));
        } else {
          finalScore = Math.floor(baseAmGain * getAppleMusicGenreMultiplier(s.genre, 'Global'));
        }

        const prevRank = s.peakGlobalAppleMusicRank || null;

        entries.push({
          rank: 0,
          lastRank: prevRank ? Math.min(100, prevRank + (Math.floor(currentTotalDays % 4) - 2)) : null,
          title: s.title,
          artistName: s.artistName || artist.name,
          streams: Math.max(1, finalScore),
          coverArt: s.coverArt || s.originalCoverArt || artist.profilePic,
          isPlayer: true,
          peak: prevRank || 1,
          id: `player-am-song-${s.id}`,
          type: 'song',
          genre: normalizeDisplayGenre(String(s.genre)),
          audioBadge: 'Lossless',
        });
      });
  }

  // 2. Real-world competitor catalog entries filtered strictly by chart type & genre
  const weekNumber = Math.floor(currentTotalDays / 7);
  const prevWeekNumber = Math.floor(Math.max(0, currentTotalDays - 1) / 7);
  const amChartKey = `am-${effectiveType}-${effectiveRegion.toLowerCase()}-${activeGenre.toLowerCase().replace(/[^a-z0-9]/g, '')}`;

  const rawPool =
    activeGenre === 'K-Pop'
      ? (effectiveType === 'albums' ? getDeduplicatedKoreanAlbums() : getDeduplicatedKoreanSongs())
      : (effectiveType === 'albums' ? getDeduplicatedRealAlbums() : getDeduplicatedRealSongs());

  const genreMatchedPool =
    activeGenre === 'All' || activeGenre === 'K-Pop'
      ? rawPool
      : rawPool.filter(item => matchesAppleMusicGenre(item.genreTag, activeGenre));

  // If a narrow genre has fewer entries in the pool, fall back safely only within related tags so the chart stays realistic
  const amPool = genreMatchedPool.length >= 15 ? genreMatchedPool : rawPool;

  const amGenreHint =
    activeGenre === 'Hip-Hop/Rap'
      ? Genre.RAP
      : activeGenre === 'Country'
      ? Genre.COUNTRY
      : activeGenre === 'Alternative'
      ? Genre.ALTERNATIVE
      : undefined;

  const limit = 120;
  const prevRankedAm = rankCatalogForWeek(amPool, {
    chartKey: amChartKey,
    weekNumber: prevWeekNumber,
    limit,
    genreFilter: amGenreHint,
    isUk: effectiveRegion === 'UK',
    isCanada: effectiveRegion === 'Canada',
    isGlobal: effectiveRegion === 'Global',
    isKorea: activeGenre === 'K-Pop',
    excludeArtistName: artist.name,
  });
  const prevAmRankMap = new Map<string, number>();
  prevRankedAm.forEach((c, idx) => {
    prevAmRankMap.set(`${c.item.artistName.toLowerCase()}::${c.item.title.toLowerCase()}`, idx + 1);
  });

  const rankedAm = rankCatalogForWeek(amPool, {
    chartKey: amChartKey,
    weekNumber,
    limit,
    genreFilter: amGenreHint,
    isUk: effectiveRegion === 'UK',
    isCanada: effectiveRegion === 'Canada',
    isGlobal: effectiveRegion === 'Global',
    isKorea: activeGenre === 'K-Pop',
    excludeArtistName: artist.name,
  });

  // Adjust genre score scale slightly so smaller niche charts still sort smoothly
  const genreScoreMult = activeGenre === 'All' ? 1.0 : activeGenre === 'Pop' || activeGenre === 'Hip-Hop/Rap' ? 0.92 : 0.78;

  rankedAm.forEach((candidate, i) => {
    const { item, isNewReleaseThisWeek } = candidate;
    const seed = (currentTotalDays * 13 + i * 17) % 1000;
    const displayGenre = normalizeDisplayGenre(item.genreTag, activeGenre !== 'All' ? activeGenre : undefined);

    const rankFraction = 1 - i / Math.max(1, rankedAm.length);
    let base = (minScore + Math.pow(rankFraction, 4.1) * (maxScore - minScore)) * genreScoreMult;
    base *= getAppleMusicGenreMultiplier(displayGenre, effectiveRegion);

    const jitter = 0.94 + (seed % 12) / 100;
    const aiScore = Math.floor(base * jitter * (isNewReleaseThisWeek ? 1.06 : 1));
    const itemKey = `${item.artistName.toLowerCase()}::${item.title.toLowerCase()}`;
    const prevR = prevAmRankMap.get(itemKey);
    const estimatedLastRank = prevR && prevR <= 100 && !isNewReleaseThisWeek ? prevR : null;

    entries.push({
      rank: 0,
      lastRank: estimatedLastRank,
      title: item.title,
      artistName: item.artistName,
      streams: aiScore,
      coverArt: getAIChartCoverArt(item.artistName, APPLE_MUSIC_TWEET_LOGO, item.title, effectiveType === 'albums'),
      isPlayer: false,
      peak: estimatedLastRank ? Math.min(estimatedLastRank, i + 1) : i + 1,
      id: `ai-am-${effectiveType}-${effectiveRegion.toLowerCase()}-${activeGenre.toLowerCase().replace(/[^a-z0-9]/g, '')}-${normalizeSlug(item.artistName)}-${normalizeSlug(item.title)}`,
      type: effectiveType === 'albums' ? 'album' : 'song',
      genre: displayGenre,
      audioBadge: i % 3 === 0 ? 'Dolby Atmos' : 'Lossless',
    });
  });

  // 3. Sort descending & assign final ranks (Top 100)
  entries.sort((a, b) => b.streams - a.streams);
  entries.forEach((entry, idx) => {
    entry.rank = idx + 1;
    if (entry.peak > entry.rank) entry.peak = entry.rank;
  });

  return entries.slice(0, 100);
}
