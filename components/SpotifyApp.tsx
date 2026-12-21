import React, { useState, useMemo, useEffect, useRef } from 'react';
import { ArtistProfile, ReleaseType, Song, MerchItem } from '../types';
import { MONTHS, REAL_ARTISTS, getSongCoverArt } from '../constants';
import { isSameArtistName } from '../src/utils/aiChartEngine';
import { 
  ChevronLeft, 
  ChevronRight, 
  MoreHorizontal, 
  Play, 
  Pause, 
  Shuffle, 
  Repeat, 
  Heart, 
  Plus, 
  Check, 
  Share2, 
  Search, 
  Volume2, 
  VolumeX, 
  X, 
  ArrowLeft,
  Calendar,
  MapPin,
  Sparkles,
  ShoppingBag,
  ExternalLink,
  Laptop,
  Smartphone,
  ListMusic,
  Clock,
  Lock,
  Film,
  Edit3,
  Music
} from 'lucide-react';

interface SpotifyAppProps {
  artist: ArtistProfile;
  onBack: () => void;
  onUpdateArtist?: (updated: ArtistProfile) => void;
}

interface ProjectGroup {
  id: string;
  title: string;
  artist: string;
  coverArt: string | null;
  releaseDate: { day: number; month: number; year: number } | null;
  type: ReleaseType;
  songs: Song[];
  totalStreams?: number;
  status: 'Released' | 'Scheduled';
}

interface TourEventItem {
  id: string;
  month: string;
  day: number | string;
  city: string;
  venue: string;
  dateStr: string;
}

interface SpotifyPlaylistCard {
  id: string;
  title: string;
  subtitle: string;
  coverArt: string | null;
  accentGradient: string;
  isThisIs?: boolean;
  songs: Song[];
}

export const SpotifyApp: React.FC<SpotifyAppProps> = ({ artist, onBack, onUpdateArtist }) => {
  // Navigation & Sub-views
  const [activeBottomNav, setActiveBottomNav] = useState<'home' | 'search' | 'library'>('home');
  const [activeTab, setActiveTab] = useState<'Music' | 'Clips' | 'Events' | 'Merch'>('Music');
  const [viewingReleases, setViewingReleases] = useState<boolean>(false);
  const [releasesFilter, setReleasesFilter] = useState<'all' | 'albums' | 'singles' | 'compilations' | 'features'>('all');
  const [musicReleasesFilter, setMusicReleasesFilter] = useState<'popular' | 'albums' | 'singles' | 'compilations'>('popular');
  const [viewingProject, setViewingProject] = useState<ProjectGroup | null>(null);
  
  // Toggles & Expansion
  const [showAllPopular, setShowAllPopular] = useState<boolean>(false);
  const [isFollowing, setIsFollowing] = useState<boolean>(true);
  const [showFullPlayer, setShowFullPlayer] = useState<boolean>(false);
  const [showAboutModal, setShowAboutModal] = useState<boolean>(false);
  const [showActionSheet, setShowActionSheet] = useState<boolean>(false);
  const [showEditPickModal, setShowEditPickModal] = useState<boolean>(false);
  const [countdownModalProject, setCountdownModalProject] = useState<ProjectGroup | null>(null);
  const [activePlaylistModal, setActivePlaylistModal] = useState<SpotifyPlaylistCard | null>(null);
  const [trackedEvents, setTrackedEvents] = useState<Record<string, boolean>>({});
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [localPreSaves, setLocalPreSaves] = useState<Record<string, boolean>>({});
  const [showCanvasInPlayer, setShowCanvasInPlayer] = useState<boolean>(true);

  // Search state
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Audio & Playback state
  const [currentSong, setCurrentSong] = useState<Song | null>(null);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [shuffleMode, setShuffleMode] = useState<'off' | 'smart' | 'standard'>('off');
  const isShuffle = shuffleMode !== 'off';
  const [isRepeat, setIsRepeat] = useState<boolean>(false);
  const [isPlayerDismissed, setIsPlayerDismissed] = useState<boolean>(false);
  const [likedSongIds, setLikedSongIds] = useState<Record<string, boolean>>({});
  const [currentTimeSec, setCurrentTimeSec] = useState<number>(0);
  const [durationSec, setDurationSec] = useState<number>(210);
  const [scrolledDown, setScrolledDown] = useState<boolean>(false);

  // Artist Pick draft state
  const [pickCommentDraft, setPickCommentDraft] = useState<string>(
    artist.spotifyArtistPick?.comment || 'Stream the latest drop now!'
  );

  // Audio HTML element ref
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  const triggerToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 2500);
  };

  // Format full stream numbers with commas e.g. 1,160,322,257 (matching user screenshots)
  const formatStreamsFull = (num?: number) => {
    if (num === undefined || num === null) return '0';
    return Math.floor(num).toLocaleString('en-US');
  };

  // Real-life Spotify artist profile displays exact comma-separated under 1M, and "1 million" / "1.1 million" at 1M+
  const formatMonthlyListeners = (num?: number) => {
    if (num === undefined || num === null || num <= 0) return '0';
    if (num >= 1000000) {
      const tenths = Math.floor(num / 100000);
      const whole = Math.floor(tenths / 10);
      const dec = tenths % 10;
      return dec === 0 ? `${whole} million` : `${whole}.${dec} million`;
    }
    return Math.floor(num).toLocaleString('en-US');
  };

  const formatCompact = (num?: number) => {
    if (!num) return '0';
    if (num >= 1000000000) {
      return (num / 1000000000).toFixed(1).replace(/\.0$/, '') + 'B';
    }
    if (num >= 1000000) {
      return (num / 1000000).toFixed(1).replace(/\.0$/, '') + 'M';
    }
    if (num >= 1000) {
      return (num / 1000).toFixed(1).replace(/\.0$/, '') + 'K';
    }
    return Math.floor(num).toLocaleString('en-US');
  };

  // Released songs
  const releasedSongs = useMemo(() => {
    return (artist.songs || []).filter(s => s.status === 'Released');
  }, [artist.songs]);

  // Popular songs: ranked like real Spotify by recent streaming velocity & current momentum (not just all-time streams)
  const popularSongs = useMemo(() => {
    const getSpotifyPopularityScore = (song: Song): number => {
      const gains = song.dailyStreamGains || [];
      if (gains.length > 0) {
        const recent = gains.slice(-28);
        let weightedSum = 0;
        let weightTotal = 0;
        for (let i = 0; i < recent.length; i++) {
          const daysAgo = recent.length - 1 - i;
          const weight = Math.exp(-daysAgo / 5.5);
          weightedSum += Math.max(0, recent[i] || 0) * weight;
          weightTotal += weight;
        }
        const recentVelocity = weightTotal > 0 ? weightedSum / weightTotal : 0;
        const latestDay = Math.max(0, recent[recent.length - 1] || 0);
        const activePopularity = recentVelocity * 0.7 + latestDay * 0.3;
        if (activePopularity > 0) {
          return activePopularity + (song.streams || 0) * 0.00001;
        }
      }
      if (song.firstDayStreams && song.firstDayStreams > 0) {
        return song.firstDayStreams + (song.streams || 0) * 0.00001;
      }
      return (song.streams || 0) * 0.00001;
    };

    return [...releasedSongs]
      .sort((a, b) => {
        const scoreDiff = getSpotifyPopularityScore(b) - getSpotifyPopularityScore(a);
        if (scoreDiff !== 0) return scoreDiff;
        return (b.streams || 0) - (a.streams || 0);
      })
      .slice(0, 10);
  }, [releasedSongs]);

  // Displayed popular songs (5 or 10 based on showAllPopular)
  const displayedPopular = useMemo(() => {
    return showAllPopular ? popularSongs : popularSongs.slice(0, 5);
  }, [popularSongs, showAllPopular]);

  // Group into Projects (Albums & Singles/EPs)
  const projectGroups = useMemo((): ProjectGroup[] => {
    const albumMap: Record<string, ProjectGroup> = {};
    const singlesList: ProjectGroup[] = [];

    releasedSongs.forEach(song => {
      if (
        song.releaseType === ReleaseType.ALBUM || 
        song.releaseType === ReleaseType.DELUXE || 
        song.releaseType === ReleaseType.EP || 
        (song.projectTitle && song.projectTitle !== song.title)
      ) {
        const key = song.projectTitle || "Untitled Project";
        if (!albumMap[key]) {
          albumMap[key] = {
            id: `project-${song.id}`,
            title: key,
            artist: artist.name,
            coverArt: song.coverArt || song.originalCoverArt || getSongCoverArt(song.title, undefined, artist.name),
            releaseDate: song.releaseDate,
            type: song.releaseType || ReleaseType.ALBUM,
            songs: [],
            status: 'Released'
          };
        }
        albumMap[key].songs.push(song);
      } else {
        singlesList.push({
          id: `single-${song.id}`,
          title: song.title,
          artist: song.primaryArtist ? `${song.primaryArtist} feat. ${artist.name}` : artist.name,
          coverArt: song.originalCoverArt || song.coverArt || getSongCoverArt(song.title, undefined, artist.name),
          releaseDate: song.postReleaseSingleDate || song.releaseDate,
          type: ReleaseType.SINGLE,
          songs: [song],
          status: 'Released'
        });
      }
    });

    const albumList = Object.values(albumMap).map(a => {
      a.songs.sort((x, y) => (x.trackNumber || 0) - (y.trackNumber || 0));
      return a;
    });

    return [...albumList, ...singlesList].sort((a, b) => {
      const dateA = a.releaseDate ? a.releaseDate.year * 10000 + a.releaseDate.month * 100 + a.releaseDate.day : 0;
      const dateB = b.releaseDate ? b.releaseDate.year * 10000 + b.releaseDate.month * 100 + b.releaseDate.day : 0;
      return dateB - dateA;
    });
  }, [releasedSongs, artist.name]);

  // Separate Albums, Singles/EPs & Compilations
  const albumProjects = useMemo(() => {
    return projectGroups.filter(p => 
      p.type === ReleaseType.ALBUM || 
      p.type === ReleaseType.DELUXE || 
      p.type === ReleaseType.RE_UP || 
      p.type === ReleaseType.COLLAB_ALBUM ||
      p.type === ReleaseType.MIXTAPE ||
      (p.type !== ReleaseType.COMPILATION && p.type !== ReleaseType.LIVE_ALBUM && p.songs.length > 2)
    );
  }, [projectGroups]);

  const singlesAndEps = useMemo(() => {
    return projectGroups.filter(p => 
      p.type === ReleaseType.SINGLE || 
      p.type === ReleaseType.EP || 
      p.type === ReleaseType.ALBUM_SINGLE || 
      (p.type !== ReleaseType.COMPILATION && p.songs.length <= 2)
    );
  }, [projectGroups]);

  const compilationProjects = useMemo(() => {
    return projectGroups.filter(p => 
      p.type === ReleaseType.COMPILATION || 
      p.type === ReleaseType.LIVE_ALBUM
    );
  }, [projectGroups]);

  // Scheduled upcoming projects for Countdown / Pre-save cards
  const scheduledProjects = useMemo((): ProjectGroup[] => {
    const scheduledSongs = (artist.songs || []).filter(s => s.status === 'Scheduled');
    if (scheduledSongs.length === 0) return [];
    const grouped: Record<string, ProjectGroup> = {};

    scheduledSongs.forEach(song => {
      const key = (song.projectTitle || '').trim() || song.title;
      if (!grouped[key]) {
        const releasedSameProject = (artist.songs || []).filter(
          s => s.status === 'Released' && ((s.projectTitle || '').trim() === key)
        );
        grouped[key] = {
          id: `countdown-${song.id}`,
          title: key,
          artist: artist.name,
          coverArt: song.coverArt || song.originalCoverArt || artist.profilePic || null,
          releaseDate: song.releaseDate,
          type: song.releaseType || ReleaseType.ALBUM,
          songs: [...releasedSameProject],
          status: 'Scheduled',
        };
      }
      if (!grouped[key].songs.some(x => x.id === song.id)) {
        grouped[key].songs.push(song);
      }
    });

    return Object.values(grouped).map(g => ({
      ...g,
      songs: [...g.songs].sort((a, b) => (a.trackNumber || 0) - (b.trackNumber || 0))
    }));
  }, [artist.songs, artist.name, artist.profilePic]);

  // Latest Release for banner & "Latest release" section
  const latestRelease = useMemo(() => {
    return projectGroups[0] || null;
  }, [projectGroups]);

  // Music tab Popular Releases filtered by selected chip
  const filteredMusicReleases = useMemo(() => {
    if (musicReleasesFilter === 'albums') return albumProjects.slice(0, 6);
    if (musicReleasesFilter === 'singles') return singlesAndEps.slice(0, 6);
    if (musicReleasesFilter === 'compilations') return compilationProjects.slice(0, 6);
    return projectGroups.slice(0, 5);
  }, [musicReleasesFilter, projectGroups, albumProjects, singlesAndEps, compilationProjects]);

  // Featuring [Artist] playlists
  const featuringPlaylists = useMemo((): SpotifyPlaylistCard[] => {
    return [
      {
        id: 'this-is-artist',
        title: `This Is ${artist.name}`,
        subtitle: `This is ${artist.name}. The essential tracks, all in one playlist.`,
        coverArt: artist.profilePic || artist.headerPic || latestRelease?.coverArt || null,
        accentGradient: 'from-[#1ed760] to-[#0f5a2b]',
        isThisIs: true,
        songs: popularSongs.slice(0, 10),
      },
      {
        id: 'artist-radio',
        title: `${artist.name} Radio`,
        subtitle: (() => {
          const peers = REAL_ARTISTS.filter(a => !isSameArtistName(a.name, artist.name));
          return `With ${peers[0]?.name || 'Top Artists'}, ${peers[1]?.name || 'Stars'} and more`;
        })(),
        coverArt: latestRelease?.coverArt || artist.profilePic || null,
        accentGradient: 'from-violet-600 to-indigo-900',
        songs: popularSongs.slice(0, 8),
      },
      {
        id: 'genre-mix',
        title: `${artist.mainGenre} Mix`,
        subtitle: `${artist.name} and today's biggest ${artist.mainGenre} hits`,
        coverArt: popularSongs[1]?.coverArt || artist.headerPic || artist.profilePic || null,
        accentGradient: 'from-amber-500 to-rose-800',
        songs: popularSongs.slice(0, 6),
      },
    ];
  }, [artist.name, artist.profilePic, artist.headerPic, artist.mainGenre, latestRelease, popularSongs]);

  // Discovered On playlists (from actual playlistPlacements + genre flagship fallback)
  const discoveredOnPlaylists = useMemo((): SpotifyPlaylistCard[] => {
    const cards: SpotifyPlaylistCard[] = [];
    const seen = new Set<string>();

    (artist.playlistPlacements || []).forEach((pl, idx) => {
      if (!pl.playlistName || seen.has(pl.playlistName.toLowerCase())) return;
      seen.add(pl.playlistName.toLowerCase());
      const matchingSongs = releasedSongs.filter(s =>
        (artist.playlistPlacements || []).some(p => p.playlistName === pl.playlistName && p.songId === s.id)
      );
      cards.push({
        id: `pl-${idx}-${pl.playlistName}`,
        title: pl.playlistName,
        subtitle: `Featured at #${pl.position || 1} on Spotify`,
        coverArt: pl.playlistCover || matchingSongs[0]?.coverArt || artist.profilePic || null,
        accentGradient: 'from-emerald-600 to-zinc-900',
        songs: matchingSongs.length > 0 ? matchingSongs : popularSongs.slice(0, 5),
      });
    });

    const fallbacks: Array<{ title: string; subtitle: string; gradient: string }> = [
      { title: "Today's Top Hits", subtitle: `${artist.name} is on top of the Hottest 50!`, gradient: 'from-rose-600 to-amber-700' },
      { title: 'Pop Rising', subtitle: `Next-gen stars featuring ${artist.name}.`, gradient: 'from-fuchsia-600 to-purple-900' },
      { title: 'New Music Friday', subtitle: 'The very best in new music this week.', gradient: 'from-blue-600 to-cyan-800' },
      { title: 'Hot Hits USA', subtitle: 'The biggest songs in the country right now.', gradient: 'from-orange-500 to-red-800' },
    ];

    fallbacks.forEach((fb, idx) => {
      if (cards.length >= 6 || seen.has(fb.title.toLowerCase())) return;
      cards.push({
        id: `fb-pl-${idx}`,
        title: fb.title,
        subtitle: fb.subtitle,
        coverArt: popularSongs[idx]?.coverArt || artist.profilePic || null,
        accentGradient: fb.gradient,
        songs: popularSongs.slice(0, 6),
      });
    });

    return cards.slice(0, 6);
  }, [artist.playlistPlacements, artist.name, artist.profilePic, releasedSongs, popularSongs]);

  // Active Pinned Artist Pick (strictly optional — only shown when the player sets one)
  const activeArtistPick = useMemo(() => {
    return artist.spotifyArtistPick || null;
  }, [artist.spotifyArtistPick]);

  // Features list
  const featuredSongs = useMemo(() => {
    return releasedSongs.filter(s => {
      if (!s) return false;
      const title = String(s.title || '');
      return Boolean(s.isPlayerFeature || title.includes('feat.') || title.includes('ft.'));
    });
  }, [releasedSongs]);

  // Tour / Events list (matching screenshot 2: Auckland, Perth, Melbourne, Brisbane...)
  const tourEvents = useMemo((): TourEventItem[] => {
    if (artist.tours && artist.tours.length > 0) {
      const stops: TourEventItem[] = [];
      artist.tours.forEach(t => {
        (t.shows || []).forEach((show: any, idx: number) => {
          const m = MONTHS[show.date?.month || 10]?.substring(0, 3) || 'Nov';
          stops.push({
            id: show.id || `show-${idx}`,
            month: m,
            day: show.date?.day || (18 + idx * 3),
            city: show.city || 'Auckland',
            venue: `${show.venueName || 'Arena'}`,
            dateStr: `${m} ${show.date?.day || 18} • ${show.venueName || 'Spark Arena'}`
          });
        });
      });
      if (stops.length > 0) return stops.slice(0, 8);
    }

    // Default authentic tour dates matching Doja Cat / Taylor Swift screenshot 2
    return [
      { id: 'ev-1', month: 'Nov', day: 18, city: 'Auckland', venue: 'Tue 7:00 PM • Spark Arena', dateStr: 'Nov 18 • Spark Arena' },
      { id: 'ev-2', month: 'Nov', day: 22, city: 'Perth', venue: 'Sat 8:00 PM • RAC Arena', dateStr: 'Nov 22 • RAC Arena' },
      { id: 'ev-3', month: 'Nov', day: 25, city: 'Melbourne', venue: 'Tue 7:00 PM • Rod Laver Arena', dateStr: 'Nov 25 • Rod Laver Arena' },
      { id: 'ev-4', month: 'Nov', day: 29, city: 'Brisbane', venue: 'Sat 8:00 PM • Brisbane Entertainment Centre', dateStr: 'Nov 29 • Brisbane Entertainment Centre' },
      { id: 'ev-5', month: 'Dec', day: 3, city: 'Sydney', venue: 'Wed 7:30 PM • Qudos Bank Arena', dateStr: 'Dec 3 • Qudos Bank Arena' },
      { id: 'ev-6', month: 'Dec', day: 12, city: 'Tokyo', venue: 'Fri 6:30 PM • Tokyo Dome', dateStr: 'Dec 12 • Tokyo Dome' },
      { id: 'ev-7', month: 'Jan', day: 15, city: 'London', venue: 'Thu 7:00 PM • The O2 Arena', dateStr: 'Jan 15 • The O2 Arena' },
      { id: 'ev-8', month: 'Jan', day: 24, city: 'New York', venue: 'Sat 8:00 PM • Madison Square Garden', dateStr: 'Jan 24 • Madison Square Garden' }
    ];
  }, [artist.tours]);

  // Merchandise items (matching screenshot 1: Vie Rose Petal Pressing, Vie Cassette, etc.)
  const merchItems = useMemo(() => {
    if (artist.merch && artist.merch.length > 0) {
      return artist.merch.slice(0, 8);
    }
    const albumName = latestRelease?.title || 'Debut Album';
    const albumCover = latestRelease?.coverArt || artist.profilePic;

    return [
      {
        id: 'merch-vinyl-1',
        name: `${albumName} Petal Vinyl Pressing`,
        type: 'Vinyl' as const,
        price: 38,
        productImage: albumCover,
        description: 'Limited edition heavyweight gatefold double vinyl with rose petal marble pressing.'
      },
      {
        id: 'merch-cassette-1',
        name: `${albumName} Cassette`,
        type: 'Cassingle' as const,
        price: 18,
        productImage: albumCover,
        description: 'Collector transparent cherry shell cassette with 16-page booklet.'
      },
      {
        id: 'merch-hoodie-1',
        name: `${artist.name} World Tour Hoodie`,
        type: 'Hoodie' as const,
        price: 85,
        productImage: artist.headerPic || albumCover,
        description: 'Heavyweight organic cotton washed black oversized hoodie with tour routing.'
      },
      {
        id: 'merch-cd-1',
        name: `${albumName} Deluxe CD Boxset`,
        type: 'CD' as const,
        price: 28,
        productImage: albumCover,
        description: 'Embossed hardback jewel case CD including 4 collectible art prints.'
      }
    ];
  }, [artist.merch, latestRelease, artist.name, artist.profilePic, artist.headerPic]);

  // Similar artists pool
  const similarArtists = useMemo(() => {
    return (REAL_ARTISTS || [])
      .filter(a => !isSameArtistName(a.name, artist.name))
      .slice(0, 6);
  }, [artist.name]);

  // World rank calculation (only shown on Spotify if in the top 500 in the world)
  const worldRank = useMemo(() => {
    const listeners = artist.stats?.monthlyListeners || 0;
    if (listeners <= 0) return null;
    if (listeners >= 115000000) return '#1 in the world';
    if (listeners >= 105000000) return '#2 in the world';
    if (listeners >= 95000000) return '#5 in the world';
    if (listeners >= 80000000) return '#10 in the world';
    if (listeners >= 65000000) return '#20 in the world';
    if (listeners >= 50000000) return '#45 in the world';
    if (listeners >= 35000000) return '#85 in the world';
    if (listeners >= 25000000) return '#150 in the world';
    if (listeners >= 18000000) return '#280 in the world';
    if (listeners >= 12000000) return '#450 in the world';
    return null;
  }, [artist.stats?.monthlyListeners]);

  // Default initial song to play
  useEffect(() => {
    if (!isPlayerDismissed && !currentSong && popularSongs.length > 0) {
      setCurrentSong(popularSongs[0]);
    }
  }, [popularSongs, currentSong, isPlayerDismissed]);

  const handleDismissPlayer = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (audioRef.current) {
      audioRef.current.pause();
    }
    setIsPlaying(false);
    setCurrentSong(null);
    setIsPlayerDismissed(true);
    setShowFullPlayer(false);
    triggerToast("Player closed");
  };

  // Audio Playback Handler
  const handleTogglePlaySong = (song: Song, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setIsPlayerDismissed(false);

    if (currentSong?.id === song.id) {
      if (isPlaying) {
        audioRef.current?.pause();
        setIsPlaying(false);
      } else {
        audioRef.current?.play().catch(() => {});
        setIsPlaying(true);
      }
    } else {
      setCurrentSong(song);
      setCurrentTimeSec(0);
      setIsPlaying(true);
      if (audioRef.current) {
        audioRef.current.src = song.audioUrl || song.previewUrl || '';
        audioRef.current.currentTime = 0;
        audioRef.current.play().catch(() => {});
      }
      triggerToast(`Playing "${song.title}"`);
    }
  };

  const handleTogglePlayCurrent = () => {
    setIsPlayerDismissed(false);
    if (!currentSong) {
      if (popularSongs.length > 0) {
        handleTogglePlaySong(popularSongs[0]);
      }
      return;
    }
    if (isPlaying) {
      audioRef.current?.pause();
      setIsPlaying(false);
    } else {
      audioRef.current?.play().catch(() => {});
      setIsPlaying(true);
    }
  };

  const handleNextTrack = () => {
    const pool = viewingProject ? viewingProject.songs : popularSongs;
    if (pool.length === 0) return;
    const curIdx = pool.findIndex(s => s.id === currentSong?.id);
    const nextIdx = (curIdx + 1) % pool.length;
    handleTogglePlaySong(pool[nextIdx]);
  };

  const handlePrevTrack = () => {
    const pool = viewingProject ? viewingProject.songs : popularSongs;
    if (pool.length === 0) return;
    if (currentTimeSec > 3) {
      setCurrentTimeSec(0);
      if (audioRef.current) audioRef.current.currentTime = 0;
      return;
    }
    const curIdx = pool.findIndex(s => s.id === currentSong?.id);
    const prevIdx = curIdx <= 0 ? pool.length - 1 : curIdx - 1;
    handleTogglePlaySong(pool[prevIdx]);
  };

  const toggleHeart = (songId: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setLikedSongIds(prev => {
      const next = !prev[songId];
      triggerToast(next ? "Added to Liked Songs" : "Removed from Liked Songs");
      return { ...prev, [songId]: next };
    });
  };

  const toggleFollow = () => {
    setIsFollowing(!isFollowing);
    triggerToast(!isFollowing ? `Following ${artist.name}` : `Unfollowed ${artist.name}`);
  };

  // Timer simulation ticker when song is playing
  useEffect(() => {
    let timer: NodeJS.Timeout | null = null;
    if (isPlaying) {
      timer = setInterval(() => {
        setCurrentTimeSec(prev => {
          if (prev >= durationSec) {
            if (isRepeat) return 0;
            handleNextTrack();
            return 0;
          }
          return prev + 1;
        });
      }, 1000);
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [isPlaying, durationSec, isRepeat]);

  // Sync duration when song changes
  useEffect(() => {
    if (currentSong?.duration) {
      const parts = currentSong.duration.split(':');
      if (parts.length === 2) {
        const sec = (parseInt(parts[0], 10) || 3) * 60 + (parseInt(parts[1], 10) || 0);
        setDurationSec(sec);
      } else {
        setDurationSec(210);
      }
    } else {
      setDurationSec(210);
    }
    setCurrentTimeSec(0);
  }, [currentSong]);

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  // Scroll listener to toggle sticky top bar title
  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    setScrolledDown(e.currentTarget.scrollTop > 180);
  };

  // Filtered search results
  const searchResults = useMemo(() => {
    if (!searchQuery.trim()) return null;
    const q = searchQuery.toLowerCase();
    const songs = releasedSongs.filter(s => s && String(s.title || '').toLowerCase().includes(q));
    const projects = projectGroups.filter(p => p && String(p.title || '').toLowerCase().includes(q));
    return { songs, projects };
  }, [searchQuery, releasedSongs, projectGroups]);

  // Hero image uses artist's profile pic (matching real Spotify artist headers)
  const heroImage = artist.profilePic || artist.headerPic || '';

  const getDaysUntilRelease = (date: { day: number; month: number; year: number } | null) => {
    if (!date) return 7;
    const nowDays = (artist.currentYear || 2026) * 365 + (artist.currentMonth || 0) * 30 + (artist.currentDay || 1);
    const targetDays = date.year * 365 + date.month * 30 + date.day;
    return Math.max(1, targetDays - nowDays);
  };

  const isPreSaved = (title: string) =>
    Boolean(localPreSaves[title] || (artist.spotifyPreSavedProjectTitles || []).includes(title));

  const togglePreSave = (proj: ProjectGroup) => {
    const currentlySaved = isPreSaved(proj.title);
    const nextSaved = !currentlySaved;
    setLocalPreSaves(prev => ({ ...prev, [proj.title]: nextSaved }));
    if (onUpdateArtist) {
      const existing = artist.spotifyPreSavedProjectTitles || [];
      const nextList = nextSaved
        ? Array.from(new Set([...existing, proj.title]))
        : existing.filter(t => t !== proj.title);
      onUpdateArtist({ ...artist, spotifyPreSavedProjectTitles: nextList });
    }
    triggerToast(nextSaved ? `Pre-saved "${proj.title}"` : `Removed pre-save for "${proj.title}"`);
  };

  const handleOpenArtistPick = () => {
    if (!activeArtistPick) return;
    if (activeArtistPick.targetType === 'tour') {
      setActiveTab('Events');
      return;
    }
    if (activeArtistPick.targetType === 'playlist') {
      setActivePlaylistModal(featuringPlaylists[0]);
      return;
    }
    const foundProj = projectGroups.find(p => p.id === activeArtistPick.targetId || p.title === activeArtistPick.title);
    if (foundProj) {
      setViewingProject(foundProj);
      return;
    }
    const foundSong = releasedSongs.find(s => s.id === activeArtistPick.targetId || s.title === activeArtistPick.title);
    if (foundSong) {
      handleTogglePlaySong(foundSong);
    }
  };

  const cycleShuffleMode = () => {
    const next = shuffleMode === 'off' ? 'smart' : shuffleMode === 'smart' ? 'standard' : 'off';
    setShuffleMode(next);
    triggerToast(
      next === 'smart'
        ? 'Smart Shuffle On'
        : next === 'standard'
          ? 'Shuffle On'
          : 'Shuffle Off'
    );
  };

  return (
    <div className="h-full w-full bg-[#000000] text-white flex flex-col font-sans select-none overflow-hidden relative">
      {/* Hidden Audio Player Element */}
      <audio 
        ref={audioRef} 
        onEnded={handleNextTrack}
        onError={() => {}}
      />

      {/* Floating Toast Notification */}
      {toastMessage && (
        <div className="absolute top-14 left-1/2 -translate-x-1/2 z-[100] px-4 py-2 rounded-full bg-[#282828] text-white text-xs font-bold shadow-2xl border border-white/10 animate-in fade-in slide-in-from-top-3 flex items-center gap-2">
          <Check size={14} className="text-[#1ed760]" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* MAIN MOBILE SCREEN FRAME */}
      <div className="flex-1 w-full max-w-[430px] mx-auto bg-[#121212] flex flex-col relative overflow-hidden shadow-2xl border-x border-zinc-900/80">
        
        {/* ======================================================== */}
        {/* VIEW 1: RELEASES SUB-PAGE (Screenshots 3, 4, 5) */}
        {/* ======================================================== */}
        {viewingReleases ? (
          <div className="flex-1 flex flex-col bg-[#121212] overflow-hidden">
            {/* Header: < Back arrow, Releases centered title */}
            <div className="h-14 px-4 flex items-center justify-between shrink-0 border-b border-white/5 bg-[#121212] z-30">
              <button 
                onClick={() => setViewingReleases(false)}
                className="w-9 h-9 rounded-full flex items-center justify-center text-white active:scale-90 transition-transform"
              >
                <ChevronLeft size={26} className="-ml-1" />
              </button>
              <h1 className="text-base font-bold text-white tracking-tight">Releases</h1>
              <div className="w-9" />
            </div>

            {/* Filter Chips Horizontal Row (Screenshots 3, 4, 5) */}
            <div className="px-4 py-3 flex items-center gap-2 overflow-x-auto no-scrollbar shrink-0 border-b border-white/5">
              {releasesFilter !== 'all' && (
                <button 
                  onClick={() => setReleasesFilter('all')}
                  className="w-8 h-8 rounded-full bg-[#242424] hover:bg-[#2e2e2e] flex items-center justify-center text-white shrink-0 active:scale-95 transition-all"
                >
                  <X size={15} />
                </button>
              )}

              <button
                onClick={() => setReleasesFilter(releasesFilter === 'albums' ? 'all' : 'albums')}
                className={`px-4 py-1.5 rounded-full text-xs font-bold shrink-0 transition-all ${
                  releasesFilter === 'albums' 
                    ? 'bg-[#1ed760] text-black font-extrabold shadow-md' 
                    : 'bg-[#242424] text-white hover:bg-[#2e2e2e]'
                }`}
              >
                Albums
              </button>

              <button
                onClick={() => setReleasesFilter(releasesFilter === 'singles' ? 'all' : 'singles')}
                className={`px-4 py-1.5 rounded-full text-xs font-bold shrink-0 transition-all ${
                  releasesFilter === 'singles' 
                    ? 'bg-[#1ed760] text-black font-extrabold shadow-md' 
                    : 'bg-[#242424] text-white hover:bg-[#2e2e2e]'
                }`}
              >
                Singles and EPs
              </button>

              <button
                onClick={() => setReleasesFilter(releasesFilter === 'compilations' ? 'all' : 'compilations')}
                className={`px-4 py-1.5 rounded-full text-xs font-bold shrink-0 transition-all ${
                  releasesFilter === 'compilations' 
                    ? 'bg-[#1ed760] text-black font-extrabold shadow-md' 
                    : 'bg-[#242424] text-white hover:bg-[#2e2e2e]'
                }`}
              >
                Compilations
              </button>

              <button
                onClick={() => setReleasesFilter(releasesFilter === 'features' ? 'all' : 'features')}
                className={`px-4 py-1.5 rounded-full text-xs font-bold shrink-0 transition-all ${
                  releasesFilter === 'features' 
                    ? 'bg-[#1ed760] text-black font-extrabold shadow-md' 
                    : 'bg-[#242424] text-white hover:bg-[#2e2e2e]'
                }`}
              >
                Features
              </button>
            </div>

            {/* Scrollable Content */}
            <div className="flex-1 overflow-y-auto custom-scroll px-4 py-4 space-y-6 pb-28">
              {/* Latest Release section */}
              {releasesFilter === 'all' && latestRelease && (
                <div className="space-y-3">
                  <h2 className="text-xl font-bold text-white tracking-tight">Latest release</h2>
                  <div 
                    onClick={() => {
                      setViewingProject(latestRelease);
                      setViewingReleases(false);
                    }}
                    className="flex items-center gap-3.5 p-2 rounded-xl hover:bg-white/5 cursor-pointer active:bg-white/10 transition-colors"
                  >
                    <div className="w-16 h-16 rounded-md overflow-hidden bg-zinc-800 shrink-0 shadow-md">
                      <img src={latestRelease.coverArt || artist.profilePic || ''} alt="" className="w-full h-full object-cover" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="font-bold text-base text-white truncate">{latestRelease.title}</h3>
                      <p className="text-xs text-[#b3b3b3] mt-0.5">{latestRelease.releaseDate?.year || 2025}</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Albums section (Screenshots 3, 4) */}
              {(releasesFilter === 'all' || releasesFilter === 'albums') && albumProjects.length > 0 && (
                <div className="space-y-3">
                  <h2 className="text-xl font-bold text-white tracking-tight">Albums</h2>
                  <div className="space-y-2">
                    {albumProjects.map(album => (
                      <div 
                        key={album.id}
                        onClick={() => {
                          setViewingProject(album);
                          setViewingReleases(false);
                        }}
                        className="flex items-center gap-3.5 p-2 rounded-xl hover:bg-white/5 cursor-pointer active:bg-white/10 transition-colors"
                      >
                        <div className="w-16 h-16 rounded-md overflow-hidden bg-zinc-800 shrink-0 shadow-md">
                          <img src={album.coverArt || artist.profilePic || ''} alt="" className="w-full h-full object-cover" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <h3 className="font-bold text-base text-white truncate">{album.title}</h3>
                          <p className="text-xs text-[#b3b3b3] mt-0.5">{album.releaseDate?.year || 2024}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Singles and EPs section (Screenshot 5) */}
              {(releasesFilter === 'all' || releasesFilter === 'singles') && singlesAndEps.length > 0 && (
                <div className="space-y-3">
                  <h2 className="text-xl font-bold text-white tracking-tight">Singles and EPs</h2>
                  <div className="space-y-2">
                    {singlesAndEps.map(single => (
                      <div 
                        key={single.id}
                        onClick={() => {
                          setViewingProject(single);
                          setViewingReleases(false);
                        }}
                        className="flex items-center gap-3.5 p-2 rounded-xl hover:bg-white/5 cursor-pointer active:bg-white/10 transition-colors"
                      >
                        <div className="w-16 h-16 rounded-md overflow-hidden bg-zinc-800 shrink-0 shadow-md">
                          <img src={single.coverArt || artist.profilePic || ''} alt="" className="w-full h-full object-cover" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <h3 className="font-bold text-base text-white truncate">{single.title}</h3>
                          <p className="text-xs text-[#b3b3b3] mt-0.5">{single.releaseDate?.year || 2025}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Features section */}
              {(releasesFilter === 'all' || releasesFilter === 'features') && featuredSongs.length > 0 && (
                <div className="space-y-3">
                  <h2 className="text-xl font-bold text-white tracking-tight">Features</h2>
                  <div className="space-y-2">
                    {featuredSongs.map(song => (
                      <div 
                        key={song.id}
                        onClick={() => handleTogglePlaySong(song)}
                        className="flex items-center gap-3.5 p-2 rounded-xl hover:bg-white/5 cursor-pointer active:bg-white/10 transition-colors"
                      >
                        <div className="w-16 h-16 rounded-md overflow-hidden bg-zinc-800 shrink-0 shadow-md">
                          <img src={song.coverArt || song.originalCoverArt || artist.profilePic || ''} alt="" className="w-full h-full object-cover" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <h3 className="font-bold text-base text-white truncate">{song.title}</h3>
                          <p className="text-xs text-[#b3b3b3] mt-0.5">{song.primaryArtist ? `${song.primaryArtist} • ` : ''}{song.releaseDate?.year || 2025}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : viewingProject ? (
          /* ======================================================== */
          /* VIEW 2: ALBUM / PROJECT DETAIL VIEW */
          /* ======================================================== */
          <div className="flex-1 flex flex-col bg-[#121212] overflow-y-auto custom-scroll pb-28">
            {/* Top Bar */}
            <div className="sticky top-0 z-30 h-14 px-4 flex items-center justify-between backdrop-blur-md bg-[#121212]/80">
              <button 
                onClick={() => setViewingProject(null)}
                className="w-9 h-9 rounded-full bg-black/40 backdrop-blur-md flex items-center justify-center text-white active:scale-90 transition-transform"
              >
                <ChevronLeft size={24} className="-ml-0.5" />
              </button>
              <h2 className="text-sm font-bold text-white truncate max-w-[200px]">{viewingProject.title}</h2>
              <button 
                onClick={() => setShowActionSheet(true)}
                className="w-9 h-9 rounded-full flex items-center justify-center text-white active:scale-90 transition-transform"
              >
                <MoreHorizontal size={20} />
              </button>
            </div>

            {/* Project Header Info */}
            <div className="px-6 pt-4 pb-6 flex flex-col items-center text-center space-y-4">
              <div className="w-56 h-56 rounded-md overflow-hidden shadow-[0_16px_40px_rgba(0,0,0,0.8)] bg-zinc-900 shrink-0">
                <img src={viewingProject.coverArt || artist.profilePic || ''} alt="" className="w-full h-full object-cover" />
              </div>

              <div className="space-y-1 w-full text-left">
                <h1 className="text-2xl font-black text-white tracking-tight">{viewingProject.title}</h1>
                <div className="flex items-center gap-2 pt-1">
                  <div className="w-5 h-5 rounded-full overflow-hidden bg-zinc-800">
                    <img src={artist.profilePic || ''} alt="" className="w-full h-full object-cover" />
                  </div>
                  <span className="text-sm font-bold text-white">{artist.name}</span>
                </div>
                <p className="text-xs text-[#b3b3b3] pt-0.5">
                  {viewingProject.type} • {viewingProject.releaseDate?.year || 2025} • {viewingProject.songs.length} {viewingProject.songs.length === 1 ? 'song' : 'songs'}
                </p>
              </div>

              {/* Action Buttons Row */}
              <div className="flex items-center justify-between w-full pt-2">
                <div className="flex items-center gap-4">
                  <button 
                    onClick={() => toggleHeart(viewingProject.id)}
                    className="text-[#b3b3b3] hover:text-white transition-colors"
                  >
                    <Heart size={24} fill={likedSongIds[viewingProject.id] ? '#1ed760' : 'none'} color={likedSongIds[viewingProject.id] ? '#1ed760' : 'currentColor'} />
                  </button>
                  <button 
                    onClick={() => triggerToast("Added to your library")}
                    className="text-[#b3b3b3] hover:text-white transition-colors"
                  >
                    <Plus size={24} />
                  </button>
                  <button 
                    onClick={() => setShowActionSheet(true)}
                    className="text-[#b3b3b3] hover:text-white transition-colors"
                  >
                    <MoreHorizontal size={24} />
                  </button>
                </div>

                <div className="flex items-center gap-4">
                  <button 
                    onClick={cycleShuffleMode}
                    className={`relative transition-colors ${isShuffle ? 'text-[#1ed760]' : 'text-[#b3b3b3]'}`}
                    title={shuffleMode === 'smart' ? 'Smart Shuffle On' : isShuffle ? 'Shuffle On' : 'Shuffle Off'}
                  >
                    <Shuffle size={20} />
                    {shuffleMode === 'smart' && (
                      <Sparkles size={10} className="absolute -top-1.5 -right-1.5 text-[#1ed760]" />
                    )}
                  </button>
                  <button 
                    onClick={() => {
                      if (viewingProject.songs.length > 0) {
                        handleTogglePlaySong(viewingProject.songs[0]);
                      }
                    }}
                    className="w-12 h-12 rounded-full bg-[#1ed760] hover:bg-[#1fdf64] hover:scale-105 active:scale-95 text-black flex items-center justify-center shadow-lg transition-transform cursor-pointer"
                  >
                    {isPlaying && viewingProject.songs.some(s => s.id === currentSong?.id) ? <Pause size={20} fill="currentColor" /> : <Play size={20} fill="currentColor" className="ml-0.5" />}
                  </button>
                </div>
              </div>
            </div>

            {/* Tracklist Rows */}
            <div className="px-4 divide-y divide-white/5">
              {viewingProject.songs.map((song, idx) => {
                const isThisPlaying = currentSong?.id === song.id && isPlaying;
                return (
                  <div
                    key={song.id}
                    onClick={() => handleTogglePlaySong(song)}
                    className="py-3 flex items-center justify-between group active:bg-white/5 px-2 rounded-lg transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-3.5 min-w-0 flex-1 pr-2">
                      <span className={`w-4 text-xs font-bold text-center ${isThisPlaying ? 'text-[#1ed760]' : 'text-[#b3b3b3]'}`}>
                        {idx + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <h4 className={`text-sm font-bold truncate ${isThisPlaying ? 'text-[#1ed760]' : 'text-white'}`}>
                          {song.title}
                        </h4>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          {song.isExplicit && (
                            <span className="inline-flex items-center justify-center w-3.5 h-3.5 rounded-[2px] bg-[#b3b3b3] text-[#121212] text-[9px] font-black leading-none shrink-0">
                              E
                            </span>
                          )}
                          <p className="text-[11px] text-[#b3b3b3] truncate">
                            {song.artistName || artist.name}
                          </p>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="text-xs text-[#b3b3b3] tabular-nums font-medium">{song.duration || '3:20'}</span>
                      <button 
                        onClick={(e) => {
                          e.stopPropagation();
                          setShowActionSheet(true);
                        }}
                        className="text-[#b3b3b3] hover:text-white p-1"
                      >
                        <MoreHorizontal size={16} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : activeBottomNav === 'search' ? (
          /* ======================================================== */
          /* VIEW 3: SEARCH TAB */
          /* ======================================================== */
          <div className="flex-1 flex flex-col bg-[#121212] overflow-y-auto custom-scroll p-4 space-y-5 pb-28">
            <h1 className="text-2xl font-black text-white pt-2">Search</h1>
            <div className="relative">
              <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400" />
              <input 
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="What do you want to listen to?"
                className="w-full h-11 pl-10 pr-9 rounded-md bg-white text-black font-semibold text-sm placeholder:text-zinc-500 outline-none"
              />
              {searchQuery && (
                <button 
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-black font-bold text-xs"
                >
                  ✕
                </button>
              )}
            </div>

            {searchResults ? (
              <div className="space-y-4">
                <h2 className="text-base font-bold text-white">Top Songs</h2>
                <div className="space-y-2">
                  {searchResults.songs.map(song => (
                    <div 
                      key={song.id}
                      onClick={() => handleTogglePlaySong(song)}
                      className="flex items-center gap-3 p-2 rounded-lg hover:bg-white/5 cursor-pointer active:bg-white/10"
                    >
                      <img src={song.coverArt || artist.profilePic || ''} alt="" className="w-11 h-11 rounded object-cover" />
                      <div className="min-w-0 flex-1">
                        <p className={`text-sm font-bold truncate ${currentSong?.id === song.id ? 'text-[#1ed760]' : 'text-white'}`}>{song.title}</p>
                        <p className="text-xs text-[#b3b3b3] truncate">{artist.name}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-4 pt-2">
                <h2 className="text-base font-bold text-white">Browse all</h2>
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { title: 'Pop', color: 'from-pink-600 to-rose-700' },
                    { title: 'Hip-Hop', color: 'from-amber-600 to-orange-700' },
                    { title: 'R&B', color: 'from-purple-600 to-indigo-700' },
                    { title: 'Charts', color: 'from-blue-600 to-cyan-700' },
                    { title: 'Live Events', color: 'from-emerald-600 to-teal-700' },
                    { title: 'New Releases', color: 'from-red-600 to-rose-800' }
                  ].map(c => (
                    <div key={c.title} className={`h-24 rounded-lg bg-gradient-to-br ${c.color} p-3 font-bold text-base text-white relative overflow-hidden shadow-md cursor-pointer hover:scale-[1.02] transition-transform`}>
                      {c.title}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : activeBottomNav === 'library' ? (
          /* ======================================================== */
          /* VIEW 4: YOUR LIBRARY TAB */
          /* ======================================================== */
          <div className="flex-1 flex flex-col bg-[#121212] overflow-y-auto custom-scroll p-4 space-y-4 pb-28">
            <h1 className="text-2xl font-black text-white pt-2">Your Library</h1>
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
              {['Playlists', 'Artists', 'Albums'].map(pill => (
                <span key={pill} className="px-3.5 py-1.5 rounded-full bg-[#242424] text-xs font-bold text-white shrink-0 cursor-pointer hover:bg-[#2e2e2e]">
                  {pill}
                </span>
              ))}
            </div>

            <div className="space-y-2 pt-2">
              <div 
                onClick={() => setActiveBottomNav('home')}
                className="flex items-center gap-3.5 p-2 rounded-xl hover:bg-white/5 cursor-pointer"
              >
                <div className="w-14 h-14 rounded-full overflow-hidden bg-zinc-800 shrink-0">
                  <img src={artist.profilePic || ''} alt="" className="w-full h-full object-cover" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-sm text-white truncate">{artist.name}</p>
                  <p className="text-xs text-[#b3b3b3]">Artist • {formatMonthlyListeners(artist.stats?.monthlyListeners)} listeners</p>
                </div>
              </div>

              {albumProjects.map(a => (
                <div 
                  key={a.id}
                  onClick={() => setViewingProject(a)}
                  className="flex items-center gap-3.5 p-2 rounded-xl hover:bg-white/5 cursor-pointer"
                >
                  <div className="w-14 h-14 rounded-md overflow-hidden bg-zinc-800 shrink-0">
                    <img src={a.coverArt || ''} alt="" className="w-full h-full object-cover" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-sm text-white truncate">{a.title}</p>
                    <p className="text-xs text-[#b3b3b3]">Album • {artist.name}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          /* ======================================================== */
          /* VIEW 5: MAIN ARTIST PROFILE (Screenshots 1, 2, 6, 7, 8, 9, 10) */
          /* ======================================================== */
          <div 
            ref={scrollContainerRef}
            onScroll={handleScroll}
            className="flex-1 overflow-y-auto custom-scroll relative pb-32"
          >
            {/* STICKY TOP NAV BAR WITH FADE-IN (Screenshots 8 & 9) */}
            <div className={`sticky top-0 z-40 h-14 px-4 flex items-center justify-between transition-all duration-300 ${
              scrolledDown ? 'bg-[#121212]/95 backdrop-blur-md shadow-lg border-b border-white/5' : 'bg-transparent'
            }`}>
              {/* Back button `<` */}
              <button 
                onClick={onBack}
                className="w-9 h-9 rounded-full bg-black/50 backdrop-blur-md flex items-center justify-center text-white active:scale-90 transition-transform shadow-md"
                title="Back to Dashboard"
              >
                <ChevronLeft size={24} className="-ml-0.5" />
              </button>

              {/* Centered Artist Name shown on scroll */}
              <h2 className={`text-base font-bold text-white truncate max-w-[200px] transition-opacity duration-300 ${
                scrolledDown ? 'opacity-100' : 'opacity-0'
              }`}>
                {artist.name}
              </h2>

              {/* Three dots option */}
              <button 
                onClick={() => setShowActionSheet(true)}
                className="w-9 h-9 rounded-full bg-black/50 backdrop-blur-md flex items-center justify-center text-white active:scale-90 transition-transform shadow-md"
              >
                <MoreHorizontal size={18} />
              </button>
            </div>

            {/* ARTIST HERO HEADER */}
            <div className="relative -mt-14 w-full h-[340px] sm:h-[370px] overflow-hidden bg-gradient-to-br from-zinc-800 via-zinc-900 to-black">
              {heroImage ? (
                <img 
                  src={heroImage} 
                  alt={artist.name} 
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-top" 
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-emerald-950/50 via-zinc-900 to-black">
                  <Music size={64} className="text-zinc-700" />
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent pointer-events-none" />

              {/* Artist Name & Blue Verified Badge Overlay */}
              <div className="absolute bottom-3.5 left-4 right-4 z-10 space-y-1.5">
                <div className="flex items-center gap-1.5">
                  <svg viewBox="0 0 24 24" className="w-[18px] h-[18px] shrink-0 drop-shadow" aria-hidden="true">
                    <path
                      fill="#3d91ff"
                      d="M12 1.5l2.35 1.58 2.83-.13 1.38 2.47 2.58 1.15.13 2.83L22.85 11.75 21.27 14.1l.13 2.83-2.47 1.38-1.15 2.58-2.83.13L12 22.6l-2.35-1.58-2.83.13-1.38-2.47-2.58-1.15-.13-2.83L1.15 12.25 2.73 9.9l-.13-2.83 2.47-1.38 1.15-2.58 2.83-.13L12 1.5z"
                    />
                    <path
                      fill="none"
                      stroke="#ffffff"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M8.5 12.3l2.3 2.3 4.8-5"
                    />
                  </svg>
                  <span className="text-[12px] font-bold text-white drop-shadow">
                    Verified Artist
                  </span>
                </div>
                <h1 className="text-5xl sm:text-6xl font-black text-white tracking-tight leading-none drop-shadow-md">
                  {artist.name}
                </h1>
              </div>
            </div>

            {/* MONTHLY LISTENERS & GLOBAL RANK */}
            <div className="px-4 pt-3 pb-0.5 bg-[#121212] flex items-center justify-between gap-2">
              <p className="text-[13px] font-semibold text-[#b3b3b3] tabular-nums">
                {formatMonthlyListeners(artist.stats?.monthlyListeners)} monthly listeners
              </p>
              {worldRank && (
                <button
                  type="button"
                  onClick={() => setShowAboutModal(true)}
                  className="text-[11px] font-bold text-[#3d91ff] hover:underline whitespace-nowrap shrink-0"
                >
                  {worldRank}
                </button>
              )}
            </div>

            {/* ACTION CONTROLS ROW */}
            <div className="px-4 pt-2.5 pb-3 flex items-center justify-between">
              {/* Left: Avatar Thumbnail + Follow Button + Options */}
              <div className="flex items-center gap-3">
                <div 
                  onClick={() => setShowAboutModal(true)}
                  className="w-9 h-9 rounded-md overflow-hidden border border-white/20 bg-zinc-800 shrink-0 cursor-pointer active:scale-95 transition-transform"
                >
                  {artist.profilePic || heroImage ? (
                    <img src={artist.profilePic || heroImage} alt={artist.name} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-xs font-black text-zinc-400">{artist.name.charAt(0)}</div>
                  )}
                </div>

                {/* Follow / Following Pill */}
                <button
                  onClick={toggleFollow}
                  className="px-4 py-1.5 rounded-full border border-zinc-500 hover:border-white text-xs font-bold text-white transition-all active:scale-95 min-h-[34px]"
                >
                  {isFollowing ? 'Following' : 'Follow'}
                </button>

                {/* Three dots */}
                <button 
                  onClick={() => setShowActionSheet(true)}
                  className="text-[#b3b3b3] hover:text-white p-1.5 transition-colors"
                  aria-label="More options"
                >
                  <MoreHorizontal size={22} />
                </button>
              </div>

              {/* Right: Smart Shuffle Toggle + Big Green Play Button */}
              <div className="flex items-center gap-4">
                <button 
                  onClick={cycleShuffleMode}
                  className={`relative transition-colors p-1.5 ${isShuffle ? 'text-[#1ed760]' : 'text-[#b3b3b3] hover:text-white'}`}
                  title={shuffleMode === 'smart' ? 'Smart Shuffle On' : isShuffle ? 'Shuffle On' : 'Smart Shuffle'}
                  aria-label="Toggle shuffle"
                >
                  <Shuffle size={22} />
                  {shuffleMode === 'smart' && (
                    <Sparkles size={11} className="absolute -top-0.5 -right-0.5 text-[#1ed760]" />
                  )}
                </button>

                <button 
                  onClick={handleTogglePlayCurrent}
                  className="w-13 h-13 rounded-full bg-[#1ed760] hover:bg-[#1fdf64] hover:scale-105 active:scale-95 text-black flex items-center justify-center shadow-lg transition-transform cursor-pointer"
                  title="Play"
                >
                  {isPlaying ? (
                    <Pause size={22} fill="currentColor" />
                  ) : (
                    <Play size={22} fill="currentColor" className="ml-0.5" />
                  )}
                </button>
              </div>
            </div>

            {/* "Listen to the new album >" BANNER */}
            {latestRelease && (
              <div className="px-4 pb-3">
                <div 
                  onClick={() => setViewingProject(latestRelease)}
                  className="bg-[#242424] hover:bg-[#2e2e2e] active:bg-[#1f1f1f] rounded-xl px-3.5 py-2.5 flex items-center justify-between cursor-pointer transition-colors border border-white/5 shadow-md"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {latestRelease.coverArt || artist.profilePic ? (
                      <img 
                        src={latestRelease.coverArt || artist.profilePic || ''} 
                        alt="" 
                        referrerPolicy="no-referrer"
                        className="w-8 h-8 rounded object-cover shadow-sm shrink-0"
                      />
                    ) : (
                      <div className="w-8 h-8 rounded bg-zinc-700 shrink-0" />
                    )}
                    <span className="text-xs font-bold text-white truncate">
                      Listen to {latestRelease.title}
                    </span>
                  </div>
                  <ChevronRight size={18} className="text-zinc-400 shrink-0" />
                </div>
              </div>
            )}

            {/* TABS BAR: Music, Clips, Events, Merch */}
            <div className="px-4 flex items-center gap-6 border-b border-white/5 shrink-0">
              {(['Music', 'Clips', 'Events', 'Merch'] as const).map(tab => {
                const isActive = activeTab === tab;
                return (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className="flex flex-col items-center py-2 transition-colors cursor-pointer"
                  >
                    <span className={`text-sm font-bold ${isActive ? 'text-white' : 'text-[#b3b3b3] hover:text-white'}`}>
                      {tab}
                    </span>
                    {isActive ? (
                      <span className="h-0.5 bg-[#1ed760] rounded-full mt-1.5 w-full" />
                    ) : (
                      <span className="h-0.5 bg-transparent mt-1.5 w-full" />
                    )}
                  </button>
                );
              })}
            </div>

            {/* ======================================================== */}
            {/* TAB CONTENT: MUSIC */}
            {/* ======================================================== */}
            {activeTab === 'Music' && (
              <div className="px-4 py-4 space-y-7">
                {/* 0A. ARTIST PICK (Optional Pinned Card — set/edited via the 3-dot menu next to Follow) */}
                {activeArtistPick && (
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <h2 className="text-xl font-black text-white tracking-tight">Artist Pick</h2>
                      <button
                        type="button"
                        onClick={() => {
                          setPickCommentDraft(activeArtistPick.comment || 'Stream the latest drop now!');
                          setShowEditPickModal(true);
                        }}
                        className="text-xs font-bold text-[#b3b3b3] hover:text-white flex items-center gap-1 px-2 py-1 rounded-md hover:bg-white/5 transition-colors"
                      >
                        <Edit3 size={12} />
                        <span>Edit pick</span>
                      </button>
                    </div>

                    <div
                      onClick={handleOpenArtistPick}
                      className="rounded-2xl bg-[#242424] hover:bg-[#2a2a2a] border border-white/5 p-3.5 space-y-3 cursor-pointer active:scale-[0.99] transition-all shadow-lg"
                    >
                      {/* Tiny Artist Avatar + White Speech Bubble */}
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded-full overflow-hidden bg-zinc-700 shrink-0">
                          {artist.profilePic || heroImage ? (
                            <img src={artist.profilePic || heroImage} alt="" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                          ) : null}
                        </div>
                        <div className="bg-white text-[#121212] text-[11px] font-bold px-3 py-1 rounded-full max-w-[85%] truncate shadow-sm">
                          {activeArtistPick.comment}
                        </div>
                      </div>

                      {/* Pinned Content Row */}
                      <div className="flex items-center gap-3">
                        <div className="w-16 h-16 rounded-md overflow-hidden bg-zinc-800 shrink-0 shadow-md">
                          {activeArtistPick.coverArt || artist.profilePic ? (
                            <img
                              src={activeArtistPick.coverArt || artist.profilePic || ''}
                              alt={activeArtistPick.title}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center bg-zinc-800 text-zinc-500">
                              <Music size={22} />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-[11px] font-semibold text-[#b3b3b3]">
                            Posted by {artist.name}
                          </p>
                          <h3 className="text-sm font-black text-white truncate mt-0.5">
                            {activeArtistPick.title}
                          </h3>
                          <p className="text-xs text-[#b3b3b3] truncate mt-0.5">
                            {activeArtistPick.subtitle}
                          </p>
                        </div>
                        <ChevronRight size={18} className="text-[#b3b3b3] shrink-0" />
                      </div>
                    </div>
                  </div>
                )}

                {/* 0B. COUNTDOWN / PRE-SAVE MODULE (Shown for scheduled upcoming releases) */}
                {scheduledProjects.length > 0 && (
                  <div className="space-y-3">
                    <h2 className="text-xl font-black text-white tracking-tight">Upcoming Release</h2>
                    {scheduledProjects.slice(0, 1).map(proj => {
                      const daysLeft = getDaysUntilRelease(proj.releaseDate);
                      const hoursLeft = ((artist.currentDay || 1) * 7) % 24;
                      const minsLeft = ((artist.currentMonth || 1) * 19) % 60;
                      const saved = isPreSaved(proj.title);
                      return (
                        <div
                          key={proj.id}
                          onClick={() => setCountdownModalProject(proj)}
                          className="rounded-2xl bg-gradient-to-br from-[#2a233b] via-[#1f1f24] to-[#181818] border border-white/10 p-4 space-y-3.5 cursor-pointer shadow-xl"
                        >
                          <div className="flex items-center gap-3.5">
                            <div className="w-18 h-18 rounded-lg overflow-hidden bg-zinc-800 shrink-0 shadow-lg">
                              {proj.coverArt || artist.profilePic ? (
                                <img src={proj.coverArt || artist.profilePic || ''} alt={proj.title} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center"><Music size={22} className="text-zinc-500" /></div>
                              )}
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="text-[11px] font-bold text-[#1ed760] flex items-center gap-1">
                                <Clock size={12} />
                                <span>Countdown Page · {proj.type}</span>
                              </p>
                              <h3 className="text-base font-black text-white truncate mt-0.5">{proj.title}</h3>
                              <p className="text-xs text-[#b3b3b3] mt-0.5 tabular-nums">
                                Releasing in {daysLeft}d {hoursLeft}h {minsLeft}m
                              </p>
                            </div>
                          </div>

                          {/* Countdown Timer Grid + Pre-Save CTA */}
                          <div className="flex items-center justify-between gap-3 pt-1">
                            <div className="flex items-center gap-2 tabular-nums">
                              {[
                                { val: String(daysLeft).padStart(2, '0'), label: 'Days' },
                                { val: String(hoursLeft).padStart(2, '0'), label: 'Hours' },
                                { val: String(minsLeft).padStart(2, '0'), label: 'Mins' },
                              ].map(unit => (
                                <div key={unit.label} className="bg-black/40 border border-white/10 rounded-lg px-2.5 py-1.5 text-center min-w-[48px]">
                                  <p className="text-sm font-black text-white leading-none">{unit.val}</p>
                                  <p className="text-[9px] text-[#b3b3b3] font-semibold mt-0.5">{unit.label}</p>
                                </div>
                              ))}
                            </div>

                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                togglePreSave(proj);
                              }}
                              className={`px-4 py-2 rounded-full text-xs font-extrabold transition-all active:scale-95 shrink-0 flex items-center gap-1.5 ${
                                saved
                                  ? 'bg-[#242424] text-[#1ed760] border border-[#1ed760]/50'
                                  : 'bg-[#1ed760] text-black hover:bg-[#1fdf64]'
                              }`}
                            >
                              {saved ? <Check size={14} /> : <Plus size={14} />}
                              <span>{saved ? 'Pre-saved' : 'Pre-save'}</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* 1. POPULAR TRACKS */}
                <div className="space-y-3">
                  <h2 className="text-xl font-black text-white tracking-tight">Popular</h2>
                  
                  <div className="space-y-2">
                    {displayedPopular.map((song, idx) => {
                      const isThisPlaying = currentSong?.id === song.id && isPlaying;
                      return (
                        <div 
                          key={song.id}
                          onClick={() => handleTogglePlaySong(song)}
                          className="flex items-center justify-between group active:bg-white/5 py-1.5 px-1 rounded-lg transition-colors cursor-pointer"
                        >
                          <div className="flex items-center gap-3.5 min-w-0 flex-1 pr-2">
                            <span className={`w-4 text-xs font-bold text-center tabular-nums ${isThisPlaying ? 'text-[#1ed760]' : 'text-white'}`}>
                              {idx + 1}
                            </span>
                            
                            {/* Artwork thumbnail */}
                            <div className="w-12 h-12 rounded overflow-hidden bg-zinc-800 shrink-0 shadow-sm relative">
                              {song.coverArt || song.originalCoverArt || artist.profilePic ? (
                                <img 
                                  src={song.coverArt || song.originalCoverArt || artist.profilePic || ''} 
                                  alt={song.title} 
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-cover" 
                                />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center text-zinc-500">
                                  <Music size={16} />
                                </div>
                              )}
                            </div>

                            {/* Title, Explicit Tag & Stream Count */}
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5">
                                <p className={`text-sm font-bold truncate leading-snug ${isThisPlaying ? 'text-[#1ed760]' : 'text-white'}`}>
                                  {song.title}
                                </p>
                              </div>
                              <div className="flex items-center gap-1.5 mt-0.5">
                                {song.isExplicit && (
                                  <span className="inline-flex items-center justify-center w-3.5 h-3.5 rounded-[2px] bg-[#b3b3b3] text-[#121212] text-[9px] font-black leading-none shrink-0">
                                    E
                                  </span>
                                )}
                                <p className="text-xs text-[#b3b3b3] tabular-nums font-medium truncate">
                                  {formatStreamsFull(song.streams ?? 0)}
                                </p>
                              </div>
                            </div>
                          </div>

                          <button 
                            onClick={(e) => {
                              e.stopPropagation();
                              setShowActionSheet(true);
                            }}
                            className="text-[#b3b3b3] hover:text-white p-2 shrink-0"
                          >
                            <MoreHorizontal size={18} />
                          </button>
                        </div>
                      );
                    })}
                  </div>

                  {popularSongs.length > 5 && (
                    <div className="pt-2 flex justify-center">
                      <button 
                        onClick={() => setShowAllPopular(!showAllPopular)}
                        className="px-5 py-2 rounded-full border border-zinc-700 bg-transparent hover:bg-white/5 active:scale-95 text-xs font-bold text-white transition-all cursor-pointer"
                      >
                        {showAllPopular ? 'See less' : 'See more'}
                      </button>
                    </div>
                  )}
                </div>

                {/* 2. DISCOGRAPHY WITH INTERACTIVE FILTER CHIPS */}
                <div className="space-y-3 pt-2">
                  <div className="flex items-center justify-between">
                    <h2 className="text-xl font-black text-white tracking-tight">Discography</h2>
                    <button 
                      onClick={() => setViewingReleases(true)}
                      className="text-xs font-bold text-[#b3b3b3] hover:text-white active:scale-95 transition-all cursor-pointer"
                    >
                      Show all
                    </button>
                  </div>

                  {/* Filter Chips Row */}
                  <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
                    {(
                      [
                        { id: 'popular', label: 'Popular releases' },
                        { id: 'albums', label: 'Albums' },
                        { id: 'singles', label: 'Singles and EPs' },
                        { id: 'compilations', label: 'Compilations' },
                      ] as const
                    ).map(chip => (
                      <button
                        key={chip.id}
                        type="button"
                        onClick={() => setMusicReleasesFilter(chip.id)}
                        className={`px-3.5 py-1.5 rounded-full text-xs font-bold shrink-0 transition-all ${
                          musicReleasesFilter === chip.id
                            ? 'bg-white text-black'
                            : 'bg-[#242424] text-white hover:bg-[#2e2e2e]'
                        }`}
                      >
                        {chip.label}
                      </button>
                    ))}
                  </div>

                  {filteredMusicReleases.length === 0 ? (
                    <p className="text-xs text-[#b3b3b3] py-3">
                      No releases in this category yet.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {filteredMusicReleases.map(release => {
                        const isExplicitRelease = release.songs.some(s => s.isExplicit);
                        return (
                          <div 
                            key={release.id}
                            onClick={() => setViewingProject(release)}
                            className="flex items-center gap-3.5 p-1 rounded-xl hover:bg-white/5 active:bg-white/10 cursor-pointer transition-colors"
                          >
                            <div className="w-16 h-16 rounded-md overflow-hidden bg-zinc-800 shrink-0 shadow-md">
                              {release.coverArt || artist.profilePic ? (
                                <img 
                                  src={release.coverArt || artist.profilePic || ''} 
                                  alt={release.title} 
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-cover" 
                                />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center text-zinc-500">
                                  <Music size={20} />
                                </div>
                              )}
                            </div>
                            <div className="min-w-0 flex-1">
                              <h3 className="font-bold text-sm text-white truncate">{release.title}</h3>
                              <div className="flex items-center gap-1.5 mt-0.5">
                                {isExplicitRelease && (
                                  <span className="inline-flex items-center justify-center w-3.5 h-3.5 rounded-[2px] bg-[#b3b3b3] text-[#121212] text-[9px] font-black leading-none shrink-0">
                                    E
                                  </span>
                                )}
                                <p className="text-xs text-[#b3b3b3] truncate">
                                  {release.releaseDate?.year || 2025} · {release.type}
                                </p>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  <div className="pt-2 flex justify-center">
                    <button 
                      onClick={() => setViewingReleases(true)}
                      className="px-6 py-2.5 rounded-full border border-zinc-700 bg-transparent hover:bg-white/5 active:scale-95 text-xs font-bold text-white transition-all cursor-pointer"
                    >
                      See discography
                    </button>
                  </div>
                </div>

                {/* 2B. COMPACT MERCH STRIP ON MUSIC TAB */}
                {merchItems.length > 0 && (
                  <div className="space-y-3 pt-2">
                    <div className="flex items-center justify-between">
                      <h2 className="text-xl font-black text-white tracking-tight">Merch</h2>
                      <button
                        type="button"
                        onClick={() => setActiveTab('Merch')}
                        className="text-xs font-bold text-[#b3b3b3] hover:text-white transition-colors"
                      >
                        Shop all
                      </button>
                    </div>
                    <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1">
                      {merchItems.slice(0, 3).map(item => (
                        <div
                          key={`music-merch-${item.id}`}
                          onClick={() => setActiveTab('Merch')}
                          className="w-36 shrink-0 rounded-xl bg-[#181818] border border-white/5 p-2.5 space-y-2 cursor-pointer hover:bg-[#222222] transition-colors"
                        >
                          <div className="aspect-square rounded-lg bg-[#242424] overflow-hidden flex items-center justify-center p-2">
                            {item.productImage || artist.profilePic ? (
                              <img
                                src={item.productImage || artist.profilePic || ''}
                                alt={item.name}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-contain"
                              />
                            ) : (
                              <ShoppingBag size={24} className="text-zinc-500" />
                            )}
                          </div>
                          <div>
                            <p className="text-xs font-bold text-white truncate">{item.name}</p>
                            <p className="text-[11px] text-[#b3b3b3] tabular-nums mt-0.5">${item.price}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* 3. FEATURING [ARTIST] PLAYLIST SHELF */}
                <div className="space-y-3 pt-2">
                  <h2 className="text-xl font-black text-white tracking-tight">Featuring {artist.name}</h2>
                  <div className="flex gap-3.5 overflow-x-auto no-scrollbar pb-1">
                    {featuringPlaylists.map(pl => (
                      <div
                        key={pl.id}
                        onClick={() => setActivePlaylistModal(pl)}
                        className="w-36 shrink-0 space-y-2 cursor-pointer group"
                      >
                        <div className={`aspect-square rounded-lg overflow-hidden bg-gradient-to-br ${pl.accentGradient} relative shadow-lg p-2.5 flex flex-col justify-between`}>
                          {pl.coverArt && (
                            <img
                              src={pl.coverArt}
                              alt={pl.title}
                              referrerPolicy="no-referrer"
                              className="w-20 h-20 rounded-md object-cover shadow-xl mx-auto mt-1 group-hover:scale-105 transition-transform"
                            />
                          )}
                          <p className="text-[11px] font-black text-white tracking-tight leading-tight drop-shadow mt-auto truncate">
                            {pl.title}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs font-bold text-white truncate">{pl.title}</p>
                          <p className="text-[11px] text-[#b3b3b3] line-clamp-2 leading-snug">{pl.subtitle}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 4. DISCOVERED ON PLAYLIST CAROUSEL */}
                <div className="space-y-3 pt-2">
                  <h2 className="text-xl font-black text-white tracking-tight">Discovered on</h2>
                  <div className="flex gap-3.5 overflow-x-auto no-scrollbar pb-1">
                    {discoveredOnPlaylists.map(pl => (
                      <div
                        key={pl.id}
                        onClick={() => setActivePlaylistModal(pl)}
                        className="w-36 shrink-0 space-y-2 cursor-pointer group"
                      >
                        <div className={`aspect-square rounded-lg overflow-hidden bg-gradient-to-br ${pl.accentGradient} relative shadow-lg`}>
                          {pl.coverArt ? (
                            <img
                              src={pl.coverArt}
                              alt={pl.title}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center">
                              <ListMusic size={28} className="text-white/80" />
                            </div>
                          )}
                          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
                          <span className="absolute bottom-2 left-2 right-2 text-xs font-black text-white drop-shadow truncate">
                            {pl.title}
                          </span>
                        </div>
                        <div>
                          <p className="text-xs font-bold text-white truncate">{pl.title}</p>
                          <p className="text-[11px] text-[#b3b3b3] truncate">{pl.subtitle}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 5. ABOUT SECTION CARD WITH BLUE GLOBAL RANK CIRCLE BADGE */}
                <div className="space-y-3 pt-2">
                  <h2 className="text-xl font-black text-white tracking-tight">About</h2>
                  
                  <div 
                    onClick={() => setShowAboutModal(true)}
                    className="rounded-3xl overflow-hidden bg-[#242424] border border-white/5 shadow-xl relative cursor-pointer active:scale-[0.99] transition-transform"
                  >
                    {/* Top Hero Photo */}
                    <div className="relative h-64 sm:h-72 w-full overflow-hidden bg-zinc-800">
                      {artist.profilePic || heroImage ? (
                        <img 
                          src={artist.profilePic || heroImage} 
                          alt={artist.name} 
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover object-top" 
                        />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-zinc-700 to-zinc-900" />
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-[#242424] via-transparent to-transparent pointer-events-none" />

                      {/* Blue Circular Global Rank Badge (#X in the world) */}
                      {worldRank && (
                        <div className="absolute top-4 right-4 w-16 h-16 rounded-full bg-[#3d91ff] text-white shadow-xl flex flex-col items-center justify-center text-center px-1 border-2 border-white/20">
                          <span className="text-base font-black leading-none tabular-nums">
                            {worldRank.split(' ')[0]}
                          </span>
                          <span className="text-[8px] font-bold leading-tight mt-0.5">
                            in the world
                          </span>
                        </div>
                      )}
                    </div>

                    {/* About Content Card Body */}
                    <div className="p-5 pt-1 space-y-3">
                      <div className="flex items-center justify-between">
                        <div>
                          <h3 className="text-2xl font-black text-white tracking-tight flex items-center gap-1.5 mt-0.5">
                            <span>{artist.name}</span>
                            <svg viewBox="0 0 24 24" className="w-5 h-5 fill-[#3d91ff] shrink-0">
                              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1.8 14.2l-3.5-3.5 1.4-1.4 2.1 2.1 5.9-5.9 1.4 1.4-7.3 7.3z" />
                            </svg>
                          </h3>
                          <p className="text-xs font-semibold text-[#b3b3b3] mt-1 tabular-nums">
                            {formatMonthlyListeners(artist.stats?.monthlyListeners)} monthly listeners
                          </p>
                        </div>

                        <button 
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleFollow();
                          }}
                          className="px-4 py-1.5 rounded-full border border-zinc-500 hover:border-white text-xs font-bold text-white shrink-0"
                        >
                          {isFollowing ? 'Following' : 'Follow'}
                        </button>
                      </div>

                      <p className="text-xs text-zinc-300 leading-relaxed font-medium line-clamp-3">
                        {artist.name} remains one of the defining voices in modern music. With millions of streams across the globe, a fiercely loyal fanbase, and acclaimed chart-topping releases, their creative impact continues to expand worldwide... <span className="font-bold text-white underline">see more</span>
                      </p>
                    </div>
                  </div>
                </div>

                {/* 6. FANS ALSO LIKE */}
                <div className="space-y-3 pt-2">
                  <h2 className="text-xl font-black text-white tracking-tight">Fans Also Like</h2>
                  <div className="flex items-center gap-4 overflow-x-auto no-scrollbar pb-2">
                    {similarArtists.map(other => (
                      <div key={other.name} className="flex flex-col items-center text-center w-28 shrink-0 cursor-pointer">
                        <div className="w-24 h-24 rounded-full overflow-hidden bg-zinc-800 shadow-md mb-2">
                          <img src={other.photo} alt={other.name} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                        </div>
                        <p className="font-bold text-xs text-white truncate w-full">{other.name}</p>
                        <p className="text-[10px] text-[#b3b3b3]">Artist</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* ======================================================== */}
            {/* TAB CONTENT: CLIPS */}
            {/* ======================================================== */}
            {activeTab === 'Clips' && (
              <div className="px-4 py-4 space-y-4">
                <h2 className="text-xl font-black text-white tracking-tight">Clips</h2>
                <div className="grid grid-cols-2 gap-3">
                  {popularSongs.slice(0, 4).map((song, i) => (
                    <div 
                      key={song.id}
                      onClick={() => handleTogglePlaySong(song)}
                      className="aspect-[9/16] rounded-2xl overflow-hidden bg-zinc-800 relative shadow-xl cursor-pointer group"
                    >
                      <img src={song.coverArt || artist.profilePic || ''} alt="" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/20" />
                      <div className="absolute top-3 left-3 px-2 py-0.5 rounded bg-black/60 text-[10px] font-bold text-white">
                        CLIP
                      </div>
                      <div className="absolute bottom-3 left-3 right-3 space-y-1">
                        <p className="font-black text-sm text-white truncate">{song.title}</p>
                        <p className="text-[10px] text-zinc-300 font-medium">Official Visual • {formatMonthlyListeners(song.streams)} views</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ======================================================== */}
            {/* TAB CONTENT: EVENTS (Screenshot 2) */}
            {/* ======================================================== */}
            {activeTab === 'Events' && (
              <div className="px-4 py-4 space-y-4">
                <div className="space-y-1">
                  <h2 className="text-xl font-black text-white tracking-tight">Live Events</h2>
                  <p className="text-xs text-[#b3b3b3]">Upcoming tour dates, festival appearances, and arena shows</p>
                </div>

                <div className="space-y-3 divide-y divide-white/5">
                  {tourEvents.map(event => {
                    const isTracked = trackedEvents[event.id];
                    return (
                      <div 
                        key={event.id}
                        className="pt-3 flex items-center justify-between group active:bg-white/5 px-2 rounded-xl transition-colors"
                      >
                        <div className="flex items-center gap-3.5 min-w-0 flex-1 pr-2">
                          {/* Dark rounded date box (Screenshot 2: Month in small gray, Day in bold white) */}
                          <div className="w-12 h-12 rounded-xl bg-[#242424] flex flex-col items-center justify-center shrink-0 shadow-sm border border-white/5">
                            <span className="text-[10px] font-black uppercase text-[#b3b3b3] tracking-wider leading-none">
                              {event.month}
                            </span>
                            <span className="text-base font-black text-white leading-none mt-0.5">
                              {event.day}
                            </span>
                          </div>

                          {/* City & Venue info */}
                          <div className="min-w-0 flex-1">
                            <h3 className="font-bold text-base text-white truncate leading-tight">
                              {event.city}
                            </h3>
                            <p className="text-xs text-[#b3b3b3] truncate mt-0.5">
                              {event.venue}
                            </p>
                          </div>
                        </div>

                        {/* Circled plus icon (+) to save/track event (Screenshot 2) */}
                        <button 
                          onClick={() => {
                            setTrackedEvents(prev => ({ ...prev, [event.id]: !isTracked }));
                            triggerToast(isTracked ? `Removed ${event.city} from tracked events` : `Tracked event in ${event.city}!`);
                          }}
                          className={`w-7 h-7 rounded-full border flex items-center justify-center transition-all ${
                            isTracked 
                              ? 'border-[#1ed760] bg-[#1ed760] text-black font-bold' 
                              : 'border-zinc-500 text-zinc-400 hover:text-white hover:border-white'
                          }`}
                        >
                          {isTracked ? <Check size={14} /> : <Plus size={16} />}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* ======================================================== */}
            {/* TAB CONTENT: MERCH (Screenshot 1) */}
            {/* ======================================================== */}
            {activeTab === 'Merch' && (
              <div className="px-4 py-4 space-y-4">
                <div className="space-y-1">
                  <h2 className="text-xl font-black text-white tracking-tight">Official Merch</h2>
                  <p className="text-xs text-[#b3b3b3]">Direct from {artist.name}'s official store</p>
                </div>

                {/* 2-Column Grid (Screenshot 1) */}
                <div className="grid grid-cols-2 gap-4">
                  {merchItems.map(item => (
                    <div 
                      key={item.id}
                      onClick={() => triggerToast(`Added "${item.name}" to cart!`)}
                      className="space-y-2 cursor-pointer group"
                    >
                      {/* Product Mockup Container */}
                      <div className="aspect-square w-full rounded-2xl bg-[#181818] border border-white/5 overflow-hidden flex items-center justify-center p-3 shadow-md group-hover:border-white/20 transition-all">
                        <img 
                          src={item.productImage || artist.profilePic || ''} 
                          alt={item.name} 
                          className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-300" 
                        />
                      </div>

                      {/* Product Name & Variant */}
                      <div>
                        <h3 className="font-bold text-sm text-white line-clamp-2 leading-tight">
                          {item.name}
                        </h3>
                        <p className="text-xs text-[#b3b3b3] mt-0.5 font-semibold">
                          ${item.price} • {item.type}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ======================================================== */}
        {/* FLOATING MOBILE MINI PLAYER */}
        {/* ======================================================== */}
        {!isPlayerDismissed && currentSong && (
          <div className="absolute bottom-2 left-0 right-0 px-2 z-40 animate-in fade-in slide-in-from-bottom-2 duration-200">
            <div 
              onClick={() => setShowFullPlayer(true)}
              className="bg-[#282828] hover:bg-[#333333] active:bg-[#202020] rounded-lg p-2 flex items-center justify-between shadow-2xl border border-white/5 cursor-pointer relative overflow-hidden transition-colors"
            >
              {/* Left: Thumbnail + Title & Artist */}
              <div className="flex items-center gap-3 min-w-0 flex-1 pr-2">
                <img 
                  src={currentSong.coverArt || currentSong.originalCoverArt || artist.profilePic || ''} 
                  alt="" 
                  className="w-10 h-10 rounded object-cover shrink-0 shadow-sm"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-white truncate">{currentSong.title}</p>
                  <p className="text-[11px] text-[#b3b3b3] truncate mt-0.5">{currentSong.artistName || artist.name}</p>
                </div>
              </div>

              {/* Right: Connect icon, Heart, Play/Pause, Close/Dismiss */}
              <div className="flex items-center gap-2.5 shrink-0">
                <button 
                  onClick={(e) => {
                    e.stopPropagation();
                    triggerToast("Connected to Phone Speaker");
                  }}
                  className="text-[#b3b3b3] hover:text-white p-1"
                >
                  <Laptop size={18} />
                </button>

                <button 
                  onClick={(e) => toggleHeart(currentSong.id, e)}
                  className="p-1 transition-colors"
                >
                  <Heart size={18} fill={likedSongIds[currentSong.id] ? '#1ed760' : 'none'} color={likedSongIds[currentSong.id] ? '#1ed760' : '#b3b3b3'} />
                </button>

                <button 
                  onClick={(e) => {
                    e.stopPropagation();
                    handleTogglePlayCurrent();
                  }}
                  className="w-8 h-8 rounded-full flex items-center justify-center text-white hover:scale-105 active:scale-95 transition-transform"
                >
                  {isPlaying ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" className="ml-0.5" />}
                </button>

                {/* Dismiss button to get rid of the song bar */}
                <button 
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDismissPlayer(e);
                  }}
                  className="w-7 h-7 rounded-full flex items-center justify-center text-[#b3b3b3] hover:text-white hover:bg-white/10 active:scale-90 transition-all ml-0.5"
                  title="Close song bar"
                  aria-label="Close song bar"
                >
                  <X size={16} />
                </button>
              </div>

              {/* Thin green progress bar at the very bottom */}
              <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-white/10">
                <div 
                  className="h-full bg-[#1ed760] transition-all duration-300"
                  style={{ width: `${Math.min(100, (currentTimeSec / Math.max(1, durationSec)) * 100)}%` }}
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ======================================================== */}
      {/* FULL-SCREEN NOW PLAYING MODAL (Mobile Player Overlay) */}
      {/* ======================================================== */}
      {showFullPlayer && currentSong && (
        <div className="fixed inset-0 z-50 bg-gradient-to-b from-[#2a2a2a] via-[#121212] to-[#000000] flex flex-col p-6 max-w-[430px] mx-auto animate-in slide-in-from-bottom duration-300">
          {/* Top Bar */}
          <div className="flex items-center justify-between pb-6">
            <button 
              onClick={() => setShowFullPlayer(false)}
              className="p-1 text-white hover:opacity-80 active:scale-90 transition-transform"
            >
              <ChevronLeft size={28} className="rotate-[-90deg]" />
            </button>
            <div className="text-center">
              <span className="text-[10px] font-bold uppercase tracking-widest text-[#b3b3b3]">Playing From Artist</span>
              <p className="text-xs font-bold text-white truncate max-w-[200px]">{artist.name}</p>
            </div>
            <div className="flex items-center gap-1">
              <button 
                onClick={(e) => {
                  e.stopPropagation();
                  handleDismissPlayer();
                }}
                className="w-8 h-8 rounded-full flex items-center justify-center text-[#b3b3b3] hover:text-white hover:bg-white/10 active:scale-90 transition-all"
                title="Close player"
              >
                <X size={20} />
              </button>
              <button 
                onClick={() => setShowActionSheet(true)}
                className="p-1 text-white hover:opacity-80"
              >
                <MoreHorizontal size={22} />
              </button>
            </div>
          </div>

          {/* Large Artwork Square / Canvas Visual */}
          <div className="flex-1 flex flex-col items-center justify-center py-4 gap-3">
            <div className="w-72 h-72 sm:w-80 sm:h-80 rounded-2xl overflow-hidden shadow-[0_20px_50px_rgba(0,0,0,0.8)] bg-zinc-900 border border-white/10 relative">
              <img 
                src={currentSong.coverArt || currentSong.originalCoverArt || artist.profilePic || ''} 
                alt={currentSong.title} 
                referrerPolicy="no-referrer"
                className={`w-full h-full object-cover transition-transform duration-1000 ${isPlaying && showCanvasInPlayer ? 'scale-105' : 'scale-100'}`} 
              />
              {showCanvasInPlayer && (
                <div className="absolute top-2.5 right-2.5 px-2 py-1 rounded bg-black/70 backdrop-blur-md text-[10px] font-bold text-[#1ed760] flex items-center gap-1">
                  <Film size={11} />
                  <span>Canvas</span>
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => setShowCanvasInPlayer(!showCanvasInPlayer)}
              className="text-[11px] font-semibold text-[#b3b3b3] hover:text-white transition-colors"
            >
              {showCanvasInPlayer ? 'Hide Canvas visual' : 'Show Canvas visual'}
            </button>
          </div>

          {/* Song Info Row */}
          <div className="flex items-center justify-between py-4">
            <div className="min-w-0 flex-1 pr-3">
              <div className="flex items-center gap-1.5">
                {currentSong.isExplicit && (
                  <span className="inline-flex items-center justify-center w-4 h-4 rounded-[2px] bg-[#b3b3b3] text-[#121212] text-[10px] font-black leading-none shrink-0">
                    E
                  </span>
                )}
                <h2 className="text-xl font-black text-white truncate">{currentSong.title}</h2>
              </div>
              <p className="text-sm font-semibold text-[#b3b3b3] truncate mt-0.5">{currentSong.artistName || artist.name}</p>
            </div>
            <button 
              onClick={() => toggleHeart(currentSong.id)}
              className="p-2 transition-transform active:scale-125"
            >
              <Heart 
                size={26} 
                fill={likedSongIds[currentSong.id] ? '#1ed760' : 'none'} 
                color={likedSongIds[currentSong.id] ? '#1ed760' : 'white'} 
              />
            </button>
          </div>

          {/* Progress Bar & Scrubber */}
          <div className="space-y-1.5 py-2">
            <div 
              onClick={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                const newSec = Math.floor(ratio * durationSec);
                setCurrentTimeSec(newSec);
                if (audioRef.current) audioRef.current.currentTime = newSec;
              }}
              className="w-full h-1 bg-white/20 rounded-full overflow-hidden cursor-pointer relative"
            >
              <div 
                className="h-full bg-white rounded-full transition-all"
                style={{ width: `${Math.min(100, (currentTimeSec / Math.max(1, durationSec)) * 100)}%` }}
              />
            </div>
            <div className="flex justify-between text-[11px] font-semibold text-[#b3b3b3] tabular-nums">
              <span>{formatTimer(currentTimeSec)}</span>
              <span>{formatTimer(durationSec)}</span>
            </div>
          </div>

          {/* Full Player Control Buttons */}
          <div className="flex items-center justify-between py-6">
            <button 
              onClick={cycleShuffleMode}
              className={`relative p-2 transition-colors ${isShuffle ? 'text-[#1ed760]' : 'text-[#b3b3b3] hover:text-white'}`}
            >
              <Shuffle size={22} />
              {shuffleMode === 'smart' && (
                <Sparkles size={10} className="absolute top-0.5 right-0.5 text-[#1ed760]" />
              )}
            </button>

            <button 
              onClick={handlePrevTrack}
              className="p-2 text-white hover:opacity-80 active:scale-95 transition-transform"
            >
              {/* Prev icon */}
              <svg viewBox="0 0 24 24" className="w-8 h-8 fill-current">
                <path d="M6 6h2v12H6zm3.5 6l8.5 6V6z"/>
              </svg>
            </button>

            <button 
              onClick={handleTogglePlayCurrent}
              className="w-16 h-16 rounded-full bg-white text-black flex items-center justify-center hover:scale-105 active:scale-95 shadow-2xl transition-transform"
            >
              {isPlaying ? <Pause size={28} fill="currentColor" /> : <Play size={28} fill="currentColor" className="ml-1" />}
            </button>

            <button 
              onClick={handleNextTrack}
              className="p-2 text-white hover:opacity-80 active:scale-95 transition-transform"
            >
              {/* Next icon */}
              <svg viewBox="0 0 24 24" className="w-8 h-8 fill-current">
                <path d="M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z"/>
              </svg>
            </button>

            <button 
              onClick={() => {
                setIsRepeat(!isRepeat);
                triggerToast(isRepeat ? "Repeat Off" : "Repeat On");
              }}
              className={`p-2 transition-colors ${isRepeat ? 'text-[#1ed760]' : 'text-[#b3b3b3] hover:text-white'}`}
            >
              <Repeat size={22} />
            </button>
          </div>

          {/* Bottom device & share row */}
          <div className="flex items-center justify-between pt-2 text-[#b3b3b3]">
            <div className="flex items-center gap-2 text-xs font-semibold">
              <Laptop size={16} />
              <span>Mobile Audio Stream</span>
            </div>
            <button 
              onClick={() => triggerToast("Share link copied!")}
              className="p-2 hover:text-white"
            >
              <Share2 size={18} />
            </button>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* ABOUT ARTIST MODAL (Screenshot 7 Expanded) */}
      {/* ======================================================== */}
      {showAboutModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-[430px] max-h-[85vh] bg-[#242424] rounded-t-3xl sm:rounded-3xl flex flex-col overflow-hidden shadow-2xl border border-white/10 text-white">
            {/* Header image in modal */}
            <div className="relative h-60 w-full overflow-hidden bg-zinc-900 shrink-0">
              <img src={artist.profilePic || heroImage} alt="" className="w-full h-full object-cover" />
              <button 
                onClick={() => setShowAboutModal(false)}
                className="absolute top-4 right-4 w-8 h-8 rounded-full bg-black/60 flex items-center justify-center text-white active:scale-90"
              >
                ✕
              </button>
              <div className="absolute inset-0 bg-gradient-to-t from-[#242424] via-transparent to-transparent pointer-events-none" />
              <div className="absolute bottom-4 left-5">
                {worldRank && <span className="text-xs font-bold text-white/80">{worldRank}</span>}
                <h3 className="text-2xl font-black text-white flex items-center gap-1.5">
                  <span>{artist.name}</span>
                  <svg viewBox="0 0 24 24" className="w-5 h-5 fill-[#3d91ff]">
                    <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1.8 14.2l-3.5-3.5 1.4-1.4 2.1 2.1 5.9-5.9 1.4 1.4-7.3 7.3z" />
                  </svg>
                </h3>
              </div>
            </div>

            {/* Modal Body with Stats & Story */}
            <div className="p-6 overflow-y-auto custom-scroll space-y-6">
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <div>
                  <p className="text-2xl font-black text-white">{formatMonthlyListeners(artist.stats?.monthlyListeners)}</p>
                  <p className="text-xs text-[#b3b3b3] font-semibold">Monthly Listeners</p>
                </div>
                <div>
                  <p className="text-2xl font-black text-white">{formatStreamsFull(artist.stats?.followers)}</p>
                  <p className="text-xs text-[#b3b3b3] font-semibold">Followers</p>
                </div>
              </div>

              <div className="space-y-2">
                <h4 className="text-sm font-bold text-white uppercase tracking-wider">Biography</h4>
                <p className="text-xs text-zinc-300 leading-relaxed font-medium">
                  {artist.name} is a groundbreaking modern powerhouse in the global music industry. Since their emergence in {artist.startYear || 2024}, they have redefined {artist.mainGenre} music with iconic phrasing, conceptual vision, and monumental streaming velocity.
                </p>
                <p className="text-xs text-zinc-300 leading-relaxed font-medium">
                  With headlining stadium runs, record-breaking Spotify chart peaks, and multi-platinum certifications, {artist.name} continues to pioneer contemporary sound for tens of millions of fans around the world.
                </p>
              </div>

              {/* Top Cities */}
              <div className="space-y-2">
                <h4 className="text-sm font-bold text-white uppercase tracking-wider">Where people listen</h4>
                <div className="space-y-1.5 text-xs text-zinc-300">
                  <div className="flex justify-between py-1 border-b border-white/5">
                    <span>1. London, GB</span>
                    <span className="font-bold text-white">1,420,500 listeners</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-white/5">
                    <span>2. Los Angeles, US</span>
                    <span className="font-bold text-white">1,215,800 listeners</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-white/5">
                    <span>3. Sydney, AU</span>
                    <span className="font-bold text-white">980,400 listeners</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-white/5">
                    <span>4. São Paulo, BR</span>
                    <span className="font-bold text-white">850,200 listeners</span>
                  </div>
                  <div className="flex justify-between py-1">
                    <span>5. Melbourne, AU</span>
                    <span className="font-bold text-white">790,600 listeners</span>
                  </div>
                </div>
              </div>

              <button 
                onClick={() => setShowAboutModal(false)}
                className="w-full py-3 rounded-full bg-white text-black font-black text-xs uppercase tracking-wider hover:bg-zinc-200"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* ACTION SHEET BOTTOM DRAWER */}
      {/* ======================================================== */}
      {showActionSheet && (
        <div 
          onClick={() => setShowActionSheet(false)}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end justify-center p-0 animate-in fade-in duration-200"
        >
          <div 
            onClick={e => e.stopPropagation()}
            className="w-full max-w-[430px] bg-[#242424] rounded-t-3xl p-6 space-y-4 shadow-2xl border-t border-white/10"
          >
            <div className="flex items-center gap-3.5 pb-2 border-b border-white/10">
              <img src={artist.profilePic || heroImage} alt="" className="w-12 h-12 rounded-md object-cover" />
              <div>
                <h3 className="font-bold text-sm text-white">{artist.name}</h3>
                <p className="text-xs text-[#b3b3b3]">Verified Artist • Spotify</p>
              </div>
            </div>

            <div className="space-y-1 text-sm font-semibold text-white">
              <button 
                onClick={() => {
                  toggleFollow();
                  setShowActionSheet(false);
                }}
                className="w-full py-3 flex items-center gap-3 hover:bg-white/5 px-3 rounded-xl transition-colors"
              >
                <Check size={18} className="text-[#1ed760]" />
                <span>{isFollowing ? 'Unfollow' : 'Follow'}</span>
              </button>

              <button 
                onClick={() => {
                  triggerToast("Added to your Liked Songs");
                  setShowActionSheet(false);
                }}
                className="w-full py-3 flex items-center gap-3 hover:bg-white/5 px-3 rounded-xl transition-colors"
              >
                <Heart size={18} />
                <span>Save to your Liked Songs</span>
              </button>

              <button 
                onClick={() => {
                  triggerToast("Spotify Artist Radio created");
                  setShowActionSheet(false);
                }}
                className="w-full py-3 flex items-center gap-3 hover:bg-white/5 px-3 rounded-xl transition-colors"
              >
                <Shuffle size={18} />
                <span>Go to Artist Radio</span>
              </button>

              <button 
                onClick={() => {
                  setPickCommentDraft(activeArtistPick?.comment || 'Stream the latest drop now!');
                  setShowActionSheet(false);
                  setShowEditPickModal(true);
                }}
                className="w-full py-3 flex items-center gap-3 hover:bg-white/5 px-3 rounded-xl transition-colors"
              >
                <Edit3 size={18} />
                <span>{activeArtistPick ? 'Edit Artist Pick' : 'Set Artist Pick (Optional)'}</span>
              </button>

              <button 
                onClick={() => {
                  triggerToast("Spotify link copied to clipboard!");
                  setShowActionSheet(false);
                }}
                className="w-full py-3 flex items-center gap-3 hover:bg-white/5 px-3 rounded-xl transition-colors"
              >
                <Share2 size={18} />
                <span>Share</span>
              </button>

              {currentSong && (
                <button 
                  onClick={() => {
                    handleDismissPlayer();
                    setShowActionSheet(false);
                  }}
                  className="w-full py-3 flex items-center gap-3 hover:bg-white/5 px-3 rounded-xl transition-colors text-red-400"
                >
                  <X size={18} />
                  <span>Close Player Bar</span>
                </button>
              )}
            </div>

            <button 
              onClick={() => setShowActionSheet(false)}
              className="w-full py-3 bg-[#181818] rounded-2xl font-bold text-sm text-[#b3b3b3] hover:text-white"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* EDIT ARTIST PICK MODAL */}
      {/* ======================================================== */}
      {showEditPickModal && (
        <div
          onClick={() => setShowEditPickModal(false)}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in duration-200"
        >
          <div
            onClick={e => e.stopPropagation()}
            className="w-full max-w-[430px] max-h-[82vh] bg-[#242424] rounded-t-3xl sm:rounded-3xl p-5 flex flex-col gap-4 border border-white/10 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-black text-white">Customize Artist Pick</h3>
              <button
                type="button"
                onClick={() => setShowEditPickModal(false)}
                className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-white"
              >
                <X size={16} />
              </button>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-[#b3b3b3]">Comment bubble</label>
              <input
                type="text"
                maxLength={60}
                value={pickCommentDraft}
                onChange={e => setPickCommentDraft(e.target.value)}
                placeholder="Write a short note for fans..."
                className="w-full h-11 px-3 rounded-xl bg-[#181818] border border-white/10 text-sm text-white placeholder:text-zinc-500 outline-none focus:border-[#1ed760]"
              />
            </div>

            <div className="flex-1 overflow-y-auto custom-scroll space-y-2 pr-1">
              <p className="text-xs font-bold text-[#b3b3b3]">Choose pinned item</p>

              {[
                ...projectGroups.slice(0, 6).map(p => ({
                  targetType: (p.songs.length > 1 ? 'album' : 'song') as 'album' | 'song',
                  targetId: p.id,
                  title: p.title,
                  subtitle: `${p.type} · ${p.releaseDate?.year || 2026}`,
                  coverArt: p.coverArt || artist.profilePic || null,
                })),
                {
                  targetType: 'playlist' as const,
                  targetId: 'this-is-artist',
                  title: `This Is ${artist.name}`,
                  subtitle: 'Spotify Playlist',
                  coverArt: artist.profilePic || artist.headerPic || null,
                },
                ...(tourEvents.slice(0, 2).map(ev => ({
                  targetType: 'tour' as const,
                  targetId: ev.id,
                  title: `${ev.city} — ${ev.month} ${ev.day}`,
                  subtitle: `Live Event · ${ev.venue}`,
                  coverArt: artist.headerPic || artist.profilePic || null,
                }))),
              ].map(option => (
                <button
                  key={`${option.targetType}-${option.targetId}`}
                  type="button"
                  onClick={() => {
                    if (onUpdateArtist) {
                      onUpdateArtist({
                        ...artist,
                        spotifyArtistPick: {
                          ...option,
                          comment: pickCommentDraft.trim() || `Stream ${option.title}!`,
                        },
                      });
                    }
                    setShowEditPickModal(false);
                    triggerToast(`Pinned "${option.title}" as Artist Pick`);
                  }}
                  className="w-full p-2.5 rounded-xl bg-[#181818] hover:bg-[#2e2e2e] flex items-center gap-3 text-left transition-colors"
                >
                  <div className="w-11 h-11 rounded bg-zinc-800 overflow-hidden shrink-0">
                    {option.coverArt && (
                      <img src={option.coverArt} alt="" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-white truncate">{option.title}</p>
                    <p className="text-xs text-[#b3b3b3] truncate">{option.subtitle}</p>
                  </div>
                </button>
              ))}
            </div>

            {activeArtistPick && (
              <button
                type="button"
                onClick={() => {
                  if (onUpdateArtist) {
                    const { spotifyArtistPick: _removed, ...restArtist } = artist;
                    onUpdateArtist(restArtist);
                  }
                  setShowEditPickModal(false);
                  triggerToast('Removed Artist Pick');
                }}
                className="w-full py-2.5 rounded-xl bg-red-500/15 hover:bg-red-500/25 border border-red-500/30 text-xs font-bold text-red-400 transition-colors"
              >
                Remove Artist Pick
              </button>
            )}
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* COUNTDOWN PAGE / PRE-SAVE MODAL */}
      {/* ======================================================== */}
      {countdownModalProject && (
        <div
          onClick={() => setCountdownModalProject(null)}
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in duration-200"
        >
          <div
            onClick={e => e.stopPropagation()}
            className="w-full max-w-[430px] max-h-[86vh] bg-gradient-to-b from-[#2b2240] via-[#16161a] to-[#121212] rounded-t-3xl sm:rounded-3xl p-5 flex flex-col gap-4 border border-white/10 shadow-2xl overflow-y-auto custom-scroll"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#1ed760]">Countdown Page</span>
              <button
                type="button"
                onClick={() => setCountdownModalProject(null)}
                className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-white"
              >
                <X size={16} />
              </button>
            </div>

            <div className="flex flex-col items-center text-center gap-3">
              <div className="w-44 h-44 rounded-xl overflow-hidden shadow-2xl bg-zinc-800">
                {countdownModalProject.coverArt && (
                  <img src={countdownModalProject.coverArt} alt="" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                )}
              </div>
              <div>
                <h3 className="text-xl font-black text-white">{countdownModalProject.title}</h3>
                <p className="text-xs text-[#b3b3b3] mt-0.5">
                  {artist.name} · Releases in {getDaysUntilRelease(countdownModalProject.releaseDate)} days
                </p>
              </div>
              <button
                type="button"
                onClick={() => togglePreSave(countdownModalProject)}
                className={`px-6 py-2.5 rounded-full text-xs font-extrabold flex items-center gap-1.5 transition-all ${
                  isPreSaved(countdownModalProject.title)
                    ? 'bg-[#242424] text-[#1ed760] border border-[#1ed760]/50'
                    : 'bg-[#1ed760] text-black hover:bg-[#1fdf64]'
                }`}
              >
                {isPreSaved(countdownModalProject.title) ? <Check size={14} /> : <Plus size={14} />}
                <span>{isPreSaved(countdownModalProject.title) ? 'Pre-saved to Library' : 'Pre-save'}</span>
              </button>
            </div>

            <div className="space-y-2 pt-2 border-t border-white/10">
              <p className="text-xs font-bold text-[#b3b3b3]">Tracklist Preview</p>
              {countdownModalProject.songs.map((track, idx) => {
                const isReleased = track.status === 'Released';
                return (
                  <div
                    key={track.id}
                    onClick={() => isReleased && handleTogglePlaySong(track)}
                    className={`py-2 px-2 rounded-lg flex items-center justify-between ${
                      isReleased ? 'hover:bg-white/5 cursor-pointer' : 'opacity-55'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <span className="text-xs font-bold text-[#b3b3b3] w-4 tabular-nums">{idx + 1}</span>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-bold text-white truncate">{track.title}</p>
                        <p className="text-[11px] text-[#b3b3b3]">
                          {isReleased ? 'Available now' : 'Unlocks on release day'}
                        </p>
                      </div>
                    </div>
                    {isReleased ? (
                      <Play size={15} className="text-[#1ed760] shrink-0" />
                    ) : (
                      <Lock size={14} className="text-[#b3b3b3] shrink-0" />
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* SPOTIFY PLAYLIST PREVIEW MODAL (Featuring / Discovered On) */}
      {/* ======================================================== */}
      {activePlaylistModal && (
        <div
          onClick={() => setActivePlaylistModal(null)}
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in duration-200"
        >
          <div
            onClick={e => e.stopPropagation()}
            className="w-full max-w-[430px] max-h-[84vh] bg-[#181818] rounded-t-3xl sm:rounded-3xl p-5 flex flex-col gap-4 border border-white/10 shadow-2xl overflow-y-auto custom-scroll"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#1ed760]">Spotify Playlist</span>
              <button
                type="button"
                onClick={() => setActivePlaylistModal(null)}
                className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-white"
              >
                <X size={16} />
              </button>
            </div>

            <div className="flex items-center gap-3.5">
              <div className={`w-20 h-20 rounded-lg overflow-hidden bg-gradient-to-br ${activePlaylistModal.accentGradient} shrink-0 shadow-lg`}>
                {activePlaylistModal.coverArt && (
                  <img src={activePlaylistModal.coverArt} alt="" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="text-lg font-black text-white truncate">{activePlaylistModal.title}</h3>
                <p className="text-xs text-[#b3b3b3] line-clamp-2 mt-0.5">{activePlaylistModal.subtitle}</p>
              </div>
            </div>

            <div className="space-y-1.5 divide-y divide-white/5">
              {activePlaylistModal.songs.length === 0 ? (
                <p className="text-xs text-[#b3b3b3] py-4">Release songs to see playlist placements.</p>
              ) : (
                activePlaylistModal.songs.map((song, idx) => (
                  <div
                    key={`pl-song-${song.id}-${idx}`}
                    onClick={() => handleTogglePlaySong(song)}
                    className="pt-2 flex items-center justify-between gap-3 cursor-pointer hover:bg-white/5 p-1.5 rounded-lg"
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <span className="text-xs font-bold text-[#b3b3b3] w-4 tabular-nums">{idx + 1}</span>
                      <img src={song.coverArt || artist.profilePic || ''} alt="" referrerPolicy="no-referrer" className="w-10 h-10 rounded object-cover shrink-0" />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-bold text-white truncate">{song.title}</p>
                        <p className="text-[11px] text-[#b3b3b3] truncate">{song.artistName || artist.name}</p>
                      </div>
                    </div>
                    <Play size={16} className="text-[#1ed760] shrink-0" />
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default SpotifyApp;
