import { Genre } from '../../types';

export interface SpotifyImportedTrack {
  id: string;
  trackNumber: number;
  title: string;
  duration: string; // e.g. "3:24"
  durationMs: number;
  genre: Genre;
  featuredArtists: string[];
  isExplicit: boolean;
  previewUrl?: string | null;
  selected: boolean;
  originalTitle?: string;
  originalFeaturedArtists?: string[];
}

export interface SpotifyImportedAlbum {
  id: string;
  title: string;
  artistName: string;
  originalArtistName?: string;
  coverArt: string | null;
  genre: Genre;
  detectedGenre: string;
  tracks: SpotifyImportedTrack[];
  totalDurationFormatted: string;
  source: 'spotify' | 'itunes' | 'gemini' | 'preset';
}

export interface PresetAlbumOption {
  title: string;
  artist: string;
  spotifyUrl: string;
  genre: Genre;
  coverArt: string;
  description: string;
}

export const PRESET_SPOTIFY_ALBUMS: PresetAlbumOption[] = [
  {
    title: 'Midnights',
    artist: 'Taylor Swift',
    spotifyUrl: 'https://open.spotify.com/album/151w1FgRZfnKZA9FEcg9Z3',
    genre: Genre.POP,
    coverArt: 'https://image-cdn-ak.spotifycdn.com/image/ab67616d0000b273bb54dde68cd23e2a268ae0f5',
    description: '13 Tracks • Pop / Synth-Pop'
  },
  {
    title: 'Starboy',
    artist: 'The Weeknd',
    spotifyUrl: 'https://open.spotify.com/album/2ODvWsOgouMbaA5xf0RkJe',
    genre: Genre.RB,
    coverArt: 'https://image-cdn-ak.spotifycdn.com/image/ab67616d0000b2734718e2b124f79258be7bc452',
    description: '18 Tracks • R&B / Pop'
  },
  {
    title: 'IGOR',
    artist: 'Tyler, The Creator',
    spotifyUrl: 'https://open.spotify.com/album/5zi7WsKlIiUXv09tbGLKsE',
    genre: Genre.RAP,
    coverArt: 'https://image-cdn-fa.spotifycdn.com/image/ab67616d0000b27330a635de2bb0caa4e26f6abb',
    description: '12 Tracks • Rap / Hip-Hop'
  },
  {
    title: 'Un Verano Sin Ti',
    artist: 'Bad Bunny',
    spotifyUrl: 'https://open.spotify.com/album/3RQQmkQEvNCY4prGKE6oc5',
    genre: Genre.LATIN,
    coverArt: 'https://image-cdn-ak.spotifycdn.com/image/ab67616d0000b27349d694203245f241a1bcaa72',
    description: '23 Tracks • Latin / Reggaeton'
  },
  {
    title: 'Global Warming',
    artist: 'Pitbull',
    spotifyUrl: 'https://open.spotify.com/album/4aawyAB9vmqN3uQ7FjRGTy',
    genre: Genre.POP,
    coverArt: 'https://image-cdn-fa.spotifycdn.com/image/ab67616d0000b2732c5b24ecfa39523a75c993c4',
    description: '18 Tracks • Pop / Dance'
  }
];

export function extractSpotifyAlbumId(input: string): string | null {
  const clean = input.trim();
  const idMatch = clean.match(/(?:(?:album|track)[\/:])([a-zA-Z0-9]{22})/i) || clean.match(/^([a-zA-Z0-9]{22})$/);
  return idMatch ? idMatch[1] : null;
}

export function formatMsToDuration(ms: number): string {
  if (!ms || isNaN(ms) || ms <= 0) return '3:00';
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;
}

export function mapToGameGenre(genreStr?: string, fallback: Genre = Genre.POP): Genre {
  if (!genreStr) return fallback;
  const g = genreStr.toLowerCase();
  if (g.includes('hip-hop') || g.includes('hip hop') || g.includes('rap') || g.includes('trap')) return Genre.RAP;
  if (g.includes('r&b') || g.includes('r and b') || g.includes('soul') || g.includes('funk') || g.includes('rnb')) return Genre.RB;
  if (g.includes('k-pop') || g.includes('kpop') || g.includes('korean')) return Genre.KPOP;
  if (g.includes('latin') || g.includes('reggaeton') || g.includes('bachata') || g.includes('salsa') || g.includes('urbano')) return Genre.LATIN;
  if (g.includes('afro') || g.includes('amapiano') || g.includes('afrobeats') || g.includes('afropop') || g.includes('nigerian')) return Genre.AFROBEATS;
  if (g.includes('country') || g.includes('americana') || g.includes('bluegrass')) return Genre.COUNTRY;
  if (g.includes('electronic') || g.includes('dance') || g.includes('edm') || g.includes('house') || g.includes('techno') || g.includes('synth')) return Genre.ELECTRONIC;
  if (g.includes('metal') || g.includes('hard rock') || g.includes('punk') || g.includes('rock') || g.includes('grunge')) return Genre.ROCK;
  if (g.includes('indie') || g.includes('folk')) return Genre.INDIE;
  if (g.includes('alternative') || g.includes('alt-rock') || g.includes('alt pop') || g.includes('grunge')) return Genre.ALTERNATIVE;
  if (g.includes('pop')) return Genre.POP;
  return fallback;
}

export function extractFeaturedArtists(trackTitle: string, subtitle?: string, albumArtist?: string): { cleanTitle: string; featuredArtists: string[] } {
  const featMatch = trackTitle.match(/[\(\[](?:feat\.|ft\.|featuring)\s+([^\)\]]+)[\)\]]/i);
  let cleanTitle = trackTitle;
  const featured = new Set<string>();

  if (featMatch) {
    cleanTitle = trackTitle.replace(/[\(\[](?:feat\.|ft\.|featuring)\s+[^\)\]]+[\)\]]/i, '').trim();
    const names = featMatch[1].split(/[,&]|\band\b/i).map(n => n.trim()).filter(Boolean);
    names.forEach(n => featured.add(n));
  }

  if (subtitle && albumArtist) {
    const artists = subtitle.split(/[,&]|\band\b/i).map(n => n.trim()).filter(Boolean);
    artists.forEach(a => {
      if (a.toLowerCase() !== albumArtist.toLowerCase() && a.length > 1) {
        featured.add(a);
      }
    });
  }

  return { cleanTitle, featuredArtists: Array.from(featured) };
}

/**
 * Queries iTunes Search API (has open CORS) to look up genre and collection info
 */
export async function fetchGenreFromItunes(albumTitle: string, artistName?: string): Promise<{ genre: string; collectionId?: number; artwork?: string; artistName?: string } | null> {
  try {
    const term = `${albumTitle} ${artistName || ''}`.trim();
    const res = await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(term)}&entity=album&limit=1`);
    if (!res.ok) return null;
    const json = await res.json();
    if (json.results && json.results.length > 0) {
      const match = json.results[0];
      return {
        genre: match.primaryGenreName || 'Pop',
        collectionId: match.collectionId,
        artwork: match.artworkUrl100 ? match.artworkUrl100.replace('100x100bb', '640x640bb') : undefined,
        artistName: match.artistName
      };
    }
  } catch (err) {
    // Non-fatal
  }
  return null;
}

/**
 * Fallback to iTunes track lookup if Spotify embed direct access is unavailable
 */
export async function fetchTracksFromItunes(collectionId: number, defaultGenre: Genre): Promise<SpotifyImportedTrack[]> {
  try {
    const res = await fetch(`https://itunes.apple.com/lookup?id=${collectionId}&entity=song`);
    if (!res.ok) return [];
    const json = await res.json();
    const rawTracks = (json.results || []).filter((r: any) => r.wrapperType === 'track');
    return rawTracks.map((t: any, index: number) => {
      const durationMs = t.trackTimeMillis || 180000;
      const { cleanTitle, featuredArtists } = extractFeaturedArtists(t.trackName || `Track ${index + 1}`);
      const trackGenre = mapToGameGenre(t.primaryGenreName, defaultGenre);
      return {
        id: `trk_${t.trackId || index}_${Date.now()}`,
        trackNumber: t.trackNumber || index + 1,
        title: cleanTitle,
        duration: formatMsToDuration(durationMs),
        durationMs,
        genre: trackGenre,
        featuredArtists,
        isExplicit: t.trackExplicitness === 'explicit',
        previewUrl: t.previewUrl || null,
        selected: true
      };
    });
  } catch {
    return [];
  }
}

/**
 * Primary function to fetch and construct Spotify album data
 */
export async function fetchSpotifyAlbum(input: string, fallbackGenre: Genre = Genre.POP): Promise<SpotifyImportedAlbum> {
  const albumId = extractSpotifyAlbumId(input);

  if (!albumId) {
    // If not a standard URL, maybe it's a search term or album name
    const itunesInfo = await fetchGenreFromItunes(input.trim());
    if (itunesInfo && itunesInfo.collectionId) {
      const gameGenre = mapToGameGenre(itunesInfo.genre, fallbackGenre);
      const tracks = await fetchTracksFromItunes(itunesInfo.collectionId, gameGenre);
      if (tracks.length > 0) {
        const totalMs = tracks.reduce((acc, t) => acc + t.durationMs, 0);
        return {
          id: `custom_${Date.now()}`,
          title: input.trim(),
          artistName: 'Imported Artist',
          coverArt: itunesInfo.artwork || null,
          genre: gameGenre,
          detectedGenre: itunesInfo.genre,
          tracks,
          totalDurationFormatted: formatMsToDuration(totalMs),
          source: 'itunes'
        };
      }
    }
    throw new Error('Please enter a valid Spotify album link (e.g., https://open.spotify.com/album/...)');
  }

  // Check preset matches
  const preset = PRESET_SPOTIFY_ALBUMS.find(p => p.spotifyUrl.includes(albumId));

  // 1. Try local dev proxy endpoint
  try {
    const proxyRes = await fetch(`/api/spotify-album?id=${albumId}`);
    if (proxyRes.ok) {
      const data = await proxyRes.json();
      if (data.success && data.entity) {
        const entity = data.entity;
        const albumTitle = entity.title || 'Untitled Album';
        const artistName = entity.artist || (preset ? preset.artist : 'Unknown Artist');
        const coverArt = entity.coverArt || (preset ? preset.coverArt : null);

        // Fetch genre detection from iTunes in parallel
        const itunesInfo = await fetchGenreFromItunes(albumTitle, artistName);
        const detectedGenreStr = itunesInfo?.genre || (preset ? preset.genre : 'Pop');
        const albumGenre = mapToGameGenre(detectedGenreStr, fallbackGenre);

        const rawList = entity.trackList || [];
        const tracks: SpotifyImportedTrack[] = rawList.map((t: any, index: number) => {
          const durationMs = t.duration || 180000;
          const rawTitle = t.title || `Track ${index + 1}`;
          const { cleanTitle, featuredArtists } = extractFeaturedArtists(rawTitle, t.subtitle, artistName);
          return {
            id: `sp_${t.uid || index}_${Date.now()}`,
            trackNumber: index + 1,
            title: cleanTitle,
            duration: formatMsToDuration(durationMs),
            durationMs,
            genre: albumGenre,
            featuredArtists,
            isExplicit: !!t.isExplicit,
            previewUrl: t.audioPreview?.url || null,
            selected: true
          };
        });

        // Enrich missing track previews via iTunes lookup if collectionId is present
        if (itunesInfo?.collectionId) {
          try {
            const itunesTracks = await fetchTracksFromItunes(itunesInfo.collectionId, albumGenre);
            if (itunesTracks.length > 0) {
              tracks.forEach(track => {
                if (!track.previewUrl) {
                  const normT = track.title.toLowerCase().replace(/[^a-z0-9]/g, '');
                  const match = itunesTracks.find(it => {
                    const normI = it.title.toLowerCase().replace(/[^a-z0-9]/g, '');
                    return normI === normT || normI.includes(normT) || normT.includes(normI);
                  });
                  if (match?.previewUrl) {
                    track.previewUrl = match.previewUrl;
                  }
                }
              });
            }
          } catch {}
        }

        const totalMs = tracks.reduce((acc, t) => acc + t.durationMs, 0);

        return {
          id: entity.id || albumId,
          title: albumTitle,
          artistName,
          originalArtistName: artistName,
          coverArt,
          genre: albumGenre,
          detectedGenre: detectedGenreStr,
          tracks,
          totalDurationFormatted: formatMsToDuration(totalMs),
          source: 'spotify'
        };
      }
    }
  } catch (err) {
    // If local proxy failed, continue to fallbacks
    console.warn('Local spotify proxy failed, falling back to public APIs:', err);
  }

  // 2. Fallback: Spotify oEmbed (open CORS) + iTunes tracklist lookup
  try {
    const isSingleTrack = input.toLowerCase().includes('/track/') || input.toLowerCase().includes('track:');
    const oembedEndpoint = isSingleTrack 
      ? `https://open.spotify.com/oembed?url=https://open.spotify.com/track/${albumId}`
      : `https://open.spotify.com/oembed?url=https://open.spotify.com/album/${albumId}`;
    const oembedRes = await fetch(oembedEndpoint);
    if (oembedRes.ok) {
      const oembedData = await oembedRes.json();
      const albumTitle = oembedData.title || (preset ? preset.title : (isSingleTrack ? 'Single' : 'Album'));
      const coverArt = oembedData.thumbnail_url || (preset ? preset.coverArt : null);

      const itunesInfo = await fetchGenreFromItunes(albumTitle);
      const detectedGenre = itunesInfo?.genre || (preset ? preset.genre : 'Pop');
      const albumGenre = mapToGameGenre(detectedGenre, fallbackGenre);
      const detectedArtist = oembedData.author_name || itunesInfo?.artistName || (preset ? preset.artist : 'Artist');

      if (isSingleTrack) {
        const { cleanTitle, featuredArtists } = extractFeaturedArtists(albumTitle);
        let singlePreviewUrl: string | null = null;
        let singleArtist: string = detectedArtist;
        try {
          const searchArtist = (oembedData.author_name || itunesInfo?.artistName || '').trim();
          const query = `${cleanTitle} ${searchArtist}`.trim();
          const songRes = await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(query)}&entity=song&limit=5`);
          if (songRes.ok) {
            const songData = await songRes.json();
            if (Array.isArray(songData.results) && songData.results.length > 0) {
              // Find track matching clean title and author
              const match = songData.results.find((r: any) => {
                const normR = String(r.trackName || '').toLowerCase().replace(/[^a-z0-9]/g, '');
                const normC = cleanTitle.toLowerCase().replace(/[^a-z0-9]/g, '');
                return normR === normC || normR.includes(normC);
              }) || songData.results[0];
              if (match.previewUrl) singlePreviewUrl = match.previewUrl;
              if (match.artistName && (!searchArtist || searchArtist === 'Artist')) singleArtist = match.artistName;
            }
          }
        } catch {}

        const singleTrack: SpotifyImportedTrack = {
          id: `sp_trk_${albumId}_${Date.now()}`,
          trackNumber: 1,
          title: cleanTitle,
          duration: '3:20',
          durationMs: 200000,
          genre: albumGenre,
          featuredArtists,
          isExplicit: false,
          previewUrl: singlePreviewUrl,
          selected: true
        };
        return {
          id: albumId,
          title: cleanTitle,
          artistName: singleArtist,
          originalArtistName: singleArtist,
          coverArt: coverArt || itunesInfo?.artwork || null,
          genre: albumGenre,
          detectedGenre,
          tracks: [singleTrack],
          totalDurationFormatted: '3:20',
          source: 'spotify'
        };
      }

      if (itunesInfo && itunesInfo.collectionId) {
        const tracks = await fetchTracksFromItunes(itunesInfo.collectionId, albumGenre);
        if (tracks.length > 0) {
          const totalMs = tracks.reduce((acc, t) => acc + t.durationMs, 0);
          return {
            id: albumId,
            title: albumTitle,
            artistName: detectedArtist,
            originalArtistName: detectedArtist,
            coverArt: coverArt || itunesInfo.artwork || null,
            genre: albumGenre,
            detectedGenre,
            tracks,
            totalDurationFormatted: formatMsToDuration(totalMs),
            source: 'itunes'
          };
        }
      }
    }
  } catch (err) {
    console.warn('oEmbed + iTunes fallback failed:', err);
  }

  // 3. Fallback: If it's a known preset or matches preset title
  if (preset) {
    // We can fetch via iTunes using the preset's title and artist
    const itunesInfo = await fetchGenreFromItunes(preset.title, preset.artist);
    if (itunesInfo && itunesInfo.collectionId) {
      const tracks = await fetchTracksFromItunes(itunesInfo.collectionId, preset.genre);
      if (tracks.length > 0) {
        const totalMs = tracks.reduce((acc, t) => acc + t.durationMs, 0);
        return {
          id: albumId,
          title: preset.title,
          artistName: preset.artist,
          originalArtistName: preset.artist,
          coverArt: preset.coverArt,
          genre: preset.genre,
          detectedGenre: itunesInfo.genre,
          tracks,
          totalDurationFormatted: formatMsToDuration(totalMs),
          source: 'preset'
        };
      }
    }
  }

  throw new Error('Unable to retrieve album details from Spotify link. Please ensure the link is a valid public Spotify album.');
}
