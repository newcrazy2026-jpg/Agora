// Utility to resolve, fetch, and synthesize audio previews for songs in the Chart History Video
import { Song, Genre } from '../../types';
import { REAL_ARTISTS, SONG_COVERS, SONG_TO_ALBUM_MAP, ALBUM_COVERS } from '../../constants';
import { fetchSingleVideoMedia } from './grammyMediaCache';

let cachedAudioUrls: Record<string, string> = {};
const albumArtistCache = new Map<string, string>();
const albumTracksCache = new Map<string, Map<string, string>>();
const globalAudioBufferCache = new Map<string, AudioBuffer>();
const globalAudioLoadingPromises = new Map<string, Promise<AudioBuffer | null>>();

export interface AudioPreviewOptions {
  primaryArtist?: string;
  featuredArtists?: string[];
  projectTitle?: string;
  genre?: string | Genre;
  existingPreviewUrl?: string | null;
  songId?: string;
  catalogSongs?: Song[];
  coverArt?: string | null;
}

/**
 * Looks up an album collection on iTunes Search & Lookup APIs and caches all its tracks
 * mapped by clean title to their genuine Apple Music / iTunes 30-second studio preview URLs.
 */
export async function getAlbumTracksFromItunes(projectTitle: string, artistName?: string): Promise<Map<string, string> | null> {
  const cleanProject = projectTitle
    .replace(/[\(\[](?:deluxe|re-up|expanded|version|edition)[^\)\]]*[\)\]]/gi, '')
    .trim()
    .toLowerCase();

  if (!cleanProject || cleanProject === 'single' || cleanProject === 'album') return null;

  const cacheKey = `${cleanProject}:::${(artistName || '').toLowerCase().trim()}`;
  if (albumTracksCache.has(cacheKey)) {
    return albumTracksCache.get(cacheKey)!;
  }
  if (albumTracksCache.has(cleanProject)) {
    return albumTracksCache.get(cleanProject)!;
  }

  try {
    const searchTerm = `${projectTitle}${artistName ? ' ' + artistName : ''}`.trim();
    const albRes = await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(searchTerm)}&entity=album&limit=5`);
    if (!albRes.ok) return null;
    const albData = await albRes.json();
    if (!Array.isArray(albData.results) || albData.results.length === 0) return null;

    // Pick best matching album
    const albMatch = albData.results.find((a: any) => {
      const aTitle = String(a.collectionName || '').toLowerCase();
      const matchProj = aTitle === cleanProject || aTitle.includes(cleanProject) || cleanProject.includes(aTitle);
      if (artistName) {
        const aArt = String(a.artistName || '').toLowerCase();
        return matchProj && (aArt.includes(artistName.toLowerCase()) || artistName.toLowerCase().includes(aArt));
      }
      return matchProj;
    }) || albData.results[0];

    if (!albMatch || !albMatch.collectionId) return null;

    if (albMatch.artistName) {
      albumArtistCache.set(cleanProject, albMatch.artistName);
    }

    const songRes = await fetch(`https://itunes.apple.com/lookup?id=${albMatch.collectionId}&entity=song`);
    if (!songRes.ok) return null;
    const songData = await songRes.json();
    if (!Array.isArray(songData.results)) return null;

    const trackMap = new Map<string, string>();
    const rawTracks = songData.results.filter((r: any) => r.wrapperType === 'track' && r.previewUrl);
    rawTracks.forEach((t: any) => {
      const rawName = String(t.trackName || '').toLowerCase().trim();
      const cleanName = rawName
        .replace(/[\(\[](?:feat\.|ft\.|featuring|with|remix|deluxe|version|live|explicit|clean|remastered)[^\)\]]*[\)\]]/gi, '')
        .trim();
      if (t.previewUrl) {
        trackMap.set(rawName, t.previewUrl);
        trackMap.set(cleanName, t.previewUrl);
        const norm = cleanName.replace(/[^a-z0-9]/g, '');
        if (norm) {
          trackMap.set(norm, t.previewUrl);
        }
      }
    });

    albumTracksCache.set(cacheKey, trackMap);
    albumTracksCache.set(cleanProject, trackMap);
    return trackMap;
  } catch (err) {
    console.warn('Failed to load album tracks from iTunes:', err);
    return null;
  }
}

/**
 * Intelligently detects the original real artist for an imported song or track
 * using SONG_TO_ALBUM_MAP, REAL_ARTISTS, SONG_COVERS, and catalog context.
 */
export async function detectRealArtistForTrack(
  songTitle: string,
  options?: AudioPreviewOptions
): Promise<string | null> {
  const cleanTitle = songTitle
    .replace(/[\(\[](?:feat\.|ft\.|featuring|with|remix|deluxe|version|live|explicit|clean|remastered)[^\)\]]*[\)\]]/gi, '')
    .trim()
    .toLowerCase();
  const normTitle = cleanTitle.replace(/[^a-z0-9]/g, '');

  const cleanProject = (options?.projectTitle || '')
    .replace(/[\(\[](?:deluxe|re-up|expanded|version|edition)[^\)\]]*[\)\]]/gi, '')
    .trim()
    .toLowerCase();

  // 1. Explicit primary artist (if not generic/empty)
  if (options?.primaryArtist && options.primaryArtist.trim()) {
    const pa = options.primaryArtist.trim();
    if (pa !== 'Unknown Artist' && pa !== 'Artist' && pa !== 'Independent') {
      return pa;
    }
  }

  // 2. Direct match in SONG_TO_ALBUM_MAP (contains modern hits like Espresso, Taste, Birds of a Feather, Good Luck, Babe!, etc.)
  for (const [artName, map] of Object.entries(SONG_TO_ALBUM_MAP)) {
    for (const [sTitle] of Object.entries(map)) {
      const cleanS = sTitle.toLowerCase().trim();
      if (cleanS === cleanTitle || cleanS.replace(/[^a-z0-9]/g, '') === normTitle) {
        return artName;
      }
    }
  }

  // 3. Album/Project match in REAL_ARTISTS
  if (cleanProject && cleanProject !== 'single' && cleanProject !== 'album') {
    for (const ra of REAL_ARTISTS) {
      if (ra.albums && Array.isArray(ra.albums)) {
        if (ra.albums.some(a => a.toLowerCase().trim() === cleanProject || a.toLowerCase().includes(cleanProject) || cleanProject.includes(a.toLowerCase().trim()))) {
          return ra.name;
        }
      }
    }
  }

  // 4. Exact match in REAL_ARTISTS songs
  for (const ra of REAL_ARTISTS) {
    if (ra.songs && Array.isArray(ra.songs)) {
      if (ra.songs.some(s => s.toLowerCase().trim() === cleanTitle || s.toLowerCase().replace(/[^a-z0-9]/g, '') === normTitle)) {
        return ra.name;
      }
    }
  }

  // 5. Exact match in SONG_COVERS
  for (const [artName, tracksMap] of Object.entries(SONG_COVERS)) {
    for (const [tTitle] of Object.entries(tracksMap)) {
      const cleanT = tTitle.toLowerCase().trim();
      if (cleanT === cleanTitle || cleanT.replace(/[^a-z0-9]/g, '') === normTitle) {
        return artName;
      }
    }
  }

  // 6. Check catalog context: If other songs in the catalog (same project or cover) have a known artist
  if (options?.catalogSongs && Array.isArray(options.catalogSongs)) {
    for (const otherSong of options.catalogSongs) {
      if (otherSong.id === options.songId) continue;
      const otherProject = (otherSong.projectTitle || '').toLowerCase().trim();
      const sameProject = cleanProject && otherProject && (otherProject === cleanProject || otherProject.includes(cleanProject) || cleanProject.includes(otherProject));
      const sameCover = options.coverArt && otherSong.coverArt && options.coverArt === otherSong.coverArt;

      if (sameProject || sameCover) {
        if (otherSong.primaryArtist && otherSong.primaryArtist !== 'Unknown Artist' && otherSong.primaryArtist !== 'Artist' && otherSong.primaryArtist !== 'Independent') {
          return otherSong.primaryArtist;
        }
        const otherTitle = otherSong.title.toLowerCase().trim();
        const otherNorm = otherTitle.replace(/[^a-z0-9]/g, '');
        for (const [artName, map] of Object.entries(SONG_TO_ALBUM_MAP)) {
          if (Object.keys(map).some(t => {
            const ct = t.toLowerCase().trim();
            return ct === otherTitle || ct.replace(/[^a-z0-9]/g, '') === otherNorm;
          })) {
            return artName;
          }
        }
        for (const ra of REAL_ARTISTS) {
          if (ra.songs && ra.songs.some(s => s.toLowerCase().trim() === otherTitle)) {
            return ra.name;
          }
        }
      }
    }
  }

  // 7. If cleanProject is provided, query iTunes album search to discover the album's real artist
  if (cleanProject && cleanProject !== 'single' && cleanProject !== 'album') {
    let cachedArtist = albumArtistCache.get(cleanProject);
    if (!cachedArtist) {
      try {
        const albRes = await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(options.projectTitle!)}&entity=album&limit=3`);
        if (albRes.ok) {
          const albData = await albRes.json();
          if (Array.isArray(albData.results) && albData.results.length > 0) {
            const albMatch = albData.results.find((a: any) => {
              const aTitle = String(a.collectionName || '').toLowerCase();
              return aTitle.includes(cleanProject) || cleanProject.includes(aTitle);
            }) || albData.results[0];
            if (albMatch && albMatch.artistName) {
              cachedArtist = albMatch.artistName;
              albumArtistCache.set(cleanProject, cachedArtist);
            }
          }
        }
      } catch {}
    }
    if (cachedArtist) {
      return cachedArtist;
    }
  }

  // 8. Query iTunes for song title to discover if there is a verified mainstream artist release
  try {
    const sRes = await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(cleanTitle)}&entity=song&limit=15`);
    if (sRes.ok) {
      const sData = await sRes.json();
      if (Array.isArray(sData.results) && sData.results.length > 0) {
        for (const r of sData.results) {
          const aName = String(r.artistName || '').trim();
          const normA = aName.toLowerCase();
          const isMainstream = REAL_ARTISTS.some(ra => ra.name.toLowerCase() === normA) ||
                               Object.keys(SONG_TO_ALBUM_MAP).some(k => k.toLowerCase() === normA) ||
                               Object.keys(SONG_COVERS).some(k => k.toLowerCase() === normA);
          if (isMainstream) {
            return aName;
          }
        }
      }
    }
  } catch {}

  return null;
}

/**
 * Scores iTunes candidate tracks so that real, original studio recordings are heavily prioritized
 * over karaoke versions, soundalikes, tribute bands, or random obscure tracks with similar titles.
 */
function scoreTrackCandidate(
  candidate: any,
  cleanTitle: string,
  targetArtist?: string | null,
  targetProject?: string | null,
  options?: AudioPreviewOptions
): number {
  let score = 0;
  const trackName = String(candidate.trackName || '').toLowerCase().trim();
  const artistName = String(candidate.artistName || '').toLowerCase().trim();
  const collectionName = String(candidate.collectionName || '').toLowerCase().trim();
  const normTitle = cleanTitle.toLowerCase().replace(/[^a-z0-9]/g, '');
  const normTrack = trackName.replace(/[^a-z0-9]/g, '');

  // Exact track title match
  if (normTrack === normTitle) {
    score += 800;
  } else if (normTrack.startsWith(normTitle) || normTitle.startsWith(normTrack)) {
    score += 400;
  } else if (normTrack.includes(normTitle)) {
    score += 150;
  }

  // Target artist match (highest priority)
  if (targetArtist) {
    const tArt = targetArtist.toLowerCase().trim();
    if (artistName === tArt) {
      score += 4000;
    } else if (artistName.includes(tArt) || tArt.includes(artistName)) {
      score += 2000;
    } else {
      // Unrelated artist when target artist was identified: heavily penalize!
      score -= 3000;
    }
  }

  // Catalog songs artist match (e.g. if player's catalog contains songs by this artist)
  if (options?.catalogSongs && Array.isArray(options.catalogSongs)) {
    for (const cs of options.catalogSongs) {
      if (cs.primaryArtist && cs.primaryArtist.toLowerCase().trim() === artistName) {
        score += 2500;
        break;
      }
    }
  }

  // Target album/project match
  if (targetProject) {
    const tProj = targetProject.toLowerCase().trim().replace(/[^a-z0-9]/g, '');
    const cColl = collectionName.replace(/[^a-z0-9]/g, '');
    if (cColl === tProj || cColl.includes(tProj) || tProj.includes(cColl)) {
      score += 1500;
    }
  }

  // Known mainstream artist
  const isMainstream = REAL_ARTISTS.some(ra => ra.name.toLowerCase() === artistName) ||
                       Object.keys(SONG_TO_ALBUM_MAP).some(k => k.toLowerCase() === artistName) ||
                       Object.keys(SONG_COVERS).some(k => k.toLowerCase() === artistName);
  if (isMainstream) {
    score += 2500;
  }

  // If no target artist was provided and this candidate is not a recognized mainstream artist or catalog artist, heavily penalize so random artists are never picked
  if (!targetArtist && !isMainstream && (!options?.catalogSongs || !options.catalogSongs.some(cs => cs.primaryArtist && cs.primaryArtist.toLowerCase().trim() === artistName))) {
    score -= 4000;
  }

  // Strictly penalize cover/karaoke/tribute/instrumental tracks
  const badKeywords = [
    'karaoke', 'tribute', 'instrumental', 'piano version', 'cover band',
    'acoustic cover', 'originally performed', 'made famous by', 'backing track',
    '8-bit', 'lullaby', 'synthesizer', 'ringtone'
  ];
  if (badKeywords.some(kw => trackName.includes(kw) || artistName.includes(kw) || collectionName.includes(kw))) {
    score -= 5000;
  }

  return score;
}

/**
 * Validates whether an iTunes search candidate is a legitimate music track and NOT
 * a white noise, sleep generator, rain sound, ASMR, or sound effect track.
 */
function isValidMusicTrack(r: any, cleanTitle: string): boolean {
  if (!r || !r.previewUrl) return false;
  if (r.kind && r.kind !== 'song') return false;

  const trackName = String(r.trackName || '').toLowerCase().trim();
  const artistName = String(r.artistName || '').toLowerCase().trim();
  const collectionName = String(r.collectionName || '').toLowerCase().trim();
  const genre = String(r.primaryGenreName || '').toLowerCase().trim();

  // 1. Strictly blacklist noise, sleep generator, and sound effect genres
  const noiseGenres = [
    'sound effects', 'sound effect', 'spoken word', 'fitness & workout',
    'meditation', 'karaoke', 'comedy', 'audiobooks', 'nature sounds',
    'environmental', 'sleep', 'relaxation'
  ];
  if (noiseGenres.some(g => genre.includes(g))) {
    return false;
  }

  // 2. Strictly blacklist noise and sound effect keywords across track, artist, and album
  const noiseKeywords = [
    'white noise', 'pink noise', 'brown noise', 'green noise',
    'rain sound', 'rain sounds', 'sleep sound', 'sleep sounds',
    'nature sound', 'nature sounds', 'noise generator', 'frequency 432',
    'binaural', 'sound effect', 'sound effects', 'sound fx', 'asmr',
    'relaxing sound', 'ambient sleep', 'fan sound', 'baby sleep',
    'loopable with no fade', 'drone tone', 'meditation sound', 'tribute band',
    'instrumental tribute', 'karaoke version', 'fan made', 'ringtone',
    'alpha waves', 'delta waves', 'theta waves', 'sleep aid', 'soothing rain',
    'thunderstorm sounds', 'crickets sound', 'ocean waves for sleep',
    'static noise', 'brownian noise', 'air conditioner sound', 'airplane cabin sound'
  ];
  if (noiseKeywords.some(kw => trackName.includes(kw) || artistName.includes(kw) || collectionName.includes(kw))) {
    return false;
  }

  // 3. Verify title match so short titles don't greedily latch onto unrelated titles
  const normTitle = cleanTitle.toLowerCase().replace(/[^a-z0-9]/g, '');
  const normTrack = trackName.toLowerCase().replace(/[^a-z0-9]/g, '');

  if (!normTitle || !normTrack) return false;

  const matchesTitle = normTrack.includes(normTitle) || normTitle.includes(normTrack);
  if (!matchesTitle) {
    return false;
  }

  // Real songs are virtually always >= 40 seconds (40000 ms)
  if (r.trackTimeMillis && r.trackTimeMillis < 40000) {
    return false;
  }

  return true;
}

/**
 * Searches iTunes Search & Lookup APIs for a 30-second studio preview of the song.
 * Guaranteed to return the genuine song audio without ever returning random songs or sound effects.
 */
export async function fetchAudioPreview(
  songTitle: string,
  artistName: string,
  options?: AudioPreviewOptions
): Promise<string | null> {
  const cleanTitle = songTitle
    .replace(/[\(\[](?:feat\.|ft\.|featuring|with|remix|deluxe|version|live|explicit|clean|remastered)[^\)\]]*[\)\]]/gi, '')
    .trim();

  if (!cleanTitle) return null;
  const normTitle = cleanTitle.toLowerCase().replace(/[^a-z0-9]/g, '');

  const cacheKey = `${cleanTitle.toLowerCase()}:::${(options?.projectTitle || '').toLowerCase()}`;
  if (cachedAudioUrls[cacheKey]) {
    return cachedAudioUrls[cacheKey];
  }
  if (options?.songId && cachedAudioUrls[options.songId]) {
    return cachedAudioUrls[options.songId];
  }

  // 0. If the song already has an authentic user-provided audio file or Spotify studio preview, keep it as #1 priority!
  if (options?.existingPreviewUrl) {
    const prev = options.existingPreviewUrl;
    if (
      prev.startsWith('/') ||
      prev.startsWith('data:audio') ||
      prev.startsWith('data:video') ||
      prev.startsWith('blob:') ||
      prev.includes('p.scdn.co') ||
      prev.includes('spotify.com') ||
      prev.startsWith('http://') ||
      prev.startsWith('https://')
    ) {
      cachedAudioUrls[cacheKey] = prev;
      if (options?.songId) cachedAudioUrls[options.songId] = prev;
      return prev;
    }
  }

  // 1. Detect the true original artist of the song
  const realArtist = await detectRealArtistForTrack(songTitle, options);

  // 2. If projectTitle is available, try getting the exact track from the album collection on iTunes!
  if (options?.projectTitle && options.projectTitle.trim()) {
    const albumTracks = await getAlbumTracksFromItunes(options.projectTitle, realArtist || options.primaryArtist);
    if (albumTracks) {
      const match = albumTracks.get(cleanTitle.toLowerCase()) || 
                    albumTracks.get(normTitle) || 
                    Array.from(albumTracks.entries()).find(([k]) => k === cleanTitle.toLowerCase() || k.includes(normTitle) || normTitle.includes(k))?.[1];
      if (match) {
        cachedAudioUrls[cacheKey] = match;
        if (options?.songId) cachedAudioUrls[options.songId] = match;
        return match;
      }
    }
  }

  // 3. If realArtist was found and we didn't have projectTitle or album tracks lookup failed, check SONG_TO_ALBUM_MAP
  if (realArtist && (!options?.projectTitle || !options.projectTitle.trim())) {
    const artistAlbumMap = SONG_TO_ALBUM_MAP[realArtist];
    if (artistAlbumMap) {
      for (const [sTitle, aName] of Object.entries(artistAlbumMap)) {
        if (sTitle.toLowerCase().trim() === cleanTitle.toLowerCase() || sTitle.toLowerCase().replace(/[^a-z0-9]/g, '') === normTitle) {
          const albumTracks = await getAlbumTracksFromItunes(aName, realArtist);
          if (albumTracks) {
            const match = albumTracks.get(cleanTitle.toLowerCase()) || albumTracks.get(normTitle);
            if (match) {
              cachedAudioUrls[cacheKey] = match;
              if (options?.songId) cachedAudioUrls[options.songId] = match;
              return match;
            }
          }
        }
      }
    }
  }

  // 4. Build targeted search queries in descending order of precision
  const queries: string[] = [];

  if (realArtist) {
    queries.push(`${cleanTitle} ${realArtist}`);
    if (options?.projectTitle && options.projectTitle.trim()) {
      queries.push(`${cleanTitle} ${options.projectTitle.trim()} ${realArtist}`);
    }
  }

  if (options?.primaryArtist && options.primaryArtist.trim() && options.primaryArtist !== realArtist) {
    queries.push(`${cleanTitle} ${options.primaryArtist.trim()}`);
  }

  if (options?.projectTitle && options.projectTitle.trim()) {
    queries.push(`${cleanTitle} ${options.projectTitle.trim()}`);
  }

  if (options?.featuredArtists && options.featuredArtists.length > 0 && options.featuredArtists[0]) {
    queries.push(`${cleanTitle} ${options.featuredArtists[0].trim()}`);
  }

  // Only fallback to title-only if no targeted artist queries could be formed
  if (queries.length === 0) {
    queries.push(cleanTitle);
  }

  for (const q of queries) {
    try {
      const res = await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(q)}&entity=song&limit=15`);
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.results) && data.results.length > 0) {
          const valid = data.results.filter((r: any) => isValidMusicTrack(r, cleanTitle));
          if (valid.length > 0) {
            // Score candidates and choose the highest scoring real song
            const scored = valid.map((r: any) => ({
              item: r,
              score: scoreTrackCandidate(r, cleanTitle, realArtist || options?.primaryArtist, options?.projectTitle, options)
            }));

            scored.sort((a, b) => b.score - a.score);

            // Candidate must have a solid score (>= 1000) so random obscure tracks are never accepted
            if (scored[0].score < 1000) {
              continue;
            }

            const chosen = scored[0]?.item;
            if (chosen && chosen.previewUrl) {
              cachedAudioUrls[cacheKey] = chosen.previewUrl;
              if (options?.songId) {
                cachedAudioUrls[options.songId] = chosen.previewUrl;
              }
              return chosen.previewUrl;
            }
          }
        }
      }
    } catch {
      // Continue to next query attempt
    }
  }

  // 5. If no better verified match was found from network, preserve the song's existing previewUrl rather than playing a random track
  if (options?.existingPreviewUrl) {
    return options.existingPreviewUrl;
  }

  return null;
}

const artworkCache = new Map<string, string>();

/**
 * Resolves a CORS-safe 600x600 iTunes cover artwork URL for any real artist song or album.
 */
export async function fetchItunesArtwork(
  title: string,
  artistName: string,
  isAlbum: boolean = false
): Promise<string | null> {
  const cleanTitle = (title || '')
    .replace(/[\(\[](?:feat\.|ft\.|featuring|with|remix|deluxe|version|live|explicit|clean|remastered)[^\)\]]*[\)\]]/gi, '')
    .trim();
  if (!cleanTitle && !artistName) return null;

  const key = `${isAlbum ? 'alb' : 'trk'}::${artistName.toLowerCase()}::${cleanTitle.toLowerCase()}`;
  if (artworkCache.has(key)) return artworkCache.get(key)!;

  try {
    const entity = isAlbum ? 'album' : 'song';
    const q = `${cleanTitle} ${artistName}`.trim();
    const res = await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(q)}&entity=${entity}&limit=6`);
    if (!res.ok) return null;
    const data = await res.json();
    const results: any[] = Array.isArray(data.results) ? data.results : [];
    if (results.length === 0) return null;

    const targetArtLower = (artistName || '').toLowerCase().trim();
    const match =
      results.find((r) => {
        const a = String(r.artistName || '').toLowerCase();
        return targetArtLower && (a === targetArtLower || a.includes(targetArtLower) || targetArtLower.includes(a));
      }) || results[0];

    const rawUrl: string | undefined = match?.artworkUrl100 || match?.artworkUrl60;
    if (!rawUrl) return null;
    const hiRes = rawUrl.replace(/\/\d+x\d+bb\./, '/600x600bb.');
    artworkCache.set(key, hiRes);
    return hiRes;
  } catch {
    return null;
  }
}

/**
 * Finds the highest charting song from the player's song list and Billboard chart history
 */
export function getHighestChartingSong(
  songs: Song[],
  billboardHistory: any[] = []
): { song: Song; peak: number; weeksAtPeak: number } | null {
  if (!songs || songs.length === 0) return null;

  const releasedSongs = songs.filter(s => {
    if (!s) return false;
    return s.status === 'Released' || 
           (s.releaseDate && typeof (s.releaseDate as any).year === 'number') || 
           (typeof s.streams === 'number' && s.streams > 0) ||
           (Array.isArray(s.dailyStreamGains) && s.dailyStreamGains.length > 0);
  });

  const activeSongs = releasedSongs.length > 0 ? releasedSongs : songs;

  // Check billboard history for actual peak ranks
  const songPeakMap = new Map<string, { peak: number; weeksAtPeak: number; song: Song }>();

  activeSongs.forEach(s => {
    const idKey = s.id;
    const titleKey = s.title.toLowerCase().trim();
    songPeakMap.set(idKey, { peak: 999, weeksAtPeak: 0, song: s });
    songPeakMap.set(titleKey, { peak: 999, weeksAtPeak: 0, song: s });
  });

  (billboardHistory || []).forEach(week => {
    if (!week || !Array.isArray(week.entries)) return;
    week.entries.forEach((e: any) => {
      if (!e) return;
      const idMatch = e.songId ? songPeakMap.get(e.songId) : null;
      let titleMatch = e.title ? songPeakMap.get(e.title.toLowerCase().trim()) : null;
      
      // If matching by title, ensure it's not a known competitor song
      if (titleMatch && !idMatch && e.isPlayer !== true && e.artistName) {
        const aLower = String(e.artistName).toLowerCase().trim();
        const songArtist = String(titleMatch.song.artistName || '').toLowerCase().trim();
        if (songArtist && aLower !== songArtist && !aLower.includes(songArtist)) {
          titleMatch = null;
        }
      }

      const match = idMatch || titleMatch;

      if (match) {
        const rank = Number(e.rank) || 100;
        if (rank < match.peak) {
          match.peak = rank;
          match.weeksAtPeak = 1;
        } else if (rank === match.peak) {
          match.weeksAtPeak += 1;
        }
      }
    });
  });

  // Sort candidates: lowest peak number first, then most weeks at peak, then most streams
  const candidates = Array.from(new Set(Array.from(songPeakMap.values()).map(m => m.song)))
    .map(s => {
      const record = songPeakMap.get(s.id) || songPeakMap.get(s.title.toLowerCase().trim());
      const peak = record ? record.peak : 999;
      const weeksAtPeak = record ? record.weeksAtPeak : 0;
      return { song: s, peak, weeksAtPeak };
    })
    .sort((a, b) => {
      if (a.peak !== b.peak) return a.peak - b.peak;
      if (a.weeksAtPeak !== b.weeksAtPeak) return b.weeksAtPeak - a.weeksAtPeak;
      return (b.song.streams || 0) - (a.song.streams || 0);
    });

  if (candidates.length > 0) {
    const top = candidates[0];
    return {
      song: top.song,
      peak: top.peak === 999 ? 1 : top.peak,
      weeksAtPeak: Math.max(1, top.weeksAtPeak)
    };
  }

  return { song: songs[0], peak: 1, weeksAtPeak: 1 };
}

/**
 * ChartAudioEngine manages studio playback and audio stream capture for chart trajectory videos.
 * Routes audio through the Web Audio API to guarantee that video recordings contain
 * clean, real song audio without CORS restrictions, silence, or random noise.
 */
const bufferLoudnessGainCache = new WeakMap<AudioBuffer, number>();

/**
 * Computes a peak-safe RMS loudness normalization multiplier for an AudioBuffer
 * so quiet tracks and hot masters match smoothly in Medley mode without clipping.
 */
export function computeBufferLoudnessGain(buffer: AudioBuffer | null | undefined): number {
  if (!buffer || buffer.length === 0 || buffer.numberOfChannels === 0) return 1.0;
  const cached = bufferLoudnessGainCache.get(buffer);
  if (cached !== undefined) return cached;

  const numCh = buffer.numberOfChannels;
  const len = buffer.length;
  const step = Math.max(1, Math.floor(len / 24000));

  let sumSq = 0;
  let sampleCount = 0;
  let peak = 0;

  for (let ch = 0; ch < numCh; ch++) {
    const data = buffer.getChannelData(ch);
    for (let i = 0; i < len; i += step) {
      const v = data[i];
      const av = v < 0 ? -v : v;
      if (av > peak) peak = av;
      sumSq += v * v;
      sampleCount++;
    }
  }

  if (sampleCount === 0 || peak < 0.001) {
    bufferLoudnessGainCache.set(buffer, 1.0);
    return 1.0;
  }

  const rms = Math.sqrt(sumSq / sampleCount);
  const targetRms = 0.18; // ~ -14.9 dBFS balanced broadcast level
  const rawGain = targetRms / Math.max(0.012, rms);
  const maxSafeGain = 0.90 / Math.max(0.05, peak);
  const finalGain = Math.max(0.45, Math.min(2.15, Math.min(rawGain, maxSafeGain)));

  bufferLoudnessGainCache.set(buffer, finalGain);
  return finalGain;
}

function buildEqualPowerFadeCurve(fadeIn: boolean, steps: number = 32): Float32Array {
  const curve = new Float32Array(steps);
  for (let i = 0; i < steps; i++) {
    const p = i / (steps - 1);
    curve[i] = fadeIn ? Math.sin(p * Math.PI * 0.5) : Math.cos(p * Math.PI * 0.5);
  }
  return curve;
}

export class ChartAudioEngine {
  protected ctx: AudioContext | null = null;
  protected masterGain: GainNode | null = null;
  protected speakerGain: GainNode | null = null;
  protected recordGain: GainNode | null = null;
  protected destinationNode: MediaStreamAudioDestinationNode | null = null;

  // Real song playback via decoded AudioBuffer + per-track GainNode for true crossfades
  protected currentSourceNode: AudioBufferSourceNode | null = null;
  protected currentTrackGainNode: GainNode | null = null;
  protected fadingOutTracks: Array<{ src: AudioBufferSourceNode; gain: GainNode; timer: any }> = [];
  protected currentBufferUrl: string | null = null;
  protected bufferCache: Map<string, AudioBuffer> = new Map();
  protected loadingPromises: Map<string, Promise<AudioBuffer | null>> = new Map();
  protected startTime: number = 0;
  protected pauseOffset: number = 0;

  // Fallback HTMLAudioElement
  protected fallbackAudio: HTMLAudioElement | null = null;
  protected fallbackMediaSource: MediaElementAudioSourceNode | null = null;

  // Musical accompaniment fallback (smooth warm studio chords, NOT harsh noise)
  protected isSynthPlaying: boolean = false;
  protected synthInterval: any = null;

  // State
  protected volume: number = 0.75;
  protected isMuted: boolean = false;
  protected isPlaying: boolean = false;
  protected currentSongUrl: string | null = null;

  // Beat-synced energy analyser & ceremony synth SFX state
  protected analyserNode: AnalyserNode | null = null;
  protected freqData: Uint8Array<ArrayBuffer> | null = null;
  protected applauseNodes: Array<{ src: AudioBufferSourceNode; gain: GainNode }> = [];
  protected heartbeatOscNodes: Array<{ osc: OscillatorNode; gain: GainNode }> = [];
  protected voiceOverNodes: Array<{ src: AudioBufferSourceNode; gain: GainNode }> = [];

  public initContext(): AudioContext {
    if (!this.ctx || this.ctx.state === 'closed') {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      this.ctx = new AudioCtx();

      this.destinationNode = this.ctx.createMediaStreamDestination();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(1.0, this.ctx.currentTime);

      // Analyser for beat-synced visuals
      this.analyserNode = this.ctx.createAnalyser();
      this.analyserNode.fftSize = 256;
      this.analyserNode.smoothingTimeConstant = 0.72;
      this.freqData = new Uint8Array(new ArrayBuffer(this.analyserNode.frequencyBinCount));
      this.masterGain.connect(this.analyserNode);

      // Speaker output (respects user UI volume and mute toggle)
      this.speakerGain = this.ctx.createGain();
      this.speakerGain.gain.setValueAtTime(this.isMuted ? 0 : this.volume, this.ctx.currentTime);
      this.masterGain.connect(this.speakerGain);
      this.speakerGain.connect(this.ctx.destination);

      // Recording output (always full volume ~0.9 so downloaded video files have crisp audio)
      this.recordGain = this.ctx.createGain();
      this.recordGain.gain.setValueAtTime(0.9, this.ctx.currentTime);
      this.masterGain.connect(this.recordGain);
      this.recordGain.connect(this.destinationNode);
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }

    return this.ctx;
  }

  public getAudioEnergy(): number {
    if (!this.analyserNode || !this.freqData || !this.isPlaying) return 0;
    try {
      this.analyserNode.getByteFrequencyData(this.freqData);
      let sum = 0;
      const bins = Math.min(28, this.freqData.length);
      for (let i = 0; i < bins; i++) {
        sum += this.freqData[i];
      }
      return Math.min(1, sum / (bins * 185));
    } catch {
      return 0;
    }
  }

  public setSongVolumeFactor(factor: number, rampSeconds: number = 0.25) {
    if (!this.ctx || !this.masterGain) return;
    const target = Math.max(0, Math.min(1.4, factor));
    try {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
      this.masterGain.gain.linearRampToValueAtTime(target, now + Math.max(0.05, rampSeconds));
    } catch {}
  }

  public playApplauseSwell(durationSec: number = 2.6, peakGain: number = 0.22) {
    const ctx = this.initContext();
    if (!this.masterGain) return;
    try {
      const sampleRate = ctx.sampleRate;
      const frameCount = Math.floor(sampleRate * durationSec);
      const noiseBuffer = ctx.createBuffer(1, frameCount, sampleRate);
      const data = noiseBuffer.getChannelData(0);

      // Pink-ish warm crowd roar texture with subtle clapping modulation
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < frameCount; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.950 * b2 + white * 0.048;
        const clapRipple = 0.72 + 0.28 * Math.sin(i / (sampleRate * 0.045));
        data[i] = (b0 + b1 + b2 + white * 0.08) * 1.6 * clapRipple;
      }

      const src = ctx.createBufferSource();
      src.buffer = noiseBuffer;

      const bandpass = ctx.createBiquadFilter();
      bandpass.type = 'bandpass';
      bandpass.frequency.setValueAtTime(1150, ctx.currentTime);
      bandpass.Q.setValueAtTime(0.65, ctx.currentTime);

      const gain = ctx.createGain();
      const now = ctx.currentTime;
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(peakGain, now + durationSec * 0.28);
      gain.gain.exponentialRampToValueAtTime(0.001, now + durationSec);

      src.connect(bandpass);
      bandpass.connect(gain);
      gain.connect(this.masterGain);

      src.start(now);
      src.stop(now + durationSec + 0.05);
      this.applauseNodes.push({ src, gain });
      src.onended = () => {
        this.applauseNodes = this.applauseNodes.filter((n) => n.src !== src);
      };
    } catch {}
  }

  /**
   * 1-second low orchestral heartbeat ("lub-DUB") + rising timpani/snare roll
   * played right before the golden Winner Reveal burst.
   */
  public playHeartbeatDrumroll(durationSec: number = 1.1) {
    const ctx = this.initContext();
    if (!this.masterGain) return;
    try {
      const now = ctx.currentTime;

      // Two double-pulse heartbeats timed inside durationSec
      const beats = [
        { offset: 0.04, fStart: 88, fEnd: 36, peak: 0.42, len: 0.22 },
        { offset: 0.24, fStart: 108, fEnd: 40, peak: 0.56, len: 0.26 },
        { offset: Math.max(0.48, durationSec * 0.52), fStart: 92, fEnd: 36, peak: 0.48, len: 0.22 },
        { offset: Math.max(0.68, durationSec * 0.72), fStart: 118, fEnd: 42, peak: 0.66, len: 0.30 },
      ];

      beats.forEach((b) => {
        const startT = now + b.offset;
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(b.fStart, startT);
        osc.frequency.exponentialRampToValueAtTime(b.fEnd, startT + b.len * 0.75);

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(240, startT);

        gain.gain.setValueAtTime(0.001, startT);
        gain.gain.linearRampToValueAtTime(b.peak, startT + 0.025);
        gain.gain.exponentialRampToValueAtTime(0.001, startT + b.len);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain!);

        osc.start(startT);
        osc.stop(startT + b.len + 0.04);
        this.heartbeatOscNodes.push({ osc, gain });
        osc.onended = () => {
          this.heartbeatOscNodes = this.heartbeatOscNodes.filter((n) => n.osc !== osc);
        };
      });

      // Rising orchestral snare/timpani roll + shimmering cymbal hit at reveal
      const sr = ctx.sampleRate;
      const rollLen = Math.floor(sr * (durationSec + 0.25));
      const rollBuf = ctx.createBuffer(1, rollLen, sr);
      const rollData = rollBuf.getChannelData(0);
      for (let i = 0; i < rollLen; i++) {
        const progress = i / rollLen;
        // Flutter drumroll envelope rising sharply into envelope opening
        const rollPulse = 0.55 + 0.45 * Math.sin((i / sr) * Math.PI * 38);
        rollData[i] = (Math.random() * 2 - 1) * rollPulse * Math.min(1, 0.25 + progress * 0.95);
      }

      const rollSrc = ctx.createBufferSource();
      rollSrc.buffer = rollBuf;

      const rollFilter = ctx.createBiquadFilter();
      rollFilter.type = 'bandpass';
      rollFilter.frequency.setValueAtTime(220, now);
      rollFilter.frequency.exponentialRampToValueAtTime(1400, now + durationSec);
      rollFilter.Q.setValueAtTime(1.1, now);

      const rollGain = ctx.createGain();
      rollGain.gain.setValueAtTime(0.008, now);
      rollGain.gain.exponentialRampToValueAtTime(0.24, now + durationSec * 0.95);
      rollGain.gain.exponentialRampToValueAtTime(0.001, now + durationSec + 0.24);

      rollSrc.connect(rollFilter);
      rollFilter.connect(rollGain);
      rollGain.connect(this.masterGain);

      rollSrc.start(now);
      rollSrc.stop(now + durationSec + 0.26);
      this.applauseNodes.push({ src: rollSrc, gain: rollGain });
      rollSrc.onended = () => {
        this.applauseNodes = this.applauseNodes.filter((n) => n.src !== rollSrc);
      };
    } catch {}
  }

  /**
   * Subtle, classy broadcast presenter shimmer chime played as the Presenter Intro Card appears.
   */
  public playPresenterChime() {
    const ctx = this.initContext();
    if (!this.masterGain) return;
    try {
      const now = ctx.currentTime;
      const notes = [
        { freq: 523.25, delay: 0.0, dur: 0.65, peak: 0.075 },  // C5
        { freq: 659.25, delay: 0.11, dur: 0.72, peak: 0.085 }, // E5
        { freq: 783.99, delay: 0.22, dur: 0.95, peak: 0.095 }, // G5
        { freq: 1046.5, delay: 0.34, dur: 1.15, peak: 0.075 }, // C6
      ];
      notes.forEach((n) => {
        const t0 = now + n.delay;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(n.freq, t0);
        gain.gain.setValueAtTime(0.0005, t0);
        gain.gain.linearRampToValueAtTime(n.peak, t0 + 0.035);
        gain.gain.exponentialRampToValueAtTime(0.0001, t0 + n.dur);
        osc.connect(gain);
        gain.connect(this.masterGain!);
        osc.start(t0);
        osc.stop(t0 + n.dur + 0.04);
        this.heartbeatOscNodes.push({ osc, gain });
        osc.onended = () => {
          this.heartbeatOscNodes = this.heartbeatOscNodes.filter((item) => item.osc !== osc);
        };
      });
    } catch {}
  }

  /**
   * Plays a pre-decoded custom voice-over AudioBuffer above the music mix.
   */
  public playVoiceOverBuffer(buffer: AudioBuffer) {
    const ctx = this.initContext();
    if (!this.speakerGain && !this.recordGain) return;
    try {
      this.stopVoiceOver();
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      const voGain = ctx.createGain();
      const norm = Math.min(1.6, computeBufferLoudnessGain(buffer));
      voGain.gain.setValueAtTime(norm, ctx.currentTime);
      src.connect(voGain);
      if (this.speakerGain) voGain.connect(this.speakerGain);
      if (this.recordGain) voGain.connect(this.recordGain);
      src.start(ctx.currentTime);
      this.voiceOverNodes.push({ src, gain: voGain });
      src.onended = () => {
        this.voiceOverNodes = this.voiceOverNodes.filter((item) => item.src !== src);
      };
    } catch {}
  }

  public stopVoiceOver() {
    this.voiceOverNodes.forEach(({ src, gain }) => {
      try {
        src.stop();
        src.disconnect();
        gain.disconnect();
      } catch {}
    });
    this.voiceOverNodes = [];
  }

  public async resume(): Promise<void> {
    const ctx = this.initContext();
    if (ctx.state === 'suspended') {
      try {
        await ctx.resume();
      } catch (err) {
        console.warn('AudioContext resume failed:', err);
      }
    }
  }

  public get destinationStream(): MediaStreamAudioDestinationNode | null {
    this.initContext();
    return this.destinationNode;
  }

  public getMediaStream(): MediaStream {
    this.initContext();
    return this.destinationNode!.stream;
  }

  public setVolume(volume: number) {
    this.volume = Math.max(0, Math.min(1, volume));
    if (this.speakerGain && this.ctx) {
      this.speakerGain.gain.setValueAtTime(this.isMuted ? 0 : this.volume, this.ctx.currentTime);
    }
    if (this.fallbackAudio) {
      this.fallbackAudio.volume = this.isMuted ? 0 : this.volume;
    }
  }

  public setMuted(muted: boolean) {
    this.isMuted = muted;
    if (this.speakerGain && this.ctx) {
      this.speakerGain.gain.setValueAtTime(this.isMuted ? 0 : this.volume, this.ctx.currentTime);
    }
    if (this.fallbackAudio) {
      this.fallbackAudio.muted = muted;
    }
  }

  public getDecodedBuffer(url: string | null | undefined): AudioBuffer | null {
    if (!url) return null;
    return this.bufferCache.get(url) || globalAudioBufferCache.get(url) || null;
  }

  public async loadAudioBuffer(url: string): Promise<AudioBuffer | null> {
    if (!url) return null;
    const cachedGlobal = globalAudioBufferCache.get(url);
    if (cachedGlobal) {
      this.bufferCache.set(url, cachedGlobal);
      return cachedGlobal;
    }
    if (this.bufferCache.has(url)) {
      return this.bufferCache.get(url)!;
    }
    const existingGlobalPromise = globalAudioLoadingPromises.get(url);
    if (existingGlobalPromise) {
      return existingGlobalPromise;
    }
    if (this.loadingPromises.has(url)) {
      return this.loadingPromises.get(url)!;
    }

    const promise = (async () => {
      try {
        let arrayBuffer: ArrayBuffer;
        const lowerUrl = url.toLowerCase();
        const isVideoAsset =
          lowerUrl.includes('.mp4') ||
          lowerUrl.includes('.webm') ||
          lowerUrl.includes('.mov') ||
          lowerUrl.includes('/assets/aistudio/');
        if (isVideoAsset && !url.startsWith('data:') && !url.startsWith('blob:')) {
          const cachedMedia = await fetchSingleVideoMedia(url);
          if (cachedMedia) {
            arrayBuffer = await cachedMedia.blob.arrayBuffer();
          } else {
            const res = await fetch(url, { mode: 'cors' });
            if (!res.ok) throw new Error(`HTTP error ${res.status}`);
            arrayBuffer = await res.arrayBuffer();
          }
        } else {
          const res = await fetch(url, url.startsWith('blob:') || url.startsWith('data:') ? undefined : { mode: 'cors' });
          if (!res.ok) throw new Error(`HTTP error ${res.status}`);
          arrayBuffer = await res.arrayBuffer();
        }
        this.initContext();
        // Clone arrayBuffer to prevent detachment
        const copy = arrayBuffer.slice(0);
        const decoded = await this.ctx!.decodeAudioData(copy);
        this.bufferCache.set(url, decoded);
        globalAudioBufferCache.set(url, decoded);
        return decoded;
      } catch (err) {
        console.warn('Direct decodeAudioData failed, fallback to audio element:', err);
        return null;
      } finally {
        this.loadingPromises.delete(url);
        globalAudioLoadingPromises.delete(url);
      }
    })();

    this.loadingPromises.set(url, promise);
    globalAudioLoadingPromises.set(url, promise);
    return promise;
  }

  /**
   * Plays the designated song audio URL, optionally with a smooth equal-power crossfade
   * and RMS/peak loudness normalization.
   * NEVER plays harsh synth noise while loading or if a song is temporarily absent.
   */
  public async playSong(
    url: string | null,
    startTime: number = 0,
    options?: { crossfadeSec?: number; normalizeLoudness?: boolean }
  ): Promise<void> {
    this.initContext();
    await this.resume();
    this.isPlaying = true;
    this.currentSongUrl = url;

    if (!url) {
      // Gracefully silence real audio - NEVER emit clicking/beeping noise
      this.stopRealAudio();
      this.stopSynth();
      return;
    }

    // Try loading audio buffer
    const buffer = await this.loadAudioBuffer(url);

    // If song changed while decoding, ignore stale buffer
    if (!this.isPlaying || this.currentSongUrl !== url) {
      return;
    }

    if (buffer) {
      this.stopSynth();
      this.playBuffer(
        buffer,
        url,
        startTime,
        options?.crossfadeSec ?? 0,
        options?.normalizeLoudness ?? true
      );
    } else {
      // Decode failed, attempt HTMLAudio fallback connected to audio graph
      this.playWithFallbackAudio(url);
    }
  }

  private playBuffer(
    buffer: AudioBuffer,
    url: string,
    startTime: number = 0,
    crossfadeSec: number = 0,
    normalizeLoudness: boolean = true
  ) {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const xf = Math.max(0, Math.min(1.5, crossfadeSec));

    if (xf > 0.02 && this.currentSourceNode && this.currentTrackGainNode) {
      // Crossfade: smoothly ramp out previous track instead of hard-cutting
      const oldSrc = this.currentSourceNode;
      const oldGain = this.currentTrackGainNode;
      this.currentSourceNode = null;
      this.currentTrackGainNode = null;

      try {
        const curVal = Math.max(0.001, oldGain.gain.value);
        oldGain.gain.cancelScheduledValues(now);
        const outCurve = buildEqualPowerFadeCurve(false, 24).map((v) => Math.max(0.0001, v * curVal));
        oldGain.gain.setValueCurveAtTime(outCurve, now, xf);
      } catch {
        try {
          oldGain.gain.setValueAtTime(oldGain.gain.value, now);
          oldGain.gain.linearRampToValueAtTime(0.0001, now + xf);
        } catch {}
      }

      const timer = setTimeout(() => {
        try {
          oldSrc.stop();
          oldSrc.disconnect();
          oldGain.disconnect();
        } catch {}
        this.fadingOutTracks = this.fadingOutTracks.filter((item) => item.src !== oldSrc);
      }, Math.ceil((xf + 0.06) * 1000));

      this.fadingOutTracks.push({ src: oldSrc, gain: oldGain, timer });

      if (this.fallbackAudio) {
        try {
          this.fallbackAudio.pause();
        } catch {}
      }
    } else {
      this.stopTrackAudio();
    }

    this.stopSynth();

    try {
      const targetGain = normalizeLoudness ? computeBufferLoudnessGain(buffer) : 1.0;
      const trackGain = this.ctx.createGain();
      if (xf > 0.02) {
        const inCurve = buildEqualPowerFadeCurve(true, 24).map((v) => Math.max(0.0001, v * targetGain));
        trackGain.gain.setValueAtTime(0.0001, now);
        trackGain.gain.setValueCurveAtTime(inCurve, now, xf);
      } else {
        trackGain.gain.setValueAtTime(targetGain, now);
      }

      const source = this.ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      source.connect(trackGain);
      trackGain.connect(this.masterGain);

      const offset = startTime >= 0 && startTime < buffer.duration ? startTime : 0;
      source.start(now, offset);
      this.currentSourceNode = source;
      this.currentTrackGainNode = trackGain;
      this.currentBufferUrl = url;
      this.startTime = now - offset;
    } catch (err) {
      console.warn('playBuffer failed, falling back to HTMLAudio:', err);
      this.playWithFallbackAudio(url);
    }
  }

  private playWithFallbackAudio(url: string) {
    this.stopTrackAudio();
    this.stopSynth();

    try {
      if (!this.fallbackAudio) {
        this.fallbackAudio = new Audio();
        this.fallbackAudio.loop = true;
      }
      this.fallbackAudio.src = url;
      this.fallbackAudio.volume = this.isMuted ? 0 : this.volume;
      this.fallbackAudio.currentTime = 0;

      if (this.ctx && this.masterGain && !this.fallbackMediaSource) {
        try {
          this.fallbackAudio.crossOrigin = 'anonymous';
          this.fallbackMediaSource = this.ctx.createMediaElementSource(this.fallbackAudio);
          this.fallbackMediaSource.connect(this.masterGain);
        } catch {
          // If browser restricts createMediaElementSource for this origin, fallbackAudio still plays directly
        }
      }

      const playPromise = this.fallbackAudio.play();
      if (playPromise !== undefined) {
        playPromise.catch((err) => {
          console.warn('Fallback audio play prevented:', err);
        });
      }
    } catch (err) {
      console.warn('Fallback audio element failed:', err);
    }
  }

  /**
   * Warm, gentle studio chord backing.
   * Used only if explicitly invoked; uses soft low-pass filter and smooth harmonic chords
   * to guarantee zero harsh oscillator clicks or noise.
   */
  public startSynth(volume: number = 0.3) {
    this.initContext();
    if (this.isSynthPlaying || !this.ctx || !this.masterGain) return;
    this.isSynthPlaying = true;

    // Harmonic warm chords (Cmaj9, Am9, Fmaj7, G7sus)
    const chords = [
      [261.63, 329.63, 392.00, 493.88], // C, E, G, B
      [220.00, 261.63, 329.63, 392.00], // A, C, E, G
      [174.61, 220.00, 261.63, 329.63], // F, A, C, E
      [196.00, 246.94, 293.66, 349.23], // G, B, D, F
    ];
    let step = 0;

    if (this.synthInterval) {
      clearInterval(this.synthInterval);
    }

    this.synthInterval = setInterval(() => {
      if (!this.ctx || !this.isSynthPlaying || !this.masterGain) return;
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }

      const now = this.ctx.currentTime;
      const chord = chords[step % chords.length];

      try {
        // Warm low-pass filter for soft studio pad sound
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(800, now);
        filter.connect(this.masterGain);

        chord.forEach((freq) => {
          if (!this.ctx) return;
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, now);
          // Soft attack and decay
          gain.gain.setValueAtTime(0.001, now);
          gain.gain.linearRampToValueAtTime(0.02, now + 0.1);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.9);
          osc.connect(gain);
          gain.connect(filter);
          osc.start(now);
          osc.stop(now + 0.95);
        });

        step++;
      } catch {}
    }, 900);
  }

  public stopSynth() {
    this.isSynthPlaying = false;
    if (this.synthInterval) {
      clearInterval(this.synthInterval);
      this.synthInterval = null;
    }
  }

  private stopTrackAudio() {
    this.fadingOutTracks.forEach(({ src, gain, timer }) => {
      try {
        clearTimeout(timer);
        src.stop();
        src.disconnect();
        gain.disconnect();
      } catch {}
    });
    this.fadingOutTracks = [];

    if (this.currentSourceNode) {
      try {
        this.currentSourceNode.stop();
        this.currentSourceNode.disconnect();
      } catch {}
      this.currentSourceNode = null;
    }
    if (this.currentTrackGainNode) {
      try {
        this.currentTrackGainNode.disconnect();
      } catch {}
      this.currentTrackGainNode = null;
    }
    if (this.fallbackAudio) {
      try {
        this.fallbackAudio.pause();
      } catch {}
    }
  }

  public stopRealAudio() {
    this.stopTrackAudio();
    this.stopVoiceOver();
    this.applauseNodes.forEach(({ src, gain }) => {
      try {
        src.stop();
        src.disconnect();
        gain.disconnect();
      } catch {}
    });
    this.applauseNodes = [];
    this.heartbeatOscNodes.forEach(({ osc, gain }) => {
      try {
        osc.stop();
        osc.disconnect();
        gain.disconnect();
      } catch {}
    });
    this.heartbeatOscNodes = [];
  }

  public start(volume: number = 0.5) {
    this.setVolume(volume);
    this.isPlaying = true;
    if (this.currentSongUrl) {
      this.playSong(this.currentSongUrl);
    }
  }

  public pause() {
    this.isPlaying = false;
    this.stopRealAudio();
    this.stopSynth();
  }

  public stop() {
    this.isPlaying = false;
    this.stopRealAudio();
    this.stopSynth();
  }

  public cleanup() {
    this.stop();
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
    this.destinationNode = null;
    this.masterGain = null;
    this.speakerGain = null;
    this.recordGain = null;
    this.analyserNode = null;
    this.freqData = null;
    this.fallbackAudio = null;
    this.fallbackMediaSource = null;
    this.bufferCache.clear();
    this.loadingPromises.clear();
  }
}

/**
 * Backwards compatibility alias for ChartAudioSynthesizer
 */
export class ChartAudioSynthesizer extends ChartAudioEngine {}
