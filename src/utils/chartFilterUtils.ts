import { ArtistProfile, Song, BillboardEntry } from '../../types';
import { REAL_ARTISTS } from '../../constants';

/**
 * Validates whether a song has been officially released by the player
 */
export const isPlayerReleasedSong = (song: Song | null | undefined): boolean => {
  if (!song || typeof song !== 'object') return false;
  if (song.status === 'Released') return true;
  if (song.releaseDate && typeof (song.releaseDate as any).year === 'number') return true;
  if (typeof song.streams === 'number' && song.streams > 0) return true;
  if (typeof song.sales === 'number' && song.sales > 0) return true;
  if (Array.isArray(song.dailyStreamGains) && song.dailyStreamGains.length > 0) return true;
  return false;
};

/**
 * Returns all released songs from the artist catalog
 */
export const getPlayerReleasedSongs = (artist: ArtistProfile): Song[] => {
  if (!artist || !Array.isArray(artist.songs)) return [];
  return artist.songs.filter(isPlayerReleasedSong);
};

/**
 * Checks whether a song or project genre matches a Billboard genre chart filter.
 * Standard mappings:
 * - Rap / Hip-Hop charts (Hot R&B/Hip-Hop Songs, Top R&B/Hip-Hop Albums):
 *   Includes Rap, Hip-Hop, R&B.
 * - Alternative charts (Alternative Songs, Alternative Albums):
 *   Includes Alternative, Rock, Indie.
 * - Country charts (Hot Country Songs, Top Country Albums):
 *   Includes Country.
 */
export const matchesGenreFilter = (
  itemGenre: string | undefined | null,
  chartGenre: string | undefined | null
): boolean => {
  if (!chartGenre) return true;
  if (!itemGenre) return false;
  const ig = String(itemGenre).trim().toLowerCase();
  const cg = String(chartGenre).trim().toLowerCase();
  if (ig === cg) return true;

  if (cg === 'rap' || cg === 'hip-hop' || cg === 'r&b' || cg === 'rb') {
    return ig === 'rap' || ig === 'hip-hop' || ig === 'r&b' || ig === 'rb';
  }
  if (cg === 'alternative' || cg === 'rock' || cg === 'indie') {
    return ig === 'alternative' || ig === 'rock' || ig === 'indie';
  }
  if (cg === 'country') {
    return ig === 'country';
  }
  return false;
};

/**
 * Returns list of canonical lowercase artist names for the player and group members
 */
export const getArtistNamesList = (artist: ArtistProfile): string[] => {
  const list: string[] = [];
  if (artist.name && artist.name.trim()) {
    list.push(artist.name.toLowerCase().trim());
  }
  if (Array.isArray(artist.members)) {
    artist.members.forEach(m => {
      if (m && typeof m === 'string' && m.trim()) {
        list.push(m.toLowerCase().trim());
      }
    });
  }
  if (Array.isArray(artist.groupMembers)) {
    artist.groupMembers.forEach(m => {
      if (m && m.name && typeof m.name === 'string' && m.name.trim()) {
        list.push(m.name.toLowerCase().trim());
      }
    });
  }
  return list;
};

/**
 * Canonical title cleaning (removes Deluxe / Re-Up additions for matching)
 */
export const cleanTitleForMatching = (title: string | null | undefined): string => {
  if (!title) return '';
  return String(title)
    .replace(/\s*\(deluxe\)/gi, '')
    .replace(/\s*\(re-up\)/gi, '')
    .replace(/\s*\(deluxe edition\)/gi, '')
    .trim()
    .toLowerCase();
};

/**
 * Returns all released albums/projects belonging to the player
 */
export const getPlayerReleasedAlbums = (artist: ArtistProfile): { title: string; cleanTitle: string; coverArt: string | null }[] => {
  const released = getPlayerReleasedSongs(artist);
  const map = new Map<string, { title: string; cleanTitle: string; coverArt: string | null }>();

  released.forEach(s => {
    if (s.projectTitle && s.projectTitle.trim()) {
      const clean = cleanTitleForMatching(s.projectTitle);
      if (!map.has(clean)) {
        map.set(clean, {
          title: s.projectTitle.trim(),
          cleanTitle: clean,
          coverArt: s.coverArt || s.originalCoverArt || null
        });
      }
    }
  });

  if (Array.isArray(artist.albums)) {
    artist.albums.forEach(a => {
      if (typeof a === 'string' && a.trim()) {
        const clean = cleanTitleForMatching(a);
        if (!map.has(clean)) {
          map.set(clean, {
            title: a.trim(),
            cleanTitle: clean,
            coverArt: null
          });
        }
      }
    });
  }

  return Array.from(map.values());
};

/**
 * Strictly verifies whether a chart entry matches a released song of the player.
 * Prevents random songs, competitor tracks, and unreleased songs from ever appearing.
 */
export const matchPlayerSongEntry = (
  entry: any,
  releasedSongs: Song[],
  artistNamesList: string[]
): Song | null => {
  if (!entry || typeof entry !== 'object') return null;

  // 1. Direct songId match against player's RELEASED songs
  if (entry.songId) {
    const idMatch = releasedSongs.find(s => s.id === entry.songId);
    if (idMatch) return idMatch;
  }

  // 2. Title match against player's RELEASED songs
  const entryTitleRaw = String(entry.title || '').trim().toLowerCase();
  const entryTitleClean = cleanTitleForMatching(entry.title);
  if (!entryTitleRaw && !entryTitleClean) return null;

  const titleMatch = releasedSongs.find(s => {
    const sRaw = s.title.toLowerCase().trim();
    const sClean = cleanTitleForMatching(s.title);
    return sRaw === entryTitleRaw || sClean === entryTitleClean;
  });

  // If title does not match ANY released song by the player, it is 100% NOT a player song
  if (!titleMatch) return null;

  // 3. If direct songId matched, already confirmed. Otherwise, verify artist.
  const entryArtist = String(entry.artistName || '').toLowerCase().trim();

  // If entry artist matches a known competitor artist and does NOT mention the player, reject it
  if (entryArtist) {
    const isCompetitor = REAL_ARTISTS.some(ra => ra.name.toLowerCase() === entryArtist);
    const mentionsPlayer = artistNamesList.some(name => {
      if (!name) return false;
      return entryArtist === name ||
             entryArtist.includes(`feat. ${name}`) ||
             entryArtist.includes(`ft. ${name}`) ||
             entryArtist.includes(`& ${name}`) ||
             entryArtist.includes(`${name} &`);
    });

    if (isCompetitor && !mentionsPlayer) {
      return null;
    }

    if (mentionsPlayer) {
      return titleMatch;
    }
  }

  // 4. If entry has isPlayer: true flag from the chart generator
  if (entry.isPlayer === true) {
    // Confirm it's not a known competitor
    if (!entryArtist) return titleMatch;
    const isCompetitor = REAL_ARTISTS.some(ra => ra.name.toLowerCase() === entryArtist);
    if (!isCompetitor) return titleMatch;
  }

  // 5. If entry has no artistName specified but title matches a released song
  if (!entryArtist && entry.isPlayer !== false) {
    return titleMatch;
  }

  return null;
};

/**
 * Strictly verifies whether a chart entry matches a released album of the player.
 */
export const matchPlayerAlbumEntry = (
  entry: any,
  releasedAlbums: { title: string; cleanTitle: string; coverArt: string | null }[],
  artistNamesList: string[]
): { title: string; cleanTitle: string; coverArt: string | null } | null => {
  if (!entry || typeof entry !== 'object') return null;

  const entryTitleClean = cleanTitleForMatching(entry.title);
  if (!entryTitleClean) return null;

  const albumMatch = releasedAlbums.find(a => a.cleanTitle === entryTitleClean);
  if (!albumMatch) return null;

  const entryArtist = String(entry.artistName || '').toLowerCase().trim();
  if (entryArtist) {
    const isCompetitor = REAL_ARTISTS.some(ra => ra.name.toLowerCase() === entryArtist);
    const mentionsPlayer = artistNamesList.some(name => {
      if (!name) return false;
      return entryArtist === name ||
             entryArtist.includes(`feat. ${name}`) ||
             entryArtist.includes(`ft. ${name}`) ||
             entryArtist.includes(`& ${name}`) ||
             entryArtist.includes(`${name} &`);
    });

    if (isCompetitor && !mentionsPlayer) return null;
    if (mentionsPlayer) return albumMatch;
  }

  if (entry.isPlayer === true) {
    if (!entryArtist) return albumMatch;
    const isCompetitor = REAL_ARTISTS.some(ra => ra.name.toLowerCase() === entryArtist);
    if (!isCompetitor) return albumMatch;
  }

  if (!entryArtist && entry.isPlayer !== false) {
    return albumMatch;
  }

  return null;
};

/**
 * Computes exact real chart statistics for a released song from the actual weekly chart history.
 */
export const computeRealSongChartRun = (
  song: Song,
  chartHistory: any[],
  artistNamesList: string[]
): {
  debutDate: string;
  peak: number;
  peakDate: string;
  weeks: number;
  trajectory: number[];
  weeklyPositions: { date: string; rank: number }[];
  hasCharted: boolean;
} => {
  let debutDate = '';
  let peak = 999;
  let peakDate = '';
  let weeks = 0;
  const trajectory: number[] = [];
  const weeklyPositions: { date: string; rank: number }[] = [];

  (chartHistory || []).forEach(chart => {
    if (!chart || !Array.isArray(chart.entries) || !chart.weekDate) return;
    const date = chart.weekDate;

    // Find if this song is in this week's chart entries
    let matchedEntry: any = null;
    for (const e of chart.entries) {
      if (!e || typeof e !== 'object') continue;
      const matched = matchPlayerSongEntry(e, [song], artistNamesList);
      if (matched && matched.id === song.id) {
        matchedEntry = e;
        break;
      }
    }

    if (matchedEntry) {
      const rank = Number(matchedEntry.rank) || 100;
      weeks += 1;
      trajectory.push(rank);
      weeklyPositions.push({ date, rank });

      if (!debutDate) {
        debutDate = date;
      }

      if (rank < peak) {
        peak = rank;
        peakDate = date;
      }
    }
  });

  return {
    debutDate: debutDate || 'TBD',
    peak: peak === 999 ? 0 : peak,
    peakDate: peakDate || debutDate || 'TBD',
    weeks,
    trajectory,
    weeklyPositions,
    hasCharted: weeks > 0
  };
};
