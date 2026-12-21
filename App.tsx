import React, { useState, useEffect, useRef } from 'react';
import { AppState, SaveSlotData, ArtistProfile, Song, ActiveAirplay, RadioRotation, BillboardHistory, BillboardEntry, Billboard200History, Billboard200Entry, ReleaseType, Tweet, PlaylistPlacement, MerchItem, ActiveBoost, Genre, Gender, BrandDeal, Email, LicensedSong, CompletedFilm, ConcertFilm, deduplicateTweets, MostAddedReportItem, WeeklyMostAddedReport, CorporateRadioDeal, DaypartBreakdown, BillboardChartBreakdown, Billboard200ChartBreakdown, SyncPlacement, SyncOffer, SyncMediaType, YouTubeVideo, ChallengeServerInfo } from './types';
import { computeDailyFilmBoxOffice, buildConcertFilmOpeningTweet, buildConcertFilmMilestoneTweet, buildConcertFilmTheatricalWrapTweet, generateFilmReviewsAndScore, computeDailyPvodRevenue, buildStreamingRankWeek, evaluateFilmAwardOutcome, buildFilmAwardTweet } from './components/touring/concertFilmUtils';
import SaveScreen from './components/SaveScreen';
import HomeScreen from './components/HomeScreen';
const ModeSelectScreen = React.lazy(() => import('./components/ModeSelectScreen'));
const ArtistCreation = React.lazy(() => import('./components/ArtistCreation'));
const ContractScreen = React.lazy(() => import('./components/ContractScreen'));

const ScreenLoader: React.FC = () => (
  <div className="h-full w-full flex items-center justify-center bg-black/60">
    <div className="w-8 h-8 rounded-full border-2 border-indigo-500/20 border-t-indigo-500 animate-spin" />
  </div>
);
import { RADIO_STATIONS, MONTHS, POP_BASE_AVATAR, CHART_DATA_AVATAR, US_RADIO_UPDATER_AVATAR, MEDIABASE_POP_AVATAR, REAL_ARTISTS, TOURING_DATA_AVATAR, MERCH_CD_TEMPLATE, MERCH_VINYL_TEMPLATE, getSongCoverArt, getAlbumCoverArt, getAdjustedPlayerFactor, normalizeCountryName, UK_CHART_AI_COVER, BILLBOARD_CHART_AI_COVER, CIRCLE_CHART_LOGO, REAL_KOREAN_ARTISTS, getAIChartCoverArt, HYBE_GEFFEN_LOGO, YG_ENTERTAINMENT_LOGO, ATLANTIC_RECORDS_LOGO, REPUBLIC_RECORDS_LOGO, COLUMBIA_RECORDS_LOGO, CAPITOL_RECORDS_LOGO, RCA_RECORDS_LOGO, EPIC_RECORDS_LOGO, WMG_WARNER_MUSIC_LOGO, KOREAN_TOP_ARTISTS, APPLE_MUSIC_TWEET_LOGO, MORGAN_WALLEN_TOUR_POSTER } from './constants';
import { getDeduplicatedRealSongs, getDeduplicatedRealAlbums, getDeduplicatedKoreanSongs, getDeduplicatedKoreanAlbums, rankCatalogForWeek, canonicalizeRealArtistName, normalizeSlug, isSameArtistName } from './src/utils/aiChartEngine';
import { MERCH_STORE_TEMPLATES } from './components/merch/MerchTemplates';
import { 
  onAuthStateChanged, 
  FirebaseUser, 
  getUserSlots, 
  saveUserSlot,
  auth
} from './src/services/firebaseService';
import {
  syncChallengePlayerStats,
  removeChallengePlayer,
} from './src/services/challengeService';
import {
  isSupabaseConfigured,
  onSupabaseAuthChange,
} from './src/services/supabaseService';
import { initStartupVoiceGreeting } from './src/utils/startupVoice';
import { sanitizeProfileForExport, safeJsonStringify, mergeArtistProfiles, restoreDeduplicatedImages, downloadSaveFile } from './src/utils/saveUtils';
import { isAlbumReleased } from './src/utils/albumUtils';
import { matchesGenreFilter } from './src/utils/chartFilterUtils';
import { saveSlotsToIDB, loadSlotsFromIDB, saveMetaToIDB, loadMetaFromIDB, markSlotsPersistedInIDB, clearPersistedRefForSlot } from './src/utils/indexedDBStorage';
import { generatePopCraveGrammySubmissionsTweet } from './src/utils/awardTweets';
import { generateAppleMusicChartData } from './src/utils/appleMusicCharts';
import { getRIAASingleUnits, getRIAAAlbumUnits, getBPISingleUnits, getBPIAlbumUnits } from './src/utils/riaaUtils';
import { getSongEvergreenInfo, getArtistEvergreenSummary, generateHiatusReturnTweet, computeDynamicCatalogStreams } from './src/utils/evergreenCatalog';
import { maybeGenerateSeasonalFestivalEmail, executeBookedFestivalDay, REAL_FESTIVALS } from './src/utils/festivalData';
import { evaluateDailyItunesChartUpdates } from './src/utils/itunesCharts';
import { syncAwardPerformanceOffers } from './src/utils/awardPerformanceOffers';
import { toRealCalendarDays } from './src/utils/dateUtils';
import {
  createEmptyTaxLedger,
  getLedgerGrossIncome,
  calculateAnnualTaxStatement,
} from './src/utils/taxSystem';
import { TaxStatementModal } from './components/TaxStatementModal';
import {
  computeDailyYoutubeSubGain,
  computeMusicVideoViews,
  computeMvDay1Views,
  computeYouTubeVideoViews,
} from './src/utils/youtubeViewMath';

const INITIAL_SLOTS: SaveSlotData[] = [
  { id: 0, isEmpty: true },
  { id: 1, isEmpty: true },
  { id: 2, isEmpty: true },
];

const CHART_DATA_HEADER = "https://pbs.twimg.com/profile_banners/744260935527735296/1733283781/1500x500";
const SPOTIFY_SNAPSHOT_AVATAR = "https://pbs.twimg.com/profile_images/1890098740158967808/dZSo0dlD_400x400.jpg";
const DEFAULT_ARTIST_BANNER = "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=1500&auto=format&fit=crop&q=80";

// Keep track of how far we have populated competitor songs and albums
let lastPopulatedDay = -1;

export const ensureCompetitorReleases = (_dayCount: number) => {
  // Real AI artists exclusively use their authentic catalog songs and albums.
  return;
};

// Standardize Spotify Chart scaling constants for consistency across the app
const SPOTIFY_SCALES: Record<string, { max: number; min: number; playerFactor: number; regionKey: number }> = {
  'Global': { max: 10800000, min: 1150000, playerFactor: 1.0, regionKey: 1000 },
  'USA': { max: 2750000, min: 280000, playerFactor: 0.27, regionKey: 2000 },
  'UK': { max: 620000, min: 55000, playerFactor: 0.12, regionKey: 3000 },
  'Canada': { max: 780000, min: 65000, playerFactor: 0.15, regionKey: 4000 },
  'Australia': { max: 520000, min: 42000, playerFactor: 0.10, regionKey: 5000 },
  'Germany': { max: 940000, min: 82000, playerFactor: 0.18, regionKey: 6000 },
  'Japan': { max: 1250000, min: 95000, playerFactor: 0.22, regionKey: 7000 },
  'South Korea': { max: 1380000, min: 110000, playerFactor: 0.20, regionKey: 7500 },
  'Brazil': { max: 1750000, min: 140000, playerFactor: 0.25, regionKey: 8000 },
  'France': { max: 710000, min: 58000, playerFactor: 0.14, regionKey: 9000 },
  'Mexico': { max: 2100000, min: 180000, playerFactor: 0.28, regionKey: 9500 },
  'Philippines': { max: 1100000, min: 85000, playerFactor: 0.16, regionKey: 9800 },
  'Spain': { max: 850000, min: 72000, playerFactor: 0.17, regionKey: 9900 },
  'Italy': { max: 780000, min: 68000, playerFactor: 0.15, regionKey: 9950 },
  'Israel': { max: 300000, min: 25000, playerFactor: 0.06, regionKey: 10000 },
  'Palestine': { max: 200000, min: 15000, playerFactor: 0.04, regionKey: 11000 }
};

const toSafeNum = (val: any, fallback = 0): number => {
  if (typeof val === 'number') return Number.isFinite(val) ? val : fallback;
  if (typeof val === 'string') {
    const cleaned = val.replace(/,/g, '').trim();
    if (!cleaned) return fallback;
    const n = Number(cleaned);
    return Number.isFinite(n) ? n : fallback;
  }
  return fallback;
};

let cachedCompetitorNamesSet: Set<string> | null = null;
const getCompetitorArtistNamesSet = (): Set<string> => {
  if (!cachedCompetitorNamesSet) {
    const s = new Set<string>();
    (REAL_ARTISTS || []).forEach(ra => ra?.name && s.add(ra.name.toLowerCase()));
    (KOREAN_TOP_ARTISTS || []).forEach(ka => ka?.name && s.add(ka.name.toLowerCase()));
    (REAL_KOREAN_ARTISTS || []).forEach(ka => ka?.name && s.add(ka.name.toLowerCase()));
    cachedCompetitorNamesSet = s;
  }
  return cachedCompetitorNamesSet;
};

class ScreenErrorBoundary extends React.Component<
  { children: React.ReactNode; onReset: () => void; backupProfile?: ArtistProfile | null },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: React.ReactNode; onReset: () => void; backupProfile?: ArtistProfile | null }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }
  static getDerivedStateFromError(error: any) {
    return { hasError: true, message: error?.message || 'Unable to render career view.' };
  }
  componentDidCatch(error: any) {
    console.error('Career view render error:', error);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{ backgroundColor: '#050505', color: '#ffffff' }}
          className="flex flex-col items-center justify-center min-h-full text-center p-6 space-y-4 bg-[#050505]"
        >
          <div className="max-w-sm w-full p-6 rounded-3xl bg-zinc-900/95 border border-white/10 shadow-2xl space-y-4">
            <h2 className="text-lg font-bold text-white">Unable to Load Career View</h2>
            <p className="text-xs text-zinc-400 leading-relaxed break-words">
              {this.state.message || 'An unexpected issue occurred while loading this save.'}
            </p>
            <div className="flex flex-col gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  this.setState({ hasError: false, message: '' });
                  this.props.onReset();
                }}
                className="w-full px-5 py-3 bg-indigo-600 hover:bg-indigo-500 rounded-xl text-white font-bold text-xs uppercase tracking-wider transition-all cursor-pointer"
              >
                Return to Save Slots
              </button>
              {this.props.backupProfile && (
                <button
                  type="button"
                  onClick={() => {
                    downloadSaveFile(this.props.backupProfile!).catch(() => {});
                  }}
                  className="w-full px-5 py-2.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-zinc-200 font-semibold text-xs uppercase tracking-wider transition-all cursor-pointer"
                >
                  Download Recovery Backup
                </button>
              )}
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const syncMainFollowers = (stats: any): any => {
  const safeStats = (stats && typeof stats === 'object') ? stats : {};
  const socials = (toSafeNum(safeStats.instagramFollowers, 0)) + 
                  (toSafeNum(safeStats.tiktokFollowers, 0)) + 
                  (toSafeNum(safeStats.twitterFollowers, 0)) + 
                  (toSafeNum(safeStats.youtubeSubscribers, 0)) + 
                  (toSafeNum(safeStats.snapchatFollowers, 0)) + 
                  (toSafeNum(safeStats.soundCloudFollowers, 0));

  let base = safeStats.baseFollowers;
  if (base === undefined || typeof base !== 'number' || isNaN(base)) {
    base = Math.max(100, toSafeNum(safeStats.followers, 100) - socials);
  }

  const expectedFollowers = base + socials;
  const actualFollowers = toSafeNum(safeStats.followers, 100);
  
  if (actualFollowers !== expectedFollowers) {
    base = Math.max(100, actualFollowers - socials);
  }

  return {
    ...safeStats,
    baseFollowers: base,
    followers: base + socials
  };
};

const toSafeNumArray = (val: any): number[] => {
  if (!Array.isArray(val) || val.length === 0) return [];
  let allFiniteNums = true;
  for (let i = 0; i < val.length; i++) {
    const v = val[i];
    if (typeof v !== 'number' || !Number.isFinite(v)) {
      allFiniteNums = false;
      break;
    }
  }
  if (allFiniteNums) return val;
  return val.map((x: any) => toSafeNum(x, 0));
};

const normalizeGameDate = (rd: any): { year: number; month: number; day: number } | undefined => {
  if (!rd) return undefined;
  if (typeof rd === 'object') {
    const y = toSafeNum(rd.year ?? rd.yr, 0);
    if (y > 0) {
      const m = toSafeNum(rd.month ?? rd.mo, 0);
      const d = toSafeNum(rd.day ?? rd.dy, 1);
      return {
        year: Math.max(1950, Math.floor(y)),
        month: Math.min(11, Math.max(0, Math.floor(m))),
        day: Math.min(31, Math.max(1, Math.floor(d))),
      };
    }
  }
  if (typeof rd === 'string' || typeof rd === 'number') {
    const parsedDate = new Date(rd);
    if (!isNaN(parsedDate.getTime())) {
      return {
        year: Math.max(1950, parsedDate.getFullYear()),
        month: parsedDate.getMonth(),
        day: parsedDate.getDate(),
      };
    }
  }
  return undefined;
};

export function ensureValidArtist(rawInput: any): ArtistProfile | null {
  if (!rawInput || typeof rawInput !== 'object') return null;
  let raw = rawInput;
  if (rawInput._mediaMap || rawInput.__mediaMap) {
    try {
      raw = restoreDeduplicatedImages(rawInput);
    } catch {
      raw = rawInput;
    }
  }
  const hasCoreIdentity = Boolean(
    raw.name ||
    raw.artistName ||
    raw.groupName ||
    raw.stageName ||
    raw.mainGenre ||
    raw.stats ||
    raw.artistStats ||
    Array.isArray(raw.songs) ||
    Array.isArray(raw.albums) ||
    Array.isArray(raw.singles) ||
    Array.isArray(raw.discography) ||
    Array.isArray(raw.releases) ||
    Array.isArray(raw.tours) ||
    Array.isArray(raw.billboardHistory) ||
    Array.isArray(raw.tweets) ||
    Array.isArray(raw.youtubeVideos) ||
    Array.isArray(raw.groupMembers) ||
    Array.isArray(raw.members) ||
    typeof raw.streams === 'number' ||
    typeof raw.followers === 'number' ||
    typeof raw.currentYear === 'number' ||
    typeof raw.startYear === 'number' ||
    typeof raw.recordLabel === 'string'
  );
  if (!hasCoreIdentity) return null;

  const rawStats = (raw.stats && typeof raw.stats === 'object' && !Array.isArray(raw.stats))
    ? raw.stats
    : (raw.artistStats && typeof raw.artistStats === 'object' && !Array.isArray(raw.artistStats))
      ? raw.artistStats
      : {};
  const currentYear = Math.max(1950, Math.floor(toSafeNum(raw.currentYear, 2024)));
  const rawMonth = toSafeNum(raw.currentMonth, 0);
  const currentMonth = Math.min(11, Math.max(0, Math.floor(rawMonth)));
  const currentDay = Math.min(31, Math.max(1, Math.floor(toSafeNum(raw.currentDay, 1))));
  const totalDays = toRealCalendarDays({ year: currentYear, month: currentMonth, day: currentDay });

  const mergedStats = {
    ...rawStats,
    streams: toSafeNum(rawStats.streams ?? raw.streams, 0),
    appleMusicStreams: toSafeNum(rawStats.appleMusicStreams, 0),
    amazonMusicStreams: toSafeNum(rawStats.amazonMusicStreams, 0),
    youtubeMusicStreams: toSafeNum(rawStats.youtubeMusicStreams, 0),
    soundCloudStreams: toSafeNum(rawStats.soundCloudStreams, 0),
    itunesSales: toSafeNum(rawStats.itunesSales, 0),
    sales: toSafeNum(rawStats.sales ?? raw.sales, 0),
    money: toSafeNum(rawStats.money ?? raw.money, 10000),
    followers: toSafeNum(rawStats.followers ?? raw.followers, 1000),
    baseFollowers: toSafeNum(rawStats.baseFollowers, toSafeNum(rawStats.followers ?? raw.followers, 1000)),
    monthlyListeners: toSafeNum(rawStats.monthlyListeners ?? raw.monthlyListeners, 0),
    appleMusicMonthlyListeners: toSafeNum(rawStats.appleMusicMonthlyListeners, 0),
    amazonMusicMonthlyListeners: toSafeNum(rawStats.amazonMusicMonthlyListeners, 0),
    soundCloudMonthlyListeners: toSafeNum(rawStats.soundCloudMonthlyListeners, 0),
    youtubeMusicMonthlyListeners: toSafeNum(rawStats.youtubeMusicMonthlyListeners, 0),
    youtubeSubscribers: toSafeNum(rawStats.youtubeSubscribers, 500),
    tiktokFollowers: toSafeNum(rawStats.tiktokFollowers, 800),
    tiktokLikes: toSafeNum(rawStats.tiktokLikes, 2500),
    twitterFollowers: toSafeNum(rawStats.twitterFollowers, 600),
    twitterFollowing: toSafeNum(rawStats.twitterFollowing, 15),
    instagramFollowers: toSafeNum(rawStats.instagramFollowers, 1200),
    instagramFollowing: toSafeNum(rawStats.instagramFollowing, 25),
    snapchatFollowers: toSafeNum(rawStats.snapchatFollowers, 300),
    snapchatDailyRevenue: toSafeNum(rawStats.snapchatDailyRevenue, 0),
    soundCloudFollowers: toSafeNum(rawStats.soundCloudFollowers, 100),
    loyalty: toSafeNum(rawStats.loyalty, 50),
    satisfaction: toSafeNum(rawStats.satisfaction, 50),
    prestige: toSafeNum(rawStats.prestige, 10),
  };

  const rawSongs = (Array.isArray(raw.songs) ? raw.songs : []).filter((s: any) => s && typeof s === 'object');
  // Strictly only released songs can ever be considered player charting entries
  const releasedRawSongs = rawSongs.filter((s: any) => {
    if (!s) return false;
    return s.status === 'Released' || 
           (s.releaseDate && (typeof s.releaseDate === 'object' ? toSafeNum(s.releaseDate.year, 0) > 0 : Boolean(s.releaseDate))) || 
           toSafeNum(s.streams, 0) > 0 ||
           (Array.isArray(s.dailyStreamGains) && s.dailyStreamGains.length > 0);
  });
  const playerSongIds = new Set(releasedRawSongs.map((s: any) => s?.id).filter(Boolean));
  const playerSongTitles = new Set(releasedRawSongs.map((s: any) => String(s?.title || '').toLowerCase().trim()).filter(Boolean));
  const playerAlbumTitles = new Set<string>();
  releasedRawSongs.forEach((s: any) => {
    if (s?.projectTitle) {
      const p = String(s.projectTitle).toLowerCase().trim();
      playerAlbumTitles.add(p);
      playerAlbumTitles.add(p.replace(' (deluxe)', '').replace(' (re-up)', '').trim());
    }
  });
  if (Array.isArray(raw.albums)) {
    raw.albums.forEach((a: any) => {
      const albumTitle = typeof a === 'string' ? a : (a && typeof a === 'object' ? (a.title || a.projectTitle || a.name) : '');
      if (albumTitle && typeof albumTitle === 'string') {
        const p = albumTitle.toLowerCase().trim();
        playerAlbumTitles.add(p);
        playerAlbumTitles.add(p.replace(' (deluxe)', '').replace(' (re-up)', '').trim());
      }
    });
  }

  // Calibrate monthly listeners to realistic real-world levels accounting for multiple streams per listener in 28 days
  const rawGains = Array.isArray(raw.dailyStreamGains) ? raw.dailyStreamGains : [];
  let total28DayStreams = rawGains.slice(-28).reduce((a: number, b: number) => a + (Number(b) || 0), 0);
  if (total28DayStreams === 0 && releasedRawSongs.length > 0) {
    total28DayStreams = releasedRawSongs.reduce((sum: number, s: any) => {
      const sGains = Array.isArray(s.dailyStreamGains) ? s.dailyStreamGains : [];
      return sum + sGains.slice(-28).reduce((a: number, b: number) => a + (Number(b) || 0), 0);
    }, 0);
  }

  if (total28DayStreams > 0 && releasedRawSongs.length > 0) {
    const activeCount = releasedRawSongs.length;
    // Real-world streams per listener across 28 days for an artist with an active catalog
    const catalogRepeat = 5.8 + Math.min(12.0, Math.log2(Math.max(1, activeCount)) * 2.5) + Math.min(4.5, ((Number(rawStats.followers) || 0) / 10000000) * 3.0);
    const maxRealisticListeners = Math.floor(total28DayStreams / (catalogRepeat * 0.82));
    if (mergedStats.monthlyListeners > maxRealisticListeners && maxRealisticListeners > 0) {
      mergedStats.monthlyListeners = maxRealisticListeners;
    } else if (mergedStats.monthlyListeners === 0) {
      mergedStats.monthlyListeners = Math.floor(total28DayStreams / catalogRepeat);
    }
  }

  // Calibrate Apple Music monthly listeners if present
  const rawAppleGains = Array.isArray(raw.dailyAppleMusicStreamGains) ? raw.dailyAppleMusicStreamGains : [];
  let total28DayApple = rawAppleGains.slice(-28).reduce((a: number, b: number) => a + (Number(b) || 0), 0);
  if (total28DayApple === 0 && releasedRawSongs.length > 0) {
    total28DayApple = releasedRawSongs.reduce((sum: number, s: any) => {
      const sGains = Array.isArray(s.dailyAppleMusicStreamGains) ? s.dailyAppleMusicStreamGains : [];
      return sum + sGains.slice(-28).reduce((a: number, b: number) => a + (Number(b) || 0), 0);
    }, 0);
  }
  if (total28DayApple > 0 && releasedRawSongs.length > 0) {
    const appleRepeat = 6.8 + Math.min(12.0, Math.log2(Math.max(1, releasedRawSongs.length)) * 2.5);
    const maxRealisticApple = Math.floor(total28DayApple / (appleRepeat * 0.82));
    if (mergedStats.appleMusicMonthlyListeners > maxRealisticApple && maxRealisticApple > 0) {
      mergedStats.appleMusicMonthlyListeners = maxRealisticApple;
    }
  }

  const artistNamesSet = new Set<string>();
  if (raw.name) artistNamesSet.add(String(raw.name).toLowerCase().trim());
  if (Array.isArray(raw.members)) raw.members.forEach((m: any) => artistNamesSet.add(String(m).toLowerCase().trim()));
  if (Array.isArray(raw.groupMembers)) raw.groupMembers.forEach((m: any) => m?.name && artistNamesSet.add(String(m.name).toLowerCase().trim()));

  const competitorNames = getCompetitorArtistNamesSet();
  const coverArtCache = new Map<string, string>();
  const getCachedAiCover = (artistName: any, defaultLogo: string, itemTitle: any, isAlbum: boolean): string => {
    const cacheKey = `${String(artistName || '')}|${String(itemTitle || '')}|${isAlbum ? '1' : '0'}|${defaultLogo}`;
    const hit = coverArtCache.get(cacheKey);
    if (hit !== undefined) return hit;
    const computed = getAIChartCoverArt(artistName, defaultLogo, itemTitle, isAlbum);
    coverArtCache.set(cacheKey, computed);
    return computed;
  };

  const normalizeChartHistory = (historyArr: any[], isAlbumChart = false, defaultAiCover: string = BILLBOARD_CHART_AI_COVER) => {
    if (!Array.isArray(historyArr)) return [];
    const seenDates = new Set<string>();
    return historyArr
      .filter(chart => chart && typeof chart === 'object' && chart.weekDate)
      .filter(chart => {
        if (seenDates.has(chart.weekDate)) return false;
        seenDates.add(chart.weekDate);
        return true;
      })
      .map(chart => {
        const entries = Array.isArray(chart.entries) ? chart.entries : [];
        return {
          ...chart,
          entries: entries
            .filter((e: any) => e && typeof e === 'object')
            .filter((e: any) => e.isPlayer === true || !isSameArtistName(e.artistName, raw.name))
            .map((e: any) => {
              const titleLower = String(e.title || '').toLowerCase().trim();
              const canonTitle = titleLower.replace(' (deluxe)', '').replace(' (re-up)', '').trim();
              const entryArtist = String(e.artistName || '').toLowerCase().trim();
              const matchesPlayerName = Boolean(raw.name && isSameArtistName(entryArtist, raw.name));
              const isCompetitor = !matchesPlayerName && competitorNames.has(entryArtist);

              if (isAlbumChart) {
                const albumMatches = playerAlbumTitles.has(titleLower) || playerAlbumTitles.has(canonTitle);
                if (!albumMatches || isCompetitor) {
                  return {
                    ...e,
                    isPlayer: false,
                    weeksOnChart: typeof e.weeksOnChart === 'number' && e.weeksOnChart > 50 ? 50 : e.weeksOnChart,
                    coverArt: getCachedAiCover(e.artistName, defaultAiCover, e.title, true)
                  };
                }
                return {
                  ...e,
                  isPlayer: true,
                  artistName: e.artistName || raw.name || 'Artist'
                };
              } else {
                const songIdMatches = Boolean(e.songId && playerSongIds.has(e.songId));
                const titleMatches = playerSongTitles.has(titleLower) || playerSongTitles.has(canonTitle);

                if ((!songIdMatches && !titleMatches) || isCompetitor) {
                  return {
                    ...e,
                    isPlayer: false,
                    weeksOnChart: typeof e.weeksOnChart === 'number' && e.weeksOnChart > 50 ? 50 : e.weeksOnChart,
                    coverArt: getCachedAiCover(e.artistName, defaultAiCover, e.title, false)
                  };
                }
                return {
                  ...e,
                  isPlayer: true,
                  artistName: e.artistName || raw.name || 'Artist'
                };
              }
            })
        };
      });
  };

  const formatMvDebutViews = (num: number): string => {
    const n = toSafeNum(num, 0);
    if (n >= 1000000000) return (n / 1000000000).toFixed(1).replace(/\.0$/, '') + 'B';
    if (n >= 1000000) return (n / 1000000).toFixed(1).replace(/\.0$/, '') + 'M';
    if (n >= 1000) return (n / 1000).toFixed(0) + 'K';
    return n.toLocaleString();
  };

  const parseMvFormattedViews = (str: string): number | null => {
    if (!str) return null;
    const cleaned = str.trim().replace(/,/g, '').toUpperCase();
    const match = cleaned.match(/^([\d.]+)([KMB])?$/);
    if (!match) return null;
    const val = parseFloat(match[1]);
    if (isNaN(val)) return null;
    const suffix = match[2];
    if (suffix === 'B') return Math.round(val * 1000000000);
    if (suffix === 'M') return Math.round(val * 1000000);
    if (suffix === 'K') return Math.round(val * 1000);
    return Math.round(val);
  };

  const getMvDay1TimelineEstimate = (video: YouTubeVideo, song: any, includeReleaseDayExtra = true): number => {
    const curDate = {
      day: Number(raw.currentDay) || 1,
      month: Number(raw.currentMonth) || 1,
      year: Number(raw.currentYear) || 2024,
    };
    return computeMvDay1Views(video, song, curDate, includeReleaseDayExtra);
  };

  const rawTweetsForMigration: any[] = (Array.isArray(raw.tweets) ? raw.tweets : [])
    .filter((t: any) => t && typeof t === 'object')
    .map((t: any, idx: number) => ({
      ...t,
      id: t.id != null ? String(t.id) : `tweet-${idx}-${Math.random().toString(36).substring(2, 8)}`,
      content: typeof t.content === 'string' ? t.content : String(t.content ?? ''),
      authorName: typeof t.authorName === 'string' ? t.authorName : (t.authorName != null ? String(t.authorName) : ''),
      authorHandle: typeof t.authorHandle === 'string' ? t.authorHandle : (t.authorHandle != null ? String(t.authorHandle) : ''),
    }));

  const normalizedSongsForProfile: Song[] = rawSongs.length > 0 ? (() => {
    const projectCounts: Record<string, number> = {};
    const coverToProjectMap = new Map<string, string>();
    rawSongs.forEach((s: any) => {
      if (s?.projectTitle && typeof s.projectTitle === 'string') {
        const pt = s.projectTitle.trim();
        if (pt) {
          projectCounts[pt] = (projectCounts[pt] || 0) + 1;
          if (s.coverArt) coverToProjectMap.set(s.coverArt, pt);
          if (s.originalCoverArt) coverToProjectMap.set(s.originalCoverArt, pt);
        }
      }
    });

    return rawSongs.map((s: any) => {
      const cleanSong = { ...s };
      delete cleanSong.viralPostSpikeCatalogMultiplier;
      delete cleanSong.viralSpikeDaysRemaining;
      if (cleanSong.trajectoryArchetype === 'ViralTikTokSpike') {
        cleanSong.trajectoryArchetype = 'Standard';
      }

      const safeSongTitle = typeof cleanSong.title === 'string' ? cleanSong.title : String(cleanSong.title ?? 'Untitled Track');
      let restoredProjectTitle = typeof cleanSong.projectTitle === 'string' ? cleanSong.projectTitle.trim() : '';
      if (!restoredProjectTitle) {
        if (cleanSong.coverArt && coverToProjectMap.has(cleanSong.coverArt)) {
          restoredProjectTitle = coverToProjectMap.get(cleanSong.coverArt)!;
        } else if (cleanSong.originalCoverArt && coverToProjectMap.has(cleanSong.originalCoverArt)) {
          restoredProjectTitle = coverToProjectMap.get(cleanSong.originalCoverArt)!;
        }
      }

      const isSelfTitledProject = restoredProjectTitle && restoredProjectTitle.toLowerCase() === safeSongTitle.trim().toLowerCase();
      const finalProjectTitle = (isSelfTitledProject && (projectCounts[restoredProjectTitle] || 0) <= 1)
        ? ''
        : restoredProjectTitle;

      const isSingleTrack = cleanSong.wasSingle === true ||
        cleanSong.releaseType === ReleaseType.SINGLE ||
        cleanSong.releaseType === ReleaseType.ALBUM_SINGLE;

      const sGains = Array.isArray(s.dailyStreamGains) ? s.dailyStreamGains : [];
      const s28Gains = sGains.slice(-28).reduce((a: number, b: number) => a + (Number(b) || 0), 0);
      let sMonthlyListeners = typeof s.monthlyListeners === 'number' ? s.monthlyListeners : 0;
      if (s28Gains > 0) {
        const sRepeat = 5.2 + Math.min(3.5, ((Number(s.streams) || 0) / 150000000) * 2.0);
        const realisticSML = Math.floor(s28Gains / sRepeat);
        if (sMonthlyListeners > Math.floor(s28Gains / 3.8) || sMonthlyListeners === 0) {
          sMonthlyListeners = realisticSML;
        }
      }

      const toStringArray = (val: any): string[] | undefined => {
        if (Array.isArray(val)) {
          return val.map((x: any) => (typeof x === 'string' ? x.trim() : String(x ?? '').trim())).filter(Boolean);
        }
        if (typeof val === 'string' && val.trim()) {
          return val.split(',').map((x: string) => x.trim()).filter(Boolean);
        }
        return undefined;
      };

      const normalizedReleaseDate = normalizeGameDate(cleanSong.releaseDate);
      const normalizedOriginalReleaseDate = normalizeGameDate(cleanSong.originalReleaseDate);
      const normalizedPostReleaseSingleDate = normalizeGameDate(cleanSong.postReleaseSingleDate);

      const resolveSongCover = (val: any): string | null => {
        if (val === '__ROOT_PROFILE_PIC__') return (typeof raw.profilePic === 'string' && raw.profilePic) ? raw.profilePic : null;
        if (val === '__ROOT_HEADER_PIC__') return (typeof raw.headerPic === 'string' && raw.headerPic) ? raw.headerPic : ((typeof raw.profilePic === 'string' && raw.profilePic) ? raw.profilePic : null);
        return typeof val === 'string' && val ? val : null;
      };
      const resolvedCoverArt = resolveSongCover(s.coverArt);
      const resolvedOriginalCoverArt = resolveSongCover(s.originalCoverArt) || undefined;

      return {
        ...cleanSong,
        id: s.id != null ? String(s.id) : `song-${Math.random().toString(36).substring(2, 9)}`,
        title: safeSongTitle || 'Untitled Track',
        projectTitle: finalProjectTitle,
        wasSingle: cleanSong.wasSingle || isSingleTrack,
        coverArt: resolvedCoverArt,
        originalCoverArt: resolvedOriginalCoverArt,
        featuredArtists: toStringArray(s.featuredArtists),
        collabAlbumArtists: toStringArray(s.collabAlbumArtists),
        releaseDate: normalizedReleaseDate,
        originalReleaseDate: normalizedOriginalReleaseDate,
        postReleaseSingleDate: normalizedPostReleaseSingleDate,
        dailyStreamGains: toSafeNumArray(s.dailyStreamGains),
        dailyFilteredStreamGains: toSafeNumArray(s.dailyFilteredStreamGains),
        dailySalesGains: toSafeNumArray(s.dailySalesGains),
        dailyAppleMusicStreamGains: toSafeNumArray(s.dailyAppleMusicStreamGains),
        dailyAmazonMusicStreamGains: toSafeNumArray(s.dailyAmazonMusicStreamGains),
        dailyYoutubeMusicStreamGains: toSafeNumArray(s.dailyYoutubeMusicStreamGains),
        dailySoundCloudStreamGains: toSafeNumArray(s.dailySoundCloudStreamGains),
        dailyItunesSalesGains: toSafeNumArray(s.dailyItunesSalesGains),
        dailyUsaSalesGains: toSafeNumArray(s.dailyUsaSalesGains),
        dailyUkSalesGains: toSafeNumArray(s.dailyUkSalesGains),
        dailyCanadaSalesGains: toSafeNumArray(s.dailyCanadaSalesGains),
        dailyBulkFilteredSales: toSafeNumArray(s.dailyBulkFilteredSales),
        dailyRadioSpins: toSafeNumArray(s.dailyRadioSpins),
        dailyPreSaveGains: toSafeNumArray(s.dailyPreSaveGains),
        streams: toSafeNum(s.streams, 0),
        appleMusicStreams: s.appleMusicStreams !== undefined ? toSafeNum(s.appleMusicStreams, 0) : undefined,
        amazonMusicStreams: s.amazonMusicStreams !== undefined ? toSafeNum(s.amazonMusicStreams, 0) : undefined,
        youtubeMusicStreams: s.youtubeMusicStreams !== undefined ? toSafeNum(s.youtubeMusicStreams, 0) : undefined,
        soundCloudStreams: s.soundCloudStreams !== undefined ? toSafeNum(s.soundCloudStreams, 0) : undefined,
        sales: toSafeNum(s.sales, 0),
        itunesSales: s.itunesSales !== undefined ? toSafeNum(s.itunesSales, 0) : undefined,
        usaSales: s.usaSales !== undefined ? toSafeNum(s.usaSales, 0) : undefined,
        ukSales: s.ukSales !== undefined ? toSafeNum(s.ukSales, 0) : undefined,
        firstDayStreams: s.firstDayStreams !== undefined ? toSafeNum(s.firstDayStreams, 0) : undefined,
        radioSpins: s.radioSpins !== undefined ? toSafeNum(s.radioSpins, 0) : undefined,
        quality: toSafeNum(s.quality, 50),
        status: s.status || 'Recorded',
        releaseType: cleanSong.releaseType || (finalProjectTitle ? ReleaseType.ALBUM : ReleaseType.SINGLE),
        monthlyListeners: Number.isFinite(sMonthlyListeners) ? sMonthlyListeners : 0,
      };
    });
  })() : [];

  const curSimTotalDays = toRealCalendarDays({ year: currentYear, month: currentMonth, day: currentDay });
  const normalizedYouTubeVideos: YouTubeVideo[] = (Array.isArray(raw.youtubeVideos) ? raw.youtubeVideos : [])
    .filter((v: any) => v && typeof v === 'object')
    .map((rawVideo: any) => {
    try {
    const normalizedUploadDate = normalizeGameDate(rawVideo.uploadDate);
    const v: YouTubeVideo = {
      ...rawVideo,
      title: typeof rawVideo.title === 'string' ? rawVideo.title : String(rawVideo.title ?? ''),
      uploadDate: normalizedUploadDate || rawVideo.uploadDate,
    };
    if (
      v.type !== 'Official Music Video' ||
      !v.uploadDate ||
      typeof v.uploadDate !== 'object' ||
      typeof v.uploadDate.year !== 'number' ||
      typeof v.uploadDate.month !== 'number' ||
      typeof v.uploadDate.day !== 'number'
    ) {
      return v;
    }
    const upTotalDays = toRealCalendarDays(v.uploadDate);
    const daysSinceUpload = Math.max(0, curSimTotalDays - upTotalDays);
    if (daysSinceUpload < 1) return v;

    const song = normalizedSongsForProfile.find(s => s.id === v.songId);
    const cdTweet = rawTweetsForMigration.find((t: any) => t.id === `cd-yt-mv-debut-${v.id}`);
    const pbTweet = rawTweetsForMigration.find((t: any) => t.id === `pb-yt-mv-24h-${v.id}`);
    let tweetFormattedStr: string | null = null;
    let tweetDebutViews: number | null = null;

    if (cdTweet?.content) {
      const m = cdTweet.content.match(/officially debuts with ([\d.,]+[KMB]?)\s+views/i);
      if (m) {
        tweetFormattedStr = m[1];
        tweetDebutViews = parseMvFormattedViews(m[1]);
      }
    }
    if (tweetDebutViews === null && pbTweet?.content) {
      const m = pbTweet.content.match(/earned over ([\d.,]+[KMB]?)\s+views in its first 24 hours/i);
      if (m) {
        tweetFormattedStr = m[1];
        tweetDebutViews = parseMvFormattedViews(m[1]);
      }
    }

    const timelineEstWithExtra = getMvDay1TimelineEstimate(v, song, true);
    const timelineEstExact = getMvDay1TimelineEstimate(v, song, false);

    if (tweetDebutViews !== null && tweetDebutViews > 0) {
      const existingValid =
        typeof v.debutViews === 'number' &&
        v.debutViews > 0 &&
        (formatMvDebutViews(v.debutViews) === tweetFormattedStr ||
          Math.abs(v.debutViews - tweetDebutViews) / Math.max(1, tweetDebutViews) <= 0.15);
      if (existingValid) return v;

      const closerTimeline =
        Math.abs(timelineEstExact - tweetDebutViews) <= Math.abs(timelineEstWithExtra - tweetDebutViews)
          ? timelineEstExact
          : timelineEstWithExtra;
      const repairedDebut =
        formatMvDebutViews(closerTimeline) === tweetFormattedStr ||
        Math.abs(closerTimeline - tweetDebutViews) / Math.max(1, tweetDebutViews) <= 0.15
          ? closerTimeline
          : tweetDebutViews;
      return { ...v, debutViews: repairedDebut };
    }

    if (daysSinceUpload > 1 && song) {
      const curDate = {
        day: Number(raw.currentDay) || 1,
        month: Number(raw.currentMonth) || 1,
        year: Number(raw.currentYear) || 2024,
      };
      const lifetimeStreamVol = Math.max(Number(song.streams) || 0, Number(song.firstDayStreams) || 0);
      const lifetimeEst = computeMusicVideoViews(v, song, 1, curDate, lifetimeStreamVol);

      if (!v.debutViews || v.debutViews <= 0) {
        return { ...v, debutViews: timelineEstWithExtra };
      }
      const looksInflatedFromLifetime =
        v.debutViews > timelineEstWithExtra * 1.25 &&
        lifetimeEst > timelineEstWithExtra * 1.25 &&
        Math.abs(v.debutViews - lifetimeEst) / Math.max(1, lifetimeEst) <= 0.25;
      if (looksInflatedFromLifetime) {
        return { ...v, debutViews: timelineEstWithExtra };
      }
    }

    return v;
    } catch {
      return rawVideo;
    }
  });

  const rawMembersList: string[] = Array.isArray(raw.members)
    ? raw.members.map((m: any) => (typeof m === 'string' ? m.trim() : String(m?.name || m?.stageName || '').trim())).filter(Boolean)
    : [];
  const rawGroupMembersInput = Array.isArray(raw.groupMembers) ? raw.groupMembers.filter((m: any) => m && (typeof m === 'object' || typeof m === 'string')) : [];
  const baseAge = Number(raw.age) || 20;

  let normalizedGroupMembers: any[] = rawGroupMembersInput.map((rawM: any, idx: number) => {
    const m = typeof rawM === 'string' ? { name: rawM } : rawM;
    const memberName = String(m.name || m.stageName || rawMembersList[idx] || `Member ${idx + 1}`).trim();
    const resolveMemberMedia = (val: any, fallback: string | null) => {
      if (val === '__ROOT_PROFILE_PIC__') return raw.profilePic || null;
      if (val === '__ROOT_HEADER_PIC__') return raw.headerPic || raw.profilePic || null;
      return val || fallback;
    };
    return {
      ...m,
      id: m.id || `member-${idx}-${memberName.toLowerCase().replace(/\s+/g, '')}`,
      name: memberName,
      stageName: String(m.stageName || memberName).trim(),
      avatar: resolveMemberMedia(m.avatar, null),
      headerPic: resolveMemberMedia(m.headerPic, null),
      age: toSafeNum(m.age, baseAge),
      status: m.status || 'Active',
      soloStansCount: toSafeNum(m.soloStansCount, 50),
      soloFollowers: toSafeNum(m.soloFollowers, 100),
      soloMonthlyListeners: toSafeNum(m.soloMonthlyListeners, 0),
      soloMoney: toSafeNum(m.soloMoney, 10000),
      soloStreams: toSafeNum(m.soloStreams, 0),
      soloSingleSales: toSafeNum(m.soloSingleSales, 0),
      soloAlbumSales: toSafeNum(m.soloAlbumSales, 0),
      role: m.role || 'Vocalist',
      stanAppealFactor: toSafeNum(m.stanAppealFactor, 1.0),
      instagramFollowers: toSafeNum(m.instagramFollowers, 0),
      instagramFollowing: toSafeNum(m.instagramFollowing, 0),
      twitterFollowers: toSafeNum(m.twitterFollowers, 0),
      twitterFollowing: toSafeNum(m.twitterFollowing, 0),
      tiktokFollowers: toSafeNum(m.tiktokFollowers, 0),
      tiktokLikes: toSafeNum(m.tiktokLikes, 0),
      youtubeSubscribers: toSafeNum(m.youtubeSubscribers, 0),
      snapchatFollowers: toSafeNum(m.snapchatFollowers, 0),
    };
  });

  if (normalizedGroupMembers.length === 0 && ((raw.groupType && raw.groupType !== 'Solo') || rawMembersList.length > 1)) {
    const APPEAL_PRESETS = [1.32, 1.18, 0.94, 1.25, 0.88, 1.05, 1.12, 0.98];
    const ROLES = ['Leader / Main Vocalist', 'Lead Vocalist / Visual', 'Main Dancer / Sub-Vocalist', 'Main Rapper / Dancer', 'Lead Rapper / Vocalist', 'Vocalist / Center'];
    normalizedGroupMembers = rawMembersList.map((memberName, idx) => {
      const stanAppeal = APPEAL_PRESETS[idx % APPEAL_PRESETS.length] || 1.0;
      const baseStans = Math.max(50, Math.floor(((mergedStats.followers || 500) * 0.12) * stanAppeal + (idx * 35)));
      const baseFollowers = Math.floor(baseStans * 2.3);
      return {
        id: `member-${idx}-${memberName.toLowerCase().replace(/\s+/g, '')}`,
        name: memberName,
        stageName: memberName,
        avatar: null,
        headerPic: null,
        age: baseAge,
        status: 'Active',
        soloStansCount: baseStans,
        soloFollowers: baseFollowers,
        soloMonthlyListeners: 0,
        soloMoney: Math.floor((mergedStats.money || 20000) * 0.2 + (idx * 500)),
        soloStreams: 0,
        soloSingleSales: 0,
        soloAlbumSales: 0,
        role: ROLES[idx % ROLES.length] || 'Vocalist',
        stanAppealFactor: Number(stanAppeal.toFixed(3)),
        instagramFollowers: Math.floor((mergedStats.instagramFollowers || 300) * 0.45 * stanAppeal + (idx * 40)),
        instagramFollowing: 40 + idx * 5,
        twitterFollowers: Math.floor((mergedStats.twitterFollowers || 200) * 0.4 * stanAppeal + (idx * 25)),
        twitterFollowing: 25 + idx * 3,
        tiktokFollowers: Math.floor((mergedStats.tiktokFollowers || 200) * 0.48 * stanAppeal + (idx * 30)),
        tiktokLikes: Math.floor((mergedStats.tiktokFollowers || 200) * 1.4),
        youtubeSubscribers: Math.floor(baseFollowers * 0.4),
      };
    });
  }

  const normalizedGroupType = (raw.groupType && raw.groupType !== 'Solo')
    ? raw.groupType
    : (normalizedGroupMembers.length > 0 || rawMembersList.length > 1 ? 'Group' : 'Solo');

  const normalizedMembers = normalizedGroupType !== 'Solo'
    ? (rawMembersList.length > 0 ? rawMembersList : normalizedGroupMembers.map(m => m.name))
    : [];

  let normalizedActivePerspectiveId: string | null = null;
  if (raw.activeMemberPerspectiveId && normalizedGroupMembers.length > 0) {
    const rawPersp = String(raw.activeMemberPerspectiveId);
    const byId = normalizedGroupMembers.find(m => m.id === rawPersp);
    if (byId) {
      normalizedActivePerspectiveId = byId.id;
    } else {
      const byName = normalizedGroupMembers.find(m => m.name.toLowerCase() === rawPersp.toLowerCase());
      normalizedActivePerspectiveId = byName ? byName.id : null;
    }
  }

  const resolvedArtistName = String(raw.name || raw.artistName || raw.groupName || raw.stageName || 'Unknown Artist');
  const rawBirthMonth = Number(raw.birthMonth);
  const birthMonth = !isNaN(rawBirthMonth) ? Math.min(11, Math.max(0, Math.floor(rawBirthMonth))) : 0;
  const birthDay = Math.min(31, Math.max(1, Math.floor(Number(raw.birthDay) || 1)));

  const songsByIdMap = new Map<string, Song>();
  const songsByTitleLowerMap = new Map<string, Song>();
  const songsByProjectLowerMap = new Map<string, Song[]>();
  const songsByMemberIdMap = new Map<string, Song[]>();
  const songsByArtistLowerMap = new Map<string, Song[]>();

  for (const s of normalizedSongsForProfile) {
    if (!s) continue;
    if (s.id) songsByIdMap.set(String(s.id), s);
    const titleLower = String(s.title || '').toLowerCase().trim();
    if (titleLower && !songsByTitleLowerMap.has(titleLower)) {
      songsByTitleLowerMap.set(titleLower, s);
    }
    if (s.projectTitle) {
      const projKey = String(s.projectTitle).toLowerCase().trim();
      if (projKey) {
        let list = songsByProjectLowerMap.get(projKey);
        if (!list) {
          list = [];
          songsByProjectLowerMap.set(projKey, list);
        }
        list.push(s);
      }
    }
    if (s.memberId) {
      const mId = String(s.memberId);
      let list = songsByMemberIdMap.get(mId);
      if (!list) {
        list = [];
        songsByMemberIdMap.set(mId, list);
      }
      list.push(s);
    }
    if (s.artistName) {
      const aKey = String(s.artistName).toLowerCase().trim();
      if (aKey) {
        let list = songsByArtistLowerMap.get(aKey);
        if (!list) {
          list = [];
          songsByArtistLowerMap.set(aKey, list);
        }
        list.push(s);
      }
    }
  }

  const normalizedProjectEntries = Array.from(songsByProjectLowerMap.entries());
  const normalizedSongTitleEntries = Array.from(songsByTitleLowerMap.entries());
  const officialMvsForMigration = normalizedYouTubeVideos.filter(v => v.type === 'Official Music Video');
  const officialMvByTitleLower = new Map<string, YouTubeVideo>();
  for (const mv of officialMvsForMigration) {
    const s = mv.songId ? songsByIdMap.get(String(mv.songId)) : undefined;
    const cleanTitle = String(s?.title || String(mv.title || '').replace(/\s*\(Official Music Video\).*/i, '').replace(/\s*\(Official Video\).*/i, '')).trim().toLowerCase();
    if (cleanTitle && !officialMvByTitleLower.has(cleanTitle)) {
      officialMvByTitleLower.set(cleanTitle, mv);
    }
  }

  const soloMemberSongs = normalizedSongsForProfile.filter((s: any) => s.memberId || (s.artistName && s.artistName !== resolvedArtistName));
  const soloMemberSongTitlesLower = soloMemberSongs
    .map((ss: any) => String(ss.title || '').toLowerCase())
    .filter(Boolean);

  const safeNormalizeChartHistory = (hist: any, isAlbum: boolean, fallbackCover: string) => {
    try {
      return normalizeChartHistory(hist, isAlbum, fallbackCover);
    } catch {
      return Array.isArray(hist) ? hist : [];
    }
  };

  const safeDeduplicateTweets = (tweetsInput: any[]) => {
    try {
      return deduplicateTweets(tweetsInput);
    } catch {
      return Array.isArray(tweetsInput) ? tweetsInput : [];
    }
  };

  const { _mediaMap, __mediaMap, _prunedForCloud, ...restRaw } = raw as any;

  const validProfile: ArtistProfile = {
    ...restRaw,
    name: resolvedArtistName,
    age: baseAge,
    gender: raw.gender || 'Female' as any,
    groupType: normalizedGroupType,
    members: normalizedMembers,
    groupMembers: normalizedGroupMembers,
    activeMemberPerspectiveId: normalizedActivePerspectiveId,
    recordLabel: raw.recordLabel || 'Independent',
    startYear: Number(raw.startYear) || 2024,
    currentYear,
    currentMonth,
    currentDay,
    birthMonth,
    birthDay,
    mainGenre: raw.mainGenre || Genre.POP,
    profilePic: (typeof raw.profilePic === 'string' && raw.profilePic) ? raw.profilePic : null,
    headerPic: (typeof raw.headerPic === 'string' && raw.headerPic) ? raw.headerPic : null,
    storeBanner: (typeof raw.storeBanner === 'string' && raw.storeBanner) ? raw.storeBanner : null,
    storeTagline: raw.storeTagline || 'Official Artist Merchandise Store',
    stats: syncMainFollowers(mergedStats),
    songs: normalizedSongsForProfile,
    youtubeVideos: normalizedYouTubeVideos,
    youtubeShorts: Array.isArray(raw.youtubeShorts) ? raw.youtubeShorts.filter((x: any) => x && typeof x === 'object') : [],
    youtubeReactions: Array.isArray(raw.youtubeReactions) ? raw.youtubeReactions.filter((x: any) => x && typeof x === 'object') : [],
    youtubeSoundUsage: (raw.youtubeSoundUsage && typeof raw.youtubeSoundUsage === 'object') ? raw.youtubeSoundUsage : {},
    youtubeProfilePic: (typeof raw.youtubeProfilePic === 'string' && raw.youtubeProfilePic) ? raw.youtubeProfilePic : null,
    youtubeHeaderPic: (typeof raw.youtubeHeaderPic === 'string' && raw.youtubeHeaderPic) ? raw.youtubeHeaderPic : null,
    youtubeBio: typeof raw.youtubeBio === 'string' ? raw.youtubeBio : '',
    tiktokVideos: Array.isArray(raw.tiktokVideos) ? raw.tiktokVideos.filter((x: any) => x && typeof x === 'object') : [],
    tiktokSounds: Array.isArray(raw.tiktokSounds) ? raw.tiktokSounds.filter((x: any) => x && typeof x === 'object') : [],
    aotyUserReviews: Array.isArray(raw.aotyUserReviews) ? raw.aotyUserReviews.filter((x: any) => x && typeof x === 'object') : [],
    aotyReviewVotes: (raw.aotyReviewVotes && typeof raw.aotyReviewVotes === 'object') ? raw.aotyReviewVotes : {},
    activeAirplay: Array.isArray(raw.activeAirplay) ? raw.activeAirplay.filter((x: any) => x && typeof x === 'object') : [],
    radioStationRelationships: (raw.radioStationRelationships && typeof raw.radioStationRelationships === 'object') ? raw.radioStationRelationships : {},
    dailyStreamGains: toSafeNumArray(raw.dailyStreamGains),
    dailyAppleMusicStreamGains: toSafeNumArray(raw.dailyAppleMusicStreamGains),
    dailyAmazonMusicStreamGains: toSafeNumArray(raw.dailyAmazonMusicStreamGains),
    dailyYoutubeMusicStreamGains: toSafeNumArray(raw.dailyYoutubeMusicStreamGains),
    dailySoundCloudStreamGains: toSafeNumArray(raw.dailySoundCloudStreamGains),
    tweets: safeDeduplicateTweets(rawTweetsForMigration.filter((t: any) => {
      try {
        const contentLower = t.content ? String(t.content).toLowerCase() : '';
        // Clean up premature Billboard 200 debut/status tweets for albums that have not released yet
        if (t.id && (t.id.startsWith('cd-bb200-debut-') || t.id.startsWith('cd-bb200-status-'))) {
          if (contentLower) {
            for (let p = 0; p < normalizedProjectEntries.length; p++) {
              const [projLower, projSongs] = normalizedProjectEntries[p];
              if (contentLower.includes(projLower)) {
                const origTitle = projSongs[0]?.projectTitle;
                if (origTitle && !isAlbumReleased(normalizedSongsForProfile, origTitle, currentYear, currentMonth, currentDay, true)) {
                  return false;
                }
                break;
              }
            }
          }
        }
        // Clean up album bomb and album-specific tweets for singles
        if (t.id && (
          t.id.startsWith('cd-uk-album-top40-all-') ||
          t.id.startsWith('cd-album-top50-all-') ||
          t.id.startsWith('cd-biggest-album-debut-') ||
          t.id.startsWith('cd-weekly-albums-no1-') ||
          t.id.startsWith('cd-uk-top3-occupy-')
        )) {
          if (contentLower) {
            let matchSong: Song | undefined;
            for (let p = 0; p < normalizedProjectEntries.length; p++) {
              if (contentLower.includes(normalizedProjectEntries[p][0])) {
                matchSong = normalizedProjectEntries[p][1][0];
                break;
              }
            }
            if (!matchSong) {
              for (let sIdx = 0; sIdx < normalizedSongTitleEntries.length; sIdx++) {
                if (contentLower.includes(normalizedSongTitleEntries[sIdx][0])) {
                  matchSong = normalizedSongTitleEntries[sIdx][1];
                  break;
                }
              }
            }
            if (matchSong) {
              const projKey = String(matchSong.projectTitle || '').toLowerCase().trim();
              const projectSongs = projKey ? (songsByProjectLowerMap.get(projKey) || []) : [];
              if (projectSongs.length <= 1 || matchSong.wasSingle || matchSong.releaseType === ReleaseType.SINGLE) {
                return false;
              }
            }
          }
        }
        return true;
      } catch {
        return true;
      }
    }).map((t: any) => {
      try {
      let updatedT = { ...t };
      // Handle Fan SpotifySnapshot tweets
      const cleanT = (str?: any) => String(str || '').replace(' (Deluxe)', '').replace(' (Re-Up)', '').trim().toLowerCase();
      const isSingleTweet = Boolean(updatedT.id?.startsWith('snapshot-single-')) || updatedT.snapshotData?.type === 'song';
      const isAlbumTweet = !isSingleTweet && (Boolean(updatedT.id?.startsWith('snapshot-album-')) || updatedT.snapshotData?.type === 'album');

      if (updatedT.snapshotData && isSingleTweet) {
        // Enforce that single song tweets ALWAYS stay 1 song with the original song template
        const snapTitleClean = cleanT(updatedT.snapshotData.title);
        const matchSong = (snapTitleClean ? songsByTitleLowerMap.get(snapTitleClean) : undefined) ||
          (updatedT.id ? normalizedSongsForProfile.find((s: any) => s.id && updatedT.id.includes(s.id)) : undefined);
        const songTitle = matchSong?.title || updatedT.snapshotData.title || updatedT.snapshotData.albumSongs?.[0]?.title || 'Single';
        const songCover = matchSong?.originalCoverArt || matchSong?.coverArt || updatedT.snapshotData.coverArt || '';
        const sToday = matchSong?.dailyStreamGains?.[matchSong.dailyStreamGains.length - 1] ?? updatedT.snapshotData.dailyStreams ?? 0;
        const sTotal = matchSong?.streams ?? updatedT.snapshotData.totalStreams ?? 0;
        const sYesterday = matchSong?.dailyStreamGains && matchSong.dailyStreamGains.length > 1 ? matchSong.dailyStreamGains[matchSong.dailyStreamGains.length - 2] : 0;
        const sPct = sYesterday > 0 ? ((sToday - sYesterday) / sYesterday * 100) : (updatedT.snapshotData.percentChange ?? 100);

        updatedT.snapshotData = {
          type: 'song',
          title: songTitle,
          artistName: updatedT.snapshotData.artistName || raw.name,
          dateStr: updatedT.snapshotData.dateStr || '',
          coverArt: songCover,
          dailyStreams: sToday,
          totalStreams: sTotal,
          percentChange: typeof sPct === 'number' ? sPct : parseFloat(sPct) || 0
        };
        // Clean out any album data fields if they were ever set on a single tweet
        delete (updatedT.snapshotData as any).albumSongs;
        delete (updatedT.snapshotData as any).albumTotalStreams;
        delete (updatedT.snapshotData as any).albumDailyStreams;
        delete (updatedT.snapshotData as any).albumPercentChange;
      } else if (updatedT.snapshotData && isAlbumTweet) {
        updatedT.snapshotData.type = 'album';
        const albumTitle = updatedT.snapshotData.title;
        const canonicalAlbum = cleanT(albumTitle);

        const projectSongs = (songsByProjectLowerMap.get(canonicalAlbum) || normalizedSongsForProfile.filter((s: any) => {
          if (s.status !== 'Released') return false;
          const sProj = cleanT(s.projectTitle);
          return sProj && sProj === canonicalAlbum;
        })).filter((s: any) => s.status === 'Released').slice().sort((a: any, b: any) => {
          if (a.trackNumber && b.trackNumber) return a.trackNumber - b.trackNumber;
          return 0;
        });

        if (projectSongs.length > 1) {
          const existingMap = new Map<string, any>();
          for (const item of (updatedT.snapshotData.albumSongs || [])) {
            if (item?.title) existingMap.set(cleanT(item.title), item);
          }
          const merged = projectSongs.map((ps: any) => {
            const existingItem = existingMap.get(cleanT(ps.title));
            const sToday = ps.dailyStreamGains?.[ps.dailyStreamGains.length - 1] || 0;
            const sYesterday = ps.dailyStreamGains && ps.dailyStreamGains.length > 1 ? ps.dailyStreamGains[ps.dailyStreamGains.length - 2] : 0;
            const sPct = sYesterday > 0 ? ((sToday - sYesterday) / sYesterday * 100) : 100;
            return {
              title: ps.title,
              totalStreams: existingItem?.totalStreams ?? (ps.streams || 0),
              dailyStreams: existingItem?.dailyStreams ?? sToday,
              percentChange: existingItem?.percentChange ?? sPct
            };
          });

          updatedT.snapshotData = {
            ...updatedT.snapshotData,
            type: 'album',
            albumSongs: merged,
            albumTotalStreams: merged.reduce((sum: number, s: any) => sum + (s.totalStreams || 0), 0),
            albumDailyStreams: merged.reduce((sum: number, s: any) => sum + (s.dailyStreams || 0), 0)
          };
        } else if ((updatedT.snapshotData.albumSongs?.length || 0) <= 1 && !updatedT.id?.startsWith('snapshot-album-')) {
          const firstSongData = updatedT.snapshotData.albumSongs?.[0];
          updatedT.snapshotData = {
            type: 'song',
            title: firstSongData?.title || updatedT.snapshotData.title,
            artistName: updatedT.snapshotData.artistName || raw.name,
            dateStr: updatedT.snapshotData.dateStr || '',
            coverArt: updatedT.snapshotData.coverArt || '',
            totalStreams: firstSongData?.totalStreams ?? updatedT.snapshotData.albumTotalStreams ?? 0,
            dailyStreams: firstSongData?.dailyStreams ?? updatedT.snapshotData.albumDailyStreams ?? 0,
            percentChange: firstSongData?.percentChange ?? updatedT.snapshotData.albumPercentChange ?? 0
          };
          delete (updatedT.snapshotData as any).albumSongs;
        }
      }
      if (updatedT.media === '__ROOT_PROFILE_PIC__') {
        updatedT.media = raw.profilePic || null;
      }
      if (updatedT.headerMedia === '__ROOT_HEADER_PIC__') {
        updatedT.headerMedia = raw.headerPic || raw.profilePic || null;
      }
      
      const isHeaderTweet = (
        (updatedT.id && (
          updatedT.id.startsWith('cd-spotify-song-debut') ||
          updatedT.id.startsWith('cd-spotify-album-debut') ||
          updatedT.id.startsWith('cd-spotify-day1') ||
          updatedT.id.startsWith('cd-debut-') ||
          updatedT.id.startsWith('cd-first-day-report') ||
          updatedT.id.startsWith('cd-biggest-') ||
          updatedT.id.startsWith('cd-genre-debut') ||
          updatedT.id.startsWith('cd-country-no1') ||
          updatedT.id.startsWith('cd-top5-streak') ||
          updatedT.id.startsWith('cd-sync-sleeper') ||
          updatedT.id.startsWith('cd-gainer') ||
          updatedT.id.startsWith('cd-us-peak') ||
          updatedT.id.startsWith('cd-uk-peak') ||
          updatedT.id.startsWith('cd-uk-no1') ||
          updatedT.id.startsWith('cd-uk-top10') ||
          updatedT.id.startsWith('cd-top10-reenter') ||
          updatedT.id.startsWith('cd-uk-top3-occupy') ||
          updatedT.id.startsWith('cd-album-top50-all') ||
          updatedT.id.startsWith('cd-uk-album-top40-all') ||
          updatedT.id.startsWith('cd-us-top5-occupy') ||
          updatedT.id.startsWith('popbase-debut')
        )) ||
        (updatedT.content && (
          updatedT.content.includes('biggest debuts on Spotify') ||
          updatedT.content.includes('biggest album debuts on Spotify') ||
          updatedT.content.includes('Daily Top Songs') ||
          updatedT.content.includes('first-day streams') ||
          updatedT.content.includes('first day streams') ||
          updatedT.content.includes('first day on Spotify') ||
          updatedT.content.includes('first full day of release on Spotify') ||
          updatedT.content.includes('biggest streaming debut of all time') ||
          updatedT.content.includes('biggest debut')
        ))
      );

      if (isHeaderTweet) {
        let validRawHeader = (raw.headerPic && raw.headerPic !== raw.profilePic) ? raw.headerPic : DEFAULT_ARTIST_BANNER;
        let tweetHeader = validRawHeader;
        let tweetProfile = raw.profilePic || DEFAULT_ARTIST_BANNER;
        if (updatedT.memberId && raw.groupMembers && Array.isArray(raw.groupMembers)) {
          const m = raw.groupMembers.find((mem: any) => mem.id === updatedT.memberId);
          if (m) {
            tweetHeader = (m.headerPic && m.headerPic !== m.avatar) ? m.headerPic : validRawHeader;
            tweetProfile = m.avatar || tweetProfile;
          }
        }
        if (!tweetHeader) {
          tweetHeader = DEFAULT_ARTIST_BANNER;
        }
        updatedT.media = tweetProfile;
        updatedT.headerMedia = tweetHeader;
      }

      if (normalizedGroupMembers.length > 0) {
        const contentLower = String(updatedT.content || '').toLowerCase();
        for (const member of normalizedGroupMembers) {
          if (!member || !member.name) continue;
          const memberNameStr = String(member.name);
          const memberNameLower = memberNameStr.toLowerCase();
          const isMemberAuthor = String(updatedT.authorName || '').toLowerCase() === memberNameLower ||
            String(updatedT.authorHandle || '').toLowerCase() === memberNameLower.replace(/\s+/g, '');
          
          const mById = member.id ? (songsByMemberIdMap.get(String(member.id)) || []) : [];
          const mByArtist = songsByArtistLowerMap.get(memberNameLower) || [];
          const memberSongs = mById.length > 0 && mByArtist.length > 0 ? [...mById, ...mByArtist] : (mById.length > 0 ? mById : mByArtist);
          const isMemberSong = memberSongs.some((s: any) => {
            const st = String(s.title || '').toLowerCase();
            if (!st) return Boolean(s.id && updatedT.id?.includes(String(s.id)));
            return (
              Boolean(s.id && updatedT.id?.includes(String(s.id))) ||
              contentLower.includes(`“${st}”`) ||
              contentLower.includes(`"${st}"`) ||
              contentLower.includes(`'${st}'`) ||
              contentLower.includes(`. ${st} —`) ||
              contentLower.includes(`${st} —`)
            );
          });

          if (isMemberAuthor || isMemberSong) {
            let updatedContent = String(updatedT.content || '');
            if (resolvedArtistName && updatedContent.includes(`by ${resolvedArtistName}`) && isMemberSong) {
              updatedContent = updatedContent.replace(`by ${resolvedArtistName}`, `by ${memberNameStr}`);
            }
            if (resolvedArtistName && updatedContent.startsWith(`${resolvedArtistName}’s biggest`) && isMemberSong) {
              updatedContent = updatedContent.replace(`${resolvedArtistName}’s biggest`, `${memberNameStr}’s biggest`);
            }
            return {
              ...updatedT,
              content: updatedContent,
              memberId: member.id,
              authorName: isMemberAuthor ? memberNameStr : updatedT.authorName,
              authorHandle: isMemberAuthor ? memberNameStr.replace(/\s+/g, '').toLowerCase() : updatedT.authorHandle
            };
          }
        }

        // If it's a legacy group daily chart tweet (cd-daily-chart-), strip out any solo songs
        if (updatedT.id?.startsWith('cd-daily-chart-') && !updatedT.memberId && soloMemberSongTitlesLower.length > 0) {
          const lines = String(updatedT.content || '').split('\n');
          const filteredLines = lines.filter((line: string) => {
            const lineLower = line.toLowerCase();
            return !soloMemberSongTitlesLower.some((titleLower: string) => lineLower.includes(titleLower));
          });
          let songCounter = 1;
          const reindexedLines = filteredLines.map((line: string) => {
            if (/^\d+\.\s/.test(line)) {
              return line.replace(/^\d+\.\s/, `${songCounter++}. `);
            }
            return line;
          });
          updatedT.content = reindexedLines.join('\n');
        }
      }
      // Repair Top 10 Biggest 24-Hour YouTube Music Video Debuts tweets so all entries reflect real Day-1 debut numbers
      if (
        (updatedT.id && updatedT.id.startsWith('cd-yt-top10-debuts-')) ||
        (updatedT.content && updatedT.content.startsWith('Biggest 24-hour music video debuts by '))
      ) {
        const lines = String(updatedT.content || '').split('\n');
        const headerLine = lines[0] || '';
        const candidateMvs = updatedT.memberId
          ? officialMvsForMigration.filter(v => {
              const s = v.songId ? songsByIdMap.get(String(v.songId)) : undefined;
              return v.memberId === updatedT.memberId || s?.memberId === updatedT.memberId;
            })
          : officialMvsForMigration;

        const parsedRows: Array<{ title: string; debutViews: number }> = [];
        for (const line of lines.slice(1)) {
          const match = line.match(/^\s*\d+\.\s*"(.+?)"\s*[—-]\s*([\d.,]+[KMB]?)\s*$/i);
          if (!match) continue;
          const rowTitle = match[1].trim();
          const rowTitleLower = rowTitle.toLowerCase();
          const rowParsed = parseMvFormattedViews(match[2]) ?? 0;

          const matchedMv =
            candidateMvs.find(v => {
              const s = v.songId ? songsByIdMap.get(String(v.songId)) : undefined;
              const cleanTitle = String(s?.title || String(v.title || '').replace(/\s*\(Official Music Video\).*/i, '').replace(/\s*\(Official Video\).*/i, '')).trim();
              return cleanTitle.toLowerCase() === rowTitleLower;
            }) ||
            officialMvByTitleLower.get(rowTitleLower);

          const realDebut =
            matchedMv && typeof matchedMv.debutViews === 'number' && matchedMv.debutViews > 0
              ? matchedMv.debutViews
              : rowParsed;

          parsedRows.push({ title: rowTitle, debutViews: realDebut });
        }

        if (parsedRows.length > 0 && headerLine) {
          parsedRows.sort((a, b) => b.debutViews - a.debutViews);
          const rebuiltLines = parsedRows.map((row, idx) => `${idx + 1}. "${row.title}" — ${formatMvDebutViews(row.debutViews)}`);
          updatedT.content = `${headerLine}\n\n${rebuiltLines.join('\n')}`;
        }
      }

      return updatedT;
      } catch {
        return t;
      }
    })),
    billboardHistory: safeNormalizeChartHistory(raw.billboardHistory, false, BILLBOARD_CHART_AI_COVER),
    billboard200History: safeNormalizeChartHistory(raw.billboard200History, true, BILLBOARD_CHART_AI_COVER),
    billboardAlternativeHistory: safeNormalizeChartHistory(raw.billboardAlternativeHistory, false, BILLBOARD_CHART_AI_COVER),
    billboardAlternative200History: safeNormalizeChartHistory(raw.billboardAlternative200History, true, BILLBOARD_CHART_AI_COVER),
    billboardRapHistory: safeNormalizeChartHistory(raw.billboardRapHistory, false, BILLBOARD_CHART_AI_COVER),
    billboardRap200History: safeNormalizeChartHistory(raw.billboardRap200History, true, BILLBOARD_CHART_AI_COVER),
    billboardCountryHistory: safeNormalizeChartHistory(raw.billboardCountryHistory, false, BILLBOARD_CHART_AI_COVER),
    billboardCountry200History: safeNormalizeChartHistory(raw.billboardCountry200History, true, BILLBOARD_CHART_AI_COVER),
    billboardGlobalHistory: safeNormalizeChartHistory(raw.billboardGlobalHistory, false, BILLBOARD_CHART_AI_COVER),
    billboardGlobalExclUsHistory: safeNormalizeChartHistory(raw.billboardGlobalExclUsHistory, false, BILLBOARD_CHART_AI_COVER),
    ukSinglesHistory: safeNormalizeChartHistory(raw.ukSinglesHistory, false, UK_CHART_AI_COVER),
    ukAlbumsHistory: safeNormalizeChartHistory(raw.ukAlbumsHistory, true, UK_CHART_AI_COVER),
    billboardKoreaHistory: safeNormalizeChartHistory(raw.billboardKoreaHistory, false, BILLBOARD_CHART_AI_COVER),
    canadianHot100History: safeNormalizeChartHistory(raw.canadianHot100History, false, BILLBOARD_CHART_AI_COVER),
    canadianAlbumsHistory: safeNormalizeChartHistory(raw.canadianAlbumsHistory, true, BILLBOARD_CHART_AI_COVER),
    circleDigitalHistory: safeNormalizeChartHistory(raw.circleDigitalHistory, false, CIRCLE_CHART_LOGO),
    circleAlbumHistory: safeNormalizeChartHistory(raw.circleAlbumHistory, true, CIRCLE_CHART_LOGO),
    lastBillboardUpdateDay: Math.min(totalDays, Number(raw.lastBillboardUpdateDay) || totalDays),
    playlistPlacements: Array.isArray(raw.playlistPlacements) ? raw.playlistPlacements.filter((x: any) => x && typeof x === 'object') : [],
    merch: Array.isArray(raw.merch) ? raw.merch.filter((x: any) => x && typeof x === 'object') : [],
    tours: Array.isArray(raw.tours) ? raw.tours.filter((x: any) => x && typeof x === 'object') : [],
    concertFilms: Array.isArray(raw.concertFilms) ? raw.concertFilms.filter((x: any) => x && typeof x === 'object') : [],
    instagramPosts: Array.isArray(raw.instagramPosts) ? raw.instagramPosts.filter((x: any) => x && typeof x === 'object') : [],
    instagramStories: Array.isArray(raw.instagramStories) ? raw.instagramStories.filter((x: any) => x && typeof x === 'object') : [],
    snapchatStories: Array.isArray(raw.snapchatStories) ? raw.snapchatStories.filter((x: any) => x && typeof x === 'object') : [],
    snapchatRevenueHistory: Array.isArray(raw.snapchatRevenueHistory) ? raw.snapchatRevenueHistory : [],
    achievedMilestones: Array.isArray(raw.achievedMilestones) ? raw.achievedMilestones : [],
    activeBoosts: Array.isArray(raw.activeBoosts) ? raw.activeBoosts.filter((b: any) => {
      if (!b || typeof b !== 'object') return false;
      const bId = String(b.id || '');
      const bSource = String(b.source || '').toLowerCase();
      return (
        !bId.startsWith('quote-') &&
        !bId.startsWith('social-') &&
        !bId.startsWith('tweet-') &&
        !bId.startsWith('brag-') &&
        !bId.startsWith('humor-') &&
        !bSource.includes('quote') &&
        !bSource.includes('brag') &&
        !bSource.includes('humor') &&
        !bSource.includes('social') &&
        !bSource.includes('tweet') &&
        !bSource.includes('twitter')
      );
    }) : [],
    grammyHistory: Array.isArray(raw.grammyHistory) ? raw.grammyHistory.filter((x: any) => x && typeof x === 'object') : [],
    grammySubmissions: Array.isArray(raw.grammySubmissions) ? raw.grammySubmissions : [],
    grammyAllNominationsByYear: raw.grammyAllNominationsByYear && typeof raw.grammyAllNominationsByYear === 'object' ? raw.grammyAllNominationsByYear : {},
    grammySubmissionPendingTweet: Boolean(raw.grammySubmissionPendingTweet),
    grammySubmissionsTweetedYear: raw.grammySubmissionsTweetedYear,
    vmaHistory: Array.isArray(raw.vmaHistory) ? raw.vmaHistory.filter((x: any) => x && typeof x === 'object') : [],
    vmaSubmissions: Array.isArray(raw.vmaSubmissions) ? raw.vmaSubmissions : [],
    bbmaHistory: Array.isArray(raw.bbmaHistory) ? raw.bbmaHistory.filter((x: any) => x && typeof x === 'object') : [],
    bbmaSubmissions: Array.isArray(raw.bbmaSubmissions) ? raw.bbmaSubmissions : [],
    contract: raw.contract || undefined,
    brandDeals: Array.isArray(raw.brandDeals) ? raw.brandDeals.filter((x: any) => x && typeof x === 'object') : [],
    brandRelationships: raw.brandRelationships || {},
    fashionHistory: Array.isArray(raw.fashionHistory) ? raw.fashionHistory.filter((x: any) => x && typeof x === 'object') : [],
    festivalHistory: Array.isArray(raw.festivalHistory) ? raw.festivalHistory.filter((x: any) => x && typeof x === 'object') : [],
    bookedFestivals: Array.isArray(raw.bookedFestivals) ? raw.bookedFestivals.filter((x: any) => x && typeof x === 'object') : [],
    emails: Array.isArray(raw.emails) ? raw.emails.filter((x: any) => x && typeof x === 'object') : [],
    licensedSongs: Array.isArray(raw.licensedSongs) ? raw.licensedSongs.filter((x: any) => x && typeof x === 'object') : [],
    activeSyncDeals: Array.isArray(raw.activeSyncDeals) ? raw.activeSyncDeals.filter((x: any) => x && typeof x === 'object') : [],
    activeFilmShoot: raw.activeFilmShoot || undefined,
    completedFilms: Array.isArray(raw.completedFilms) ? raw.completedFilms.filter((x: any) => x && typeof x === 'object') : [],
    peakMonthlyListeners: (() => {
      const rawPeak = Number(raw.peakMonthlyListeners) || Number(mergedStats.monthlyListeners) || 0;
      if (mergedStats.streams > 0 && rawPeak > Math.floor(mergedStats.streams / 3.0)) {
        return Math.max(mergedStats.monthlyListeners, Math.floor(mergedStats.streams / 5.5));
      }
      return rawPeak;
    })(),
    staffMorale: typeof raw.staffMorale === 'number' ? raw.staffMorale : 100,
    trendingBrandGenre: raw.trendingBrandGenre || 'Pop',
    officeTier: raw.officeTier || 'Home Office',
    myspaceData: raw.myspaceData || undefined,
    inHiatus: Boolean(raw.inHiatus),
    hiatusDaysRemaining: Number(raw.hiatusDaysRemaining) || 0,
    hiatusTotalDays: Number(raw.hiatusTotalDays) || 0,
    hiatusType: raw.hiatusType || undefined,
    hiatusReason: raw.hiatusReason || undefined,
    totalHiatusDaysTaken: Number(raw.totalHiatusDaysTaken) || 0,
    lastHiatusReturnDay: Number(raw.lastHiatusReturnDay) || undefined,
    evergreenCatalogDailyRoyalties: Number(raw.evergreenCatalogDailyRoyalties) || 0,
    albumItunesPrices: (raw.albumItunesPrices && typeof raw.albumItunesPrices === 'object') ? raw.albumItunesPrices : {},
    lastItunesChartRanks: (raw.lastItunesChartRanks && typeof raw.lastItunesChartRanks === 'object') ? raw.lastItunesChartRanks : {},
    stationheadData: raw.stationheadData || undefined,
    mediaAppearances: Array.isArray(raw.mediaAppearances) ? raw.mediaAppearances.filter((x: any) => x && typeof x === 'object') : [],
    taxLedgerYTD: raw.taxLedgerYTD && typeof raw.taxLedgerYTD === 'object' ? raw.taxLedgerYTD : undefined,
    unfiledTaxLedger: raw.unfiledTaxLedger && typeof raw.unfiledTaxLedger === 'object' ? raw.unfiledTaxLedger : null,
    taxHistory: Array.isArray(raw.taxHistory) ? raw.taxHistory.filter((x: any) => x && typeof x === 'object') : [],
    pendingTaxStatement: raw.pendingTaxStatement && typeof raw.pendingTaxStatement === 'object' ? raw.pendingTaxStatement : null,
    lastTaxYearFiled: typeof raw.lastTaxYearFiled === 'number' ? raw.lastTaxYearFiled : undefined,
  };

  if ((raw as any)._isMinimalFallback === true) {
    (validProfile as any)._isMinimalFallback = true;
  }

  return validProfile;
}

const sanitizeSlotsForStorage = (slotsData: SaveSlotData[]): SaveSlotData[] => {
  return slotsData.map(slot => {
    if (slot.isEmpty || !slot.artist) return slot;
    return {
      ...slot,
      artist: sanitizeProfileForExport(slot.artist)
    };
  });
};

const loadInitialSlots = (): SaveSlotData[] => {
  try {
    const saved = localStorage.getItem('agora_slots');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return [0, 1, 2].map(id => {
          try {
            const found = parsed.find((s: any) => s && s.id === id);
            if (found && typeof found === 'object') {
              const validArtist = found.artist ? ensureValidArtist(found.artist) : null;
              return {
                id,
                isEmpty: found.isEmpty ?? (!validArtist),
                artist: validArtist,
                lastPlayed: found.lastPlayed || null
              };
            }
          } catch (slotErr) {
            console.warn(`Failed to validate localStorage slot ${id}:`, slotErr);
          }
          return { id, isEmpty: true };
        });
      }
    }
  } catch (e) {
    console.error("Error reading agora_slots from localStorage:", e);
  }
  return INITIAL_SLOTS;
};

const App: React.FC = () => {
  const initialSlotsRef = useRef<SaveSlotData[] | null>(null);
  if (initialSlotsRef.current === null) {
    initialSlotsRef.current = loadInitialSlots();
  }

  const [slots, setSlots] = useState<SaveSlotData[]>(() => initialSlotsRef.current!);
  const [activeSlotId, setActiveSlotId] = useState<number | null>(() => {
    try {
      const saved = localStorage.getItem('agora_active_slot_id');
      const parsedId = saved !== null ? parseInt(saved, 10) : null;
      if (parsedId !== null && !isNaN(parsedId) && parsedId >= 0 && parsedId <= 2) {
        return parsedId;
      }
    } catch (e) {}
    return null;
  });

  const [view, setView] = useState<AppState>(() => {
    try {
      const saved = localStorage.getItem('agora_view') as AppState;
      const initialSlots = initialSlotsRef.current || INITIAL_SLOTS;
      const savedSlotId = localStorage.getItem('agora_active_slot_id');
      const parsedSlotId = savedSlotId !== null ? parseInt(savedSlotId, 10) : null;
      const matched = parsedSlotId !== null ? initialSlots.find(s => s.id === parsedSlotId && !s.isEmpty && s.artist) : undefined;
      const isMinimalStub = Boolean(matched?.artist && (matched.artist as any)._isMinimalFallback);
      if (saved === 'MODE_SELECT' || saved === 'CREATION') return saved;
      if (saved && (saved === 'HOME' || saved === 'CONTRACT') && matched && !isMinimalStub) {
        return 'HOME';
      }
    } catch (e) {}
    return 'SAVES';
  });

  const [activeFestivalId, setActiveFestivalId] = useState<string | null>(() => {
    try {
      return localStorage.getItem('agora_active_festival_id');
    } catch {
      return null;
    }
  });
  const [notifications, setNotifications] = useState<any[]>([]);

  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [supabaseUid, setSupabaseUid] = useState<string | null>(null);
  const [isLoadingSlots, setIsLoadingSlots] = useState<boolean>(false);
  const [isStorageReady, setIsStorageReady] = useState<boolean>(false);
  const [pendingChallengeServer, setPendingChallengeServer] = useState<ChallengeServerInfo | null>(null);

  const challengeSessionUid = isSupabaseConfigured ? supabaseUid : user?.uid || null;
  const challengeSessionUidRef = useRef<string | null>(challengeSessionUid);
  challengeSessionUidRef.current = challengeSessionUid;

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    return onSupabaseAuthChange((uid) => setSupabaseUid(uid));
  }, []);

  useEffect(() => {
    return initStartupVoiceGreeting();
  }, []);

  const currentArtist = activeSlotId !== null ? slots.find(s => s.id === activeSlotId)?.artist : null;

  const slotsRef = useRef<SaveSlotData[]>(slots);
  slotsRef.current = slots;

  const activeSlotIdRef = useRef<number | null>(activeSlotId);
  activeSlotIdRef.current = activeSlotId;

  const userRef = useRef<FirebaseUser | null>(user);
  userRef.current = user;

  const viewRef = useRef<AppState>(view);
  viewRef.current = view;

  const isStorageReadyRef = useRef<boolean>(isStorageReady);
  isStorageReadyRef.current = isStorageReady;

  const storageInitPromiseRef = useRef<Promise<void> | null>(null);
  const userModifiedSlotsRef = useRef<Set<number>>(new Set());

  // Restore 100% full career saves from IndexedDB on startup and refresh
  useEffect(() => {
    let isMounted = true;
    const initializeStorage = async () => {
      try {
        let forceSavesMenu = false;
        try {
          if (sessionStorage.getItem('agora_force_saves_menu') === '1') {
            forceSavesMenu = true;
            sessionStorage.removeItem('agora_force_saves_menu');
          }
        } catch {}

        const idbSlots = await loadSlotsFromIDB();
        const idbActiveSlot = await loadMetaFromIDB<number>('agora_active_slot_id');
        const idbView = await loadMetaFromIDB<AppState>('agora_view');

        if (forceSavesMenu) {
          saveMetaToIDB('agora_view', 'SAVES').catch(() => {});
          saveMetaToIDB('agora_active_slot_id', null).catch(() => {});
        }

        const localSlots = loadInitialSlots();
        let localActiveSlotStr: string | null = null;
        let localView: AppState | null = null;
        try {
          localActiveSlotStr = localStorage.getItem('agora_active_slot_id');
          localView = localStorage.getItem('agora_view') as AppState;
        } catch {}
        const localActiveSlot = localActiveSlotStr !== null ? parseInt(localActiveSlotStr, 10) : null;

        // Merge IDB slots and local slots per-slot with crash isolation and respect user modifications
        let bestSlots: SaveSlotData[] = idbSlots || localSlots;
        const idbFailedSlotIds = new Set<number>();
        if (idbSlots) {
          for (const iSlot of idbSlots) {
            if (iSlot && (iSlot as any)._idbLoadFailed) {
              idbFailedSlotIds.add(iSlot.id);
            }
          }
        }
        if (idbSlots && localSlots) {
          bestSlots = [0, 1, 2].map(id => {
            try {
              const iSlot = idbSlots.find(s => s.id === id);
              const lSlot = localSlots.find(s => s.id === id);
              const iFailed = Boolean(iSlot && (iSlot as any)._idbLoadFailed);
              if (iFailed) {
                // Keep any local preview/save if present, but ALWAYS preserve _idbLoadFailed so autosave never wipes IDB chunks
                if (lSlot && !lSlot.isEmpty && lSlot.artist) {
                  return { ...lSlot, _idbLoadFailed: true } as any;
                }
                return { id, isEmpty: true, lastPlayed: iSlot?.lastPlayed || null, _idbLoadFailed: true } as any;
              }
              if (!iSlot || iSlot.isEmpty || !iSlot.artist) return lSlot || { id, isEmpty: true };
              if (!lSlot || lSlot.isEmpty || !lSlot.artist) return iSlot;
              const merged = mergeArtistProfiles(iSlot.artist, lSlot.artist);
              return {
                id,
                isEmpty: !merged,
                artist: merged,
                lastPlayed: iSlot.lastPlayed || lSlot.lastPlayed || null
              };
            } catch (mergeErr) {
              console.warn(`Startup merge failed for slot ${id}, keeping primary:`, mergeErr);
              return idbSlots.find(s => s.id === id) || localSlots.find(s => s.id === id) || { id, isEmpty: true };
            }
          });
        }

        const currentMemorySlots = slotsRef.current;
        const validSlots = [0, 1, 2].map(id => {
          if (userModifiedSlotsRef.current.has(id)) {
            const existingInMem = currentMemorySlots.find(m => m.id === id);
            if (existingInMem) return existingInMem;
          }
          const s = bestSlots.find(b => b.id === id) || { id, isEmpty: true };
          const sFailed = Boolean((s as any)._idbLoadFailed || idbFailedSlotIds.has(id));
          if (s.isEmpty || !s.artist) {
            return sFailed
              ? ({ id, isEmpty: true, lastPlayed: s.lastPlayed || null, _idbLoadFailed: true } as any)
              : { id, isEmpty: true };
          }
          try {
            const valid = ensureValidArtist(s.artist);
            const resultSlot: any = {
              id,
              isEmpty: !valid,
              artist: valid,
              lastPlayed: s.lastPlayed || null
            };
            if (sFailed) resultSlot._idbLoadFailed = true;
            return resultSlot as SaveSlotData;
          } catch (slotErr) {
            console.warn(`Startup validation failed for slot ${id}, keeping raw save:`, slotErr);
            const resultSlot: any = {
              id,
              isEmpty: false,
              artist: s.artist,
              lastPlayed: s.lastPlayed || null
            };
            if (sFailed) resultSlot._idbLoadFailed = true;
            return resultSlot as SaveSlotData;
          }
        });

        if (!isMounted) return;

        // Tell IndexedDB layer these freshly hydrated slots are already persisted on disk so boot doesn't immediately re-write huge saves
        if (idbSlots) {
          markSlotsPersistedInIDB(
            validSlots.filter(vs => {
              if ((vs as any)._idbLoadFailed) return false;
              if (vs.artist && (vs.artist as any)._isMinimalFallback) return false;
              const iSlot = idbSlots.find(i => i.id === vs.id);
              const lSlot = localSlots.find(l => l.id === vs.id);
              // Only mark as already persisted if it came from IDB (not upgraded from a fuller localStorage save)
              return Boolean(iSlot && (iSlot.isEmpty ? vs.isEmpty : (!vs.isEmpty && (!lSlot || lSlot.isEmpty || !lSlot.artist || (lSlot.artist as any)._isMinimalFallback || toRealCalendarDays({ year: iSlot.artist?.currentYear || 0, month: iSlot.artist?.currentMonth || 0, day: iSlot.artist?.currentDay || 0 }) >= toRealCalendarDays({ year: lSlot.artist?.currentYear || 0, month: lSlot.artist?.currentMonth || 0, day: lSlot.artist?.currentDay || 0 })))));
            })
          );
        }

        slotsRef.current = validSlots;
        setSlots(validSlots);

        if (forceSavesMenu) {
          setActiveSlotId(null);
          activeSlotIdRef.current = null;
          setView('SAVES');
          viewRef.current = 'SAVES';
        } else {
          // Determine activeSlotId
          let targetSlotId = activeSlotIdRef.current;
          if (targetSlotId === null) {
            if (typeof idbActiveSlot === 'number' && idbActiveSlot >= 0 && idbActiveSlot <= 2) {
              targetSlotId = idbActiveSlot;
            } else if (localActiveSlot !== null && !isNaN(localActiveSlot) && localActiveSlot >= 0 && localActiveSlot <= 2) {
              targetSlotId = localActiveSlot;
            }
          }

          if (targetSlotId !== null) {
            const matchedSlot = validSlots.find(s => s.id === targetSlotId);
            const isMinimalStub = Boolean(matchedSlot?.artist && (matchedSlot.artist as any)._isMinimalFallback);
            const isFailedSlot = Boolean(matchedSlot && (matchedSlot as any)._idbLoadFailed);
            if (matchedSlot && !matchedSlot.isEmpty && matchedSlot.artist && !isMinimalStub && !isFailedSlot) {
              setActiveSlotId(targetSlotId);
              activeSlotIdRef.current = targetSlotId;
              const targetView = idbView || localView || 'HOME';
              if (targetView === 'HOME' || targetView === 'CONTRACT') {
                setView('HOME');
              }
            } else if (isMinimalStub || isFailedSlot) {
              setActiveSlotId(null);
              activeSlotIdRef.current = null;
              setView('SAVES');
            }
          }
        }
      } catch (err) {
        console.warn("Storage initialization error:", err);
      } finally {
        isStorageReadyRef.current = true;
        if (isMounted) {
          setIsStorageReady(true);
        }
      }
    };

    const initPromise = initializeStorage();
    storageInitPromiseRef.current = initPromise;

    return () => {
      isMounted = false;
    };
  }, []);

  const estimateApproxJsonSize = (val: any, seen = new WeakSet<object>(), depth = 0): number => {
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
        total += estimateApproxJsonSize(val[i], seen, depth + 1) + 1;
        if (total > 4200000) return total;
      }
      return total;
    }
    const keys = Object.keys(val);
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      total += k.length + 4 + estimateApproxJsonSize(val[k], seen, depth + 1);
      if (total > 4200000) return total;
    }
    return total;
  };

  const toMinimalSlotFallback = (s: SaveSlotData): SaveSlotData => {
    if (s.isEmpty || !s.artist) return { id: s.id, isEmpty: true };
    return {
      id: s.id,
      isEmpty: false,
      lastPlayed: s.lastPlayed,
      artist: {
        _isMinimalFallback: true,
        name: s.artist.name,
        mainGenre: s.artist.mainGenre,
        groupType: s.artist.groupType,
        members: s.artist.members,
        activeMemberPerspectiveId: s.artist.activeMemberPerspectiveId,
        groupMembers: (s.artist.groupMembers || []).map(m => ({
          ...m,
          avatar: (m.avatar && !m.avatar.startsWith('data:')) ? m.avatar : null,
          headerPic: (m.headerPic && !m.headerPic.startsWith('data:')) ? m.headerPic : null
        })),
        currentYear: s.artist.currentYear,
        currentMonth: s.artist.currentMonth,
        currentDay: s.artist.currentDay,
        stats: s.artist.stats,
        profilePic: (s.artist.profilePic && !s.artist.profilePic.startsWith('data:')) ? s.artist.profilePic : null
      } as any
    };
  };

  const saveLocalSlotsImmediate = async (slotsToSave: SaveSlotData[], forceIDB = false): Promise<boolean> => {
    // 1. Save full non-fallback, non-failed slots to IndexedDB (never clobber full IDB data with minimal stubs or failed-load placeholders)
    const idbSafeSlots = slotsToSave.filter(
      s => !(s as any)?._idbLoadFailed && (s.isEmpty || !s.artist || !(s.artist as any)._isMinimalFallback)
    );
    const hasOnlySkipped = idbSafeSlots.length === 0 && slotsToSave.some(s => (s as any)?._idbLoadFailed || (!s.isEmpty && s.artist));
    const idbWritePromise = hasOnlySkipped
      ? Promise.resolve(false)
      : saveSlotsToIDB(idbSafeSlots, forceIDB).catch(() => false);

    // 2. Also save activeSlotId and current view to IndexedDB metadata
    if (activeSlotIdRef.current !== null) {
      saveMetaToIDB('agora_active_slot_id', activeSlotIdRef.current).catch(() => {});
    }
    saveMetaToIDB('agora_view', viewRef.current).catch(() => {});

    // 3. Save to localStorage without cloning 30MB+ profiles when quota (4MB) would reject it
    try {
      if (estimateApproxJsonSize(slotsToSave) <= 4000000) {
        const sanitized = sanitizeSlotsForStorage(slotsToSave);
        localStorage.setItem('agora_slots', safeJsonStringify(sanitized));
        return idbWritePromise;
      }
    } catch {}

    // Keep smaller slots intact in localStorage and only minimize oversized slots (>1.2MB)
    try {
      let runningBudget = 3400000;
      const selective = slotsToSave.map(s => {
        if (s.isEmpty || !s.artist) return { id: s.id, isEmpty: true };
        const approx = estimateApproxJsonSize(s);
        if (approx <= 1200000 && runningBudget - approx > 0) {
          runningBudget -= approx;
          return { ...s, artist: sanitizeProfileForExport(s.artist) };
        }
        return toMinimalSlotFallback(s);
      });
      localStorage.setItem('agora_slots', safeJsonStringify(selective));
      return idbWritePromise;
    } catch {}

    try {
      const minimal = slotsToSave.map(toMinimalSlotFallback);
      localStorage.setItem('agora_slots', safeJsonStringify(minimal));
    } catch {
      // Storage quota full in localStorage, but IndexedDB already safely saved everything!
    }

    return idbWritePromise;
  };

  // Sync state and slots to localStorage & IndexedDB
  useEffect(() => {
    try {
      localStorage.setItem('agora_view', view);
    } catch {}
    saveMetaToIDB('agora_view', view).catch(() => {});
  }, [view]);

  useEffect(() => {
    if (activeSlotId !== null) {
      try {
        localStorage.setItem('agora_active_slot_id', activeSlotId.toString());
      } catch {}
      saveMetaToIDB('agora_active_slot_id', activeSlotId).catch(() => {});
    } else {
      try {
        localStorage.removeItem('agora_active_slot_id');
      } catch {}
      saveMetaToIDB('agora_active_slot_id', null).catch(() => {});
    }
  }, [activeSlotId]);

  useEffect(() => {
    try {
      if (activeFestivalId !== null) {
        localStorage.setItem('agora_active_festival_id', activeFestivalId);
      } else {
        localStorage.removeItem('agora_active_festival_id');
      }
    } catch {}
  }, [activeFestivalId]);

  // Debounced Local Storage sync (650ms) to avoid overlapping chunked saves during rapid clicks on large careers
  useEffect(() => {
    if (!isStorageReady) return;
    const timer = setTimeout(() => {
      saveLocalSlotsImmediate(slots);
    }, 650);
    return () => clearTimeout(timer);
  }, [slots, isStorageReady]);

  // Ensure latest slots are saved immediately if user leaves, blurs, or switches tabs
  useEffect(() => {
    const handleImmediateSave = () => {
      if (isStorageReadyRef.current && slotsRef.current && slotsRef.current.length > 0) {
        saveLocalSlotsImmediate(slotsRef.current);
        if (userRef.current && activeSlotIdRef.current !== null) {
          const currentSlot = slotsRef.current.find(s => s.id === activeSlotIdRef.current);
          if (currentSlot && !currentSlot.isEmpty && currentSlot.artist) {
            saveUserSlot(userRef.current.uid, activeSlotIdRef.current, currentSlot).catch(() => {});
          }
        }
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        handleImmediateSave();
      }
    };

    window.addEventListener('beforeunload', handleImmediateSave);
    window.addEventListener('pagehide', handleImmediateSave);
    window.addEventListener('blur', handleImmediateSave);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.removeEventListener('beforeunload', handleImmediateSave);
      window.removeEventListener('pagehide', handleImmediateSave);
      window.removeEventListener('blur', handleImmediateSave);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  // Auth State Listener with smart merge to prevent active game session or IndexedDB clobbering
  useEffect(() => {
    let isMounted = true;
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (!isMounted) return;
      setUser(currentUser);

      // Always wait for IndexedDB initialization to complete before inspecting or merging slots
      if (storageInitPromiseRef.current) {
        try {
          await storageInitPromiseRef.current;
        } catch {}
      }
      if (!isMounted) return;

      if (currentUser) {
        setIsLoadingSlots(true);
        try {
          const dbSlots = await getUserSlots(currentUser.uid);
          if (!isMounted) return;

          const currentLocalSlots = slotsRef.current.length > 0 ? slotsRef.current : loadInitialSlots();
          const mergedSlots = dbSlots.map((dbSlot, idx) => {
            const localSlot = currentLocalSlots.find(s => s.id === dbSlot.id) || currentLocalSlots[idx];
            if (userModifiedSlotsRef.current.has(dbSlot.id) && localSlot) {
              return localSlot;
            }
            try {
              const normalizedDbArtist = (!dbSlot.isEmpty && dbSlot.artist) ? ensureValidArtist(dbSlot.artist) : null;
              const safeDbSlot: SaveSlotData = {
                id: dbSlot.id,
                isEmpty: !normalizedDbArtist,
                artist: normalizedDbArtist,
                lastPlayed: dbSlot.lastPlayed || null,
              };
              if (!localSlot || localSlot.isEmpty || !localSlot.artist) {
                if (localSlot && (localSlot as any)._idbLoadFailed && (safeDbSlot.isEmpty || !safeDbSlot.artist)) {
                  return localSlot;
                }
                return safeDbSlot;
              }
              if (safeDbSlot.isEmpty || !safeDbSlot.artist) {
                return localSlot;
              }
              // Both have artist: union-merge chart histories, songs, and retain maximum progress
              const mergedRaw = mergeArtistProfiles(localSlot.artist, safeDbSlot.artist);
              const merged = mergedRaw ? ensureValidArtist(mergedRaw) : null;
              return {
                id: safeDbSlot.id,
                isEmpty: !merged,
                artist: merged,
                lastPlayed: localSlot.lastPlayed || safeDbSlot.lastPlayed || null
              };
            } catch (slotMergeErr) {
              console.warn(`Cloud merge failed for slot ${dbSlot.id}, preserving local:`, slotMergeErr);
              return localSlot || { id: dbSlot.id, isEmpty: true };
            }
          });

          // Always protect active slot in memory from being overwritten while player is active
          if (activeSlotIdRef.current !== null) {
            const currentActive = slotsRef.current.find(s => s.id === activeSlotIdRef.current);
            if (currentActive && !currentActive.isEmpty && currentActive.artist) {
              const activeIdx = mergedSlots.findIndex(s => s.id === activeSlotIdRef.current);
              if (activeIdx !== -1) {
                mergedSlots[activeIdx] = currentActive;
              }
            }
          }

          slotsRef.current = mergedSlots;
          setSlots(mergedSlots);
          saveLocalSlotsImmediate(mergedSlots);

          // Upload any valid full slots where local had more recent progress
          mergedSlots.forEach(s => {
            if (!s.isEmpty && s.artist && !(s as any)._idbLoadFailed && !(s.artist as any)._isMinimalFallback) {
              saveUserSlot(currentUser.uid, s.id, s).catch(() => {});
            }
          });
        } catch (err) {
          console.error("Error loading user slots from cloud:", err);
          if (isMounted && (!slotsRef.current || slotsRef.current.every(s => s.isEmpty || !s.artist))) {
            const localSlots = loadInitialSlots();
            slotsRef.current = localSlots;
            setSlots(localSlots);
          }
        } finally {
          if (isMounted) setIsLoadingSlots(false);
        }
      } else {
        // User not logged into Firebase: initializeStorage already hydrated slotsRef.current from IDB/localStorage.
        // Only fall back to localSlots if nothing was loaded yet, and NEVER overwrite IDB with startup reads.
        if (!slotsRef.current || !slotsRef.current.some(s => !s.isEmpty && s.artist)) {
          const localSlots = loadInitialSlots();
          if (isMounted && localSlots.some(s => !s.isEmpty && s.artist)) {
            slotsRef.current = localSlots;
            setSlots(localSlots);
          }
        }
        if (isMounted) setIsLoadingSlots(false);
      }
    });
    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, []);

  // Safety Timeout: Never let isLoadingSlots remain true indefinitely
  useEffect(() => {
    if (isLoadingSlots) {
      const timer = setTimeout(() => {
        setIsLoadingSlots(false);
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [isLoadingSlots]);

  // Safeguard: Only reset to SAVES if storage is ready and slot is genuinely non-existent and empty
  useEffect(() => {
    if (isStorageReady && !isLoadingSlots && view !== 'SAVES' && view !== 'MODE_SELECT' && view !== 'CREATION') {
      if (!currentArtist) {
        const localSlots = slotsRef.current.length > 0 ? slotsRef.current : loadInitialSlots();
        const match = activeSlotId !== null ? localSlots.find(s => s.id === activeSlotId)?.artist : null;
        if (match) {
          setSlots(localSlots);
        } else {
          setView('SAVES');
          setActiveSlotId(null);
        }
      }
    }
  }, [isStorageReady, isLoadingSlots, view, activeSlotId, slots, currentArtist]);

  // Sync slots to cloud when they change locally (debounced 2s for authenticated users to avoid spamming network on rapid clicks)
  useEffect(() => {
    if (user && !isLoadingSlots) {
      const timer = setTimeout(() => {
        const currentSlots = slotsRef.current;
        const currentUid = userRef.current?.uid;
        if (!currentUid) return;
        currentSlots.forEach(async (slot) => {
          if ((slot as any)?._idbLoadFailed || (slot.artist && (slot.artist as any)._isMinimalFallback)) return;
          try {
            await saveUserSlot(currentUid, slot.id, slot);
          } catch (err) {
            console.error("Failed to auto-save slot:", slot.id, err);
          }
        });
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [slots, user, isLoadingSlots]);


  const handleDeleteSlot = async (slotId: number) => {
    userModifiedSlotsRef.current.add(slotId);
    clearPersistedRefForSlot(slotId);
    const baseSlots = slotsRef.current && slotsRef.current.length > 0 ? slotsRef.current : slots;
    const deletedSlot = baseSlots.find(s => s.id === slotId);
    const deletedServerCode = deletedSlot?.artist?.challengeServer?.code;
    const updatedSlots = baseSlots.map(slot => 
      slot.id === slotId ? { id: slotId, isEmpty: true } : slot
    );
    slotsRef.current = updatedSlots;
    setSlots(updatedSlots);
    await saveLocalSlotsImmediate(updatedSlots);

    if (activeSlotIdRef.current === slotId) {
      setActiveSlotId(null);
      setView('SAVES');
    }

    if (deletedServerCode && challengeSessionUidRef.current) {
      removeChallengePlayer(challengeSessionUidRef.current, deletedServerCode, deletedSlot?.artist?.name).catch(() => {});
    }
    if (userRef.current) {
      try {
        await saveUserSlot(userRef.current.uid, slotId, { id: slotId, isEmpty: true });
      } catch (err) {
        console.error("Failed to delete slot from cloud:", err);
      }
    }
  };

  const addNotification = (title: string, message: string, type: 'Chart' | 'Award' | 'System') => {
    const newNotif = {
      id: Math.random().toString(36).substring(2, 9),
      title,
      message,
      type,
      timestamp: Date.now()
    };
    setNotifications(prev => [newNotif, ...prev].slice(0, 5));
    setTimeout(() => {
      setNotifications(prev => prev.filter(n => n.id !== newNotif.id));
    }, 5000);
  };

  const generateBillboardChart = (artist: ArtistProfile, dayCount: number, currentYear: number, currentMonth: number, currentDay: number, genreFilter?: Genre, isGlobal?: boolean, isUk?: boolean, isGlobalExclUs?: boolean, isKorea?: boolean, isCanada?: boolean): BillboardHistory => {
    ensureCompetitorReleases(dayCount);
    const weekDate = `${MONTHS[currentMonth] || 'Jan'} ${currentDay}, ${currentYear}`;
    const billboardHistory = isUk
      ? (artist.ukSinglesHistory || [])
      : isCanada
        ? (artist.canadianHot100History || [])
        : isGlobalExclUs
          ? (artist.billboardGlobalExclUsHistory || [])
          : isGlobal
            ? (artist.billboardGlobalHistory || [])
            : isKorea
              ? (artist.billboardKoreaHistory || [])
              : genreFilter === Genre.ALTERNATIVE 
                ? (artist.billboardAlternativeHistory || []) 
                : genreFilter === Genre.RAP 
                  ? (artist.billboardRapHistory || []) 
                  : genreFilter === Genre.COUNTRY
                    ? (artist.billboardCountryHistory || [])
                    : (artist.billboardHistory || []);
    const prevChart = billboardHistory.length > 0 ? billboardHistory[billboardHistory.length - 1] : null;

    const prevEntryMap = new Map<string, BillboardEntry>();
    if (prevChart && Array.isArray(prevChart.entries)) {
      for (const e of prevChart.entries) {
        if (e && e.songId) prevEntryMap.set(e.songId, e);
      }
    }

    const latestHistoricalMap = new Map<string, BillboardEntry>();
    for (let i = 0; i < billboardHistory.length; i++) {
      const hEntries = billboardHistory[i]?.entries;
      if (!Array.isArray(hEntries)) continue;
      for (const entry of hEntries) {
        if (entry && entry.songId) latestHistoricalMap.set(entry.songId, entry);
      }
    }

    const getHistoricalData = (songId: string) => latestHistoricalMap.get(songId) || null;

    const isGenreChart = !!genreFilter;
    const playerEntries: BillboardEntry[] = (artist.songs || [])
      .filter(s => s && s.status === 'Released' && (!genreFilter || matchesGenreFilter(s.genre, genreFilter)))
      .map((s): BillboardEntry | null => {
        const relDate = normalizeGameDate(s.originalReleaseDate) || normalizeGameDate(s.releaseDate);
        let daysOut = 0;
        if (relDate) {
          const relTotal = toRealCalendarDays(relDate);
          const currentTotal = toRealCalendarDays({ year: currentYear, month: currentMonth, day: currentDay });
          daysOut = Math.max(0, currentTotal - relTotal);
        }

        // Must have at least 7 days of tracking (Friday to Thursday) to debut on the next Friday's chart.
        if (daysOut < 7) return null;

        const historical = getHistoricalData(s.id);
        const isDebutWeek = !historical && daysOut < 14;
        
        // TRACKING WEEK LOGIC: Look back at the completed Friday-Thursday window (last 7 days before today)
        const trackingWeekSpotify = (s.dailyStreamGains || []).slice(-8, -1).reduce((a, b) => a + b, 0);
        const trackingWeekApple = (s.dailyAppleMusicStreamGains || []).slice(-8, -1).reduce((a, b) => a + b, 0);
        const trackingWeekAmazon = (s.dailyAmazonMusicStreamGains || []).slice(-8, -1).reduce((a, b) => a + b, 0);
        const trackingWeekYoutube = (s.dailyYoutubeMusicStreamGains || []).slice(-8, -1).reduce((a, b) => a + b, 0);
        const trackingWeekSoundCloud = (s.dailySoundCloudStreamGains || []).slice(-8, -1).reduce((a, b) => a + b, 0);

        // Remix / Multi-version combination rollup
        let remixWeeklyStreams = 0;
        let remixWeeklySales = 0;
        let remixPaidStreams = 0;
        let remixAdStreams = 0;
        let remixVideoStreams = 0;
        const activeRemixList: string[] = [];

        if (Array.isArray(s.remixVersions) && s.remixVersions.length > 0) {
          s.remixVersions.forEach(r => {
            if (!r) return;
            const rStreams = (r.dailyStreamGains || []).slice(-8, -1).reduce((a, b) => a + b, 0);
            const rSales = (r.dailySalesGains || []).slice(-8, -1).reduce((a, b) => a + b, 0);
            remixWeeklyStreams += rStreams;
            remixWeeklySales += rSales;
            remixPaidStreams += Math.round(rStreams * 0.60);
            remixAdStreams += Math.round(rStreams * 0.30);
            remixVideoStreams += Math.round(rStreams * 0.10);
            activeRemixList.push(`${r.title || 'Remix'} (${r.versionType || 'Remix'})`);
          });
        }

        // TIERED STREAMING MODEL (Billboard Weighted Points Model):
        // Paid/Subscription: Apple Music (100%) + Spotify Premium (~65%) + Amazon (~50%)
        const rawPaidAudio = trackingWeekApple + (trackingWeekSpotify * 0.65) + (trackingWeekAmazon * 0.50) + remixPaidStreams;
        // Ad-Supported: Spotify Free (~35%) + Amazon Free (~50%)
        const rawAdAudio = (trackingWeekSpotify * 0.35) + (trackingWeekAmazon * 0.50) + remixAdStreams;
        // Programmed / Video: YouTube Music + SoundCloud (x0.8)
        const rawVideoStreams = trackingWeekYoutube + (trackingWeekSoundCloud * 0.8) + remixVideoStreams;

        let effectiveRegionMult = 0.27;
        if (isCanada) {
          effectiveRegionMult = getAdjustedPlayerFactor(s, 'Canada', 0.12, artist);
          const hasHotHitsCanada = (artist.playlistPlacements || []).some(
            p => p.songId === s.id && p.playlistName === 'Hot Hits Canada'
          );
          if (hasHotHitsCanada) {
            effectiveRegionMult = Math.min(0.50, effectiveRegionMult * 1.18);
          }
        } else {
          const isCountrySong = (s.genre as any) === Genre.COUNTRY || (s.genre as any) === 'Country' || (genreFilter as any) === Genre.COUNTRY;
          let defaultRegionMult = isGlobal ? 1.0 : isGlobalExclUs ? 0.73 : isUk ? 0.12 : isKorea ? 0.08 : 0.27;
          if (isCountrySong) {
            if (!isGlobal && !isGlobalExclUs && !isUk && !isKorea) {
              // Country music performs best in the USA! Massive 65% domestic streaming share
              defaultRegionMult = 0.65;
            } else if (isGlobalExclUs) {
              defaultRegionMult = 0.35;
            } else if (isUk) {
              defaultRegionMult = 0.05;
            } else if (isKorea) {
              defaultRegionMult = 0.02;
            }
          }
          effectiveRegionMult = defaultRegionMult;
          if (!isGlobal && !isGlobalExclUs) {
            const targetRegion = isUk ? 'UK' : isKorea ? 'South Korea' : 'USA';
            const appliedBoostKeys = new Set<string>();
            (artist.activeBoosts || []).forEach(b => {
              const isSongMatch = b.songId && b.songId === s.id;
              const isAlbumMatch = b.albumTitle && s.projectTitle && b.albumTitle.toLowerCase() === s.projectTitle.toLowerCase();
              const isGeneralMatch = !b.songId && !b.albumTitle;
              if ((isSongMatch || isAlbumMatch || isGeneralMatch) && (!b.type || b.type === 'Stream')) {
                const bTarget = normalizeCountryName(b.targetCountry || b.country);
                if (bTarget === targetRegion) {
                  const dedupeKey = b.source ? `${b.source}-${bTarget}` : (b.songId || b.id);
                  if (!appliedBoostKeys.has(dedupeKey)) {
                    appliedBoostKeys.add(dedupeKey);
                    effectiveRegionMult *= toSafeNum(b.multiplier, 1);
                  }
                }
              }
            });

            // UK radio stations actively support streaming exposure for the UK singles chart
            if (isUk) {
              const hasUkRadio = (artist.activeAirplay || []).some(a => {
                if (a.songId !== s.id) return false;
                const st = RADIO_STATIONS.find(r => r.id === a.stationId);
                return st ? (st.country === 'UK' || st.country === 'United Kingdom') : false;
              });
              if (hasUkRadio) {
                effectiveRegionMult *= 1.25;
              }
            }
          }
        }
        const regionMult = effectiveRegionMult;
        const weeklyPaidStreams = Math.round(rawPaidAudio * effectiveRegionMult);
        const weeklyAdStreams = Math.round(rawAdAudio * effectiveRegionMult);
        const weeklyVideoStreams = Math.round(rawVideoStreams * effectiveRegionMult);
        const weeklyStreamsForChart = weeklyPaidStreams + weeklyAdStreams + weeklyVideoStreams;

        // Sales
        let baseWeeklySales = 0;
        if (isGlobalExclUs) {
          const globalSalesList = s.dailySalesGains || [];
          const usaSalesList = s.dailyUsaSalesGains || [];
          const gSales = (isDebutWeek && daysOut < 14) ? globalSalesList.slice(0, -1).reduce((a, b) => a + b, 0) : globalSalesList.slice(-8, -1).reduce((a, b) => a + b, 0);
          const uSales = (isDebutWeek && daysOut < 14) ? usaSalesList.slice(0, -1).reduce((a, b) => a + b, 0) : usaSalesList.slice(-8, -1).reduce((a, b) => a + b, 0);
          baseWeeklySales = Math.max(0, gSales - uSales);
          if (baseWeeklySales === 0 && gSales > 0) {
            baseWeeklySales = Math.round(gSales * 0.73);
          }
        } else {
          const canadaSalesList = (s.dailyCanadaSalesGains && s.dailyCanadaSalesGains.length > 0)
            ? s.dailyCanadaSalesGains
            : (s.dailySalesGains || []).map(g => Math.round(g * effectiveRegionMult));
          const salesGainsList = isGlobal ? (s.dailySalesGains || []) : isUk ? (s.dailyUkSalesGains || []) : isCanada ? canadaSalesList : (s.dailyUsaSalesGains || []);
          if (isDebutWeek && daysOut < 14) {
            baseWeeklySales = salesGainsList.slice(0, -1).reduce((a, b) => a + b, 0);
          } else {
            baseWeeklySales = salesGainsList.slice(-8, -1).reduce((a, b) => a + b, 0);
          }
        }
        const rawWeeklySales = baseWeeklySales + Math.round(remixWeeklySales * regionMult);

        // BULK-BUYING & FANDOM AUDIT FILTER:
        // Billboard and Luminate filter out coordinated mass digital downloads (e.g., capping sales counted
        // toward charts at 1 copy per customer/IP/card per week), meaning sudden stan buying sprees
        // face chart decay or disqualification if not spread across distinct consumers.
        const weeklyBulkFilteredDirect = (s.dailyBulkFilteredSales || [])
          .slice(isDebutWeek && daysOut < 14 ? 0 : -8, -1)
          .reduce((a, b) => a + b, 0);

        // In addition, if digital downloads are unnaturally concentrated relative to unique streaming listeners
        // (the classic hallmark of coordinated mass fan download parties using VPNs/repeat cards):
        // In the 2020s streaming era, legitimate digital sales rarely exceed 0.5% of total streams
        // without heavy filtering, unless supported by authenticated physical single shipments.
        let statisticalDisqualifiedBulk = 0;
        if (!isGlobal && !isGlobalExclUs && rawWeeklySales > 300 && weeklyStreamsForChart > 30000) {
          const maxExpectedUniqueDigitalBuyers = Math.max(250, Math.floor(weeklyStreamsForChart * (isUk ? 0.007 : 0.0045)));
          if (rawWeeklySales > maxExpectedUniqueDigitalBuyers * 2) {
            const excess = rawWeeklySales - Math.floor(maxExpectedUniqueDigitalBuyers * 1.5);
            // Luminate filters out repetitive non-unique downloads
            statisticalDisqualifiedBulk = Math.max(0, Math.floor(excess * 0.70));
          }
        }

        const totalFilteredBulkSales = weeklyBulkFilteredDirect + statisticalDisqualifiedBulk;
        const weeklySalesForChart = Math.max(1, rawWeeklySales - totalFilteredBulkSales);
        const luminateAuditApplied = totalFilteredBulkSales > 0;

        // Radio Audience Impressions
        // UK radio stations strictly only help the UK singles chart. US charts (Hot 100) only count US stations.
        const matchingAirplay = (artist.activeAirplay || []).filter(a => a.songId === s.id);
        const ukStations = matchingAirplay.filter(a => {
          const st = RADIO_STATIONS.find(r => r.id === a.stationId);
          return st ? (st.country === 'UK' || st.country === 'United Kingdom') : false;
        });
        const usStations = matchingAirplay.filter(a => {
          const st = RADIO_STATIONS.find(r => r.id === a.stationId);
          return st ? (st.country !== 'UK' && st.country !== 'United Kingdom') : false;
        });

        let weeklyRadioSpins = 0;
        let weeklyRadioImpressions = 0;

        if (isUk) {
          // UK Singles Chart: ONLY UK radio stations help
          if (ukStations.length > 0) {
            weeklyRadioSpins = ukStations.reduce((sum, a) => {
              const spins = a.totalSpins > 0 ? Math.min(80, Math.floor(a.totalSpins / Math.max(1, a.consecutiveDays))) : 20;
              return sum + spins;
            }, 0);
            const totalUkAudience = ukStations.reduce((sum, a) => {
              const st = RADIO_STATIONS.find(r => r.id === a.stationId);
              return sum + (st ? st.audienceReach : 1500000);
            }, 0);
            weeklyRadioImpressions = Math.round(weeklyRadioSpins * (totalUkAudience / Math.max(1, ukStations.length)) * 0.035);
          }
        } else if (!isGlobal && !isGlobalExclUs && !isKorea && !isCanada) {
          // US Billboard Hot 100 / US Genre Charts: ONLY US stations contribute (UK stations strictly excluded)
          if (usStations.length > 0) {
            const trackingRadioSpins = (s.dailyRadioSpins || []).slice(-8, -1).reduce((a, b) => a + b, 0);
            weeklyRadioSpins = trackingRadioSpins > 0 ? trackingRadioSpins : Math.min(45, Math.floor((s.radioSpins || 0) / 10));
            const hasHighRadio = (weeklyRadioSpins >= 40);
            weeklyRadioImpressions = Math.round(weeklyRadioSpins * 18500 * (hasHighRadio ? 1.25 : 1.0));
          }
        }

        // 2. WEIGHTED MULTI-METRIC POINT SYSTEM (Billboard Hot 100 standard: ~50% Streaming, ~35% Radio, ~15% Track Sales)
        // Paid Tier: 1,250 streams = 1 SEA weight
        // Ad-Supported: 3,750 streams = 1 SEA weight
        // Video: 3,750 streams = 1 SEA weight
        const paidStreamPoints = isUk ? (weeklyPaidStreams / 51428) : ((weeklyPaidStreams / 1250) * 0.0070);
        const adStreamPoints = isUk ? (weeklyAdStreams / 154284) : ((weeklyAdStreams / 3750) * 0.0070);
        const videoStreamPoints = isUk ? (weeklyVideoStreams / 154284) : ((weeklyVideoStreams / 3750) * 0.0070);
        const streamPoints = isUk ? (weeklyStreamsForChart / 51428) : (paidStreamPoints + adStreamPoints + videoStreamPoints);

        // Radio Airplay: Global 200, Global Excl. U.S., Korea, and Canada do not count radio.
        // On Canadian Hot 100, ranking is strictly based on Canada streams and sales!
        // On UK Singles Chart, UK radio airplay converts to official UK chart points.
        // On US Hot 100, US radio impressions convert to points.
        const radioPoints = (isGlobal || isGlobalExclUs || isKorea || isCanada) 
          ? 0 
          : isUk 
            ? (weeklyRadioImpressions / 300000) 
            : (weeklyRadioImpressions / 450000);

        // Track Sales in 2020s streaming era (~3%–5% of points on Billboard Hot 100): ~10k sales = ~22 pts
        const salePoints = isKorea ? (weeklySalesForChart / 250) : isUk ? (weeklySalesForChart / 350) : isCanada ? (weeklySalesForChart / 350) : (weeklySalesForChart / 450);

        let points = streamPoints + salePoints + radioPoints;
        const totalPointsCalc = Math.max(0.1, points);

        const breakdown: BillboardChartBreakdown = {
          totalPoints: Number(points.toFixed(1)),
          streamsPoints: Number(streamPoints.toFixed(1)),
          radioPoints: Number(radioPoints.toFixed(1)),
          salesPoints: Number(salePoints.toFixed(1)),
          weeklyStreams: weeklyStreamsForChart,
          paidAudioStreams: weeklyPaidStreams,
          adSupportedAudioStreams: weeklyAdStreams,
          programmedVideoStreams: weeklyVideoStreams,
          weeklyRadioImpressions,
          weeklyRadioSpins,
          weeklySales: weeklySalesForChart,
          itunesSales: Math.round(weeklySalesForChart * 0.4),
          rawWeeklySales,
          filteredBulkSales: totalFilteredBulkSales,
          luminateAuditApplied,
          streamingPct: Math.round((streamPoints / totalPointsCalc) * 100),
          radioPct: Math.round((radioPoints / totalPointsCalc) * 100),
          salesPct: Math.round((salePoints / totalPointsCalc) * 100),
          combinedVersionsCount: activeRemixList.length,
          combinedVersionsBonusStreams: Math.round(remixWeeklyStreams * regionMult),
          combinedVersionsBonusSales: Math.round(remixWeeklySales * regionMult),
          versionsList: activeRemixList
        };
        
        const prevEntry = prevEntryMap.get(s.id);
        const weeksOnChart = historical ? historical.weeksOnChart + 1 : 1;

        // Realistic market-entry filters based on raw points and weekly streams to avoid charting unreleased or tiny songs
        // In real life, Hot 100 #100 requires competitive streams (~3.5M+ US streams or strong radio/sales)
        if (!isGenreChart && !isGlobal && !isGlobalExclUs) {
          const minWeeklyStreams = isUk ? 150000 : isCanada ? 80000 : 3500000;
          if (weeklyStreamsForChart < minWeeklyStreams && points < (isUk ? 18 : isCanada ? 3.5 : 34)) {
            return null;
          }
        } else if (isGlobal) {
          if (weeklyStreamsForChart < 6000000 && points < 95) {
            return null;
          }
        } else if (isGlobalExclUs) {
          if (weeklyStreamsForChart < 4000000 && points < 60) {
            return null;
          }
        }

        // PLAYER CHARTING THRESHOLD: Must be competitive with the bottom of the chart
        if (!isGenreChart && !isGlobal && !isGlobalExclUs && points < (isKorea ? 2.0 : isCanada ? 3.5 : isUk ? 18 : 34)) return null;
        if (isGlobal && points < 95) return null;
        if (isGlobalExclUs && points < 60) return null;

        // Realistic Billboard recurrent rule thresholds
        // 20-week rule (recurrent if below #50, ~75 points in US, ~10 points in Canada)
        // 52-week rule (recurrent if below #25, ~135 points in US, ~18 points in Canada)
        const recurrentThreshold = genreFilter === Genre.ALTERNATIVE ? 2.5 : isGlobal ? 220 : isGlobalExclUs ? 140 : isCanada ? 10.0 : 75; 
        const recurrentThresholdYear = genreFilter === Genre.ALTERNATIVE ? 4.0 : isGlobal ? 380 : isGlobalExclUs ? 245 : isCanada ? 18.0 : 135; 

        // STRICT RECURRENT FILTERING
        if (weeksOnChart >= 20 && points < recurrentThreshold && !isGenreChart) return null;
        if (weeksOnChart >= 52 && points < recurrentThresholdYear && !isGenreChart) return null;

        const isAlbumTrack = s.releaseType !== ReleaseType.SINGLE && !s.wasSingle;
        let albumTrackFilter = genreFilter === Genre.ALTERNATIVE ? 0.5 : isGlobal ? 85 : isGlobalExclUs ? 55 : isCanada ? 3.0 : 25;
        
        // ALBUM TRACK SPECIAL DECAY
        if (isAlbumTrack && weeksOnChart > 26 && weeksOnChart < 52) {
          albumTrackFilter = isGlobal ? 70 : isGlobalExclUs ? 45 : isCanada ? 2.5 : 20; 
        }

        // STRICTOR DEBUT FILTER: Album tracks need slightly more points than singles to debut
        if (isAlbumTrack && weeksOnChart === 1 && points < (isGlobal ? 105 : isGlobalExclUs ? 68 : isCanada ? 4.5 : 32) && !isGenreChart) {
           return null;
        }
        
        if (isAlbumTrack && weeksOnChart > 3 && points < albumTrackFilter) return null;

        return {
          rank: 0,
          lastWeek: prevEntry ? prevEntry.rank : null,
          peak: historical ? historical.peak : ((isGlobal || isGlobalExclUs) ? 200 : 100),
          weeksOnChart,
          songId: s.id,
          title: s.title,
          artistName: s.isPlayerFeature && s.primaryArtist
            ? `${s.primaryArtist} feat. ${artist.name}`
            : (s.artistName || artist.name),
          coverArt: s.originalCoverArt || s.coverArt || "https://www.billboard.com/wp-content/uploads/media/billboard-logo-b-20-billboard-1548.jpg?w=1024",
          isPlayer: true,
          points,
          debutPosition: historical ? historical.debutPosition : 0,
          peakDate: historical ? historical.peakDate : weekDate,
          breakdown
        };
      })
      .filter((e): e is BillboardEntry => Boolean(e && e.points > (isKorea ? 2.0 : isGenreChart ? 4.5 : isGlobal ? 95 : isGlobalExclUs ? 60 : isCanada ? 3.5 : isUk ? 18 : 28)));

    const aiEntries: BillboardEntry[] = [];
    const weekNumber = Math.floor(dayCount / 7);
    const genreOffset = genreFilter ? genreFilter.length * 13 : 0;
    const ukOffset = isUk ? 79 : 0;
    const canadaOffset = isCanada ? 173 : 0;
    const isGlobalChart = isGlobal || isGlobalExclUs;
    const limit = isKorea ? 25 : isGlobalChart ? 200 : 100;
    const chartKey = isKorea
      ? 'korea'
      : isCanada
        ? 'canada'
        : genreFilter
          ? `genre-${String(genreFilter).toLowerCase().replace(/[^a-z0-9]/g, '')}`
          : isGlobal
            ? 'global'
            : isGlobalExclUs
              ? 'globalexclus'
              : isUk
                ? 'uk'
                : 'hot100';

    const prevByArtistTitle = new Map<string, BillboardEntry>();
    const excludedKeys = new Set<string>();
    prevEntryMap.forEach((e) => {
      if (!e || e.isPlayer) return;
      const canonArtist = canonicalizeRealArtistName(e.artistName || '').toLowerCase();
      const tLower = String(e.title || '').trim().toLowerCase();
      if (!canonArtist || !tLower) return;
      const k = `${canonArtist}::${tLower}`;
      prevByArtistTitle.set(k, e);
      if ((e.weeksOnChart || 0) >= 50) {
        excludedKeys.add(k);
      }
    });

    const sourceSongPool = isKorea ? getDeduplicatedKoreanSongs() : getDeduplicatedRealSongs();
    const aiPoolSize = isKorea ? 30 : isGenreChart ? 110 : isGlobalChart ? 225 : 120;
    const rankedCandidates = rankCatalogForWeek(sourceSongPool, {
      chartKey,
      weekNumber,
      limit: aiPoolSize,
      genreFilter,
      isUk,
      isCanada,
      isGlobal: isGlobalChart,
      isKorea,
      excludedKeys,
      excludeArtistName: artist.name,
    });

    const seenAiKeys = new Set<string>();
    rankedCandidates.forEach((candidate, pointsRank) => {
      const { item, isNewReleaseThisWeek } = candidate;
      const itemKey = `${item.artistName.toLowerCase()}::${item.title.toLowerCase()}`;
      if (seenAiKeys.has(itemKey)) return;
      seenAiKeys.add(itemKey);

      const songId = `ai-bb-song-${chartKey}-${normalizeSlug(item.artistName)}-${normalizeSlug(item.title)}`;
      const prevEntry = prevEntryMap.get(songId) || prevByArtistTitle.get(itemKey);
      if (prevEntry && (prevEntry.weeksOnChart || 0) >= 50) return;

      const poolLimit = isKorea ? 25 : isGenreChart ? 100 : isGlobalChart ? 200 : 100;
      const rankFactor = Math.max(0, 1 - (pointsRank / Math.max(1, poolLimit)));

      let targetPoints = 0;
      if (isKorea) {
        targetPoints = 6.0 + (140 - 6.0) * Math.pow(rankFactor, 3.0);
      } else if (isGenreChart) {
        targetPoints = 4.5 + (110 - 4.5) * Math.pow(rankFactor, 3.0);
      } else if (isGlobal) {
        targetPoints = 95.0 + (950 - 95.0) * Math.pow(rankFactor, 3.4);
      } else if (isGlobalExclUs) {
        targetPoints = 60.0 + (620 - 60.0) * Math.pow(rankFactor, 3.4);
      } else if (isCanada) {
        targetPoints = 3.5 + (56 - 3.5) * Math.pow(rankFactor, 3.2);
      } else {
        const maxPoints = isUk ? 340 : 420;
        const minP = isUk ? 22.0 : 30.0;
        targetPoints = minP + (maxPoints - minP) * Math.pow(rankFactor, 3.2);
      }

      if (!isGenreChart && !isKorea && !isCanada && pointsRank < 50) {
        targetPoints += (50 - pointsRank) * (isGlobal ? 4.5 : isGlobalExclUs ? 3.0 : 1.5);
      }

      if (isNewReleaseThisWeek || !prevEntry) {
        targetPoints *= 1.08;
      }

      const fluctuation =
        Math.sin((weekNumber * 0.5) + (pointsRank * 0.7) + genreOffset + ukOffset + canadaOffset) *
        (isKorea ? 2.0 : isCanada ? 1.4 : isGenreChart ? 1.5 : isGlobal ? 12.0 : isGlobalExclUs ? 8.0 : isUk ? 4.5 : 6.0);
      const randomness =
        ((dayCount + pointsRank * 23 + genreOffset + ukOffset + canadaOffset) % 1000) *
        (isKorea ? 0.008 : isCanada ? 0.005 : isGenreChart ? 0.005 : isGlobal ? 0.03 : isGlobalExclUs ? 0.02 : isUk ? 0.012 : 0.015);
      const floorPoints = isKorea ? 5.0 : isCanada ? 3.0 : isGenreChart ? 4.0 : isGlobal ? 90.0 : isGlobalExclUs ? 58.0 : isUk ? 18.0 : 25.0;
      const points = Math.max(floorPoints, targetPoints + fluctuation + randomness);

      const sFactor = isKorea ? 0.85 : isCanada ? 0.90 : isGenreChart ? 0.92 : isGlobalChart ? 0.98 : 0.68;
      const rFactor = (isKorea || isGlobalChart || isCanada) ? 0.0 : isGenreChart ? 0.05 : 0.27;
      const saFactor = isKorea ? 0.15 : isCanada ? 0.10 : isGenreChart ? 0.03 : isGlobalChart ? 0.02 : 0.05;

      const streamPoints = points * sFactor;
      const radioPoints = points * rFactor;
      const salesPoints = points * saFactor;
      const totalPoints = streamPoints + radioPoints + salesPoints;

      const simWeeklyStreams = Math.round(
        isGlobalChart ? (streamPoints * 650000) : isUk ? (streamPoints * 51428) : isCanada ? (streamPoints * 25000) : isKorea ? (streamPoints * 45000) : (streamPoints * 195000)
      );
      const simPaidStreams = Math.round(simWeeklyStreams * 0.62);
      const simAdStreams = Math.round(simWeeklyStreams * 0.28);
      const simVideoStreams = Math.round(simWeeklyStreams * 0.10);
      const simRadioImpressions = (isGlobalChart || isKorea || isCanada) ? 0 : Math.round(radioPoints * 365000);
      const simSales = Math.round(isUk ? (salesPoints * 350) : isCanada ? (salesPoints * 350) : isKorea ? (salesPoints * 250) : (salesPoints * 450));

      const aiBreakdown: BillboardChartBreakdown = {
        totalPoints: Number(totalPoints.toFixed(1)),
        streamsPoints: Number(streamPoints.toFixed(1)),
        radioPoints: Number(radioPoints.toFixed(1)),
        salesPoints: Number(salesPoints.toFixed(1)),
        weeklyStreams: simWeeklyStreams,
        paidAudioStreams: simPaidStreams,
        adSupportedAudioStreams: simAdStreams,
        programmedVideoStreams: simVideoStreams,
        weeklyRadioImpressions: simRadioImpressions,
        weeklyRadioSpins: Math.round(simRadioImpressions / 18500),
        weeklySales: simSales,
        itunesSales: Math.round(simSales * 0.45),
        streamingPct: Math.round((streamPoints / Math.max(0.1, totalPoints)) * 100),
        radioPct: Math.round((radioPoints / Math.max(0.1, totalPoints)) * 100),
        salesPct: Math.round((salesPoints / Math.max(0.1, totalPoints)) * 100),
        combinedVersionsCount: (pointsRank % 7 === 0) ? 2 : 0,
        versionsList: (pointsRank % 7 === 0) ? [`${item.title} (Sped Up)`, `${item.title} (Acoustic)`] : []
      };

      // Comeback-as-NEW rule: if AI entry was NOT on last week's chart (new release OR returning after exit), reset to NEW (lastWeek: null, weeksOnChart: 1)
      const isFreshOrComeback = !prevEntry;

      aiEntries.push({
        rank: 0,
        lastWeek: isFreshOrComeback ? null : prevEntry.rank,
        peak: isFreshOrComeback ? limit : (prevEntry.peak || limit),
        weeksOnChart: isFreshOrComeback ? 1 : Math.min(50, (prevEntry.weeksOnChart || 1) + 1),
        songId,
        title: item.title,
        artistName: item.artistName,
        coverArt: getAIChartCoverArt(item.artistName, isUk ? UK_CHART_AI_COVER : BILLBOARD_CHART_AI_COVER, item.title, false),
        isPlayer: false,
        points: totalPoints,
        debutPosition: isFreshOrComeback ? 0 : (prevEntry.debutPosition || prevEntry.rank),
        peakDate: isFreshOrComeback ? weekDate : (prevEntry.peakDate || weekDate),
        breakdown: aiBreakdown
      });
    });

    const allSorted = [...playerEntries, ...aiEntries].sort((a, b) => {
      const pointsDiff = b.points - a.points;
      if (Math.abs(pointsDiff) > 0.001) return pointsDiff;

      const streamsA = a.breakdown?.weeklyStreams || 0;
      const streamsB = b.breakdown?.weeklyStreams || 0;
      if (streamsB !== streamsA) return streamsB - streamsA;

      const salesA = a.breakdown?.weeklySales || 0;
      const salesB = b.breakdown?.weeklySales || 0;
      if (salesB !== salesA) return salesB - salesA;

      const radioA = a.breakdown?.weeklyRadioImpressions || 0;
      const radioB = b.breakdown?.weeklyRadioImpressions || 0;
      if (radioB !== radioA) return radioB - radioA;

      return String(a.title || '').localeCompare(String(b.title || ''));
    });

    const finalChartEntries: BillboardEntry[] = [];
    const usedFinalKeys = new Set<string>();
    let potentialPos = 1;

    for (let i = 0; i < allSorted.length && finalChartEntries.length < limit; i++) {
      const entry = allSorted[i];

      const isRecurrent20 = entry.isPlayer && entry.weeksOnChart >= 20 && potentialPos > (isKorea ? 20 : isGlobalChart ? 100 : 50);
      const isRecurrent52 = entry.isPlayer && entry.weeksOnChart >= 52 && potentialPos > (isKorea ? 10 : isGlobalChart ? 50 : 25);

      if (isRecurrent20 || isRecurrent52) {
        potentialPos++;
        continue;
      }

      const rank = finalChartEntries.length + 1;
      const debutPosition = entry.debutPosition === 0 ? rank : entry.debutPosition;
      const peak = Math.min(entry.peak === 0 ? limit : entry.peak, rank);
      const peakDate = rank < (entry.peak || (limit + 1)) ? weekDate : entry.peakDate;

      usedFinalKeys.add(`${canonicalizeRealArtistName(entry.artistName).toLowerCase()}::${entry.title.toLowerCase()}`);
      finalChartEntries.push({ ...entry, rank, debutPosition, peak, peakDate });
      potentialPos++;
    }

    // Ensure chart is ALWAYS completely filled to `limit` unique real entries
    let padIndex = 0;
    while (finalChartEntries.length < limit && padIndex < sourceSongPool.length) {
      const padItem = sourceSongPool[padIndex];
      padIndex++;
      const padKey = `${padItem.artistName.toLowerCase()}::${padItem.title.toLowerCase()}`;
      if (usedFinalKeys.has(padKey) || excludedKeys.has(padKey)) continue;
      usedFinalKeys.add(padKey);

      const rank = finalChartEntries.length + 1;
      const songId = `ai-bb-song-${chartKey}-${normalizeSlug(padItem.artistName)}-${normalizeSlug(padItem.title)}`;
      const pts = Math.max(1, (limit - rank + 1) * (isKorea ? 4 : isCanada ? 0.45 : 0.8));

      finalChartEntries.push({
        rank,
        lastWeek: null,
        peak: rank,
        weeksOnChart: 1,
        songId,
        title: padItem.title,
        artistName: padItem.artistName,
        coverArt: getAIChartCoverArt(padItem.artistName, isUk ? UK_CHART_AI_COVER : BILLBOARD_CHART_AI_COVER, padItem.title, false),
        isPlayer: false,
        points: pts,
        debutPosition: rank,
        peakDate: weekDate,
        breakdown: {
          totalPoints: pts,
          streamsPoints: (isKorea || isCanada) ? pts * 0.90 : pts * 0.75,
          radioPoints: (isKorea || isCanada) ? 0 : pts * 0.15,
          salesPoints: pts * 0.10,
          weeklyStreams: Math.round(pts * (isCanada ? 25000 : 4500)),
          paidAudioStreams: Math.round(pts * (isCanada ? 16000 : 3000)),
          adSupportedAudioStreams: Math.round(pts * (isCanada ? 9000 : 1500)),
          programmedVideoStreams: 0,
          weeklyRadioImpressions: (isKorea || isCanada) ? 0 : 2500,
          weeklyRadioSpins: (isKorea || isCanada) ? 0 : 120,
          weeklySales: Math.round(pts * (isCanada ? 35 : 15)),
          itunesSales: Math.round(pts * 8),
          streamingPct: (isKorea || isCanada) ? 90 : 75,
          radioPct: (isKorea || isCanada) ? 0 : 15,
          salesPct: 10,
          combinedVersionsCount: 0,
          versionsList: []
        }
      });
    }

    return { weekDate, entries: finalChartEntries.slice(0, limit) };
  };

  const generateBillboard200Chart = (artist: ArtistProfile, dayCount: number, currentYear: number, currentMonth: number, currentDay: number, genreFilter?: Genre, isUk?: boolean, isCanada?: boolean): Billboard200History => {
    ensureCompetitorReleases(dayCount);
    const weekDate = `${MONTHS[currentMonth] || 'Jan'} ${currentDay}, ${currentYear}`;
    const history200 = isUk 
      ? (artist.ukAlbumsHistory || [])
      : isCanada
        ? (artist.canadianAlbumsHistory || [])
        : genreFilter === Genre.ALTERNATIVE 
          ? (artist.billboardAlternative200History || []) 
          : genreFilter === Genre.RAP 
            ? (artist.billboardRap200History || [])
            : genreFilter === Genre.COUNTRY
              ? (artist.billboardCountry200History || [])
              : (artist.billboard200History || []);
    const prevChart = history200.length > 0 ? history200[history200.length - 1] : null;
    const nowVal = currentYear * 10000 + currentMonth * 100 + currentDay;

    const prevEntryMap = new Map<string, Billboard200Entry>();
    if (prevChart && Array.isArray(prevChart.entries)) {
      for (const e of prevChart.entries) {
        if (e && e.albumId) prevEntryMap.set(e.albumId, e);
      }
    }

    const latestHistoricalMap = new Map<string, Billboard200Entry>();
    for (let i = 0; i < history200.length; i++) {
      const hEntries = history200[i]?.entries;
      if (!Array.isArray(hEntries)) continue;
      for (const entry of hEntries) {
        if (entry && entry.albumId) latestHistoricalMap.set(entry.albumId, entry);
      }
    }

    const getHistoricalData = (id: string) => latestHistoricalMap.get(id) || null;

    const isGenreChart = !!genreFilter;
    const playerAlbums: Billboard200Entry[] = [];
    const albumSongs = (artist.songs || []).filter(s => {
      if (!s || s.status !== 'Released') return false;
      if (!s.projectTitle) return false;
      const rd = normalizeGameDate(s.releaseDate);
      if (!rd) return false;
      const relVal = rd.year * 10000 + rd.month * 100 + rd.day;
      return nowVal >= relVal;
    });
    
    // COLLAPSED GROUPING: Group by Project Title (removing Deluxe suffix) 
    // to ensure Standard and Deluxe versions merge into one single chart entry as per industry rules.
    const projects: Record<string, Song[]> = {};
    albumSongs.forEach(s => {
      if (s.projectTitle) {
        const canonicalTitle = s.projectTitle.replace(' (Deluxe)', '').replace(' (Re-Up)', '').trim();
        if (!projects[canonicalTitle]) projects[canonicalTitle] = [];
        projects[canonicalTitle].push(s);
      }
    });

    Object.entries(projects).forEach(([canonicalTitle, songs]) => {
      // If genreFilter is specified, verify that the project matches this genre
      if (genreFilter) {
        const albumMatchesGenre = songs.some(s => matchesGenreFilter(s.genre, genreFilter)) || matchesGenreFilter(artist.mainGenre, genreFilter);
        if (!albumMatchesGenre) return;
      }

      // An album project CANNOT chart until the album itself has officially released and has at least 7 days of tracking!
      if (!isAlbumReleased(artist.songs, canonicalTitle, currentYear, currentMonth, currentDay, true)) {
        return;
      }

      // The album's release date is the latest release date among all its base tracks, 
      // which corresponds to the album's actual release day (since lead singles are released earlier).
      const allProjectTracks = (artist.songs || []).filter(s => {
        if (!s || !s.projectTitle) return false;
        return s.projectTitle.replace(' (Deluxe)', '').replace(' (Re-Up)', '').trim().toLowerCase() === canonicalTitle.toLowerCase();
      });
      const baseTracks = allProjectTracks.filter(s => s.releaseType !== ReleaseType.DELUXE && s.releaseType !== ReleaseType.RE_UP);
      const tracksToCheck = baseTracks.length > 0 ? baseTracks : allProjectTracks;
      const albumDates = tracksToCheck
        .map(s => normalizeGameDate(s.releaseDate))
        .filter((d): d is { year: number; month: number; day: number } => Boolean(d));
      let relDate: { year: number; month: number; day: number } | null = null;
      if (albumDates.length > 0) {
        const sortedDates = [...albumDates].sort((a, b) => {
          const aVal = (a.year * 10000) + (a.month * 100) + a.day;
          const bVal = (b.year * 10000) + (b.month * 100) + b.day;
          return bVal - aVal;
        });
        relDate = sortedDates[0];
      }
      
      let daysOut = 0;
      if (relDate) {
        const relTotal = toRealCalendarDays(relDate);
        const currentTotal = toRealCalendarDays({ year: currentYear, month: currentMonth, day: currentDay });
        daysOut = Math.max(0, currentTotal - relTotal);
      }

      // Must have at least 7 days of tracking (Friday to Thursday) to debut on the next Friday's chart.
      if (daysOut < 7) return;

      // Consistent ID based on title to track history correctly across versions
      const albumId = `player-proj-${canonicalTitle.replace(/\s+/g, '-').toLowerCase()}`;
      const historical = getHistoricalData(albumId);
      const isDebutWeek = !historical && daysOut < 14;

      // TRACKING WEEK LOGIC: Tracking week ends Thursday.
      // We look at indices -8 to -1 to capture the full Friday-Thursday window.
      const getWeeklyStreams = (arr: number[]) => (Array.isArray(arr) ? arr : []).slice(-8, -1).reduce((a, b) => a + (Number(b) || 0), 0);
      const totalWeeklyStreams = songs.reduce((sum, s) => {
        const weekStreams = getWeeklyStreams(s.dailyStreamGains) + 
                          getWeeklyStreams(s.dailyAppleMusicStreamGains || []) + 
                          getWeeklyStreams(s.dailyAmazonMusicStreamGains || []) + 
                          getWeeklyStreams(s.dailyYoutubeMusicStreamGains || []) + 
                          (getWeeklyStreams(s.dailySoundCloudStreamGains || []) * 0.8);
        let regionRatio = 0.27;
        if (isCanada) {
          regionRatio = getAdjustedPlayerFactor(s, 'Canada', 0.12, artist);
          const hasHotHitsCanada = (artist.playlistPlacements || []).some(
            p => p.songId === s.id && p.playlistName === 'Hot Hits Canada'
          );
          if (hasHotHitsCanada) {
            regionRatio = Math.min(0.50, regionRatio * 1.18);
          }
        } else {
          const isCountryTrack = (s.genre as any) === Genre.COUNTRY || (s.genre as any) === 'Country' || (genreFilter as any) === Genre.COUNTRY;
          let defaultRegionRatio = isUk ? 0.12 : 0.27;
          if (isCountryTrack) {
            defaultRegionRatio = isUk ? 0.05 : 0.65; // Country album streams overwhelmingly dominate the USA!
          }
          regionRatio = defaultRegionRatio;
          const targetRegion = isUk ? 'UK' : 'USA';
          const appliedBoostKeys = new Set<string>();
          (artist.activeBoosts || []).forEach(b => {
            const isSongMatch = b.songId && b.songId === s.id;
            const isAlbumMatch = b.albumTitle && canonicalTitle && b.albumTitle.toLowerCase() === canonicalTitle.toLowerCase();
            const isGeneralMatch = !b.songId && !b.albumTitle;
            if ((isSongMatch || isAlbumMatch || isGeneralMatch) && (!b.type || b.type === 'Stream')) {
              const bTarget = normalizeCountryName(b.targetCountry || b.country);
              if (bTarget === targetRegion) {
                const dedupeKey = b.source ? `${b.source}-${bTarget}` : (b.songId || b.id);
                if (!appliedBoostKeys.has(dedupeKey)) {
                  appliedBoostKeys.add(dedupeKey);
                  regionRatio *= toSafeNum(b.multiplier, 1);
                }
              }
            }
          });
        }
        return sum + (weekStreams * regionRatio);
      }, 0);
      
      // Sales calculation (UK Sales if isUk, Canada Sales if isCanada, USA Sales otherwise)
      const totalWeeklySales = songs.reduce((sum, s) => {
        const canadaSalesGains = (s.dailyCanadaSalesGains && s.dailyCanadaSalesGains.length > 0)
          ? s.dailyCanadaSalesGains
          : (s.dailySalesGains || []).map(v => Math.round(v * getAdjustedPlayerFactor(s, 'Canada', 0.12, artist)));
        const salesGains = isUk 
          ? (s.dailyUkSalesGains || []) 
          : isCanada 
            ? canadaSalesGains
            : (s.dailyUsaSalesGains || []);
        
        let sales = 0;
        if (isDebutWeek && daysOut < 14) {
          sales = salesGains.slice(0, -1).reduce((a, b) => a + b, 0);
        } else {
          sales = salesGains.slice(-8, -1).reduce((a, b) => a + b, 0);
        }
        return sum + sales;
      }, 0);

      // BILLBOARD 200 OFFICIAL POINTS MODEL: Pure Sales + SEA + TEA
      // SEA (Streaming Equivalent Albums):
      // - Paid Subscription Audio: 1,250 streams = 1 SEA unit (UK: 1,000)
      // - Ad-Supported Audio: 3,750 streams = 1 SEA unit (UK: 2,500)
      // - Programmed / Video Streams: 3,750 streams = 1 SEA unit (UK: 2,500)
      // TEA (Track Equivalent Albums): 10 digital track downloads = 1 TEA album unit
      // Pure Album Sales: 1 physical CD / vinyl / digital album download = 1 Pure Sales unit
      const paidStreams = Math.round(totalWeeklyStreams * 0.65);
      const adStreams = Math.round(totalWeeklyStreams * 0.25);
      const videoStreams = Math.round(totalWeeklyStreams * 0.10);
      const paidSea = Math.floor(paidStreams / (isUk ? 1000 : 1250));
      const adSea = Math.floor(adStreams / (isUk ? 2500 : 3750));
      const videoSea = Math.floor(videoStreams / (isUk ? 2500 : 3750));
      const seaUnits = paidSea + adSea + videoSea;
      
      // TEA: 10 track downloads from album = 1 TEA album unit
      const estimatedTrackDownloads = songs.reduce((sum, s) => sum + (s.itunesSales || 0), 0);
      const teaUnits = Math.floor((isDebutWeek ? Math.max(1, Math.floor(estimatedTrackDownloads / 10)) : Math.floor(totalWeeklySales * 0.10))); 
      
      const rawPureSales = Math.max(0, totalWeeklySales);

      // Direct explicit bulk filtered copies recorded during the week:
      const weeklyDirectFilteredAlbumBulk = songs.reduce((sum, s) => {
        const filteredList = s.dailyBulkFilteredSales || [];
        const f = (isDebutWeek && daysOut < 14)
          ? filteredList.slice(0, -1).reduce((a, b) => a + b, 0)
          : filteredList.slice(-8, -1).reduce((a, b) => a + b, 0);
        return sum + f;
      }, 0);

      // Statistical check for repetitive multi-buy album campaigns disproportionate to listener volume:
      let statisticalAlbumBulkDisqualified = 0;
      if (rawPureSales > 400 && seaUnits > 50) {
        const naturalMaxPureRatio = isUk ? 1.2 : 0.9;
        const maxExpectedUniqueBuyers = Math.max(300, Math.floor(seaUnits * naturalMaxPureRatio));
        if (rawPureSales > maxExpectedUniqueBuyers * 2) {
          const excess = rawPureSales - Math.floor(maxExpectedUniqueBuyers * 1.5);
          statisticalAlbumBulkDisqualified = Math.max(0, Math.floor(excess * 0.65));
        }
      }

      const totalFilteredAlbumBulk = weeklyDirectFilteredAlbumBulk + statisticalAlbumBulkDisqualified;
      const pureAlbumSales = Math.max(0, rawPureSales - totalFilteredAlbumBulk);
      const luminateAlbumAuditApplied = totalFilteredAlbumBulk > 0;

      const activity = pureAlbumSales + teaUnits + seaUnits;
      const totalUnits = Math.max(1, activity);
      
      const b200Breakdown: Billboard200ChartBreakdown = {
        totalUnits: activity,
        pureAlbumSales,
        rawPureSales,
        filteredBulkSales: totalFilteredAlbumBulk,
        luminateAuditApplied: luminateAlbumAuditApplied,
        teaUnits,
        seaUnits,
        weeklyStreams: totalWeeklyStreams,
        paidAudioStreams: paidStreams,
        adSupportedAudioStreams: adStreams,
        salesPct: Math.round((pureAlbumSales / totalUnits) * 100),
        seaPct: Math.round((seaUnits / totalUnits) * 100),
        teaPct: Math.round((teaUnits / totalUnits) * 100),
        trackCount: songs.length
      };

      // Minimum activity to chart on Billboard 200 / Official UK Albums Chart / Billboard Canadian Albums
      const minActivity = isUk ? 400 : isCanada ? 350 : isGenreChart ? 2500 : 6000;
      if (activity < minActivity) return;

      const prevEntry = prevEntryMap.get(albumId);
      
      // Favor the Deluxe title if any song in the group is from the Deluxe version
      const displayTitle = songs.some(s => s.releaseType === ReleaseType.DELUXE) 
        ? `${canonicalTitle} (Deluxe)` 
        : canonicalTitle;

      playerAlbums.push({
        rank: 0,
        lastWeek: prevEntry ? prevEntry.rank : null,
        peak: historical ? Math.min(historical.peak, 200) : 200,
        weeksOnChart: historical ? historical.weeksOnChart + 1 : 1,
        albumId,
        title: displayTitle,
        artistName: songs[0]?.artistName || artist.name,
        coverArt: songs.find(s => s.releaseType === ReleaseType.DELUXE)?.coverArt || songs[0].coverArt || "https://www.billboard.com/wp-content/uploads/media/billboard-logo-b-20-billboard-1548.jpg?w=1024",
        isPlayer: true,
        activity,
        sales: pureAlbumSales,
        label: isUk ? "OFFICIAL UK / AGORA INDEPENDENT" : isCanada ? "BILLBOARD CANADA / AGORA" : "AGORA INDEPENDENT",
        breakdown: b200Breakdown
      });
    });

    const aiEntries: Billboard200Entry[] = [];
    const weekNumber = Math.floor(dayCount / 7);
    const limit = isUk ? 100 : isCanada ? 100 : 200;
    const chartKey = isCanada
      ? 'canada'
      : isUk
        ? 'uk'
        : genreFilter
          ? `genre-${String(genreFilter).toLowerCase().replace(/[^a-z0-9]/g, '')}`
          : 'bb200';
    const albumRegionPrefix = isCanada ? 'ai-canada-album' : isUk ? 'ai-uk-album' : 'ai-bb200-album';

    const prevByArtistTitle = new Map<string, Billboard200Entry>();
    const excludedKeys = new Set<string>();
    prevEntryMap.forEach((e) => {
      if (!e || e.isPlayer) return;
      const canonArtist = canonicalizeRealArtistName(e.artistName || '').toLowerCase();
      const tLower = String(e.title || '').trim().toLowerCase();
      if (!canonArtist || !tLower) return;
      const k = `${canonArtist}::${tLower}`;
      prevByArtistTitle.set(k, e);
      if ((e.weeksOnChart || 0) >= 50) {
        excludedKeys.add(k);
      }
    });

    const allRealAlbums = getDeduplicatedRealAlbums();
    const rankedAlbums = rankCatalogForWeek(allRealAlbums, {
      chartKey,
      weekNumber,
      limit: 250,
      genreFilter,
      isUk,
      isCanada,
      excludedKeys,
      excludeArtistName: artist.name,
    });

    const getB200TargetSalesBand = (p: number) => {
      if (p <= 2) return { min: 150000, max: 250000, bStart: 1, bEnd: 2 };
      if (p <= 4) return { min: 93000, max: 125000, bStart: 3, bEnd: 4 };
      if (p <= 9) return { min: 65000, max: 92000, bStart: 5, bEnd: 9 };
      if (p <= 14) return { min: 52000, max: 65000, bStart: 10, bEnd: 14 };
      if (p <= 19) return { min: 41000, max: 52000, bStart: 15, bEnd: 19 };
      if (p <= 29) return { min: 35000, max: 40000, bStart: 20, bEnd: 29 };
      if (p <= 39) return { min: 29000, max: 35000, bStart: 30, bEnd: 39 };
      if (p <= 59) return { min: 25000, max: 29000, bStart: 40, bEnd: 59 };
      if (p <= 79) return { min: 22000, max: 25000, bStart: 60, bEnd: 79 };
      if (p <= 99) return { min: 18000, max: 22000, bStart: 80, bEnd: 99 };
      if (p <= 119) return { min: 16000, max: 18000, bStart: 100, bEnd: 119 };
      if (p <= 149) return { min: 14100, max: 16000, bStart: 120, bEnd: 149 };
      if (p <= 184) return { min: 12600, max: 14000, bStart: 150, bEnd: 184 };
      if (p <= 200) return { min: 10000, max: 12500, bStart: 185, bEnd: 200 };
      const scale = Math.max(0.5, 1 - (p - 200) / 100);
      return { min: Math.floor(6500 * scale), max: Math.floor(9900 * scale), bStart: 201, bEnd: 250 };
    };

    const seenAlbumKeys = new Set<string>();
    rankedAlbums.forEach((candidate, i) => {
      const { item } = candidate;
      const itemKey = `${item.artistName.toLowerCase()}::${item.title.toLowerCase()}`;
      if (seenAlbumKeys.has(itemKey)) return;
      seenAlbumKeys.add(itemKey);

      const albumId = `${albumRegionPrefix}-${normalizeSlug(item.artistName)}-${normalizeSlug(item.title)}`;
      const prevEntry = prevEntryMap.get(albumId) || prevByArtistTitle.get(itemKey);
      if (prevEntry && (prevEntry.weeksOnChart || 0) >= 50) return;

      const titleHash = item.title.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
      const pos = i + 1;
      const band = getB200TargetSalesBand(pos);
      let min = band.min;
      let max = band.max;
      const bStart = band.bStart;
      const bEnd = band.bEnd;

      if (isUk) {
        min = Math.floor(min * 0.15);
        max = Math.floor(max * 0.15);
        if (min < 400) min = 400;
      } else if (isCanada) {
        min = Math.floor(min * 0.115);
        max = Math.floor(max * 0.115);
        if (min < 350) min = 350;
      } else if (isGenreChart) {
        min = Math.floor(min * 0.75);
        max = Math.floor(max * 0.75);
        if (min < 2500) min = 2500;
      }

      const bRange = Math.max(1, bEnd - bStart);
      const relPos = (bEnd - pos) / bRange;
      const jitter = (((dayCount * 7 + i * 13 + titleHash) % 100) / 100) * 0.15;
      const seed = Math.max(0, Math.min(1, (relPos * 0.85) + jitter));
      let finalActivity = Math.floor(min + (seed * (max - min)));
      finalActivity = Math.max(min, Math.min(max, finalActivity));

      const sales = Math.floor(finalActivity * (0.05 + (((titleHash + weekNumber) % 15) / 100)));
      const teaUnits = Math.floor(sales * 0.15);
      const pureSales = Math.max(0, sales - teaUnits);
      const seaUnits = Math.max(0, finalActivity - sales);
      const simStreams = seaUnits * (isUk ? 1200 : isCanada ? 1300 : 1600);
      const totalUnits = Math.max(1, finalActivity);

      const aiB200Breakdown: Billboard200ChartBreakdown = {
        totalUnits: finalActivity,
        pureAlbumSales: pureSales,
        teaUnits,
        seaUnits,
        weeklyStreams: simStreams,
        paidAudioStreams: Math.round(simStreams * 0.65),
        adSupportedAudioStreams: Math.round(simStreams * 0.35),
        salesPct: Math.round((pureSales / totalUnits) * 100),
        seaPct: Math.round((seaUnits / totalUnits) * 100),
        teaPct: Math.round((teaUnits / totalUnits) * 100),
        trackCount: 12 + ((titleHash % 8) || 0)
      };

      const isFreshOrComeback = !prevEntry;

      aiEntries.push({
        rank: 0,
        lastWeek: isFreshOrComeback ? null : prevEntry.rank,
        peak: isFreshOrComeback ? limit : (prevEntry.peak || limit),
        weeksOnChart: isFreshOrComeback ? 1 : Math.min(50, (prevEntry.weeksOnChart || 1) + 1),
        albumId,
        title: item.title,
        artistName: item.artistName,
        coverArt: getAIChartCoverArt(item.artistName, isUk ? UK_CHART_AI_COVER : BILLBOARD_CHART_AI_COVER, item.title, true),
        isPlayer: false,
        activity: finalActivity,
        sales: pureSales,
        label: isUk ? "GLOBAL RECORDS / UK MUSIC" : isCanada ? "CANADIAN ENTERTAINMENT / SONY MUSIC" : "GLOBAL RECORDS / SONY MUSIC",
        breakdown: aiB200Breakdown
      });
    });

    const all = [...playerAlbums, ...aiEntries].sort((a, b) => {
      const actDiff = b.activity - a.activity;
      if (Math.abs(actDiff) > 0.001) return actDiff;

      const salesA = (a.sales || a.breakdown?.pureAlbumSales || 0);
      const salesB = (b.sales || b.breakdown?.pureAlbumSales || 0);
      if (salesB !== salesA) return salesB - salesA;

      const seaA = (a.breakdown?.seaUnits || a.breakdown?.weeklyStreams || 0);
      const seaB = (b.breakdown?.seaUnits || b.breakdown?.weeklyStreams || 0);
      if (seaB !== seaA) return seaB - seaA;

      const teaA = (a.breakdown?.teaUnits || 0);
      const teaB = (b.breakdown?.teaUnits || 0);
      if (teaB !== teaA) return teaB - teaA;

      return String(a.title || '').localeCompare(String(b.title || ''));
    });

    const usedFinalAlbumKeys = new Set<string>();
    const topChart = all.slice(0, limit).map((entry, idx) => {
      const rank = idx + 1;
      const peak = Math.min(entry.peak === 0 ? limit : entry.peak, rank);
      usedFinalAlbumKeys.add(`${canonicalizeRealArtistName(entry.artistName).toLowerCase()}::${entry.title.toLowerCase()}`);
      return { ...entry, rank, peak };
    });

    let padIndex = 0;
    while (topChart.length < limit && padIndex < allRealAlbums.length) {
      const padItem = allRealAlbums[padIndex];
      padIndex++;
      const padKey = `${padItem.artistName.toLowerCase()}::${padItem.title.toLowerCase()}`;
      if (usedFinalAlbumKeys.has(padKey) || excludedKeys.has(padKey)) continue;
      usedFinalAlbumKeys.add(padKey);

      const rank = topChart.length + 1;
      const albumId = `${albumRegionPrefix}-${normalizeSlug(padItem.artistName)}-${normalizeSlug(padItem.title)}`;
      let units = Math.max(500, (limit - rank + 1) * 60);
      if (!isUk && !isCanada && !isGenreChart && rank <= 200) {
        if (rank >= 185) units = Math.floor(10000 + ((200 - rank) / 15) * 2500);
        else if (rank >= 150) units = Math.floor(12600 + ((184 - rank) / 34) * 1400);
        else units = Math.max(10000, (limit - rank + 1) * 60);
      } else if (isCanada) {
        units = Math.max(350, Math.floor(units * 0.115));
      }

      topChart.push({
        rank,
        lastWeek: null,
        peak: rank,
        weeksOnChart: 1,
        albumId,
        title: padItem.title,
        artistName: padItem.artistName,
        coverArt: getAIChartCoverArt(padItem.artistName, isUk ? UK_CHART_AI_COVER : BILLBOARD_CHART_AI_COVER, padItem.title, true),
        isPlayer: false,
        activity: units,
        sales: Math.round(units * 0.1),
        label: isUk ? "OFFICIAL UK / AGORA INDEPENDENT" : isCanada ? "BILLBOARD CANADA / AGORA" : "AGORA INDEPENDENT",
        breakdown: {
          totalUnits: units,
          pureAlbumSales: Math.round(units * 0.1),
          teaUnits: Math.round(units * 0.05),
          seaUnits: Math.round(units * 0.85),
          weeklyStreams: Math.round(units * 0.85 * 1500),
          paidAudioStreams: Math.round(units * 0.85 * 1500 * 0.65),
          adSupportedAudioStreams: Math.round(units * 0.85 * 1500 * 0.35),
          salesPct: 10,
          seaPct: 85,
          teaPct: 5,
          trackCount: 12
        }
      });
    }

    return { weekDate, entries: topChart.slice(0, limit) };
  };

  const generateCircleDigitalChart = (artist: ArtistProfile, dayCount: number, currentYear: number, currentMonth: number, currentDay: number): BillboardHistory => {
    const weekDate = `${MONTHS[currentMonth] || 'Jan'} ${currentDay}, ${currentYear}`;
    const history = artist.circleDigitalHistory || [];
    const prevChart = history.length > 0 ? history[history.length - 1] : null;

    const prevEntryMap = new Map<string, BillboardEntry>();
    const prevAiByKey = new Map<string, BillboardEntry>();
    const excludedKeys = new Set<string>();
    if (prevChart && Array.isArray(prevChart.entries)) {
      for (const e of prevChart.entries) {
        if (!e) continue;
        if (e.songId) prevEntryMap.set(e.songId, e);
        if (!e.isPlayer) {
          const canon = `${canonicalizeRealArtistName(e.artistName || '').toLowerCase()}::${String(e.title || '').trim().toLowerCase()}`;
          prevAiByKey.set(canon, e);
          if ((e.weeksOnChart || 0) >= 50) excludedKeys.add(canon);
        }
      }
    }

    const latestPlayerMap = new Map<string, BillboardEntry>();
    for (let i = 0; i < history.length; i++) {
      const hEntries = history[i]?.entries;
      if (!Array.isArray(hEntries)) continue;
      for (const entry of hEntries) {
        if (entry && entry.songId && entry.isPlayer) latestPlayerMap.set(entry.songId, entry);
      }
    }

    const playerEntries: BillboardEntry[] = (artist.songs || [])
      .filter(s => {
        if (s.status !== 'Released') return false;
        const g = String(s.genre || '').toLowerCase();
        return g.includes('k-pop') || g.includes('kpop');
      })
      .map(s => {
        const streams = (s.dailyStreamGains || []).slice(-8, -1).reduce((a, b) => a + b, 0) || (s.dailyStreamGains?.[s.dailyStreamGains.length - 1] || 10000) * 7;
        const hasZombie = (artist.activeBoosts || []).some(b => (b.source || '').includes('Zombie') || (b.source || '').includes('Midnight'));
        const zombieMultiplier = hasZombie ? 1.55 : 1.0;
        const indexScore = Math.floor((streams * 19 + 500000) * zombieMultiplier);

        const hist = latestPlayerMap.get(s.id) || null;
        const prevEntry = prevEntryMap.get(s.id);
        const weeksOnChart = (hist ? hist.weeksOnChart : 0) + 1;

        return {
          rank: 0,
          lastWeek: prevEntry ? prevEntry.rank : null,
          peak: hist ? hist.peak : 0,
          weeksOnChart,
          songId: s.id,
          title: s.title,
          artistName: artist.name,
          coverArt: s.coverArt,
          isPlayer: true,
          points: indexScore,
          debutPosition: hist ? hist.debutPosition : 0,
          peakDate: hist ? hist.peakDate : weekDate,
        };
      });

    // K-Pop songs chart: strictly K-Pop releases only
    const krSongs = getDeduplicatedKoreanSongs();

    const weekNumber = Math.floor(dayCount / 7);
    const rankedCircleSongs = rankCatalogForWeek(krSongs, {
      chartKey: 'circle-digital',
      weekNumber,
      limit: 240,
      isKorea: true,
      excludedKeys,
      excludeArtistName: artist.name,
    });

    const aiEntries: BillboardEntry[] = [];
    const seenAiKeys = new Set<string>();
    const dateSeed = currentDay + currentMonth * 31 + currentYear * 365;
    rankedCircleSongs.forEach((candidate, i) => {
      const { item, isNewReleaseThisWeek } = candidate;
      const itemKey = `${item.artistName.toLowerCase()}::${item.title.toLowerCase()}`;
      if (seenAiKeys.has(itemKey)) return;
      seenAiKeys.add(itemKey);

      const songId = `ai-circle-d-${normalizeSlug(item.artistName)}-${normalizeSlug(item.title)}`;
      const prevEntry = prevEntryMap.get(songId) || prevAiByKey.get(itemKey);
      if (prevEntry && (prevEntry.weeksOnChart || 0) >= 50) return;

      const songSeed = (dateSeed + i * 7) % 1000;
      const rankFactor = Math.max(0, 1 - (i / 240));
      let score = Math.floor(1200000 + Math.pow(rankFactor, 3.8) * 27000000 + (songSeed % 50000));
      if (isNewReleaseThisWeek) score = Math.floor(score * 1.06);

      const isFreshOrComeback = !prevEntry;
      aiEntries.push({
        rank: 0,
        lastWeek: isFreshOrComeback ? null : prevEntry.rank,
        peak: isFreshOrComeback ? 0 : (prevEntry.peak || 0),
        weeksOnChart: isFreshOrComeback ? 1 : Math.min(50, (prevEntry.weeksOnChart || 1) + 1),
        songId,
        title: item.title,
        artistName: item.artistName,
        coverArt: getAIChartCoverArt(item.artistName, CIRCLE_CHART_LOGO, item.title, false),
        isPlayer: false,
        points: score,
        debutPosition: isFreshOrComeback ? 0 : (prevEntry.debutPosition || prevEntry.rank),
        peakDate: isFreshOrComeback ? weekDate : (prevEntry.peakDate || weekDate),
      });
    });

    const all = [...playerEntries, ...aiEntries].sort((a, b) => b.points - a.points);
    const usedFinalKeys = new Set<string>();
    const finalEntries: BillboardEntry[] = all.slice(0, 200).map((entry, idx) => {
      const rank = idx + 1;
      const debutPosition = entry.debutPosition === 0 ? rank : entry.debutPosition;
      const peak = Math.min(entry.peak === 0 ? 200 : entry.peak, rank);
      const peakDate = rank < (entry.peak || 201) ? weekDate : entry.peakDate;
      usedFinalKeys.add(`${canonicalizeRealArtistName(entry.artistName).toLowerCase()}::${entry.title.toLowerCase()}`);
      return { ...entry, rank, debutPosition, peak, peakDate };
    });

    let padIndex = 0;
    while (finalEntries.length < 200 && padIndex < krSongs.length) {
      const comp = krSongs[padIndex];
      padIndex++;
      const padKey = `${comp.artistName.toLowerCase()}::${comp.title.toLowerCase()}`;
      if (usedFinalKeys.has(padKey) || excludedKeys.has(padKey)) continue;
      usedFinalKeys.add(padKey);

      const rank = finalEntries.length + 1;
      finalEntries.push({
        rank,
        lastWeek: null,
        peak: rank,
        weeksOnChart: 1,
        songId: `ai-circle-d-${normalizeSlug(comp.artistName)}-${normalizeSlug(comp.title)}`,
        title: comp.title,
        artistName: comp.artistName,
        coverArt: getAIChartCoverArt(comp.artistName, CIRCLE_CHART_LOGO, comp.title, false),
        isPlayer: false,
        points: Math.max(500000, 2000000 - rank * 7500),
        debutPosition: rank,
        peakDate: weekDate,
      });
    }

    return { weekDate, entries: finalEntries.slice(0, 200) };
  };

  const generateCircleAlbumChart = (artist: ArtistProfile, dayCount: number, currentYear: number, currentMonth: number, currentDay: number): Billboard200History => {
    const weekDate = `${MONTHS[currentMonth] || 'Jan'} ${currentDay}, ${currentYear}`;
    const history = artist.circleAlbumHistory || [];
    const prevChart = history.length > 0 ? history[history.length - 1] : null;

    const prevEntryMap = new Map<string, Billboard200Entry>();
    const prevAiByKey = new Map<string, Billboard200Entry>();
    const excludedKeys = new Set<string>();
    if (prevChart && Array.isArray(prevChart.entries)) {
      for (const e of prevChart.entries) {
        if (!e) continue;
        if (e.albumId) prevEntryMap.set(e.albumId, e);
        if (!e.isPlayer) {
          const canon = `${canonicalizeRealArtistName(e.artistName || '').toLowerCase()}::${String(e.title || '').trim().toLowerCase()}`;
          prevAiByKey.set(canon, e);
          if ((e.weeksOnChart || 0) >= 50) excludedKeys.add(canon);
        }
      }
    }

    const latestPlayerMap = new Map<string, Billboard200Entry>();
    for (let i = 0; i < history.length; i++) {
      const hEntries = history[i]?.entries;
      if (!Array.isArray(hEntries)) continue;
      for (const entry of hEntries) {
        if (entry && entry.albumId && entry.isPlayer) latestPlayerMap.set(entry.albumId, entry);
      }
    }

    const playerProjects = (artist.songs || [])
      .filter(s => {
        if (s.status !== 'Released' || !s.projectTitle) return false;
        const g = String(s.genre || '').toLowerCase();
        if (!g.includes('k-pop') && !g.includes('kpop')) return false;
        return isAlbumReleased(artist.songs, s.projectTitle, currentYear, currentMonth, currentDay, true);
      })
      .reduce((acc, s) => {
        const albumKey = s.projectTitle!;
        const config = artist.koreanPhysicalProjects?.[albumKey];
        let physicalMult = 1.0;
        if (config?.hasMemberDigipaks) physicalMult += 0.35;
        if (config?.hasPhotobookStandard) physicalMult += 0.25;
        if (config?.hasQrPlatformAlbum) physicalMult += 0.20;
        if (config?.selectedPobStores && config.selectedPobStores.length > 0) {
          physicalMult += config.selectedPobStores.length * 0.15;
        }

        const baseSales = Math.floor((s.streams || 100000) / 750) + 12000;
        const shipments = Math.floor(baseSales * physicalMult);

        if (!acc[albumKey]) {
          const hist = latestPlayerMap.get(albumKey) || null;
          const prevEntry = prevEntryMap.get(albumKey);
          acc[albumKey] = {
            rank: 0,
            lastWeek: prevEntry ? prevEntry.rank : null,
            peak: hist ? hist.peak : 0,
            weeksOnChart: (hist ? hist.weeksOnChart : 0) + 1,
            albumId: albumKey,
            title: albumKey,
            artistName: artist.name,
            coverArt: s.coverArt,
            isPlayer: true,
            activity: shipments,
            sales: shipments,
            label: "AGORA KOREA / DOMESTIC",
          };
        }
        return acc;
      }, {} as Record<string, any>);

    const playerList = Object.values(playerProjects);

    // K-Pop albums chart: strictly K-Pop albums only
    const krAlbums = getDeduplicatedKoreanAlbums();

    const weekNumber = Math.floor(dayCount / 7);
    const rankedCircleAlbums = rankCatalogForWeek(krAlbums, {
      chartKey: 'circle-album',
      weekNumber,
      limit: 140,
      isKorea: true,
      excludedKeys,
      excludeArtistName: artist.name,
    });

    const aiAlbums: Billboard200Entry[] = [];
    const seenAiKeys = new Set<string>();
    const dateSeed = currentDay + currentMonth * 31 + currentYear * 365;
    rankedCircleAlbums.forEach((candidate, i) => {
      const { item, isNewReleaseThisWeek } = candidate;
      const itemKey = `${item.artistName.toLowerCase()}::${item.title.toLowerCase()}`;
      if (seenAiKeys.has(itemKey)) return;
      seenAiKeys.add(itemKey);

      const albumId = `ai-circle-a-${normalizeSlug(item.artistName)}-${normalizeSlug(item.title)}`;
      const prevEntry = prevEntryMap.get(albumId) || prevAiByKey.get(itemKey);
      if (prevEntry && (prevEntry.weeksOnChart || 0) >= 50) return;

      const albumSeed = (dateSeed + i * 11) % 1000;
      const rankFactor = Math.max(0, 1 - (i / 140));
      let sales = Math.floor(25000 + Math.pow(rankFactor, 4.2) * (item.albumSalesHint || 850000) + (albumSeed % 5000));
      if (isNewReleaseThisWeek) sales = Math.floor(sales * 1.08);

      const isFreshOrComeback = !prevEntry;
      aiAlbums.push({
        rank: 0,
        lastWeek: isFreshOrComeback ? null : prevEntry.rank,
        peak: isFreshOrComeback ? 100 : (prevEntry.peak || 100),
        weeksOnChart: isFreshOrComeback ? 1 : Math.min(50, (prevEntry.weeksOnChart || 1) + 1),
        albumId,
        title: item.title,
        artistName: item.artistName,
        coverArt: getAIChartCoverArt(item.artistName, CIRCLE_CHART_LOGO, item.title, true),
        activity: sales,
        sales,
        isPlayer: false,
        label: item.isKorean ? "CIRCLE DOMESTIC" : "CIRCLE GLOBAL",
      });
    });

    const all = [...playerList, ...aiAlbums].sort((a, b) => b.activity - a.activity);
    const usedFinalKeys = new Set<string>();
    const finalEntries: Billboard200Entry[] = all.slice(0, 100).map((entry, idx) => {
      const rank = idx + 1;
      const peak = Math.min(entry.peak === 0 ? 100 : entry.peak, rank);
      usedFinalKeys.add(`${canonicalizeRealArtistName(entry.artistName).toLowerCase()}::${entry.title.toLowerCase()}`);
      return { ...entry, rank, peak };
    });

    let padIndex = 0;
    while (finalEntries.length < 100 && padIndex < krAlbums.length) {
      const comp = krAlbums[padIndex];
      padIndex++;
      const padKey = `${comp.artistName.toLowerCase()}::${comp.title.toLowerCase()}`;
      if (usedFinalKeys.has(padKey) || excludedKeys.has(padKey)) continue;
      usedFinalKeys.add(padKey);

      const rank = finalEntries.length + 1;
      const sales = Math.max(10000, 150000 - rank * 1200);
      finalEntries.push({
        rank,
        lastWeek: null,
        peak: rank,
        weeksOnChart: 1,
        albumId: `ai-circle-a-${normalizeSlug(comp.artistName)}-${normalizeSlug(comp.title)}`,
        title: comp.title,
        artistName: comp.artistName,
        coverArt: getAIChartCoverArt(comp.artistName, CIRCLE_CHART_LOGO, comp.title, true),
        activity: sales,
        sales,
        isPlayer: false,
        label: comp.isKorean ? "CIRCLE DOMESTIC" : "CIRCLE GLOBAL",
      });
    }

    return { weekDate, entries: finalEntries.slice(0, 100) };
  };

  const handleSelectSlot = async (id: number) => {
    const safeChartList = <T,>(generator: () => T): T[] => {
      try {
        return [generator()];
      } catch (err) {
        console.warn('Safe chart generation fallback triggered:', err);
        return [];
      }
    };

    // Never open a stripped _isMinimalFallback stub before IndexedDB hydration completes
    if (storageInitPromiseRef.current && !isStorageReadyRef.current) {
      await Promise.race([
        storageInitPromiseRef.current.catch(() => {}),
        new Promise<void>((resolve) => setTimeout(resolve, 30000)),
      ]);
    }

    let baseSlots = slotsRef.current && slotsRef.current.length > 0 ? slotsRef.current : slots;
    let slot = baseSlots.find(s => s.id === id);

    // If slot is still marked minimal fallback or transiently failed IDB load, retry a direct IDB read before proceeding
    if ((slot as any)?._idbLoadFailed || (slot?.artist && (slot.artist as any)._isMinimalFallback)) {
      try {
        const freshIdb = await loadSlotsFromIDB();
        const idbSlot = freshIdb?.find(s => s.id === id);
        if (
          idbSlot &&
          !(idbSlot as any)._idbLoadFailed &&
          !idbSlot.isEmpty &&
          idbSlot.artist &&
          !(idbSlot.artist as any)._isMinimalFallback
        ) {
          const valid = ensureValidArtist(idbSlot.artist);
          if (valid) {
            const hydratedSlot: SaveSlotData = {
              id,
              isEmpty: false,
              artist: valid,
              lastPlayed: idbSlot.lastPlayed || slot?.lastPlayed || undefined,
            };
            markSlotsPersistedInIDB([hydratedSlot]);
            baseSlots = baseSlots.map(s => (s.id === id ? hydratedSlot : s));
            slotsRef.current = baseSlots;
            setSlots(baseSlots);
            slot = hydratedSlot;
          }
        }
      } catch {}
    }

    if ((slot as any)?._idbLoadFailed) {
      throw new Error(
        'Could not finish reading this large save from browser storage. Tap the slot again to retry, or re-import your backup save file (.json / .json.gz).'
      );
    }

    if (slot?.artist && (slot.artist as any)._isMinimalFallback) {
      throw new Error(
        'Full career data for this slot is not available in browser storage (only a preview stub remains). Please re-import your save file (.json / .json.gz) to restore all songs, charts, and media.'
      );
    }

    setActiveSlotId(id);
    activeSlotIdRef.current = id;
    if (slot?.isEmpty) {
      setPendingChallengeServer(null);
      setView('MODE_SELECT');
    } else {
      try {
        if (slot?.artist) {
        const artist = slot.artist;
        let needsUpdate = false;
        let updatedArtist = { ...artist };
        const totalDays = toRealCalendarDays({ year: artist.currentYear, month: artist.currentMonth, day: artist.currentDay });
        if (!artist.billboardHistory || artist.billboardHistory.length === 0) {
          updatedArtist.billboardHistory = safeChartList(() => generateBillboardChart(artist, totalDays, artist.currentYear, artist.currentMonth, artist.currentDay));
          updatedArtist.lastBillboardUpdateDay = totalDays;
          needsUpdate = true;
        }
        if (!artist.billboard200History || artist.billboard200History.length === 0) {
          updatedArtist.billboard200History = safeChartList(() => generateBillboard200Chart(artist, totalDays, artist.currentYear, artist.currentMonth, artist.currentDay));
          updatedArtist.lastBillboardUpdateDay = totalDays;
          needsUpdate = true;
        }
        if (!artist.billboardAlternativeHistory || artist.billboardAlternativeHistory.length === 0) {
          updatedArtist.billboardAlternativeHistory = safeChartList(() => generateBillboardChart(artist, totalDays, artist.currentYear, artist.currentMonth, artist.currentDay, Genre.ALTERNATIVE));
          needsUpdate = true;
        }
        if (!artist.billboardAlternative200History || artist.billboardAlternative200History.length === 0) {
          updatedArtist.billboardAlternative200History = safeChartList(() => generateBillboard200Chart(artist, totalDays, artist.currentYear, artist.currentMonth, artist.currentDay, Genre.ALTERNATIVE));
          needsUpdate = true;
        }
        if (!artist.billboardRapHistory || artist.billboardRapHistory.length === 0) {
          updatedArtist.billboardRapHistory = safeChartList(() => generateBillboardChart(artist, totalDays, artist.currentYear, artist.currentMonth, artist.currentDay, Genre.RAP));
          needsUpdate = true;
        }
        if (!artist.billboardRap200History || artist.billboardRap200History.length === 0) {
          updatedArtist.billboardRap200History = safeChartList(() => generateBillboard200Chart(artist, totalDays, artist.currentYear, artist.currentMonth, artist.currentDay, Genre.RAP));
          needsUpdate = true;
        }
        if (!artist.billboardCountryHistory || artist.billboardCountryHistory.length === 0) {
          updatedArtist.billboardCountryHistory = safeChartList(() => generateBillboardChart(artist, totalDays, artist.currentYear, artist.currentMonth, artist.currentDay, Genre.COUNTRY));
          needsUpdate = true;
        }
        if (!artist.billboardCountry200History || artist.billboardCountry200History.length === 0) {
          updatedArtist.billboardCountry200History = safeChartList(() => generateBillboard200Chart(artist, totalDays, artist.currentYear, artist.currentMonth, artist.currentDay, Genre.COUNTRY));
          needsUpdate = true;
        }
        if (!artist.billboardGlobalHistory || artist.billboardGlobalHistory.length === 0) {
          updatedArtist.billboardGlobalHistory = safeChartList(() => generateBillboardChart(artist, totalDays, artist.currentYear, artist.currentMonth, artist.currentDay, undefined, true));
          needsUpdate = true;
        }
        if (!artist.billboardGlobalExclUsHistory || artist.billboardGlobalExclUsHistory.length === 0) {
          updatedArtist.billboardGlobalExclUsHistory = safeChartList(() => generateBillboardChart(artist, totalDays, artist.currentYear, artist.currentMonth, artist.currentDay, undefined, false, false, true));
          needsUpdate = true;
        }
        if (!artist.ukSinglesHistory || artist.ukSinglesHistory.length === 0) {
          updatedArtist.ukSinglesHistory = safeChartList(() => generateBillboardChart(artist, totalDays, artist.currentYear, artist.currentMonth, artist.currentDay, undefined, false, true));
          needsUpdate = true;
        }
        if (!artist.ukAlbumsHistory || artist.ukAlbumsHistory.length === 0) {
          updatedArtist.ukAlbumsHistory = safeChartList(() => generateBillboard200Chart(artist, totalDays, artist.currentYear, artist.currentMonth, artist.currentDay, undefined, true));
          needsUpdate = true;
        }
        if (!artist.billboardKoreaHistory || artist.billboardKoreaHistory.length === 0) {
          updatedArtist.billboardKoreaHistory = safeChartList(() => generateBillboardChart(artist, totalDays, artist.currentYear, artist.currentMonth, artist.currentDay, undefined, false, false, false, true));
          needsUpdate = true;
        }
        if (!artist.circleDigitalHistory || artist.circleDigitalHistory.length === 0) {
          updatedArtist.circleDigitalHistory = safeChartList(() => generateCircleDigitalChart(artist, totalDays, artist.currentYear, artist.currentMonth, artist.currentDay));
          needsUpdate = true;
        }
        if (!artist.circleAlbumHistory || artist.circleAlbumHistory.length === 0) {
          updatedArtist.circleAlbumHistory = safeChartList(() => generateCircleAlbumChart(artist, totalDays, artist.currentYear, artist.currentMonth, artist.currentDay));
          needsUpdate = true;
        }
        const latestMainHot100Date = updatedArtist.billboardHistory?.[updatedArtist.billboardHistory.length - 1]?.weekDate;
        const latestCanHot100 = artist.canadianHot100History?.[artist.canadianHot100History.length - 1];
        const isStaleCanHot100 = !artist.canadianHot100History || artist.canadianHot100History.length === 0 || (
          Boolean(latestMainHot100Date && latestCanHot100?.weekDate && latestCanHot100.weekDate !== latestMainHot100Date)
        ) || Boolean(
          Array.isArray(latestCanHot100?.entries) &&
          latestCanHot100.entries.some(e => Boolean(e) && !e.isPlayer && (
            (typeof e.songId === 'string' && e.songId.startsWith('ai-bb-song-all-')) ||
            (e.weeksOnChart || 0) > 50
          ))
        );
        if (isStaleCanHot100) {
          const freshList = safeChartList(() => generateBillboardChart(updatedArtist, totalDays, artist.currentYear, artist.currentMonth, artist.currentDay, undefined, false, false, false, false, true));
          if (freshList.length > 0) {
            updatedArtist.canadianHot100History = (artist.canadianHot100History && artist.canadianHot100History.length > 1 && latestCanHot100?.weekDate === latestMainHot100Date)
              ? [...artist.canadianHot100History.slice(0, -1), freshList[0]]
              : [...(artist.canadianHot100History || []), freshList[0]].slice(-120);
            needsUpdate = true;
          }
        }
        const latestMainBB200Date = updatedArtist.billboard200History?.[updatedArtist.billboard200History.length - 1]?.weekDate;
        const latestCanAlbums = artist.canadianAlbumsHistory?.[artist.canadianAlbumsHistory.length - 1];
        const isStaleCanAlbums = !artist.canadianAlbumsHistory || artist.canadianAlbumsHistory.length === 0 || (
          Boolean(latestMainBB200Date && latestCanAlbums?.weekDate && latestCanAlbums.weekDate !== latestMainBB200Date)
        ) || Boolean(
          Array.isArray(latestCanAlbums?.entries) &&
          latestCanAlbums.entries.some(e => Boolean(e) && !e.isPlayer && (
            (typeof e.albumId === 'string' && e.albumId.startsWith('ai-bb200-album-')) ||
            (e.weeksOnChart || 0) > 50
          ))
        );
        if (isStaleCanAlbums) {
          const freshList = safeChartList(() => generateBillboard200Chart(updatedArtist, totalDays, artist.currentYear, artist.currentMonth, artist.currentDay, undefined, false, true));
          if (freshList.length > 0) {
            updatedArtist.canadianAlbumsHistory = (artist.canadianAlbumsHistory && artist.canadianAlbumsHistory.length > 1 && latestCanAlbums?.weekDate === latestMainBB200Date)
              ? [...artist.canadianAlbumsHistory.slice(0, -1), freshList[0]]
              : [...(artist.canadianAlbumsHistory || []), freshList[0]].slice(-120);
            needsUpdate = true;
          }
        }
        if (needsUpdate) {
          updatedArtist.stats = syncMainFollowers(updatedArtist.stats);
          const updatedSlots = baseSlots.map(s => s.id === id ? { ...s, artist: updatedArtist } : s);
          slotsRef.current = updatedSlots;
          setSlots(updatedSlots);
          saveLocalSlotsImmediate(updatedSlots);
        } else {
          // Always ensure followers are synced
          const syncedStats = syncMainFollowers(artist.stats);
          if (syncedStats.followers !== artist.stats.followers || syncedStats.baseFollowers !== artist.stats.baseFollowers) {
            updatedArtist.stats = syncedStats;
            const updatedSlots = baseSlots.map(s => s.id === id ? { ...s, artist: updatedArtist } : s);
            slotsRef.current = updatedSlots;
            setSlots(updatedSlots);
            saveLocalSlotsImmediate(updatedSlots);
          }
        }
      }
      setView('HOME');
      } catch (openErr) {
        setActiveSlotId(null);
        activeSlotIdRef.current = null;
        setView('SAVES');
        throw openErr;
      }
    }
  };

  const handleImportSlot = async (
    id: number,
    rawProfile: ArtistProfile
  ): Promise<{ success: boolean; error?: string; artistName?: string; storageWarning?: string }> => {
    try {
      const existingSlot = (slotsRef.current && slotsRef.current.length > 0 ? slotsRef.current : slots).find(s => s.id === id);
      if (existingSlot?.artist?.challengeServer?.code) {
        return { success: false, error: 'Importing save files is disabled in Challenge Mode slots.' };
      }

      userModifiedSlotsRef.current.add(id);
      if (storageInitPromiseRef.current) {
        await Promise.race([
          storageInitPromiseRef.current.catch(() => {}),
          new Promise<void>(resolve => setTimeout(resolve, 4000))
        ]);
      }

      // Yield briefly to keep UI smooth before normalizing large imported careers
      await new Promise<void>(resolve => setTimeout(resolve, 0));

      const profile = ensureValidArtist(rawProfile);
      if (!profile) {
        return { success: false, error: 'Save file is missing artist career data.' };
      }
      delete (profile as any)._isMinimalFallback;

      const safeChartList = <T,>(generator: () => T): T[] => {
        try {
          return [generator()];
        } catch (err) {
          console.warn('Imported save chart fallback triggered:', err);
          return [];
        }
      };

      const totalDays = toRealCalendarDays({ year: profile.currentYear, month: profile.currentMonth, day: profile.currentDay });
      const history = (profile.billboardHistory && profile.billboardHistory.length > 0) 
        ? profile.billboardHistory 
        : safeChartList(() => generateBillboardChart(profile, totalDays, profile.currentYear, profile.currentMonth, profile.currentDay));
      const history200 = (profile.billboard200History && profile.billboard200History.length > 0)
        ? profile.billboard200History
        : safeChartList(() => generateBillboard200Chart(profile, totalDays, profile.currentYear, profile.currentMonth, profile.currentDay));
      const historyAlt = (profile.billboardAlternativeHistory && profile.billboardAlternativeHistory.length > 0)
        ? profile.billboardAlternativeHistory
        : safeChartList(() => generateBillboardChart(profile, totalDays, profile.currentYear, profile.currentMonth, profile.currentDay, Genre.ALTERNATIVE));
      const historyAlt200 = (profile.billboardAlternative200History && profile.billboardAlternative200History.length > 0)
        ? profile.billboardAlternative200History
        : safeChartList(() => generateBillboard200Chart(profile, totalDays, profile.currentYear, profile.currentMonth, profile.currentDay, Genre.ALTERNATIVE));
      const historyRap = (profile.billboardRapHistory && profile.billboardRapHistory.length > 0)
        ? profile.billboardRapHistory
        : safeChartList(() => generateBillboardChart(profile, totalDays, profile.currentYear, profile.currentMonth, profile.currentDay, Genre.RAP));
      const historyRap200 = (profile.billboardRap200History && profile.billboardRap200History.length > 0)
        ? profile.billboardRap200History
        : safeChartList(() => generateBillboard200Chart(profile, totalDays, profile.currentYear, profile.currentMonth, profile.currentDay, Genre.RAP));
      const historyCountry = (profile.billboardCountryHistory && profile.billboardCountryHistory.length > 0)
        ? profile.billboardCountryHistory
        : safeChartList(() => generateBillboardChart(profile, totalDays, profile.currentYear, profile.currentMonth, profile.currentDay, Genre.COUNTRY));
      const historyCountry200 = (profile.billboardCountry200History && profile.billboardCountry200History.length > 0)
        ? profile.billboardCountry200History
        : safeChartList(() => generateBillboard200Chart(profile, totalDays, profile.currentYear, profile.currentMonth, profile.currentDay, Genre.COUNTRY));
      const historyGlobal = (profile.billboardGlobalHistory && profile.billboardGlobalHistory.length > 0)
        ? profile.billboardGlobalHistory
        : safeChartList(() => generateBillboardChart(profile, totalDays, profile.currentYear, profile.currentMonth, profile.currentDay, undefined, true));
      const historyGlobalExclUs = (profile.billboardGlobalExclUsHistory && profile.billboardGlobalExclUsHistory.length > 0)
        ? profile.billboardGlobalExclUsHistory
        : safeChartList(() => generateBillboardChart(profile, totalDays, profile.currentYear, profile.currentMonth, profile.currentDay, undefined, false, false, true));
      const historyUk = (profile.ukSinglesHistory && profile.ukSinglesHistory.length > 0)
        ? profile.ukSinglesHistory
        : safeChartList(() => generateBillboardChart(profile, totalDays, profile.currentYear, profile.currentMonth, profile.currentDay, undefined, false, true));
      const historyUkAlbums = (profile.ukAlbumsHistory && profile.ukAlbumsHistory.length > 0)
        ? profile.ukAlbumsHistory
        : safeChartList(() => generateBillboard200Chart(profile, totalDays, profile.currentYear, profile.currentMonth, profile.currentDay, undefined, true));
      const historyKorea = (profile.billboardKoreaHistory && profile.billboardKoreaHistory.length > 0)
        ? profile.billboardKoreaHistory
        : safeChartList(() => generateBillboardChart(profile, totalDays, profile.currentYear, profile.currentMonth, profile.currentDay, undefined, false, false, false, true));
      const historyCircleDigital = (profile.circleDigitalHistory && profile.circleDigitalHistory.length > 0)
        ? profile.circleDigitalHistory
        : safeChartList(() => generateCircleDigitalChart(profile, totalDays, profile.currentYear, profile.currentMonth, profile.currentDay));
      const historyCircleAlbum = (profile.circleAlbumHistory && profile.circleAlbumHistory.length > 0)
        ? profile.circleAlbumHistory
        : safeChartList(() => generateCircleAlbumChart(profile, totalDays, profile.currentYear, profile.currentMonth, profile.currentDay));
      const latestMainHot100Date = history?.[history.length - 1]?.weekDate;
      const latestImportedCanHot100 = profile.canadianHot100History?.[profile.canadianHot100History.length - 1];
      const isStaleImportedCanHot100 = !profile.canadianHot100History || profile.canadianHot100History.length === 0 || (
        Boolean(latestMainHot100Date && latestImportedCanHot100?.weekDate && latestImportedCanHot100.weekDate !== latestMainHot100Date)
      ) || Boolean(
        Array.isArray(latestImportedCanHot100?.entries) &&
        latestImportedCanHot100.entries.some(e => Boolean(e) && !e.isPlayer && (
          (typeof e.songId === 'string' && e.songId.startsWith('ai-bb-song-all-')) ||
          (e.weeksOnChart || 0) > 50
        ))
      );
      const historyCanadianHot100 = !isStaleImportedCanHot100
        ? profile.canadianHot100History!
        : (profile.canadianHot100History && profile.canadianHot100History.length > 1 && latestImportedCanHot100?.weekDate === latestMainHot100Date)
          ? [...profile.canadianHot100History.slice(0, -1), ...safeChartList(() => generateBillboardChart(profile, totalDays, profile.currentYear, profile.currentMonth, profile.currentDay, undefined, false, false, false, false, true))]
          : [...(profile.canadianHot100History || []), ...safeChartList(() => generateBillboardChart(profile, totalDays, profile.currentYear, profile.currentMonth, profile.currentDay, undefined, false, false, false, false, true))].slice(-120);

      const latestMainBB200Date = history200?.[history200.length - 1]?.weekDate;
      const latestImportedCanAlbums = profile.canadianAlbumsHistory?.[profile.canadianAlbumsHistory.length - 1];
      const isStaleImportedCanAlbums = !profile.canadianAlbumsHistory || profile.canadianAlbumsHistory.length === 0 || (
        Boolean(latestMainBB200Date && latestImportedCanAlbums?.weekDate && latestImportedCanAlbums.weekDate !== latestMainBB200Date)
      ) || Boolean(
        Array.isArray(latestImportedCanAlbums?.entries) &&
        latestImportedCanAlbums.entries.some(e => Boolean(e) && !e.isPlayer && (
          (typeof e.albumId === 'string' && e.albumId.startsWith('ai-bb200-album-')) ||
          (e.weeksOnChart || 0) > 50
        ))
      );
      const historyCanadianAlbums = !isStaleImportedCanAlbums
        ? profile.canadianAlbumsHistory!
        : (profile.canadianAlbumsHistory && profile.canadianAlbumsHistory.length > 1 && latestImportedCanAlbums?.weekDate === latestMainBB200Date)
          ? [...profile.canadianAlbumsHistory.slice(0, -1), ...safeChartList(() => generateBillboard200Chart(profile, totalDays, profile.currentYear, profile.currentMonth, profile.currentDay, undefined, false, true))]
          : [...(profile.canadianAlbumsHistory || []), ...safeChartList(() => generateBillboard200Chart(profile, totalDays, profile.currentYear, profile.currentMonth, profile.currentDay, undefined, false, true))].slice(-120);

      const cleanedProfile: ArtistProfile = {
        ...profile,
        stats: syncMainFollowers(profile.stats),
        billboardHistory: history,
        billboard200History: history200,
        billboardAlternativeHistory: historyAlt,
        billboardAlternative200History: historyAlt200,
        billboardRapHistory: historyRap,
        billboardRap200History: historyRap200,
        billboardCountryHistory: historyCountry,
        billboardCountry200History: historyCountry200,
        billboardGlobalHistory: historyGlobal,
        billboardGlobalExclUsHistory: historyGlobalExclUs,
        ukSinglesHistory: historyUk,
        ukAlbumsHistory: historyUkAlbums,
        billboardKoreaHistory: historyKorea,
        circleDigitalHistory: historyCircleDigital,
        circleAlbumHistory: historyCircleAlbum,
        canadianHot100History: historyCanadianHot100,
        canadianAlbumsHistory: historyCanadianAlbums,
        lastBillboardUpdateDay: profile.lastBillboardUpdateDay || totalDays,
        merch: profile.merch || [],
        storeBanner: profile.storeBanner || null,
        storeTagline: profile.storeTagline || "Official Artist Merchandise Store",
        songs: (profile.songs || []).map(s => ({ ...s, dailySalesGains: s.dailySalesGains || [] })),
        peakMonthlyListeners: profile.peakMonthlyListeners || profile.stats.monthlyListeners,
        achievedMilestones: profile.achievedMilestones || [],
        activeBoosts: profile.activeBoosts || []
      };
      // Imported save files must never remain inside a Challenge Mode server
      delete (cleanedProfile as any).challengeServer;
      clearPersistedRefForSlot(id);
      const baseSlots = (slotsRef.current && slotsRef.current.length > 0 ? slotsRef.current : slots);
      const updatedSlots = baseSlots.map(slot => slot.id === id ? { id, isEmpty: false, artist: cleanedProfile, lastPlayed: new Date().toLocaleDateString() } : slot);
      slotsRef.current = updatedSlots;
      setSlots(updatedSlots);
      let storageWarning: string | undefined;
      try {
        // Persist ONLY the newly imported slot (other unchanged slots are skipped via lastSavedArtistRef)
        const savedToIdb = await saveLocalSlotsImmediate(updatedSlots, false);
        if (!savedToIdb) {
          storageWarning = 'but browser storage failed to persist this large save. Export a backup copy before closing.';
        }
      } catch (storageErr) {
        console.warn('Local storage persistence skipped during import:', storageErr);
        storageWarning = 'but browser storage quota blocked permanent saving. Export a backup copy before closing.';
      }
      if (userRef.current) {
        saveUserSlot(userRef.current.uid, id, updatedSlots.find(s => s.id === id)!).catch(() => {});
      }
      return { success: true, artistName: cleanedProfile.name, storageWarning };
    } catch (err: any) {
      console.error('handleImportSlot error:', err);
      return { success: false, error: err?.message || 'Failed to validate imported save.' };
    }
  };

  const handleCreateArtist = (profile: ArtistProfile) => {
    if (activeSlotId === null) return;
    const totalDays = toRealCalendarDays({ year: profile.currentYear, month: profile.currentMonth, day: profile.currentDay });
    const initialChart = generateBillboardChart(profile, totalDays, profile.currentYear, profile.currentMonth, profile.currentDay);
    const initialChart200 = generateBillboard200Chart(profile, totalDays, profile.currentYear, profile.currentMonth, profile.currentDay);
    const initialAltChart = generateBillboardChart(profile, totalDays, profile.currentYear, profile.currentMonth, profile.currentDay, Genre.ALTERNATIVE);
    const initialAltChart200 = generateBillboard200Chart(profile, totalDays, profile.currentYear, profile.currentMonth, profile.currentDay, Genre.ALTERNATIVE);
    const initialCountryChart = generateBillboardChart(profile, totalDays, profile.currentYear, profile.currentMonth, profile.currentDay, Genre.COUNTRY);
    const initialCountryChart200 = generateBillboard200Chart(profile, totalDays, profile.currentYear, profile.currentMonth, profile.currentDay, Genre.COUNTRY);
    const initialRapChart = generateBillboardChart(profile, totalDays, profile.currentYear, profile.currentMonth, profile.currentDay, Genre.RAP);
    const initialRapChart200 = generateBillboard200Chart(profile, totalDays, profile.currentYear, profile.currentMonth, profile.currentDay, Genre.RAP);
    const initialGlobalChart = generateBillboardChart(profile, totalDays, profile.currentYear, profile.currentMonth, profile.currentDay, undefined, true);
    const initialGlobalExclUsChart = generateBillboardChart(profile, totalDays, profile.currentYear, profile.currentMonth, profile.currentDay, undefined, false, false, true);
    const initialUkChart = generateBillboardChart(profile, totalDays, profile.currentYear, profile.currentMonth, profile.currentDay, undefined, false, true);
    const initialUkAlbumChart = generateBillboard200Chart(profile, totalDays, profile.currentYear, profile.currentMonth, profile.currentDay, undefined, true);
    const initialKoreaChart = generateBillboardChart(profile, totalDays, profile.currentYear, profile.currentMonth, profile.currentDay, undefined, false, false, false, true);
    const initialCircleDigitalChart = generateCircleDigitalChart(profile, totalDays, profile.currentYear, profile.currentMonth, profile.currentDay);
    const initialCircleAlbumChart = generateCircleAlbumChart(profile, totalDays, profile.currentYear, profile.currentMonth, profile.currentDay);
    const initialCanadianHot100Chart = generateBillboardChart(profile, totalDays, profile.currentYear, profile.currentMonth, profile.currentDay, undefined, false, false, false, false, true);
    const initialCanadianAlbumChart = generateBillboard200Chart(profile, totalDays, profile.currentYear, profile.currentMonth, profile.currentDay, undefined, false, true);

    const initialTweets: Tweet[] = [...(profile.tweets || [])];
    const MAJOR_LABELS = [
      'HYBE x Geffen Records',
      'YG Entertainment',
      'Atlantic Records',
      'Republic Records',
      'Columbia Records',
      'Capitol Records',
      'RCA Records',
      'Epic Records'
    ];
    const currentLabel = profile.recordLabel || 'Independent';

    if (MAJOR_LABELS.includes(currentLabel)) {
      const hasDebutTweet = initialTweets.some(t => t.id.startsWith('cd-debut-announcement-'));
      if (!hasDebutTweet) {
        const isGirlGroup = profile.groupType === 'Girl Group';
        const isBoyGroup = profile.groupType === 'Boy Group';
        const isGroup = profile.groupType === 'Group';
        const isHybeGeffen = currentLabel === 'HYBE x Geffen Records';

        let tweetContent = '';
        if (isHybeGeffen) {
          const groupDescriptor = isGirlGroup 
            ? 'new global girl group' 
            : isBoyGroup 
              ? 'new global boy group' 
              : isGroup 
                ? 'new global group' 
                : 'new global artist';
          tweetContent = `${currentLabel} announces they will debut a ${groupDescriptor}, "${profile.name.trim()}".`;
        } else {
          const descriptor = isGirlGroup 
            ? 'girl group' 
            : isBoyGroup 
              ? 'boy group' 
              : isGroup 
                ? 'group' 
                : 'artist';
          tweetContent = `${currentLabel} announces they have signed ${descriptor}, "${profile.name.trim()}".`;
        }

        const labelLogo = currentLabel === 'YG Entertainment' ? YG_ENTERTAINMENT_LOGO :
                          currentLabel === 'Atlantic Records' ? ATLANTIC_RECORDS_LOGO :
                          currentLabel === 'Republic Records' ? REPUBLIC_RECORDS_LOGO :
                          currentLabel === 'Columbia Records' ? COLUMBIA_RECORDS_LOGO :
                          currentLabel === 'Capitol Records' ? CAPITOL_RECORDS_LOGO :
                          currentLabel === 'RCA Records' ? RCA_RECORDS_LOGO :
                          currentLabel === 'Epic Records' ? EPIC_RECORDS_LOGO :
                          (currentLabel.includes('WMG') || currentLabel.includes('Warner')) ? WMG_WARNER_MUSIC_LOGO :
                          HYBE_GEFFEN_LOGO;

        initialTweets.unshift({
          id: `cd-debut-announcement-${Date.now()}`,
          authorHandle: 'chartdata',
          authorName: 'chart data',
          authorAvatar: CHART_DATA_AVATAR,
          content: tweetContent,
          timestamp: 'Just now',
          likes: Math.floor(Math.random() * 40000 + 125000),
          retweets: Math.floor(Math.random() * 8000 + 22000),
          replies: Math.floor(Math.random() * 1500 + 3800),
          views: Math.floor(Math.random() * 500000 + 3100000),
          isVerified: true,
          media: [
            profile.profilePic || "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=500",
            labelLogo
          ],
          postedDay: totalDays,
        });
      }
    }

    const profileWithCharts: ArtistProfile = {
      ...profile,
      stats: syncMainFollowers(profile.stats),
      billboardHistory: [initialChart],
      billboard200History: [initialChart200],
      billboardAlternativeHistory: [initialAltChart],
      billboardAlternative200History: [initialAltChart200],
      billboardCountryHistory: [initialCountryChart],
      billboardCountry200History: [initialCountryChart200],
      billboardRapHistory: [initialRapChart],
      billboardRap200History: [initialRapChart200],
      billboardGlobalHistory: [initialGlobalChart],
      billboardGlobalExclUsHistory: [initialGlobalExclUsChart],
      ukSinglesHistory: [initialUkChart],
      ukAlbumsHistory: [initialUkAlbumChart],
      billboardKoreaHistory: [initialKoreaChart],
      circleDigitalHistory: [initialCircleDigitalChart],
      circleAlbumHistory: [initialCircleAlbumChart],
      canadianHot100History: [initialCanadianHot100Chart],
      canadianAlbumsHistory: [initialCanadianAlbumChart],
      lastBillboardUpdateDay: totalDays,
      playlistPlacements: [],
      merch: [],
      storeBanner: null,
      storeTagline: "Official Artist Merchandise Store",
      peakMonthlyListeners: 0,
      achievedMilestones: [],
      activeBoosts: [],
      tweets: initialTweets,
      groupType: profile.groupType || 'Solo',
      members: profile.members || [],
      recordLabel: profile.recordLabel || 'Independent',
      ...(pendingChallengeServer ? { challengeServer: pendingChallengeServer } : {}),
    };
    const updatedSlots = slots.map(slot => slot.id === activeSlotId ? { ...slot, isEmpty: false, artist: profileWithCharts, lastPlayed: new Date().toLocaleDateString() } : slot);
    slotsRef.current = updatedSlots;
    setSlots(updatedSlots);
    saveLocalSlotsImmediate(updatedSlots);
    if (userRef.current && activeSlotId !== null) {
      const activeSlot = updatedSlots.find(s => s.id === activeSlotId);
      if (activeSlot) saveUserSlot(userRef.current.uid, activeSlotId, activeSlot).catch(() => {});
    }
    if (profileWithCharts.challengeServer?.code && challengeSessionUidRef.current) {
      syncChallengePlayerStats(challengeSessionUidRef.current, profileWithCharts, { force: true }).catch(() => {});
    }
    setPendingChallengeServer(null);
    setView('HOME');
  };

  const handleUpdateArtist = (updatedProfile: ArtistProfile) => {
    const currentActiveId = activeSlotIdRef.current;
    if (currentActiveId === null) return;
    const syncedProfile = {
      ...updatedProfile,
      stats: syncMainFollowers(updatedProfile.stats)
    };
    setSlots(prevSlots => {
      const updated = prevSlots.map(slot => slot.id === currentActiveId ? { ...slot, artist: syncedProfile } : slot);
      slotsRef.current = updated;
      return updated;
    });
  };

  const computeNextDay = (artist: ArtistProfile): { updatedProfile: ArtistProfile; isFestival: boolean; festivalId?: string } => {
    // Optimization: Build indexed maps for O(1) lookups during day simulation
    const songById = new Map<string, Song>();
    const songByTitleLower = new Map<string, Song>();
    const songByAlbumLower = new Map<string, Song>();
    (artist.songs || []).forEach(s => {
      songById.set(s.id, s);
      songByTitleLower.set(s.title.toLowerCase(), s);
      if (s.projectTitle) {
        const existing = songByAlbumLower.get(s.projectTitle.toLowerCase());
        if (!existing || (s.collabAlbumArtists && s.collabAlbumArtists.length > 0)) {
          songByAlbumLower.set(s.projectTitle.toLowerCase(), s);
        }
      }
    });

    const memberById = new Map<string, any>();
    const memberByNameLower = new Map<string, any>();
    (artist.groupMembers || []).forEach(m => {
      memberById.set(m.id, m);
      memberByNameLower.set(m.name.toLowerCase(), m);
    });

    const getSongQuick = (titleOrId: string): Song | undefined => {
      return songById.get(titleOrId) || songByTitleLower.get(titleOrId.toLowerCase());
    };

    const getMediaForSong = (songTitleOrId: string): string | null => {
      const song = getSongQuick(songTitleOrId);
      if (song) {
        if (song.memberId) {
          const member = memberById.get(song.memberId);
          if (member && member.avatar) return member.avatar;
        }
        if (song.artistName && song.artistName !== artist.name) {
          const member = memberByNameLower.get(song.artistName.toLowerCase());
          if (member && member.avatar) return member.avatar;
        }
      }
      return artist.profilePic;
    };

    const getMediaForAlbum = (albumTitle: string): string | null => {
      const song = songByAlbumLower.get(albumTitle.toLowerCase());
      if (song) {
        if (song.memberId) {
          const member = memberById.get(song.memberId);
          if (member && member.avatar) return member.avatar;
        }
        if (song.artistName && song.artistName !== artist.name) {
          const member = memberByNameLower.get(song.artistName.toLowerCase());
          if (member && member.avatar) return member.avatar;
        }
      }
      return artist.profilePic;
    };

    const getMemberIdForSong = (songTitleOrId: string): string | undefined => {
      const song = getSongQuick(songTitleOrId);
      if (song) {
        if (song.memberId) return song.memberId;
        if (song.artistName && song.artistName !== artist.name) {
          const member = memberByNameLower.get(song.artistName.toLowerCase());
          if (member) return member.id;
        }
      }
      return undefined;
    };

    const getMemberIdForAlbum = (albumTitle: string): string | undefined => {
      const song = songByAlbumLower.get(albumTitle.toLowerCase());
      if (song) {
        if (song.memberId) return song.memberId;
        if (song.artistName && song.artistName !== artist.name) {
          const member = memberByNameLower.get(song.artistName.toLowerCase());
          if (member) return member.id;
        }
      }
      return undefined;
    };

    const getHeaderMediaForSong = (songTitleOrId: string): string | null => {
      const song = getSongQuick(songTitleOrId);
      if (song) {
        if (song.memberId) {
          const member = memberById.get(song.memberId);
          if (member) return member.avatar || artist.profilePic;
        }
        if (song.artistName && song.artistName !== artist.name) {
          const member = memberByNameLower.get(song.artistName.toLowerCase());
          if (member) return member.avatar || artist.profilePic;
        }
      }
      return artist.profilePic;
    };

    const getHeaderMediaForAlbum = (albumTitle: string): string | null => {
      const song = songByAlbumLower.get(albumTitle.toLowerCase());
      if (song) {
        if (song.memberId) {
          const member = memberById.get(song.memberId);
          if (member) return member.avatar || artist.profilePic;
        }
        if (song.artistName && song.artistName !== artist.name) {
          const member = memberByNameLower.get(song.artistName.toLowerCase());
          if (member) return member.avatar || artist.profilePic;
        }
      }
      return artist.profilePic;
    };

    const getArtistLabelForSong = (songTitle: string) => {
      const song = getSongQuick(songTitle);
      
      let baseArtist = artist.name;
      if (song) {
        if (song.isPlayerFeature && song.primaryArtist) {
          baseArtist = song.primaryArtist;
        } else if (song.memberId) {
          const member = memberById.get(song.memberId);
          if (member) {
            baseArtist = member.name;
          }
        } else if (song.artistName && song.artistName !== artist.name) {
          baseArtist = song.artistName;
        }
      }

      // Determine if song is on a collab album
      let collabArtists = song?.collabAlbumArtists;
      if (!collabArtists || collabArtists.length === 0) {
        if (song?.projectTitle) {
          const matchingAlbumSong = songByAlbumLower.get(song.projectTitle.toLowerCase());
          if (matchingAlbumSong && (matchingAlbumSong.releaseType === ReleaseType.COLLAB_ALBUM || (matchingAlbumSong.collabAlbumArtists && matchingAlbumSong.collabAlbumArtists.length > 0))) {
            collabArtists = matchingAlbumSong.collabAlbumArtists;
          }
        }
      }

      // Gather all collaborators / featured artists
      const playerFeatureName = song?.memberId ? (memberById.get(song.memberId)?.name || artist.name) : artist.name;
      const allFeatures = Array.from(new Set([
        ...(song?.isPlayerFeature ? [playerFeatureName] : []),
        ...(song?.featuredArtists || []),
        ...(collabArtists || [])
      ])).filter(name => name && name.trim().toLowerCase() !== baseArtist.trim().toLowerCase());

      if (allFeatures.length > 0) {
        return `${baseArtist} featuring ${allFeatures.join(' & ')}`;
      }

      return baseArtist;
    };

    const getArtistLabelForAlbum = (albumTitle: string) => {
      const matchingSong = songByAlbumLower.get(albumTitle.toLowerCase());
      
      if (matchingSong) {
        if (matchingSong.memberId) {
          const member = memberById.get(matchingSong.memberId);
          if (member) return member.name;
        }
        if (matchingSong.artistName && matchingSong.artistName !== artist.name) {
          return matchingSong.artistName;
        }
      }

      if (matchingSong && matchingSong.collabAlbumArtists && matchingSong.collabAlbumArtists.length > 0) {
        return `${artist.name} & ${matchingSong.collabAlbumArtists.join(' & ')}`;
      }
      return artist.name;
    };

    const getTrackDurationInSeconds = (durationStr: string | undefined): number => {
      if (!durationStr) return 200;
      const clean = durationStr.trim();
      if (clean.includes(':')) {
        const parts = clean.split(':');
        const mins = parseInt(parts[0], 10) || 0;
        const secs = parseInt(parts[1], 10) || 0;
        return mins * 60 + secs;
      }
      const parsed = parseFloat(clean);
      if (!isNaN(parsed)) {
        return parsed > 15 ? parsed : parsed * 60;
      }
      return 200;
    };

    // Track Length Multiplier: Shorter tracks (2:00–2:30 min) naturally generate more daily streams
    // per listener than 5-minute epics because fans loop them more frequently during workout/commute playlists.
    const getTrackLengthMultiplier = (durationStr: string | undefined): number => {
      const seconds = getTrackDurationInSeconds(durationStr);
      if (seconds < 120) {
        // Under 2:00 - High viral / interlude loop velocity
        return 1.25;
      } else if (seconds <= 150) {
        // 2:00 - 2:30 min: The modern streaming sweet spot, highly loopable in commutes & playlists (+20%)
        return 1.20;
      } else if (seconds <= 210) {
        // 2:31 - 3:30 min: Standard radio/pop length
        return 1.00;
      } else if (seconds <= 270) {
        // 3:31 - 4:30 min: Slightly longer
        return 0.90;
      } else {
        // 4:31+ min & 5-minute+ epics: Lower daily loop replay rate
        return 0.75;
      }
    };
    
    // Identify unreleased projects that might release today
    const albumTitlesReleasedToday: string[] = [];
    artist.songs.forEach(s => {
      if (s.status === 'Scheduled' && s.releaseDate) {
        if (s.releaseDate.day === artist.currentDay && s.releaseDate.month === artist.currentMonth && s.releaseDate.year === artist.currentYear) {
          if ((s.releaseType === ReleaseType.ALBUM || s.releaseType === ReleaseType.EP || s.releaseType === ReleaseType.DELUXE || s.releaseType === ReleaseType.RE_UP || s.releaseType === ReleaseType.MIXTAPE || s.releaseType === ReleaseType.LIVE_ALBUM || s.releaseType === ReleaseType.COMPILATION || s.releaseType === ReleaseType.COLLAB_ALBUM) && s.projectTitle && !s.wasSingle) {
            const projectTracksCount = artist.songs.filter(other => other.projectTitle === s.projectTitle).length;
            if (projectTracksCount > 1 && !albumTitlesReleasedToday.includes(s.projectTitle)) {
              albumTitlesReleasedToday.push(s.projectTitle);
            }
          }
        }
      }
    });

    let nextDay = artist.currentDay + 1;
    let nextMonth = artist.currentMonth;
    let nextYear = artist.currentYear;
    const daysInMonth = new Date(nextYear, nextMonth + 1, 0).getDate();
    if (nextDay > daysInMonth) {
      nextDay = 1;
      nextMonth += 1;
      if (nextMonth > 11) {
        nextMonth = 0;
        nextYear += 1;
      }
    }
    const totalDaysElapsed = toRealCalendarDays({ year: nextYear, month: nextMonth, day: nextDay });
    
    let updatedAge = artist.age;
    const isBirthday = (nextMonth === (artist.birthMonth ?? 0) && nextDay === (artist.birthDay ?? 1));
    if (isBirthday) {
      updatedAge = artist.age + 1;
    }
    
    const firstDayOfNextMonth = new Date(nextYear, nextMonth, 1).getDay();
    const dayOfWeekOfNextDay = (firstDayOfNextMonth + nextDay - 1) % 7;
    const isFriday = dayOfWeekOfNextDay === 5;

    // ALIGN WITH BILLBOARD FRIDAY: Charts update strictly on Fridays (matching real-life Friday tracking/chart updates)
    const nextChartWeekDate = `${MONTHS[nextMonth] || 'Jan'} ${nextDay}, ${nextYear}`;
    const latestMainWeekDate = artist.billboardHistory?.[artist.billboardHistory.length - 1]?.weekDate;
    const shouldUpdateBillboard = isFriday && (totalDaysElapsed > artist.lastBillboardUpdateDay || latestMainWeekDate !== nextChartWeekDate);

    if (shouldUpdateBillboard) {
      addNotification('Charts Updated', 'The Billboard charts have been updated for the new week!', 'Chart');
      addNotification('Spotify Charts Updated', 'The Spotify Weekly charts have been updated for the new week!', 'Chart');
    }

    // Award Show Notifications
    // Submissions Start
    if (nextDay === 1) {
      if (nextMonth === 7) addNotification('Grammy Submissions Open', 'The Grammy submission window is now open! Submit your works by Aug 31.', 'Award');
      if (nextMonth === 5) addNotification('VMA Submissions Open', 'The MTV VMA submission window is now open! Submit music videos by June 30.', 'Award');
      if (nextMonth === 2) addNotification('BBMA Submissions Open', 'The Billboard Music Awards submission window is now open! Submit works by March 31.', 'Award');
      if (nextMonth === 0) {
        addNotification('BRIT Awards Submissions Open', 'The BRIT Awards submission window is open for the new season! Submit by Jan 31.', 'Award');
      }
      if (nextMonth === 8) addNotification('AMAs Submissions Open', 'The American Music Awards submission window is now open! Submit works by Sept 30.', 'Award');
      
      // Nominations Reveal Announcements
      if (nextMonth === 10) addNotification('Grammy Nominations Announced', 'The Recording Academy has officially announced the Grammy nominations!', 'Award');
      if (nextMonth === 7) addNotification('VMA Nominations Announced', 'The MTV Video Music Awards nominations have been revealed!', 'Award');
      if (nextMonth === 3) addNotification('BBMA Finalists Announced', 'Billboard has announced the official finalists for the Billboard Music Awards!', 'Award');
      if (nextMonth === 9) addNotification('AMAs Nominations Announced', 'The American Music Awards nominations have been revealed! Fan voting is live.', 'Award');
    }

    // Specific Date Nominations & Ceremony Notifications
    if (nextMonth === 0 && nextDay === 25) {
      addNotification('BRIT Awards Nominations Revealed', 'The BRIT Awards nominations shortlist has officially been revealed!', 'Award');
    }

    // Ceremony Day Alerts
    if (nextMonth === 1 && nextDay === 2) {
      addNotification('Grammy Awards Tonight!', 'The Annual GRAMMY Awards telecast is live tonight! Check your status in the Trophy Room.', 'Award');
    }
    if (nextMonth === 1 && nextDay === 18) {
      addNotification('BRIT Awards Tonight!', 'The BRIT Awards ceremony is live tonight from The O2 Arena in London!', 'Award');
    }
    if (nextMonth === 4 && nextDay === 15) {
      addNotification('Billboard Music Awards Tonight!', 'The Billboard Music Awards live ceremony is tonight celebrating the year in chart dominance!', 'Award');
    }
    if (nextMonth === 8 && nextDay === 12) {
      addNotification('MTV VMAs Tonight!', 'The MTV Video Music Awards live show is TONIGHT! Watch the Moon Persons get handed out.', 'Award');
    }
    if (nextMonth === 10 && nextDay === 20) {
      addNotification('American Music Awards Tonight!', 'The American Music Awards live ceremony is TONIGHT from Los Angeles!', 'Award');
    }

    const currentSongs = artist.songs.map(song => {
      if (song.status === 'Scheduled' && song.releaseDate) {
        const schedVal = song.releaseDate.year * 10000 + song.releaseDate.month * 100 + song.releaseDate.day;
        const nowVal = artist.currentYear * 10000 + artist.currentMonth * 100 + artist.currentDay;
        if (schedVal <= nowVal) return { ...song, status: 'Released' as const };
      }
      return song;
    });

    const songRadioGains: Record<string, { streams: number; followers: number; spins: number; audience: number }> = {};
    const updatedAirplay = artist.activeAirplay.map(air => {
      const station = RADIO_STATIONS.find(s => s.id === air.stationId);
      const song = currentSongs.find(s => s.id === air.songId);
      if (!station || !song) return null;

      // Handle Impact Campaign Days Left
      const isCampaignActive = air.impactCampaignActive && (air.impactCampaignDaysLeft || 0) > 0;
      const nextCampaignDaysLeft = isCampaignActive ? (air.impactCampaignDaysLeft || 0) - 1 : 0;
      const nextCampaignActive = nextCampaignDaysLeft > 0;

      // Handle Exclusive Premiere Days Left
      const isPremiereActive = air.isExclusivePremiere && (air.exclusivePremiereDaysLeft || 0) > 0;
      const nextPremiereDaysLeft = isPremiereActive ? (air.exclusivePremiereDaysLeft || 0) - 1 : 0;
      const nextPremiereActive = nextPremiereDaysLeft > 0;

      // Handle Corporate Radio Deals (iHeartMedia "On The Verge", Audacy "Pick of the Week", BDS Blast)
      const activeCorporateDeal = (artist.corporateRadioDeals || []).find(d => d.songId === air.songId && d.daysLeft > 0);
      const isCorporateActive = Boolean(activeCorporateDeal);

      // Initialize Callout Scores
      const currentPos = air.positiveScore !== undefined ? air.positiveScore : Math.max(30, Math.min(100, Math.floor((song.quality || 50) + (Math.random() * 20 - 5))));
      const currentNeg = air.negativeScore !== undefined ? air.negativeScore : Math.floor(Math.random() * 10 + 5);
      const currentBurn = air.burnoutScore !== undefined ? air.burnoutScore : 0;

      // Update Burnout based on rotation
      let burnoutInc = 0.1;
      const effectiveRotation = (isPremiereActive || (isCorporateActive && activeCorporateDeal?.dealType === 'On The Verge')) ? 'Power' : air.rotation;
      if (effectiveRotation === 'Power') burnoutInc = 1.2 + Math.random() * 0.8;
      else if (effectiveRotation === 'Heavy') burnoutInc = 0.8 + Math.random() * 0.5;
      else if (effectiveRotation === 'Medium') burnoutInc = 0.4 + Math.random() * 0.3;
      else if (effectiveRotation === 'Light') burnoutInc = 0.1 + Math.random() * 0.1;
      
      const nextBurn = Math.min(100, currentBurn + (isPremiereActive ? burnoutInc * 0.5 : burnoutInc));
      const nextNeg = Math.min(100, currentNeg + (Math.random() < 0.1 ? 1 : 0));
      const nextPos = Math.max(0, currentPos - (nextBurn > 45 ? (nextBurn - 45) * 0.2 : 0));

      const spinsMap: Record<RadioRotation, number> = { 
        'Power': Math.floor(45 + Math.random() * 15), 
        'Heavy': Math.floor(25 + Math.random() * 10), 
        'Medium': Math.floor(15 + Math.random() * 10), 
        'Light': Math.floor(5 + Math.random() * 5), 
        'Recurrent': Math.floor(2 + Math.random() * 3) 
      };
      
      // Song grows over time on radio, takes 14 days to reach full potential
      const growthFactor = (isCampaignActive || isPremiereActive || isCorporateActive) ? 1.0 : Math.min(1, (air.consecutiveDays + 1) / 14);
      let spinsToday = Math.floor((spinsMap[effectiveRotation] || 5) * growthFactor);
      
      // Impact campaign or Exclusive gives a huge 2.0x boost to daily spins!
      if (isCampaignActive || isPremiereActive) {
        spinsToday = Math.floor(spinsToday * 2.0);
      }

      // Corporate Syndication Multiplier (e.g. 2.5x for On The Verge, 1.8x for Pick of the Week)
      if (isCorporateActive && activeCorporateDeal) {
        spinsToday = Math.floor(spinsToday * activeCorporateDeal.spinsBoostMultiplier);
      }

      // Reaching #1 on an Apple Music City chart unlocks local radio stations (+30% spins boost)
      const isLocalCityStationUnlocked = (artist.unlockedAppleMusicCities || []).some(cityName => {
        const cLower = cityName.toLowerCase();
        return station.name.toLowerCase().includes(cLower) ||
               (cLower === 'london' && station.country === 'UK') ||
               (cLower === 'paris' && station.country === 'France') ||
               (cLower === 'tokyo' && station.country === 'Japan') ||
               (cLower === 'seoul' && station.country === 'South Korea') ||
               (cLower === 'lagos' && (station.country === 'Nigeria' || (station as any).country === 'NGA'));
      });
      if (isLocalCityStationUnlocked) {
        spinsToday = Math.floor(spinsToday * 1.30);
      }

      // Dynamic Dayparting & Audience Weighting:
      // Morning Drive (6 AM - 10 AM, 3.0x weight)
      // Midday (10 AM - 3 PM, 1.6x weight)
      // Afternoon Drive (3 PM - 7 PM, 2.8x weight)
      // Overnight (7 PM - 6 AM, 0.5x weight)
      let morningRatio = 0.15;
      let middayRatio = 0.35;
      let afternoonRatio = 0.25;
      let overnightRatio = 0.25;

      if (effectiveRotation === 'Power') {
        morningRatio = 0.30;
        middayRatio = 0.25;
        afternoonRatio = 0.35;
        overnightRatio = 0.10;
      } else if (effectiveRotation === 'Heavy') {
        morningRatio = 0.25;
        middayRatio = 0.30;
        afternoonRatio = 0.30;
        overnightRatio = 0.15;
      } else if (effectiveRotation === 'Light') {
        morningRatio = 0.05;
        middayRatio = 0.20;
        afternoonRatio = 0.15;
        overnightRatio = 0.60;
      } else if (effectiveRotation === 'Recurrent') {
        morningRatio = 0.02;
        middayRatio = 0.08;
        afternoonRatio = 0.10;
        overnightRatio = 0.80;
      }

      const morningSpins = Math.round(spinsToday * morningRatio);
      const middaySpins = Math.round(spinsToday * middayRatio);
      const afternoonSpins = Math.round(spinsToday * afternoonRatio);
      const overnightSpins = Math.max(0, spinsToday - (morningSpins + middaySpins + afternoonSpins));

      // Weighted Audience Impressions based on real-world Daypart listeners
      const weightedDaypartImpact = (morningSpins * 3.0) + (middaySpins * 1.6) + (afternoonSpins * 2.8) + (overnightSpins * 0.5);
      const addedAudience = Math.round(weightedDaypartImpact * (station.audienceReach / 100) / 7.9);

      const addedStreams = Math.floor(spinsToday * (station.audienceReach / 1000000));
      const addedFollowers = Math.floor(spinsToday * (station.audienceReach / 500000));
      
      if (!songRadioGains[air.songId]) { songRadioGains[air.songId] = { streams: 0, followers: 0, spins: 0, audience: 0 }; }
      songRadioGains[air.songId].streams += addedStreams;
      songRadioGains[air.songId].followers += addedFollowers;
      songRadioGains[air.songId].spins += spinsToday;
      songRadioGains[air.songId].audience += addedAudience;
      
      let nextRotation = air.rotation;
      const momentum = song.monthlyListeners;
      const threshold = station.minStreamsRequired;
      if (air.rotation === 'Light' && momentum > threshold * 1.2) nextRotation = 'Medium';
      else if (air.rotation === 'Medium' && momentum > threshold * 2.5) nextRotation = 'Heavy';
      else if (air.rotation === 'Heavy' && momentum > threshold * 5.0) nextRotation = 'Power';
      if (momentum < threshold * 0.5 && air.rotation !== 'Recurrent') { 
        const tiers: RadioRotation[] = ['Power', 'Heavy', 'Medium', 'Light', 'Recurrent']; 
        const currentIdx = tiers.indexOf(air.rotation); 
        nextRotation = tiers[Math.min(tiers.length - 1, currentIdx + 1)]; 
      }
      
      // Decay corporate high rotation once deal ends if natural momentum does not support it:
      if (!isCorporateActive && !isPremiereActive && !isCampaignActive) {
        if (nextRotation === 'Power' && momentum < threshold * 5.0) {
          nextRotation = momentum > threshold * 2.5 ? 'Heavy' : (momentum > threshold * 1.2 ? 'Medium' : 'Light');
        } else if (nextRotation === 'Heavy' && momentum < threshold * 2.5) {
          nextRotation = momentum > threshold * 1.2 ? 'Medium' : 'Light';
        }
      }
      
      const agePenalty = Math.max(0, (air.consecutiveDays - 45) / 100);
      const burnoutPenalty = nextBurn > 50 ? (nextBurn - 50) * 1.5 : 0;
      const performance = Math.max(0, Math.min(100, (momentum / (threshold + 1)) * 100 - agePenalty - burnoutPenalty));
      
      // Programmers won't drop songs while actively on an Impact Campaign push, Corporate Deal, or Exclusive Premiere
      let dropChance = 0;
      if (!isCampaignActive && !isPremiereActive && !isCorporateActive) {
        dropChance = air.consecutiveDays > 90 ? 0.3 : (performance < 15 ? 0.2 : 0);
        if (nextBurn > 70) dropChance = Math.max(dropChance, 0.4);
      }

      if (nextBurn > 78 && !isCampaignActive && !isPremiereActive && !isCorporateActive) {
        addNotification('Radio Airplay Drop (Burnout)', `"${song.title}" was pulled from rotation on ${station.name} due to heavy listener burnout (Burnout: ${Math.floor(nextBurn)}%).`, 'System');
        return null;
      }
      if (Math.random() < dropChance) {
        addNotification('Radio Airplay Drop', `"${song.title}" was dropped from rotation on ${station.name}.`, 'System');
        return null;
      }

      // Spindicator Bullet & Spin Delta calculation
      const avgPrevDailySpins = air.consecutiveDays > 0 ? (air.totalSpins / air.consecutiveDays) : spinsToday;
      const spinChangeWeekly = Math.round((spinsToday - avgPrevDailySpins) * 7);
      const hasBullet = spinChangeWeekly >= 0;

      return { 
        ...air, 
        rotation: (isPremiereActive || (isCorporateActive && activeCorporateDeal?.dealType === 'On The Verge')) ? 'Power' : nextRotation, 
        consecutiveDays: air.consecutiveDays + 1, 
        performanceScore: performance, 
        totalSpins: air.totalSpins + spinsToday,
        positiveScore: nextPos,
        negativeScore: nextNeg,
        burnoutScore: nextBurn,
        impactCampaignActive: nextCampaignActive,
        impactCampaignDaysLeft: nextCampaignDaysLeft,
        isExclusivePremiere: nextPremiereActive,
        exclusivePremiereDaysLeft: nextPremiereDaysLeft,
        dayparts: {
          morningDrive: morningSpins,
          midday: middaySpins,
          afternoonDrive: afternoonSpins,
          overnight: overnightSpins
        },
        hasBullet,
        spinChangeWeekly,
        audienceChangeWeekly: Math.round(spinChangeWeekly * (station.audienceReach / 100) / 7.9)
      };
    }).filter((air) => air !== null) as ActiveAirplay[];

    const soldOutTweets: Tweet[] = [];
    let dailyMerchRevenue = 0;
    const merchSalesByProject: Record<string, number> = {};
    const merchUsaSalesByProject: Record<string, number> = {};
    const merchUkSalesByProject: Record<string, number> = {};
    const merchSinglePhysicalSalesBySong: Record<string, { total: number; usa: number; uk: number }> = {};
    
    let merchPriceMultiplier = 1.0;
    (artist.brandDeals || []).filter(d => d.status === 'Active').forEach(deal => {
      if (deal.type === 'Luxury Ambassador') merchPriceMultiplier *= 1.5;
    });

    Object.values(artist.brandRelationships || {}).forEach(rel => {
      if (rel.brandName === 'Gucci' && rel.level >= 2) merchPriceMultiplier *= 1.25;
      if (rel.brandName === 'Gucci' && rel.level >= 3) merchPriceMultiplier *= 1.50;
    });

    const updatedMerch = (artist.merch || []).map(item => {
      if (item.status === 'Archived' || item.stock <= 0) return item;
      
      // Calculate days since release
      const releaseDay = toRealCalendarDays(item.releaseDate);
      const currentDay = toRealCalendarDays({ year: artist.currentYear, month: artist.currentMonth, day: artist.currentDay });
      const daysSinceRelease = Math.max(0, currentDay - releaseDay);
      
      // Hype decay factor: starts at 1.0, decays over time. 
      // High initial hype for the first 7 days, then drops.
      let hypeDecay = 1.0;
      if (daysSinceRelease === 0) hypeDecay = 2.5;
      else if (daysSinceRelease <= 3) hypeDecay = 1.5;
      else if (daysSinceRelease <= 7) hypeDecay = 1.0;
      else {
        hypeDecay = Math.max(0.02, Math.pow(0.94, daysSinceRelease - 7));
      }
      
      const priceFactor = Math.max(0.1, 1 - (item.price / 250)); 
      const baseConversion = (0.00003 + Math.random() * 0.00009); 
      const conversionRate = baseConversion * priceFactor * hypeDecay;
      
      const artistHype = (artist.stats.followers * 0.4) + (artist.stats.monthlyListeners * 0.6);
      let units = Math.floor(artistHype * conversionRate);
      
      // Apply Merch boosts
      let merchMultiplier = 1.0;
      (artist.activeBoosts || []).forEach(boost => {
        if (boost.type === 'Merch') {
          merchMultiplier *= boost.multiplier;
        }
      });
      units = Math.floor(units * merchMultiplier);
      
      // Boost sales if it's a "Best Seller" (already sold a lot)
      if (item.unitsSold > 5000) units = Math.floor(units * 1.2);
      
      units = Math.min(units, item.stock); 
      const remainingStock = item.stock - units;

      if (units > 0 && remainingStock === 0) {
        addNotification('Merch Sold Out', `"${item.name}" has completely sold out!`, 'System');
        
        const pbLikes = Math.floor(artist.stats.followers / 30 + 10000);
        const merchDataUrl = `merch-data:${encodeURIComponent(JSON.stringify({
          name: item.name,
          type: item.type,
          productImage: item.productImage || artist.profilePic,
          color: item.color || item.vinylVariantColor,
          vinylVariantColor: item.vinylVariantColor || '#34d399',
          formatVariant: item.formatVariant || (item.type === 'CD' ? 'CD Single' : item.type === 'Vinyl' ? 'Standard Vinyl' : item.type),
          artistName: artist.name,
          projectName: item.name
        }))}`;

        // Pop Base Fan Hype Tweet (with artist profile pic and merch mockup pic)
        soldOutTweets.push({
           id: `popbase-soldout-${item.id}-${totalDaysElapsed}`,
           authorHandle: 'PopBase',
           authorName: 'Pop Base',
           authorAvatar: POP_BASE_AVATAR,
           content: `BREAKING: ${artist.name}’s “${item.name}” has officially SOLD OUT completely. Fans are desperately begging for a restock! 😭🔥\n\nDid you secure yours? merch.${artist.name.toLowerCase().replace(/\s+/g, '')}.com 🔗`,
           timestamp: 'Just now',
           likes: pbLikes,
           retweets: Math.floor(pbLikes / 7),
           replies: Math.floor(pbLikes / 25),
           views: pbLikes * 20,
           isVerified: true,
           media: [artist.profilePic || '', merchDataUrl].filter(Boolean)
        });
      }

      // Geographic breakdown: Strict separation between USA and UK
      let usaMerchUnits = 0;
      let ukMerchUnits = 0;
      if (item.targetRegion === 'USA') {
        usaMerchUnits = units;
        ukMerchUnits = 0;
      } else if (item.targetRegion === 'UK') {
        usaMerchUnits = 0;
        ukMerchUnits = units;
      } else {
        // Global store: ~38% US market, ~16% UK market, rest of world ~46%
        // Country music artists sell predominantly to the US market (~80%)
        const isCountryArtist = artist.mainGenre === Genre.COUNTRY || (artist as any).genre === Genre.COUNTRY;
        const usShare = isCountryArtist ? 0.80 : (0.35 + Math.random() * 0.08);
        const ukShare = isCountryArtist ? 0.04 : (0.14 + Math.random() * 0.04);
        usaMerchUnits = Math.floor(units * usShare);
        ukMerchUnits = Math.floor(units * ukShare);
      }

      if (units > 0 && item.projectId) { 
        merchSalesByProject[item.projectId] = (merchSalesByProject[item.projectId] || 0) + units; 
        merchUsaSalesByProject[item.projectId] = (merchUsaSalesByProject[item.projectId] || 0) + usaMerchUnits;
        merchUkSalesByProject[item.projectId] = (merchUkSalesByProject[item.projectId] || 0) + ukMerchUnits;

        // Physical single sales (Vinyls & CDs specifically count for the 1 single track)
        const isPhysicalSingle = item.type === 'Vinyl' || item.type === 'CD' || item.type === 'Cassingle';
        if (isPhysicalSingle) {
          const prevSingle = merchSinglePhysicalSalesBySong[item.projectId] || { total: 0, usa: 0, uk: 0 };
          merchSinglePhysicalSalesBySong[item.projectId] = {
            total: prevSingle.total + units,
            usa: prevSingle.usa + usaMerchUnits,
            uk: prevSingle.uk + ukMerchUnits
          };
        }
      }
      
      // Apply Brand Deal Merch Price Multiplier
      const revenue = units * (item.price * merchPriceMultiplier);
      dailyMerchRevenue += revenue;
      return { 
        ...item, 
        stock: remainingStock, 
        unitsSold: item.unitsSold + units, 
        usaUnitsSold: (item.usaUnitsSold || 0) + usaMerchUnits,
        ukUnitsSold: (item.ukUnitsSold || 0) + ukMerchUnits,
        totalRevenue: item.totalRevenue + revenue 
      };
    });

    let dailyStreamsTotal = 0;
    let dailyAppleMusicStreamsTotal = 0;
    let dailyAmazonMusicStreamsTotal = 0;
    let dailyYoutubeMusicStreamsTotal = 0;
    let dailySoundCloudStreamsTotal = 0;
    let dailySalesTotal = 0;
    let dailyUsaSalesTotal = 0;
    let totalRadioFollowers = 0;
    const projectsDailyStreams: Record<string, number> = {};
    const projectsDailyPreSaves: Record<string, number> = {};
    let dailyStreamMultiplier = 1.0;
    (artist.activeBoosts || []).forEach(boost => { 
      const isSocialBoost = boost.id?.startsWith('quote-') || 
        boost.id?.startsWith('social-') || 
        boost.id?.startsWith('tweet-') || 
        boost.id?.startsWith('brag-') || 
        boost.id?.startsWith('humor-') ||
        boost.source?.toLowerCase().includes('quote') || 
        boost.source?.toLowerCase().includes('brag') || 
        boost.source?.toLowerCase().includes('humor') || 
        boost.source?.toLowerCase().includes('social') || 
        boost.source?.toLowerCase().includes('tweet') || 
        boost.source?.toLowerCase().includes('twitter');

      const isMediaBoost = boost.id?.startsWith('talkshow-boost');
      if (!isSocialBoost && !isMediaBoost && !boost.songId && !boost.albumTitle && (!boost.targetCountry || boost.targetCountry === 'Global') && (!boost.country || boost.country === 'GL') && (!boost.type || boost.type === 'Stream')) {
        dailyStreamMultiplier *= boost.multiplier; 
      }
    });

    const appliedProjectMerchThisDay = new Set<string>();
    const appliedFilmCatalogAlbumThisDay = new Set<string>();
    const activeConcertFilmsForCatalog = (artist.concertFilms || []).filter(
      f =>
        f.phase === 'In Theaters' ||
        f.phase === 'PVOD Window' ||
        (f.streamingBoostDaysLeft || 0) > 0 ||
        (f.awardBoostDaysLeft || 0) > 0
    );
    let filmCatalogAlbumSalesToday = 0;
    let filmCatalogStreamsToday = 0;
    const newViralSongs: { id: string; title: string; releaseYear: number; cover: string | null }[] = [];
    let dailyEvergreenRoyaltiesTotal = 0;
    const processedSongs = currentSongs.map(song => {
      const radioGains = songRadioGains[song.id] || { streams: 0, followers: 0, spins: 0 };
      totalRadioFollowers += radioGains.followers;
      const isAlbumProject = song.releaseType === ReleaseType.ALBUM || song.releaseType === ReleaseType.EP || song.releaseType === ReleaseType.DELUXE || song.releaseType === ReleaseType.RE_UP || song.releaseType === ReleaseType.MIXTAPE || song.releaseType === ReleaseType.LIVE_ALBUM || song.releaseType === ReleaseType.COMPILATION || song.releaseType === ReleaseType.COLLAB_ALBUM;
      
      let albumMerchUnitsForThisSong = 0;
      let albumUsaMerchUnitsForThisSong = 0;
      let albumUkMerchUnitsForThisSong = 0;

      if (song.projectTitle && merchSalesByProject[song.projectTitle] && !appliedProjectMerchThisDay.has(song.projectTitle)) { 
        albumMerchUnitsForThisSong += merchSalesByProject[song.projectTitle]; 
        albumUsaMerchUnitsForThisSong += merchUsaSalesByProject[song.projectTitle] || 0;
        albumUkMerchUnitsForThisSong += merchUkSalesByProject[song.projectTitle] || 0;
        appliedProjectMerchThisDay.add(song.projectTitle); 
      }

      // Physical single sales (Vinyls & CDs linked specifically to this 1 song ID)
      const singlePhysicalSales = merchSinglePhysicalSalesBySong[song.id] || { total: 0, usa: 0, uk: 0 };
      
      if (song.status !== 'Released') {
        let addedPreSaves = 0;
        if (song.status === 'Scheduled' && song.releaseDate) {
          const projectKey = song.projectTitle || song.title;
          if (!projectsDailyPreSaves.hasOwnProperty(projectKey)) {
             const relTotal = toRealCalendarDays(song.releaseDate);
             const currentTotal = toRealCalendarDays({ year: artist.currentYear, month: artist.currentMonth, day: artist.currentDay });
             const daysUntil = relTotal - currentTotal;
             
             if (daysUntil > 0) {
               // Realistic pre-save growth - aimed at hitting the user's 5% target for top projects
               // Base daily conversion rate (standard: ~0.05% per day, boosted by hype)
               let baseConversion = 0.0006 + (Math.random() * 0.0006); 
               
               // Genre Multipliers
               if (song.genre === Genre.POP) baseConversion *= 1.25;
               else if (song.genre === Genre.RAP) baseConversion *= 1.15;
               else if (song.genre === Genre.KPOP) baseConversion *= 2.0; // K-Pop fans are pre-save machines
               else if (song.genre === Genre.RB) baseConversion *= 1.1;

               // Hype factor from streaming engagement (Monthly Listeners vs Followers)
               const buzzRatio = (artist.stats.monthlyListeners || 1) / (artist.stats.followers || 1);
               const engagementMultiplier = 1 + (Math.min(buzzRatio, 6) * 0.4);
               baseConversion *= engagementMultiplier;

               // Momentum: Prestige impact
               const prestigeFactor = 1 + ((artist.stats.prestige || 0) / 100);
               baseConversion *= prestigeFactor;

               // Independent & rookie pacing: smaller grassroots pre-save reach without major label push
               const isIndependentRookie = (!artist.contract || artist.recordLabel === 'Independent' || artist.contract.labelName === 'Independent') && (artist.stats.followers || 0) < 150000;
               if (isIndependentRookie) {
                 baseConversion *= 0.55;
               }

               let hypeFactor = 1.0;
               if (daysUntil <= 2) hypeFactor = 15.0; // Release week spike
               else if (daysUntil <= 7) hypeFactor = 6.0;
               else if (daysUntil <= 14) hypeFactor = 3.5;
               else if (daysUntil <= 21) hypeFactor = 1.8;
               
               // Incorporate viral Twitter/X stans and TikTok short-form followers directly into pre-save conversions
               const effectiveSocialBase = (artist.stats.followers || 0) + 
                                           ((artist.stats.twitterFollowers || 0) * 0.35) + 
                                           ((artist.stats.tiktokFollowers || 0) * 0.15);
               addedPreSaves = Math.floor(effectiveSocialBase * baseConversion * hypeFactor);
               projectsDailyPreSaves[projectKey] = addedPreSaves;
             }
          } else {
             addedPreSaves = projectsDailyPreSaves[projectKey];
          }
        }

        const updatedDailyGains = [...(song.dailyStreamGains || []), 0];
        const updatedDailyFilteredGains = [...(song.dailyFilteredStreamGains || []), 0];
        const updatedDailyPreSaveGains = [...(song.dailyPreSaveGains || []), addedPreSaves];
        const updatedDailyAppleMusicGains = [...(song.dailyAppleMusicStreamGains || []), 0];
        const updatedDailyAmazonMusicGains = [...(song.dailyAmazonMusicStreamGains || []), 0];
        const updatedDailyYoutubeMusicGains = [...(song.dailyYoutubeMusicStreamGains || []), 0];
        const updatedDailySoundCloudGains = [...(song.dailySoundCloudStreamGains || []), 0];
        const validMerchSales = (isAlbumProject ? albumMerchUnitsForThisSong : 0) + singlePhysicalSales.total;
        const validUsaMerchSales = (isAlbumProject ? albumUsaMerchUnitsForThisSong : 0) + singlePhysicalSales.usa;
        const validUkMerchSales = (isAlbumProject ? albumUkMerchUnitsForThisSong : 0) + singlePhysicalSales.uk;
        const updatedDailySales = [...(song.dailySalesGains || []), validMerchSales];
        const updatedDailyUsaSales = [...(song.dailyUsaSalesGains || []), validUsaMerchSales];
        const updatedDailyUkSales = [...(song.dailyUkSalesGains || []), validUkMerchSales];
        const updatedDailyItunesSalesGains = [...(song.dailyItunesSalesGains || []), 0];
        const updatedDailyRadioSpins = [...(song.dailyRadioSpins || []), 0];
        return { 
          ...song, 
          dailyStreamGains: updatedDailyGains, 
          dailyFilteredStreamGains: updatedDailyFilteredGains,
          filteredStreams: song.filteredStreams || 0,
          dailyAppleMusicStreamGains: updatedDailyAppleMusicGains, 
          dailyAmazonMusicStreamGains: updatedDailyAmazonMusicGains, 
          dailyYoutubeMusicStreamGains: updatedDailyYoutubeMusicGains,
          dailySoundCloudStreamGains: updatedDailySoundCloudGains,
          dailySalesGains: updatedDailySales, 
          dailyUsaSalesGains: updatedDailyUsaSales,
          dailyUkSalesGains: updatedDailyUkSales,
          dailyItunesSalesGains: updatedDailyItunesSalesGains,
          dailyRadioSpins: updatedDailyRadioSpins, 
          sales: song.sales + validMerchSales,
          usaSales: (song.usaSales || 0) + validUsaMerchSales,
          ukSales: (song.ukSales || 0) + validUkMerchSales,
          preSaves: (song.preSaves || 0) + addedPreSaves,
          dailyPreSaveGains: updatedDailyPreSaveGains,
          monthlyListeners: Math.floor(updatedDailyGains.slice(-28).reduce((a, b) => a + b, 0) / (5.2 + Math.min(3.5, ((song.streams || 0) / 150000000) * 2.0) + (Math.min(1.0, (artist.stats.loyalty || 50) / 100) * 1.5))) 
        };
      }
      
      let playlistBoost = 0;
      artist.playlistPlacements.forEach(p => {
        if (p.songId === song.id) {
          let baseBoost = 0;
          if (p.playlistName === "Today's Top Hits") baseBoost = 425000;
          else if (p.playlistName === "Hot Hits USA") baseBoost = 336000;
          else if (p.playlistName === "Hot Hits Canada") baseBoost = 116000;
          else if (p.playlistName === "Hot Hits Australia") baseBoost = 92000;
          else if (p.playlistName === "Hot Hits UK") baseBoost = 288000;
          else if (p.playlistName === "Just Hits") baseBoost = 304000;
          else if (p.playlistName === "Hot Hits Egypt") baseBoost = 44000;
          else if (p.playlistName === "Hot Hits Singapore") baseBoost = 33600;
          else if (p.playlistName === 'New Music Friday') baseBoost = 224000;
          else if (p.playlistName === 'HOT GIRL SUMMER') baseBoost = 210000;
          else if (p.playlistName === 'Pop Rising') baseBoost = 196000;
          else if (p.playlistName === 'Hot girl shit') baseBoost = 180000;
          else if (p.playlistName === 'Big on the internet') baseBoost = 116000;
          else if (p.playlistName === 'Rockstars Never die') baseBoost = 168000;
          else if (p.playlistName === 'Music is my only drug') baseBoost = 108000;
          else if (p.playlistName === 'I AM MY PRIORITY') baseBoost = 100000;
          else if (p.playlistName === 'Baddies gone wild') baseBoost = 88000;
          else if (p.playlistName === 'THIS IS FEMININE RAGE') baseBoost = 76000;
          else if (p.playlistName === 'If not now then what?') baseBoost = 73600;
          else if (p.playlistName === "I'm that girl") baseBoost = 68000;
          else if (p.playlistName === 'Babydoll') baseBoost = 65600;
          else if (p.playlistName === 'CUNT') baseBoost = 64000;
          else if (p.playlistName === 'Juicy') baseBoost = 60000;
          else if (p.playlistName === 'National anthem for sluts') baseBoost = 52000;
          else if (p.playlistName === 'BITE ME') baseBoost = 52000;
          else if (p.playlistName === 'sad girlz club') baseBoost = 48000;
          else if (p.playlistName === 'living dead girl') baseBoost = 44000;
          else if (p.playlistName === "She's Back") baseBoost = 36000;
          else if (p.playlistName === 'ghost girl') baseBoost = 32000;
          else if (p.playlistName === 'fuck what they think') baseBoost = 28000;
          else baseBoost = 20000;
          const addedDay = p.addedDay || (totalDaysElapsed - 14);
          const daysInPlaylist = Math.max(0, totalDaysElapsed - addedDay);
          const pDecay = Math.max(0.01, 1 - (daysInPlaylist / 120));
          playlistBoost += (baseBoost * pDecay);
        }
      });

      const isPostReleaseSingle = !!song.postReleaseSingleDate;
      const isNonSingleAlbumTrack = (!song.wasSingle || isPostReleaseSingle) && isAlbumProject;

      const relDate = song.originalReleaseDate || song.releaseDate;
      let daysOut = 0;
      if (relDate) { const relTotal = toRealCalendarDays(relDate); daysOut = Math.max(0, toRealCalendarDays({ year: artist.currentYear, month: artist.currentMonth, day: artist.currentDay }) - relTotal); } 
      else { daysOut = 30; }

      const decayThreshold = isNonSingleAlbumTrack ? 180 : 365;

      // 1. Day 1 Spike vs. Day 2 Drop & Calendar Lifecycle Dynamics:
      // Most high-profile releases debut at their peak on Friday, drop 15%–25% on Saturday/Sunday (weekend dip),
      // rebound slightly on Monday, and then enter a natural decay curve unless propelled by a hit.
      let dayLifecycleMultiplier = 1.0;
      if (daysOut === 0) {
        dayLifecycleMultiplier = 1.75; // Debut peak spike
      } else if (daysOut === 1) {
        dayLifecycleMultiplier = 1.35; // Day 2 Drop (~23% drop from Day 1 debut peak)
      } else if (daysOut === 2) {
        dayLifecycleMultiplier = 1.25;
      } else if (daysOut <= 7) {
        dayLifecycleMultiplier = 1.15;
      }

      // Weekend dip (Saturday/Sunday) vs. Monday Rebound:
      let dayOfWeekMultiplier = 1.0;
      if (dayOfWeekOfNextDay === 6 || dayOfWeekOfNextDay === 0) {
        // Saturday (6) or Sunday (0): 15%–25% weekend dip across DSPs
        dayOfWeekMultiplier = 0.82;
      } else if (dayOfWeekOfNextDay === 1) {
        // Monday (1): Rebounds slightly (+10%–15% vs weekend dip)
        dayOfWeekMultiplier = 1.02;
      } else if (dayOfWeekOfNextDay === 5) {
        // Friday (5): New Music Friday boost
        dayOfWeekMultiplier = 1.05;
      }

      // 2. Hit Trajectory Archetypes:
      let songArchetype = song.trajectoryArchetype;
      if (songArchetype === 'ViralTikTokSpike') {
        songArchetype = 'Standard';
      }

      if (!songArchetype && (song.status === 'Released' || daysOut > 0)) {
        const hasLargeHype = (song.preSaves || 0) >= 2000 || (artist.stats.followers || 0) >= 350000;
        const seed = song.id.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
        const roll = (seed % 100) / 100;
        if (hasLargeHype && roll < 0.45) {
          songArchetype = 'Frontloaded';
        } else if (roll < 0.25 || ((song.quality || 70) >= 80 && roll < 0.40)) {
          songArchetype = 'SlowBurner';
        } else {
          songArchetype = 'Standard';
        }
      }

      let archetypeDecay = 1.0;
      if (songArchetype === 'Frontloaded') {
        // The Frontloaded Hype Track: smooth taper across weeks
        if (daysOut <= 7) {
          archetypeDecay = 1.35; // Huge first week
        } else if (daysOut <= 14) {
          const t = (daysOut - 7) / 7;
          archetypeDecay = 1.35 - t * (1.35 - 0.85); // Smooth week 2 taper
        } else if (daysOut <= 21) {
          const t = (daysOut - 14) / 7;
          archetypeDecay = 0.85 - t * (0.85 - 0.50); // Continuous week 3 glide
        } else {
          archetypeDecay = Math.max(0.12, 0.50 * Math.pow(0.985, daysOut - 21));
        }
      } else if (songArchetype === 'SlowBurner') {
        // The Sleeper / Slow Burner
        if (daysOut <= 7) {
          archetypeDecay = 0.68;
        } else if (daysOut <= 14) {
          archetypeDecay = 0.82;
        } else if (daysOut <= 28) {
          archetypeDecay = 1.20; // Weeks 3-4 word of mouth
        } else if (daysOut <= 42) {
          archetypeDecay = 1.65; // Weeks 5-6 algorithmic pickup
        } else if (daysOut <= 56) {
          archetypeDecay = 2.20; // Weeks 7-8 playlist growth
        } else if (daysOut <= 84) {
          // Reaches peak streams in week 8–12 (days 57 to 84)
          archetypeDecay = 2.90 + ((daysOut % 7) * 0.04);
        } else {
          archetypeDecay = Math.max(1.10, 2.85 * Math.pow(0.996, daysOut - 84));
        }
      } else {
        // Standard Trajectory: Smooth exponential transition across decayThreshold
        if (daysOut <= 7) {
          archetypeDecay = 1.15;
        } else if (daysOut <= decayThreshold) {
          archetypeDecay = Math.max(0.60, 1.15 * Math.pow(0.995, daysOut - 7));
        } else {
          const thresholdVal = Math.max(0.60, 1.15 * Math.pow(0.995, decayThreshold - 7));
          archetypeDecay = Math.max(0.12, thresholdVal * Math.pow(0.991, daysOut - decayThreshold));
        }
      }

      let organicDecay = archetypeDecay * dayLifecycleMultiplier * dayOfWeekMultiplier;
      
      // Social Media Followers vs. Active Music Listeners Conversion Engine:
      // Realistically converts social audiences into active music listeners:
      // - Core Music (Spotify/Apple) followers: 1.0x (Core active music listeners)
      // - Patreon Members: 4.0x (Superfans with high repeat listening density)
      // - Twitter/X Followers: 0.80x (Engaged stanbase & active streaming parties)
      // - YouTube Subscribers: 0.35x (Video & occasional audio listeners)
      // - Instagram Followers: 0.20x (Visual / lifestyle audience)
      // - TikTok Followers: 0.06x (Viral short-form audience / low conversion to core music streaming)
      const baseCoreFollowers = artist.stats.baseFollowers !== undefined 
        ? artist.stats.baseFollowers 
        : Math.max(100, (artist.stats.followers || 100) - ((artist.stats.instagramFollowers || 0) + (artist.stats.tiktokFollowers || 0) + (artist.stats.twitterFollowers || 0) + (artist.stats.youtubeSubscribers || 0) + (artist.stats.snapchatFollowers || 0) + (artist.stats.soundCloudFollowers || 0)));
      
      const patreonSuperfansCount = (artist.patreonData?.tiers || []).reduce((sum: number, tier: any) => sum + (tier.subscribersCount || 0), 0);
      const effectiveActiveAudience = (baseCoreFollowers * 1.0) +
                                      (patreonSuperfansCount * 4.0) +
                                      ((artist.stats.twitterFollowers || 0) * 0.80) +
                                      ((artist.stats.youtubeSubscribers || 0) * 0.35) +
                                      ((artist.stats.instagramFollowers || 0) * 0.20) +
                                      ((artist.stats.tiktokFollowers || 0) * 0.06);

      // Harder: Extremely reduced turnover rate to make 8M daily streams a high bar (God Tier)
      const fanTurnInRate = 0.0018 + (Math.random() * 0.0032); 
      let organicStreamGain = (effectiveActiveAudience * fanTurnInRate) * organicDecay;

      // Pacing and Progression: Independent and Rookie Artists
      // In real life, underground / indie artists without major label funding or playlist editorial backing
      // have lower passive discovery and algorithm reach compared to major label artists with high-budget push.
      const isIndependent = !artist.contract || artist.recordLabel === 'Independent' || artist.contract.labelName === 'Independent';
      const isRookie = (artist.stats.followers || 0) < 200000 && (artist.stats.monthlyListeners || 0) < 600000;
      const hasMajorEditorial = (artist.playlistPlacements || []).some(p => 
        p.songId === song.id && 
        (p.playlistName === "Today's Top Hits" || p.playlistName === "Hot Hits USA" || p.playlistName === "New Music Friday" || p.playlistName === "Pop Rising" || p.playlistName === "Hot Hits UK" || p.playlistName === "HOT GIRL SUMMER" || p.playlistName === "Hot girl shit")
      );
      const hasMajorLabelFunding = Boolean(artist.contract && artist.contract.labelName !== 'Independent');
      const isViralSpike = false;

      let rookiePacingFactor = 1.0;
      if ((isIndependent || isRookie) && !hasMajorEditorial && !hasMajorLabelFunding && !isViralSpike) {
        // Organic indie discovery curve: realistic underground pacing without label push
        rookiePacingFactor = 0.45 + (Math.min(1.0, (artist.stats.followers || 100) / 200000) * 0.35);
      }
      organicStreamGain = Math.floor(organicStreamGain * rookiePacingFactor);
      
      // Dynamic Catalog Streaming Curve (replaces hard permanent flat evergreen floors):
      // Even 50M/100M/250M/500M/1B+ songs naturally rise, dip, fluctuate day-to-day, and slowly cool over time.
      const songTotalAllStreams = (song.streams || 0) + (song.appleMusicStreams || 0) + (song.youtubeMusicStreams || 0) + (song.soundCloudStreams || 0);
      const songCertifiedUnits = (song.sales || 0) + (song.itunesSales || 0) + Math.floor(songTotalAllStreams / 1500);
      const evergreenTierInfo = getSongEvergreenInfo(song);

      // No double-counted flat passive royalty cash; songs earn real streaming royalties from actual streams.
      const evergreenPassiveRoyalties = 0;
      dailyEvergreenRoyaltiesTotal += evergreenPassiveRoyalties;

      // During Hiatus Mode: gentler decay penalty, without freezing daily numbers flat
      if (artist.inHiatus) {
        organicDecay = Math.max(0.85, organicDecay);
        organicStreamGain = Math.max(organicStreamGain, Math.floor((effectiveActiveAudience * 0.0022) * (0.85 + Math.random() * 0.30)));
      }

      const dynamicCatalogPull = computeDynamicCatalogStreams({
        songId: song.id,
        spotifyStreams: song.streams || 0,
        allStreams: songTotalAllStreams,
        certifiedUnits: songCertifiedUnits,
        daysOld: daysOut,
        currentDayNumber: toRealCalendarDays({ year: nextYear, month: nextMonth, day: nextDay }),
        dayOfWeek: dayOfWeekOfNextDay,
        artistInHiatus: Boolean(artist.inHiatus),
        hasActiveEraBuzz: (artist.activeBoosts || []).length > 0,
      });

      if (dynamicCatalogPull > organicStreamGain) {
        // Blend smoothly toward dynamic oscillating catalog pull rather than locking to a fixed floor
        organicStreamGain = Math.floor(organicStreamGain * 0.25 + dynamicCatalogPull * 0.75);
      }

      let songMultiplier = dailyStreamMultiplier;

      (artist.activeBoosts || []).forEach(boost => { 
        const isSocialBoost = boost.id?.startsWith('quote-') || 
          boost.id?.startsWith('social-') || 
          boost.id?.startsWith('tweet-') || 
          boost.id?.startsWith('brag-') || 
          boost.id?.startsWith('humor-') ||
          boost.source?.toLowerCase().includes('quote') || 
          boost.source?.toLowerCase().includes('brag') || 
          boost.source?.toLowerCase().includes('humor') || 
          boost.source?.toLowerCase().includes('social') || 
          boost.source?.toLowerCase().includes('tweet') || 
          boost.source?.toLowerCase().includes('twitter');

        if (isSocialBoost) return; 
        const isSongMatch = boost.songId === song.id;
        const isAlbumMatch = boost.albumTitle && song.projectTitle && boost.albumTitle.toLowerCase() === song.projectTitle.toLowerCase();

        if ((isSongMatch || isAlbumMatch) && (!boost.type || boost.type === 'Stream')) {
          const isMediaPromoBoost = boost.id?.startsWith('talkshow-boost');
          const target = normalizeCountryName(boost.targetCountry || boost.country);
          if (isMediaPromoBoost && target && target !== 'Global') {
            // Media tab promos strictly only help boost streams in that specific country (applied via country charts & region factors)
            // They do not boost streams outside of that target country
            return;
          }
          if (!target || target === 'Global') {
            songMultiplier *= boost.multiplier; 
          } else {
            // Proportional global streaming impact for international country promotions
            let countryWeight = 0.05;
            if (target === 'USA' || target === 'United States') countryWeight = 0.30;
            else if (target === 'UK' || target === 'United Kingdom') countryWeight = 0.30;
            else if (target === 'Canada' || target === 'CA') countryWeight = 0.06;
            else if (target === 'Germany' || target === 'DE') countryWeight = 0.06;
            else if (target === 'Australia' || target === 'AU') countryWeight = 0.05;
            else if (target === 'Brazil' || target === 'BR') countryWeight = 0.06;
            else if (target === 'Japan' || target === 'JP') countryWeight = 0.05;
            else if (target === 'South Korea' || target === 'KR') countryWeight = 0.04;
            else if (target === 'France' || target === 'FR') countryWeight = 0.04;
            songMultiplier *= (1 + ((boost.multiplier - 1) * countryWeight));
          }
        }
      });
      if (song.releaseType === ReleaseType.LIVE_ALBUM) {
        songMultiplier *= 0.40;
      } else if (song.releaseType === ReleaseType.COMPILATION) {
        songMultiplier *= 0.30;
      }

      // Concert Film / Streaming Special Back-Catalog Streaming Surge
      let concertFilmStreamMult = 1.0;
      if (activeConcertFilmsForCatalog.length > 0) {
        activeConcertFilmsForCatalog.forEach(film => {
          const isSetlistSong = (film.setlistSongIds || []).includes(song.id);
          const isLinkedAlbum =
            song.projectTitle &&
            (film.linkedAlbumTitles || []).some(
              t => t.toLowerCase() === song.projectTitle!.toLowerCase()
            );
          const tierBoost =
            film.productionTier === 'imax_event'
              ? 1.38
              : film.productionTier === 'cinema_atmos'
              ? 1.26
              : 1.18;
          const phaseDecay =
            film.phase === 'In Theaters'
              ? film.daysInTheatersElapsed < 7
                ? 1.25
                : 1.0
              : (film.streamingBoostDaysLeft || 0) > 10
              ? 1.2
              : 0.95;

          const baseFilmLift = isSetlistSong
            ? 0.62
            : isLinkedAlbum
            ? 0.44
            : 0.22;
          concertFilmStreamMult *= 1 + baseFilmLift * (tierBoost - 0.15) * phaseDecay;
        });
        concertFilmStreamMult = Math.min(2.6, concertFilmStreamMult);
        songMultiplier *= concertFilmStreamMult;
      }

      let baseAddedStreams = Math.floor(organicStreamGain + radioGains.streams + playlistBoost);
      if (isNonSingleAlbumTrack) {
        // Boosted from 0.15 to 0.35 to make album tracks more viable, 
        // especially for artists with high fan engagement.
        let albumMultiplier = 0.35;
        
        // Reward artists with large fan bases - simulate loyal fans listening to the full album
        if (artist.stats.followers > 1000000) {
          albumMultiplier += Math.min(0.20, (artist.stats.followers / 50000000) * 0.2); 
        }

        // Add track-specific variance so not every album track does the same numbers.
        // This simulates some tracks becoming "fan favorites" while others remain deep cuts.
        const trackSeed = song.id.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
        const trackVariance = 0.4 + ((trackSeed % 120) / 100); // Range: 0.4x to 1.6x of the base multiplier
        albumMultiplier *= trackVariance;
        
        baseAddedStreams = Math.floor(baseAddedStreams * albumMultiplier);
        
        if (isPostReleaseSingle) {
          const prDate = song.postReleaseSingleDate!;
          const prTotal = toRealCalendarDays(prDate);
          const currentTotal = toRealCalendarDays({ year: artist.currentYear, month: artist.currentMonth, day: artist.currentDay });
          if (currentTotal >= prTotal && currentTotal <= prTotal + 30) {
            // Give a bigger boost to post-release singles to simulate the push
            baseAddedStreams = Math.floor(baseAddedStreams * 1.50);
          }
        }
      }
      // Convert opening pre-saves directly into release-day streaming plays
      if (daysOut <= 1 && (song.preSaves || 0) > 0) {
        const preSaveStreams = Math.floor((song.preSaves || 0) * (0.85 + Math.random() * 0.35));
        baseAddedStreams += preSaveStreams;
      }
      // Track Length Multiplier: Shorter tracks (2:00–2:30 min) naturally generate more daily streams per listener
      // than 5-minute epics because fans loop them more frequently during workout/commute playlists.
      const trackLengthMultiplier = getTrackLengthMultiplier(song.duration);
      baseAddedStreams = Math.floor(baseAddedStreams * trackLengthMultiplier);

      const totalAddedStreams = Math.max(0, Math.floor(baseAddedStreams * songMultiplier));
      
      // Apple Music streams: heavily R&B, Hip-Hop, Country, and Pop driven (100% paid subscription tier)
      let appleMusicRatio = 0.42 + (Math.random() * 0.14);
      if (song.genre === Genre.RAP) appleMusicRatio = 0.78 + (Math.random() * 0.16);
      else if (song.genre === Genre.RB) appleMusicRatio = 0.82 + (Math.random() * 0.15);
      else if (song.genre === Genre.COUNTRY) appleMusicRatio = 0.76 + (Math.random() * 0.18); // Country performs exceptionally on Apple Music US
      else if (song.genre === Genre.POP) appleMusicRatio = 0.60 + (Math.random() * 0.14);
      const totalAddedAppleMusicStreams = Math.max(0, Math.floor(totalAddedStreams * appleMusicRatio));

      // Amazon Music streams are generally 15-25% of Spotify streams
      const amazonMusicRatio = 0.15 + (Math.random() * 0.1);
      const totalAddedAmazonMusicStreams = Math.max(0, Math.floor(totalAddedStreams * amazonMusicRatio));

      // YouTube Music streams are generally 20-35% of Spotify streams
      const youtubeMusicRatio = 0.2 + (Math.random() * 0.15);
      const totalAddedYoutubeMusicStreams = Math.max(0, Math.floor(totalAddedStreams * youtubeMusicRatio));

      // SoundCloud streams: Higher for Rap and Electronic
      let soundCloudRatio = 0.15 + (Math.random() * 0.1);
      if (song.genre === Genre.RAP) soundCloudRatio += 0.25;
      if (song.genre === Genre.ELECTRONIC) soundCloudRatio += 0.15;
      const totalAddedSoundCloudStreams = Math.max(0, Math.floor(totalAddedStreams * soundCloudRatio));

      // Pure Digital Sales Volume in the modern 2020s streaming era:
      // In real life (2020s), pure digital song downloads are nearly dead—a #1 song on Billboard often only sells 5,000 to 15,000 digital copies in an entire week (~700 to 2,100 per day),
      // unless mass-bought by dedicated fandoms or physical/merch campaigns.
      const itunesRatio = 0.000010 + (Math.random() * 0.000020);
      const rawAddedItunesSales = Math.floor((totalAddedStreams + totalAddedAppleMusicStreams + totalAddedAmazonMusicStreams + totalAddedYoutubeMusicStreams + totalAddedSoundCloudStreams) * itunesRatio);
      // Soft daily organic cap for standard streaming conversion (~1,500 - 2,200/day max for huge global hits, meaning ~10,000 - 15,000/week)
      // Dedicated stan drives (via ITunesApp) and physical merch singles bypass this to keep gameplay rewarding!
      const totalAddedItunesSales = Math.max(0, Math.min(2200, rawAddedItunesSales));

      // Physical single sales: Vinyls & CDs for this specific 1 song
      // Album merch sales: for full album projects
      let songPhysicalSales = singlePhysicalSales.total;
      let songPhysicalUsaSales = singlePhysicalSales.usa;
      let songPhysicalUkSales = singlePhysicalSales.uk;

      if (isAlbumProject) {
        songPhysicalSales += albumMerchUnitsForThisSong;
        songPhysicalUsaSales += albumUsaMerchUnitsForThisSong;
        songPhysicalUkSales += albumUkMerchUnitsForThisSong;
      }

      // Pure Sales = Physical Merch/Vinyl/CD + Digital Downloads (iTunes)
      // Strictly separated by region: USA physical + USA digital, UK physical + UK digital
      // Country digital sales are concentrated heavily in the USA (~85%)
      const isCountryDigital = (song.genre as any) === Genre.COUNTRY || (song.genre as any) === 'Country';
      const usaItunesShare = isCountryDigital ? 0.85 : 0.27;
      const ukItunesShare = isCountryDigital ? 0.04 : 0.14;
      // Platform Exclusivity & Bonus Track Rules
      const isSpotifyExclusive = song.exclusivePlatform === 'Spotify' || (song.isBonusTrack && song.bonusTrackPlatform === 'Spotify');
      const isAppleMusicExclusive = song.exclusivePlatform === 'Apple Music' || (song.isBonusTrack && song.bonusTrackPlatform === 'Apple Music');
      const isITunesExclusive = song.exclusivePlatform === 'iTunes' || (song.isBonusTrack && song.bonusTrackPlatform === 'iTunes');
      const isYouTubeExclusive = song.exclusivePlatform === 'YouTube Music';
      const isAmazonExclusive = song.exclusivePlatform === 'Amazon Music';
      const isSoundCloudExclusive = song.exclusivePlatform === 'SoundCloud';

      let effectiveItunesSales = totalAddedItunesSales;
      const albumItunesInfo = song.projectTitle ? artist.albumItunesPrices?.[song.projectTitle] : undefined;
      const isSongDiscounted = Boolean(song.isItunesDiscounted || (typeof song.itunesPrice === 'number' && song.itunesPrice < 0.99));
      const isAlbumDiscounted = Boolean(albumItunesInfo?.isDiscounted || (typeof albumItunesInfo?.price === 'number' && albumItunesInfo.price <= 7.99));

      if (isITunesExclusive) {
        effectiveItunesSales = Math.floor(totalAddedItunesSales * 2.5) + Math.floor(60 + Math.random() * 140);
      } else if (isSpotifyExclusive || isAppleMusicExclusive || isYouTubeExclusive || isAmazonExclusive || isSoundCloudExclusive) {
        effectiveItunesSales = 0;
      } else if (effectiveItunesSales > 0 || isSongDiscounted || isAlbumDiscounted) {
        let priceMult = 1.0;
        let bargainBonus = 0;
        if (isSongDiscounted) {
          priceMult = 2.45;
          bargainBonus = Math.floor(45 + Math.random() * 90);
        } else if (typeof song.itunesPrice === 'number' && song.itunesPrice <= 0.99) {
          priceMult = 1.15;
        } else if (typeof song.itunesPrice === 'number' && song.itunesPrice >= 1.99) {
          priceMult = 0.82;
        }
        if (isAlbumDiscounted) {
          priceMult *= 1.45;
          bargainBonus += Math.floor(20 + Math.random() * 45);
        }
        effectiveItunesSales = Math.floor(effectiveItunesSales * priceMult) + bargainBonus;
      }

      // Concert Film Back-Catalog Pure Album Sales Boost (Vinyl/CD/Digital album re-entry & catalog surge)
      let filmAlbumBonusSales = 0;
      let filmAlbumBonusUsa = 0;
      let filmAlbumBonusUk = 0;
      if (
        activeConcertFilmsForCatalog.length > 0 &&
        isAlbumProject &&
        song.projectTitle &&
        !appliedFilmCatalogAlbumThisDay.has(song.projectTitle.toLowerCase())
      ) {
        appliedFilmCatalogAlbumThisDay.add(song.projectTitle.toLowerCase());
        const followerScale = Math.max(80, Math.floor((artist.stats.followers || 100000) * 0.00018));
        let rawFilmAlbumCopies = 0;
        activeConcertFilmsForCatalog.forEach(film => {
          const isLinkedAlbum = (film.linkedAlbumTitles || []).some(
            t => t.toLowerCase() === song.projectTitle!.toLowerCase()
          );
          const filmMomentum =
            film.phase === 'In Theaters'
              ? film.daysInTheatersElapsed < 7
                ? 1.45
                : 0.9
              : (film.streamingBoostDaysLeft || 0) > 10
              ? 1.25
              : 0.75;
          const albumWeight = isLinkedAlbum ? 1.0 : 0.42;
          rawFilmAlbumCopies += Math.floor(
            followerScale * albumWeight * filmMomentum * (0.85 + Math.random() * 0.35)
          );
        });
        filmAlbumBonusSales = Math.min(8500, Math.max(0, rawFilmAlbumCopies));
        const isCountryCatalog = (song.genre as any) === Genre.COUNTRY || (song.genre as any) === 'Country';
        filmAlbumBonusUsa = Math.floor(filmAlbumBonusSales * (isCountryCatalog ? 0.78 : 0.42));
        filmAlbumBonusUk = Math.floor(filmAlbumBonusSales * (isCountryCatalog ? 0.05 : 0.14));
        filmCatalogAlbumSalesToday += filmAlbumBonusSales;
      }

      const dailyAddedSales = songPhysicalSales + effectiveItunesSales + filmAlbumBonusSales;
      const dailyAddedUsaSales =
        songPhysicalUsaSales + Math.floor(effectiveItunesSales * usaItunesShare) + filmAlbumBonusUsa;
      const dailyAddedUkSales =
        songPhysicalUkSales + Math.floor(effectiveItunesSales * ukItunesShare) + filmAlbumBonusUk;

      // ELVIS CLAUSE TEMPORARY HIT CHECK
      let finalAddedStreams = totalAddedStreams;
      let finalAddedAppleMusic = totalAddedAppleMusicStreams;
      let finalAddedAmazon = totalAddedAmazonMusicStreams;
      let finalAddedYoutube = totalAddedYoutubeMusicStreams;
      let finalAddedSoundCloud = totalAddedSoundCloudStreams;
      let remainingHitDays = song.elvisHitDaysRemaining || 0;

      if (remainingHitDays > 0) {
        finalAddedStreams = Math.floor(totalAddedStreams * 0.6); // 40% hit
        finalAddedAppleMusic = Math.floor(totalAddedAppleMusicStreams * 0.6);
        finalAddedAmazon = Math.floor(totalAddedAmazonMusicStreams * 0.6);
        finalAddedYoutube = Math.floor(totalAddedYoutubeMusicStreams * 0.6);
        finalAddedSoundCloud = Math.floor(totalAddedSoundCloudStreams * 0.6);
        remainingHitDays--;
      }

      // Apply Platform Exclusivity constraints & surges
      if (isSpotifyExclusive) {
        finalAddedStreams = Math.floor(finalAddedStreams * 1.25); // +25% Spotify surge
        finalAddedAppleMusic = 0;
        finalAddedAmazon = 0;
        finalAddedYoutube = 0;
        finalAddedSoundCloud = 0;
      } else if (isAppleMusicExclusive) {
        finalAddedAppleMusic = Math.floor(finalAddedAppleMusic * 1.45); // +45% Apple Music surge
        finalAddedStreams = 0;
        finalAddedAmazon = 0;
        finalAddedYoutube = 0;
        finalAddedSoundCloud = 0;
      } else if (isITunesExclusive) {
        finalAddedStreams = 0;
        finalAddedAppleMusic = 0;
        finalAddedAmazon = 0;
        finalAddedYoutube = 0;
        finalAddedSoundCloud = 0;
      } else if (isYouTubeExclusive) {
        finalAddedYoutube = Math.floor(finalAddedYoutube * 1.8);
        finalAddedStreams = 0;
        finalAddedAppleMusic = 0;
        finalAddedAmazon = 0;
        finalAddedSoundCloud = 0;
      } else if (isAmazonExclusive) {
        finalAddedAmazon = Math.floor(finalAddedAmazon * 1.8);
        finalAddedStreams = 0;
        finalAddedAppleMusic = 0;
        finalAddedYoutube = 0;
        finalAddedSoundCloud = 0;
      } else if (isSoundCloudExclusive) {
        finalAddedSoundCloud = Math.floor(finalAddedSoundCloud * 1.8);
        finalAddedStreams = 0;
        finalAddedAppleMusic = 0;
        finalAddedYoutube = 0;
        finalAddedAmazon = 0;
      }

      // Sync placements removed from the game
      const syncSleeperRemaining = 0;
      const activeSync = undefined;

      // Realistic Streaming Cap:
      // Impossible to do 20 million daily streams and really hard to even do 10 million.
      if (finalAddedStreams > 10000000) {
        const excess = finalAddedStreams - 10000000;
        finalAddedStreams = Math.floor(10000000 + (excess * 8500000) / (excess + 12000000));
      }
      finalAddedStreams = Math.min(18500000, finalAddedStreams);

      // Keep auxiliary platforms realistically proportioned to capped Spotify streams
      if (finalAddedAppleMusic > Math.floor(finalAddedStreams * 0.70)) {
        finalAddedAppleMusic = Math.floor(finalAddedStreams * 0.55);
      }
      if (finalAddedAmazon > Math.floor(finalAddedStreams * 0.35)) {
        finalAddedAmazon = Math.floor(finalAddedStreams * 0.22);
      }
      if (finalAddedYoutube > Math.floor(finalAddedStreams * 0.45)) {
        finalAddedYoutube = Math.floor(finalAddedStreams * 0.30);
      }
      if (finalAddedSoundCloud > Math.floor(finalAddedStreams * 0.40)) {
        finalAddedSoundCloud = Math.floor(finalAddedStreams * 0.20);
      }

      const isSoloSong = Boolean(song.memberId || (song.artistName && song.artistName !== artist.name));
      if (!isSoloSong) {
        if (concertFilmStreamMult > 1.01) {
          const baseWithoutFilm = Math.floor(finalAddedStreams / concertFilmStreamMult);
          filmCatalogStreamsToday += Math.max(0, finalAddedStreams - baseWithoutFilm);
        }
        dailyStreamsTotal += finalAddedStreams;
        dailyAppleMusicStreamsTotal += finalAddedAppleMusic;
        dailyAmazonMusicStreamsTotal += finalAddedAmazon;
        dailyYoutubeMusicStreamsTotal += finalAddedYoutube;
        dailySoundCloudStreamsTotal += finalAddedSoundCloud;
        dailySalesTotal += dailyAddedSales;
        dailyUsaSalesTotal += dailyAddedUsaSales;
      }

      // Check if this is the first day of release
      const isSongFirstDay = (song.dailyStreamGains || []).length === 0 || !song.firstDayStreams;

      // Real-Life Spotify Filtering Algorithm (10-stream cap per user/day + anti-bot filter)
      let filterPct = 0.05 + ((song.streams % 13) / 250);
      if (isSongFirstDay || finalAddedStreams > 4000000) filterPct += 0.04;
      if (song.genre === Genre.KPOP) filterPct += 0.04;
      if (song.genre === Genre.POP) filterPct += 0.02;
      filterPct = Math.min(0.22, Math.max(0.03, filterPct));
      const finalAddedFilteredStreams = finalAddedStreams > 0 ? Math.max(1, Math.floor(finalAddedStreams * (1 - filterPct))) : 0;

      const updatedDailyGains = [...(song.dailyStreamGains || []), finalAddedStreams];
      const updatedDailyFilteredGains = [...(song.dailyFilteredStreamGains || []), finalAddedFilteredStreams];
      const updatedDailyAppleMusicGains = [...(song.dailyAppleMusicStreamGains || []), finalAddedAppleMusic];
      const updatedDailyAmazonMusicGains = [...(song.dailyAmazonMusicStreamGains || []), finalAddedAmazon];
      const updatedDailyYoutubeMusicGains = [...(song.dailyYoutubeMusicStreamGains || []), finalAddedYoutube];
      const updatedDailySoundCloudGains = [...(song.dailySoundCloudStreamGains || []), finalAddedSoundCloud];
      const updatedDailyItunesSalesGains = [...(song.dailyItunesSalesGains || []), effectiveItunesSales];
      const updatedDailySales = [...(song.dailySalesGains || []), dailyAddedSales];
      const updatedDailyUsaSales = [...(song.dailyUsaSalesGains || []), dailyAddedUsaSales];
      const updatedDailyUkSales = [...(song.dailyUkSalesGains || []), dailyAddedUkSales];
      const updatedDailyRadioSpins = [...(song.dailyRadioSpins || []), radioGains.spins];
      const streamSum = updatedDailyGains.slice(-28).reduce((a, b) => a + b, 0);
      const songRepeatFactor = 5.2 + Math.min(3.5, ((song.streams + finalAddedStreams) / 150000000) * 2.0) + (Math.min(1.0, (artist.stats.loyalty || 50) / 100) * 1.5);
      const songMonthlyListeners = Math.floor(streamSum / songRepeatFactor);

      // Calculate first day/week streams and sales
      const firstNonZeroIdx = updatedDailyGains.findIndex(g => g > 0);
      const isFirstDay = isSongFirstDay || (firstNonZeroIdx === updatedDailyGains.length - 1);
      
      let firstDayStreams = song.firstDayStreams;
      let firstDayAppleMusicStreams = song.firstDayAppleMusicStreams;
      let firstDayAmazonMusicStreams = song.firstDayAmazonMusicStreams;
      let firstDayYoutubeMusicStreams = song.firstDayYoutubeMusicStreams;
      let firstDaySoundCloudStreams = song.firstDaySoundCloudStreams;
      let firstDaySales = song.firstDaySales;
      let firstDayUsaSales = song.firstDayUsaSales;
      let firstDayUkSales = song.firstDayUkSales;
      let firstDayItunesSales = song.firstDayItunesSales;
      if (isFirstDay && !firstDayStreams) {
        firstDayStreams = finalAddedStreams;
        firstDayAppleMusicStreams = finalAddedAppleMusic;
        firstDayAmazonMusicStreams = finalAddedAmazon;
        firstDayYoutubeMusicStreams = finalAddedYoutube;
        firstDaySoundCloudStreams = finalAddedSoundCloud;
        // Include all pre-orders in first day sales
        firstDaySales = updatedDailySales.reduce((a, b) => a + b, 0);
        firstDayUsaSales = updatedDailyUsaSales.reduce((a, b) => a + b, 0);
        firstDayUkSales = updatedDailyUkSales.reduce((a, b) => a + b, 0);
        firstDayItunesSales = updatedDailyItunesSalesGains.reduce((a, b) => a + b, 0);
      }

      let firstWeekStreams = song.firstWeekStreams;
      let firstWeekAppleMusicStreams = song.firstWeekAppleMusicStreams;
      let firstWeekAmazonMusicStreams = song.firstWeekAmazonMusicStreams;
      let firstWeekYoutubeMusicStreams = song.firstWeekYoutubeMusicStreams;
      let firstWeekSoundCloudStreams = song.firstWeekSoundCloudStreams;
      let firstWeekSales = song.firstWeekSales;
      let firstWeekUsaSales = song.firstWeekUsaSales;
      let firstWeekUkSales = song.firstWeekUkSales;
      let firstWeekItunesSales = song.firstWeekItunesSales;
      if (!firstWeekStreams && firstNonZeroIdx !== -1 && updatedDailyGains.length - firstNonZeroIdx >= 7) {
        const weekSpotify = updatedDailyGains.slice(firstNonZeroIdx, firstNonZeroIdx + 7).reduce((a, b) => a + b, 0);
        const weekApple = updatedDailyAppleMusicGains.slice(firstNonZeroIdx, firstNonZeroIdx + 7).reduce((a, b) => a + b, 0);
        const weekAmazon = updatedDailyAmazonMusicGains.slice(firstNonZeroIdx, firstNonZeroIdx + 7).reduce((a, b) => a + b, 0);
        const weekYoutube = updatedDailyYoutubeMusicGains.slice(firstNonZeroIdx, firstNonZeroIdx + 7).reduce((a, b) => a + b, 0);
        const weekSoundCloud = updatedDailySoundCloudGains.slice(firstNonZeroIdx, firstNonZeroIdx + 7).reduce((a, b) => a + b, 0);
        firstWeekStreams = weekSpotify;
        firstWeekAppleMusicStreams = weekApple;
        firstWeekAmazonMusicStreams = weekAmazon;
        firstWeekYoutubeMusicStreams = weekYoutube;
        firstWeekSoundCloudStreams = weekSoundCloud;
        // Include all pre-orders in first week sales
        firstWeekSales = updatedDailySales.slice(0, firstNonZeroIdx + 7).reduce((a, b) => a + b, 0);
        firstWeekUsaSales = updatedDailyUsaSales.slice(0, firstNonZeroIdx + 7).reduce((a, b) => a + b, 0);
        firstWeekUkSales = updatedDailyUkSales.slice(0, firstNonZeroIdx + 7).reduce((a, b) => a + b, 0);
        firstWeekItunesSales = updatedDailyItunesSalesGains.slice(0, firstNonZeroIdx + 7).reduce((a, b) => a + b, 0);
      }

      return { 
        ...song, 
        streams: song.streams + finalAddedStreams, 
        appleMusicStreams: (song.appleMusicStreams || 0) + finalAddedAppleMusic, 
        amazonMusicStreams: (song.amazonMusicStreams || 0) + finalAddedAmazon,
        youtubeMusicStreams: (song.youtubeMusicStreams || 0) + finalAddedYoutube, 
        soundCloudStreams: (song.soundCloudStreams || 0) + finalAddedSoundCloud,
        itunesSales: (song.itunesSales || 0) + effectiveItunesSales,
        sales: song.sales + dailyAddedSales, 
        usaSales: (song.usaSales || 0) + dailyAddedUsaSales,
        ukSales: (song.ukSales || 0) + dailyAddedUkSales,
        radioSpins: song.radioSpins + radioGains.spins, 
        dailyStreamGains: updatedDailyGains, 
        dailyFilteredStreamGains: updatedDailyFilteredGains,
        filteredStreams: (song.filteredStreams || 0) + finalAddedFilteredStreams,
        dailyAppleMusicStreamGains: updatedDailyAppleMusicGains, 
        dailyAmazonMusicStreamGains: updatedDailyAmazonMusicGains,
        dailyYoutubeMusicStreamGains: updatedDailyYoutubeMusicGains, 
        dailySoundCloudStreamGains: updatedDailySoundCloudGains,
        dailyItunesSalesGains: updatedDailyItunesSalesGains,
        dailySalesGains: updatedDailySales, 
        dailyUsaSalesGains: updatedDailyUsaSales,
        dailyUkSalesGains: updatedDailyUkSales,
        dailyRadioSpins: updatedDailyRadioSpins,
        monthlyListeners: songMonthlyListeners,
        firstDayStreams,
        albumFirstDayStreams: song.albumFirstDayStreams,
        firstDayAppleMusicStreams,
        firstDayAmazonMusicStreams,
        firstDayYoutubeMusicStreams,
        firstDaySoundCloudStreams,
        firstDaySales,
        firstDayUsaSales,
        firstDayUkSales,
        firstDayItunesSales,
        firstWeekStreams,
        firstWeekAppleMusicStreams,
        firstWeekAmazonMusicStreams,
        firstWeekYoutubeMusicStreams,
        firstWeekSoundCloudStreams,
        firstWeekSales,
        firstWeekUsaSales,
        firstWeekUkSales,
        firstWeekItunesSales,
        elvisHitDaysRemaining: remainingHitDays,
        trajectoryArchetype: songArchetype,
        viralSpikeDaysRemaining: undefined,
        viralPostSpikeCatalogMultiplier: undefined,
        syncPlacement: activeSync,
        isSleeperHit: false,
        sleeperHitDaysRemaining: syncSleeperRemaining,
        sleeperHitOriginYear: song.sleeperHitOriginYear || (song.releaseDate?.year || artist.currentYear),
        isEvergreen: evergreenTierInfo.isEvergreen,
        evergreenTier: evergreenTierInfo.tier || undefined,
        evergreenUnlockedDay: song.evergreenUnlockedDay || (evergreenTierInfo.isEvergreen ? totalDaysElapsed : undefined),
        evergreenDailyStreamFloor: 0,
        evergreenDailyPassiveRoyalties: 0
      };
    });

    const milestones = artist.achievedMilestones || [];
    const newAchievedMilestones = [...milestones];

    // Update albumFirstDayStreams for any albums released today
    albumTitlesReleasedToday.forEach(albumTitle => {
      const canonicalAlbumTitle = albumTitle.replace(' (Deluxe)', '').trim().toLowerCase();
      const realFirstDayStreams = processedSongs
        .filter(s => s.projectTitle && s.projectTitle.replace(' (Deluxe)', '').trim().toLowerCase() === canonicalAlbumTitle)
        .reduce((sum, s) => sum + (s.dailyStreamGains[s.dailyStreamGains.length - 1] || 0), 0);
      
      processedSongs.forEach(s => {
        if (s.projectTitle && s.projectTitle.replace(' (Deluxe)', '').trim().toLowerCase() === canonicalAlbumTitle) {
          s.albumFirstDayStreams = realFirstDayStreams;
        }
      });
    });

    const debutTweets: Tweet[] = [];

    // Song first-day debuts
    const newlyDebutedSongs = processedSongs
      .filter(s => {
        const original = artist.songs.find(os => os.id === s.id);
        return s.firstDayStreams && (!original || !original.firstDayStreams);
      })
      .sort((a, b) => (b.firstDayStreams || 0) - (a.firstDayStreams || 0));

    // Only process single releases or the top debuted song of the day
    const songsToProcess = newlyDebutedSongs.filter((s, idx) => {
      const isSingle = s.releaseType === ReleaseType.SINGLE || s.wasSingle;
      return isSingle || idx === 0;
    });

    const formatStreams = (num: number) => num >= 1000000 ? `${(num/1000000).toFixed(2)}M` : `${Math.floor(num/1000)}k`;
    const formatCollageStreams = (num: number) => {
      if (num >= 1000000000) return `${(num / 1000000000).toFixed(1).replace(/\.0$/, '')}B`;
      if (num >= 100000000) return `${Math.round(num / 1000000)}M`;
      if (num >= 1000000) return `${(num / 1000000).toFixed(1).replace(/\.0$/, '')}M`;
      if (num >= 1000) return `${Math.round(num / 1000)}K`;
      return num.toLocaleString();
    };

    const isGroup = Boolean(artist.groupMembers && artist.groupMembers.length > 0);

    songsToProcess.forEach(songToDeb => {
      const songMemberId = getMemberIdForSong(songToDeb.title) || songToDeb.memberId;
      const songMember = (artist.groupMembers || []).find(m => m.id === songMemberId || m.name === songToDeb.artistName);
      const isSoloSong = Boolean(songMember);

      // Separate debuts: solo member debuts rank ONLY against that member's solo songs,
      // group debuts rank ONLY against group songs!
      const eligibleSongs = processedSongs.filter(s => {
        if (!s.firstDayStreams || s.firstDayStreams <= 0) return false;
        if (isSoloSong) {
          const sMemId = getMemberIdForSong(s.title) || s.memberId;
          return sMemId === songMember?.id || s.artistName === songMember?.name;
        } else if (isGroup) {
          const sMemId = getMemberIdForSong(s.title) || s.memberId;
          return !sMemId && (!s.artistName || s.artistName === artist.name);
        }
        return true;
      });

      const songProfilePic = songMember?.avatar || artist.profilePic;
      const memberSongDebuts = eligibleSongs
        .map(s => ({
          id: s.id,
          title: s.title,
          streams: s.firstDayStreams || 0,
          cover: s.originalCoverArt || s.coverArt || songProfilePic || null
        }))
        .sort((a, b) => b.streams - a.streams);

      const songRank = memberSongDebuts.findIndex(item => item.id === songToDeb.id) + 1;
      if (songRank > 0 && songRank <= 9) {
        const top9Songs = memberSongDebuts.slice(0, 9);
        const songDebutListContent = top9Songs
          .map((item, idx) => `#${idx + 1}. '${item.title.toUpperCase()}' — ${formatStreams(item.streams)}`)
          .join('\n');
        
        const displayArtistName = songMember ? songMember.name : artist.name;
        const headerLine = `${displayArtistName}’s biggest debuts on Spotify:`;
        const tweetContent = `${headerLine}\n\n${songDebutListContent}`;
        const cdLikes = Math.floor((songToDeb.firstDayStreams || 0) / 3000 + 500);
        const songCover = songToDeb.originalCoverArt || songToDeb.coverArt || songProfilePic;
        debutTweets.push({
          id: `cd-spotify-song-debut-${songToDeb.id}-${totalDaysElapsed}`,
          authorHandle: 'chartdata',
          authorName: 'chart data',
          authorAvatar: CHART_DATA_AVATAR,
          content: tweetContent,
          timestamp: 'Just now',
          likes: cdLikes,
          retweets: Math.floor(cdLikes / 8),
          replies: Math.floor(cdLikes / 30),
          views: cdLikes * 20,
          isVerified: true,
          media: songCover,
          headerMedia: songProfilePic,
          postedDay: totalDaysElapsed,
          memberId: songMember?.id,
          chartCollage: {
            headerText: headerLine,
            items: top9Songs.map(item => ({
              title: item.title,
              streamsLabel: formatCollageStreams(item.streams),
              coverArt: item.cover
            }))
          }
        });
      }
    });

    // Female rappers and the Spotify debut streams of the lead singles from their latest albums
    const isFemaleArtist =
      artist.gender === Gender.FEMALE ||
      String(artist.gender || '').toLowerCase() === 'female' ||
      artist.groupType === 'Girl Group';

    if (isFemaleArtist) {
      const BASELINE_FEMALE_RAP_LEAD_DEBUTS = [
        { artistName: 'Nicki Minaj', songTitle: 'Super Freaky Girl', streams: 3021000, streamsLabel: '3.021M', sourceTileIndex: 0 },
        { artistName: 'Doja Cat', songTitle: 'Attention', streams: 2860000, streamsLabel: '2.86M', sourceTileIndex: 1 },
        { artistName: 'Ice Spice', songTitle: 'Think U The Shit (Fart)', streams: 1574000, streamsLabel: '1.574M', sourceTileIndex: 2 },
        { artistName: 'Megan Thee Stallion', songTitle: 'Cobra', streams: 1041000, streamsLabel: '1.041M', sourceTileIndex: 3 },
        { artistName: 'Cardi B', songTitle: 'Imaginary Playerz', streams: 724000, streamsLabel: '724K', sourceTileIndex: 4 },
        { artistName: 'JT', songTitle: 'Okay', streams: 517000, streamsLabel: '517K', sourceTileIndex: 5 }
      ];

      const formatFemaleRapDebutLabel = (num: number): string => {
        if (num >= 1000000) return `${(num / 1000000).toFixed(3).replace(/\.?0+$/, '')}M`;
        if (num >= 1000) return `${Math.round(num / 1000)}K`;
        return num.toLocaleString();
      };

      newlyDebutedSongs.forEach(songToDeb => {
        const isRapSong = songToDeb.genre === Genre.RAP || String(songToDeb.genre || '').toLowerCase() === 'rap';
        const spotifyDay1Streams = songToDeb.firstDayStreams || 0;
        const femaleRapTweetId = `cd-female-rap-lead-debut-${songToDeb.id}`;

        if (
          !isRapSong ||
          !songToDeb.isLeadSingle ||
          songToDeb.isPlayerFeature ||
          spotifyDay1Streams <= 517000 ||
          newAchievedMilestones.includes(femaleRapTweetId) ||
          debutTweets.some(t => t.id === femaleRapTweetId) ||
          (artist.tweets || []).some(t => t.id === femaleRapTweetId)
        ) {
          return;
        }

        const songMemberId = getMemberIdForSong(songToDeb.title) || songToDeb.memberId;
        const songMember = (artist.groupMembers || []).find(m => m.id === songMemberId || m.name === songToDeb.artistName);
        const displayArtistName = songMember ? songMember.name : (songToDeb.artistName || artist.name);
        const songCover = songToDeb.originalCoverArt || songToDeb.coverArt || songMember?.avatar || artist.profilePic || null;

        const combinedTop6 = [
          {
            artistName: displayArtistName,
            songTitle: songToDeb.title,
            streams: spotifyDay1Streams,
            streamsLabel: formatFemaleRapDebutLabel(spotifyDay1Streams),
            isPlayer: true,
            coverArt: songCover
          },
          ...BASELINE_FEMALE_RAP_LEAD_DEBUTS.map(entry => ({
            ...entry,
            isPlayer: false,
            coverArt: null as string | null
          }))
        ]
          .sort((a, b) => b.streams - a.streams)
          .slice(0, 6);

        const cdLikes = Math.floor(spotifyDay1Streams / 1200 + 8500);
        newAchievedMilestones.push(femaleRapTweetId);
        debutTweets.push({
          id: femaleRapTweetId,
          authorHandle: 'chartdata',
          authorName: 'chart data',
          authorAvatar: CHART_DATA_AVATAR,
          content: 'Female rappers and the Spotify debut streams of the lead singles from their latest albums:',
          timestamp: 'Just now',
          likes: cdLikes,
          retweets: Math.floor(cdLikes / 7),
          replies: Math.floor(cdLikes / 22),
          views: cdLikes * 24,
          isVerified: true,
          media: songCover,
          headerMedia: songMember?.avatar || artist.profilePic,
          postedDay: totalDaysElapsed,
          memberId: songMember?.id,
          femaleRapDebutData: {
            items: combinedTop6
          }
        });
      });
    }

    // Find all album projects that debuted today
    const newlyDebutedAlbums = albumTitlesReleasedToday.filter(title => {
      const canonicalTitle = title.replace(' (Deluxe)', '').trim().toLowerCase();
      return processedSongs.some(s => s.projectTitle && s.projectTitle.replace(' (Deluxe)', '').trim().toLowerCase() === canonicalTitle && s.firstDayStreams && !artist.songs.find(os => os.id === s.id)?.firstDayStreams);
    });

    newlyDebutedAlbums.forEach(albumTitle => {
      const canonicalAlbumTitle = albumTitle.replace(' (Deluxe)', '').trim().toLowerCase();
      const albumSongsForTitle = processedSongs.filter(s => s.projectTitle && s.projectTitle.replace(' (Deluxe)', '').trim().toLowerCase() === canonicalAlbumTitle);
      
      const firstSong = albumSongsForTitle[0];
      const albumMemberId = firstSong ? (getMemberIdForSong(firstSong.title) || firstSong.memberId) : undefined;
      const albumMember = (artist.groupMembers || []).find(m => m.id === albumMemberId || m.name === firstSong?.artistName);
      const isSoloAlbum = Boolean(albumMember);

      const currentFirstDayStreams = albumSongsForTitle.find(s => s.albumFirstDayStreams !== undefined && s.albumFirstDayStreams > 0)?.albumFirstDayStreams || albumSongsForTitle.reduce((sum, s) => sum + (s.firstDayStreams || 0), 0);

      // Group all album first day debuts across the career case-insensitively, strictly separated by solo vs group
      const albumProfilePic = albumMember?.avatar || artist.profilePic;
      const albumDebutsMap = new Map<string, { displayTitle: string; streams: number; cover: string | null }>();
      processedSongs.forEach(s => {
        if (s.projectTitle) {
          const canonicalTitle = s.projectTitle.replace(' (Deluxe)', '').trim();
          const canonicalTitleKey = canonicalTitle.toLowerCase();
          
          if (!albumDebutsMap.has(canonicalTitleKey)) {
            const albumSongs = processedSongs.filter(item => 
              item.projectTitle && 
              item.projectTitle.replace(' (Deluxe)', '').trim().toLowerCase() === canonicalTitleKey
            );

            // Scope filter: solo member albums vs group albums
            const projFirstSong = albumSongs[0];
            const projMemId = projFirstSong ? (getMemberIdForSong(projFirstSong.title) || projFirstSong.memberId) : undefined;
            if (isSoloAlbum) {
              if (projMemId !== albumMember?.id && projFirstSong?.artistName !== albumMember?.name) {
                return;
              }
            } else if (isGroup) {
              if (projMemId || (projFirstSong?.artistName && projFirstSong.artistName !== artist.name)) {
                return;
              }
            }

            // Ensure this is an actual album/EP project, NOT a standalone single
            const isAlbumProject = albumSongs.some(item => 
              item.releaseType === ReleaseType.ALBUM || 
              item.releaseType === ReleaseType.EP || 
              item.releaseType === ReleaseType.DELUXE || 
              item.releaseType === ReleaseType.RE_UP || 
              item.releaseType === ReleaseType.MIXTAPE || 
              item.releaseType === ReleaseType.LIVE_ALBUM || 
              item.releaseType === ReleaseType.COMPILATION || 
              item.releaseType === ReleaseType.COLLAB_ALBUM
            );
            
            if (isAlbumProject) {
              const albumFirstDay = albumSongs.find(item => item.albumFirstDayStreams !== undefined && item.albumFirstDayStreams > 0)?.albumFirstDayStreams;
              const totalFirstDay = albumFirstDay || albumSongs.reduce((sum, item) => sum + (item.firstDayStreams || 0), 0);
              const projectCover =
                albumSongs.find(item => item.releaseType !== ReleaseType.SINGLE && item.releaseType !== ReleaseType.ALBUM_SINGLE && item.coverArt)?.coverArt ||
                albumSongs.find(item => item.coverArt)?.coverArt ||
                albumSongs[0]?.originalCoverArt ||
                albumProfilePic ||
                null;
              
              if (totalFirstDay > 0) {
                albumDebutsMap.set(canonicalTitleKey, { 
                  displayTitle: canonicalTitle, 
                  streams: totalFirstDay,
                  cover: projectCover
                });
              }
            }
          }
        }
      });

      const allAlbumDebuts = Array.from(albumDebutsMap.values())
        .map(({ displayTitle, streams, cover }) => ({ title: displayTitle, streams, cover }))
        .sort((a, b) => b.streams - a.streams);

      const albumRank = allAlbumDebuts.findIndex(item => item.title.replace(' (Deluxe)', '').trim().toLowerCase() === canonicalAlbumTitle) + 1;
      if (albumRank > 0 && albumRank <= 9) {
        const top9Albums = allAlbumDebuts.slice(0, 9);
        const albumDebutListContent = top9Albums
          .map((item, idx) => `#${idx + 1}. '${item.title.toUpperCase()}' — ${formatStreams(item.streams)}`)
          .join('\n');
        
        const displayArtistName = albumMember ? albumMember.name : artist.name;
        const headerLine = `${displayArtistName}’s biggest album debuts on Spotify (First Day):`;
        const tweetContent = `${headerLine}\n\n${albumDebutListContent}`;
        const cdLikes = Math.floor(currentFirstDayStreams / 6000 + 800);

        const albumCover = firstSong?.coverArt || firstSong?.originalCoverArt || albumProfilePic;
        debutTweets.push({
          id: `cd-spotify-album-debut-${albumTitle.replace(/\s+/g, '').toLowerCase()}-${totalDaysElapsed}`,
          authorHandle: 'chartdata',
          authorName: 'chart data',
          authorAvatar: CHART_DATA_AVATAR,
          content: tweetContent,
          timestamp: 'Just now',
          likes: cdLikes,
          retweets: Math.floor(cdLikes / 8),
          replies: Math.floor(cdLikes / 30),
          views: cdLikes * 20,
          isVerified: true,
          media: albumCover,
          headerMedia: albumProfilePic,
          postedDay: totalDaysElapsed,
          memberId: albumMember?.id,
          chartCollage: {
            headerText: headerLine,
            items: top9Albums.map(item => ({
              title: item.title,
              streamsLabel: formatCollageStreams(item.streams),
              coverArt: item.cover
            }))
          }
        });
      }
    });

    const nextBoosts: ActiveBoost[] = [];
    (artist.activeBoosts || []).forEach(b => {
      const isVevo = b.isVevo || (b.source && (b.source.includes('Vevo') || b.source === 'Vevo USA' || b.source === 'Vevo UK'));
      const activeMult = isVevo ? Math.min(b.multiplier || 1.06, 1.06) : b.multiplier;
      const newDaysLeft = b.daysLeft - 1;
      if (newDaysLeft > 0) {
        nextBoosts.push({
          ...b,
          multiplier: activeMult,
          isVevo: false,
          daysLeft: newDaysLeft
        });
      } else if (!b.residual && activeMult > 1.08) {
        // Soft 5-day residual momentum buffer
        nextBoosts.push({
          ...b,
          id: `residual-${b.id}`,
          multiplier: 1 + (activeMult - 1) * 0.35,
          daysLeft: 5,
          residual: true,
          isVevo: false
        });
      }
    });
    let updatedBoosts: ActiveBoost[] = nextBoosts;
    const playerTweets = (artist.tweets || []).filter(t => {
      if (t.isPlayerTweet || t.authorName === artist.name || t.authorHandle === artist.name.replace(/\s+/g, '').toLowerCase() || t.id?.startsWith('player-')) {
        return true;
      }
      return false;
    });

    let updatedTweets: Tweet[] = deduplicateTweets([
      ...debutTweets,
      ...soldOutTweets,
      ...playerTweets
    ]);

    newViralSongs.forEach(vs => {
      const cdLikes = Math.floor(3500 + Math.random() * 6000 + (artist.stats.followers * 0.1));
      const artistLabel = getArtistLabelForSong(vs.title);
      updatedTweets.unshift({
        id: `cd-tiktok-viral-${vs.id}-${totalDaysElapsed}`,
        authorHandle: 'chartdata',
        authorName: 'chart data',
        authorAvatar: CHART_DATA_AVATAR,
        content: `${artistLabel}'s "${vs.title}" (${vs.releaseYear}) is currently experiencing a viral surge on TikTok, with daily streams jumping +300% across DSPs.`,
        timestamp: 'Just now',
        likes: cdLikes,
        retweets: Math.floor(cdLikes / 6),
        replies: Math.floor(cdLikes / 20),
        views: cdLikes * 28,
        isVerified: true,
        media: vs.cover,
        headerMedia: getHeaderMediaForSong(vs.title) || artist.profilePic,
        memberId: getMemberIdForSong(vs.title),
        postedDay: totalDaysElapsed
      });
      addNotification(
        'TikTok Viral Surge! 🔥',
        `"${vs.title}" has blown up on TikTok! Expect an exponential surge in daily streams for the next 2-3 weeks.`,
        'System'
      );
    });

    if (isBirthday) {
      const getAgeOrdinal = (age: number) => {
        const s = ["th", "st", "nd", "rd"];
        const v = age % 100;
        return age + (s[(v - 20) % 10] || s[v] || s[0]);
      };

      const pbLikes = Math.floor(2500 + Math.random() * 3000 + (artist.stats.followers * 0.2));
      const cdLikes = Math.floor(1800 + Math.random() * 2500 + (artist.stats.followers * 0.15));

      // Pop Base birthday tweet
      updatedTweets.unshift({
        id: `popbase-birthday-${updatedAge}-${totalDaysElapsed}`,
        authorHandle: 'PopBase',
        authorName: 'Pop Base',
        authorAvatar: POP_BASE_AVATAR,
        content: `Happy birthday to ${artist.name}! The artist turns ${updatedAge} today. 🎂🎉`,
        timestamp: 'Just now',
        likes: pbLikes,
        retweets: Math.floor(pbLikes / 6),
        replies: Math.floor(pbLikes / 25),
        views: pbLikes * 35,
        isVerified: true,
        media: artist.profilePic,
        headerMedia: artist.headerPic || artist.profilePic,
        postedDay: totalDaysElapsed
      });

      // Chart Data birthday tweet
      updatedTweets.unshift({
        id: `chartdata-birthday-${updatedAge}-${totalDaysElapsed}`,
        authorHandle: 'chartdata',
        authorName: 'chart data',
        authorAvatar: CHART_DATA_AVATAR,
        content: `Happy ${getAgeOrdinal(updatedAge)} birthday to ${artist.name}! 🎂`,
        timestamp: 'Just now',
        likes: cdLikes,
        retweets: Math.floor(cdLikes / 5),
        replies: Math.floor(cdLikes / 20),
        views: cdLikes * 30,
        isVerified: true,
        media: artist.profilePic,
        headerMedia: artist.headerPic || artist.profilePic,
        postedDay: totalDaysElapsed
      });
    }

    // Monthly 1st: Chart Data Top 5 Most Streamed Projects & Top 5 Most Streamed Songs
    if (nextDay === 1) {
      const formatRecapStreams = (num: number) => {
        if (num >= 1000000000) {
          return `${(num / 1000000000).toFixed(1).replace(/\.0$/, '')}B`;
        }
        if (num >= 100000000) {
          return `${Math.round(num / 1000000)}M`;
        }
        if (num >= 1000000) {
          return `${(num / 1000000).toFixed(1).replace(/\.0$/, '')}M`;
        }
        if (num >= 1000) {
          return `${Math.round(num / 1000)}K`;
        }
        return num.toLocaleString();
      };

      const cdBaseLikes = Math.floor(4500 + Math.random() * 4500 + (artist.stats.followers * 0.15));
      const profilePicMedia = artist.profilePic || POP_BASE_AVATAR;
      const headerPicMedia = artist.headerPic || artist.profilePic || DEFAULT_ARTIST_BANNER;

      // 1. Most Streamed Songs (Monthly Recap)
      const releasedSongs = currentSongs
        .filter(s => s.status === 'Released' && (s.streams || 0) > 0)
        .sort((a, b) => (b.streams || 0) - (a.streams || 0));

      if (releasedSongs.length > 0) {
        const topSongs = releasedSongs.slice(0, 9);
        const songLines = topSongs
          .map((s, idx) => `#${idx + 1}. '${s.title}' — ${formatRecapStreams(s.streams || 0)}`)
          .join('\n');

        const songHeaderText = `Most streamed ${artist.name} songs on Spotify:`;
        const songTweetContent = `${songHeaderText}\n\n${songLines}`;

        updatedTweets.unshift({
          id: `chartdata-top-songs-${nextYear}-${nextMonth}-${totalDaysElapsed}`,
          authorHandle: 'chartdata',
          authorName: 'chart data',
          authorAvatar: CHART_DATA_AVATAR,
          content: songTweetContent,
          timestamp: 'Just now',
          likes: cdBaseLikes,
          retweets: Math.floor(cdBaseLikes / 6),
          replies: Math.floor(cdBaseLikes / 22),
          views: cdBaseLikes * 28,
          isVerified: true,
          media: profilePicMedia,
          headerMedia: headerPicMedia,
          postedDay: totalDaysElapsed,
          chartCollage: {
            headerText: songHeaderText,
            items: topSongs.map(s => ({
              title: s.title,
              streamsLabel: formatRecapStreams(s.streams || 0),
              coverArt: s.originalCoverArt || s.coverArt || profilePicMedia
            }))
          }
        });
      }

      // 2. Most Streamed Projects / Albums (Monthly Recap)
      const projectMap = new Map<string, {
        title: string;
        totalStreams: number;
        type: string;
        coverArt: string | null;
      }>();

      currentSongs.forEach(song => {
        if (song.status === 'Released' && song.projectTitle && song.projectTitle.trim()) {
          const isPartOfProject = song.releaseType !== ReleaseType.SINGLE || (song.projectTitle.toLowerCase() !== song.title.toLowerCase());
          if (!isPartOfProject) return;

          const projectKey = song.projectTitle.trim().toLowerCase();
          const existing = projectMap.get(projectKey);
          const streams = song.streams || 0;
          const isAlbumTrack = song.releaseType !== ReleaseType.SINGLE && song.releaseType !== ReleaseType.ALBUM_SINGLE;
          const candidateCover = song.coverArt || song.originalCoverArt || null;

          if (!existing) {
            projectMap.set(projectKey, {
              title: song.projectTitle.trim(),
              totalStreams: streams,
              type: song.releaseType || 'Project',
              coverArt: candidateCover
            });
          } else {
            existing.totalStreams += streams;
            if (isAlbumTrack && song.coverArt) {
              existing.coverArt = song.coverArt;
            } else if (!existing.coverArt && candidateCover) {
              existing.coverArt = candidateCover;
            }
          }
        }
      });

      const topProjects = Array.from(projectMap.values())
        .filter(p => p.totalStreams > 0)
        .sort((a, b) => b.totalStreams - a.totalStreams)
        .slice(0, 9);

      if (topProjects.length > 0) {
        const projectLines = topProjects
          .map((p, idx) => `#${idx + 1}. '${p.title}' — ${formatRecapStreams(p.totalStreams)}`)
          .join('\n');

        const projectHeaderText = `Most streamed ${artist.name} albums on Spotify:`;
        const projectTweetContent = `${projectHeaderText}\n\n${projectLines}`;

        updatedTweets.unshift({
          id: `chartdata-top-projects-${nextYear}-${nextMonth}-${totalDaysElapsed}`,
          authorHandle: 'chartdata',
          authorName: 'chart data',
          authorAvatar: CHART_DATA_AVATAR,
          content: projectTweetContent,
          timestamp: 'Just now',
          likes: Math.floor(cdBaseLikes * 1.08),
          retweets: Math.floor(cdBaseLikes / 5.5),
          replies: Math.floor(cdBaseLikes / 20),
          views: cdBaseLikes * 32,
          isVerified: true,
          media: profilePicMedia,
          headerMedia: headerPicMedia,
          postedDay: totalDaysElapsed,
          chartCollage: {
            headerText: projectHeaderText,
            items: topProjects.map(p => ({
              title: p.title,
              streamsLabel: formatRecapStreams(p.totalStreams),
              coverArt: p.coverArt || profilePicMedia
            }))
          }
        });
      }
    }

    // Cache for Spotify chart rankings within computeNextDay to avoid re-simulating and re-sorting 250 entries hundreds of times
    const spotifyRankCache = new Map<string, Map<string, number>>();

    // HELPER: Replicates Spotify Chart ranking logic from ChartsApp.tsx
    const getSpotifyRankActual = (
      targetSongId: string, 
      day: number, 
      month: number, 
      year: number, 
      region: string, 
      allPlayerSongs: Song[]
    ): number | null => {
      const isYesterday = (day === artist.currentDay && month === artist.currentMonth && year === artist.currentYear);
      const cacheKey = `${region}-${day}-${month}-${year}-${isYesterday ? 'y' : 't'}`;
      let rankMap = spotifyRankCache.get(cacheKey);

      if (!rankMap) {
        rankMap = new Map<string, number>();
        const config = SPOTIFY_SCALES[region] || SPOTIFY_SCALES['Global'];
        const dateSeed = day + month * 31 + year * 365;
        const regionKey = config.regionKey;

        // 1. Prepare player entries with actual streams for the given day
        const playerEntries = allPlayerSongs
          .filter(s => s.status === 'Released')
          .map(s => {
            const rawGains = s.dailyStreamGains || [];
            if (rawGains.length === 0) return { id: s.id, streams: 0 };
            const filteredGains = (s.dailyFilteredStreamGains && s.dailyFilteredStreamGains.length > 0)
              ? s.dailyFilteredStreamGains
              : rawGains.map(g => Math.floor(g * 0.92));
            const streamsToday = filteredGains[filteredGains.length - 1] || 0;
            const isGlobal = region === 'Global' || region.toLowerCase() === 'global';
            const adjustedFactor = isGlobal ? 1.0 : getAdjustedPlayerFactor(s, region, config.playerFactor, artist);
            return { id: s.id, streams: Math.floor(streamsToday * adjustedFactor) };
          });

        // 2. Generate same AI pool as ChartsApp
        const aiEntries = [];
        const poolSize = 250;
        for (let i = 0; i < poolSize; i++) {
          const songSeed = (dateSeed + i + regionKey) % 1000;
          const rank = i + 1;
          let baseStreams = 0;

          if (region === 'Global') {
            // Precise ranges for Global Spotify
            if (rank <= 2) baseStreams = 7900000 + (songSeed % 21) * 100000; // 7.9M - 10M
            else if (rank <= 4) baseStreams = 7100000 + (songSeed % 8) * 100000; // 7.1M - 7.8M
            else if (rank <= 9) baseStreams = 6100000 + (songSeed % 10) * 100000; // 6.1M - 7M
            else if (rank <= 14) baseStreams = 5100000 + (songSeed % 10) * 100000; // 5.1M - 6M
            else if (rank <= 19) baseStreams = 4600000 + (songSeed % 5) * 100000; // 4.6M - 5M
            else if (rank <= 29) baseStreams = 4100000 + (songSeed % 5) * 100000; // 4.1M - 4.5M
            else if (rank <= 49) baseStreams = 3600000 + (songSeed % 5) * 100000; // 3.6M - 4M
            else if (rank <= 84) baseStreams = 2600000 + (songSeed % 10) * 100000; // 2.6M - 3.5M
            else if (rank <= 99) baseStreams = 2100000 + (songSeed % 5) * 100000; // 2.1M - 2.5M
            else if (rank <= 149) baseStreams = 1600000 + (songSeed % 5) * 100000; // 1.6M - 2M
            else baseStreams = 1200000 + (songSeed % 4) * 100000; // 1.2M - 1.5M
          } else {
            // Standard curve for other regions
            const rankFactor = 1 - (i / poolSize);
            baseStreams = config.min + Math.pow(rankFactor, 7.0) * (config.max - config.min);
          }

          const jitter = 0.95 + ((songSeed % 10) / 100);
          aiEntries.push({ id: `ai-${i}`, streams: Math.floor(baseStreams * jitter) });
        }

        const all = [...playerEntries, ...aiEntries].sort((a, b) => b.streams - a.streams);
        all.forEach((e, idx) => {
          if (idx < 200) {
            rankMap!.set(e.id, idx + 1);
          }
        });
        spotifyRankCache.set(cacheKey, rankMap);
      }

      return rankMap.get(targetSongId) ?? null;
    };

    // MERCH PRE-ORDER TWEET (Pop Base Account)
    updatedMerch.forEach((m, idx) => {
      if ((m.type === 'Vinyl' || m.type === 'CD') && !m.tweetPosted) {
        // Robust search for linked project
        const linkedProject = processedSongs.find(s => 
          (m.projectId && s.id === m.projectId) || 
          (m.projectId && s.projectTitle === m.projectId) || 
          (m.projectId && s.title.toLowerCase() === m.projectId.toLowerCase())
        );

        if (linkedProject && (linkedProject.status === 'Scheduled' || linkedProject.status === 'Released')) {
          const relDate = linkedProject.releaseDate || linkedProject.originalReleaseDate;
          if (relDate) {
            const relTotal = toRealCalendarDays(relDate);
            const currentTotal = toRealCalendarDays({ year: nextYear, month: nextMonth, day: nextDay });
            const daysUntil = relTotal - currentTotal;
            
            // Post if the album is not fully out yet (daysUntil > 0)
            if (daysUntil > 0) {
              const pbLikes = Math.floor(artist.stats.followers / 40 + 8000);
              const albumName = linkedProject.projectTitle || linkedProject.title;
              const merchDataUrl = `merch-data:${encodeURIComponent(JSON.stringify({
                name: m.name || `${albumName} (${m.type})`,
                type: m.type,
                productImage: m.productImage || linkedProject.coverArt || artist.profilePic,
                color: m.color || m.vinylVariantColor,
                vinylVariantColor: m.vinylVariantColor || '#34d399',
                formatVariant: m.formatVariant || (m.type === 'CD' ? 'CD Single' : m.type === 'Vinyl' ? 'Standard Vinyl' : m.type),
                artistName: artist.name,
                projectName: albumName
              }))}`;
              
              updatedTweets.unshift({
                 id: `popbase-preorder-${m.id}-${totalDaysElapsed}`,
                 authorHandle: 'PopBase',
                 authorName: 'Pop Base',
                 authorAvatar: POP_BASE_AVATAR,
                 content: `${artist.name}’s new album “${albumName}” drops in ${daysUntil} days (${MONTHS[relDate.month]} ${relDate.day}). ${m.type}s are now available for pre-order.\n\nPre-order now. merch.${artist.name.toLowerCase().replace(/\s+/g, '')}.com 🔗`,
                 timestamp: 'Just now',
                 likes: pbLikes,
                 retweets: Math.floor(pbLikes / 6),
                 replies: Math.floor(pbLikes / 20),
                 views: pbLikes * 25,
                 isVerified: true,
                 media: [artist.profilePic || '', merchDataUrl].filter(Boolean)
              });
              updatedMerch[idx] = { ...m, tweetPosted: true };
            } else {
              // Post release merch launch
              const pbLikes = Math.floor(artist.stats.followers / 50 + 5000);
              const albumName = linkedProject.projectTitle || linkedProject.title;
              const merchDataUrl = `merch-data:${encodeURIComponent(JSON.stringify({
                name: m.name || `${albumName} (${m.type})`,
                type: m.type,
                productImage: m.productImage || linkedProject.coverArt || artist.profilePic,
                color: m.color || m.vinylVariantColor,
                vinylVariantColor: m.vinylVariantColor || '#34d399',
                formatVariant: m.formatVariant || (m.type === 'CD' ? 'CD Single' : m.type === 'Vinyl' ? 'Standard Vinyl' : m.type),
                artistName: artist.name,
                projectName: albumName
              }))}`;
              
              updatedTweets.unshift({
                 id: `popbase-merchlaunch-${m.id}-${totalDaysElapsed}`,
                 authorHandle: 'PopBase',
                 authorName: 'Pop Base',
                 authorAvatar: POP_BASE_AVATAR,
                 content: `JUST IN: ${artist.name}’s “${albumName}” is now officially available on limited edition ${m.type}! 💿🔥\n\nOrder yours now before it sells out. merch.${artist.name.toLowerCase().replace(/\s+/g, '')}.com 🔗`,
                 timestamp: 'Just now',
                 likes: pbLikes,
                 retweets: Math.floor(pbLikes / 7),
                 replies: Math.floor(pbLikes / 25),
                 views: pbLikes * 20,
                 isVerified: true,
                 media: [artist.profilePic || '', merchDataUrl].filter(Boolean)
              });
              updatedMerch[idx] = { ...m, tweetPosted: true };
            }
          }
        }
      }
    });

    // POP BASE & CHART DATA CHART MOVEMENT - UPDATED WITH ACTUAL SPOTIFY CHART DATA LOGIC
    const songsYesterday = processedSongs.map(s => ({
      ...s,
      dailyStreamGains: (s.dailyStreamGains || []).slice(0, -1),
      dailyFilteredStreamGains: (s.dailyFilteredStreamGains || []).slice(0, -1)
    }));

    processedSongs.forEach(song => {
      if (song.status !== 'Released') return;

      // Calculate Today's Ranks using actual state
      const gRankToday = getSpotifyRankActual(song.id, nextDay, nextMonth, nextYear, 'Global', processedSongs);
      const usRankToday = getSpotifyRankActual(song.id, nextDay, nextMonth, nextYear, 'USA', processedSongs);
      const ukRankToday = getSpotifyRankActual(song.id, nextDay, nextMonth, nextYear, 'UK', processedSongs);

      // Calculate Yesterday's Ranks using yesterday's date seed and streams
      const gRankYesterday = getSpotifyRankActual(song.id, artist.currentDay, artist.currentMonth, artist.currentYear, 'Global', songsYesterday);
      const usRankYesterday = getSpotifyRankActual(song.id, artist.currentDay, artist.currentMonth, artist.currentYear, 'USA', songsYesterday);
      const ukRankYesterday = getSpotifyRankActual(song.id, artist.currentDay, artist.currentMonth, artist.currentYear, 'UK', songsYesterday);

      const isFirstDay = song.dailyStreamGains.length === 1;

      // Track peaks
      const prevGlobalPeak = song.peakGlobalSpotifyRank || (gRankYesterday || 201);
      const prevUsPeak = song.peakUsSpotifyRank || (usRankYesterday || 201);
      const prevUkPeak = song.peakUkSpotifyRank || (ukRankYesterday || 201);
      if (gRankToday && (!song.peakGlobalSpotifyRank || gRankToday < song.peakGlobalSpotifyRank)) {
        song.peakGlobalSpotifyRank = gRankToday;
      }
      if (usRankToday && (!song.peakUsSpotifyRank || usRankToday < song.peakUsSpotifyRank)) {
        song.peakUsSpotifyRank = usRankToday;
      }
      if (ukRankToday && (!song.peakUkSpotifyRank || ukRankToday < song.peakUkSpotifyRank)) {
        song.peakUkSpotifyRank = ukRankToday;
      }

      const songMemberId = getMemberIdForSong(song.title) || song.memberId;
      const songMember = (artist.groupMembers || []).find(m => m.id === songMemberId || m.name === song.artistName);
      const songArtistLabel = song.isPlayerFeature 
        ? getArtistLabelForSong(song.title)
        : (songMember ? songMember.name : (song.artistName || artist.name));
      const songHeaderMedia = songMember ? (songMember.avatar || artist.profilePic) : artist.profilePic;

      // 1. Top 5 Streak Tracker
      if (gRankToday && gRankToday <= 5) {
        song.spotifyTop5Streak = (song.spotifyTop5Streak || 0) + 1;
        if (song.spotifyTop5Streak >= 3) {
          const streakLikes = Math.floor(artist.stats.followers / 20 + 16000);
          updatedTweets.unshift({
            id: `cd-top5-streak-${song.id}-${song.spotifyTop5Streak}-${totalDaysElapsed}`,
            authorHandle: 'chartdata',
            authorName: 'chart data',
            authorAvatar: CHART_DATA_AVATAR,
            content: `“${song.title}” spends its ${song.spotifyTop5Streak}th consecutive day inside the Top 5 of the Daily Top Songs Global Spotify chart.`,
            timestamp: 'Just now',
            likes: streakLikes,
            retweets: Math.floor(streakLikes / 5),
            replies: Math.floor(streakLikes / 15),
            views: streakLikes * 25,
            isVerified: true,
            headerMedia: songHeaderMedia,
            media: song.originalCoverArt || song.coverArt,
            memberId: songMemberId
          });
        }
      } else {
        song.spotifyTop5Streak = 0;
      }

      // Only post movement if it's NOT the debut day and it's currently charting on at least one
      if (!isFirstDay && (gRankToday || usRankToday || ukRankToday)) {
        const streamsTotal = song.dailyStreamGains[song.dailyStreamGains.length - 1] || 0;
        const streamsFiltered = (song.dailyFilteredStreamGains && song.dailyFilteredStreamGains.length > 0)
          ? song.dailyFilteredStreamGains[song.dailyFilteredStreamGains.length - 1]
          : Math.floor(streamsTotal * 0.92);
        const usAdjustedFactor = getAdjustedPlayerFactor(song, 'USA', SPOTIFY_SCALES['USA'].playerFactor, artist);
        const ukAdjustedFactor = getAdjustedPlayerFactor(song, 'UK', SPOTIFY_SCALES['UK'].playerFactor, artist);
        const streamsRegion = Math.floor(streamsFiltered * usAdjustedFactor);
        const ukStreamsToday = Math.floor(streamsFiltered * ukAdjustedFactor);
        const streamStr = streamsFiltered >= 1000000000 ? `${(streamsFiltered/1000000000).toFixed(3)} billion` : streamsFiltered >= 1000000 ? `${(streamsFiltered/1000000).toFixed(3)} million` : `${(streamsFiltered/1000).toFixed(0)}k`;
        const usStreamStr = streamsRegion >= 1000000000 ? `${(streamsRegion/1000000000).toFixed(3)} billion` : streamsRegion >= 1000000 ? `${(streamsRegion/1000000).toFixed(3)} million` : `${(streamsRegion/1000).toFixed(0)}k`;
        const ukStreamStr = ukStreamsToday >= 1000000 ? `${(ukStreamsToday/1000000).toFixed(3)} million` : `${(ukStreamsToday/1000).toFixed(0)}k`;

        // Sync sleeper hit re-entry notifications removed with sync feature

        // 3. Biggest Gainer / Peak Update on Global
        if (gRankToday && gRankYesterday && gRankYesterday > gRankToday) {
          const diff = gRankYesterday - gRankToday;
          if (diff >= 3 && gRankToday < prevGlobalPeak) {
            const cdLikes = Math.floor(artist.stats.followers / 22 + 18000);
            updatedTweets.unshift({
              id: `cd-gainer-${song.id}-${totalDaysElapsed}`,
              authorHandle: 'chartdata',
              authorName: 'chart data',
              authorAvatar: CHART_DATA_AVATAR,
              content: `“${song.title}” by ${songArtistLabel} is the biggest gainer on today’s Daily Top Songs Global chart, jumping +${diff} spots to reach a new peak of #${gRankToday} (${streamStr} streams).`,
              timestamp: 'Just now',
              likes: cdLikes,
              retweets: Math.floor(cdLikes / 4),
              replies: Math.floor(cdLikes / 12),
              views: cdLikes * 28,
              isVerified: true,
              headerMedia: songHeaderMedia,
              media: song.originalCoverArt || song.coverArt,
              memberId: songMemberId
            });
          }
        }

        // 3. New Peak on US Chart
        if (usRankToday && usRankYesterday && usRankYesterday > usRankToday && usRankToday < prevUsPeak) {
          const usDiff = usRankYesterday - usRankToday;
          const cdLikes = Math.floor(artist.stats.followers / 25 + 14000);
          updatedTweets.unshift({
            id: `cd-us-peak-${song.id}-${totalDaysElapsed}`,
            authorHandle: 'chartdata',
            authorName: 'chart data',
            authorAvatar: CHART_DATA_AVATAR,
            content: `“${song.title}” reaches a new peak of #${usRankToday} on the Daily Top Songs USA chart with ${usStreamStr} plays, up +${usDiff} spots from yesterday.`,
            timestamp: 'Just now',
            likes: cdLikes,
            retweets: Math.floor(cdLikes / 5),
            replies: Math.floor(cdLikes / 15),
            views: cdLikes * 22,
            isVerified: true,
            headerMedia: songHeaderMedia,
            media: song.originalCoverArt || song.coverArt,
            memberId: songMemberId
          });
        }

        // UK New Peak on UK Spotify Daily Chart
        if (ukRankToday && ukRankYesterday && ukRankYesterday > ukRankToday && ukRankToday < prevUkPeak) {
          const ukDiff = ukRankYesterday - ukRankToday;
          const cdLikes = Math.floor(artist.stats.followers / 25 + 13000);
          updatedTweets.unshift({
            id: `cd-uk-peak-${song.id}-${totalDaysElapsed}`,
            authorHandle: 'chartdata',
            authorName: 'chart data',
            authorAvatar: CHART_DATA_AVATAR,
            content: `“${song.title}” reaches a new peak of #${ukRankToday} on the UK Spotify Daily chart, jumping +${ukDiff} spots from yesterday (${ukStreamsToday.toLocaleString()} streams).`,
            timestamp: 'Just now',
            likes: cdLikes,
            retweets: Math.floor(cdLikes / 5),
            replies: Math.floor(cdLikes / 15),
            views: cdLikes * 22,
            isVerified: true,
            headerMedia: songHeaderMedia,
            media: song.originalCoverArt || song.coverArt,
            memberId: songMemberId
          });
        }

        // UK #1 on Spotify Daily Top Songs UK for the first time
        if (ukRankToday === 1 && !milestones.includes(`uk-spotify-no1-${song.id}`)) {
          newAchievedMilestones.push(`uk-spotify-no1-${song.id}`);
          const cdLikes = Math.floor(artist.stats.followers / 20 + 20000);
          updatedTweets.unshift({
            id: `cd-uk-no1-${song.id}-${totalDaysElapsed}`,
            authorHandle: 'chartdata',
            authorName: 'chart data',
            authorAvatar: CHART_DATA_AVATAR,
            content: `“${song.title}” by ${songArtistLabel} officially hits #1 on the Daily Top Songs UK Spotify chart for the first time with ${ukStreamsToday.toLocaleString()} daily streams.`,
            timestamp: 'Just now',
            likes: cdLikes,
            retweets: Math.floor(cdLikes / 4),
            replies: Math.floor(cdLikes / 12),
            views: cdLikes * 28,
            isVerified: true,
            headerMedia: songHeaderMedia,
            media: song.originalCoverArt || song.coverArt,
            memberId: songMemberId
          });
        }

        // UK Top 10 Milestone & Xth Song
        if (ukRankToday && ukRankToday <= 10 && !milestones.includes(`uk-top10-${song.id}`)) {
          newAchievedMilestones.push(`uk-top10-${song.id}`);
          let prevUkTop10s: number;
          if (songMember) {
            songMember.ukTop10Count = (songMember.ukTop10Count || 0) + 1;
            prevUkTop10s = songMember.ukTop10Count;
          } else {
            artist.ukTop10Count = (artist.ukTop10Count || 0) + 1;
            prevUkTop10s = artist.ukTop10Count;
          }
          const getOrdinal = (n: number) => {
            const s = ['th', 'st', 'nd', 'rd'];
            const v = n % 100;
            return n + (s[(v - 20) % 10] || s[v] || s[0]);
          };
          const ordinalStr = getOrdinal(prevUkTop10s);
          const ukContent = prevUkTop10s === 1
            ? `“${song.title}” becomes the first song by ${songArtistLabel} to enter the Top 10 on Spotify Daily Top Songs UK.`
            : `“${song.title}” becomes ${songArtistLabel}’s ${ordinalStr} song to enter the Top 10 of the Daily Top Songs UK Spotify chart.`;

          const cdLikes = Math.floor(artist.stats.followers / 25 + 14000);
          updatedTweets.unshift({
            id: `cd-uk-top10-${song.id}-${totalDaysElapsed}`,
            authorHandle: 'chartdata',
            authorName: 'chart data',
            authorAvatar: CHART_DATA_AVATAR,
            content: ukContent,
            timestamp: 'Just now',
            likes: cdLikes,
            retweets: Math.floor(cdLikes / 5),
            replies: Math.floor(cdLikes / 15),
            views: cdLikes * 22,
            isVerified: true,
            headerMedia: songHeaderMedia,
            media: song.originalCoverArt || song.coverArt,
            memberId: songMemberId
          });
        }

        // UK Single-Day Streaming Record
        if (ukStreamsToday >= 350000 && !milestones.includes(`uk-single-day-record-${song.id}`)) {
          newAchievedMilestones.push(`uk-single-day-record-${song.id}`);
          const cdLikes = Math.floor(ukStreamsToday / 1000 + 16000);
          updatedTweets.unshift({
            id: `cd-uk-record-single-day-${song.id}-${totalDaysElapsed}`,
            authorHandle: 'chartdata',
            authorName: 'chart data',
            authorAvatar: CHART_DATA_AVATAR,
            content: `“${song.title}” breaks the record for the biggest single-day streaming tally on UK Spotify this year with ${ukStreamsToday.toLocaleString()} plays.`,
            timestamp: 'Just now',
            likes: cdLikes,
            retweets: Math.floor(cdLikes / 4),
            replies: Math.floor(cdLikes / 12),
            views: cdLikes * 26,
            isVerified: true,
            headerMedia: songHeaderMedia,
            media: song.originalCoverArt || song.coverArt,
            memberId: songMemberId
          });
        }

        // 4. Re-enters Top 10 on Daily Top Songs Global
        if (gRankToday && gRankToday <= 10 && gRankYesterday && gRankYesterday > 10) {
          const cdLikes = Math.floor(artist.stats.followers / 20 + 20000);
          updatedTweets.unshift({
            id: `cd-top10-reenter-${song.id}-${totalDaysElapsed}`,
            authorHandle: 'chartdata',
            authorName: 'chart data',
            authorAvatar: CHART_DATA_AVATAR,
            content: `“${song.title}” re-enters the Top 10 on Daily Top Songs Global at #${gRankToday} with ${streamStr} daily streams.`,
            timestamp: 'Just now',
            likes: cdLikes,
            retweets: Math.floor(cdLikes / 4),
            replies: Math.floor(cdLikes / 10),
            views: cdLikes * 30,
            isVerified: true,
            headerMedia: songHeaderMedia,
            media: song.originalCoverArt || song.coverArt,
            memberId: songMemberId
          });
        }

        const getMovementString = (today: number | null, yesterday: number | null, region: 'Global' | 'USA' | 'UK') => {
          const chartName = region === 'Global' ? 'Global Spotify chart' : region === 'UK' ? 'UK Spotify chart' : 'US Spotify chart';
          const sStr = region === 'Global' ? streamStr : region === 'UK' ? ukStreamStr : usStreamStr;
          if (today && !yesterday) return `enters the ${chartName} at #${today} with ${sStr} streams.`;
          if (today && yesterday) {
            const diff = yesterday - today;
            if (diff > 0) return `${diff > 5 ? 'jumps' : 'rises'} ${diff} ${diff === 1 ? 'spot' : 'spots'} to #${today} on the ${chartName} with ${sStr} streams.`;
            if (diff < 0) return `falls ${Math.abs(diff)} ${Math.abs(diff) === 1 ? 'spot' : 'spots'} to #${today} on the ${chartName} with ${sStr} streams.`;
            return `is stable at #${today} on the ${chartName} with ${sStr} streams.`;
          }
          if (!today && yesterday) return `falls off the ${chartName}.`;
          return `is currently not charting on the ${chartName}.`;
        };

        const gMove = getMovementString(gRankToday, gRankYesterday, 'Global');
        const usMove = getMovementString(usRankToday, usRankYesterday, 'USA');

        let content = `‘${song.title}’ by ${songArtistLabel} ${gMove}\n\n`;
        content += `It also ${usMove}`;

        updatedTweets.push({
          id: `popbase-movement-${song.id}-${totalDaysElapsed}`,
          authorHandle: 'PopBase',
          authorName: 'Pop Base',
          authorAvatar: POP_BASE_AVATAR,
          content: content,
          timestamp: 'Just now',
          likes: Math.floor(artist.stats.followers / 25 + 15000),
          retweets: Math.floor(artist.stats.followers / 120 + 3000),
          replies: 800,
          views: artist.stats.followers * 6,
          isVerified: true,
          headerMedia: songHeaderMedia,
          media: song.originalCoverArt || song.coverArt,
          memberId: songMemberId
        });

        // Standalone UK Spotify daily movement tweet
        if (ukRankToday || ukRankYesterday) {
          const ukMove = getMovementString(ukRankToday, ukRankYesterday, 'UK');
          const ukContent = `‘${song.title}’ by ${songArtistLabel} ${ukMove}`;
          const pbLikesUk = Math.floor(artist.stats.followers / 25 + 12000);
          updatedTweets.push({
            id: `popbase-movement-uk-${song.id}-${totalDaysElapsed}`,
            authorHandle: 'PopBase',
            authorName: 'Pop Base',
            authorAvatar: POP_BASE_AVATAR,
            content: ukContent,
            timestamp: 'Just now',
            likes: pbLikesUk,
            retweets: Math.floor(pbLikesUk / 120 + 2500),
            replies: 650,
            views: artist.stats.followers * 5,
            isVerified: true,
            headerMedia: songHeaderMedia,
            media: song.originalCoverArt || song.coverArt,
            memberId: songMemberId
          });
        }

        // Update peaks on song
        if (gRankToday) {
          song.peakGlobalSpotifyRank = song.peakGlobalSpotifyRank ? Math.min(song.peakGlobalSpotifyRank, gRankToday) : gRankToday;
        }
        if (usRankToday) {
          song.peakUsSpotifyRank = song.peakUsSpotifyRank ? Math.min(song.peakUsSpotifyRank, usRankToday) : usRankToday;
        }
        if (ukRankToday) {
          song.peakUkSpotifyRank = song.peakUkSpotifyRank ? Math.min(song.peakUkSpotifyRank, ukRankToday) : ukRankToday;
        }

        // Spotify Charts Multi-Territory Post (WW, US, UK) - Screenshots 1, 7, 9, 10
        if (gRankToday || usRankToday || ukRankToday) {
          const statsHandle = `stats${(artist.name || 'artist').toLowerCase().replace(/[^a-z0-9]/g, '')}`;
          const statsName = `${artist.name} Charts`;
          const releaseDay = song.releaseDate ? toRealCalendarDays(song.releaseDate) : 0;
          const currentSimDay = toRealCalendarDays({ year: artist.currentYear, month: artist.currentMonth, day: artist.currentDay });
          const daysSinceRelease = releaseDay > 0 ? Math.max(1, currentSimDay - releaseDay + 1) : Math.max(1, song.dailyStreamGains?.length || 1);
          const isDebutDay = daysSinceRelease === 1 || (!gRankYesterday && !usRankYesterday && !ukRankYesterday);

          const formatDelta = (curr: number | null, prev: number | null) => {
            if (!curr) return '';
            if (!prev) return '*NEW*';
            if (curr === prev) return '(=)';
            const diff = prev - curr;
            return diff > 0 ? `(+${diff})` : `(${diff})`;
          };

          const formatRow = (flag: string, code: string, curr: number | null, prev: number | null, streams: number, peakVal: number) => {
            if (!curr) return null;
            if (isDebutDay) {
              return `${code}: #${curr} — [+${streams.toLocaleString()} plays] *NEW*`;
            }
            const delta = formatDelta(curr, prev);
            return `${flag} ${code}: #${curr} — ${delta} [+${streams.toLocaleString()} plays] *peak: #${peakVal}*`;
          };

          const gPeakVal = song.peakGlobalSpotifyRank || gRankToday || 1;
          const usPeakVal = song.peakUsSpotifyRank || usRankToday || 1;
          const ukPeakVal = song.peakUkSpotifyRank || ukRankToday || 1;

          const rowWW = formatRow('🌍', 'WW', gRankToday, gRankYesterday, streamsFiltered, gPeakVal);
          const rowUS = formatRow('🇺🇸', 'US', usRankToday, usRankYesterday, streamsRegion, usPeakVal);
          const rowUK = formatRow('🇬🇧', 'UK', ukRankToday, ukRankYesterday, ukStreamsToday, ukPeakVal);

          const rows = [rowWW, rowUS, rowUK].filter(Boolean);
          if (rows.length > 0) {
            const headerTitle = isDebutDay
              ? `“${song.title}” on Spotify:`
              : `“${song.title}” on Spotify Charts yesterday${daysSinceRelease > 1 ? ` (Day ${daysSinceRelease})` : ''}:`;
            const multiTerritoryContent = `${headerTitle}\n\n${rows.join('\n')}`;
            const mtLikes = Math.floor(artist.stats.followers / 22 + 16000);

            updatedTweets.unshift({
              id: `spotify-charts-multi-${song.id}-${totalDaysElapsed}`,
              authorHandle: statsHandle,
              authorName: statsName,
              authorAvatar: artist.profilePic,
              content: multiTerritoryContent,
              timestamp: 'Just now',
              likes: mtLikes,
              retweets: Math.floor(mtLikes / 6),
              replies: Math.floor(mtLikes / 20),
              views: mtLikes * 25,
              isVerified: true,
              media: song.originalCoverArt || song.coverArt || artist.profilePic,
              headerMedia: artist.headerPic || artist.profilePic,
              memberId: songMemberId
            });
          }
        }

        // Global Spotify Consecutive Days Charting Milestone (Screenshot 6: 50, 100, 200, 365 days)
        if (gRankToday) {
          song.spotifyGlobalDaysCharting = (song.spotifyGlobalDaysCharting || 0) + 1;
          const dayThresholds = [50, 100, 200, 365, 500];
          for (const threshold of dayThresholds) {
            if (song.spotifyGlobalDaysCharting >= threshold) {
              const msKey = `spotify-global-days-${threshold}-${song.id}`;
              if (!milestones.includes(msKey) && !newAchievedMilestones.includes(msKey)) {
                newAchievedMilestones.push(msKey);
                const isFirstOffAlbum = song.projectTitle && !processedSongs.some(other => 
                  other.id !== song.id && 
                  other.projectTitle === song.projectTitle && 
                  (other.spotifyGlobalDaysCharting || 0) >= threshold
                );
                const albumNote = song.projectTitle && isFirstOffAlbum 
                  ? `\n\n— First song off “${song.projectTitle}” to achieve this milestone.`
                  : '';
                const handle = (artist as any).handle || artist.name.toLowerCase().replace(/[^a-z0-9]/g, '');
                const daysLikes = Math.floor(artist.stats.followers / 20 + 22000);
                updatedTweets.unshift({
                  id: msKey,
                  authorHandle: `${(artist.name || 'Artist').toLowerCase().replace(/[^a-z0-9]/g, '')}updates`,
                  authorName: `${artist.name} Updates`,
                  authorAvatar: artist.profilePic,
                  content: `.@${handle}’s “${song.title}” has now been charting for ${threshold} days on Global Spotify.${albumNote}`,
                  timestamp: 'Just now',
                  likes: daysLikes,
                  retweets: Math.floor(daysLikes / 5),
                  replies: Math.floor(daysLikes / 15),
                  views: daysLikes * 30,
                  isVerified: true,
                  media: song.originalCoverArt || song.coverArt || artist.profilePic,
                  headerMedia: artist.headerPic || artist.profilePic,
                  memberId: songMemberId
                });
                break;
              }
            }
          }
        }
      }
    });

    // SPOTIFY DEBUT REPORT & FIRST DAY TWEETS
    const tracksOnFirstDay = processedSongs.filter(s => 
      s.status === 'Released' && 
      s.releaseDate?.day === artist.currentDay && 
      s.releaseDate?.month === artist.currentMonth && 
      s.releaseDate?.year === artist.currentYear
    );
    
    const firstDayProjectTracker: Record<string, { streams: number, filteredStreams: number, sales: number, count: number, cover: string | null, type: string, songs: Song[] }> = {};
    
    tracksOnFirstDay.forEach(song => {
      const isProjectPart = !song.wasSingle && song.releaseType !== ReleaseType.SINGLE && (song.releaseType === ReleaseType.EP || song.releaseType === ReleaseType.ALBUM || song.releaseType === ReleaseType.DELUXE || song.releaseType === ReleaseType.RE_UP || song.releaseType === ReleaseType.MIXTAPE || song.releaseType === ReleaseType.LIVE_ALBUM || song.releaseType === ReleaseType.COMPILATION || song.releaseType === ReleaseType.COLLAB_ALBUM);
      const key = isProjectPart ? (song.projectTitle || "Unknown Project") : song.id;
      if (!firstDayProjectTracker[key]) {
        firstDayProjectTracker[key] = { streams: 0, filteredStreams: 0, sales: 0, count: 0, cover: isProjectPart ? song.coverArt : (song.originalCoverArt || song.coverArt), type: song.releaseType || ReleaseType.SINGLE, songs: [] };
      }
      const streams = song.dailyStreamGains[song.dailyStreamGains.length - 1] || 0;
      const filteredStreams = (song.dailyFilteredStreamGains && song.dailyFilteredStreamGains.length > 0)
        ? song.dailyFilteredStreamGains[song.dailyFilteredStreamGains.length - 1]
        : Math.floor(streams * 0.92);
      const sales = song.dailySalesGains[song.dailySalesGains.length - 1] || 0;

      firstDayProjectTracker[key].streams += streams;
      firstDayProjectTracker[key].filteredStreams += filteredStreams;
      firstDayProjectTracker[key].sales += sales;
      firstDayProjectTracker[key].count++;
      firstDayProjectTracker[key].songs.push(song);

      // DEBUT REPORT TWEETS - Only for Singles or lead tracks or guest features
      if (song.wasSingle || song.releaseType === ReleaseType.SINGLE || song.isPlayerFeature) {
        const songMemberId = getMemberIdForSong(song.title) || song.memberId;
        const songMember = (artist.groupMembers || []).find(m => m.id === songMemberId || m.name === song.artistName);
        const songArtistName = song.isPlayerFeature
          ? getArtistLabelForSong(song.title)
          : (songMember ? songMember.name : (song.artistName || artist.name));
        const songHeaderMedia = songMember ? (songMember.avatar || artist.profilePic) : artist.profilePic;

        const globalRank = getSpotifyRankActual(song.id, nextDay, nextMonth, nextYear, 'Global', processedSongs);
        const usRank = getSpotifyRankActual(song.id, nextDay, nextMonth, nextYear, 'USA', processedSongs);

        const formatDetailedStreams = (num: number) => {
          if (num >= 1000000000) {
            return `${(num / 1000000000).toFixed(2)} billion`;
          } else if (num >= 1000000) {
            return `${(num / 1000000).toFixed(2)} million`;
          } else {
            return `${Math.floor(num / 1000)}k`;
          }
        };

        const filteredStreamsStr = filteredStreams.toLocaleString();
        const unfilteredStreamsStr = streams.toLocaleString();

        // 1. Chart Data Global Debut Tweet (with filtered & unfiltered counts)
        if (globalRank) {
          const cdLikes = Math.floor(filteredStreams / 4000 + 15000);
          updatedTweets.unshift({
            id: `cd-debut-global-${song.id}-${totalDaysElapsed}`,
            authorHandle: 'chartdata',
            authorName: 'chart data',
            authorAvatar: CHART_DATA_AVATAR,
            content: `“${song.title}” by ${songArtistName} debuts at #${globalRank} on the Daily Top Songs Global Spotify chart with ${filteredStreamsStr} filtered streams (${unfilteredStreamsStr} unfiltered).`,
            timestamp: 'Just now',
            likes: cdLikes,
            retweets: Math.floor(cdLikes / 4),
            replies: Math.floor(cdLikes / 12),
            views: cdLikes * 30,
            isVerified: true,
            headerMedia: songHeaderMedia,
            media: song.originalCoverArt || song.coverArt,
            memberId: songMember?.id
          });

          // #1 Biggest Debut on Spotify Global this week
          if (globalRank <= 10) {
            updatedTweets.unshift({
              id: `cd-biggest-debut-${song.id}-${totalDaysElapsed}`,
              authorHandle: 'chartdata',
              authorName: 'chart data',
              authorAvatar: CHART_DATA_AVATAR,
              content: `“${song.title}” earns the #1 biggest debut on Spotify Global this week, entering the Top Songs Global chart at #${globalRank} with ${filteredStreamsStr} streams.`,
              timestamp: 'Just now',
              likes: cdLikes + 5000,
              retweets: Math.floor(cdLikes / 3.5),
              replies: Math.floor(cdLikes / 10),
              views: cdLikes * 35,
              isVerified: true,
              headerMedia: songHeaderMedia,
              media: song.originalCoverArt || song.coverArt,
              memberId: songMember?.id
            });
          }
        }

        // 2. US Spotify Debut Tweet
        if (usRank) {
          const usStreams = Math.floor(filteredStreams * 0.27);
          const cdLikes = Math.floor(usStreams / 3000 + 10000);
          updatedTweets.unshift({
            id: `cd-debut-us-${song.id}-${totalDaysElapsed}`,
            authorHandle: 'chartdata',
            authorName: 'chart data',
            authorAvatar: CHART_DATA_AVATAR,
            content: `“${song.title}” by ${songArtistName} debuts at #${usRank} on the Daily Top Songs USA Spotify chart with ${usStreams.toLocaleString()} streams, marking their highest US streaming debut to date.`,
            timestamp: 'Just now',
            likes: cdLikes,
            retweets: Math.floor(cdLikes / 5),
            replies: Math.floor(cdLikes / 15),
            views: cdLikes * 22,
            isVerified: true,
            headerMedia: songHeaderMedia,
            media: song.originalCoverArt || song.coverArt,
            memberId: songMember?.id
          });
        }

        // 3. Biggest Genre Debut of Year Tweet
        if (streams >= 2500000) {
          const cdLikes = Math.floor(streams / 5000 + 12000);
          updatedTweets.unshift({
            id: `cd-genre-debut-${song.id}-${totalDaysElapsed}`,
            authorHandle: 'chartdata',
            authorName: 'chart data',
            authorAvatar: CHART_DATA_AVATAR,
            content: `“${song.title}” earns ${unfilteredStreamsStr} streams on its first day on Spotify, achieving the biggest debut for a song by a ${song.genre || 'Pop'} artist this year.`,
            timestamp: 'Just now',
            likes: cdLikes,
            retweets: Math.floor(cdLikes / 4.5),
            replies: Math.floor(cdLikes / 12),
            views: cdLikes * 28,
            isVerified: true,
            headerMedia: songHeaderMedia,
            media: song.originalCoverArt || song.coverArt,
            memberId: songMember?.id
          });
        }

        // 4. UK Spotify Debut Tweets
        const ukRank = getSpotifyRankActual(song.id, nextDay, nextMonth, nextYear, 'UK', processedSongs);
        if (ukRank) {
          const ukAdjustedFactor = getAdjustedPlayerFactor(song, 'UK', SPOTIFY_SCALES['UK'].playerFactor, artist);
          const ukStreams = Math.floor(filteredStreams * ukAdjustedFactor);
          const cdLikes = Math.floor(ukStreams / 1500 + 10000);

          // 4a. “{Song Title}” by {Artist} debuts at #{Rank} on the Daily Top Songs UK Spotify chart with {Streams} streams.
          updatedTweets.unshift({
            id: `cd-debut-uk-${song.id}-${totalDaysElapsed}`,
            authorHandle: 'chartdata',
            authorName: 'chart data',
            authorAvatar: CHART_DATA_AVATAR,
            content: `“${song.title}” by ${songArtistName} debuts at #${ukRank} on the Daily Top Songs UK Spotify chart with ${ukStreams.toLocaleString()} streams.`,
            timestamp: 'Just now',
            likes: cdLikes,
            retweets: Math.floor(cdLikes / 5),
            replies: Math.floor(cdLikes / 15),
            views: cdLikes * 22,
            isVerified: true,
            headerMedia: songHeaderMedia,
            media: song.originalCoverArt || song.coverArt,
            memberId: songMember?.id
          });

          // 4b. “{Song Title}” by {Artist} debuts at #{Rank} on UK Spotify Daily, scoring their highest streaming debut in the United Kingdom to date.
          if (!songMember && (!artist.peakUkSpotifyRank || ukRank <= artist.peakUkSpotifyRank)) {
            artist.peakUkSpotifyRank = ukRank;
            updatedTweets.unshift({
              id: `cd-debut-uk-highest-${song.id}-${totalDaysElapsed}`,
              authorHandle: 'chartdata',
              authorName: 'chart data',
              authorAvatar: CHART_DATA_AVATAR,
              content: `“${song.title}” by ${songArtistName} debuts at #${ukRank} on UK Spotify Daily, scoring their highest streaming debut in the United Kingdom to date.`,
              timestamp: 'Just now',
              likes: cdLikes + 2500,
              retweets: Math.floor(cdLikes / 4.5),
              replies: Math.floor(cdLikes / 14),
              views: cdLikes * 25,
              isVerified: true,
              headerMedia: songHeaderMedia,
              media: song.originalCoverArt || song.coverArt,
              memberId: songMember?.id
            });
          }

          // 4c. “{Song Title}” earns {Streams} first-day streams on UK Spotify, marking the biggest debut by an international artist in the UK this year.
          if (ukStreams >= 150000) {
            updatedTweets.unshift({
              id: `cd-debut-uk-intl-${song.id}-${totalDaysElapsed}`,
              authorHandle: 'chartdata',
              authorName: 'chart data',
              authorAvatar: CHART_DATA_AVATAR,
              content: `“${song.title}” earns ${ukStreams.toLocaleString()} first-day streams on UK Spotify, marking the biggest debut by an international artist in the UK this year.`,
              timestamp: 'Just now',
              likes: cdLikes + 4000,
              retweets: Math.floor(cdLikes / 4),
              replies: Math.floor(cdLikes / 12),
              views: cdLikes * 28,
              isVerified: true,
              headerMedia: songHeaderMedia,
              media: song.originalCoverArt || song.coverArt,
              memberId: songMember?.id
            });
          }
        }

        let debutContent = `“${song.title}” by ${songArtistName} debuts at ${globalRank ? `#${globalRank}` : 'outside the Top 200'} on the Global Spotify chart with ${formatDetailedStreams(streams)} streams.\n\n`;
        if (usRank) debutContent += `It also debuts at #${usRank} on the US Spotify chart with ${formatDetailedStreams(streams * 0.27)} streams.`;
        else debutContent += `It failed to debut on the US Spotify chart.`;

        updatedTweets.push({
          id: `popbase-debut-${song.id}-${totalDaysElapsed}`,
          authorHandle: 'PopBase',
          authorName: 'Pop Base',
          authorAvatar: POP_BASE_AVATAR,
          content: debutContent,
          timestamp: 'Just now',
          likes: Math.floor(artist.stats.followers / 20 + 20000),
          retweets: Math.floor(artist.stats.followers / 100 + 4000),
          replies: 1200,
          views: artist.stats.followers * 10,
          isVerified: true,
          headerMedia: songHeaderMedia, // Left Side
          media: song.originalCoverArt || song.coverArt, // Right Side
          memberId: songMember?.id
        });

        // Standalone UK Spotify Debut tweet
        if (ukRank) {
          const ukAdjustedFactor = getAdjustedPlayerFactor(song, 'UK', SPOTIFY_SCALES['UK'].playerFactor, artist);
          const ukStreams = Math.floor(filteredStreams * ukAdjustedFactor);
          const pbLikesUk = Math.floor(artist.stats.followers / 20 + 16000);
          updatedTweets.push({
            id: `popbase-debut-uk-${song.id}-${totalDaysElapsed}`,
            authorHandle: 'PopBase',
            authorName: 'Pop Base',
            authorAvatar: POP_BASE_AVATAR,
            content: `“${song.title}” by ${songArtistName} debuts at #${ukRank} on the UK Spotify chart with ${formatDetailedStreams(ukStreams)} streams.`,
            timestamp: 'Just now',
            likes: pbLikesUk,
            retweets: Math.floor(artist.stats.followers / 100 + 3000),
            replies: 950,
            views: artist.stats.followers * 8,
            isVerified: true,
            headerMedia: songHeaderMedia,
            media: song.originalCoverArt || song.coverArt,
            memberId: songMember?.id
          });
        }
      }
    });

    // Album Bomb Report - Pop Base & Chart Data
    albumTitlesReleasedToday.forEach(albumTitle => {
      const canonicalAlbumTitle = albumTitle.replace(' (Deluxe)', '').trim().toLowerCase();
      const albumSongsForReport = processedSongs.filter(s => s.projectTitle && s.projectTitle.replace(' (Deluxe)', '').trim().toLowerCase() === canonicalAlbumTitle && s.status === 'Released' && !s.wasSingle && s.releaseType !== ReleaseType.SINGLE);
      if (albumSongsForReport.length < 2) return;
      const chartingSongs: { title: string; rank: number; streams: number }[] = [];
      const chartingTop50: { title: string; rank: number; streams: number }[] = [];
      let albumTotalFilteredFirstDay = 0;

      const bombFirstSong = albumSongsForReport[0];
      const bombMemberId = bombFirstSong ? (getMemberIdForSong(bombFirstSong.title) || bombFirstSong.memberId) : undefined;
      const bombMember = (artist.groupMembers || []).find(m => m.id === bombMemberId || m.name === bombFirstSong?.artistName);
      const bombArtistName = bombMember ? bombMember.name : artist.name;
      const bombHeaderMedia = bombMember ? (bombMember.avatar || artist.profilePic) : artist.profilePic;

      albumSongsForReport.forEach(song => {
        const globalRank = getSpotifyRankActual(song.id, nextDay, nextMonth, nextYear, 'Global', processedSongs);
        const songFiltered = (song.dailyFilteredStreamGains && song.dailyFilteredStreamGains.length > 0)
          ? song.dailyFilteredStreamGains[song.dailyFilteredStreamGains.length - 1]
          : Math.floor((song.dailyStreamGains[song.dailyStreamGains.length - 1] || 0) * 0.92);
        albumTotalFilteredFirstDay += songFiltered;

        if (globalRank) {
          chartingSongs.push({ title: song.title, rank: globalRank, streams: song.dailyStreamGains[song.dailyStreamGains.length-1] });
          if (globalRank <= 50) {
            chartingTop50.push({ title: song.title, rank: globalRank, streams: songFiltered });
          }
        }
      });

      // UK Album Domination & Charting Checks
      const chartingSongsUK: { title: string; rank: number; streams: number }[] = [];
      albumSongsForReport.forEach(song => {
        const ukRank = getSpotifyRankActual(song.id, nextDay, nextMonth, nextYear, 'UK', processedSongs);
        if (ukRank) {
          chartingSongsUK.push({ title: song.title, rank: ukRank, streams: Math.floor((song.dailyStreamGains[song.dailyStreamGains.length - 1] || 0) * 0.12) });
        }
      });

      if (chartingSongsUK.length > 0) {
        chartingSongsUK.sort((a, b) => a.rank - b.rank);
        const albumCover = albumSongsForReport[0]?.coverArt;

        // 1. {Artist} occupies the entire Top 3 on the Daily Top Songs UK Spotify chart today with tracks from “{Album Title}”.
        const ukTop3Occupied = [1, 2, 3].every(r => chartingSongsUK.some(cs => cs.rank === r));
        if (ukTop3Occupied) {
          const cdLikes = Math.floor(artist.stats.followers / 15 + 28000);
          updatedTweets.unshift({
            id: `cd-uk-top3-occupy-${albumTitle.replace(/\s+/g, '-')}-${totalDaysElapsed}`,
            authorHandle: 'chartdata',
            authorName: 'chart data',
            authorAvatar: CHART_DATA_AVATAR,
            content: `${bombArtistName} occupies the entire Top 3 on the Daily Top Songs UK Spotify chart today with tracks from “${albumTitle}”.`,
            timestamp: 'Just now',
            likes: cdLikes,
            retweets: Math.floor(cdLikes / 3.5),
            replies: Math.floor(cdLikes / 10),
            views: cdLikes * 35,
            isVerified: true,
            headerMedia: bombHeaderMedia,
            memberId: bombMember?.id,
            media: albumCover
          });
        }

        // 2. All {X} tracks from {Artist}’s “{Album Title}” are currently charting inside the Top 40 on the UK Spotify Daily chart.
        const ukTop40Count = chartingSongsUK.filter(cs => cs.rank <= 40).length;
        if (ukTop40Count >= albumSongsForReport.length && albumSongsForReport.length > 0) {
          const cdLikes = Math.floor(artist.stats.followers / 18 + 22000);
          updatedTweets.unshift({
            id: `cd-uk-album-top40-all-${albumTitle.replace(/\s+/g, '-')}-${totalDaysElapsed}`,
            authorHandle: 'chartdata',
            authorName: 'chart data',
            authorAvatar: CHART_DATA_AVATAR,
            content: `All ${albumSongsForReport.length} tracks from ${bombArtistName}’s “${albumTitle}” are currently charting inside the Top 40 on the UK Spotify Daily chart.`,
            timestamp: 'Just now',
            likes: cdLikes,
            retweets: Math.floor(cdLikes / 4),
            replies: Math.floor(cdLikes / 12),
            views: cdLikes * 30,
            isVerified: true,
            headerMedia: bombHeaderMedia,
            memberId: bombMember?.id,
            media: albumCover
          });
        }
      }

      // 1. All X tracks charting inside Top 50 Global
      if (chartingTop50.length >= albumSongsForReport.length && albumSongsForReport.length > 0) {
        const cdLikes = Math.floor(artist.stats.followers / 15 + 25000);
        updatedTweets.unshift({
          id: `cd-album-top50-all-${albumTitle.replace(/\s+/g, '-')}-${totalDaysElapsed}`,
          authorHandle: 'chartdata',
          authorName: 'chart data',
          authorAvatar: CHART_DATA_AVATAR,
          content: `All ${albumSongsForReport.length} tracks from ${bombArtistName}’s “${albumTitle}” are currently charting inside the Top 50 on Spotify Daily Top Songs Global.`,
          timestamp: 'Just now',
          likes: cdLikes,
          retweets: Math.floor(cdLikes / 4),
          replies: Math.floor(cdLikes / 10),
          views: cdLikes * 35,
          isVerified: true,
          headerMedia: bombHeaderMedia,
          memberId: bombMember?.id,
          media: albumSongsForReport[0]?.coverArt
        });
      }

      // 2. Biggest Album Debut of the Year & Weekly Top Albums Global #1
      if (albumTotalFilteredFirstDay > 15000000) {
        const cdLikes = Math.floor(albumTotalFilteredFirstDay / 100000 + 30000);
        updatedTweets.unshift({
          id: `cd-biggest-album-debut-${albumTitle.replace(/\s+/g, '-')}-${totalDaysElapsed}`,
          authorHandle: 'chartdata',
          authorName: 'chart data',
          authorAvatar: CHART_DATA_AVATAR,
          content: `“${albumTitle}” generated ${(albumTotalFilteredFirstDay).toLocaleString()} filtered streams on its first day on Spotify Global, marking the biggest album debut of the year.`,
          timestamp: 'Just now',
          likes: cdLikes,
          retweets: Math.floor(cdLikes / 3.5),
          replies: Math.floor(cdLikes / 8),
          views: cdLikes * 40,
          isVerified: true,
          headerMedia: bombHeaderMedia,
          memberId: bombMember?.id,
          media: albumSongsForReport[0]?.coverArt
        });

        // 3. Weekly Top Albums Global #1 Entry
        updatedTweets.unshift({
          id: `cd-weekly-albums-no1-${albumTitle.replace(/\s+/g, '-')}-${totalDaysElapsed}`,
          authorHandle: 'chartdata',
          authorName: 'chart data',
          authorAvatar: CHART_DATA_AVATAR,
          content: `“${albumTitle}” officially enters at #1 on the Weekly Top Albums Global Spotify chart.`,
          timestamp: 'Just now',
          likes: cdLikes + 5000,
          retweets: Math.floor(cdLikes / 3),
          replies: Math.floor(cdLikes / 8),
          views: cdLikes * 45,
          isVerified: true,
          headerMedia: bombHeaderMedia,
          memberId: bombMember?.id,
          media: albumSongsForReport[0]?.coverArt
        });

        // 4. “{Album Title}” by {Artist} debuts at #1 on the Weekly Top Albums UK Spotify chart with {Total Streams} first-week streams.
        const albumTotalUkFirstWeekStreams = Math.floor(albumTotalFilteredFirstDay * 0.12 * 5.8);
        updatedTweets.unshift({
          id: `cd-weekly-uk-albums-no1-${albumTitle.replace(/\s+/g, '-')}-${totalDaysElapsed}`,
          authorHandle: 'chartdata',
          authorName: 'chart data',
          authorAvatar: CHART_DATA_AVATAR,
          content: `“${albumTitle}” by ${bombArtistName} debuts at #1 on the Weekly Top Albums UK Spotify chart with ${albumTotalUkFirstWeekStreams.toLocaleString()} first-week streams.`,
          timestamp: 'Just now',
          likes: cdLikes + 3500,
          retweets: Math.floor(cdLikes / 3.5),
          replies: Math.floor(cdLikes / 10),
          views: cdLikes * 38,
          isVerified: true,
          headerMedia: bombHeaderMedia,
          memberId: bombMember?.id,
          media: albumSongsForReport[0]?.coverArt
        });
      }

      if (chartingSongs.length > 0) {
        chartingSongs.sort((a, b) => a.rank - b.rank);
        const albumCover = albumSongsForReport[0].coverArt;
        let tweetContent = `${bombArtistName} charts ${chartingSongs.length} songs off her new album '${albumTitle}' on Global Spotify:\n\n`;
        chartingSongs.forEach(s => { 
          const shortStreams = s.streams >= 1000000000 ? (s.streams / 1000000000).toFixed(2) + 'B' : s.streams >= 1000000 ? (s.streams / 1000000).toFixed(2) + 'M' : Math.floor(s.streams / 1000) + 'k';
          tweetContent += `#${s.rank}. ${s.title} — ${shortStreams}\n`; 
        });
        const pbLikes = Math.floor(artist.stats.followers / 500 + 2000);
        updatedTweets.unshift({ id: `popbase-album-report-${albumTitle.replace(/\s+/g, '-')}-${totalDaysElapsed}`, authorHandle: 'PopBase', authorName: 'Pop Base', authorAvatar: POP_BASE_AVATAR, content: tweetContent, timestamp: 'Just now', likes: pbLikes, retweets: Math.floor(pbLikes / 8), replies: Math.floor(pbLikes / 30), views: pbLikes * 20, isVerified: true, headerMedia: bombHeaderMedia, memberId: bombMember?.id, media: albumCover });
      }

      // USA Spotify Album Bomb Report & Top 5 Occupancy
      const chartingSongsUS: { title: string; rank: number; streams: number }[] = [];
      albumSongsForReport.forEach(song => {
        const usRank = getSpotifyRankActual(song.id, nextDay, nextMonth, nextYear, 'USA', processedSongs);
        if (usRank) {
          chartingSongsUS.push({ title: song.title, rank: usRank, streams: (song.dailyStreamGains[song.dailyStreamGains.length-1] || 0) * 0.27 });
        }
      });
      if (chartingSongsUS.length > 0) {
        chartingSongsUS.sort((a, b) => a.rank - b.rank);
        const albumCover = albumSongsForReport[0].coverArt;

        // Occupies Entire Top 5 on US Spotify Daily
        const usTop5Sweep = [1, 2, 3, 4, 5].every(r => chartingSongsUS.some(cs => cs.rank === r));
        if (usTop5Sweep) {
          const cdLikes = Math.floor(artist.stats.followers / 12 + 35000);
          updatedTweets.unshift({
            id: `cd-us-top5-occupy-${albumTitle.replace(/\s+/g, '-')}-${totalDaysElapsed}`,
            authorHandle: 'chartdata',
            authorName: 'chart data',
            authorAvatar: CHART_DATA_AVATAR,
            content: `“${albumTitle}” by ${bombArtistName} occupies the entire Top 5 on the US Spotify Daily chart today.`,
            timestamp: 'Just now',
            likes: cdLikes,
            retweets: Math.floor(cdLikes / 3),
            replies: Math.floor(cdLikes / 8),
            views: cdLikes * 45,
            isVerified: true,
            headerMedia: bombHeaderMedia,
            memberId: bombMember?.id,
            media: albumCover
          });
        }

        let tweetContentUS = `${bombArtistName} charts ${chartingSongsUS.length} songs off her new album '${albumTitle}' on USA Spotify:\n\n`;
        chartingSongsUS.forEach(s => { 
          const shortStreams = s.streams >= 1000000000 ? (s.streams / 1000000000).toFixed(2) + 'B' : s.streams >= 1000000 ? (s.streams / 1000000).toFixed(2) + 'M' : Math.floor(s.streams / 1000) + 'k';
          tweetContentUS += `#${s.rank}. ${s.title} — ${shortStreams}\n`; 
        });
        const pbLikes = Math.floor(artist.stats.followers / 500 + 2000);
        updatedTweets.unshift({ id: `popbase-album-report-us-${albumTitle.replace(/\s+/g, '-')}-${totalDaysElapsed}`, authorHandle: 'PopBase', authorName: 'Pop Base', authorAvatar: POP_BASE_AVATAR, content: tweetContentUS, timestamp: 'Just now', likes: pbLikes, retweets: Math.floor(pbLikes / 8), replies: Math.floor(pbLikes / 30), views: pbLikes * 20, isVerified: true, headerMedia: bombHeaderMedia, memberId: bombMember?.id, media: albumCover });
      }
    });

    // =========================================================================
    // APPLE MUSIC TRACKING, CITY CHARTS & CHART DATA DEBUT TWEETS
    // =========================================================================
    const amCurrentSeedDay = toRealCalendarDays({ year: nextYear, month: nextMonth, day: nextDay });
    const appleMusicSongsToday = generateAppleMusicChartData({
      artist: { ...artist, songs: processedSongs },
      chartType: 'songs',
      region: 'Global',
      seedDay: amCurrentSeedDay
    });

    const appleMusicAlbumsToday = generateAppleMusicChartData({
      artist: { ...artist, songs: processedSongs },
      chartType: 'albums',
      region: 'Global',
      seedDay: amCurrentSeedDay
    });

    // Apple Music City Charts removed (Global, USA, UK, Canada + Genre charts only)

    // 2. Apple Music Songs Debut & Milestone Tweets (Debut position, highest debut, lowest debut, first time on it, simultaneous count)
    tracksOnFirstDay.forEach(song => {
      const amEntry = appleMusicSongsToday.find(e => e.id === `player-am-song-${song.id}` || e.title.toLowerCase() === song.title.toLowerCase());
      if (amEntry && amEntry.rank <= 100) {
        const amRank = amEntry.rank;
        song.appleMusicDebutRank = amRank;
        if (!song.peakGlobalAppleMusicRank || amRank < song.peakGlobalAppleMusicRank) {
          song.peakGlobalAppleMusicRank = amRank;
        }

        const songMemberId = getMemberIdForSong(song.title) || song.memberId;
        const songMember = (artist.groupMembers || []).find(m => m.id === songMemberId || m.name === song.artistName);
        const songArtistName = song.isPlayerFeature ? getArtistLabelForSong(song.title) : (songMember ? songMember.name : (song.artistName || artist.name));
        const cdLikes = Math.floor(artist.stats.followers / 22 + 18000);
        const isFirstCareerEntry = !artist.appleMusicChartedSongsCount || artist.appleMusicChartedSongsCount === 0;

        // 2a. Debut Position & First Time on It
        if (isFirstCareerEntry) {
          updatedTweets.unshift({
            id: `cd-am-first-career-entry-${song.id}-${totalDaysElapsed}`,
            authorHandle: 'chartdata',
            authorName: 'chart data',
            authorAvatar: CHART_DATA_AVATAR,
            content: `“${song.title}” marks ${songArtistName}’s first career entry on the Apple Music Top 100 chart, debuting at #${amRank}.`,
            timestamp: 'Just now',
            likes: cdLikes + 3500,
            retweets: Math.floor(cdLikes / 4),
            replies: Math.floor(cdLikes / 10),
            views: cdLikes * 32,
            isVerified: true,
            media: [song.originalCoverArt || song.coverArt || artist.profilePic, APPLE_MUSIC_TWEET_LOGO].filter(Boolean) as string[],
            memberId: songMember?.id
          });
        } else {
          updatedTweets.unshift({
            id: `cd-am-song-debut-${song.id}-${totalDaysElapsed}`,
            authorHandle: 'chartdata',
            authorName: 'chart data',
            authorAvatar: CHART_DATA_AVATAR,
            content: `“${song.title}” by ${songArtistName} debuts at #${amRank} on the Apple Music Global Top 100 chart.`,
            timestamp: 'Just now',
            likes: cdLikes,
            retweets: Math.floor(cdLikes / 4.5),
            replies: Math.floor(cdLikes / 14),
            views: cdLikes * 28,
            isVerified: true,
            media: [song.originalCoverArt || song.coverArt || artist.profilePic, APPLE_MUSIC_TWEET_LOGO].filter(Boolean) as string[],
            memberId: songMember?.id
          });
        }

        // 2b. Highest Debut of Career
        const prevHighestSongDebut = artist.highestAppleMusicDebutRank;
        const prevHighestSongTitle = artist.highestAppleMusicDebutTitle;
        if (!prevHighestSongDebut || amRank < prevHighestSongDebut) {
          artist.highestAppleMusicDebutRank = amRank;
          artist.highestAppleMusicDebutTitle = song.title;
          if (prevHighestSongDebut && prevHighestSongDebut !== amRank) {
            updatedTweets.unshift({
              id: `cd-am-song-highest-debut-${song.id}-${totalDaysElapsed}`,
              authorHandle: 'chartdata',
              authorName: 'chart data',
              authorAvatar: CHART_DATA_AVATAR,
              content: `“${song.title}” marks ${songArtistName}’s highest career debut on the Apple Music Top 100 (#{amRank}), surpassing “${prevHighestSongTitle}” (#${prevHighestSongDebut}).`,
              timestamp: 'Just now',
              likes: cdLikes + 4500,
              retweets: Math.floor(cdLikes / 3.8),
              replies: Math.floor(cdLikes / 9),
              views: cdLikes * 36,
              isVerified: true,
              media: [song.originalCoverArt || song.coverArt || artist.profilePic, APPLE_MUSIC_TWEET_LOGO].filter(Boolean) as string[],
              memberId: songMember?.id
            });
          }
        }

        // 2c. Lowest Debut of Career
        if ((artist.appleMusicChartedSongsCount || 0) >= 2) {
          const prevLowestSongDebut = artist.lowestAppleMusicDebutRank;
          if (!prevLowestSongDebut || amRank > prevLowestSongDebut) {
            artist.lowestAppleMusicDebutRank = amRank;
            artist.lowestAppleMusicDebutTitle = song.title;
            updatedTweets.unshift({
              id: `cd-am-song-lowest-debut-${song.id}-${totalDaysElapsed}`,
              authorHandle: 'chartdata',
              authorName: 'chart data',
              authorAvatar: CHART_DATA_AVATAR,
              content: `“${song.title}” debuts at #${amRank} on the Apple Music Top 100, marking ${songArtistName}’s lowest career debut on the chart to date.`,
              timestamp: 'Just now',
              likes: Math.floor(cdLikes * 0.75),
              retweets: Math.floor(cdLikes / 6),
              replies: Math.floor(cdLikes / 15),
              views: cdLikes * 20,
              isVerified: true,
              media: [song.originalCoverArt || song.coverArt || artist.profilePic, APPLE_MUSIC_TWEET_LOGO].filter(Boolean) as string[],
              memberId: songMember?.id
            });
          }
        }
        artist.appleMusicChartedSongsCount = (artist.appleMusicChartedSongsCount || 0) + 1;

        // 2d. Simultaneous Songs Charting on Apple Music
        const simultaneousSongsCount = appleMusicSongsToday.filter(e => e.isPlayer).length;
        if (simultaneousSongsCount >= 2) {
          updatedTweets.unshift({
            id: `cd-am-simultaneous-songs-${song.id}-${totalDaysElapsed}`,
            authorHandle: 'chartdata',
            authorName: 'chart data',
            authorAvatar: CHART_DATA_AVATAR,
            content: `${songArtistName} currently has ${simultaneousSongsCount} songs charting simultaneously inside the Apple Music Top 100.`,
            timestamp: 'Just now',
            likes: cdLikes + 4000,
            retweets: Math.floor(cdLikes / 3.5),
            replies: Math.floor(cdLikes / 10),
            views: cdLikes * 35,
            isVerified: true,
            media: [artist.profilePic || song.originalCoverArt || song.coverArt, APPLE_MUSIC_TWEET_LOGO].filter(Boolean) as string[],
            memberId: songMember?.id
          });
        }
      }
    });

    // 3. Apple Music Albums Debut & Milestone Tweets
    albumTitlesReleasedToday.forEach(albumTitle => {
      const cleanTitle = albumTitle.replace(' (Deluxe)', '').trim();
      const amAlbumEntry = appleMusicAlbumsToday.find(e => e.isPlayer && (e.title.toLowerCase() === cleanTitle.toLowerCase() || e.title.toLowerCase().includes(cleanTitle.toLowerCase())));
      if (amAlbumEntry && amAlbumEntry.rank <= 100) {
        const amAlbumRank = amAlbumEntry.rank;
        const albumLeadSong = processedSongs.find(s => s.projectTitle && s.projectTitle.toLowerCase() === cleanTitle.toLowerCase());
        const albumCover = albumLeadSong?.coverArt || artist.profilePic;
        const albumMemberId = albumLeadSong ? (getMemberIdForSong(albumLeadSong.title) || albumLeadSong.memberId) : undefined;
        const albumMember = (artist.groupMembers || []).find(m => m.id === albumMemberId || m.name === albumLeadSong?.artistName);
        const albumArtistName = albumMember ? albumMember.name : artist.name;
        const cdLikes = Math.floor(artist.stats.followers / 20 + 22000);
        const isFirstCareerAlbum = !artist.appleMusicChartedAlbumsCount || artist.appleMusicChartedAlbumsCount === 0;

        // 3a. Album Debut Position & First Time on It
        if (isFirstCareerAlbum) {
          updatedTweets.unshift({
            id: `cd-am-first-album-${cleanTitle.replace(/\s+/g, '-')}-${totalDaysElapsed}`,
            authorHandle: 'chartdata',
            authorName: 'chart data',
            authorAvatar: CHART_DATA_AVATAR,
            content: `“${cleanTitle}” marks ${albumArtistName}’s first career entry on the Apple Music Top Albums chart, debuting at #${amAlbumRank}.`,
            timestamp: 'Just now',
            likes: cdLikes + 4000,
            retweets: Math.floor(cdLikes / 3.8),
            replies: Math.floor(cdLikes / 10),
            views: cdLikes * 35,
            isVerified: true,
            media: [albumCover, APPLE_MUSIC_TWEET_LOGO].filter(Boolean) as string[],
            memberId: albumMember?.id
          });
        } else {
          updatedTweets.unshift({
            id: `cd-am-album-debut-${cleanTitle.replace(/\s+/g, '-')}-${totalDaysElapsed}`,
            authorHandle: 'chartdata',
            authorName: 'chart data',
            authorAvatar: CHART_DATA_AVATAR,
            content: `${albumArtistName}’s “${cleanTitle}” debuts at #${amAlbumRank} on the Apple Music Top Albums chart.`,
            timestamp: 'Just now',
            likes: cdLikes,
            retweets: Math.floor(cdLikes / 4.2),
            replies: Math.floor(cdLikes / 12),
            views: cdLikes * 30,
            isVerified: true,
            media: [albumCover, APPLE_MUSIC_TWEET_LOGO].filter(Boolean) as string[],
            memberId: albumMember?.id
          });
        }

        // 3b. Highest Debut Album of Career
        const prevHighestAlbumDebut = artist.highestAppleMusicAlbumDebutRank;
        const prevHighestAlbumTitle = artist.highestAppleMusicAlbumDebutTitle;
        if (!prevHighestAlbumDebut || amAlbumRank < prevHighestAlbumDebut) {
          artist.highestAppleMusicAlbumDebutRank = amAlbumRank;
          artist.highestAppleMusicAlbumDebutTitle = cleanTitle;
          if (prevHighestAlbumDebut && prevHighestAlbumDebut !== amAlbumRank) {
            updatedTweets.unshift({
              id: `cd-am-highest-album-debut-${cleanTitle.replace(/\s+/g, '-')}-${totalDaysElapsed}`,
              authorHandle: 'chartdata',
              authorName: 'chart data',
              authorAvatar: CHART_DATA_AVATAR,
              content: `“${cleanTitle}” marks ${albumArtistName}’s highest career debut on the Apple Music Top Albums chart (#{amAlbumRank}), surpassing “${prevHighestAlbumTitle}” (#${prevHighestAlbumDebut}).`,
              timestamp: 'Just now',
              likes: cdLikes + 5500,
              retweets: Math.floor(cdLikes / 3.4),
              replies: Math.floor(cdLikes / 8),
              views: cdLikes * 40,
              isVerified: true,
              media: [albumCover, APPLE_MUSIC_TWEET_LOGO].filter(Boolean) as string[],
              memberId: albumMember?.id
            });
          }
        }

        // 3c. Lowest Debut Album of Career
        if ((artist.appleMusicChartedAlbumsCount || 0) >= 2) {
          const prevLowestAlbumDebut = artist.lowestAppleMusicAlbumDebutRank;
          if (!prevLowestAlbumDebut || amAlbumRank > prevLowestAlbumDebut) {
            artist.lowestAppleMusicAlbumDebutRank = amAlbumRank;
            artist.lowestAppleMusicAlbumDebutTitle = cleanTitle;
            updatedTweets.unshift({
              id: `cd-am-lowest-album-debut-${cleanTitle.replace(/\s+/g, '-')}-${totalDaysElapsed}`,
              authorHandle: 'chartdata',
              authorName: 'chart data',
              authorAvatar: CHART_DATA_AVATAR,
              content: `“${cleanTitle}” debuts at #${amAlbumRank} on the Apple Music Top Albums chart, marking ${albumArtistName}’s lowest debut of their career on the chart.`,
              timestamp: 'Just now',
              likes: Math.floor(cdLikes * 0.75),
              retweets: Math.floor(cdLikes / 6),
              replies: Math.floor(cdLikes / 15),
              views: cdLikes * 22,
              isVerified: true,
              media: [albumCover, APPLE_MUSIC_TWEET_LOGO].filter(Boolean) as string[],
              memberId: albumMember?.id
            });
          }
        }
        artist.appleMusicChartedAlbumsCount = (artist.appleMusicChartedAlbumsCount || 0) + 1;

        // 3d. Simultaneous Albums Charting on Apple Music
        const simultaneousAlbumsCount = appleMusicAlbumsToday.filter(e => e.isPlayer).length;
        if (simultaneousAlbumsCount >= 2) {
          updatedTweets.unshift({
            id: `cd-am-simultaneous-albums-${cleanTitle.replace(/\s+/g, '-')}-${totalDaysElapsed}`,
            authorHandle: 'chartdata',
            authorName: 'chart data',
            authorAvatar: CHART_DATA_AVATAR,
            content: `${albumArtistName} currently has ${simultaneousAlbumsCount} albums charting simultaneously inside the Apple Music Top Albums chart.`,
            timestamp: 'Just now',
            likes: cdLikes + 4200,
            retweets: Math.floor(cdLikes / 3.6),
            replies: Math.floor(cdLikes / 9),
            views: cdLikes * 35,
            isVerified: true,
            media: [albumCover, APPLE_MUSIC_TWEET_LOGO].filter(Boolean) as string[],
            memberId: albumMember?.id
          });
        }
      }
    });

    // Global Apple Music Multi-Track Roundup Post (Screenshot 4)
    const playerAMEntries = (appleMusicSongsToday || []).filter(e => e.isPlayer).sort((a, b) => a.rank - b.rank);
    const amRoundupId = `am-global-chart-roundup-${totalDaysElapsed}`;
    if (playerAMEntries.length >= 2 && !updatedTweets.some(t => t.id === amRoundupId) && !(artist.tweets || []).some(t => t.id === amRoundupId)) {
      const amListLines = playerAMEntries.slice(0, 10).map(e => {
        let diffStr = '';
        if (e.lastRank) {
          const diff = e.lastRank - e.rank;
          if (diff > 0) diffStr = ` (+${diff})`;
          else if (diff < 0) diffStr = ` (${diff})`;
        }
        return `#${e.rank}. “${e.title}”${diffStr}`;
      });
      const amContent = `Global Apple Music 🌍\n\n${amListLines.join('\n')}`;
      const amLikes = Math.floor(artist.stats.followers / 22 + 16000);
      updatedTweets.unshift({
        id: amRoundupId,
        authorHandle: `${(artist.name || 'Artist').toLowerCase().replace(/[^a-z0-9]/g, '')}updates`,
        authorName: `${artist.name} Updates`,
        authorAvatar: artist.profilePic,
        content: amContent,
        timestamp: 'Just now',
        likes: amLikes,
        retweets: Math.floor(amLikes / 6),
        replies: Math.floor(amLikes / 20),
        views: amLikes * 26,
        isVerified: true,
        media: artist.profilePic,
        headerMedia: artist.headerPic || artist.profilePic
      });
    }

    // =========================================================================
    // iTUNES CHARTS DAILY TRACKING & @chartdata UPDATES (SONGS, ALBUMS, MIXTAPES, EPs)
    // =========================================================================
    const { tweets: dailyItunesChartTweets, nextChartRanks: updatedItunesChartRanks } = evaluateDailyItunesChartUpdates({
      nextArtist: {
        ...artist,
        currentYear: nextYear,
        currentMonth: nextMonth,
        currentDay: nextDay,
        songs: processedSongs
      },
      prevArtist: artist,
      totalDaysElapsed,
      getMemberIdForSong,
      getArtistLabelForSong
    });

    if (dailyItunesChartTweets.length > 0) {
      dailyItunesChartTweets.forEach((itTweet) => {
        if (!updatedTweets.some(t => t.id === itTweet.id) && !(artist.tweets || []).some(t => t.id === itTweet.id)) {
          updatedTweets.unshift(itTweet);
        }
      });
    }

    // Post-process firstDayProjectTracker to include pre-singles' streams and sales for albums
    Object.entries(firstDayProjectTracker).forEach(([title, data]) => {
      if (data.type === ReleaseType.ALBUM || data.type === ReleaseType.EP || data.type === ReleaseType.DELUXE) {
        const canonicalAlbumTitle = title.replace(' (Deluxe)', '').trim().toLowerCase();
        
        const preSingles = processedSongs.filter(s => 
          s.projectTitle && 
          s.projectTitle.replace(' (Deluxe)', '').trim().toLowerCase() === canonicalAlbumTitle &&
          s.status === 'Released' &&
          !data.songs.some(existingSong => existingSong.id === s.id)
        );
        
        preSingles.forEach(single => {
          const streamsToday = single.dailyStreamGains[single.dailyStreamGains.length - 1] || 0;
          const salesToday = single.dailySalesGains[single.dailySalesGains.length - 1] || 0;
          
          data.streams += streamsToday;
          data.sales += salesToday;
          data.count++;
          data.songs.push(single);
        });
      }
    });

    // Chart Data First Day Reports
    Object.entries(firstDayProjectTracker).forEach(([title, data]) => {
      const firstSong = data.songs[0];
      const songMemberId = firstSong ? (getMemberIdForSong(firstSong.title) || firstSong.memberId) : undefined;
      const songMember = (artist.groupMembers || []).find(m => m.id === songMemberId || m.name === firstSong?.artistName);
      const reportArtistName = songMember ? songMember.name : artist.name;
      const handle = reportArtistName.replace(/\s+/g, '').toLowerCase();
      const reportHeaderMedia = songMember ? (songMember.avatar || artist.profilePic) : artist.profilePic;
      const displayTitle = data.type === ReleaseType.SINGLE ? `“${data.songs[0].title}”` : `“${title}”`;
      const cdLikes = Math.floor(data.streams / 5000 + 1000);
      updatedTweets.push({
        id: `cd-first-day-report-${title}-${totalDaysElapsed}`,
        authorHandle: 'chartdata',
        authorName: 'chart data',
        authorAvatar: CHART_DATA_AVATAR,
        content: `${reportArtistName}'s ${displayTitle} earned ${(data.streams || 0).toLocaleString()} streams in its first full day of release on Spotify (@${handle}).`,
        timestamp: 'Just now',
        likes: cdLikes,
        retweets: Math.floor(cdLikes / 8),
        replies: Math.floor(cdLikes / 30),
        views: cdLikes * 20,
        isVerified: true,
        media: data.cover,
        headerMedia: reportHeaderMedia,
        memberId: songMember?.id
      });
    });

    // SPOTIFY SNAPSHOT PRE-SAVE TWEETS (@SnapshotSpotify)
    Object.keys(projectsDailyPreSaves).forEach(projectTitle => {
       const projectSongs = processedSongs.filter(s => (s.projectTitle === projectTitle || s.title === projectTitle) && s.status === 'Scheduled');
       if (projectSongs.length > 0) {
         const representative = projectSongs[0];
         const isSinglePreSave = projectSongs.length === 1 && (representative.wasSingle || representative.releaseType === ReleaseType.SINGLE || !representative.projectTitle || representative.projectTitle === representative.title);
         const repMemberId = representative ? (getMemberIdForSong(representative.title) || representative.memberId) : undefined;
         const repMember = (artist.groupMembers || []).find(m => m.id === repMemberId || m.name === representative?.artistName);
         const repArtistName = repMember ? repMember.name : artist.name;
         const repHeaderMedia = repMember ? (repMember.avatar || artist.profilePic) : artist.profilePic;
         const daily = projectsDailyPreSaves[projectTitle];
         const total = representative.preSaves || 0;
         const updatedDailyPreSaves = representative.dailyPreSaveGains || [];
         const yesterdayDaily = updatedDailyPreSaves.length >= 2 ? updatedDailyPreSaves[updatedDailyPreSaves.length - 2] : 0;
         const pctChange = yesterdayDaily > 0 ? ((daily - yesterdayDaily) / yesterdayDaily * 100) : 0;
         
         const relDateStr = representative.releaseDate ? `${MONTHS[representative.releaseDate.month]} ${representative.releaseDate.day}, ${representative.releaseDate.year}` : '';
         const displayPreSaveTitle = isSinglePreSave ? representative.title : projectTitle;

         updatedTweets.push({
           id: `snapshot-presave-${projectTitle}-${totalDaysElapsed}`,
           authorHandle: 'SnapshotSpotify',
           authorName: 'Fan SpotifySnapshot',
           authorAvatar: SPOTIFY_SNAPSHOT_AVATAR,
           content: `"${displayPreSaveTitle}" by ${repArtistName} has earned ${total.toLocaleString()} presaves on Spotify so far!`,
           timestamp: 'Just now',
           likes: Math.floor(artist.stats.followers / 50 + 5000),
           retweets: Math.floor(artist.stats.followers / 200 + 1000),
           replies: 200,
           views: artist.stats.followers * 3,
           isVerified: true,
           headerMedia: repHeaderMedia,
           memberId: repMember?.id,
           snapshotData: {
             type: isSinglePreSave ? 'song' : 'album',
             isPreSave: true,
             title: displayPreSaveTitle,
             artistName: repArtistName,
             dateStr: relDateStr,
             coverArt: representative.coverArt || '',
             totalPreSaves: total,
             dailyPreSaves: daily,
             preSaveChange: pctChange,
             preSaveRank: total > 200000 ? '#1 MOST PRESAVED' : (total > 100000 ? '#3 MOST PRESAVED' : (total > 50000 ? 'Top 10 MOST PRESAVED' : 'Active'))
           }
         });
       }
    });

    // SPOTIFY SNAPSHOT TWEETS
    
    // 1. Best Day Ever
    processedSongs.forEach(song => {
      if (song.status === 'Released' && song.dailyStreamGains.length > 1) {
        const todayStreams = song.dailyStreamGains[song.dailyStreamGains.length - 1];
        const yesterdayStreams = song.dailyStreamGains[song.dailyStreamGains.length - 2];
        const previousPeak = Math.max(...song.dailyStreamGains.slice(0, -1));
        
        if (todayStreams > previousPeak && todayStreams > 0) {
          const percentChange = yesterdayStreams > 0 ? ((todayStreams - yesterdayStreams) / yesterdayStreams * 100).toFixed(2) : '100.00';
          const sign = parseFloat(percentChange) >= 0 ? '+' : '';
          
          updatedTweets.push({
            id: `snapshot-bestday-${song.id}-${totalDaysElapsed}`,
            authorHandle: 'SnapshotSpotify',
            authorName: 'Fan SpotifySnapshot',
            authorAvatar: SPOTIFY_SNAPSHOT_AVATAR,
            content: `🏆 "${song.title}" by ${getArtistLabelForSong(song.title)} has earned its BEST DAY EVER on Spotify, up ${sign}${percentChange}% with ${(todayStreams || 0).toLocaleString()} streams.`,
            timestamp: 'Just now',
            likes: Math.floor(artist.stats.followers / 15 + 10000),
            retweets: Math.floor(artist.stats.followers / 80 + 2000),
            replies: 400,
            views: artist.stats.followers * 5,
            isVerified: true,
            media: song.originalCoverArt || song.coverArt,
            headerMedia: artist.profilePic
          });
        }
      }
    });

    // 2. Daily Single Post
    const releasedSingles = processedSongs.filter(s => s.status === 'Released' && s.wasSingle).sort((a, b) => {
      const dateA = a.releaseDate ? a.releaseDate.year * 10000 + a.releaseDate.month * 100 + a.releaseDate.day : 0;
      const dateB = b.releaseDate ? b.releaseDate.year * 10000 + b.releaseDate.month * 100 + b.releaseDate.day : 0;
      return dateB - dateA;
    });
    const mostRecentSingle = releasedSingles[0];

    if (mostRecentSingle && mostRecentSingle.dailyStreamGains.length >= 1) {
      const singleArtistLabel = getArtistLabelForSong(mostRecentSingle.title);
      let content = `"${mostRecentSingle.title}" by ${singleArtistLabel} on Spotify:\n\n`;
      const daysToShow = Math.min(6, mostRecentSingle.dailyStreamGains.length);
      const recentGains = mostRecentSingle.dailyStreamGains.slice(-daysToShow);
      
      for (let i = 0; i < daysToShow; i++) {
        const streams = recentGains[i];
        let percentStr = "";
        if (i === 0) {
           const idxInTotal = mostRecentSingle.dailyStreamGains.length - daysToShow + i;
           if (idxInTotal > 0) {
             const prev = mostRecentSingle.dailyStreamGains[idxInTotal - 1];
             const pct = prev > 0 ? ((streams - prev) / prev * 100).toFixed(2) : '100.00';
             const sign = parseFloat(pct) >= 0 ? '+' : '';
             percentStr = ` [${sign}${pct}%]`;
           }
        } else {
           const prev = recentGains[i - 1];
           const pct = prev > 0 ? ((streams - prev) / prev * 100).toFixed(2) : '100.00';
           const sign = parseFloat(pct) >= 0 ? '+' : '';
           percentStr = ` [${sign}${pct}%]`;
        }
        
        const daysAgo = daysToShow - 1 - i;
        let dDay = nextDay - daysAgo;
        let dMonth = nextMonth;
        let dYear = nextYear;
        while (dDay <= 0) {
          dMonth--;
          if (dMonth < 0) {
            dMonth = 11;
            dYear--;
          }
          dDay += 30;
        }
        const mm = String(dMonth + 1).padStart(2, '0');
        const dd = String(dDay).padStart(2, '0');
        
        content += `${mm}/${dd} — ${(streams || 0).toLocaleString()}${percentStr}\n`;
      }
      
      const todayStreams = mostRecentSingle.dailyStreamGains[mostRecentSingle.dailyStreamGains.length - 1] || 0;
      const yesterdayStreams = mostRecentSingle.dailyStreamGains.length > 1 ? mostRecentSingle.dailyStreamGains[mostRecentSingle.dailyStreamGains.length - 2] : 0;
      const pct = yesterdayStreams > 0 ? ((todayStreams - yesterdayStreams) / yesterdayStreams * 100) : 100;

      updatedTweets.push({
        id: `snapshot-single-${mostRecentSingle.id}-${totalDaysElapsed}`,
        authorHandle: 'SnapshotSpotify',
        authorName: 'Fan SpotifySnapshot',
        authorAvatar: SPOTIFY_SNAPSHOT_AVATAR,
        content: content.trim(),
        timestamp: 'Just now',
        likes: Math.floor(artist.stats.followers / 20 + 8000),
        retweets: Math.floor(artist.stats.followers / 100 + 1500),
        replies: 300,
        views: artist.stats.followers * 4,
        isVerified: true,
        headerMedia: artist.profilePic,
        snapshotData: {
          type: 'song',
          title: mostRecentSingle.title,
          artistName: singleArtistLabel,
          dateStr: `${MONTHS[nextMonth]} ${nextDay}, ${nextYear}`,
          coverArt: mostRecentSingle.originalCoverArt || mostRecentSingle.coverArt,
          dailyStreams: todayStreams,
          totalStreams: mostRecentSingle.streams,
          percentChange: pct
        }
      });
    }

    // 3. Daily Album & EP Posts (All released projects every day)
    const snapshotAlbumProjects = processedSongs.filter(s => {
      if (s.status !== 'Released' || !s.projectTitle) return false;
      const allProjectSongs = processedSongs.filter(other => other.projectTitle === s.projectTitle);
      const isProject = allProjectSongs.some(other => 
        other.releaseType === ReleaseType.ALBUM || 
        other.releaseType === ReleaseType.EP || 
        other.releaseType === ReleaseType.DELUXE || 
        other.releaseType === ReleaseType.LIVE_ALBUM || 
        other.releaseType === ReleaseType.COMPILATION || 
        other.releaseType === ReleaseType.COLLAB_ALBUM
      ) || (allProjectSongs.length >= 2 && s.projectTitle !== s.title);
      if (!isProject) return false;
      const projectReleasedSongs = processedSongs.filter(other => other.status === 'Released' && other.projectTitle === s.projectTitle);
      return projectReleasedSongs.length >= 2;
    }).reduce((acc, s) => {
      if (s.projectTitle && !acc.includes(s.projectTitle)) acc.push(s.projectTitle);
      return acc;
    }, [] as string[]);
    
    const sortedAlbums = snapshotAlbumProjects.sort((a, b) => {
      const songsA = processedSongs.filter(s => s.projectTitle === a);
      const songsB = processedSongs.filter(s => s.projectTitle === b);
      const dateA = songsA[0]?.releaseDate ? songsA[0].releaseDate.year * 10000 + songsA[0].releaseDate.month * 100 + songsA[0].releaseDate.day : 0;
      const dateB = songsB[0]?.releaseDate ? songsB[0].releaseDate.year * 10000 + songsB[0].releaseDate.month * 100 + songsB[0].releaseDate.day : 0;
      return dateB - dateA;
    });

    sortedAlbums.forEach((albumTitle) => {
      const canonicalAlbum = albumTitle.replace(' (Deluxe)', '').replace(' (Re-Up)', '').trim().toLowerCase();
      const albumSongs = processedSongs
        .filter(s => {
          if (s.status !== 'Released') return false;
          const sProj = (s.projectTitle || '').replace(' (Deluxe)', '').replace(' (Re-Up)', '').trim().toLowerCase();
          return sProj === canonicalAlbum;
        })
        .sort((a, b) => {
          if (a.trackNumber && b.trackNumber) return a.trackNumber - b.trackNumber;
          return 0;
        });
      
      if (albumSongs.length >= 2) {
        let totalToday = 0;
        let totalYesterday = 0;
        let biggestGainer: Song | null = null;
        let biggestGainerPct = -Infinity;
        let biggestGainerStreams = 0;
        
        albumSongs.forEach(s => {
          const today = s.dailyStreamGains[s.dailyStreamGains.length - 1] || 0;
          const yesterday = s.dailyStreamGains.length > 1 ? s.dailyStreamGains[s.dailyStreamGains.length - 2] : 0;
          totalToday += today;
          totalYesterday += yesterday;
          
          if (yesterday > 0) {
            const pct = (today - yesterday) / yesterday * 100;
            if (pct > biggestGainerPct) {
              biggestGainerPct = pct;
              biggestGainer = s;
              biggestGainerStreams = today;
            }
          } else if (today > 0 && biggestGainerPct === -Infinity) {
             biggestGainerPct = 100;
             biggestGainer = s;
             biggestGainerStreams = today;
          }
        });
        
        const albumPct = totalYesterday > 0 ? ((totalToday - totalYesterday) / totalYesterday * 100).toFixed(2) : '100.00';
        const albumSign = parseFloat(albumPct) >= 0 ? '+' : '';
        
        let content = `"${albumTitle}" by ${artist.name} received ${(totalToday || 0).toLocaleString()} streams on Spotify yesterday [${albumSign}${albumPct}%].\n\n`;
        
        if (biggestGainer) {
          const gainerPctStr = biggestGainerPct.toFixed(2);
          const gainerSign = biggestGainerPct >= 0 ? '+' : '';
          content += `—"${biggestGainer.title}" was the biggest gainer, up ${gainerSign}${gainerPctStr}% with ${(biggestGainerStreams || 0).toLocaleString()} streams!`;
        }
        
        const albumSongsData = albumSongs.map(s => {
          const sToday = s.dailyStreamGains[s.dailyStreamGains.length - 1] || 0;
          const sYesterday = s.dailyStreamGains.length > 1 ? s.dailyStreamGains[s.dailyStreamGains.length - 2] : 0;
          const sPct = sYesterday > 0 ? ((sToday - sYesterday) / sYesterday * 100) : 100;
          return {
            title: s.title,
            totalStreams: s.streams,
            dailyStreams: sToday,
            percentChange: sPct
          };
        });

        const albumCoverArt = albumSongs.find(s => s.releaseType !== ReleaseType.SINGLE && s.coverArt)?.coverArt 
          || albumSongs.find(s => s.coverArt)?.coverArt 
          || albumSongs[0]?.coverArt;

        updatedTweets.push({
          id: `snapshot-album-${albumTitle.replace(/\s+/g, '-')}-${totalDaysElapsed}`,
          authorHandle: 'SnapshotSpotify',
          authorName: 'Fan SpotifySnapshot',
          authorAvatar: SPOTIFY_SNAPSHOT_AVATAR,
          content: content.trim(),
          timestamp: 'Just now',
          likes: Math.floor(artist.stats.followers / 18 + 9000),
          retweets: Math.floor(artist.stats.followers / 90 + 1800),
          replies: 350,
          views: artist.stats.followers * 4.5,
          isVerified: true,
          headerMedia: artist.profilePic,
          snapshotData: {
            type: 'album',
            title: albumTitle,
            artistName: artist.name,
            dateStr: `${MONTHS[nextMonth]} ${nextDay}, ${nextYear}`,
            coverArt: albumCoverArt,
            albumSongs: albumSongsData,
            albumTotalStreams: albumSongs.reduce((sum, s) => sum + s.streams, 0),
            albumDailyStreams: totalToday,
            albumPercentChange: parseFloat(albumPct)
          }
        });
      }
    });

    const released = processedSongs.filter(s => s.status === 'Released');
    
    // HELPER: Calculates realistic unique monthly listeners accounting for real-life repeat streaming and 28-day rolling window
    const calcPlatformMonthlyListeners = (
      dailyGains: number[],
      platform: 'Spotify' | 'AppleMusic' | 'YouTubeMusic' | 'AmazonMusic' | 'SoundCloud'
    ): number => {
      // Real-life Spotify monthly listeners use a strict 28-day rolling window (4 full weeks/weekends)
      const windowDays = 28;
      const total28DayStreams = (dailyGains || []).slice(-windowDays).reduce((a, b) => a + b, 0);
      if (total28DayStreams <= 0 || released.length === 0) return 0;

      // Extract 28-day stream totals per released song on this platform
      const song28DayTotals = released.map(song => {
        let gains: number[] = [];
        if (platform === 'Spotify') gains = song.dailyStreamGains || [];
        else if (platform === 'AppleMusic') gains = song.dailyAppleMusicStreamGains || [];
        else if (platform === 'YouTubeMusic') gains = song.dailyYoutubeMusicStreamGains || [];
        else if (platform === 'AmazonMusic') gains = song.dailyAmazonMusicStreamGains || [];
        else if (platform === 'SoundCloud') gains = song.dailySoundCloudStreamGains || [];
        return gains.slice(-windowDays).reduce((a, b) => a + b, 0);
      }).filter(streams => streams > 0).sort((a, b) => b - a);

      if (song28DayTotals.length === 0) {
        const fallbackRepeat = 6.0 + Math.min(8.0, released.length * 0.8);
        return Math.floor(total28DayStreams / fallbackRepeat);
      }

      const activeCount = song28DayTotals.length;
      const topSong28Day = song28DayTotals[0];

      // Single track repeat rate in 28 days (real-world listeners stream a song 5.2 - 8.0 times in 28 days)
      let singleTrackRepeat = 5.8;
      if (platform === 'AppleMusic') singleTrackRepeat = 6.8;
      else if (platform === 'SoundCloud') singleTrackRepeat = 5.2;
      else if (platform === 'YouTubeMusic') singleTrackRepeat = 5.5;

      const topSongListeners = Math.floor(topSong28Day / singleTrackRepeat);

      // Multi-track catalog repeat factor:
      // In the real world, people stream a song/artist more than 1x.
      // When fans listen to an artist's album or catalog across 28 days, they stream multiple songs multiple times.
      // An album with 10-15 tracks naturally means listeners generate 12 - 20+ streams across the 28-day window.
      const catalogRepeatScaling = Math.min(12.0, Math.log2(Math.max(1, activeCount)) * 2.5);
      const loyaltyScaling = Math.min(4.5, ((artist.stats.followers || 0) / 10000000) * 3.0 + ((artist.stats.loyalty || 50) / 100) * 1.5);
      const totalStreamsPerListener = singleTrackRepeat + catalogRepeatScaling + loyaltyScaling;

      // Stream velocity based unique listener estimate
      const streamVelocityEstimate = Math.floor(total28DayStreams / totalStreamsPerListener);

      // Overlap & Reach Model across the artist's tracks:
      // In reality, listeners of secondary album tracks are overwhelmingly the same people who listen to the lead singles.
      // Incremental unique listener fraction diminishes rapidly for secondary tracks.
      let overlapModelListeners = topSongListeners;
      for (let i = 1; i < Math.min(song28DayTotals.length, 30); i++) {
        const sStreams = song28DayTotals[i];
        const sListeners = sStreams / singleTrackRepeat;
        // Realistic diminishing unique fraction for secondary tracks on an album / catalog
        const uniqueFraction = Math.max(0.015, 0.22 * Math.pow(0.70, i));
        overlapModelListeners += Math.floor(sListeners * uniqueFraction);
      }

      // Harmonize stream-velocity estimate and song-overlap model
      let result = Math.floor(0.60 * streamVelocityEstimate + 0.40 * overlapModelListeners);

      // Invariant: Artist monthly listeners is at least top song monthly listeners
      result = Math.max(result, topSongListeners);

      // Realistic global ecosystem caps (The Weeknd / Bruno Mars hold record at ~120M)
      const platformCap = platform === 'Spotify' ? 125000000 : 
                          platform === 'AppleMusic' ? 75000000 : 
                          platform === 'YouTubeMusic' ? 85000000 : 
                          platform === 'AmazonMusic' ? 50000000 : 35000000;
      return Math.min(result, platformCap);
    };

    const updatedArtistDailyGains = [...(artist.dailyStreamGains || []), dailyStreamsTotal];
    const artistMonthlyListeners = calcPlatformMonthlyListeners(updatedArtistDailyGains, 'Spotify');
    
    const updatedArtistAppleMusicDailyGains = [...(artist.dailyAppleMusicStreamGains || []), dailyAppleMusicStreamsTotal];
    const artistAppleMusicMonthlyListeners = calcPlatformMonthlyListeners(updatedArtistAppleMusicDailyGains, 'AppleMusic');
    
    const updatedArtistYoutubeMusicDailyGains = [...(artist.dailyYoutubeMusicStreamGains || []), dailyYoutubeMusicStreamsTotal];
    const artistYoutubeMusicMonthlyListeners = calcPlatformMonthlyListeners(updatedArtistYoutubeMusicDailyGains, 'YouTubeMusic');

    const updatedArtistAmazonMusicDailyGains = [...(artist.dailyAmazonMusicStreamGains || []), dailyAmazonMusicStreamsTotal];
    const artistAmazonMusicMonthlyListeners = calcPlatformMonthlyListeners(updatedArtistAmazonMusicDailyGains, 'AmazonMusic');

    const updatedArtistSoundCloudDailyGains = [...(artist.dailySoundCloudStreamGains || []), dailySoundCloudStreamsTotal];
    const artistSoundCloudMonthlyListeners = calcPlatformMonthlyListeners(updatedArtistSoundCloudDailyGains, 'SoundCloud');

    let newPeakListeners = artist.peakMonthlyListeners || 0;
    const prevMonthlyListeners = artist.stats?.monthlyListeners || artist.monthlyListeners || 0;
    const listenerGain24h = Math.max(0, artistMonthlyListeners - prevMonthlyListeners);
    
    // Calculate Spotify Daily Top Artists Global rank based on today's total daily streams
    const calcDailyTopArtistRank = (dailyStreams: number) => {
      if (dailyStreams >= 45000000) return 1;
      if (dailyStreams >= 35000000) return 2;
      if (dailyStreams >= 25000000) return 3;
      if (dailyStreams >= 18000000) return 5;
      if (dailyStreams >= 12000000) return 10;
      if (dailyStreams >= 8000000) return 20;
      if (dailyStreams >= 5000000) return 50;
      if (dailyStreams >= 2000000) return 100;
      if (dailyStreams >= 1000000) return 150;
      return 200;
    };
    const dailyArtistRankToday = calcDailyTopArtistRank(dailyStreamsTotal);
    const prevDailyArtistRank = artist.peakDailyArtistRank || 201;
    if (dailyArtistRankToday < prevDailyArtistRank && dailyStreamsTotal >= 1000000) {
      artist.peakDailyArtistRank = dailyArtistRankToday;
      const cdLikes = Math.floor(artist.stats.followers / 20 + 15000);
      updatedTweets.unshift({
        id: `cd-artist-daily-peak-${dailyArtistRankToday}-${totalDaysElapsed}`,
        authorHandle: 'chartdata',
        authorName: 'chart data',
        authorAvatar: CHART_DATA_AVATAR,
        content: `${artist.name} hits a new peak of #${dailyArtistRankToday} on the Spotify Daily Top Artists Global chart.`,
        timestamp: 'Just now',
        likes: cdLikes,
        retweets: Math.floor(cdLikes / 4),
        replies: Math.floor(cdLikes / 12),
        views: cdLikes * 28,
        isVerified: true,
        media: artist.profilePic,
        headerMedia: artist.headerPic || artist.profilePic
      });
    }

    // UK Daily Top Artists Peak
    const dailyUkStreams = Math.floor(dailyStreamsTotal * 0.12);
    const calcDailyUkTopArtistRank = (ukDailyStreams: number) => {
      if (ukDailyStreams >= 3500000) return 1;
      if (ukDailyStreams >= 2500000) return 2;
      if (ukDailyStreams >= 1800000) return 3;
      if (ukDailyStreams >= 1200000) return 5;
      if (ukDailyStreams >= 700000) return 10;
      if (ukDailyStreams >= 400000) return 20;
      if (ukDailyStreams >= 200000) return 50;
      if (ukDailyStreams >= 100000) return 100;
      return 200;
    };
    const dailyUkArtistRankToday = calcDailyUkTopArtistRank(dailyUkStreams);
    const prevDailyUkArtistRank = artist.peakDailyUkArtistRank || 201;
    if (dailyUkArtistRankToday < prevDailyUkArtistRank && dailyUkStreams >= 100000) {
      artist.peakDailyUkArtistRank = dailyUkArtistRankToday;
      const cdLikes = Math.floor(artist.stats.followers / 22 + 13000);
      updatedTweets.unshift({
        id: `cd-artist-uk-daily-peak-${dailyUkArtistRankToday}-${totalDaysElapsed}`,
        authorHandle: 'chartdata',
        authorName: 'chart data',
        authorAvatar: CHART_DATA_AVATAR,
        content: `${artist.name} is currently the #${dailyUkArtistRankToday} most-streamed artist in the UK on the Spotify Daily Top Artists UK chart.`,
        timestamp: 'Just now',
        likes: cdLikes,
        retweets: Math.floor(cdLikes / 4.5),
        replies: Math.floor(cdLikes / 14),
        views: cdLikes * 25,
        isVerified: true,
        media: artist.profilePic,
        headerMedia: artist.headerPic || artist.profilePic
      });
    }

    // Daily 24h Monthly Listener Gain Tweet (if significant increase)
    if (listenerGain24h >= 50000) {
      const cdLikes = Math.floor(listenerGain24h / 500 + 4000);
      updatedTweets.unshift({
        id: `cd-listeners-24h-gain-${totalDaysElapsed}`,
        authorHandle: 'chartdata',
        authorName: 'chart data',
        authorAvatar: CHART_DATA_AVATAR,
        content: `${artist.name} gained +${listenerGain24h.toLocaleString()} monthly listeners over the past 24 hours on Spotify.`,
        timestamp: 'Just now',
        likes: cdLikes,
        retweets: Math.floor(cdLikes / 5),
        replies: Math.floor(cdLikes / 15),
        views: cdLikes * 20,
        isVerified: true,
        media: artist.profilePic,
        headerMedia: artist.headerPic || artist.profilePic
      });
    }

    if (artistMonthlyListeners > newPeakListeners) {
      newPeakListeners = artistMonthlyListeners;
    }

    // Exact requested Monthly Listeners Milestones (100k, 250k, 500k, 750k, 1M, 1.5M, 1.75M, 2M, 2.5M, 3M, 4M, 5M, 6.5M, 8M, 10M, 12.5M, then every 5M)
    const listenerMilestoneThresholds: number[] = [
      100000,
      250000,
      500000,
      750000,
      1000000,
      1500000,
      1750000,
      2000000,
      2500000,
      3000000,
      4000000,
      5000000,
      6500000,
      8000000,
      10000000,
      12500000
    ];
    for (let m = 15000000; m <= 250000000; m += 5000000) {
      listenerMilestoneThresholds.push(m);
    }

    const formatListenerMilestoneLabel = (val: number): string => {
      if (val >= 1000000) {
        const inMillions = val / 1000000;
        return `${inMillions} MILLION`;
      }
      return `${(val / 1000).toLocaleString()}K`;
    };

    listenerMilestoneThresholds.forEach(t => {
      const mId = `monthly-listeners-milestone-${t}`;
      if (artistMonthlyListeners >= t && !milestones.includes(mId) && !newAchievedMilestones.includes(mId)) {
        newAchievedMilestones.push(mId);
        const label = formatListenerMilestoneLabel(t);
        const cdLikes = Math.floor(t / 25000 + 12000);

        updatedTweets.unshift({
          id: `cd-listeners-newpeak-${t}-${totalDaysElapsed}`,
          authorHandle: 'chartdata',
          authorName: 'chart data',
          authorAvatar: CHART_DATA_AVATAR,
          content: `🚨 NEW PEAK! ${artist.name} surpassed ${label} Spotify monthly listeners for the first time EVER.`,
          timestamp: 'Just now',
          likes: cdLikes,
          retweets: Math.floor(cdLikes / 4),
          replies: Math.floor(cdLikes / 12),
          views: cdLikes * 30,
          isVerified: true,
          media: artist.profilePic,
          headerMedia: artist.headerPic || artist.profilePic,
          postedDay: totalDaysElapsed
        });
      }
    });

    const albumProjects: Record<string, { streams: number, appleMusicStreams: number, amazonMusicStreams: number, youtubeMusicStreams: number, sales: number, cover: string | null, songs: Song[] }> = {};
    processedSongs.forEach(song => { if (song.status === 'Released' && (song.releaseType === ReleaseType.EP || song.releaseType === ReleaseType.ALBUM || song.releaseType === ReleaseType.DELUXE || song.releaseType === ReleaseType.RE_UP || song.releaseType === ReleaseType.MIXTAPE || song.releaseType === ReleaseType.LIVE_ALBUM || song.releaseType === ReleaseType.COMPILATION || song.releaseType === ReleaseType.COLLAB_ALBUM)) { const key = song.projectTitle?.replace(' (Deluxe)', '')?.replace(' (Re-Up)', '') || "Unknown"; if (!albumProjects[key]) albumProjects[key] = { streams: 0, appleMusicStreams: 0, amazonMusicStreams: 0, youtubeMusicStreams: 0, sales: 0, cover: song.coverArt, songs: [] }; albumProjects[key].streams += song.streams; albumProjects[key].appleMusicStreams += (song.appleMusicStreams || 0); albumProjects[key].amazonMusicStreams += (song.amazonMusicStreams || 0); albumProjects[key].youtubeMusicStreams += (song.youtubeMusicStreams || 0); albumProjects[key].sales += song.sales; albumProjects[key].songs.push(song); } });
    Object.entries(albumProjects).forEach(([title, data]) => { 
      const units = getRIAAAlbumUnits(data.songs); 
      const thresholds = [500000, 1000000, 2000000, 5000000, 10000000]; 
      thresholds.forEach(t => { 
        const mId = `riaa-album-${title}-${t}`; 
        if (units >= t && !milestones.includes(mId)) { 
          newAchievedMilestones.push(mId); 
          const label = t === 10000000 ? 'Diamond' : t >= 1000000 ? `${t/1000000}x Platinum` : 'Gold'; 
          const cdLikes = Math.floor(units / 500 + 1000); 
          updatedTweets.unshift({ id: `cd-riaa-album-${mId}`, authorHandle: 'chartdata', authorName: 'chart data', authorAvatar: CHART_DATA_AVATAR, content: `RIAA Certifications: ${getArtistLabelForAlbum(title)}, "${title}" (Album) ${label}.`, timestamp: 'Just now', likes: cdLikes, retweets: Math.floor(cdLikes / 8), replies: Math.floor(cdLikes / 30), views: cdLikes * 20, isVerified: true, media: data.cover, headerMedia: artist.profilePic }); 
        } 
      }); 

      // BPI (UK) Album Certifications: 60k Silver, 100k Gold, 300k Platinum
      const ukAlbumUnits = getBPIAlbumUnits(data.songs);
      const bpiAlbumThresholds = [60000, 100000, 300000, 600000, 900000];
      bpiAlbumThresholds.forEach(t => {
        const mId = `bpi-album-${title}-${t}`;
        if (ukAlbumUnits >= t && !milestones.includes(mId)) {
          newAchievedMilestones.push(mId);
          const label = t >= 600000 ? `${t/300000}x Platinum` : t >= 300000 ? 'Platinum' : t >= 100000 ? 'Gold' : 'Silver';
          const cdLikes = Math.floor(ukAlbumUnits / 800 + 600);
          updatedTweets.unshift({ id: `cd-bpi-album-${mId}`, authorHandle: 'chartdata', authorName: 'chart data', authorAvatar: CHART_DATA_AVATAR, content: `BRIT Certified: ${getArtistLabelForAlbum(title)}, "${title}" (Album) is now certified ${label} in the UK.`, timestamp: 'Just now', likes: cdLikes, retweets: Math.floor(cdLikes / 8), replies: Math.floor(cdLikes / 30), views: cdLikes * 20, isVerified: true, media: data.cover, headerMedia: artist.profilePic });
        }
      }); 
      
      const albumStreamThresholds = [500000000, 750000000, 1000000000, 2000000000, 3000000000, 4000000000, 5000000000, 6000000000, 7000000000, 8000000000, 9000000000, 10000000000];
      albumStreamThresholds.forEach(t => {
        const mId = `stream-album-${title}-${t}`;
        if (data.streams >= t && !milestones.includes(mId)) {
          newAchievedMilestones.push(mId);
          const label = t >= 1000000000 ? `${t/1000000000} billion` : `${t/1000000} million`;
          const cdLikes = Math.floor(t / 50000 + 500);
          updatedTweets.unshift({ id: `cd-stream-album-milestone-${mId}`, authorHandle: 'chartdata', authorName: 'chart data', authorAvatar: CHART_DATA_AVATAR, content: `${getArtistLabelForAlbum(title)}'s '${title}' has now surpassed ${label} streams on Spotify.`, timestamp: 'Just now', likes: cdLikes, retweets: Math.floor(cdLikes / 8), replies: Math.floor(cdLikes / 30), views: cdLikes * 20, isVerified: true, media: data.cover, headerMedia: artist.profilePic });
        }
      });
    });

    // 2. The "Clean Sweep" / Complete Chart Lockout
    const playerSpotifyRanks = processedSongs
      .filter(s => s.status === 'Released')
      .map(s => ({
        song: s,
        rank: getSpotifyRankActual(s.id, nextDay, nextMonth, nextYear, 'Global', processedSongs)
      }))
      .filter(x => x.rank !== null)
      .sort((a, b) => (a.rank as number) - (b.rank as number));

    if (playerSpotifyRanks.length >= 3 && playerSpotifyRanks[0].rank === 1 && playerSpotifyRanks[1].rank === 2 && playerSpotifyRanks[2].rank === 3) {
      let sweepCount = 3;
      if (playerSpotifyRanks.length >= 5 && playerSpotifyRanks[3].rank === 4 && playerSpotifyRanks[4].rank === 5) {
        sweepCount = 5;
      } else if (playerSpotifyRanks.length >= 4 && playerSpotifyRanks[3].rank === 4) {
        sweepCount = 4;
      }

      const sweepKey = `cd-clean-sweep-top${sweepCount}-${totalDaysElapsed}`;
      const alreadyTriggeredToday = updatedTweets.some(t => t.id.startsWith(`cd-clean-sweep`));
      if (!alreadyTriggeredToday) {
        let sweepLines = '';
        for (let i = 0; i < sweepCount; i++) {
          sweepLines += `#${i + 1}. "${playerSpotifyRanks[i].song.title}"\n`;
        }

        const sweepLikes = 35000 + sweepCount * 5000;
        const artistHandle = (artist.name || '').replace(/\s+/g, '');
        updatedTweets.unshift({
          id: sweepKey,
          authorHandle: 'chartdata',
          authorName: 'chart data',
          authorAvatar: CHART_DATA_AVATAR,
          content: `.@${artistHandle} becomes the first act in history to simultaneously occupy the entire Top ${sweepCount} on the Global Spotify Daily Chart:\n\n${sweepLines.trim()}`,
          timestamp: 'Just now',
          likes: sweepLikes,
          retweets: Math.floor(sweepLikes / 4),
          replies: Math.floor(sweepLikes / 10),
          views: sweepLikes * 30,
          isVerified: true,
          media: playerSpotifyRanks[0].song.originalCoverArt || playerSpotifyRanks[0].song.coverArt,
          headerMedia: artist.profilePic
        });
      }
    }

    // UK #1 and #2 Spots Simultaneously Check
    const playerUkSpotifyRanks = processedSongs
      .filter(s => s.status === 'Released')
      .map(s => ({
        song: s,
        rank: getSpotifyRankActual(s.id, nextDay, nextMonth, nextYear, 'UK', processedSongs)
      }))
      .filter(x => x.rank !== null)
      .sort((a, b) => (a.rank as number) - (b.rank as number));

    if (playerUkSpotifyRanks.length >= 2 && playerUkSpotifyRanks[0].rank === 1 && playerUkSpotifyRanks[1].rank === 2) {
      const ukNo1And2Key = `cd-uk-no1-no2-${totalDaysElapsed}`;
      const alreadyTriggeredToday = updatedTweets.some(t => t.id.startsWith(`cd-uk-no1-no2`));
      if (!alreadyTriggeredToday) {
        const genreName = artist.mainGenre || 'Pop';
        const cdLikes = Math.floor(artist.stats.followers / 16 + 26000);
        updatedTweets.unshift({
          id: ukNo1And2Key,
          authorHandle: 'chartdata',
          authorName: 'chart data',
          authorAvatar: CHART_DATA_AVATAR,
          content: `${artist.name} becomes the first ${genreName} artist this decade to hold the #1 and #2 spots simultaneously on UK Spotify Daily.`,
          timestamp: 'Just now',
          likes: cdLikes,
          retweets: Math.floor(cdLikes / 3.5),
          replies: Math.floor(cdLikes / 10),
          views: cdLikes * 32,
          isVerified: true,
          media: playerUkSpotifyRanks[0].song.originalCoverArt || playerUkSpotifyRanks[0].song.coverArt,
          headerMedia: (artist.headerPic && artist.headerPic !== artist.profilePic) ? artist.headerPic : DEFAULT_ARTIST_BANNER
        });
      }
    }

    processedSongs.forEach(song => {
      if (song.status !== 'Released') return;
      const songMemberId = getMemberIdForSong(song.title) || song.memberId;
      const songMember = (artist.groupMembers || []).find(m => m.id === songMemberId || m.name === song.artistName);
      const songArtistName = song.isPlayerFeature
        ? getArtistLabelForSong(song.title)
        : (songMember ? songMember.name : (song.artistName || artist.name));
      const songArtistHandle = (song.isPlayerFeature && song.primaryArtist)
        ? song.primaryArtist.replace(/\s+/g, '').toLowerCase()
        : ((songMember ? songMember.name : (song.artistName || artist.name)) || '').replace(/\s+/g, '');
      const songHeaderMedia = (songMember?.headerPic && songMember.headerPic !== songMember.avatar)
        ? songMember.headerPic
        : ((artist.headerPic && artist.headerPic !== artist.profilePic) ? artist.headerPic : DEFAULT_ARTIST_BANNER);
      const totalStreams = song.streams;
      const units = getRIAASingleUnits(song);
      const songCover = song.originalCoverArt || song.coverArt || getSongCoverArt(song);
      const artistHandle = (song.isPlayerFeature && song.primaryArtist) ? songArtistHandle : (songArtistName || '').replace(/\s+/g, '');
      const daysTaken = Math.max(1, (song.dailyStreamGains || []).length);

      // Spotify Stream Milestones Across All Versions & Fastest Song of Year
      const streamMilestoneThresholds = [1000000, 10000000, 50000000, 100000000, 250000000, 500000000, 1000000000];
      streamMilestoneThresholds.forEach(t => {
        const mId = `stream-${song.id}-${t}`;
        if (totalStreams >= t && !milestones.includes(mId)) {
          newAchievedMilestones.push(mId);
          let label = '';
          let xMillion = 0;
          if (t === 100000000) { label = '100 million'; xMillion = 100; }
          else if (t === 250000000) { label = '250 million'; xMillion = 250; }
          else if (t === 500000000) { label = '500 million'; xMillion = 500; }
          else if (t >= 1000000000) { label = `${t / 1000000000} billion`; xMillion = 1000; }
          else if (t >= 1000000) { label = `${t / 1000000} million`; xMillion = t / 1000000; }
          else { label = t.toLocaleString(); }

          const cdLikes = Math.floor(t / 40000 + 15000);
          const totalStreamsStr = totalStreams.toLocaleString();

          // 1. “{Song Title}” by {Artist} has officially crossed {Total Streams} total streams on Spotify across all versions.
          updatedTweets.unshift({
            id: `cd-stream-milestone-${mId}-${totalDaysElapsed}`,
            authorHandle: 'chartdata',
            authorName: 'chart data',
            authorAvatar: CHART_DATA_AVATAR,
            content: `“${song.title}” by ${songArtistName} has officially crossed ${label} total streams on Spotify across all versions.`,
            timestamp: 'Just now',
            likes: cdLikes,
            retweets: Math.floor(cdLikes / 5),
            replies: Math.floor(cdLikes / 15),
            views: cdLikes * 25,
            isVerified: true,
            media: songCover,
            headerMedia: songHeaderMedia,
            memberId: songMemberId
          });

          // 2. “{Song Title}” is the fastest song released in {Year} to surpass {X} million streams on Spotify ({X} days).
          if (xMillion >= 10) {
            const relYear = song.releaseDate?.year || nextYear;
            const surpassLabel = xMillion >= 1000 ? `${xMillion / 1000} billion` : `${xMillion} million`;
            updatedTweets.unshift({
              id: `cd-fastest-stream-${mId}-${totalDaysElapsed}`,
              authorHandle: 'chartdata',
              authorName: 'chart data',
              authorAvatar: CHART_DATA_AVATAR,
              content: `“${song.title}” is the fastest song released in ${relYear} to surpass ${surpassLabel} streams on Spotify (${daysTaken} days).`,
              timestamp: 'Just now',
              likes: cdLikes + 3000,
              retweets: Math.floor(cdLikes / 4),
              replies: Math.floor(cdLikes / 12),
              views: cdLikes * 30,
              isVerified: true,
              media: songCover,
              headerMedia: songHeaderMedia,
              memberId: songMemberId
            });
          }
        }
      });

      // UK Exclusively Stream Velocity Milestones (5M, 10M, 25M, 50M, 100M)
      const ukStreamTotal = Math.floor(totalStreams * 0.12);
      const ukMilestoneThresholds = [5000000, 10000000, 25000000, 50000000, 100000000];
      ukMilestoneThresholds.forEach(t => {
        const mId = `uk-stream-milestone-${song.id}-${t}`;
        if (ukStreamTotal >= t && !milestones.includes(mId)) {
          newAchievedMilestones.push(mId);
          const xMillion = t / 1000000;
          const relYear = song.releaseDate?.year || nextYear;
          const cdLikes = Math.floor(t / 20000 + 12000);
          updatedTweets.unshift({
            id: `cd-uk-fastest-stream-${mId}-${totalDaysElapsed}`,
            authorHandle: 'chartdata',
            authorName: 'chart data',
            authorAvatar: CHART_DATA_AVATAR,
            content: `“${song.title}” is the fastest song released in ${relYear} to surpass ${xMillion} MILLION streams exclusively from the UK on Spotify (${daysTaken} days).`,
            timestamp: 'Just now',
            likes: cdLikes,
            retweets: Math.floor(cdLikes / 4),
            replies: Math.floor(cdLikes / 12),
            views: cdLikes * 28,
            isVerified: true,
            media: songCover,
            headerMedia: songHeaderMedia,
            memberId: songMemberId
          });
        }
      });

      // RIAA Certifications
      const riaaMilestoneThresholds = [500000, 1000000, 2000000, 3000000, 5000000, 10000000];
      riaaMilestoneThresholds.forEach(t => {
        const mId = `riaa-${song.id}-${t}`;
        if (units >= t && !milestones.includes(mId)) {
          newAchievedMilestones.push(mId);
          const label = t === 10000000 ? 'Diamond' : t >= 1000000 ? `${t/1000000}x Platinum` : 'Gold';
          const cdLikes = Math.floor(t / 2000 + 500);
          updatedTweets.unshift({
            id: `cd-riaa-${mId}`,
            authorHandle: 'chartdata',
            authorName: 'chart data',
            authorAvatar: CHART_DATA_AVATAR,
            content: `RIAA Certifications: ${getArtistLabelForSong(song.title)}, ${song.title} ${label}.`,
            timestamp: 'Just now',
            likes: cdLikes,
            retweets: Math.floor(cdLikes / 8),
            replies: Math.floor(cdLikes / 30),
            views: cdLikes * 20,
            isVerified: true,
            media: songCover,
            headerMedia: songHeaderMedia,
            memberId: songMemberId
          });
        }
      });

      // BPI (UK) Single Certifications: 200k Silver, 400k Gold, 600k Platinum, 1.2M 2x Platinum
      const ukSingleUnits = getBPISingleUnits(song);
      const bpiSingleThresholds = [200000, 400000, 600000, 1200000, 1800000];
      bpiSingleThresholds.forEach(t => {
        const mId = `bpi-single-${song.id}-${t}`;
        if (ukSingleUnits >= t && !milestones.includes(mId)) {
          newAchievedMilestones.push(mId);
          const label = t >= 1200000 ? `${t/600000}x Platinum` : t >= 600000 ? 'Platinum' : t >= 400000 ? 'Gold' : 'Silver';
          const cdLikes = Math.floor(ukSingleUnits / 1200 + 400);
          updatedTweets.unshift({
            id: `cd-bpi-single-${mId}`,
            authorHandle: 'chartdata',
            authorName: 'chart data',
            authorAvatar: CHART_DATA_AVATAR,
            content: `BRIT Certified: ${getArtistLabelForSong(song.title)}, "${song.title}" is now certified ${label} in the UK.`,
            timestamp: 'Just now',
            likes: cdLikes,
            retweets: Math.floor(cdLikes / 8),
            replies: Math.floor(cdLikes / 30),
            views: cdLikes * 20,
            isVerified: true,
            media: songCover,
            headerMedia: songHeaderMedia,
            memberId: songMemberId
          });
        }
      });

      // Regional Markets & Multi-Country #1 Tracking
      const isCountryMarketSong = (song.genre as any) === Genre.COUNTRY || (song.genre as any) === 'Country';
      const regionalMarkets = [
        { name: 'USA', continent: 'North America', streamRatio: isCountryMarketSong ? 0.65 : 0.27 },
        { name: 'Canada', continent: 'North America', streamRatio: isCountryMarketSong ? 0.10 : 0.06 },
        { name: 'UK', continent: 'Europe', streamRatio: isCountryMarketSong ? 0.04 : 0.12 },
        { name: 'Australia', continent: 'Oceania', streamRatio: isCountryMarketSong ? 0.06 : 0.05 },
        { name: 'Germany', continent: 'Europe', streamRatio: isCountryMarketSong ? 0.03 : 0.08 },
        { name: 'Brazil', continent: 'South America', streamRatio: isCountryMarketSong ? 0.02 : 0.11 },
        { name: 'France', continent: 'Europe', streamRatio: isCountryMarketSong ? 0.02 : 0.06 },
        { name: 'Philippines', continent: 'Asia', streamRatio: isCountryMarketSong ? 0.02 : 0.06 },
        { name: 'Japan', continent: 'Asia', streamRatio: isCountryMarketSong ? 0.01 : 0.05 },
        { name: 'South Korea', continent: 'Asia', streamRatio: isCountryMarketSong ? 0.01 : 0.04 }
      ];

      const top10Countries: string[] = [];
      const no1Countries: string[] = [];
      const continentsSet = new Set<string>();

      regionalMarkets.forEach(m => {
        const rRank = getSpotifyRankActual(song.id, nextDay, nextMonth, nextYear, m.name, processedSongs);
        const countryStreams = Math.floor((song.dailyStreamGains[song.dailyStreamGains.length - 1] || 0) * m.streamRatio);
        
        if (rRank === 1) {
          no1Countries.push(m.name);
          const cMilestoneId = `spotify-no1-country-${song.id}-${m.name}`;
          if (!milestones.includes(cMilestoneId)) {
            newAchievedMilestones.push(cMilestoneId);
            const cdLikes = Math.floor(countryStreams / 500 + 12000);
            // 1. “{Song Title}” hits #1 on the Spotify Daily Top Songs chart in {Country} for the first time with {Streams} streams.
            updatedTweets.unshift({
              id: `cd-country-no1-${song.id}-${m.name}-${totalDaysElapsed}`,
              authorHandle: 'chartdata',
              authorName: 'chart data',
              authorAvatar: CHART_DATA_AVATAR,
              content: `“${song.title}” hits #1 on the Spotify Daily Top Songs chart in ${m.name} for the first time with ${countryStreams.toLocaleString()} streams.`,
              timestamp: 'Just now',
              likes: cdLikes,
              retweets: Math.floor(cdLikes / 4),
              replies: Math.floor(cdLikes / 12),
              views: cdLikes * 28,
              isVerified: true,
              media: songCover,
              headerMedia: songHeaderMedia,
              memberId: songMemberId
            });
          }
        }

        if (rRank !== null && rRank <= 10) {
          top10Countries.push(m.name);
          continentsSet.add(m.continent);
        }
      });

      // 2. “{Song Title}” by {Artist} is currently charting at #1 in {X} countries simultaneously on Spotify.
      if (no1Countries.length >= 2) {
        const no1SimultaneousKey = `cd-simultaneous-no1-${song.id}-${no1Countries.length}`;
        const alreadySimTriggered = (artist.tweets || []).some(t => t.id?.startsWith(no1SimultaneousKey)) || updatedTweets.some(t => t.id?.startsWith(no1SimultaneousKey));
        if (!alreadySimTriggered) {
          const cdLikes = Math.floor(artist.stats.followers / 18 + 22000);
          updatedTweets.unshift({
            id: `${no1SimultaneousKey}-${totalDaysElapsed}`,
            authorHandle: 'chartdata',
            authorName: 'chart data',
            authorAvatar: CHART_DATA_AVATAR,
            content: `“${song.title}” by ${songArtistName} is currently charting at #1 in ${no1Countries.length} countries simultaneously on Spotify.`,
            timestamp: 'Just now',
            likes: cdLikes,
            retweets: Math.floor(cdLikes / 3.5),
            replies: Math.floor(cdLikes / 10),
            views: cdLikes * 35,
            isVerified: true,
            media: songCover,
            headerMedia: songHeaderMedia,
            memberId: songMemberId
          });
        }
      }

      if (top10Countries.length >= 5) {
        const continentCount = Math.max(2, continentsSet.size);
        const tweetKey = `cd-global-heritage-${song.id}-${top10Countries.length >= 7 ? '7plus' : '5plus'}`;
        const alreadyTriggered = (artist.tweets || []).some(t => t.id?.startsWith(tweetKey)) || updatedTweets.some(t => t.id?.startsWith(tweetKey));

        if (!alreadyTriggered) {
          const cdLikes = Math.floor((song.dailyStreamGains[song.dailyStreamGains.length - 1] || 100000) / 12 + 15000);
          updatedTweets.unshift({
            id: `${tweetKey}-${totalDaysElapsed}`,
            authorHandle: 'chartdata',
            authorName: 'chart data',
            authorAvatar: CHART_DATA_AVATAR,
            content: `.@${artistHandle}'s "${song.title}" is now simultaneously charting inside the Top 10 of official Spotify Daily Charts in ${top10Countries.length} different countries across ${continentCount} continents.`,
            timestamp: 'Just now',
            likes: cdLikes,
            retweets: Math.floor(cdLikes / 4.5),
            replies: Math.floor(cdLikes / 12),
            views: cdLikes * 32,
            isVerified: true,
            media: songCover,
            headerMedia: songHeaderMedia,
            memberId: songMemberId
          });
        }
      }

      // 1. The Global Spotify #1 Longevity & Streak Record
      const gRank = getSpotifyRankActual(song.id, nextDay, nextMonth, nextYear, 'Global', processedSongs);
      if (gRank === 1) {
        song.spotifyGlobalStreak = (song.spotifyGlobalStreak || 0) + 1;
        const streak = song.spotifyGlobalStreak;
        const streakMilestones = [10, 25, 50, 100];
        streakMilestones.forEach(threshold => {
          const mId = `spotify-no1-streak-${song.id}-${threshold}`;
          if (streak >= threshold && !milestones.includes(mId)) {
            newAchievedMilestones.push(mId);
            const streakLikes = 25000 + threshold * 300;
            updatedTweets.unshift({
              id: `cd-streak-${mId}-${totalDaysElapsed}`,
              authorHandle: 'chartdata',
              authorName: 'chart data',
              authorAvatar: CHART_DATA_AVATAR,
              content: `.@${artistHandle}'s "${song.title}" has now spent ${threshold} consecutive days at #1 on the Global Spotify Daily Chart.\n\nIt extends its record as the longest-running #1 song by a debut act this decade.`,
              timestamp: 'Just now',
              likes: streakLikes,
              retweets: Math.floor(streakLikes / 4.5),
              replies: Math.floor(streakLikes / 12),
              views: streakLikes * 28,
              isVerified: true,
              media: songCover,
              headerMedia: songHeaderMedia,
              memberId: songMemberId
            });
          }
        });
      } else {
        song.spotifyGlobalStreak = 0;
      }

      // 5. The Deep-Cut / B-Side Viral Surge (TikTok Sleeper Breakout)
      if (song.releaseType !== ReleaseType.SINGLE && !song.wasSingle && song.projectTitle && song.dailyStreamGains && song.dailyStreamGains.length >= 14) {
        const todayStreams = song.dailyStreamGains[song.dailyStreamGains.length - 1] || 0;
        const yesterdayStreams = song.dailyStreamGains.length > 1 ? song.dailyStreamGains[song.dailyStreamGains.length - 2] : 0;
        const isSurging = yesterdayStreams > 0 && ((todayStreams - yesterdayStreams) / yesterdayStreams >= 0.35);

        if (gRank !== null && gRank <= 20 && isSurging && todayStreams >= 500000) {
          const tweetKey = `cd-bside-surge-${song.id}`;
          const alreadyTriggered = (artist.tweets || []).some(t => t.id?.startsWith(tweetKey)) || updatedTweets.some(t => t.id?.startsWith(tweetKey));

          if (!alreadyTriggered) {
            const streamsM = (todayStreams / 1000000).toFixed(2);
            const pctGain = Math.round(((todayStreams - yesterdayStreams) / yesterdayStreams) * 100);
            const surgeLikes = Math.floor(todayStreams / 20 + 12000);

            updatedTweets.unshift({
              id: `${tweetKey}-${totalDaysElapsed}`,
              authorHandle: 'chartdata',
              authorName: 'chart data',
              authorAvatar: CHART_DATA_AVATAR,
              content: `.@${artistHandle}'s "${song.title}" enters the Top 20 on Global Spotify for the first time with a new daily high of ${streamsM} million streams (+${pctGain}%).\n\nIt was originally released as an album track on '${song.projectTitle}'.`,
              timestamp: 'Just now',
              likes: surgeLikes,
              retweets: Math.floor(surgeLikes / 5),
              replies: Math.floor(surgeLikes / 12),
              views: surgeLikes * 26,
              isVerified: true,
              media: songCover,
              headerMedia: songHeaderMedia,
              memberId: songMemberId
            });
          }
        }
      }
    });

    // RADIO TWEETS (@USRadioUpdater, @chartdata, @MediabasePop, @PopBase)
    processedSongs.forEach(song => {
      if (song.status !== 'Released' || (song.radioSpins || 0) <= 0) return;

      const songMemberId = getMemberIdForSong(song.title) || song.memberId;
      const songMember = (artist.groupMembers || []).find(m => m.id === songMemberId || m.name === song.artistName);
      const songArtistName = songMember ? songMember.name : (song.artistName || artist.name);
      const songHeaderMedia = (songMember?.headerPic && songMember.headerPic !== songMember.avatar)
        ? songMember.headerPic
        : ((artist.headerPic && artist.headerPic !== artist.profilePic) ? artist.headerPic : DEFAULT_ARTIST_BANNER);
      const gains = songRadioGains[song.id] || { spins: 0, audience: 0 };
      const songCover = song.originalCoverArt || song.coverArt || getSongCoverArt(song);
      const songArtistHandle = (songArtistName || '').replace(/\s+/g, '');

      const getOrdinal = (n: number) => {
        const s = ['th', 'st', 'nd', 'rd'];
        const v = n % 100;
        return n + (s[(v - 20) % 10] || s[v] || s[0]);
      };

      // 1. Sent to Radio: Immediate Airplay & Impact Dates Tweet (@USRadioUpdater)
      const impactMilestoneId = `usradio-impact-${song.id}`;
      if (!milestones.includes(impactMilestoneId)) {
        newAchievedMilestones.push(impactMilestoneId);
        let d1 = nextDay + 3;
        let d2 = nextDay + 4;
        let m1 = MONTHS[nextMonth];
        let m2 = MONTHS[nextMonth];
        if (d1 > 30) { d1 -= 30; m1 = MONTHS[(nextMonth + 1) % 12]; }
        if (d2 > 30) { d2 -= 30; m2 = MONTHS[(nextMonth + 1) % 12]; }

        const genreFormat = song.genre === Genre.RAP || song.genre === Genre.RB ? 'Urban & Rhythmic' :
          (song.genre === Genre.COUNTRY ? 'Country' :
          (song.genre === Genre.ROCK || song.genre === Genre.ALTERNATIVE ? 'Alternative & Rock' : 'Pop & Hot AC'));
        const formatFirst = genreFormat.includes('&') ? genreFormat.split(' & ')[1] : genreFormat;
        const formatSecond = genreFormat.includes('&') ? genreFormat.split(' & ')[0] : genreFormat;

        updatedTweets.unshift({
          id: `usradio-impact-${song.id}-${totalDaysElapsed}`,
          authorHandle: 'USRadioUpdater',
          authorName: 'U.S. Radio Updater',
          authorAvatar: US_RADIO_UPDATER_AVATAR,
          content: `.@${songArtistHandle}’s “${song.title}” is going for immediate airplay at US ${genreFormat} Radio.\n\nIt will officially impact ${formatFirst} on ${m1} ${getOrdinal(d1)} & ${formatSecond} on ${m2} ${getOrdinal(d2)}.`,
          timestamp: 'Just now',
          likes: Math.floor(artist.stats.followers / 25 + 1200),
          retweets: Math.floor(artist.stats.followers / 120 + 240),
          replies: Math.floor(artist.stats.followers / 400 + 45),
          views: Math.floor(artist.stats.followers * 2.5 + 25000),
          isVerified: true,
          media: songCover,
          headerMedia: artist.profilePic || songHeaderMedia,
          memberId: songMemberId
        });
      }

      // 2. GREATEST GAINER (@USRadioUpdater)
      // True verification: song has significant spin gain today (>= 250 spins) and is top gainer today
      const maxPlayerSpinGain = Math.max(...processedSongs.map(s => songRadioGains[s.id]?.spins || 0));
      if (gains.spins >= 250 && gains.spins === maxPlayerSpinGain) {
        const ggTweetId = `usradio-greatest-gainer-${song.id}-${totalDaysElapsed}`;
        if (!updatedTweets.some(t => t.id === ggTweetId)) {
          const gainAudM = ((gains.spins * 15000) / 1000000).toFixed(2);
          updatedTweets.unshift({
            id: ggTweetId,
            authorHandle: 'USRadioUpdater',
            authorName: 'U.S. Radio Updater',
            authorAvatar: US_RADIO_UPDATER_AVATAR,
            content: `🚀 GREATEST GAINER:\n"${song.title}" by ${songArtistName} was the #1 greatest gainer on US Pop radio today (+${gains.spins.toLocaleString()} spins / +${gainAudM}M audience).`,
            timestamp: 'Just now',
            likes: Math.floor(artist.stats.followers / 18 + 2500),
            retweets: Math.floor(artist.stats.followers / 90 + 500),
            replies: Math.floor(artist.stats.followers / 300 + 80),
            views: Math.floor(artist.stats.followers * 3 + 45000),
            isVerified: true,
            media: songCover,
            headerMedia: artist.profilePic || songHeaderMedia,
            memberId: songMemberId
          });
        }
      }

      // 3. MULTI-FORMAT Alert (@USRadioUpdater)
      // True verification: song has active airplay with >= 1,200 spins and daily gain
      if (song.radioSpins >= 1200 && gains.spins > 0 && totalDaysElapsed % 4 === 0) {
        const mfTweetId = `usradio-multiformat-${song.id}-${totalDaysElapsed}`;
        if (!updatedTweets.some(t => t.id === mfTweetId)) {
          const totalAudienceM = ((song.radioSpins * 15000) / 1000000).toFixed(3);
          const gainAudienceM = ((gains.spins * 15000) / 1000000).toFixed(3);

          const popShare = 0.58;
          const hacShare = 0.26;
          const rhyShare = 0.16;

          const popGain = Math.max(1, Math.round(gains.spins * popShare));
          const hacGain = Math.max(1, Math.round(gains.spins * hacShare));
          const rhyGain = Math.max(1, Math.round(gains.spins * rhyShare));

          const popSpins = Math.round(song.radioSpins * popShare);
          const hacSpins = Math.round(song.radioSpins * hacShare);
          const rhySpins = Math.round(song.radioSpins * rhyShare);

          const getRank = (spins: number, t1: number, t5: number, t10: number, t20: number, t30: number) => {
            if (spins >= t1) return 1;
            if (spins >= t5) return Math.floor(2 + (t1 - spins) / ((t1 - t5) / 4));
            if (spins >= t10) return Math.floor(6 + (t5 - spins) / ((t5 - t10) / 5));
            if (spins >= t20) return Math.floor(11 + (t10 - spins) / ((t10 - t20) / 10));
            if (spins >= t30) return Math.floor(21 + (t20 - spins) / ((t20 - t30) / 10));
            return Math.min(40, Math.floor(31 + (t30 - spins) / 100));
          };

          const popRank = getRank(popSpins, 9500, 7000, 5000, 2500, 1000);
          const hacRank = getRank(hacSpins, 5000, 3500, 2200, 1100, 500);
          const rhyRank = getRank(rhySpins, 3500, 2500, 1500, 800, 300);

          updatedTweets.unshift({
            id: mfTweetId,
            authorHandle: 'USRadioUpdater',
            authorName: 'U.S. Radio Updater',
            authorAvatar: US_RADIO_UPDATER_AVATAR,
            content: `MULTI-FORMAT:\n"${song.title}" by ${songArtistName}\n• Pop: #${popRank} (+${popGain.toLocaleString()} spins)\n• Hot AC: #${hacRank} (+${hacGain.toLocaleString()} spins)\n• Rhythmic: #${rhyRank} (+${rhyGain.toLocaleString()} spins)\nTotal Audience: ${totalAudienceM}M (+${gainAudienceM}M)`,
            timestamp: 'Just now',
            likes: Math.floor(artist.stats.followers / 20 + 3200),
            retweets: Math.floor(artist.stats.followers / 100 + 450),
            replies: Math.floor(artist.stats.followers / 350 + 90),
            views: Math.floor(artist.stats.followers * 3 + 55000),
            isVerified: true,
            media: songCover,
            headerMedia: artist.profilePic || songHeaderMedia,
            memberId: songMemberId
          });
        }
      }

      // 4. THE BATTLE FOR #1 (US Pop Radio) (@USRadioUpdater)
      // True verification: song has 11,000-16,500 spins, approaching Sunday published chart
      if (song.radioSpins >= 11000 && song.radioSpins < 16500 && (totalDaysElapsed % 7 === 5 || totalDaysElapsed % 7 === 6)) {
        const battleId = `usradio-battle-no1-${song.id}-${Math.floor(totalDaysElapsed / 7)}`;
        if (!milestones.includes(battleId)) {
          newAchievedMilestones.push(battleId);
          const competitorList = [
            { artist: 'Sabrina Carpenter', song: 'Espresso' },
            { artist: 'Billie Eilish', song: 'BIRDS OF A FEATHER' },
            { artist: 'Chappell Roan', song: 'Good Luck, Babe!' },
            { artist: 'Post Malone', song: 'I Had Some Help' }
          ];
          const chosenComp = competitorList[Math.floor(Math.random() * competitorList.length)];
          const gap = Math.floor(150 + Math.random() * 350);
          const compSpins = song.radioSpins + gap;
          const compLoss = Math.floor(80 + Math.random() * 90);
          const playerGain = Math.max(180, gains.spins || 210);

          updatedTweets.unshift({
            id: battleId,
            authorHandle: 'USRadioUpdater',
            authorName: 'U.S. Radio Updater',
            authorAvatar: US_RADIO_UPDATER_AVATAR,
            content: `THE BATTLE FOR #1 (US Pop Radio):\n#1. ${chosenComp.artist} — "${chosenComp.song}" — ${compSpins.toLocaleString()} spins (-${compLoss})\n#2. ${songArtistName} — "${song.title}" — ${song.radioSpins.toLocaleString()} spins (+${playerGain})\nGap: ${gap.toLocaleString()} spins. Projected to take #1 on Sunday's final published update.`,
            timestamp: 'Just now',
            likes: Math.floor(artist.stats.followers / 12 + 6500),
            retweets: Math.floor(artist.stats.followers / 60 + 1200),
            replies: Math.floor(artist.stats.followers / 200 + 350),
            views: Math.floor(artist.stats.followers * 4 + 110000),
            isVerified: true,
            media: songCover,
            headerMedia: artist.profilePic || songHeaderMedia,
            memberId: songMemberId
          });
        }
      }

      // 5. OFFICIAL #1 ON PUBLISHED MEDIABASE POP CHART (@USRadioUpdater)
      // True verification: song crosses the 15,000 weekly spins #1 threshold
      const officialNo1Id = `usradio-official-no1-${song.id}`;
      if (song.radioSpins >= 15000 && !milestones.includes(officialNo1Id)) {
        newAchievedMilestones.push(officialNo1Id);
        updatedTweets.unshift({
          id: `usradio-official-no1-tweet-${song.id}-${totalDaysElapsed}`,
          authorHandle: 'USRadioUpdater',
          authorName: 'U.S. Radio Updater',
          authorAvatar: US_RADIO_UPDATER_AVATAR,
          content: `👑 OFFICIAL: "${song.title}" by ${songArtistName} is officially the #1 most played song in America this week on the published Mediabase Pop Chart with ${song.radioSpins.toLocaleString()} spins!`,
          timestamp: 'Just now',
          likes: Math.floor(artist.stats.followers / 10 + 15000),
          retweets: Math.floor(artist.stats.followers / 45 + 3200),
          replies: Math.floor(artist.stats.followers / 150 + 600),
          views: Math.floor(artist.stats.followers * 6 + 280000),
          isVerified: true,
          media: songCover,
          headerMedia: artist.profilePic || songHeaderMedia,
          memberId: songMemberId
        });
      }

      // Periodic Daily Radio Tweet from @USRadioUpdater
      if (gains.spins > 0 && totalDaysElapsed % 2 === 0) {
        const tweetId = `usradio-daily-${song.id}-${totalDaysElapsed}`;
        if (!updatedTweets.some(t => t.id === tweetId)) {
          const spinGain = gains.spins;
          const totalSpins = song.radioSpins;
          const totalAudienceM = ((totalSpins * 15000) / 1000000).toFixed(3);
          const gainAudienceM = ((spinGain * 15000) / 1000000).toFixed(3);

          updatedTweets.unshift({
            id: tweetId,
            authorHandle: 'USRadioUpdater',
            authorName: 'U.S. Radio Updater',
            authorAvatar: US_RADIO_UPDATER_AVATAR,
            content: `POP:\n"${song.title}" by ${songArtistName}\nSpins: ${totalSpins.toLocaleString()} (+${spinGain})\nAudience: ${totalAudienceM}M (+${gainAudienceM}M)`,
            timestamp: 'Just now',
            likes: Math.floor(totalSpins / 10 + 900),
            retweets: Math.floor(totalSpins / 70 + 120),
            replies: Math.floor(totalSpins / 250 + 25),
            views: Math.floor(totalSpins * 16 + 12000),
            isVerified: true,
            media: songCover,
            headerMedia: artist.profilePic || songHeaderMedia,
            memberId: songMemberId
          });
        }
      }

      // Radio Spin Milestones
      const radioMilestones = [1000, 5000, 10000, 25000];
      radioMilestones.forEach(threshold => {
        const mId = `radio-milestone-${song.id}-${threshold}`;
        if (song.radioSpins >= threshold && !milestones.includes(mId)) {
          newAchievedMilestones.push(mId);

          if (threshold === 1000) {
            updatedTweets.unshift({
              id: `usradio-${mId}`,
              authorHandle: 'USRadioUpdater',
              authorName: 'U.S. Radio Updater',
              authorAvatar: US_RADIO_UPDATER_AVATAR,
              content: `"${song.title}" by ${songArtistName} officially crosses 1,000 total weekly spins on US Pop radio.`,
              timestamp: 'Just now',
              likes: 3500,
              retweets: 480,
              replies: 120,
              views: 70000,
              isVerified: true,
              media: songCover,
              headerMedia: artist.profilePic || songHeaderMedia,
              memberId: songMemberId
            });
          } else if (threshold === 5000) {
            updatedTweets.unshift({
              id: `cd-${mId}`,
              authorHandle: 'chartdata',
              authorName: 'chart data',
              authorAvatar: CHART_DATA_AVATAR,
              content: `"${song.title}" by ${songArtistName} enters the Top 10 on US Pop Radio for the first time ever.`,
              timestamp: 'Just now',
              likes: 14200,
              retweets: 1900,
              replies: 450,
              views: 280000,
              isVerified: true,
              media: songCover,
              headerMedia: artist.profilePic || songHeaderMedia,
              memberId: songMemberId
            });
          } else if (threshold >= 10000) {
            updatedTweets.unshift({
              id: `popbase-${mId}`,
              authorHandle: 'PopBase',
              authorName: 'Pop Base',
              authorAvatar: POP_BASE_AVATAR,
              content: `${songArtistName}’s "${song.title}" reaches a new career high of ${song.radioSpins.toLocaleString()} weekly spins across US radio formats!`,
              timestamp: 'Just now',
              likes: 22000,
              retweets: 3100,
              replies: 620,
              views: 450000,
              isVerified: true,
              media: songCover,
              headerMedia: artist.profilePic || songHeaderMedia,
              memberId: songMemberId
            });
          }
        }
      });

      // 6. The Radio Crossover & Multi-Format #1 Crown
      if (song.radioSpins >= 15000 && !milestones.includes(`radio-no1-${song.id}`)) {
        newAchievedMilestones.push(`radio-no1-${song.id}`);
        const audienceM = ((song.radioSpins * 15000) / 1000000).toFixed(1);
        const cdLikes = 28000 + Math.floor(song.radioSpins * 0.5);
        updatedTweets.unshift({
          id: `cd-radio-no1-${song.id}-${totalDaysElapsed}`,
          authorHandle: 'chartdata',
          authorName: 'chart data',
          authorAvatar: CHART_DATA_AVATAR,
          content: `.@${songArtistHandle}'s "${song.title}" officially reaches #1 on US Pop Radio (Mediabase).\n\nIt reaches a new peak audience of ${audienceM} million listeners, marking their career #1 on the format.`,
          timestamp: 'Just now',
          likes: cdLikes,
          retweets: Math.floor(cdLikes / 5),
          replies: Math.floor(cdLikes / 15),
          views: cdLikes * 25,
          isVerified: true,
          media: songCover,
          headerMedia: artist.profilePic || songHeaderMedia,
          memberId: songMemberId
        });
      }
    });

    // Process Corporate Radio Deals Decrement
    const updatedCorporateRadioDeals = (artist.corporateRadioDeals || []).map(deal => ({
      ...deal,
      daysLeft: deal.daysLeft - 1
    })).filter(deal => deal.daysLeft > 0);

    // Tuesday "Most Added" Weekly Radio Report & Chart Data Tweet
    let updatedWeeklyMostAddedReport = artist.weeklyMostAddedReport;
    const isTuesday = (nextDay % 7 === 2) || (totalDaysElapsed % 7 === 2);
    if (isTuesday) {
      const competitorPool = [
        { title: 'Taste', artistName: 'Sabrina Carpenter', genre: 'Pop', baseAdds: Math.floor(45 + Math.random() * 25) },
        { title: 'Birds of a Feather', artistName: 'Billie Eilish', genre: 'Alternative', baseAdds: Math.floor(38 + Math.random() * 20) },
        { title: 'APT.', artistName: 'ROSÉ & Bruno Mars', genre: 'Pop', baseAdds: Math.floor(52 + Math.random() * 30) },
        { title: 'Good Luck, Babe!', artistName: 'Chappell Roan', genre: 'Pop', baseAdds: Math.floor(35 + Math.random() * 18) },
        { title: 'Timeless', artistName: 'The Weeknd & Playboi Carti', genre: 'R&B / Hip-Hop', baseAdds: Math.floor(40 + Math.random() * 22) },
        { title: 'The Emptiness Machine', artistName: 'Linkin Park', genre: 'Rock', baseAdds: Math.floor(28 + Math.random() * 15) }
      ];

      const reportItems: MostAddedReportItem[] = competitorPool.map(c => ({
        songTitle: c.title,
        artistName: c.artistName,
        format: 'All Formats',
        addsCount: c.baseAdds,
        isPlayer: false
      }));

      // Check player songs added across activeAirplay
      const playerSongsWithAirplay = currentSongs.filter(s => s.status === 'Released');
      playerSongsWithAirplay.forEach(ps => {
        const stationCount = updatedAirplay.filter(a => a.songId === ps.id).length;
        const activeCorp = (artist.corporateRadioDeals || []).find(d => d.songId === ps.id && d.daysLeft > 0);
        let playerAdds = stationCount > 0 ? Math.floor(stationCount * (0.4 + Math.random() * 0.4)) : 0;
        if (activeCorp) {
          playerAdds = Math.floor(playerAdds * 2.2 + 25);
        }
        if (playerAdds > 0) {
          reportItems.push({
            songTitle: ps.title,
            artistName: artist.name,
            format: 'All Formats',
            addsCount: playerAdds,
            coverArt: ps.originalCoverArt || ps.coverArt,
            isPlayer: true
          });
        }
      });

      reportItems.sort((a, b) => b.addsCount - a.addsCount);
      const topAdded = reportItems.slice(0, 10);
      const rankOne = topAdded[0];

      updatedWeeklyMostAddedReport = {
        weekDateStr: `${MONTHS[nextMonth]} ${nextDay}, ${nextYear}`,
        weekDay: totalDaysElapsed,
        topAddedSongs: topAdded
      };

      // Tweet from @chartdata if player's single is #1 Most Added
      if (rankOne && rankOne.isPlayer) {
        const cdLikes = Math.floor(rankOne.addsCount * 500 + 15000);
        const artistHandle = (artist.name || '').replace(/\s+/g, '');
        const playerSongObj = currentSongs.find(s => s.title === rankOne.songTitle);
        updatedTweets.unshift({
          id: `cd-most-added-no1-${playerSongObj?.id || 'song'}-${totalDaysElapsed}`,
          authorHandle: 'chartdata',
          authorName: 'chart data',
          authorAvatar: CHART_DATA_AVATAR,
          content: `.@${artistHandle}'s "${rankOne.songTitle}" was the #1 Most Added song on US Radio this week with ${rankOne.addsCount} adds across all formats (via Mediabase).`,
          timestamp: 'Just now',
          likes: cdLikes,
          retweets: Math.floor(cdLikes / 5),
          replies: Math.floor(cdLikes / 15),
          views: cdLikes * 28,
          isVerified: true,
          media: rankOne.coverArt || artist.profilePic,
          headerMedia: artist.headerPic || DEFAULT_ARTIST_BANNER
        });
      }
    }

    const isGroupSave = Boolean(artist.groupMembers && artist.groupMembers.length > 0);
    const getMemberForSongDaily = (s: Song) => {
      if (s.memberId) {
        const found = (artist.groupMembers || []).find(m => m.id === s.memberId);
        if (found) return found;
      }
      if (s.artistName && s.artistName.toLowerCase() !== artist.name.toLowerCase()) {
        const found = (artist.groupMembers || []).find(m => 
          m.name.toLowerCase() === s.artistName!.toLowerCase() ||
          (m.stageName && m.stageName.toLowerCase() === s.artistName!.toLowerCase())
        );
        if (found) return found;
      }
      return null;
    };

    const formatDailyCollageNum = (num: number) => {
      if (num >= 1000000000) return `${(num / 1000000000).toFixed(1).replace(/\.0$/, '')}B`;
      if (num >= 100000000) return `${Math.round(num / 1000000)}M`;
      if (num >= 1000000) return `${(num / 1000000).toFixed(1).replace(/\.0$/, '')}M`;
      if (num >= 1000) return `${Math.round(num / 1000)}K`;
      return num.toLocaleString();
    };

    // 1. Group daily chart (only group songs, strictly excluding solo releases)
    const groupReleased = isGroupSave 
      ? released.filter(s => !s.memberId && (!s.artistName || s.artistName.toLowerCase() === artist.name.toLowerCase()) && !getMemberForSongDaily(s))
      : released;

    if (groupReleased.length > 0) {
      const top5Group = [...groupReleased].sort((a, b) => (b.dailyStreamGains?.[b.dailyStreamGains.length - 1] || 0) - (a.dailyStreamGains?.[a.dailyStreamGains.length - 1] || 0)).slice(0, 5);
      const groupHeaderText = `DAILY CHART: ${artist.name}'s Top 5 Songs:`;
      let summaryContent = `${groupHeaderText}\n\n`;
      top5Group.forEach((song, i) => {
        const gain = song.dailyStreamGains?.[song.dailyStreamGains.length - 1] || 0;
        summaryContent += `${i + 1}. ${song.title} — ${(song.streams || 0).toLocaleString()} (+${(gain || 0).toLocaleString()})\n`;
      });
      const groupStreamsTotal = top5Group.reduce((acc, s) => acc + (s.dailyStreamGains?.[s.dailyStreamGains.length - 1] || 0), 0);
      const cdLikes = Math.floor((groupStreamsTotal || dailyStreamsTotal) / 5000 + 300);
      updatedTweets.unshift({
        id: `cd-daily-chart-${totalDaysElapsed}`,
        authorHandle: 'chartdata',
        authorName: 'chart data',
        authorAvatar: CHART_DATA_AVATAR,
        content: summaryContent,
        timestamp: 'Just now',
        likes: cdLikes,
        retweets: Math.floor(cdLikes / 8),
        replies: Math.floor(cdLikes / 30),
        views: cdLikes * 20,
        isVerified: true,
        media: artist.profilePic,
        headerMedia: artist.headerPic || artist.profilePic,
        postedDay: totalDaysElapsed,
        chartCollage: {
          headerText: groupHeaderText,
          items: top5Group.map(song => {
            const gain = song.dailyStreamGains?.[song.dailyStreamGains.length - 1] || 0;
            const amount = gain > 0 ? `+${formatDailyCollageNum(gain)}` : formatDailyCollageNum(song.streams || 0);
            return {
              title: song.title,
              streamsLabel: amount,
              coverArt: song.originalCoverArt || song.coverArt || artist.profilePic
            };
          })
        }
      });
    }

    // 2. Solo members daily charts (for each member with solo releases)
    if (isGroupSave && artist.groupMembers) {
      artist.groupMembers.forEach(member => {
        const memberSoloSongs = released.filter(s => {
          if (s.memberId === member.id) return true;
          if (s.artistName && (
            s.artistName.toLowerCase() === member.name.toLowerCase() ||
            (member.stageName && s.artistName.toLowerCase() === member.stageName.toLowerCase())
          )) return true;
          const m = getMemberForSongDaily(s);
          return m && m.id === member.id;
        });

        if (memberSoloSongs.length > 0) {
          const top5Solo = [...memberSoloSongs].sort((a, b) => (b.dailyStreamGains?.[b.dailyStreamGains.length - 1] || 0) - (a.dailyStreamGains?.[a.dailyStreamGains.length - 1] || 0)).slice(0, 5);
          const soloHeaderText = `DAILY CHART: ${member.name}'s Top 5 Songs:`;
          let memberSummary = `${soloHeaderText}\n\n`;
          top5Solo.forEach((song, i) => {
            const gain = song.dailyStreamGains?.[song.dailyStreamGains.length - 1] || 0;
            memberSummary += `${i + 1}. ${song.title} — ${(song.streams || 0).toLocaleString()} (+${(gain || 0).toLocaleString()})\n`;
          });
          const soloStreamsTotal = top5Solo.reduce((acc, s) => acc + (s.dailyStreamGains?.[s.dailyStreamGains.length - 1] || 0), 0);
          const memberLikes = Math.floor(soloStreamsTotal / 5000 + 300);
          const memberAvatar = member.avatar || artist.profilePic;

          updatedTweets.unshift({
            id: `cd-daily-chart-${member.id}-${totalDaysElapsed}`,
            authorHandle: 'chartdata',
            authorName: 'chart data',
            authorAvatar: CHART_DATA_AVATAR,
            content: memberSummary,
            timestamp: 'Just now',
            likes: memberLikes,
            retweets: Math.floor(memberLikes / 8),
            replies: Math.floor(memberLikes / 30),
            views: memberLikes * 20,
            isVerified: true,
            media: memberAvatar,
            headerMedia: artist.headerPic || artist.profilePic,
            memberId: member.id,
            postedDay: totalDaysElapsed,
            chartCollage: {
              headerText: soloHeaderText,
              items: top5Solo.map(song => {
                const gain = song.dailyStreamGains?.[song.dailyStreamGains.length - 1] || 0;
                const amount = gain > 0 ? `+${formatDailyCollageNum(gain)}` : formatDailyCollageNum(song.streams || 0);
                return {
                  title: song.title,
                  streamsLabel: amount,
                  coverArt: song.originalCoverArt || song.coverArt || memberAvatar
                };
              })
            }
          });
        }
      });
    }
    
    let newMoney = artist.stats.money;
    
    // Harder fans: Add daily churn (fans leaving)
    const fanChurnRate = 0.0018 + (Math.random() * 0.0004); // ~0.2% daily churn
    let fanChurn = artist.stats.followers >= 5000000 ? Math.floor(artist.stats.followers * fanChurnRate) : 0;
    
    // SUPERSTAR MECHANIC: Random massive loss for > 500M fans (approx 2% chance daily)
    if (artist.stats.followers > 500000000 && Math.random() < 0.02) {
      const massiveLoss = 10000000 + Math.floor(Math.random() * 5000000); // 10M - 15M fans lost
      fanChurn += massiveLoss;
    }
    
    let newFollowers = artist.stats.followers + totalRadioFollowers - fanChurn;
    if (newFollowers < 100) newFollowers = 100; // Floor at 100 fans
    
    let newYoutubeSubs = artist.stats.youtubeSubscribers;
    let newInstagramFollowers = artist.stats.instagramFollowers || 0;
    let newTwitterFollowers = artist.stats.twitterFollowers || 0;
    let newTiktokFollowers = artist.stats.tiktokFollowers || 0;
    
    // Snapchat logic
    let newSnapchatFollowers = artist.stats.snapchatFollowers || 0;
    let snapchatViewsToday = 0;
    let snapchatRevenueToday = 0;
    
    if (artist.snapchatStories && artist.snapchatStories.length > 0) {
      // Stories grow followers and generate revenue
      const activeStories = artist.snapchatStories.filter(s => totalDaysElapsed - s.dayPosted < 2);
      activeStories.forEach(story => {
        const views = Math.floor(newSnapchatFollowers * (0.3 + Math.random() * 0.4) + 100);
        snapchatViewsToday += views;
      });
      
      newSnapchatFollowers += Math.floor(snapchatViewsToday * 0.05 + 10);
      snapchatRevenueToday = Math.floor(snapchatViewsToday * 0.002); // $2 per 1000 views
    }
    
    let tourRevenueToday = 0;

    // Brand Deals Logic
    let updatedBrandDeals = [...(artist.brandDeals || [])];
    let newMorale = Math.min((artist.staffMorale || 100) + 2, 100);
    let newTrendingBrandGenre = artist.trendingBrandGenre;

    if (artist.analystTier === 'Senior' && totalDaysElapsed % 7 === 0) {
      const genres = ['Fashion', 'Tech', 'Beverage', 'Luxury', 'Gaming'];
      newTrendingBrandGenre = genres[Math.floor(Math.random() * genres.length)];
    }
    
    // Process active deals
    updatedBrandDeals = updatedBrandDeals.map(deal => {
      if (deal.status === 'Active') {
        return { ...deal, daysLeft: deal.daysLeft - 1 };
      }
      return deal;
    });

    // Complete expired deals
    let updatedBrandRelationships = { ...(artist.brandRelationships || {}) };
    updatedBrandDeals.forEach(deal => {
      if (deal.status === 'Active' && deal.daysLeft <= 0) {
        deal.status = 'Completed';
        
        // Update Brand Relationship
        const rel = updatedBrandRelationships[deal.brandName] || { brandName: deal.brandName, completedDeals: 0, level: 1, loyalty: 0 };
        rel.completedDeals += 1;
        
        if (rel.completedDeals >= 3 && rel.level < 3) {
          rel.level += 1;
          rel.completedDeals = 0;
          
          let promotionTitle = rel.level === 2 ? 'Ambassador' : 'Creative Director';
          
          updatedTweets.unshift({
            id: `brand-deal-promotion-${Date.now()}`,
            authorHandle: 'PopBase',
            authorName: 'Pop Base',
            authorAvatar: POP_BASE_AVATAR,
            content: `MAJOR NEWS: ${artist.name} has just been promoted to ${promotionTitle} for ${deal.brandName} after a series of successful campaigns! 👑✨`,
            timestamp: 'Just now',
            likes: Math.floor(artist.stats.followers * 0.04),
            retweets: Math.floor(artist.stats.followers * 0.01),
            replies: Math.floor(artist.stats.followers * 0.005),
            views: Math.floor(artist.stats.followers * 0.2),
            isVerified: true,
            media: 'https://png.pngtree.com/png-vector/20220730/ourmid/pngtree-flat-vector-icon-for-apps-and-websites-depicting-a-business-contract-agreement-through-a-handshake-vector-png-image_47197996.jpg',
            headerMedia: artist.profilePic
          });
        }
        updatedBrandRelationships[deal.brandName] = rel;
        
        updatedTweets.unshift({
          id: `brand-deal-completed-${Date.now()}`,
          authorHandle: 'PopBase',
          authorName: 'Pop Base',
          authorAvatar: POP_BASE_AVATAR,
          content: `${artist.name}'s highly successful partnership with ${deal.brandName} has officially concluded. 👏`,
          timestamp: 'Just now',
          likes: Math.floor(artist.stats.followers * 0.015),
          retweets: Math.floor(artist.stats.followers * 0.003),
          replies: Math.floor(artist.stats.followers * 0.001),
          views: Math.floor(artist.stats.followers * 0.08),
          isVerified: true,
          media: 'https://png.pngtree.com/png-vector/20220730/ourmid/pngtree-flat-vector-icon-for-apps-and-websites-depicting-a-business-contract-agreement-through-a-handshake-vector-png-image_47197996.jpg',
          headerMedia: artist.profilePic
        });
      }
    });

    // Generate new offers
    const agentTier = artist.agentTier || 'Novice';
    const agentType = artist.agentType || 'Standard';
    let freqMult = 1;
    let payMult = 1;
    if (agentTier === 'Professional') { freqMult = 1.5; payMult = 1.2; }
    if (agentTier === 'Elite') { freqMult = 2.5; payMult = 1.5; }

    // Agent Specializations
    if (agentType === 'Shark') { payMult *= 1.2; }
    if (agentType === 'Scout') { payMult *= 0.8; } // Bad at standard cash

    if (Math.random() < 0.03 * freqMult && updatedBrandDeals.filter(d => d.status === 'Offered').length < 3) {
      const followers = artist.stats.followers;
      let type: BrandDeal['type'] = 'Social Media Sponsor';
      let brandName = 'Energy Drink Co.';
      let description = 'Post a picture with our new energy drink flavor.';
      let upfrontPayout = Math.floor((Math.floor(followers * 0.0001) + 500) * payMult);
      let durationDays = 7;
      let perks = ['Increased brand visibility'];
      let imageUrl = 'https://png.pngtree.com/png-vector/20220730/ourmid/pngtree-flat-vector-icon-for-apps-and-websites-depicting-a-business-contract-agreement-through-a-handshake-vector-png-image_47197996.jpg';
      let postsRequired = 3;
      let payoutPerPost = Math.floor((Math.floor(followers * 0.0002) + 250) * payMult);
      let followerBoostPerPost = Math.floor(followers * 0.0001);
      let isCollab = false;
      let collabItemName = '';
      let collabPassiveIncome = 0;
      let parentCompany = 'PepsiCo';
      
      // Engagement Targets
      const engagementTarget = Math.floor(followers * (0.05 + Math.random() * 0.1));
      const performanceBonus = Math.floor(upfrontPayout * 0.5);

      const rand = Math.random();
      const isScout = agentType === 'Scout';
      
      if (followers > 5000000 && rand < (isScout ? 0.3 : 0.1)) {
        type = 'Virtual Concert';
        brandName = 'Fortnite';
        parentCompany = 'Epic Games';
        description = 'Perform a virtual concert in-game for millions of players.';
        upfrontPayout = Math.floor((Math.floor(followers * 0.0005) + 10000) * payMult);
        durationDays = 7;
        perks = ['Exclusive in-game cosmetic item'];
        imageUrl = 'https://png.pngtree.com/png-vector/20220730/ourmid/pngtree-flat-vector-icon-for-apps-and-websites-depicting-a-business-contract-agreement-through-a-handshake-vector-png-image_47197996.jpg';
        postsRequired = 1;
        payoutPerPost = Math.floor((Math.floor(followers * 0.001) + 20000) * payMult);
        followerBoostPerPost = Math.floor(followers * 0.002);
      } else if (followers > 2000000 && rand < (isScout ? 0.6 : 0.3)) {
        type = 'Luxury Ambassador';
        brandName = 'Gucci';
        parentCompany = 'LVMH Group';
        description = 'Become the new face of our upcoming seasonal campaign.';
        upfrontPayout = Math.floor((Math.floor(followers * 0.0003) + 5000) * payMult);
        durationDays = 30;
        perks = ['50% increase in merchandise prices for 30 days'];
        imageUrl = 'https://png.pngtree.com/png-vector/20220730/ourmid/pngtree-flat-vector-icon-for-apps-and-websites-depicting-a-business-contract-agreement-through-a-handshake-vector-png-image_47197996.jpg';
        postsRequired = 5;
        payoutPerPost = Math.floor((Math.floor(followers * 0.0005) + 5000) * payMult);
        followerBoostPerPost = Math.floor(followers * 0.0005);
      } else if (followers > 1000000 && rand < (isScout ? 0.8 : 0.5)) {
        type = 'Fashion Collab';
        brandName = 'Balenciaga';
        parentCompany = 'LVMH Group';
        description = 'Design a limited-edition capsule collection.';
        upfrontPayout = Math.floor((Math.floor(followers * 0.0004) + 8000) * payMult);
        durationDays = 21;
        perks = ['Unlocks exclusive merch item', 'Passive daily income during collab'];
        imageUrl = 'https://png.pngtree.com/png-vector/20220730/ourmid/pngtree-flat-vector-icon-for-apps-and-websites-depicting-a-business-contract-agreement-through-a-handshake-vector-png-image_47197996.jpg';
        postsRequired = 4;
        payoutPerPost = Math.floor((Math.floor(followers * 0.0006) + 6000) * payMult);
        followerBoostPerPost = Math.floor(followers * 0.001);
        isCollab = true;
        collabItemName = `${brandName} x ${artist.name} Hoodie`;
        collabPassiveIncome = Math.floor(followers * 0.0005 + 1000);
      } else if (followers > 500000 && rand < 0.7) {
        type = 'Commercial Campaign';
        brandName = 'Pepsi';
        parentCompany = 'PepsiCo';
        description = 'Star in our new summer TV commercial.';
        upfrontPayout = Math.floor((Math.floor(followers * 0.0002) + 2500) * payMult);
        durationDays = 14;
        perks = ['National television exposure'];
        imageUrl = 'https://png.pngtree.com/png-vector/20220730/ourmid/pngtree-flat-vector-icon-for-apps-and-websites-depicting-a-business-contract-agreement-through-a-handshake-vector-png-image_47197996.jpg';
        postsRequired = 3;
        payoutPerPost = Math.floor((Math.floor(followers * 0.0003) + 3000) * payMult);
        followerBoostPerPost = Math.floor(followers * 0.0003);
      }

      updatedBrandDeals.push({
        id: `deal-${Date.now()}`,
        brandName,
        parentCompany,
        type,
        description,
        upfrontPayout,
        durationDays,
        daysLeft: durationDays,
        status: 'Offered',
        perks,
        imageUrl,
        postsRequired,
        postsCompleted: 0,
        payoutPerPost,
        followerBoostPerPost,
        isCollab,
        collabItemName,
        collabPassiveIncome,
        engagementTarget,
        performanceBonus,
        originalTerms: {
          upfrontPayout,
          payoutPerPost,
          postsRequired
        }
      });

      updatedTweets.unshift({
        id: `brand-deal-offer-${Date.now()}`,
        authorHandle: 'PopBase',
        authorName: 'Pop Base',
        authorAvatar: POP_BASE_AVATAR,
        content: `Rumor has it that ${brandName} has reached out to ${artist.name} for a massive new partnership! 👀`,
        timestamp: 'Just now',
        likes: Math.floor(artist.stats.followers * 0.02),
        retweets: Math.floor(artist.stats.followers * 0.005),
        replies: Math.floor(artist.stats.followers * 0.002),
        views: Math.floor(artist.stats.followers * 0.1),
        isVerified: true,
        media: 'https://png.pngtree.com/png-vector/20220730/ourmid/pngtree-flat-vector-icon-for-apps-and-websites-depicting-a-business-contract-agreement-through-a-handshake-vector-png-image_47197996.jpg',
        headerMedia: artist.profilePic
      });
    }

    // Passive income from brand ambassador levels and collab items
    let brandPassiveIncome = 0;
    Object.values(artist.brandRelationships || {}).forEach(rel => {
      if (rel.passiveIncome) brandPassiveIncome += rel.passiveIncome;
    });
    
    // Collab items passive income
    updatedBrandDeals.forEach(deal => {
      if (deal.status === 'Active' && deal.isCollab && deal.collabPassiveIncome) {
        brandPassiveIncome += deal.collabPassiveIncome;
      }
    });
    
    const royaltyRate = artist.contract?.royaltyRate ?? 1.0;
    const isMasterFullyOwned = (artist.contract?.masterOwnership && artist.contract.masterOwnership >= 100) || (!artist.contract || artist.contract.labelName === 'Independent');

    let totalOwnedStreamingRev = 0;
    let totalUnownedStreamingRev = 0;

    processedSongs.forEach(song => {
      // If catalog master rights were sold to Private Equity, PE receives 100% of future streams
      if (song.soldToPrivateEquity) {
        return;
      }

      const spGain = song.dailyStreamGains?.[song.dailyStreamGains.length - 1] || 0;
      const apGain = song.dailyAppleMusicStreamGains?.[song.dailyAppleMusicStreamGains.length - 1] || 0;
      const amGain = song.dailyAmazonMusicStreamGains?.[song.dailyAmazonMusicStreamGains.length - 1] || 0;
      const ytGain = song.dailyYoutubeMusicStreamGains?.[song.dailyYoutubeMusicStreamGains.length - 1] || 0;
      const scGain = song.dailySoundCloudStreamGains?.[song.dailySoundCloudStreamGains.length - 1] || 0;

      let songGross = (spGain * 0.0035) + (apGain * 0.007) + (amGain * 0.004) + (ytGain * 0.002) + (scGain * 0.003);

      // Fractional investor cut (e.g., 15% dividend to institutional investors)
      if (song.investorSharePercentage && song.investorSharePercentage > 0) {
        const investorDividend = songGross * (song.investorSharePercentage / 100);
        songGross -= investorDividend;
      }

      // Collab Album & Master Ownership Splits
      const isCollab = song.isCollabAlbum || (song.collabAlbumArtists && song.collabAlbumArtists.length > 0) || (song.releaseType === ReleaseType.COLLAB_ALBUM);
      if (isCollab) {
        const collabCount = (song.collabAlbumArtists?.length || 1);
        const playerCollabSplit = song.collabRoyaltySplit !== undefined ? (song.collabRoyaltySplit / 100) : (1 / (1 + collabCount));
        songGross *= playerCollabSplit;
      }

      const playerMasterShare = isCollab
        ? (song.collabMasterSplit !== undefined ? (song.collabMasterSplit / 100) : (song.masterOwnership !== undefined ? song.masterOwnership : (1 / (1 + (song.collabAlbumArtists?.length || 1)))))
        : (song.masterOwnership !== undefined ? song.masterOwnership : (isMasterFullyOwned || song.isMasterOwned ? 1.0 : (artist.contract?.masterOwnership ? artist.contract.masterOwnership / 100 : 0)));

      if (isMasterFullyOwned || song.isMasterOwned || playerMasterShare >= 1.0) {
        totalOwnedStreamingRev += songGross; // 100% direct artist payout of player's share
      } else if (playerMasterShare > 0) {
        const ownedPortion = songGross * playerMasterShare;
        const unownedPortion = songGross * (1 - playerMasterShare);
        totalOwnedStreamingRev += ownedPortion;
        totalUnownedStreamingRev += (unownedPortion * royaltyRate);
      } else {
        totalUnownedStreamingRev += (songGross * royaltyRate); // Label takes their cut
      }
    });

    let updatedContract = artist.contract ? { ...artist.contract } : undefined;
    let netUnownedStreamingPaid = totalUnownedStreamingRev;

    // Recoupment Ledger tracking:
    if (updatedContract && (updatedContract.unrecoupedBalance ?? 0) > 0) {
      const currentDebt = updatedContract.unrecoupedBalance ?? 0;
      if (totalUnownedStreamingRev >= currentDebt) {
        // Fully recouped today!
        netUnownedStreamingPaid = totalUnownedStreamingRev - currentDebt;
        updatedContract.unrecoupedBalance = 0;
        updatedContract.totalRecoupedAmount = (updatedContract.totalRecoupedAmount ?? 0) + currentDebt;
      } else {
        // Entire royalty payout goes toward paying down the advance debt
        netUnownedStreamingPaid = 0;
        updatedContract.unrecoupedBalance = currentDebt - totalUnownedStreamingRev;
        updatedContract.totalRecoupedAmount = (updatedContract.totalRecoupedAmount ?? 0) + totalUnownedStreamingRev;
      }
    }

    const streamingRevenue = Math.floor(totalOwnedStreamingRev + netUnownedStreamingPaid);

    // 360-Deal Deductions (Merch, Touring, Brand Deals)
    let effectiveMerchRevenue = dailyMerchRevenue;
    if (updatedContract?.merchCutPercentage && updatedContract.merchCutPercentage > 0) {
      effectiveMerchRevenue = Math.floor(dailyMerchRevenue * (1 - updatedContract.merchCutPercentage));
    }

    let effectiveTourRevenue = tourRevenueToday;
    if (updatedContract?.touringCutPercentage && updatedContract.touringCutPercentage > 0) {
      effectiveTourRevenue = Math.floor(tourRevenueToday * (1 - updatedContract.touringCutPercentage));
    }

    let effectiveBrandPassive = brandPassiveIncome;
    if (updatedContract?.brandDealCutPercentage && updatedContract.brandDealCutPercentage > 0) {
      effectiveBrandPassive = Math.floor(brandPassiveIncome * (1 - updatedContract.brandDealCutPercentage));
    }

    // Cover licensing & publishing buyouts removed from the game
    const coverLicensingPassiveIncome = 0;
    const updatedLicensedSongs = artist.licensedSongs || [];

    const dailyRevenue = streamingRevenue + effectiveMerchRevenue + effectiveTourRevenue + effectiveBrandPassive + snapchatRevenueToday + coverLicensingPassiveIncome;
    newMoney += dailyRevenue;
    if (dailyStreamsTotal > 0 || dailyAppleMusicStreamsTotal > 0 || dailyAmazonMusicStreamsTotal > 0) { 
      const totalDailyActiveStreams = dailyStreamsTotal + dailyAppleMusicStreamsTotal + dailyAmazonMusicStreamsTotal + dailyYoutubeMusicStreamsTotal;
      let streamFollowerGain = Math.floor(totalDailyActiveStreams / 25000); // Harder: 25k denom (was 8k)
      
      // GAIN CEILING: Harder to gain after 500M
      if (artist.stats.followers > 500000000) {
        streamFollowerGain = Math.floor(streamFollowerGain * 0.15); // 85% reduction in growth speed
      }
      
      // Realistically distribute new core & social followers
      // Pacing for independent/rookie artists: grassroots conversion without corporate PR
      const isIndieRookieArtist = (!artist.contract || artist.contract.labelName === 'Independent') && (artist.stats.followers || 0) < 150000;
      const rookieSocialPacing = isIndieRookieArtist ? 0.55 : 1.0;

      newFollowers += Math.floor(streamFollowerGain * rookieSocialPacing); 
      newInstagramFollowers += Math.floor((totalDailyActiveStreams / 12000) * rookieSocialPacing);
      newTwitterFollowers += Math.floor((totalDailyActiveStreams / 30000) * rookieSocialPacing); // Core stans
      newTiktokFollowers += Math.floor((totalDailyActiveStreams / 36000) * rookieSocialPacing); // Viral discovery
      // Growth for snapchat too from general fame
      newSnapchatFollowers += Math.floor((totalDailyActiveStreams / 15000) * rookieSocialPacing);
    }

    // 4. Tour Simulation
    let viralSongIdForBoost: string | null = null;
    const updatedTours = (artist.tours || []).map(tour => {
      if (tour.status !== 'Active') return tour;

      const updatedShows = tour.shows.map(show => {
        if (show.status === 'Upcoming' && 
            show.date.day === nextDay && 
            show.date.month === nextMonth && 
            show.date.year === nextYear) {
          
          let revenueBoost = 1.0;
          let loyaltyBoost = 1.0;
          
          if (tour.setlistStrategy === 'The Hits') {
            revenueBoost = 1.25; // 25% increase in revenue
          } else if (tour.setlistStrategy === 'Deep Cuts') {
            loyaltyBoost = 1.25; // 25% increase in loyalty/satisfaction
          } else if (tour.setlistStrategy === 'Viral Moments') {
            // 8% chance for a viral moment on TikTok
            if (Math.random() < 0.08 && tour.setlist && tour.setlist.length > 0) {
              const randomSongId = tour.setlist[Math.floor(Math.random() * tour.setlist.length)];
              const viralSong = artist.songs.find(s => s.id === randomSongId);
              if (viralSong) {
                updatedBoosts.push({
                  id: `viral-${Date.now()}`,
                  songId: randomSongId,
                  multiplier: 1.2,
                  daysLeft: 7,
                  source: 'TikTok Viral Moment',
                  type: 'Stream'
                });
                
                const likes = Math.floor(Math.random() * 50000 + 20000);
                updatedTweets.unshift({
                  id: `viral-moment-${Date.now()}`,
                  authorHandle: 'TikTokTrends',
                  authorName: 'TikTok Trends',
                  authorAvatar: 'https://p16-va-tiktok.ibyteimg.com/obj/musically-packages/tiktok_icon.png',
                  content: `A clip of ${artist.name} performing "${viralSong.title}" on the ${tour.name} tour is GOING VIRAL on TikTok! 📈🔥`,
                  timestamp: 'Just now',
                  likes: likes,
                  retweets: Math.floor(likes / 10),
                  replies: Math.floor(likes / 40),
                  views: likes * 50,
                  isVerified: true,
                  media: viralSong.coverArt,
                  headerMedia: artist.profilePic
                });
              }
            }
          }

          const baseRevenue = show.revenue - (show.preSaleRevenue || 0);
          tourRevenueToday += Math.floor(baseRevenue * revenueBoost);
          return { 
            ...show, 
            status: 'Completed' as const,
            loyaltyGain: (show.loyaltyGain || 1) * loyaltyBoost,
            satisfactionGain: (show.satisfactionGain || 1) * loyaltyBoost,
            reportPosted: false // Ensure it's eligible for a report tomorrow
          };
        }
        
        const showYear = show?.date?.year || 2026;
        const showMonth = show?.date?.month ?? 0;
        const showDay = show?.date?.day || 1;
        const showDate = new Date(showYear, showMonth, showDay);
        const currentDate = new Date(nextYear || 2026, nextMonth ?? 0, nextDay || 1);
        const daysUntilShow = Math.floor(((showDate.getTime() || 0) - (currentDate.getTime() || 0)) / (1000 * 60 * 60 * 24));
        
          // POST-SHOW REPORT (Next Day)
        if (show.status === 'Completed' && !show.reportPosted && daysUntilShow <= -1) {
           let revenueBoost = 1.0;
           if (tour.setlistStrategy === 'The Hits') revenueBoost = 1.25;
           
           const attendancePct = Math.round((show.attendance / show.capacity) * 100);
           const tdLikes = Math.floor(show.revenue / 10000 + 500);
           
           updatedTweets.unshift({
             id: `touringdata-show-${show.id}-${totalDaysElapsed}`,
             authorHandle: 'touringdata',
             authorName: 'Touring Data',
             authorAvatar: TOURING_DATA_AVATAR,
             content: `${artist.name} earned $${Math.floor(show.revenue * revenueBoost).toLocaleString()} at ${show.venueName} in ${show.city} on ${MONTHS[show.date.month]} ${show.date.day}, ${show.date.year}. (${attendancePct}% sold). #${tour.name.replace(/\s+/g, '')}Tour`,
             timestamp: 'Just now',
             likes: tdLikes,
             retweets: Math.floor(tdLikes / 8),
             replies: Math.floor(tdLikes / 30),
             views: tdLikes * 20,
             isVerified: true,
             media: tour.poster || artist.profilePic,
             headerMedia: artist.headerPic || DEFAULT_ARTIST_BANNER
           });

           return { ...show, reportPosted: true };
        }

        const preSaleDuration = tour.preSaleDuration || 30;
        if (show.status === 'Upcoming' && daysUntilShow <= preSaleDuration && daysUntilShow > 0) {
           if (!show.preSaleSoldOut) {
              const currentTickets = show.ticketsSold || 0;
              const demand = (artist.stats.followers / (show.capacity + 1)) * 10;
              const dailyBase = show.attendance / preSaleDuration;
              // Reaching #1 on an Apple Music City chart surges tour ticket demand (+25%)
              const showCity = show.city || '';
              const isCitySurgeActive = (artist.unlockedAppleMusicCities || []).some(cityName =>
                showCity.toLowerCase().includes(cityName.toLowerCase()) || cityName.toLowerCase().includes(showCity.toLowerCase())
              );
              const cityDemandMultiplier = isCitySurgeActive ? 1.25 : 1.0;
              const dailySales = Math.floor(dailyBase * (0.5 + Math.random() + (demand * 0.1)) * cityDemandMultiplier);
              
              let newTickets = currentTickets + dailySales;
              let soldOut = false;
              if (newTickets >= show.attendance) {
                 newTickets = show.attendance;
                 soldOut = true;
              }
              
              const ticketsSoldToday = newTickets - currentTickets;
              const revenuePerTicket = show.attendance > 0 ? (show.revenue / show.attendance) : 0;
              const dailyPreSaleRevenue = Math.floor(ticketsSoldToday * revenuePerTicket);
              
              tourRevenueToday += dailyPreSaleRevenue;

              return { 
                ...show, 
                isPreSaleActive: true, 
                preSaleSoldOut: soldOut, 
                ticketsSold: newTickets,
                preSaleRevenue: (show.preSaleRevenue || 0) + dailyPreSaleRevenue 
              };
           }
        } else if (show.status === 'Upcoming' && daysUntilShow <= 0) {
           // Auto-complete the show if missed (e.g. game loaded after show date)
           const baseRemainingRevenue = show.revenue - (show.preSaleRevenue || 0);
           let revenueBoost = 1.0;
           if (tour.setlistStrategy === 'The Hits') revenueBoost = 1.25;
           tourRevenueToday += Math.floor(baseRemainingRevenue * revenueBoost);
           
           return { ...show, isPreSaleActive: false, status: 'Completed' as const, ticketsSold: show.attendance, preSaleRevenue: show.revenue, reportPosted: false };
        } else if (daysUntilShow <= 0) {
           return { ...show, isPreSaleActive: false };
        }

        return show;
      });

      const allCompleted = updatedShows.every(s => s.status === 'Completed' || s.status === 'Cancelled');
      
      if (viralSongIdForBoost) {
        updatedBoosts.push({
          id: `viral-boost-${Date.now()}`,
          multiplier: 1.20,
          daysLeft: 7,
          songId: viralSongIdForBoost,
          type: 'Stream'
        });
      }

      // 7. The Record-Breaking Arena/Stadium Tour Boxscore
      if (allCompleted && tour.status === 'Active') {
        const totalGross = (tour.actualRevenue || 0) + tourRevenueToday;
        const grossM = (totalGross / 1000000).toFixed(1);
        const soldOutShows = updatedShows.filter(s => s.status === 'Completed' && (s.attendance >= s.capacity * 0.95)).length;
        const totalCompletedShows = updatedShows.filter(s => s.status === 'Completed').length;
        const showsCount = soldOutShows > 0 ? soldOutShows : totalCompletedShows;
        const tdLikes = Math.floor(totalGross / 15000 + 8000);
        const artistHandle = (artist.name || '').replace(/\s+/g, '');
        
        updatedTweets.unshift({
          id: `touringdata-tour-boxscore-${tour.id}-${totalDaysElapsed}`,
          authorHandle: 'chartdata',
          authorName: 'chart data',
          authorAvatar: CHART_DATA_AVATAR,
          content: `.@${artistHandle}'s '${tour.name}' officially generates over $${grossM} million across ${showsCount} sold-out shows.\n\nIt marks one of the highest-grossing tours of the year (via @touringdata).`,
          timestamp: 'Just now',
          likes: tdLikes,
          retweets: Math.floor(tdLikes / 6),
          replies: Math.floor(tdLikes / 20),
          views: tdLikes * 25,
          isVerified: true,
          media: tour.poster || artist.profilePic,
          headerMedia: artist.headerPic || DEFAULT_ARTIST_BANNER
        });
      }

      return { 
        ...tour, 
        shows: updatedShows, 
        status: allCompleted ? 'Completed' as const : 'Active' as const,
        actualRevenue: (tour.actualRevenue || 0) + tourRevenueToday
      };
    });

    // 4B. Concert Film Theatrical Box Office, PVOD, Streaming Top 10 & Awards Simulation
    let concertFilmRevenueToday = 0;
    const activeCatalogFilmCount = Math.max(1, activeConcertFilmsForCatalog.length);
    const catalogSalesPerActiveFilm = Math.floor(filmCatalogAlbumSalesToday / activeCatalogFilmCount);
    const catalogStreamsPerActiveFilm = Math.floor(filmCatalogStreamsToday / activeCatalogFilmCount);

    // Sync Cinema Concession Merch totals from Merch Store
    const cinemaMerchByFilmTitle: Record<string, { units: number; revenue: number }> = {};
    updatedMerch.forEach(item => {
      if (item.isTourExclusive && item.projectId && item.id.startsWith('cinema-')) {
        const prev = cinemaMerchByFilmTitle[item.projectId] || { units: 0, revenue: 0 };
        cinemaMerchByFilmTitle[item.projectId] = {
          units: prev.units + (item.unitsSold || 0),
          revenue: prev.revenue + (item.totalRevenue || 0)
        };
      }
    });

    const updatedConcertFilms: ConcertFilm[] = (artist.concertFilms || []).map(film => {
      const isCatalogActive =
        film.phase === 'In Theaters' ||
        film.phase === 'PVOD Window' ||
        (film.streamingBoostDaysLeft || 0) > 0 ||
        (film.awardBoostDaysLeft || 0) > 0;
      const filmSalesToday = isCatalogActive ? catalogSalesPerActiveFilm : 0;
      const filmStreamsToday = isCatalogActive ? catalogStreamsPerActiveFilm : 0;
      const merchSync = cinemaMerchByFilmTitle[film.title];
      let nextFilm: ConcertFilm = {
        ...film,
        cinemaMerchUnitsSold: merchSync ? merchSync.units : film.cinemaMerchUnitsSold,
        cinemaMerchRevenue: merchSync ? merchSync.revenue : film.cinemaMerchRevenue,
        awardBoostDaysLeft: Math.max(0, (film.awardBoostDaysLeft || 0) - 1)
      };

      // Resolve pending Grammy / Emmy Nominations & Wins
      if ((nextFilm.awards?.length || 0) > 0) {
        let awardChanged = false;
        const resolvedAwards = nextFilm.awards!.map(entry => {
          if (entry.status === 'Submitted' && totalDaysElapsed >= (entry.nominationRevealDay || 0)) {
            awardChanged = true;
            const nominated = evaluateFilmAwardOutcome({
              entry,
              film: nextFilm,
              artist,
              stage: 'nomination'
            });
            if (nominated) {
              updatedTweets.unshift(
                buildFilmAwardTweet({
                  artist,
                  film: nextFilm,
                  body: entry.body,
                  category: entry.category,
                  outcome: 'Nominated',
                  totalDaysElapsed
                })
              );
              nextFilm.awardBoostDaysLeft = Math.max(nextFilm.awardBoostDaysLeft || 0, 7);
              addNotification(
                `${entry.body} Nomination`,
                `"${nextFilm.title}" is nominated for ${entry.category}!`,
                'System'
              );
              return { ...entry, status: 'Nominated' as const };
            }
            return { ...entry, status: 'Snubbed' as const };
          }
          if (entry.status === 'Nominated' && totalDaysElapsed >= (entry.ceremonyDay || 0)) {
            awardChanged = true;
            const won = evaluateFilmAwardOutcome({
              entry,
              film: nextFilm,
              artist,
              stage: 'ceremony'
            });
            if (won) {
              updatedTweets.unshift(
                buildFilmAwardTweet({
                  artist,
                  film: nextFilm,
                  body: entry.body,
                  category: entry.category,
                  outcome: 'Won',
                  totalDaysElapsed
                })
              );
              nextFilm.awardBoostDaysLeft = 10;
              festivalPrestigeBonus += 4;
              addNotification(
                `${entry.body} Winner`,
                `"${nextFilm.title}" won ${entry.category} at the ${entry.body} Awards!`,
                'System'
              );
              return { ...entry, status: 'Won' as const };
            }
            return { ...entry, status: 'Nominated' as const };
          }
          return entry;
        });
        if (awardChanged) {
          nextFilm = { ...nextFilm, awards: resolvedAwards };
        }
      }

      if (nextFilm.phase === 'In Theaters' && nextFilm.daysInTheatersElapsed < nextFilm.theatricalRunDays) {
        const dayBox = computeDailyFilmBoxOffice({
          film: nextFilm,
          artist,
          nextDay,
          nextMonth,
          nextYear,
          dayOfWeek: dayOfWeekOfNextDay
        });

        concertFilmRevenueToday += dayBox.artistNet;

        const nextDaysElapsed = nextFilm.daysInTheatersElapsed + 1;
        const nextDomestic = (nextFilm.domesticBoxOffice || 0) + dayBox.domestic;
        const nextIntl = (nextFilm.internationalBoxOffice || 0) + dayBox.international;
        const nextWorldwide = (nextFilm.worldwideBoxOffice || 0) + dayBox.total;
        const nextExhibitorTotal = (nextFilm.exhibitorCutTotal || 0) + dayBox.exhibitorCut;
        const nextDistributorTotal = (nextFilm.distributorFeeTotal || 0) + dayBox.distributorFee;
        const nextArtistNet = (nextFilm.artistTheatricalNet || 0) + dayBox.artistNet;
        const nextTickets = (nextFilm.estimatedTicketsSold || 0) + dayBox.ticketsSold;

        let nextOwDom = nextFilm.openingWeekendDomestic || 0;
        let nextOwIntl = nextFilm.openingWeekendInternational || 0;
        let nextOwWw = nextFilm.openingWeekendWorldwide || 0;
        if (nextDaysElapsed <= 3) {
          nextOwDom += dayBox.domestic;
          nextOwIntl += dayBox.international;
          nextOwWw += dayBox.total;
        }

        // Reveal Rotten Tomatoes & CinemaScore after Opening Night (Day 1)
        let reviewsPatch: Partial<ConcertFilm> = {};
        if (nextDaysElapsed === 1 && !nextFilm.reviewsRevealed) {
          const rev = generateFilmReviewsAndScore({ film: nextFilm, artist });
          reviewsPatch = {
            rtCriticScore: rev.rtCriticScore,
            rtAudienceScore: rev.rtAudienceScore,
            cinemaScore: rev.cinemaScore,
            reviewsRevealed: true
          };
        }

        let updatedFilmState: ConcertFilm = {
          ...nextFilm,
          ...reviewsPatch,
          daysInTheatersElapsed: nextDaysElapsed,
          currentScreens: dayBox.nextScreens,
          peakScreens: Math.max(nextFilm.peakScreens || 0, dayBox.nextScreens),
          openingWeekendDomestic: nextOwDom,
          openingWeekendInternational: nextOwIntl,
          openingWeekendWorldwide: nextOwWw,
          domesticBoxOffice: nextDomestic,
          internationalBoxOffice: nextIntl,
          worldwideBoxOffice: nextWorldwide,
          exhibitorCutTotal: nextExhibitorTotal,
          distributorFeeTotal: nextDistributorTotal,
          artistTheatricalNet: nextArtistNet,
          estimatedTicketsSold: nextTickets,
          catalogAlbumSalesBoosted: (nextFilm.catalogAlbumSalesBoosted || 0) + filmSalesToday,
          catalogStreamsBoosted: (nextFilm.catalogStreamsBoosted || 0) + filmStreamsToday,
          dailyBoxOfficeHistory: [
            ...(nextFilm.dailyBoxOfficeHistory || []),
            {
              dayNumber: nextDaysElapsed,
              dateStr: `${MONTHS[nextMonth].slice(0, 3)} ${nextDay}, ${nextYear}`,
              domestic: dayBox.domestic,
              international: dayBox.international,
              total: dayBox.total,
              artistNet: dayBox.artistNet,
              catalogSalesGain: filmSalesToday,
              catalogStreamsGain: filmStreamsToday,
              screensActive: dayBox.nextScreens
            }
          ]
        };

        const badges = new Set(updatedFilmState.boxOfficeBadges || []);

        // Opening weekend @chartdata tweet + #1 Domestic Box Office check
        if (nextDaysElapsed === 3 && !updatedFilmState.openingWeekendPosted) {
          const hitNo1Domestic = nextOwDom >= 28_000_000;
          if (hitNo1Domestic) {
            badges.add('#1 Domestic Box Office Weekend');
          }
          updatedFilmState = {
            ...updatedFilmState,
            openingWeekendPosted: true,
            hitNo1DomesticWeekend: hitNo1Domestic,
            boxOfficeBadges: Array.from(badges)
          };
          updatedTweets.unshift(
            buildConcertFilmOpeningTweet({
              artist,
              film: updatedFilmState,
              hitNo1Domestic,
              totalDaysElapsed
            })
          );
        }

        // Worldwide box office milestones @chartdata tweets + Milestone Badges
        const milestoneThresholds =
          (nextFilm.tourGross || 0) < 40_000_000
            ? [10, 25, 50, 100, 150, 200]
            : [50, 100, 150, 200, 250, 300];
        const alreadyTweeted = new Set(updatedFilmState.milestonesTweeted || []);
        const newlyCrossed = milestoneThresholds.filter(
          m => nextWorldwide >= m * 1_000_000 && !alreadyTweeted.has(m)
        );
        if (nextWorldwide >= 50_000_000) badges.add('$50M+ Worldwide Club');
        if (nextWorldwide >= 100_000_000) badges.add('$100M+ Worldwide Blockbuster');
        if (nextWorldwide >= 200_000_000) badges.add('$200M+ Global Phenomenon');
        if (nextWorldwide >= 95_000_000) badges.add(`Highest-Grossing Concert Film of ${nextYear}`);
        updatedFilmState.boxOfficeBadges = Array.from(badges);

        if (newlyCrossed.length > 0) {
          const highestNew = newlyCrossed[newlyCrossed.length - 1];
          updatedFilmState = {
            ...updatedFilmState,
            milestonesTweeted: Array.from(new Set([...alreadyTweeted, ...newlyCrossed]))
          };
          updatedTweets.unshift(
            buildConcertFilmMilestoneTweet({
              artist,
              film: updatedFilmState,
              milestoneM: highestNew,
              totalDaysElapsed
            })
          );
        }

        // Theatrical run completion -> unlocks PVOD or post-theatrical SVOD streaming offers
        if (nextDaysElapsed >= nextFilm.theatricalRunDays) {
          updatedFilmState = {
            ...updatedFilmState,
            phase: 'Theatrical Complete',
            theatricalWrapTweetPosted: true
          };
          updatedTweets.unshift(
            buildConcertFilmTheatricalWrapTweet({
              artist,
              film: updatedFilmState,
              totalDaysElapsed
            })
          );
          addNotification(
            'Theatrical Run Complete',
            `"${nextFilm.title}" wrapped theaters at $${(nextWorldwide / 1_000_000).toFixed(1)}M! Open PVOD or pitch streaming deals in Touring -> Concert Films.`,
            'System'
          );
        }

        return updatedFilmState;
      }

      // PVOD Digital Purchase/Rental Window between Theaters & Subscription Streaming
      if (nextFilm.phase === 'PVOD Window' && nextFilm.pvodWindow?.active) {
        const pvodDay = computeDailyPvodRevenue({ film: nextFilm, artist });
        concertFilmRevenueToday += pvodDay.artistNet;
        const nextPvodDays = nextFilm.pvodWindow.daysElapsed + 1;
        const wrapped = nextPvodDays >= nextFilm.pvodWindow.daysTotal;

        return {
          ...nextFilm,
          phase: wrapped ? 'Theatrical Complete' : 'PVOD Window',
          catalogAlbumSalesBoosted: (nextFilm.catalogAlbumSalesBoosted || 0) + filmSalesToday,
          catalogStreamsBoosted: (nextFilm.catalogStreamsBoosted || 0) + filmStreamsToday,
          pvodWindow: {
            ...nextFilm.pvodWindow,
            daysElapsed: nextPvodDays,
            purchases: nextFilm.pvodWindow.purchases + pvodDay.purchases,
            rentals: nextFilm.pvodWindow.rentals + pvodDay.rentals,
            revenue: nextFilm.pvodWindow.revenue + pvodDay.gross,
            artistNet: nextFilm.pvodWindow.artistNet + pvodDay.artistNet,
            active: !wrapped,
            wrapped
          }
        };
      }

      // Streaming Platform Top 10 Weekly Tracking & MG Bonus Escalators
      if ((nextFilm.streamingBoostDaysLeft || 0) > 0) {
        const nextStreamBoostDays = Math.max(0, (nextFilm.streamingBoostDaysLeft || 0) - 1);
        const daysElapsedStreaming = 21 - nextStreamBoostDays;
        let updatedDeal = nextFilm.streamingDeal;

        if (updatedDeal && daysElapsedStreaming > 0 && daysElapsedStreaming % 7 === 0) {
          const weekNum = Math.round(daysElapsedStreaming / 7);
          const existingWeeks = updatedDeal.weeklyRankings || [];
          if (!existingWeeks.some(w => w.week === weekNum)) {
            const rankWeek = buildStreamingRankWeek({ film: nextFilm, weekNumber: weekNum });
            const nextWeeks = [...existingWeeks, rankWeek];
            const totalHours = nextWeeks.reduce((acc, w) => acc + w.hoursWatched, 0);
            const peakGlobal = nextWeeks.reduce(
              (min, w) => Math.min(min, w.globalRank),
              updatedDeal.peakGlobalRank || 99
            );

            let escalatorEarned = 0;
            if (updatedDeal.dealStructure === 'mg_plus_bonus' && rankWeek.globalRank <= 5) {
              escalatorEarned = Math.round((updatedDeal.upfrontLicenseFee || 2_000_000) * 0.14);
              concertFilmRevenueToday += escalatorEarned;
            }

            updatedDeal = {
              ...updatedDeal,
              weeklyRankings: nextWeeks,
              totalHoursWatched: totalHours,
              peakGlobalRank: peakGlobal,
              bonusEscalatorsHit: (updatedDeal.bonusEscalatorsHit || 0) + (escalatorEarned > 0 ? 1 : 0),
              performanceBonusEarned: (updatedDeal.performanceBonusEarned || 0) + escalatorEarned,
              totalPayout: (updatedDeal.totalPayout || 0) + escalatorEarned
            };
          }
        }

        return {
          ...nextFilm,
          streamingDeal: updatedDeal,
          streamingBoostDaysLeft: nextStreamBoostDays,
          catalogAlbumSalesBoosted: (nextFilm.catalogAlbumSalesBoosted || 0) + filmSalesToday,
          catalogStreamsBoosted: (nextFilm.catalogStreamsBoosted || 0) + filmStreamsToday,
          dailyBoxOfficeHistory: [
            ...(nextFilm.dailyBoxOfficeHistory || []),
            {
              dayNumber: (nextFilm.dailyBoxOfficeHistory?.length || 0) + 1,
              dateStr: `${MONTHS[nextMonth].slice(0, 3)} ${nextDay}, ${nextYear}`,
              domestic: 0,
              international: 0,
              total: 0,
              artistNet: 0,
              catalogSalesGain: filmSalesToday,
              catalogStreamsGain: filmStreamsToday
            }
          ]
        };
      }

      return nextFilm;
    });

    let updatedBillboardHistory = [...(artist.billboardHistory || [])];
    let updatedBillboard200History = [...(artist.billboard200History || [])];
    let updatedBillboardAlternativeHistory = [...(artist.billboardAlternativeHistory || [])];
    let updatedBillboardAlternative200History = [...(artist.billboardAlternative200History || [])];
    let updatedBillboardRapHistory = [...(artist.billboardRapHistory || [])];
    let updatedBillboardRap200History = [...(artist.billboardRap200History || [])];
    let updatedBillboardCountryHistory = [...(artist.billboardCountryHistory || [])];
    let updatedBillboardCountry200History = [...(artist.billboardCountry200History || [])];
    let updatedBillboardGlobalHistory = [...(artist.billboardGlobalHistory || [])];
    let updatedBillboardGlobalExclUsHistory = [...(artist.billboardGlobalExclUsHistory || [])];
    let updatedUkSinglesHistory = [...(artist.ukSinglesHistory || [])];
    let updatedUkAlbumsHistory = [...(artist.ukAlbumsHistory || [])];
    let updatedBillboardKoreaHistory = [...(artist.billboardKoreaHistory || [])];
    let updatedCircleDigitalHistory = [...(artist.circleDigitalHistory || [])];
    let updatedCircleAlbumHistory = [...(artist.circleAlbumHistory || [])];
    let updatedCanadianHot100History = [...(artist.canadianHot100History || [])];
    let updatedCanadianAlbumsHistory = [...(artist.canadianAlbumsHistory || [])];
    let lastBBUpdate = artist.lastBillboardUpdateDay;

    if (shouldUpdateBillboard) {
      const newChart = generateBillboardChart({ ...artist, songs: processedSongs }, totalDaysElapsed, nextYear, nextMonth, nextDay);
      const newChart200 = generateBillboard200Chart({ ...artist, songs: processedSongs }, totalDaysElapsed, nextYear, nextMonth, nextDay);
      const newAltChart = generateBillboardChart({ ...artist, songs: processedSongs }, totalDaysElapsed, nextYear, nextMonth, nextDay, Genre.ALTERNATIVE);
      const newAltChart200 = generateBillboard200Chart({ ...artist, songs: processedSongs }, totalDaysElapsed, nextYear, nextMonth, nextDay, Genre.ALTERNATIVE);
      const newRapChart = generateBillboardChart({ ...artist, songs: processedSongs }, totalDaysElapsed, nextYear, nextMonth, nextDay, Genre.RAP);
      const newRapChart200 = generateBillboard200Chart({ ...artist, songs: processedSongs }, totalDaysElapsed, nextYear, nextMonth, nextDay, Genre.RAP);
      const newCountryChart = generateBillboardChart({ ...artist, songs: processedSongs }, totalDaysElapsed, nextYear, nextMonth, nextDay, Genre.COUNTRY);
      const newCountryChart200 = generateBillboard200Chart({ ...artist, songs: processedSongs }, totalDaysElapsed, nextYear, nextMonth, nextDay, Genre.COUNTRY);
      const newGlobalChart = generateBillboardChart({ ...artist, songs: processedSongs }, totalDaysElapsed, nextYear, nextMonth, nextDay, undefined, true);
      const newGlobalExclUsChart = generateBillboardChart({ ...artist, songs: processedSongs }, totalDaysElapsed, nextYear, nextMonth, nextDay, undefined, false, false, true);
      const newUkChart = generateBillboardChart({ ...artist, songs: processedSongs }, totalDaysElapsed, nextYear, nextMonth, nextDay, undefined, false, true);
      const newUkAlbumChart = generateBillboard200Chart({ ...artist, songs: processedSongs }, totalDaysElapsed, nextYear, nextMonth, nextDay, undefined, true);
      const newKoreaChart = generateBillboardChart({ ...artist, songs: processedSongs }, totalDaysElapsed, nextYear, nextMonth, nextDay, undefined, false, false, false, true);
      const newCircleDigitalChart = generateCircleDigitalChart({ ...artist, songs: processedSongs }, totalDaysElapsed, nextYear, nextMonth, nextDay);
      const newCircleAlbumChart = generateCircleAlbumChart({ ...artist, songs: processedSongs }, totalDaysElapsed, nextYear, nextMonth, nextDay);
      const newCanadianHot100Chart = generateBillboardChart({ ...artist, songs: processedSongs }, totalDaysElapsed, nextYear, nextMonth, nextDay, undefined, false, false, false, false, true);
      const newCanadianAlbumChart = generateBillboard200Chart({ ...artist, songs: processedSongs }, totalDaysElapsed, nextYear, nextMonth, nextDay, undefined, false, true);
      
      newGlobalChart.entries.forEach(entry => { 
        if (entry.isPlayer) { 
          let movementText = ''; 
          if (entry.weeksOnChart === 1) movementText = `debuts at #${entry.rank}`; 
          else if (entry.lastWeek) { 
            const diff = Math.abs(entry.lastWeek - entry.rank); 
            if (entry.rank < entry.lastWeek) movementText = `rises ${diff} spots to #${entry.rank}`; 
            else if (entry.rank > entry.lastWeek) movementText = `falls ${diff} spots to #${entry.rank}`; 
            else movementText = `is stable at #${entry.rank}`; 
          } else movementText = `re-enters the chart at #${entry.rank}`; 
          const cdLikes = Math.floor(entry.points * 33 + 300); 
          updatedTweets.unshift({ id: `cd-bbglobal-status-${entry.songId}-${totalDaysElapsed}`, authorHandle: 'chartdata', authorName: 'chart data', authorAvatar: CHART_DATA_AVATAR, content: `"${entry.title}" by ${getArtistLabelForSong(entry.title)} ${movementText} on this week's Billboard Global 200. (Peak: #${entry.peak}, Weeks: ${entry.weeksOnChart})`, timestamp: 'Just now', likes: cdLikes, retweets: Math.floor(cdLikes / 8), replies: Math.floor(cdLikes / 30), views: cdLikes * 20, isVerified: true, media: entry.coverArt, headerMedia: getHeaderMediaForSong(entry.title), memberId: getMemberIdForSong(entry.title) }); 
        } 
      });

      newGlobalExclUsChart.entries.forEach(entry => { 
        if (entry.isPlayer) { 
          let movementText = ''; 
          if (entry.weeksOnChart === 1) movementText = `debuts at #${entry.rank}`; 
          else if (entry.lastWeek) { 
            const diff = Math.abs(entry.lastWeek - entry.rank); 
            if (entry.rank < entry.lastWeek) movementText = `rises ${diff} spots to #${entry.rank}`; 
            else if (entry.rank > entry.lastWeek) movementText = `falls ${diff} spots to #${entry.rank}`; 
            else movementText = `is stable at #${entry.rank}`; 
          } else movementText = `re-enters the chart at #${entry.rank}`; 
          const cdLikes = Math.floor(entry.points * 33 + 300); 
          updatedTweets.unshift({ id: `cd-bbglobalexclus-status-${entry.songId}-${totalDaysElapsed}`, authorHandle: 'chartdata', authorName: 'chart data', authorAvatar: CHART_DATA_AVATAR, content: `"${entry.title}" by ${getArtistLabelForSong(entry.title)} ${movementText} on this week's Billboard Global Excl. U.S. (Peak: #${entry.peak}, Weeks: ${entry.weeksOnChart})`, timestamp: 'Just now', likes: cdLikes, retweets: Math.floor(cdLikes / 8), replies: Math.floor(cdLikes / 30), views: cdLikes * 20, isVerified: true, media: entry.coverArt, headerMedia: getHeaderMediaForSong(entry.title), memberId: getMemberIdForSong(entry.title) }); 
        } 
      });

      newChart200.entries.forEach(entry => { 
        const formatValue = (v: number) => v >= 1000000 ? `${(v/1000000).toFixed(1).replace(/\.0$/, '')}M` : `${Math.floor(v/1000)}K`;
        if (entry.isPlayer) { 
          const albumMatchingSong = processedSongs.find(s => s.projectTitle?.toLowerCase() === entry.title.toLowerCase());
          const isSoloAlbum = albumMatchingSong?.memberId !== undefined || (artist.groupMembers && artist.groupMembers.length > 0 && albumMatchingSong?.artistName !== artist.name);
          const albumMemberId = albumMatchingSong ? (getMemberIdForSong(albumMatchingSong.title) || albumMatchingSong.memberId) : undefined;
          const albumMember = (artist.groupMembers || []).find(m => m.id === albumMemberId || m.name === albumMatchingSong?.artistName);
          const albumArtistLabel = getArtistLabelForAlbum(entry.title);
          const albumHeaderMedia = albumMember ? (albumMember.avatar || artist.profilePic) : artist.profilePic;

          if (entry.weeksOnChart === 1) { 
            const cdLikes = Math.floor(entry.activity / 50 + 500); 
            
            // Calculate pure sales for this album project
            const albumSongs = processedSongs.filter(s => s.projectTitle?.toLowerCase() === entry.title.toLowerCase());
            let albumPureSales = 0;
            albumSongs.forEach(s => {
              const firstNonZeroIdx = s.dailyStreamGains?.findIndex(g => g > 0) ?? -1;
              if (firstNonZeroIdx !== -1) {
                const getSliceSum = (arr: number[] | undefined, start: number, end: number) => (arr || []).slice(start, end).reduce((a, b) => a + b, 0);
                if (s.dailyUsaSalesGains) {
                  albumPureSales += getSliceSum(s.dailyUsaSalesGains, 0, firstNonZeroIdx + 7);
                } else {
                  const fwGlobalSales = getSliceSum(s.dailySalesGains, 0, firstNonZeroIdx + 7) + getSliceSum(s.dailyItunesSalesGains, 0, firstNonZeroIdx + 7);
                  albumPureSales += fwGlobalSales * 0.27;
                }
              } else {
                albumPureSales += (s.firstWeekSales || 0);
              }
            });
            if (albumPureSales === 0) {
              albumPureSales = Math.floor(entry.activity * 0.25);
            }

            const bb200Content = `${albumArtistLabel}’s '${entry.title}' officially debuts at #${entry.rank} on the Billboard 200 with ${entry.activity.toLocaleString()} units (${Math.round(albumPureSales).toLocaleString()} pure sales).`;

            updatedTweets.unshift({ id: `cd-bb200-debut-${entry.albumId}-${totalDaysElapsed}`, authorHandle: 'chartdata', authorName: 'chart data', authorAvatar: CHART_DATA_AVATAR, content: bb200Content, timestamp: 'Just now', likes: cdLikes, retweets: Math.floor(cdLikes / 8), replies: Math.floor(cdLikes / 30), views: cdLikes * 20, isVerified: true, media: entry.coverArt, headerMedia: albumHeaderMedia, memberId: albumMember?.id }); 

            // Album Career First Week Sales Tweet (Triggers from 2nd album onwards)
            const albumSalesMap = new Map<string, { title: string; firstWeekSales: number; coverArt: string }>();
            processedSongs.forEach(s => {
              const sIsAlbum = s.releaseType === ReleaseType.ALBUM || s.releaseType === ReleaseType.EP || s.releaseType === ReleaseType.DELUXE || s.releaseType === ReleaseType.LIVE_ALBUM || s.releaseType === ReleaseType.COMPILATION || s.releaseType === ReleaseType.COLLAB_ALBUM;
              if (sIsAlbum && s.projectTitle) {
                const canonicalTitle = s.projectTitle.replace(' (Deluxe)', '').trim();
                const current = albumSalesMap.get(canonicalTitle);
                
                // Calculate first week units for this song
                const firstNonZeroIdx = s.dailyStreamGains?.findIndex(g => g > 0) ?? -1;
                let songFwUnits = 0;
                if (firstNonZeroIdx !== -1) {
                  const getSliceSum = (arr: number[] | undefined, start: number, end: number) => (arr || []).slice(start, end).reduce((a, b) => a + b, 0);
                  const fwGlobalStreams = getSliceSum(s.dailyStreamGains, firstNonZeroIdx, firstNonZeroIdx + 7) +
                                         getSliceSum(s.dailyAppleMusicStreamGains, firstNonZeroIdx, firstNonZeroIdx + 7) +
                                         getSliceSum(s.dailyAmazonMusicStreamGains, firstNonZeroIdx, firstNonZeroIdx + 7) +
                                         getSliceSum(s.dailyYoutubeMusicStreamGains, firstNonZeroIdx, firstNonZeroIdx + 7) +
                                         (getSliceSum(s.dailySoundCloudStreamGains, firstNonZeroIdx, firstNonZeroIdx + 7) * 0.8);
                  let fwUsaSales = 0;
                  if (s.dailyUsaSalesGains) {
                    fwUsaSales = getSliceSum(s.dailyUsaSalesGains, 0, firstNonZeroIdx + 7);
                  } else {
                    const fwGlobalSales = getSliceSum(s.dailySalesGains, 0, firstNonZeroIdx + 7) +
                                         getSliceSum(s.dailyItunesSalesGains, 0, firstNonZeroIdx + 7);
                    fwUsaSales = fwGlobalSales * 0.27;
                  }
                  songFwUnits = ((fwGlobalStreams * 0.27) / 3000) + fwUsaSales;
                } else {
                  const streams = s.firstWeekStreams || 0;
                  const sales = s.firstWeekSales || 0;
                  songFwUnits = sales + ((streams * 0.27) / 3000);
                }

                const cover = s.coverArt || current?.coverArt || '';
                if (current) {
                  albumSalesMap.set(canonicalTitle, {
                    title: canonicalTitle,
                    firstWeekSales: current.firstWeekSales + songFwUnits,
                    coverArt: cover
                  });
                } else {
                  albumSalesMap.set(canonicalTitle, {
                    title: canonicalTitle,
                    firstWeekSales: songFwUnits,
                    coverArt: cover
                  });
                }
              }
            });

            // Override older projects with official debut units from history if available
            albumSalesMap.forEach((albumData, canonicalTitle) => {
              const albumId = `player-proj-${canonicalTitle.replace(/\s+/g, '-').toLowerCase()}`;
              let officialDebutUnits = 0;
              const historiesToSearch = [
                artist.billboard200History || [],
                artist.billboardAlternative200History || [],
                artist.billboardRap200History || [],
                artist.billboardCountry200History || []
              ];
              for (const history of historiesToSearch) {
                const albumEntries = history
                  .flatMap(h => h.entries)
                  .filter(e => e.albumId === albumId);
                
                if (albumEntries.length > 0) {
                  const debutEntry = albumEntries.find(e => e.weeksOnChart === 1) || albumEntries[0];
                  if (debutEntry) {
                    officialDebutUnits = debutEntry.activity;
                    break;
                  }
                }
              }
              if (officialDebutUnits > 0) {
                albumSalesMap.set(canonicalTitle, {
                  ...albumData,
                  firstWeekSales: officialDebutUnits
                });
              } else {
                albumSalesMap.set(canonicalTitle, {
                  ...albumData,
                  firstWeekSales: Math.floor(albumData.firstWeekSales)
                });
              }
            });

            // Ensure the debuting album has its entry.activity value
            const debutTitleCanonical = entry.title.replace(' (Deluxe)', '').trim();
            const existing = albumSalesMap.get(debutTitleCanonical);
            if (existing) {
              if (existing.firstWeekSales < entry.activity) {
                albumSalesMap.set(debutTitleCanonical, {
                  ...existing,
                  firstWeekSales: entry.activity
                });
              }
            } else {
              albumSalesMap.set(debutTitleCanonical, {
                title: debutTitleCanonical,
                firstWeekSales: entry.activity,
                coverArt: entry.coverArt || ''
              });
            }

            const totalAlbumsCount = albumSalesMap.size;
            if (totalAlbumsCount >= 2) {
              const sortedAlbumsList = Array.from(albumSalesMap.values())
                .sort((a, b) => b.firstWeekSales - a.firstWeekSales);

              const salesLines = sortedAlbumsList
                .map((a, idx) => `#${idx + 1}. '${a.title.toUpperCase()}' — ${formatValue(a.firstWeekSales)}`)
                .join('\n');

              const albumSalesArtistName = albumMember ? albumMember.name : artist.name;
              const albumSalesHeader = albumMember ? (albumMember.avatar || artist.profilePic) : artist.profilePic;
              const contentStr = `${albumSalesArtistName}’s first week album sales (via @HITSDD):\n\n${salesLines}`;

              let coversToShow: string[] = [];
              if (totalAlbumsCount <= 4) {
                coversToShow = sortedAlbumsList.map(a => a.coverArt).filter(Boolean) as string[];
              } else {
                coversToShow = sortedAlbumsList.slice(0, 4).map(a => a.coverArt).filter(Boolean) as string[];
              }

              const listLikes = Math.floor(entry.activity / 40 + 1000);

              updatedTweets.unshift({
                id: `cd-album-sales-career-${entry.albumId}-${totalDaysElapsed}`,
                authorHandle: 'chartdata',
                authorName: 'chart data',
                authorAvatar: CHART_DATA_AVATAR,
                content: contentStr,
                timestamp: 'Just now',
                likes: listLikes,
                retweets: Math.floor(listLikes / 8),
                replies: Math.floor(listLikes / 30),
                views: listLikes * 22,
                isVerified: true,
                media: coversToShow,
                headerMedia: albumSalesHeader,
                memberId: albumMember?.id
              });
            }
          } else { 
            let movementText = ''; 
            if (entry.lastWeek) { 
              const diff = Math.abs(entry.lastWeek - entry.rank); 
              if (entry.rank < entry.lastWeek) movementText = `rises ${diff} spots to #${entry.rank}`; 
              else if (entry.rank > entry.lastWeek) movementText = `falls ${diff} spots to #${entry.rank}`; 
              else movementText = `is stable at #${entry.rank}`; 
            } else movementText = `re-enters the chart at #${entry.rank}`; 
            const cdLikes = Math.floor(entry.activity / 80 + 300); 
            updatedTweets.unshift({ id: `cd-bb200-status-${entry.albumId}-${totalDaysElapsed}`, authorHandle: 'chartdata', authorName: 'chart data', authorAvatar: CHART_DATA_AVATAR, content: `"${entry.title}" by ${getArtistLabelForAlbum(entry.title)} ${movementText} on this week's Billboard 200 with ${formatValue(entry.activity)} units sold. (Peak: #${entry.peak}, Weeks: ${entry.weeksOnChart})`, timestamp: 'Just now', likes: cdLikes, retweets: Math.floor(cdLikes / 8), replies: Math.floor(cdLikes / 30), views: cdLikes * 20, isVerified: true, media: entry.coverArt, headerMedia: albumHeaderMedia, memberId: albumMember?.id }); 

            // Billboard 200 Longevity Milestones (52, 100, 200 weeks)
            const longevityWeeks = [200, 100, 52];
            for (const targetWeeks of longevityWeeks) {
              if (entry.weeksOnChart >= targetWeeks) {
                const longevityId = `cd-bb200-longevity-${targetWeeks}-${entry.albumId}`;
                if (!updatedTweets.some(t => t.id === longevityId) && !(artist.tweets || []).some(t => t.id === longevityId) && !(newAchievedMilestones || []).includes(longevityId)) {
                  newAchievedMilestones.push(longevityId);
                  const longLikes = Math.floor(entry.activity / 40 + 4000 + targetWeeks * 20);
                  updatedTweets.unshift({
                    id: longevityId,
                    authorHandle: 'chartdata',
                    authorName: 'chart data',
                    authorAvatar: CHART_DATA_AVATAR,
                    content: `'${entry.title}' by ${getArtistLabelForAlbum(entry.title)} has now spent ${targetWeeks} weeks on the Billboard 200 chart.`,
                    timestamp: 'Just now',
                    likes: longLikes,
                    retweets: Math.floor(longLikes / 7),
                    replies: Math.floor(longLikes / 25),
                    views: longLikes * 22,
                    isVerified: true,
                    media: entry.coverArt,
                    headerMedia: albumHeaderMedia,
                    memberId: albumMember?.id
                  });
                  break;
                }
              }
            }

            // Longest-running #1 album on Billboard 200 (Screenshot 5)
            // Triggers ONLY after having at least 2 #1 albums AND when an album stays at #1
            if (entry.rank === 1 && (entry.lastWeek === 1 || (entry.weeksOnChart > 1 && entry.lastWeek === 1))) {
              const no1WeeksByAlbum: Record<string, number> = {};
              const no1Titles = new Set<string>();

              // History
              (artist.billboard200History || []).forEach(h => {
                h.entries.forEach(e => {
                  if (e.isPlayer && e.rank === 1) {
                    no1WeeksByAlbum[e.title] = (no1WeeksByAlbum[e.title] || 0) + 1;
                    no1Titles.add(e.title);
                  }
                });
              });

              // Current chart week
              newChart200.entries.forEach(e => {
                if (e.isPlayer && e.rank === 1) {
                  no1WeeksByAlbum[e.title] = (no1WeeksByAlbum[e.title] || 0) + 1;
                  no1Titles.add(e.title);
                }
              });

              if (no1Titles.size >= 2) {
                const currentAlbumWeeks = no1WeeksByAlbum[entry.title] || entry.weeksOnChart;
                const tweetId = `bb200-longest-running-no1-${entry.albumId}-${currentAlbumWeeks}-${totalDaysElapsed}`;
                if (!updatedTweets.some(t => t.id === tweetId) && !(artist.tweets || []).some(t => t.id === tweetId)) {
                  const sortedList = Array.from(no1Titles).map(t => ({
                    title: t,
                    weeks: no1WeeksByAlbum[t] || 1
                  })).sort((a, b) => b.weeks - a.weeks);

                  const listLines = sortedList.map((item, idx) => {
                    const isCurrent = item.title.toLowerCase() === entry.title.toLowerCase();
                    const asterisk = isCurrent ? '*' : '';
                    return `#${idx + 1}. “${item.title}” — ${item.weeks} week${item.weeks === 1 ? '' : 's'}${asterisk}`;
                  });

                  const artistHandle = (artist as any).handle || artist.name.toLowerCase().replace(/[^a-z0-9]/g, '');
                  const bb200Likes = Math.floor(artist.stats.followers / 20 + 28000);
                  updatedTweets.unshift({
                    id: tweetId,
                    authorHandle: `${(artist.name || 'Artist').toLowerCase().replace(/[^a-z0-9]/g, '')}updates`,
                    authorName: `${artist.name} Updates`,
                    authorAvatar: artist.profilePic,
                    content: `.@${artistHandle}’s longest-running albums at #1 on Billboard 200:\n\n${listLines.join('\n')}`,
                    timestamp: 'Just now',
                    likes: bb200Likes,
                    retweets: Math.floor(bb200Likes / 5),
                    replies: Math.floor(bb200Likes / 15),
                    views: bb200Likes * 32,
                    isVerified: true,
                    media: entry.coverArt || artist.profilePic,
                    headerMedia: artist.headerPic || artist.profilePic,
                    memberId: albumMember?.id
                  });
                }
              }
            }
          } 
        } 
      });
      
      const hadPriorHot100Entry = (artist.billboardHistory || []).some(history => 
        history.entries.some(e => e.isPlayer)
      );
      let triggeredFirstHot100Tweet = false;

      newChart.entries.forEach(entry => { 
        if (entry.isPlayer) { 
          let movementText = ''; 
          if (entry.weeksOnChart === 1) movementText = `debuts at #${entry.rank}`; 
          else if (entry.lastWeek) { 
            const diff = Math.abs(entry.lastWeek - entry.rank); 
            if (entry.rank < entry.lastWeek) movementText = `rises ${diff} spots to #${entry.rank}`; 
            else if (entry.rank > entry.lastWeek) movementText = `falls ${diff} spots to #${entry.rank}`; 
            else movementText = `is stable at #${entry.rank}`; 
          } else movementText = `re-enters the chart at #${entry.rank}`; 
          const cdLikes = Math.floor(entry.points * 33 + 200); 
          updatedTweets.unshift({ id: `cd-bb-status-${entry.songId}-${totalDaysElapsed}`, authorHandle: 'chartdata', authorName: 'chart data', authorAvatar: CHART_DATA_AVATAR, content: `"${entry.title}" by ${getArtistLabelForSong(entry.title)} ${movementText} on this week's #Hot100. (Peak: #${entry.peak}, Weeks: ${entry.weeksOnChart})`, timestamp: 'Just now', likes: cdLikes, retweets: Math.floor(cdLikes / 8), replies: Math.floor(cdLikes / 30), views: cdLikes * 20, isVerified: true, media: entry.coverArt, headerMedia: getHeaderMediaForSong(entry.title), memberId: getMemberIdForSong(entry.title) }); 

          if (!hadPriorHot100Entry && !triggeredFirstHot100Tweet) {
            triggeredFirstHot100Tweet = true;
            const firstEntryLikes = Math.floor(entry.points * 45 + 500);
            const matchingSong = processedSongs.find(s => s.id === entry.songId || s.title.toLowerCase() === entry.title.toLowerCase());
            const isSoloSong = matchingSong?.memberId !== undefined || (artist.groupMembers && artist.groupMembers.length > 0 && matchingSong?.artistName !== artist.name);
            const debutContent = isSoloSong 
              ? `${getArtistLabelForSong(entry.title)} earns their first career solo entry on the Billboard Hot 100 as "${entry.title}" debuts at #${entry.rank} this week.`
              : `${getArtistLabelForSong(entry.title)} earns their first ever entry on the Billboard Hot 100 with "${entry.title}" (debuting at #${entry.rank}).`;

            updatedTweets.unshift({
              id: `cd-bb-first-entry-${entry.songId}-${totalDaysElapsed}`,
              authorHandle: 'chartdata',
              authorName: 'chart data',
              authorAvatar: CHART_DATA_AVATAR,
              content: debutContent,
              timestamp: 'Just now',
              likes: firstEntryLikes,
              retweets: Math.floor(firstEntryLikes / 8),
              replies: Math.floor(firstEntryLikes / 30),
              views: firstEntryLikes * 20,
              isVerified: true,
              media: entry.coverArt,
              headerMedia: getHeaderMediaForSong(entry.title),
              memberId: getMemberIdForSong(entry.title)
            });
          }

          // Group Comparison Stat: When a solo act logs multiple solo Top 10 hits on the Hot 100
          const matchingSongForTop10 = processedSongs.find(s => s.id === entry.songId || s.title.toLowerCase() === entry.title.toLowerCase());
          const isSoloSongTop10 = matchingSongForTop10?.memberId !== undefined || (artist.groupMembers && artist.groupMembers.length > 0 && matchingSongForTop10?.artistName !== artist.name);
          if (entry.rank <= 10 && isSoloSongTop10 && entry.weeksOnChart === 1) {
            const priorSoloTop10s = (artist.billboardHistory || [])
              .flatMap(h => h.entries)
              .filter(e => e.isPlayer && e.rank <= 10 && e.songId !== entry.songId);
            
            if (priorSoloTop10s.length > 0) {
              const compTweetId = `cd-group-comp-top10-${entry.songId}-${totalDaysElapsed}`;
              if (!updatedTweets.some(t => t.id === compTweetId) && !(artist.tweets || []).some(t => t.id === compTweetId)) {
                const compLikes = Math.floor(entry.points * 60 + 5000);
                updatedTweets.unshift({
                  id: compTweetId,
                  authorHandle: 'chartdata',
                  authorName: 'chart data',
                  authorAvatar: CHART_DATA_AVATAR,
                  content: `${getArtistLabelForSong(entry.title)} becomes the only member to log multiple solo Top 10 hits on the Hot 100.`,
                  timestamp: 'Just now',
                  likes: compLikes,
                  retweets: Math.floor(compLikes / 6),
                  replies: Math.floor(compLikes / 20),
                  views: compLikes * 25,
                  isVerified: true,
                  media: entry.coverArt,
                  headerMedia: getHeaderMediaForSong(entry.title),
                  memberId: getMemberIdForSong(entry.title)
                });
              }
            }
          }

          // Luminate Bulk-Buying & Fandom Audit Tweet
          if (entry.breakdown?.filteredBulkSales && entry.breakdown.filteredBulkSales >= 5) {
            const auditTweetId = `cd-bb-audit-${entry.songId}-${totalDaysElapsed}`;
            if (!updatedTweets.some(t => t.id === auditTweetId) && !(artist.tweets || []).some(t => t.id === auditTweetId)) {
              const auditLikes = Math.floor(entry.points * 35 + 2800);
              updatedTweets.unshift({
                id: auditTweetId,
                authorHandle: 'chartdata',
                authorName: 'chart data',
                authorAvatar: CHART_DATA_AVATAR,
                content: `Billboard and Luminate have finalized their weekly sales audit for "${entry.title}". Under the weekly 1-copy bulk-purchase cap, ${entry.breakdown.filteredBulkSales.toLocaleString()} duplicate downloads were filtered out, certifying ${entry.breakdown.weeklySales.toLocaleString()} sales for the #Hot100.`,
                timestamp: 'Just now',
                likes: auditLikes,
                retweets: Math.floor(auditLikes / 5),
                replies: Math.floor(auditLikes / 12),
                views: auditLikes * 25,
                isVerified: true,
                media: entry.coverArt,
                headerMedia: getHeaderMediaForSong(entry.title),
                memberId: getMemberIdForSong(entry.title)
              });
            }
          }
        } 
      });

      newAltChart200.entries.forEach(entry => {
        const formatValue = (v: number) => v >= 1000000 ? `${(v/1000000).toFixed(1).replace(/\.0$/, '')}M` : `${Math.floor(v/1000)}K`;
        if (entry.isPlayer) {
          let movementText = '';
          if (entry.weeksOnChart === 1) movementText = `debuts at #${entry.rank}`;
          else if (entry.lastWeek) {
            const diff = Math.abs(entry.lastWeek - entry.rank);
            if (entry.rank < entry.lastWeek) movementText = `rises ${diff} spots to #${entry.rank}`;
            else if (entry.rank > entry.lastWeek) movementText = `falls ${diff} spots to #${entry.rank}`;
            else movementText = `is stable at #${entry.rank}`;
          } else movementText = `re-enters the chart at #${entry.rank}`;
          const cdLikes = Math.floor(entry.activity / 50 + 200);
          updatedTweets.unshift({ id: `cd-alt200-status-${entry.albumId}-${totalDaysElapsed}`, authorHandle: 'chartdata', authorName: 'chart data', authorAvatar: CHART_DATA_AVATAR, content: `"${entry.title}" by ${getArtistLabelForAlbum(entry.title)} ${movementText} on this week's Alternative Albums chart with ${formatValue(entry.activity)} units sold. (Peak: #${entry.peak}, Weeks: ${entry.weeksOnChart})`, timestamp: 'Just now', likes: cdLikes, retweets: Math.floor(cdLikes / 8), replies: Math.floor(cdLikes / 30), views: cdLikes * 20, isVerified: true, media: entry.coverArt, headerMedia: getHeaderMediaForAlbum(entry.title), memberId: getMemberIdForAlbum(entry.title) });
        }
      });

      newAltChart.entries.forEach(entry => {
        if (entry.isPlayer) {
          let movementText = '';
          if (entry.weeksOnChart === 1) movementText = `debuts at #${entry.rank}`;
          else if (entry.lastWeek) {
            const diff = Math.abs(entry.lastWeek - entry.rank);
            if (entry.rank < entry.lastWeek) movementText = `rises ${diff} spots to #${entry.rank}`;
            else if (entry.rank > entry.lastWeek) movementText = `falls ${diff} spots to #${entry.rank}`;
            else movementText = `is stable at #${entry.rank}`;
          } else movementText = `re-enters the chart at #${entry.rank}`;
          const cdLikes = Math.floor(entry.points * 50 + 150);
          updatedTweets.unshift({ id: `cd-alt-status-${entry.songId}-${totalDaysElapsed}`, authorHandle: 'chartdata', authorName: 'chart data', authorAvatar: CHART_DATA_AVATAR, content: `"${entry.title}" by ${getArtistLabelForSong(entry.title)} ${movementText} on this week's Alternative Songs chart. (Peak: #${entry.peak}, Weeks: ${entry.weeksOnChart})`, timestamp: 'Just now', likes: cdLikes, retweets: Math.floor(cdLikes / 8), replies: Math.floor(cdLikes / 30), views: cdLikes * 20, isVerified: true, media: entry.coverArt, headerMedia: getHeaderMediaForSong(entry.title), memberId: getMemberIdForSong(entry.title) });
        }
      });

      newRapChart200.entries.forEach(entry => {
        const formatValue = (v: number) => v >= 1000000 ? `${(v/1000000).toFixed(1).replace(/\.0$/, '')}M` : `${Math.floor(v/1000)}K`;
        if (entry.isPlayer) {
          if (entry.weeksOnChart === 1) {
            const cdLikes = Math.floor(entry.activity / 50 + 500);
            updatedTweets.unshift({ id: `cd-rap200-debut-${entry.albumId}-${totalDaysElapsed}`, authorHandle: 'chartdata', authorName: 'chart data', authorAvatar: CHART_DATA_AVATAR, content: `${getArtistLabelForAlbum(entry.title)}'s '${entry.title}' to debut at #${entry.rank} on the Top R&B/Hip-Hop Albums chart with ${formatValue(entry.activity)} units first week (via @HITSDD).`, timestamp: 'Just now', likes: cdLikes, retweets: Math.floor(cdLikes / 8), replies: Math.floor(cdLikes / 30), views: cdLikes * 20, isVerified: true, media: entry.coverArt, headerMedia: getHeaderMediaForAlbum(entry.title), memberId: getMemberIdForAlbum(entry.title) });
          } else {
            let movementText = '';
            if (entry.lastWeek) {
              const diff = Math.abs(entry.lastWeek - entry.rank);
              if (entry.rank < entry.lastWeek) movementText = `rises ${diff} spots to #${entry.rank}`;
              else if (entry.rank > entry.lastWeek) movementText = `falls ${diff} spots to #${entry.rank}`;
              else movementText = `is stable at #${entry.rank}`;
            } else movementText = `re-enters the chart at #${entry.rank}`;
            const cdLikes = Math.floor(entry.activity / 80 + 300);
            updatedTweets.unshift({ id: `cd-rap200-status-${entry.albumId}-${totalDaysElapsed}`, authorHandle: 'chartdata', authorName: 'chart data', authorAvatar: CHART_DATA_AVATAR, content: `"${entry.title}" by ${getArtistLabelForAlbum(entry.title)} ${movementText} on this week's Top R&B/Hip-Hop Albums chart with ${formatValue(entry.activity)} units sold. (Peak: #${entry.peak}, Weeks: ${entry.weeksOnChart})`, timestamp: 'Just now', likes: cdLikes, retweets: Math.floor(cdLikes / 8), replies: Math.floor(cdLikes / 30), views: cdLikes * 20, isVerified: true, media: entry.coverArt, headerMedia: getHeaderMediaForAlbum(entry.title), memberId: getMemberIdForAlbum(entry.title) });
          }
        }
      });

      newRapChart.entries.forEach(entry => {
        if (entry.isPlayer) {
          let movementText = '';
          if (entry.weeksOnChart === 1) movementText = `debuts at #${entry.rank}`;
          else if (entry.lastWeek) {
            const diff = Math.abs(entry.lastWeek - entry.rank);
            if (entry.rank < entry.lastWeek) movementText = `rises ${diff} spots to #${entry.rank}`;
            else if (entry.rank > entry.lastWeek) movementText = `falls ${diff} spots to #${entry.rank}`;
            else movementText = `is stable at #${entry.rank}`;
          } else movementText = `re-enters the chart at #${entry.rank}`;
          const cdLikes = Math.floor(entry.points * 33 + 200);
          updatedTweets.unshift({ id: `cd-rap-status-${entry.songId}-${totalDaysElapsed}`, authorHandle: 'chartdata', authorName: 'chart data', authorAvatar: CHART_DATA_AVATAR, content: `"${entry.title}" by ${getArtistLabelForSong(entry.title)} ${movementText} on this week's Hot R&B/Hip-Hop Songs chart. (Peak: #${entry.peak}, Weeks: ${entry.weeksOnChart})`, timestamp: 'Just now', likes: cdLikes, retweets: Math.floor(cdLikes / 8), replies: Math.floor(cdLikes / 30), views: cdLikes * 20, isVerified: true, media: entry.coverArt, headerMedia: getHeaderMediaForSong(entry.title), memberId: getMemberIdForSong(entry.title) });
        }
      });
      
      newUkChart.entries.forEach(entry => { 
        if (entry.isPlayer) { 
          let movementText = ''; 
          if (entry.weeksOnChart === 1) movementText = `debuts at #${entry.rank}`; 
          else if (entry.lastWeek) { 
            const diff = Math.abs(entry.lastWeek - entry.rank); 
            if (entry.rank < entry.lastWeek) movementText = `rises ${diff} spots to #${entry.rank}`; 
            else if (entry.rank > entry.lastWeek) movementText = `falls ${diff} spots to #${entry.rank}`; 
            else movementText = `is stable at #${entry.rank}`; 
          } else movementText = `re-enters the chart at #${entry.rank}`; 
          const cdLikes = Math.floor(entry.points * 33 + 200); 
          updatedTweets.unshift({ id: `cd-uk-status-${entry.songId}-${totalDaysElapsed}`, authorHandle: 'chartdata', authorName: 'chart data', authorAvatar: CHART_DATA_AVATAR, content: `"${entry.title}" by ${getArtistLabelForSong(entry.title)} ${movementText} on this week's UK Singles Chart. (Peak: #${entry.peak}, Weeks: ${entry.weeksOnChart})`, timestamp: 'Just now', likes: cdLikes, retweets: Math.floor(cdLikes / 8), replies: Math.floor(cdLikes / 30), views: cdLikes * 20, isVerified: true, media: entry.coverArt, headerMedia: getHeaderMediaForSong(entry.title), memberId: getMemberIdForSong(entry.title) }); 

          const ukMatchingSong = processedSongs.find(s => s.id === entry.songId || s.title.toLowerCase() === entry.title.toLowerCase());
          const isUkSoloSong = ukMatchingSong?.memberId !== undefined || (artist.groupMembers && artist.groupMembers.length > 0 && ukMatchingSong?.artistName !== artist.name);
          const ukArtistLabel = getArtistLabelForSong(entry.title);
          const ukWeeklyStreams = Math.floor(entry.points * 14000);
          
          if (entry.weeksOnChart === 1 && entry.rank <= 10 && isUkSoloSong) {
            const ukTop10TweetId = `cd-uk-solo-top10-${entry.songId}-${totalDaysElapsed}`;
            if (!updatedTweets.some(t => t.id === ukTop10TweetId) && !(artist.tweets || []).some(t => t.id === ukTop10TweetId)) {
              const ukTop10Likes = Math.floor(entry.points * 40 + 3500);
              updatedTweets.unshift({
                id: ukTop10TweetId,
                authorHandle: 'chartdata',
                authorName: 'chart data',
                authorAvatar: CHART_DATA_AVATAR,
                content: `${ukArtistLabel} scores their first solo Top 10 hit on the UK Official Singles Chart with "${entry.title}" debuting at #${entry.rank}.`,
                timestamp: 'Just now',
                likes: ukTop10Likes,
                retweets: Math.floor(ukTop10Likes / 7),
                replies: Math.floor(ukTop10Likes / 25),
                views: ukTop10Likes * 20,
                isVerified: true,
                media: entry.coverArt,
                headerMedia: getHeaderMediaForSong(entry.title),
                memberId: getMemberIdForSong(entry.title)
              });
            }
          }

          // Official UK Singles Chart Top 10 Peaks Retrospective (Screenshot 2)
          // "the top 10 post for uk singles chart happens every time they get a new top 10 in the UK"
          const alreadyTop10InUK = (artist.ukSinglesHistory || []).some(h => 
            h.entries.some(e => (e.songId === entry.songId || e.title.toLowerCase() === entry.title.toLowerCase()) && e.rank <= 10)
          ) || milestones.includes(`uk-top10-career-${entry.songId}`) || (newAchievedMilestones || []).includes(`uk-top10-career-${entry.songId}`);

          if (entry.rank <= 10 && !alreadyTop10InUK) {
            newAchievedMilestones.push(`uk-top10-career-${entry.songId}`);
            const top10Map: Record<string, { title: string, peak: number, weeks: number }> = {};

            // Collect historical peaks
            (artist.ukSinglesHistory || []).forEach(h => {
              h.entries.forEach(e => {
                if (e.isPlayer && (e.peak <= 10 || e.rank <= 10)) {
                  const key = e.title.toLowerCase();
                  const peakVal = Math.min(e.peak || 99, e.rank || 99);
                  if (!top10Map[key] || peakVal < top10Map[key].peak) {
                    top10Map[key] = { title: e.title, peak: peakVal, weeks: Math.max(e.weeksOnChart, top10Map[key]?.weeks || 0) };
                  } else if (e.weeksOnChart > (top10Map[key]?.weeks || 0)) {
                    top10Map[key].weeks = e.weeksOnChart;
                  }
                }
              });
            });

            // Include current newUkChart entries
            newUkChart.entries.forEach(e => {
              if (e.isPlayer && (e.rank <= 10 || e.peak <= 10)) {
                const key = e.title.toLowerCase();
                const peakVal = Math.min(e.peak || 99, e.rank || 99);
                if (!top10Map[key] || peakVal < top10Map[key].peak) {
                  top10Map[key] = { title: e.title, peak: peakVal, weeks: Math.max(e.weeksOnChart, top10Map[key]?.weeks || 0) };
                } else if (e.weeksOnChart > (top10Map[key]?.weeks || 0)) {
                  top10Map[key].weeks = e.weeksOnChart;
                }
              }
            });

            // Ensure current entry is recorded
            const curKey = entry.title.toLowerCase();
            const curPeak = Math.min(entry.rank, entry.peak || entry.rank);
            if (!top10Map[curKey]) {
              top10Map[curKey] = { title: entry.title, peak: curPeak, weeks: entry.weeksOnChart };
            }

            const sortedTop10 = Object.values(top10Map).sort((a, b) => {
              if (a.peak !== b.peak) return a.peak - b.peak;
              return b.weeks - a.weeks;
            });

            const lines = sortedTop10.map(s => `#${s.peak} ${s.title} (${s.weeks} week${s.weeks === 1 ? '' : 's'})`);
            const content = `All of ${artist.name}’s Top 10 Peaks on the Official UK Singles Chart:\n\n${lines.join('\n')}`;
            const ukTop10Likes = Math.floor(artist.stats.followers / 25 + 24000);

            updatedTweets.unshift({
              id: `uk-top10-allpeaks-${entry.songId}-${totalDaysElapsed}`,
              authorHandle: 'chartdata',
              authorName: 'chart data',
              authorAvatar: CHART_DATA_AVATAR,
              content: content,
              timestamp: 'Just now',
              likes: ukTop10Likes,
              retweets: Math.floor(ukTop10Likes / 6),
              replies: Math.floor(ukTop10Likes / 20),
              views: ukTop10Likes * 28,
              isVerified: true,
              media: artist.profilePic,
              headerMedia: artist.headerPic || artist.profilePic,
              memberId: getMemberIdForSong(entry.title)
            });
          }

          // 1. “{Song Title}” earns the #1 highest new entry on the Weekly Top Songs UK Spotify chart this week, landing at #{Rank} ({Streams} weekly plays).
          if (entry.weeksOnChart === 1 && entry.rank <= 25) {
            const ukHighestNewEntryId = `cd-uk-weekly-highest-entry-${entry.songId}-${totalDaysElapsed}`;
            if (!updatedTweets.some(t => t.id === ukHighestNewEntryId) && !(artist.tweets || []).some(t => t.id === ukHighestNewEntryId)) {
              const weeklyEntryLikes = Math.floor(entry.points * 45 + 5000);
              updatedTweets.unshift({
                id: ukHighestNewEntryId,
                authorHandle: 'chartdata',
                authorName: 'chart data',
                authorAvatar: CHART_DATA_AVATAR,
                content: `“${entry.title}” earns the #1 highest new entry on the Weekly Top Songs UK Spotify chart this week, landing at #${entry.rank} (${ukWeeklyStreams.toLocaleString()} weekly plays).`,
                timestamp: 'Just now',
                likes: weeklyEntryLikes,
                retweets: Math.floor(weeklyEntryLikes / 6),
                replies: Math.floor(weeklyEntryLikes / 20),
                views: weeklyEntryLikes * 24,
                isVerified: true,
                media: entry.coverArt,
                headerMedia: getHeaderMediaForSong(entry.title),
                memberId: getMemberIdForSong(entry.title)
              });
            }
          }

          // 2. “{Song Title}” spends its {X}th consecutive week at #1 on the Weekly Top Songs UK Spotify chart.
          if (entry.rank === 1) {
            if (ukMatchingSong) {
              ukMatchingSong.ukWeeklyNo1Weeks = (ukMatchingSong.ukWeeklyNo1Weeks || 0) + 1;
              const weeksNo1 = ukMatchingSong.ukWeeklyNo1Weeks;
              const getOrdinal = (n: number) => {
                const s = ['th', 'st', 'nd', 'rd'];
                const v = n % 100;
                return n + (s[(v - 20) % 10] || s[v] || s[0]);
              };
              const weeklyNo1Id = `cd-uk-weekly-no1-${entry.songId}-${weeksNo1}-${totalDaysElapsed}`;
              const weeklyNo1Likes = Math.floor(entry.points * 55 + 10000);
              updatedTweets.unshift({
                id: weeklyNo1Id,
                authorHandle: 'chartdata',
                authorName: 'chart data',
                authorAvatar: CHART_DATA_AVATAR,
                content: `“${entry.title}” spends its ${getOrdinal(weeksNo1)} consecutive week at #1 on the Weekly Top Songs UK Spotify chart.`,
                timestamp: 'Just now',
                likes: weeklyNo1Likes,
                retweets: Math.floor(weeklyNo1Likes / 5),
                replies: Math.floor(weeklyNo1Likes / 15),
                views: weeklyNo1Likes * 28,
                isVerified: true,
                media: entry.coverArt,
                headerMedia: getHeaderMediaForSong(entry.title),
                memberId: getMemberIdForSong(entry.title)
              });
            }
          }

          // 3. “{Song Title}” generated over {Streams} streams in the UK this tracking week, making it a strong contender for #1 on the Official UK Singles Chart.
          if (entry.rank <= 5 && ukWeeklyStreams >= 700000) {
            const contenderId = `cd-uk-occ-contender-${entry.songId}-${totalDaysElapsed}`;
            if (!updatedTweets.some(t => t.id === contenderId) && !(artist.tweets || []).some(t => t.id === contenderId)) {
              const contenderLikes = Math.floor(entry.points * 40 + 4000);
              updatedTweets.unshift({
                id: contenderId,
                authorHandle: 'chartdata',
                authorName: 'chart data',
                authorAvatar: CHART_DATA_AVATAR,
                content: `“${entry.title}” generated over ${ukWeeklyStreams.toLocaleString()} streams in the UK this tracking week, making it a strong contender for #1 on the Official UK Singles Chart.`,
                timestamp: 'Just now',
                likes: contenderLikes,
                retweets: Math.floor(contenderLikes / 6),
                replies: Math.floor(contenderLikes / 20),
                views: contenderLikes * 25,
                isVerified: true,
                media: entry.coverArt,
                headerMedia: getHeaderMediaForSong(entry.title),
                memberId: getMemberIdForSong(entry.title)
              });
            }
          }
        } 
      });

      newUkAlbumChart.entries.forEach(entry => { 
        const formatValue = (v: number) => v >= 1000000 ? `${(v/1000000).toFixed(1).replace(/\.0$/, '')}M` : `${Math.floor(v/1000)}K`;
        if (entry.isPlayer) { 
          let movementText = ''; 
          if (entry.weeksOnChart === 1) movementText = `debuts at #${entry.rank}`; 
          else if (entry.lastWeek) { 
            const diff = Math.abs(entry.lastWeek - entry.rank); 
            if (entry.rank < entry.lastWeek) movementText = `rises ${diff} spots to #${entry.rank}`; 
            else if (entry.rank > entry.lastWeek) movementText = `falls ${diff} spots to #${entry.rank}`; 
            else movementText = `is stable at #${entry.rank}`; 
          } else movementText = `re-enters the chart at #${entry.rank}`; 
          const cdLikes = Math.floor(entry.activity / 50 + 200); 
          updatedTweets.unshift({ id: `cd-uk-album-status-${entry.albumId}-${totalDaysElapsed}`, authorHandle: 'chartdata', authorName: 'chart data', authorAvatar: CHART_DATA_AVATAR, content: `"${entry.title}" by ${getArtistLabelForAlbum(entry.title)} ${movementText} on this week's Official UK Albums Chart with ${formatValue(entry.activity)} units sold. (Peak: #${entry.peak}, Weeks: ${entry.weeksOnChart})`, timestamp: 'Just now', likes: cdLikes, retweets: Math.floor(cdLikes / 8), replies: Math.floor(cdLikes / 30), views: cdLikes * 20, isVerified: true, media: entry.coverArt, headerMedia: getHeaderMediaForAlbum(entry.title), memberId: getMemberIdForAlbum(entry.title) }); 
        } 
      });

      newCountryChart200.entries.forEach(entry => {
        const formatValue = (v: number) => v >= 1000000 ? `${(v/1000000).toFixed(1).replace(/\.0$/, '')}M` : `${Math.floor(v/1000)}K`;
        if (entry.isPlayer) {
          let movementText = '';
          if (entry.weeksOnChart === 1) movementText = `debuts at #${entry.rank}`;
          else if (entry.lastWeek) {
            const diff = Math.abs(entry.lastWeek - entry.rank);
            if (entry.rank < entry.lastWeek) movementText = `rises ${diff} spots to #${entry.rank}`;
            else if (entry.rank > entry.lastWeek) movementText = `falls ${diff} spots to #${entry.rank}`;
            else movementText = `is stable at #${entry.rank}`;
          } else movementText = `re-enters the chart at #${entry.rank}`;
          const cdLikes = Math.floor(entry.activity / 50 + 200);
          updatedTweets.unshift({ id: `cd-country200-status-${entry.albumId}-${totalDaysElapsed}`, authorHandle: 'chartdata', authorName: 'chart data', authorAvatar: CHART_DATA_AVATAR, content: `"${entry.title}" by ${getArtistLabelForAlbum(entry.title)} ${movementText} on this week's Top Country Albums chart with ${formatValue(entry.activity)} units sold. (Peak: #${entry.peak}, Weeks: ${entry.weeksOnChart})`, timestamp: 'Just now', likes: cdLikes, retweets: Math.floor(cdLikes / 8), replies: Math.floor(cdLikes / 30), views: cdLikes * 20, isVerified: true, media: entry.coverArt, headerMedia: getHeaderMediaForAlbum(entry.title), memberId: getMemberIdForAlbum(entry.title) });
        }
      });

      newCountryChart.entries.forEach(entry => {
        if (entry.isPlayer) {
          let movementText = '';
          if (entry.weeksOnChart === 1) movementText = `debuts at #${entry.rank}`;
          else if (entry.lastWeek) {
            const diff = Math.abs(entry.lastWeek - entry.rank);
            if (entry.rank < entry.lastWeek) movementText = `rises ${diff} spots to #${entry.rank}`;
            else if (entry.rank > entry.lastWeek) movementText = `falls ${diff} spots to #${entry.rank}`;
            else movementText = `is stable at #${entry.rank}`;
          } else movementText = `re-enters the chart at #${entry.rank}`;
          const cdLikes = Math.floor(entry.points * 50 + 150);
          updatedTweets.unshift({ id: `cd-country-status-${entry.songId}-${totalDaysElapsed}`, authorHandle: 'chartdata', authorName: 'chart data', authorAvatar: CHART_DATA_AVATAR, content: `"${entry.title}" by ${getArtistLabelForSong(entry.title)} ${movementText} on this week's Hot Country Songs chart. (Peak: #${entry.peak}, Weeks: ${entry.weeksOnChart})`, timestamp: 'Just now', likes: cdLikes, retweets: Math.floor(cdLikes / 8), replies: Math.floor(cdLikes / 30), views: cdLikes * 20, isVerified: true, media: entry.coverArt, headerMedia: getHeaderMediaForSong(entry.title), memberId: getMemberIdForSong(entry.title) });
        }
      });

      newRapChart200.entries.forEach(entry => {
        const formatValue = (v: number) => v >= 1000000 ? `${(v/1000000).toFixed(1).replace(/\.0$/, '')}M` : `${Math.floor(v/1000)}K`;
        if (entry.isPlayer) {
          let movementText = '';
          if (entry.weeksOnChart === 1) movementText = `debuts at #${entry.rank}`;
          else if (entry.lastWeek) {
            const diff = Math.abs(entry.lastWeek - entry.rank);
            if (entry.rank < entry.lastWeek) movementText = `rises ${diff} spots to #${entry.rank}`;
            else if (entry.rank > entry.lastWeek) movementText = `falls ${diff} spots to #${entry.rank}`;
            else movementText = `is stable at #${entry.rank}`;
          } else movementText = `re-enters the chart at #${entry.rank}`;
          const cdLikes = Math.floor(entry.activity / 50 + 200);
          updatedTweets.unshift({ id: `cd-rap200-status-${entry.albumId}-${totalDaysElapsed}`, authorHandle: 'chartdata', authorName: 'chart data', authorAvatar: CHART_DATA_AVATAR, content: `"${entry.title}" by ${getArtistLabelForAlbum(entry.title)} ${movementText} on this week's Top Rap Albums chart with ${formatValue(entry.activity)} units sold. (Peak: #${entry.peak}, Weeks: ${entry.weeksOnChart})`, timestamp: 'Just now', likes: cdLikes, retweets: Math.floor(cdLikes / 8), replies: Math.floor(cdLikes / 30), views: cdLikes * 20, isVerified: true, media: entry.coverArt, headerMedia: getHeaderMediaForAlbum(entry.title), memberId: getMemberIdForAlbum(entry.title) });
        }
      });

      newRapChart.entries.forEach(entry => {
        if (entry.isPlayer) {
          let movementText = '';
          if (entry.weeksOnChart === 1) movementText = `debuts at #${entry.rank}`;
          else if (entry.lastWeek) {
            const diff = Math.abs(entry.lastWeek - entry.rank);
            if (entry.rank < entry.lastWeek) movementText = `rises ${diff} spots to #${entry.rank}`;
            else if (entry.rank > entry.lastWeek) movementText = `falls ${diff} spots to #${entry.rank}`;
            else movementText = `is stable at #${entry.rank}`;
          } else movementText = `re-enters the chart at #${entry.rank}`;
          const cdLikes = Math.floor(entry.points * 50 + 150);
          updatedTweets.unshift({ id: `cd-rap-status-${entry.songId}-${totalDaysElapsed}`, authorHandle: 'chartdata', authorName: 'chart data', authorAvatar: CHART_DATA_AVATAR, content: `"${entry.title}" by ${getArtistLabelForSong(entry.title)} ${movementText} on this week's Hot Rap Songs chart. (Peak: #${entry.peak}, Weeks: ${entry.weeksOnChart})`, timestamp: 'Just now', likes: cdLikes, retweets: Math.floor(cdLikes / 8), replies: Math.floor(cdLikes / 30), views: cdLikes * 20, isVerified: true, media: entry.coverArt, headerMedia: getHeaderMediaForSong(entry.title), memberId: getMemberIdForSong(entry.title) });
        }
      });

      newCanadianAlbumChart.entries.forEach(entry => {
        const formatValue = (v: number) => v >= 1000000 ? `${(v/1000000).toFixed(1).replace(/\.0$/, '')}M` : `${Math.floor(v/1000)}K`;
        if (entry.isPlayer) {
          let movementText = '';
          if (entry.weeksOnChart === 1) movementText = `debuts at #${entry.rank}`;
          else if (entry.lastWeek) {
            const diff = Math.abs(entry.lastWeek - entry.rank);
            if (entry.rank < entry.lastWeek) movementText = `rises ${diff} spots to #${entry.rank}`;
            else if (entry.rank > entry.lastWeek) movementText = `falls ${diff} spots to #${entry.rank}`;
            else movementText = `is stable at #${entry.rank}`;
          } else movementText = `re-enters the chart at #${entry.rank}`;
          const cdLikes = Math.floor(entry.activity / 50 + 200);
          updatedTweets.unshift({ id: `cd-canadianalbums-status-${entry.albumId}-${totalDaysElapsed}`, authorHandle: 'chartdata', authorName: 'chart data', authorAvatar: CHART_DATA_AVATAR, content: `"${entry.title}" by ${getArtistLabelForAlbum(entry.title)} ${movementText} on this week's Billboard Canadian Albums chart with ${formatValue(entry.activity)} units. (Peak: #${entry.peak}, Weeks: ${entry.weeksOnChart})`, timestamp: 'Just now', likes: cdLikes, retweets: Math.floor(cdLikes / 8), replies: Math.floor(cdLikes / 30), views: cdLikes * 20, isVerified: true, media: entry.coverArt, headerMedia: getHeaderMediaForAlbum(entry.title), memberId: getMemberIdForAlbum(entry.title) });
        }
      });

      newCanadianHot100Chart.entries.forEach(entry => {
        if (entry.isPlayer) {
          let movementText = '';
          if (entry.weeksOnChart === 1) movementText = `debuts at #${entry.rank}`;
          else if (entry.lastWeek) {
            const diff = Math.abs(entry.lastWeek - entry.rank);
            if (entry.rank < entry.lastWeek) movementText = `rises ${diff} spots to #${entry.rank}`;
            else if (entry.rank > entry.lastWeek) movementText = `falls ${diff} spots to #${entry.rank}`;
            else movementText = `is stable at #${entry.rank}`;
          } else movementText = `re-enters the chart at #${entry.rank}`;
          const cdLikes = Math.floor(entry.points * 40 + 200);
          updatedTweets.unshift({ id: `cd-canadianhot100-status-${entry.songId}-${totalDaysElapsed}`, authorHandle: 'chartdata', authorName: 'chart data', authorAvatar: CHART_DATA_AVATAR, content: `"${entry.title}" by ${getArtistLabelForSong(entry.title)} ${movementText} on this week's Canadian Hot 100. (Peak: #${entry.peak}, Weeks: ${entry.weeksOnChart})`, timestamp: 'Just now', likes: cdLikes, retweets: Math.floor(cdLikes / 8), replies: Math.floor(cdLikes / 30), views: cdLikes * 20, isVerified: true, media: entry.coverArt, headerMedia: getHeaderMediaForSong(entry.title), memberId: getMemberIdForSong(entry.title) });
        }
      });

      // Career Peak Chart Data Tweets (Triggers when a climbing song achieves a new career peak beating previous catalog records)
      const triggerCareerPeakTweet = (
        chart: { entries: any[] },
        history: { entries: any[] }[],
        chartDisplayName: string,
        chartCode: string
      ) => {
        const artistHandle = (artist.name || '').replace(/\s+/g, '');
        
        // 1. Gather historical peak ranks for all player songs charted in previous weeks on this chart
        const historicalPeaksMap = new Map<string, { title: string; peak: number }>();
        (history || []).forEach(h => {
          (h.entries || []).forEach(e => {
            if (e.isPlayer && e.rank) {
              const key = e.songId || e.title;
              const currentBest = historicalPeaksMap.get(key);
              if (!currentBest || e.rank < currentBest.peak) {
                historicalPeaksMap.set(key, { title: e.title, peak: e.rank });
              }
            }
          });
        });

        // 2. Iterate through current week's entries
        chart.entries.forEach(entry => {
          if (!entry.isPlayer) return;

          // Exclude debuts (weeksOnChart === 1)
          if (entry.weeksOnChart === 1) return;

          // Exclude reaching #1 (handled by official #1 / Hot 100 leader banner)
          if (entry.rank === 1) return;

          // Must be rising / climbing to a new peak
          const lastWeekRank = entry.lastWeek;
          const isClimbing = lastWeekRank !== null && lastWeekRank !== undefined && entry.rank < lastWeekRank;
          if (!isClimbing) return;

          // What was this song's best peak prior to this week?
          const songKey = entry.songId || entry.title;
          const thisSongPriorHist = historicalPeaksMap.get(songKey);
          const thisSongPriorPeak = thisSongPriorHist ? thisSongPriorHist.peak : (lastWeekRank || 999);

          // If current rank isn't even beating this song's own prior peak, skip
          if (entry.rank >= thisSongPriorPeak) return;

          // Find the highest-charting OTHER song from previous catalog history
          let formerCatalogBestPeak = 999;
          let formerCatalogBestTitle = '';

          historicalPeaksMap.forEach((hist, key) => {
            if (key !== songKey) {
              if (hist.peak < formerCatalogBestPeak) {
                formerCatalogBestPeak = hist.peak;
                formerCatalogBestTitle = hist.title;
              }
            }
          });

          // Check if it hits a higher chart position than any previous song in the catalog
          if (formerCatalogBestPeak < 999 && entry.rank < formerCatalogBestPeak && thisSongPriorPeak >= formerCatalogBestPeak) {
            const tweetKey = `cd-career-peak-${chartCode}-${entry.songId || entry.title.replace(/\s+/g, '')}-${entry.rank}`;
            const alreadyTriggered = updatedTweets.some(t => t.id.startsWith(tweetKey));

            if (!alreadyTriggered) {
              const careerPeakLikes = Math.floor((entry.points || 100) * 55 + 3200);
              const peakMemberId = getMemberIdForSong(entry.title);
              const peakMember = (artist.groupMembers || []).find(m => m.id === peakMemberId);
              const peakArtistName = peakMember ? peakMember.name : artist.name;
              const peakArtistHandle = (peakArtistName || '').replace(/\s+/g, '');
              const peakHeaderMedia = peakMember ? (peakMember.avatar || artist.profilePic) : artist.profilePic;

              updatedTweets.unshift({
                id: `${tweetKey}-${totalDaysElapsed}`,
                authorHandle: 'chartdata',
                authorName: 'chart data',
                authorAvatar: CHART_DATA_AVATAR,
                content: `.@${peakArtistHandle}'s "${entry.title}" rises to a new peak of #${entry.rank} on the ${chartDisplayName}.\n\nIt now marks ${peakArtistName}'s highest-charting song of their career, surpassing "${formerCatalogBestTitle}" (#${formerCatalogBestPeak}).`,
                timestamp: 'Just now',
                likes: careerPeakLikes,
                retweets: Math.floor(careerPeakLikes / 4.5),
                replies: Math.floor(careerPeakLikes / 7.5),
                views: careerPeakLikes * 28,
                isVerified: true,
                media: entry.coverArt,
                headerMedia: peakHeaderMedia,
                memberId: peakMember?.id,
                peakBadge: entry.rank,
              });
            }
          }
        });
      };

      triggerCareerPeakTweet(newChart, artist.billboardHistory || [], 'Billboard Hot 100', 'hot100');
      triggerCareerPeakTweet(newUkChart, artist.ukSinglesHistory || [], 'UK Official Singles', 'uk');
      triggerCareerPeakTweet(newGlobalChart, artist.billboardGlobalHistory || [], 'Global 200', 'global200');
      triggerCareerPeakTweet(newGlobalExclUsChart, artist.billboardGlobalExclUsHistory || [], 'Billboard Global Excl. U.S.', 'globalexclus');
      triggerCareerPeakTweet(newRapChart, artist.billboardRapHistory || [], 'Hot Rap Songs', 'rap100');
      triggerCareerPeakTweet(newCanadianHot100Chart, artist.canadianHot100History || [], 'Billboard Canadian Hot 100', 'canadianhot100');

      // 4. The "Four-Crown All-Kill" Simultaneous #1 Domination
      const isHot100No1 = newChart.entries[0]?.isPlayer;
      const isBB200No1 = newChart200.entries[0]?.isPlayer;
      const isGlobal200No1 = newGlobalChart.entries[0]?.isPlayer;

      if (isHot100No1 && isBB200No1 && isGlobal200No1) {
        const topSongTitle = newChart.entries[0].title;
        const topAlbumTitle = newChart200.entries[0].title;
        const tweetKey = `cd-bb-grandslam-${topSongTitle.replace(/\s+/g, '')}-${topAlbumTitle.replace(/\s+/g, '')}`;
        const alreadyTriggered = updatedTweets.some(t => t.id.startsWith(tweetKey));

        if (!alreadyTriggered) {
          const slamLikes = 45000 + Math.floor(artist.stats.followers * 0.05);
          const artistHandle = (artist.name || '').replace(/\s+/g, '');
          updatedTweets.unshift({
            id: `${tweetKey}-${totalDaysElapsed}`,
            authorHandle: 'chartdata',
            authorName: 'chart data',
            authorAvatar: CHART_DATA_AVATAR,
            content: `.@${artistHandle} officially achieves the rare Chart Grand Slam this week on Billboard:\n\n• #1 Billboard 200 ('${topAlbumTitle}')\n• #1 Hot 100 ("${topSongTitle}")\n• #1 Global 200 ("${topSongTitle}")\n• #1 Artist 100\n\nThey are the first act to accomplish this feat this year.`,
            timestamp: 'Just now',
            likes: slamLikes,
            retweets: Math.floor(slamLikes / 4),
            replies: Math.floor(slamLikes / 10),
            views: slamLikes * 30,
            isVerified: true,
            media: newChart.entries[0].coverArt || newChart200.entries[0].coverArt,
            headerMedia: artist.profilePic
          });
        }
      }

      // 5. Full Album Occupations (The Billboard Hot 100 Takeover)
      // Check if all tracks from an album are charting simultaneously inside the top 40 on the US Billboard Hot 100
      const albumProjectGroups = new Map<string, { title: string; totalTracks: number; coverArt: string }>();
      processedSongs.forEach(s => {
        const isAlbumType = s.releaseType === ReleaseType.ALBUM || s.releaseType === ReleaseType.EP || s.releaseType === ReleaseType.DELUXE || s.releaseType === ReleaseType.MIXTAPE || s.releaseType === ReleaseType.COLLAB_ALBUM;
        if (isAlbumType && s.projectTitle) {
          const canonical = s.projectTitle.replace(' (Deluxe)', '').trim();
          const existing = albumProjectGroups.get(canonical);
          if (existing) {
            existing.totalTracks += 1;
            if (!existing.coverArt && s.coverArt) existing.coverArt = s.coverArt;
          } else {
            albumProjectGroups.set(canonical, {
              title: canonical,
              totalTracks: 1,
              coverArt: s.coverArt || ''
            });
          }
        }
      });

      albumProjectGroups.forEach((proj, projTitle) => {
        // Must have at least 3 tracks to be an album takeover
        if (proj.totalTracks >= 3) {
          const songsForThisAlbum = processedSongs.filter(s => s.projectTitle && s.projectTitle.replace(' (Deluxe)', '').trim().toLowerCase() === projTitle.toLowerCase());
          const songTitlesSet = new Set(songsForThisAlbum.map(s => s.title.toLowerCase()));
          const chartingInTop40 = newChart.entries.filter(e => e.isPlayer && e.rank <= 40 && songTitlesSet.has(e.title.toLowerCase()));

          if (chartingInTop40.length >= proj.totalTracks) {
            const takeoverId = `cd-hot100-takeover-${projTitle.replace(/\s+/g, '-').toLowerCase()}-${totalDaysElapsed}`;
            const alreadyPostedTakeover = updatedTweets.some(t => t.id.startsWith(`cd-hot100-takeover-${projTitle.replace(/\s+/g, '-').toLowerCase()}`));
            if (!alreadyPostedTakeover) {
              const takeoverLikes = Math.floor(35000 + Math.random() * 15000 + (artist.stats.followers * 0.05));
              const albumArtistLabel = getArtistLabelForAlbum(projTitle);
              updatedTweets.unshift({
                id: takeoverId,
                authorHandle: 'chartdata',
                authorName: 'chart data',
                authorAvatar: CHART_DATA_AVATAR,
                content: `All ${proj.totalTracks} tracks from ${albumArtistLabel}'s '${projTitle}' are charting simultaneously inside the top 40 on the US Billboard Hot 100 this week.`,
                timestamp: 'Just now',
                likes: takeoverLikes,
                retweets: Math.floor(takeoverLikes / 5),
                replies: Math.floor(takeoverLikes / 15),
                views: takeoverLikes * 28,
                isVerified: true,
                media: proj.coverArt || getHeaderMediaForAlbum(projTitle),
                headerMedia: getHeaderMediaForAlbum(projTitle),
                memberId: getMemberIdForAlbum(projTitle)
              });
            }
          }
        }
      });
      
      updatedBillboardHistory.push(newChart);
      updatedBillboard200History.push(newChart200);
      updatedBillboardAlternativeHistory.push(newAltChart);
      updatedBillboardAlternative200History.push(newAltChart200);
      updatedBillboardRapHistory.push(newRapChart);
      updatedBillboardRap200History.push(newRapChart200);
      updatedBillboardCountryHistory.push(newCountryChart);
      updatedBillboardCountry200History.push(newCountryChart200);
      updatedBillboardGlobalHistory.push(newGlobalChart);
      updatedBillboardGlobalExclUsHistory.push(newGlobalExclUsChart);
      updatedUkSinglesHistory.push(newUkChart);
      updatedUkAlbumsHistory.push(newUkAlbumChart);
      updatedBillboardKoreaHistory.push(newKoreaChart);
      updatedCircleDigitalHistory.push(newCircleDigitalChart);
      updatedCircleAlbumHistory.push(newCircleAlbumChart);
      updatedCanadianHot100History.push(newCanadianHot100Chart);
      updatedCanadianAlbumsHistory.push(newCanadianAlbumChart);
      lastBBUpdate = totalDaysElapsed;

    }

    // Instagram Growth
    const updatedInstagramPosts = (artist.instagramPosts || []).map(post => {
      // Realistic like gain based on followers and time since posting
      const followers = artist.stats.instagramFollowers || 0;
      
      // Determine post age in days
      let daysOld = 1;
      if (post.time.endsWith('d')) {
        daysOld = parseInt(post.time) || 1;
      } else if (post.time.endsWith('w')) {
        daysOld = (parseInt(post.time) || 1) * 7;
      }

      // Like velocity decreases as the post gets older
      const velocityMultiplier = Math.max(0.01, 1 / Math.pow(daysOld, 1.5));
      
      // Base engagement rate is typically 2-5% of followers for active accounts
      const baseEngagement = followers * (0.02 + Math.random() * 0.03);
      
      // Daily gain is a fraction of base engagement, decaying over time
      const likeGain = Math.floor(baseEngagement * velocityMultiplier * (0.5 + Math.random() * 0.5));
      
      // Update time string to reflect days passing
      let newTime = post.time;
      if (newTime.endsWith('m') || newTime.endsWith('h')) {
        newTime = '1d';
      } else if (newTime.endsWith('d')) {
        const days = parseInt(newTime) || 1;
        if (days >= 6) {
          newTime = '1w';
        } else {
          newTime = `${days + 1}d`;
        }
      } else if (newTime.endsWith('w')) {
        const weeks = parseInt(newTime) || 1;
        // Every 7 days, increment week
        if (totalDaysElapsed % 7 === 0) {
           newTime = `${weeks + 1}w`;
        }
      }

      // Randomly add comments, more likely if the post is newer
      let newComments = [...post.comments];
      const commentChance = Math.max(0.1, 0.8 - (daysOld * 0.1));
      
      if (Math.random() < commentChance) {
        const mockUsernames = ['vibe_check', 'daily_music', 'artist_fan', 'legendary', 'hype_beast', 'music_critic', 'chart_watcher', 'fan_club_prez', 'sound_wave', 'pop_craze', 'rap_daily', 'indie_head', 'stan_account_123', 'music_lover99'];
        const mockTexts = [
          'This is fire! 🔥', 
          'Legendary status 👑', 
          'Keep going!', 
          'Best artist out right now', 
          'Need this on Spotify ASAP',
          'The production on this is insane',
          'A masterpiece 💎',
          'Obsessed with this 💖',
          'On repeat all day!',
          'Drop the album already!! 😭',
          'Tour dates when?? 👀',
          'Iconic.',
          'You never miss 🎯',
          'Aesthetic on point ✨'
        ];
        const randomUser = mockUsernames[Math.floor(Math.random() * mockUsernames.length)];
        const randomText = mockTexts[Math.floor(Math.random() * mockTexts.length)];
        
        newComments.unshift({
          id: `c-${Date.now()}-${Math.random()}`,
          username: randomUser,
          avatar: `https://picsum.photos/seed/${randomUser}/100/100`,
          text: randomText,
          time: '1m',
          likes: Math.floor(Math.random() * (followers * 0.001 + 10))
        });
        
        // Keep comments array from getting too massive
        if (newComments.length > 50) {
          newComments = newComments.slice(0, 50);
        }
      }

      return {
        ...post,
        likes: post.likes + likeGain,
        views: post.postType === 'Reel' ? (post.views || 0) + likeGain * Math.floor(Math.random() * 5 + 5) : undefined,
        time: newTime,
        comments: newComments
      };
    });

    // Handle Reel Virality
    updatedInstagramPosts.forEach(post => {
      if (post.postType === 'Reel' && post.linkedProjectId && Math.random() < 0.05) { // 5% chance per day for a reel to go viral
        const viralTweetId = `viral-reel-${post.id}`;
        if (!updatedTweets.some(t => t.id.startsWith(viralTweetId))) {
          // Add a tweet about it going viral on Reels
          const linkedSong = artist.songs.find(s => s.id === post.linkedProjectId);
          if (linkedSong) {
            const songMemberId = getMemberIdForSong(linkedSong.title) || linkedSong.memberId;
            const songMember = (artist.groupMembers || []).find(m => m.id === songMemberId || m.name === linkedSong.artistName);
            const songArtistName = songMember ? songMember.name : (linkedSong.artistName || artist.name);
            const songHeaderMedia = songMember ? (songMember.avatar || artist.profilePic) : artist.profilePic;

            const viralTweet = {
              id: `${viralTweetId}-${Date.now()}`,
              authorHandle: 'PopBase',
              authorName: 'Pop Base',
              authorAvatar: POP_BASE_AVATAR,
              content: `${songArtistName}'s song "${linkedSong.title}" is currently going viral on Instagram Reels! 📈`,
              timestamp: 'Just now',
              likes: Math.floor(artist.stats.followers * 0.01),
              retweets: Math.floor(artist.stats.followers * 0.002),
              replies: Math.floor(artist.stats.followers * 0.001),
              views: Math.floor(artist.stats.followers * 0.05),
              isVerified: true,
              media: post.image,
              headerMedia: songHeaderMedia,
              memberId: songMemberId
            };
            updatedTweets.unshift(viralTweet);
          }
        }
      }
    });

    // YOUTUBE MILESTONES & SOCIAL POSTS
    const formatDebutViews = (num: number) => {
      if (num >= 1000000) {
        return (num / 1000000).toFixed(1).replace(/\.0$/, '') + 'M';
      }
      if (num >= 1000) {
        return (num / 1000).toFixed(0) + 'K';
      }
      return num.toLocaleString();
    };

    const nextDateObj = { day: nextDay, month: nextMonth, year: nextYear };
    let dailyNewVideoViewsTotal = 0;

    const updatedYouTubeVideos = (artist.youtubeVideos || []).map(video => {
      const song = processedSongs.find(s => s.id === video.songId) || artist.songs.find(s => s.id === video.songId);
      const songSlug = (song?.title || "video").toLowerCase().replace(/[^a-z0-9]/g, '');
      const ytSongMemberId = song ? (getMemberIdForSong(song.title) || song.memberId) : video.memberId;
      const ytSongMember = (artist.groupMembers || []).find(m => m.id === ytSongMemberId || m.name === song?.artistName);
      const ytArtistName = ytSongMember ? ytSongMember.name : (song?.artistName || artist.name);
      const ytHeaderMedia = ytSongMember ? (ytSongMember.avatar || artist.profilePic) : artist.profilePic;
      const coverArt = video.thumbnail || song?.coverArt || ytHeaderMedia;
      
      const curTotal = toRealCalendarDays({ year: nextYear, month: nextMonth, day: nextDay });
      const upTotal = toRealCalendarDays(video.uploadDate);
      const daysSinceUpload = Math.max(0, curTotal - upTotal);

      // Compute current views using the shared realistic YouTube formula
      const prevViews = Math.max(0, video.views || 0);
      const mvForSong = (artist.youtubeVideos || []).find(v => v.songId === video.songId && v.type === "Official Music Video");
      const effectiveMvForChild = mvForSong
        ? {
            ...mvForSong,
            views: Math.max(
              mvForSong.views || 0,
              computeYouTubeVideoViews(mvForSong, artist, song, undefined, nextDateObj)
            ),
          }
        : undefined;

      const currentViews = computeYouTubeVideoViews(
        video,
        artist,
        song,
        effectiveMvForChild,
        nextDateObj
      );
      const updatedViews = Math.max(prevViews, currentViews);
      dailyNewVideoViewsTotal += Math.max(0, updatedViews - prevViews);

      let fullDayDebutViews = video.debutViews;

      if (video.type === "Official Music Video") {
        const real24hViews = computeMvDay1Views(video, song, nextDateObj, true);

        if (daysSinceUpload === 1) {
          // Exactly 1 full day has passed: lock in the real 24-hour debut views once (no 50K minimum)
          fullDayDebutViews = (video.debutViews && video.debutViews > 0)
            ? video.debutViews
            : Math.max(updatedViews, real24hViews);
        } else if (daysSinceUpload > 1) {
          // Never overwrite already-locked debutViews with later lifetime song.streams!
          fullDayDebutViews = (video.debutViews && video.debutViews > 0)
            ? video.debutViews
            : real24hViews;
        } else {
          fullDayDebutViews = undefined;
        }
      }

      // Official Music Video 24-Hour Debut Post (after a full day: when video comes out and the next day)
      if (video.type === "Official Music Video" && daysSinceUpload >= 1 && daysSinceUpload <= 3) {
        const mvDebutViews = fullDayDebutViews || Math.max(video.debutViews || 0, updatedViews);
        const tweetId = `pb-yt-mv-24h-${video.id}`;
        const cdTweetId = `cd-yt-mv-debut-${video.id}`;
        const alreadyTweeted = updatedTweets.some(t => t.id === tweetId || t.id === cdTweetId) || 
                               (artist.tweets || []).some(t => t.id === tweetId || t.id === cdTweetId) || 
                               (newAchievedMilestones || []).includes(tweetId) ||
                               (newAchievedMilestones || []).includes(cdTweetId);

        if (!alreadyTweeted) {
          newAchievedMilestones.push(tweetId);
          newAchievedMilestones.push(cdTweetId);

          const viewsFormatted = formatDebutViews(mvDebutViews);
          const isTrending1 = mvDebutViews >= 4500000;
          const trendingStr = isTrending1 ? ", trending at #1 worldwide." : ", trending worldwide.";
          const pbLikes = Math.floor(mvDebutViews / 900 + 4000);
          const cleanTitle = song?.title || video.title.replace(/\s*\(Official Music Video\).*/i, '').replace(/\s*\(Official Video\).*/i, '');

          // Pop Base 24-hour debut post
          updatedTweets.unshift({
            id: tweetId,
            authorHandle: 'PopBase',
            authorName: 'Pop Base',
            authorAvatar: POP_BASE_AVATAR,
            content: `${ytArtistName}'s "${cleanTitle}" music video earned over ${viewsFormatted} views in its first 24 hours on YouTube${trendingStr}\n\nyoutu.be/${songSlug}_mv`,
            timestamp: 'Just now',
            likes: pbLikes,
            retweets: Math.floor(pbLikes / 5),
            replies: Math.floor(pbLikes / 20),
            views: pbLikes * 20,
            isVerified: true,
            media: coverArt,
            headerMedia: ytHeaderMedia,
            memberId: ytSongMemberId,
            aspectRatio: '16/9'
          });

          // chart data 24-hour debut post
          const cdLikes = Math.floor(mvDebutViews / 1000 + 3500);
          updatedTweets.unshift({
            id: cdTweetId,
            authorHandle: 'chartdata',
            authorName: 'chart data',
            authorAvatar: CHART_DATA_AVATAR,
            content: `"${cleanTitle}" by ${ytArtistName} officially debuts with ${viewsFormatted} views on YouTube in its first 24 hours.\n\nyoutu.be/${songSlug}_mv`,
            timestamp: 'Just now',
            likes: cdLikes,
            retweets: Math.floor(cdLikes / 6),
            replies: Math.floor(cdLikes / 25),
            views: cdLikes * 25,
            isVerified: true,
            media: coverArt,
            headerMedia: ytHeaderMedia,
            memberId: ytSongMemberId,
            aspectRatio: '16/9'
          });
        }
      }

      // 1. Official Music Video Milestones (10M / 20M views)
      if (video.type === "Official Music Video") {
        const milestones = [
          { value: 20000000, label: "20M" },
          { value: 10000000, label: "10M" }
        ];
        for (const m of milestones) {
          if (currentViews >= m.value) {
            const tweetId = `cd-yt-fastest-${m.label}-${video.id}`;
            const alreadyTweeted = updatedTweets.some(t => t.id === tweetId) || (artist.tweets || []).some(t => t.id === tweetId) || (newAchievedMilestones || []).includes(tweetId);
            if (!alreadyTweeted) {
              newAchievedMilestones.push(tweetId);
              const artistGroup = artist.mainGenre === 'K-Pop' ? 'Girl Group' : (artist.stats.followers < 1000000 ? 'Debut Artist' : 'Soloist');
              const likes = Math.floor(currentViews / 800 + 4000);
              updatedTweets.unshift({
                id: tweetId,
                authorHandle: 'chartdata',
                authorName: 'chart data',
                authorAvatar: CHART_DATA_AVATAR,
                content: `"${song?.title || video.title}" by ${ytArtistName} becomes the fastest music video by a ${artistGroup} to surpass ${m.label} views on YouTube in ${nextYear}.\n\nyoutu.be/${songSlug}_mv`,
                timestamp: 'Just now',
                likes: likes,
                retweets: Math.floor(likes / 6),
                replies: Math.floor(likes / 25),
                views: likes * 22,
                isVerified: true,
                media: coverArt,
                headerMedia: ytHeaderMedia,
                memberId: ytSongMemberId,
                aspectRatio: '16/9'
              });
              break;
            }
          }
        }
      }

      // 2. Choreography Version 24-Hour Milestone
      if (video.type === "Choreography Version" && daysSinceUpload === 1 && currentViews >= 3000000) {
        const tweetId = `pb-yt-choreo-24h-${video.id}`;
        const alreadyTweeted = updatedTweets.some(t => t.id === tweetId) || (artist.tweets || []).some(t => t.id === tweetId) || (newAchievedMilestones || []).includes(tweetId);
        if (!alreadyTweeted) {
          newAchievedMilestones.push(tweetId);
          const viewsMillions = (currentViews / 1000000).toFixed(1).replace(/\.0$/, '');
          const isTrending1 = currentViews >= 4500000;
          const trendingStr = isTrending1 ? ", trending at #1 worldwide." : ", trending worldwide.";
          const likes = Math.floor(currentViews / 1000 + 2500);
          updatedTweets.unshift({
            id: tweetId,
            authorHandle: 'PopBase',
            authorName: 'Pop Base',
            authorAvatar: POP_BASE_AVATAR,
            content: `${ytArtistName}'s "${song?.title || video.title}" MV (Choreography Ver.) earns over ${viewsMillions}M views in its first 24 hours on YouTube${trendingStr}\n\nyoutu.be/${songSlug}_choreo`,
            timestamp: 'Just now',
            likes: likes,
            retweets: Math.floor(likes / 5),
            replies: Math.floor(likes / 20),
            views: likes * 18,
            isVerified: true,
            media: coverArt,
            headerMedia: ytHeaderMedia,
            memberId: ytSongMemberId,
            aspectRatio: '16/9'
          });
        }
      }

      // 3. Performance Video Milestones (5M / 10M views)
      if (video.type === "Performance Video") {
        const perfMilestones = [
          { value: 10000000, label: "10M" },
          { value: 5000000, label: "5M" }
        ];
        for (const m of perfMilestones) {
          if (currentViews >= m.value) {
            const tweetId = `pb-yt-perf-${m.label}-${video.id}`;
            const alreadyTweeted = updatedTweets.some(t => t.id === tweetId) || (artist.tweets || []).some(t => t.id === tweetId) || (newAchievedMilestones || []).includes(tweetId);
            if (!alreadyTweeted) {
              newAchievedMilestones.push(tweetId);
              const likes = Math.floor(currentViews / 1200 + 2000);
              updatedTweets.unshift({
                id: tweetId,
                authorHandle: 'PopBase',
                authorName: 'Pop Base',
                authorAvatar: POP_BASE_AVATAR,
                content: `${ytArtistName}'s "${song?.title || video.title}" (Performance Video) surpasses ${m.label} views on YouTube!\n\nyoutu.be/${songSlug}_perf`,
                timestamp: 'Just now',
                likes: likes,
                retweets: Math.floor(likes / 6),
                replies: Math.floor(likes / 22),
                views: likes * 15,
                isVerified: true,
                media: coverArt,
                headerMedia: ytHeaderMedia,
                memberId: ytSongMemberId,
                aspectRatio: '16/9'
              });
              break;
            }
          }
        }
      }

      return {
        ...video,
        views: updatedViews,
        debutViews: fullDayDebutViews || video.debutViews
      };
    });

    // Realistic daily YouTube subscriber gain tied to actual new video views + modest stream discovery
    const totalDailyActiveStreamsForYt =
      dailyStreamsTotal +
      dailyAppleMusicStreamsTotal +
      dailyAmazonMusicStreamsTotal +
      dailyYoutubeMusicStreamsTotal;
    const isIndieRookieForYt =
      (!artist.contract || artist.contract.labelName === 'Independent') &&
      (artist.stats.followers || 0) < 150000;
    const ytSubGainToday = computeDailyYoutubeSubGain({
      dailyNewVideoViews: dailyNewVideoViewsTotal,
      dailyYoutubeMusicStreams: dailyYoutubeMusicStreamsTotal,
      totalDailyActiveStreams: totalDailyActiveStreamsForYt,
      currentSubs: newYoutubeSubs || 0,
      rookieSocialPacing: isIndieRookieForYt ? 0.55 : 1.0,
    });
    newYoutubeSubs = Math.max(0, (newYoutubeSubs || 0) + ytSubGainToday);

    // 4. Channel Subscriber Milestones (1M, 5M, 10M, 20M, 50M, 100M)
    const ytSubs = newYoutubeSubs || 0;
    const subMilestones = [
      { value: 100000000, label: "100M" },
      { value: 50000000, label: "50M" },
      { value: 20000000, label: "20M" },
      { value: 10000000, label: "10M" },
      { value: 5000000, label: "5M" },
      { value: 1000000, label: "1M" }
    ];
    for (const sm of subMilestones) {
      if (ytSubs >= sm.value) {
        const tweetId = `pb-yt-subs-${sm.label}`;
        const alreadyTweeted = updatedTweets.some(t => t.id === tweetId) || (artist.tweets || []).some(t => t.id === tweetId) || (newAchievedMilestones || []).includes(tweetId);
        if (!alreadyTweeted) {
          newAchievedMilestones.push(tweetId);
          const likes = Math.floor(ytSubs / 2000 + 5000);
          const channelHandle = artist.name.toLowerCase().replace(/[^a-z0-9]/g, '');
          updatedTweets.unshift({
            id: tweetId,
            authorHandle: 'PopBase',
            authorName: 'Pop Base',
            authorAvatar: POP_BASE_AVATAR,
            content: `${artist.name} has officially surpassed ${sm.label} subscribers on their official YouTube channel!\n\nyoutube.com/@${channelHandle}`,
            timestamp: 'Just now',
            likes: likes,
            retweets: Math.floor(likes / 6),
            replies: Math.floor(likes / 20),
            views: likes * 25,
            isVerified: true,
            media: artist.profilePic,
            headerMedia: artist.headerPic || artist.profilePic
          });
          break;
        }
      }
    }

    // 5. CHART DATA: Top 10 Biggest 24-Hour YouTube Music Video Debuts
    const allOfficialMVs = updatedYouTubeVideos.filter(v => v.type === "Official Music Video");
    if (allOfficialMVs.length > 0) {
      const getDebutViews = (video: YouTubeVideo): number => {
        if (video.debutViews && video.debutViews > 0) {
          return video.debutViews;
        }

        const song = processedSongs.find(s => s.id === video.songId) || artist.songs.find(s => s.id === video.songId);
        return computeMvDay1Views(video, song, nextDateObj, true);
      };

      const isGroup = Boolean(artist.groupMembers && artist.groupMembers.length > 0);
      const curTotalDays = toRealCalendarDays({ year: nextYear, month: nextMonth, day: nextDay });

      const processMVDebutList = (mvs: YouTubeVideo[], entityName: string, entityAvatar: string | null, entityMemberId?: string) => {
        if (mvs.length === 0) return;
        const sortedMVs = [...mvs].map(v => {
          const song = processedSongs.find(s => s.id === v.songId) || artist.songs.find(s => s.id === v.songId);
          const cleanTitle = song?.title || v.title.replace(/\s*\(Official Music Video\).*/i, '').replace(/\s*\(Official Video\).*/i, '');
          return {
            video: v,
            id: v.id,
            title: cleanTitle,
            debutViews: getDebutViews(v)
          };
        }).sort((a, b) => b.debutViews - a.debutViews);

        const top10 = sortedMVs.slice(0, 10);

        const newlyEntered = top10.find(item => {
          const milestoneKey = `cd-yt-top10-debut-${item.id}`;
          const alreadyRecorded = (artist.achievedMilestones || []).includes(milestoneKey) || newAchievedMilestones.includes(milestoneKey);
          if (alreadyRecorded) return false;

          const upTotalDays = toRealCalendarDays(item.video.uploadDate);
          const daysSince = Math.max(0, curTotalDays - upTotalDays);
          return daysSince >= 1 && daysSince <= 3;
        });

        if (newlyEntered) {
          const milestoneKey = `cd-yt-top10-debut-${newlyEntered.id}`;
          newAchievedMilestones.push(milestoneKey);

          const tweetLines = top10.map((item, idx) => `${idx + 1}. "${item.title}" — ${formatDebutViews(item.debutViews)}`);
          const tweetContent = `Biggest 24-hour music video debuts by ${entityName} on YouTube:\n\n${tweetLines.join('\n')}`;
          const tweetId = `cd-yt-top10-debuts-${newlyEntered.id}-${totalDaysElapsed}`;
          const likes = Math.floor(newlyEntered.debutViews / 800 + 9500);

          updatedTweets.unshift({
            id: tweetId,
            authorHandle: 'chartdata',
            authorName: 'chart data',
            authorAvatar: CHART_DATA_AVATAR,
            content: tweetContent,
            timestamp: 'Just now',
            likes: likes,
            retweets: Math.floor(likes / 5),
            replies: Math.floor(likes / 22),
            views: likes * 25,
            isVerified: true,
            media: 'https://leccofm.it/wp-content/uploads/2023/07/3399771-youtube-icon-editoriale-vettore-gratuito-vettoriale-1024x1024.jpg',
            headerMedia: entityAvatar || artist.profilePic,
            memberId: entityMemberId
          });
        }
      };

      if (isGroup) {
        // Group MVs only
        const groupMVs = allOfficialMVs.filter(v => {
          const song = processedSongs.find(s => s.id === v.songId) || artist.songs.find(s => s.id === v.songId);
          return !v.memberId && (!song?.memberId) && (!song?.artistName || song.artistName === artist.name);
        });
        processMVDebutList(groupMVs, artist.name, artist.profilePic, undefined);

        // Solo member MVs
        (artist.groupMembers || []).forEach(member => {
          const memberMVs = allOfficialMVs.filter(v => {
            const song = processedSongs.find(s => s.id === v.songId) || artist.songs.find(s => s.id === v.songId);
            return v.memberId === member.id || song?.memberId === member.id || song?.artistName === member.name;
          });
          processMVDebutList(memberMVs, member.name, member.avatar, member.id);
        });
      } else {
        processMVDebutList(allOfficialMVs, artist.name, artist.profilePic, undefined);
      }
    }

    // BIG PLAYLIST PLACEMENT CHART DATA TWEETS (>= 10M reach)
    (artist.playlistPlacements || []).forEach(placement => {
      const BIG_PLAYLISTS_META: Record<string, { reach: number; name: string }> = {
        "Today's Top Hits": { reach: 35000000, name: "Today's Top Hits" },
        "RapCaviar": { reach: 15500000, name: "RapCaviar" },
        "Hot Hits USA": { reach: 22500000, name: "Hot Hits USA" },
        "Hot Hits UK": { reach: 15000000, name: "Hot Hits UK" },
        "Just Hits": { reach: 18000000, name: "Just Hits" },
        "HOT GIRL SUMMER": { reach: 16500000, name: "HOT GIRL SUMMER" },
        "New Music Friday": { reach: 16500000, name: "New Music Friday" },
        "Pop Rising": { reach: 16800000, name: "Pop Rising" },
        "Big on the internet": { reach: 14400000, name: "Big on the internet" },
        "Hot girl shit": { reach: 13800000, name: "Hot girl shit" }
      };

      const meta = BIG_PLAYLISTS_META[placement.playlistName];
      if (meta && meta.reach >= 10000000) {
        const tweetId = `chartdata-playlist-${placement.songId}-${placement.playlistName.toLowerCase().replace(/[^a-z0-9]/g, '')}`;
        const alreadyTweeted = updatedTweets.some(t => t.id === tweetId) || (artist.tweets || []).some(t => t.id === tweetId) || (newAchievedMilestones || []).includes(tweetId);
        if (!alreadyTweeted) {
          newAchievedMilestones.push(tweetId);
          const song = processedSongs.find(s => s.id === placement.songId) || artist.songs.find(s => s.id === placement.songId);
          const songTitle = song ? `"${song.title}"` : 'A new track';
          const plMemberId = song ? (getMemberIdForSong(song.title) || song.memberId) : undefined;
          const plMember = (artist.groupMembers || []).find(m => m.id === plMemberId || m.name === song?.artistName);
          const plArtistName = plMember ? plMember.name : artist.name;
          const plMedia = plMember ? (plMember.avatar || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=500") : artist.profilePic;
          const likes = Math.floor(artist.stats.followers / 30 + 15000);
          const retweets = Math.floor(likes / 5);
          const replies = Math.floor(likes / 25);
          const views = likes * 20;

          updatedTweets.unshift({
            id: tweetId,
            authorHandle: 'chartdata',
            authorName: 'chart data',
            authorAvatar: CHART_DATA_AVATAR,
            content: `${plArtistName}'s ${songTitle} has been added to Spotify's "${placement.playlistName}" playlist.`,
            timestamp: 'Just now',
            likes,
            retweets,
            replies,
            views,
            isVerified: true,
            media: plMedia,
            headerMedia: placement.playlistCover,
            memberId: plMember?.id
          });
        }
      }
    });

    // TALK OF THE CHARTS TWEETS
    // 1. Wednesday Midweek Tracking Update (Sales / Units projection)
    if (dayOfWeekOfNextDay === 3) {
      // Find a song or project released in the current tracking week (i.e. released between the last Friday and today)
      // Since tracking starts on Friday, a new project is out for between 0 and 5 days.
      const recentlyReleasedProject = processedSongs
        .filter(s => {
          if (s.status !== 'Released' || !s.releaseDate) return false;
          const isAlbum = s.releaseType === ReleaseType.ALBUM || s.releaseType === ReleaseType.EP || s.releaseType === ReleaseType.DELUXE || s.releaseType === ReleaseType.LIVE_ALBUM || s.releaseType === ReleaseType.COMPILATION || s.releaseType === ReleaseType.COLLAB_ALBUM;
          if (!isAlbum) return false;
          const relTotal = toRealCalendarDays(s.releaseDate);
          const daysSinceRelease = totalDaysElapsed - relTotal;
          return daysSinceRelease >= 0 && daysSinceRelease < 6;
        })
        .sort((a, b) => {
          return (b.streams || 0) - (a.streams || 0); // fallback to streams
        })[0];

      if (recentlyReleasedProject) {
        const tweetId = `totc-midweek-${totalDaysElapsed}`;
        const hasTweetedMidweek = artist.tweets.some(t => t.id === tweetId);

        if (!hasTweetedMidweek) {
          // Calculate days out
          const relDate = recentlyReleasedProject.releaseDate!;
          const relTotal = toRealCalendarDays(relDate);
          const daysOut = Math.max(1, totalDaysElapsed - relTotal);

          // Sum USA streams & pure sales for the album project
          let cumulativeUsaStreams = 0;
          let cumulativeUsaPureSales = 0;

          const isAlbum = recentlyReleasedProject.releaseType === ReleaseType.ALBUM || recentlyReleasedProject.releaseType === ReleaseType.EP || recentlyReleasedProject.releaseType === ReleaseType.DELUXE || recentlyReleasedProject.releaseType === ReleaseType.LIVE_ALBUM || recentlyReleasedProject.releaseType === ReleaseType.COMPILATION || recentlyReleasedProject.releaseType === ReleaseType.COLLAB_ALBUM;
          const currentProjectTitle = (isAlbum ? recentlyReleasedProject.projectTitle : recentlyReleasedProject.title) || recentlyReleasedProject.title;

          if (isAlbum && recentlyReleasedProject.projectTitle) {
            // It's an album project: sum up all songs belonging to this project title
            const albumSongs = processedSongs.filter(s => s.projectTitle === recentlyReleasedProject.projectTitle);
            albumSongs.forEach(s => {
              const firstNonZeroIdx = s.dailyStreamGains.findIndex(g => g > 0);
              if (firstNonZeroIdx !== -1) {
                // Sum all platforms streams
                const spGains = s.dailyStreamGains.slice(firstNonZeroIdx).reduce((a, b) => a + b, 0);
                const amGains = (s.dailyAppleMusicStreamGains || []).slice(firstNonZeroIdx).reduce((a, b) => a + b, 0);
                const azGains = (s.dailyAmazonMusicStreamGains || []).slice(firstNonZeroIdx).reduce((a, b) => a + b, 0);
                const ytGains = (s.dailyYoutubeMusicStreamGains || []).slice(firstNonZeroIdx).reduce((a, b) => a + b, 0);
                const scGains = (s.dailySoundCloudStreamGains || []).slice(firstNonZeroIdx).reduce((a, b) => a + b, 0) * 0.8;
                
                const songGlobalStreams = spGains + amGains + azGains + ytGains + scGains;
                cumulativeUsaStreams += songGlobalStreams * 0.27; // 27% US share
                
                // Pure digital sales (iTunes)
                const itunesSales = (s.dailyItunesSalesGains || []).slice(firstNonZeroIdx).reduce((a, b) => a + b, 0) * 0.27;
                cumulativeUsaPureSales += itunesSales;
              }
            });
            
            // Physical / Merch sales (D2C) in the US
            const merchUsaSales = merchUsaSalesByProject[recentlyReleasedProject.projectTitle] || 
                                  merchUsaSalesByProject[recentlyReleasedProject.id] || 0;
            cumulativeUsaPureSales += merchUsaSales;
          } else {
            // It's a single
            const firstNonZeroIdx = recentlyReleasedProject.dailyStreamGains.findIndex(g => g > 0);
            if (firstNonZeroIdx !== -1) {
              const spGains = recentlyReleasedProject.dailyStreamGains.slice(firstNonZeroIdx).reduce((a, b) => a + b, 0);
              const amGains = (recentlyReleasedProject.dailyAppleMusicStreamGains || []).slice(firstNonZeroIdx).reduce((a, b) => a + b, 0);
              const azGains = (recentlyReleasedProject.dailyAmazonMusicStreamGains || []).slice(firstNonZeroIdx).reduce((a, b) => a + b, 0);
              const ytGains = (recentlyReleasedProject.dailyYoutubeMusicStreamGains || []).slice(firstNonZeroIdx).reduce((a, b) => a + b, 0);
              const scGains = (recentlyReleasedProject.dailySoundCloudStreamGains || []).slice(firstNonZeroIdx).reduce((a, b) => a + b, 0) * 0.8;
              
              const songGlobalStreams = spGains + amGains + azGains + ytGains + scGains;
              cumulativeUsaStreams = songGlobalStreams * 0.27;
              
              const itunesSales = (recentlyReleasedProject.dailyItunesSalesGains || []).slice(firstNonZeroIdx).reduce((a, b) => a + b, 0) * 0.27;
              cumulativeUsaPureSales = itunesSales;
            }
            const merchUsaSales = merchUsaSalesByProject[recentlyReleasedProject.id] || 0;
            cumulativeUsaPureSales += merchUsaSales;
          }

          // Project streams and pure sales to 7 days
          const projectedUsaStreams = Math.max(1000, Math.floor(cumulativeUsaStreams * (7 / daysOut)));
          
          let projectedUsaPureSales = Math.floor(cumulativeUsaPureSales * (7 / daysOut));
          
          // Realistic modern era Billboard 200 formula:
          // SEA: Paid Audio Streams (65%) / 1250 + Ad-Supported Streams (35%) / 3750
          const paidStreams = Math.round(projectedUsaStreams * 0.65);
          const adStreams = Math.round(projectedUsaStreams * 0.35);
          const projectedSEA = Math.floor(paidStreams / 1250) + Math.floor(adStreams / 3750);
          
          // Pure sales baseline (if no US vinyls/CDs pressed, pure sales comes from digital downloads + modest organic baseline)
          const organicPureSalesBaseline = Math.max(10, Math.floor(projectedSEA * (0.005 + Math.random() * 0.015)));
          if (projectedUsaPureSales < organicPureSalesBaseline) {
            projectedUsaPureSales = organicPureSalesBaseline;
          }
          
          const projectedTotalUnits = projectedUsaPureSales + projectedSEA;

          const projMemberId = recentlyReleasedProject ? (getMemberIdForSong(recentlyReleasedProject.title) || recentlyReleasedProject.memberId) : undefined;
          const projMember = (artist.groupMembers || []).find(m => m.id === projMemberId || m.name === recentlyReleasedProject?.artistName);
          const projArtistName = projMember ? projMember.name : artist.name;
          const projHeader = projMember ? (projMember.avatar || artist.profilePic) : artist.profilePic;
          const isSoloProject = Boolean(projMemberId || (recentlyReleasedProject && recentlyReleasedProject.artistName && recentlyReleasedProject.artistName !== artist.name));

          // Career ranking logic for first week sales aggregated by projectTitle
          const otherAlbumsMap = new Map<string, number>();
          processedSongs.forEach(s => {
            if (s.id === recentlyReleasedProject.id) return;
            const sMemberId = getMemberIdForSong(s.title) || s.memberId;
            const sIsSolo = Boolean(sMemberId || (s.artistName && s.artistName !== artist.name));
            if (isSoloProject) {
              if (!sIsSolo || (projMemberId && sMemberId !== projMemberId)) return;
            } else {
              if (sIsSolo) return;
            }
            const sIsAlbum = s.releaseType === ReleaseType.ALBUM || s.releaseType === ReleaseType.EP || s.releaseType === ReleaseType.DELUXE || s.releaseType === ReleaseType.LIVE_ALBUM || s.releaseType === ReleaseType.COMPILATION || s.releaseType === ReleaseType.COLLAB_ALBUM;
            if (isAlbum && sIsAlbum && s.projectTitle && s.projectTitle !== recentlyReleasedProject.projectTitle) {
              const currentVal = otherAlbumsMap.get(s.projectTitle) || 0;
              otherAlbumsMap.set(s.projectTitle, currentVal + (s.firstWeekSales || 0));
            } else if (!isAlbum && !sIsAlbum) {
              otherAlbumsMap.set(s.title, s.firstWeekSales || 0);
            }
          });

          // Compile historical sales
          const projectSalesList = Array.from(otherAlbumsMap.entries()).map(([title, sales]) => ({
            title,
            sales
          }));
          projectSalesList.push({ title: currentProjectTitle, sales: projectedUsaPureSales });
          projectSalesList.sort((a, b) => b.sales - a.sales);

          const rank = projectSalesList.findIndex(p => p.title === currentProjectTitle) + 1;

          // Ordinal helper
          const getOrdinal = (n: number) => {
            const s = ["th", "st", "nd", "rd"];
            const v = n % 100;
            return n + (s[(v - 20) % 10] || s[v] || s[0]);
          };

          const rankText = rank === 1 
            ? "the highest first week" 
            : `projected to be their ${getOrdinal(rank)} biggest`;

          const formatK = (num: number) => {
            if (num >= 1000) return `${Math.floor(num / 1000)}K`;
            return num.toLocaleString();
          };

          const formattedSales = formatK(projectedUsaPureSales);
          const formattedUnits = formatK(projectedTotalUnits);
          const projectLabel = isAlbum ? `album` : `single`;

          const content = `${projArtistName}’s ‘${currentProjectTitle.toUpperCase()}’ is projected to earn ${rankText} pure sales week of their career with over ${formattedSales} pure sales in the U.S. opening week.\n\nIt’s projected for almost ${formattedUnits} total units first week.`;

          const likesCount = Math.floor(projectedTotalUnits / 10 + 1200);

          const albumCoverArt = (isAlbum && recentlyReleasedProject.projectTitle)
            ? (processedSongs.find(s => s.projectTitle === recentlyReleasedProject.projectTitle && s.releaseType === ReleaseType.DELUXE)?.coverArt ||
               processedSongs.find(s => s.projectTitle === recentlyReleasedProject.projectTitle)?.coverArt ||
               recentlyReleasedProject.coverArt ||
               recentlyReleasedProject.originalCoverArt)
            : (recentlyReleasedProject.coverArt || recentlyReleasedProject.originalCoverArt);

          updatedTweets.unshift({
            id: tweetId,
            authorHandle: 'talkofthecharts',
            authorName: 'Talk of the Charts',
            authorAvatar: 'talkofthecharts',
            content,
            timestamp: 'Just now',
            likes: likesCount,
            retweets: Math.floor(likesCount / 7),
            replies: Math.floor(likesCount / 22),
            views: likesCount * 18,
            isVerified: true,
            media: albumCoverArt || artist.profilePic,
            headerMedia: projHeader,
            memberId: projMember?.id
          });
        }
      }
    }

    // 2. Thursday Chart Predictions (Hot 100 & Billboard 200 predictions)
    if (dayOfWeekOfNextDay === 4) {
      const predictionTweetId = `totc-predictions-${totalDaysElapsed}`;
      const hasTweetedPredictions = artist.tweets.some(t => t.id === predictionTweetId);

      if (!hasTweetedPredictions) {
        // Run pre-chart predictions
        const predictedHot100 = generateBillboardChart({ ...artist, songs: processedSongs }, totalDaysElapsed, nextYear, nextMonth, nextDay);
        const predictedBB200 = generateBillboard200Chart({ ...artist, songs: processedSongs }, totalDaysElapsed, nextYear, nextMonth, nextDay);

        const playerPredictedHot100 = (predictedHot100?.entries || []).filter(e => e.isPlayer);
        const playerPredictedBB200 = (predictedBB200?.entries || []).filter(e => e.isPlayer);

        if (playerPredictedHot100.length > 0 || playerPredictedBB200.length > 0) {
          // Calculate tomorrow's Friday date
          let tomorrowDay = nextDay + 1;
          let tomorrowMonth = nextMonth;
          let tomorrowYear = nextYear;
          const tomorrowDaysInMonth = new Date(tomorrowYear, tomorrowMonth + 1, 0).getDate();
          if (tomorrowDay > tomorrowDaysInMonth) {
            tomorrowDay = 1;
            tomorrowMonth += 1;
            if (tomorrowMonth > 11) {
              tomorrowMonth = 0;
              tomorrowYear += 1;
            }
          }
          const realChartUpdateDateStr = `Week of ${MONTHS[tomorrowMonth]} ${tomorrowDay}, ${tomorrowYear}`;

          let predictionContent = `Billboard Chart Predictions (via @talkofthecharts) 📈\n\n`;

          if (playerPredictedHot100.length > 0) {
            predictionContent += `HOT 100:\n`;
            playerPredictedHot100.slice(0, 5).forEach(e => {
              const approxPoints = e.points * (0.98 + Math.random() * 0.04);
              const formatPoints = approxPoints.toFixed(0);
              predictionContent += `#${e.rank} ${getArtistLabelForSong(e.title)} - ${e.title} (~${formatPoints} points)\n`;
            });
            predictionContent += `\n`;
          }

          if (playerPredictedBB200.length > 0) {
            predictionContent += `BILLBOARD 200:\n`;
            playerPredictedBB200.slice(0, 3).forEach(e => {
              const approxActivity = Math.floor(e.activity * (0.98 + Math.random() * 0.04));
              const formatUnits = approxActivity >= 1000 ? `${(approxActivity / 1000).toFixed(0)}K` : approxActivity.toLocaleString();
              predictionContent += `#${e.rank} ${getArtistLabelForAlbum(e.title)} - ${e.title} (~${formatUnits} units)\n`;
            });
            predictionContent += `\n`;
          }

          predictionContent += `Official chart updates arriving on ${realChartUpdateDateStr}!`;

          const likesCount = Math.floor(Math.random() * 800 + 1000);

          let predictionMedia = artist.profilePic;
          let predictionHeader = artist.profilePic;
          let predMemberId: string | undefined = undefined;
          const topPredicted = playerPredictedBB200[0] || playerPredictedHot100[0];
          if (topPredicted) {
            predMemberId = getMemberIdForSong(topPredicted.title) || getMemberIdForAlbum(topPredicted.title);
            const predMember = (artist.groupMembers || []).find(m => m.id === predMemberId);
            if (predMember) predictionHeader = predMember.avatar || artist.profilePic;
          }

          if (playerPredictedBB200.length > 0) {
            predictionMedia = playerPredictedBB200[0].coverArt || artist.profilePic;
          } else if (playerPredictedHot100.length > 0) {
            predictionMedia = playerPredictedHot100[0].coverArt || artist.profilePic;
          }

          updatedTweets.unshift({
            id: predictionTweetId,
            authorHandle: 'talkofthecharts',
            authorName: 'Talk of the Charts',
            authorAvatar: 'talkofthecharts',
            content: predictionContent,
            timestamp: 'Just now',
            likes: likesCount,
            retweets: Math.floor(likesCount / 8),
            replies: Math.floor(likesCount / 20),
            views: likesCount * 15,
            isVerified: true,
            media: predictionMedia,
            headerMedia: predictionHeader,
            memberId: predMemberId
          });
        }
      }
    }

    // Handle Story Expiration
    const updatedInstagramStories = (artist.instagramStories || []).filter(story => {
      return (totalDaysElapsed - story.dayPosted) < 1; // Stories last 1 day
    });

    // SOLO ARTIST & CHART DATA MILESTONES & TWEETS
    processedSongs.forEach(song => {
      if (song.status !== 'Released') return;
      const songMemberId = song.memberId || getMemberIdForSong(song.title);
      const songMember = (artist.groupMembers || []).find(m => m.id === songMemberId || (song.artistName && m.name.toLowerCase() === song.artistName.toLowerCase()));
      const resolvedMemberId = songMember ? songMember.id : songMemberId;
      const isSoloSong = Boolean(resolvedMemberId || (songMember !== undefined) || (song.artistName && artist.groupMembers && artist.groupMembers.length > 0 && song.artistName.toLowerCase() !== artist.name.toLowerCase()));
      const artistName = song.isPlayerFeature
        ? getArtistLabelForSong(song.title)
        : (songMember ? songMember.name : (song.artistName || artist.name));
      const songAvatar = songMember ? (songMember.avatar || artist.profilePic) : artist.profilePic;
      const songHeader = songAvatar;
      const songMedia = getMediaForSong(song.title);

      // Calculate days since release
      let daysSinceRelease = 999;
      if (song.releaseDate) {
        const relTotal = toRealCalendarDays(song.releaseDate);
        daysSinceRelease = totalDaysElapsed - relTotal;
      }

      // 1. Release Day Drop Announcement (Day 0)
      if (daysSinceRelease === 0) {
        const dropTweetId = `cd-drop-day0-${song.id}`;
        if (!updatedTweets.some(t => t.id === dropTweetId) && !(artist.tweets || []).some(t => t.id === dropTweetId) && !(newAchievedMilestones || []).includes(dropTweetId)) {
          newAchievedMilestones.push(dropTweetId);
          const dropLikes = Math.floor(Math.random() * 8000 + 4000);

          if (song.isPlayerFeature) {
            const leadArtist = song.primaryArtist || song.artistName || 'Artist';
            const leadHandle = leadArtist.replace(/\s+/g, '').toLowerCase();
            const isAlbum = song.featureReleaseFormat === 'Album' || Boolean(song.featureAlbumTitle);
            const albumName = song.featureAlbumTitle || 'their album';

            // Chart Data drop tweet
            updatedTweets.unshift({
              id: dropTweetId,
              authorHandle: 'chartdata',
              authorName: 'chart data',
              authorAvatar: CHART_DATA_AVATAR,
              content: isAlbum
                ? `OUT NOW: "${song.title}" by ${leadArtist} featuring ${artist.name} is officially out as part of ${leadArtist}'s new album '${albumName}' (@${leadHandle}).`
                : `OUT NOW: "${song.title}" by ${leadArtist} featuring ${artist.name} is out now on all streaming platforms (@${leadHandle}).`,
              timestamp: 'Just now',
              likes: dropLikes,
              retweets: Math.floor(dropLikes / 4),
              replies: Math.floor(dropLikes / 18),
              views: dropLikes * 32,
              isVerified: true,
              media: song.originalCoverArt || song.coverArt || songAvatar,
              headerMedia: songHeader,
              memberId: resolvedMemberId
            });

            // Pop Base drop tweet
            updatedTweets.unshift({
              id: `pb-drop-${song.id}-${totalDaysElapsed}`,
              authorHandle: 'PopBase',
              authorName: 'Pop Base',
              authorAvatar: POP_BASE_AVATAR,
              content: isAlbum
                ? `OUT NOW: "${song.title}" by ${leadArtist} featuring ${artist.name} from the new album '${albumName}'!`
                : `"${song.title}" by ${leadArtist} featuring ${artist.name} has officially been released.`,
              timestamp: 'Just now',
              likes: dropLikes + 1200,
              retweets: Math.floor(dropLikes / 4.5),
              replies: Math.floor(dropLikes / 20),
              views: dropLikes * 30,
              isVerified: true,
              media: song.originalCoverArt || song.coverArt || songAvatar,
              headerMedia: songHeader,
              memberId: resolvedMemberId
            });

            // Player personal drop tweet
            updatedTweets.unshift({
              id: `player-drop-${song.id}-${totalDaysElapsed}`,
              authorHandle: artist.name.replace(/\s+/g, '').toLowerCase(),
              authorName: artist.name,
              authorAvatar: artist.profilePic,
              content: isAlbum
                ? `Honored to be featured on @${leadHandle}'s new album '${albumName}' on the track "${song.title}"! Out now everywhere 💿✨`
                : `Excited to be featured on "${song.title}" with @${leadHandle}! Out now everywhere 🎶🔥`,
              timestamp: 'Just now',
              likes: Math.floor((artist.stats?.followers || 5000) * 0.05 + 1500),
              retweets: Math.floor((artist.stats?.followers || 5000) * 0.015 + 450),
              replies: Math.floor((artist.stats?.followers || 5000) * 0.008 + 180),
              views: Math.floor((artist.stats?.followers || 5000) * 0.5 + 15000),
              isVerified: true,
              media: song.originalCoverArt || song.coverArt || songAvatar,
              headerMedia: songHeader,
              memberId: resolvedMemberId,
              isPlayerTweet: true,
              postedDay: totalDaysElapsed
            });
          } else {
            // PopBase music drop tweet
            updatedTweets.unshift({
              id: dropTweetId,
              authorHandle: 'PopBase',
              authorName: 'Pop Base',
              authorAvatar: POP_BASE_AVATAR,
              content: `OUT NOW: “${song.title}” by ${artistName} is now officially available on all streaming platforms.`,
              timestamp: 'Just now',
              likes: dropLikes,
              retweets: Math.floor(dropLikes / 5),
              replies: Math.floor(dropLikes / 20),
              views: dropLikes * 30,
              isVerified: true,
              media: song.originalCoverArt || song.coverArt || songAvatar,
              headerMedia: songHeader,
              memberId: resolvedMemberId
            });

            // Solo member personal drop tweet on their own feed
            if (songMember) {
              const memberAvatar = songMember.avatar || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=500";
              updatedTweets.unshift({
                id: `player-drop-${song.id}-${totalDaysElapsed}`,
                authorHandle: songMember.name.replace(/\s+/g, '').toLowerCase(),
                authorName: songMember.name,
                authorAvatar: memberAvatar,
                content: `“${song.title}” is officially OUT NOW! Go stream it everywhere, I poured my whole heart into this one 🖤✨`,
                timestamp: 'Just now',
                likes: Math.floor((songMember.twitterFollowers || 5000) * 0.08 + 1200),
                retweets: Math.floor((songMember.twitterFollowers || 5000) * 0.02 + 400),
                replies: Math.floor((songMember.twitterFollowers || 5000) * 0.01 + 150),
                views: Math.floor((songMember.twitterFollowers || 5000) * 0.8 + 15000),
                isVerified: true,
                media: song.originalCoverArt || song.coverArt || songAvatar,
                headerMedia: songHeader,
                memberId: songMember.id,
                isPlayerTweet: true,
                postedDay: totalDaysElapsed
              });
            }
          }
        }
      }

      // 2. First-Day Streaming & Digital Sales (Triggered on day 1 of release)
      if (daysSinceRelease === 1) {
        // Spotify Global Chart Debut
        const spotifyTweetId = `cd-spotify-day1-${song.id}`;
        if (!updatedTweets.some(t => t.id === spotifyTweetId) && !(artist.tweets || []).some(t => t.id === spotifyTweetId) && !(newAchievedMilestones || []).includes(spotifyTweetId)) {
          newAchievedMilestones.push(spotifyTweetId);
          const firstDayStreams = (song.dailyStreamGains && song.dailyStreamGains.length > 0) ? song.dailyStreamGains[0] : (song.streams || 500000);
          const streamsMillions = (firstDayStreams / 1000000).toFixed(2);
          const likes = Math.floor(firstDayStreams / 1000 + 4000);

          const isBiggestStreamingDebut = !processedSongs.some(s => {
            if (s.id === song.id) return false;
            const sMemberId = s.memberId || getMemberIdForSong(s.title);
            const sMember = (artist.groupMembers || []).find(m => m.id === sMemberId || (s.artistName && m.name.toLowerCase() === s.artistName.toLowerCase()));
            const isTargetSolo = Boolean(resolvedMemberId || songMember);
            if (isTargetSolo) {
              const targetMemberId = resolvedMemberId || songMember?.id;
              const targetMemberName = songMember?.name || artistName;
              const matchesThisMember = (sMember && sMember.id === targetMemberId) || s.memberId === targetMemberId || (s.artistName && s.artistName.toLowerCase() === targetMemberName.toLowerCase());
              if (!matchesThisMember) return false;
            } else {
              const isSongSolo = Boolean(sMemberId || (s.artistName && s.artistName.toLowerCase() !== artist.name.toLowerCase()));
              if (isSongSolo) return false;
            }
            return ((s.dailyStreamGains && s.dailyStreamGains[0]) || s.firstDayStreams || 0) > firstDayStreams;
          });
          const debutText = isBiggestStreamingDebut 
            ? `"${song.title}" by ${artistName} debuts with ${streamsMillions} million streams on the global Spotify chart. It marks their biggest streaming debut of all time.`
            : `"${song.title}" by ${artistName} debuts with ${streamsMillions} million streams on the global Spotify chart.`;

          updatedTweets.unshift({
            id: spotifyTweetId,
            authorHandle: 'chartdata',
            authorName: 'chart data',
            authorAvatar: CHART_DATA_AVATAR,
            content: debutText,
            timestamp: 'Just now',
            likes,
            retweets: Math.floor(likes / 6),
            replies: Math.floor(likes / 25),
            views: likes * 24,
            isVerified: true,
            media: song.originalCoverArt || song.coverArt || songAvatar,
            headerMedia: songAvatar,
            memberId: resolvedMemberId
          });
        }

        // iTunes Worldwide Chart #1
        const itunesTweetId = `cd-itunes-no1-${song.id}`;
        const firstDayItunes = (song.dailyItunesSalesGains && song.dailyItunesSalesGains.length > 0) ? song.dailyItunesSalesGains[0] : (song.itunesSales || 0);
        if ((firstDayItunes >= 800 || (song.itunesSales || 0) >= 1500) && !updatedTweets.some(t => t.id === itunesTweetId) && !(artist.tweets || []).some(t => t.id === itunesTweetId) && !(newAchievedMilestones || []).includes(itunesTweetId)) {
          newAchievedMilestones.push(itunesTweetId);
          const countriesCount = Math.min(92, Math.floor(28 + (firstDayItunes / 200)));
          const likes = Math.floor(firstDayItunes * 4 + 3500);

          updatedTweets.unshift({
            id: itunesTweetId,
            authorHandle: 'chartdata',
            authorName: 'chart data',
            authorAvatar: CHART_DATA_AVATAR,
            content: `${artistName} reaches #1 on Worldwide iTunes Song Chart with "${song.title}". It has reached #1 in ${countriesCount} countries so far.`,
            timestamp: 'Just now',
            likes,
            retweets: Math.floor(likes / 5),
            replies: Math.floor(likes / 20),
            views: likes * 22,
            isVerified: true,
            media: song.originalCoverArt || song.coverArt || songAvatar,
            headerMedia: songHeader,
            memberId: songMemberId
          });
        }
      }

      // 4. RIAA / Certification Milestone (unified with riaaUtils.ts)
      const totalUnits = getRIAASingleUnits(song);
      const certMilestones = [
        { threshold: 10000000, label: "DIAMOND", unitsText: "10,000,000" },
        { threshold: 5000000, label: "5x PLATINUM", unitsText: "5,000,000" },
        { threshold: 4000000, label: "4x PLATINUM", unitsText: "4,000,000" },
        { threshold: 3000000, label: "3x PLATINUM", unitsText: "3,000,000" },
        { threshold: 2000000, label: "2x PLATINUM", unitsText: "2,000,000" },
        { threshold: 1000000, label: "PLATINUM", unitsText: "1,000,000" },
        { threshold: 500000, label: "GOLD", unitsText: "500,000" }
      ];

      for (const cert of certMilestones) {
        if (totalUnits >= cert.threshold) {
          const certTweetId = `cd-riaa-${cert.label.toLowerCase().replace(/\s+/g, '')}-${song.id}`;
          const unifiedMilestoneId = `riaa-${song.id}-${cert.threshold}`;
          if (!updatedTweets.some(t => t.id === certTweetId) && !(artist.tweets || []).some(t => t.id === certTweetId) && !(newAchievedMilestones || []).includes(certTweetId) && !milestones.includes(unifiedMilestoneId)) {
            newAchievedMilestones.push(certTweetId);
            const likes = Math.floor(totalUnits / 120 + 3000);
            updatedTweets.unshift({
              id: certTweetId,
              authorHandle: 'chartdata',
              authorName: 'chart data',
              authorAvatar: CHART_DATA_AVATAR,
              content: `US Certifications (@RIAA):\n${artistName}, "${song.title}" ${cert.label} (${cert.unitsText} units).`,
              timestamp: 'Just now',
              likes,
              retweets: Math.floor(likes / 7),
              replies: Math.floor(likes / 28),
              views: likes * 20,
              isVerified: true,
              media: song.originalCoverArt || song.coverArt || songAvatar,
              headerMedia: songHeader,
              memberId: songMemberId
            });
            break;
          }
        }
      }

      // 5. Radio & Airplay Milestones
      // Pop Radio Impact (Week 1)
      if (daysSinceRelease >= 1 && daysSinceRelease <= 7 && (song.radioSpins || 0) >= 40) {
        const radioImpactId = `cd-radio-impact-${song.id}`;
        if (!updatedTweets.some(t => t.id === radioImpactId) && !(artist.tweets || []).some(t => t.id === radioImpactId) && !(newAchievedMilestones || []).includes(radioImpactId)) {
          newAchievedMilestones.push(radioImpactId);
          const stationAdds = Math.min(180, Math.floor(45 + ((song.radioSpins || 0) / 8)));
          const likes = Math.floor(stationAdds * 60 + 2500);
          updatedTweets.unshift({
            id: radioImpactId,
            authorHandle: 'chartdata',
            authorName: 'chart data',
            authorAvatar: CHART_DATA_AVATAR,
            content: `${artistName}'s "${song.title}" was the #1 most added song on US Pop Radio this week with ${stationAdds} station adds on impact.`,
            timestamp: 'Just now',
            likes,
            retweets: Math.floor(likes / 7),
            replies: Math.floor(likes / 30),
            views: likes * 18,
            isVerified: true,
            media: song.originalCoverArt || song.coverArt || songAvatar,
            headerMedia: songHeader,
            memberId: songMemberId
          });
        }
      }

      // Billboard Radio Songs Top 20 Peak
      if ((song.radioSpins || 0) >= 600) {
        const radioTop20Id = `cd-radio-top20-${song.id}`;
        if (!updatedTweets.some(t => t.id === radioTop20Id) && !(artist.tweets || []).some(t => t.id === radioTop20Id) && !(newAchievedMilestones || []).includes(radioTop20Id)) {
          newAchievedMilestones.push(radioTop20Id);
          const likes = Math.floor((song.radioSpins || 0) * 10 + 4000);
          updatedTweets.unshift({
            id: radioTop20Id,
            authorHandle: 'chartdata',
            authorName: 'chart data',
            authorAvatar: CHART_DATA_AVATAR,
            content: `${artistName} earns their highest-peaking solo single on US Radio as "${song.title}" climbs into the Top 20 on the Radio Songs chart.`,
            timestamp: 'Just now',
            likes,
            retweets: Math.floor(likes / 6),
            replies: Math.floor(likes / 25),
            views: likes * 22,
            isVerified: true,
            media: song.originalCoverArt || song.coverArt || songAvatar,
            headerMedia: songHeader,
            memberId: songMemberId
          });
        }
      }

      // 6. Spotify Streaming Milestones (50M up to 1B+ Billions Club)
      const spotifyMilestoneTiers = [
        { threshold: 3000000000, label: "3 billion", isBillion: true },
        { threshold: 2000000000, label: "2 billion", isBillion: true },
        { threshold: 1000000000, label: "1 billion", isBillion: true },
        { threshold: 950000000, label: "950 million" },
        { threshold: 900000000, label: "900 million" },
        { threshold: 850000000, label: "850 million" },
        { threshold: 800000000, label: "800 million" },
        { threshold: 750000000, label: "750 million" },
        { threshold: 700000000, label: "700 million" },
        { threshold: 650000000, label: "650 million" },
        { threshold: 600000000, label: "600 million" },
        { threshold: 550000000, label: "550 million" },
        { threshold: 500000000, label: "500 million" },
        { threshold: 450000000, label: "450 million" },
        { threshold: 400000000, label: "400 million" },
        { threshold: 375000000, label: "375 million" },
        { threshold: 350000000, label: "350 million" },
        { threshold: 325000000, label: "325 million" },
        { threshold: 300000000, label: "300 million" },
        { threshold: 250000000, label: "250 million" },
        { threshold: 200000000, label: "200 million" },
        { threshold: 175000000, label: "175 million" },
        { threshold: 100000000, label: "100 million" },
        { threshold: 50000000, label: "50 million" }
      ];

      const songSpotifyStreams = song.streams || 0;
      for (const tier of spotifyMilestoneTiers) {
        if (songSpotifyStreams >= tier.threshold) {
          const spotifyStreamKey = `cd-spotify-milestone-${tier.threshold}-${song.id}`;
          if (!updatedTweets.some(t => t.id === spotifyStreamKey) && !(artist.tweets || []).some(t => t.id === spotifyStreamKey) && !(newAchievedMilestones || []).includes(spotifyStreamKey)) {
            newAchievedMilestones.push(spotifyStreamKey);
            const getOrdinal = (n: number) => {
              const s = ["th", "st", "nd", "rd"];
              const v = n % 100;
              return n + (s[(v - 20) % 10] || s[v] || s[0]);
            };

            // Calculate count of artist songs that have surpassed this threshold (strictly for this member if solo, or group if group)
            const isTargetSolo = Boolean(resolvedMemberId || songMember);
            const priorSongsPastThreshold = processedSongs.filter(s => {
              if (isTargetSolo) {
                const sMemberId = s.memberId || getMemberIdForSong(s.title);
                const sMember = (artist.groupMembers || []).find(m => m.id === sMemberId || (s.artistName && m.name.toLowerCase() === s.artistName.toLowerCase()));
                const targetMemberId = resolvedMemberId || songMember?.id;
                const targetMemberName = songMember?.name || artistName;
                const matchesThisMember = (sMember && sMember.id === targetMemberId) || s.memberId === targetMemberId || (s.artistName && s.artistName.toLowerCase() === targetMemberName.toLowerCase());
                return matchesThisMember && (s.streams || 0) >= tier.threshold;
              } else {
                const sMemberId = s.memberId || getMemberIdForSong(s.title);
                const isSongSolo = Boolean(sMemberId || (s.artistName && s.artistName.toLowerCase() !== artist.name.toLowerCase()));
                return !isSongSolo && (s.streams || 0) >= tier.threshold;
              }
            }).length;
            const ordinalStr = getOrdinal(Math.max(1, priorSongsPastThreshold));
            const ordinalLabel = priorSongsPastThreshold === 1 ? 'first' : `${ordinalStr}`;

            const tweetContent = `"${song.title}" by ${artistName} has now surpassed ${tier.label} streams on Spotify. It is their ${ordinalLabel} song to achieve this milestone.`;

            const likes = Math.min(50000, Math.floor(tier.threshold / 40000 + 4500));
            updatedTweets.unshift({
              id: spotifyStreamKey,
              authorHandle: 'chartdata',
              authorName: 'chart data',
              authorAvatar: CHART_DATA_AVATAR,
              content: tweetContent,
              timestamp: 'Just now',
              likes,
              retweets: Math.floor(likes / 7),
              replies: Math.floor(likes / 25),
              views: likes * 24,
              isVerified: true,
              media: song.originalCoverArt || song.coverArt || songAvatar,
              headerMedia: songHeader,
              memberId: resolvedMemberId
            });
            break;
          }
        }
      }
    });

    // 4. Monthly Listeners Surge Milestones
    (artist.groupMembers || []).forEach(member => {
      const ml = member.soloMonthlyListeners || 0;
      const mlMilestones = [
        { value: 50000000, label: "50" },
        { value: 20000000, label: "20" },
        { value: 10000000, label: "10" },
        { value: 5000000, label: "5" },
        { value: 1000000, label: "1" }
      ];

      for (const m of mlMilestones) {
        if (ml >= m.value) {
          const mlTweetId = `cd-solo-ml-${m.label}m-${member.id}`;
          if (!updatedTweets.some(t => t.id === mlTweetId) && !(artist.tweets || []).some(t => t.id === mlTweetId) && !(newAchievedMilestones || []).includes(mlTweetId)) {
            newAchievedMilestones.push(mlTweetId);
            const likes = Math.floor(ml / 1500 + 4500);
            updatedTweets.unshift({
              id: mlTweetId,
              authorHandle: 'chartdata',
              authorName: 'chart data',
              authorAvatar: CHART_DATA_AVATAR,
              content: `${member.name} has surpassed ${m.label} million monthly listeners on Spotify for the first time as a solo act.`,
              timestamp: 'Just now',
              likes,
              retweets: Math.floor(likes / 6),
              replies: Math.floor(likes / 24),
              views: likes * 20,
              isVerified: true,
              media: member.avatar || artist.profilePic,
              headerMedia: artist.headerPic || artist.profilePic,
              memberId: member.id
            });
            break;
          }
        }
      }
    });

    // Cover licensing offer generation
    let updatedEmails = [...(artist.emails || [])];

    // Seasonal Real-Life Festival Invitation Generation (delivered exclusively via Email)
    const festivalOfferEmail = maybeGenerateSeasonalFestivalEmail(
      { ...artist, emails: updatedEmails },
      nextDay,
      nextMonth,
      nextYear
    );
    if (festivalOfferEmail) {
      updatedEmails.unshift(festivalOfferEmail);
      addNotification(
        'Festival Invitation Received!',
        `${festivalOfferEmail.festivalOffer?.festivalName} wants you as a ${festivalOfferEmail.festivalOffer?.billingTier}. Check your Email inbox!`,
        'System'
      );
    }

    // Licensing, Sync, and Studio Cover emails removed from the game

    // Morgan Wallen Direct Supporting Act Invitation
    // "he ask only country artist to open for him and you need at least 1 song and if you do the tour chart data post his touring poster and ur profile pic saying how ur opening for him and you only get asked to 1x and he ask after you released a song and its a full 10 months old."
    let morganWallenOfferReceived = artist.morganWallenOfferReceived || false;
    let morganWallenInvitePending = artist.morganWallenInvitePending || false;

    const isCountry = (artist.mainGenre as any) === Genre.COUNTRY ||
      (artist.mainGenre as any) === 'Country' ||
      String(artist.mainGenre || '').toLowerCase().includes('country') ||
      (artist.songs || []).some(s => (s.genre as any) === Genre.COUNTRY || String(s.genre || '').toLowerCase().includes('country')) ||
      Boolean(artist.groupMembers && artist.groupMembers.some(m => (m.role || '').toLowerCase().includes('country')));

    const releasedList = (processedSongs || []).filter(s => s.status === 'Released');

    if (!morganWallenOfferReceived && isCountry && releasedList.length >= 1) {
      const nextTotalDaysSim = toRealCalendarDays({ year: nextYear, month: nextMonth, day: nextDay });
      const hasTenMonthOldSong = releasedList.some(s => {
        if (!s.releaseDate) return false;
        const songDays = toRealCalendarDays(s.releaseDate);
        return (nextTotalDaysSim - songDays) >= 304; // ~10 real calendar months
      });

      if (hasTenMonthOldSong) {
        morganWallenOfferReceived = true;
        morganWallenInvitePending = true;

        addNotification(
          'Morgan Wallen Tour Invite!',
          'Morgan Wallen has officially asked you to open for the One Night At A Time Tour!',
          'System'
        );

        updatedEmails.unshift({
          id: `email-morgan-wallen-${Date.now()}`,
          sender: 'Live Nation & Big Loud',
          subject: 'TOUR OFFER: Direct Support on Morgan Wallen\'s "One Night At A Time Tour"',
          content: `Dear ${artist.name},\n\nMorgan Wallen and his team have been following your growth in country music. Morgan has personally requested you to join him on the road as the direct supporting act for his stadium run: the 'One Night At A Time Tour'!\n\nTour Agreement Highlights:\n• 24 Sold-Out Stadium & Arena Dates\n• Over 1,200,000+ Country Fans in Attendance (+250,000 Dedicated Fans Gained)\n• $500,000 Guaranteed Opening Act Fee\n• Official @chartdata announcement featuring Morgan Wallen's official tour poster and your profile picture\n• +30% Boost to Country radio spins & streaming for 30 days\n\nYou can accept or decline this offer in Live Operations or your dashboard notification.`,
          dateStr: `${MONTHS[nextMonth]} ${nextDay}, ${nextYear}`,
          isRead: false,
          type: 'general',
          timestamp: Date.now()
        });
      }
    }

    // Demi Lovato Supporting Act Evaluation
    // "ok so add demis tour It's Not That Deep Tour Start date April 13, 2026 End date May 25, 2026 No. of shows 19 ... pop singer only who opens so demi ask pop singers only to open and she asks 3 months before tour starts"
    let demiLovatoOfferReceived = artist.demiLovatoOfferReceived || false;
    let demiLovatoInvitePending = artist.demiLovatoInvitePending || false;

    const isPop = (artist.mainGenre as any) === Genre.POP ||
      (artist.mainGenre as any) === 'Pop' ||
      String(artist.mainGenre || '').toLowerCase().includes('pop') ||
      (artist.songs || []).some(s => (s.genre as any) === Genre.POP || String(s.genre || '').toLowerCase().includes('pop')) ||
      Boolean(artist.groupMembers && artist.groupMembers.some(m => (m.role || '').toLowerCase().includes('pop')));

    // Tour Start Date: April 13, 2026. 3 months prior is January 13, 2026 (Month 0, Day 13).
    const isThreeMonthsBeforeDemi = (nextYear > 2026) || (nextYear === 2026 && (nextMonth > 0 || (nextMonth === 0 && nextDay >= 13)));

    if (!demiLovatoOfferReceived && isPop && releasedList.length >= 1 && isThreeMonthsBeforeDemi) {
      demiLovatoOfferReceived = true;
      demiLovatoInvitePending = true;

      addNotification(
        'Demi Lovato Tour Invite!',
        'Demi Lovato has personally asked you to open on "It\'s Not That Deep Tour" (19 Shows)!',
        'System'
      );

      updatedEmails.unshift({
        id: `email-demi-lovato-${Date.now()}`,
        sender: 'Live Nation & Demi Lovato Touring',
        subject: 'TOUR OFFER: Direct Support on Demi Lovato\'s "It\'s Not That Deep Tour"',
        content: `Dear ${artist.name},\n\nDemi Lovato and her management team have been closely watching your momentum in pop music. Demi has personally requested you to join her on the road as the direct supporting act for her upcoming 19-date arena run: the 'It\'s Not That Deep Tour'!\n\nTour Agreement Highlights:\n• 19 Sold-Out Arena Dates across North America (April 13, 2026 – May 25, 2026)\n• Pop Singer Exclusive opening slot\n• $450,000 Guaranteed Opening Act Fee\n• Official @chartdata announcement featuring Demi Lovato's official tour poster and your profile picture\n• +30% Boost to Pop radio spins & streaming for 30 days\n\nYou can accept or decline this offer in Live Operations -> Supporting Act or via your dashboard notification.`,
        dateStr: `${MONTHS[nextMonth]} ${nextDay}, ${nextYear}`,
        isRead: false,
        type: 'general',
        timestamp: Date.now()
      });
    }

    // Decrement and process active film shoot
    let updatedActiveFilmShoot = artist.activeFilmShoot ? { ...artist.activeFilmShoot } : undefined;
    let newCompletedFilms = artist.completedFilms ? [...artist.completedFilms] : [];
    let updatedHollywoodHistory = artist.hollywoodHistory ? [...artist.hollywoodHistory] : [];
    let finalSongs = [...processedSongs];

    // Active sync deals removed from the game
    const updatedActiveSyncDeals: SyncPlacement[] = [];

    if (updatedActiveFilmShoot) {
      updatedActiveFilmShoot.daysRemaining -= 1;
      if (updatedActiveFilmShoot.daysRemaining <= 0) {
        // Film Wraps Up!
        const shoot = updatedActiveFilmShoot;
        const movieTitle = shoot.movieTitle;
        const leadSong = shoot.leadSongId ? finalSongs.find(s => s.id === shoot.leadSongId) : undefined;

        // Calculate acting/film quality
        const leadSongQuality = leadSong?.quality || 70;
        const baseQual = shoot.type === 'Hollywood Blockbuster' ? 72 : shoot.type === 'Dramatic Special' ? 78 : 64;
        const quality = Math.min(100, Math.max(40, Math.floor(baseQual + (leadSongQuality / 10) + (Math.random() * 20 - 10))));

        // Rotten Tomatoes & Letterboxd Ratings
        const rottenTomatoesScore = Math.min(100, Math.max(5, Math.floor(quality + (Math.random() * 16 - 8))));
        const letterboxdScore = Math.min(100, Math.max(5, Math.floor(quality * 0.9 + (Math.random() * 20 - 10))));

        // Box Office simulation
        let baseOpening = 10000000;
        if (shoot.type === 'Hollywood Blockbuster') baseOpening = 65000000;
        else if (shoot.type === 'Musical Comedy') baseOpening = 22000000;
        else if (shoot.type === 'Dramatic Special') baseOpening = 9000000;

        const followerFactor = Math.min(5.0, 1.0 + (artist.stats.followers / 15000000));
        const qualityFactor = 0.5 + (rottenTomatoesScore / 100);
        const openingWeekendBoxOffice = Math.floor(baseOpening * followerFactor * qualityFactor * (0.85 + Math.random() * 0.3));

        const legsMultiplier = rottenTomatoesScore >= 90 ? 3.5 + Math.random() * 1.5 :
                               rottenTomatoesScore >= 75 ? 2.6 + Math.random() * 0.9 :
                               rottenTomatoesScore >= 50 ? 2.0 + Math.random() * 0.5 : 1.4 + Math.random() * 0.4;
        const totalBoxOffice = Math.floor(openingWeekendBoxOffice * legsMultiplier);

        // Status
        let status: 'Blockbuster Hit' | 'Indie Cult Favorite' | 'Commercial Flop' | 'Critics Darling';
        if (shoot.type === 'Hollywood Blockbuster' && totalBoxOffice >= 180000000) {
          status = 'Blockbuster Hit';
        } else if (rottenTomatoesScore >= 85 && shoot.type === 'Dramatic Special') {
          status = 'Critics Darling';
        } else if (rottenTomatoesScore < 45) {
          status = 'Commercial Flop';
        } else if (shoot.type === 'Dramatic Special' || (totalBoxOffice < 75000000 && rottenTomatoesScore >= 75)) {
          status = 'Indie Cult Favorite';
        } else {
          status = 'Blockbuster Hit';
        }

        // Reviews construction
        const goodQuotes = [
          "A stunning tour de force! An absolute triumph of acting crossover.",
          `Exceptional. ${artist.name} commands the screen with extraordinary depth and magnetism.`,
          "A major blockbuster event that deserves to be seen on the biggest screen possible.",
          "Simply spectacular. The soundtrack integration adds a powerful, transcendent heartbeat."
        ];
        const midQuotes = [
          "An entertaining effort, elevated by some stellar performance pieces.",
          "A decent cinematic ride, though it doesn't fully capture its dramatic potential.",
          `Charming and brisk. ${artist.name}'s incredible star power keeps the film engaging.`
        ];
        const badQuotes = [
          `A critical stumble. ${artist.name} should stick to recording studios.`,
          "An expensive flop that fails to capture any real artistic soul.",
          "The plot is cluttered, and the execution is sluggish."
        ];

        let chosenQuotes = rottenTomatoesScore >= 75 ? goodQuotes : rottenTomatoesScore >= 50 ? midQuotes : badQuotes;
        chosenQuotes = [...chosenQuotes].sort(() => 0.5 - Math.random());

        const reviews = [
          {
            critic: "Variety",
            quote: chosenQuotes[0] || "A major cinematic release.",
            score: Math.floor(rottenTomatoesScore * 0.1),
            source: "Variety" as const
          },
          {
            critic: "Rotten Tomatoes Top Critic",
            quote: chosenQuotes[1] || "Full of spectacular highlights.",
            score: rottenTomatoesScore,
            source: "Rotten Tomatoes" as const
          },
          {
            critic: "Letterboxd Reviewer",
            quote: chosenQuotes[2] || "Absolute cinema.",
            score: Math.floor(letterboxdScore / 20),
            source: "Letterboxd" as const
          }
        ];

        // Music Synergy!
        let themeSongStreamsGained = 0;
        if (leadSong) {
          // Streaming multiplier for soundtrack song based on box office
          themeSongStreamsGained = Math.floor(totalBoxOffice / 4); // $100M Box Office -> 25,000,000 streams!
          finalSongs = finalSongs.map(s => {
            if (s.id === leadSong.id) {
              const currentStreams = s.streams;
              const newStreams = currentStreams + themeSongStreamsGained;
              const dailyGains = [...(s.dailyStreamGains || [])];
              dailyGains.push(Math.floor(themeSongStreamsGained / 2));
              return {
                ...s,
                streams: newStreams,
                dailyStreamGains: dailyGains,
                quality: Math.min(100, (s.quality || 50) + 12)
              };
            }
            return s;
          });
        }

        // Completed Film Object
        const newFilm: CompletedFilm = {
          id: shoot.id,
          movieTitle: shoot.movieTitle,
          role: shoot.role,
          type: shoot.type,
          upfrontFee: shoot.upfrontFee,
          quality,
          rottenTomatoesScore,
          letterboxdScore,
          openingWeekendBoxOffice,
          totalBoxOffice,
          status,
          releaseDate: { day: artist.currentDay, month: artist.currentMonth, year: artist.currentYear },
          reviews,
          leadSongId: shoot.leadSongId,
          themeSongStreamsGained
        };
        newCompletedFilms.unshift(newFilm);

        // Auto-Generate Award Nominations!
        const currentYear = artist.currentYear;
        if (shoot.type === 'Dramatic Special') {
          updatedHollywoodHistory.push({
            id: `nom-emmy-${Date.now()}`,
            year: currentYear,
            awardShow: 'Emmy Awards',
            category: 'Outstanding Lead Actor in a Special',
            workTitle: shoot.movieTitle,
            isWinner: false,
            coverArt: leadSong?.coverArt || null,
            movieTitle: shoot.movieTitle
          });
          if (leadSong) {
            updatedHollywoodHistory.push({
              id: `nom-emmy-song-${Date.now()}`,
              year: currentYear,
              awardShow: 'Emmy Awards',
              category: 'Outstanding Original Music & Lyrics',
              workTitle: leadSong.title,
              isWinner: false,
              coverArt: leadSong.coverArt,
              movieTitle: shoot.movieTitle
            });
          }
        }

        if (shoot.type === 'Musical Comedy') {
          updatedHollywoodHistory.push({
            id: `nom-tony-${Date.now()}`,
            year: currentYear,
            awardShow: 'Tony Awards',
            category: 'Best Performance by a Lead Actor',
            workTitle: shoot.movieTitle,
            isWinner: false,
            coverArt: leadSong?.coverArt || null,
            movieTitle: shoot.movieTitle
          });
          if (leadSong) {
            updatedHollywoodHistory.push({
              id: `nom-tony-score-${Date.now()}`,
              year: currentYear,
              awardShow: 'Tony Awards',
              category: 'Best Original Score',
              workTitle: leadSong.title,
              isWinner: false,
              coverArt: leadSong.coverArt,
              movieTitle: shoot.movieTitle
            });
          }
        }

        const ggCategory = shoot.type === 'Dramatic Special' ? 'Best Actor in a Motion Picture - Drama' : 'Best Actor in a Motion Picture - Musical/Comedy';
        updatedHollywoodHistory.push({
          id: `nom-globes-${Date.now()}`,
          year: currentYear,
          awardShow: 'Golden Globes',
          category: ggCategory,
          workTitle: shoot.movieTitle,
          isWinner: false,
          coverArt: leadSong?.coverArt || null,
          movieTitle: shoot.movieTitle
        });

        if (leadSong) {
          updatedHollywoodHistory.push({
            id: `nom-globes-song-${Date.now()}`,
            year: currentYear,
            awardShow: 'Golden Globes',
            category: 'Best Original Song - Motion Picture',
            workTitle: leadSong.title,
            isWinner: false,
            coverArt: leadSong.coverArt,
            movieTitle: shoot.movieTitle
          });
        }

        updatedHollywoodHistory.push({
          id: `nom-oscars-${Date.now()}`,
          year: currentYear,
          awardShow: 'Oscars',
          category: 'Best Actor in a Leading Role',
          workTitle: shoot.movieTitle,
          isWinner: false,
          coverArt: leadSong?.coverArt || null,
          movieTitle: shoot.movieTitle
        });

        if (leadSong) {
          updatedHollywoodHistory.push({
            id: `nom-oscars-song-${Date.now()}`,
            year: currentYear,
            awardShow: 'Oscars',
            category: 'Best Original Song',
            workTitle: leadSong.title,
            isWinner: false,
            coverArt: leadSong.coverArt,
            movieTitle: shoot.movieTitle
          });
        }

        // Add a Rotten Tomatoes press tweet!
        const pressTweet: Tweet = {
          id: `press-premiere-${Date.now()}`,
          authorHandle: "rottentomatoes",
          authorName: "Rotten Tomatoes",
          authorAvatar: "https://tse2.mm.bing.net/th/id/OIP.GNuJ0DiZuxXYDdPaNHfNaQHaE7?r=0&rs=1&pid=ImgDetMain&o=7&rm=3",
          content: `TOMATOMETER: "${shoot.movieTitle}" starring ${artist.name} debuts at a spectacular ${rottenTomatoesScore}%! "A triumphant cinematic event." 🍅🍿 #RottenTomatoes`,
          timestamp: "Just now",
          likes: Math.floor(Math.random() * 50000 + 10000),
          retweets: Math.floor(Math.random() * 12000 + 3000),
          replies: Math.floor(Math.random() * 1000 + 200),
          views: Math.floor(Math.random() * 2000000 + 500000),
          isVerified: true
        };
        updatedTweets = [pressTweet, ...updatedTweets];

        addNotification(
          'Box Office Premiere!',
          `"${shoot.movieTitle}" is in theaters! Rotten Tomatoes Score: ${rottenTomatoesScore}%!`,
          'System'
        );

        updatedActiveFilmShoot = undefined;
      }
    }

    // Dynamic Solo Stans & Group Members Progression (Real-life bias dynamics, solo releases & unique growth curves)
    const updatedGroupMembers = (artist.groupMembers || []).map((m, mIdx) => {
      const memberSoloSongs = finalSongs.filter(s => s.status === 'Released' && (s.memberId === m.id || s.artistName === m.name));
      const hasSoloReleases = memberSoloSongs.length > 0;
      
      let soloMonthlyListeners = 0;
      let soloStreams = 0;
      let soloSingleSales = 0;
      let soloAlbumSales = 0;
      let memberSoloDailyStreams = 0;
      let memberSoloDailySales = 0;

      if (hasSoloReleases) {
        const solo30DayStreams = memberSoloSongs.reduce((acc, s) => {
          const last30Gains = (s.dailyStreamGains || []).slice(-30);
          return acc + (last30Gains.length > 0 ? last30Gains.reduce((a, b) => a + b, 0) : (s.streams || 0));
        }, 0);
        const soloRepeatFactor = 5.5 + Math.min(5.0, (memberSoloSongs.length - 1) * 1.5);
        soloMonthlyListeners = Math.floor(solo30DayStreams / soloRepeatFactor);
        soloStreams = memberSoloSongs.reduce((acc, s) => acc + (s.streams || 0) + (s.appleMusicStreams || 0) + (s.youtubeMusicStreams || 0), 0);
        soloSingleSales = memberSoloSongs.filter(s => s.releaseType === ReleaseType.SINGLE || s.wasSingle).reduce((acc, s) => acc + (s.sales || 0) + (s.itunesSales || 0), 0);
        soloAlbumSales = memberSoloSongs.filter(s => s.releaseType === ReleaseType.ALBUM || s.releaseType === ReleaseType.EP || s.releaseType === ReleaseType.DELUXE).reduce((acc, s) => acc + (s.sales || 0) + (s.itunesSales || 0), 0);
        memberSoloDailyStreams = memberSoloSongs.reduce((acc, s) => {
          const lastGain = (s.dailyStreamGains || []).slice(-1)[0] || 0;
          return acc + lastGain;
        }, 0);
        memberSoloDailySales = memberSoloSongs.reduce((acc, s) => {
          const lastGain = (s.dailySalesGains || []).slice(-1)[0] || 0;
          return acc + lastGain;
        }, 0);
      }

      // Unique stan appeal factor (bias popularity in group)
      const stanFactor = m.stanAppealFactor || (1.0 + (mIdx % 5) * 0.12);
      // Random organic daily viral spike chance (e.g. viral fancam / trend on TikTok or Twitter)
      const viralBonus = Math.random() < 0.14 ? (1.6 + Math.random() * 1.8) : 1.0;
      const soloActivityFactor = hasSoloReleases ? Math.min(3.8, 1.2 + (memberSoloDailyStreams / 400000)) : 1.0;

      if (m.status === 'Left') {
        const stanGain = Math.floor((Math.random() * 65 + 20) * stanFactor * soloActivityFactor * viralBonus);
        const followerGain = Math.floor(stanGain * (1.7 + Math.random() * 0.5));
        const soloDailyEarnings = Math.floor(memberSoloDailyStreams * 0.0035 + memberSoloDailySales * 7);
        return {
          ...m,
          soloStansCount: (m.soloStansCount || 0) + stanGain,
          soloFollowers: (m.soloFollowers || 0) + followerGain,
          soloMonthlyListeners,
          soloMoney: m.soloMoney + soloDailyEarnings + Math.floor(Math.random() * 110 + 30),
          soloStreams,
          soloSingleSales,
          soloAlbumSales,
          instagramFollowers: (m.instagramFollowers || m.soloFollowers || 0) + Math.floor(followerGain * 0.72 + Math.random() * 8),
          twitterFollowers: (m.twitterFollowers || Math.floor((m.soloFollowers || 0) * 0.55)) + Math.floor(followerGain * 0.42 + Math.random() * 5),
          tiktokFollowers: (m.tiktokFollowers || Math.floor((m.soloFollowers || 0) * 0.75)) + Math.floor(followerGain * 0.62 + Math.random() * 7),
          youtubeSubscribers: (m.youtubeSubscribers || Math.floor((m.soloFollowers || 0) * 0.38)) + Math.floor(followerGain * 0.25 + Math.random() * 4)
        };
      } else if (m.status === 'Hiatus') {
        const stanGain = Math.floor((Math.random() * 120 + 40) * stanFactor * viralBonus);
        const followerGain = Math.floor(stanGain * (1.6 + Math.random() * 0.5));
        return {
          ...m,
          soloStansCount: (m.soloStansCount || 0) + stanGain,
          soloFollowers: (m.soloFollowers || 0) + followerGain,
          soloMonthlyListeners,
          soloMoney: m.soloMoney + Math.floor(Math.random() * 160 + 30),
          soloStreams,
          soloSingleSales,
          soloAlbumSales,
          instagramFollowers: (m.instagramFollowers || m.soloFollowers || 0) + Math.floor(followerGain * 0.65 + Math.random() * 8),
          twitterFollowers: (m.twitterFollowers || Math.floor((m.soloFollowers || 0) * 0.55)) + Math.floor(followerGain * 0.38 + Math.random() * 5),
          tiktokFollowers: (m.tiktokFollowers || Math.floor((m.soloFollowers || 0) * 0.75)) + Math.floor(followerGain * 0.55 + Math.random() * 7),
          youtubeSubscribers: (m.youtubeSubscribers || Math.floor((m.soloFollowers || 0) * 0.38)) + Math.floor(followerGain * 0.22 + Math.random() * 4)
        };
      } else {
        const groupPerformanceFactor = Math.min(3.2, 1.0 + (dailyStreamsTotal / 4500000));
        const stanGain = Math.floor((Math.random() * 240 + 85) * stanFactor * groupPerformanceFactor * soloActivityFactor * viralBonus);
        const followerGain = Math.floor(stanGain * (2.1 + (mIdx * 0.12 % 0.5) + Math.random() * 0.4));
        const activeCount = Math.max(1, artist.groupMembers?.filter(x => x.status === 'Active').length || 4);
        const memberGroupDailyCut = Math.floor((dailyStreamsTotal * 0.003 + dailySalesTotal * 6) / activeCount);
        const soloDailyEarnings = Math.floor(memberSoloDailyStreams * 0.0035 + memberSoloDailySales * 7);

        return {
          ...m,
          soloStansCount: (m.soloStansCount || 0) + stanGain,
          soloFollowers: (m.soloFollowers || 0) + followerGain,
          soloMonthlyListeners,
          soloMoney: m.soloMoney + Math.max(0, memberGroupDailyCut + soloDailyEarnings),
          soloStreams,
          soloSingleSales,
          soloAlbumSales,
          instagramFollowers: (m.instagramFollowers || m.soloFollowers || 0) + Math.floor(followerGain * 0.76 + Math.random() * 15),
          twitterFollowers: (m.twitterFollowers || Math.floor((m.soloFollowers || 0) * 0.58)) + Math.floor(followerGain * 0.44 + Math.random() * 10),
          tiktokFollowers: (m.tiktokFollowers || Math.floor((m.soloFollowers || 0) * 0.78)) + Math.floor(followerGain * 0.66 + Math.random() * 12),
          youtubeSubscribers: (m.youtubeSubscribers || Math.floor((m.soloFollowers || 0) * 0.38)) + Math.floor(followerGain * 0.28 + Math.random() * 6)
        };
      }
    });

    // Pop Crave tweet: Posted the next day after submitting to the Grammys
    let updatedGrammySubmissionPending = artist.grammySubmissionPendingTweet;
    let updatedGrammySubmissionsTweetedYear = artist.grammySubmissionsTweetedYear;
    const activeGrammyTargetYear = (artist.currentMonth >= 7) ? artist.currentYear + 1 : artist.currentYear;
    const currentGrammySubs = (artist.grammySubmissions || []).filter(s => s.year === activeGrammyTargetYear);

    if (currentGrammySubs.length > 0 && (artist.grammySubmissionPendingTweet || artist.grammySubmissionsTweetedYear !== activeGrammyTargetYear)) {
      const popCraveTweet = generatePopCraveGrammySubmissionsTweet({
        artist,
        targetGrammyYear: activeGrammyTargetYear,
        submissions: currentGrammySubs,
        totalDaysElapsed
      });

      if (popCraveTweet) {
        // Remove any previous Pop Crave submissions tweet for this Grammy year to keep it fresh
        updatedTweets = updatedTweets.filter(t => !t.id.startsWith(`popcrave-grammy-submissions-${activeGrammyTargetYear}`));
        updatedTweets.unshift(popCraveTweet);
        updatedGrammySubmissionPending = false;
        updatedGrammySubmissionsTweetedYear = activeGrammyTargetYear;
      }
    }

    let updatedInHiatus = Boolean(artist.inHiatus);
    let updatedHiatusDaysRemaining = artist.hiatusDaysRemaining !== undefined ? artist.hiatusDaysRemaining : 0;
    if (updatedInHiatus && updatedHiatusDaysRemaining > 0) {
      updatedHiatusDaysRemaining -= 1;
      if (updatedHiatusDaysRemaining <= 0) {
        updatedInHiatus = false;
      }
    }

    // 5. Real-Life Booked Festival Execution
    let updatedBookedFestivals = [...(artist.bookedFestivals || [])];
    let updatedFestivalHistory = [...(artist.festivalHistory || [])];
    let updatedCountryPopularity = artist.countryPopularity ? { ...artist.countryPopularity } : undefined;
    let festivalPrestigeBonus = 0;
    let festivalPayoutToday = 0;
    const festivalYouTubeVideos: YouTubeVideo[] = [];

    const dueFestivals = updatedBookedFestivals.filter(
      f => f.status === 'Booked' && f.day === nextDay && f.month === nextMonth && f.year === nextYear
    );

    if (dueFestivals.length > 0) {
      for (const bookedFest of dueFestivals) {
        const result = executeBookedFestivalDay(artist, bookedFest, nextDay, nextMonth, nextYear);
        newMoney += result.payout;
        festivalPayoutToday += result.payout;
        newFollowers += result.followerGain;
        festivalPrestigeBonus += result.prestigeGain;

        updatedBoosts = [...updatedBoosts, result.boost];
        festivalYouTubeVideos.unshift(result.youtubeVideo);
        updatedTweets = [result.recapTweet, ...updatedTweets];
        updatedFestivalHistory = [result.performance, ...updatedFestivalHistory];

        const code = result.countryCode;
        const festMeta = REAL_FESTIVALS.find(rf => rf.id === bookedFest.festivalId || rf.name === bookedFest.name);
        const defaultNames: Record<string, { country: string; flag: string; basePop: number }> = {
          US: { country: 'United States', flag: '🇺🇸', basePop: 68 },
          UK: { country: 'United Kingdom', flag: '🇬🇧', basePop: 48 },
          CA: { country: 'Canada', flag: '🇨🇦', basePop: 42 },
          JP: { country: 'Japan', flag: '🇯🇵', basePop: 28 },
          BR: { country: 'Brazil', flag: '🇧🇷', basePop: 40 },
          ES: { country: 'Spain', flag: '🇪🇸', basePop: 30 },
        };
        const existingCountry = (updatedCountryPopularity || {})[code];
        const fallbackInfo = defaultNames[code] || {
          country: festMeta?.location || code,
          flag: festMeta?.countryFlag || '🌍',
          basePop: 30,
        };
        const nextPop = Math.min(100, (existingCountry?.popularity ?? fallbackInfo.basePop) + result.popularityDelta);
        updatedCountryPopularity = {
          ...(updatedCountryPopularity || {}),
          [code]: {
            country: existingCountry?.country || fallbackInfo.country,
            code,
            flag: existingCountry?.flag || fallbackInfo.flag,
            popularity: nextPop,
            fans: (existingCountry?.fans || 150000) + Math.floor(result.followerGain * 0.65),
          },
        };

        updatedBookedFestivals = updatedBookedFestivals.map(b =>
          b.id === bookedFest.id ? { ...b, status: 'Completed' } : b
        );

        updatedEmails = updatedEmails.map(e =>
          e.type === 'festival_offer' &&
          e.festivalOffer &&
          ((bookedFest.festivalId && e.festivalOffer.festivalId === bookedFest.festivalId && e.festivalOffer.year === bookedFest.year) ||
            (e.festivalOffer.festivalName === bookedFest.name && e.festivalOffer.year === bookedFest.year))
            ? { ...e, festivalOffer: { ...e.festivalOffer, status: 'completed' } }
            : e
        );

        addNotification(
          'Festival Performance Complete!',
          `Your ${bookedFest.billingTier || 'live'} set at ${bookedFest.name} drew ${result.performance.attendance.toLocaleString()} fans (${result.performance.rating}/100)!`,
          'System'
        );
      }
    }

    // Sync official Award Show performance invitations (strictly requires >= 1 nomination)
    const awardOfferSync = syncAwardPerformanceOffers({
      ...artist,
      currentDay: nextDay,
      currentMonth: nextMonth,
      currentYear: nextYear,
      emails: updatedEmails,
    });
    if (awardOfferSync.changed) {
      updatedEmails = awardOfferSync.emails;
    }

    // =========================================================================
    // ANNUAL REAL-WORLD TAXES (Accumulate YTD, rollover Jan 1, file Apr 15)
    // =========================================================================
    let updatedTaxLedgerYTD = artist.taxLedgerYTD && artist.taxLedgerYTD.year === artist.currentYear
      ? { ...artist.taxLedgerYTD }
      : createEmptyTaxLedger(artist.currentYear);
    let updatedUnfiledTaxLedger = artist.unfiledTaxLedger ? { ...artist.unfiledTaxLedger } : null;
    let updatedTaxHistory = [...(artist.taxHistory || [])];
    let updatedPendingTaxStatement = artist.pendingTaxStatement || null;
    let updatedLastTaxYearFiled = artist.lastTaxYearFiled;

    // Accumulate today's taxable career earnings
    updatedTaxLedgerYTD.streaming += Math.max(0, Math.floor(streamingRevenue || 0));
    updatedTaxLedgerYTD.touring += Math.max(0, Math.floor((effectiveTourRevenue || 0) + (festivalPayoutToday || 0)));
    updatedTaxLedgerYTD.merch += Math.max(0, Math.floor(effectiveMerchRevenue || 0));
    updatedTaxLedgerYTD.brandDeals += Math.max(0, Math.floor(effectiveBrandPassive || 0));
    updatedTaxLedgerYTD.licensing += Math.max(0, Math.floor(coverLicensingPassiveIncome || 0));
    updatedTaxLedgerYTD.films += Math.max(0, Math.floor(concertFilmRevenueToday || 0));

    // Rollover on Jan 1 to close out the completed tax year
    if (nextYear > artist.currentYear) {
      if (getLedgerGrossIncome(updatedTaxLedgerYTD) >= 1000) {
        updatedUnfiledTaxLedger = updatedTaxLedgerYTD;
        addNotification(
          'Tax Forms Ready',
          `Your ${artist.currentYear} tax documents are ready. Taxes will be filed and deducted on April 15.`,
          'System'
        );
      }
      updatedTaxLedgerYTD = createEmptyTaxLedger(nextYear);
    }

    // File & deduct automatically on Tax Day (April 15) or first day after April 15 if unfiled
    const isTaxDayOrPast = (nextMonth > 3) || (nextMonth === 3 && nextDay >= 15);
    if (
      isTaxDayOrPast &&
      updatedUnfiledTaxLedger &&
      updatedLastTaxYearFiled !== updatedUnfiledTaxLedger.year &&
      getLedgerGrossIncome(updatedUnfiledTaxLedger) >= 1000
    ) {
      const balanceBeforeTax = Math.floor(newMoney + concertFilmRevenueToday);
      const statement = calculateAnnualTaxStatement({
        ledger: updatedUnfiledTaxLedger,
        filedDate: { day: nextDay, month: nextMonth, year: nextYear },
        balanceBefore: balanceBeforeTax,
      });
      newMoney -= statement.totalTax;
      updatedPendingTaxStatement = statement;
      updatedTaxHistory = [statement, ...updatedTaxHistory].slice(0, 20);
      updatedLastTaxYearFiled = statement.taxYear;
      updatedUnfiledTaxLedger = null;
      addNotification(
        'Taxes Deducted',
        `$${statement.totalTax.toLocaleString()} (${statement.effectiveTaxRate.toFixed(1)}%) was deducted for your ${statement.taxYear} taxes.`,
        'System'
      );
    }

    const updatedProfile: ArtistProfile = {
      ...artist,
      taxLedgerYTD: updatedTaxLedgerYTD,
      unfiledTaxLedger: updatedUnfiledTaxLedger,
      taxHistory: updatedTaxHistory,
      pendingTaxStatement: updatedPendingTaxStatement,
      lastTaxYearFiled: updatedLastTaxYearFiled,
      inHiatus: updatedInHiatus,
      hiatusDaysRemaining: updatedHiatusDaysRemaining,
      hiatusTotalDays: artist.hiatusTotalDays,
      hiatusType: artist.hiatusType,
      totalHiatusDaysTaken: artist.inHiatus ? (artist.totalHiatusDaysTaken || 0) + 1 : artist.totalHiatusDaysTaken,
      evergreenCatalogDailyRoyalties: dailyEvergreenRoyaltiesTotal,
      energy: artist.inHiatus ? 100 : artist.energy,
      vocalHealth: artist.inHiatus ? 100 : artist.vocalHealth,
      grammySubmissionPendingTweet: updatedGrammySubmissionPending,
      grammySubmissionsTweetedYear: updatedGrammySubmissionsTweetedYear,
      groupMembers: updatedGroupMembers,
      age: updatedAge,
      currentDay: nextDay,
      currentMonth: nextMonth,
      currentYear: nextYear,
      morganWallenOfferReceived,
      morganWallenInvitePending,
      demiLovatoOfferReceived,
      demiLovatoInvitePending,
      songs: finalSongs,
      youtubeVideos: [...festivalYouTubeVideos, ...updatedYouTubeVideos],
      emails: updatedEmails.slice(0, 100),
      bookedFestivals: updatedBookedFestivals,
      festivalHistory: updatedFestivalHistory,
      ...(updatedCountryPopularity ? { countryPopularity: updatedCountryPopularity } : {}),
      licensedSongs: updatedLicensedSongs,
      activeSyncDeals: updatedActiveSyncDeals,
      activeAirplay: updatedAirplay,
      activeFilmShoot: updatedActiveFilmShoot,
      completedFilms: newCompletedFilms,
      hollywoodHistory: updatedHollywoodHistory,
      dailyStreamGains: updatedArtistDailyGains,
      dailyAppleMusicStreamGains: updatedArtistAppleMusicDailyGains,
      dailyYoutubeMusicStreamGains: updatedArtistYoutubeMusicDailyGains,
      dailyAmazonMusicStreamGains: updatedArtistAmazonMusicDailyGains,
      dailySoundCloudStreamGains: updatedArtistSoundCloudDailyGains,
      billboardHistory: updatedBillboardHistory,
      billboard200History: updatedBillboard200History,
      billboardAlternativeHistory: updatedBillboardAlternativeHistory,
      billboardAlternative200History: updatedBillboardAlternative200History,
      billboardRapHistory: updatedBillboardRapHistory,
      billboardRap200History: updatedBillboardRap200History,
      billboardCountryHistory: updatedBillboardCountryHistory,
      billboardCountry200History: updatedBillboardCountry200History,
      billboardGlobalHistory: updatedBillboardGlobalHistory,
      billboardGlobalExclUsHistory: updatedBillboardGlobalExclUsHistory,
      ukSinglesHistory: updatedUkSinglesHistory,
      ukAlbumsHistory: updatedUkAlbumsHistory,
      billboardKoreaHistory: updatedBillboardKoreaHistory,
      circleDigitalHistory: updatedCircleDigitalHistory,
      circleAlbumHistory: updatedCircleAlbumHistory,
      canadianHot100History: updatedCanadianHot100History,
      canadianAlbumsHistory: updatedCanadianAlbumsHistory,
      lastBillboardUpdateDay: lastBBUpdate,
      merch: updatedMerch,
      corporateRadioDeals: updatedCorporateRadioDeals,
      weeklyMostAddedReport: updatedWeeklyMostAddedReport,
      activeBoosts: updatedBoosts,
      brandDeals: updatedBrandDeals,
      brandRelationships: updatedBrandRelationships,
      tweets: deduplicateTweets(updatedTweets),
      lastItunesChartRanks: updatedItunesChartRanks,
      instagramPosts: updatedInstagramPosts,
      instagramStories: updatedInstagramStories,
      snapchatStories: (artist.snapchatStories || []).filter(s => (totalDaysElapsed - s.dayPosted) < 2),
      snapchatRevenueHistory: [
        ...(artist.snapchatRevenueHistory || []),
        { day: totalDaysElapsed, amount: snapchatRevenueToday }
      ].slice(-30),
      peakMonthlyListeners: newPeakListeners,
      achievedMilestones: Array.from(new Set(newAchievedMilestones)),
      tours: updatedTours,
      concertFilms: updatedConcertFilms,
      staffMorale: newMorale,
      trendingBrandGenre: newTrendingBrandGenre,
      officeTier: artist.officeTier || 'Home Office',
      contract: updatedContract,
      myspaceData: artist.myspaceData ? {
        ...artist.myspaceData,
        totalPlays: artist.myspaceData.totalPlays + Math.floor((artist.myspaceData.undergroundHype || 40) * 15 + Math.random() * 80 + 120),
        profileViews: artist.myspaceData.profileViews + Math.floor((artist.myspaceData.undergroundHype || 40) * 35 + Math.random() * 150 + 250),
        friendsCount: artist.myspaceData.friendsCount + Math.floor(Math.random() * 5 + 2),
      } : undefined,
      stats: { 
        ...artist.stats, 
        satisfaction: artist.inHiatus ? Math.min(100, (artist.stats.satisfaction || 50) + 1) : artist.stats.satisfaction,
        loyalty: artist.inHiatus ? Math.min(100, (artist.stats.loyalty || 50) + 0.15) : artist.stats.loyalty,
        prestige: Math.min(100, (artist.stats.prestige || 10) + festivalPrestigeBonus),
        streams: artist.stats.streams + dailyStreamsTotal, 
        appleMusicStreams: (artist.stats.appleMusicStreams || 0) + dailyAppleMusicStreamsTotal, 
        amazonMusicStreams: (artist.stats.amazonMusicStreams || 0) + dailyAmazonMusicStreamsTotal, 
        youtubeMusicStreams: (artist.stats.youtubeMusicStreams || 0) + dailyYoutubeMusicStreamsTotal, 
        soundCloudStreams: (artist.stats.soundCloudStreams || 0) + dailySoundCloudStreamsTotal, 
        sales: artist.stats.sales + dailySalesTotal, 
        money: newMoney + dailyEvergreenRoyaltiesTotal + concertFilmRevenueToday, 
        followers: newFollowers, 
        youtubeSubscribers: newYoutubeSubs, 
        instagramFollowers: newInstagramFollowers, 
        twitterFollowers: newTwitterFollowers,
        tiktokFollowers: newTiktokFollowers,
        snapchatFollowers: newSnapchatFollowers,
        snapchatDailyRevenue: snapchatRevenueToday,
        monthlyListeners: artistMonthlyListeners, 
        appleMusicMonthlyListeners: artistAppleMusicMonthlyListeners, 
        youtubeMusicMonthlyListeners: artistYoutubeMusicMonthlyListeners, 
        amazonMusicMonthlyListeners: artistAmazonMusicMonthlyListeners, 
        soundCloudMonthlyListeners: artistSoundCloudMonthlyListeners 
      }
    };
    return {
      updatedProfile,
      isFestival: false,
      festivalId: dueFestivals[0]?.id
    };
  };

  const handleFastForwardHiatus = async (
    days: number,
    hiatusType: string,
    onProgress?: (current: number, total: number, profile: ArtistProfile) => void
  ): Promise<ArtistProfile | null> => {
    const currentActiveId = activeSlotIdRef.current;
    if (currentActiveId === null) return null;
    const currentSlots = slotsRef.current;
    const slot = currentSlots.find(s => s.id === currentActiveId);
    if (!slot || !slot.artist) return null;

    let currentArtist: ArtistProfile = {
      ...slot.artist,
      inHiatus: true,
      hiatusDaysRemaining: days,
      hiatusTotalDays: days,
      hiatusType: hiatusType,
      totalHiatusDaysTaken: (slot.artist.totalHiatusDaysTaken || 0) + days
    };

    for (let day = 1; day <= days; day++) {
      const { updatedProfile } = computeNextDay(currentArtist);
      currentArtist = {
        ...updatedProfile,
        stats: syncMainFollowers(updatedProfile.stats)
      };

      if (day % 2 === 0 || day === days) {
        if (onProgress) {
          onProgress(day, days, currentArtist);
        }
        await new Promise(r => setTimeout(r, 12));
      }
    }

    currentArtist = {
      ...currentArtist,
      inHiatus: false,
      hiatusDaysRemaining: 0,
      energy: 100,
      vocalHealth: 100,
      lastHiatusReturnDay: toRealCalendarDays({ year: currentArtist.currentYear, month: currentArtist.currentMonth, day: currentArtist.currentDay }),
      stats: {
        ...currentArtist.stats,
        satisfaction: 100
      }
    };

    const nextSlots = currentSlots.map(s => s.id === currentActiveId ? { ...s, artist: currentArtist } : s);
    slotsRef.current = nextSlots;
    setSlots(nextSlots);
    saveLocalSlotsImmediate(nextSlots);
    if (userRef.current && currentActiveId !== null) {
      saveUserSlot(userRef.current.uid, currentActiveId, { id: currentActiveId, artist: currentArtist, isEmpty: false }).catch(() => {});
    }

    return currentArtist;
  };

  const handleNextDay = () => {
    const currentActiveId = activeSlotIdRef.current;
    if (currentActiveId === null) return;
    const currentSlots = slotsRef.current;
    const slot = currentSlots.find(s => s.id === currentActiveId);
    if (!slot || !slot.artist) return;

    const { updatedProfile, isFestival, festivalId } = computeNextDay(slot.artist);

    // Apply the updated state immediately into slotsRef and state
    const syncedProfile = {
      ...updatedProfile,
      stats: syncMainFollowers(updatedProfile.stats)
    };
    const nextSlots = currentSlots.map(s => s.id === currentActiveId ? { ...s, artist: syncedProfile } : s);
    slotsRef.current = nextSlots;
    setSlots(nextSlots);

    // Festival trigger removed
  };

  // Automatically sync Challenge Mode player stats as the player progresses (debounced & no-op suppressed)
  useEffect(() => {
    const serverCode = currentArtist?.challengeServer?.code;
    const uid = challengeSessionUid;
    if (view !== 'HOME' || !currentArtist || !serverCode || !uid) return;
    const timer = setTimeout(() => {
      syncChallengePlayerStats(uid, currentArtist).catch(() => {});
    }, 1500);
    return () => clearTimeout(timer);
  }, [currentArtist, challengeSessionUid, view]);

  const handleBack = () => {
    setPendingChallengeServer(null);
    setView('SAVES');
    setActiveSlotId(null);
  };
  const handleSignContract = (updatedProfile: ArtistProfile) => {
    if (activeSlotId === null) return;
    const syncedProfile = {
      ...updatedProfile,
      stats: syncMainFollowers(updatedProfile.stats)
    };
    const updatedSlots = slots.map(slot => slot.id === activeSlotId ? { ...slot, artist: syncedProfile } : slot);
    slotsRef.current = updatedSlots;
    setSlots(updatedSlots);
    saveLocalSlotsImmediate(updatedSlots);
    if (userRef.current && activeSlotId !== null) {
      const currentSlot = updatedSlots.find(s => s.id === activeSlotId);
      if (currentSlot) saveUserSlot(userRef.current.uid, activeSlotId, currentSlot).catch(() => {});
    }
    setView('HOME');
  };

  return (
    <div className="game-container mesh-bg flex flex-col">
      <main className="flex-1 relative z-10 overflow-hidden">
        {view === 'SAVES' && (
          <div className="h-full overflow-y-auto custom-scroll">
            <ScreenErrorBoundary onReset={() => window.location.reload()}>
              <SaveScreen 
                slots={slots} 
                onSelectSlot={handleSelectSlot} 
                onImportSlot={handleImportSlot} 
                onDeleteSlot={handleDeleteSlot}
                isLoadingSlots={isLoadingSlots}
                isHydratingStorage={!isStorageReady}
                onContinueOffline={() => setIsLoadingSlots(false)}
              />
            </ScreenErrorBoundary>
          </div>
        )}
        {view === 'MODE_SELECT' && (
          <div className="h-full overflow-y-auto custom-scroll">
            <ScreenErrorBoundary onReset={handleBack}>
              <React.Suspense fallback={<ScreenLoader />}>
                <ModeSelectScreen
                  user={user}
                  onBack={handleBack}
                  onSelectSolo={() => {
                    setPendingChallengeServer(null);
                    setView('CREATION');
                  }}
                  onChallengeReady={(serverInfo) => {
                    setPendingChallengeServer(serverInfo);
                    setView('CREATION');
                  }}
                />
              </React.Suspense>
            </ScreenErrorBoundary>
          </div>
        )}
        {view === 'CREATION' && (
          <div className="h-full overflow-y-auto custom-scroll">
            <ScreenErrorBoundary onReset={handleBack}>
              <React.Suspense fallback={<ScreenLoader />}>
                <ArtistCreation
                  onBack={() => setView('MODE_SELECT')}
                  onSave={handleCreateArtist}
                  challengeServer={pendingChallengeServer}
                  challengeUserUid={challengeSessionUid}
                />
              </React.Suspense>
            </ScreenErrorBoundary>
          </div>
        )}
        {view === 'CONTRACT' && currentArtist && (
          <div className="h-full overflow-y-auto custom-scroll">
            <ScreenErrorBoundary onReset={handleBack} backupProfile={currentArtist}>
              <React.Suspense fallback={<ScreenLoader />}>
                <ContractScreen artist={currentArtist} onSign={handleSignContract} />
              </React.Suspense>
            </ScreenErrorBoundary>
          </div>
        )}
        {view === 'HOME' && currentArtist && (
          <div className="h-full overflow-hidden">
            <ScreenErrorBoundary onReset={handleBack} backupProfile={currentArtist}>
              <HomeScreen 
                artist={currentArtist} 
                onUpdateArtist={handleUpdateArtist}
                onExit={handleBack}
                onNextDay={handleNextDay}
                onFastForwardHiatus={handleFastForwardHiatus}
              />
            </ScreenErrorBoundary>
          </div>
        )}
        
        {view !== 'SAVES' && view !== 'MODE_SELECT' && view !== 'CREATION' && !(view === 'CONTRACT' && currentArtist) && !(view === 'HOME' && currentArtist) && (
          <div className="h-full overflow-y-auto custom-scroll">
            <ScreenErrorBoundary onReset={() => window.location.reload()}>
              <SaveScreen 
                slots={slots} 
                onSelectSlot={handleSelectSlot} 
                onImportSlot={handleImportSlot} 
                onDeleteSlot={handleDeleteSlot}
                isLoadingSlots={isLoadingSlots}
                isHydratingStorage={!isStorageReady}
                onContinueOffline={() => setIsLoadingSlots(false)}
              />
            </ScreenErrorBoundary>
          </div>
        )}
      </main>

      {/* Annual Tax Day Pop-Up Statement */}
      {view === 'HOME' && currentArtist?.pendingTaxStatement && (
        <TaxStatementModal
          statement={currentArtist.pendingTaxStatement}
          artistName={currentArtist.name}
          onAcknowledge={() =>
            handleUpdateArtist({
              ...currentArtist,
              pendingTaxStatement: null,
            })
          }
        />
      )}

      {/* Notification Toasts */}
      <div className="fixed top-3 left-1/2 -translate-x-1/2 z-[9999] flex flex-col gap-2 pointer-events-none w-[calc(100%-24px)] max-w-[400px]">
        {notifications.map(n => (
          <div key={n.id} className="bg-zinc-900/95 border border-zinc-800 text-white p-3.5 rounded-2xl shadow-2xl w-full animate-in slide-in-from-top-4 duration-300 pointer-events-auto">
            <div className="flex items-start justify-between gap-2 mb-1">
              <div className="flex items-center gap-2.5 min-w-0 pt-0.5">
                <div className={`w-2 h-2 rounded-full shrink-0 ${n.type === 'Chart' ? 'bg-blue-500' : n.type === 'Award' ? 'bg-pink-500' : 'bg-green-500'}`} />
                <h4 className="text-[11px] font-black uppercase tracking-widest truncate">{n.title}</h4>
              </div>
              <button
                type="button"
                aria-label="Dismiss alert"
                onClick={() => setNotifications(prev => prev.filter(item => item.id !== n.id))}
                className="p-1 -m-1 text-zinc-400 hover:text-white hover:bg-white/10 rounded-full transition-colors shrink-0 cursor-pointer"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>
            <p className="text-xs text-zinc-400 font-medium leading-snug pr-4">{n.message}</p>
          </div>
        ))}
      </div>
    </div>
  );
};

export default App;