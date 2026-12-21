import React, { useMemo, useState } from 'react';
import {
  ArtistProfile,
  AOTYUserReview,
  ReleaseType,
  Song,
} from '../types';
import {
  REAL_ARTISTS,
  MONTHS,
  getAlbumCoverArt,
  getSongCoverArt,
} from '../constants';
import { isSameArtistName } from '../src/utils/aiChartEngine';
import {
  ArrowLeft,
  Search,
  ThumbsUp,
  ThumbsDown,
  MessageSquare,
  Flame,
  Award,
  TrendingUp,
  Disc3,
  Check,
  X,
  Send,
  Filter,
  ChevronRight,
  Users,
  Sparkles,
} from 'lucide-react';

interface AOTYAppProps {
  artist: ArtistProfile;
  onUpdateArtist: (updated: ArtistProfile) => void;
  onBack: () => void;
}

type AOTYTab = 'my_music' | 'best_albums' | 'stan_wars' | 'new_releases';
type MyMusicFilter = 'all' | 'projects' | 'singles' | 'must_hear';
type MyMusicSort = 'critic' | 'user' | 'newest' | 'stan_war';
type ReviewFilter = 'all' | 'stan' | 'rival' | 'balanced';

interface PublicationReview {
  publication: string;
  monogram: string;
  accentBg: string;
  criticName: string;
  score: number; // 0-100
  quote: string;
  date: string;
}

interface AOTYAlbumEntry {
  key: string;
  title: string;
  artistName: string;
  artistPhoto?: string | null;
  coverArt: string | null;
  releaseType: ReleaseType | 'Single';
  genre: string;
  releaseYear: number;
  releaseMonth: number;
  releaseDay: number;
  dateLabel: string;
  sortDateVal: number;
  trackCount: number;
  tracks: Song[];
  isPlayer: boolean;
  criticScore: number;
  baseUserScore: number;
  baseRatingsCount: number;
  mustHear: boolean;
  cohesionRating: 'Cohesive & Lean' | 'Balanced' | 'Streaming Bloat' | 'Severe Bloat';
  lyricTierSummary: string;
  productionTierSummary: string;
  publicationReviews: PublicationReview[];
  seedUserReviews: AOTYUserReview[];
  stanWarHeat: number; // 0-100 intensity of stan war
  streamsTotal: number;
}

const deterministicHash = (seed: string): number => {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h >>> 0);
};

const formatNumber = (n: number): string => {
  if (!n || n < 0) return '0';
  if (n >= 1000000) return `${(n / 1000000).toFixed(1).replace(/\.0$/, '')}M`;
  if (n >= 1000) return `${(n / 1000).toFixed(1).replace(/\.0$/, '')}K`;
  return Math.floor(n).toLocaleString();
};

const getScorePalette = (score: number) => {
  if (score >= 80) {
    return {
      bg: 'bg-[#2D9F4B]',
      text: 'text-white',
      ring: 'ring-[#2D9F4B]/20',
      textColor: 'text-[#1F7A38]',
      label: 'Universal Acclaim',
    };
  }
  if (score >= 70) {
    return {
      bg: 'bg-[#66B933]',
      text: 'text-white',
      ring: 'ring-[#66B933]/20',
      textColor: 'text-[#4D8E24]',
      label: 'Generally Favorable',
    };
  }
  if (score >= 61) {
    return {
      bg: 'bg-[#D6B11B]',
      text: 'text-[#111317]',
      ring: 'ring-[#D6B11B]/25',
      textColor: 'text-[#9A7D0A]',
      label: 'Generally Favorable',
    };
  }
  if (score >= 40) {
    return {
      bg: 'bg-[#E58E1A]',
      text: 'text-white',
      ring: 'ring-[#E58E1A]/20',
      textColor: 'text-[#B56B09]',
      label: 'Mixed or Average',
    };
  }
  return {
    bg: 'bg-[#D93829]',
    text: 'text-white',
    ring: 'ring-[#D93829]/20',
    textColor: 'text-[#B42518]',
    label: 'Overwhelming Dislike',
  };
};

const PUBLICATIONS: {
  name: string;
  monogram: string;
  accentBg: string;
  critics: string[];
  bias: number;
}[] = [
  { name: 'Pitchfork', monogram: 'P4K', accentBg: 'bg-[#181B1F]', critics: ['Jill Mapes', 'Alphonse Pierre', 'Shaad D’Souza'], bias: 0 },
  { name: 'Rolling Stone', monogram: 'RS', accentBg: 'bg-[#D41F26]', critics: ['Rob Sheffield', 'Brittany Spanos', 'Mosi Reeves'], bias: 4 },
  { name: 'NME', monogram: 'NME', accentBg: 'bg-[#E11D48]', critics: ['Rhian Daly', 'Nick Levine', 'Kyann-Sian Williams'], bias: 3 },
  { name: 'The Guardian', monogram: 'GRD', accentBg: 'bg-[#052962]', critics: ['Alexis Petridis', 'Laura Snapes', 'Shaad D’Souza'], bias: -1 },
  { name: 'Stereogum', monogram: 'STG', accentBg: 'bg-[#27272A]', critics: ['Tom Breihan', 'Chris DeVille', 'Rachel Brodsky'], bias: 1 },
  { name: 'Consequence', monogram: 'CSQ', accentBg: 'bg-[#0F172A]', critics: ['Paolo Ragusa', 'Mary Siroky', 'Eddie Fu'], bias: 2 },
  { name: 'The Line of Best Fit', monogram: 'LOBF', accentBg: 'bg-[#374151]', critics: ['Callum Foulds', 'Sam Franzini', 'David Cobbald'], bias: 1 },
  { name: 'Slant Magazine', monogram: 'SLT', accentBg: 'bg-[#451A03]', critics: ['Sal Cinquemani', 'Charles Lyons-Burt', 'Paul Attard'], bias: -4 },
  { name: 'Clash Music', monogram: 'CLH', accentBg: 'bg-[#1F2937]', critics: ['Robin Murray', 'Shahzaib Hussain', 'Sahar Ghadirian'], bias: 2 },
  { name: 'PopMatters', monogram: 'PM', accentBg: 'bg-[#1E3A8A]', critics: ['Nick Malone', 'Steve Horowitz', 'Peter Piatkowski'], bias: 0 },
];

const NPC_CURATED_ALBUMS: {
  artistName: string;
  title: string;
  genre: string;
  criticScore: number;
  userScore: number;
  yearOffset: number; // 0 = current year, -1 = prev year, etc.
  month: number;
  day: number;
  trackCount: number;
  cohesion: AOTYAlbumEntry['cohesionRating'];
  blurb: string;
}[] = [
  { artistName: 'Kendrick Lamar', title: 'GNX', genre: 'Hip-Hop', criticScore: 89, userScore: 90, yearOffset: 0, month: 10, day: 22, trackCount: 12, cohesion: 'Cohesive & Lean', blurb: 'West Coast G-funk precision distilled into 12 relentless, tightly edited statements.' },
  { artistName: 'Charli XCX', title: 'brat', genre: 'Pop', criticScore: 95, userScore: 89, yearOffset: 0, month: 5, day: 7, trackCount: 15, cohesion: 'Cohesive & Lean', blurb: 'Volatile club-pop catharsis that turned hyper-specific vulnerability into a cultural reset.' },
  { artistName: 'Billie Eilish', title: 'HIT ME HARD AND SOFT', genre: 'Alternative', criticScore: 89, userScore: 88, yearOffset: 0, month: 4, day: 17, trackCount: 10, cohesion: 'Cohesive & Lean', blurb: 'Ten sweeping, zero-filler tracks that swell from whispered acoustic confessions to orchestral crescendos.' },
  { artistName: 'Chappell Roan', title: 'The Rise and Fall of a Midwest Princess', genre: 'Pop', criticScore: 85, userScore: 87, yearOffset: 0, month: 8, day: 22, trackCount: 14, cohesion: 'Cohesive & Lean', blurb: 'Technicolor synth-pop theatrics brimming with arena-sized camp and genuine heartbreak.' },
  { artistName: 'Sabrina Carpenter', title: "Short n' Sweet", genre: 'Pop', criticScore: 82, userScore: 78, yearOffset: 0, month: 7, day: 23, trackCount: 12, cohesion: 'Cohesive & Lean', blurb: 'Sharp-tongued country-funk pop confection delivered with effortless star timing.' },
  { artistName: 'Ariana Grande', title: 'eternal sunshine', genre: 'R&B', criticScore: 84, userScore: 83, yearOffset: 0, month: 2, day: 8, trackCount: 13, cohesion: 'Cohesive & Lean', blurb: 'Sleek Max Martin R&B-pop focused on resilience, clarity, and vocal restraint.' },
  { artistName: 'Taylor Swift', title: 'The Tortured Poets Department', genre: 'Pop', criticScore: 76, userScore: 67, yearOffset: 0, month: 3, day: 19, trackCount: 16, cohesion: 'Balanced', blurb: 'Dense diaristic synth-pop that sparked fierce debate between diehard lyricists and editors.' },
  { artistName: 'SZA', title: 'SOS', genre: 'R&B', criticScore: 90, userScore: 89, yearOffset: -1, month: 11, day: 9, trackCount: 23, cohesion: 'Balanced', blurb: 'Sprawling, fearless R&B diary jumping seamlessly from grunge guitars to velvet soul.' },
  { artistName: 'The Weeknd', title: 'Hurry Up Tomorrow', genre: 'R&B', criticScore: 83, userScore: 86, yearOffset: 0, month: 0, day: 31, trackCount: 18, cohesion: 'Balanced', blurb: 'An operatic synth-noir curtain call balancing stadium grandeur with haunting introspection.' },
  { artistName: 'Olivia Rodrigo', title: 'GUTS', genre: 'Rock', criticScore: 91, userScore: 85, yearOffset: -1, month: 8, day: 8, trackCount: 12, cohesion: 'Cohesive & Lean', blurb: 'Razor-sharp pop-punk riffs and razor-wit anxiety bottled into 39 immaculate minutes.' },
  { artistName: 'Doechii', title: 'Alligator Bites Never Heal', genre: 'Hip-Hop', criticScore: 86, userScore: 87, yearOffset: 0, month: 7, day: 30, trackCount: 19, cohesion: 'Balanced', blurb: 'Shapesifting breath control and raw jazz-rap energy that commanded unanimous acclaim.' },
  { artistName: 'Future & Metro Boomin', title: "WE DON'T TRUST YOU", genre: 'Hip-Hop', criticScore: 71, userScore: 79, yearOffset: 0, month: 2, day: 22, trackCount: 17, cohesion: 'Balanced', blurb: 'Widescreen Atlanta trap menace remembered as much for its seismic guest verses as its beats.' },
  { artistName: 'Doja Cat', title: 'Scarlet', genre: 'Hip-Hop', criticScore: 72, userScore: 74, yearOffset: -1, month: 8, day: 22, trackCount: 17, cohesion: 'Balanced', blurb: 'A combative 90s boom-bap pivot stripping away glossy pop expectations.' },
  { artistName: 'pinkpantheress', title: 'Heaven knows', genre: 'Electronic', criticScore: 80, userScore: 81, yearOffset: -1, month: 10, day: 10, trackCount: 13, cohesion: 'Cohesive & Lean', blurb: 'Featherlight UK garage breakbeats laced with bittersweet bedroom-pop hooks.' },
  { artistName: 'Tyla', title: 'TYLA', genre: 'Afrobeats', criticScore: 82, userScore: 80, yearOffset: 0, month: 2, day: 22, trackCount: 14, cohesion: 'Cohesive & Lean', blurb: 'Sun-drenched popiano rhythms crafted with sleek international polish.' },
  { artistName: 'Dua Lipa', title: 'Radical Optimism', genre: 'Pop', criticScore: 73, userScore: 68, yearOffset: 0, month: 4, day: 3, trackCount: 11, cohesion: 'Cohesive & Lean', blurb: 'Breezy neo-psychedelic disco cuts made for warm-weather radio rotation.' },
  { artistName: 'Megan Thee Stallion', title: 'MEGAN', genre: 'Hip-Hop', criticScore: 75, userScore: 73, yearOffset: 0, month: 5, day: 28, trackCount: 18, cohesion: 'Balanced', blurb: 'High-voltage Southern rap ferocity paired with sharp self-aware storytelling.' },
  { artistName: 'GloRilla', title: 'GLORIOUS', genre: 'Hip-Hop', criticScore: 79, userScore: 81, yearOffset: 0, month: 9, day: 11, trackCount: 15, cohesion: 'Cohesive & Lean', blurb: 'Unapologetic Memphis crunk brass and booming cadence built for maximum impact.' },
  { artistName: 'Kali Uchis', title: 'ORQUÍDEAS', genre: 'Latin', criticScore: 88, userScore: 86, yearOffset: 0, month: 0, day: 12, trackCount: 14, cohesion: 'Cohesive & Lean', blurb: 'Lush bolero, reggaeton, and dreamy synth-soul blooming in vibrant bilingual harmony.' },
  { artistName: 'Hozier', title: 'Unreal Unearth', genre: 'Indie', criticScore: 77, userScore: 83, yearOffset: -1, month: 7, day: 18, trackCount: 16, cohesion: 'Balanced', blurb: 'Mythological folk-rock majesty anchored by booming baritone confessionals.' },
  { artistName: 'Post Malone', title: 'F-1 Trillion', genre: 'Country', criticScore: 71, userScore: 72, yearOffset: 0, month: 7, day: 16, trackCount: 18, cohesion: 'Balanced', blurb: 'An affectionate Nashville crossover packed with honky-tonk duets and slick choruses.' },
  { artistName: 'Noah Kahan', title: 'Stick Season', genre: 'Indie', criticScore: 78, userScore: 82, yearOffset: -2, month: 9, day: 14, trackCount: 14, cohesion: 'Cohesive & Lean', blurb: 'Wry New England folk anthems that turned small-town isolation into a generational singalong.' },
  { artistName: 'Drake', title: 'For All The Dogs', genre: 'Hip-Hop', criticScore: 53, userScore: 46, yearOffset: -1, month: 9, day: 6, trackCount: 23, cohesion: 'Streaming Bloat', blurb: 'Bloated late-night marathon where genuine flashes of melody fight endless tracklist fatigue.' },
  { artistName: 'Ice Spice', title: 'Y2K!', genre: 'Hip-Hop', criticScore: 54, userScore: 41, yearOffset: 0, month: 6, day: 26, trackCount: 10, cohesion: 'Cohesive & Lean', blurb: 'Crisp drill bounce stretched thin across a rapid-fire 23-minute debut.' },
  { artistName: 'ROSÉ & Bruno Mars', title: 'rosie', genre: 'Pop', criticScore: 74, userScore: 80, yearOffset: 0, month: 11, day: 6, trackCount: 12, cohesion: 'Cohesive & Lean', blurb: 'Heart-on-sleeve pop-rock confessionals balanced by infectious global earworms.' },
  { artistName: 'Kehlani', title: 'CRASH', genre: 'R&B', criticScore: 75, userScore: 76, yearOffset: 0, month: 5, day: 21, trackCount: 13, cohesion: 'Cohesive & Lean', blurb: 'High-tempo alternative R&B fueled by reckless energy and sleek vocal layering.' },
  { artistName: 'Conan Gray', title: 'Found Heaven', genre: 'Pop', criticScore: 76, userScore: 79, yearOffset: 0, month: 3, day: 5, trackCount: 13, cohesion: 'Cohesive & Lean', blurb: '80s synth-drama drenched in neon gated reverb and theatrical longing.' },
  { artistName: 'Madison Beer', title: 'Silence Between Songs', genre: 'Pop', criticScore: 74, userScore: 80, yearOffset: -1, month: 8, day: 15, trackCount: 14, cohesion: 'Cohesive & Lean', blurb: 'Dreamy 60s-kissed chamber pop showcasing confident artistic maturity.' },
  { artistName: 'Linkin Park', title: 'From Zero', genre: 'Rock', criticScore: 73, userScore: 76, yearOffset: 0, month: 10, day: 15, trackCount: 11, cohesion: 'Cohesive & Lean', blurb: 'Punchy nu-metal resurgence balancing roaring arena catharsis with crisp modern gloss.' },
  { artistName: 'Twenty One Pilots', title: 'Clancy', genre: 'Alternative', criticScore: 77, userScore: 85, yearOffset: 0, month: 4, day: 24, trackCount: 13, cohesion: 'Cohesive & Lean', blurb: 'High-stakes lore finale propelled by muscular basslines and relentless tempo shifts.' },
  { artistName: 'Benson Boone', title: 'Fireworks & Rollerblades', genre: 'Pop', criticScore: 62, userScore: 66, yearOffset: 0, month: 3, day: 5, trackCount: 15, cohesion: 'Balanced', blurb: 'Skyscraping vocal acrobatics built for power-ballad radio appeal.' },
  { artistName: 'Miley Cyrus', title: 'Endless Summer Vacation', genre: 'Pop', criticScore: 79, userScore: 75, yearOffset: -1, month: 2, day: 10, trackCount: 13, cohesion: 'Cohesive & Lean', blurb: 'Sun-bleached Los Angeles disco-pop anchored by unmistakable grit.' },
  { artistName: 'Taylor Swift', title: 'Midnights', genre: 'Pop', criticScore: 85, userScore: 79, yearOffset: -2, month: 9, day: 21, trackCount: 13, cohesion: 'Cohesive & Lean', blurb: 'Moody nocturnal synth-pop vignettes examining fame, insomnia, and revenge.' },
  { artistName: 'Beyoncé', title: 'COWBOY CARTER', genre: 'Country', criticScore: 91, userScore: 86, yearOffset: 0, month: 2, day: 29, trackCount: 27, cohesion: 'Balanced', blurb: 'Monumental genre reclamation weaving outlaw country, opera, and Southern soul.' },
  { artistName: 'Tyler, The Creator', title: 'CHROMAKOPIA', genre: 'Hip-Hop', criticScore: 87, userScore: 91, yearOffset: 0, month: 9, day: 28, trackCount: 14, cohesion: 'Cohesive & Lean', blurb: 'Brass-heavy confessionals confronting legacy, paranoia, and adulthood head-on.' },
  { artistName: 'Magdalena Bay', title: 'Imaginal Disk', genre: 'Electronic', criticScore: 90, userScore: 92, yearOffset: 0, month: 7, day: 23, trackCount: 15, cohesion: 'Cohesive & Lean', blurb: 'Kaleidoscopic synth-prog wonderland revered instantly as an indie cult masterpiece.' },
  { artistName: 'Vampire Weekend', title: 'Only God Was Above Us', genre: 'Indie', criticScore: 88, userScore: 86, yearOffset: 0, month: 3, day: 5, trackCount: 10, cohesion: 'Cohesive & Lean', blurb: 'Dissonant baroque-rock mastery turning turn-of-the-century dread into dazzling melody.' },
  { artistName: 'Fontaines D.C.', title: 'Romance', genre: 'Rock', criticScore: 89, userScore: 85, yearOffset: 0, month: 7, day: 23, trackCount: 11, cohesion: 'Cohesive & Lean', blurb: 'Widescreen post-punk euphoria laced with gritty cinema and towering hooks.' },
  { artistName: 'Clairo', title: 'Charm', genre: 'Indie', criticScore: 83, userScore: 84, yearOffset: 0, month: 6, day: 12, trackCount: 11, cohesion: 'Cohesive & Lean', blurb: 'Warm 70s analog soul glowing with flute flourishes and understated intimacy.' },
  { artistName: 'Ariana Grande', title: 'thank u, next', genre: 'Pop', criticScore: 86, userScore: 84, yearOffset: -2, month: 1, day: 8, trackCount: 12, cohesion: 'Cohesive & Lean', blurb: 'Instant pop canon sculpted out of grief, self-preservation, and trap-pop precision.' },
  { artistName: 'Kendrick Lamar', title: 'Mr. Morale & The Big Steppers', genre: 'Hip-Hop', criticScore: 85, userScore: 84, yearOffset: -2, month: 4, day: 13, trackCount: 18, cohesion: 'Balanced', blurb: 'Unflinching double-album therapy session tearing down the pedestal of stardom.' },
  { artistName: 'Lana Del Rey', title: 'Did you know that there’s a tunnel under Ocean Blvd', genre: 'Alternative', criticScore: 83, userScore: 85, yearOffset: -1, month: 2, day: 24, trackCount: 16, cohesion: 'Balanced', blurb: 'Sprawling baroque Americana drifting through memory, family, and gospel choirs.' },
  { artistName: 'Troye Sivan', title: 'Something To Give Each Other', genre: 'Pop', criticScore: 84, userScore: 82, yearOffset: -1, month: 9, day: 13, trackCount: 10, cohesion: 'Cohesive & Lean', blurb: 'Sweaty, ecstatic queer dance-pop overflowing with tactile warmth.' },
  { artistName: 'boygenius', title: 'the record', genre: 'Indie', criticScore: 90, userScore: 83, yearOffset: -1, month: 2, day: 31, trackCount: 12, cohesion: 'Cohesive & Lean', blurb: 'Three powerhouse songwriters harmonizing into a singular indie-rock lightning rod.' },
  { artistName: 'Travis Scott', title: 'UTOPIA', genre: 'Hip-Hop', criticScore: 67, userScore: 78, yearOffset: -1, month: 6, day: 28, trackCount: 19, cohesion: 'Balanced', blurb: 'Cavernous stadium psychedelia driven by thunderous bass architecture.' },
  { artistName: 'Drake & 21 Savage', title: 'Her Loss', genre: 'Hip-Hop', criticScore: 62, userScore: 69, yearOffset: -2, month: 10, day: 4, trackCount: 16, cohesion: 'Balanced', blurb: 'Sharp beat switches and ruthless flexes occasionally bogged down by petty jabs.' },
  { artistName: 'Caroline Polachek', title: 'Desire, I Want To Turn Into You', genre: 'Alternative', criticScore: 94, userScore: 89, yearOffset: -1, month: 1, day: 14, trackCount: 12, cohesion: 'Cohesive & Lean', blurb: 'Acrobatic art-pop euphoria stretching the human voice into pure mythology.' },
  { artistName: 'Chris Brown', title: '11:11', genre: 'R&B', criticScore: 59, userScore: 64, yearOffset: -1, month: 10, day: 10, trackCount: 22, cohesion: 'Streaming Bloat', blurb: 'Polished late-night R&B grooves diluted across an oversized double-disc runtime.' },
  { artistName: 'Bebe Rexha', title: 'Bebe', genre: 'Pop', criticScore: 68, userScore: 71, yearOffset: -1, month: 3, day: 28, trackCount: 12, cohesion: 'Cohesive & Lean', blurb: '70s disco shimmer blended effortlessly with glossy club-ready pop hooks.' },
  { artistName: 'Zara Larsson', title: 'Venus', genre: 'Pop', criticScore: 69, userScore: 72, yearOffset: 0, month: 1, day: 9, trackCount: 12, cohesion: 'Cohesive & Lean', blurb: 'Nordic electropop escapism delivering bright choruses built for late-night dancefloors.' },
];

const STAN_HANDLES = [
  'vinyl_nerd_99',
  'popcrave_insider',
  'aoty_purist',
  'chartdata_archivist',
  'stan_hq_official',
  'melody_tracker',
  'pitchfork_dropout',
  'deluxe_hater',
  'tour_floor_tix',
  'bside_worshipper',
  'burn_account_04',
  'hi_res_lossless',
];

const RIVAL_HANDLES = [
  'chart_fraud_exposed',
  'real_music_only',
  'stream_farm_watch',
  'aoty_gatekeeper',
  'skip_button_club',
  'ratio_department',
];

const buildPublicationReviews = (
  key: string,
  title: string,
  artistName: string,
  baseCriticScore: number, // 0-100 (already synced for Pitchfork when player)
  pitchforkExactScore10: number,
  cohesion: AOTYAlbumEntry['cohesionRating'],
  lyricTier: string,
  prodTier: string,
  trackCount: number,
  dateLabel: string,
  isSingle: boolean,
  customBlurb?: string
): PublicationReview[] => {
  const count = isSingle ? 5 : 8;
  return PUBLICATIONS.slice(0, count).map((pub, idx) => {
    const h = deterministicHash(`${key}-${pub.name}`);
    const criticName = pub.critics[h % pub.critics.length];
    const variance = ((h % 13) - 6); // -6 to +6
    const score =
      idx === 0
        ? Math.round(pitchforkExactScore10 * 10)
        : Math.max(15, Math.min(99, baseCriticScore + pub.bias + variance));

    let quote = customBlurb || '';
    if (!quote || idx > 0) {
      if (cohesion === 'Severe Bloat' && idx % 2 === 1) {
        quote = `${title} stretches ${trackCount} tracks past its natural breaking point—trim the filler and a sharp ${artistName} record emerges.`;
      } else if (cohesion === 'Streaming Bloat' && idx % 2 === 0) {
        quote = `Ambitious highs are undercut by streaming-era padding; ${artistName} shines brightest when the sequencing tightens up.`;
      } else if (score >= 86) {
        quote = `${artistName} delivers a career-defining statement on ${title}, pairing ${lyricTier.toLowerCase()} writing with ${prodTier.toLowerCase()} craft.`;
      } else if (score >= 76) {
        quote = `Assured and replayable from front to back—${title} cements ${artistName}'s sharpest sonic instincts yet.`;
      } else if (score >= 62) {
        quote = `A stylish, radio-capable chapter for ${artistName} with standout highs, even when playing inside familiar territory.`;
      } else {
        quote = `${title} reaches for big moments, but uneven pacing and safe arrangements keep ${artistName} from fully breaking through.`;
      }
    }

    return {
      publication: pub.name,
      monogram: pub.monogram,
      accentBg: pub.accentBg,
      criticName,
      score,
      quote,
      date: dateLabel,
    };
  });
};

const buildSeedUserReviews = (
  key: string,
  title: string,
  artistName: string,
  criticScore: number,
  baseUserScore: number,
  cohesion: AOTYAlbumEntry['cohesionRating'],
  isPlayer: boolean,
  playerFans: number
): AOTYUserReview[] => {
  const h = deterministicHash(`users-${key}`);
  const hypeHigh = playerFans >= 500000 || criticScore >= 78;

  const stanReviews: AOTYUserReview[] = [
    {
      id: `seed-stan-1-${key}`,
      albumKey: key,
      authorHandle: STAN_HANDLES[h % STAN_HANDLES.length],
      faction: 'Stan',
      score: Math.min(100, Math.max(92, baseUserScore + 10)),
      text: isPlayer
        ? `100/100 no skips!! ${artistName} really shut every hater up with "${title}". Rival stans dropping 0s are just mad their fave couldn't clear this tracklist.`
        : `Instant classic. "${title}" completely owns this year's rotation—zero skips from start to finish.`,
      upvotes: 184 + (h % 420),
      downvotes: 31 + (h % 75),
      timestamp: '2h ago',
      replies: [
        {
          id: `rep-1-${key}`,
          author: RIVAL_HANDLES[h % RIVAL_HANDLES.length],
          text: 'mass-rating 100 within 4 minutes of release is crazy work 💀',
          timestamp: '1h ago',
        },
      ],
    },
    {
      id: `seed-stan-2-${key}`,
      albumKey: key,
      authorHandle: STAN_HANDLES[(h + 3) % STAN_HANDLES.length],
      faction: 'Stan',
      score: Math.min(100, Math.max(90, baseUserScore + 8)),
      text: `${artistName}'s best vocal & production run yet. Wait till the vinyls ship and the year-end lists drop.`,
      upvotes: 92 + (h % 210),
      downvotes: 14 + (h % 35),
      timestamp: '5h ago',
    },
  ];

  const rivalReviews: AOTYUserReview[] = [
    {
      id: `seed-rival-1-${key}`,
      albumKey: key,
      authorHandle: RIVAL_HANDLES[(h + 1) % RIVAL_HANDLES.length],
      faction: 'Rival',
      score: hypeHigh ? (h % 18) : Math.max(10, baseUserScore - 42),
      text:
        cohesion === 'Streaming Bloat' || cohesion === 'Severe Bloat'
          ? `Only here to inflate streaming numbers with a bloated tracklist. Nobody is genuinely replaying all of "${title}".`
          : `Stans are literally spamming 100s to force a Must-Hear tag. Overhyped mid with zero replay value.`,
      upvotes: 48 + (h % 165),
      downvotes: 129 + (h % 340),
      timestamp: '3h ago',
      replies: [
        {
          id: `rep-2-${key}`,
          author: STAN_HANDLES[(h + 5) % STAN_HANDLES.length],
          text: `A 0/10?? Be serious, you didn't even listen past track 1`,
          timestamp: '2h ago',
        },
      ],
    },
    {
      id: `seed-rival-2-${key}`,
      albumKey: key,
      authorHandle: RIVAL_HANDLES[(h + 4) % RIVAL_HANDLES.length],
      faction: 'Rival',
      score: Math.max(5, Math.min(35, baseUserScore - 38)),
      text: `Critics are way too generous—${criticScore} for this? Completely forgettable hooks and safe beats.`,
      upvotes: 29 + (h % 95),
      downvotes: 84 + (h % 190),
      timestamp: '8h ago',
    },
  ];

  const balancedReviews: AOTYUserReview[] = [
    {
      id: `seed-bal-1-${key}`,
      albumKey: key,
      authorHandle: STAN_HANDLES[(h + 7) % STAN_HANDLES.length],
      faction: 'Critic Fan',
      score: Math.max(35, Math.min(95, Math.round((criticScore + baseUserScore) / 2))),
      text:
        cohesion === 'Cohesive & Lean'
          ? `Ignore the stan war in the comments—"${title}" is genuinely well-paced, crisp, and stands up nicely on headphones.`
          : `Good highlights across "${title}" even if a couple deep cuts drag slightly. Solid ${Math.round((criticScore + baseUserScore) / 2)}/100.`,
      upvotes: 112 + (h % 180),
      downvotes: 11 + (h % 25),
      timestamp: '1d ago',
    },
  ];

  return [...stanReviews, ...balancedReviews, ...rivalReviews];
};

const AOTYApp: React.FC<AOTYAppProps> = ({ artist, onUpdateArtist, onBack }) => {
  const [activeTab, setActiveTab] = useState<AOTYTab>('my_music');
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearch, setShowSearch] = useState(false);

  // My Music state
  const [myFilter, setMyFilter] = useState<MyMusicFilter>('all');
  const [mySort, setMySort] = useState<MyMusicSort>('newest');

  // Best Albums (Top 50) state
  const [selectedYear, setSelectedYear] = useState<number | 'all'>(artist.currentYear);
  const [chartMetric, setChartMetric] = useState<'critic' | 'user'>('critic');
  const [onlyMyMusicInChart, setOnlyMyMusicInChart] = useState(false);

  // Detail modal / view state
  const [selectedAlbumKey, setSelectedAlbumKey] = useState<string | null>(null);
  const [reviewFilter, setReviewFilter] = useState<ReviewFilter>('all');

  // Interactive user review composer
  const [userScoreInput, setUserScoreInput] = useState<number>(85);
  const [userReviewText, setUserReviewText] = useState<string>('');
  const [replyTargetId, setReplyTargetId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState<string>('');
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const triggerToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 2400);
  };

  // 1. Build Player Releases (exact Pitchfork cohesion/lyric/prod sync + User/Stan dynamics)
  const playerEntries: AOTYAlbumEntry[] = useMemo(() => {
    const nowVal = artist.currentYear * 10000 + artist.currentMonth * 100 + artist.currentDay;
    const releasedSongs = (artist.songs || []).filter((s) => s.status === 'Released');
    const items: AOTYAlbumEntry[] = [];
    const seen = new Set<string>();
    const fans = artist.stats?.followers || 0;

    // A) Albums, EPs, Mixtapes, Deluxe, Live, Compilations, Collab Albums
    releasedSongs.forEach((song) => {
      const isProject =
        song.releaseType === ReleaseType.ALBUM ||
        song.releaseType === ReleaseType.EP ||
        song.releaseType === ReleaseType.DELUXE ||
        song.releaseType === ReleaseType.RE_UP ||
        song.releaseType === ReleaseType.MIXTAPE ||
        song.releaseType === ReleaseType.LIVE_ALBUM ||
        song.releaseType === ReleaseType.COMPILATION ||
        song.releaseType === ReleaseType.COLLAB_ALBUM;

      if (!isProject) return;

      const relDate = song.releaseDate;
      const relVal = relDate ? relDate.year * 10000 + relDate.month * 100 + relDate.day : 0;
      if (nowVal < relVal) return;

      const projName = song.projectTitle || song.title;
      const key = `player-proj-${projName}-${song.releaseType}-${relDate?.year || artist.currentYear}`;
      if (seen.has(key)) return;
      seen.add(key);

      const projectSongs = releasedSongs.filter(
        (s) => (s.projectTitle || s.title) === projName && s.releaseType === song.releaseType
      );
      const trackCount = projectSongs.length > 0 ? projectSongs.length : 10;

      // Match PitchforkApp.tsx cohesion & quality math cleanly
      let cohesionBonus = 0;
      let cohesionRating: AOTYAlbumEntry['cohesionRating'] = 'Balanced';
      if (song.releaseType !== ReleaseType.EP) {
        if (trackCount >= 8 && trackCount <= 14) {
          cohesionBonus = 1.3;
          cohesionRating = 'Cohesive & Lean';
        } else if (trackCount >= 15 && trackCount <= 18) {
          cohesionBonus = 0.3;
          cohesionRating = 'Balanced';
        } else if (trackCount >= 19 && trackCount <= 24) {
          cohesionBonus = -1.4;
          cohesionRating = 'Streaming Bloat';
        } else if (trackCount >= 25) {
          cohesionBonus = -2.6;
          cohesionRating = 'Severe Bloat';
        } else {
          cohesionBonus = -0.4;
          cohesionRating = 'Balanced';
        }
      } else {
        if (trackCount >= 4 && trackCount <= 7) {
          cohesionBonus = 0.8;
          cohesionRating = 'Cohesive & Lean';
        } else if (trackCount >= 8) {
          cohesionBonus = -0.6;
          cohesionRating = 'Streaming Bloat';
        } else {
          cohesionBonus = 0.2;
          cohesionRating = 'Balanced';
        }
      }

      let lyricScoreSum = 0;
      let prodScoreSum = 0;
      let studioScoreSum = 0;
      projectSongs.forEach((ps) => {
        if (ps.lyricDepth === 'Deep / Conceptual') lyricScoreSum += 1.5;
        else if (ps.lyricDepth === 'Standard Pop / Story') lyricScoreSum += 0.5;
        else if (ps.lyricDepth === 'Simple / Repetitive') lyricScoreSum -= 1.0;
        else lyricScoreSum += 0.3;

        if (ps.productionTier === 'Masterclass / Legendary Producer') prodScoreSum += 1.6;
        else if (ps.productionTier === 'Industry Pro / Polished') prodScoreSum += 0.6;
        else if (ps.productionTier === 'DIY / Rough Demo') prodScoreSum -= 1.0;
        else prodScoreSum += 0.3;

        if (ps.studioTier === 'Top Tier Studio ($5,000)' || ps.studioTier === 'TopTier') studioScoreSum += 0.5;
        else if (ps.studioTier === 'Indie Studio ($1,200)' || ps.studioTier === 'Indie') studioScoreSum += 0.1;
        else if (ps.studioTier === 'Home Studio ($250)' || ps.studioTier === 'Home') studioScoreSum -= 0.4;
      });

      const avgLyricMod = projectSongs.length > 0 ? lyricScoreSum / projectSongs.length : 0.3;
      const avgProdMod = projectSongs.length > 0 ? prodScoreSum / projectSongs.length : 0.3;
      const avgStudioMod = projectSongs.length > 0 ? studioScoreSum / projectSongs.length : 0;

      const seedVal = (song.projectTitle || song.id).split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
      const seedVariance = ((seedVal % 15) - 7) / 10;
      const pitchfork10 = Math.min(
        10.0,
        Math.max(1.5, 5.2 + seedVariance + cohesionBonus + avgLyricMod + avgProdMod + avgStudioMod)
      );
      const p4kRounded = Number(pitchfork10.toFixed(1));
      const criticScore = Math.min(98, Math.max(22, Math.round(p4kRounded * 10)));

      const streamsTotal = projectSongs.reduce(
        (sum, ps) => sum + (ps.streams || 0) + (ps.appleMusicStreams || 0) + (ps.youtubeMusicStreams || 0),
        0
      );

      // Stan-driven User Score: big fanbases boost ratings, massive fame also attracts rival bombs
      const h = deterministicHash(key);
      const stanPower = Math.min(11, Math.floor(Math.log10(Math.max(100, fans)) * 1.4));
      const rivalBombDrag = fans > 1500000 ? ((h % 14) + 3) : (h % 6);
      const rawUserScore = criticScore + stanPower - rivalBombDrag + ((h % 9) - 3);
      const baseUserScore = Math.min(96, Math.max(32, Math.round(rawUserScore)));

      const ratingsCount = Math.max(
        48,
        Math.floor(Math.sqrt(Math.max(500, streamsTotal)) * 0.42 + (fans > 0 ? Math.sqrt(fans) * 0.25 : 24))
      );

      const relYear = relDate?.year ?? artist.currentYear;
      const relMonth = relDate?.month ?? artist.currentMonth;
      const relDay = relDate?.day ?? artist.currentDay;
      const dateLabel = `${MONTHS[relMonth]} ${relDay}, ${relYear}`;

      const lyricTierSummary =
        avgLyricMod > 0.8 ? 'Deep & Conceptual' : avgLyricMod < 0 ? 'Simple & Repetitive' : 'Standard Storytelling';
      const productionTierSummary =
        avgProdMod > 0.8 ? 'Masterclass Production' : avgProdMod < 0 ? 'DIY Demo Grade' : 'Industry Polished';

      const mustHear = criticScore >= 80 || (criticScore >= 76 && baseUserScore >= 83);
      const stanWarHeat = Math.min(
        99,
        Math.max(18, Math.abs(criticScore - baseUserScore) * 2 + (fans > 500000 ? 38 : 16) + (h % 25))
      );

      items.push({
        key,
        title: projName,
        artistName: artist.name,
        artistPhoto: artist.profilePic,
        coverArt: song.coverArt || getSongCoverArt(song),
        releaseType: song.releaseType || ReleaseType.ALBUM,
        genre: song.genre,
        releaseYear: relYear,
        releaseMonth: relMonth,
        releaseDay: relDay,
        dateLabel,
        sortDateVal: relYear * 10000 + relMonth * 100 + relDay,
        trackCount,
        tracks: [...projectSongs].sort((a, b) => (a.trackNumber || 99) - (b.trackNumber || 99)),
        isPlayer: true,
        criticScore,
        baseUserScore,
        baseRatingsCount: ratingsCount,
        mustHear,
        cohesionRating,
        lyricTierSummary,
        productionTierSummary,
        publicationReviews: buildPublicationReviews(
          key,
          projName,
          artist.name,
          criticScore,
          p4kRounded,
          cohesionRating,
          lyricTierSummary,
          productionTierSummary,
          trackCount,
          dateLabel,
          false
        ),
        seedUserReviews: buildSeedUserReviews(
          key,
          projName,
          artist.name,
          criticScore,
          baseUserScore,
          cohesionRating,
          true,
          fans
        ),
        stanWarHeat,
        streamsTotal,
      });
    });

    // B) Standalone Singles
    releasedSongs.forEach((song) => {
      if (!song.wasSingle && song.releaseType !== ReleaseType.SINGLE) return;
      const relDate = song.originalReleaseDate || song.releaseDate;
      const relVal = relDate ? relDate.year * 10000 + relDate.month * 100 + relDate.day : 0;
      if (nowVal < relVal) return;

      const key = `player-single-${song.id}`;
      if (seen.has(key)) return;
      seen.add(key);

      let lyricMod = 0.3;
      if (song.lyricDepth === 'Deep / Conceptual') lyricMod = 1.6;
      else if (song.lyricDepth === 'Standard Pop / Story') lyricMod = 0.5;
      else if (song.lyricDepth === 'Simple / Repetitive') lyricMod = -1.1;

      let prodMod = 0.3;
      if (song.productionTier === 'Masterclass / Legendary Producer') prodMod = 1.7;
      else if (song.productionTier === 'Industry Pro / Polished') prodMod = 0.6;
      else if (song.productionTier === 'DIY / Rough Demo') prodMod = -1.1;

      let studioMod = 0;
      if (song.studioTier === 'Top Tier Studio ($5,000)' || song.studioTier === 'TopTier') studioMod = 0.5;
      else if (song.studioTier === 'Indie Studio ($1,200)' || song.studioTier === 'Indie') studioMod = 0.1;
      else if (song.studioTier === 'Home Studio ($250)' || song.studioTier === 'Home') studioMod = -0.4;

      const seedVal = song.id.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
      const seedVariance = ((seedVal % 15) - 7) / 10;
      const p4k10 = Number(Math.min(10.0, Math.max(1.5, 5.2 + seedVariance + lyricMod + prodMod + studioMod)).toFixed(1));
      const criticScore = Math.min(98, Math.max(24, Math.round(p4k10 * 10)));

      const h = deterministicHash(key);
      const streamsTotal =
        (song.streams || 0) + (song.appleMusicStreams || 0) + (song.youtubeMusicStreams || 0);
      const baseUserScore = Math.min(
        96,
        Math.max(30, Math.round(criticScore + ((h % 15) - 5)))
      );
      const ratingsCount = Math.max(32, Math.floor(Math.sqrt(Math.max(400, streamsTotal)) * 0.28 + 20));
      const relYear = relDate?.year ?? artist.currentYear;
      const relMonth = relDate?.month ?? artist.currentMonth;
      const relDay = relDate?.day ?? artist.currentDay;
      const dateLabel = `${MONTHS[relMonth]} ${relDay}, ${relYear}`;

      const lyricTierSummary = song.lyricDepth || 'Standard Storytelling';
      const productionTierSummary = song.productionTier || 'Industry Polished';
      const mustHear = criticScore >= 82 || (criticScore >= 78 && baseUserScore >= 85);

      items.push({
        key,
        title: song.title,
        artistName: artist.name,
        artistPhoto: artist.profilePic,
        coverArt: song.originalCoverArt || song.coverArt || getSongCoverArt(song),
        releaseType: 'Single',
        genre: song.genre,
        releaseYear: relYear,
        releaseMonth: relMonth,
        releaseDay: relDay,
        dateLabel,
        sortDateVal: relYear * 10000 + relMonth * 100 + relDay,
        trackCount: 1,
        tracks: [song],
        isPlayer: true,
        criticScore,
        baseUserScore,
        baseRatingsCount: ratingsCount,
        mustHear,
        cohesionRating: 'Cohesive & Lean',
        lyricTierSummary,
        productionTierSummary,
        publicationReviews: buildPublicationReviews(
          key,
          song.title,
          artist.name,
          criticScore,
          p4k10,
          'Cohesive & Lean',
          lyricTierSummary,
          productionTierSummary,
          1,
          dateLabel,
          true
        ),
        seedUserReviews: buildSeedUserReviews(
          key,
          song.title,
          artist.name,
          criticScore,
          baseUserScore,
          'Cohesive & Lean',
          true,
          fans
        ),
        stanWarHeat: Math.min(95, Math.max(15, Math.abs(criticScore - baseUserScore) * 2 + (h % 35))),
        streamsTotal,
      });
    });

    return items.sort((a, b) => b.sortDateVal - a.sortDateVal);
  }, [artist]);

  // 2. Build Global NPC Album Catalog for Year-End Top 50 + Stan Wars + New Releases
  const npcEntries: AOTYAlbumEntry[] = useMemo(() => {
    const yearsToPopulate = new Set<number>([
      artist.currentYear,
      artist.currentYear - 1,
      artist.currentYear - 2,
    ]);
    for (let y = artist.startYear; y <= artist.currentYear; y++) {
      yearsToPopulate.add(y);
    }

    const entries: AOTYAlbumEntry[] = [];
    const sortedYears = Array.from(yearsToPopulate).sort((a, b) => b - a);

    NPC_CURATED_ALBUMS.forEach((npc, idx) => {
      if (isSameArtistName(npc.artistName, artist.name)) return;
      const ra = REAL_ARTISTS.find(
        (r) => r.name.toLowerCase() === npc.artistName.toLowerCase()
      );
      const releaseYear = Math.max(
        2022,
        artist.currentYear + npc.yearOffset
      );
      const key = `npc-${npc.artistName}-${npc.title}-${releaseYear}`.replace(/\s+/g, '-').toLowerCase();
      const dateLabel = `${MONTHS[npc.month]} ${npc.day}, ${releaseYear}`;
      const cover = getAlbumCoverArt(npc.artistName, npc.title, ra?.photo);
      const h = deterministicHash(key);

      entries.push({
        key,
        title: npc.title,
        artistName: npc.artistName,
        artistPhoto: ra?.photo || null,
        coverArt: cover,
        releaseType: ReleaseType.ALBUM,
        genre: npc.genre,
        releaseYear,
        releaseMonth: npc.month,
        releaseDay: npc.day,
        dateLabel,
        sortDateVal: releaseYear * 10000 + npc.month * 100 + npc.day,
        trackCount: npc.trackCount,
        tracks: [],
        isPlayer: false,
        criticScore: npc.criticScore,
        baseUserScore: npc.userScore,
        baseRatingsCount: 1400 + (h % 9500),
        mustHear: npc.criticScore >= 80 || (npc.criticScore >= 76 && npc.userScore >= 82),
        cohesionRating: npc.cohesion,
        lyricTierSummary: npc.criticScore >= 84 ? 'Deep & Conceptual' : 'Standard Storytelling',
        productionTierSummary: npc.criticScore >= 80 ? 'Masterclass Production' : 'Industry Polished',
        publicationReviews: buildPublicationReviews(
          key,
          npc.title,
          npc.artistName,
          npc.criticScore,
          Number((npc.criticScore / 10).toFixed(1)),
          npc.cohesion,
          'Standard Storytelling',
          'Industry Polished',
          npc.trackCount,
          dateLabel,
          false,
          npc.blurb
        ),
        seedUserReviews: buildSeedUserReviews(
          key,
          npc.title,
          npc.artistName,
          npc.criticScore,
          npc.userScore,
          npc.cohesion,
          false,
          5000000
        ),
        stanWarHeat: Math.min(99, Math.abs(npc.criticScore - npc.userScore) * 3 + 22 + (idx % 20)),
        streamsTotal: 50000000 + (h % 400000000),
      });
    });

    // If user advances past initial years, synthesize fresh albums for later years from REAL_ARTISTS
    sortedYears.forEach((yr) => {
      const existingForYear = entries.filter((e) => e.releaseYear === yr);
      if (existingForYear.length < 36) {
        REAL_ARTISTS.slice(0, 30).forEach((ra, rIdx) => {
          if (isSameArtistName(ra.name, artist.name)) return;
          const albTitle = ra.albums[yr % ra.albums.length];
          if (!albTitle) return;
          const dup = entries.some(
            (e) =>
              e.releaseYear === yr &&
              e.artistName.toLowerCase() === ra.name.toLowerCase() &&
              e.title.toLowerCase() === albTitle.toLowerCase()
          );
          if (dup) return;

          const key = `npc-gen-${ra.name}-${albTitle}-${yr}`.replace(/\s+/g, '-').toLowerCase();
          const h = deterministicHash(key);
          const criticScore = 60 + (h % 33); // 60 - 92
          const baseUserScore = Math.max(38, Math.min(94, criticScore + ((h % 19) - 9)));
          const m = (h + rIdx) % 12;
          const d = 1 + ((h + rIdx) % 27);
          const dateLabel = `${MONTHS[m]} ${d}, ${yr}`;
          const cover = getAlbumCoverArt(ra.name, albTitle, ra.photo);

          entries.push({
            key,
            title: albTitle,
            artistName: ra.name,
            artistPhoto: ra.photo,
            coverArt: cover,
            releaseType: ReleaseType.ALBUM,
            genre: 'Pop',
            releaseYear: yr,
            releaseMonth: m,
            releaseDay: d,
            dateLabel,
            sortDateVal: yr * 10000 + m * 100 + d,
            trackCount: 10 + (h % 8),
            tracks: [],
            isPlayer: false,
            criticScore,
            baseUserScore,
            baseRatingsCount: 900 + (h % 6500),
            mustHear: criticScore >= 80 || (criticScore >= 76 && baseUserScore >= 83),
            cohesionRating: h % 5 === 0 ? 'Balanced' : 'Cohesive & Lean',
            lyricTierSummary: 'Standard Storytelling',
            productionTierSummary: 'Industry Polished',
            publicationReviews: buildPublicationReviews(
              key,
              albTitle,
              ra.name,
              criticScore,
              Number((criticScore / 10).toFixed(1)),
              'Cohesive & Lean',
              'Standard Storytelling',
              'Industry Polished',
              12,
              dateLabel,
              false
            ),
            seedUserReviews: buildSeedUserReviews(
              key,
              albTitle,
              ra.name,
              criticScore,
              baseUserScore,
              'Cohesive & Lean',
              false,
              2500000
            ),
            stanWarHeat: Math.min(96, Math.abs(criticScore - baseUserScore) * 3 + (h % 30)),
            streamsTotal: 25000000 + (h % 200000000),
          });
        });
      }
    });

    return entries;
  }, [artist.currentYear, artist.startYear]);

  // Helper to compute LIVE user score + reviews including player's persisted reviews & votes
  const customReviewsByAlbum = useMemo(() => {
    const map = new Map<string, AOTYUserReview[]>();
    (artist.aotyUserReviews || []).forEach((rev) => {
      const list = map.get(rev.albumKey) || [];
      list.push(rev);
      map.set(rev.albumKey, list);
    });
    return map;
  }, [artist.aotyUserReviews]);

  const getLiveUserStats = (entry: AOTYAlbumEntry) => {
    const customList = customReviewsByAlbum.get(entry.key) || [];
    const votesMap = artist.aotyReviewVotes || {};
    let scoreDelta = 0;

    customList.forEach((rev) => {
      // Each custom review noticeably moves the score if rating count is small, gently if huge
      const weight = entry.baseRatingsCount < 300 ? 0.08 : 0.025;
      scoreDelta += (rev.score - entry.baseUserScore) * weight;
    });

    // Upvoting stan reviews vs rival reviews nudges sentiment slightly
    entry.seedUserReviews.forEach((sr) => {
      const v = votesMap[sr.id];
      if (v === 'up') {
        scoreDelta += sr.faction === 'Stan' ? 0.45 : sr.faction === 'Rival' ? -0.45 : 0.1;
      } else if (v === 'down') {
        scoreDelta += sr.faction === 'Stan' ? -0.35 : sr.faction === 'Rival' ? 0.45 : -0.1;
      }
    });

    const liveUserScore = Math.max(5, Math.min(99, Math.round(entry.baseUserScore + scoreDelta)));
    const totalRatings = entry.baseRatingsCount + customList.length;

    const mergedReviews = [...customList, ...entry.seedUserReviews].map((rev) => {
      const myVote = votesMap[rev.id];
      return {
        ...rev,
        upvotes: rev.upvotes + (myVote === 'up' ? 1 : 0),
        downvotes: rev.downvotes + (myVote === 'down' ? 1 : 0),
        myVote,
      };
    });

    return { liveUserScore, totalRatings, mergedReviews };
  };

  // All album-format releases for Year-End Top 50 rankings (excludes standalone singles)
  const allEntries = useMemo(() => [...playerEntries, ...npcEntries], [playerEntries, npcEntries]);

  const availableYears = useMemo(() => {
    const set = new Set<number>();
    allEntries.forEach((e) => set.add(e.releaseYear));
    return Array.from(set).sort((a, b) => b - a);
  }, [allEntries]);

  // Compute Year-End Top 50 rank lookup per year
  const yearEndRankMap = useMemo(() => {
    const rankMap = new Map<string, number>();
    availableYears.forEach((yr) => {
      const ranked = allEntries
        .filter((e) => e.releaseYear === yr && e.releaseType !== 'Single')
        .sort((a, b) => b.criticScore - a.criticScore || b.baseUserScore - a.baseUserScore)
        .slice(0, 50);
      ranked.forEach((item, idx) => {
        rankMap.set(item.key, idx + 1);
      });
    });
    return rankMap;
  }, [allEntries, availableYears]);

  // Career stats strictly for "My Music"
  const myCareerStats = useMemo(() => {
    if (playerEntries.length === 0) {
      return {
        criticAvg: 0,
        userAvg: 0,
        mustHearCount: 0,
        bestPeak: null as { rank: number; year: number; title: string } | null,
      };
    }
    const criticAvg = Math.round(
      playerEntries.reduce((s, e) => s + e.criticScore, 0) / playerEntries.length
    );
    const userAvg = Math.round(
      playerEntries.reduce((s, e) => s + getLiveUserStats(e).liveUserScore, 0) / playerEntries.length
    );
    const mustHearCount = playerEntries.filter((e) => e.mustHear).length;

    let bestPeak: { rank: number; year: number; title: string } | null = null;
    playerEntries.forEach((e) => {
      const r = yearEndRankMap.get(e.key);
      if (r && (!bestPeak || r < bestPeak.rank)) {
        bestPeak = { rank: r, year: e.releaseYear, title: e.title };
      }
    });

    return { criticAvg, userAvg, mustHearCount, bestPeak };
  }, [playerEntries, yearEndRankMap, artist.aotyUserReviews, artist.aotyReviewVotes]);

  // Filtered "My Music" list
  const filteredMyMusic = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return playerEntries
      .filter((e) => {
        if (q && !e.title.toLowerCase().includes(q) && !e.genre.toLowerCase().includes(q)) {
          return false;
        }
        if (myFilter === 'projects') return e.releaseType !== 'Single';
        if (myFilter === 'singles') return e.releaseType === 'Single';
        if (myFilter === 'must_hear') return e.mustHear;
        return true;
      })
      .sort((a, b) => {
        if (mySort === 'critic') return b.criticScore - a.criticScore;
        if (mySort === 'user') return getLiveUserStats(b).liveUserScore - getLiveUserStats(a).liveUserScore;
        if (mySort === 'stan_war') return b.stanWarHeat - a.stanWarHeat;
        return b.sortDateVal - a.sortDateVal;
      });
  }, [playerEntries, myFilter, mySort, searchQuery, artist.aotyUserReviews, artist.aotyReviewVotes]);

  // Year-End Top 50 list
  const top50List = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allEntries
      .filter((e) => {
        if (e.releaseType === 'Single') return false;
        if (selectedYear !== 'all' && e.releaseYear !== selectedYear) return false;
        if (onlyMyMusicInChart && !e.isPlayer) return false;
        if (q && !e.title.toLowerCase().includes(q) && !e.artistName.toLowerCase().includes(q)) return false;
        return true;
      })
      .sort((a, b) => {
        if (chartMetric === 'user') {
          return getLiveUserStats(b).liveUserScore - getLiveUserStats(a).liveUserScore || b.criticScore - a.criticScore;
        }
        return b.criticScore - a.criticScore || getLiveUserStats(b).liveUserScore - getLiveUserStats(a).liveUserScore;
      })
      .slice(0, 50);
  }, [allEntries, selectedYear, chartMetric, onlyMyMusicInChart, searchQuery, artist.aotyUserReviews, artist.aotyReviewVotes]);

  // Stan Wars feed (sorted by stanWarHeat, always floating player releases with battles near top)
  const stanWarsList = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...allEntries]
      .filter((e) => !q || e.title.toLowerCase().includes(q) || e.artistName.toLowerCase().includes(q))
      .sort((a, b) => {
        const aBoost = a.isPlayer ? 12 : 0;
        const bBoost = b.isPlayer ? 12 : 0;
        return b.stanWarHeat + bBoost - (a.stanWarHeat + aBoost);
      })
      .slice(0, 24);
  }, [allEntries, searchQuery]);

  // New Releases feed
  const newReleasesList = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...allEntries]
      .filter((e) => !q || e.title.toLowerCase().includes(q) || e.artistName.toLowerCase().includes(q))
      .sort((a, b) => b.sortDateVal - a.sortDateVal)
      .slice(0, 32);
  }, [allEntries, searchQuery]);

  const selectedEntry = useMemo(
    () => allEntries.find((e) => e.key === selectedAlbumKey) || null,
    [allEntries, selectedAlbumKey]
  );

  // Handlers for voting, reviewing & replying
  const handleVoteReview = (reviewId: string, dir: 'up' | 'down') => {
    const existing = artist.aotyReviewVotes || {};
    const next = { ...existing };
    if (next[reviewId] === dir) {
      delete next[reviewId];
    } else {
      next[reviewId] = dir;
    }
    onUpdateArtist({
      ...artist,
      aotyReviewVotes: next,
    });
  };

  const handleSubmitUserReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEntry) return;
    const trimmed = userReviewText.trim();
    if (!trimmed) {
      triggerToast('Write a quick take before posting your score.');
      return;
    }
    const clampedScore = Math.max(0, Math.min(100, Math.round(userScoreInput)));
    const newRev: AOTYUserReview = {
      id: `user-rev-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      albumKey: selectedEntry.key,
      authorHandle: artist.name.replace(/\s+/g, '').toLowerCase() || 'you',
      faction: 'Player',
      score: clampedScore,
      text: trimmed,
      upvotes: 1,
      downvotes: 0,
      timestamp: 'Just now',
    };
    onUpdateArtist({
      ...artist,
      aotyUserReviews: [newRev, ...(artist.aotyUserReviews || [])],
    });
    setUserReviewText('');
    triggerToast(`Posted ${clampedScore}/100 user rating!`);
  };

  const handleSubmitReply = (reviewId: string) => {
    const trimmed = replyText.trim();
    if (!trimmed) return;
    const existingCustom = artist.aotyUserReviews || [];
    const customMatch = existingCustom.find((r) => r.id === reviewId);

    if (customMatch) {
      const updated = existingCustom.map((r) =>
        r.id === reviewId
          ? {
              ...r,
              replies: [
                ...(r.replies || []),
                {
                  id: `rep-${Date.now()}`,
                  author: artist.name.replace(/\s+/g, '').toLowerCase(),
                  text: trimmed,
                  timestamp: 'Just now',
                },
              ],
            }
          : r
      );
      onUpdateArtist({ ...artist, aotyUserReviews: updated });
    } else if (selectedEntry) {
      // Store reply as a lightweight quote/reply review referencing the thread
      const newRev: AOTYUserReview = {
        id: `user-rep-${Date.now()}`,
        albumKey: selectedEntry.key,
        authorHandle: artist.name.replace(/\s+/g, '').toLowerCase(),
        faction: 'Player',
        score: userScoreInput,
        text: trimmed,
        upvotes: 1,
        downvotes: 0,
        timestamp: 'Just now',
      };
      onUpdateArtist({
        ...artist,
        aotyUserReviews: [newRev, ...existingCustom],
      });
    }
    setReplyText('');
    setReplyTargetId(null);
    triggerToast('Reply added to discussion');
  };

  // Artwork fallback renderer (zero broken images)
  const ArtworkThumb: React.FC<{
    src: string | null;
    title: string;
    className?: string;
  }> = ({ src, title, className = 'w-16 h-16' }) => {
    const [imgFailed, setImgFailed] = useState(false);
    if (src && !imgFailed) {
      return (
        <img
          src={src}
          alt={title}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className={`${className} object-cover bg-[#E5E7EB] shrink-0`}
        />
      );
    }
    return (
      <div
        className={`${className} bg-[#1E232A] text-white/80 flex items-center justify-center shrink-0`}
      >
        <Disc3 size={22} className="opacity-70" />
      </div>
    );
  };

  // Signature AOTY / Metacritic Square Score Box
  const ScoreSquare: React.FC<{
    score: number;
    size?: 'sm' | 'md' | 'lg';
  }> = ({ score, size = 'md' }) => {
    const pal = getScorePalette(score);
    const dims =
      size === 'lg'
        ? 'w-16 h-16 text-[26px]'
        : size === 'sm'
        ? 'w-9 h-9 text-[13px]'
        : 'w-11 h-11 text-[16px]';

    return (
      <div
        className={`${dims} ${pal.bg} ${pal.text} font-extrabold tabular-nums tracking-tight flex items-center justify-center rounded-[4px] shrink-0 select-none shadow-xs`}
      >
        {score}
      </div>
    );
  };

  // Reusable Album Detail View
  const renderAlbumDetail = (entry: AOTYAlbumEntry) => {
    const criticPal = getScorePalette(entry.criticScore);
    const { liveUserScore, totalRatings, mergedReviews } = getLiveUserStats(entry);
    const userPal = getScorePalette(liveUserScore);
    const yearRank = yearEndRankMap.get(entry.key);

    const posCriticPct = Math.min(100, Math.max(12, Math.round(entry.criticScore)));
    const mixCriticPct = Math.max(0, Math.min(100 - posCriticPct, Math.round((100 - entry.criticScore) * 0.65)));
    const negCriticPct = Math.max(0, 100 - posCriticPct - mixCriticPct);

    const filteredReviews = mergedReviews.filter((r) => {
      if (reviewFilter === 'stan') return r.score >= 85;
      if (reviewFilter === 'rival') return r.score <= 35;
      if (reviewFilter === 'balanced') return r.score > 35 && r.score < 85;
      return true;
    });

    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-5 sm:py-7 space-y-6 pb-16">
        {/* Back Breadcrumb */}
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              setSelectedAlbumKey(null);
              setReplyTargetId(null);
            }}
            className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#4B5563] hover:text-[#111317] transition-colors py-1.5 px-2 -ml-2 rounded-md cursor-pointer"
          >
            <ArrowLeft size={16} /> Back to List
          </button>

          <div className="flex items-center gap-2 text-[12px] font-medium text-[#6B7280]">
            <span>{entry.releaseType}</span>
            <span aria-hidden="true">·</span>
            <span>{entry.genre}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{entry.dateLabel}</span>
          </div>
        </div>

        {/* Hero Release Card */}
        <section className="bg-white border border-[#E2E5E9] rounded-lg p-5 sm:p-6">
          <div className="flex flex-col sm:flex-row gap-5 sm:gap-6 items-start">
            <div className="relative w-36 h-36 sm:w-44 sm:h-44 shrink-0 border border-[#E2E5E9] rounded-[4px] overflow-hidden bg-[#181B1F]">
              <ArtworkThumb
                src={entry.coverArt}
                title={entry.title}
                className="w-full h-full"
              />
              {entry.mustHear && (
                <div className="absolute top-2 left-2 bg-[#CC1C24] text-white text-[9px] font-extrabold tracking-[0.08em] uppercase px-1.5 py-0.5 rounded-[2px] shadow-sm">
                  Must-Hear
                </div>
              )}
            </div>

            <div className="flex-1 min-w-0 space-y-3">
              <div>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] font-semibold text-[#5B626E]">
                  <span className="text-[#111317] font-bold">{entry.artistName}</span>
                  {entry.isPlayer && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-[#1D4ED8] font-bold">Your Catalog</span>
                    </>
                  )}
                  {yearRank && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-[#B45309] font-bold tabular-nums">
                        #{yearRank} Best of {entry.releaseYear}
                      </span>
                    </>
                  )}
                </div>
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111317] mt-1 leading-tight">
                  {entry.title}
                </h1>
                <div className="flex flex-wrap items-center gap-2 text-[12px] text-[#6B7280] mt-1.5">
                  <span>{entry.trackCount} {entry.trackCount === 1 ? 'Track' : 'Tracks'}</span>
                  <span aria-hidden="true">·</span>
                  <span>{entry.cohesionRating}</span>
                  <span aria-hidden="true">·</span>
                  <span>{entry.productionTierSummary}</span>
                </div>
              </div>

              {entry.mustHear && (
                <div className="inline-flex items-center gap-2 border border-[#CC1C24]/30 bg-[#FEF2F2] text-[#B91C1C] px-2.5 py-1 rounded-[4px] text-[11px] font-bold tracking-wide uppercase">
                  <Award size={14} /> Must-Hear Album Seal
                </div>
              )}

              {/* Side-by-Side Critic & User Metascores */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2">
                {/* Critic Score Box */}
                <div className="border border-[#E2E5E9] bg-[#FAFAFA] rounded-md p-3.5 flex items-center gap-3.5">
                  <ScoreSquare score={entry.criticScore} size="lg" />
                  <div className="flex-1 min-w-0">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-[#6B7280]">
                      Critic Score
                    </div>
                    <div className={`text-[14px] font-extrabold ${criticPal.textColor} truncate`}>
                      {criticPal.label}
                    </div>
                    <div className="text-[11px] text-[#6B7280] mt-0.5 tabular-nums">
                      Based on {entry.publicationReviews.length} reviews
                    </div>
                    <div className="h-1.5 w-full bg-[#E5E7EB] rounded-full overflow-hidden flex mt-2">
                      <div className="bg-[#2D9F4B] h-full" style={{ width: `${posCriticPct}%` }} />
                      <div className="bg-[#F59E0B] h-full" style={{ width: `${mixCriticPct}%` }} />
                      <div className="bg-[#DC2626] h-full" style={{ width: `${negCriticPct}%` }} />
                    </div>
                  </div>
                </div>

                {/* User Score Box */}
                <div className="border border-[#E2E5E9] bg-[#FAFAFA] rounded-md p-3.5 flex items-center gap-3.5">
                  <ScoreSquare score={liveUserScore} size="lg" />
                  <div className="flex-1 min-w-0">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-[#6B7280]">
                      User Score
                    </div>
                    <div className={`text-[14px] font-extrabold ${userPal.textColor} truncate`}>
                      {userPal.label}
                    </div>
                    <div className="text-[11px] text-[#6B7280] mt-0.5 tabular-nums">
                      {formatNumber(totalRatings)} ratings · {entry.stanWarHeat >= 65 ? 'High Stan Activity' : 'Active'}
                    </div>
                    <div className="h-1.5 w-full bg-[#E5E7EB] rounded-full overflow-hidden flex mt-2">
                      <div className="bg-[#2D9F4B] h-full" style={{ width: `${Math.min(95, liveUserScore)}%` }} />
                      <div className="bg-[#DC2626] h-full" style={{ width: `${Math.max(5, 100 - liveUserScore)}%` }} />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Two-column body: Critic Reviews left, Stan Army User Reviews right */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Critic Reviews Column */}
          <div className="lg:col-span-5 space-y-4">
            <div className="bg-white border border-[#E2E5E9] rounded-lg overflow-hidden">
              <div className="px-4 py-3 border-b border-[#E2E5E9] flex items-center justify-between bg-[#FAFAFA]">
                <h2 className="text-[14px] font-extrabold text-[#111317] tracking-tight">
                  Critic Reviews
                </h2>
                <span className="text-[12px] font-semibold text-[#6B7280] tabular-nums">
                  {entry.publicationReviews.length} Outlets
                </span>
              </div>

              <div className="divide-y divide-[#ECEEF1]">
                {entry.publicationReviews.map((pr) => (
                  <div key={pr.publication} className="p-4 space-y-2">
                    <div className="flex items-center justify-between gap-2.5">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className={`w-8 h-8 rounded-[3px] ${pr.accentBg} text-white text-[10px] font-black tracking-tight flex items-center justify-center shrink-0`}
                        >
                          {pr.monogram}
                        </div>
                        <div className="min-w-0">
                          <div className="text-[13px] font-bold text-[#111317] truncate">
                            {pr.publication}
                          </div>
                          <div className="text-[11px] text-[#6B7280] truncate">
                            {pr.criticName} · {pr.date}
                          </div>
                        </div>
                      </div>
                      <ScoreSquare score={pr.score} size="sm" />
                    </div>
                    <p className="text-[13px] leading-relaxed text-[#374151]">
                      “{pr.quote}”
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Tracklist highlights if player project */}
            {entry.tracks.length > 1 && (
              <div className="bg-white border border-[#E2E5E9] rounded-lg overflow-hidden">
                <div className="px-4 py-3 border-b border-[#E2E5E9] bg-[#FAFAFA] flex items-center justify-between">
                  <h2 className="text-[14px] font-extrabold text-[#111317]">Tracklist</h2>
                  <span className="text-[12px] text-[#6B7280] tabular-nums">
                    {entry.tracks.length} Tracks
                  </span>
                </div>
                <div className="divide-y divide-[#ECEEF1] max-h-72 overflow-y-auto">
                  {entry.tracks.map((tr, i) => {
                    const trScore = Math.min(
                      98,
                      Math.max(
                        45,
                        entry.criticScore + ((deterministicHash(tr.id) % 13) - 6)
                      )
                    );
                    return (
                      <div key={tr.id} className="px-4 py-2.5 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="w-5 text-[12px] font-semibold text-[#9CA3AF] tabular-nums">
                            {i + 1}
                          </span>
                          <div className="min-w-0">
                            <div className="text-[13px] font-semibold text-[#111317] truncate">
                              {tr.title}
                            </div>
                            <div className="text-[11px] text-[#6B7280] tabular-nums">
                              {formatNumber((tr.streams || 0) + (tr.appleMusicStreams || 0))} streams
                            </div>
                          </div>
                        </div>
                        <span className="text-[12px] font-extrabold tabular-nums text-[#374151]">
                          {trScore}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Live User Score & Stan Wars Column */}
          <div className="lg:col-span-7 space-y-4">
            {/* Rate & Write Review Composer */}
            <form
              onSubmit={handleSubmitUserReview}
              className="bg-white border border-[#E2E5E9] rounded-lg p-4 space-y-3"
            >
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h3 className="text-[14px] font-extrabold text-[#111317]">
                    Add Your Rating & Review
                  </h3>
                  <p className="text-[12px] text-[#6B7280]">
                    Your score updates the live community User Score immediately.
                  </p>
                </div>
                <ScoreSquare score={userScoreInput} size="md" />
              </div>

              <div className="flex items-center gap-3">
                <span className="text-[11px] font-bold text-[#6B7280] tabular-nums w-6">0</span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={userScoreInput}
                  onChange={(e) => setUserScoreInput(Number(e.target.value))}
                  aria-label="User rating score"
                  className="flex-1 accent-[#111317] cursor-pointer"
                />
                <span className="text-[11px] font-bold text-[#6B7280] tabular-nums w-8 text-right">
                  100
                </span>
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5">
                <input
                  type="text"
                  value={userReviewText}
                  onChange={(e) => setUserReviewText(e.target.value)}
                  placeholder={`Share your take on "${entry.title}"...`}
                  className="flex-1 bg-[#F9FAFB] border border-[#D1D5DB] rounded-md px-3 py-2 text-[13px] text-[#111317] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#111317]"
                />
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#111317] hover:bg-[#27272A] text-white text-[13px] font-bold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Post Rating
                </button>
              </div>
            </form>

            {/* Stan Army Comment Section */}
            <div className="bg-white border border-[#E2E5E9] rounded-lg overflow-hidden">
              <div className="px-4 py-3 border-b border-[#E2E5E9] bg-[#FAFAFA] flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <h2 className="text-[14px] font-extrabold text-[#111317]">
                    User Reviews & Stan Battles
                  </h2>
                  <span className="text-[12px] font-semibold text-[#6B7280] tabular-nums">
                    {mergedReviews.length}
                  </span>
                </div>

                <div className="flex items-center gap-1 bg-[#ECEEF1] p-1 rounded-md">
                  {(
                    [
                      { id: 'all', label: 'All' },
                      { id: 'stan', label: 'Stan 85+' },
                      { id: 'rival', label: 'Rival Bombs' },
                      { id: 'balanced', label: 'Balanced' },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setReviewFilter(f.id)}
                      className={`px-2.5 py-1 text-[11px] font-bold rounded transition-colors whitespace-nowrap cursor-pointer ${
                        reviewFilter === f.id
                          ? 'bg-white text-[#111317] shadow-xs'
                          : 'text-[#5B626E] hover:text-[#111317]'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="divide-y divide-[#ECEEF1]">
                {filteredReviews.length === 0 ? (
                  <div className="p-8 text-center text-[13px] text-[#6B7280]">
                    No user reviews match this filter yet.
                  </div>
                ) : (
                  filteredReviews.map((rev) => {
                    const factionLabel =
                      rev.faction === 'Player'
                        ? 'You'
                        : rev.faction === 'Stan'
                        ? 'Stan Army'
                        : rev.faction === 'Rival'
                        ? 'Rival Fandom'
                        : 'Listener';

                    return (
                      <div key={rev.id} className="p-4 space-y-2.5">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <ScoreSquare score={rev.score} size="sm" />
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="text-[13px] font-bold text-[#111317]">
                                  @{rev.authorHandle}
                                </span>
                                <span aria-hidden="true" className="text-[#9CA3AF]">·</span>
                                <span
                                  className={`text-[11px] font-bold ${
                                    rev.faction === 'Stan'
                                      ? 'text-[#1D4ED8]'
                                      : rev.faction === 'Rival'
                                      ? 'text-[#DC2626]'
                                      : rev.faction === 'Player'
                                      ? 'text-[#059669]'
                                      : 'text-[#6B7280]'
                                  }`}
                                >
                                  {factionLabel}
                                </span>
                                <span aria-hidden="true" className="text-[#9CA3AF]">·</span>
                                <span className="text-[11px] text-[#9CA3AF]">
                                  {rev.timestamp}
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>

                        <p className="text-[13.5px] leading-relaxed text-[#1F2937]">
                          {rev.text}
                        </p>

                        {/* Upvote / Downvote / Reply actions */}
                        <div className="flex items-center gap-3 pt-0.5">
                          <button
                            type="button"
                            onClick={() => handleVoteReview(rev.id, 'up')}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-[11px] font-bold tabular-nums transition-colors cursor-pointer ${
                              rev.myVote === 'up'
                                ? 'bg-[#DCFCE7] text-[#15803D]'
                                : 'bg-[#F3F4F6] text-[#4B5563] hover:bg-[#E5E7EB]'
                            }`}
                          >
                            <ThumbsUp size={12} /> {rev.upvotes}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleVoteReview(rev.id, 'down')}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-[11px] font-bold tabular-nums transition-colors cursor-pointer ${
                              rev.myVote === 'down'
                                ? 'bg-[#FEE2E2] text-[#B91C1C]'
                                : 'bg-[#F3F4F6] text-[#4B5563] hover:bg-[#E5E7EB]'
                            }`}
                          >
                            <ThumbsDown size={12} /> {rev.downvotes}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setReplyTargetId((prev) => (prev === rev.id ? null : rev.id))
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-bold text-[#4B5563] hover:bg-[#F3F4F6] transition-colors cursor-pointer"
                          >
                            <MessageSquare size={12} /> Reply
                          </button>
                        </div>

                        {/* Existing replies */}
                        {rev.replies && rev.replies.length > 0 && (
                          <div className="ml-4 pl-3 border-l border-[#E5E7EB] space-y-2 pt-1">
                            {rev.replies.map((rep) => (
                              <div key={rep.id} className="text-[12.5px] text-[#374151]">
                                <span className="font-bold text-[#111317]">@{rep.author}</span>{' '}
                                <span className="text-[#9CA3AF] text-[11px] mr-1.5">
                                  · {rep.timestamp}
                                </span>
                                <span>{rep.text}</span>
                              </div>
                            ))}
                          </div>
                        )}

                        {replyTargetId === rev.id && (
                          <div className="flex items-center gap-2 pt-1">
                            <input
                              type="text"
                              value={replyText}
                              onChange={(e) => setReplyText(e.target.value)}
                              placeholder={`Reply to @${rev.authorHandle}...`}
                              className="flex-1 bg-[#F9FAFB] border border-[#D1D5DB] rounded px-2.5 py-1.5 text-[12.5px] text-[#111317] focus:outline-none focus:border-[#111317]"
                            />
                            <button
                              type="button"
                              onClick={() => handleSubmitReply(rev.id)}
                              className="px-3 py-1.5 bg-[#111317] text-white text-[12px] font-bold rounded cursor-pointer"
                            >
                              Send
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="h-full w-full bg-[#F3F4F6] text-[#111317] flex flex-col overflow-hidden select-none">
      {/* Toast feedback */}
      {toastMsg && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-[120] bg-[#111317] text-white text-[12px] font-bold px-4 py-2 rounded-md shadow-xl flex items-center gap-2">
          <Check size={14} className="text-[#4ADE80]" /> {toastMsg}
        </div>
      )}

      {/* AOTY / Metacritic Masthead */}
      <header className="bg-[#181B1F] text-white border-b border-white/10 shrink-0 z-40">
        <div className="max-w-5xl mx-auto px-3 sm:px-6 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => {
                if (selectedAlbumKey) {
                  setSelectedAlbumKey(null);
                } else {
                  onBack();
                }
              }}
              aria-label="Back"
              className="w-9 h-9 -ml-1.5 flex items-center justify-center rounded-md text-zinc-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
            >
              <ArrowLeft size={19} />
            </button>

            <button
              type="button"
              onClick={() => {
                setSelectedAlbumKey(null);
                setActiveTab('my_music');
              }}
              className="flex items-center gap-2 cursor-pointer shrink-0"
            >
              {/* Crisp AOTY Geometric Brand Mark */}
              <svg width="26" height="26" viewBox="0 0 28 28" fill="none" aria-hidden="true">
                <rect x="2" y="2" width="11" height="11" rx="2" fill="#2D9F4B" />
                <rect x="15" y="2" width="11" height="11" rx="2" fill="#CC1C24" />
                <rect x="2" y="15" width="11" height="11" rx="2" fill="#EAB308" />
                <rect x="15" y="15" width="11" height="11" rx="2" fill="#FFFFFF" />
              </svg>
              <span className="text-[16px] sm:text-[17px] font-extrabold tracking-tight text-white whitespace-nowrap">
                AOTY
              </span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            {showSearch ? (
              <div className="flex items-center bg-white/10 border border-white/15 rounded-md px-2.5 py-1 w-44 sm:w-64">
                <Search size={14} className="text-zinc-400 shrink-0 mr-2" />
                <input
                  type="text"
                  autoFocus
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search albums, artists..."
                  className="bg-transparent text-[12.5px] text-white placeholder:text-zinc-400 focus:outline-none w-full"
                />
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setShowSearch(false);
                  }}
                  className="text-zinc-400 hover:text-white ml-1 cursor-pointer"
                >
                  <X size={14} />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setShowSearch(true)}
                aria-label="Search reviews"
                className="w-9 h-9 flex items-center justify-center rounded-md text-zinc-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                <Search size={18} />
              </button>
            )}
          </div>
        </div>

        {/* Clean Single-Line Navigation Sub-bar */}
        {!selectedAlbumKey && (
          <nav className="bg-[#21252B] border-t border-white/5">
            <div className="max-w-5xl mx-auto px-3 sm:px-6 flex items-center gap-5 overflow-x-auto no-scrollbar">
              {(
                [
                  { id: 'my_music', label: 'My Music' },
                  { id: 'best_albums', label: 'Year-End Top 50' },
                  { id: 'stan_wars', label: 'Stan Wars' },
                  { id: 'new_releases', label: 'New Releases' },
                ] as const
              ).map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`py-2.5 text-[12.5px] font-bold tracking-tight whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
                      active
                        ? 'text-white border-[#4ADE80]'
                        : 'text-zinc-400 border-transparent hover:text-zinc-200'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </nav>
        )}
      </header>

      {/* Main Scrollable Content */}
      <main className="flex-1 overflow-y-auto custom-scroll">
        {selectedEntry ? (
          renderAlbumDetail(selectedEntry)
        ) : (
          <div className="max-w-5xl mx-auto px-4 sm:px-6 py-5 sm:py-6 space-y-6 pb-16">
            {/* ==================== TAB 1: MY MUSIC (EXCLUSIVELY PLAYER'S CATALOG) ==================== */}
            {activeTab === 'my_music' && (
              <div className="space-y-6">
                {/* Artist Editorial Banner + Career Averages */}
                <section className="bg-white border border-[#E2E5E9] rounded-lg p-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#ECEEF1] pb-4">
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="w-14 h-14 rounded-full overflow-hidden bg-[#181B1F] border border-[#E2E5E9] shrink-0">
                        {artist.profilePic ? (
                          <img
                            src={artist.profilePic}
                            alt={artist.name}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-white font-extrabold text-lg">
                            {artist.name.slice(0, 1).toUpperCase()}
                          </div>
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="text-[11px] font-bold uppercase tracking-wider text-[#6B7280]">
                          Artist Profile · {artist.mainGenre}
                        </div>
                        <h1 className="text-xl sm:text-2xl font-extrabold text-[#111317] tracking-tight truncate">
                          {artist.name}
                        </h1>
                        <p className="text-[12px] text-[#6B7280] tabular-nums">
                          {playerEntries.length} Reviewed {playerEntries.length === 1 ? 'Release' : 'Releases'} in Catalog
                        </p>
                      </div>
                    </div>

                    {myCareerStats.mustHearCount > 0 && (
                      <div className="inline-flex items-center gap-2 bg-[#FEF2F2] border border-[#CC1C24]/25 text-[#B91C1C] px-3 py-1.5 rounded-[4px] text-[12px] font-extrabold tracking-wide uppercase self-start sm:self-auto">
                        <Award size={15} /> {myCareerStats.mustHearCount} Must-Hear {myCareerStats.mustHearCount === 1 ? 'Release' : 'Releases'}
                      </div>
                    )}
                  </div>

                  {/* Career Acclaim Averages Row */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4">
                    <div className="bg-[#FAFAFA] border border-[#ECEEF1] rounded-md p-3 flex items-center gap-3">
                      <ScoreSquare score={myCareerStats.criticAvg} size="md" />
                      <div className="min-w-0">
                        <div className="text-[11px] font-bold text-[#6B7280]">Career Critic Avg</div>
                        <div className="text-[12.5px] font-extrabold text-[#111317] truncate">
                          {playerEntries.length > 0 ? getScorePalette(myCareerStats.criticAvg).label : 'No Releases'}
                        </div>
                      </div>
                    </div>

                    <div className="bg-[#FAFAFA] border border-[#ECEEF1] rounded-md p-3 flex items-center gap-3">
                      <ScoreSquare score={myCareerStats.userAvg} size="md" />
                      <div className="min-w-0">
                        <div className="text-[11px] font-bold text-[#6B7280]">Career User Avg</div>
                        <div className="text-[12.5px] font-extrabold text-[#111317] truncate">
                          {playerEntries.length > 0 ? getScorePalette(myCareerStats.userAvg).label : 'No Ratings'}
                        </div>
                      </div>
                    </div>

                    <div className="bg-[#FAFAFA] border border-[#ECEEF1] rounded-md p-3">
                      <div className="text-[11px] font-bold text-[#6B7280]">Must-Hear Tags</div>
                      <div className="text-xl font-extrabold text-[#111317] tabular-nums mt-0.5">
                        {myCareerStats.mustHearCount}
                      </div>
                      <div className="text-[11px] text-[#6B7280] tabular-nums">
                        {playerEntries.length > 0
                          ? `${Math.round((myCareerStats.mustHearCount / playerEntries.length) * 100)}% of catalog`
                          : 'Score 80+ to earn'}
                      </div>
                    </div>

                    <div className="bg-[#FAFAFA] border border-[#ECEEF1] rounded-md p-3">
                      <div className="text-[11px] font-bold text-[#6B7280]">Best Year-End Finish</div>
                      <div className="text-xl font-extrabold text-[#111317] tabular-nums mt-0.5">
                        {myCareerStats.bestPeak ? `#${myCareerStats.bestPeak.rank}` : '—'}
                      </div>
                      <div className="text-[11px] text-[#6B7280] truncate">
                        {myCareerStats.bestPeak
                          ? `${myCareerStats.bestPeak.title} (${myCareerStats.bestPeak.year})`
                          : 'Release an album'}
                      </div>
                    </div>
                  </div>
                </section>

                {/* Filter & Sort Controls */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-1 bg-[#E5E7EB]/80 p-1 rounded-md overflow-x-auto no-scrollbar">
                    {(
                      [
                        { id: 'all', label: 'All Music' },
                        { id: 'projects', label: 'Albums & EPs' },
                        { id: 'singles', label: 'Singles' },
                        { id: 'must_hear', label: 'Must-Hear' },
                      ] as const
                    ).map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setMyFilter(f.id)}
                        className={`px-3 py-1.5 text-[12px] font-bold rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          myFilter === f.id
                            ? 'bg-white text-[#111317] shadow-xs'
                            : 'text-[#5B626E] hover:text-[#111317]'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-2 self-end sm:self-auto">
                    <Filter size={14} className="text-[#6B7280]" />
                    <select
                      value={mySort}
                      onChange={(e) => setMySort(e.target.value as MyMusicSort)}
                      aria-label="Sort my music"
                      className="bg-white border border-[#D1D5DB] rounded-md px-2.5 py-1.5 text-[12px] font-semibold text-[#111317] focus:outline-none cursor-pointer"
                    >
                      <option value="newest">Newest First</option>
                      <option value="critic">Highest Critic Score</option>
                      <option value="user">Highest User Score</option>
                      <option value="stan_war">Biggest Stan Wars</option>
                    </select>
                  </div>
                </div>

                {/* Player Music Catalog List */}
                {filteredMyMusic.length === 0 ? (
                  <div className="bg-white border border-[#E2E5E9] rounded-lg p-12 text-center space-y-2.5">
                    <Disc3 size={32} className="mx-auto text-[#9CA3AF]" />
                    <h3 className="text-base font-extrabold text-[#111317]">
                      No Reviewed Releases Found
                    </h3>
                    <p className="text-[13px] text-[#6B7280] max-w-md mx-auto">
                      Release an album, EP, or single from the Studio &amp; Release tabs to track critic scores, Must-Hear tags, and live fan ratings here.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {filteredMyMusic.map((entry) => {
                      const { liveUserScore, totalRatings } = getLiveUserStats(entry);
                      const yearRank = yearEndRankMap.get(entry.key);
                      const criticPal = getScorePalette(entry.criticScore);

                      return (
                        <button
                          key={entry.key}
                          type="button"
                          onClick={() => setSelectedAlbumKey(entry.key)}
                          className="w-full text-left bg-white border border-[#E2E5E9] hover:border-[#9CA3AF] rounded-lg p-4 transition-colors flex flex-col gap-3.5 cursor-pointer group"
                        >
                          <div className="flex items-start gap-3.5">
                            <div className="relative w-20 h-20 rounded-[4px] overflow-hidden border border-[#E2E5E9] shrink-0 bg-[#181B1F]">
                              <ArtworkThumb
                                src={entry.coverArt}
                                title={entry.title}
                                className="w-full h-full"
                              />
                              {entry.mustHear && (
                                <div className="absolute bottom-0 inset-x-0 bg-[#CC1C24] text-white text-[8.5px] font-extrabold uppercase tracking-wider text-center py-0.5">
                                  Must-Hear
                                </div>
                              )}
                            </div>

                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#6B7280]">
                                <span>{entry.releaseType}</span>
                                <span aria-hidden="true">·</span>
                                <span>{entry.genre}</span>
                                <span aria-hidden="true">·</span>
                                <span className="tabular-nums">{entry.releaseYear}</span>
                              </div>
                              <h3 className="text-[16px] font-extrabold text-[#111317] group-hover:underline truncate mt-0.5">
                                {entry.title}
                              </h3>
                              <div className="text-[12px] text-[#5B626E] mt-0.5">
                                {entry.trackCount} {entry.trackCount === 1 ? 'track' : 'tracks'} · {entry.cohesionRating}
                              </div>

                              <div className="flex items-center gap-2 mt-2">
                                {yearRank && (
                                  <span className="text-[11px] font-extrabold text-[#B45309] tabular-nums">
                                    #{yearRank} Top 50 ({entry.releaseYear})
                                  </span>
                                )}
                                {entry.stanWarHeat >= 65 && (
                                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#DC2626]">
                                    <Flame size={12} /> Stan War Active
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          {/* Score Strip */}
                          <div className="grid grid-cols-2 gap-2.5 pt-2.5 border-t border-[#ECEEF1]">
                            <div className="flex items-center gap-2.5">
                              <ScoreSquare score={entry.criticScore} size="sm" />
                              <div className="min-w-0">
                                <div className="text-[10px] font-bold uppercase tracking-wider text-[#6B7280]">
                                  Critic Score
                                </div>
                                <div className={`text-[11.5px] font-bold ${criticPal.textColor} truncate`}>
                                  {criticPal.label}
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-2.5">
                              <ScoreSquare score={liveUserScore} size="sm" />
                              <div className="min-w-0">
                                <div className="text-[10px] font-bold uppercase tracking-wider text-[#6B7280]">
                                  User Score
                                </div>
                                <div className="text-[11.5px] font-semibold text-[#374151] tabular-nums truncate">
                                  {formatNumber(totalRatings)} ratings
                                </div>
                              </div>
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* ==================== TAB 2: YEAR-END TOP 50 RANKINGS ==================== */}
            {activeTab === 'best_albums' && (
              <div className="space-y-4">
                <section className="bg-white border border-[#E2E5E9] rounded-lg p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h1 className="text-xl font-extrabold text-[#111317] tracking-tight">
                      {selectedYear === 'all' ? 'All-Time Highest Rated Albums' : `${selectedYear} Year-End Top 50`}
                    </h1>
                    <p className="text-[12.5px] text-[#6B7280] mt-0.5">
                      Ranked by aggregated critic &amp; listener scores across major publications.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={selectedYear}
                      onChange={(e) =>
                        setSelectedYear(e.target.value === 'all' ? 'all' : Number(e.target.value))
                      }
                      aria-label="Filter chart year"
                      className="bg-[#F9FAFB] border border-[#D1D5DB] rounded-md px-3 py-1.5 text-[12.5px] font-bold text-[#111317] cursor-pointer"
                    >
                      {availableYears.map((yr) => (
                        <option key={yr} value={yr}>
                          {yr} Top 50
                        </option>
                      ))}
                      <option value="all">All-Time Top 50</option>
                    </select>

                    <div className="flex items-center bg-[#ECEEF1] p-1 rounded-md">
                      <button
                        type="button"
                        onClick={() => setChartMetric('critic')}
                        className={`px-2.5 py-1 text-[11.5px] font-bold rounded cursor-pointer ${
                          chartMetric === 'critic'
                            ? 'bg-white text-[#111317] shadow-xs'
                            : 'text-[#5B626E]'
                        }`}
                      >
                        Critic
                      </button>
                      <button
                        type="button"
                        onClick={() => setChartMetric('user')}
                        className={`px-2.5 py-1 text-[11.5px] font-bold rounded cursor-pointer ${
                          chartMetric === 'user'
                            ? 'bg-white text-[#111317] shadow-xs'
                            : 'text-[#5B626E]'
                        }`}
                      >
                        User
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => setOnlyMyMusicInChart((v) => !v)}
                      className={`px-3 py-1.5 text-[11.5px] font-bold rounded-md border transition-colors cursor-pointer ${
                        onlyMyMusicInChart
                          ? 'bg-[#111317] text-white border-[#111317]'
                          : 'bg-white text-[#374151] border-[#D1D5DB] hover:bg-[#F9FAFB]'
                      }`}
                    >
                      My Music Only
                    </button>
                  </div>
                </section>

                {/* Top 50 Leaderboard Table */}
                <div className="bg-white border border-[#E2E5E9] rounded-lg overflow-hidden">
                  <div className="hidden sm:grid grid-cols-12 px-4 py-2.5 bg-[#FAFAFA] border-b border-[#E2E5E9] text-[11px] font-bold uppercase tracking-wider text-[#6B7280]">
                    <div className="col-span-1">#</div>
                    <div className="col-span-7">Album &amp; Artist</div>
                    <div className="col-span-2 text-center">Critic</div>
                    <div className="col-span-2 text-center">User</div>
                  </div>

                  <div className="divide-y divide-[#ECEEF1]">
                    {top50List.length === 0 ? (
                      <div className="p-10 text-center text-[13px] text-[#6B7280]">
                        No albums match this filter for the selected year.
                      </div>
                    ) : (
                      top50List.map((entry, idx) => {
                        const { liveUserScore } = getLiveUserStats(entry);
                        return (
                          <button
                            key={entry.key}
                            type="button"
                            onClick={() => setSelectedAlbumKey(entry.key)}
                            className={`w-full text-left px-3 sm:px-4 py-3 grid grid-cols-12 items-center gap-2 hover:bg-[#F9FAFB] transition-colors cursor-pointer ${
                              entry.isPlayer ? 'bg-[#EFF6FF]/65' : ''
                            }`}
                          >
                            <div className="col-span-1 text-[14px] sm:text-[15px] font-extrabold tabular-nums text-[#4B5563]">
                              {idx + 1}
                            </div>

                            <div className="col-span-7 flex items-center gap-3 min-w-0">
                              <div className="relative w-12 h-12 rounded-[3px] overflow-hidden border border-[#E2E5E9] shrink-0 bg-[#181B1F]">
                                <ArtworkThumb
                                  src={entry.coverArt}
                                  title={entry.title}
                                  className="w-full h-full"
                                />
                              </div>
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <span className="text-[14px] font-extrabold text-[#111317] truncate">
                                    {entry.title}
                                  </span>
                                  {entry.mustHear && (
                                    <span className="bg-[#CC1C24] text-white text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded-[2px] shrink-0">
                                      Must-Hear
                                    </span>
                                  )}
                                </div>
                                <div className="text-[12px] text-[#5B626E] truncate">
                                  <span className={entry.isPlayer ? 'font-bold text-[#1D4ED8]' : 'font-semibold'}>
                                    {entry.artistName}
                                  </span>
                                  <span className="mx-1.5">·</span>
                                  <span>{entry.genre}</span>
                                  <span className="mx-1.5">·</span>
                                  <span className="tabular-nums">{entry.releaseYear}</span>
                                </div>
                              </div>
                            </div>

                            <div className="col-span-2 flex flex-col items-center">
                              <ScoreSquare score={entry.criticScore} size="sm" />
                            </div>

                            <div className="col-span-2 flex flex-col items-center">
                              <ScoreSquare score={liveUserScore} size="sm" />
                            </div>
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* ==================== TAB 3: STAN WARS FEED ==================== */}
            {activeTab === 'stan_wars' && (
              <div className="space-y-4">
                <section className="bg-white border border-[#E2E5E9] rounded-lg p-4 sm:p-5">
                  <h1 className="text-xl font-extrabold text-[#111317] tracking-tight">
                    Live Stan Army Review Battles
                  </h1>
                  <p className="text-[12.5px] text-[#6B7280] mt-0.5">
                    Releases experiencing heavy 100/100 stan raids, rival review-bombing, and critic-vs-fan divides. Tap any thread to upvote, downvote, or weigh in.
                  </p>
                </section>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {stanWarsList.map((entry) => {
                    const { liveUserScore, totalRatings, mergedReviews } = getLiveUserStats(entry);
                    const gap = liveUserScore - entry.criticScore;
                    const topStan = mergedReviews.find((r) => r.faction === 'Stan') || mergedReviews[0];
                    const topRival = mergedReviews.find((r) => r.faction === 'Rival') || mergedReviews[1];

                    return (
                      <button
                        key={entry.key}
                        type="button"
                        onClick={() => setSelectedAlbumKey(entry.key)}
                        className={`text-left bg-white border rounded-lg p-4 space-y-3 hover:border-[#9CA3AF] transition-colors cursor-pointer ${
                          entry.isPlayer ? 'border-[#3B82F6]/60' : 'border-[#E2E5E9]'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <ArtworkThumb
                              src={entry.coverArt}
                              title={entry.title}
                              className="w-14 h-14 rounded-[4px] border border-[#E2E5E9]"
                            />
                            <div className="min-w-0">
                              <div className="text-[11px] font-bold text-[#DC2626] flex items-center gap-1">
                                <Flame size={12} /> War Intensity {entry.stanWarHeat}/100
                              </div>
                              <h3 className="text-[15px] font-extrabold text-[#111317] truncate">
                                {entry.title}
                              </h3>
                              <p className="text-[12px] text-[#5B626E] truncate">
                                {entry.artistName} · {formatNumber(totalRatings)} ratings
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <div className="text-center">
                              <ScoreSquare score={entry.criticScore} size="sm" />
                              <span className="text-[9px] font-bold text-[#6B7280] uppercase">Critic</span>
                            </div>
                            <div className="text-center">
                              <ScoreSquare score={liveUserScore} size="sm" />
                              <span className="text-[9px] font-bold text-[#6B7280] uppercase">User</span>
                            </div>
                          </div>
                        </div>

                        <div className="space-y-1.5 bg-[#FAFAFA] border border-[#ECEEF1] rounded-md p-2.5 text-[12px]">
                          {topStan && (
                            <div className="truncate text-[#1F2937]">
                              <span className="font-extrabold text-[#1D4ED8]">
                                {topStan.score}/100
                              </span>{' '}
                              <span className="font-semibold">@{topStan.authorHandle}:</span> “{topStan.text}”
                            </div>
                          )}
                          {topRival && (
                            <div className="truncate text-[#1F2937]">
                              <span className="font-extrabold text-[#DC2626]">
                                {topRival.score}/100
                              </span>{' '}
                              <span className="font-semibold">@{topRival.authorHandle}:</span> “{topRival.text}”
                            </div>
                          )}
                        </div>

                        <div className="flex items-center justify-between text-[11.5px] font-bold text-[#4B5563]">
                          <span>
                            Fan vs Critic Gap: {gap >= 0 ? `+${gap}` : gap} pts
                          </span>
                          <span className="inline-flex items-center gap-0.5 text-[#111317]">
                            Enter Thread <ChevronRight size={14} />
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* ==================== TAB 4: NEW RELEASES ==================== */}
            {activeTab === 'new_releases' && (
              <div className="space-y-4">
                <section className="bg-white border border-[#E2E5E9] rounded-lg p-4 sm:p-5">
                  <h1 className="text-xl font-extrabold text-[#111317] tracking-tight">
                    Latest Reviewed Releases
                  </h1>
                  <p className="text-[12.5px] text-[#6B7280] mt-0.5">
                    Recent album drops and singles scored by music critics and listeners.
                  </p>
                </section>

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                  {newReleasesList.map((entry) => {
                    const { liveUserScore } = getLiveUserStats(entry);
                    return (
                      <button
                        key={entry.key}
                        type="button"
                        onClick={() => setSelectedAlbumKey(entry.key)}
                        className="text-left bg-white border border-[#E2E5E9] hover:border-[#9CA3AF] rounded-lg overflow-hidden transition-colors cursor-pointer group flex flex-col"
                      >
                        <div className="relative aspect-square w-full bg-[#181B1F] overflow-hidden">
                          <ArtworkThumb
                            src={entry.coverArt}
                            title={entry.title}
                            className="w-full h-full group-hover:scale-[1.03] transition-transform duration-300"
                          />
                          {entry.mustHear && (
                            <div className="absolute top-2 left-2 bg-[#CC1C24] text-white text-[9px] font-extrabold uppercase tracking-wider px-1.5 py-0.5 rounded-[2px]">
                              Must-Hear
                            </div>
                          )}
                        </div>
                        <div className="p-3 flex-1 flex flex-col justify-between gap-2.5">
                          <div>
                            <h3 className="text-[13.5px] font-extrabold text-[#111317] truncate">
                              {entry.title}
                            </h3>
                            <p className="text-[12px] text-[#5B626E] truncate">
                              {entry.artistName}
                            </p>
                            <p className="text-[11px] text-[#9CA3AF] mt-0.5">
                              {entry.dateLabel}
                            </p>
                          </div>

                          <div className="flex items-center justify-between pt-2 border-t border-[#ECEEF1]">
                            <div className="flex items-center gap-1.5">
                              <ScoreSquare score={entry.criticScore} size="sm" />
                              <span className="text-[10px] font-bold text-[#6B7280] uppercase">
                                Critic
                              </span>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <ScoreSquare score={liveUserScore} size="sm" />
                              <span className="text-[10px] font-bold text-[#6B7280] uppercase">
                                User
                              </span>
                            </div>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
};

export default AOTYApp;
