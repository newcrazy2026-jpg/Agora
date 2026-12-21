import React, { useMemo, useState, useRef, useEffect } from 'react';
import { 
  ChevronLeft, 
  ChevronRight, 
  Search, 
  Share2, 
  MoreVertical, 
  Play, 
  Pause, 
  Plus, 
  Check, 
  Radio, 
  Home, 
  Compass, 
  Library, 
  Music, 
  SkipForward, 
  Download, 
  ArrowDownToLine, 
  CheckCircle2, 
  Shuffle, 
  X,
  Volume2,
  VolumeX,
  ListMusic,
  ExternalLink,
  ThumbsUp,
  ThumbsDown,
  MapPin,
  Ticket,
  Film
} from 'lucide-react';
import { ArtistProfile, ReleaseType, Song, YouTubeVideo } from '../types';
import { Icons, MONTHS, REAL_ARTISTS, getSongCoverArt, POP_BASE_AVATAR } from '../constants';
import { VevoLogo, AutoFitYouTubeTitle, YT_TITLE_STEPS_14 } from './YouTubeApp';
import { isSameArtistName } from '../src/utils/aiChartEngine';

interface YouTubeMusicAppProps {
  artist: ArtistProfile;
  onBack: () => void;
  onUpdateArtist?: (updated: ArtistProfile) => void;
}

interface ProjectGroup {
  id: string;
  title: string;
  songs: Song[];
  coverArt: string;
  releaseDate?: { day: number; month: number; year: number };
  releaseType: ReleaseType;
  isSingle: boolean;
}

export const YouTubeMusicApp: React.FC<YouTubeMusicAppProps> = ({ artist, onBack, onUpdateArtist }) => {
  // Navigation & View state
  const [viewingProject, setViewingProject] = useState<ProjectGroup | null>(null);
  const [bottomTab, setBottomTab] = useState<'home' | 'samples' | 'explore' | 'library'>('home');
  const [searchOpen, setSearchOpen] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Player state
  const [playingSong, setPlayingSong] = useState<Song | null>(null);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [audioProgress, setAudioProgress] = useState<number>(0);
  const [isShuffle, setIsShuffle] = useState<boolean>(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Subscription state
  const [isSubscribed, setIsSubscribed] = useState<boolean>(true);
  const [subscribersCount, setSubscribersCount] = useState<number>(() => {
    return artist.stats.youtubeSubscribers || 3060000;
  });

  // Action Sheet / Menu & Interactive States
  const [showAllTopSongs, setShowAllTopSongs] = useState<boolean>(false);
  const [likedSongIds, setLikedSongIds] = useState<Set<string>>(() => new Set());
  const [dislikedSongIds, setDislikedSongIds] = useState<Set<string>>(() => new Set());
  const [downloadedSongIds, setDownloadedSongIds] = useState<Set<string>>(() => new Set());
  const [activeVideoModal, setActiveVideoModal] = useState<{
    id: string;
    title: string;
    thumbnail: string | null;
    views: number;
    type: string;
    isVevo?: boolean;
    songId?: string;
  } | null>(null);
  const [activeShortModal, setActiveShortModal] = useState<{
    id: string;
    title: string;
    thumbnail: string | null;
    views: number;
    category: string;
  } | null>(null);
  const [selectedConcertShow, setSelectedConcertShow] = useState<{
    tourName: string;
    venueName: string;
    city: string;
    dateStr: string;
    capacity: number;
    status: string;
  } | null>(null);
  const [activePlaylistModal, setActivePlaylistModal] = useState<{
    name: string;
    subtitle: string;
    cover: string;
    songs: Song[];
  } | null>(null);
  const [selectedSimilarArtist, setSelectedSimilarArtist] = useState<(typeof REAL_ARTISTS)[number] | null>(null);
  const [actionMenuSong, setActionMenuSong] = useState<Song | null>(null);
  const [actionMenuProject, setActionMenuProject] = useState<ProjectGroup | null>(null);

  const toggleLikeSong = (song: Song) => {
    setLikedSongIds(prev => {
      const next = new Set(prev);
      if (next.has(song.id)) {
        next.delete(song.id);
      } else {
        next.add(song.id);
        setDislikedSongIds(d => {
          const nd = new Set(d);
          nd.delete(song.id);
          return nd;
        });
        showToast(`Added "${song.title}" to Liked Music`);
      }
      return next;
    });
  };

  const toggleDislikeSong = (song: Song) => {
    setDislikedSongIds(prev => {
      const next = new Set(prev);
      if (next.has(song.id)) {
        next.delete(song.id);
      } else {
        next.add(song.id);
        setLikedSongIds(l => {
          const nl = new Set(l);
          nl.delete(song.id);
          return nl;
        });
        showToast(`Disliked "${song.title}"`);
      }
      return next;
    });
  };

  const toggleDownloadSong = (song: Song) => {
    setDownloadedSongIds(prev => {
      const next = new Set(prev);
      if (next.has(song.id)) {
        next.delete(song.id);
        showToast(`Removed "${song.title}" from downloads`);
      } else {
        next.add(song.id);
        showToast(`Downloaded "${song.title}" for offline playback`);
      }
      return next;
    });
  };

  // Toast notification
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 2500);
  };

  const formatNumber = (num: number) => {
    if (num === undefined || num === null) return '0';
    if (num >= 1000000000) return (num / 1000000000).toFixed(1).replace(/\.0$/, '') + 'B';
    if (num >= 1000000) return (num / 1000000).toFixed(1).replace(/\.0$/, '') + 'M';
    if (num >= 1000) return (num / 1000).toFixed(1).replace(/\.0$/, '') + 'K';
    return num.toLocaleString();
  };

  const formatDuration = (seconds?: number | string) => {
    if (typeof seconds === 'string' && seconds.includes(':')) return seconds;
    const total = typeof seconds === 'number' && seconds > 0 ? seconds : 209;
    const mins = Math.floor(total / 60);
    const secs = Math.floor(total % 60);
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  const formatTotalRuntime = (songs: Song[]) => {
    const count = songs.length;
    const totalSeconds = songs.reduce((acc, s) => {
      if (typeof s.duration === 'number' && s.duration > 0) return acc + s.duration;
      return acc + 209;
    }, 0);
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${count} ${count === 1 ? 'song' : 'songs'} • ${mins} ${mins === 1 ? 'minute' : 'minutes'}${secs > 0 ? `, ${secs} seconds` : ''}`;
  };

  // Released songs
  const releasedSongs = useMemo(() => {
    return (artist.songs || []).filter(s => s.status === 'Released');
  }, [artist.songs]);

  // Top Songs sorted by YouTube Music streams or total streams (slice up to 12 for Show All)
  const topSongsAll = useMemo(() => {
    return [...releasedSongs]
      .sort((a, b) => {
        const streamA = (a.youtubeMusicStreams || 0) + (a.streams ? a.streams * 0.4 : 0);
        const streamB = (b.youtubeMusicStreams || 0) + (b.streams ? b.streams * 0.4 : 0);
        return streamB - streamA;
      })
      .slice(0, 12);
  }, [releasedSongs]);

  const topSongs = useMemo(() => {
    return showAllTopSongs ? topSongsAll : topSongsAll.slice(0, 5);
  }, [topSongsAll, showAllTopSongs]);

  // Projects grouped by projectTitle or single title
  const { albums, singlesAndEPs } = useMemo(() => {
    const albumGroups: Record<string, Song[]> = {};
    const singleGroups: Record<string, Song[]> = {};

    releasedSongs.forEach(s => {
      const isAlbumTrack = (s.releaseType === ReleaseType.ALBUM || s.releaseType === ReleaseType.DELUXE || s.releaseType === ReleaseType.EP) && s.projectTitle;
      if (isAlbumTrack && s.projectTitle) {
        if (!albumGroups[s.projectTitle]) albumGroups[s.projectTitle] = [];
        albumGroups[s.projectTitle].push(s);
      } else {
        const key = s.projectTitle || s.title;
        if (!singleGroups[key]) singleGroups[key] = [];
        singleGroups[key].push(s);
      }
    });

    const albumList: ProjectGroup[] = Object.entries(albumGroups).map(([title, songs]) => ({
      id: songs[0].id,
      title,
      songs: songs.sort((a, b) => (a.trackNumber || 0) - (b.trackNumber || 0)),
      coverArt: songs[0].coverArt || songs[0].originalCoverArt || getSongCoverArt(songs[0].title, undefined, artist.name),
      releaseDate: songs[0].releaseDate,
      releaseType: songs[0].releaseType || ReleaseType.ALBUM,
      isSingle: false
    })).sort((a, b) => {
      const dateA = a.releaseDate ? a.releaseDate.year * 10000 + a.releaseDate.month * 100 + a.releaseDate.day : 0;
      const dateB = b.releaseDate ? b.releaseDate.year * 10000 + b.releaseDate.month * 100 + b.releaseDate.day : 0;
      return dateB - dateA;
    });

    const singleList: ProjectGroup[] = Object.entries(singleGroups).map(([title, songs]) => ({
      id: songs[0].id,
      title,
      songs: songs.sort((a, b) => (a.trackNumber || 0) - (b.trackNumber || 0)),
      coverArt: songs[0].coverArt || songs[0].originalCoverArt || getSongCoverArt(songs[0].title, undefined, artist.name),
      releaseDate: songs[0].postReleaseSingleDate || songs[0].releaseDate,
      releaseType: songs[0].releaseType || ReleaseType.SINGLE,
      isSingle: true
    })).sort((a, b) => {
      const dateA = a.releaseDate ? a.releaseDate.year * 10000 + a.releaseDate.month * 100 + a.releaseDate.day : 0;
      const dateB = b.releaseDate ? b.releaseDate.year * 10000 + b.releaseDate.month * 100 + b.releaseDate.day : 0;
      return dateB - dateA;
    });

    releasedSongs.forEach(s => {
      if ((s.wasSingle || s.releaseType === ReleaseType.ALBUM_SINGLE) && s.projectTitle) {
        if (!singleList.some(p => p.title.toLowerCase() === s.title.toLowerCase())) {
          singleList.push({
            id: s.id,
            title: s.title,
            songs: [s],
            coverArt: s.coverArt || s.originalCoverArt || getSongCoverArt(s.title, undefined, artist.name),
            releaseDate: s.postReleaseSingleDate || s.releaseDate,
            releaseType: ReleaseType.SINGLE,
            isSingle: true
          });
        }
      }
    });

    return { albums: albumList, singlesAndEPs: singleList };
  }, [releasedSongs, artist.name]);

  // Split Videos (MV / Lyric / Visualizer) vs Live Performances
  const { musicVideos, livePerformances } = useMemo(() => {
    const channelVideos = artist.youtubeVideos || [];
    const live = channelVideos.filter(v =>
      v.type === 'Live Performance' ||
      v.type === 'Performance Video' ||
      v.title.toLowerCase().includes('live')
    );
    const official = channelVideos.filter(v =>
      v.type !== 'Live Performance' &&
      v.type !== 'Performance Video' &&
      !v.title.toLowerCase().includes('live')
    );

    const officialVideos = official.length > 0
      ? official
      : releasedSongs.slice(0, 4).map((s, idx) => ({
          id: `mv-${s.id}-${idx}`,
          title: `${s.title} (Official Music Video)`,
          thumbnail: s.coverArt || s.originalCoverArt || artist.profilePic || artist.headerPic,
          views: (s.youtubeMusicStreams || 15000) * 3,
          uploadDate: s.releaseDate || { day: 1, month: 1, year: artist.currentYear },
          songId: s.id,
          type: 'Official Music Video' as const,
          isVevo: true
        }));

    const liveList = live.length > 0
      ? live
      : (artist.tours && artist.tours.length > 0 && releasedSongs.length > 0)
        ? releasedSongs.slice(0, 3).map((s, idx) => ({
            id: `live-${s.id}-${idx}`,
            title: `${s.title} (Live from ${artist.tours[0].name})`,
            thumbnail: artist.headerPic || s.coverArt || artist.profilePic,
            views: Math.max(8500, Math.floor((s.youtubeMusicStreams || 12000) * 1.4)),
            uploadDate: s.releaseDate || { day: 1, month: 1, year: artist.currentYear },
            songId: s.id,
            type: 'Live Performance' as const,
            isVevo: false
          }))
        : releasedSongs.slice(0, 2).map((s, idx) => ({
            id: `live-ses-${s.id}-${idx}`,
            title: `${s.title} (VEVO Live Session)`,
            thumbnail: artist.headerPic || s.coverArt || artist.profilePic,
            views: Math.max(5200, Math.floor((s.youtubeMusicStreams || 10000) * 0.9)),
            uploadDate: s.releaseDate || { day: 1, month: 1, year: artist.currentYear },
            songId: s.id,
            type: 'Live Performance' as const,
            isVevo: true
          }));

    return { musicVideos: officialVideos, livePerformances: liveList };
  }, [artist.youtubeVideos, artist.tours, releasedSongs, artist.profilePic, artist.headerPic, artist.currentYear]);

  // Shorts / Promo Clips shelf
  const shortsClips = useMemo(() => {
    if (artist.youtubeShorts && artist.youtubeShorts.length > 0) {
      return artist.youtubeShorts.slice(0, 8).map(sh => ({
        id: sh.id,
        title: sh.title,
        thumbnail: sh.thumbnail || artist.profilePic || POP_BASE_AVATAR,
        views: sh.views,
        category: sh.category
      }));
    }
    if (artist.tiktokVideos && artist.tiktokVideos.length > 0) {
      return artist.tiktokVideos.slice(0, 8).map(tt => ({
        id: tt.id,
        title: tt.caption || 'Promo Clip',
        thumbnail: tt.thumbnail || artist.profilePic || POP_BASE_AVATAR,
        views: tt.views,
        category: 'Clip'
      }));
    }
    return topSongsAll.slice(0, 4).map((s, idx) => ({
      id: `clip-${s.id}-${idx}`,
      title: `${s.title} — Official Visualizer Clip`,
      thumbnail: s.coverArt || s.originalCoverArt || artist.profilePic || POP_BASE_AVATAR,
      views: Math.max(42000, Math.floor((s.youtubeMusicStreams || 30000) * 1.8)),
      category: 'Shorts'
    }));
  }, [artist.youtubeShorts, artist.tiktokVideos, artist.profilePic, topSongsAll]);

  // Upcoming / Active Concerts from artist.tours
  const upcomingConcerts = useMemo(() => {
    const showsList: Array<{
      id: string;
      tourName: string;
      venueName: string;
      city: string;
      dateStr: string;
      capacity: number;
      status: string;
    }> = [];
    (artist.tours || []).forEach(tour => {
      if (tour.status === 'Completed') return;
      (tour.shows || []).forEach(show => {
        if (show.status !== 'Cancelled') {
          const monthAbbr = MONTHS[show.date?.month]?.slice(0, 3) || 'Jun';
          showsList.push({
            id: show.id,
            tourName: tour.name,
            venueName: show.venueName,
            city: show.city,
            dateStr: `${monthAbbr} ${show.date?.day || 1}, ${show.date?.year || artist.currentYear}`,
            capacity: show.capacity || 18000,
            status: show.status
          });
        }
      });
    });
    return showsList.slice(0, 8);
  }, [artist.tours, artist.currentYear]);

  // Featured On Playlists
  const featuredPlaylists = useMemo(() => {
    const defaultPlaylists = [
      {
        name: 'RELEASED',
        subtitle: 'YouTube Music • New Music This Week',
        gradient: 'from-rose-600 via-red-600 to-zinc-900',
        cover: artist.profilePic || POP_BASE_AVATAR,
        songs: topSongsAll.slice(0, 6)
      },
      {
        name: `${artist.mainGenre} Hotlist`,
        subtitle: `YouTube Music • Trending in ${artist.mainGenre}`,
        gradient: 'from-amber-500 via-orange-600 to-zinc-900',
        cover: artist.headerPic || artist.profilePic || POP_BASE_AVATAR,
        songs: topSongsAll.slice(0, 6)
      },
      {
        name: 'Hit List',
        subtitle: 'YouTube Music • Biggest Songs Worldwide',
        gradient: 'from-indigo-600 via-purple-600 to-zinc-900',
        cover: topSongsAll[0]?.coverArt || artist.profilePic || POP_BASE_AVATAR,
        songs: topSongsAll.slice(0, 6)
      }
    ];
    if (artist.playlistPlacements && artist.playlistPlacements.length > 0) {
      const custom = artist.playlistPlacements.slice(0, 3).map(pl => ({
        name: pl.playlistName,
        subtitle: `Playlist • #${pl.position} Peak`,
        gradient: 'from-emerald-600 via-teal-600 to-zinc-900',
        cover: pl.playlistCover || artist.profilePic || POP_BASE_AVATAR,
        songs: topSongsAll.slice(0, 6)
      }));
      return [...custom, ...defaultPlaylists.slice(0, 2)];
    }
    return defaultPlaylists;
  }, [artist.playlistPlacements, artist.mainGenre, artist.profilePic, artist.headerPic, topSongsAll]);

  // Fans Might Also Like circular artists
  const fansMightLikeArtists = useMemo(() => {
    return REAL_ARTISTS
      .filter(a => !isSameArtistName(a.name, artist.name))
      .slice(0, 8);
  }, [artist.name]);

  // Audio Playback simulation or real audio
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const handleTimeUpdate = () => {
      if (audio.duration) {
        setAudioProgress((audio.currentTime / audio.duration) * 100);
      }
    };
    const handleEnded = () => {
      setIsPlaying(false);
      setAudioProgress(0);
    };

    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('ended', handleEnded);

    return () => {
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('ended', handleEnded);
    };
  }, []);

  const handleTogglePlaySong = (song: Song) => {
    if (playingSong?.id === song.id) {
      if (isPlaying) {
        audioRef.current?.pause();
        setIsPlaying(false);
      } else {
        if (song.audioUrl || song.previewUrl) {
          audioRef.current?.play().catch(() => {});
        }
        setIsPlaying(true);
      }
    } else {
      setPlayingSong(song);
      setIsPlaying(true);
      setAudioProgress(0);
      const audioSource = song.audioUrl || song.previewUrl;
      if (audioRef.current && audioSource) {
        audioRef.current.src = audioSource;
        audioRef.current.play().catch(() => {});
      }
      showToast(`Playing "${song.title}"`);
    }
  };

  const handlePlayProject = (project: ProjectGroup) => {
    if (project.songs.length > 0) {
      const selected = isShuffle 
        ? project.songs[Math.floor(Math.random() * project.songs.length)] 
        : project.songs[0];
      handleTogglePlaySong(selected);
    }
  };

  const handleToggleSubscribe = () => {
    if (isSubscribed) {
      setIsSubscribed(false);
      setSubscribersCount(prev => Math.max(0, prev - 1));
      showToast("Subscription removed");
      if (onUpdateArtist) {
        onUpdateArtist({
          ...artist,
          stats: {
            ...artist.stats,
            youtubeSubscribers: Math.max(0, (artist.stats.youtubeSubscribers || 3060000) - 1)
          }
        });
      }
    } else {
      setIsSubscribed(true);
      setSubscribersCount(prev => prev + 1);
      showToast("Subscribed to " + artist.name);
      if (onUpdateArtist) {
        onUpdateArtist({
          ...artist,
          stats: {
            ...artist.stats,
            youtubeSubscribers: (artist.stats.youtubeSubscribers || 3060000) + 1
          }
        });
      }
    }
  };

  const handleShare = (title: string) => {
    showToast(`Link for "${title}" copied to clipboard!`);
  };

  // Filtered items for search
  const filteredSearchSongs = useMemo(() => {
    if (!searchQuery.trim()) return [];
    return releasedSongs.filter(s => s.title.toLowerCase().includes(searchQuery.toLowerCase()));
  }, [releasedSongs, searchQuery]);

  return (
    <div className="h-full w-full bg-[#000000] text-white flex flex-col font-sans overflow-hidden select-none animate-in fade-in duration-300">
      {/* Hidden Audio Player Element */}
      <audio ref={audioRef} />

      {/* In-app Toast Banner */}
      {toastMessage && (
        <div className="fixed top-5 left-1/2 -translate-x-1/2 z-[100] px-5 py-2.5 bg-[#212121] text-white text-xs font-semibold rounded-full shadow-[0_10px_30px_rgba(0,0,0,0.8)] border border-white/10 flex items-center gap-2 animate-in fade-in slide-in-from-top-2">
          <CheckCircle2 size={16} className="text-red-500 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Main Mobile Screen Frame (Matching Mobile App Dimensions) */}
      <div className="flex-1 w-full max-w-[430px] mx-auto bg-[#030303] flex flex-col relative overflow-hidden shadow-2xl border-x border-zinc-900/60">
        
        {/* ========================================================================= */}
        {/* SUB-VIEW: SINGLE / ALBUM DETAIL VIEW (Matching Screenshot Image 1)        */}
        {/* ========================================================================= */}
        {viewingProject ? (
          <div className="flex-1 overflow-y-auto relative custom-scroll pb-32">
            {/* Ambient Blurred Background (Matches Artwork) */}
            <div 
              className="absolute inset-0 h-[520px] bg-cover bg-center opacity-30 blur-[80px] scale-125 pointer-events-none"
              style={{ backgroundImage: `url(${viewingProject.coverArt || POP_BASE_AVATAR})` }}
            />
            <div className="absolute inset-0 h-[520px] bg-gradient-to-b from-black/20 via-[#030303]/80 to-[#030303] pointer-events-none" />

            {/* Top Navigation Bar */}
            <div className="sticky top-0 z-30 flex items-center justify-between px-4 py-3 backdrop-blur-md bg-[#030303]/40">
              <button 
                onClick={() => setViewingProject(null)}
                className="w-10 h-10 -ml-2 rounded-full flex items-center justify-center text-white active:scale-90 transition-transform"
              >
                <ChevronLeft size={28} />
              </button>

              {/* Center Artist Chip + Release Type & Year */}
              <div 
                onClick={() => setViewingProject(null)} 
                className="flex flex-col items-center justify-center cursor-pointer group"
              >
                <div className="flex items-center gap-1.5">
                  <div className="w-4 h-4 rounded-full overflow-hidden bg-zinc-800 shrink-0">
                    <img 
                      src={artist.profilePic || POP_BASE_AVATAR} 
                      alt={artist.name} 
                      className="w-full h-full object-cover" 
                    />
                  </div>
                  <span className="text-xs font-bold text-white group-hover:text-zinc-200 transition-colors">
                    {artist.name}
                  </span>
                </div>
                <span className="text-[11px] text-zinc-400 font-medium">
                  {viewingProject.isSingle ? 'Single' : 'Album'} • {viewingProject.releaseDate?.year || 2025}
                </span>
              </div>

              {/* Right Search Button */}
              <button 
                onClick={() => setSearchOpen(true)}
                className="w-10 h-10 -mr-2 rounded-full flex items-center justify-center text-white active:scale-90 transition-transform"
              >
                <Search size={22} />
              </button>
            </div>

            {/* Artwork Container */}
            <div className="px-6 pt-3 pb-6 flex flex-col items-center text-center relative z-10 space-y-5">
              <div className="w-64 h-64 sm:w-72 sm:h-72 rounded-2xl overflow-hidden shadow-[0_20px_50px_rgba(0,0,0,0.9)] bg-zinc-900 shrink-0 border border-white/5">
                <img 
                  src={viewingProject.coverArt || POP_BASE_AVATAR} 
                  alt={viewingProject.title} 
                  className="w-full h-full object-cover" 
                />
              </div>

              {/* Bold Big Centered Title */}
              <h1 className="text-3xl font-black text-white tracking-tight">
                {viewingProject.title}
              </h1>

              {/* Action Buttons Row (5 Circular Buttons: Download, Add, Play, Share, More) */}
              <div className="flex items-center justify-center gap-3.5 w-full pt-1">
                {/* 1. Download */}
                <button 
                  onClick={() => showToast("Downloaded for offline listening")}
                  className="w-11 h-11 rounded-full bg-white/10 hover:bg-white/15 active:scale-90 flex items-center justify-center text-white transition-all shadow-md"
                  title="Download"
                >
                  <ArrowDownToLine size={18} />
                </button>

                {/* 2. Add to Library / Playlist [+] */}
                <button 
                  onClick={() => showToast("Added to library")}
                  className="w-11 h-11 rounded-full bg-white/10 hover:bg-white/15 active:scale-90 flex items-center justify-center text-white transition-all shadow-md"
                  title="Save to Library"
                >
                  <Plus size={20} />
                </button>

                {/* 3. Big White Play Button */}
                <button 
                  onClick={() => handlePlayProject(viewingProject)}
                  className="w-16 h-16 rounded-full bg-white text-black flex items-center justify-center shadow-2xl hover:bg-zinc-200 active:scale-95 transition-all mx-1"
                  title="Play"
                >
                  {isPlaying && viewingProject.songs.some(s => s.id === playingSong?.id) ? (
                    <Pause size={26} fill="black" />
                  ) : (
                    <Play size={26} fill="black" className="ml-1" />
                  )}
                </button>

                {/* 4. Share */}
                <button 
                  onClick={() => handleShare(viewingProject.title)}
                  className="w-11 h-11 rounded-full bg-white/10 hover:bg-white/15 active:scale-90 flex items-center justify-center text-white transition-all shadow-md"
                  title="Share"
                >
                  <Share2 size={18} />
                </button>

                {/* 5. More Options (3 Dots) */}
                <button 
                  onClick={() => setActionMenuProject(viewingProject)}
                  className="w-11 h-11 rounded-full bg-white/10 hover:bg-white/15 active:scale-90 flex items-center justify-center text-white transition-all shadow-md"
                  title="More"
                >
                  <MoreVertical size={20} />
                </button>
              </div>
            </div>

            {/* Tracklist Rows */}
            <div className="px-4 space-y-1 relative z-10 pt-2">
              {viewingProject.songs.map((song, idx) => {
                const trackNum = song.trackNumber || (idx + 1);
                const isCurrentlyPlaying = playingSong?.id === song.id && isPlaying;
                const playsCount = (song.youtubeMusicStreams || 0) + (song.streams ? Math.floor(song.streams * 0.4) : 12000000);

                return (
                  <div 
                    key={song.id}
                    onClick={() => handleTogglePlaySong(song)}
                    className="py-3 px-3 flex items-center justify-between rounded-xl active:bg-white/10 hover:bg-white/5 transition-colors cursor-pointer group"
                  >
                    {/* Track Number & Info */}
                    <div className="flex items-center gap-3.5 min-w-0 flex-1 pr-2">
                      <div className="w-5 flex items-center justify-center shrink-0">
                        {isCurrentlyPlaying ? (
                          <div className="w-2.5 h-2.5 rounded-full bg-red-600 animate-pulse" />
                        ) : (
                          <span className="text-sm font-bold text-white">
                            {trackNum}
                          </span>
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <h4 className={`text-sm font-bold truncate ${
                          isCurrentlyPlaying ? 'text-red-500' : 'text-white'
                        }`}>
                          {song.title}
                        </h4>
                        
                        <div className="flex items-center gap-1.5 text-xs text-zinc-400 font-normal truncate mt-0.5">
                          {song.isExplicit && (
                            <span className="text-[9px] font-black px-1 py-0.2 bg-zinc-700/80 text-zinc-300 rounded-sm shrink-0">
                              E
                            </span>
                          )}
                          <span className="truncate">{artist.name}</span>
                          <span>•</span>
                          <span>{formatDuration(song.duration)}</span>
                          <span>•</span>
                          <span>{formatNumber(playsCount)} plays</span>
                        </div>
                      </div>
                    </div>

                    {/* Right 3 Dots */}
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        setActionMenuSong(song);
                      }}
                      className="w-8 h-8 rounded-full flex items-center justify-center text-zinc-400 hover:text-white active:bg-white/10 shrink-0"
                    >
                      <MoreVertical size={18} />
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Bottom Total Runtime / Song Count */}
            <div className="text-center pt-8 pb-4 text-xs font-medium text-zinc-400">
              {formatTotalRuntime(viewingProject.songs)}
            </div>
          </div>
        ) : (
          /* ========================================================================= */
          /* ARTIST PROFILE VIEW (Matching Screenshot Images 2, 3, 4)                  */
          /* ========================================================================= */
          <div className="flex-1 overflow-y-auto relative custom-scroll pb-28">
            
            {/* Top Sticky Header Bar */}
            <div className="sticky top-0 z-40 flex items-center justify-between px-4 py-3 backdrop-blur-md bg-[#030303]/60 border-b border-white/5">
              <div className="flex items-center gap-3">
                <button 
                  onClick={onBack}
                  className="w-10 h-10 -ml-2 rounded-full flex items-center justify-center text-white active:scale-90 transition-transform"
                >
                  <ChevronLeft size={28} />
                </button>
                <h2 className="text-base font-bold text-white tracking-tight">
                  {artist.name}
                </h2>
              </div>

              <div className="flex items-center gap-1">
                <button 
                  onClick={() => handleShare(artist.name)}
                  className="w-10 h-10 rounded-full flex items-center justify-center text-white active:scale-90 transition-transform"
                >
                  <Share2 size={20} />
                </button>
                <button 
                  onClick={() => setSearchOpen(true)}
                  className="w-10 h-10 -mr-2 rounded-full flex items-center justify-center text-white active:scale-90 transition-transform"
                >
                  <Search size={22} />
                </button>
              </div>
            </div>

            {/* Hero Banner with Subscribe + Dual Shuffle/Radio Action Overlay */}
            <div className="relative w-full h-[375px] overflow-hidden">
              <img 
                src={artist.headerPic || artist.profilePic || POP_BASE_AVATAR} 
                alt={artist.name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover" 
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#030303] via-[#030303]/45 to-black/25" />

              {/* Bottom Hero Overlay */}
              <div className="absolute bottom-4 left-4 right-4 space-y-3.5 z-10">
                <div>
                  <h1 className="text-4xl sm:text-5xl font-black text-white tracking-tight leading-none drop-shadow-md truncate">
                    {artist.name}
                  </h1>
                  <p className="text-xs text-zinc-300 font-medium mt-2 tabular-nums">
                    {formatNumber(artist.stats.youtubeMusicMonthlyListeners || 14900000)} monthly audience • {formatNumber(subscribersCount)} subscribers
                  </p>
                </div>

                {/* Subscribe Toggle + Side-by-Side Shuffle & Radio Pill Buttons */}
                <div className="flex items-center gap-2 pt-0.5">
                  <button 
                    onClick={handleToggleSubscribe}
                    className={`px-4 py-2 rounded-full text-xs font-bold transition-all active:scale-95 flex items-center gap-1.5 shrink-0 ${
                      isSubscribed 
                        ? 'bg-white/15 text-white hover:bg-white/25 border border-white/15 backdrop-blur-md' 
                        : 'bg-white text-black hover:bg-zinc-200'
                    }`}
                  >
                    {isSubscribed ? `Subscribed ${formatNumber(subscribersCount)}` : `Subscribe ${formatNumber(subscribersCount)}`}
                  </button>

                  <button
                    onClick={() => {
                      if (topSongsAll.length === 0) return;
                      const nextShuffle = !isShuffle;
                      setIsShuffle(nextShuffle);
                      const pick = topSongsAll[Math.floor(Math.random() * topSongsAll.length)];
                      handleTogglePlaySong(pick);
                      showToast(`Shuffling ${artist.name}`);
                    }}
                    className="flex-1 py-2 px-3 rounded-full bg-white text-black hover:bg-zinc-200 active:scale-95 text-xs font-black flex items-center justify-center gap-1.5 shadow-lg transition-all"
                  >
                    <Shuffle size={14} />
                    <span>Shuffle</span>
                  </button>

                  <button 
                    onClick={() => {
                      if (topSongsAll.length > 0) handleTogglePlaySong(topSongsAll[0]);
                      showToast(`Playing ${artist.name} Radio`);
                    }}
                    className="flex-1 py-2 px-3 rounded-full bg-white/15 text-white hover:bg-white/25 border border-white/15 backdrop-blur-md active:scale-95 text-xs font-bold flex items-center justify-center gap-1.5 transition-all"
                  >
                    <Radio size={14} />
                    <span>Radio</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Content Sections Area */}
            <div className="px-4 py-6 space-y-8">
              
              {/* ========================================================= */}
              {/* SECTION: DENSE TOP SONGS ROWS                             */}
              {/* ========================================================= */}
              <section className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xl font-black text-white tracking-tight">
                    Top songs
                  </h3>
                  {topSongsAll.length > 5 && (
                    <button 
                      onClick={() => setShowAllTopSongs(!showAllTopSongs)}
                      className="px-3 py-1 rounded-full bg-white/10 hover:bg-white/15 active:scale-95 text-xs font-bold text-zinc-200 border border-white/10 transition-all"
                    >
                      {showAllTopSongs ? 'Show less' : 'Show all'}
                    </button>
                  )}
                </div>

                <div className="space-y-1">
                  {topSongs.map((song) => {
                    const isCurrentlyPlaying = playingSong?.id === song.id && isPlaying;
                    const playsCount = (song.youtubeMusicStreams || 0) + (song.streams ? Math.floor(song.streams * 0.4) : 12000000);
                    const albumTitle = song.projectTitle || `${song.title} - Single`;
                    const isLiked = likedSongIds.has(song.id);
                    const isDisliked = dislikedSongIds.has(song.id);
                    const isDownloaded = downloadedSongIds.has(song.id);

                    return (
                      <div 
                        key={song.id}
                        onClick={() => handleTogglePlaySong(song)}
                        className="py-2 flex items-center justify-between rounded-xl active:bg-white/10 hover:bg-white/5 transition-colors cursor-pointer group px-1"
                      >
                        <div className="flex items-center gap-3 min-w-0 flex-1 pr-2">
                          {/* Square Thumbnail */}
                          <div className="w-12 h-12 rounded-md overflow-hidden bg-zinc-800 shrink-0 relative shadow-sm">
                            <img 
                              src={song.coverArt || song.originalCoverArt || getSongCoverArt(song.title, undefined, artist.name)} 
                              alt={song.title}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover" 
                            />
                            {isCurrentlyPlaying && (
                              <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                                <div className="w-3 h-3 rounded-full bg-red-600 animate-pulse" />
                              </div>
                            )}
                          </div>

                          <div className="min-w-0 flex-1">
                            <h4 className={`text-sm font-bold truncate flex items-center gap-1.5 ${
                              isCurrentlyPlaying ? 'text-red-500' : 'text-white'
                            }`}>
                              <span className="truncate">{song.title}</span>
                              {song.isExplicit && (
                                <span className="text-[9px] font-black px-1 py-0.2 bg-zinc-700/90 text-zinc-200 rounded-sm shrink-0">
                                  E
                                </span>
                              )}
                            </h4>
                            <p className="text-[11px] text-zinc-400 font-normal truncate mt-0.5 tabular-nums">
                              {artist.name} • {formatNumber(playsCount)} plays • {albumTitle}
                            </p>
                          </div>
                        </div>

                        {/* Inline Thumbs Down, Thumbs Up, Download & 3-Dot Controls */}
                        <div className="flex items-center gap-0.5 shrink-0">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleDislikeSong(song);
                            }}
                            aria-label="Dislike"
                            className={`w-7 h-7 rounded-full flex items-center justify-center transition-colors ${
                              isDisliked ? 'text-white bg-white/15' : 'text-zinc-500 hover:text-zinc-200'
                            }`}
                          >
                            <ThumbsDown size={13} fill={isDisliked ? 'currentColor' : 'none'} />
                          </button>

                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleLikeSong(song);
                            }}
                            aria-label="Like"
                            className={`w-7 h-7 rounded-full flex items-center justify-center transition-colors ${
                              isLiked ? 'text-white bg-white/15' : 'text-zinc-500 hover:text-zinc-200'
                            }`}
                          >
                            <ThumbsUp size={13} fill={isLiked ? 'currentColor' : 'none'} />
                          </button>

                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleDownloadSong(song);
                            }}
                            aria-label="Download"
                            className={`w-7 h-7 rounded-full flex items-center justify-center transition-colors ${
                              isDownloaded ? 'text-emerald-400' : 'text-zinc-500 hover:text-zinc-200'
                            }`}
                          >
                            {isDownloaded ? <CheckCircle2 size={14} /> : <ArrowDownToLine size={14} />}
                          </button>

                          <button 
                            onClick={(e) => {
                              e.stopPropagation();
                              setActionMenuSong(song);
                            }}
                            className="w-7 h-7 rounded-full flex items-center justify-center text-zinc-400 hover:text-white active:bg-white/10"
                          >
                            <MoreVertical size={16} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* ========================================================= */}
              {/* SECTION: ALBUMS                                           */}
              {/* ========================================================= */}
              {albums.length > 0 && (
                <section className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xl font-black text-white tracking-tight">
                      Albums
                    </h3>
                  </div>

                  <div className="flex gap-4 overflow-x-auto no-scrollbar pb-2 -mx-4 px-4 scroll-smooth">
                    {albums.map((album) => {
                      const isExp = album.songs.some(s => s.isExplicit);
                      return (
                        <div 
                          key={album.id}
                          onClick={() => setViewingProject(album)}
                          className="w-36 shrink-0 cursor-pointer active:scale-95 transition-transform group"
                        >
                          <div className="w-36 h-36 rounded-xl overflow-hidden bg-zinc-800 shadow-lg border border-white/5 relative">
                            <img 
                              src={album.coverArt || POP_BASE_AVATAR} 
                              alt={album.title}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" 
                            />
                          </div>
                          <h4 className="text-sm font-bold text-white truncate mt-2 leading-tight">
                            {album.title}
                          </h4>
                          <p className="text-xs text-zinc-400 flex items-center gap-1 mt-0.5 font-medium">
                            {isExp && (
                              <span className="text-[9px] font-black px-1 py-0.2 bg-zinc-700/80 text-zinc-300 rounded-sm shrink-0">
                                E
                              </span>
                            )}
                            <span>Album • {album.releaseDate?.year || artist.currentYear}</span>
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* ========================================================= */}
              {/* SECTION: SINGLES & EPS                                    */}
              {/* ========================================================= */}
              {singlesAndEPs.length > 0 && (
                <section className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xl font-black text-white tracking-tight flex items-center gap-1">
                      <span>Singles & EPs</span>
                      <ChevronRight size={18} className="text-zinc-400" />
                    </h3>
                  </div>

                  <div className="flex gap-4 overflow-x-auto no-scrollbar pb-2 -mx-4 px-4 scroll-smooth">
                    {singlesAndEPs.map((single) => {
                      const isExp = single.songs.some(s => s.isExplicit);
                      const typeStr = single.releaseType === ReleaseType.EP ? 'EP' : 'Single';
                      return (
                        <div 
                          key={single.id}
                          onClick={() => setViewingProject(single)}
                          className="w-36 shrink-0 cursor-pointer active:scale-95 transition-transform group"
                        >
                          <div className="w-36 h-36 rounded-xl overflow-hidden bg-zinc-800 shadow-lg border border-white/5 relative">
                            <img 
                              src={single.coverArt || POP_BASE_AVATAR} 
                              alt={single.title}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" 
                            />
                          </div>
                          <h4 className="text-sm font-bold text-white truncate mt-2 leading-tight">
                            {single.title}
                          </h4>
                          <p className="text-xs text-zinc-400 flex items-center gap-1 mt-0.5 font-medium">
                            {isExp && (
                              <span className="text-[9px] font-black px-1 py-0.2 bg-zinc-700/80 text-zinc-300 rounded-sm shrink-0">
                                E
                              </span>
                            )}
                            <span>{typeStr} • {single.releaseDate?.year || artist.currentYear}</span>
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* ========================================================= */}
              {/* SECTION: VIDEOS (Official MVs, Lyric Videos, Visualizers) */}
              {/* ========================================================= */}
              {musicVideos.length > 0 && (
                <section className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xl font-black text-white tracking-tight flex items-center gap-1">
                      <span>Videos</span>
                      <ChevronRight size={18} className="text-zinc-400" />
                    </h3>
                  </div>

                  <div className="flex gap-4 overflow-x-auto no-scrollbar pb-2 -mx-4 px-4 scroll-smooth">
                    {musicVideos.map((video) => (
                      <div 
                        key={video.id}
                        onClick={() => {
                          setActiveVideoModal({
                            id: video.id,
                            title: video.title,
                            thumbnail: video.thumbnail,
                            views: video.views,
                            type: video.type,
                            isVevo: video.isVevo,
                            songId: video.songId
                          });
                        }}
                        className="w-60 shrink-0 cursor-pointer active:scale-95 transition-transform group"
                      >
                        <div className="w-60 h-36 rounded-xl overflow-hidden bg-zinc-800 shadow-lg border border-white/5 relative">
                          <img 
                            src={video.thumbnail || POP_BASE_AVATAR} 
                            alt={video.title}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" 
                          />
                          {video.isVevo && (
                            <div className="absolute bottom-2 left-2 z-20 pointer-events-none">
                              <VevoLogo className="h-3 text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]" />
                            </div>
                          )}
                          <div className="absolute top-2 left-2 px-1.5 py-0.5 rounded bg-black/75 text-[9px] font-bold text-zinc-200">
                            {video.type === 'Official Lyric Video' ? 'Lyric Video' : video.type === 'Official Visualizer' ? 'Visualizer' : 'Official MV'}
                          </div>
                          <div className="absolute bottom-2 right-2 bg-black/80 px-1.5 py-0.5 rounded text-[10px] font-bold text-white tabular-nums">
                            3:25
                          </div>
                        </div>
                        <AutoFitYouTubeTitle
                          as="h4"
                          text={video.title}
                          sizeSteps={YT_TITLE_STEPS_14}
                          className="font-bold text-white line-clamp-2 mt-2"
                        />
                        <p className="text-xs text-zinc-400 mt-0.5 font-medium tabular-nums">
                          {artist.name} • {formatNumber(video.views)} views
                        </p>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* ========================================================= */}
              {/* SECTION: LIVE PERFORMANCES                                */}
              {/* ========================================================= */}
              {livePerformances.length > 0 && (
                <section className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xl font-black text-white tracking-tight flex items-center gap-1">
                      <span>Live performances</span>
                      <ChevronRight size={18} className="text-zinc-400" />
                    </h3>
                  </div>

                  <div className="flex gap-4 overflow-x-auto no-scrollbar pb-2 -mx-4 px-4 scroll-smooth">
                    {livePerformances.map((live) => (
                      <div 
                        key={live.id}
                        onClick={() => {
                          setActiveVideoModal({
                            id: live.id,
                            title: live.title,
                            thumbnail: live.thumbnail,
                            views: live.views,
                            type: 'Live Performance',
                            isVevo: live.isVevo,
                            songId: live.songId
                          });
                        }}
                        className="w-60 shrink-0 cursor-pointer active:scale-95 transition-transform group"
                      >
                        <div className="w-60 h-36 rounded-xl overflow-hidden bg-zinc-800 shadow-lg border border-white/5 relative">
                          <img 
                            src={live.thumbnail || POP_BASE_AVATAR} 
                            alt={live.title}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" 
                          />
                          <div className="absolute top-2 left-2 px-2 py-0.5 rounded bg-red-600/90 text-[9px] font-black uppercase text-white tracking-wider">
                            LIVE
                          </div>
                          <div className="absolute bottom-2 right-2 bg-black/80 px-1.5 py-0.5 rounded text-[10px] font-bold text-white tabular-nums">
                            4:12
                          </div>
                        </div>
                        <AutoFitYouTubeTitle
                          as="h4"
                          text={live.title}
                          sizeSteps={YT_TITLE_STEPS_14}
                          className="font-bold text-white line-clamp-2 mt-2"
                        />
                        <p className="text-xs text-zinc-400 mt-0.5 font-medium tabular-nums">
                          {artist.name} • {formatNumber(live.views)} views
                        </p>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* ========================================================= */}
              {/* SECTION: SHORTS / CLIPS                                   */}
              {/* ========================================================= */}
              {shortsClips.length > 0 && (
                <section className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xl font-black text-white tracking-tight flex items-center gap-2">
                      <Film size={18} className="text-red-500" />
                      <span>Shorts & Clips</span>
                    </h3>
                  </div>

                  <div className="flex gap-3 overflow-x-auto no-scrollbar pb-2 -mx-4 px-4 scroll-smooth">
                    {shortsClips.map((clip) => (
                      <div
                        key={clip.id}
                        onClick={() => setActiveShortModal(clip)}
                        className="w-28 shrink-0 cursor-pointer active:scale-95 transition-transform group"
                      >
                        <div className="w-28 aspect-[9/16] rounded-xl overflow-hidden bg-zinc-900 border border-white/10 relative shadow-lg">
                          <img
                            src={clip.thumbnail || POP_BASE_AVATAR}
                            alt={clip.title}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-black/20" />
                          <div className="absolute top-2 left-2 px-1.5 py-0.5 rounded bg-black/60 text-[8px] font-black uppercase text-white">
                            {clip.category}
                          </div>
                          <div className="absolute bottom-2 left-2 right-2 space-y-0.5">
                            <p className="text-[11px] font-bold text-white line-clamp-2 leading-tight">{clip.title}</p>
                            <p className="text-[10px] text-zinc-300 font-medium tabular-nums">{formatNumber(clip.views)} views</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* ========================================================= */}
              {/* SECTION: CONCERTS (Synced with Artist Tours)              */}
              {/* ========================================================= */}
              {upcomingConcerts.length > 0 && (
                <section className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xl font-black text-white tracking-tight flex items-center gap-2">
                      <Ticket size={18} className="text-zinc-300" />
                      <span>Concerts</span>
                    </h3>
                    <span className="text-[11px] font-bold text-zinc-400 tabular-nums">{upcomingConcerts.length} dates</span>
                  </div>

                  <div className="space-y-2">
                    {upcomingConcerts.map((show) => (
                      <div
                        key={show.id}
                        onClick={() => setSelectedConcertShow(show)}
                        className="p-3 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 flex items-center justify-between gap-3 cursor-pointer active:scale-[0.99] transition-all"
                      >
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <p className="text-[10px] font-black uppercase tracking-wider text-red-400">
                            {show.dateStr} • {show.tourName}
                          </p>
                          <h4 className="text-sm font-bold text-white truncate">{show.venueName}</h4>
                          <p className="text-xs text-zinc-400 flex items-center gap-1 truncate">
                            <MapPin size={11} /> {show.city}
                          </p>
                        </div>
                        <span className="px-3 py-1.5 rounded-full bg-white text-black text-[11px] font-black shrink-0">
                          Tickets
                        </span>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* ========================================================= */}
              {/* SECTION: FEATURED ON PLAYLISTS                            */}
              {/* ========================================================= */}
              <section className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xl font-black text-white tracking-tight flex items-center gap-1">
                    <span>Featured on</span>
                    <ChevronRight size={18} className="text-zinc-400" />
                  </h3>
                </div>

                <div className="flex gap-4 overflow-x-auto no-scrollbar pb-2 -mx-4 px-4 scroll-smooth">
                  {featuredPlaylists.map((pl, idx) => (
                    <div
                      key={`${pl.name}-${idx}`}
                      onClick={() => setActivePlaylistModal({
                        name: pl.name,
                        subtitle: pl.subtitle,
                        cover: pl.cover,
                        songs: pl.songs
                      })}
                      className="w-36 shrink-0 cursor-pointer active:scale-95 transition-transform group"
                    >
                      <div className={`w-36 h-36 rounded-xl overflow-hidden bg-gradient-to-br ${pl.gradient} shadow-lg border border-white/10 relative p-2.5 flex flex-col justify-between`}>
                        <span className="text-[9px] font-black uppercase tracking-wider bg-black/50 text-white px-2 py-0.5 rounded-full self-start backdrop-blur-sm">
                          YouTube Music
                        </span>
                        <div className="w-16 h-16 rounded-lg overflow-hidden shadow-md self-end border border-white/20">
                          <img src={pl.cover} alt={pl.name} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                        </div>
                      </div>
                      <h4 className="text-sm font-bold text-white truncate mt-2 leading-tight">{pl.name}</h4>
                      <p className="text-[11px] text-zinc-400 truncate mt-0.5">{pl.subtitle}</p>
                    </div>
                  ))}
                </div>
              </section>

              {/* ========================================================= */}
              {/* SECTION: FANS MIGHT ALSO LIKE                             */}
              {/* ========================================================= */}
              <section className="space-y-3">
                <h3 className="text-xl font-black text-white tracking-tight">Fans might also like</h3>
                <div className="flex gap-4 overflow-x-auto no-scrollbar pb-2 -mx-4 px-4 scroll-smooth">
                  {fansMightLikeArtists.map((sim, idx) => (
                    <div
                      key={`${sim.name}-${idx}`}
                      onClick={() => setSelectedSimilarArtist(sim)}
                      className="w-28 shrink-0 flex flex-col items-center text-center cursor-pointer active:scale-95 transition-transform group"
                    >
                      <div className="w-24 h-24 rounded-full overflow-hidden bg-zinc-800 border border-white/10 shadow-lg">
                        <img
                          src={sim.photo}
                          alt={sim.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                        />
                      </div>
                      <h4 className="text-xs font-bold text-white truncate w-full mt-2">{sim.name}</h4>
                      <p className="text-[11px] text-zinc-400 truncate w-full tabular-nums">
                        {formatNumber((72 + ((idx * 7) % 24)) * 180000)} subscribers
                      </p>
                    </div>
                  ))}
                </div>
              </section>

              {/* About Artist Section */}
              <section className="pt-2 pb-6 space-y-2 border-t border-white/5">
                <h3 className="text-lg font-bold text-white">About the artist</h3>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  {artist.youtubeBio || `${artist.name} is a groundbreaking artist shaping modern music with chart-topping releases, millions of monthly listeners, and iconic visual aesthetics.`}
                </p>
              </section>

            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* FLOATING MINI-PLAYER (When a song is selected / playing)                  */}
        {/* ========================================================================= */}
        {playingSong && (
          <div className="absolute bottom-14 left-2 right-2 z-50 bg-[#212121] rounded-xl shadow-2xl border border-white/10 overflow-hidden flex flex-col backdrop-blur-md">
            {/* Progress bar line at top of mini-player */}
            <div className="w-full h-0.5 bg-white/10 overflow-hidden">
              <div 
                className="h-full bg-red-600 transition-all duration-300"
                style={{ width: `${audioProgress}%` }}
              />
            </div>

            <div className="p-2 flex items-center justify-between gap-3">
              <div 
                onClick={() => {
                  // Find project matching this song or open single view
                  const proj = albums.find(a => a.songs.some(s => s.id === playingSong.id)) ||
                               singlesAndEPs.find(s => s.songs.some(track => track.id === playingSong.id));
                  if (proj) setViewingProject(proj);
                }}
                className="flex items-center gap-3 min-w-0 flex-1 cursor-pointer"
              >
                <div className="w-10 h-10 rounded-md overflow-hidden bg-zinc-800 shrink-0">
                  <img 
                    src={playingSong.coverArt || playingSong.originalCoverArt || getSongCoverArt(playingSong.title, undefined, artist.name)} 
                    alt={playingSong.title} 
                    className="w-full h-full object-cover" 
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <h4 className="text-xs font-bold text-white truncate">
                    {playingSong.title}
                  </h4>
                  <p className="text-[11px] text-zinc-400 truncate">
                    {artist.name}
                  </p>
                </div>
              </div>

              {/* Controls */}
              <div className="flex items-center gap-1 shrink-0">
                <button 
                  onClick={() => handleTogglePlaySong(playingSong)}
                  className="w-9 h-9 rounded-full flex items-center justify-center text-white active:scale-90 transition-transform"
                >
                  {isPlaying ? <Pause size={20} fill="white" /> : <Play size={20} fill="white" />}
                </button>
                <button 
                  onClick={() => {
                    const idx = topSongs.findIndex(s => s.id === playingSong.id);
                    const next = topSongs[(idx + 1) % topSongs.length];
                    if (next) handleTogglePlaySong(next);
                  }}
                  className="w-9 h-9 rounded-full flex items-center justify-center text-white active:scale-90 transition-transform"
                >
                  <SkipForward size={20} />
                </button>
                <button 
                  onClick={() => {
                    setPlayingSong(null);
                    setIsPlaying(false);
                    audioRef.current?.pause();
                  }}
                  className="w-8 h-8 rounded-full flex items-center justify-center text-zinc-400 hover:text-white"
                >
                  <X size={16} />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* BOTTOM NAVIGATION BAR (Authentic YouTube Music Mobile Layout)             */}
        {/* ========================================================================= */}
        <div className="h-14 bg-[#030303] border-t border-white/10 shrink-0 flex items-center justify-around px-2 z-40">
          {/* 1. Home */}
          <button 
            onClick={() => {
              setBottomTab('home');
              setViewingProject(null);
            }}
            className={`flex flex-col items-center justify-center gap-1 flex-1 py-1 transition-colors ${
              bottomTab === 'home' && !viewingProject ? 'text-white' : 'text-zinc-500 hover:text-zinc-300'
            }`}
          >
            <Home size={20} />
            <span className="text-[10px] font-semibold tracking-tight">Home</span>
          </button>

          {/* 2. Samples */}
          <button 
            onClick={() => {
              setBottomTab('samples');
              showToast("Samples tab active");
            }}
            className={`flex flex-col items-center justify-center gap-1 flex-1 py-1 transition-colors ${
              bottomTab === 'samples' ? 'text-white' : 'text-zinc-500 hover:text-zinc-300'
            }`}
          >
            <div className="w-5 h-5 rounded border-2 border-current flex items-center justify-center">
              <Play size={10} fill="currentColor" className="ml-0.5" />
            </div>
            <span className="text-[10px] font-semibold tracking-tight">Samples</span>
          </button>

          {/* 3. Explore */}
          <button 
            onClick={() => {
              setBottomTab('explore');
              showToast("Explore charts & releases");
            }}
            className={`flex flex-col items-center justify-center gap-1 flex-1 py-1 transition-colors ${
              bottomTab === 'explore' ? 'text-white' : 'text-zinc-500 hover:text-zinc-300'
            }`}
          >
            <Compass size={20} />
            <span className="text-[10px] font-semibold tracking-tight">Explore</span>
          </button>

          {/* 4. Library */}
          <button 
            onClick={() => {
              setBottomTab('library');
              showToast("Opening Your Library");
            }}
            className={`flex flex-col items-center justify-center gap-1 flex-1 py-1 transition-colors ${
              bottomTab === 'library' ? 'text-white' : 'text-zinc-500 hover:text-zinc-300'
            }`}
          >
            <Library size={20} />
            <span className="text-[10px] font-semibold tracking-tight">Library</span>
          </button>
        </div>

      </div>

      {/* ========================================================================= */}
      {/* SEARCH MODAL OVERLAY                                                      */}
      {/* ========================================================================= */}
      {searchOpen && (
        <div className="fixed inset-0 z-[110] bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-[420px] bg-[#1a1a1a] rounded-2xl border border-white/10 overflow-hidden shadow-2xl flex flex-col max-h-[85vh]">
            <div className="p-4 border-b border-white/10 flex items-center gap-3">
              <Search size={20} className="text-zinc-400" />
              <input 
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search songs, albums..."
                autoFocus
                className="w-full bg-transparent text-sm font-medium outline-none text-white placeholder:text-zinc-500"
              />
              <button 
                onClick={() => {
                  setSearchOpen(false);
                  setSearchQuery('');
                }}
                className="text-zinc-400 hover:text-white"
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-4 overflow-y-auto space-y-2 flex-1 custom-scroll">
              {searchQuery.trim() === '' ? (
                <div className="text-center py-10 text-xs text-zinc-500 font-medium">
                  Search across {artist.name}'s discography
                </div>
              ) : filteredSearchSongs.length === 0 ? (
                <div className="text-center py-10 text-xs text-zinc-500 font-medium">
                  No matching tracks found for "{searchQuery}"
                </div>
              ) : (
                filteredSearchSongs.map(song => (
                  <div 
                    key={song.id}
                    onClick={() => {
                      handleTogglePlaySong(song);
                      setSearchOpen(false);
                    }}
                    className="p-2.5 rounded-xl hover:bg-white/10 flex items-center gap-3 cursor-pointer"
                  >
                    <div className="w-10 h-10 rounded-md overflow-hidden bg-zinc-800 shrink-0">
                      <img 
                        src={song.coverArt || song.originalCoverArt || getSongCoverArt(song.title, undefined, artist.name)} 
                        alt={song.title} 
                        className="w-full h-full object-cover" 
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h4 className="text-xs font-bold text-white truncate">{song.title}</h4>
                      <p className="text-[11px] text-zinc-400 truncate">{artist.name} • {formatDuration(song.duration)}</p>
                    </div>
                    <Play size={16} className="text-zinc-400" />
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* SONG ACTION SHEET / BOTTOM MENU MODAL                                     */}
      {/* ========================================================================= */}
      {actionMenuSong && (
        <div 
          onClick={() => setActionMenuSong(null)}
          className="fixed inset-0 z-[120] bg-black/70 backdrop-blur-sm flex items-end justify-center"
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[430px] bg-[#212121] rounded-t-3xl border-t border-white/10 p-5 space-y-4 shadow-2xl animate-in slide-in-from-bottom duration-200"
          >
            {/* Header info */}
            <div className="flex items-center gap-3.5 pb-3 border-b border-white/10">
              <div className="w-12 h-12 rounded-lg overflow-hidden bg-zinc-800 shrink-0 shadow">
                <img 
                  src={actionMenuSong.coverArt || actionMenuSong.originalCoverArt || getSongCoverArt(actionMenuSong.title, undefined, artist.name)} 
                  alt={actionMenuSong.title} 
                  className="w-full h-full object-cover" 
                />
              </div>
              <div className="min-w-0 flex-1">
                <h4 className="text-sm font-bold text-white truncate">{actionMenuSong.title}</h4>
                <p className="text-xs text-zinc-400 truncate">{artist.name}</p>
              </div>
              <button 
                onClick={() => setActionMenuSong(null)} 
                className="w-8 h-8 rounded-full flex items-center justify-center text-zinc-400 hover:text-white"
              >
                <X size={18} />
              </button>
            </div>

            {/* Action options */}
            <div className="space-y-1">
              <button 
                onClick={() => {
                  handleTogglePlaySong(actionMenuSong);
                  setActionMenuSong(null);
                }}
                className="w-full text-left px-3 py-2.5 rounded-xl hover:bg-white/10 flex items-center gap-3 text-sm font-medium text-white transition-colors"
              >
                <Play size={18} />
                <span>Play</span>
              </button>

              <button 
                onClick={() => {
                  showToast(`Radio started from "${actionMenuSong.title}"`);
                  handleTogglePlaySong(actionMenuSong);
                  setActionMenuSong(null);
                }}
                className="w-full text-left px-3 py-2.5 rounded-xl hover:bg-white/10 flex items-center gap-3 text-sm font-medium text-white transition-colors"
              >
                <Radio size={18} />
                <span>Start radio</span>
              </button>

              <button 
                onClick={() => {
                  showToast(`"${actionMenuSong.title}" will play next`);
                  setActionMenuSong(null);
                }}
                className="w-full text-left px-3 py-2.5 rounded-xl hover:bg-white/10 flex items-center gap-3 text-sm font-medium text-white transition-colors"
              >
                <ListMusic size={18} />
                <span>Play next</span>
              </button>

              <button 
                onClick={() => {
                  showToast(`Added to offline downloads`);
                  setActionMenuSong(null);
                }}
                className="w-full text-left px-3 py-2.5 rounded-xl hover:bg-white/10 flex items-center gap-3 text-sm font-medium text-white transition-colors"
              >
                <Download size={18} />
                <span>Download</span>
              </button>

              <button 
                onClick={() => {
                  handleShare(actionMenuSong.title);
                  setActionMenuSong(null);
                }}
                className="w-full text-left px-3 py-2.5 rounded-xl hover:bg-white/10 flex items-center gap-3 text-sm font-medium text-white transition-colors"
              >
                <Share2 size={18} />
                <span>Share</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* PROJECT ACTION SHEET / BOTTOM MENU MODAL                                  */}
      {/* ========================================================================= */}
      {actionMenuProject && (
        <div 
          onClick={() => setActionMenuProject(null)}
          className="fixed inset-0 z-[120] bg-black/70 backdrop-blur-sm flex items-end justify-center"
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[430px] bg-[#212121] rounded-t-3xl border-t border-white/10 p-5 space-y-4 shadow-2xl animate-in slide-in-from-bottom duration-200"
          >
            {/* Header info */}
            <div className="flex items-center gap-3.5 pb-3 border-b border-white/10">
              <div className="w-12 h-12 rounded-lg overflow-hidden bg-zinc-800 shrink-0 shadow">
                <img 
                  src={actionMenuProject.coverArt || POP_BASE_AVATAR} 
                  alt={actionMenuProject.title} 
                  className="w-full h-full object-cover" 
                />
              </div>
              <div className="min-w-0 flex-1">
                <h4 className="text-sm font-bold text-white truncate">{actionMenuProject.title}</h4>
                <p className="text-xs text-zinc-400 truncate">{artist.name} • {actionMenuProject.isSingle ? 'Single' : 'Album'}</p>
              </div>
              <button 
                onClick={() => setActionMenuProject(null)} 
                className="w-8 h-8 rounded-full flex items-center justify-center text-zinc-400 hover:text-white"
              >
                <X size={18} />
              </button>
            </div>

            {/* Action options */}
            <div className="space-y-1">
              <button 
                onClick={() => {
                  handlePlayProject(actionMenuProject);
                  setActionMenuProject(null);
                }}
                className="w-full text-left px-3 py-2.5 rounded-xl hover:bg-white/10 flex items-center gap-3 text-sm font-medium text-white transition-colors"
              >
                <Play size={18} />
                <span>Play all</span>
              </button>

              <button 
                onClick={() => {
                  showToast(`Saved "${actionMenuProject.title}" to library`);
                  setActionMenuProject(null);
                }}
                className="w-full text-left px-3 py-2.5 rounded-xl hover:bg-white/10 flex items-center gap-3 text-sm font-medium text-white transition-colors"
              >
                <Plus size={18} />
                <span>Save to library</span>
              </button>

              <button 
                onClick={() => {
                  showToast(`Downloaded for offline playback`);
                  setActionMenuProject(null);
                }}
                className="w-full text-left px-3 py-2.5 rounded-xl hover:bg-white/10 flex items-center gap-3 text-sm font-medium text-white transition-colors"
              >
                <Download size={18} />
                <span>Download album</span>
              </button>

              <button 
                onClick={() => {
                  handleShare(actionMenuProject.title);
                  setActionMenuProject(null);
                }}
                className="w-full text-left px-3 py-2.5 rounded-xl hover:bg-white/10 flex items-center gap-3 text-sm font-medium text-white transition-colors"
              >
                <Share2 size={18} />
                <span>Share</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* VIDEO / LIVE PERFORMANCE WATCH MODAL                                      */}
      {/* ========================================================================= */}
      {activeVideoModal && (
        <div
          onClick={() => setActiveVideoModal(null)}
          className="fixed inset-0 z-[130] bg-black/90 backdrop-blur-md flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[420px] bg-[#141414] rounded-3xl border border-white/15 overflow-hidden shadow-2xl"
          >
            <div className="relative aspect-video bg-black">
              <img
                src={activeVideoModal.thumbnail || POP_BASE_AVATAR}
                alt={activeVideoModal.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <button
                onClick={() => setActiveVideoModal(null)}
                className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/70 text-white flex items-center justify-center"
              >
                <X size={16} />
              </button>
              <div className="absolute top-3 left-3 px-2 py-0.5 rounded bg-red-600 text-[10px] font-black uppercase text-white">
                {activeVideoModal.type}
              </div>
              {activeVideoModal.isVevo && (
                <div className="absolute bottom-3 left-3">
                  <VevoLogo className="h-3.5 text-white drop-shadow" />
                </div>
              )}
            </div>
            <div className="p-4 space-y-3">
              <div>
                <h4 className="text-base font-black text-white leading-snug">{activeVideoModal.title}</h4>
                <p className="text-xs text-zinc-400 mt-1 tabular-nums">
                  {artist.name} • {formatNumber(activeVideoModal.views)} views
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    const matched = releasedSongs.find(s => s.id === activeVideoModal.songId) || topSongsAll[0];
                    if (matched) handleTogglePlaySong(matched);
                    setActiveVideoModal(null);
                  }}
                  className="flex-1 py-2.5 rounded-full bg-white text-black font-black text-xs flex items-center justify-center gap-1.5"
                >
                  <Play size={14} fill="currentColor" /> Play Song Audio
                </button>
                <button
                  onClick={() => handleShare(activeVideoModal.title)}
                  className="px-4 py-2.5 rounded-full bg-white/10 text-white font-bold text-xs flex items-center gap-1.5"
                >
                  <Share2 size={14} /> Share
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* SHORTS / CLIP PREVIEW MODAL                                               */}
      {/* ========================================================================= */}
      {activeShortModal && (
        <div
          onClick={() => setActiveShortModal(null)}
          className="fixed inset-0 z-[130] bg-black/90 backdrop-blur-md flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[300px] aspect-[9/16] bg-zinc-950 rounded-3xl border border-white/15 overflow-hidden shadow-2xl relative flex flex-col justify-between"
          >
            <img
              src={activeShortModal.thumbnail || POP_BASE_AVATAR}
              alt={activeShortModal.title}
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-transparent to-black/40" />
            <div className="relative z-10 flex items-center justify-between p-4">
              <span className="px-2.5 py-1 rounded-full bg-red-600 text-[10px] font-black uppercase text-white">
                {activeShortModal.category}
              </span>
              <button
                onClick={() => setActiveShortModal(null)}
                className="w-8 h-8 rounded-full bg-black/60 text-white flex items-center justify-center"
              >
                <X size={16} />
              </button>
            </div>
            <div className="relative z-10 p-4 space-y-2">
              <p className="text-xs font-bold text-zinc-300">@{artist.name.toLowerCase().replace(/\s+/g, '')}</p>
              <h4 className="text-sm font-black text-white leading-snug">{activeShortModal.title}</h4>
              <p className="text-xs text-zinc-300 tabular-nums">{formatNumber(activeShortModal.views)} views</p>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* CONCERT TICKET DETAILS MODAL                                              */}
      {/* ========================================================================= */}
      {selectedConcertShow && (
        <div
          onClick={() => setSelectedConcertShow(null)}
          className="fixed inset-0 z-[130] bg-black/85 backdrop-blur-md flex items-center justify-center p-5"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xs bg-[#1a1a1a] border border-white/15 rounded-3xl p-5 space-y-4 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[10px] font-black uppercase tracking-widest text-red-400">{selectedConcertShow.tourName}</p>
                <h4 className="text-lg font-black text-white mt-0.5">{selectedConcertShow.venueName}</h4>
              </div>
              <button
                onClick={() => setSelectedConcertShow(null)}
                className="w-8 h-8 rounded-full bg-white/10 text-white flex items-center justify-center shrink-0"
              >
                <X size={16} />
              </button>
            </div>
            <div className="space-y-1.5 text-xs text-zinc-300">
              <p className="flex items-center gap-1.5"><MapPin size={14} className="text-zinc-400" /> {selectedConcertShow.city}</p>
              <p className="flex items-center gap-1.5"><Ticket size={14} className="text-zinc-400" /> {selectedConcertShow.dateStr} • Capacity {selectedConcertShow.capacity.toLocaleString()}</p>
            </div>
            <button
              onClick={() => {
                showToast(`Ticket reminder set for ${selectedConcertShow.city}!`);
                setSelectedConcertShow(null);
              }}
              className="w-full py-2.5 rounded-full bg-white text-black font-black text-xs"
            >
              Get Tickets / Set Reminder
            </button>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* FEATURED PLAYLIST MODAL                                                   */}
      {/* ========================================================================= */}
      {activePlaylistModal && (
        <div
          onClick={() => setActivePlaylistModal(null)}
          className="fixed inset-0 z-[130] bg-black/85 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[420px] max-h-[82vh] bg-[#141414] border border-white/15 rounded-t-3xl sm:rounded-3xl overflow-hidden flex flex-col shadow-2xl"
          >
            <div className="p-4 border-b border-white/10 flex items-center gap-3">
              <img src={activePlaylistModal.cover} alt={activePlaylistModal.name} referrerPolicy="no-referrer" className="w-14 h-14 rounded-xl object-cover shrink-0" />
              <div className="min-w-0 flex-1">
                <h4 className="text-base font-black text-white truncate">{activePlaylistModal.name}</h4>
                <p className="text-xs text-zinc-400 truncate">{activePlaylistModal.subtitle}</p>
              </div>
              <button
                onClick={() => setActivePlaylistModal(null)}
                className="w-8 h-8 rounded-full bg-white/10 text-white flex items-center justify-center"
              >
                <X size={16} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto custom-scroll p-3 space-y-1">
              {activePlaylistModal.songs.length === 0 ? (
                <p className="text-xs text-zinc-500 text-center py-8">No featured tracks yet.</p>
              ) : (
                activePlaylistModal.songs.map(s => (
                  <div
                    key={s.id}
                    onClick={() => handleTogglePlaySong(s)}
                    className="p-2 rounded-xl hover:bg-white/10 flex items-center gap-3 cursor-pointer"
                  >
                    <img src={s.coverArt || s.originalCoverArt || POP_BASE_AVATAR} alt={s.title} referrerPolicy="no-referrer" className="w-10 h-10 rounded-lg object-cover shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-white truncate">{s.title}</p>
                      <p className="text-[11px] text-zinc-400 truncate">{artist.name}</p>
                    </div>
                    <Play size={14} className="text-zinc-300 shrink-0" />
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* FANS MIGHT ALSO LIKE ARTIST MODAL                                         */}
      {/* ========================================================================= */}
      {selectedSimilarArtist && (
        <div
          onClick={() => setSelectedSimilarArtist(null)}
          className="fixed inset-0 z-[130] bg-black/85 backdrop-blur-md flex items-center justify-center p-5"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xs bg-[#181818] border border-white/15 rounded-3xl p-5 text-center space-y-4 shadow-2xl"
          >
            <div className="w-24 h-24 rounded-full overflow-hidden mx-auto border border-white/15">
              <img src={selectedSimilarArtist.photo} alt={selectedSimilarArtist.name} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
            </div>
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-red-400">Fans might also like</p>
              <h4 className="text-xl font-black text-white mt-0.5">{selectedSimilarArtist.name}</h4>
              <p className="text-xs text-zinc-400 mt-1 tabular-nums">
                {artist.mainGenre || 'Pop'} • {formatNumber(((selectedSimilarArtist.songs?.length || 4) * 15 + 65) * 180000)} subscribers
              </p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => {
                  showToast(`Playing ${selectedSimilarArtist.name} Mix Radio`);
                  setSelectedSimilarArtist(null);
                }}
                className="flex-1 py-2.5 rounded-full bg-white text-black font-black text-xs"
              >
                Start Radio
              </button>
              <button
                onClick={() => setSelectedSimilarArtist(null)}
                className="px-4 py-2.5 rounded-full bg-white/10 text-white font-bold text-xs"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default YouTubeMusicApp;
