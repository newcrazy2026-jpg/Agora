import React, { useState, useRef } from 'react';
import { ArtistProfile, Genre, ReleaseType, Song, StudioTier, LyricDepth } from '../types';
import { GENRES, Icons } from '../constants';
import {
  extractFeaturedArtists,
  fetchGenreFromItunes,
  fetchTracksFromItunes,
  formatMsToDuration,
  mapToGameGenre,
  SpotifyImportedTrack
} from '../src/services/spotifyImportService';

interface GeniusAlbumImporterProps {
  artist: ArtistProfile;
  activeMember?: any;
  onUpdateArtist: (updated: ArtistProfile) => void;
  onGoToRelease: (importedSongs?: Song[], albumTitle?: string, coverArt?: string) => void;
  onGoToDashboard: () => void;
}

export interface GeniusPresetAlbum {
  title: string;
  artist: string;
  geniusUrl: string;
  genre: Genre;
  coverArt: string;
  tracks: string[];
  description: string;
}

export const PRESET_GENIUS_ALBUMS: GeniusPresetAlbum[] = [
  {
    title: 'Room for Improvement',
    artist: 'Drake',
    geniusUrl: 'https://genius.com/albums/Drake/Room-for-improvement',
    genre: Genre.RAP,
    coverArt: 'https://images.genius.com/5f973059da20a595304b76c8c4cf318c.600x600x1.jpg',
    description: '23 Tracks • Hip-Hop / R&B • Debut Official Mixtape (2006)',
    tracks: [
      'Intro',
      'Pianist Hands (Interlude)',
      'Special (feat. Voyce)',
      'Do What U Do',
      'Money (Remix) (feat. Nickelus F)',
      'AM 2 PM (feat. Nickelus F)',
      'City Is Mine',
      'Drake’s Voice (Interlude)',
      'Something (Extended)',
      'Extra Special',
      'About the Game',
      'All This Love (feat. Voyce)',
      'A Scorpio’s Mind (feat. Nickelus F)',
      'S.T.R.E.S.S.',
      'Make Things Right (feat. Slakah the Beatchild)',
      'Video Girl',
      'Come Winter',
      'Extra Special (Bonus)',
      'Bad Meaning Good (feat. Slakah the Beatchild)',
      'Thrill Is Gone',
      'Make It Happen',
      'Storm',
      'The Presentation'
    ]
  },
  {
    title: 'Comeback Season',
    artist: 'Drake',
    geniusUrl: 'https://genius.com/albums/Drake/Comeback-season',
    genre: Genre.RAP,
    coverArt: 'https://images.genius.com/be183c5097aa4877e5d8ec1bda4f810b.600x600x1.jpg',
    description: '23 Tracks • Hip-Hop / R&B • Breakthrough Mixtape (2007)',
    tracks: [
      'The Presentation',
      'Comeback Season',
      'Closer (feat. Andreena Mill)',
      'Replacement Girl (feat. Trey Songz)',
      'City Is Mine',
      'Barry Bonds Freestyle',
      'Going in for Life',
      'Where to Now',
      'Share',
      'Give Ya (feat. Trey Songz)',
      'Don’t U Have a Man (feat. Dwele & Little Brother)',
      'Bitch Is Crazy',
      'The Last Hope (feat. Kardinal Offishall)',
      'Must Hate Skits',
      'Asthma Team',
      'Do What U Do (Remix) (feat. Malice & Nickelus F)',
      'Easy to Please (feat. Richie Sosa)',
      'Faded (feat. Nickelus F)',
      'Underdog (feat. Trey Songz)',
      'Think Good Thoughts (feat. Phonte & Elzhi)',
      'Teach U a Lesson',
      'Missin’ You (Remix)',
      'Man of the Year (feat. Lil Wayne)'
    ]
  },
  {
    title: 'So Far Gone',
    artist: 'Drake',
    geniusUrl: 'https://genius.com/albums/Drake/So-far-gone',
    genre: Genre.RAP,
    coverArt: 'https://images.genius.com/0ea0d367c0faeebf700d8d5dfd9715a3.1000x1000x1.jpg',
    description: '18 Tracks • Hip-Hop / Contemporary R&B • Iconic Mixtape (2009)',
    tracks: [
      'Lust for Life',
      'Houstatlantavegas',
      'Successful (feat. Trey Songz & Lil Wayne)',
      'Let’s Call It Off (feat. Peter Bjorn and John)',
      'November 18th',
      'Ignorant Shit (feat. Lil Wayne)',
      'A Night Off (feat. Lloyd)',
      'Say What’s Real',
      'Little Bit (feat. Lykke Li)',
      'Best I Ever Had',
      'Unstoppable (feat. Santigold & Lil Wayne)',
      'Uptown (feat. Bun B & Lil Wayne)',
      'Sooner Than Later',
      'Bria’s Interlude (feat. Omarion)',
      'The Calm',
      'Outro',
      'Brand New',
      'Congratulations'
    ]
  },
  {
    title: 'If You’re Reading This It’s Too Late',
    artist: 'Drake',
    geniusUrl: 'https://genius.com/albums/Drake/If-you-re-reading-this-it-s-too-late',
    genre: Genre.RAP,
    coverArt: 'https://images.genius.com/5dfb738e411b223ff8c13009be6faeb7.1000x1000x1.jpg',
    description: '19 Tracks • Trap / OVO Sound • Mixtape (2015)',
    tracks: [
      'Legend',
      'Energy',
      '10 Bands',
      'Know Yourself',
      'No Tellin’',
      'Madonna',
      '6 God',
      'Star67',
      'Preach (feat. PARTYNEXTDOOR)',
      'Wednesday Night Interlude (feat. PARTYNEXTDOOR)',
      'Used To (feat. Lil Wayne)',
      '6 Man',
      'Now & Forever',
      'Company (feat. Travis Scott)',
      'You & The 6',
      'Jungle',
      '6PM in New York',
      'How About Now',
      'My Side'
    ]
  },
  {
    title: 'What a Time to Be Alive',
    artist: 'Drake & Future',
    geniusUrl: 'https://genius.com/albums/Drake-and-future/What-a-time-to-be-alive',
    genre: Genre.RAP,
    coverArt: 'https://images.genius.com/4ecf55d7f1bc650a3ee41dae1fbdd4bc.1000x1000x1.jpg',
    description: '11 Tracks • Trap / Southern Hip-Hop • Collaborative Mixtape (2015)',
    tracks: [
      'Digital Dash',
      'Big Rings',
      'Live from the Gutter',
      'Diamonds Dancing',
      'Scholarships',
      'Plastic Bag',
      'I’m the Plug',
      'Change Locations',
      'Jumpman',
      'Jersey',
      '30 for 30 Freestyle'
    ]
  },
  {
    title: 'More Life',
    artist: 'Drake',
    geniusUrl: 'https://genius.com/albums/Drake/More-life',
    genre: Genre.RAP,
    coverArt: 'https://images.genius.com/791c536e885404bf46ceb1d60067645d.1000x1000x1.jpg',
    description: '22 Tracks • Dancehall / Grime / Hip-Hop • Commercial Mixtape Playlist (2017)',
    tracks: [
      'Free Smoke',
      'No Long Talk (feat. Giggs)',
      'Passionfruit',
      'Jorja Interlude',
      'Get It Together (feat. Black Coffee & Jorja Smith)',
      'Madiba Riddim',
      'Blemish',
      '4422 (feat. Sampha)',
      'Gyalchester',
      'Skepta Interlude',
      'Portland (feat. Quavo & Travis Scott)',
      'Sacrifices (feat. 2 Chainz & Young Thug)',
      'Nothings Into Somethings',
      'Teenage Fever',
      'KMT (feat. Giggs)',
      'Lose You',
      'Can’t Have Everything',
      'Glow (feat. Kanye West)',
      'Since Way Back (feat. PARTYNEXTDOOR)',
      'Fake Love',
      'Ice Melts (feat. Young Thug)',
      'Do Not Disturb'
    ]
  },
  {
    title: 'Dark Lane Demo Tapes',
    artist: 'Drake',
    geniusUrl: 'https://genius.com/albums/Drake/Dark-lane-demo-tapes',
    genre: Genre.RAP,
    coverArt: 'https://images.genius.com/83c8aa33e664bf87efcb022e3745233c.1000x1000x1.jpg',
    description: '14 Tracks • Drill / Trap / R&B • Official Mixtape (2020)',
    tracks: [
      'Deep Pockets',
      'When to Say When',
      'Chicago Freestyle (feat. Giveon)',
      'Not You Too (feat. Chris Brown)',
      'Toosie Slide',
      'Desires (feat. Future)',
      'Time Flies',
      'Landed',
      'D4L (feat. Future & Young Thug)',
      'Pain 1993 (feat. Playboi Carti)',
      'Losses',
      'From Florida With Love',
      'Demons (feat. Fivio Foreign & Sosa Geek)',
      'War'
    ]
  },
  {
    title: 'Certified Lover Boy',
    artist: 'Drake',
    geniusUrl: 'https://genius.com/albums/Drake/Certified-lover-boy',
    genre: Genre.RAP,
    coverArt: 'https://images.genius.com/5176fc8df1e15b672eaeb4b0fc995790.1000x1000x1.png',
    description: '21 Tracks • Hip-Hop / R&B • Certified Platinum',
    tracks: [
      'Champagne Poetry',
      'Papi’s Home',
      'Girls Want Girls (feat. Lil Baby)',
      'In the Bible (feat. Lil Durk & Giveon)',
      'Love All (feat. JAY-Z)',
      'Fair Trade (feat. Travis Scott)',
      'Way 2 Sexy (feat. Future & Young Thug)',
      'TSU',
      'N 2 Deep (feat. Future)',
      'Pipe Down',
      'Yebba’s Heartbreak (feat. YEBBA)',
      'No Friends In The Industry',
      'Knife Talk (feat. 21 Savage & Project Pat)',
      '7am on Bridle Path',
      'Race My Mind',
      'Fountains (feat. Tems)',
      'Get Along Better (feat. Ty Dolla $ign)',
      'You Only Live Twice (feat. Lil Wayne & Rick Ross)',
      'IMY2 (feat. Kid Cudi)',
      'Fucking Fans',
      'The Remorse'
    ]
  },
  {
    title: 'DAMN.',
    artist: 'Kendrick Lamar',
    geniusUrl: 'https://genius.com/albums/Kendrick-lamar/Damn',
    genre: Genre.RAP,
    coverArt: 'https://images.genius.com/00e84b86851ebaeec5eecb2d2f7fe70a.1000x1000x1.png',
    description: '14 Tracks • Conscious Rap • Pulitzer Prize Winner',
    tracks: [
      'BLOOD.',
      'DNA.',
      'YAH.',
      'ELEMENT.',
      'FEEL.',
      'LOYALTY. (feat. Rihanna)',
      'PRIDE.',
      'HUMBLE.',
      'LUST.',
      'LOVE. (feat. Zacari)',
      'XXX. (feat. U2)',
      'FEAR.',
      'GOD.',
      'DUCKWORTH.'
    ]
  },
  {
    title: 'UTOPIA',
    artist: 'Travis Scott',
    geniusUrl: 'https://genius.com/albums/Travis-scott/Utopia',
    genre: Genre.RAP,
    coverArt: 'https://images.genius.com/2ce9db154ca73cf1f6305a46e159a674.1000x1000x1.jpg',
    description: '19 Tracks • Trap / Experimental Hip-Hop',
    tracks: [
      'HYAENA',
      'THANK GOD',
      'MODERN JAM (feat. Teezo Touchdown)',
      'MY EYES',
      'GOD’S COUNTRY',
      'SIRENS',
      'MELTDOWN (feat. Drake)',
      'FE!N (feat. Playboi Carti)',
      'DELRESTO (ECHOES) (feat. Beyoncé)',
      'I KNOW ?',
      'TOPIA TWINS (feat. Rob49 & 21 Savage)',
      'CIRCUS MAXIMUS (feat. The Weeknd & Swae Lee)',
      'PARASAIL (feat. Yung Lean & Dave Chappelle)',
      'SKITZO (feat. Young Thug)',
      'LOST FOREVER (feat. Westside Gunn)',
      'LOOピュー (feat. Bad Bunny & The Weeknd)',
      'TELEKINESIS (feat. SZA & Future)',
      'TIL FURTHER NOTICE (feat. James Blake & 21 Savage)'
    ]
  },
  {
    title: 'SOS',
    artist: 'SZA',
    geniusUrl: 'https://genius.com/albums/Sza/Sos',
    genre: Genre.RB,
    coverArt: 'https://images.genius.com/e55ea30303c2fa57ee02b8da51d2f778.1000x1000x1.png',
    description: '23 Tracks • Contemporary R&B / Pop',
    tracks: [
      'SOS',
      'Kill Bill',
      'Seek & Destroy',
      'Low',
      'Love Language',
      'Blind',
      'Used (feat. Don Toliver)',
      'Snooze',
      'Notice Me',
      'Gone Girl',
      'Smoking on my Ex Pack',
      'Ghost in the Machine (feat. Phoebe Bridgers)',
      'F2F',
      'Nobody Gets Me',
      'Special',
      'Too Late',
      'Far',
      'Shirt',
      'Open Arms (feat. Travis Scott)',
      'I Hate U',
      'Forgiveless (feat. Ol’ Dirty Bastard)'
    ]
  },
  {
    title: 'Whole Lotta Red',
    artist: 'Playboi Carti',
    geniusUrl: 'https://genius.com/albums/Playboi-carti/Whole-lotta-red',
    genre: Genre.RAP,
    coverArt: 'https://images.genius.com/95b6dd565a0cbb105ec2c6081da262b9.1000x1000x1.png',
    description: '24 Tracks • Rage Rap / Trap',
    tracks: [
      'Rockstar Made',
      'Go2DaMoon (feat. Kanye West)',
      'Stop Breathing',
      'Beno!',
      'JumpOutTheHouse',
      'M3tamorphosis (feat. Kid Cudi)',
      'Slay3r',
      'No Sl33p',
      'New N3on',
      'Control',
      'Punk Monk',
      'On That Time',
      'King Vamp',
      'Place',
      'Sky',
      'Over',
      'ILoveUIHateU',
      'Die4Guy',
      'Not PLaying',
      'F33l Lik3 Dyin'
    ]
  }
];

export function parseGeniusAlbumUrl(url: string): { artist: string; albumTitle: string } | null {
  const clean = url.trim();
  // Match standard genius album link: https://genius.com/albums/Artist-name/Album-name
  const match = clean.match(/genius\.com\/albums\/([^\/\?#]+)\/([^\/\?#]+)/i);
  if (match) {
    const rawArtist = decodeURIComponent(match[1]).replace(/-/g, ' ').trim();
    const rawAlbum = decodeURIComponent(match[2]).replace(/-/g, ' ').trim();
    const toTitleCase = (s: string) => s.replace(/\w\S*/g, (txt) => txt.charAt(0).toUpperCase() + txt.substr(1).toLowerCase());
    return {
      artist: toTitleCase(rawArtist),
      albumTitle: toTitleCase(rawAlbum)
    };
  }
  return null;
}

export function parseRawGeniusTracklist(text: string, defaultGenre: Genre = Genre.RAP): SpotifyImportedTrack[] {
  const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  const tracks: SpotifyImportedTrack[] = [];

  lines.forEach((line, index) => {
    // Strip leading track numbers like "1.", "1 -", "01 ", "[Track 1]"
    let cleaned = line.replace(/^(?:track\s*)?\[?\d+\]?[\.\-\:\s]+/i, '').trim();
    if (!cleaned) return;

    // Check for duration at the end like "- 3:24" or "(3:24)"
    let duration = '3:15';
    let durationMs = 195000;
    const durMatch = cleaned.match(/[\(\[\-]\s*(\d{1,2}:\d{2})\s*[\)\]]?$/);
    if (durMatch) {
      duration = durMatch[1];
      const [m, s] = duration.split(':').map(Number);
      durationMs = (m * 60 + s) * 1000;
      cleaned = cleaned.replace(/[\(\[\-]\s*\d{1,2}:\d{2}\s*[\)\]]?$/, '').trim();
    }

    const { cleanTitle, featuredArtists } = extractFeaturedArtists(cleaned);

    tracks.push({
      id: `genius_track_${index + 1}_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      trackNumber: index + 1,
      title: cleanTitle || `Track ${index + 1}`,
      duration,
      durationMs,
      genre: defaultGenre,
      featuredArtists,
      isExplicit: true,
      selected: true
    });
  });

  return tracks;
}

export const GeniusAlbumImporter: React.FC<GeniusAlbumImporterProps> = ({
  artist,
  activeMember,
  onUpdateArtist,
  onGoToRelease,
  onGoToDashboard
}) => {
  const [geniusUrl, setGeniusUrl] = useState('');
  const [inputMode, setInputMode] = useState<'url' | 'rawText'>('url');
  const [rawTextTracklist, setRawTextTracklist] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Album state
  const [albumTitle, setAlbumTitle] = useState<string>('');
  const [originalArtistName, setOriginalArtistName] = useState<string>('');
  const [coverArt, setCoverArt] = useState<string | null>(null);
  const [genre, setGenre] = useState<Genre>(Genre.RAP);
  const [tracks, setTracks] = useState<SpotifyImportedTrack[]>([]);

  // Studio Settings for Imported Tracks
  const [selectedStudioTier, setSelectedStudioTier] = useState<StudioTier>('Indie');
  const [selectedLyricDepth, setSelectedLyricDepth] = useState<LyricDepth>('Poetic');
  const [freeImportMode, setFreeImportMode] = useState(true);
  const [removeFeatures, setRemoveFeatures] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [importSuccessCount, setImportSuccessCount] = useState<number | null>(null);
  const [lastImportedSongs, setLastImportedSongs] = useState<Song[]>([]);

  // Track addition modal
  const [showAddTrackModal, setShowAddTrackModal] = useState(false);
  const [customTrackTitle, setCustomTrackTitle] = useState('');
  const [customTrackDuration, setCustomTrackDuration] = useState('3:15');

  // Album Artwork Customization
  const albumCoverInputRef = useRef<HTMLInputElement>(null);
  const [showCoverUrlModal, setShowCoverUrlModal] = useState(false);
  const [customCoverUrl, setCustomCoverUrl] = useState('');

  const selectedTracksCount = tracks.filter(t => t.selected).length;
  const costPerTrack = selectedStudioTier === 'TopTier' ? 5000 : selectedStudioTier === 'Indie' ? 1200 : 250;
  const totalCost = freeImportMode ? 0 : selectedTracksCount * costPerTrack;
  const availableFunds = activeMember ? activeMember.soloMoney : (artist.stats?.money || 0);

  const handleAlbumCoverUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const result = event.target?.result as string;
        if (result) {
          setCoverArt(result);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleApplyCoverUrl = () => {
    if (!customCoverUrl.trim()) return;
    setCoverArt(customCoverUrl.trim());
    setCustomCoverUrl('');
    setShowCoverUrlModal(false);
  };

  const handleFetchGeniusUrl = async (urlToFetch?: string) => {
    const targetUrl = (urlToFetch || geniusUrl).trim();
    if (!targetUrl) {
      setErrorMsg('Please enter a Genius album link (e.g. https://genius.com/albums/Artist/Album-title).');
      return;
    }

    setIsLoading(true);
    setErrorMsg(null);
    setImportSuccessCount(null);

    try {
      // 1. Check presets first
      const matchedPreset = PRESET_GENIUS_ALBUMS.find(p => 
        p.geniusUrl.toLowerCase() === targetUrl.toLowerCase() ||
        targetUrl.toLowerCase().includes(p.title.toLowerCase().replace(/\s+/g, '-'))
      );

      if (matchedPreset) {
        setAlbumTitle(matchedPreset.title);
        setOriginalArtistName(matchedPreset.artist);
        setCoverArt(matchedPreset.coverArt);
        setGenre(matchedPreset.genre);
        const parsedTracks: SpotifyImportedTrack[] = matchedPreset.tracks.map((tName, idx) => {
          const { cleanTitle, featuredArtists } = extractFeaturedArtists(tName);
          return {
            id: `genius_preset_trk_${idx + 1}_${Date.now()}`,
            trackNumber: idx + 1,
            title: cleanTitle,
            duration: '3:20',
            durationMs: 200000,
            genre: matchedPreset.genre,
            featuredArtists,
            isExplicit: true,
            selected: true
          };
        });
        setTracks(parsedTracks);
        setIsLoading(false);
        return;
      }

      // 2. Parse from standard Genius URL
      const parsedSlug = parseGeniusAlbumUrl(targetUrl);
      let queryAlbum = parsedSlug ? parsedSlug.albumTitle : targetUrl.replace(/https?:\/\/(?:www\.)?genius\.com\/albums\/?/i, '').replace(/[\/\-_]/g, ' ').trim();
      let queryArtist = parsedSlug ? parsedSlug.artist : '';

      // 3. Query iTunes API with the extracted album and artist to get real metadata and tracks
      const itunesInfo = await fetchGenreFromItunes(queryAlbum, queryArtist);
      if (itunesInfo && itunesInfo.collectionId) {
        const itunesTracks = await fetchTracksFromItunes(itunesInfo.collectionId, mapToGameGenre(itunesInfo.genre, Genre.RAP));
        if (itunesTracks.length > 0) {
          setAlbumTitle(queryAlbum);
          setOriginalArtistName(itunesInfo.artistName || queryArtist || 'Genius Verified Artist');
          setCoverArt(itunesInfo.artwork || 'https://images.genius.com/00e84b86851ebaeec5eecb2d2f7fe70a.1000x1000x1.png');
          setGenre(mapToGameGenre(itunesInfo.genre, Genre.RAP));
          setTracks(itunesTracks);
          setIsLoading(false);
          return;
        }
      }

      // 4. If iTunes lookup didn't have track collection, build starter tracklist from the query
      setAlbumTitle(queryAlbum || 'Untitled Genius Album');
      setOriginalArtistName(queryArtist || 'Genius Verified Artist');
      setCoverArt('https://images.genius.com/00e84b86851ebaeec5eecb2d2f7fe70a.1000x1000x1.png');
      setGenre(Genre.RAP);
      const fallbackList = [
        'Intro / Prologue',
        `${queryAlbum} (Title Track)`,
        'Late Night Thoughts',
        'Visions (feat. Future)',
        'Golden Vault',
        'No Turning Back',
        'Outro / Credits'
      ];
      setTracks(fallbackList.map((tName, idx) => {
        const { cleanTitle, featuredArtists } = extractFeaturedArtists(tName);
        return {
          id: `genius_fallback_${idx + 1}_${Date.now()}`,
          trackNumber: idx + 1,
          title: cleanTitle,
          duration: '3:15',
          durationMs: 195000,
          genre: Genre.RAP,
          featuredArtists,
          isExplicit: true,
          selected: true
        };
      }));
    } catch (err: any) {
      setErrorMsg(`Failed to parse Genius album: ${err.message || 'Please check URL or use Raw Tracklist mode.'}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleParseRawText = () => {
    if (!rawTextTracklist.trim()) {
      setErrorMsg('Please paste tracklist lines first.');
      return;
    }
    setErrorMsg(null);
    const parsed = parseRawGeniusTracklist(rawTextTracklist, genre);
    if (parsed.length === 0) {
      setErrorMsg('No valid track lines could be detected from the pasted text.');
      return;
    }
    setTracks(parsed);
    if (!albumTitle) {
      setAlbumTitle('Genius Scraped Album');
    }
    if (!coverArt) {
      setCoverArt('https://images.genius.com/00e84b86851ebaeec5eecb2d2f7fe70a.1000x1000x1.png');
    }
  };

  const handleToggleTrack = (id: string) => {
    setTracks(prev => prev.map(t => t.id === id ? { ...t, selected: !t.selected } : t));
  };

  const handleToggleSelectAll = (select: boolean) => {
    setTracks(prev => prev.map(t => ({ ...t, selected: select })));
  };

  const handleAddCustomTrack = () => {
    if (!customTrackTitle.trim()) return;
    const { cleanTitle, featuredArtists } = extractFeaturedArtists(customTrackTitle.trim());
    const newTrack: SpotifyImportedTrack = {
      id: `custom_genius_${Date.now()}`,
      trackNumber: tracks.length + 1,
      title: cleanTitle,
      duration: customTrackDuration || '3:15',
      durationMs: 195000,
      genre,
      featuredArtists,
      isExplicit: true,
      selected: true
    };
    setTracks([...tracks, newTrack]);
    setCustomTrackTitle('');
    setShowAddTrackModal(false);
  };

  const handleRemoveTrack = (id: string) => {
    setTracks(prev => prev.filter(t => t.id !== id).map((t, idx) => ({ ...t, trackNumber: idx + 1 })));
  };

  const handleImportSongs = (goToReleaseAfter: boolean = false) => {
    const selectedTracks = tracks.filter(t => t.selected);
    if (selectedTracks.length === 0) {
      setErrorMsg('Please select at least one track to import.');
      return;
    }

    if (!freeImportMode && availableFunds < totalCost) {
      setErrorMsg(`Insufficient funds! Need $${totalCost.toLocaleString()}, but have $${availableFunds.toLocaleString()}.`);
      return;
    }

    setIsImporting(true);
    const playerName = activeMember ? activeMember.name : artist.name;
    const finalAlbumCover = coverArt || 'https://images.genius.com/00e84b86851ebaeec5eecb2d2f7fe70a.1000x1000x1.png';

    const newSongObjects: Song[] = selectedTracks.map((t, idx) => {
      const trackFeats = removeFeatures ? [] : t.featuredArtists;
      return {
        id: `song_genius_${Date.now()}_${idx}_${Math.random().toString(36).substring(2, 6)}`,
        title: t.title,
        status: 'Recorded',
        genre: t.genre || genre,
        projectTitle: albumTitle || 'Genius Imported Album',
        trackNumber: idx + 1,
        coverArt: finalAlbumCover,
        originalCoverArt: finalAlbumCover,
        artistName: playerName,
        featuredArtists: trackFeats,
        releaseType: selectedTracks.length === 1 ? ReleaseType.SINGLE : (selectedTracks.length >= 8 ? ReleaseType.ALBUM : ReleaseType.EP),
        duration: t.duration,
        streams: 0,
        sales: 0,
        itunesSales: 0,
        appleMusicStreams: 0,
        soundCloudStreams: 0,
        youtubeMusicStreams: 0,
        amazonMusicStreams: 0,
        releaseDate: null,
        radioSpins: 0,
        dailySalesGains: [],
        monthlyListeners: 0,
        dailyStreamGains: [],
        dailyAppleMusicStreamGains: [],
        studioTier: selectedStudioTier,
        lyricDepth: selectedLyricDepth,
        memberId: activeMember?.id,
        isExplicit: t.isExplicit
      };
    });

    const updatedMoney = freeImportMode 
      ? (activeMember ? activeMember.soloMoney : artist.stats?.money || 0)
      : Math.max(0, availableFunds - totalCost);

    const updatedArtist: ArtistProfile = {
      ...artist,
      stats: activeMember ? artist.stats : { ...artist.stats, money: updatedMoney },
      songs: [...(artist.songs || []), ...newSongObjects]
    };

    if (activeMember) {
      updatedArtist.groupMembers = (artist.groupMembers || []).map(m => 
        m.id === activeMember.id ? { ...m, soloMoney: updatedMoney } : m
      );
    }

    onUpdateArtist(updatedArtist);
    setIsImporting(false);
    setImportSuccessCount(newSongObjects.length);
    setLastImportedSongs(newSongObjects);

    if (goToReleaseAfter) {
      onGoToRelease(newSongObjects, albumTitle, finalAlbumCover);
    }
  };

  return (
    <div className="space-y-5 animate-in fade-in duration-300 select-none pb-8">
      {/* Genius Brand Header */}
      <div className="text-center space-y-2 flex flex-col items-center">
        <div className="flex items-center gap-2">
          <div className="px-2.5 py-1 rounded-lg bg-[#FFFF64] text-black font-[1000] text-sm tracking-tighter shadow-[0_0_25px_rgba(255,255,100,0.45)]">
            GENIUS
          </div>
          <span className="text-zinc-500 font-mono text-[9px] uppercase tracking-[0.2em]">
            TRACKLIST SCRAPER
          </span>
        </div>
        <h2 className="text-2xl font-[1000] tracking-tighter uppercase italic text-white">
          Genius Album Importer
        </h2>
        <p className="text-zinc-400 text-[11px] font-bold leading-relaxed">
          Import tracklists from any Genius album link or paste lines straight into your studio session.
        </p>
      </div>

      {/* Input Options Box */}
      <div className="bg-[#121212] border-2 border-[#FFFF64]/30 rounded-3xl p-4 shadow-[0_10px_40px_rgba(0,0,0,0.8)] space-y-4">
        <div className="flex flex-col gap-2.5 border-b border-white/10 pb-3">
          <div className="grid grid-cols-2 gap-1.5">
            <button
              onClick={() => setInputMode('url')}
              className={`px-3 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer ${
                inputMode === 'url'
                  ? 'bg-[#FFFF64] text-black shadow-[0_0_15px_rgba(255,255,100,0.4)]'
                  : 'text-zinc-400 hover:text-white bg-white/5'
              }`}
            >
              Genius URL
            </button>
            <button
              onClick={() => setInputMode('rawText')}
              className={`px-3 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer ${
                inputMode === 'rawText'
                  ? 'bg-[#FFFF64] text-black shadow-[0_0_15px_rgba(255,255,100,0.4)]'
                  : 'text-zinc-400 hover:text-white bg-white/5'
              }`}
            >
              Paste Lines
            </button>
          </div>

          <div className="flex items-center justify-between text-[10px] font-mono text-zinc-400">
            <span>Target Studio Genre:</span>
            <select
              value={genre}
              onChange={(e) => setGenre(e.target.value as Genre)}
              className="bg-black text-[#FFFF64] border border-[#FFFF64]/40 rounded-lg px-2.5 py-1 text-[11px] font-bold uppercase cursor-pointer"
            >
              {GENRES.map(g => (
                <option key={g} value={g}>{g}</option>
              ))}
            </select>
          </div>
        </div>

        {inputMode === 'url' ? (
          <div className="space-y-3">
            <div className="flex flex-col gap-2.5">
              <input
                type="text"
                value={geniusUrl}
                onChange={(e) => setGeniusUrl(e.target.value)}
                placeholder="Paste Genius Album Link..."
                className="w-full bg-black/80 border border-white/20 rounded-xl px-4 py-3 text-xs font-medium text-white placeholder-zinc-500 focus:outline-none focus:border-[#FFFF64] focus:ring-1 focus:ring-[#FFFF64] transition-all"
              />
              <button
                onClick={() => handleFetchGeniusUrl()}
                disabled={isLoading}
                className="w-full px-5 py-3 bg-[#FFFF64] hover:bg-[#ffff80] text-black font-[1000] text-xs uppercase tracking-wider rounded-xl transition-all shadow-[0_0_20px_rgba(255,255,100,0.3)] disabled:opacity-50 cursor-pointer flex items-center justify-center gap-2"
              >
                {isLoading ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-black border-t-transparent rounded-full animate-spin" />
                    <span>Scraping Genius...</span>
                  </>
                ) : (
                  <span>Fetch Tracklist</span>
                )}
              </button>
            </div>

            {/* Quick Presets */}
            <div className="space-y-1.5 pt-1">
              <span className="text-[9px] font-black uppercase tracking-[0.2em] text-zinc-400 block">
                Quick Verified Presets:
              </span>
              <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
                {PRESET_GENIUS_ALBUMS.map(preset => (
                  <button
                    key={preset.title}
                    onClick={() => {
                      setGeniusUrl(preset.geniusUrl);
                      handleFetchGeniusUrl(preset.geniusUrl);
                    }}
                    className="px-2.5 py-1.5 rounded-xl bg-white/5 hover:bg-[#FFFF64]/10 border border-white/10 hover:border-[#FFFF64]/40 text-[11px] font-bold text-zinc-300 hover:text-[#FFFF64] transition-all cursor-pointer flex items-center gap-1.5 shrink-0"
                  >
                    <span>{preset.artist} — {preset.title}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <textarea
              value={rawTextTracklist}
              onChange={(e) => setRawTextTracklist(e.target.value)}
              rows={5}
              placeholder="Paste raw tracklist from Genius lyrics page:&#10;1. Champagne Poetry - 5:36&#10;2. Papi's Home - 2:58"
              className="w-full bg-black/80 border border-white/20 rounded-xl p-3 text-xs font-mono text-white placeholder-zinc-500 focus:outline-none focus:border-[#FFFF64] focus:ring-1 focus:ring-[#FFFF64] transition-all"
            />
            <button
              onClick={handleParseRawText}
              className="w-full px-6 py-3 bg-[#FFFF64] hover:bg-[#ffff80] text-black font-[1000] text-xs uppercase tracking-wider rounded-xl transition-all shadow-[0_0_20px_rgba(255,255,100,0.3)] cursor-pointer"
            >
              Parse Tracklist Lines
            </button>
          </div>
        )}

        {errorMsg && (
          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-[11px] font-bold flex items-center gap-2 animate-in fade-in">
            <Icons.AlertCircle size={15} />
            <span>{errorMsg}</span>
          </div>
        )}

        {importSuccessCount !== null && (
          <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-[11px] font-black uppercase tracking-wider flex flex-col gap-2.5 animate-in fade-in">
            <div className="flex items-center gap-2">
              <Icons.CheckCircle size={18} className="text-emerald-400 shrink-0" />
              <span>Imported {importSuccessCount} tracks into your catalog!</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => onGoToRelease(lastImportedSongs, albumTitle, coverArt || undefined)}
                className="px-3 py-2 rounded-lg bg-emerald-500 text-black font-black text-[10px] hover:bg-emerald-400 transition-all cursor-pointer"
              >
                Go to Release
              </button>
              <button
                onClick={onGoToDashboard}
                className="px-3 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-white font-bold text-[10px] transition-all cursor-pointer"
              >
                Dashboard
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Album Preview & Tracklist Section */}
      {tracks.length > 0 && (
        <div className="bg-[#121212] border-2 border-white/10 rounded-3xl p-4 space-y-5 animate-in slide-in-from-bottom-4">
          {/* Header metadata row */}
          <div className="flex flex-col gap-3 pb-4 border-b border-white/10">
            <div className="flex items-start gap-3.5">
              <div className="relative group w-24 h-24 shrink-0 rounded-2xl overflow-hidden shadow-xl border-2 border-[#FFFF64]/40 bg-black">
                {coverArt ? (
                  <img src={coverArt} alt={albumTitle} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-zinc-600">
                    <Icons.Disc size={32} />
                  </div>
                )}
                <div 
                  onClick={() => albumCoverInputRef.current?.click()}
                  className="absolute inset-0 bg-black/70 opacity-0 group-hover:opacity-100 flex flex-col items-center justify-center text-[#FFFF64] text-[9px] font-black uppercase tracking-wider transition-opacity cursor-pointer text-center p-1"
                >
                  <Icons.Upload size={16} className="mb-0.5" />
                  <span>Art</span>
                </div>
                <input
                  ref={albumCoverInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleAlbumCoverUpload}
                  className="hidden"
                />
              </div>

              <div className="flex-1 min-w-0 space-y-1">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="px-2 py-0.5 rounded-full bg-[#FFFF64] text-black text-[8px] font-[1000] uppercase tracking-widest">
                    GENIUS VERIFIED
                  </span>
                  <span className="text-zinc-500 text-[10px] font-mono">
                    {tracks.length} trks • {selectedTracksCount} sel
                  </span>
                </div>

                <input
                  type="text"
                  value={albumTitle}
                  onChange={(e) => setAlbumTitle(e.target.value)}
                  placeholder="Album Title"
                  className="text-lg font-[1000] text-white tracking-tight bg-transparent border-b border-transparent hover:border-white/20 focus:border-[#FFFF64] focus:outline-none w-full"
                />

                <p className="text-[11px] font-bold text-zinc-400 truncate">
                  Orig: <span className="text-[#FFFF64]">{originalArtistName || 'Various'}</span> •{' '}
                  <span className="text-white">{activeMember ? activeMember.name : artist.name}</span>
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              <button
                onClick={() => setShowCoverUrlModal(true)}
                className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-[10px] font-bold text-zinc-300 hover:text-white transition-all cursor-pointer border border-white/10"
              >
                Artwork URL
              </button>
              <button
                onClick={() => handleToggleSelectAll(true)}
                className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-[10px] font-bold text-zinc-300 hover:text-white transition-all cursor-pointer border border-white/10"
              >
                Select All
              </button>
              <button
                onClick={() => handleToggleSelectAll(false)}
                className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-[10px] font-bold text-zinc-300 hover:text-white transition-all cursor-pointer border border-white/10"
              >
                Deselect All
              </button>
              <button
                onClick={() => setShowAddTrackModal(true)}
                className="px-2.5 py-1 rounded-lg bg-[#FFFF64]/20 hover:bg-[#FFFF64]/30 text-[10px] font-black text-[#FFFF64] transition-all cursor-pointer border border-[#FFFF64]/30"
              >
                + Add Track
              </button>
            </div>
          </div>

          {/* Studio Preferences Row */}
          <div className="grid grid-cols-1 gap-3 p-3.5 rounded-2xl bg-black/60 border border-white/10">
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="text-[9px] font-black uppercase tracking-wider text-zinc-400 block mb-1">
                  Recording Tier
                </label>
                <select
                  value={selectedStudioTier}
                  onChange={(e) => setSelectedStudioTier(e.target.value as StudioTier)}
                  className="w-full bg-[#18181b] border border-white/20 text-white rounded-xl p-2 text-[11px] font-bold"
                >
                  <option value="Bedroom">Bedroom ($250)</option>
                  <option value="Indie">Indie Pro ($1,200)</option>
                  <option value="TopTier">Top-Tier ($5,000)</option>
                </select>
              </div>

              <div>
                <label className="text-[9px] font-black uppercase tracking-wider text-zinc-400 block mb-1">
                  Lyric Depth
                </label>
                <select
                  value={selectedLyricDepth}
                  onChange={(e) => setSelectedLyricDepth(e.target.value as LyricDepth)}
                  className="w-full bg-[#18181b] border border-white/20 text-[#FFFF64] rounded-xl p-2 text-[11px] font-bold"
                >
                  <option value="Catchy">Catchy Radio Bars</option>
                  <option value="Standard">Standard Cadence</option>
                  <option value="Poetic">Deep Poetic</option>
                </select>
              </div>
            </div>

            <div>
              <label className="text-[9px] font-black uppercase tracking-wider text-zinc-400 block mb-1">
                Import Economics
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => setFreeImportMode(!freeImportMode)}
                  className={`py-2 px-2 rounded-xl text-[10px] font-black uppercase tracking-wider border transition-all cursor-pointer truncate ${
                    freeImportMode
                      ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-400'
                      : 'bg-white/5 border-white/20 text-zinc-400'
                  }`}
                >
                  {freeImportMode ? '✓ Free Import' : 'Budget Deduct'}
                </button>
                <button
                  onClick={() => setRemoveFeatures(!removeFeatures)}
                  className={`py-2 px-2 rounded-xl text-[10px] font-black uppercase tracking-wider border transition-all cursor-pointer truncate ${
                    removeFeatures
                      ? 'bg-amber-500/20 border-amber-500/50 text-amber-400'
                      : 'bg-white/5 border-white/20 text-zinc-400'
                  }`}
                  title="Strip guest features from tracks"
                >
                  {removeFeatures ? 'No Features' : 'Keep Features'}
                </button>
              </div>
            </div>
          </div>

          {/* Tracks Table */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-[9px] font-black uppercase tracking-widest text-zinc-500 px-2">
              <span># / Track Title</span>
              <span>Dur / Keep</span>
            </div>

            <div className="space-y-1.5 max-h-[360px] overflow-y-auto custom-scroll pr-1">
              {tracks.map((track) => (
                <div
                  key={track.id}
                  className={`flex items-center justify-between gap-2 p-2.5 rounded-xl border transition-all ${
                    track.selected
                      ? 'bg-white/[0.04] border-[#FFFF64]/30 hover:border-[#FFFF64]/60'
                      : 'bg-black/30 border-white/5 opacity-50'
                  }`}
                >
                  <span className="w-6 text-[11px] font-mono font-bold text-[#FFFF64] shrink-0">
                    {String(track.trackNumber).padStart(2, '0')}
                  </span>

                  <div className="flex-1 min-w-0">
                    <input
                      type="text"
                      value={track.title}
                      onChange={(e) => {
                        const val = e.target.value;
                        setTracks(prev => prev.map(t => t.id === track.id ? { ...t, title: val } : t));
                      }}
                      className="w-full bg-transparent text-xs font-bold text-white focus:outline-none focus:text-[#FFFF64] truncate"
                    />
                    {track.featuredArtists && track.featuredArtists.length > 0 && !removeFeatures && (
                      <span className="text-[10px] text-zinc-400 font-medium block truncate">
                        feat. {track.featuredArtists.join(', ')}
                      </span>
                    )}
                  </div>

                  <span className="text-[10px] font-mono text-zinc-400 shrink-0">
                    {track.duration}
                  </span>

                  <input
                    type="checkbox"
                    checked={track.selected}
                    onChange={() => handleToggleTrack(track.id)}
                    className="w-4 h-4 accent-[#FFFF64] rounded cursor-pointer shrink-0"
                  />

                  <button
                    onClick={() => handleRemoveTrack(track.id)}
                    className="text-zinc-500 hover:text-rose-400 text-xs transition-colors cursor-pointer shrink-0 p-1"
                    title="Remove Track"
                  >
                    <Icons.Trash size={13} />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Action Footer */}
          <div className="pt-4 border-t border-white/10 flex flex-col gap-3">
            <div className="flex items-center justify-between text-xs">
              <p className="font-bold text-zinc-400">
                Selected: <span className="text-white font-black">{selectedTracksCount}</span>/{tracks.length}
              </p>
              {!freeImportMode && (
                <p className="text-[11px] font-bold text-emerald-400">
                  Cost: ${totalCost.toLocaleString()}
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => handleImportSongs(false)}
                disabled={isImporting || selectedTracksCount === 0}
                className="px-3 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-[10px] uppercase tracking-wider transition-all disabled:opacity-50 cursor-pointer"
              >
                {isImporting ? 'Recording...' : 'Import Catalog'}
              </button>

              <button
                onClick={() => handleImportSongs(true)}
                disabled={isImporting || selectedTracksCount === 0}
                className="px-3 py-3 rounded-xl bg-[#FFFF64] hover:bg-[#ffff80] text-black font-[1000] text-[10px] uppercase tracking-wider transition-all shadow-[0_0_20px_rgba(255,255,100,0.4)] disabled:opacity-50 cursor-pointer flex items-center justify-center gap-1.5"
              >
                <span>To Release</span>
                <Icons.ArrowRight size={13} />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Cover URL Modal */}
      {showCoverUrlModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex items-center justify-center p-3">
          <div className="bg-[#18181b] border border-white/20 rounded-2xl p-5 max-w-[400px] w-full space-y-4">
            <h3 className="text-base font-black text-white">Paste Album Artwork URL</h3>
            <input
              type="text"
              value={customCoverUrl}
              onChange={(e) => setCustomCoverUrl(e.target.value)}
              placeholder="https://example.com/artwork.jpg"
              className="w-full bg-black border border-white/20 rounded-xl p-3 text-xs text-white"
            />
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setShowCoverUrlModal(false)}
                className="px-4 py-2 text-xs font-bold text-zinc-400 hover:text-white"
              >
                Cancel
              </button>
              <button
                onClick={handleApplyCoverUrl}
                className="px-5 py-2 bg-[#FFFF64] text-black font-black text-xs uppercase rounded-xl"
              >
                Apply Cover
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Track Modal */}
      {showAddTrackModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex items-center justify-center p-3">
          <div className="bg-[#18181b] border border-white/20 rounded-2xl p-5 max-w-[400px] w-full space-y-4">
            <h3 className="text-base font-black text-white">Add Custom Track</h3>
            <input
              type="text"
              value={customTrackTitle}
              onChange={(e) => setCustomTrackTitle(e.target.value)}
              placeholder="Track Title (e.g. Midnight Bars feat. Kendrick)"
              className="w-full bg-black border border-white/20 rounded-xl p-3 text-xs text-white"
            />
            <input
              type="text"
              value={customTrackDuration}
              onChange={(e) => setCustomTrackDuration(e.target.value)}
              placeholder="Duration: e.g. 3:20"
              className="w-full bg-black border border-white/20 rounded-xl p-3 text-xs text-white font-mono"
            />
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setShowAddTrackModal(false)}
                className="px-4 py-2 text-xs font-bold text-zinc-400 hover:text-white"
              >
                Cancel
              </button>
              <button
                onClick={handleAddCustomTrack}
                className="px-5 py-2 bg-[#FFFF64] text-black font-black text-xs uppercase rounded-xl"
              >
                Add Track
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
