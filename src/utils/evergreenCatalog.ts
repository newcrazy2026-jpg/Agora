import { Song, ArtistProfile, Tweet } from '../../types';
import { CHART_DATA_AVATAR, POP_BASE_AVATAR } from '../../constants';

export type EvergreenTier = 'Diamond' | 'Multi-Platinum' | 'Platinum' | 'Gold';

export interface SongEvergreenInfo {
  isEvergreen: boolean;
  tier: EvergreenTier | null;
  streamFloor: number;
  dailyPassiveRoyalties: number;
  totalStreams: number;
  totalUnits: number;
  progressToGold: number; // 0 to 1
  streamsToGold: number;
}

export interface ArtistEvergreenSummary {
  evergreenSongs: (Song & { evergreenInfo: SongEvergreenInfo })[];
  totalEvergreenCount: number;
  diamondCount: number;
  multiPlatinumCount: number;
  platinumCount: number;
  goldCount: number;
  totalDailyGuaranteedStreams: number;
  totalDailyPassiveRoyalties: number;
  totalWeeklyPassiveRoyalties: number;
  totalMonthlyPassiveRoyalties: number;
  totalCatalogValuation: number;
}

/**
 * Calculates Evergreen Catalog status for a song based on:
 * - 50M+ streams OR 500k certified units -> Gold Evergreen
 * - 100M+ streams OR 1M certified units -> Platinum Evergreen
 * - 250M+ streams OR 2M certified units -> Multi-Platinum Evergreen
 * - 1B+ streams OR 10M certified units -> Diamond Evergreen
 */
export function getSongEvergreenInfo(song: Song): SongEvergreenInfo {
  const spotifyStreams = song.streams || 0;
  const appleStreams = song.appleMusicStreams || 0;
  const ytStreams = song.youtubeMusicStreams || 0;
  const scStreams = song.soundCloudStreams || 0;
  const totalStreams = spotifyStreams + appleStreams + ytStreams + scStreams;

  const sales = (song.sales || 0) + (song.itunesSales || 0);
  const totalUnits = sales + Math.floor(totalStreams / 1500);

  const goldThresholdStreams = 50000000;
  const goldThresholdUnits = 500000;

  const progressToGold = Math.min(1.0, Math.max(totalStreams / goldThresholdStreams, totalUnits / goldThresholdUnits));
  const streamsToGold = Math.max(0, goldThresholdStreams - totalStreams);

  if (totalStreams >= 1000000000 || totalUnits >= 10000000) {
    return {
      isEvergreen: true,
      tier: 'Diamond',
      streamFloor: 550000,
      dailyPassiveRoyalties: 2200,
      totalStreams,
      totalUnits,
      progressToGold: 1.0,
      streamsToGold: 0
    };
  }

  if (totalStreams >= 500000000 || totalUnits >= 5000000) {
    return {
      isEvergreen: true,
      tier: 'Multi-Platinum',
      streamFloor: 320000,
      dailyPassiveRoyalties: 1280,
      totalStreams,
      totalUnits,
      progressToGold: 1.0,
      streamsToGold: 0
    };
  }

  if (totalStreams >= 250000000 || totalUnits >= 2000000) {
    return {
      isEvergreen: true,
      tier: 'Multi-Platinum',
      streamFloor: 190000,
      dailyPassiveRoyalties: 760,
      totalStreams,
      totalUnits,
      progressToGold: 1.0,
      streamsToGold: 0
    };
  }

  if (totalStreams >= 100000000 || totalUnits >= 1000000) {
    return {
      isEvergreen: true,
      tier: 'Platinum',
      streamFloor: 95000,
      dailyPassiveRoyalties: 380,
      totalStreams,
      totalUnits,
      progressToGold: 1.0,
      streamsToGold: 0
    };
  }

  if (totalStreams >= 50000000 || totalUnits >= 500000) {
    return {
      isEvergreen: true,
      tier: 'Gold',
      streamFloor: 42000,
      dailyPassiveRoyalties: 168,
      totalStreams,
      totalUnits,
      progressToGold: 1.0,
      streamsToGold: 0
    };
  }

  return {
    isEvergreen: false,
    tier: null,
    streamFloor: 0,
    dailyPassiveRoyalties: 0,
    totalStreams,
    totalUnits,
    progressToGold,
    streamsToGold
  };
}

/**
 * Deterministic string hash for per-song rhythmic wave offsets.
 */
function hashSongSeed(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

/**
 * Computes a realistic, non-frozen dynamic catalog pull for big songs (50M / 100M / 250M / 500M / 1B+).
 * Unlike a permanent flat floor, this value:
 * - Slowly decays with age (never stuck at 550K/day forever)
 * - Rises and falls over multi-week waves (playlist rotation, seasonality, nostalgia cycles)
 * - Shifts slightly with day of week (Fri/Sat bump, Mon/Tue softer)
 * - Varies naturally day-to-day with occasional gentle resurgence pulses
 */
export function computeDynamicCatalogStreams(params: {
  songId: string;
  spotifyStreams: number;
  allStreams: number;
  certifiedUnits: number;
  daysOld: number;
  currentDayNumber: number;
  dayOfWeek: number; // 0=Sun..6=Sat
  artistInHiatus?: boolean;
  hasActiveEraBuzz?: boolean;
  randomRoll?: number;
}): number {
  const {
    songId,
    spotifyStreams,
    allStreams,
    certifiedUnits,
    daysOld,
    currentDayNumber,
    dayOfWeek,
    artistInHiatus = false,
    hasActiveEraBuzz = false,
    randomRoll = Math.random(),
  } = params;

  // Base catalog stature scales smoothly with total song reach (no sharp flat step-locks)
  let basePull = 0;
  if (allStreams >= 1_000_000_000 || certifiedUnits >= 10_000_000) {
    basePull = 260_000 + Math.min(200_000, Math.floor(Math.max(0, spotifyStreams - 1_000_000_000) / 15_000));
  } else if (allStreams >= 500_000_000 || certifiedUnits >= 5_000_000) {
    const t = Math.min(1, Math.max(0, (allStreams - 500_000_000) / 500_000_000));
    basePull = 145_000 + t * 110_000;
  } else if (allStreams >= 250_000_000 || certifiedUnits >= 2_000_000) {
    const t = Math.min(1, Math.max(0, (allStreams - 250_000_000) / 250_000_000));
    basePull = 80_000 + t * 65_000;
  } else if (allStreams >= 100_000_000 || certifiedUnits >= 1_000_000) {
    const t = Math.min(1, Math.max(0, (allStreams - 100_000_000) / 150_000_000));
    basePull = 34_000 + t * 44_000;
  } else if (allStreams >= 50_000_000 || certifiedUnits >= 500_000) {
    const t = Math.min(1, Math.max(0, (allStreams - 50_000_000) / 50_000_000));
    basePull = 14_000 + t * 20_000;
  } else {
    return 0;
  }

  // Real age decay: songs gradually cool over months/years instead of staying permanently high
  const monthsPastPeak = Math.max(0, daysOld - 150) / 30;
  const ageDecay = Math.max(0.24, 1 / (1 + monthsPastPeak * 0.045));

  // Per-song multi-week + seasonal wave so songs naturally rise and dip over time
  const seed = hashSongSeed(songId || 'song');
  const phaseA = (seed % 360) * (Math.PI / 180);
  const phaseB = ((seed >> 4) % 360) * (Math.PI / 180);
  const mediumWave = Math.sin(currentDayNumber / 19 + phaseA) * 0.19; // ±19% ~2-month cycle
  const fastWave = Math.sin(currentDayNumber / 5.5 + phaseB) * 0.10; // ±10% ~1-2 week wave
  const waveMult = Math.max(0.66, Math.min(1.32, 1 + mediumWave + fastWave));

  // Day-of-week listening pattern (Fri/Sat higher, Mon/Tue slightly softer)
  const weekendMult =
    dayOfWeek === 5 || dayOfWeek === 6 ? 1.09 :
    dayOfWeek === 0 ? 1.03 :
    dayOfWeek === 1 || dayOfWeek === 2 ? 0.94 : 1.0;

  // Daily stochastic variance (±16%)
  const dailyNoise = 0.84 + Math.max(0, Math.min(1, randomRoll)) * 0.32;

  // Subtle organic bump when the artist is actively buzzing with a new era, gentle dip on long hiatus
  const activityMult = hasActiveEraBuzz ? 1.14 : artistInHiatus ? 0.86 : 1.0;

  return Math.max(
    1_500,
    Math.floor(basePull * ageDecay * waveMult * weekendMult * dailyNoise * activityMult)
  );
}

export function getArtistEvergreenSummary(artist: ArtistProfile): ArtistEvergreenSummary {
  const releasedSongs = (artist.songs || []).filter(s => s.status === 'Released');
  
  const evergreenSongs: (Song & { evergreenInfo: SongEvergreenInfo })[] = [];
  let diamondCount = 0;
  let multiPlatinumCount = 0;
  let platinumCount = 0;
  let goldCount = 0;
  let totalDailyGuaranteedStreams = 0;
  let totalDailyPassiveRoyalties = 0;

  releasedSongs.forEach(song => {
    const info = getSongEvergreenInfo(song);
    if (info.isEvergreen && info.tier) {
      evergreenSongs.push({
        ...song,
        evergreenInfo: info
      });

      if (info.tier === 'Diamond') diamondCount++;
      else if (info.tier === 'Multi-Platinum') multiPlatinumCount++;
      else if (info.tier === 'Platinum') platinumCount++;
      else if (info.tier === 'Gold') goldCount++;

      totalDailyGuaranteedStreams += info.streamFloor;
      totalDailyPassiveRoyalties += info.dailyPassiveRoyalties;
    }
  });

  // Sort by stream floor / highest tier first
  evergreenSongs.sort((a, b) => b.evergreenInfo.streamFloor - a.evergreenInfo.streamFloor);

  const totalWeeklyPassiveRoyalties = totalDailyPassiveRoyalties * 7;
  const totalMonthlyPassiveRoyalties = totalDailyPassiveRoyalties * 30;

  // Valuation is approx 15x annual passive run-rate + master equity
  const annualPassive = totalDailyPassiveRoyalties * 365;
  const totalCatalogValuation = Math.floor(annualPassive * 15 + (totalDailyGuaranteedStreams * 45));

  return {
    evergreenSongs,
    totalEvergreenCount: evergreenSongs.length,
    diamondCount,
    multiPlatinumCount,
    platinumCount,
    goldCount,
    totalDailyGuaranteedStreams,
    totalDailyPassiveRoyalties,
    totalWeeklyPassiveRoyalties,
    totalMonthlyPassiveRoyalties,
    totalCatalogValuation
  };
}

export interface HiatusPreset {
  id: string;
  name: string;
  durationDays: number;
  durationLabel: string;
  icon: string;
  description: string;
  perks: string[];
  theme: string;
}

export const HIATUS_PRESETS: HiatusPreset[] = [
  {
    id: 'sabbatical_2w',
    name: 'Creative Sabbatical',
    durationDays: 14,
    durationLabel: '2 Weeks (14 Days)',
    icon: '☕',
    theme: 'Isolated Coastal Cabin',
    description: 'A brief step away from social media and touring to reset mental fatigue and clear burnout.',
    perks: [
      'Full vocal health & energy recharge to 100%',
      'Daily promo-decay penalties frozen',
      'Evergreen catalog generates stable passive royalties',
      '+3% Fan Anticipation score'
    ]
  },
  {
    id: 'studio_1m',
    name: 'Studio Writing Retreat',
    durationDays: 30,
    durationLabel: '1 Month (30 Days)',
    icon: '🎹',
    theme: 'Vintage Analog Studio Sanctuary',
    description: 'Lock into an isolated recording sanctuary to compose the bedrock of your next album era.',
    perks: [
      'Artist satisfaction jumps to 100%',
      'Legacy catalog maintains steady daily streams',
      '100% protection against follower churn',
      '+7% Fan Anticipation & Comeback Hype'
    ]
  },
  {
    id: 'album_3m',
    name: 'Full Album Hiatus',
    durationDays: 90,
    durationLabel: '3 Months (90 Days)',
    icon: '🌿',
    theme: 'Mountain Villa & Secret Master Cooking',
    description: 'The standard superstar break between album eras. No interviews, no social pressure—just pure craft.',
    perks: [
      'Zero algorithmic stream penalization',
      'Catalog reaches maximum algorithmic stickiness',
      '+12% Fan Loyalty & Comeback Mania',
      'High inspiration bonus for the next recording era'
    ]
  },
  {
    id: 'reset_6m',
    name: 'World Travel & Era Reset',
    durationDays: 180,
    durationLabel: '6 Months (180 Days)',
    icon: '✈️',
    theme: 'Global Travel & Cultural Rejuvenation',
    description: 'A major sabbatical across Europe, Tokyo, and secluded islands to reinvent your creative identity.',
    perks: [
      'Total mental fatigue erasure',
      '+15% Global Fan Loyalty (fever-pitch comeback anticipation)',
      'Evergreen records deposit consistent passive fortune',
      'Instant legendary status upon return announcement'
    ]
  },
  {
    id: 'legend_1y',
    name: 'Superstar Hiatus',
    durationDays: 365,
    durationLabel: '1 Year (365 Days)',
    icon: '👑',
    theme: 'Private Island & Legacy Sanctuary',
    description: 'The ultimate hiatus taken by legends like Adele, Frank Ocean, and Rihanna. Your catalog speaks for itself.',
    perks: [
      '1 Full Year of uninterrupted fast-forwarding',
      'Evergreen catalog yields hundreds of thousands in passive income',
      'Guaranteed record-breaking streaming spike upon comeback',
      'Satisfaction, mental energy & vocal condition locked at 100%'
    ]
  }
];

export function generateHiatusReturnTweet(
  artist: ArtistProfile,
  daysTaken: number,
  hiatusStreams: number,
  hiatusRoyalties: number,
  presetName: string
): Tweet {
  const months = Math.max(1, Math.round(daysTaken / 30));
  const monthsStr = daysTaken >= 300 ? '1-year' : `${months}-month`;
  const streamFormatted = (hiatusStreams >= 1000000) 
    ? (hiatusStreams / 1000000).toFixed(1).replace(/\.0$/, '') + 'M'
    : (hiatusStreams >= 1000)
    ? (hiatusStreams / 1000).toFixed(0) + 'K'
    : hiatusStreams.toLocaleString();

  const likes = Math.floor((artist.stats.followers || 500000) / 20 + 25000);

  return {
    id: `hiatus-return-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    authorHandle: 'chartdata',
    authorName: 'chart data',
    authorAvatar: CHART_DATA_AVATAR,
    content: `${artist.name} has officially concluded their ${monthsStr} ${presetName}! During the hiatus, their evergreen catalog generated over ${streamFormatted} streams without active promotion. Fans are anticipating the next era.`,
    timestamp: 'Just now',
    likes,
    retweets: Math.floor(likes / 4.5),
    replies: Math.floor(likes / 20),
    views: likes * 22,
    isVerified: true,
    media: artist.headerPic || artist.profilePic || undefined
  };
}
