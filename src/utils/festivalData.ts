import {
  ActiveBoost,
  ArtistProfile,
  BookedFestival,
  Email,
  FestivalBillingTier,
  FestivalEmailOffer,
  FestivalPerformance,
  FestivalPosterData,
  FestivalPosterPattern,
  Tweet,
  YouTubeVideo,
} from '../../types';
import { CHART_DATA_AVATAR, COLLAB_REAL_ARTISTS, MONTHS, POP_BASE_AVATAR, REAL_ARTISTS } from '../../constants';
import { isSameArtistName } from './aiChartEngine';

export interface RealFestivalDefinition {
  id: string;
  name: string;
  tagline: string;
  location: string;
  countryCode: string;
  countryFlag: string;
  month: number; // 0 = Jan ... 11 = Dec
  day: number; // Main performance day
  datesLabel: (year: number) => string;
  tier: 'Indie' | 'Mid-Tier' | 'Major' | 'Legendary';
  capacity: number;
  baseFee: number;
  minFameScore: number;
  genres: string[];
  stages: Record<FestivalBillingTier, { stage: string; time: string }>;
  promoter: string;
  theme: {
    bg: string;
    accent: string;
    text: string;
    muted: string;
    border: string;
    fontStyle: 'serif' | 'condensed' | 'grotesk';
    pattern: FestivalPosterPattern;
  };
  description: string;
}

export const REAL_FESTIVALS: RealFestivalDefinition[] = [
  // ================= TIER 1: INDIE / EMERGING / REGIONAL =================
  {
    id: 'sxsw',
    name: 'SXSW Music Festival',
    tagline: 'Music · Film · Interactive Discovery',
    location: 'Austin, TX',
    countryCode: 'US',
    countryFlag: '🇺🇸',
    month: 2,
    day: 14,
    datesLabel: (y) => `March 12–16, ${y}`,
    tier: 'Indie',
    capacity: 3500,
    baseFee: 4500,
    minFameScore: 0,
    genres: ['Alternative', 'Rap', 'Pop', 'R&B', 'Rock', 'Country'],
    stages: {
      'Tent Opener': { stage: 'Red River Showcase', time: '6:15 PM' },
      'Mid-Card': { stage: 'Mohawk Outdoor', time: '8:30 PM' },
      'Sub-Headliner': { stage: 'Stubb’s Amphitheater', time: '10:00 PM' },
      'Headliner': { stage: 'Auditorium Shores', time: '11:00 PM' },
      'Festival Closer': { stage: 'Auditorium Shores Finale', time: '11:45 PM' },
    },
    promoter: 'SXSW Music Programming',
    theme: {
      bg: '#13111c',
      accent: '#f97316',
      text: '#f8fafc',
      muted: '#a1a1aa',
      border: '#ea580c',
      fontStyle: 'grotesk',
      pattern: 'brutalist',
    },
    description: 'The premier global discovery showcase in Austin where A&Rs, Pitchfork editors, and superfans spot the next wave.',
  },
  {
    id: 'great-escape',
    name: 'The Great Escape',
    tagline: 'The Festival for New Music',
    location: 'Brighton, UK',
    countryCode: 'UK',
    countryFlag: '🇬🇧',
    month: 4,
    day: 16,
    datesLabel: (y) => `May 14–17, ${y}`,
    tier: 'Indie',
    capacity: 4200,
    baseFee: 5500,
    minFameScore: 5,
    genres: ['Alternative', 'Pop', 'Rock', 'Rap', 'Electronic'],
    stages: {
      'Tent Opener': { stage: 'The Haunt Basement', time: '5:30 PM' },
      'Mid-Card': { stage: 'Concorde 2', time: '8:00 PM' },
      'Sub-Headliner': { stage: 'Brighton Dome', time: '9:30 PM' },
      'Headliner': { stage: 'Beach Deep End Stage', time: '10:45 PM' },
      'Festival Closer': { stage: 'Brighton Pier Spotlight', time: '11:30 PM' },
    },
    promoter: 'TGE Brighton Booking',
    theme: {
      bg: '#0c161d',
      accent: '#38bdf8',
      text: '#f0f9ff',
      muted: '#94a3b8',
      border: '#0284c7',
      fontStyle: 'condensed',
      pattern: 'brutalist',
    },
    description: 'Europe’s leading seaside showcase for breaking UK and international acts across 30+ Brighton venues.',
  },
  {
    id: 'shaky-knees',
    name: 'Shaky Knees',
    tagline: 'Atlanta’s Premier Rock & Alt Weekend',
    location: 'Atlanta, GA',
    countryCode: 'US',
    countryFlag: '🇺🇸',
    month: 4,
    day: 3,
    datesLabel: (y) => `May 2–4, ${y}`,
    tier: 'Indie',
    capacity: 25000,
    baseFee: 22000,
    minFameScore: 14,
    genres: ['Rock', 'Alternative', 'Indie', 'Pop'],
    stages: {
      'Tent Opener': { stage: 'Criminal Records Stage', time: '1:45 PM' },
      'Mid-Card': { stage: 'Ponce de Leon Stage', time: '4:30 PM' },
      'Sub-Headliner': { stage: 'Piedmont Stage', time: '7:45 PM' },
      'Headliner': { stage: 'Peachtree Main Stage', time: '9:30 PM' },
      'Festival Closer': { stage: 'Peachtree Sunday Closer', time: '10:00 PM' },
    },
    promoter: 'Tim Sweetwood Presents',
    theme: {
      bg: '#1c120d',
      accent: '#eab308',
      text: '#fefce8',
      muted: '#a8a29e',
      border: '#ca8a04',
      fontStyle: 'condensed',
      pattern: 'sunset',
    },
    description: 'High-voltage guitar riffs, indie darlings, and massive singalongs in the heart of Atlanta.',
  },
  {
    id: 'pitchfork-fest',
    name: 'Pitchfork Music Festival',
    tagline: 'Union Park · Curated Sound',
    location: 'Chicago, IL',
    countryCode: 'US',
    countryFlag: '🇺🇸',
    month: 6,
    day: 19,
    datesLabel: (y) => `July 18–20, ${y}`,
    tier: 'Indie',
    capacity: 18000,
    baseFee: 28000,
    minFameScore: 18,
    genres: ['Alternative', 'R&B', 'Rap', 'Pop', 'Electronic'],
    stages: {
      'Tent Opener': { stage: 'Blue Stage', time: '1:30 PM' },
      'Mid-Card': { stage: 'Red Stage', time: '4:15 PM' },
      'Sub-Headliner': { stage: 'Green Stage', time: '7:15 PM' },
      'Headliner': { stage: 'Green Main Stage', time: '8:45 PM' },
      'Festival Closer': { stage: 'Union Park Sunday Closer', time: '9:15 PM' },
    },
    promoter: 'Pitchfork Live Events',
    theme: {
      bg: '#f5f2eb',
      accent: '#dc2626',
      text: '#111111',
      muted: '#52525b',
      border: '#18181b',
      fontStyle: 'serif',
      pattern: 'brutalist',
    },
    description: 'Critically revered three-day gathering in Chicago’s Union Park known for career-defining prestige boosts.',
  },
  {
    id: 'camp-flog-gnaw',
    name: 'Camp Flog Gnaw Carnival',
    tagline: 'Dodger Stadium Grounds',
    location: 'Los Angeles, CA',
    countryCode: 'US',
    countryFlag: '🇺🇸',
    month: 10,
    day: 15,
    datesLabel: (y) => `November 15–16, ${y}`,
    tier: 'Indie',
    capacity: 38000,
    baseFee: 45000,
    minFameScore: 26,
    genres: ['Rap', 'R&B', 'Alternative', 'Pop'],
    stages: {
      'Tent Opener': { stage: 'Gnaw Stage', time: '2:15 PM' },
      'Mid-Card': { stage: 'Flog Stage', time: '5:10 PM' },
      'Sub-Headliner': { stage: 'Camp Main Stage', time: '7:55 PM' },
      'Headliner': { stage: 'Camp Main Stage', time: '9:45 PM' },
      'Festival Closer': { stage: 'Camp Carnival Finale', time: '10:30 PM' },
    },
    promoter: 'Golf Wang Live / AEG',
    theme: {
      bg: '#132016',
      accent: '#facc15',
      text: '#fef9c3',
      muted: '#86efac',
      border: '#eab308',
      fontStyle: 'condensed',
      pattern: 'botanical',
    },
    description: 'Beloved Los Angeles carnival festival with fiercely loyal hip-hop, R&B, and alt crowds.',
  },

  // ================= TIER 2: MID-TIER MAJOR & GENRE POWERHOUSES =================
  {
    id: 'stagecoach',
    name: 'Stagecoach',
    tagline: 'California’s Country Music Festival',
    location: 'Indio, CA',
    countryCode: 'US',
    countryFlag: '🇺🇸',
    month: 3,
    day: 25,
    datesLabel: (y) => `April 25–27, ${y}`,
    tier: 'Mid-Tier',
    capacity: 75000,
    baseFee: 95000,
    minFameScore: 30,
    genres: ['Country', 'Rock', 'Pop'],
    stages: {
      'Tent Opener': { stage: 'Spotlight Stage', time: '2:00 PM' },
      'Mid-Card': { stage: 'Palomino Stage', time: '5:30 PM' },
      'Sub-Headliner': { stage: 'Mane Stage', time: '7:45 PM' },
      'Headliner': { stage: 'Mane Stage', time: '9:50 PM' },
      'Festival Closer': { stage: 'Mane Stage Sunday Finale', time: '10:15 PM' },
    },
    promoter: 'Goldenvoice Country',
    theme: {
      bg: '#23140b',
      accent: '#f59e0b',
      text: '#fffbeb',
      muted: '#d6d3d1',
      border: '#d97706',
      fontStyle: 'serif',
      pattern: 'desert',
    },
    description: 'The biggest country music festival on earth at the Empire Polo Club, drawing 75,000 fans per night.',
  },
  {
    id: 'governors-ball',
    name: 'Governors Ball',
    tagline: 'New York City’s Music Festival',
    location: 'Queens, NY',
    countryCode: 'US',
    countryFlag: '🇺🇸',
    month: 5,
    day: 7,
    datesLabel: (y) => `June 6–8, ${y}`,
    tier: 'Mid-Tier',
    capacity: 50000,
    baseFee: 75000,
    minFameScore: 32,
    genres: ['Pop', 'Rap', 'Alternative', 'R&B'],
    stages: {
      'Tent Opener': { stage: 'GoPuff Stage', time: '1:45 PM' },
      'Mid-Card': { stage: 'Bacardí Stage', time: '4:45 PM' },
      'Sub-Headliner': { stage: 'Gov Ball NYC Stage', time: '7:30 PM' },
      'Headliner': { stage: 'Gov Ball Main Stage', time: '9:15 PM' },
      'Festival Closer': { stage: 'NYC Sunday Headliner', time: '9:45 PM' },
    },
    promoter: 'Founders Entertainment',
    theme: {
      bg: '#09152b',
      accent: '#fb7185',
      text: '#f8fafc',
      muted: '#93c5fd',
      border: '#f43f5e',
      fontStyle: 'condensed',
      pattern: 'neon',
    },
    description: 'New York’s signature early-summer showcase in Flushing Meadows Corona Park with press & label royalty watching.',
  },
  {
    id: 'wireless',
    name: 'Wireless Festival',
    tagline: 'Finsbury Park · London’s Biggest Urban Fest',
    location: 'London, UK',
    countryCode: 'UK',
    countryFlag: '🇬🇧',
    month: 6,
    day: 12,
    datesLabel: (y) => `July 11–13, ${y}`,
    tier: 'Mid-Tier',
    capacity: 48000,
    baseFee: 85000,
    minFameScore: 34,
    genres: ['Rap', 'R&B', 'Afrobeats', 'Pop'],
    stages: {
      'Tent Opener': { stage: 'The Pit Stage', time: '2:15 PM' },
      'Mid-Card': { stage: 'Wireless Arena', time: '5:00 PM' },
      'Sub-Headliner': { stage: 'Main Stage', time: '7:40 PM' },
      'Headliner': { stage: 'Main Stage Headliner', time: '9:10 PM' },
      'Festival Closer': { stage: 'Finsbury Finale', time: '9:40 PM' },
    },
    promoter: 'Festival Republic UK',
    theme: {
      bg: '#09090b',
      accent: '#a3e635',
      text: '#fafafa',
      muted: '#a1a1aa',
      border: '#84cc16',
      fontStyle: 'condensed',
      pattern: 'neon',
    },
    description: 'London’s premier rap, drill, R&B, and Afrobeats blowout that drives massive UK chart surges.',
  },
  {
    id: 'osheaga',
    name: 'Osheaga',
    tagline: 'Parc Jean-Drapeau · Montreal',
    location: 'Montreal, Canada',
    countryCode: 'CA',
    countryFlag: '🇨🇦',
    month: 7,
    day: 2,
    datesLabel: (y) => `August 1–3, ${y}`,
    tier: 'Mid-Tier',
    capacity: 45000,
    baseFee: 68000,
    minFameScore: 30,
    genres: ['Pop', 'Alternative', 'Rap', 'Electronic', 'R&B'],
    stages: {
      'Tent Opener': { stage: 'Trees Stage', time: '2:00 PM' },
      'Mid-Card': { stage: 'Valley Stage', time: '5:15 PM' },
      'Sub-Headliner': { stage: 'Mountain Stage', time: '7:45 PM' },
      'Headliner': { stage: 'River Main Stage', time: '9:25 PM' },
      'Festival Closer': { stage: 'Parc Jean-Drapeau Closer', time: '10:00 PM' },
    },
    promoter: 'Evenko Canada',
    theme: {
      bg: '#141126',
      accent: '#2dd4bf',
      text: '#f0fdfa',
      muted: '#a5b4fc',
      border: '#14b8a6',
      fontStyle: 'grotesk',
      pattern: 'botanical',
    },
    description: 'Canada’s beloved island festival overlooking the Montreal skyline—massive boost for Canadian Hot 100 momentum.',
  },
  {
    id: 'outside-lands',
    name: 'Outside Lands',
    tagline: 'Golden Gate Park · San Francisco',
    location: 'San Francisco, CA',
    countryCode: 'US',
    countryFlag: '🇺🇸',
    month: 7,
    day: 9,
    datesLabel: (y) => `August 8–10, ${y}`,
    tier: 'Mid-Tier',
    capacity: 70000,
    baseFee: 110000,
    minFameScore: 38,
    genres: ['Alternative', 'Pop', 'Rap', 'Electronic', 'R&B'],
    stages: {
      'Tent Opener': { stage: 'Panhandle Stage', time: '1:30 PM' },
      'Mid-Card': { stage: 'Sutro Stage', time: '4:45 PM' },
      'Sub-Headliner': { stage: 'Twin Peaks Stage', time: '7:30 PM' },
      'Headliner': { stage: 'Lands End Main Stage', time: '8:35 PM' },
      'Festival Closer': { stage: 'Lands End Sunday Finale', time: '9:00 PM' },
    },
    promoter: 'Another Planet Entertainment',
    theme: {
      bg: '#0c1f17',
      accent: '#fbbf24',
      text: '#ecfdf5',
      muted: '#6ee7b7',
      border: '#d97706',
      fontStyle: 'serif',
      pattern: 'botanical',
    },
    description: 'Fog-kissed iconic weekend in Golden Gate Park mixing legacy stars, indie trailblazers, and pop icons.',
  },
  {
    id: 'austin-city-limits',
    name: 'Austin City Limits',
    tagline: 'Zilker Park · Two Weekends',
    location: 'Austin, TX',
    countryCode: 'US',
    countryFlag: '🇺🇸',
    month: 9,
    day: 11,
    datesLabel: (y) => `October 3–12, ${y}`,
    tier: 'Mid-Tier',
    capacity: 75000,
    baseFee: 120000,
    minFameScore: 40,
    genres: ['Country', 'Pop', 'Rock', 'Rap', 'Alternative'],
    stages: {
      'Tent Opener': { stage: 'Tito’s Tent', time: '1:45 PM' },
      'Mid-Card': { stage: 'Miller Lite Stage', time: '4:45 PM' },
      'Sub-Headliner': { stage: 'Honda Stage', time: '7:00 PM' },
      'Headliner': { stage: 'American Express Main', time: '8:30 PM' },
      'Festival Closer': { stage: 'Zilker Closing Night', time: '9:00 PM' },
    },
    promoter: 'C3 Presents',
    theme: {
      bg: '#1e1612',
      accent: '#fb7185',
      text: '#fff7ed',
      muted: '#fdba74',
      border: '#e11d48',
      fontStyle: 'condensed',
      pattern: 'sunset',
    },
    description: 'Live broadcast across Zilker Park with huge multi-genre appeal across pop, country, rap, and rock.',
  },

  // ================= TIER 3: MAJOR GLOBAL TENTPOLES =================
  {
    id: 'primavera-sound',
    name: 'Primavera Sound',
    tagline: 'Parc del Fòrum · Barcelona',
    location: 'Barcelona, Spain',
    countryCode: 'ES',
    countryFlag: '🇪🇸',
    month: 5,
    day: 5,
    datesLabel: (y) => `June 4–8, ${y}`,
    tier: 'Major',
    capacity: 80000,
    baseFee: 165000,
    minFameScore: 46,
    genres: ['Alternative', 'Pop', 'Electronic', 'Rock', 'Latin'],
    stages: {
      'Tent Opener': { stage: 'Auditori Stage', time: '6:30 PM' },
      'Mid-Card': { stage: 'Cupra Stage', time: '9:15 PM' },
      'Sub-Headliner': { stage: 'Estrella Damm Stage', time: '11:30 PM' },
      'Headliner': { stage: 'Mordor Main Stage', time: '1:15 AM' },
      'Festival Closer': { stage: 'Sunrise Main Stage', time: '2:30 AM' },
    },
    promoter: 'Primavera Sound Barcelona',
    theme: {
      bg: '#101426',
      accent: '#f43f5e',
      text: '#f8fafc',
      muted: '#cbd5e1',
      border: '#fb7185',
      fontStyle: 'grotesk',
      pattern: 'brutalist',
    },
    description: 'Europe’s coolest Mediterranean mega-festival where late-night oceanfront sets go viral worldwide.',
  },
  {
    id: 'bonnaroo',
    name: 'Bonnaroo',
    tagline: 'The Farm · Great Stage Park',
    location: 'Manchester, TN',
    countryCode: 'US',
    countryFlag: '🇺🇸',
    month: 5,
    day: 14,
    datesLabel: (y) => `June 12–15, ${y}`,
    tier: 'Major',
    capacity: 80000,
    baseFee: 185000,
    minFameScore: 48,
    genres: ['Pop', 'Rock', 'Country', 'Rap', 'Alternative', 'Electronic'],
    stages: {
      'Tent Opener': { stage: 'That Tent', time: '3:00 PM' },
      'Mid-Card': { stage: 'This Tent', time: '6:30 PM' },
      'Sub-Headliner': { stage: 'Which Stage', time: '9:00 PM' },
      'Headliner': { stage: 'What Stage (Main)', time: '11:00 PM' },
      'Festival Closer': { stage: 'What Stage Late-Night Legend', time: '12:00 AM' },
    },
    promoter: 'AC Entertainment / Live Nation',
    theme: {
      bg: '#1c1024',
      accent: '#fb923c',
      text: '#fef3c7',
      muted: '#d8b4fe',
      border: '#f97316',
      fontStyle: 'serif',
      pattern: 'sunset',
    },
    description: 'Four days of marathon magic on The Farm with legendary late-night surprise appearances.',
  },
  {
    id: 'lollapalooza',
    name: 'Lollapalooza',
    tagline: 'Grant Park · Chicago',
    location: 'Chicago, IL',
    countryCode: 'US',
    countryFlag: '🇺🇸',
    month: 7,
    day: 1,
    datesLabel: (y) => `July 31 – August 3, ${y}`,
    tier: 'Major',
    capacity: 115000,
    baseFee: 260000,
    minFameScore: 54,
    genres: ['Pop', 'Rap', 'Alternative', 'Rock', 'K-Pop', 'Electronic'],
    stages: {
      'Tent Opener': { stage: 'BMI Stage', time: '1:15 PM' },
      'Mid-Card': { stage: 'Perry’s / Lake Shore', time: '4:30 PM' },
      'Sub-Headliner': { stage: 'Bud Light Stage', time: '7:00 PM' },
      'Headliner': { stage: 'T-Mobile Main Stage', time: '8:45 PM' },
      'Festival Closer': { stage: 'Grant Park Sunday Closer', time: '9:00 PM' },
    },
    promoter: 'C3 Presents / Lolla Global',
    theme: {
      bg: '#140b0e',
      accent: '#ef4444',
      text: '#ffffff',
      muted: '#fca5a5',
      border: '#dc2626',
      fontStyle: 'condensed',
      pattern: 'neon',
    },
    description: '115,000 daily fans framed by the Chicago skyline, livestreamed globally on Hulu & YouTube.',
  },
  {
    id: 'summer-sonic',
    name: 'Summer Sonic',
    tagline: 'ZOZO Marine Stadium · Tokyo & Osaka',
    location: 'Tokyo, Japan',
    countryCode: 'JP',
    countryFlag: '🇯🇵',
    month: 7,
    day: 17,
    datesLabel: (y) => `August 16–17, ${y}`,
    tier: 'Major',
    capacity: 90000,
    baseFee: 225000,
    minFameScore: 52,
    genres: ['Pop', 'Rock', 'K-Pop', 'Electronic', 'Alternative'],
    stages: {
      'Tent Opener': { stage: 'Sonic Stage', time: '12:30 PM' },
      'Mid-Card': { stage: 'Mountain Stage', time: '3:45 PM' },
      'Sub-Headliner': { stage: 'Marine Stadium Stage', time: '6:30 PM' },
      'Headliner': { stage: 'Marine Stadium Headliner', time: '8:30 PM' },
      'Festival Closer': { stage: 'Tokyo Fireworks Closer', time: '9:15 PM' },
    },
    promoter: 'Creativeman Productions Japan',
    theme: {
      bg: '#09111e',
      accent: '#06b6d4',
      text: '#ecfeff',
      muted: '#67e8f9',
      border: '#0891b2',
      fontStyle: 'condensed',
      pattern: 'neon',
    },
    description: 'Japan’s colossal urban stadium festival—unlocks massive Asian market streams and Tokyo hype.',
  },
  {
    id: 'reading-leeds',
    name: 'Reading & Leeds',
    tagline: 'Richfield Avenue & Bramham Park',
    location: 'Reading, UK',
    countryCode: 'UK',
    countryFlag: '🇬🇧',
    month: 7,
    day: 23,
    datesLabel: (y) => `August 22–24, ${y}`,
    tier: 'Major',
    capacity: 105000,
    baseFee: 240000,
    minFameScore: 54,
    genres: ['Rock', 'Rap', 'Alternative', 'Pop'],
    stages: {
      'Tent Opener': { stage: 'BBC Radio 1 Stage', time: '1:50 PM' },
      'Mid-Card': { stage: 'Festival Republic Stage', time: '4:40 PM' },
      'Sub-Headliner': { stage: 'Main Stage West', time: '7:20 PM' },
      'Headliner': { stage: 'Main Stage East', time: '9:30 PM' },
      'Festival Closer': { stage: 'Sunday Bank Holiday Closer', time: '10:00 PM' },
    },
    promoter: 'Festival Republic UK',
    theme: {
      bg: '#18181b',
      accent: '#facc15',
      text: '#fef08a',
      muted: '#d4d4d8',
      border: '#eab308',
      fontStyle: 'condensed',
      pattern: 'brutalist',
    },
    description: 'Iconic UK Bank Holiday twin-site ritual broadcast across BBC One & iPlayer.',
  },
  {
    id: 'rolling-loud',
    name: 'Rolling Loud Miami',
    tagline: 'Hard Rock Stadium · Largest Hip-Hop Fest',
    location: 'Miami, FL',
    countryCode: 'US',
    countryFlag: '🇺🇸',
    month: 11,
    day: 13,
    datesLabel: (y) => `December 12–14, ${y}`,
    tier: 'Major',
    capacity: 85000,
    baseFee: 250000,
    minFameScore: 52,
    genres: ['Rap', 'R&B', 'Trap', 'Hip Hop'],
    stages: {
      'Tent Opener': { stage: 'Snipes Stage', time: '3:30 PM' },
      'Mid-Card': { stage: 'Ciroc Stage', time: '6:15 PM' },
      'Sub-Headliner': { stage: 'Monster Energy Stage', time: '8:30 PM' },
      'Headliner': { stage: 'Gopuff Main Stage', time: '10:15 PM' },
      'Festival Closer': { stage: 'Miami Stadium Closer', time: '11:00 PM' },
    },
    promoter: 'Rolling Loud Worldwide',
    theme: {
      bg: '#090612',
      accent: '#d946ef',
      text: '#fdf4ff',
      muted: '#f0abfc',
      border: '#c026d3',
      fontStyle: 'condensed',
      pattern: 'neon',
    },
    description: 'The undisputed mecca of modern hip-hop and mosh-pit spectacle in Miami Gardens.',
  },

  // ================= TIER 4: LEGENDARY BUCKET-LIST HEADLINERS =================
  {
    id: 'coachella',
    name: 'Coachella',
    tagline: 'Coachella Valley Music & Arts Festival',
    location: 'Indio, CA',
    countryCode: 'US',
    countryFlag: '🇺🇸',
    month: 3,
    day: 12,
    datesLabel: (y) => `April 11–20, ${y}`,
    tier: 'Legendary',
    capacity: 125000,
    baseFee: 450000,
    minFameScore: 60,
    genres: ['Pop', 'Rap', 'Alternative', 'R&B', 'Electronic', 'Latin', 'K-Pop'],
    stages: {
      'Tent Opener': { stage: 'Sonora / Gobi Tent', time: '2:30 PM' },
      'Mid-Card': { stage: 'Mojave / Sahara Tent', time: '6:15 PM' },
      'Sub-Headliner': { stage: 'Outdoor Theatre', time: '8:45 PM' },
      'Headliner': { stage: 'Coachella Main Stage', time: '10:30 PM' },
      'Festival Closer': { stage: 'Sunday Main Stage Closer', time: '11:15 PM' },
    },
    promoter: 'Goldenvoice / Paul Tollett',
    theme: {
      bg: '#2c1810',
      accent: '#f59e0b',
      text: '#fef3c7',
      muted: '#fdba74',
      border: '#ea580c',
      fontStyle: 'condensed',
      pattern: 'desert',
    },
    description: 'The cultural center of global pop music. Broadcast live on YouTube to tens of millions worldwide.',
  },
  {
    id: 'glastonbury',
    name: 'Glastonbury',
    tagline: 'Worthy Farm · The Pyramid Stage',
    location: 'Pilton, UK',
    countryCode: 'UK',
    countryFlag: '🇬🇧',
    month: 5,
    day: 27,
    datesLabel: (y) => `June 25–29, ${y}`,
    tier: 'Legendary',
    capacity: 210000,
    baseFee: 520000,
    minFameScore: 64,
    genres: ['Pop', 'Rock', 'Alternative', 'R&B', 'Rap', 'Electronic'],
    stages: {
      'Tent Opener': { stage: 'Woodsies Tent', time: '1:45 PM' },
      'Mid-Card': { stage: 'Other Stage', time: '5:30 PM' },
      'Sub-Headliner': { stage: 'Pyramid Stage (Sunset)', time: '7:45 PM' },
      'Headliner': { stage: 'Pyramid Stage Headliner', time: '10:15 PM' },
      'Festival Closer': { stage: 'Pyramid Legend Sunday Slot', time: '10:30 PM' },
    },
    promoter: 'Emily Eavis / Worthy Farm',
    theme: {
      bg: '#1b1115',
      accent: '#facc15',
      text: '#fefce8',
      muted: '#fda4af',
      border: '#e11d48',
      fontStyle: 'serif',
      pattern: 'royal',
    },
    description: '210,000 fans on Worthy Farm with prime-time BBC broadcast—widely considered music’s highest live honor.',
  },
  {
    id: 'rock-in-rio',
    name: 'Rock in Rio',
    tagline: 'Cidade do Rock · Rio de Janeiro',
    location: 'Rio de Janeiro, Brazil',
    countryCode: 'BR',
    countryFlag: '🇧🇷',
    month: 8,
    day: 19,
    datesLabel: (y) => `September 18–21, ${y}`,
    tier: 'Legendary',
    capacity: 100000,
    baseFee: 480000,
    minFameScore: 62,
    genres: ['Pop', 'Rock', 'Latin', 'Rap', 'Alternative'],
    stages: {
      'Tent Opener': { stage: 'Supernova Stage', time: '4:00 PM' },
      'Mid-Card': { stage: 'Sunset Stage', time: '6:45 PM' },
      'Sub-Headliner': { stage: 'Palco Mundo', time: '9:00 PM' },
      'Headliner': { stage: 'Palco Mundo Headliner', time: '11:30 PM' },
      'Festival Closer': { stage: 'Cidade do Rock Fireworks Closer', time: '12:15 AM' },
    },
    promoter: 'Rock World Brasil',
    theme: {
      bg: '#0c1424',
      accent: '#38bdf8',
      text: '#ffffff',
      muted: '#93c5fd',
      border: '#f43f5e',
      fontStyle: 'condensed',
      pattern: 'sunset',
    },
    description: '100,000 voices singing every lyric at Cidade do Rock—unrivaled South American & global streaming lift.',
  },
];

// =========================================================================
// FAME CALCULATION & LINEUP BILLING ENGINE
// =========================================================================

export interface FestivalStandingEvaluation {
  fameScore: number; // 0 to 100
  eligible: boolean;
  billingTier: FestivalBillingTier;
  stageName: string;
  setTime: string;
  fee: number;
  maxSongs: number;
  regionalPopularity: number;
  reason: string;
  nextTierTip: string;
}

export const computeArtistFestivalFameScore = (artist: ArtistProfile, festival: RealFestivalDefinition): { fameScore: number; regionalPop: number } => {
  const followers = artist.stats?.followers || 0;
  const monthlyListeners = artist.stats?.monthlyListeners || 0;
  const prestige = artist.stats?.prestige || 10;
  const regionalPop = artist.countryPopularity?.[festival.countryCode]?.popularity ?? 25;

  // Logarithmic scale so progression feels authentic from 1K -> 100K -> 1M -> 15M -> 80M+
  const followerPoints = followers > 0 ? Math.min(48, Math.max(0, (Math.log10(followers + 100) - 2) * 8.0)) : 0;
  const listenerPoints = monthlyListeners > 0 ? Math.min(28, Math.max(0, (Math.log10(monthlyListeners + 100) - 2) * 4.7)) : 0;
  const prestigePoints = Math.min(16, (prestige / 100) * 16);
  const regionPoints = Math.min(10, (regionalPop / 100) * 10);

  // Subtle genre synergy (+4 points if artist genre matches festival specialty)
  const artistGenre = String(artist.mainGenre || '').toLowerCase();
  const genreMatch = festival.genres.some(g => artistGenre.includes(g.toLowerCase()) || g.toLowerCase().includes(artistGenre));
  const genreBonus = genreMatch ? 4 : 0;

  const rawScore = followerPoints + listenerPoints + prestigePoints + regionPoints + genreBonus;
  return {
    fameScore: Math.round(Math.min(100, Math.max(1, rawScore))),
    regionalPop,
  };
};

export const evaluateArtistForFestival = (
  artist: ArtistProfile,
  festival: RealFestivalDefinition
): FestivalStandingEvaluation => {
  const { fameScore, regionalPop } = computeArtistFestivalFameScore(artist, festival);
  const releasedSongsCount = (artist.songs || []).filter(s => s.status === 'Released').length;

  const tierOffsets: Record<RealFestivalDefinition['tier'], number> = {
    Indie: 0,
    'Mid-Tier': 16,
    Major: 30,
    Legendary: 40,
  };
  const offset = tierOffsets[festival.tier];
  const relative = fameScore - offset;

  const eligible = releasedSongsCount >= 1 && fameScore >= festival.minFameScore;

  let billingTier: FestivalBillingTier = 'Tent Opener';
  let maxSongs = 4;
  let feeMultiplier = 0.7;
  let nextTierTip = 'Grow your followers & prestige to move up to Mid-Card.';

  if (relative >= 52 && (artist.stats?.prestige || 0) >= 68) {
    billingTier = 'Festival Closer';
    maxSongs = 14;
    feeMultiplier = 4.2;
    nextTierTip = 'Top possible billing — Festival Closer legend slot.';
  } else if (relative >= 42) {
    billingTier = 'Headliner';
    maxSongs = 12;
    feeMultiplier = 3.0;
    nextTierTip = 'Reach 68+ Prestige & peak global fame to earn the Sunday Festival Closer slot.';
  } else if (relative >= 28) {
    billingTier = 'Sub-Headliner';
    maxSongs = 8;
    feeMultiplier = 1.85;
    nextTierTip = 'Grow monthly listeners & regional popularity to unlock Main Stage Headliner.';
  } else if (relative >= 14) {
    billingTier = 'Mid-Card';
    maxSongs = 6;
    feeMultiplier = 1.15;
    nextTierTip = 'Climb charts and build regional demand for Sub-Headliner billing.';
  } else {
    billingTier = 'Tent Opener';
    maxSongs = 4;
    feeMultiplier = 0.65;
    nextTierTip = 'Release hits & build fanbase to upgrade from Tent Opener to Mid-Card.';
  }

  const slotInfo = festival.stages[billingTier];
  const followerBonus = Math.floor(Math.min(2500000, (artist.stats?.followers || 0) * 0.015));
  const computedFee = Math.round((festival.baseFee * feeMultiplier + followerBonus * (festival.tier === 'Indie' ? 0.15 : festival.tier === 'Mid-Tier' ? 0.35 : 0.75)) / 500) * 500;

  let reason = `Your fame index (${fameScore}/100) and ${regionalPop}% ${festival.countryCode} popularity qualify you for a ${billingTier} slot on the ${slotInfo.stage}.`;
  if (releasedSongsCount === 0) {
    reason = 'Release at least 1 song before festival promoters can book your set.';
  } else if (!eligible) {
    reason = `Promoters currently require a ${festival.minFameScore}+ fame index (yours: ${fameScore}) for ${festival.name}.`;
  }

  return {
    fameScore,
    eligible,
    billingTier,
    stageName: slotInfo.stage,
    setTime: slotInfo.time,
    fee: Math.max(2500, computedFee),
    maxSongs,
    regionalPopularity: regionalPop,
    reason,
    nextTierTip,
  };
};

// =========================================================================
// POSTER GENERATOR (REAL IN-GAME AI ARTISTS + PLAYER IN EXACT BILLING SLOT)
// =========================================================================

const pickFestivalPoolArtists = (festival: RealFestivalDefinition, excludeName: string): {
  aList: string[];
  bList: string[];
  cList: string[];
} => {
  const lowerExclude = excludeName.trim().toLowerCase();
  const festGenres = festival.genres.map(g => g.toLowerCase());

  const scoredCollab = COLLAB_REAL_ARTISTS
    .filter(a => !isSameArtistName(a.name, excludeName))
    .map(a => {
      const g = a.genre.toLowerCase();
      const matches = festGenres.some(fg => g.includes(fg) || fg.includes(g));
      return {
        name: a.name,
        score: a.popularity + (matches ? 12 : 0),
      };
    })
    .sort((a, b) => b.score - a.score);

  // Add slight deterministic variety per festival ID
  const seedShift = festival.id.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0) % 7;

  const topPool = scoredCollab.slice(0, 26).map(x => x.name);
  const rotatedTop = [...topPool.slice(seedShift), ...topPool.slice(0, seedShift)];

  const midPool = scoredCollab.slice(20, 50).map(x => x.name);
  const realPool = REAL_ARTISTS
    .map(ra => ra.name)
    .filter(n => !isSameArtistName(n, excludeName));

  return {
    aList: rotatedTop,
    bList: [...midPool, ...realPool.slice(0, 12)],
    cList: realPool.slice(seedShift, seedShift + 18),
  };
};

export const buildFestivalPosterData = (
  artist: ArtistProfile,
  festival: RealFestivalDefinition,
  billingTier: FestivalBillingTier,
  stageName: string,
  setTime: string,
  editionYear: number
): FestivalPosterData => {
  const pool = pickFestivalPoolArtists(festival, artist.name);
  const used = new Set<string>([artist.name.toLowerCase()]);

  const takeUnique = (source: string[], count: number): string[] => {
    const picked: string[] = [];
    for (const name of source) {
      if (picked.length >= count) break;
      const key = name.toLowerCase();
      if (!used.has(key)) {
        used.add(key);
        picked.push(name);
      }
    }
    return picked;
  };

  let headliners: string[] = [];
  let subHeadliners: string[] = [];
  let midCard: string[] = [];
  let undercard: string[] = [];

  if (billingTier === 'Festival Closer' || billingTier === 'Headliner') {
    const coHeadliners = festival.tier === 'Indie' ? takeUnique(pool.bList, 2) : takeUnique(pool.aList, 2);
    headliners = billingTier === 'Festival Closer' ? [artist.name, ...coHeadliners] : [coHeadliners[0], artist.name, coHeadliners[1]].filter(Boolean);
    subHeadliners = takeUnique([...pool.aList, ...pool.bList], 5);
    midCard = takeUnique([...pool.bList, ...pool.cList], 7);
    undercard = takeUnique(pool.cList, 9);
  } else if (billingTier === 'Sub-Headliner') {
    headliners = festival.tier === 'Indie' ? takeUnique(pool.bList, 3) : takeUnique(pool.aList, 3);
    const otherSubs = takeUnique([...pool.aList, ...pool.bList], 4);
    subHeadliners = [artist.name, ...otherSubs];
    midCard = takeUnique([...pool.bList, ...pool.cList], 7);
    undercard = takeUnique(pool.cList, 9);
  } else if (billingTier === 'Mid-Card') {
    headliners = festival.tier === 'Indie' ? takeUnique(pool.bList, 3) : takeUnique(pool.aList, 3);
    subHeadliners = takeUnique([...pool.aList, ...pool.bList], 5);
    const otherMid = takeUnique([...pool.bList, ...pool.cList], 6);
    midCard = [otherMid[0], artist.name, ...otherMid.slice(1)].filter(Boolean);
    undercard = takeUnique(pool.cList, 9);
  } else {
    // Tent Opener
    headliners = festival.tier === 'Indie' ? takeUnique(pool.bList, 3) : takeUnique(pool.aList, 3);
    subHeadliners = takeUnique([...pool.aList, ...pool.bList], 5);
    midCard = takeUnique([...pool.bList, ...pool.cList], 7);
    const otherUnder = takeUnique(pool.cList, 8);
    undercard = [artist.name, ...otherUnder];
  }

  return {
    festivalId: festival.id,
    festivalName: festival.name,
    editionYear,
    datesLabel: festival.datesLabel(editionYear),
    location: festival.location,
    countryCode: festival.countryCode,
    theme: festival.theme,
    playerName: artist.name,
    playerBilling: billingTier,
    stageName,
    setTime,
    headliners,
    subHeadliners,
    midCard,
    undercard,
  };
};

// =========================================================================
// EMAIL OFFER GENERATION & SEASONAL SCHEDULING
// =========================================================================

export const createFestivalOfferEmail = (
  artist: ArtistProfile,
  festival: RealFestivalDefinition,
  targetYear: number
): Email => {
  const evalResult = evaluateArtistForFestival(artist, festival);
  const posterData = buildFestivalPosterData(
    artist,
    festival,
    evalResult.billingTier,
    evalResult.stageName,
    evalResult.setTime,
    targetYear
  );

  const offerId = `fest-offer-${festival.id}-${targetYear}-${Date.now()}`;
  const offer: FestivalEmailOffer = {
    id: offerId,
    festivalId: festival.id,
    festivalName: festival.name,
    tagline: festival.tagline,
    location: festival.location,
    countryCode: festival.countryCode,
    countryFlag: festival.countryFlag,
    month: festival.month,
    day: festival.day,
    year: targetYear,
    datesLabel: festival.datesLabel(targetYear),
    tier: festival.tier,
    billingTier: evalResult.billingTier,
    stageName: evalResult.stageName,
    setTime: evalResult.setTime,
    fee: evalResult.fee,
    capacity: festival.capacity,
    maxSongs: evalResult.maxSongs,
    genres: festival.genres,
    posterData,
    status: 'pending',
  };

  const subjectPrefix =
    evalResult.billingTier === 'Festival Closer' || evalResult.billingTier === 'Headliner'
      ? 'HEADLINE OFFER'
      : evalResult.billingTier === 'Sub-Headliner'
      ? 'MAIN LINEUP INVITE'
      : 'OFFICIAL LINEUP INVITE';

  return {
    id: `email-${offerId}`,
    sender: `${festival.name} Talent Booking (${festival.promoter})`,
    senderAvatar: festival.countryFlag,
    subject: `${subjectPrefix}: ${festival.name} ${targetYear} — ${evalResult.billingTier}`,
    content: `Dear ${artist.name},\n\nOn behalf of ${festival.promoter}, we are excited to officially invite you to join the ${festival.name} ${targetYear} lineup in ${festival.location} (${festival.datesLabel(targetYear)}).\n\nBased on your current global profile (${(artist.stats?.followers || 0).toLocaleString()} followers) and regional standing in ${festival.countryCode}, our booking team has reserved the following official billing for you:\n\n• Lineup Billing: ${evalResult.billingTier}\n• Stage & Set Time: ${evalResult.stageName} (${evalResult.setTime})\n• Guaranteed Appearance Fee: $${evalResult.fee.toLocaleString()}\n• Setlist Allowance: Up to ${evalResult.maxSongs} songs\n• Festival Daily Capacity: ${festival.capacity.toLocaleString()} attendees\n\nPlease review the official lineup poster preview below, lock in your setlist and stage production, and respond so we can go public with the lineup announcement.`,
    dateStr: `${MONTHS[artist.currentMonth]} ${artist.currentDay}, ${artist.currentYear}`,
    isRead: false,
    type: 'festival_offer',
    festivalOffer: offer,
    timestamp: Date.now(),
  };
};

const daysBetweenCalendarDates = (
  fromDay: number,
  fromMonth: number,
  fromYear: number,
  toDay: number,
  toMonth: number,
  toYear: number
): number => {
  const fromTotal = fromYear * 365 + fromMonth * 30 + fromDay;
  const toTotal = toYear * 365 + toMonth * 30 + toDay;
  return toTotal - fromTotal;
};

export const getUpcomingQualifyingFestivals = (
  artist: ArtistProfile,
  day: number,
  month: number,
  year: number,
  maxWindowDays = 75
): Array<{ festival: RealFestivalDefinition; targetYear: number; daysAway: number; evaluation: FestivalStandingEvaluation }> => {
  const existingOfferedKeys = new Set<string>();
  (artist.emails || []).forEach(e => {
    if (e.type === 'festival_offer' && e.festivalOffer) {
      existingOfferedKeys.add(`${e.festivalOffer.festivalId}-${e.festivalOffer.year}`);
    }
  });
  (artist.bookedFestivals || []).forEach(b => {
    if (b.festivalId) existingOfferedKeys.add(`${b.festivalId}-${b.year}`);
  });

  const results: Array<{ festival: RealFestivalDefinition; targetYear: number; daysAway: number; evaluation: FestivalStandingEvaluation }> = [];

  for (const fest of REAL_FESTIVALS) {
    // Check this year and next year (for Dec -> Jan wrap)
    for (const candidateYear of [year, year + 1]) {
      const daysAway = daysBetweenCalendarDates(day, month, year, fest.day, fest.month, candidateYear);
      if (daysAway >= 5 && daysAway <= maxWindowDays) {
        const key = `${fest.id}-${candidateYear}`;
        if (existingOfferedKeys.has(key)) continue;
        const evaluation = evaluateArtistForFestival(artist, fest);
        if (evaluation.eligible) {
          results.push({ festival: fest, targetYear: candidateYear, daysAway, evaluation });
        }
      }
    }
  }

  return results.sort((a, b) => a.daysAway - b.daysAway);
};

export const maybeGenerateSeasonalFestivalEmail = (
  artist: ArtistProfile,
  nextDay: number,
  nextMonth: number,
  nextYear: number
): Email | null => {
  const pendingFestivalOffers = (artist.emails || []).filter(
    e => e.type === 'festival_offer' && e.festivalOffer?.status === 'pending'
  ).length;

  // Cap pending festival offers to avoid inbox flooding
  if (pendingFestivalOffers >= 3) return null;

  const candidates = getUpcomingQualifyingFestivals(artist, nextDay, nextMonth, nextYear, 58);
  if (candidates.length === 0) return null;

  // Higher chance when closer to the festival window or if player has no pending festival invites
  const urgentCandidate = candidates.find(c => c.daysAway <= 35);
  const chosen = urgentCandidate || candidates[0];
  const triggerChance = pendingFestivalOffers === 0 ? 0.55 : 0.28;

  if (Math.random() > triggerChance) return null;

  return createFestivalOfferEmail(artist, chosen.festival, chosen.targetYear);
};

// =========================================================================
// CHART DATA LINEUP ANNOUNCEMENT TWEET (POSTER + PLAYER PROFILE PIC)
// =========================================================================

export const generateChartDataFestivalTweet = (
  artist: ArtistProfile,
  offer: FestivalEmailOffer
): Tweet => {
  const billingPhrase =
    offer.billingTier === 'Festival Closer'
      ? `closing ${offer.festivalName} ${offer.year} as Festival Closer`
      : offer.billingTier === 'Headliner'
      ? `headlining ${offer.festivalName} ${offer.year}`
      : `performing on the ${offer.festivalName} ${offer.year} lineup (${offer.billingTier})`;

  return {
    id: `cd-fest-announce-${offer.festivalId}-${offer.year}-${Date.now()}`,
    authorHandle: 'chartdata',
    authorName: 'chart data',
    authorAvatar: CHART_DATA_AVATAR,
    content: `🚨 JUST IN: ${artist.name} is officially ${billingPhrase} in ${offer.location} (${offer.datesLabel}) on the ${offer.stageName}.`,
    timestamp: 'Just now',
    likes: Math.floor(38000 + Math.min(250000, (artist.stats?.followers || 50000) * 0.04) + Math.random() * 15000),
    retweets: Math.floor(8500 + Math.min(85000, (artist.stats?.followers || 50000) * 0.012) + Math.random() * 4000),
    replies: Math.floor(1400 + Math.random() * 2500),
    views: Math.floor(850000 + Math.min(12000000, (artist.stats?.followers || 50000) * 0.45)),
    isVerified: true,
    media: artist.profilePic || null,
    festivalPoster: offer.posterData,
    festivalArtistPic: artist.profilePic || artist.headerPic || null,
    isPlayerTweet: false,
  };
};

// =========================================================================
// FESTIVAL DAY PERFORMANCE SIMULATION & REWARDS
// =========================================================================

export const PRODUCTION_TIERS = {
  Minimal: {
    id: 'Minimal' as const,
    label: 'Festival Standard Rig',
    cost: 0,
    ratingBonus: 0,
    surgeBonus: 0,
    desc: 'Festival house sound, lighting cues, and standard backing track.',
  },
  'Live Band': {
    id: 'Live Band' as const,
    label: 'Touring Live Band',
    cost: 15000,
    ratingBonus: 7,
    surgeBonus: 12,
    desc: 'Full live band arrangements and acoustic dynamic shifts.',
  },
  'Visuals & Dancers': {
    id: 'Visuals & Dancers' as const,
    label: 'Custom LED Visuals & Dancers',
    cost: 75000,
    ratingBonus: 14,
    surgeBonus: 25,
    desc: 'Bespoke stage film, synchronized choreography, and outfit reveal.',
  },
  'Stadium Pyro & Drones': {
    id: 'Stadium Pyro & Drones' as const,
    label: 'Pyro, Laser Matrix & Drone Show',
    cost: 220000,
    ratingBonus: 20,
    surgeBonus: 42,
    desc: 'Headline-grade fireworks, drone formations, and viral livestream framing.',
  },
};

export const executeBookedFestivalDay = (
  artist: ArtistProfile,
  booked: BookedFestival,
  nextDay: number,
  nextMonth: number,
  nextYear: number
): {
  performance: FestivalPerformance;
  payout: number;
  followerGain: number;
  prestigeGain: number;
  countryCode: string;
  popularityDelta: number;
  boost: ActiveBoost;
  youtubeVideo: YouTubeVideo;
  recapTweet: Tweet;
} => {
  const festDef = REAL_FESTIVALS.find(f => f.id === booked.festivalId || f.name === booked.name) || REAL_FESTIVALS[0];
  const billing: FestivalBillingTier = booked.billingTier || 'Mid-Card';

  const billingAttendanceShare: Record<FestivalBillingTier, number> = {
    'Tent Opener': 0.28,
    'Mid-Card': 0.52,
    'Sub-Headliner': 0.78,
    'Headliner': 0.94,
    'Festival Closer': 1.0,
  };

  const prodKey = (booked.productionLevel || 'Minimal') as keyof typeof PRODUCTION_TIERS;
  const prodInfo = PRODUCTION_TIERS[prodKey] || PRODUCTION_TIERS.Minimal;

  const setlistSongs = (artist.songs || []).filter(s => booked.setlist.includes(s.id));
  const avgSongStreams = setlistSongs.length > 0
    ? setlistSongs.reduce((sum, s) => sum + (s.streams || 0), 0) / setlistSongs.length
    : 50000;

  const catalogPull = Math.min(18, Math.log10(avgSongStreams + 1000) * 2.2);
  const guestBonus = booked.surpriseGuest ? 8 : 0;
  const baseScore = 62 + prodInfo.ratingBonus + guestBonus + Math.min(12, catalogPull * 0.6) + Math.floor(Math.random() * 9);
  const rating = Math.min(100, Math.max(58, Math.round(baseScore)));

  const share = billingAttendanceShare[billing];
  const attendance = Math.floor(booked.capacity * share * (0.88 + Math.random() * 0.16));
  const merchRevenue = Math.floor(attendance * (rating >= 85 ? 2.4 : 1.4) * (billing === 'Headliner' || billing === 'Festival Closer' ? 1.35 : 0.85));

  const tierSurgeBase: Record<RealFestivalDefinition['tier'], number> = {
    Indie: 18,
    'Mid-Tier': 28,
    Major: 42,
    Legendary: 65,
  };
  const billingSurgeMult: Record<FestivalBillingTier, number> = {
    'Tent Opener': 0.65,
    'Mid-Card': 0.9,
    'Sub-Headliner': 1.2,
    'Headliner': 1.5,
    'Festival Closer': 1.75,
  };
  const streamBoostPct = Math.round(tierSurgeBase[festDef.tier] * billingSurgeMult[billing] + prodInfo.surgeBonus + (booked.surpriseGuest ? 15 : 0));

  const followerGain = Math.floor(attendance * (0.12 + (rating / 100) * 0.22) * (festDef.tier === 'Legendary' ? 2.1 : festDef.tier === 'Major' ? 1.5 : 1.0));
  const prestigeGain =
    (festDef.tier === 'Legendary' ? 8 : festDef.tier === 'Major' ? 5 : festDef.tier === 'Mid-Tier' ? 3 : 2) +
    (billing === 'Headliner' || billing === 'Festival Closer' ? 4 : billing === 'Sub-Headliner' ? 2 : 0);
  const popularityDelta =
    (festDef.tier === 'Legendary' ? 12 : festDef.tier === 'Major' ? 9 : festDef.tier === 'Mid-Tier' ? 6 : 4) +
    (billing === 'Headliner' || billing === 'Festival Closer' ? 4 : 0);

  const headlinerStatus: FestivalPerformance['headlinerStatus'] =
    billing === 'Festival Closer'
      ? 'Festival Closer'
      : billing === 'Headliner'
      ? 'Headliner'
      : billing === 'Sub-Headliner' || billing === 'Mid-Card'
      ? 'Supporting'
      : 'Opening';

  const guestNote = booked.surpriseGuest ? ` Highlight of the night: bringing out ${booked.surpriseGuest} as a surprise guest.` : '';
  const review =
    rating >= 90
      ? `Festival-defining triumph at ${booked.name}. ${artist.name} commanded ${attendance.toLocaleString()} fans on the ${booked.stageName || 'Main Stage'}.${guestNote}`
      : rating >= 78
      ? `Electric, crowd-pleasing set at ${booked.name} with massive singalongs across ${setlistSongs.length || booked.setlist.length} tracks.${guestNote}`
      : `Solid festival appearance at ${booked.name} introducing ${artist.name} to thousands of new listeners.${guestNote}`;

  const youtubeVideoTitle = `[LIVE] ${artist.name} - Full Set at ${booked.name} ${booked.year}`;
  const videoViews = Math.floor(attendance * (festDef.tier === 'Legendary' ? 14 : 6) + (artist.stats?.followers || 50000) * 0.25);

  const youtubeVideo: YouTubeVideo = {
    id: `yt-fest-${festDef.id}-${booked.year}-${Date.now()}`,
    title: youtubeVideoTitle,
    type: 'Live Performance',
    songId: setlistSongs[0]?.id || '',
    uploadDate: { day: nextDay, month: nextMonth, year: nextYear },
    views: videoViews,
    likes: Math.floor(videoViews * 0.085),
    dislikes: Math.floor(videoViews * 0.002),
    commentsCount: Math.floor(videoViews * 0.016),
    thumbnail: setlistSongs[0]?.coverArt || artist.headerPic || artist.profilePic || null,
  };

  const boost: ActiveBoost = {
    id: `boost-fest-${festDef.id}-${Date.now()}`,
    source: `${booked.name} ${booked.year} Post-Festival Surge (+${streamBoostPct}%)`,
    multiplier: 1 + streamBoostPct / 100,
    daysLeft: festDef.tier === 'Legendary' ? 14 : 10,
    type: 'Stream',
    targetCountry: festDef.location,
    country: festDef.countryCode,
  };

  const recapTweet: Tweet = {
    id: `popbase-fest-recap-${festDef.id}-${booked.year}-${Date.now()}`,
    authorHandle: 'PopBase',
    authorName: 'Pop Base',
    authorAvatar: POP_BASE_AVATAR,
    content: `🎪 ${artist.name} drew an estimated ${attendance.toLocaleString()} fans to ${booked.stageName || 'the stage'} at ${booked.name} ${booked.year} (${rating}/100 critic score).${booked.surpriseGuest ? ` Surprise guest ${booked.surpriseGuest} sent the crowd into a frenzy!` : ''} Streams are surging +${streamBoostPct}%!`,
    timestamp: 'Just now',
    likes: Math.floor(45000 + attendance * 0.4),
    retweets: Math.floor(9500 + attendance * 0.1),
    replies: Math.floor(2100 + attendance * 0.03),
    views: Math.floor(1100000 + attendance * 14),
    isVerified: true,
    media: artist.profilePic || setlistSongs[0]?.coverArt || null,
    isPlayerTweet: false,
  };

  const performance: FestivalPerformance = {
    id: `perf-${booked.id}`,
    festivalId: festDef.id,
    festivalName: booked.name,
    location: booked.location,
    countryCode: festDef.countryCode,
    year: booked.year,
    month: booked.month,
    day: booked.day,
    setlist: booked.setlist,
    attendance,
    revenue: booked.fee + merchRevenue,
    merchRevenue,
    prestigeGain,
    followerGain,
    streamBoostPct,
    rating,
    review,
    surpriseGuest: booked.surpriseGuest,
    productionLevel: booked.productionLevel,
    youtubeVideoTitle,
    posterData: booked.posterData,
    billingTier: billing,
    headlinerStatus,
  };

  return {
    performance,
    payout: booked.fee + merchRevenue,
    followerGain,
    prestigeGain,
    countryCode: festDef.countryCode,
    popularityDelta,
    boost,
    youtubeVideo,
    recapTweet,
  };
};
