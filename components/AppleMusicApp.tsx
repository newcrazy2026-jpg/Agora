import React, { useMemo, useState } from 'react';
import { 
  ChevronLeft, 
  ChevronRight, 
  MoreHorizontal, 
  Share2, 
  Play, 
  Pause, 
  Shuffle, 
  Plus, 
  Check, 
  Music, 
  Radio, 
  Home, 
  Compass, 
  BarChart2, 
  Search, 
  SkipForward, 
  Sparkles,
  Sliders,
  X,
  Volume2,
  Star,
  ChevronDown,
  ChevronUp,
  MapPin
} from 'lucide-react';
import { ArtistProfile, ReleaseType, Song, Genre, Gender } from '../types';
import { Icons, MONTHS, REAL_ARTISTS, POP_BASE_AVATAR, getSongCoverArt, APPLE_MUSIC_TWEET_LOGO, getAIChartCoverArt } from '../constants';
import AppleMusicChartsApp from './AppleMusicChartsApp';
import { isSameArtistName } from '../src/utils/aiChartEngine';

interface AppleMusicAppProps {
  artist: ArtistProfile;
  onUpdateArtist?: (updated: ArtistProfile) => void;
  onBack: () => void;
}

interface ProjectGroup {
  id: string;
  title: string;
  songs: Song[];
  coverArt?: string;
  releaseDate?: { day: number; month: number; year: number };
  releaseType: ReleaseType;
}

const AppleMusicApp: React.FC<AppleMusicAppProps> = ({ artist, onUpdateArtist, onBack }) => {
  // Navigation & View state
  const [viewingProject, setViewingProject] = useState<ProjectGroup | null>(null);
  const [activeTab, setActiveTab] = useState<'listenNow' | 'browse' | 'radio' | 'charts' | 'search'>('listenNow');
  
  // Audio playback state
  const [playingSong, setPlayingSong] = useState<Song | null>(null);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isShuffle, setIsShuffle] = useState<boolean>(false);
  
  // UI toggles & Modals
  const [artistScrollY, setArtistScrollY] = useState<number>(0);
  const [isBioExpanded, setIsBioExpanded] = useState<boolean>(false);
  const [isAlbumBlurbExpanded, setIsAlbumBlurbExpanded] = useState<boolean>(false);
  const [isEditorBoxOpen, setIsEditorBoxOpen] = useState<boolean>(true);
  const [addedSongIds, setAddedSongIds] = useState<Set<string>>(() => new Set());
  const [activePlaylistModal, setActivePlaylistModal] = useState<{
    id: string;
    title: string;
    subtitle: string;
    description: string;
    gradientClass: string;
    coverArt?: string;
    songs: Song[];
    tourInfo?: string;
  } | null>(null);
  const [selectedSimilarArtist, setSelectedSimilarArtist] = useState<(typeof REAL_ARTISTS)[number] | null>(null);
  const [showActionSheet, setShowActionSheet] = useState<boolean>(false);
  const [showFidelityModal, setShowFidelityModal] = useState<boolean>(false);
  const [selectedFidelityTab, setSelectedFidelityTab] = useState<'all' | 'adm' | 'dolby' | 'lossless'>('all');
  const [showEditorNotesModal, setShowEditorNotesModal] = useState<boolean>(false);
  const [editingNotesText, setEditingNotesText] = useState<string>('');
  const [showToast, setShowToast] = useState<string | null>(null);

  const isFavorite = Boolean(artist.appleMusicFavorite);

  const handleToggleFavorite = () => {
    const nextFav = !isFavorite;
    if (onUpdateArtist) {
      onUpdateArtist({ ...artist, appleMusicFavorite: nextFav });
    }
    triggerToast(nextFav ? `Favorited ${artist.name}` : `Removed ${artist.name} from Favorites`);
  };

  const handleToggleAddSong = (song: Song) => {
    setAddedSongIds(prev => {
      const next = new Set(prev);
      if (next.has(song.id)) {
        next.delete(song.id);
        triggerToast(`Removed "${song.title}" from Library`);
      } else {
        next.add(song.id);
        triggerToast(`Added "${song.title}" to Library`);
      }
      return next;
    });
  };

  const triggerToast = (msg: string) => {
    setShowToast(msg);
    setTimeout(() => setShowToast(null), 2500);
  };

  const formatNumber = (num: number) => {
    if (num === undefined || num === null) return '0';
    if (num >= 1000000) return (num / 1000000).toFixed(1).replace(/\.0$/, '') + 'M';
    if (num >= 1000) return (num / 1000).toFixed(1).replace(/\.0$/, '') + 'K';
    return num.toLocaleString();
  };

  // Released and sorted songs
  const releasedSongs = useMemo(() => {
    return (artist.songs || []).filter(s => s.status === 'Released');
  }, [artist.songs]);

  // Top Songs sorted by Apple Music streams
  const topSongs = useMemo(() => {
    return [...releasedSongs]
      .sort((a, b) => (b.appleMusicStreams || 0) - (a.appleMusicStreams || 0))
      .slice(0, 20);
  }, [releasedSongs]);

  // Group top songs into columns of 4 for Apple Music horizontal carousel
  const topSongColumns = useMemo(() => {
    const cols: Song[][] = [];
    for (let i = 0; i < topSongs.length; i += 4) {
      cols.push(topSongs.slice(i, i + 4));
    }
    return cols;
  }, [topSongs]);

  // Projects grouped by projectTitle or single title
  const projects = useMemo(() => {
    const groups: Record<string, Song[]> = {};
    releasedSongs.forEach(s => {
      const key = s.projectTitle || s.title;
      if (!groups[key]) groups[key] = [];
      groups[key].push(s);
    });

    return Object.entries(groups).map(([title, songs]) => ({
      id: songs[0].id,
      title,
      songs: songs.sort((a, b) => (a.trackNumber || 0) - (b.trackNumber || 0)),
      coverArt: songs[0].coverArt || songs[0].originalCoverArt || getSongCoverArt(songs[0].title, undefined, artist.name),
      releaseDate: songs[0].releaseDate,
      releaseType: songs[0].releaseType
    })).sort((a, b) => {
      const dateA = a.releaseDate ? a.releaseDate.year * 10000 + a.releaseDate.month * 100 + a.releaseDate.day : 0;
      const dateB = b.releaseDate ? b.releaseDate.year * 10000 + b.releaseDate.month * 100 + b.releaseDate.day : 0;
      return dateB - dateA;
    });
  }, [releasedSongs, artist.name]);

  const liveAlbums = useMemo(() => {
    return projects.filter(p =>
      p.releaseType === ReleaseType.LIVE_ALBUM ||
      p.title.toLowerCase().includes('live from') ||
      p.title.toLowerCase().includes('live at') ||
      p.title.toLowerCase().includes('(live)')
    );
  }, [projects]);

  const compilations = useMemo(() => {
    return projects.filter(p =>
      p.releaseType === ReleaseType.COMPILATION ||
      p.title.toLowerCase().includes('greatest hits') ||
      p.title.toLowerCase().includes('anthology') ||
      p.title.toLowerCase().includes('collection') ||
      p.title.toLowerCase().includes('essentials')
    );
  }, [projects]);

  const albums = useMemo(() => {
    const liveIds = new Set(liveAlbums.map(a => a.id));
    const compIds = new Set(compilations.map(a => a.id));
    return projects.filter(p =>
      !liveIds.has(p.id) &&
      !compIds.has(p.id) &&
      (
        p.releaseType === ReleaseType.ALBUM ||
        p.releaseType === ReleaseType.DELUXE ||
        (p.releaseType === ReleaseType.EP && p.songs.length > 3) ||
        p.songs.length > 2
      )
    );
  }, [projects, liveAlbums, compilations]);

  const essentialAlbums = useMemo(() => {
    if (albums.length === 0) return [];
    return [...albums]
      .sort((a, b) => {
        const streamsA = a.songs.reduce((acc, s) => acc + (s.appleMusicStreams || 0), 0);
        const streamsB = b.songs.reduce((acc, s) => acc + (s.appleMusicStreams || 0), 0);
        return streamsB - streamsA;
      })
      .slice(0, 3);
  }, [albums]);

  const singlesAndEPs = useMemo(() => {
    const albumIds = new Set(albums.map(a => a.id));
    const liveIds = new Set(liveAlbums.map(a => a.id));
    const compIds = new Set(compilations.map(a => a.id));
    const list = [...projects.filter(p =>
      !albumIds.has(p.id) &&
      !liveIds.has(p.id) &&
      !compIds.has(p.id) &&
      (p.releaseType === ReleaseType.SINGLE ||
        p.releaseType === ReleaseType.EP ||
        p.songs.length <= 2)
    )];

    releasedSongs.forEach(s => {
      if ((s.wasSingle || s.releaseType === ReleaseType.ALBUM_SINGLE) && s.projectTitle && !list.some(p => p.id === s.id || (p.songs.length === 1 && p.songs[0].id === s.id))) {
        list.push({
          id: s.id,
          title: s.title,
          songs: [s],
          coverArt: s.coverArt || s.originalCoverArt || getSongCoverArt(s.title, undefined, artist.name),
          releaseDate: s.postReleaseSingleDate || s.releaseDate,
          releaseType: ReleaseType.SINGLE
        });
      }
    });

    return list.sort((a, b) => {
      const dateA = a.releaseDate ? a.releaseDate.year * 10000 + a.releaseDate.month * 100 + a.releaseDate.day : 0;
      const dateB = b.releaseDate ? b.releaseDate.year * 10000 + b.releaseDate.month * 100 + b.releaseDate.day : 0;
      return dateB - dateA;
    });
  }, [projects, albums, liveAlbums, compilations, releasedSongs, artist.name]);

  // Latest release item
  const latestRelease = useMemo(() => {
    return projects[0] || null;
  }, [projects]);

  const activeTour = useMemo(() => {
    const tours = artist.tours || [];
    return tours.find(t => t.status === 'Active') || tours.find(t => t.status === 'Planning') || tours[0] || null;
  }, [artist.tours]);

  const setListSongs = useMemo(() => {
    if (activeTour?.setlist && activeTour.setlist.length > 0) {
      const mapped = activeTour.setlist
        .map(id => releasedSongs.find(s => s.id === id))
        .filter((s): s is Song => Boolean(s));
      if (mapped.length > 0) return mapped;
    }
    return topSongs.slice(0, 12);
  }, [activeTour, releasedSongs, topSongs]);

  const careerStartYear = useMemo(() => {
    const years = releasedSongs
      .map(s => s.releaseDate?.year)
      .filter((y): y is number => typeof y === 'number' && y > 1950);
    return years.length > 0 ? Math.min(...years) : artist.currentYear;
  }, [releasedSongs, artist.currentYear]);

  const decadeActiveLabel = useMemo(() => {
    const decade = Math.floor(careerStartYear / 10) * 10;
    const endDecade = Math.floor(artist.currentYear / 10) * 10;
    return decade === endDecade ? `${decade}s` : `${decade}s – ${endDecade}s`;
  }, [careerStartYear, artist.currentYear]);

  const hasMotionHero = useMemo(() => {
    return releasedSongs.some(s => Boolean(s.appleMusicMotionCover) || Boolean(s.spatialAudioDolbyAtmos));
  }, [releasedSongs]);

  const getProjectAudioBadges = (project: ProjectGroup) => {
    const hasAtmos = project.songs.some(s =>
      Boolean(s.spatialAudioDolbyAtmos) ||
      s.studioTier === 'TopTier' ||
      s.studioTier === 'Top Tier Studio ($5,000)' ||
      s.studioTier === 'Commercial' ||
      s.studioTier === 'Legendary'
    );
    const hasAdm = project.songs.some(s =>
      Boolean(s.appleDigitalMaster) ||
      s.studioTier === 'Indie' ||
      s.studioTier === 'Indie Studio ($1,200)' ||
      s.studioTier === 'Commercial' ||
      s.studioTier === 'TopTier' ||
      s.studioTier === 'Top Tier Studio ($5,000)' ||
      s.studioTier === 'Legendary'
    );
    const losslessTier = project.songs.find(s => s.losslessTier)?.losslessTier || 'Lossless';
    return {
      dolbyAtmos: hasAtmos,
      spatialAudio: hasAtmos,
      appleDigitalMaster: hasAdm,
      lossless: losslessTier
    };
  };

  // Similar artists pool
  const similarArtists = useMemo(() => {
    return [...REAL_ARTISTS]
      .filter(a => !isSameArtistName(a.name, artist.name))
      .slice(0, 8);
  }, [artist.name]);

  // Appears On (collaborations and features)
  const appearsOnSongs = useMemo(() => {
    return releasedSongs.filter(s => 
      s.isPlayerFeature || 
      (s.featuredArtists && s.featuredArtists.length > 0) || 
      (s.collabAlbumArtists && s.collabAlbumArtists.length > 0) || 
      s.title.includes('feat.') || 
      s.title.includes('ft.')
    );
  }, [releasedSongs]);

  // Videos list
  const musicVideos = useMemo(() => {
    if (artist.youtubeVideos && artist.youtubeVideos.length > 0) {
      return artist.youtubeVideos;
    }
    // Fallback generated video items from top singles
    return releasedSongs.slice(0, 4).map((s, idx) => ({
      id: `mv-${s.id}-${idx}`,
      title: s.title,
      thumbnail: s.coverArt || s.originalCoverArt || artist.profilePic || artist.headerPic,
      views: (s.appleMusicStreams || 10000) * 2,
      releaseDay: s.releaseDate?.day || 1,
      type: 'Official Music Video' as const
    }));
  }, [artist.youtubeVideos, releasedSongs, artist.profilePic, artist.headerPic]);

  // Calculate Birthdate
  const birthYear = artist.currentYear - artist.age;
  const birthMonthName = MONTHS[artist.birthMonth || 9] || 'October';
  const birthDayNumber = artist.birthDay || 6;

  // City & Country string
  const artistLocation = useMemo(() => {
    if (artist.originCountry === 'United States' || artist.originCountry === 'USA' || !artist.originCountry) {
      return `${artist.gender === Gender.FEMALE ? 'Atlanta, GA' : 'New York, NY'}, United States`;
    }
    return `${artist.originCountry}`;
  }, [artist.originCountry, artist.gender]);

  // Play / Toggle song
  const handleTogglePlaySong = (song: Song) => {
    if (playingSong?.id === song.id) {
      setIsPlaying(!isPlaying);
    } else {
      setPlayingSong(song);
      setIsPlaying(true);
    }
  };

  const handlePlayProject = (project: ProjectGroup) => {
    if (project.songs.length > 0) {
      const first = isShuffle ? project.songs[Math.floor(Math.random() * project.songs.length)] : project.songs[0];
      setPlayingSong(first);
      setIsPlaying(true);
    }
  };

  // Editorial blurb generator
  const getProjectEditorialBlurb = (project: ProjectGroup) => {
    const customNote = project.songs.find(s => s.editorsNotes)?.editorsNotes;
    if (customNote) return customNote;

    const genre = project.songs[0]?.genre || artist.mainGenre || 'Pop';
    const standout = project.songs.slice(0, 2).map(s => `“${s.title}”`).join(' and ');

    return `With ${project.title}, ${artist.name} inaugurates a career-defining era of modern ${genre.toLowerCase()}. Anchored by bold melodic phrasing and pristine Spatial Audio engineering, standout moments like ${standout || 'its lead tracks'} demonstrate an artist operating at the absolute peak of their creative confidence. Available in high-definition Spatial Audio with Dolby Atmos and Apple Lossless.`;
  };

  const handleSaveEditorialNote = (projectId: string, noteText: string) => {
    if (!onUpdateArtist) return;
    const updatedSongs = (artist.songs || []).map(s => {
      const match = (s.projectTitle || s.title) === projectId;
      if (match) {
        return { ...s, editorsNotes: noteText };
      }
      return s;
    });
    onUpdateArtist({ ...artist, songs: updatedSongs });
    setShowEditorNotesModal(false);
    triggerToast("Apple Music Editors' Notes updated!");
  };

  // Format release date nicely: e.g. "Jun 6, 2025" or "June 6, 2025"
  const formatReleaseDateShort = (date?: { day: number; month: number; year: number }) => {
    if (!date) return '2025';
    const monthStr = MONTHS[date.month]?.substring(0, 3).toUpperCase() || 'JAN';
    return `${monthStr} ${date.day}, ${date.year}`;
  };

  const formatReleaseDateLong = (date?: { day: number; month: number; year: number }) => {
    if (!date) return 'June 6, 2025';
    const monthStr = MONTHS[date.month] || 'June';
    return `${monthStr} ${date.day}, ${date.year}`;
  };

  // Apple Music Charts are rendered by AppleMusicChartsApp (no city charts or stream counts)

  return (
    <div className="h-full w-full bg-[#000000] text-white flex flex-col font-sans select-none overflow-hidden relative">
      {/* Toast Notification */}
      {showToast && (
        <div className="absolute top-12 left-1/2 -translate-x-1/2 z-[300] px-4 py-2 rounded-full bg-white/90 text-black text-xs font-bold shadow-2xl backdrop-blur-md animate-in fade-in slide-in-from-top-3">
          {showToast}
        </div>
      )}

      {/* Main Mobile Screen Frame */}
      <div className="flex-1 w-full max-w-[430px] mx-auto bg-[#000000] flex flex-col relative overflow-hidden shadow-2xl border-x border-zinc-900/60">
        


        {/* ======================================================== */}
        {/* SUB-VIEW: ALBUM / SINGLE DETAIL PAGE (Images 1, 9, 10, 11, 13) */}
        {/* ======================================================== */}
        {viewingProject ? (
          <div className="flex-1 overflow-y-auto relative custom-scroll pb-28">
            {/* Ambient Blurred Background (Matches Artwork) */}
            <div 
              className="absolute inset-0 h-[560px] bg-cover bg-center opacity-40 blur-[90px] scale-125 pointer-events-none"
              style={{ backgroundImage: `url(${viewingProject.coverArt || POP_BASE_AVATAR})` }}
            />
            <div className="absolute inset-0 h-[560px] bg-gradient-to-b from-black/20 via-black/60 to-[#000000] pointer-events-none" />

            {/* Top Navigation */}
            <div className="sticky top-0 z-30 flex items-center justify-between px-4 py-2.5 backdrop-blur-md bg-black/20">
              <button 
                onClick={() => setViewingProject(null)}
                className="w-9 h-9 rounded-full bg-black/40 backdrop-blur-md border border-white/10 flex items-center justify-center text-white active:scale-90 transition-transform"
              >
                <ChevronLeft size={22} className="-ml-0.5" />
              </button>

              <div className="flex items-center gap-2">
                <button 
                  onClick={() => triggerToast("Shared to Messages!")}
                  className="w-9 h-9 rounded-full bg-black/40 backdrop-blur-md border border-white/10 flex items-center justify-center text-white active:scale-90 transition-transform"
                >
                  <Share2 size={16} />
                </button>
                <button 
                  onClick={() => setShowActionSheet(true)}
                  className="w-9 h-9 rounded-full bg-black/40 backdrop-blur-md border border-white/10 flex items-center justify-center text-white active:scale-90 transition-transform"
                >
                  <MoreHorizontal size={18} />
                </button>
              </div>
            </div>

            {/* Project Header Info */}
            {(() => {
              const badges = getProjectAudioBadges(viewingProject);
              const projectIsExplicit = viewingProject.songs.some(s => s.isExplicit);
              return (
                <div className="px-6 pt-2 pb-6 flex flex-col items-center text-center relative z-10 space-y-4">
                  {/* Large Cover Art with Rounded Corners */}
                  <div className="w-56 h-56 sm:w-60 sm:h-60 rounded-2xl overflow-hidden shadow-[0_20px_50px_rgba(0,0,0,0.9)] border border-white/10 bg-zinc-900 shrink-0 relative">
                    <img 
                      src={viewingProject.coverArt || POP_BASE_AVATAR} 
                      alt={viewingProject.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover" 
                    />
                    {viewingProject.songs.some(s => s.appleMusicMotionCover) && (
                      <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full bg-black/70 backdrop-blur-md border border-white/20 text-[9px] font-bold text-white flex items-center gap-1">
                        <Sparkles size={10} className="text-[#fa2d48]" /> Motion Art
                      </span>
                    )}
                  </div>

                  {/* Title, Artist & Audio Fidelity Badges */}
                  <div className="space-y-1.5">
                    <h1 className="text-2xl font-black text-white tracking-tight flex items-center justify-center gap-1.5">
                      <span>{viewingProject.title}</span>
                      {projectIsExplicit && <Icons.Explicit size={14} className="text-zinc-400 shrink-0" />}
                    </h1>
                    <p 
                      onClick={() => setViewingProject(null)}
                      className="text-base font-bold text-[#fa2d48] active:opacity-70 cursor-pointer"
                    >
                      {artist.name}
                    </p>
                    <p className="text-[11px] font-semibold text-zinc-400 tracking-wide uppercase">
                      {viewingProject.songs[0]?.genre || artist.mainGenre} · {viewingProject.releaseDate?.year || artist.currentYear}
                    </p>

                    {/* Real Apple Music Audio Quality & Mastering Badges Row */}
                    <div
                      onClick={() => setShowFidelityModal(true)}
                      className="flex items-center justify-center gap-1.5 flex-wrap pt-1 cursor-pointer"
                    >
                      {badges.dolbyAtmos && (
                        <span className="px-2 py-0.5 rounded-md bg-white/10 border border-white/15 text-[10px] font-bold text-zinc-200 flex items-center gap-1">
                          <span>🎧</span> Dolby Atmos
                        </span>
                      )}
                      {badges.spatialAudio && (
                        <span className="px-2 py-0.5 rounded-md bg-cyan-500/15 border border-cyan-400/30 text-[10px] font-bold text-cyan-200">
                          Spatial Audio
                        </span>
                      )}
                      <span className="px-2 py-0.5 rounded-md bg-white/10 border border-white/15 text-[10px] font-bold text-zinc-200">
                         {badges.lossless}
                      </span>
                      {badges.appleDigitalMaster && (
                        <span className="px-2 py-0.5 rounded-md bg-white/10 border border-white/15 text-[10px] font-bold text-zinc-200">
                           Digital Master
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Action Buttons Row (Shuffle, Play, Plus) */}
                  <div className="flex items-center justify-center gap-3 w-full pt-1">
                    <button 
                      onClick={() => {
                        setIsShuffle(!isShuffle);
                        triggerToast(isShuffle ? "Shuffle Off" : "Shuffle On");
                      }}
                      className={`w-11 h-11 rounded-full flex items-center justify-center transition-all ${
                        isShuffle ? 'bg-[#fa2d48] text-white' : 'bg-white/15 text-white active:bg-white/25'
                      }`}
                    >
                      <Shuffle size={18} />
                    </button>

                    <button 
                      onClick={() => handlePlayProject(viewingProject)}
                      className="flex-1 max-w-[200px] h-11 bg-white text-black font-black text-sm rounded-full flex items-center justify-center gap-2 shadow-xl hover:bg-zinc-200 active:scale-95 transition-transform"
                    >
                      <Play size={16} fill="currentColor" /> Play
                    </button>

                    <button 
                      onClick={() => triggerToast("Added to Apple Music Library")}
                      className="w-11 h-11 rounded-full bg-white/15 flex items-center justify-center text-white active:bg-white/25 transition-all"
                    >
                      <Plus size={20} />
                    </button>
                  </div>

                  {/* Collapsible "From the Editor" Review Card */}
                  <div className="text-left w-full rounded-2xl bg-white/[0.04] border border-white/10 p-3.5 mt-1">
                    <div className="flex items-center justify-between gap-2">
                      <button
                        onClick={() => setIsEditorBoxOpen(!isEditorBoxOpen)}
                        className="flex items-center gap-1.5 text-left flex-1"
                      >
                        <span className="text-[11px] font-black uppercase tracking-wider text-zinc-300">From the Editor</span>
                        {isEditorBoxOpen ? <ChevronUp size={14} className="text-zinc-400" /> : <ChevronDown size={14} className="text-zinc-400" />}
                      </button>
                      {onUpdateArtist && (
                        <button
                          onClick={() => {
                            setEditingNotesText(getProjectEditorialBlurb(viewingProject));
                            setShowEditorNotesModal(true);
                          }}
                          className="text-[10px] font-bold text-[#fa2d48] hover:underline"
                        >
                          Edit
                        </button>
                      )}
                    </div>
                    {isEditorBoxOpen && (
                      <div className="pt-2">
                        <p className={`text-xs text-zinc-300 leading-relaxed font-medium ${isAlbumBlurbExpanded ? '' : 'line-clamp-3'}`}>
                          {getProjectEditorialBlurb(viewingProject)}
                        </p>
                        <button 
                          onClick={() => setIsAlbumBlurbExpanded(!isAlbumBlurbExpanded)}
                          className="text-[10px] font-black uppercase text-zinc-400 mt-1.5 hover:text-white"
                        >
                          {isAlbumBlurbExpanded ? 'LESS' : 'MORE'}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })()}

            {/* Tracklist Rows */}
            <div className="px-4 divide-y divide-white/5 relative z-10">
              {viewingProject.songs.map((song, idx) => {
                const trackNum = song.trackNumber || (idx + 1);
                const isCurrentlyPlaying = playingSong?.id === song.id && isPlaying;
                const isSingleRelease = viewingProject.releaseType === ReleaseType.SINGLE || 
                                        viewingProject.songs.length === 1 ||
                                        song.releaseType === ReleaseType.SINGLE;

                return (
                  <div 
                    key={song.id}
                    onClick={() => handleTogglePlaySong(song)}
                    className="py-3 flex items-center justify-between group active:bg-white/5 px-2 rounded-lg transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-3.5 min-w-0 flex-1 pr-2">
                      {/* Track number with active indicator dot (omitted for single releases) */}
                      {!isSingleRelease ? (
                        <div className="w-5 flex items-center justify-center shrink-0">
                          {isCurrentlyPlaying ? (
                            <span className="w-2 h-2 rounded-full bg-[#fa2d48] animate-pulse" />
                          ) : (
                            <span className="text-sm font-semibold text-zinc-400 tabular-nums">{trackNum}</span>
                          )}
                        </div>
                      ) : isCurrentlyPlaying ? (
                        <div className="w-3 flex items-center justify-center shrink-0">
                          <span className="w-2 h-2 rounded-full bg-[#fa2d48] animate-pulse" />
                        </div>
                      ) : null}

                      <div className="min-w-0 flex-1">
                        <h4 className={`text-sm font-bold truncate flex items-center gap-1.5 ${
                          isCurrentlyPlaying ? 'text-[#fa2d48]' : 'text-white'
                        }`}>
                          <span className="truncate">{song.title}</span>
                          {song.isExplicit && <Icons.Explicit size={11} className="text-zinc-500 shrink-0" />}
                        </h4>
                        {(song.featuredArtists?.length || song.primaryArtist) && (
                          <p className="text-[11px] text-zinc-500 truncate font-medium">
                            feat. {song.featuredArtists?.length ? song.featuredArtists.join(', ') : song.primaryArtist}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <span className="text-xs text-zinc-500 font-mono">
                        {song.duration || '3:20'}
                      </span>
                      <button 
                        onClick={(e) => {
                          e.stopPropagation();
                          setShowActionSheet(true);
                        }}
                        className="p-1 text-zinc-400 hover:text-white active:scale-90"
                      >
                        <MoreHorizontal size={18} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Album Bottom Metadata */}
            <div className="px-6 pt-8 pb-4 space-y-2 text-xs text-zinc-500 font-medium relative z-10 border-t border-white/5 mt-6">
              <p className="text-zinc-400 font-semibold">{formatReleaseDateLong(viewingProject.releaseDate)}</p>
              <p>{viewingProject.songs.length} {viewingProject.songs.length === 1 ? 'song' : 'songs'}, ~{Math.floor(viewingProject.songs.length * 3.4)} minutes</p>
              <p className="text-[11px] leading-relaxed text-zinc-500">
                ℗ {viewingProject.releaseDate?.year || artist.currentYear} {artist.recordLabel || 'Independent'}, under exclusive license to Apple Music
              </p>
              <div className="pt-2">
                <button 
                  onClick={() => triggerToast("Opening in iTunes Store...")}
                  className="text-xs font-bold text-white hover:underline flex items-center gap-1"
                >
                  Buy on iTunes Store ›
                </button>
              </div>
            </div>

            {/* Music Videos inside Album */}
            {musicVideos.length > 0 && (
              <div className="px-6 pt-6 space-y-3 relative z-10">
                <h3 className="text-lg font-black text-white tracking-tight">Music Videos</h3>
                <div className="flex gap-3 overflow-x-auto custom-scroll pb-2 -mx-6 px-6">
                  {musicVideos.slice(0, 3).map(mv => (
                    <div key={mv.id} className="w-56 shrink-0 space-y-1.5 cursor-pointer">
                      <div className="aspect-video rounded-xl overflow-hidden bg-zinc-900 border border-white/10 relative">
                        <img src={mv.thumbnail || POP_BASE_AVATAR} alt={mv.title} className="w-full h-full object-cover" />
                        <div className="absolute inset-0 bg-black/20 flex items-center justify-center">
                          <div className="w-8 h-8 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center text-white">
                            <Play size={14} fill="currentColor" />
                          </div>
                        </div>
                      </div>
                      <p className="text-xs font-bold text-white truncate">{mv.title}</p>
                      <p className="text-[11px] text-zinc-500">{artist.name}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* More By Artist */}
            {projects.length > 1 && (
              <div className="px-6 pt-6 space-y-3 relative z-10">
                <h3 className="text-lg font-black text-white tracking-tight">More By {artist.name}</h3>
                <div className="flex gap-3 overflow-x-auto custom-scroll pb-2 -mx-6 px-6">
                  {projects.filter(p => p.id !== viewingProject.id).slice(0, 4).map(item => (
                    <div 
                      key={item.id} 
                      onClick={() => setViewingProject(item)}
                      className="w-36 shrink-0 space-y-1.5 cursor-pointer"
                    >
                      <div className="aspect-square rounded-xl overflow-hidden bg-zinc-900 border border-white/10">
                        <img src={item.coverArt || POP_BASE_AVATAR} alt={item.title} className="w-full h-full object-cover" />
                      </div>
                      <p className="text-xs font-bold text-white truncate">{item.title}</p>
                      <p className="text-[11px] text-zinc-500">{item.releaseDate?.year || artist.currentYear}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : activeTab === 'charts' ? (
          <div className="flex-1 overflow-hidden pb-16">
            <AppleMusicChartsApp artist={artist} onBack={() => setActiveTab('listenNow')} />
          </div>
        ) : (
          /* ======================================================== */
          /* MAIN ARTIST PAGE (Apple Music Real-Life Layout) */
          /* ======================================================== */
          <div
            onScroll={(e) => setArtistScrollY(e.currentTarget.scrollTop)}
            className="flex-1 overflow-y-auto custom-scroll pb-28 relative"
          >
            {/* Full-Bleed Parallax Hero Banner */}
            <div className="relative w-full h-[395px] overflow-hidden bg-zinc-950">
              <img 
                src={artist.profilePic || artist.headerPic || POP_BASE_AVATAR} 
                alt={artist.name}
                referrerPolicy="no-referrer"
                style={{
                  transform: `translateY(${Math.min(artistScrollY * 0.35, 110)}px) scale(${1.04 + Math.max(0, 60 - artistScrollY) * 0.0005})`,
                }}
                className={`w-full h-full object-cover object-center transition-transform duration-75 ${hasMotionHero ? 'animate-pulse-slow' : ''}`}
              />

              {/* Subtle Top & Bottom Scrims */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-black/20 pointer-events-none" />

              {/* Top Floating Back & More Buttons */}
              <div className="absolute top-3 left-4 right-4 z-20 flex items-center justify-between">
                <button 
                  onClick={onBack}
                  aria-label="Back"
                  className="w-8 h-8 rounded-full bg-black/40 backdrop-blur-md flex items-center justify-center text-white active:scale-90 transition-transform"
                >
                  <ChevronLeft size={20} className="-ml-0.5 stroke-[2.25]" />
                </button>

                <button 
                  onClick={() => setShowActionSheet(true)}
                  aria-label="More Options"
                  className="w-8 h-8 rounded-full bg-black/40 backdrop-blur-md flex items-center justify-center text-white active:scale-90 transition-transform"
                >
                  <MoreHorizontal size={18} />
                </button>
              </div>

              {/* Bottom Left Artist Name + Bottom Right Circular Play Button */}
              <div className="absolute bottom-3.5 left-4 right-4 z-20 flex items-end justify-between gap-3">
                <h1 className="text-[32px] font-bold text-white tracking-tight leading-none drop-shadow-[0_2px_10px_rgba(0,0,0,0.45)] truncate">
                  {artist.name}
                </h1>

                <button 
                  onClick={() => {
                    if (topSongs.length > 0) handleTogglePlaySong(topSongs[0]);
                    else triggerToast('No released tracks yet');
                  }}
                  aria-label={isPlaying ? 'Pause' : 'Play'}
                  className="w-10 h-10 rounded-full bg-[#fa243c] hover:bg-[#ff334b] flex items-center justify-center text-white shadow-lg shrink-0 active:scale-95 transition-transform"
                >
                  {isPlaying ? (
                    <Pause size={17} fill="currentColor" />
                  ) : (
                    <Play size={17} fill="currentColor" className="ml-0.5" />
                  )}
                </button>
              </div>
            </div>

            {/* Content Body Below Hero Banner */}
            <div className="px-5 pt-5 space-y-7">
              
              {/* Latest Release Row */}
              {latestRelease && (() => {
                const latestExplicit = latestRelease.songs.some(s => s.isExplicit);
                return (
                  <div 
                    onClick={() => setViewingProject(latestRelease)}
                    className="flex items-center gap-4 cursor-pointer active:opacity-80 transition-opacity"
                  >
                    <img 
                      src={latestRelease.coverArt || POP_BASE_AVATAR} 
                      alt={latestRelease.title}
                      referrerPolicy="no-referrer"
                      className="w-[116px] h-[116px] rounded-[10px] object-cover shrink-0" 
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] font-bold text-[#8e8e93] uppercase tracking-[0.04em]">
                        {formatReleaseDateShort(latestRelease.releaseDate)}
                      </p>
                      <h3 className="text-[16px] font-bold text-white leading-[1.22] mt-1 line-clamp-2">
                        {latestRelease.title}
                        {latestExplicit && (
                          <Icons.Explicit size={13} className="inline-block ml-1.5 -mt-0.5 text-[#8e8e93] align-middle" />
                        )}
                      </h3>
                    </div>
                  </div>
                );
              })()}

              {/* Top Songs Section (Apple Music 4-track-per-column swipeable grid + quick Add button) */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-bold text-white tracking-tight flex items-center gap-1.5 cursor-pointer">
                    <span>Top Songs</span>
                    <ChevronRight size={18} className="text-zinc-500 stroke-[2.5]" />
                  </h2>
                </div>

                {topSongs.length === 0 ? (
                  <p className="text-xs text-zinc-500 italic py-2">No released songs yet.</p>
                ) : (
                  <div className="flex gap-4 overflow-x-auto custom-scroll pb-2 -mx-5 px-5 snap-x snap-mandatory">
                    {topSongColumns.map((colSongs, colIdx) => (
                      <div 
                        key={colIdx} 
                        className="w-[88%] max-w-[360px] shrink-0 snap-start flex flex-col divide-y divide-white/5"
                      >
                        {colSongs.map((song) => {
                          const isCurrentlyPlaying = playingSong?.id === song.id && isPlaying;
                          const isSingle = song.releaseType === ReleaseType.SINGLE;
                          const isEP = song.releaseType === ReleaseType.EP;
                          const projectSubtitle = song.projectTitle 
                            ? song.projectTitle 
                            : isSingle 
                              ? `${song.title} - Single` 
                              : isEP 
                                ? `${song.title} - EP` 
                                : song.title;
                          const year = song.releaseDate?.year || artist.currentYear;
                          const isAdded = addedSongIds.has(song.id);

                          return (
                            <div 
                              key={song.id}
                              onClick={() => handleTogglePlaySong(song)}
                              className="py-2.5 flex items-center justify-between group active:bg-white/5 px-1 rounded-xl transition-colors cursor-pointer"
                            >
                              <div className="flex items-center gap-3 min-w-0 flex-1 pr-2">
                                <img 
                                  src={song.coverArt || song.originalCoverArt || POP_BASE_AVATAR} 
                                  alt={song.title}
                                  referrerPolicy="no-referrer"
                                  className="w-12 h-12 rounded-lg object-cover shadow-sm shrink-0 border border-white/5" 
                                />
                                <div className="min-w-0 flex-1">
                                  <h4 className={`text-sm font-semibold truncate flex items-center gap-1.5 ${
                                    isCurrentlyPlaying ? 'text-[#fa2d48]' : 'text-white'
                                  }`}>
                                    <span className="truncate">{song.title}</span>
                                    {song.isExplicit && <Icons.Explicit size={10} className="text-zinc-500 shrink-0" />}
                                  </h4>
                                  <p className="text-xs text-zinc-400 font-normal truncate mt-0.5">
                                    {projectSubtitle} · {year}
                                  </p>
                                </div>
                              </div>

                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleToggleAddSong(song);
                                  }}
                                  aria-label={isAdded ? 'Added to Library' : 'Add to Library'}
                                  className={`w-8 h-8 rounded-full flex items-center justify-center active:scale-90 transition-all ${
                                    isAdded ? 'text-[#fa2d48]' : 'text-zinc-400 hover:text-white'
                                  }`}
                                >
                                  {isAdded ? <Check size={16} strokeWidth={2.5} /> : <Plus size={17} />}
                                </button>
                                <button 
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setShowActionSheet(true);
                                  }}
                                  className="w-8 h-8 rounded-full flex items-center justify-center text-zinc-400 hover:text-white active:scale-90"
                                >
                                  <MoreHorizontal size={17} />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Essential Albums Shelf */}
              {essentialAlbums.length > 0 && (
                <div className="space-y-3">
                  <h2 className="text-lg font-black text-white tracking-tight">Essential Albums</h2>
                  <div className="flex gap-4 overflow-x-auto custom-scroll pb-2 -mx-5 px-5">
                    {essentialAlbums.map((album) => {
                      const isExp = album.songs.some(s => s.isExplicit);
                      const badges = getProjectAudioBadges(album);
                      return (
                        <div 
                          key={`ess-${album.id}`}
                          onClick={() => setViewingProject(album)}
                          className="w-52 shrink-0 space-y-2 cursor-pointer group"
                        >
                          <div className="aspect-square rounded-2xl overflow-hidden bg-zinc-900 border border-white/10 shadow-lg group-active:scale-95 transition-transform relative">
                            <img 
                              src={album.coverArt || POP_BASE_AVATAR} 
                              alt={album.title}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover" 
                            />
                            {badges.dolbyAtmos && (
                              <span className="absolute bottom-2 left-2 px-1.5 py-0.5 rounded bg-black/75 backdrop-blur-md text-[9px] font-bold text-zinc-200 border border-white/15">
                                Dolby Atmos
                              </span>
                            )}
                          </div>
                          <div>
                            <p className="text-xs font-bold text-white truncate flex items-center gap-1">
                              <span className="truncate">{album.title}</span>
                              {isExp && <Icons.Explicit size={10} className="text-zinc-500 shrink-0" />}
                            </p>
                            <p className="text-[11px] font-semibold text-zinc-500">
                              {album.releaseDate?.year || artist.currentYear} · {badges.lossless}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Albums Section */}
              {albums.length > 0 && (
                <div className="space-y-3">
                  <h2 className="text-lg font-black text-white tracking-tight">Albums</h2>
                  <div className="flex gap-4 overflow-x-auto custom-scroll pb-2 -mx-5 px-5">
                    {albums.map((album) => {
                      const isExp = album.songs.some(s => s.isExplicit);
                      const badges = getProjectAudioBadges(album);
                      return (
                        <div 
                          key={album.id}
                          onClick={() => setViewingProject(album)}
                          className="w-44 sm:w-48 shrink-0 space-y-2 cursor-pointer group"
                        >
                          <div className="aspect-square rounded-2xl overflow-hidden bg-zinc-900 border border-white/10 shadow-lg group-active:scale-95 transition-transform">
                            <img 
                              src={album.coverArt || POP_BASE_AVATAR} 
                              alt={album.title}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover" 
                            />
                          </div>
                          <div>
                            <p className="text-xs font-bold text-white truncate flex items-center gap-1">
                              <span className="truncate">{album.title}</span>
                              {isExp && <Icons.Explicit size={10} className="text-zinc-500 shrink-0" />}
                            </p>
                            <p className="text-[11px] font-semibold text-zinc-500 flex items-center gap-1">
                              <span>{album.releaseDate?.year || artist.currentYear}</span>
                              {badges.appleDigitalMaster && <span>· Digital Master</span>}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Singles & EPs Section */}
              {singlesAndEPs.length > 0 && (
                <div className="space-y-3">
                  <h2 className="text-lg font-black text-white tracking-tight">Singles & EPs</h2>
                  <div className="flex gap-4 overflow-x-auto custom-scroll pb-2 -mx-5 px-5">
                    {singlesAndEPs.map((single) => {
                      const isExp = single.songs.some(s => s.isExplicit);
                      const suffix = single.releaseType === ReleaseType.EP ? 'EP' : 'Single';
                      return (
                        <div 
                          key={single.id}
                          onClick={() => setViewingProject(single)}
                          className="w-40 shrink-0 space-y-2 cursor-pointer group"
                        >
                          <div className="aspect-square rounded-xl overflow-hidden bg-zinc-900 border border-white/10 shadow-md group-active:scale-95 transition-transform">
                            <img 
                              src={single.coverArt || POP_BASE_AVATAR} 
                              alt={single.title}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover" 
                            />
                          </div>
                          <div>
                            <p className="text-xs font-bold text-white truncate flex items-center gap-1">
                              <span className="truncate">{single.title} - {suffix}</span>
                              {isExp && <Icons.Explicit size={10} className="text-zinc-500 shrink-0" />}
                            </p>
                            <p className="text-[11px] font-semibold text-zinc-500">
                              {single.releaseDate?.year || artist.currentYear}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Live Albums Section */}
              {liveAlbums.length > 0 && (
                <div className="space-y-3">
                  <h2 className="text-lg font-black text-white tracking-tight">Live Albums</h2>
                  <div className="flex gap-4 overflow-x-auto custom-scroll pb-2 -mx-5 px-5">
                    {liveAlbums.map((live) => (
                      <div 
                        key={live.id}
                        onClick={() => setViewingProject(live)}
                        className="w-44 shrink-0 space-y-2 cursor-pointer group"
                      >
                        <div className="aspect-square rounded-2xl overflow-hidden bg-zinc-900 border border-white/10 shadow-md group-active:scale-95 transition-transform">
                          <img 
                            src={live.coverArt || POP_BASE_AVATAR} 
                            alt={live.title}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover" 
                          />
                        </div>
                        <div>
                          <p className="text-xs font-bold text-white truncate">{live.title}</p>
                          <p className="text-[11px] font-semibold text-zinc-500">
                            {live.releaseDate?.year || artist.currentYear} · Spatial Audio
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Compilations Section */}
              {compilations.length > 0 && (
                <div className="space-y-3">
                  <h2 className="text-lg font-black text-white tracking-tight">Compilations</h2>
                  <div className="flex gap-4 overflow-x-auto custom-scroll pb-2 -mx-5 px-5">
                    {compilations.map((comp) => (
                      <div 
                        key={comp.id}
                        onClick={() => setViewingProject(comp)}
                        className="w-44 shrink-0 space-y-2 cursor-pointer group"
                      >
                        <div className="aspect-square rounded-2xl overflow-hidden bg-zinc-900 border border-white/10 shadow-md group-active:scale-95 transition-transform">
                          <img 
                            src={comp.coverArt || POP_BASE_AVATAR} 
                            alt={comp.title}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover" 
                          />
                        </div>
                        <div>
                          <p className="text-xs font-bold text-white truncate">{comp.title}</p>
                          <p className="text-[11px] font-semibold text-zinc-500">
                            {comp.releaseDate?.year || artist.currentYear}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Music Videos Section */}
              {musicVideos.length > 0 && (
                <div className="space-y-3">
                  <h2 className="text-lg font-black text-white tracking-tight">Music Videos</h2>
                  <div className="flex gap-3 overflow-x-auto custom-scroll pb-2 -mx-5 px-5">
                    {musicVideos.map((mv) => (
                      <div
                        key={mv.id}
                        onClick={() => {
                          const linkedSong = releasedSongs.find(s => s.title.toLowerCase() === mv.title.toLowerCase()) || topSongs[0];
                          if (linkedSong) handleTogglePlaySong(linkedSong);
                          triggerToast(`Playing Video: ${mv.title}`);
                        }}
                        className="w-56 shrink-0 space-y-1.5 cursor-pointer"
                      >
                        <div className="aspect-video rounded-xl overflow-hidden bg-zinc-900 border border-white/10 relative shadow-md">
                          <img src={mv.thumbnail || POP_BASE_AVATAR} alt={mv.title} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                          <div className="absolute inset-0 bg-black/20 flex items-center justify-center">
                            <div className="w-9 h-9 rounded-full bg-white/25 backdrop-blur-md flex items-center justify-center text-white">
                              <Play size={14} fill="currentColor" className="ml-0.5" />
                            </div>
                          </div>
                        </div>
                        <p className="text-xs font-bold text-white truncate">{mv.title}</p>
                        <p className="text-[11px] font-semibold text-zinc-500">{artist.currentYear}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Artist Playlists Section (Essentials + Dynamic Concert Set List) */}
              <div className="space-y-3">
                <h2 className="text-lg font-black text-white tracking-tight">Artist Playlists</h2>
                <div className="flex gap-3 overflow-x-auto custom-scroll pb-2 -mx-5 px-5">
                  {/* Playlist 1: Essentials */}
                  <div 
                    onClick={() => setActivePlaylistModal({
                      id: 'essentials',
                      title: `${artist.name} Essentials`,
                      subtitle: 'Apple Music',
                      description: `The defining hits, signature vocal moments, and chart-topping singles from ${artist.name}'s discography.`,
                      gradientClass: 'from-[#fcd34d] to-[#f59e0b]',
                      coverArt: artist.profilePic || POP_BASE_AVATAR,
                      songs: topSongs.slice(0, 12)
                    })}
                    className="w-40 shrink-0 space-y-1.5 cursor-pointer"
                  >
                    <div className="aspect-square rounded-2xl overflow-hidden bg-gradient-to-b from-[#fcd34d] to-[#f59e0b] border border-white/10 relative shadow-md flex flex-col justify-between p-2.5">
                      <div className="flex items-center justify-between text-black text-[9px] font-black uppercase tracking-wider">
                        <span>Essentials</span>
                        <span>Music</span>
                      </div>
                      <div className="w-full h-24 rounded-lg overflow-hidden mt-auto">
                        <img src={artist.profilePic || POP_BASE_AVATAR} alt="Essentials" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                      </div>
                    </div>
                    <p className="text-xs font-bold text-white truncate">{artist.name} Essentials</p>
                    <p className="text-[11px] text-zinc-500">Apple Music</p>
                  </div>

                  {/* Playlist 2: Dynamic Apple Music Set List */}
                  <div 
                    onClick={() => {
                      const nextShow = activeTour?.shows?.find(sh => sh.status === 'Upcoming') || activeTour?.shows?.[0];
                      setActivePlaylistModal({
                        id: 'setlist',
                        title: `${artist.name} Set List`,
                        subtitle: activeTour ? `${activeTour.name} · Apple Music Pop` : 'Apple Music Live',
                        description: activeTour
                          ? `Catch every track from ${artist.name}'s ${activeTour.name}${nextShow ? `, including upcoming stops like ${nextShow.city}` : ''}.`
                          : `Live stage staples and arena fan favorites curated for ${artist.name}'s concert performances.`,
                        gradientClass: 'from-amber-200 via-amber-400 to-amber-600',
                        coverArt: artist.headerPic || artist.profilePic || POP_BASE_AVATAR,
                        songs: setListSongs,
                        tourInfo: nextShow ? `${nextShow.venueName} · ${nextShow.city}` : activeTour?.name
                      });
                    }}
                    className="w-40 shrink-0 space-y-1.5 cursor-pointer"
                  >
                    <div className="aspect-square rounded-2xl overflow-hidden bg-gradient-to-br from-amber-200 via-amber-400 to-amber-600 border border-white/10 relative shadow-md flex flex-col justify-between p-2.5">
                      <div className="flex items-center justify-between text-amber-950 text-[9px] font-black uppercase tracking-wider">
                        <span>Set List</span>
                        <span>Music</span>
                      </div>
                      <div className="w-full h-24 rounded-lg overflow-hidden mt-auto relative">
                        <img src={artist.headerPic || artist.profilePic || POP_BASE_AVATAR} alt="Set List" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                        {activeTour && (
                          <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-black/75 text-[8px] font-black text-amber-300 uppercase">
                            {activeTour.status === 'Active' ? 'On Tour' : 'Tour Ready'}
                          </span>
                        )}
                      </div>
                    </div>
                    <p className="text-xs font-bold text-white truncate">{artist.name} Set List</p>
                    <p className="text-[11px] text-zinc-500 truncate">
                      {activeTour ? activeTour.name : 'Apple Music Concert Set List'}
                    </p>
                  </div>

                  {/* Playlist 3: Summertime Sounds / Deep Cuts */}
                  <div 
                    onClick={() => setActivePlaylistModal({
                      id: 'summer',
                      title: `${artist.name}: Deep Cuts`,
                      subtitle: 'Apple Music Editorial',
                      description: `Standout album tracks and fan-favorite deep cuts spanning ${artist.name}'s evolution.`,
                      gradientClass: 'from-pink-300 via-purple-300 to-indigo-300',
                      coverArt: artist.profilePic || POP_BASE_AVATAR,
                      songs: [...releasedSongs].slice(0, 10)
                    })}
                    className="w-40 shrink-0 space-y-1.5 cursor-pointer"
                  >
                    <div className="aspect-square rounded-2xl overflow-hidden bg-gradient-to-br from-pink-300 via-purple-300 to-indigo-300 border border-white/10 relative shadow-md flex flex-col justify-between p-2.5">
                      <div className="flex items-center justify-between text-purple-950 text-[8px] font-black uppercase tracking-wider">
                        <span>Deep Cuts</span>
                        <span>Music</span>
                      </div>
                      <div className="w-full h-24 rounded-lg overflow-hidden mt-auto grayscale contrast-125">
                        <img src={artist.profilePic || POP_BASE_AVATAR} alt="Deep Cuts" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                      </div>
                    </div>
                    <p className="text-xs font-bold text-white truncate">{artist.name}: Deep Cuts</p>
                    <p className="text-[11px] text-zinc-500">Apple Music</p>
                  </div>
                </div>
              </div>

              {/* Appears On Section */}
              {appearsOnSongs.length > 0 && (
                <div className="space-y-3">
                  <h2 className="text-lg font-black text-white tracking-tight">Appears On</h2>
                  <div className="flex gap-4 overflow-x-auto custom-scroll pb-2 -mx-5 px-5">
                    {appearsOnSongs.map((collab) => (
                      <div 
                        key={collab.id}
                        onClick={() => handleTogglePlaySong(collab)}
                        className="w-40 shrink-0 space-y-2 cursor-pointer group"
                      >
                        <div className="aspect-square rounded-xl overflow-hidden bg-zinc-900 border border-white/10 shadow-md group-active:scale-95 transition-transform">
                          <img 
                            src={collab.coverArt || collab.originalCoverArt || POP_BASE_AVATAR} 
                            alt={collab.title}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover" 
                          />
                        </div>
                        <div>
                          <p className="text-xs font-bold text-white truncate">{collab.title}</p>
                          <p className="text-[11px] font-semibold text-zinc-500 truncate">
                            {collab.featuredArtists?.length ? `feat. ${collab.featuredArtists.join(', ')}` : (collab.primaryArtist || 'Collaboration')}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* More to Hear Section */}
              <div className="space-y-3">
                <h2 className="text-lg font-black text-white tracking-tight">More to Hear</h2>
                <div className="flex gap-3 overflow-x-auto custom-scroll pb-2 -mx-5 px-5">
                  <div 
                    onClick={() => {
                      if (topSongs.length > 0) handleTogglePlaySong(topSongs[0]);
                      triggerToast(`Streaming ${artist.name} on The Zane Lowe Show`);
                    }}
                    className="w-48 shrink-0 space-y-1.5 cursor-pointer"
                  >
                    <div className="aspect-square rounded-2xl overflow-hidden bg-zinc-900 border border-white/10 relative shadow-md">
                      <img src={artist.profilePic || POP_BASE_AVATAR} alt="Zane Lowe" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                      <div className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-black/60 text-[9px] font-black uppercase text-white backdrop-blur-md">
                        Music 1
                      </div>
                      <div className="absolute bottom-2 left-2 right-2 text-white text-xs font-black drop-shadow">
                        {artist.name} & Zane Lowe
                      </div>
                    </div>
                    <p className="text-xs font-bold text-white truncate">{artist.name}: The Zane Lowe Interview</p>
                    <p className="text-[11px] text-zinc-500">The Zane Lowe Show</p>
                  </div>
                </div>
              </div>

              {/* About [Artist Name] Section + Full Metadata Footer */}
              <div className="space-y-4 pt-4 border-t border-white/5">
                <h2 className="text-xl font-black text-white tracking-tight">About {artist.name}</h2>
                
                {/* Artist Bio Quote with MORE expander */}
                <div className="space-y-1">
                  <p className={`text-sm text-zinc-300 font-medium leading-relaxed ${isBioExpanded ? '' : 'line-clamp-3'}`}>
                    {artist.name} has emerged as one of the defining voices of modern {artist.mainGenre.toLowerCase()} music, blending infectious melodies, unapologetic songwriting, and world-class production. Born in {birthYear}, {artist.gender === Gender.FEMALE ? 'she' : 'he'} has captured over {formatNumber(artist.stats.appleMusicStreams || 0)} streams across Apple Music worldwide.
                  </p>
                  <button 
                    onClick={() => setIsBioExpanded(!isBioExpanded)}
                    className="text-[11px] font-black uppercase text-zinc-400 hover:text-white"
                  >
                    {isBioExpanded ? 'LESS' : 'MORE'}
                  </button>
                </div>

                {/* Metadata Grid: Hometown, Born, Genre, Decade Active */}
                <div className="grid grid-cols-2 gap-4 pt-2 border-t border-white/5">
                  <div className="space-y-0.5 pt-2">
                    <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider">Hometown</p>
                    <p className="text-sm font-bold text-white">{artistLocation}</p>
                  </div>

                  <div className="space-y-0.5 pt-2">
                    <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider">Genre</p>
                    <p className="text-sm font-bold text-white">{artist.mainGenre}</p>
                  </div>

                  <div className="space-y-0.5">
                    <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider">Born</p>
                    <p className="text-sm font-bold text-white">{birthMonthName} {birthDayNumber}, {birthYear}</p>
                  </div>

                  <div className="space-y-0.5">
                    <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider">Decade Active</p>
                    <p className="text-sm font-bold text-white">{decadeActiveLabel}</p>
                  </div>
                </div>
              </div>

              {/* Similar Artists > Section */}
              <div className="space-y-3 pt-2">
                <h2 className="text-lg font-black text-white tracking-tight flex items-center gap-1">
                  Similar Artists <ChevronRight size={18} className="text-zinc-500" />
                </h2>
                <div className="flex gap-4 overflow-x-auto custom-scroll pb-4 -mx-5 px-5">
                  {similarArtists.map((sim, i) => (
                    <div
                      key={i}
                      onClick={() => setSelectedSimilarArtist(sim)}
                      className="w-20 shrink-0 flex flex-col items-center space-y-1.5 cursor-pointer group"
                    >
                      <div className="w-20 h-20 rounded-full overflow-hidden bg-zinc-900 border border-white/10 shadow-md group-active:scale-95 transition-transform">
                        <img src={sim.photo} alt={sim.name} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                      </div>
                      <p className="text-xs font-semibold text-white text-center truncate w-full">
                        {sim.name}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* FLOATING MINI-PLAYER (Plays simulated audio track) */}
        {/* ======================================================== */}
        {playingSong && (
          <div className="absolute bottom-[60px] left-3 right-3 z-40 bg-[#1c1c1e]/95 backdrop-blur-xl border border-white/10 rounded-2xl p-2 flex items-center justify-between shadow-2xl animate-in slide-in-from-bottom-2 duration-300">
            <div className="flex items-center gap-3 min-w-0 flex-1 pr-2">
              <img 
                src={playingSong.coverArt || playingSong.originalCoverArt || POP_BASE_AVATAR} 
                alt={playingSong.title} 
                className="w-10 h-10 rounded-lg object-cover shadow-md shrink-0 border border-white/10" 
              />
              <div className="min-w-0 flex-1">
                <h4 className="text-xs font-bold text-white truncate flex items-center gap-1">
                  {playingSong.title} <Icons.Explicit size={9} className="text-zinc-500 shrink-0" />
                </h4>
                <p className="text-[11px] text-zinc-400 font-medium truncate">{artist.name}</p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button 
                onClick={() => setIsPlaying(!isPlaying)}
                className="w-8 h-8 rounded-full bg-white text-black flex items-center justify-center active:scale-90 transition-transform"
              >
                {isPlaying ? <Pause size={14} fill="currentColor" /> : <Play size={14} fill="currentColor" className="ml-0.5" />}
              </button>
              <button 
                onClick={() => {
                  const idx = topSongs.findIndex(s => s.id === playingSong.id);
                  const next = topSongs[(idx + 1) % topSongs.length] || playingSong;
                  setPlayingSong(next);
                  setIsPlaying(true);
                }}
                className="p-1.5 text-zinc-300 hover:text-white"
              >
                <SkipForward size={18} />
              </button>
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* BOTTOM iOS APPLE MUSIC TAB BAR */}
        {/* ======================================================== */}
        <div className="h-[60px] w-full bg-[#121212]/95 backdrop-blur-xl border-t border-white/10 flex items-center justify-around px-2 shrink-0 z-40">
          <button 
            onClick={() => {
              setViewingProject(null);
              setActiveTab('listenNow');
            }}
            className={`flex flex-col items-center gap-1 transition-colors ${
              activeTab === 'listenNow' ? 'text-[#fa2d48]' : 'text-zinc-500 hover:text-zinc-300'
            }`}
          >
            <Home size={19} />
            <span className="text-[9px] font-bold">Listen Now</span>
          </button>

          <button 
            onClick={() => {
              setViewingProject(null);
              setActiveTab('browse');
              triggerToast("Browse Top Playlists");
            }}
            className={`flex flex-col items-center gap-1 transition-colors ${
              activeTab === 'browse' ? 'text-[#fa2d48]' : 'text-zinc-500 hover:text-zinc-300'
            }`}
          >
            <Compass size={19} />
            <span className="text-[9px] font-bold">Browse</span>
          </button>

          <button 
            onClick={() => {
              setViewingProject(null);
              setActiveTab('radio');
              triggerToast("Apple Music 1 Radio Live");
            }}
            className={`flex flex-col items-center gap-1 transition-colors ${
              activeTab === 'radio' ? 'text-[#fa2d48]' : 'text-zinc-500 hover:text-zinc-300'
            }`}
          >
            <Radio size={19} />
            <span className="text-[9px] font-bold">Radio</span>
          </button>

          <button 
            onClick={() => {
              setViewingProject(null);
              setActiveTab('charts');
            }}
            className={`flex flex-col items-center gap-1 transition-colors ${
              activeTab === 'charts' ? 'text-[#fa2d48]' : 'text-zinc-500 hover:text-zinc-300'
            }`}
          >
            <BarChart2 size={19} />
            <span className="text-[9px] font-bold">Charts</span>
          </button>

          <button 
            onClick={() => triggerToast("Search your catalog")}
            className="flex flex-col items-center gap-1 text-zinc-500 hover:text-zinc-300 transition-colors"
          >
            <Search size={19} />
            <span className="text-[9px] font-bold">Search</span>
          </button>
        </div>

        {/* Bottom Home Indicator Bar */}
        <div className="h-4 w-full bg-[#121212] flex items-center justify-center shrink-0">
          <div className="w-32 h-1 bg-white/30 rounded-full" />
        </div>
      </div>

      {/* ======================================================== */}
      {/* iOS ACTION SHEET / OPTIONS BOTTOM SHEET */}
      {/* ======================================================== */}
      {showActionSheet && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end justify-center p-3 animate-in fade-in duration-200">
          <div className="w-full max-w-[410px] space-y-2 animate-in slide-in-from-bottom-5 duration-300">
            <div className="bg-[#1c1c1e] rounded-2xl overflow-hidden divide-y divide-white/10 text-center font-semibold text-sm">
              <button 
                onClick={() => {
                  handleToggleFavorite();
                  setShowActionSheet(false);
                }}
                className="w-full py-3.5 hover:bg-white/5 text-white flex items-center justify-center gap-2"
              >
                <Star size={16} fill={isFavorite ? 'currentColor' : 'none'} className="text-[#fa2d48]" /> {isFavorite ? 'Remove Favorite' : 'Favorite Artist'}
              </button>

              <button 
                onClick={() => {
                  setShowActionSheet(false);
                  setShowFidelityModal(true);
                }}
                className="w-full py-3.5 hover:bg-white/5 text-white flex items-center justify-center gap-2"
              >
                <Music size={16} className="text-[#fa2d48]" /> Audio Fidelity & Dolby Atmos
              </button>

              <button 
                onClick={() => {
                  setShowActionSheet(false);
                  if (viewingProject) {
                    setEditingNotesText(getProjectEditorialBlurb(viewingProject));
                    setShowEditorNotesModal(true);
                  } else if (latestRelease) {
                    setEditingNotesText(getProjectEditorialBlurb(latestRelease));
                    setShowEditorNotesModal(true);
                  }
                }}
                className="w-full py-3.5 hover:bg-white/5 text-white flex items-center justify-center gap-2"
              >
                <Sliders size={16} className="text-cyan-400" /> Edit Apple Music Editorial Notes
              </button>

              <button 
                onClick={() => {
                  setShowActionSheet(false);
                  setActiveTab('charts');
                }}
                className="w-full py-3.5 hover:bg-white/5 text-white flex items-center justify-center gap-2"
              >
                <BarChart2 size={16} className="text-amber-400" /> View Apple Music City Charts
              </button>

              <button 
                onClick={() => {
                  setShowActionSheet(false);
                  triggerToast("Link copied to clipboard!");
                }}
                className="w-full py-3.5 hover:bg-white/5 text-white flex items-center justify-center gap-2"
              >
                <Share2 size={16} /> Share Artist Page
              </button>
            </div>

            <button 
              onClick={() => setShowActionSheet(false)}
              className="w-full py-3.5 bg-[#1c1c1e] rounded-2xl font-bold text-sm text-[#fa2d48] active:bg-zinc-800 transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* AUDIO FIDELITY STANDARDS MODAL */}
      {/* ======================================================== */}
      {showFidelityModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-6 animate-in fade-in duration-300">
          <div className="bg-[#181818] border border-white/15 rounded-3xl max-w-sm w-full p-6 space-y-5 shadow-2xl text-left">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-[#fa2d48] flex items-center justify-center text-white text-sm font-serif font-black">
                  
                </div>
                <div>
                  <h3 className="text-base font-black text-white">Apple Music Fidelity</h3>
                  <p className="text-[10px] text-zinc-400 font-bold">Studio Master & Spatial Audio</p>
                </div>
              </div>
              <button 
                onClick={() => setShowFidelityModal(false)}
                className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white text-xs font-bold"
              >
                ✕
              </button>
            </div>

            {/* Tabs */}
            <div className="flex bg-white/5 p-1 rounded-xl border border-white/10 text-[10px]">
              {(['all', 'adm', 'dolby', 'lossless'] as const).map(tab => (
                <button
                  key={tab}
                  onClick={() => setSelectedFidelityTab(tab)}
                  className={`flex-1 py-1 rounded-lg font-black uppercase tracking-wider transition-all ${
                    selectedFidelityTab === tab 
                      ? 'bg-[#fa2d48] text-white shadow-md' 
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {tab === 'all' ? 'All' : tab.toUpperCase()}
                </button>
              ))}
            </div>

            <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1 custom-scroll text-xs">
              {(selectedFidelityTab === 'all' || selectedFidelityTab === 'adm') && (
                <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/10 space-y-1.5">
                  <div className="flex items-center gap-2">
                    <span className="text-base font-serif font-black text-white"></span>
                    <h4 className="font-bold text-white">Apple Digital Master</h4>
                  </div>
                  <p className="text-[11px] text-zinc-300 leading-relaxed">
                    Rendered directly from 24-bit high-resolution digital studio masters with zero compression clipping.
                  </p>
                </div>
              )}

              {(selectedFidelityTab === 'all' || selectedFidelityTab === 'dolby') && (
                <div className="p-3.5 rounded-xl bg-cyan-950/20 border border-cyan-500/30 space-y-1.5">
                  <h4 className="font-bold text-cyan-300">Spatial Audio with Dolby Atmos</h4>
                  <p className="text-[11px] text-zinc-300 leading-relaxed">
                    Places vocal harmonies and instruments in a 360-degree acoustic sphere with dynamic head tracking.
                  </p>
                </div>
              )}

              {(selectedFidelityTab === 'all' || selectedFidelityTab === 'lossless') && (
                <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/10 space-y-1.5">
                  <h4 className="font-bold text-emerald-400">Hi-Res Lossless (ALAC)</h4>
                  <p className="text-[11px] text-zinc-300 leading-relaxed">
                    Preserves every bit of sound up to 24-bit/192kHz resolution without data reduction.
                  </p>
                </div>
              )}
            </div>

            <button 
              onClick={() => setShowFidelityModal(false)}
              className="w-full py-2.5 rounded-xl bg-white text-black font-black text-xs uppercase tracking-wider hover:bg-zinc-200"
            >
              Done
            </button>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* EDIT EDITORIAL NOTES MODAL */}
      {/* ======================================================== */}
      {showEditorNotesModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-6 animate-in fade-in duration-300">
          <div className="bg-[#181818] border border-white/15 rounded-3xl max-w-sm w-full p-6 space-y-4 shadow-2xl text-left">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className="text-base font-black text-white">Edit Editorial Review</h3>
              <button 
                onClick={() => setShowEditorNotesModal(false)}
                className="w-7 h-7 rounded-full bg-white/10 flex items-center justify-center text-white text-xs font-bold"
              >
                ✕
              </button>
            </div>

            <textarea
              value={editingNotesText}
              onChange={(e) => setEditingNotesText(e.target.value)}
              rows={5}
              className="w-full p-3.5 rounded-xl bg-white/[0.04] border border-white/10 text-white text-xs leading-relaxed outline-none focus:border-[#fa2d48] resize-none"
              placeholder="Draft official Apple Music review for this release..."
            />

            <div className="flex items-center gap-2">
              <button 
                onClick={() => setShowEditorNotesModal(false)}
                className="flex-1 py-2.5 rounded-xl bg-white/10 text-white text-xs font-bold"
              >
                Cancel
              </button>
              <button 
                onClick={() => {
                  const targetTitle = viewingProject?.title || latestRelease?.title;
                  if (targetTitle) handleSaveEditorialNote(targetTitle, editingNotesText);
                }}
                className="flex-1 py-2.5 rounded-xl bg-[#fa2d48] hover:bg-[#ff3b52] text-white text-xs font-black"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* APPLE MUSIC PLAYLIST SHEET (Essentials / Set List / Deep Cuts) */}
      {/* ======================================================== */}
      {activePlaylistModal && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-[420px] max-h-[85vh] bg-[#161618] border border-white/15 rounded-t-3xl sm:rounded-3xl overflow-hidden flex flex-col shadow-2xl">
            <div className={`p-5 bg-gradient-to-br ${activePlaylistModal.gradientClass} text-black relative`}>
              <button
                onClick={() => setActivePlaylistModal(null)}
                className="absolute top-3.5 right-3.5 w-8 h-8 rounded-full bg-black/25 text-white flex items-center justify-center hover:bg-black/40"
              >
                <X size={16} />
              </button>
              <div className="flex items-end gap-4 pt-2">
                <div className="w-20 h-20 rounded-xl overflow-hidden shadow-lg shrink-0 bg-black/20">
                  <img src={activePlaylistModal.coverArt || POP_BASE_AVATAR} alt={activePlaylistModal.title} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] font-black uppercase tracking-wider opacity-80">{activePlaylistModal.subtitle}</p>
                  <h3 className="text-lg font-black leading-tight truncate">{activePlaylistModal.title}</h3>
                  {activePlaylistModal.tourInfo && (
                    <p className="text-[11px] font-bold opacity-85 truncate flex items-center gap-1 mt-0.5">
                      <MapPin size={11} /> {activePlaylistModal.tourInfo}
                    </p>
                  )}
                </div>
              </div>
              <p className="text-xs font-semibold opacity-90 mt-3 leading-snug">{activePlaylistModal.description}</p>
              <div className="flex items-center gap-2 mt-3">
                <button
                  onClick={() => {
                    if (activePlaylistModal.songs.length > 0) {
                      setPlayingSong(activePlaylistModal.songs[0]);
                      setIsPlaying(true);
                    }
                  }}
                  className="px-4 py-1.5 rounded-full bg-black text-white text-xs font-black flex items-center gap-1.5 active:scale-95 transition-transform"
                >
                  <Play size={12} fill="currentColor" /> Play
                </button>
                <button
                  onClick={() => {
                    if (activePlaylistModal.songs.length > 0) {
                      const rand = activePlaylistModal.songs[Math.floor(Math.random() * activePlaylistModal.songs.length)];
                      setPlayingSong(rand);
                      setIsPlaying(true);
                    }
                  }}
                  className="px-4 py-1.5 rounded-full bg-black/20 text-black text-xs font-black flex items-center gap-1.5"
                >
                  <Shuffle size={12} /> Shuffle
                </button>
              </div>
            </div>
            <div className="flex-1 overflow-y-auto custom-scroll divide-y divide-white/5 px-4 py-2">
              {activePlaylistModal.songs.length === 0 ? (
                <p className="text-xs text-zinc-400 py-8 text-center">No tracks available yet.</p>
              ) : (
                activePlaylistModal.songs.map((s, idx) => (
                  <div
                    key={`${activePlaylistModal.id}-${s.id}-${idx}`}
                    onClick={() => handleTogglePlaySong(s)}
                    className="py-2.5 flex items-center justify-between gap-3 cursor-pointer hover:bg-white/5 px-2 rounded-xl"
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <span className="text-xs font-bold text-zinc-500 w-5 text-center tabular-nums">{idx + 1}</span>
                      <img src={s.coverArt || s.originalCoverArt || POP_BASE_AVATAR} alt={s.title} referrerPolicy="no-referrer" className="w-10 h-10 rounded-lg object-cover shrink-0" />
                      <div className="min-w-0 flex-1">
                        <p className={`text-xs font-bold truncate flex items-center gap-1 ${playingSong?.id === s.id && isPlaying ? 'text-[#fa2d48]' : 'text-white'}`}>
                          <span className="truncate">{s.title}</span>
                          {s.isExplicit && <Icons.Explicit size={10} className="text-zinc-500 shrink-0" />}
                        </p>
                        <p className="text-[11px] text-zinc-400 truncate">{s.projectTitle || artist.name}</p>
                      </div>
                    </div>
                    <span className="text-[11px] text-zinc-500 font-mono">{s.duration || '3:15'}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* SIMILAR ARTIST PREVIEW MODAL */}
      {/* ======================================================== */}
      {selectedSimilarArtist && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-5 animate-in fade-in duration-200">
          <div className="bg-[#18181a] border border-white/15 rounded-3xl max-w-xs w-full p-5 text-center space-y-4 shadow-2xl">
            <div className="w-24 h-24 rounded-full overflow-hidden mx-auto border-2 border-white/20 shadow-lg">
              <img src={selectedSimilarArtist.photo} alt={selectedSimilarArtist.name} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
            </div>
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-[#fa2d48]">Similar Artist</p>
              <h3 className="text-xl font-black text-white mt-0.5">{selectedSimilarArtist.name}</h3>
              <p className="text-xs text-zinc-400 mt-1">{artist.mainGenre || 'Pop'} · Spatial Audio Catalog</p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => {
                  triggerToast(`Opened ${selectedSimilarArtist.name} station on Apple Music`);
                  setSelectedSimilarArtist(null);
                }}
                className="flex-1 py-2.5 rounded-xl bg-[#fa2d48] text-white text-xs font-black"
              >
                Create Station
              </button>
              <button
                onClick={() => setSelectedSimilarArtist(null)}
                className="px-4 py-2.5 rounded-xl bg-white/10 text-white text-xs font-bold"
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

export default AppleMusicApp;
