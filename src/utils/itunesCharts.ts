import { ArtistProfile, Genre, ReleaseType, Song, Tweet } from '../../types';
import {
  APPLE_MUSIC_TWEET_LOGO,
  CHART_DATA_AVATAR,
  REAL_ARTISTS,
  getAIChartCoverArt,
  getAlbumCoverArt,
  getSongCoverArt,
} from '../../constants';
import { isSameArtistName } from './aiChartEngine';

export interface ItunesPriceTier {
  price: number;
  label: string;
  tag: string;
  isDiscount: boolean;
}

export const ITUNES_SINGLE_PRICE_TIERS: ItunesPriceTier[] = [
  { price: 0.69, label: '$0.69', tag: 'Discount Sale', isDiscount: true },
  { price: 0.99, label: '$0.99', tag: 'Catalog Price', isDiscount: false },
  { price: 1.29, label: '$1.29', tag: 'Standard Hit', isDiscount: false },
  { price: 1.99, label: '$1.99', tag: 'Deluxe Cut', isDiscount: false },
];

export const ITUNES_ALBUM_PRICE_TIERS: ItunesPriceTier[] = [
  { price: 4.99, label: '$4.99', tag: 'Flash Sale', isDiscount: true },
  { price: 5.99, label: '$5.99', tag: 'Discount', isDiscount: true },
  { price: 6.99, label: '$6.99', tag: 'EP / Mid-Price', isDiscount: false },
  { price: 7.99, label: '$7.99', tag: 'Promo LP', isDiscount: true },
  { price: 9.99, label: '$9.99', tag: 'Standard LP', isDiscount: false },
  { price: 11.99, label: '$11.99', tag: 'New Release', isDiscount: false },
  { price: 13.99, label: '$13.99', tag: 'Deluxe LP', isDiscount: false },
];

export type ItunesRegion = 'USA' | 'Worldwide' | 'UK';

export interface ItunesChartEntry {
  id: string;
  rank: number;
  movement: number;
  isNew: boolean;
  title: string;
  artistName: string;
  albumTitle: string;
  genre: string;
  coverArt: string;
  price: number;
  originalPrice: number;
  isDiscounted: boolean;
  isExplicit: boolean;
  isPlayer: boolean;
  playerSong?: Song;
  playerAlbum?: {
    title: string;
    cover: string | null;
    sales: number;
    type: ReleaseType;
    year: number;
    trackCount: number;
    songs: Song[];
  };
  dailySales: number;
  totalSales: number;
}

const DEFAULT_FALLBACK_COVER =
  'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=300';

const ARTIST_GENRE_HINTS: Record<string, string> = {
  'Taylor Swift': 'Pop',
  'Sabrina Carpenter': 'Pop',
  'Ariana Grande': 'Pop',
  'Billie Eilish': 'Alternative',
  'Chappell Roan': 'Pop',
  'Dua Lipa': 'Pop',
  'Olivia Rodrigo': 'Pop',
  'Charli XCX': 'Pop',
  'Miley Cyrus': 'Pop',
  'Benson Boone': 'Pop',
  'Zara Larsson': 'Pop',
  'Madison Beer': 'Pop',
  'Bebe Rexha': 'Pop',
  'Conan Gray': 'Pop',
  'ROSÉ & Bruno Mars': 'Pop',
  'Kendrick Lamar': 'Hip-Hop/Rap',
  'Drake': 'Hip-Hop/Rap',
  'Future & Metro Boomin': 'Hip-Hop/Rap',
  'Cardi B': 'Hip-Hop/Rap',
  'Megan Thee Stallion': 'Hip-Hop/Rap',
  'Lizzo': 'Pop',
  'Doja Cat': 'Hip-Hop/Rap',
  'Ice Spice': 'Hip-Hop/Rap',
  'GloRilla': 'Hip-Hop/Rap',
  'Sexxy Red': 'Hip-Hop/Rap',
  'Sexyy Red': 'Hip-Hop/Rap',
  'Saweetie': 'Hip-Hop/Rap',
  'Tommy Richman': 'Hip-Hop/Rap',
  'Missy Elliott': 'Hip-Hop/Rap',
  'City Girls': 'Hip-Hop/Rap',
  'SZA': 'R&B/Soul',
  'The Weeknd': 'R&B/Soul',
  'Chris Brown': 'R&B/Soul',
  'Tyla': 'R&B/Soul',
  'Kehlani': 'R&B/Soul',
  'Kali Uchis': 'R&B/Soul',
  'Chxrry': 'R&B/Soul',
  'Chxrry22': 'R&B/Soul',
  'pinkpantheress': 'Pop',
  'Post Malone': 'Country',
  'Hozier': 'Alternative',
  'Noah Kahan': 'Alternative',
  'Teddy Swims': 'R&B/Soul',
  'Linkin Park': 'Rock',
  'Twenty One Pilots': 'Alternative',
  'Morgan Wallen': 'Country',
  'Luke Combs': 'Country',
  'Zach Bryan': 'Country',
  'Shaboozey': 'Country',
  'Jelly Roll': 'Country',
  'Beyoncé': 'Pop',
  'Bad Bunny': 'Latin',
  'Karol G': 'Latin',
  'Shakira': 'Latin',
};

const ARTIST_POPULARITY_BOOST: Record<string, number> = {
  'Sabrina Carpenter': 96,
  'Taylor Swift': 98,
  'Kendrick Lamar': 95,
  'Billie Eilish': 94,
  'Chappell Roan': 92,
  'Ariana Grande': 93,
  'ROSÉ & Bruno Mars': 95,
  'The Weeknd': 93,
  'Post Malone': 92,
  'SZA': 90,
  'Drake': 91,
  'Teddy Swims': 89,
  'Benson Boone': 88,
  'Hozier': 87,
  'Olivia Rodrigo': 88,
  'Doja Cat': 87,
  'Dua Lipa': 86,
  'Charli XCX': 87,
  'Morgan Wallen': 96,
  'Tyla': 85,
  'Chris Brown': 85,
  'Megan Thee Stallion': 84,
  'Cardi B': 84,
  'GloRilla': 83,
  'Miley Cyrus': 85,
  'Noah Kahan': 84,
};

function deterministicHash(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h >>> 0);
}

export function isProjectReleaseType(releaseType?: ReleaseType): boolean {
  return (
    releaseType === ReleaseType.ALBUM ||
    releaseType === ReleaseType.EP ||
    releaseType === ReleaseType.MIXTAPE ||
    releaseType === ReleaseType.DELUXE ||
    releaseType === ReleaseType.RE_UP ||
    releaseType === ReleaseType.LIVE_ALBUM ||
    releaseType === ReleaseType.COMPILATION ||
    releaseType === ReleaseType.COLLAB_ALBUM
  );
}

export function getProjectFormatLabel(releaseType?: ReleaseType): string {
  switch (releaseType) {
    case ReleaseType.MIXTAPE:
      return 'mixtape';
    case ReleaseType.EP:
      return 'EP';
    case ReleaseType.DELUXE:
    case ReleaseType.RE_UP:
      return 'deluxe album';
    case ReleaseType.LIVE_ALBUM:
      return 'live album';
    case ReleaseType.COMPILATION:
      return 'compilation';
    case ReleaseType.COLLAB_ALBUM:
      return 'collab album';
    default:
      return 'album';
  }
}

export function getItunesChartRankKey(
  category: 'songs' | 'albums',
  region: ItunesRegion,
  genreFilter: string,
  entryId: string
): string {
  return `${category}:${region}:${genreFilter}:${entryId}`;
}

export function normalizeItunesGenre(genre?: string | Genre): string {
  const g = String(genre || 'Pop').toLowerCase();
  if (g.includes('rap') || g.includes('hip')) return 'Hip-Hop/Rap';
  if (g.includes('r&b') || g.includes('soul')) return 'R&B/Soul';
  if (g.includes('country')) return 'Country';
  if (g.includes('rock') || g.includes('metal')) return 'Rock';
  if (g.includes('alt') || g.includes('indie')) return 'Alternative';
  if (g.includes('latin')) return 'Latin';
  if (g.includes('dance') || g.includes('elec')) return 'Electronic';
  if (g.includes('k-pop') || g.includes('kpop')) return 'K-Pop';
  return 'Pop';
}

export function getEffectiveSongItunesPrice(
  song?: Song | null,
  _artist?: ArtistProfile | null
): { price: number; originalPrice: number; isDiscounted: boolean } {
  if (!song) return { price: 1.29, originalPrice: 1.29, isDiscounted: false };
  const standard = 1.29;
  const price = typeof song.itunesPrice === 'number' && song.itunesPrice > 0 ? song.itunesPrice : standard;
  const originalPrice =
    typeof song.itunesOriginalPrice === 'number' && song.itunesOriginalPrice > 0
      ? song.itunesOriginalPrice
      : standard;
  const isDiscounted = Boolean(song.isItunesDiscounted || price < originalPrice);
  return { price, originalPrice, isDiscounted };
}

export function getEffectiveAlbumItunesPrice(
  albumTitle: string,
  artist?: ArtistProfile | null,
  releaseType?: ReleaseType
): { price: number; originalPrice: number; isDiscounted: boolean } {
  const defaultStandard = releaseType === ReleaseType.EP ? 6.99 : 9.99;
  const entry = artist?.albumItunesPrices?.[albumTitle];
  if (!entry || typeof entry.price !== 'number' || entry.price <= 0) {
    return { price: defaultStandard, originalPrice: defaultStandard, isDiscounted: false };
  }
  const originalPrice =
    typeof entry.originalPrice === 'number' && entry.originalPrice > 0
      ? entry.originalPrice
      : defaultStandard;
  const isDiscounted = Boolean(entry.isDiscounted || entry.price < originalPrice);
  return { price: entry.price, originalPrice, isDiscounted };
}

export function generateItunesPriceChartDataTweet(
  artist: ArtistProfile,
  params: {
    type: 'song' | 'album';
    title: string;
    coverArt: string | null;
    newPrice: number;
    originalPrice: number;
    isDiscount: boolean;
    memberId?: string | null;
    customArtistName?: string;
    customArtistPic?: string | null;
  }
): Tweet {
  const displayArtistName = params.customArtistName || artist.name;
  const artistPic =
    params.customArtistPic ||
    artist.profilePic ||
    artist.headerPic ||
    DEFAULT_FALLBACK_COVER;
  const coverPic =
    params.coverArt ||
    artist.headerPic ||
    artist.profilePic ||
    DEFAULT_FALLBACK_COVER;

  const isDiscountAction = params.isDiscount || params.newPrice < params.originalPrice;
  const followers = artist.stats?.twitterFollowers || artist.stats?.followers || 50000;
  const engagementScale = Math.max(1, Math.log10(Math.max(10000, followers)) - 3);
  const likes = Math.floor((isDiscountAction ? 2800 : 1400) * engagementScale + Math.random() * 1400);

  const labelType = params.type === 'album' ? 'album' : 'single';
  const content = isDiscountAction
    ? `🚨 "${params.title}" by ${displayArtistName} has been discounted to $${params.newPrice.toFixed(2)} on US iTunes (down from $${params.originalPrice.toFixed(2)}).`
    : `"${params.title}" (${labelType}) by ${displayArtistName} is now priced at $${params.newPrice.toFixed(2)} on iTunes.`;

  return {
    id: `cd-itunes-price-${params.type}-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
    authorHandle: 'chartdata',
    authorName: 'chart data',
    authorAvatar: CHART_DATA_AVATAR,
    content,
    timestamp: 'Just now',
    likes,
    retweets: Math.floor(likes / 5),
    replies: Math.floor(likes / 18),
    views: likes * 24,
    isVerified: true,
    media: artistPic,
    headerMedia: coverPic,
    memberId: params.memberId || undefined,
  };
}

export function buildItunesTopCharts(
  artist: ArtistProfile,
  category: 'songs' | 'albums',
  region: ItunesRegion,
  genreFilter: string = 'All'
): ItunesChartEntry[] {
  const totalDay =
    (artist.currentYear || 2026) * 365 +
    (artist.currentMonth || 0) * 30 +
    (artist.currentDay || 1);
  const regionBias = region === 'USA' ? 11 : region === 'UK' ? 29 : 47;

  const releasedSongs = (artist.songs || []).filter((s) => s.status === 'Released');
  const rawEntries: Array<Omit<ItunesChartEntry, 'rank'> & { score: number }> = [];

  if (category === 'songs') {
    // 1. Player Released Songs
    releasedSongs.forEach((song) => {
      const { price, originalPrice, isDiscounted } = getEffectiveSongItunesPrice(song, artist);
      const albumPricing = song.projectTitle
        ? getEffectiveAlbumItunesPrice(song.projectTitle, artist, song.releaseType)
        : null;
      const latestItunesGain =
        song.dailyItunesSalesGains && song.dailyItunesSalesGains.length > 0
          ? song.dailyItunesSalesGains[song.dailyItunesSalesGains.length - 1]
          : 0;
      const regionalFactor =
        region === 'USA'
          ? (song.usaSales || 0) * 0.65 + latestItunesGain * 16
          : region === 'UK'
          ? (song.ukSales || 0) * 0.8 + latestItunesGain * 11
          : (song.itunesSales || 0) * 0.35 + latestItunesGain * 15;

      const discountBoost = isDiscounted
        ? 4200
        : price <= 0.99
        ? 900
        : albumPricing?.isDiscounted
        ? 1100
        : price >= 1.99
        ? -450
        : 0;
      const recentStreamPulse =
        song.dailyStreamGains && song.dailyStreamGains.length > 0
          ? song.dailyStreamGains[song.dailyStreamGains.length - 1] * 0.0025
          : 0;

      const score = Math.max(
        10,
        regionalFactor + recentStreamPulse + (song.itunesSales || 0) * 0.25 + discountBoost
      );

      const songArtist =
        song.artistName ||
        (song.featuredArtists && song.featuredArtists.length > 0
          ? `${artist.name} feat. ${song.featuredArtists.join(', ')}`
          : artist.name);

      rawEntries.push({
        id: `player-song-${song.id}`,
        movement: 0,
        isNew: (song.dailyItunesSalesGains?.length || 0) <= 2,
        title: song.title,
        artistName: songArtist,
        albumTitle: song.projectTitle || `${song.title} - Single`,
        genre: normalizeItunesGenre(song.genre),
        coverArt:
          song.coverArt ||
          song.originalCoverArt ||
          artist.profilePic ||
          DEFAULT_FALLBACK_COVER,
        price,
        originalPrice,
        isDiscounted,
        isExplicit: Boolean(song.isExplicit),
        isPlayer: true,
        playerSong: song,
        dailySales: Math.max(latestItunesGain, isDiscounted ? 180 : 0),
        totalSales: song.itunesSales || 0,
        score,
      });
    });

    // 2. Real Artist Catalog Songs (deduplicated across aliases like Sexxy Red / Sexyy Red)
    const seenSongKeys = new Set<string>();
    REAL_ARTISTS.forEach((realArtist) => {
      const canonicalName =
        realArtist.name === 'Sexxy Red'
          ? 'Sexyy Red'
          : realArtist.name === 'Chxrry22'
          ? 'Chxrry'
          : realArtist.name;
      if (isSameArtistName(canonicalName, artist.name)) return;
      const artistPop = ARTIST_POPULARITY_BOOST[canonicalName] || 76;
      const genre = ARTIST_GENRE_HINTS[canonicalName] || 'Pop';

      (realArtist.songs || []).forEach((songTitle, songIdx) => {
        const key = `${canonicalName.toLowerCase()}::${songTitle.toLowerCase()}`;
        if (seenSongKeys.has(key)) return;
        seenSongKeys.add(key);

        const seed = `${canonicalName}:${songTitle}:${regionBias}`;
        const baseHash = deterministicHash(seed);
        const dayWave =
          Math.sin((totalDay + (baseHash % 23)) * 0.45) * 950 +
          Math.cos((totalDay * 0.2 + songIdx) * 0.9) * 650;

        // Top lead singles stay higher; deeper tracks rank further down
        const leadBonus = Math.max(0, (4 - songIdx) * 1450);
        const isOnSale = (baseHash + Math.floor(totalDay / 5)) % 17 === 0;
        const price = isOnSale ? 0.69 : songIdx < 3 ? 1.29 : baseHash % 3 === 0 ? 0.99 : 1.29;
        const originalPrice = isOnSale ? 1.29 : price;

        // Regional flavor weights
        let regionWeight = 1.0;
        if (region === 'USA' && (genre === 'Country' || genre === 'Hip-Hop/Rap')) regionWeight = 1.18;
        if (region === 'UK' && (canonicalName === 'Dua Lipa' || canonicalName === 'Charli XCX' || canonicalName === 'pinkpantheress' || canonicalName === 'Central Cee')) regionWeight = 1.25;

        const score =
          (artistPop * 95 + leadBonus + (baseHash % 3200) + dayWave + (isOnSale ? 1300 : 0)) *
          regionWeight;

        const prevDayWave =
          Math.sin((totalDay - 1 + (baseHash % 23)) * 0.45) * 950 +
          Math.cos(((totalDay - 1) * 0.2 + songIdx) * 0.9) * 650;
        const prevScore =
          (artistPop * 95 + leadBonus + (baseHash % 3200) + prevDayWave + (isOnSale ? 1300 : 0)) *
          regionWeight;

        const movement = score > prevScore + 180 ? ((baseHash % 5) + 1) : score < prevScore - 180 ? -((baseHash % 4) + 1) : 0;

        rawEntries.push({
          id: `real-song-${canonicalName}-${songTitle}`,
          movement,
          isNew: (baseHash + totalDay) % 41 === 0,
          title: songTitle,
          artistName: canonicalName,
          albumTitle: realArtist.albums?.[0] || `${songTitle} - Single`,
          genre,
          coverArt: getAIChartCoverArt(canonicalName, APPLE_MUSIC_TWEET_LOGO, songTitle, false),
          price,
          originalPrice,
          isDiscounted: isOnSale,
          isExplicit: genre === 'Hip-Hop/Rap' || baseHash % 4 === 0,
          isPlayer: false,
          dailySales: Math.max(120, Math.floor(score * 0.85)),
          totalSales: Math.floor(score * 45),
          score,
        });
      });
    });
  } else {
    // ALBUMS CHART
    // 1. Player Released Albums / EPs
    const albumGroups: Record<
      string,
      {
        title: string;
        cover: string | null;
        sales: number;
        usaSales: number;
        ukSales: number;
        latestGain: number;
        type: ReleaseType;
        year: number;
        genre: string;
        songs: Song[];
      }
    > = {};

    releasedSongs.forEach((s) => {
      if (isProjectReleaseType(s.releaseType)) {
        const projectTitle = (s.projectTitle || '').trim() || s.title;
        if (!albumGroups[projectTitle]) {
          albumGroups[projectTitle] = {
            title: projectTitle,
            cover: s.coverArt || s.originalCoverArt || null,
            sales: 0,
            usaSales: 0,
            ukSales: 0,
            latestGain: 0,
            type: s.releaseType || ReleaseType.ALBUM,
            year: s.releaseDate?.year || artist.currentYear || 2026,
            genre: normalizeItunesGenre(s.genre),
            songs: [],
          };
        }
        const g = albumGroups[projectTitle];
        g.songs.push(s);
        g.sales += s.itunesSales || 0;
        g.usaSales += s.usaSales || 0;
        g.ukSales += s.ukSales || 0;
        if (s.dailyItunesSalesGains && s.dailyItunesSalesGains.length > 0) {
          g.latestGain += s.dailyItunesSalesGains[s.dailyItunesSalesGains.length - 1];
        }
      }
    });

    Object.values(albumGroups).forEach((alb) => {
      const { price, originalPrice, isDiscounted } = getEffectiveAlbumItunesPrice(
        alb.title,
        artist,
        alb.type
      );
      const regionalUnits =
        region === 'USA'
          ? alb.usaSales * 0.35 + alb.latestGain * 8
          : region === 'UK'
          ? alb.ukSales * 0.45 + alb.latestGain * 6
          : alb.sales * 0.25 + alb.latestGain * 8;
      const discountBoost = isDiscounted ? 4800 : price <= 6.99 ? 1200 : price >= 13.99 ? -400 : 0;
      const score = Math.max(20, regionalUnits + alb.sales * 0.2 + discountBoost);

      rawEntries.push({
        id: `player-album-${alb.title}`,
        movement: 0,
        isNew: alb.songs.some((s) => (s.dailyItunesSalesGains?.length || 0) <= 3),
        title: alb.title,
        artistName: artist.name,
        albumTitle: alb.title,
        genre: alb.genre,
        coverArt: alb.cover || artist.profilePic || DEFAULT_FALLBACK_COVER,
        price,
        originalPrice,
        isDiscounted,
        isExplicit: alb.songs.some((s) => s.isExplicit),
        isPlayer: true,
        playerAlbum: {
          title: alb.title,
          cover: alb.cover,
          sales: alb.sales,
          type: alb.type,
          year: alb.year,
          trackCount: alb.songs.length,
          songs: alb.songs,
        },
        dailySales: Math.max(alb.latestGain, isDiscounted ? 120 : 0),
        totalSales: alb.sales,
        score,
      });
    });

    // 2. Real Artist Albums
    const seenAlbumKeys = new Set<string>();
    REAL_ARTISTS.forEach((realArtist) => {
      const canonicalName =
        realArtist.name === 'Sexxy Red'
          ? 'Sexyy Red'
          : realArtist.name === 'Chxrry22'
          ? 'Chxrry'
          : realArtist.name;
      if (isSameArtistName(canonicalName, artist.name)) return;
      const artistPop = ARTIST_POPULARITY_BOOST[canonicalName] || 76;
      const genre = ARTIST_GENRE_HINTS[canonicalName] || 'Pop';

      (realArtist.albums || []).forEach((albumTitle, albIdx) => {
        const key = `${canonicalName.toLowerCase()}::${albumTitle.toLowerCase()}`;
        if (seenAlbumKeys.has(key)) return;
        seenAlbumKeys.add(key);

        const seed = `album:${canonicalName}:${albumTitle}:${regionBias}`;
        const baseHash = deterministicHash(seed);
        const dayWave =
          Math.sin((totalDay + (baseHash % 19)) * 0.35) * 900 +
          Math.cos((totalDay * 0.15 + albIdx) * 0.8) * 600;
        const leadBonus = albIdx === 0 ? 3200 : albIdx === 1 ? 1400 : 0;
        const isOnSale = (baseHash + Math.floor(totalDay / 6)) % 13 === 0;
        const standardPrice = albIdx === 0 ? 11.99 : 9.99;
        const price = isOnSale ? (baseHash % 2 === 0 ? 4.99 : 5.99) : standardPrice;

        let regionWeight = 1.0;
        if (region === 'USA' && (genre === 'Country' || genre === 'Hip-Hop/Rap')) regionWeight = 1.15;
        if (region === 'UK' && (canonicalName === 'Dua Lipa' || canonicalName === 'Charli XCX')) regionWeight = 1.22;

        const score =
          (artistPop * 92 + leadBonus + (baseHash % 2800) + dayWave + (isOnSale ? 1500 : 0)) *
          regionWeight;
        const movement = (baseHash + totalDay) % 5 === 0 ? ((baseHash % 4) + 1) : (baseHash + totalDay) % 7 === 0 ? -((baseHash % 3) + 1) : 0;

        rawEntries.push({
          id: `real-album-${canonicalName}-${albumTitle}`,
          movement,
          isNew: (baseHash + totalDay) % 37 === 0,
          title: albumTitle,
          artistName: canonicalName,
          albumTitle,
          genre,
          coverArt: getAIChartCoverArt(canonicalName, APPLE_MUSIC_TWEET_LOGO, albumTitle, true),
          price,
          originalPrice: standardPrice,
          isDiscounted: isOnSale,
          isExplicit: genre === 'Hip-Hop/Rap' || baseHash % 3 === 0,
          isPlayer: false,
          dailySales: Math.max(85, Math.floor(score * 0.4)),
          totalSales: Math.floor(score * 25),
          score,
        });
      });
    });
  }

  const filtered =
    genreFilter === 'All'
      ? rawEntries
      : rawEntries.filter((e) => e.genre.toLowerCase() === genreFilter.toLowerCase());

  filtered.sort((a, b) => b.score - a.score);

  return filtered.slice(0, 100).map((entry, idx) => {
    const rank = idx + 1;
    if (entry.isPlayer) {
      const rankKey = getItunesChartRankKey(category, region, genreFilter, entry.id);
      const prevRank = artist.lastItunesChartRanks?.[rankKey];
      if (typeof prevRank === 'number' && prevRank > 0) {
        return {
          ...entry,
          rank,
          movement: prevRank - rank,
          isNew: false,
        };
      }
    }
    return {
      ...entry,
      rank,
    };
  });
}

interface ChartPlacementSummary {
  chartLabel: string;
  rank: number;
  prevRank?: number;
}

export function evaluateDailyItunesChartUpdates(params: {
  nextArtist: ArtistProfile;
  prevArtist: ArtistProfile;
  totalDaysElapsed: number;
  getMemberIdForSong?: (title: string) => string | undefined;
  getArtistLabelForSong?: (title: string) => string;
}): { tweets: Tweet[]; nextChartRanks: Record<string, number> } {
  const {
    nextArtist,
    prevArtist,
    totalDaysElapsed,
    getMemberIdForSong,
    getArtistLabelForSong,
  } = params;

  const releasedNext = (nextArtist.songs || []).filter((s) => s.status === 'Released');
  const nextChartRanks: Record<string, number> = {};

  if (releasedNext.length === 0) {
    return { tweets: [], nextChartRanks };
  }

  const prevSavedRanks = prevArtist.lastItunesChartRanks || {};
  const playerGenres = Array.from(
    new Set(releasedNext.map((s) => normalizeItunesGenre(s.genre)))
  );

  // Evaluate all iTunes charts: USA, Worldwide, UK (Songs & Albums/EPs/Mixtapes) + US Genre charts
  const chartsToCheck: Array<{
    category: 'songs' | 'albums';
    region: ItunesRegion;
    genre: string;
    label: string;
  }> = [
    { category: 'songs', region: 'USA', genre: 'All', label: 'US iTunes Songs' },
    { category: 'songs', region: 'Worldwide', genre: 'All', label: 'Worldwide iTunes Songs' },
    { category: 'songs', region: 'UK', genre: 'All', label: 'UK iTunes Songs' },
    { category: 'albums', region: 'USA', genre: 'All', label: 'US iTunes Albums' },
    { category: 'albums', region: 'Worldwide', genre: 'All', label: 'Worldwide iTunes Albums' },
    { category: 'albums', region: 'UK', genre: 'All', label: 'UK iTunes Albums' },
  ];

  playerGenres.forEach((g) => {
    chartsToCheck.push({
      category: 'songs',
      region: 'USA',
      genre: g,
      label: `US iTunes ${g} Songs`,
    });
    chartsToCheck.push({
      category: 'albums',
      region: 'USA',
      genre: g,
      label: `US iTunes ${g} Albums`,
    });
  });

  // Track placements grouped by player entry id (song or album/mixtape/ep)
  const itemPlacements = new Map<
    string,
    {
      entry: ItunesChartEntry;
      category: 'songs' | 'albums';
      placements: ChartPlacementSummary[];
    }
  >();

  chartsToCheck.forEach(({ category, region, genre, label }) => {
    const chartToday = buildItunesTopCharts(nextArtist, category, region, genre);
    let prevChartCache: ItunesChartEntry[] | null = null;

    chartToday.forEach((entry) => {
      if (!entry.isPlayer) return;
      const rankKey = getItunesChartRankKey(category, region, genre, entry.id);
      nextChartRanks[rankKey] = entry.rank;

      let prevRank = prevSavedRanks[rankKey];
      if (typeof prevRank !== 'number') {
        // Fallback to yesterday's computed rank if this release already existed yesterday
        const existedYesterday =
          category === 'songs'
            ? Boolean(
                entry.playerSong &&
                  (prevArtist.songs || []).some(
                    (s) => s.id === entry.playerSong?.id && s.status === 'Released'
                  )
              )
            : Boolean(
                entry.playerAlbum &&
                  (prevArtist.songs || []).some(
                    (s) =>
                      s.status === 'Released' &&
                      isProjectReleaseType(s.releaseType) &&
                      ((s.projectTitle || '').trim() || s.title) === entry.playerAlbum?.title
                  )
              );

        if (existedYesterday) {
          if (!prevChartCache) {
            prevChartCache = buildItunesTopCharts(prevArtist, category, region, genre);
          }
          const prevMatch = prevChartCache.find((pe) => pe.id === entry.id);
          if (prevMatch) {
            prevRank = prevMatch.rank;
          }
        }
      }

      if (!itemPlacements.has(entry.id)) {
        itemPlacements.set(entry.id, {
          entry,
          category,
          placements: [],
        });
      }

      itemPlacements.get(entry.id)!.placements.push({
        chartLabel: label,
        rank: entry.rank,
        prevRank,
      });
    });
  });

  const generatedTweets: Tweet[] = [];
  const existingTweetIds = new Set((prevArtist.tweets || []).map((t) => t.id));
  const followers = nextArtist.stats?.twitterFollowers || nextArtist.stats?.followers || 50000;
  const engagementScale = Math.max(1, Math.log10(Math.max(10000, followers)) - 3);

  itemPlacements.forEach(({ entry, category, placements }) => {
    if (placements.length === 0) return;

    const safeId = entry.id.replace(/[^a-zA-Z0-9_-]/g, '-');
    const tweetId = `cd-itunes-daily-${safeId}-${totalDaysElapsed}`;
    if (existingTweetIds.has(tweetId)) return;

    // Resolve artist identity & imagery (supports solo members)
    const refSong =
      category === 'songs'
        ? entry.playerSong
        : entry.playerAlbum?.songs?.[0];
    const memberId = refSong
      ? (getMemberIdForSong ? getMemberIdForSong(refSong.title) : undefined) || refSong.memberId
      : undefined;
    const member = (nextArtist.groupMembers || []).find(
      (m) => m.id === memberId || (refSong?.artistName && m.name === refSong.artistName)
    );
    const displayArtistName =
      refSong?.isPlayerFeature && getArtistLabelForSong
        ? getArtistLabelForSong(refSong.title)
        : member?.name || refSong?.artistName || nextArtist.name;

    const artistPic =
      member?.avatar ||
      nextArtist.profilePic ||
      nextArtist.headerPic ||
      DEFAULT_FALLBACK_COVER;
    const coverPic =
      entry.coverArt ||
      refSong?.originalCoverArt ||
      refSong?.coverArt ||
      artistPic;

    const projectFormat =
      category === 'albums'
        ? getProjectFormatLabel(entry.playerAlbum?.type)
        : 'song';

    const formatMovementText = (p: ChartPlacementSummary, isSingleLine: boolean): string => {
      if (typeof p.prevRank !== 'number') {
        return isSingleLine
          ? `debuts at #${p.rank}`
          : `#${p.rank} (NEW entry)`;
      }
      const diff = p.prevRank - p.rank;
      if (diff > 0) {
        const spotWord = diff === 1 ? 'spot' : 'spots';
        return isSingleLine
          ? `rises ${diff} ${spotWord} to #${p.rank} (up from #${p.prevRank} yesterday)`
          : `#${p.rank} (▲ rising ${diff} ${spotWord} from #${p.prevRank} yesterday)`;
      }
      if (diff < 0) {
        const drop = Math.abs(diff);
        const spotWord = drop === 1 ? 'spot' : 'spots';
        return isSingleLine
          ? `falls ${drop} ${spotWord} to #${p.rank} (down from #${p.prevRank} yesterday)`
          : `#${p.rank} (▼ fallen ${drop} ${spotWord} from #${p.prevRank} yesterday)`;
      }
      return isSingleLine
        ? `holds steady at #${p.rank} (same as yesterday)`
        : `#${p.rank} (— steady from #${p.prevRank} yesterday)`;
    };

    let content = '';
    if (placements.length === 1) {
      const only = placements[0];
      const moveClause = formatMovementText(only, true);
      content =
        category === 'songs'
          ? `“${entry.title}” by ${displayArtistName} ${moveClause} on the ${only.chartLabel} chart.`
          : `${displayArtistName}’s ${projectFormat} “${entry.title}” ${moveClause} on the ${only.chartLabel} chart.`;
    } else {
      const lines = placements.map(
        (p) => `• ${p.chartLabel}: ${formatMovementText(p, false)}`
      );
      const header =
        category === 'songs'
          ? `“${entry.title}” by ${displayArtistName} on iTunes Charts today:`
          : `${displayArtistName}’s ${projectFormat} “${entry.title}” on iTunes Charts today:`;
      content = `${header}\n\n${lines.join('\n')}`;
    }

    const bestRank = Math.min(...placements.map((p) => p.rank));
    const rankBonus = Math.max(200, (101 - bestRank) * 45);
    const likes = Math.floor((1200 + rankBonus) * engagementScale + Math.random() * 800);

    generatedTweets.push({
      id: tweetId,
      authorHandle: 'chartdata',
      authorName: 'chart data',
      authorAvatar: CHART_DATA_AVATAR,
      content,
      timestamp: 'Just now',
      likes,
      retweets: Math.floor(likes / 5),
      replies: Math.floor(likes / 20),
      views: likes * 25,
      isVerified: true,
      media: artistPic,
      headerMedia: coverPic,
      memberId: member?.id || memberId,
    });
  });

  return { tweets: generatedTweets, nextChartRanks };
}

