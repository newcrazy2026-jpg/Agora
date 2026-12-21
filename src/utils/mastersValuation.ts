import { Song, ArtistProfile } from '../../types';

export interface MasterBuybackValuation {
  songId: string;
  songTitle: string;
  totalStreams: number;
  fairPrice: number;
  isAlreadyOwned: boolean;
}

/**
 * Calculates a fair, balanced market price to buy back an individual song's master recording.
 * Based on lifetime streaming volume, recent chart success, and Grammy accolades.
 * Scaled so small tracks are very accessible ($18k-$35k) and mega-hits are valuable ($1M-$5M),
 * without ever becoming impossibly overpriced.
 */
export function calculateSongMasterPrice(song: Song, artist: ArtistProfile): number {
  if (song.isMasterOwned) return 0;
  
  const totalStreams = (song.streams || 0) + 
                       (song.appleMusicStreams || 0) + 
                       (song.amazonMusicStreams || 0) + 
                       (song.youtubeMusicStreams || 0) + 
                       (song.soundCloudStreams || 0);

  // Accessible base studio recovery floor
  const baseCost = 20000;
  
  // Value per lifetime stream (~$0.005 per stream represents ~10-12x annual streaming master dividends)
  const streamValue = Math.floor(totalStreams * 0.005);
  
  // Hit multipliers
  let hitMultiplier = 1.0;
  
  // Billboard #1 Hit bonus (+35%)
  const isHot100No1 = artist.billboardHistory?.some(b => 
    b.entries?.some(e => e.isPlayer && (e.songId === song.id || e.title?.toLowerCase() === song.title.toLowerCase()) && e.peak === 1)
  );
  if (isHot100No1) hitMultiplier += 0.35;
  
  // Billboard 200 #1 Album track (+20%)
  const isBb200No1 = Boolean(song.projectTitle && artist.billboard200History?.some(b => 
    b.entries?.some(e => e.isPlayer && e.title?.toLowerCase() === song.projectTitle?.toLowerCase() && e.peak === 1)
  ));
  if (isBb200No1) hitMultiplier += 0.20;
  
  // Grammy Winner (+40%)
  const isGrammyWinner = artist.grammyHistory?.some(g => 
    g.isWinner && (g.workTitle?.toLowerCase() === song.title.toLowerCase() || (song.projectTitle && g.workTitle?.toLowerCase() === song.projectTitle.toLowerCase()))
  );
  if (isGrammyWinner) hitMultiplier += 0.40;
  
  let rawPrice = (baseCost + streamValue) * hitMultiplier;

  // Collab Project adjustment: Player only buys back their share of the master recording
  const isCollab = song.isCollabAlbum || (song.collabAlbumArtists && song.collabAlbumArtists.length > 0);
  if (isCollab) {
    const collabShare = song.collabMasterSplit !== undefined ? (song.collabMasterSplit / 100) : (1 / (1 + (song.collabAlbumArtists?.length || 1)));
    rawPrice *= collabShare;
  }
  
  // Soft compression for massive smashes so individual songs never exceed $7.5M
  if (rawPrice > 4000000) {
    rawPrice = 4000000 + (rawPrice - 4000000) * 0.35;
  }
  
  // Minimum $18,000, maximum $7,500,000 for single song
  const finalPrice = Math.max(18000, Math.min(7500000, Math.round(rawPrice / 1000) * 1000));
  return finalPrice;
}

/**
 * Calculates fair bundle price to buy back an entire album's master recordings with an 18% bundle discount.
 */
export function calculateAlbumMasterPrice(albumTitle: string, songs: Song[], artist: ArtistProfile): {
  albumTitle: string;
  totalSongs: number;
  unownedSongs: Song[];
  fullPrice: number;
  discountedPrice: number;
  allOwned: boolean;
} {
  const albumSongs = songs.filter(s => s.projectTitle === albumTitle);
  const unowned = albumSongs.filter(s => !s.isMasterOwned);
  
  if (unowned.length === 0) {
    return {
      albumTitle,
      totalSongs: albumSongs.length,
      unownedSongs: [],
      fullPrice: 0,
      discountedPrice: 0,
      allOwned: true,
    };
  }

  const individualTotal = unowned.reduce((sum, s) => sum + calculateSongMasterPrice(s, artist), 0);
  // 18% bundle discount for buying whole album masters at once
  const discounted = Math.round((individualTotal * 0.82) / 1000) * 1000;

  return {
    albumTitle,
    totalSongs: albumSongs.length,
    unownedSongs: unowned,
    fullPrice: individualTotal,
    discountedPrice: Math.max(30000, discounted),
    allOwned: false,
  };
}

/**
 * Calculates fair market price to buy back all master recordings in the entire catalog.
 * Features a 25% catalog buyback discount, capped at a maximum of $50M as requested.
 */
export function calculateCatalogMasterPrice(songs: Song[], artist: ArtistProfile): {
  totalUnownedCount: number;
  totalSongsCount: number;
  totalValuation: number;
  catalogBuyoutPrice: number;
  allOwned: boolean;
} {
  const unowned = songs.filter(s => !s.isMasterOwned);
  if (unowned.length === 0) {
    return {
      totalUnownedCount: 0,
      totalSongsCount: songs.length,
      totalValuation: 0,
      catalogBuyoutPrice: 0,
      allOwned: true,
    };
  }

  const fullValuation = unowned.reduce((sum, s) => sum + calculateSongMasterPrice(s, artist), 0);
  // 25% catalog buyout discount
  const discounted = Math.round((fullValuation * 0.75) / 5000) * 5000;
  
  // Capped at $50,000,000 maximum end-game milestone
  const finalCatalogPrice = Math.min(50000000, Math.max(40000, discounted));

  return {
    totalUnownedCount: unowned.length,
    totalSongsCount: songs.length,
    totalValuation: fullValuation,
    catalogBuyoutPrice: finalCatalogPrice,
    allOwned: false,
  };
}

/**
 * Calculates a mega-valuation offer from Wall Street Private Equity firms (Hipgnosis, Shamrock, Blackstone)
 * to purchase the artist's master catalog for instant generational wealth ($25M - $250M).
 */
export function calculatePrivateEquityBuyoutValuation(artist: ArtistProfile, scope: 'Full Catalog' | 'Greatest Hits' = 'Full Catalog'): {
  valuation: number;
  annualDividendEstimate: number;
  multiple: number;
  qualifyingSongIds: string[];
} {
  const songs = artist.songs || [];
  let eligibleSongs = songs.filter(s => !s.soldToPrivateEquity);
  
  if (scope === 'Greatest Hits') {
    // Top 35% of songs by streams or Billboard/Grammy hits
    eligibleSongs = eligibleSongs
      .sort((a, b) => ((b.streams || 0) - (a.streams || 0)))
      .slice(0, Math.max(3, Math.ceil(eligibleSongs.length * 0.4)));
  }

  if (eligibleSongs.length === 0) {
    return { valuation: 0, annualDividendEstimate: 0, multiple: 0, qualifyingSongIds: [] };
  }

  const totalStreams = eligibleSongs.reduce((sum, s) => sum + (s.streams || 0) + (s.appleMusicStreams || 0), 0);
  const estimatedAnnualGross = Math.max(80000, totalStreams * 0.0038 * 0.25); // conservative annual run-rate

  // Wall Street multiple (14x to 22x) based on catalog prestige
  let multiple = 15;
  const hot100Hits = (artist.billboardHistory || []).reduce((sum, b) => sum + (b.entries?.filter(e => e.isPlayer).length || 0), 0);
  const grammyCount = (artist.grammyHistory || []).filter(g => g.isWinner).length;
  
  if (hot100Hits >= 5) multiple += 2;
  if (hot100Hits >= 15) multiple += 2;
  if (grammyCount >= 1) multiple += 2;
  if (grammyCount >= 4) multiple += 2;

  let rawValuation = Math.floor(estimatedAnnualGross * multiple);
  
  // Superstar baseline boosts ($25M to $250M for prominent artists)
  const listeners = artist.stats.monthlyListeners || 0;
  if (listeners > 50000000) {
    rawValuation = Math.max(rawValuation, 160000000 + Math.floor(listeners * 1.5));
  } else if (listeners > 20000000) {
    rawValuation = Math.max(rawValuation, 75000000 + Math.floor(listeners * 1.2));
  } else if (listeners > 5000000) {
    rawValuation = Math.max(rawValuation, 28000000 + Math.floor(listeners * 0.8));
  } else {
    rawValuation = Math.max(rawValuation, 15000000);
  }

  // Cap at $250,000,000 as requested
  const finalValuation = Math.min(250000000, Math.round(rawValuation / 100000) * 100000);

  return {
    valuation: finalValuation,
    annualDividendEstimate: Math.round(estimatedAnnualGross),
    multiple,
    qualifyingSongIds: eligibleSongs.map(s => s.id)
  };
}

/**
 * Calculates cash proceeds from selling a fractional investor share (10% - 25%) in a single song.
 */
export function calculateSongFractionalShareValue(song: Song, artist: ArtistProfile, sharePercent: number): number {
  const masterValuation = calculateSongMasterPrice(song, artist);
  // Institutional investors pay an 18% liquidity premium for fractional cuts of proven hits
  const proceeds = Math.round((masterValuation * (sharePercent / 100) * 1.18) / 1000) * 1000;
  return Math.max(25000, proceeds);
}

