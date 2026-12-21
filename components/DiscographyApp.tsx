import React, { useMemo, useState, useRef, useEffect } from 'react';
import { ArtistProfile, Song, ReleaseType } from '../types';
import { Icons, MONTHS } from '../constants';
import { ChangeCoverModal } from './ChangeCoverModal';
import { Image, Play, Pause, Volume2, VolumeX, FileAudio, Upload, X, BarChart3, Layers } from 'lucide-react';
import { SongAudioModal } from './SongAudioModal';
import { SpotifyStreamScreenshotCard } from './SpotifyStreamScreenshotCard';
import { DiscographyEraOverview } from './DiscographyEraOverview';

interface DiscographyAppProps {
  artist: ArtistProfile;
  onBack: () => void;
  onUpdateArtist?: (updated: ArtistProfile) => void;
}

interface DiscographyItem {
  id: string;
  title: string;
  type: 'Album' | 'EP' | 'Single';
  coverArt: string | null;
  releaseDate: string;
  releaseDateRaw: { day: number; month: number; year: number } | null;
  isScheduled?: boolean;
  totalStreams: number;
  totalAppleMusicStreams: number;
  totalYoutubeMusicStreams: number;
  totalAmazonMusicStreams: number;
  totalSoundCloudStreams: number;
  totalItunesSales: number;
  firstDayStreams: number;
  firstWeekStreams: number;
  firstWeekSoundCloudStreams: number;
  totalSales: number;
  firstWeekSales: number;
  firstWeekItunesSales: number;
  units: number;
  peakPosition: number | null;
  certification: string | null;
  songs: Song[];
  revenue: number;
}

const DiscographyApp: React.FC<DiscographyAppProps> = ({ artist, onBack, onUpdateArtist }) => {
  const [viewMode, setViewMode] = useState<'grid' | 'timeline' | 'spotify' | 'era'>('grid');
  const [sortBy, setSortBy] = useState<'units' | 'newest' | 'oldest' | 'streams' | 'peak'>('newest');
  const [filterType, setFilterType] = useState<'All' | 'Album' | 'EP' | 'Single' | 'Scheduled'>('All');
  const [expandedItem, setExpandedItem] = useState<string | null>(null);
  const [plaqueItem, setPlaqueItem] = useState<DiscographyItem | null>(null);
  const [screenshotItem, setScreenshotItem] = useState<DiscographyItem | null>(null);
  const [editingCoverProject, setEditingCoverProject] = useState<{ title: string; cover: string | null; isScheduled?: boolean; type?: string } | null>(null);

  // Audio management states
  const [selectedAudioSong, setSelectedAudioSong] = useState<Song | null>(null);
  const [activeAudioSong, setActiveAudioSong] = useState<Song | null>(null);
  const [isPlayingAudio, setIsPlayingAudio] = useState<boolean>(false);
  const [audioCurrentTime, setAudioCurrentTime] = useState<number>(0);
  const [audioDuration, setAudioDuration] = useState<number>(0);
  const [audioVolume, setAudioVolume] = useState<number>(0.85);
  const [audioIsMuted, setAudioIsMuted] = useState<boolean>(false);
  const discAudioRef = useRef<HTMLAudioElement | null>(null);

  const formatAudioTime = (seconds: number) => {
    if (isNaN(seconds) || seconds < 0) return '0:00';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  useEffect(() => {
    const audio = discAudioRef.current;
    if (!audio) return;

    const handleTimeUpdate = () => setAudioCurrentTime(audio.currentTime);
    const handleLoadedMetadata = () => setAudioDuration(audio.duration || 0);
    const handleEnded = () => {
      setIsPlayingAudio(false);
      setAudioCurrentTime(0);
    };
    const handlePlay = () => setIsPlayingAudio(true);
    const handlePause = () => setIsPlayingAudio(false);

    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('loadedmetadata', handleLoadedMetadata);
    audio.addEventListener('ended', handleEnded);
    audio.addEventListener('play', handlePlay);
    audio.addEventListener('pause', handlePause);

    return () => {
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
      audio.removeEventListener('ended', handleEnded);
      audio.removeEventListener('play', handlePlay);
      audio.removeEventListener('pause', handlePause);
    };
  }, []);

  useEffect(() => {
    return () => {
      if (discAudioRef.current) {
        discAudioRef.current.pause();
      }
    };
  }, []);

  const handleTogglePlaySong = (song: Song, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const audioSource = song.audioUrl || song.previewUrl;
    
    if (!audioSource) {
      // If no audio is attached yet, prompt to add audio file!
      setSelectedAudioSong(song);
      return;
    }

    const audio = discAudioRef.current;
    if (!audio) return;

    if (activeAudioSong?.id === song.id) {
      if (isPlayingAudio) {
        audio.pause();
      } else {
        audio.play().catch(err => console.warn('Audio play error:', err));
      }
    } else {
      setActiveAudioSong(song);
      audio.src = audioSource;
      audio.currentTime = 0;
      audio.volume = audioIsMuted ? 0 : audioVolume;
      audio.play().then(() => {
        setIsPlayingAudio(true);
      }).catch(err => console.warn('Audio play error:', err));
    }
  };

  const handleSaveSongAudio = (songId: string, audioUrl: string | null, fileName?: string | null) => {
    if (!onUpdateArtist) return;
    const updatedSongs = (artist.songs || []).map(s => {
      if (s.id === songId) {
        return {
          ...s,
          audioUrl: audioUrl,
          previewUrl: audioUrl,
          audioFileName: fileName || (audioUrl ? (s.audioFileName || `${s.title}.mp3`) : null)
        };
      }
      return s;
    });

    onUpdateArtist({
      ...artist,
      songs: updatedSongs
    });

    // Update currently playing reference if this song was updated
    if (activeAudioSong?.id === songId) {
      if (audioUrl) {
        const updatedActive = updatedSongs.find(s => s.id === songId) || null;
        setActiveAudioSong(updatedActive);
        if (discAudioRef.current) {
          discAudioRef.current.src = audioUrl;
          if (isPlayingAudio) {
            discAudioRef.current.play().catch(() => {});
          }
        }
      } else {
        if (discAudioRef.current) {
          discAudioRef.current.pause();
        }
        setActiveAudioSong(null);
        setIsPlayingAudio(false);
      }
    }
  };

  const handleSaveCover = (newCoverUrl: string) => {
    if (!editingCoverProject || !onUpdateArtist) return;
    const projectTitle = editingCoverProject.title.trim().toLowerCase();
    const updatedSongs = (artist.songs || []).map(s => {
      if (
        (s.projectTitle && s.projectTitle.trim().toLowerCase() === projectTitle) ||
        s.title.trim().toLowerCase() === projectTitle
      ) {
        return {
          ...s,
          coverArt: newCoverUrl,
          originalCoverArt: newCoverUrl
        };
      }
      return s;
    });
    onUpdateArtist({ ...artist, songs: updatedSongs });
  };

  const items: DiscographyItem[] = useMemo(() => {
    const data: DiscographyItem[] = [];
    const releasedSongs = (artist.songs || []).filter(s => s.status === 'Released' || s.status === 'Scheduled');

    // 1. Group by Projects (Albums/EPs) - include both Released AND Scheduled projects
    const projectGroups: Record<string, Song[]> = {};
    const projectTrackCounts: Record<string, number> = {};
    (artist.songs || []).forEach(s => {
      if (s.projectTitle) {
        projectTrackCounts[s.projectTitle] = (projectTrackCounts[s.projectTitle] || 0) + 1;
      }
    });

    (artist.songs || []).forEach(s => {
      const isProjectPart = s.projectTitle && (
        projectTrackCounts[s.projectTitle] > 1 ||
        s.releaseType === ReleaseType.EP ||
        s.releaseType === ReleaseType.ALBUM ||
        s.releaseType === ReleaseType.DELUXE ||
        s.releaseType === ReleaseType.COLLAB_ALBUM ||
        s.releaseType === ReleaseType.MIXTAPE ||
        (s.status === 'Scheduled' && !!s.projectTitle)
      );
      if (isProjectPart) {
        const key = s.projectTitle || "Unknown";
        if (!projectGroups[key]) projectGroups[key] = [];
        projectGroups[key].push(s);
      }
    });

    Object.entries(projectGroups).forEach(([title, songs]) => {
      // A project with 1 song is a single, not an album or EP!
      if (songs.length <= 1) return;

      const totalStreams = songs.reduce((sum, s) => sum + s.streams, 0);
      const totalAppleMusicStreams = songs.reduce((sum, s) => sum + (s.appleMusicStreams || 0), 0);
      const totalYoutubeMusicStreams = songs.reduce((sum, s) => sum + (s.youtubeMusicStreams || 0), 0);
      const totalAmazonMusicStreams = songs.reduce((sum, s) => sum + (s.amazonMusicStreams || 0), 0);
      const totalSoundCloudStreams = songs.reduce((sum, s) => sum + (s.soundCloudStreams || 0), 0);
      const totalItunesSales = songs.reduce((sum, s) => sum + (s.itunesSales || 0), 0);
      
      const projectMetrics = songs.map(s => {
        if (s.firstWeekSales !== undefined) {
          const firstNonZeroIdx = s.dailyStreamGains?.findIndex(g => g > 0) ?? -1;
          const fdYoutube = s.firstDayYoutubeMusicStreams || (firstNonZeroIdx !== -1 ? (s.dailyYoutubeMusicStreamGains?.[firstNonZeroIdx] || 0) : 0);
          const fwYoutube = s.firstWeekYoutubeMusicStreams || (firstNonZeroIdx !== -1 ? (s.dailyYoutubeMusicStreamGains?.slice(firstNonZeroIdx, firstNonZeroIdx + 7).reduce((a, b) => a + b, 0) || 0) : 0);
          
          return {
            firstDayStreams: (s.firstDayStreams || 0) + (s.firstDayAppleMusicStreams || 0) + (s.firstDayAmazonMusicStreams || 0) + fdYoutube + (s.firstDaySoundCloudStreams || 0),
            firstWeekStreams: (s.firstWeekStreams || 0) + (s.firstWeekAppleMusicStreams || 0) + (s.firstWeekAmazonMusicStreams || 0) + fwYoutube + (s.firstWeekSoundCloudStreams || 0),
            firstWeekSoundCloudStreams: s.firstWeekSoundCloudStreams || 0,
            firstDaySales: s.firstDaySales || 0,
            firstWeekSales: s.firstWeekSales || 0,
            firstWeekItunesSales: s.firstWeekItunesSales || 0
          };
        }
        const firstNonZeroIdx = s.dailyStreamGains?.findIndex(g => g > 0) ?? -1;
        if (firstNonZeroIdx === -1) {
          // If not released yet, sum all current sales as pre-orders
          return { 
            firstDayStreams: 0, 
            firstWeekStreams: 0, 
            firstWeekSoundCloudStreams: 0, 
            firstDaySales: s.sales, 
            firstWeekSales: s.sales, 
            firstWeekItunesSales: s.itunesSales || 0 
          };
        }
        
        return {
          firstDayStreams: (s.dailyStreamGains?.[firstNonZeroIdx] || 0) + (s.dailyAppleMusicStreamGains?.[firstNonZeroIdx] || 0) + (s.dailyAmazonMusicStreamGains?.[firstNonZeroIdx] || 0) + (s.dailyYoutubeMusicStreamGains?.[firstNonZeroIdx] || 0) + (s.dailySoundCloudStreamGains?.[firstNonZeroIdx] || 0),
          firstWeekStreams: (s.dailyStreamGains?.slice(firstNonZeroIdx, firstNonZeroIdx + 7).reduce((a, b) => a + b, 0) || 0) + (s.dailyAppleMusicStreamGains?.slice(firstNonZeroIdx, firstNonZeroIdx + 7).reduce((a, b) => a + b, 0) || 0) + (s.dailyAmazonMusicStreamGains?.slice(firstNonZeroIdx, firstNonZeroIdx + 7).reduce((a, b) => a + b, 0) || 0) + (s.dailyYoutubeMusicStreamGains?.slice(firstNonZeroIdx, firstNonZeroIdx + 7).reduce((a, b) => a + b, 0) || 0) + (s.dailySoundCloudStreamGains?.slice(firstNonZeroIdx, firstNonZeroIdx + 7).reduce((a, b) => a + b, 0) || 0),
          firstWeekSoundCloudStreams: s.dailySoundCloudStreamGains?.slice(firstNonZeroIdx, firstNonZeroIdx + 7).reduce((a, b) => a + b, 0) || 0,
          firstDaySales: s.dailySalesGains?.[firstNonZeroIdx] || 0,
          // Include all pre-orders in first week sales
          firstWeekSales: s.dailySalesGains?.slice(0, firstNonZeroIdx + 7).reduce((a, b) => a + b, 0) || 0,
          firstWeekItunesSales: s.dailyItunesSalesGains?.slice(0, firstNonZeroIdx + 7).reduce((a, b) => a + b, 0) || 0
        };
      });

      const firstDayStreams = projectMetrics.reduce((sum, m) => sum + m.firstDayStreams, 0);
      const firstWeekStreams = projectMetrics.reduce((sum, m) => sum + m.firstWeekStreams, 0);
      const firstWeekSoundCloudStreams = projectMetrics.reduce((sum, m) => sum + m.firstWeekSoundCloudStreams, 0);
      const totalSales = songs.reduce((sum, s) => sum + s.sales, 0);
      const firstWeekSales = projectMetrics.reduce((sum, m) => sum + m.firstWeekSales, 0);
      const firstWeekItunesSales = projectMetrics.reduce((sum, m) => sum + m.firstWeekItunesSales, 0);
      const units = totalSales + totalItunesSales + Math.floor(totalStreams / 1500);
      const revenue = (totalStreams * 0.004) + (totalAppleMusicStreams * 0.008) + (totalYoutubeMusicStreams * 0.002) + (totalAmazonMusicStreams * 0.004) + (totalSoundCloudStreams * 0.003) + (totalSales * 9.99) + (totalItunesSales * 9.99); // Rough estimate
      
      let cert = null;
      if (units >= 10000000) cert = 'Diamond';
      else if (units >= 2000000) cert = `${Math.floor(units / 1000000)}x Multi-Platinum`;
      else if (units >= 1000000) cert = 'Platinum';
      else if (units >= 500000) cert = 'Gold';

      // Find peak in Billboard 200
      let peak: number | null = null;
      artist.billboard200History?.forEach(week => {
        const entry = week.entries.find(e => e.title === title && e.isPlayer);
        if (entry) {
          if (peak === null || entry.rank < peak) peak = entry.rank;
        }
      });

      const relDateRaw = songs[0].releaseDate;
      const relDate = relDateRaw ? `${MONTHS[relDateRaw.month]} ${relDateRaw.day}, ${relDateRaw.year}` : 'N/A';

      data.push({
        id: `project-${title}`,
        title,
        type: (songs[0].releaseType === ReleaseType.EP ? 'EP' : 'Album'),
        coverArt: songs[0].coverArt || songs[0].originalCoverArt || null,
        releaseDate: relDate,
        releaseDateRaw: relDateRaw,
        isScheduled: songs.some(s => s.status === 'Scheduled'),
        totalStreams,
        totalAppleMusicStreams,
        totalYoutubeMusicStreams,
        totalAmazonMusicStreams,
        totalSoundCloudStreams,
        totalItunesSales,
        firstDayStreams,
        firstWeekStreams,
        firstWeekSoundCloudStreams,
        totalSales,
        firstWeekSales,
        firstWeekItunesSales,
        units,
        peakPosition: peak,
        certification: cert,
        songs,
        revenue
      });
    });

    // 2. Handle Standalone Singles
    releasedSongs.forEach(s => {
      const isSingleTrackProject = s.projectTitle ? ((projectGroups[s.projectTitle]?.length || 0) <= 1) : false;
      if (s.wasSingle || s.releaseType === ReleaseType.SINGLE || isSingleTrackProject) {
        const totalStreams = s.streams;
        const totalAppleMusicStreams = s.appleMusicStreams || 0;
        const totalYoutubeMusicStreams = s.youtubeMusicStreams || 0;
        const totalAmazonMusicStreams = s.amazonMusicStreams || 0;
        const totalSoundCloudStreams = s.soundCloudStreams || 0;
        const totalItunesSales = s.itunesSales || 0;
        
        let firstDayStreams = s.firstDayStreams || 0;
        let firstWeekStreams = s.firstWeekStreams || 0;
        let firstWeekSoundCloudStreams = s.firstWeekSoundCloudStreams || 0;
        let firstWeekSales = s.firstWeekSales || 0;
        let firstWeekItunesSales = s.firstWeekItunesSales || 0;

        if (s.firstWeekSales !== undefined) {
          const firstNonZeroIdx = s.dailyStreamGains?.findIndex(g => g > 0) ?? -1;
          const fdYoutube = s.firstDayYoutubeMusicStreams || (firstNonZeroIdx !== -1 ? (s.dailyYoutubeMusicStreamGains?.[firstNonZeroIdx] || 0) : 0);
          const fwYoutube = s.firstWeekYoutubeMusicStreams || (firstNonZeroIdx !== -1 ? (s.dailyYoutubeMusicStreamGains?.slice(firstNonZeroIdx, firstNonZeroIdx + 7).reduce((a, b) => a + b, 0) || 0) : 0);
          
          firstDayStreams = (s.firstDayStreams || 0) + (s.firstDayAppleMusicStreams || 0) + (s.firstDayAmazonMusicStreams || 0) + fdYoutube + (s.firstDaySoundCloudStreams || 0);
          firstWeekStreams = (s.firstWeekStreams || 0) + (s.firstWeekAppleMusicStreams || 0) + (s.firstWeekAmazonMusicStreams || 0) + fwYoutube + (s.firstWeekSoundCloudStreams || 0);
        } else {
          const firstNonZeroIdx = s.dailyStreamGains?.findIndex(g => g > 0) ?? -1;
          if (firstNonZeroIdx !== -1) {
            firstDayStreams = (s.dailyStreamGains?.[firstNonZeroIdx] || 0) + (s.dailyAppleMusicStreamGains?.[firstNonZeroIdx] || 0) + (s.dailyAmazonMusicStreamGains?.[firstNonZeroIdx] || 0) + (s.dailyYoutubeMusicStreamGains?.[firstNonZeroIdx] || 0) + (s.dailySoundCloudStreamGains?.[firstNonZeroIdx] || 0);
            firstWeekStreams = (s.dailyStreamGains?.slice(firstNonZeroIdx, firstNonZeroIdx + 7).reduce((a, b) => a + b, 0) || 0) + (s.dailyAppleMusicStreamGains?.slice(firstNonZeroIdx, firstNonZeroIdx + 7).reduce((a, b) => a + b, 0) || 0) + (s.dailyAmazonMusicStreamGains?.slice(firstNonZeroIdx, firstNonZeroIdx + 7).reduce((a, b) => a + b, 0) || 0) + (s.dailyYoutubeMusicStreamGains?.slice(firstNonZeroIdx, firstNonZeroIdx + 7).reduce((a, b) => a + b, 0) || 0) + (s.dailySoundCloudStreamGains?.slice(firstNonZeroIdx, firstNonZeroIdx + 7).reduce((a, b) => a + b, 0) || 0);
            firstWeekSoundCloudStreams = s.dailySoundCloudStreamGains?.slice(firstNonZeroIdx, firstNonZeroIdx + 7).reduce((a, b) => a + b, 0) || 0;
            // Include all pre-orders in first week sales
            firstWeekSales = s.dailySalesGains?.slice(0, firstNonZeroIdx + 7).reduce((a, b) => a + b, 0) || 0;
            firstWeekItunesSales = s.dailyItunesSalesGains?.slice(0, firstNonZeroIdx + 7).reduce((a, b) => a + b, 0) || 0;
          } else {
            // If not released yet, sum all current sales as pre-orders
            firstWeekSales = s.sales;
            firstWeekItunesSales = s.itunesSales || 0;
          }
        }

        const totalSales = s.sales;
        const units = totalSales + totalItunesSales + Math.floor(totalStreams / 1500);
        const revenue = (totalStreams * 0.004) + (totalAppleMusicStreams * 0.008) + (totalYoutubeMusicStreams * 0.002) + (totalAmazonMusicStreams * 0.004) + (totalSoundCloudStreams * 0.003) + (totalSales * 0.99) + (totalItunesSales * 0.99); // Rough estimate for singles

        let cert = null;
        if (units >= 10000000) cert = 'Diamond';
        else if (units >= 2000000) cert = `${Math.floor(units / 1000000)}x Multi-Platinum`;
        else if (units >= 1000000) cert = 'Platinum';
        else if (units >= 500000) cert = 'Gold';

        // Find peak in Hot 100
        let peak: number | null = null;
        artist.billboardHistory?.forEach(week => {
          const entry = week.entries.find(e => e.songId === s.id && e.isPlayer);
          if (entry) {
            if (peak === null || entry.rank < peak) peak = entry.rank;
          }
        });

        const relDateRaw = s.originalReleaseDate || s.releaseDate;
        const relDate = relDateRaw ? `${MONTHS[relDateRaw.month]} ${relDateRaw.day}, ${relDateRaw.year}` : 'N/A';

        data.push({
          id: `single-${s.id}`,
          title: s.title,
          type: 'Single',
          coverArt: s.originalCoverArt || s.coverArt || null,
          releaseDate: relDate,
          releaseDateRaw: relDateRaw,
          isScheduled: s.status === 'Scheduled',
          totalStreams,
          totalAppleMusicStreams,
          totalYoutubeMusicStreams,
          totalAmazonMusicStreams,
          totalSoundCloudStreams,
          totalItunesSales,
          firstDayStreams,
          firstWeekStreams,
          firstWeekSoundCloudStreams,
          totalSales,
          firstWeekSales,
          firstWeekItunesSales,
          units,
          peakPosition: peak,
          certification: cert,
          songs: [s],
          revenue
        });
      }
    });

    // Filter
    let filteredData = data;
    if (filterType !== 'All') {
      if (filterType === 'Scheduled') {
        filteredData = data.filter(d => d.isScheduled);
      } else {
        filteredData = data.filter(d => d.type === filterType);
      }
    }

    // Sort
    return filteredData.sort((a, b) => {
      if (sortBy === 'units') return b.units - a.units;
      if (sortBy === 'streams') return (b.totalStreams + b.totalAppleMusicStreams + b.totalYoutubeMusicStreams + b.totalAmazonMusicStreams + b.totalSoundCloudStreams) - (a.totalStreams + a.totalAppleMusicStreams + a.totalYoutubeMusicStreams + a.totalAmazonMusicStreams + a.totalSoundCloudStreams);
      if (sortBy === 'peak') {
        if (a.peakPosition === null) return 1;
        if (b.peakPosition === null) return -1;
        return a.peakPosition - b.peakPosition;
      }
      
      // Date sorting
      const dateA = a.releaseDateRaw ? new Date(a.releaseDateRaw.year, a.releaseDateRaw.month, a.releaseDateRaw.day).getTime() : 0;
      const dateB = b.releaseDateRaw ? new Date(b.releaseDateRaw.year, b.releaseDateRaw.month, b.releaseDateRaw.day).getTime() : 0;
      
      if (sortBy === 'newest') return dateB - dateA;
      return dateA - dateB;
    });
  }, [artist, sortBy, filterType]);

  const formatCompact = (num: number) => {
    if (num === undefined || num === null) return '0';
    if (num >= 1000000000) return (num / 1000000000).toFixed(1).replace(/\.0$/, '') + 'B';
    if (num >= 1000000) return (num / 1000000).toFixed(1).replace(/\.0$/, '') + 'M';
    if (num >= 1000) return (num / 1000).toFixed(1).replace(/\.0$/, '') + 'K';
    return num.toString();
  };

  const formatCurrency = (num: number) => {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(num);
  };

  const getCertColor = (cert: string | null) => {
    if (!cert) return 'bg-zinc-800 text-zinc-400';
    if (cert === 'Diamond') return 'bg-cyan-500/90 text-black shadow-cyan-500/50';
    if (cert.includes('Platinum')) return 'bg-zinc-200/90 text-black shadow-white/50';
    if (cert === 'Gold') return 'bg-yellow-500/90 text-black shadow-yellow-500/50';
    return 'bg-zinc-800 text-zinc-400';
  };

  return (
    <div className="h-full w-full bg-[#050507] text-white flex flex-col overflow-hidden animate-in fade-in duration-700 font-sans relative">
      <div className="flex-1 w-full max-w-[430px] mx-auto bg-black border-x border-white/10 shadow-2xl flex flex-col overflow-hidden relative">
      <div className="flex-1 overflow-y-auto custom-scroll p-4 pb-20">
        <div className="space-y-6">
          
          {/* Header & Controls */}
          <div className="flex flex-col gap-4 border-b border-white/10 pb-5">
            <div className="flex items-center gap-3.5">
              <button onClick={onBack} className="w-9 h-9 bg-white/5 hover:bg-white/10 rounded-full transition-all flex items-center justify-center border border-white/10 shrink-0 group">
                <Icons.ArrowLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
              </button>
              <div className="min-w-0">
                <h1 className="text-2xl font-light tracking-tighter leading-none">Discography</h1>
                <div className="flex items-center gap-2 mt-1.5">
                   <p className="text-[10px] text-zinc-500 font-medium uppercase tracking-[0.15em] truncate">Catalog Performance</p>
                   <div className="h-px w-5 bg-zinc-800 shrink-0" />
                   <p className="text-[10px] text-zinc-400 font-medium uppercase tracking-[0.15em] truncate">{artist.name}</p>
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-2.5">
              <div className="grid grid-cols-4 bg-white/5 rounded-full p-1 border border-white/10 gap-0.5">
                <button onClick={() => setViewMode('grid')} className={`px-1.5 py-1.5 rounded-full text-[9.5px] font-black uppercase tracking-wider transition-all whitespace-nowrap ${viewMode === 'grid' ? 'bg-white text-black' : 'text-zinc-500 hover:text-white'}`}>Grid</button>
                <button onClick={() => setViewMode('timeline')} className={`px-1.5 py-1.5 rounded-full text-[9.5px] font-black uppercase tracking-wider transition-all whitespace-nowrap ${viewMode === 'timeline' ? 'bg-white text-black' : 'text-zinc-500 hover:text-white'}`}>Timeline</button>
                <button onClick={() => setViewMode('spotify')} className={`px-1.5 py-1.5 rounded-full text-[9.5px] font-black uppercase tracking-wider transition-all flex items-center justify-center gap-1 whitespace-nowrap ${viewMode === 'spotify' ? 'bg-[#1ed760] text-black' : 'text-zinc-500 hover:text-[#1ed760]'}`}>
                  <BarChart3 size={10} />
                  Spotify
                </button>
                <button onClick={() => setViewMode('era')} className={`px-1.5 py-1.5 rounded-full text-[9.5px] font-black uppercase tracking-wider transition-all flex items-center justify-center gap-1 whitespace-nowrap ${viewMode === 'era' ? 'bg-indigo-500 text-white' : 'text-zinc-500 hover:text-indigo-400'}`}>
                  <Layers size={10} />
                  Era View
                </button>
              </div>
              
              {viewMode !== 'era' && (
                <div className="grid grid-cols-2 gap-2">
                  <select 
                    value={filterType} 
                    onChange={(e) => setFilterType(e.target.value as any)}
                    className="bg-zinc-950 border border-white/10 rounded-full px-3.5 py-2 text-[10px] font-black uppercase tracking-wider text-zinc-300 outline-none focus:border-white/30 appearance-none cursor-pointer hover:bg-white/5 transition-all truncate"
                  >
                    <option value="All">All Releases</option>
                    <option value="Album">Albums</option>
                    <option value="EP">EPs</option>
                    <option value="Single">Singles</option>
                    <option value="Scheduled">Scheduled</option>
                  </select>

                  <select 
                    value={sortBy} 
                    onChange={(e) => setSortBy(e.target.value as any)}
                    className="bg-zinc-950 border border-white/10 rounded-full px-3.5 py-2 text-[10px] font-black uppercase tracking-wider text-zinc-300 outline-none focus:border-white/30 appearance-none cursor-pointer hover:bg-white/5 transition-all truncate"
                  >
                    <option value="newest">Newest First</option>
                    <option value="oldest">Oldest First</option>
                    <option value="units">Highest Units</option>
                    <option value="streams">Most Streamed</option>
                    <option value="peak">Highest Charting</option>
                  </select>
                </div>
              )}
            </div>
          </div>

          {/* Catalog Summary */}
          <div className="grid grid-cols-2 gap-4 py-4 border-b border-white/10">
            <div className="space-y-1">
              <p className="text-[9px] text-zinc-500 font-black uppercase tracking-[0.2em]">Total Units</p>
              <p className="text-2xl font-light tracking-tighter">
                {formatCompact(items.reduce((sum, item) => sum + item.units, 0))}
              </p>
            </div>
            <div className="space-y-1">
              <p className="text-[9px] text-zinc-500 font-black uppercase tracking-[0.2em]">Global Streams</p>
              <p className="text-2xl font-light tracking-tighter">
                {formatCompact(items.reduce((sum, item) => sum + (item.totalStreams + item.totalAppleMusicStreams + item.totalYoutubeMusicStreams + item.totalAmazonMusicStreams + item.totalSoundCloudStreams), 0))}
              </p>
            </div>
            <div className="space-y-1">
              <p className="text-[9px] text-zinc-500 font-black uppercase tracking-[0.2em]">Certifications</p>
              <div className="flex items-center gap-2">
                <p className="text-2xl font-light tracking-tighter">
                  {items.filter(item => item.certification).length}
                </p>
                <div className="flex -space-x-1.5">
                  {['Diamond', 'Platinum', 'Gold'].map(certType => {
                    const count = items.filter(item => item.certification?.includes(certType)).length;
                    if (count === 0) return null;
                    return (
                      <div key={certType} className={`w-5 h-5 rounded-full border-2 border-black flex items-center justify-center ${getCertColor(certType)}`} title={`${count} ${certType} awards`}>
                        <Icons.Award size={9} />
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
            <div className="space-y-1">
              <p className="text-[9px] text-zinc-500 font-black uppercase tracking-[0.2em]">Catalog Size</p>
              <p className="text-2xl font-light tracking-tighter">{items.length}</p>
            </div>
          </div>

          {/* Grid View */}
          {viewMode === 'grid' && (
            <div className="grid grid-cols-1 gap-6">
              {items.map(item => (
                <div key={item.id} className="group flex flex-col bg-zinc-950/60 border border-white/10 rounded-2xl p-3.5">
                  <div 
                    className="aspect-square bg-zinc-900 relative overflow-hidden cursor-pointer rounded-xl shadow-2xl"
                    onClick={() => setExpandedItem(expandedItem === item.id ? null : item.id)}
                  >
                    {item.coverArt ? (
                      <img src={item.coverArt} alt={item.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-1000" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-zinc-800">
                        <Icons.Music size={48} />
                      </div>
                    )}
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors duration-500" />
                    
                    <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5 flex-wrap justify-end max-w-[75%]">
                      {item.songs.length === 1 && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedAudioSong(item.songs[0]);
                          }}
                          className={`px-2 py-1 text-[9px] font-black uppercase tracking-wider rounded-full border backdrop-blur-md transition-all flex items-center gap-1 opacity-90 hover:opacity-100 shadow-md ${
                            (item.songs[0].audioUrl || item.songs[0].previewUrl)
                              ? 'bg-indigo-600/90 hover:bg-indigo-600 text-white border-indigo-400/50'
                              : 'bg-black/75 hover:bg-black text-zinc-300 hover:text-white border-white/20'
                          }`}
                          title={
                            (item.songs[0].audioUrl || item.songs[0].previewUrl)
                              ? `Audio attached: ${item.songs[0].audioFileName || 'Ready to play'} (Click to change)`
                              : 'Add song audio file'
                          }
                        >
                          <FileAudio size={10} className={(item.songs[0].audioUrl || item.songs[0].previewUrl) ? "text-indigo-200" : ""} />
                          {(item.songs[0].audioUrl || item.songs[0].previewUrl) ? 'Audio' : '+ Audio'}
                        </button>
                      )}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditingCoverProject({
                            title: item.title,
                            cover: item.coverArt,
                            isScheduled: item.isScheduled,
                            type: item.type
                          });
                        }}
                        className="px-2 py-1 bg-black/75 hover:bg-black text-white text-[9px] font-black uppercase tracking-wider rounded-full border border-white/20 backdrop-blur-md transition-all flex items-center gap-1 opacity-90 hover:opacity-100 shadow-md"
                        title="Change Cover Art"
                      >
                        <Image size={10} /> Cover
                      </button>
                      <div className="px-2.5 py-1 bg-black/60 backdrop-blur-md rounded-full text-[9px] font-black uppercase tracking-wider border border-white/10">
                        {item.type}
                      </div>
                    </div>

                    {/* Single Play / Pause Button Overlay */}
                    {item.songs.length === 1 && (
                      <button
                        onClick={(e) => handleTogglePlaySong(item.songs[0], e)}
                        className={`absolute top-2.5 left-2.5 w-8 h-8 rounded-full backdrop-blur-md transition-all z-10 shadow-xl flex items-center justify-center ${
                          activeAudioSong?.id === item.songs[0].id && isPlayingAudio
                            ? 'bg-indigo-600 text-white scale-110 shadow-indigo-500/50 ring-2 ring-indigo-400'
                            : (item.songs[0].audioUrl || item.songs[0].previewUrl)
                              ? 'bg-black/75 hover:bg-white text-white hover:text-black border border-white/20'
                              : 'bg-black/60 hover:bg-indigo-600 text-zinc-300 hover:text-white border border-white/10'
                        }`}
                        title={
                          (item.songs[0].audioUrl || item.songs[0].previewUrl)
                            ? (activeAudioSong?.id === item.songs[0].id && isPlayingAudio ? "Pause Audio" : "Play Audio")
                            : "Add & Play Audio File"
                        }
                      >
                        {activeAudioSong?.id === item.songs[0].id && isPlayingAudio ? (
                          <Pause size={13} className="fill-current" />
                        ) : (
                          <Play size={13} className="fill-current ml-0.5" />
                        )}
                      </button>
                    )}
                    
                    {item.certification && (
                      <button 
                        onClick={(e) => { e.stopPropagation(); setPlaqueItem(item); }}
                        className={`absolute bottom-2.5 left-2.5 px-2.5 py-1 backdrop-blur-md rounded-full text-[9px] font-black uppercase tracking-wider shadow-lg flex items-center gap-1 hover:scale-105 transition-transform ${getCertColor(item.certification)}`}
                      >
                        <Icons.Award size={11} /> {item.certification}
                      </button>
                    )}

                    {item.songs.some(s => s.isEvergreen) && (
                      <div className="absolute bottom-2.5 right-2.5 px-2 py-1 bg-emerald-950/85 border border-emerald-500/40 text-emerald-300 backdrop-blur-md rounded-full text-[8px] font-black uppercase tracking-wider shadow-lg flex items-center gap-1 pointer-events-none">
                        🌲 Evergreen
                      </div>
                    )}
                  </div>
                  
                  <div className="mt-3.5 space-y-3 flex-1 flex flex-col">
                    <div className="cursor-pointer" onClick={() => setExpandedItem(expandedItem === item.id ? null : item.id)}>
                      <h3 className="text-lg font-medium tracking-tight truncate group-hover:text-zinc-400 transition-colors" title={item.title}>{item.title}</h3>
                      <p className="text-[10px] text-zinc-500 font-medium uppercase tracking-[0.15em] mt-1">{item.releaseDate}</p>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-y-3 gap-x-2 pt-3 border-t border-white/5 mt-auto">
                      <div className="col-span-2">
                        <p className="text-[9px] text-zinc-500 font-medium uppercase tracking-[0.15em] mb-1">Global Streams</p>
                        <p className="text-2xl font-light text-white">{formatCompact(item.totalStreams + item.totalAppleMusicStreams + item.totalYoutubeMusicStreams + item.totalAmazonMusicStreams + item.totalSoundCloudStreams)}</p>
                        <div className="flex gap-3 mt-1">
                          <p className="text-[10px] text-zinc-400"><span className="text-zinc-500">1st Day:</span> {formatCompact(item.firstDayStreams)}</p>
                          <p className="text-[10px] text-zinc-400"><span className="text-zinc-500">1st Week:</span> {formatCompact(item.firstWeekStreams)}</p>
                        </div>
                      </div>
                      
                      <div className="space-y-1">
                        <p className="text-[9px] text-zinc-500 font-medium uppercase tracking-[0.2em]">Spotify</p>
                        <p className="text-sm font-medium text-zinc-300">{formatCompact(item.totalStreams)}</p>
                      </div>
                      <div className="space-y-1">
                        <p className="text-[9px] text-zinc-500 font-medium uppercase tracking-[0.2em]">Apple Music</p>
                        <p className="text-sm font-medium text-zinc-300">{formatCompact(item.totalAppleMusicStreams)}</p>
                      </div>
                      <div className="space-y-1">
                        <p className="text-[9px] text-zinc-500 font-medium uppercase tracking-[0.2em]">YouTube</p>
                        <p className="text-sm font-medium text-zinc-300">{formatCompact(item.totalYoutubeMusicStreams)}</p>
                      </div>
                      <div className="space-y-1">
                        <p className="text-[9px] text-zinc-500 font-medium uppercase tracking-[0.2em]">Amazon</p>
                        <p className="text-sm font-medium text-zinc-300">{formatCompact(item.totalAmazonMusicStreams)}</p>
                      </div>
                      <div className="space-y-1">
                        <p className="text-[9px] text-zinc-500 font-medium uppercase tracking-[0.2em]">SoundCloud</p>
                        <p className="text-sm font-medium text-zinc-300">{formatCompact(item.totalSoundCloudStreams)}</p>
                      </div>
                      <div className="space-y-1">
                        <p className="text-[9px] text-zinc-500 font-medium uppercase tracking-[0.2em]">iTunes Sales</p>
                        <p className="text-sm font-medium text-zinc-300">{formatCompact(item.totalItunesSales)}</p>
                        <p className="text-[9px] text-zinc-500 mt-1">1st Wk: {formatCompact(item.firstWeekItunesSales)}</p>
                      </div>
                      <div className="space-y-1">
                        <p className="text-[9px] text-zinc-500 font-medium uppercase tracking-[0.2em]">Peak</p>
                        <p className="text-sm font-medium text-emerald-400">{item.peakPosition ? `#${item.peakPosition}` : '-'}</p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2">
                      <button 
                        onClick={() => setExpandedItem(expandedItem === item.id ? null : item.id)}
                        className="text-[9px] font-black uppercase tracking-[0.2em] text-zinc-500 hover:text-white transition-colors text-left"
                      >
                        {expandedItem === item.id ? 'Hide Details' : 'View Details'}
                      </button>

                      {item.songs.some(s => s.status === 'Released') && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setScreenshotItem(item);
                          }}
                          className="px-2.5 py-1 rounded-full bg-[#1ed760]/10 hover:bg-[#1ed760] text-[#1ed760] hover:text-black border border-[#1ed760]/30 text-[9px] font-black uppercase tracking-widest transition-all flex items-center gap-1"
                          title="View Spotify Streams Screenshot"
                        >
                          <BarChart3 size={10} />
                          Spotify Card
                        </button>
                      )}
                    </div>

                    {/* Expanded Tracklist */}
                    {expandedItem === item.id && item.songs.length > 0 && (
                      <div className="pt-6 border-t border-white/10 animate-in fade-in slide-in-from-top-4 duration-500">
                        <div className="flex items-center justify-between mb-4">
                          <p className="text-[10px] text-zinc-500 font-black uppercase tracking-[0.3em]">Tracklist</p>
                          <p className="text-[10px] text-zinc-500 font-medium uppercase tracking-widest">{item.songs.length} {item.songs.length === 1 ? 'Track' : 'Tracks'}</p>
                        </div>
                        <div className="space-y-3 max-h-64 overflow-y-auto custom-scroll pr-2">
                          {item.songs.map((song, idx) => {
                            const totalSongStreams = song.streams + (song.appleMusicStreams || 0) + (song.youtubeMusicStreams || 0) + (song.amazonMusicStreams || 0) + (song.soundCloudStreams || 0);
                            const isTopTrack = item.songs.length > 1 && totalSongStreams === Math.max(...item.songs.map(s => s.streams + (s.appleMusicStreams || 0) + (s.youtubeMusicStreams || 0) + (s.amazonMusicStreams || 0) + (s.soundCloudStreams || 0)));
                            const hasAudio = !!(song.audioUrl || song.previewUrl);
                            const isThisSongPlaying = activeAudioSong?.id === song.id && isPlayingAudio;
                            
                            return (
                              <div key={song.id} className="group/track flex items-center justify-between gap-3 p-2 rounded-lg hover:bg-white/5 transition-colors border border-transparent hover:border-white/5">
                                <div className="flex items-center gap-3 min-w-0">
                                  <button
                                    onClick={(e) => handleTogglePlaySong(song, e)}
                                    className={`w-7 h-7 rounded-full flex items-center justify-center transition-all shrink-0 ${
                                      isThisSongPlaying
                                        ? 'bg-indigo-600 text-white shadow-md shadow-indigo-500/40 ring-1 ring-indigo-400'
                                        : hasAudio
                                          ? 'bg-white/10 hover:bg-white text-zinc-300 hover:text-black'
                                          : 'bg-white/5 hover:bg-indigo-600 text-zinc-500 hover:text-white'
                                    }`}
                                    title={
                                      hasAudio
                                        ? (isThisSongPlaying ? "Pause Audio" : "Play Audio Preview")
                                        : "Add Song Audio File"
                                    }
                                  >
                                    {isThisSongPlaying ? (
                                      <Pause size={12} className="fill-current" />
                                    ) : (
                                      <Play size={12} className="fill-current ml-0.5" />
                                    )}
                                  </button>
                                  <span className="text-[10px] text-zinc-600 font-black w-4">{String(idx + 1).padStart(2, '0')}</span>
                                  <div className="min-w-0">
                                    <div className="flex items-center gap-2">
                                      <span className="text-sm font-medium text-zinc-200 truncate group-hover/track:text-white transition-colors">{song.title}</span>
                                      {song.isBonusTrack && (
                                        <span className="px-1.5 py-0.5 bg-pink-500/20 text-pink-300 text-[8px] font-black uppercase tracking-wider rounded border border-pink-500/40">
                                          {song.bonusTrackPlatform || 'iTunes'} Bonus
                                        </span>
                                      )}
                                      {song.exclusivePlatform && song.exclusivePlatform !== 'All' && !song.isBonusTrack && (
                                        <span className="px-1.5 py-0.5 bg-indigo-500/20 text-indigo-300 text-[8px] font-black uppercase tracking-wider rounded border border-indigo-500/40">
                                          {song.exclusivePlatform} Exclusive
                                        </span>
                                      )}
                                      {isTopTrack && (
                                        <span className="px-1.5 py-0.5 bg-emerald-500/10 text-emerald-400 text-[8px] font-black uppercase tracking-widest rounded border border-emerald-500/20">Top</span>
                                      )}
                                      {song.trajectoryArchetype === 'Frontloaded' && (
                                        <span className="px-1.5 py-0.5 bg-amber-500/10 text-amber-400 text-[8px] font-bold uppercase tracking-wider rounded border border-amber-500/20" title="Frontloaded: Heavy first-week rush, steep drop">Frontloaded</span>
                                      )}
                                      {song.trajectoryArchetype === 'SlowBurner' && (
                                        <span className="px-1.5 py-0.5 bg-emerald-500/10 text-emerald-400 text-[8px] font-bold uppercase tracking-wider rounded border border-emerald-500/20" title="Sleeper / Slow Burner: Steady week-over-week growth reaching peak in weeks 8-12">Sleeper</span>
                                      )}
                                      {song.trajectoryArchetype === 'ViralTikTokSpike' && (
                                        <span className="px-1.5 py-0.5 bg-pink-500/10 text-pink-400 text-[8px] font-bold uppercase tracking-wider rounded border border-pink-500/20" title="TikTok Viral Surge: Exponential 2-3 week streaming spike">Viral</span>
                                      )}
                                    </div>
                                    <div className="flex gap-2 mt-1">
                                      <span className="text-[9px] text-zinc-500 font-mono">{song.duration || '3:00'}</span>
                                      <span className="text-[9px] text-zinc-600 font-mono">•</span>
                                      <span className="text-[9px] text-zinc-500 font-mono">{formatCompact(totalSongStreams)} Total</span>
                                      <span className="text-[9px] text-zinc-600 font-mono">•</span>
                                      <span className="text-[9px] text-zinc-500 font-mono">{formatCompact((song.dailyStreamGains?.[song.dailyStreamGains.length - 1] || song.dailyStreamGains?.[0] || 0))} 24h</span>
                                    </div>
                                  </div>
                                </div>
                                <div className="flex items-center gap-2 shrink-0">
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setSelectedAudioSong(song);
                                    }}
                                    className={`px-2 py-0.5 text-[8px] font-black uppercase tracking-wider rounded border transition-all flex items-center gap-1 ${
                                      hasAudio
                                        ? 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40 hover:bg-indigo-500/30'
                                        : 'bg-white/5 text-zinc-400 border-white/10 hover:bg-white/10 hover:text-zinc-200'
                                    }`}
                                    title={hasAudio ? `Audio file: ${song.audioFileName || 'Attached'} (Click to change/remove)` : "Add audio file for this song"}
                                  >
                                    <FileAudio size={10} className={hasAudio ? "text-indigo-400" : "text-zinc-500"} />
                                    {hasAudio ? (
                                      <span className="truncate max-w-[80px]">{song.audioFileName || 'Audio'}</span>
                                    ) : (
                                      '+ Audio'
                                    )}
                                  </button>
                                  <div className="flex gap-1.5">
                                    {song.streams > 0 && <div className="w-1.5 h-1.5 rounded-full bg-indigo-500" title="Spotify" />}
                                    {(song.appleMusicStreams || 0) > 0 && <div className="w-1.5 h-1.5 rounded-full bg-rose-500" title="Apple Music" />}
                                    {(song.youtubeMusicStreams || 0) > 0 && <div className="w-1.5 h-1.5 rounded-full bg-red-600" title="YouTube Music" />}
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Timeline View */}
          {viewMode === 'timeline' && (
            <div className="relative pl-6 py-4">
              <div className="absolute left-2.5 top-0 bottom-0 w-px bg-gradient-to-b from-white/20 via-white/5 to-transparent" />
              
              <div className="space-y-12">
                {items.map((item, index) => (
                  <div key={item.id} className="relative flex flex-col gap-4 animate-in fade-in slide-in-from-bottom-8 duration-700">
                    {/* Timeline Year Marker */}
                    {index === 0 || (items[index-1].releaseDateRaw?.year !== item.releaseDateRaw?.year) ? (
                      <div className="mb-1">
                        <span className="bg-zinc-950 px-3.5 py-1 border border-white/20 rounded-full text-[10px] font-black tracking-[0.3em] text-zinc-400 inline-block">
                          {item.releaseDateRaw?.year}
                        </span>
                      </div>
                    ) : null}

                    {/* Timeline Dot */}
                    <div className="absolute -left-5 top-2 w-3.5 h-3.5 rounded-full bg-black border-2 border-white/30 z-10 flex items-center justify-center">
                       <div className="w-1.5 h-1.5 rounded-full bg-white shadow-[0_0_8px_rgba(255,255,255,0.8)]" />
                    </div>
                    
                    {/* Content Card */}
                    <div className="w-full bg-zinc-950/70 border border-white/10 rounded-2xl p-3.5 space-y-3.5">
                      <div className="flex gap-3.5 items-start">
                        <div className="w-28 h-28 rounded-xl overflow-hidden shrink-0 bg-zinc-900 shadow-2xl ring-1 ring-white/10 relative">
                          {item.coverArt ? (
                            <img src={item.coverArt} alt={item.title} className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-zinc-800"><Icons.Music size={32} /></div>
                          )}

                          {/* Play button overlay in Timeline */}
                          {item.songs.length === 1 && (
                            <button
                              onClick={(e) => handleTogglePlaySong(item.songs[0], e)}
                              className={`absolute top-1.5 left-1.5 w-7 h-7 rounded-full backdrop-blur-md transition-all z-10 shadow-xl flex items-center justify-center ${
                                activeAudioSong?.id === item.songs[0].id && isPlayingAudio
                                  ? 'bg-indigo-600 text-white scale-110 shadow-indigo-500/50 ring-2 ring-indigo-400'
                                  : (item.songs[0].audioUrl || item.songs[0].previewUrl)
                                    ? 'bg-black/75 hover:bg-white text-white hover:text-black border border-white/20'
                                    : 'bg-black/60 hover:bg-indigo-600 text-zinc-300 hover:text-white border border-white/10'
                              }`}
                            >
                              {activeAudioSong?.id === item.songs[0].id && isPlayingAudio ? (
                                <Pause size={10} className="fill-current" />
                              ) : (
                                <Play size={10} className="fill-current ml-0.5" />
                              )}
                            </button>
                          )}
                          {item.certification && (
                            <div className={`absolute bottom-1.5 left-1.5 right-1.5 text-center py-0.5 rounded text-[8px] font-black uppercase tracking-wider shadow-xl ${getCertColor(item.certification)}`}>
                              {item.certification}
                            </div>
                          )}
                        </div>
                        
                        <div className="flex-1 min-w-0 space-y-1.5">
                          <p className="text-[9px] text-zinc-500 font-black uppercase tracking-[0.2em]">{item.releaseDate}</p>
                          <h3 className="text-lg font-medium tracking-tight leading-snug text-white line-clamp-2">{item.title}</h3>
                          <p className="text-[10px] text-zinc-400 font-medium uppercase tracking-widest">{item.type}</p>

                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {item.songs.length === 1 && (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedAudioSong(item.songs[0]);
                                }}
                                className={`px-2 py-0.5 text-[9px] font-black uppercase tracking-wider rounded-full border transition-all flex items-center gap-1 ${
                                  (item.songs[0].audioUrl || item.songs[0].previewUrl)
                                    ? 'bg-indigo-600/90 text-white border-indigo-400/50'
                                    : 'bg-white/5 text-zinc-300 border-white/15'
                                }`}
                              >
                                <FileAudio size={9} />
                                {(item.songs[0].audioUrl || item.songs[0].previewUrl) ? 'Audio' : '+ Audio'}
                              </button>
                            )}
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setEditingCoverProject({
                                  title: item.title,
                                  cover: item.coverArt,
                                  isScheduled: item.isScheduled,
                                  type: item.type
                                });
                              }}
                              className="px-2 py-0.5 bg-white/5 hover:bg-white/10 text-white text-[9px] font-black uppercase tracking-wider rounded-full border border-white/15 flex items-center gap-1"
                            >
                              <Image size={9} /> Cover
                            </button>
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3 pt-3 border-t border-white/10">
                        <div className="space-y-0.5">
                          <p className="text-[9px] text-zinc-500 font-black uppercase tracking-wider">Global Units</p>
                          <p className="text-base font-light">{formatCompact(item.units)}</p>
                        </div>
                        <div className="space-y-0.5">
                          <p className="text-[9px] text-zinc-500 font-black uppercase tracking-wider">Peak Position</p>
                          <p className="text-base font-light text-emerald-400">{item.peakPosition ? `#${item.peakPosition}` : '—'}</p>
                        </div>
                        <div className="space-y-0.5">
                          <p className="text-[9px] text-zinc-500 font-black uppercase tracking-wider">1st Day Streams</p>
                          <p className="text-base font-light">{formatCompact(item.firstDayStreams)}</p>
                        </div>
                        <div className="space-y-0.5">
                          <p className="text-[9px] text-zinc-500 font-black uppercase tracking-wider">1st Week Streams</p>
                          <p className="text-base font-light">{formatCompact(item.firstWeekStreams)}</p>
                        </div>
                        <div className="space-y-0.5">
                          <p className="text-[9px] text-zinc-500 font-black uppercase tracking-wider">1st Week iTunes</p>
                          <p className="text-base font-light">{formatCompact(item.firstWeekItunesSales)}</p>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-1.5 pt-1">
                         <div className="px-2.5 py-1 bg-white/5 rounded-full text-[9px] font-bold text-zinc-400 border border-white/5">
                           {formatCompact(item.totalStreams)} Spotify
                         </div>
                         <div className="px-2.5 py-1 bg-white/5 rounded-full text-[9px] font-bold text-zinc-400 border border-white/5">
                           {formatCompact(item.totalAppleMusicStreams)} Apple
                         </div>
                         <div className="px-2.5 py-1 bg-white/5 rounded-full text-[9px] font-bold text-zinc-400 border border-white/5">
                           {formatCompact(item.totalYoutubeMusicStreams)} YouTube
                         </div>
                         <div className="px-2.5 py-1 bg-white/5 rounded-full text-[9px] font-bold text-zinc-400 border border-white/5">
                           {formatCompact(item.totalAmazonMusicStreams)} Amazon
                         </div>
                         <div className="px-2.5 py-1 bg-white/5 rounded-full text-[9px] font-bold text-zinc-400 border border-white/5">
                           {formatCompact(item.totalSoundCloudStreams)} SoundCloud
                         </div>
                         <div className="px-2.5 py-1 bg-white/5 rounded-full text-[9px] font-bold text-zinc-400 border border-white/5">
                           {formatCompact(item.totalItunesSales)} iTunes
                         </div>
                         {item.songs.some(s => s.status === 'Released') && (
                           <button
                             onClick={() => setScreenshotItem(item)}
                             className="px-2.5 py-1 bg-[#1ed760]/15 hover:bg-[#1ed760] text-[#1ed760] hover:text-black rounded-full text-[9px] font-black uppercase tracking-wider border border-[#1ed760]/30 transition-all flex items-center gap-1"
                           >
                             <BarChart3 size={10} />
                             Spotify Card
                           </button>
                         )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Spotify Streams Screenshot Feed View */}
          {viewMode === 'spotify' && (
            <div className="space-y-5 pb-12">
              {items
                .filter(item => item.songs.some(s => s.status === 'Released'))
                .map(item => (
                  <SpotifyStreamScreenshotCard
                    key={item.id}
                    title={item.title}
                    coverArt={item.coverArt}
                    songs={item.songs}
                    artist={artist}
                  />
                ))}
            </div>
          )}

          {/* Live Era Overview Section (Albums, EPs & Singles + PNG Download) */}
          {viewMode === 'era' && (
            <DiscographyEraOverview artist={artist} />
          )}
          
          {viewMode !== 'era' && items.length === 0 && (
            <div className="py-20 flex flex-col items-center justify-center text-zinc-600 space-y-4 border-2 border-dashed border-white/5 rounded-3xl">
              <Icons.Music />
              <p className="text-xs font-black uppercase tracking-widest">No releases found</p>
            </div>
          )}
        </div>
      </div>

      {/* Virtual Plaque Viewer Modal */}
      {plaqueItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/90 backdrop-blur-xl animate-in fade-in duration-300">
          <button 
            onClick={() => setPlaqueItem(null)}
            className="absolute top-4 right-4 p-3 bg-white/10 hover:bg-white/20 rounded-full transition-colors text-white z-20"
          >
            <Icons.Close />
          </button>
          
          <div className="w-full max-w-[390px] aspect-[3/4] bg-[#111] rounded-sm border-4 border-zinc-800 shadow-[0_0_80px_rgba(0,0,0,0.8)] relative overflow-hidden flex flex-col items-center justify-center p-6">
            {/* Plaque Texture/Reflection */}
            <div className="absolute inset-0 bg-gradient-to-br from-white/5 via-transparent to-black/50 pointer-events-none" />
            <div className="absolute inset-0 opacity-20 bg-[url('https://www.transparenttextures.com/patterns/brushed-alum.png')] pointer-events-none mix-blend-overlay" />
            
            <div className="relative z-10 flex flex-col items-center text-center space-y-5 w-full">
              <div className="w-36 h-36 shadow-2xl border border-white/10">
                {plaqueItem.coverArt ? (
                  <img src={plaqueItem.coverArt} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full bg-zinc-900 flex items-center justify-center"><Icons.Music /></div>
                )}
              </div>
              
              <div className="space-y-3">
                <div className="w-12 h-12 mx-auto bg-zinc-200 rounded-full flex items-center justify-center text-black shadow-[0_0_30px_rgba(255,255,255,0.2)]">
                  <Icons.Award />
                </div>
                
                <div>
                  <h2 className="text-xl font-black tracking-tighter uppercase">{plaqueItem.title}</h2>
                  <p className="text-base font-serif italic text-zinc-400 mt-1">{artist.name}</p>
                </div>
                
                <div className="pt-4 border-t border-white/10 w-5/6 mx-auto">
                  <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-500">
                    Presented to commemorate RIAA certification of
                  </p>
                  <p className="text-lg font-black uppercase tracking-widest mt-1.5 text-amber-500">
                    {plaqueItem.certification}
                  </p>
                  <p className="text-[10px] font-bold uppercase tracking-widest text-zinc-600 mt-2">
                    {formatCompact(plaqueItem.units)} Units • {plaqueItem.type}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Change Cover Modal for Albums and EPs (both released and scheduled) */}
      {editingCoverProject && (
        <ChangeCoverModal
          isOpen={!!editingCoverProject}
          onClose={() => setEditingCoverProject(null)}
          projectTitle={editingCoverProject.title}
          currentCover={editingCoverProject.cover}
          isScheduled={editingCoverProject.isScheduled}
          releaseType={editingCoverProject.type || 'Album / EP'}
          onSave={(newCoverUrl) => {
            handleSaveCover(newCoverUrl);
            setEditingCoverProject(null);
          }}
        />
      )}

      {/* Hidden Audio Element for Discography playback */}
      <audio ref={discAudioRef} preload="auto" />

      {/* Floating Mini Player for Discography Audio */}
      {activeAudioSong && (
        <div className="fixed bottom-3 left-1/2 -translate-x-1/2 w-[calc(100%-24px)] max-w-[406px] z-40 bg-zinc-950/95 border border-white/20 rounded-2xl shadow-2xl backdrop-blur-xl p-3 animate-in slide-in-from-bottom-4 duration-300">
          <div className="flex items-center justify-between gap-3 mb-2.5">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-lg overflow-hidden bg-zinc-900 border border-white/10 shrink-0 relative">
                {activeAudioSong.coverArt || artist.profilePic ? (
                  <img src={activeAudioSong.coverArt || artist.profilePic} alt={activeAudioSong.title} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-zinc-500"><Icons.Music size={16} /></div>
                )}
                {isPlayingAudio && (
                  <div className="absolute inset-0 bg-indigo-900/40 flex items-center justify-center">
                    <span className="w-2 h-2 rounded-full bg-indigo-400 animate-ping" />
                  </div>
                )}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h4 className="text-xs font-bold text-white truncate">{activeAudioSong.title}</h4>
                  <span className="px-1.5 py-0.2 bg-indigo-500/20 text-indigo-300 text-[8px] font-black uppercase tracking-wider rounded border border-indigo-500/30">
                    Audio Preview
                  </span>
                </div>
                <p className="text-[10px] text-zinc-400 truncate">
                  {artist.name} {activeAudioSong.audioFileName ? `• ${activeAudioSong.audioFileName}` : ''}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                onClick={() => setSelectedAudioSong(activeAudioSong)}
                className="px-2 py-1 text-[9px] font-black uppercase tracking-wider text-zinc-300 hover:text-white bg-white/5 hover:bg-white/10 rounded-md border border-white/10 transition-colors flex items-center gap-1"
                title="Manage audio file"
              >
                <FileAudio size={10} /> Change
              </button>
              <button
                onClick={() => {
                  if (discAudioRef.current) discAudioRef.current.pause();
                  setActiveAudioSong(null);
                  setIsPlayingAudio(false);
                }}
                className="p-1.5 text-zinc-500 hover:text-white hover:bg-white/10 rounded-full transition-colors"
                title="Close player"
              >
                <X size={14} />
              </button>
            </div>
          </div>

          {/* Scrubber Slider */}
          <div className="space-y-1">
            <input
              type="range"
              min={0}
              max={audioDuration || 100}
              step={0.1}
              value={audioCurrentTime}
              onChange={(e) => {
                const val = parseFloat(e.target.value);
                setAudioCurrentTime(val);
                if (discAudioRef.current) discAudioRef.current.currentTime = val;
              }}
              className="w-full h-1 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-indigo-500"
            />
            <div className="flex items-center justify-between text-[9px] font-mono text-zinc-500">
              <span>{formatAudioTime(audioCurrentTime)}</span>
              <span>{formatAudioTime(audioDuration)}</span>
            </div>
          </div>

          {/* Controls: Play/Pause and Volume */}
          <div className="flex items-center justify-between pt-2 border-t border-white/5">
            <div className="flex items-center gap-3">
              <button
                onClick={() => handleTogglePlaySong(activeAudioSong)}
                className="w-8 h-8 rounded-full bg-white hover:bg-zinc-200 text-black flex items-center justify-center transition-all hover:scale-105 shadow-md"
              >
                {isPlayingAudio ? (
                  <Pause size={14} className="fill-current" />
                ) : (
                  <Play size={14} className="fill-current ml-0.5" />
                )}
              </button>
              <span className="text-[10px] text-zinc-400 font-medium">
                {isPlayingAudio ? 'Now Playing' : 'Paused'}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  const newMuted = !audioIsMuted;
                  setAudioIsMuted(newMuted);
                  if (discAudioRef.current) {
                    discAudioRef.current.volume = newMuted ? 0 : audioVolume;
                  }
                }}
                className="text-zinc-400 hover:text-white transition-colors"
              >
                {audioIsMuted || audioVolume === 0 ? <VolumeX size={14} /> : <Volume2 size={14} />}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={audioIsMuted ? 0 : audioVolume}
                onChange={(e) => {
                  const val = parseFloat(e.target.value);
                  setAudioVolume(val);
                  setAudioIsMuted(false);
                  if (discAudioRef.current) discAudioRef.current.volume = val;
                }}
                className="w-16 h-1 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-indigo-500"
              />
            </div>
          </div>
        </div>
      )}

      {/* Song Audio Management Modal */}
      {selectedAudioSong && (
        <SongAudioModal
          isOpen={!!selectedAudioSong}
          song={selectedAudioSong}
          onClose={() => setSelectedAudioSong(null)}
          onSaveAudio={handleSaveSongAudio}
        />
      )}

      {/* Spotify Streams Screenshot Modal */}
      {screenshotItem && (
        <div
          onClick={() => setScreenshotItem(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/90 backdrop-blur-xl animate-in fade-in duration-200 overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[430px] relative my-auto"
          >
            <SpotifyStreamScreenshotCard
              title={screenshotItem.title}
              coverArt={screenshotItem.coverArt}
              songs={screenshotItem.songs}
              artist={artist}
              topRightAction={
                <button
                  onClick={() => setScreenshotItem(null)}
                  className="p-2 bg-white/10 hover:bg-white/20 rounded-full transition-colors text-white"
                  title="Close"
                >
                  <X size={16} />
                </button>
              }
            />
          </div>
        </div>
      )}
      </div>
    </div>
  );
};

export default DiscographyApp;
