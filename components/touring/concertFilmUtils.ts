import {
  ArtistProfile,
  ConcertFilm,
  ConcertFilmAwardBody,
  ConcertFilmAwardEntry,
  ConcertFilmCinemaScore,
  ConcertFilmDealStructure,
  ConcertFilmDirectorTier,
  ConcertFilmDistributor,
  ConcertFilmMarketingTier,
  ConcertFilmPremiereCity,
  ConcertFilmPremiereType,
  ConcertFilmProductionTier,
  ConcertFilmScreenFormat,
  ConcertFilmStreamer,
  ConcertFilmStreamingOffer,
  ConcertFilmStreamingRankWeek,
  ConcertFilmStyle,
  Genre,
  MerchItem,
  ReleaseType,
  Song,
  Tour,
  TourType,
  Tweet,
  YouTubeVideo
} from '../../types';
import { CHART_DATA_AVATAR, MONTHS } from '../../constants';

export interface FilmStyleConfig {
  id: ConcertFilmStyle;
  name: string;
  subtitle: string;
  recommendedRuntime: number;
  productionCostMult: number;
  legsBonus: number;
  criticBonus: number;
  awardPrestigeBonus: number;
  streamerAffinity: Partial<Record<ConcertFilmStreamer, number>>;
}

export const CONCERT_FILM_STYLES: FilmStyleConfig[] = [
  {
    id: 'live_concert',
    name: 'Pure Live Concert Film',
    subtitle: '95–125m tight setlist cut · lower edit cost, high fan rewatchability',
    recommendedRuntime: 112,
    productionCostMult: 0.92,
    legsBonus: 1.08,
    criticBonus: 2,
    awardPrestigeBonus: 0,
    streamerAffinity: { Netflix: 1.04, 'Prime Video': 1.05 }
  },
  {
    id: 'doc_hybrid',
    name: 'Tour Documentary + Concert Hybrid',
    subtitle: '125–155m backstage narrative, tour bus & full concert acts · award prestige',
    recommendedRuntime: 142,
    productionCostMult: 1.18,
    legsBonus: 1.04,
    criticBonus: 11,
    awardPrestigeBonus: 18,
    streamerAffinity: { Netflix: 1.12, 'Apple TV+': 1.16, 'Disney+': 1.08 }
  },
  {
    id: 'acoustic_session',
    name: 'Intimate Acoustic / Rehearsal Session',
    subtitle: '75–95m stripped studio & soundcheck film · ideal for Disney+ / Apple TV+',
    recommendedRuntime: 84,
    productionCostMult: 0.68,
    legsBonus: 0.96,
    criticBonus: 9,
    awardPrestigeBonus: 10,
    streamerAffinity: { 'Disney+': 1.24, 'Apple TV+': 1.22 }
  }
];

export interface DirectorConfig {
  id: ConcertFilmDirectorTier;
  title: string;
  exampleCredit: string;
  summary: string;
  arenaFee: number;
  stadiumFee: number;
  criticBoost: number;
  boxOfficeMult: number;
  streamingMult: number;
  awardOddsBoost: number;
}

export const CONCERT_FILM_DIRECTORS: DirectorConfig[] = [
  {
    id: 'in_house',
    title: 'In-House Tour Videographer',
    exampleCredit: 'Tour Broadcast Unit',
    summary: 'Lean crew embedded from tour production · clean multi-cam coverage',
    arenaFee: 180000,
    stadiumFee: 320000,
    criticBoost: 0,
    boxOfficeMult: 0.96,
    streamingMult: 0.97,
    awardOddsBoost: 0
  },
  {
    id: 'auteur',
    title: 'Acclaimed Music-Video Auteur',
    exampleCredit: 'Visual Cinema Unit',
    summary: 'Signature 35mm visual grading & kinetic concert choreography cuts',
    arenaFee: 650000,
    stadiumFee: 1150000,
    criticBoost: 8,
    boxOfficeMult: 1.12,
    streamingMult: 1.14,
    awardOddsBoost: 12
  },
  {
    id: 'oscar_doc',
    title: 'Oscar-Nominated Doc Filmmaker',
    exampleCredit: 'Prestige Feature Unit',
    summary: 'Editorial storytelling, high Rotten Tomatoes prestige & stronger streamer bids',
    arenaFee: 1450000,
    stadiumFee: 2400000,
    criticBoost: 16,
    boxOfficeMult: 1.22,
    streamingMult: 1.28,
    awardOddsBoost: 26
  }
];

export interface ScreenFormatConfig {
  id: ConcertFilmScreenFormat;
  name: string;
  subtitle: string;
  avgTicketPrice: number;
  dcpRemasterCostArena: number;
  dcpRemasterCostStadium: number;
  perTheaterLift: number;
}

export const CONCERT_FILM_SCREEN_FORMATS: ScreenFormatConfig[] = [
  {
    id: 'standard',
    name: 'Standard Multiplexes',
    subtitle: '~$16.50 avg ticket · standard digital cinema projection',
    avgTicketPrice: 16.5,
    dcpRemasterCostArena: 0,
    dcpRemasterCostStadium: 0,
    perTheaterLift: 1.0
  },
  {
    id: 'imax_dolby_4dx',
    name: 'IMAX / Dolby Cinema / 4DX',
    subtitle: '~$27.50 premium ticket · higher per-theater average, higher remastering cost',
    avgTicketPrice: 27.5,
    dcpRemasterCostArena: 420000,
    dcpRemasterCostStadium: 780000,
    perTheaterLift: 1.32
  }
];

export interface PremiereConfig {
  id: ConcertFilmPremiereType;
  name: string;
  subtitle: string;
  costArena: number;
  costStadium: number;
  openingLift: number;
  criticLift: number;
}

export const CONCERT_FILM_PREMIERE_OPTIONS: PremiereConfig[] = [
  {
    id: 'none',
    name: 'Standard Release',
    subtitle: 'Direct roll-out into theaters without a red-carpet gala',
    costArena: 0,
    costStadium: 0,
    openingLift: 1.0,
    criticLift: 0
  },
  {
    id: 'red_carpet_premiere',
    name: 'Red Carpet World Premiere',
    subtitle: 'Ticketed press & celebrity premiere in LA, London, or Seoul (+ event photo tweet)',
    costArena: 450000,
    costStadium: 850000,
    openingLift: 1.18,
    criticLift: 4
  },
  {
    id: 'fan_event',
    name: 'Opening Night Fan Events',
    subtitle: 'Free exclusive mini-posters & photocards on opening night to juice Friday gross',
    costArena: 280000,
    costStadium: 520000,
    openingLift: 1.15,
    criticLift: 1
  }
];

export const PREMIERE_CITIES: ConcertFilmPremiereCity[] = ['Los Angeles', 'London', 'Seoul'];

export interface TrailerTierConfig {
  id: 'none' | 'organic_drop' | 'paid_blitz';
  name: string;
  subtitle: string;
  cost: number;
  presaleMult: number;
}

export const CONCERT_FILM_TRAILER_TIERS: TrailerTierConfig[] = [
  {
    id: 'none',
    name: 'No Official Trailer',
    subtitle: 'Skip teaser campaign and open cold',
    cost: 0,
    presaleMult: 0.94
  },
  {
    id: 'organic_drop',
    name: 'Official Trailer Drop (YouTube & X)',
    subtitle: 'Posts official trailer to YouTube + @chartdata teaser (+8% pre-sales)',
    cost: 75000,
    presaleMult: 1.08
  },
  {
    id: 'paid_blitz',
    name: 'Paid Cinema & Social Trailer Blitz',
    subtitle: 'YouTube + pre-show cinema ads driving major opening weekend pre-sales (+22%)',
    cost: 650000,
    presaleMult: 1.22
  }
];

export interface ProductionTierConfig {
  id: ConcertFilmProductionTier;
  name: string;
  cameraSpec: string;
  audioSpec: string;
  arenaProductionCost: number;
  stadiumProductionCost: number;
  arenaMasteringCost: number;
  stadiumMasteringCost: number;
  boxOfficeMultiplier: number;
  streamingValueMultiplier: number;
  catalogMultiplier: number;
}

export const CONCERT_FILM_PRODUCTION_TIERS: ProductionTierConfig[] = [
  {
    id: 'multi_cam',
    name: 'Multi-Cam Broadcast Cut',
    cameraSpec: '18-Camera 4K HDR Rig',
    audioSpec: '24-Bit Stereo + 5.1 Surround',
    arenaProductionCost: 450000,
    stadiumProductionCost: 750000,
    arenaMasteringCost: 120000,
    stadiumMasteringCost: 180000,
    boxOfficeMultiplier: 0.92,
    streamingValueMultiplier: 1.0,
    catalogMultiplier: 1.0
  },
  {
    id: 'cinema_atmos',
    name: 'Theatrical Cinema Package',
    cameraSpec: '28-Camera ARRI Alexa + Steadicam',
    audioSpec: 'Dolby Atmos Theatrical Master',
    arenaProductionCost: 1850000,
    stadiumProductionCost: 3400000,
    arenaMasteringCost: 350000,
    stadiumMasteringCost: 550000,
    boxOfficeMultiplier: 1.24,
    streamingValueMultiplier: 1.28,
    catalogMultiplier: 1.25
  },
  {
    id: 'imax_event',
    name: 'IMAX Global Event Film',
    cameraSpec: '42-Camera IMAX Certified + Drone Unit',
    audioSpec: '12-Channel IMAX + Dolby Vision',
    arenaProductionCost: 5200000,
    stadiumProductionCost: 9800000,
    arenaMasteringCost: 950000,
    stadiumMasteringCost: 1700000,
    boxOfficeMultiplier: 1.56,
    streamingValueMultiplier: 1.5,
    catalogMultiplier: 1.48
  }
];

export interface MarketingTierConfig {
  id: ConcertFilmMarketingTier;
  name: string;
  theatricalSummary: string;
  streamingSummary: string;
  theatricalCostArena: number;
  theatricalCostStadium: number;
  streamingCostArena: number;
  streamingCostStadium: number;
  reachMultiplier: number;
}

export const CONCERT_FILM_MARKETING_TIERS: MarketingTierConfig[] = [
  {
    id: 'grassroots',
    name: 'Fandom & Social Rollout',
    theatricalSummary: 'Fan presale alerts & theater lobby standees',
    streamingSummary: 'Platform homepage spotlight & social push',
    theatricalCostArena: 250000,
    theatricalCostStadium: 450000,
    streamingCostArena: 0,
    streamingCostStadium: 0,
    reachMultiplier: 0.95
  },
  {
    id: 'national_cinema',
    name: 'Billboard & Pre-Show P&A',
    theatricalSummary: 'Pre-roll cinema spots, Sunset/Times Square OOH & TV buy',
    streamingSummary: 'Co-branded OOH boards & global premiere push',
    theatricalCostArena: 1650000,
    theatricalCostStadium: 2850000,
    streamingCostArena: 350000,
    streamingCostStadium: 650000,
    reachMultiplier: 1.25
  },
  {
    id: 'global_blitz',
    name: 'Global Event Campaign',
    theatricalSummary: 'Global theatrical takeovers, late-night press & wide TV campaign',
    streamingSummary: 'Global watch-party takeover & prime ad buy',
    theatricalCostArena: 4500000,
    theatricalCostStadium: 7800000,
    streamingCostArena: 950000,
    streamingCostStadium: 1650000,
    reachMultiplier: 1.52
  }
];

export interface DistributorConfig {
  id: ConcertFilmDistributor;
  subtitle: string;
  exhibitorCutPct: number;
  distributorFeePct: number;
  domesticReachMult: number;
  intlReachMult: number;
  baseScreensArena: number;
  baseScreensStadium: number;
  notes: string;
}

export const CONCERT_FILM_DISTRIBUTORS: DistributorConfig[] = [
  {
    id: 'AMC / Direct Exhibitor',
    subtitle: 'Artist-direct theatrical booking (higher artist keep)',
    exhibitorCutPct: 0.43,
    distributorFeePct: 0.06,
    domesticReachMult: 1.05,
    intlReachMult: 0.88,
    baseScreensArena: 1150,
    baseScreensStadium: 2650,
    notes: '43% theater split + 6% fee · highest net keep per ticket'
  },
  {
    id: 'Trafalgar Event Cinema',
    subtitle: 'Global concert cinema specialist (100+ territories)',
    exhibitorCutPct: 0.44,
    distributorFeePct: 0.11,
    domesticReachMult: 0.96,
    intlReachMult: 1.32,
    baseScreensArena: 1450,
    baseScreensStadium: 3400,
    notes: '44% theater split + 11% fee · wider overseas footprint'
  },
  {
    id: 'Universal Pictures Content',
    subtitle: 'Full major studio rollout & wide premium holds',
    exhibitorCutPct: 0.45,
    distributorFeePct: 0.16,
    domesticReachMult: 1.24,
    intlReachMult: 1.26,
    baseScreensArena: 1950,
    baseScreensStadium: 4300,
    notes: '45% theater split + 16% studio fee · max global footprint'
  }
];

export function formatFilmMoney(val: number): string {
  const abs = Math.abs(val || 0);
  const sign = val < 0 ? '-' : '';
  if (abs >= 1_000_000_000) return `${sign}$${(abs / 1_000_000_000).toFixed(2)}B`;
  if (abs >= 1_000_000) return `${sign}$${(abs / 1_000_000).toFixed(2)}M`;
  if (abs >= 1_000) return `${sign}$${(abs / 1_000).toFixed(0)}K`;
  return `${sign}$${Math.round(abs).toLocaleString()}`;
}

export function isTourEligibleForFilm(tour: Tour): boolean {
  if (!tour || tour.status !== 'Completed') return false;
  return tour.type === TourType.ARENA_TOUR || tour.type === TourType.STADIUM_TOUR;
}

export function getTourAttendanceTotal(tour: Tour): number {
  const showTotal = (tour.shows || []).reduce((acc, s) => acc + (s.attendance || 0), 0);
  if (showTotal > 0) return showTotal;
  const approxPerShow = tour.type === TourType.STADIUM_TOUR ? 52000 : 14500;
  return Math.max(12000, (tour.numShows || tour.shows?.length || 10) * approxPerShow);
}

export function getTourGrossTotal(tour: Tour): number {
  if ((tour.actualRevenue || 0) > 0) return tour.actualRevenue || 0;
  if ((tour.projectedRevenue || 0) > 0) return tour.projectedRevenue || 0;
  return (tour.shows || []).reduce((acc, s) => acc + (s.revenue || 0), 0);
}

export function getConcertFilmBudgets(params: {
  tour: Tour;
  productionTier: ConcertFilmProductionTier;
  marketingTier: ConcertFilmMarketingTier;
  releaseRoute: 'Theatrical' | 'Streaming';
  filmStyle?: ConcertFilmStyle;
  directorTier?: ConcertFilmDirectorTier;
  screenFormat?: ConcertFilmScreenFormat;
  premiereType?: ConcertFilmPremiereType;
  trailerTierId?: 'none' | 'organic_drop' | 'paid_blitz';
}): {
  productionBudget: number;
  directorFee: number;
  masteringBudget: number;
  marketingBudget: number;
  premiereCost: number;
  trailerAdSpend: number;
  totalBudget: number;
} {
  const isStadium = params.tour.type === TourType.STADIUM_TOUR;
  const prod = CONCERT_FILM_PRODUCTION_TIERS.find(p => p.id === params.productionTier) || CONCERT_FILM_PRODUCTION_TIERS[0];
  const mkt = CONCERT_FILM_MARKETING_TIERS.find(m => m.id === params.marketingTier) || CONCERT_FILM_MARKETING_TIERS[0];
  const styleCfg = CONCERT_FILM_STYLES.find(s => s.id === (params.filmStyle || 'live_concert')) || CONCERT_FILM_STYLES[0];
  const dirCfg = CONCERT_FILM_DIRECTORS.find(d => d.id === (params.directorTier || 'in_house')) || CONCERT_FILM_DIRECTORS[0];
  const fmtCfg = CONCERT_FILM_SCREEN_FORMATS.find(f => f.id === (params.screenFormat || 'standard')) || CONCERT_FILM_SCREEN_FORMATS[0];
  const premCfg = CONCERT_FILM_PREMIERE_OPTIONS.find(p => p.id === (params.premiereType || 'none')) || CONCERT_FILM_PREMIERE_OPTIONS[0];
  const trlCfg = CONCERT_FILM_TRAILER_TIERS.find(t => t.id === (params.trailerTierId || 'organic_drop')) || CONCERT_FILM_TRAILER_TIERS[1];

  const baseProd = isStadium ? prod.stadiumProductionCost : prod.arenaProductionCost;
  const directorFee = isStadium ? dirCfg.stadiumFee : dirCfg.arenaFee;
  const productionBudget = Math.round(baseProd * styleCfg.productionCostMult) + directorFee;

  const dcpExtra =
    params.releaseRoute === 'Theatrical'
      ? isStadium
        ? fmtCfg.dcpRemasterCostStadium
        : fmtCfg.dcpRemasterCostArena
      : 0;
  const masteringBudget = (isStadium ? prod.stadiumMasteringCost : prod.arenaMasteringCost) + dcpExtra;

  const premiereCost = isStadium ? premCfg.costStadium : premCfg.costArena;
  const trailerAdSpend = trlCfg.cost;
  const baseMkt =
    params.releaseRoute === 'Theatrical'
      ? isStadium
        ? mkt.theatricalCostStadium
        : mkt.theatricalCostArena
      : isStadium
      ? mkt.streamingCostStadium
      : mkt.streamingCostArena;

  const marketingBudget = baseMkt + premiereCost + trailerAdSpend;

  return {
    productionBudget,
    directorFee,
    masteringBudget,
    marketingBudget,
    premiereCost,
    trailerAdSpend,
    totalBudget: productionBudget + masteringBudget + marketingBudget
  };
}

export function estimateTheatricalBoxOffice(params: {
  artist: ArtistProfile;
  tour: Tour;
  productionTier: ConcertFilmProductionTier;
  marketingTier: ConcertFilmMarketingTier;
  distributor: ConcertFilmDistributor;
  theatricalRunDays: number;
  filmStyle?: ConcertFilmStyle;
  directorTier?: ConcertFilmDirectorTier;
  screenFormat?: ConcertFilmScreenFormat;
  premiereType?: ConcertFilmPremiereType;
  trailerPresaleMult?: number;
}): {
  projectedOpeningWeekend: number;
  projectedWorldwideLow: number;
  projectedWorldwideHigh: number;
  peakScreens: number;
  avgTicketPrice: number;
} {
  const {
    artist,
    tour,
    productionTier,
    marketingTier,
    distributor,
    theatricalRunDays,
    filmStyle = 'live_concert',
    directorTier = 'in_house',
    screenFormat = 'standard',
    premiereType = 'none',
    trailerPresaleMult = 1.0
  } = params;

  const tourGross = Math.max(2_500_000, getTourGrossTotal(tour));
  const tourAttendance = getTourAttendanceTotal(tour);
  const followers = artist.stats.followers || 100000;
  const monthlyListeners = artist.stats.monthlyListeners || followers;
  const prestige = artist.stats.prestige || 25;

  const prodCfg = CONCERT_FILM_PRODUCTION_TIERS.find(p => p.id === productionTier) || CONCERT_FILM_PRODUCTION_TIERS[0];
  const mktCfg = CONCERT_FILM_MARKETING_TIERS.find(m => m.id === marketingTier) || CONCERT_FILM_MARKETING_TIERS[0];
  const distCfg = CONCERT_FILM_DISTRIBUTORS.find(d => d.id === distributor) || CONCERT_FILM_DISTRIBUTORS[0];
  const dirCfg = CONCERT_FILM_DIRECTORS.find(d => d.id === directorTier) || CONCERT_FILM_DIRECTORS[0];
  const fmtCfg = CONCERT_FILM_SCREEN_FORMATS.find(f => f.id === screenFormat) || CONCERT_FILM_SCREEN_FORMATS[0];
  const premCfg = CONCERT_FILM_PREMIERE_OPTIONS.find(p => p.id === premiereType) || CONCERT_FILM_PREMIERE_OPTIONS[0];
  const styleCfg = CONCERT_FILM_STYLES.find(s => s.id === filmStyle) || CONCERT_FILM_STYLES[0];

  const fanbaseScale = Math.min(2.35, 0.55 + Math.pow(Math.max(100000, followers + monthlyListeners * 0.4) / 25_000_000, 0.42));
  const attendancePower = Math.min(1.6, 0.72 + tourAttendance / 1_650_000);
  const prestigeBonus = 0.92 + Math.min(0.28, prestige / 320);
  const runLengthFactor = theatricalRunDays >= 42 ? 1.12 : theatricalRunDays >= 35 ? 1.05 : 0.96;

  const avgDistReach = (distCfg.domesticReachMult + distCfg.intlReachMult) / 2;
  const baseConversion = tour.type === TourType.STADIUM_TOUR ? 0.44 : 0.33;

  const projectedMidWorldwide = Math.round(
    tourGross *
      baseConversion *
      fanbaseScale *
      attendancePower *
      prestigeBonus *
      prodCfg.boxOfficeMultiplier *
      mktCfg.reachMultiplier *
      avgDistReach *
      dirCfg.boxOfficeMult *
      fmtCfg.perTheaterLift *
      premCfg.openingLift *
      trailerPresaleMult *
      styleCfg.legsBonus *
      runLengthFactor
  );

  const clampedMid = Math.max(2_800_000, Math.min(390_000_000, projectedMidWorldwide));
  const projectedOpeningWeekend = Math.round(clampedMid * (premiereType !== 'none' ? 0.45 : 0.42));

  const baseScreens = tour.type === TourType.STADIUM_TOUR ? distCfg.baseScreensStadium : distCfg.baseScreensArena;
  const peakScreens = Math.round(
    Math.min(
      6200,
      Math.max(
        600,
        baseScreens *
          Math.min(1.3, 0.78 + followers / 45_000_000) *
          (screenFormat === 'imax_dolby_4dx' ? 1.12 : 1.0)
      )
    )
  );

  return {
    projectedOpeningWeekend,
    projectedWorldwideLow: Math.round(clampedMid * 0.82),
    projectedWorldwideHigh: Math.round(clampedMid * 1.18),
    peakScreens,
    avgTicketPrice: fmtCfg.avgTicketPrice
  };
}

export function generateFilmReviewsAndScore(params: {
  film: ConcertFilm;
  artist: ArtistProfile;
}): {
  rtCriticScore: number;
  rtAudienceScore: number;
  cinemaScore: ConcertFilmCinemaScore;
} {
  const { film, artist } = params;
  const dirCfg = CONCERT_FILM_DIRECTORS.find(d => d.id === (film.directorTier || 'in_house')) || CONCERT_FILM_DIRECTORS[0];
  const styleCfg = CONCERT_FILM_STYLES.find(s => s.id === (film.filmStyle || 'live_concert')) || CONCERT_FILM_STYLES[0];
  const premCfg = CONCERT_FILM_PREMIERE_OPTIONS.find(p => p.id === (film.premiereType || 'none')) || CONCERT_FILM_PREMIERE_OPTIONS[0];
  const prodBonus = film.productionTier === 'imax_event' ? 9 : film.productionTier === 'cinema_atmos' ? 5 : 1;
  const prestigeBonus = Math.min(10, Math.round((artist.stats.prestige || 25) / 10));

  const rawCritic = 64 + dirCfg.criticBoost + styleCfg.criticBonus + premCfg.criticLift + prodBonus + prestigeBonus + Math.round(Math.random() * 8 - 3);
  const rtCriticScore = Math.max(58, Math.min(99, rawCritic));

  const audienceBase = 84 + Math.min(10, Math.round((artist.stats.loyalty || 50) / 10)) + (film.screenFormat === 'imax_dolby_4dx' ? 3 : 0);
  const rtAudienceScore = Math.max(76, Math.min(99, audienceBase + Math.round(Math.random() * 5 - 2)));

  let cinemaScore: ConcertFilmCinemaScore = 'A';
  if (rtAudienceScore >= 94 && rtCriticScore >= 82) cinemaScore = 'A+';
  else if (rtAudienceScore >= 90) cinemaScore = 'A';
  else if (rtAudienceScore >= 85) cinemaScore = 'A-';
  else if (rtAudienceScore >= 80) cinemaScore = 'B+';
  else cinemaScore = 'B';

  return { rtCriticScore, rtAudienceScore, cinemaScore };
}

export function computeDailyFilmBoxOffice(params: {
  film: ConcertFilm;
  artist: ArtistProfile;
  nextDay: number;
  nextMonth: number;
  nextYear: number;
  dayOfWeek: number; // 0 = Sun ... 6 = Sat
}): {
  domestic: number;
  international: number;
  total: number;
  exhibitorCut: number;
  distributorFee: number;
  artistNet: number;
  ticketsSold: number;
  nextScreens: number;
} {
  const { film, artist, dayOfWeek } = params;
  const dayNum = (film.daysInTheatersElapsed || 0) + 1;

  const prodCfg = CONCERT_FILM_PRODUCTION_TIERS.find(p => p.id === film.productionTier) || CONCERT_FILM_PRODUCTION_TIERS[0];
  const mktCfg = CONCERT_FILM_MARKETING_TIERS.find(m => m.id === film.marketingTier) || CONCERT_FILM_MARKETING_TIERS[0];
  const distCfg = CONCERT_FILM_DISTRIBUTORS.find(d => d.id === film.distributorName) || CONCERT_FILM_DISTRIBUTORS[0];
  const dirCfg = CONCERT_FILM_DIRECTORS.find(d => d.id === (film.directorTier || 'in_house')) || CONCERT_FILM_DIRECTORS[0];
  const fmtCfg = CONCERT_FILM_SCREEN_FORMATS.find(f => f.id === (film.screenFormat || 'standard')) || CONCERT_FILM_SCREEN_FORMATS[0];
  const premCfg = CONCERT_FILM_PREMIERE_OPTIONS.find(p => p.id === (film.premiereType || 'none')) || CONCERT_FILM_PREMIERE_OPTIONS[0];
  const styleCfg = CONCERT_FILM_STYLES.find(s => s.id === (film.filmStyle || 'live_concert')) || CONCERT_FILM_STYLES[0];

  const tourGross = Math.max(2_500_000, film.tourGross || 10_000_000);
  const followers = artist.stats.followers || 100000;
  const monthlyListeners = artist.stats.monthlyListeners || followers;
  const prestige = artist.stats.prestige || 25;

  const fanbaseScale = Math.min(2.35, 0.55 + Math.pow(Math.max(100000, followers + monthlyListeners * 0.4) / 25_000_000, 0.42));
  const attendancePower = Math.min(1.6, 0.72 + (film.tourAttendance || 100000) / 1_650_000);
  const prestigeBonus = 0.92 + Math.min(0.28, prestige / 320);
  const baseConversion = film.tourType === TourType.STADIUM_TOUR ? 0.44 : 0.33;

  const targetMidTotal = Math.max(
    2_800_000,
    Math.min(
      390_000_000,
      tourGross *
        baseConversion *
        fanbaseScale *
        attendancePower *
        prestigeBonus *
        prodCfg.boxOfficeMultiplier *
        mktCfg.reachMultiplier *
        ((distCfg.domesticReachMult + distCfg.intlReachMult) / 2) *
        dirCfg.boxOfficeMult *
        fmtCfg.perTheaterLift *
        premCfg.openingLift *
        (film.trailerPresaleMult || 1.0) *
        styleCfg.legsBonus
    )
  );

  // CinemaScore leg multiplier (A+ drastically cuts later-week drops)
  const cinemaScoreLegs =
    film.cinemaScore === 'A+'
      ? 1.32
      : film.cinemaScore === 'A'
      ? 1.15
      : film.cinemaScore === 'A-'
      ? 1.0
      : film.cinemaScore === 'B+'
      ? 0.86
      : 0.74;

  // Encore Sing-Along Weekend boost if booked and within active 4-day window
  const encoreActive =
    film.encoreWeekendBooked &&
    film.encoreWeekendDay != null &&
    dayNum >= film.encoreWeekendDay &&
    dayNum <= film.encoreWeekendDay + 3;
  const encoreBoost = encoreActive ? 1.85 : 1.0;

  let dayWeight = 0.012;
  if (dayNum === 1) dayWeight = 0.195;
  else if (dayNum === 2) dayWeight = 0.145;
  else if (dayNum === 3) dayWeight = 0.105;
  else if (dayNum <= 7) dayWeight = 0.028;
  else if (dayNum <= 14) {
    dayWeight = (dayOfWeek === 5 || dayOfWeek === 6 || dayOfWeek === 0 ? 0.044 : 0.013) * cinemaScoreLegs;
  } else if (dayNum <= 21) {
    dayWeight = (dayOfWeek === 5 || dayOfWeek === 6 || dayOfWeek === 0 ? 0.024 : 0.007) * cinemaScoreLegs;
  } else if (dayNum <= 28) {
    dayWeight = (dayOfWeek === 5 || dayOfWeek === 6 || dayOfWeek === 0 ? 0.014 : 0.004) * cinemaScoreLegs;
  } else {
    dayWeight = (dayOfWeek === 5 || dayOfWeek === 6 || dayOfWeek === 0 ? 0.008 : 0.0025) * cinemaScoreLegs;
  }

  const variance = 0.92 + Math.random() * 0.16;
  const rawTotal = Math.max(25000, Math.round(targetMidTotal * dayWeight * encoreBoost * variance));

  const domShareBase = 0.56 * (distCfg.domesticReachMult / (distCfg.domesticReachMult + distCfg.intlReachMult)) * 2;
  const clampedDomShare = Math.max(0.38, Math.min(0.68, domShareBase));
  const domestic = Math.round(rawTotal * clampedDomShare);
  const international = Math.max(0, rawTotal - domestic);
  const total = domestic + international;

  const exhibitorCut = Math.round(total * (film.exhibitorCutPct || 0.44));
  const distributorFee = Math.round(total * (film.distributorFeePct || 0.1));
  const artistNet = Math.max(0, total - exhibitorCut - distributorFee);

  const avgTicketPrice = film.avgTicketPrice || fmtCfg.avgTicketPrice;
  const ticketsSold = Math.max(100, Math.round(total / avgTicketPrice));

  // Theater count holdover / expansion mechanics every 7 days
  let nextScreens = film.currentScreens || film.peakScreens || 1400;
  if (dayNum > 7 && dayNum % 7 === 0) {
    const perScreenDay = total / Math.max(1, nextScreens);
    if (perScreenDay > 4200 || encoreActive) {
      nextScreens = Math.min(Math.round((film.peakScreens || 2000) * 1.18), Math.round(nextScreens * 1.14));
    } else if (perScreenDay < 1300) {
      nextScreens = Math.max(240, Math.round(nextScreens * 0.72));
    } else {
      nextScreens = Math.max(350, Math.round(nextScreens * 0.9));
    }
  }
  if (encoreActive && nextScreens < (film.peakScreens || 1500)) {
    nextScreens = Math.round(nextScreens * 1.18);
  }

  return {
    domestic,
    international,
    total,
    exhibitorCut,
    distributorFee,
    artistNet,
    ticketsSold,
    nextScreens
  };
}

export function generateStreamingOffers(params: {
  artist: ArtistProfile;
  tour: Tour;
  productionTier: ConcertFilmProductionTier;
  marketingTier: ConcertFilmMarketingTier;
  theatricalWorldwideBoxOffice?: number;
  isPostTheatrical: boolean;
  filmStyle?: ConcertFilmStyle;
  directorTier?: ConcertFilmDirectorTier;
  cinemaScore?: ConcertFilmCinemaScore;
  rtCriticScore?: number;
}): ConcertFilmStreamingOffer[] {
  const {
    artist,
    tour,
    productionTier,
    marketingTier,
    theatricalWorldwideBoxOffice = 0,
    isPostTheatrical,
    filmStyle = 'live_concert',
    directorTier = 'in_house',
    cinemaScore,
    rtCriticScore
  } = params;

  const prodCfg = CONCERT_FILM_PRODUCTION_TIERS.find(p => p.id === productionTier) || CONCERT_FILM_PRODUCTION_TIERS[0];
  const mktCfg = CONCERT_FILM_MARKETING_TIERS.find(m => m.id === marketingTier) || CONCERT_FILM_MARKETING_TIERS[0];
  const dirCfg = CONCERT_FILM_DIRECTORS.find(d => d.id === directorTier) || CONCERT_FILM_DIRECTORS[0];
  const styleCfg = CONCERT_FILM_STYLES.find(s => s.id === filmStyle) || CONCERT_FILM_STYLES[0];

  const tourGross = Math.max(2_500_000, getTourGrossTotal(tour));
  const followers = artist.stats.followers || 100000;
  const monthlyListeners = artist.stats.monthlyListeners || followers;
  const reachFactor = Math.min(2.4, 0.65 + Math.pow(Math.max(100000, followers + monthlyListeners * 0.4) / 22_000_000, 0.42));

  const reviewPremium =
    (cinemaScore === 'A+' ? 1.18 : cinemaScore === 'A' ? 1.09 : cinemaScore === 'A-' ? 1.02 : 0.96) *
    (rtCriticScore && rtCriticScore >= 88 ? 1.08 : 1.0);

  const directBase =
    tourGross *
    (tour.type === TourType.STADIUM_TOUR ? 0.19 : 0.15) *
    reachFactor *
    prodCfg.streamingValueMultiplier *
    dirCfg.streamingMult *
    (0.85 + mktCfg.reachMultiplier * 0.15);

  const postTheatricalBase =
    Math.max(directBase * 1.15, theatricalWorldwideBoxOffice * 0.31) *
    prodCfg.streamingValueMultiplier *
    reviewPremium *
    (dirCfg.streamingMult > 1 ? 1.08 : 1.0);

  const anchorValue = Math.max(
    850_000,
    Math.min(125_000_000, Math.round(isPostTheatrical ? postTheatricalBase : directBase))
  );

  const dealType = isPostTheatrical ? 'Post-Theatrical SVOD Window' : 'Direct Exclusive';
  const estViewsBase = Math.max(650_000, Math.round((anchorValue / 1.45) * 0.85));

  const affinity = (p: ConcertFilmStreamer) => styleCfg.streamerAffinity[p] || 1.0;

  return [
    {
      platform: 'Disney+',
      dealType,
      dealStructure: 'flat_upfront',
      upfrontLicenseFee: Math.round(anchorValue * (tour.type === TourType.STADIUM_TOUR ? 1.14 : 1.02) * affinity('Disney+')),
      performanceBonusCap: Math.round(anchorValue * 0.24),
      contractMonths: 36,
      projectedViews: Math.round(estViewsBase * 1.12),
      catalogBoostMultiplier: 1.55,
      territoryScope: 'Global (150+ Countries)',
      dealNote: isPostTheatrical
        ? 'Event-special SVOD anchor package with homepage takeover & bonus cuts.'
        : 'Global exclusive premiere with stadium-scale homepage spotlight.'
    },
    {
      platform: 'Netflix',
      dealType,
      dealStructure: 'mg_plus_bonus',
      upfrontLicenseFee: Math.round(anchorValue * 1.06 * affinity('Netflix')),
      performanceBonusCap: Math.round(anchorValue * 0.34),
      contractMonths: 24,
      projectedViews: Math.round(estViewsBase * 1.38),
      catalogBoostMultiplier: 1.72,
      territoryScope: 'Global (190+ Countries)',
      dealNote: 'Highest projected Top 10 Global hours watched & strongest catalog spike.'
    },
    {
      platform: 'Apple TV+',
      dealType,
      dealStructure: 'flat_upfront',
      upfrontLicenseFee: Math.round(anchorValue * 0.94 * affinity('Apple TV+')),
      performanceBonusCap: Math.round(anchorValue * 0.24),
      contractMonths: 30,
      projectedViews: Math.round(estViewsBase * 0.8),
      catalogBoostMultiplier: 1.65,
      territoryScope: 'Global + Spatial Audio Tie-In',
      dealNote: 'Cross-promotes Spatial Audio live album & drives iTunes / Apple Music surge.'
    },
    {
      platform: 'Prime Video',
      dealType,
      dealStructure: 'mg_plus_bonus',
      upfrontLicenseFee: Math.round(anchorValue * 0.97 * affinity('Prime Video')),
      performanceBonusCap: Math.round(anchorValue * 0.28),
      contractMonths: 24,
      projectedViews: Math.round(estViewsBase * 1.06),
      catalogBoostMultiplier: 1.48,
      territoryScope: 'Global + Amazon Merch Hub',
      dealNote: 'Pairs global film debut with Prime storefront vinyl & cinema merch banner.'
    }
  ];
}

export function computeDailyPvodRevenue(params: {
  film: ConcertFilm;
  artist: ArtistProfile;
}): {
  purchases: number;
  rentals: number;
  gross: number;
  artistNet: number;
} {
  const { film, artist } = params;
  const buyPrice = film.pvodWindow?.buyPrice || 19.99;
  const rentPrice = film.pvodWindow?.rentPrice || 5.99;
  const day = (film.pvodWindow?.daysElapsed || 0) + 1;

  const anchor = Math.max(800_000, film.worldwideBoxOffice || film.tourGross * 0.25);
  const followers = artist.stats.followers || 100000;
  const demandScale = Math.min(2.2, 0.65 + followers / 30_000_000);
  const decay = day <= 3 ? 1.65 : day <= 10 ? 1.05 : day <= 20 ? 0.68 : 0.44;

  const baseDailyGross = Math.max(12000, Math.round((anchor * 0.0085) * demandScale * decay * (0.88 + Math.random() * 0.24)));
  const purchaseShare = 0.42;
  const purchases = Math.max(100, Math.round((baseDailyGross * purchaseShare) / buyPrice));
  const rentals = Math.max(250, Math.round((baseDailyGross * (1 - purchaseShare)) / rentPrice));
  const gross = Math.round(purchases * buyPrice + rentals * rentPrice);
  const artistNet = Math.round(gross * 0.72); // 72% after iTunes/Prime/Apple TV platform cut

  return { purchases, rentals, gross, artistNet };
}

export function buildStreamingRankWeek(params: {
  film: ConcertFilm;
  weekNumber: number;
}): ConcertFilmStreamingRankWeek {
  const { film, weekNumber } = params;
  const deal = film.streamingDeal;
  const baseViews = deal?.projectedViews || 6_000_000;
  const decay = weekNumber === 1 ? 1.0 : weekNumber === 2 ? 0.64 : 0.41;
  const hoursWatched = Math.max(
    450_000,
    Math.round(((baseViews * (film.runtimeMinutes / 60)) / 2.1) * decay * (0.9 + Math.random() * 0.2))
  );
  const score = (film.rtAudienceScore || 88) + (film.worldwideBoxOffice > 80_000_000 ? 8 : 0);
  const globalRank =
    weekNumber === 1
      ? score >= 92
        ? 1
        : Math.max(1, Math.min(4, 10 - Math.floor(score / 11)))
      : weekNumber === 2
      ? Math.max(1, Math.min(7, 12 - Math.floor(score / 10)))
      : Math.max(2, Math.min(10, 14 - Math.floor(score / 9)));
  const usRank = Math.max(1, Math.min(10, globalRank + (Math.random() > 0.55 ? 0 : 1)));
  const newSubscribersEst = Math.round((hoursWatched / 38) * (weekNumber === 1 ? 1.2 : 0.7));

  return {
    week: weekNumber,
    globalRank,
    usRank,
    hoursWatched,
    newSubscribersEst
  };
}

export function resolveFilmAwardStage(params: {
  entry: ConcertFilmAwardEntry;
  film: ConcertFilm;
  artist: ArtistProfile;
  nextStatus: 'Nominated' | 'Won' | 'Snubbed';
}): ConcertFilmAwardEntry {
  return {
    ...params.entry,
    status: params.nextStatus
  };
}

export function evaluateFilmAwardOutcome(params: {
  entry: ConcertFilmAwardEntry;
  film: ConcertFilm;
  artist: ArtistProfile;
  stage: 'nomination' | 'ceremony';
}): boolean {
  const { entry, film, artist, stage } = params;
  const dirCfg = CONCERT_FILM_DIRECTORS.find(d => d.id === (film.directorTier || 'in_house')) || CONCERT_FILM_DIRECTORS[0];
  const styleCfg = CONCERT_FILM_STYLES.find(s => s.id === (film.filmStyle || 'live_concert')) || CONCERT_FILM_STYLES[0];
  const rt = film.rtCriticScore || 75;
  const prestige = artist.stats.prestige || 25;
  const boxBonus = film.worldwideBoxOffice >= 100_000_000 ? 14 : film.worldwideBoxOffice >= 40_000_000 ? 8 : 3;
  const bodyBonus = entry.body === 'Emmy' && film.filmStyle === 'doc_hybrid' ? 8 : entry.body === 'Grammy' ? 6 : 0;

  const strength = Math.min(94, 34 + dirCfg.awardOddsBoost + styleCfg.awardPrestigeBonus + Math.max(0, rt - 70) * 0.75 + prestige * 0.2 + boxBonus + bodyBonus);
  if (stage === 'nomination') {
    return Math.random() * 100 < strength;
  }
  return Math.random() * 100 < strength * 0.58;
}

export function getConcertFilmLinkedAlbums(artist: ArtistProfile, tour: Tour): string[] {
  const releasedSongs = (artist.songs || []).filter(s => s.status === 'Released');
  const setlistSet = new Set(tour.setlist || []);
  const setlistAlbums = new Set<string>();
  const allAlbums = new Set<string>();

  releasedSongs.forEach(s => {
    if (s.projectTitle) {
      allAlbums.add(s.projectTitle);
      if (setlistSet.has(s.id)) {
        setlistAlbums.add(s.projectTitle);
      }
    }
  });

  if (setlistAlbums.size > 0) return Array.from(setlistAlbums);
  return Array.from(allAlbums).slice(0, 4);
}

export function createLiveAlbumTracksFromFilm(params: {
  artist: ArtistProfile;
  tour: Tour;
  film: ConcertFilm;
}): {
  liveAlbumTitle: string;
  newTracks: Song[];
} {
  const { artist, tour, film } = params;
  const cleanTourName = tour.name.replace(/\s*\(Opening.*\)$/i, '').trim();
  const liveAlbumTitle = `${cleanTourName} (Live)`;

  const existingTitleMatch = (artist.songs || []).some(
    s => s.releaseType === ReleaseType.LIVE_ALBUM && s.projectTitle?.toLowerCase() === liveAlbumTitle.toLowerCase()
  );
  if (existingTitleMatch) {
    return { liveAlbumTitle, newTracks: [] };
  }

  const released = (artist.songs || []).filter(s => s.status === 'Released');
  const setlistTracks = (tour.setlist || [])
    .map(id => released.find(s => s.id === id))
    .filter((s): s is Song => Boolean(s));

  const sourceTracks =
    setlistTracks.length >= 4
      ? setlistTracks.slice(0, 14)
      : [...released].sort((a, b) => (b.streams || 0) - (a.streams || 0)).slice(0, 10);

  if (sourceTracks.length === 0) {
    // Synthesize 6 flagship concert live cuts if player hasn't released studio tracks yet
    const defaultTitles = ['Intro Overture', 'Main Stage Anthem', 'Encore Finale', 'Acoustic Interlude', 'Stadium Lights', 'Curtain Call'];
    const newTracks: Song[] = defaultTitles.map((t, idx) => ({
      id: `live-track-${film.id}-${idx}-${Date.now()}`,
      title: `${t} (Live from ${cleanTourName})`,
      duration: '4:12',
      genre: artist.mainGenre || Genre.POP,
      coverArt: film.poster || artist.profilePic || null,
      originalCoverArt: film.poster || artist.profilePic || null,
      status: 'Released',
      releaseDate: { day: artist.currentDay, month: artist.currentMonth, year: artist.currentYear },
      originalReleaseDate: { day: artist.currentDay, month: artist.currentMonth, year: artist.currentYear },
      streams: 0,
      sales: 0,
      radioSpins: 0,
      releaseType: ReleaseType.LIVE_ALBUM,
      projectTitle: liveAlbumTitle,
      dailyStreamGains: [],
      dailySalesGains: [],
      monthlyListeners: 0,
      trackNumber: idx + 1,
      quality: 86,
      marketability: 84,
      isMasterOwned: true,
      masterOwnership: 1.0
    }));
    return { liveAlbumTitle, newTracks };
  }

  const newTracks: Song[] = sourceTracks.map((src, idx) => ({
    id: `live-track-${film.id}-${src.id}-${idx}-${Date.now()}`,
    title: `${src.title.replace(/\s*\(Live.*\)$/i, '')} (Live)`,
    artistName: src.artistName || artist.name,
    memberId: src.memberId,
    duration: src.duration || '3:48',
    genre: src.genre || artist.mainGenre || Genre.POP,
    coverArt: film.poster || src.coverArt || artist.profilePic || null,
    originalCoverArt: film.poster || src.coverArt || artist.profilePic || null,
    status: 'Released',
    releaseDate: { day: artist.currentDay, month: artist.currentMonth, year: artist.currentYear },
    originalReleaseDate: { day: artist.currentDay, month: artist.currentMonth, year: artist.currentYear },
    streams: 0,
    sales: 0,
    radioSpins: 0,
    releaseType: ReleaseType.LIVE_ALBUM,
    projectTitle: liveAlbumTitle,
    dailyStreamGains: [],
    dailySalesGains: [],
    monthlyListeners: 0,
    trackNumber: idx + 1,
    quality: Math.max(78, src.quality || 85),
    marketability: Math.max(78, src.marketability || 84),
    isMasterOwned: true,
    masterOwnership: 1.0
  }));

  return { liveAlbumTitle, newTracks };
}

export function createCinemaMerchItems(params: {
  artist: ArtistProfile;
  film: ConcertFilm;
}): MerchItem[] {
  const { artist, film } = params;
  const relDate = { day: artist.currentDay, month: artist.currentMonth, year: artist.currentYear };
  const stamp = Date.now();
  const baseStock = film.tourType === TourType.STADIUM_TOUR ? 6500 : 3500;

  return [
    {
      id: `cinema-popcorn-${film.id}-${stamp}`,
      name: `${film.title} — Collector Popcorn Tin`,
      type: 'Accessory',
      category: 'Limited Drops',
      projectId: film.title,
      price: 38,
      costPerUnit: 8,
      color: '#d4a853',
      status: 'Active',
      stock: baseStock,
      totalStockPurchased: baseStock,
      unitsSold: 0,
      totalRevenue: 0,
      productImage: film.poster || artist.profilePic || null,
      releaseDate: relDate,
      targetRegion: 'Global',
      formatVariant: 'Theater Concession Exclusive',
      isTourExclusive: true,
      flashSaleHoursLeft: 72,
      description: `Limited-edition embossed cinema popcorn bucket sold exclusively during the '${film.title}' theatrical run.`
    },
    {
      id: `cinema-cup-${film.id}-${stamp + 1}`,
      name: `${film.title} — Souvenir Grip Cup & Straw`,
      type: 'Accessory',
      category: 'Accessories',
      projectId: film.title,
      price: 22,
      costPerUnit: 4,
      color: '#18181b',
      status: 'Active',
      stock: Math.round(baseStock * 1.25),
      totalStockPurchased: Math.round(baseStock * 1.25),
      unitsSold: 0,
      totalRevenue: 0,
      productImage: film.poster || artist.profilePic || null,
      releaseDate: relDate,
      targetRegion: 'Global',
      formatVariant: 'Theater Concession',
      isTourExclusive: true,
      description: `Matte collector cinema drink cup featuring official theatrical key art from '${film.title}'.`
    },
    {
      id: `cinema-poster-${film.id}-${stamp + 2}`,
      name: `${film.title} — Archival Theatrical Foil Poster`,
      type: 'Poster',
      category: 'Limited Drops',
      projectId: film.title,
      price: 32,
      costPerUnit: 5,
      color: '#09090b',
      status: 'Active',
      stock: Math.round(baseStock * 0.8),
      totalStockPurchased: Math.round(baseStock * 0.8),
      unitsSold: 0,
      totalRevenue: 0,
      productImage: film.poster || artist.profilePic || null,
      releaseDate: relDate,
      targetRegion: 'Global',
      formatVariant: '24x36 Cinema Lithograph',
      editionNumbering: true,
      totalNumberedCap: Math.round(baseStock * 0.8),
      isTourExclusive: true,
      description: `Heavyweight 24x36 foil-stamped theatrical one-sheet poster from '${film.title}'.`
    }
  ];
}

export function buildFilmTrailerYouTubeVideo(params: {
  artist: ArtistProfile;
  film: ConcertFilm;
  paidBlitz: boolean;
}): YouTubeVideo {
  const { artist, film, paidBlitz } = params;
  const followers = artist.stats.followers || 250000;
  const debutViews = Math.round(
    Math.max(120000, followers * (paidBlitz ? 0.52 : 0.26) * (0.9 + Math.random() * 0.2))
  );
  const linkedSongId = film.setlistSongIds[0] || artist.songs[0]?.id || film.id;
  return {
    id: `yt-film-trailer-${film.id}-${Date.now()}`,
    songId: linkedSongId,
    title: `${film.title} | Official Theatrical Trailer`,
    type: 'Official Trailer',
    views: debutViews,
    likes: Math.round(debutViews * 0.08),
    dislikes: Math.round(debutViews * 0.002),
    commentsCount: Math.round(debutViews * 0.006),
    thumbnail: film.poster || artist.headerPic || artist.profilePic || null,
    uploadDate: { day: artist.currentDay, month: artist.currentMonth, year: artist.currentYear },
    debutViews
  };
}

export function buildPremierePhotoTweet(params: {
  artist: ArtistProfile;
  film: ConcertFilm;
  totalDaysElapsed: number;
}): Tweet {
  const { artist, film, totalDaysElapsed } = params;
  const artistHandle = (artist.name || '').replace(/\s+/g, '');
  const city = film.premiereCity || 'Los Angeles';
  const likes = Math.floor(Math.max(28000, (artist.stats.followers || 500000) / 32 + 12000));

  return {
    id: `chartdata-film-premiere-${film.id}-${Date.now()}`,
    authorHandle: 'chartdata',
    authorName: 'chart data',
    authorAvatar: CHART_DATA_AVATAR,
    content: `.@${artistHandle} attends the '${film.title}' World Premiere in ${city}.`,
    timestamp: 'Just now',
    likes,
    retweets: Math.floor(likes / 5.5),
    replies: Math.floor(likes / 18),
    views: likes * 26,
    isVerified: true,
    media: film.premierePhoto || film.poster || null,
    aspectRatio: '4/5',
    singleImageOnly: true,
    postedDay: totalDaysElapsed
  };
}

export function buildFilmTrailerTweet(params: {
  artist: ArtistProfile;
  film: ConcertFilm;
  totalDaysElapsed: number;
}): Tweet {
  const { artist, film, totalDaysElapsed } = params;
  const artistHandle = (artist.name || '').replace(/\s+/g, '');
  const likes = Math.floor(Math.max(20000, (artist.stats.followers || 500000) / 40 + 8000));
  return {
    id: `chartdata-film-trailer-${film.id}-${totalDaysElapsed}`,
    authorHandle: 'chartdata',
    authorName: 'chart data',
    authorAvatar: CHART_DATA_AVATAR,
    content: `Watch the official trailer for @${artistHandle}'s '${film.title}'.\n\n${
      film.releaseRoute === 'Theatrical'
        ? `Opening in ${film.peakScreens.toLocaleString()} theaters.`
        : 'Streaming globally.'
    }`,
    timestamp: 'Just now',
    likes,
    retweets: Math.floor(likes / 6),
    replies: Math.floor(likes / 21),
    views: likes * 22,
    isVerified: true,
    media: film.poster || null,
    aspectRatio: '2/3',
    singleImageOnly: true,
    postedDay: totalDaysElapsed
  };
}

export function buildConcertFilmAnnouncementTweet(params: {
  artist: ArtistProfile;
  film: ConcertFilm;
  totalDaysElapsed: number;
}): Tweet {
  const { artist, film, totalDaysElapsed } = params;
  const artistHandle = (artist.name || '').replace(/\s+/g, '');
  const likes = Math.floor(Math.max(18000, (artist.stats.followers || 500000) / 38 + (film.tourGross || 0) / 1400));

  const formatNote =
    film.screenFormat === 'imax_dolby_4dx' ? ' including IMAX, Dolby Cinema & 4DX' : '';

  const content =
    film.releaseRoute === 'Theatrical'
      ? `.@${artistHandle}'s concert film '${film.title}' officially opens in ${film.peakScreens.toLocaleString()} theaters worldwide${formatNote}.\n\nDistributed via ${film.distributorName}.`
      : `.@${artistHandle}'s concert film '${film.title}' is now streaming on ${film.streamingDeal?.platform || 'streaming'}.`;

  return {
    id: `chartdata-film-launch-${film.id}-${totalDaysElapsed}`,
    authorHandle: 'chartdata',
    authorName: 'chart data',
    authorAvatar: CHART_DATA_AVATAR,
    content,
    timestamp: 'Just now',
    likes,
    retweets: Math.floor(likes / 6),
    replies: Math.floor(likes / 22),
    views: likes * 24,
    isVerified: true,
    media: film.poster || null,
    aspectRatio: '2/3',
    singleImageOnly: true,
    postedDay: totalDaysElapsed
  };
}

export function buildConcertFilmOpeningTweet(params: {
  artist: ArtistProfile;
  film: ConcertFilm;
  hitNo1Domestic?: boolean;
  totalDaysElapsed: number;
}): Tweet {
  const { artist, film, hitNo1Domestic, totalDaysElapsed } = params;
  const artistHandle = (artist.name || '').replace(/\s+/g, '');
  const owM = (film.openingWeekendWorldwide / 1_000_000).toFixed(1);
  const domM = (film.openingWeekendDomestic / 1_000_000).toFixed(1);
  const intlM = (film.openingWeekendInternational / 1_000_000).toFixed(1);
  const likes = Math.floor(Math.max(24000, film.openingWeekendWorldwide / 1200 + (artist.stats.followers || 500000) / 35));

  const scoreTag = film.cinemaScore ? ` Earned an ${film.cinemaScore} CinemaScore.` : '';
  const lead = hitNo1Domestic
    ? `.@${artistHandle}'s '${film.title}' debuts at #1 at the US box office with $${domM}M domestic and $${owM}M worldwide ($${intlM}M international).${scoreTag}`
    : `.@${artistHandle}'s '${film.title}' earns $${owM} million at the global box office in its opening weekend ($${domM}M domestic, $${intlM}M international).${scoreTag}`;

  return {
    id: `chartdata-film-ow-${film.id}-${totalDaysElapsed}`,
    authorHandle: 'chartdata',
    authorName: 'chart data',
    authorAvatar: CHART_DATA_AVATAR,
    content: lead,
    timestamp: 'Just now',
    likes,
    retweets: Math.floor(likes / 5.5),
    replies: Math.floor(likes / 20),
    views: likes * 28,
    isVerified: true,
    media: film.poster || null,
    aspectRatio: '2/3',
    singleImageOnly: true,
    postedDay: totalDaysElapsed
  };
}

export function buildConcertFilmMilestoneTweet(params: {
  artist: ArtistProfile;
  film: ConcertFilm;
  milestoneM: number;
  totalDaysElapsed: number;
}): Tweet {
  const { artist, film, milestoneM, totalDaysElapsed } = params;
  const artistHandle = (artist.name || '').replace(/\s+/g, '');
  const likes = Math.floor(Math.max(30000, milestoneM * 650 + (artist.stats.followers || 500000) / 30));

  return {
    id: `chartdata-film-ms-${film.id}-${milestoneM}-${totalDaysElapsed}`,
    authorHandle: 'chartdata',
    authorName: 'chart data',
    authorAvatar: CHART_DATA_AVATAR,
    content: `.@${artistHandle}'s '${film.title}' has officially surpassed $${milestoneM} million at the worldwide box office.`,
    timestamp: 'Just now',
    likes,
    retweets: Math.floor(likes / 5),
    replies: Math.floor(likes / 18),
    views: likes * 30,
    isVerified: true,
    media: film.poster || null,
    aspectRatio: '2/3',
    singleImageOnly: true,
    postedDay: totalDaysElapsed
  };
}

export function buildConcertFilmTheatricalWrapTweet(params: {
  artist: ArtistProfile;
  film: ConcertFilm;
  totalDaysElapsed: number;
}): Tweet {
  const { artist, film, totalDaysElapsed } = params;
  const artistHandle = (artist.name || '').replace(/\s+/g, '');
  const totalM = (film.worldwideBoxOffice / 1_000_000).toFixed(1);
  const likes = Math.floor(Math.max(25000, film.worldwideBoxOffice / 1500 + 12000));

  return {
    id: `chartdata-film-wrap-${film.id}-${totalDaysElapsed}`,
    authorHandle: 'chartdata',
    authorName: 'chart data',
    authorAvatar: CHART_DATA_AVATAR,
    content: `.@${artistHandle}'s '${film.title}' wraps its ${film.daysInTheatersElapsed || film.theatricalRunDays}-day theatrical run with $${totalM} million at the worldwide box office.`,
    timestamp: 'Just now',
    likes,
    retweets: Math.floor(likes / 6),
    replies: Math.floor(likes / 22),
    views: likes * 26,
    isVerified: true,
    media: film.poster || null,
    aspectRatio: '2/3',
    singleImageOnly: true,
    postedDay: totalDaysElapsed
  };
}

export function buildConcertFilmStreamingTweet(params: {
  artist: ArtistProfile;
  film: ConcertFilm;
  platform: ConcertFilmStreamer;
  totalPayout: number;
  isPostTheatrical: boolean;
  totalDaysElapsed: number;
}): Tweet {
  const { artist, film, platform, totalPayout, isPostTheatrical, totalDaysElapsed } = params;
  const artistHandle = (artist.name || '').replace(/\s+/g, '');
  const dealM = (totalPayout / 1_000_000).toFixed(1);
  const likes = Math.floor(Math.max(26000, totalPayout / 900 + (artist.stats.followers || 500000) / 32));

  const content = isPostTheatrical
    ? `${platform} officially acquires global streaming rights to @${artistHandle}'s '${film.title}' in a deal worth $${dealM} million following its theatrical run.`
    : `.@${artistHandle} signs an exclusive global streaming deal with ${platform} worth $${dealM} million for the concert film '${film.title}'.`;

  return {
    id: `chartdata-film-stream-${film.id}-${platform.replace(/\W+/g, '').toLowerCase()}-${totalDaysElapsed}`,
    authorHandle: 'chartdata',
    authorName: 'chart data',
    authorAvatar: CHART_DATA_AVATAR,
    content,
    timestamp: 'Just now',
    likes,
    retweets: Math.floor(likes / 5.5),
    replies: Math.floor(likes / 19),
    views: likes * 28,
    isVerified: true,
    media: film.poster || null,
    aspectRatio: '2/3',
    singleImageOnly: true,
    postedDay: totalDaysElapsed
  };
}

export function buildFilmPvodLaunchTweet(params: {
  artist: ArtistProfile;
  film: ConcertFilm;
  totalDaysElapsed: number;
}): Tweet {
  const { artist, film, totalDaysElapsed } = params;
  const artistHandle = (artist.name || '').replace(/\s+/g, '');
  const likes = Math.floor(Math.max(19000, (artist.stats.followers || 500000) / 38));
  return {
    id: `chartdata-film-pvod-${film.id}-${totalDaysElapsed}`,
    authorHandle: 'chartdata',
    authorName: 'chart data',
    authorAvatar: CHART_DATA_AVATAR,
    content: `.@${artistHandle}'s '${film.title}' is now available to rent ($5.99) and buy ($19.99) digitally on iTunes, Apple TV & Prime Video.`,
    timestamp: 'Just now',
    likes,
    retweets: Math.floor(likes / 6),
    replies: Math.floor(likes / 22),
    views: likes * 22,
    isVerified: true,
    media: film.poster || null,
    aspectRatio: '2/3',
    singleImageOnly: true,
    postedDay: totalDaysElapsed
  };
}

export function buildFilmAwardTweet(params: {
  artist: ArtistProfile;
  film: ConcertFilm;
  body: ConcertFilmAwardBody;
  category: string;
  outcome: 'Nominated' | 'Won';
  totalDaysElapsed: number;
}): Tweet {
  const { artist, film, body, category, outcome, totalDaysElapsed } = params;
  const artistHandle = (artist.name || '').replace(/\s+/g, '');
  const likes = Math.floor(Math.max(32000, (artist.stats.followers || 500000) / 28 + 15000));
  const label = body === 'Grammy' ? 'Grammy Award' : 'Emmy Award';
  const content =
    outcome === 'Won'
      ? `.@${artistHandle}'s '${film.title}' wins the ${label} for ${category}.`
      : `.@${artistHandle}'s '${film.title}' is officially nominated for ${category} at the ${body} Awards.`;

  return {
    id: `chartdata-film-award-${film.id}-${body.toLowerCase()}-${outcome.toLowerCase()}-${totalDaysElapsed}`,
    authorHandle: 'chartdata',
    authorName: 'chart data',
    authorAvatar: CHART_DATA_AVATAR,
    content,
    timestamp: 'Just now',
    likes,
    retweets: Math.floor(likes / 5),
    replies: Math.floor(likes / 16),
    views: likes * 32,
    isVerified: true,
    media: film.poster || null,
    aspectRatio: '2/3',
    singleImageOnly: true,
    postedDay: totalDaysElapsed
  };
}

export function formatFilmDate(d?: { day: number; month: number; year: number }): string {
  if (!d) return 'TBD';
  const mName = MONTHS[d.month] || 'Jan';
  return `${mName.slice(0, 3)} ${d.day}, ${d.year}`;
}
