import { ArtistProfile, Song, YouTubeVideo } from '../../types';
import { toRealCalendarDays } from './dateUtils';

export interface GameDateLike {
  day?: number;
  month?: number;
  year?: number;
}

export const toGameDays = (d?: GameDateLike | null): number => toRealCalendarDays(d);

export const getVideoTypeBaseRatio = (type: string): number => {
  switch (type) {
    case 'Official Music Video':
      return 0.55;
    case 'Official Visualizer':
      return 0.20;
    case 'Official Lyric Video':
      return 0.16;
    case 'Official Audio':
      return 0.15;
    case 'Performance Video':
      return 0.34;
    case 'Choreography Version':
      return 0.58;
    default:
      return 0.10;
  }
};

export const getSongDailyDemand = (song?: Partial<Song> | null, curDate?: GameDateLike | null): number => {
  if (!song) return 0;
  const totalStreams = Math.max(0, Number(song.streams) || 0);
  const gains = Array.isArray(song.dailyStreamGains)
    ? song.dailyStreamGains.map((g) => Math.max(0, Number(g) || 0)).filter((g) => Number.isFinite(g))
    : [];

  if (gains.length >= 3) {
    const recent = gains.slice(-3);
    const avg = recent.reduce((sum, val) => sum + val, 0) / recent.length;
    if (avg > 0) return Math.floor(avg);
  } else if (gains.length > 0) {
    const last = gains[gains.length - 1];
    if (last > 0) return Math.floor(last);
  }

  if (totalStreams <= 0) return 0;

  const curTotal = toGameDays(curDate);
  const relTotal = song.releaseDate ? toGameDays(song.releaseDate) : curTotal;
  const daysOld = Math.max(0, curTotal - relTotal);

  if (daysOld <= 1) {
    const firstDay = Math.max(0, Number(song.firstDayStreams) || 0);
    return Math.floor(Math.max(firstDay, totalStreams));
  }

  // Fallback estimate for older songs missing recent dailyStreamGains
  return Math.floor(totalStreams / Math.max(7, daysOld * 1.4));
};

export const getSongUploadSnapshot = (
  song: Partial<Song> | null | undefined,
  curDate: GameDateLike,
  existingMvViews = 0
) => {
  const curTotal = toGameDays(curDate);
  const relTotal = song?.releaseDate ? toGameDays(song.releaseDate) : curTotal;
  const uploadSongDaysOld = song?.releaseDate ? Math.max(0, curTotal - relTotal) : 0;
  const streamsAtUpload = Math.max(0, Number(song?.streams) || 0);
  const dailyStreamsAtUpload = getSongDailyDemand(song, curDate);
  const firstDayStreams = Math.max(0, Number(song?.firstDayStreams) || 0);

  const isReleased =
    song?.status === 'Released' ||
    (!song?.status && (streamsAtUpload > 0 || uploadSongDaysOld > 0));
  const wasSongAlreadyOut = Boolean(
    isReleased &&
      streamsAtUpload > 0 &&
      (uploadSongDaysOld >= 2 || (firstDayStreams > 0 && streamsAtUpload > firstDayStreams * 1.25))
  );

  return {
    streamsAtUpload,
    dailyStreamsAtUpload,
    uploadSongDaysOld,
    wasSongAlreadyOut,
    mvViewsAtUpload: Math.max(0, Number(existingMvViews) || 0),
  };
};

/**
 * Deterministic teaser growth curve:
 * - Day 0 (upload day): 0
 * - Day 1: 72% (big peak)
 * - Day 2: 90% (+18%, sharp slowdown)
 * - Day 3: 97% (+7%, stabilizes)
 * - Day 4+: tiny decaying trickle capped at 1.03 (+6% max ever after Day 3)
 */
export const getTeaserGrowthFactor = (daysSinceUpload: number): number => {
  const d = Math.max(0, daysSinceUpload);
  if (d <= 0) return 0;
  if (d === 1) return 0.72;
  if (d === 2) return 0.90;
  if (d === 3) return 0.97;
  return 0.97 + Math.min(0.06, 0.06 * (1 - Math.exp(-(d - 3) / 14)));
};

/**
 * BTS front-loaded curve (most views arrive in first ~10-14 days, then trickle flat).
 */
export const getBtsGrowthFactor = (daysSinceUpload: number): number => {
  const d = Math.max(0, daysSinceUpload);
  if (d <= 0) return 0;
  if (d === 1) return 0.45;
  if (d === 2) return 0.65;
  if (d === 3) return 0.77;
  return Math.min(1.0, 0.77 + 0.23 * (1 - Math.exp(-(d - 3) / 10)));
};

/**
 * Premiere bonus progress for A-List ($500K) music videos.
 * Delivers a huge opening-day spike, cools rapidly on Days 2-3, and flattens to ~0 daily extra after ~1 week.
 */
const getAListPremiereProgress = (daysSinceUpload: number): number => {
  const d = Math.max(0, daysSinceUpload);
  if (d <= 0) return 0;
  if (d === 1) return 0.85;
  if (d === 2) return 0.95;
  if (d === 3) return 0.985;
  return Math.min(1.0, 0.985 + 0.015 * (1 - Math.exp(-(d - 3) / 4)));
};

/**
 * Compute effective stream demand base for a video.
 * Late uploads (wasSongAlreadyOut === true) exclude pre-upload lifetime streams
 * and start fresh from current daily demand + new streams gained after upload.
 */
export const getEffectiveVideoStreams = (
  video: Partial<YouTubeVideo>,
  song: Partial<Song> | null | undefined,
  curDate: GameDateLike,
  demandLeadDays = 1.6
): number => {
  if (!song) return 0;
  const totalStreams = Math.max(0, Number(song.streams) || 0);

  if (video.wasSongAlreadyOut) {
    const startStreams = Math.max(0, Number(video.streamsAtUpload) || 0);
    const newStreamsSinceUpload = Math.max(0, totalStreams - startStreams);
    const demandBase = Math.max(
      0,
      video.dailyStreamsAtUpload !== undefined
        ? Number(video.dailyStreamsAtUpload) || 0
        : getSongDailyDemand(song, curDate)
    );
    return newStreamsSinceUpload + demandBase * demandLeadDays;
  }

  return totalStreams;
};

/**
 * Compute Official Music Video views with NO artificial 50K floor.
 * A-List ($500K) creates a ~2.2x Day-1 debut spike anchored to launch demand,
 * then decays rapidly back to the normal 0.55x stream rate.
 */
export const computeMusicVideoViews = (
  video: Partial<YouTubeVideo>,
  song: Partial<Song> | null | undefined,
  daysSinceUpload: number,
  curDate: GameDateLike,
  overrideStreamVolume?: number
): number => {
  const d = Math.max(0, daysSinceUpload);
  if (d <= 0) return 0;

  const baseRatio = getVideoTypeBaseRatio('Official Music Video');
  const effectiveStreams =
    overrideStreamVolume !== undefined
      ? Math.max(0, overrideStreamVolume)
      : getEffectiveVideoStreams(video, song, curDate, 1.8);

  if (effectiveStreams <= 0) return 0;

  if (video.directorType === 'Indie') {
    const indieGrowth = Math.min(1.12, Math.log10(d + 1) / Math.log10(150));
    const indieBoost = 1.0 + 0.12 * Math.exp(-Math.max(0, d - 1) / 20);
    return Math.max(0, Math.floor(effectiveStreams * baseRatio * indieBoost * indieGrowth));
  }

  const normalGrowth = Math.min(1.0, Math.log10(d + 1) / Math.log10(31));
  const normalViews = effectiveStreams * baseRatio * normalGrowth;

  if (video.directorType === 'A-List') {
    let launchDemand = 0;
    if (overrideStreamVolume !== undefined) {
      launchDemand = Math.max(0, overrideStreamVolume);
    } else if (video.wasSongAlreadyOut) {
      const dailyAtUpload =
        video.dailyStreamsAtUpload !== undefined
          ? Number(video.dailyStreamsAtUpload) || 0
          : getSongDailyDemand(song, curDate);
      launchDemand = Math.max(0, dailyAtUpload * 2.4);
    } else {
      const firstDay = Math.max(0, Number(song?.firstDayStreams) || 0);
      const gain0 =
        Array.isArray(song?.dailyStreamGains) && song!.dailyStreamGains!.length > 0
          ? Math.max(0, Number(song!.dailyStreamGains![0]) || 0)
          : 0;
      const startSnapshot = Math.max(0, Number(video.streamsAtUpload) || 0);
      launchDemand = Math.max(firstDay, gain0, startSnapshot);
      if (launchDemand <= 0) {
        launchDemand = effectiveStreams;
      }
    }

    // Anchored hype pool so Day 1 is ~2.2x a normal MV debut, then fades back to normal daily pace
    const premierePool = launchDemand * baseRatio * 0.28;
    const premiereBonus = premierePool * getAListPremiereProgress(d);
    return Math.max(0, Math.floor(normalViews + premiereBonus));
  }

  return Math.max(0, Math.floor(normalViews));
};

/**
 * Compute Day-1 MV debut views using timeline-accurate streams (no 50K/100K fake floors).
 */
export const computeMvDay1Views = (
  video: Partial<YouTubeVideo>,
  song: Partial<Song> | null | undefined,
  curDate: GameDateLike,
  includeReleaseDayExtra = true
): number => {
  if (video.wasSongAlreadyOut) {
    const demand = Math.max(
      0,
      video.dailyStreamsAtUpload !== undefined
        ? Number(video.dailyStreamsAtUpload) || 0
        : getSongDailyDemand(song, curDate)
    );
    const day1Volume = demand * 2.4;
    return computeMusicVideoViews(video, song, 1, curDate, day1Volume);
  }

  const gains: number[] = Array.isArray(song?.dailyStreamGains)
    ? song!.dailyStreamGains!.map((g) => Math.max(0, Number(g) || 0))
    : [];
  const totalGains = gains.reduce((a, b) => a + b, 0);
  const baselineStreams = Math.max(0, (Number(song?.streams) || 0) - totalGains);

  let streamsAtMvDay1 = Math.max(0, Number(song?.streams) || 0);
  if (gains.length > 0 && video.uploadDate) {
    const upTotal = toGameDays(video.uploadDate);
    const relTotal = song?.releaseDate ? toGameDays(song.releaseDate) : upTotal;
    const daysDiff = Math.max(1, upTotal + 1 - relTotal + (includeReleaseDayExtra ? 1 : 0));
    if (gains.length > daysDiff) {
      const slicedGains = gains.slice(0, daysDiff).reduce((a, b) => a + b, 0);
      streamsAtMvDay1 = baselineStreams + slicedGains;
    }
  }

  const streamVolume = Math.max(
    streamsAtMvDay1,
    Math.max(0, Number(song?.firstDayStreams) || 0),
    gains[0] || 0
  );

  return computeMusicVideoViews(video, song, 1, curDate, streamVolume);
};

export const getVideoDeterministicHash = (video: Partial<YouTubeVideo>): number => {
  let hash = 0;
  const seedStr = String(video.id || '') + String(video.title || '');
  for (let i = 0; i < seedStr.length; i++) {
    hash = (hash << 5) - hash + seedStr.charCodeAt(i);
    hash |= 0;
  }
  return hash;
};

/**
 * Unified realistic view calculator for all YouTube video types.
 */
export const computeYouTubeVideoViews = (
  video: YouTubeVideo,
  artist: ArtistProfile,
  song: Song | undefined,
  mvVideo: YouTubeVideo | undefined,
  curDate: GameDateLike
): number => {
  const curTotal = toGameDays(curDate);
  const upTotal = toGameDays(video.uploadDate);
  const daysSinceUpload = Math.max(0, curTotal - upTotal);

  if (video.type === 'Live Performance' || video.type === 'Interview') {
    const baseViews = video.views || 0;
    let growthFactor = 1.0;
    if (daysSinceUpload <= 1) growthFactor = 1.0;
    else if (daysSinceUpload <= 7) growthFactor = 1.0 + (daysSinceUpload - 1) * 0.02;
    else growthFactor = 1.12 + Math.min(0.15, (daysSinceUpload - 7) * 0.00015);
    return Math.max(0, Math.floor(baseViews * growthFactor));
  }

  if (video.type === 'MV Teaser') {
    if (daysSinceUpload <= 0) return 0;

    const title = video.title || '';
    const isTeaser1 = title.includes('Teaser 1');
    const isTeaser2 = title.includes('Teaser 2');
    const isTeaser3 = title.includes('Teaser 3');
    const teaserOrderMultiplier = isTeaser1 ? 1.08 : isTeaser2 ? 0.82 : isTeaser3 ? 0.90 : 1.0;

    const hash = getVideoDeterministicHash(video);
    const variance = 0.86 + (Math.abs(hash % 280) / 1000); // 0.86 to 1.14
    const growthFactor = getTeaserGrowthFactor(daysSinceUpload);

    const subs = Math.max(0, Number(artist.stats?.youtubeSubscribers) || 0);
    const followers = Math.max(0, Number(artist.stats?.followers) || 0);
    const subReach = subs * 0.08 + followers * 0.03;

    let basePotential = 0;
    if (video.wasSongAlreadyOut) {
      const demand = Math.max(
        0,
        video.dailyStreamsAtUpload !== undefined
          ? Number(video.dailyStreamsAtUpload) || 0
          : getSongDailyDemand(song, curDate)
      );
      basePotential = demand * 0.35 + subReach * 0.15;
    } else if (song && (Number(song.firstDayStreams) > 0 || (song.dailyStreamGains?.length || 0) > 0)) {
      const releaseDemand = Math.max(
        Number(song.firstDayStreams) || 0,
        getSongDailyDemand(song, curDate)
      );
      const cappedDemandReach = Math.min(subReach * 2.0 + releaseDemand * 0.04, releaseDemand * 0.10);
      basePotential = subReach * 0.7 + cappedDemandReach * 0.3;
    } else {
      basePotential = subReach;
    }

    return Math.max(0, Math.floor(basePotential * teaserOrderMultiplier * variance * growthFactor));
  }

  if (video.type === 'Behind The Scenes') {
    if (daysSinceUpload <= 0) return 0;

    const isPt1 = (video.title || '').includes('Pt.1');
    const baseRatio = isPt1 ? 0.075 : 0.045;
    const growthFactor = getBtsGrowthFactor(daysSinceUpload);

    const mvViews = mvVideo
      ? Math.max(0, Number(mvVideo.views) || 0)
      : Math.floor(getEffectiveVideoStreams(video, song, curDate, 1.4) * 0.55);

    let effectiveMvBase = mvViews;
    if (video.wasSongAlreadyOut) {
      const mvAtUpload = Math.max(0, Number(video.mvViewsAtUpload) || 0);
      const newMvViews = Math.max(0, mvViews - mvAtUpload);
      const demand = Math.max(
        0,
        video.dailyStreamsAtUpload !== undefined
          ? Number(video.dailyStreamsAtUpload) || 0
          : getSongDailyDemand(song, curDate)
      );
      effectiveMvBase = newMvViews + demand * 0.55 * 1.4;
    }

    return Math.max(0, Math.floor(effectiveMvBase * baseRatio * growthFactor));
  }

  if (video.type === 'Choreography Version') {
    if (daysSinceUpload <= 0) return 0;

    const mvViews = mvVideo
      ? Math.max(0, Number(mvVideo.views) || 0)
      : Math.floor(getEffectiveVideoStreams(video, song, curDate, 1.5) * 0.55);

    let effectiveMvBase = mvViews;
    if (video.wasSongAlreadyOut) {
      const mvAtUpload = Math.max(0, Number(video.mvViewsAtUpload) || 0);
      const newMvViews = Math.max(0, mvViews - mvAtUpload);
      const demand = Math.max(
        0,
        video.dailyStreamsAtUpload !== undefined
          ? Number(video.dailyStreamsAtUpload) || 0
          : getSongDailyDemand(song, curDate)
      );
      effectiveMvBase = newMvViews + demand * 0.55 * 1.6;
    }

    const growthFactor = Math.min(1.0, Math.log10(daysSinceUpload + 1) / Math.log10(45));
    return Math.max(0, Math.floor(effectiveMvBase * 0.58 * growthFactor));
  }

  if (video.type === 'Performance Video') {
    if (daysSinceUpload <= 0) return 0;
    const effectiveStreams = getEffectiveVideoStreams(video, song, curDate, 1.6);
    const growthFactor = Math.min(1.0, Math.log10(daysSinceUpload + 1) / Math.log10(38));
    return Math.max(0, Math.floor(effectiveStreams * 0.34 * growthFactor));
  }

  if (!song) return Math.max(0, video.views || 0);

  if (video.type === 'Official Music Video') {
    return computeMusicVideoViews(video, song, daysSinceUpload, curDate);
  }

  // Official Visualizer (20%), Official Lyric Video (16%), Official Audio (15%)
  if (daysSinceUpload <= 0) return 0;
  const ratio = getVideoTypeBaseRatio(video.type);
  const effectiveStreams = getEffectiveVideoStreams(video, song, curDate, 1.5);
  const growthFactor = Math.min(1.0, Math.log10(daysSinceUpload + 1) / Math.log10(31));
  return Math.max(0, Math.floor(effectiveStreams * ratio * growthFactor));
};

/**
 * Diminishing conversion multiplier so huge channels don't gain runaway daily subs forever.
 */
export const getYoutubeSubConversionTier = (currentSubs: number): number => {
  const subs = Math.max(0, currentSubs);
  if (subs < 10_000) return 1.0;
  if (subs < 100_000) return 0.80;
  if (subs < 1_000_000) return 0.60;
  if (subs < 10_000_000) return 0.40;
  if (subs < 50_000_000) return 0.25;
  return 0.15;
};

/**
 * Realistic daily YouTube subscriber gain tied to actual new video views
 * and a modest discovery trickle from streaming platforms.
 */
export const computeDailyYoutubeSubGain = (params: {
  dailyNewVideoViews: number;
  dailyYoutubeMusicStreams: number;
  totalDailyActiveStreams: number;
  currentSubs: number;
  rookieSocialPacing: number;
  randomRoll?: number;
}): number => {
  const {
    dailyNewVideoViews,
    dailyYoutubeMusicStreams,
    totalDailyActiveStreams,
    currentSubs,
    rookieSocialPacing,
    randomRoll = Math.random(),
  } = params;

  const tier = getYoutubeSubConversionTier(currentSubs);
  const viewVariance = 0.85 + Math.max(0, Math.min(1, randomRoll)) * 0.30; // 0.85 - 1.15

  const fromVideoViews = Math.max(0, dailyNewVideoViews) * 0.0022 * tier * viewVariance;
  const fromYtMusic = (Math.max(0, dailyYoutubeMusicStreams) / 15000) * tier;
  const fromOtherPlatforms =
    (Math.max(0, totalDailyActiveStreams) / 120000) * tier * rookieSocialPacing;

  return Math.max(0, Math.floor(fromVideoViews + fromYtMusic + fromOtherPlatforms));
};

/**
 * Realistic Short view & subscriber scaling (for standard/organic tiers).
 */
export const computeRealisticShortStats = (params: {
  isViral: boolean;
  currentSubs: number;
  followers: number;
}): { views: number; likes: number; commentsCount: number; subGained: number } => {
  const subs = Math.max(0, params.currentSubs);
  const followers = Math.max(0, params.followers);
  const audience = Math.max(100, subs + followers * 0.45);
  const tier = getYoutubeSubConversionTier(subs);

  if (params.isViral) {
    // Scales realistically with audience while still letting smaller artists catch a breakout spike
    const baseMin = Math.max(35000, Math.min(4500000, audience * 1.4));
    const baseMax = Math.max(250000, Math.min(22000000, audience * 4.5));
    const views = Math.floor(baseMin + Math.random() * Math.max(1, baseMax - baseMin));
    const likes = Math.floor(views * (0.07 + Math.random() * 0.04));
    const commentsCount = Math.floor(views * (0.001 + Math.random() * 0.001));
    const subGained = Math.max(15, Math.floor(views * (0.0012 + Math.random() * 0.0010) * Math.max(0.35, tier)));
    return { views, likes, commentsCount, subGained };
  }

  const baseMin = Math.max(250, Math.min(180000, audience * 0.08));
  const baseMax = Math.max(1800, Math.min(650000, audience * 0.32));
  const views = Math.floor(baseMin + Math.random() * Math.max(1, baseMax - baseMin));
  const likes = Math.floor(views * (0.05 + Math.random() * 0.03));
  const commentsCount = Math.floor(views * (0.0008 + Math.random() * 0.0008));
  const subGained = Math.max(1, Math.floor(views * (0.0008 + Math.random() * 0.0012) * Math.max(0.4, tier)));
  return { views, likes, commentsCount, subGained };
};
