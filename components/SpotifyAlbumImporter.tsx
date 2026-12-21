import React, { useState, useRef } from 'react';
import { ArtistProfile, Genre, ReleaseType, Song, StudioTier, ProductionTier, LyricDepth } from '../types';
import { GENRES, Icons } from '../constants';
import {
  fetchSpotifyAlbum,
  PRESET_SPOTIFY_ALBUMS,
  SpotifyImportedAlbum,
  SpotifyImportedTrack
} from '../src/services/spotifyImportService';

interface SpotifyAlbumImporterProps {
  artist: ArtistProfile;
  activeMember?: any;
  onUpdateArtist: (updated: ArtistProfile) => void;
  onGoToRelease: (importedSongs?: Song[], albumTitle?: string, coverArt?: string) => void;
  onGoToDashboard: () => void;
}

export const SpotifyAlbumImporter: React.FC<SpotifyAlbumImporterProps> = ({
  artist,
  activeMember,
  onUpdateArtist,
  onGoToRelease,
  onGoToDashboard
}) => {
  const [spotifyUrl, setSpotifyUrl] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [albumData, setAlbumData] = useState<SpotifyImportedAlbum | null>(null);

  // Studio Settings for Imported Tracks
  const [selectedStudioTier, setSelectedStudioTier] = useState<StudioTier>('Indie');
  const [selectedLyricDepth, setSelectedLyricDepth] = useState<LyricDepth>('Standard');
  const [freeImportMode, setFreeImportMode] = useState(true);
  const [removeFeatures, setRemoveFeatures] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [importSuccessCount, setImportSuccessCount] = useState<number | null>(null);
  const [lastImportedSongs, setLastImportedSongs] = useState<Song[]>([]);

  // New track modal/form
  const [showAddTrackModal, setShowAddTrackModal] = useState(false);
  const [customTrackTitle, setCustomTrackTitle] = useState('');
  const [customTrackDuration, setCustomTrackDuration] = useState('3:15');

  // Album Artwork Customization
  const albumCoverInputRef = useRef<HTMLInputElement>(null);
  const [showCoverUrlModal, setShowCoverUrlModal] = useState(false);
  const [customCoverUrl, setCustomCoverUrl] = useState('');

  const handleAlbumCoverUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && albumData) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const result = event.target?.result as string;
        if (result) {
          setAlbumData(prev => prev ? ({ ...prev, coverArt: result }) : null);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleApplyCoverUrl = () => {
    if (!albumData || !customCoverUrl.trim()) return;
    setAlbumData({
      ...albumData,
      coverArt: customCoverUrl.trim()
    });
    setCustomCoverUrl('');
    setShowCoverUrlModal(false);
  };

  // Calculate costs if not free import
  const selectedTracksCount = albumData ? albumData.tracks.filter(t => t.selected).length : 0;
  const costPerTrack = selectedStudioTier === 'TopTier' ? 5000 : selectedStudioTier === 'Indie' ? 1200 : 250;
  const totalCost = freeImportMode ? 0 : selectedTracksCount * costPerTrack;
  const availableFunds = activeMember ? activeMember.soloMoney : artist.stats?.money || 0;

  const handleFetchAlbum = async (urlToFetch?: string) => {
    const targetUrl = (urlToFetch || spotifyUrl).trim();
    if (!targetUrl) {
      setErrorMsg('Please enter a Spotify album URL or ID.');
      return;
    }

    setIsLoading(true);
    setErrorMsg(null);
    setImportSuccessCount(null);

    try {
      const album = await fetchSpotifyAlbum(targetUrl, artist.mainGenre || Genre.POP);
      const playerName = activeMember ? activeMember.name : artist.name;
      const originalArtistName = album.originalArtistName || album.artistName;
      const enrichedAlbum: SpotifyImportedAlbum = {
        ...album,
        artistName: playerName,
        originalArtistName: originalArtistName,
        tracks: album.tracks.map(t => ({
          ...t,
          originalTitle: t.title,
          originalFeaturedArtists: Array.isArray(t.featuredArtists) ? [...t.featuredArtists] : []
        }))
      };
      setAlbumData(enrichedAlbum);
      setRemoveFeatures(false);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to fetch Spotify album details. Please check the link.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleToggleRemoveFeatures = (remove: boolean) => {
    setRemoveFeatures(remove);
    if (!albumData) return;

    setAlbumData({
      ...albumData,
      tracks: albumData.tracks.map(t => {
        if (remove) {
          const cleanTitle = t.title.replace(/[\(\[](?:feat\.|ft\.|featuring|with)\s+[^\)\]]+[\)\]]/gi, '').trim();
          return {
            ...t,
            title: cleanTitle,
            featuredArtists: []
          };
        } else {
          return {
            ...t,
            title: t.originalTitle || t.title,
            featuredArtists: t.originalFeaturedArtists ? [...t.originalFeaturedArtists] : t.featuredArtists
          };
        }
      })
    });
  };

  const handleRemoveTrackFeatures = (trackId: string) => {
    if (!albumData) return;
    setAlbumData({
      ...albumData,
      tracks: albumData.tracks.map(t => {
        if (t.id !== trackId) return t;
        const cleanTitle = t.title.replace(/[\(\[](?:feat\.|ft\.|featuring|with)\s+[^\)\]]+[\)\]]/gi, '').trim();
        return {
          ...t,
          title: cleanTitle,
          featuredArtists: []
        };
      })
    });
  };

  const handleApplyPreset = (url: string) => {
    setSpotifyUrl(url);
    handleFetchAlbum(url);
  };

  const handleToggleTrack = (id: string) => {
    if (!albumData) return;
    setAlbumData({
      ...albumData,
      tracks: albumData.tracks.map(t => (t.id === id ? { ...t, selected: !t.selected } : t))
    });
  };

  const handleSelectAll = (select: boolean) => {
    if (!albumData) return;
    setAlbumData({
      ...albumData,
      tracks: albumData.tracks.map(t => ({ ...t, selected: select }))
    });
  };

  const handleUpdateTrackGenre = (id: string, newGenre: Genre) => {
    if (!albumData) return;
    setAlbumData({
      ...albumData,
      tracks: albumData.tracks.map(t => (t.id === id ? { ...t, genre: newGenre } : t))
    });
  };

  const handleUpdateAlbumGenre = (newGenre: Genre) => {
    if (!albumData) return;
    setAlbumData({
      ...albumData,
      genre: newGenre,
      tracks: albumData.tracks.map(t => ({ ...t, genre: newGenre }))
    });
  };

  const handleUpdateTrackTitle = (id: string, newTitle: string) => {
    if (!albumData) return;
    setAlbumData({
      ...albumData,
      tracks: albumData.tracks.map(t => (t.id === id ? { ...t, title: newTitle } : t))
    });
  };

  const handleUpdateTrackDuration = (id: string, newDuration: string) => {
    if (!albumData) return;
    setAlbumData({
      ...albumData,
      tracks: albumData.tracks.map(t => (t.id === id ? { ...t, duration: newDuration } : t))
    });
  };

  const handleDeleteTrack = (id: string) => {
    if (!albumData) return;
    const filtered = albumData.tracks.filter(t => t.id !== id);
    // Renumber
    const renumbered = filtered.map((t, idx) => ({ ...t, trackNumber: idx + 1 }));
    setAlbumData({
      ...albumData,
      tracks: renumbered
    });
  };

  const handleAddCustomTrack = () => {
    if (!albumData || !customTrackTitle.trim()) return;
    const newTrack: SpotifyImportedTrack = {
      id: `custom_trk_${Date.now()}`,
      trackNumber: albumData.tracks.length + 1,
      title: customTrackTitle.trim(),
      duration: customTrackDuration.trim() || '3:00',
      durationMs: 180000,
      genre: albumData.genre,
      featuredArtists: [],
      isExplicit: false,
      selected: true
    };

    setAlbumData({
      ...albumData,
      tracks: [...albumData.tracks, newTrack]
    });
    setCustomTrackTitle('');
    setShowAddTrackModal(false);
  };

  const handleCommitImport = () => {
    if (!albumData) return;
    const tracksToImport = albumData.tracks.filter(t => t.selected);
    if (tracksToImport.length === 0) {
      setErrorMsg('Please select at least one track to import.');
      return;
    }

    if (!freeImportMode && availableFunds < totalCost) {
      setErrorMsg(`Insufficient funds. You need $${totalCost.toLocaleString()} to import.`);
      return;
    }

    setIsImporting(true);

    setTimeout(() => {
      const prodTier: ProductionTier =
        selectedStudioTier === 'TopTier' ? 'Master' : selectedStudioTier === 'Indie' ? 'Commercial' : 'Lo-Fi';
      const qualityScore =
        selectedStudioTier === 'TopTier' ? 96 : selectedStudioTier === 'Indie' ? 84 : 72;

      const isSingle = tracksToImport.length === 1;
      const isAlbum = tracksToImport.length >= 8;
      const releaseFormat = isSingle ? ReleaseType.SINGLE : (isAlbum ? ReleaseType.ALBUM : ReleaseType.EP);
      const originalArtist = (albumData as any).originalArtistName || albumData.artistName || undefined;

      const newSongs: Song[] = tracksToImport.map((t, index) => {
        const finalTitle = (removeFeatures || !t.featuredArtists || t.featuredArtists.length === 0)
          ? t.title.replace(/[\(\[](?:feat\.|ft\.|featuring|with)\s+[^\)\]]+[\)\]]/gi, '').trim()
          : t.title;
        const finalFeatures = removeFeatures ? [] : (t.featuredArtists || []);

        return {
          id: Math.random().toString(36).substring(2, 11) + Date.now().toString(36) + index.toString(36),
          title: finalTitle,
          artistName: activeMember ? activeMember.name : artist.name,
          primaryArtist: originalArtist,
          memberId: activeMember ? activeMember.id : undefined,
          duration: t.duration,
          genre: t.genre,
          coverArt: albumData.coverArt,
          originalCoverArt: albumData.coverArt,
          status: 'Recorded',
          releaseDate: null,
          streams: 0,
          appleMusicStreams: 0,
          youtubeMusicStreams: 0,
          amazonMusicStreams: 0,
          soundCloudStreams: 0,
          sales: 0,
          radioSpins: 0,
          releaseType: releaseFormat,
          projectTitle: isSingle ? '' : albumData.title,
          trackNumber: isSingle ? 1 : t.trackNumber,
          dailyStreamGains: [],
          dailySalesGains: [],
          monthlyListeners: 0,
          wasSingle: isSingle,
          featuredArtists: finalFeatures,
          studioTier: selectedStudioTier,
          lyricDepth: selectedLyricDepth,
          productionTier: prodTier,
          recordingCost: freeImportMode ? 0 : Math.round(totalCost / tracksToImport.length),
          quality: qualityScore,
          isExplicit: t.isExplicit,
          previewUrl: t.previewUrl || null
        };
      });

      if (activeMember) {
        const updatedMembers = (artist.groupMembers || []).map(m =>
          m.id === activeMember.id
            ? { ...m, soloMoney: Math.max(0, m.soloMoney - (freeImportMode ? 0 : totalCost)) }
            : m
        );
        onUpdateArtist({
          ...artist,
          groupMembers: updatedMembers,
          songs: [...(artist.songs || []), ...newSongs]
        });
      } else {
        onUpdateArtist({
          ...artist,
          songs: [...(artist.songs || []), ...newSongs],
          stats: {
            ...artist.stats,
            money: Math.max(0, artist.stats.money - (freeImportMode ? 0 : totalCost))
          }
        });
      }

      setIsImporting(false);
      setImportSuccessCount(newSongs.length);
      setLastImportedSongs(newSongs);
    }, 1200);
  };

  return (
    <div className="space-y-5 animate-in fade-in duration-300">
      {/* Importer Hero Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-zinc-950 via-zinc-900 to-[#0e2417] border border-[#1DB954]/20 p-4 shadow-[0_20px_60px_rgba(0,0,0,0.6)]">
        <div className="absolute -right-12 -top-12 w-40 h-40 bg-[#1DB954]/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col items-start gap-3">
          <div className="flex items-center justify-between w-full gap-2">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#1DB954]/10 border border-[#1DB954]/30 text-[#1DB954] text-[9px] font-black uppercase tracking-widest">
              <Icons.Spotify size={12} />
              <span>Spotify Link Importer</span>
            </div>
            <div className="text-right shrink-0">
              <span className="text-[9px] font-black uppercase tracking-wider text-zinc-500 block">Funds</span>
              <span className="text-sm font-black text-emerald-400 font-mono">
                ${(activeMember ? activeMember.soloMoney : artist.stats?.money || 0).toLocaleString()}
              </span>
            </div>
          </div>
          <div className="space-y-1">
            <h2 className="text-2xl font-black tracking-tight text-white uppercase italic leading-tight">
              Spotify Album Import
            </h2>
            <p className="text-zinc-400 text-[11px] leading-relaxed">
              Paste any Spotify album link below to extract the tracklist, exact durations, and genre into your studio booth.
            </p>
          </div>
        </div>

        {/* Input Form Card */}
        <div className="mt-4 space-y-3">
          <div className="flex flex-col gap-2.5">
            <div className="relative">
              <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#1DB954]">
                <Icons.Spotify size={16} />
              </div>
              <input
                type="text"
                value={spotifyUrl}
                onChange={e => setSpotifyUrl(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleFetchAlbum()}
                placeholder="Paste Spotify album link..."
                className="w-full h-11 pl-10 pr-12 rounded-xl bg-black/50 border border-white/10 font-bold text-xs text-white placeholder:text-zinc-600 outline-none focus:border-[#1DB954] focus:ring-1 focus:ring-[#1DB954]/50 transition-all shadow-inner"
              />
              {spotifyUrl && (
                <button
                  onClick={() => setSpotifyUrl('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white text-[10px] font-bold"
                >
                  Clear
                </button>
              )}
            </div>

            <button
              onClick={() => handleFetchAlbum()}
              disabled={isLoading || !spotifyUrl.trim()}
              className="w-full h-11 px-4 bg-[#1DB954] hover:bg-[#1ed760] text-black font-black text-xs uppercase tracking-widest rounded-xl shadow-[0_10px_25px_rgba(29,185,84,0.3)] disabled:opacity-40 transition-all active:scale-95 flex items-center justify-center gap-2 cursor-pointer"
            >
              {isLoading ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-black border-t-transparent rounded-full animate-spin" />
                  <span>Analyzing...</span>
                </>
              ) : (
                <>
                  <Icons.Download size={15} />
                  <span>Fetch Album</span>
                </>
              )}
            </button>
          </div>

          {/* Quick Presets for Instant Testing */}
          <div className="space-y-1.5 pt-1">
            <span className="text-[9px] font-black uppercase tracking-widest text-zinc-500 block">
              Popular Presets:
            </span>
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
              {PRESET_SPOTIFY_ALBUMS.map(p => (
                <button
                  key={p.title}
                  onClick={() => handleApplyPreset(p.spotifyUrl)}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white/[0.03] hover:bg-white/[0.08] border border-white/5 hover:border-[#1DB954]/40 text-zinc-300 hover:text-white text-[11px] font-bold transition-all group shrink-0"
                >
                  <img src={p.coverArt} alt={p.title} className="w-4 h-4 rounded object-cover" />
                  <span>{p.title}</span>
                  <span className="text-[9px] text-[#1DB954] opacity-75 font-mono">({p.genre})</span>
                </button>
              ))}
            </div>
          </div>

          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-[11px] font-bold flex items-center justify-between gap-2">
              <span>⚠️ {errorMsg}</span>
              <button onClick={() => setErrorMsg(null)} className="text-zinc-400 hover:text-white text-xs shrink-0">✕</button>
            </div>
          )}
        </div>
      </div>

      {/* Success Banner */}
      {importSuccessCount !== null && (
        <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-950/80 via-zinc-900 to-zinc-950 border border-emerald-500/40 shadow-[0_15px_40px_rgba(16,185,129,0.2)] flex flex-col items-start gap-3 animate-in zoom-in-95">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center border border-emerald-500/40 shrink-0">
              <Icons.Verified size={20} />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-black text-white">
                {importSuccessCount === 1 ? 'Single Track Imported!' : 'Import Successful!'}
              </h3>
              <p className="text-zinc-400 text-[11px] mt-0.5 leading-snug">
                {importSuccessCount === 1 ? (
                  <>
                    Added <span className="text-emerald-400 font-bold">1 Single</span> ("{lastImportedSongs[0]?.title}") to your Studio catalog.
                  </>
                ) : (
                  <>
                    Added <span className="text-emerald-400 font-bold">{importSuccessCount} tracks</span> under{' '}
                    <span className="text-white font-bold">"{albumData?.title}"</span>.
                  </>
                )}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 w-full">
            <button
              onClick={() => onGoToRelease(lastImportedSongs, lastImportedSongs.length === 1 ? '' : albumData?.title, albumData?.coverArt)}
              className="px-3 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-[10px] font-black uppercase tracking-wider transition-all shadow-[0_8px_20px_rgba(99,102,241,0.3)]"
            >
              Go to Release
            </button>
            <button
              onClick={onGoToDashboard}
              className="px-3 py-2.5 bg-white/5 hover:bg-white/10 text-zinc-300 hover:text-white rounded-xl text-[10px] font-bold transition-all"
            >
              Dashboard
            </button>
          </div>
        </div>
      )}

      {/* Album Preview & Tracklist Section */}
      {albumData && (
        <div className="space-y-4 animate-in slide-in-from-bottom-6 duration-300">
          {/* Header Card: Album Meta & Global Genre */}
          <div className="glass-card rounded-3xl p-4 border-white/10 shadow-2xl relative overflow-hidden space-y-4">
            <div className="flex items-start gap-3.5">
              {/* Artwork */}
              <div className="flex flex-col items-center gap-1.5 shrink-0">
                <div 
                  onClick={() => albumCoverInputRef.current?.click()}
                  className="w-24 h-24 rounded-2xl overflow-hidden bg-black/40 border-2 border-dashed border-white/20 hover:border-[#1DB954] shadow-xl relative group cursor-pointer transition-all"
                >
                  {albumData.coverArt ? (
                    <img src={albumData.coverArt} alt={albumData.title} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center text-zinc-600">
                      <Icons.Disc size={28} />
                      <span className="text-[8px] font-bold text-zinc-500 mt-1 uppercase">No Art</span>
                    </div>
                  )}
                  <div className="absolute inset-0 bg-black/75 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center text-white gap-1 p-1 text-center">
                    <Icons.Upload size={16} className="text-[#1DB954]" />
                    <span className="text-[8px] font-black uppercase tracking-wider">Change</span>
                  </div>
                  <input 
                    type="file" 
                    ref={albumCoverInputRef} 
                    accept="image/*" 
                    className="hidden" 
                    onChange={handleAlbumCoverUpload} 
                  />
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => albumCoverInputRef.current?.click()}
                    className="flex items-center gap-1 px-2 py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[9px] font-black uppercase text-zinc-300 hover:text-white cursor-pointer"
                  >
                    <Icons.Camera size={10} className="text-[#1DB954]" />
                    <span>Art</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowCoverUrlModal(true)}
                    className="px-2 py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[9px] font-bold text-zinc-400 hover:text-white cursor-pointer"
                    title="Paste Image Link"
                  >
                    URL
                  </button>
                </div>
              </div>

              <div className="space-y-1 min-w-0 flex-1">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-[9px] font-black px-2 py-0.5 rounded-full bg-[#1DB954]/20 text-[#1DB954] border border-[#1DB954]/30 uppercase tracking-widest">
                    Imported
                  </span>
                  <span className="text-[9px] text-zinc-500 font-bold uppercase tracking-wider">
                    {albumData.tracks.length} Tracks • {albumData.totalDurationFormatted}
                  </span>
                </div>
                <h3 className="text-lg font-black text-white tracking-tight leading-snug break-words">
                  {albumData.title}
                </h3>
                <p className="text-zinc-400 text-[11px] font-bold truncate">
                  By <span className="text-zinc-200">{activeMember ? activeMember.name : artist.name}</span>
                </p>
                <p className="text-[9px] text-emerald-400 font-semibold leading-snug">
                  ✓ Artwork applies to all imported tracks
                </p>
              </div>
            </div>

            {/* Genre & Controls */}
            <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-white/5">
              <div className="space-y-1">
                <label className="text-[8px] font-black uppercase tracking-[0.15em] text-zinc-400 block">
                  Primary Genre
                </label>
                <select
                  value={albumData.genre}
                  onChange={e => handleUpdateAlbumGenre(e.target.value as Genre)}
                  className="w-full h-10 px-2.5 rounded-xl bg-white/[0.04] border border-white/10 font-bold text-[11px] text-white outline-none focus:border-[#1DB954] cursor-pointer"
                >
                  {GENRES.map(g => (
                    <option key={g} value={g} className="text-black bg-white">
                      {g}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[8px] font-black uppercase tracking-[0.15em] text-zinc-400 block">
                  Studio Tier
                </label>
                <select
                  value={selectedStudioTier}
                  onChange={e => setSelectedStudioTier(e.target.value as StudioTier)}
                  className="w-full h-10 px-2.5 rounded-xl bg-white/[0.04] border border-white/10 font-bold text-[11px] text-white outline-none focus:border-[#1DB954] cursor-pointer"
                >
                  <option value="Home" className="text-black bg-white">DIY ($250/trk)</option>
                  <option value="Indie" className="text-black bg-white">Pro ($1,200/trk)</option>
                  <option value="TopTier" className="text-black bg-white">Master ($5k/trk)</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[8px] font-black uppercase tracking-[0.15em] text-zinc-400 block">
                  Added Features
                </label>
                <button
                  type="button"
                  onClick={() => handleToggleRemoveFeatures(!removeFeatures)}
                  className={`w-full h-10 px-2.5 rounded-xl border text-[10px] font-black uppercase tracking-wider transition-all flex items-center gap-1.5 cursor-pointer ${
                    removeFeatures
                      ? 'bg-rose-500/20 border-rose-500/50 text-rose-300'
                      : 'bg-white/[0.04] border-white/10 text-zinc-300 hover:border-white/20'
                  }`}
                >
                  <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${removeFeatures ? 'bg-rose-400' : 'bg-emerald-400'}`} />
                  <span className="truncate">{removeFeatures ? 'Solo (No Feat.)' : 'Keep Features'}</span>
                </button>
              </div>

              <div className="space-y-1">
                <label className="text-[8px] font-black uppercase tracking-[0.15em] text-zinc-400 block">
                  Import Mode
                </label>
                <button
                  onClick={() => setFreeImportMode(!freeImportMode)}
                  className={`w-full h-10 px-2.5 rounded-xl border text-[10px] font-black uppercase tracking-wider transition-all flex items-center gap-1.5 cursor-pointer ${
                    freeImportMode
                      ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                      : 'bg-white/[0.04] border-white/10 text-zinc-400'
                  }`}
                >
                  <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${freeImportMode ? 'bg-emerald-400 animate-pulse' : 'bg-zinc-600'}`} />
                  <span className="truncate">{freeImportMode ? 'Free Pass' : 'Pay Costs'}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Tracklist Table */}
          <div className="glass-card rounded-3xl p-4 border-white/10 shadow-2xl space-y-3">
            <div className="flex flex-col gap-2.5 pb-3 border-b border-white/5">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-sm font-black uppercase tracking-tight text-white flex items-center gap-1.5">
                  <span>Tracklist</span>
                  <span className="text-[11px] text-zinc-500 font-mono font-normal">
                    ({selectedTracksCount}/{albumData.tracks.length})
                  </span>
                </h4>
                <button
                  onClick={() => setShowAddTrackModal(true)}
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-[10px] font-bold text-zinc-300 hover:text-white transition-all cursor-pointer shrink-0"
                >
                  <Icons.Plus size={12} />
                  <span>Add Track</span>
                </button>
              </div>
              <div className="flex items-center flex-wrap gap-2 text-[10px] font-bold">
                <button
                  onClick={() => handleSelectAll(true)}
                  className="text-zinc-400 hover:text-white transition-colors cursor-pointer"
                >
                  Select All
                </button>
                <span className="text-zinc-600">•</span>
                <button
                  onClick={() => handleSelectAll(false)}
                  className="text-zinc-400 hover:text-white transition-colors cursor-pointer"
                >
                  Deselect All
                </button>
                <span className="text-zinc-600">•</span>
                <button
                  type="button"
                  onClick={() => handleToggleRemoveFeatures(!removeFeatures)}
                  className={`transition-colors cursor-pointer ${
                    removeFeatures ? 'text-rose-400 hover:text-rose-300' : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {removeFeatures ? 'Restore Features' : 'Remove Features'}
                </button>
              </div>
            </div>

            {/* Track Rows */}
            <div className="divide-y divide-white/5">
              {albumData.tracks.map((t) => (
                <div
                  key={t.id}
                  className={`py-2.5 px-1.5 rounded-xl flex flex-col gap-2 transition-colors ${
                    t.selected ? 'hover:bg-white/[0.02]' : 'opacity-40 hover:opacity-75'
                  }`}
                >
                  <div className="flex items-center gap-2 flex-1 min-w-0">
                    <input
                      type="checkbox"
                      checked={t.selected}
                      onChange={() => handleToggleTrack(t.id)}
                      className="w-4 h-4 rounded accent-[#1DB954] cursor-pointer shrink-0"
                    />
                    <span className="text-[11px] font-black text-zinc-500 font-mono w-5 text-right shrink-0">
                      {t.trackNumber}
                    </span>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={t.title}
                          onChange={e => handleUpdateTrackTitle(t.id, e.target.value)}
                          className="w-full bg-transparent font-bold text-xs text-white focus:bg-white/10 px-1.5 py-0.5 rounded outline-none transition-colors truncate"
                        />
                        {t.isExplicit && <Icons.Explicit size={12} />}
                      </div>

                      {t.featuredArtists && t.featuredArtists.length > 0 && (
                        <div className="flex items-center gap-1.5 px-1.5 mt-0.5">
                          <p className="text-[10px] text-zinc-500 truncate">
                            Feat. {t.featuredArtists.join(', ')}
                          </p>
                          <button
                            type="button"
                            onClick={() => handleRemoveTrackFeatures(t.id)}
                            className="text-[9px] font-bold text-zinc-500 hover:text-rose-400 hover:bg-rose-500/10 px-1 py-0.5 rounded transition-all cursor-pointer flex items-center gap-0.5 shrink-0"
                            title="Remove feature from this track"
                          >
                            <span>✕</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Track Duration, Genre, and Delete */}
                  <div className="flex items-center justify-between gap-2 pl-7">
                    <div className="flex items-center gap-2">
                      <div className="flex items-center gap-1 text-zinc-400">
                        <Icons.Clock size={11} className="text-zinc-600" />
                        <input
                          type="text"
                          value={t.duration}
                          onChange={e => handleUpdateTrackDuration(t.id, e.target.value)}
                          className="w-12 bg-white/[0.03] border border-white/5 font-mono text-[11px] font-bold text-center text-zinc-300 rounded px-1 py-0.5 outline-none focus:border-[#1DB954]"
                        />
                      </div>

                      <select
                        value={t.genre}
                        onChange={e => handleUpdateTrackGenre(t.id, e.target.value as Genre)}
                        className="h-7 px-2 rounded-lg bg-white/[0.03] border border-white/5 text-[10px] font-bold text-zinc-300 outline-none focus:border-[#1DB954] cursor-pointer"
                      >
                        {GENRES.map(g => (
                          <option key={g} value={g} className="text-black bg-white">
                            {g}
                          </option>
                        ))}
                      </select>
                    </div>

                    <button
                      onClick={() => handleDeleteTrack(t.id)}
                      className="text-zinc-600 hover:text-rose-400 p-1 rounded-lg transition-colors cursor-pointer text-xs"
                      title="Remove Track"
                    >
                      ✕
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Import Footer Action Bar */}
            <div className="pt-4 border-t border-white/10 flex flex-col gap-3">
              <div className="flex items-center justify-between text-xs">
                <p className="text-zinc-400 font-bold">
                  To Record: <span className="text-white font-black">{selectedTracksCount} Songs</span>
                </p>
                <p className="text-[11px] text-zinc-500">
                  {freeImportMode ? (
                    <span className="text-emerald-400 font-bold">Free Pass Active</span>
                  ) : (
                    <span>${totalCost.toLocaleString()} (${costPerTrack}/trk)</span>
                  )}
                </p>
              </div>

              <button
                onClick={handleCommitImport}
                disabled={isImporting || selectedTracksCount === 0 || (!freeImportMode && availableFunds < totalCost)}
                className="w-full px-5 py-3.5 bg-[#1DB954] hover:bg-[#1ed760] text-black font-black text-xs uppercase tracking-[0.18em] rounded-2xl shadow-[0_12px_30px_rgba(29,185,84,0.35)] disabled:opacity-40 transition-all active:scale-95 flex items-center justify-center gap-2 cursor-pointer"
              >
                {isImporting ? (
                  <>
                    <div className="w-2.5 h-2.5 rounded-full bg-black animate-ping" />
                    <span>Importing Stems...</span>
                  </>
                ) : (
                  <>
                    <Icons.Upload size={15} />
                    <span>{selectedTracksCount === 1 ? 'Import Single to Booth' : `Import ${selectedTracksCount} Tracks to Booth`}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Custom Track Modal */}
      {showAddTrackModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-3">
          <div className="glass-card rounded-3xl p-5 max-w-[400px] w-full border border-white/10 shadow-2xl space-y-4">
            <h3 className="text-base font-black text-white uppercase tracking-tight">
              Add Track to {albumData?.title}
            </h3>

            <div className="space-y-3">
              <div>
                <label className="text-[10px] font-black uppercase tracking-widest text-zinc-400 block mb-1">
                  Track Title
                </label>
                <input
                  type="text"
                  value={customTrackTitle}
                  onChange={e => setCustomTrackTitle(e.target.value)}
                  placeholder="e.g. You're Losing Me (From The Vault)"
                  className="w-full h-11 px-3 rounded-xl bg-white/[0.04] border border-white/10 text-xs font-bold text-white outline-none focus:border-[#1DB954]"
                />
              </div>

              <div>
                <label className="text-[10px] font-black uppercase tracking-widest text-zinc-400 block mb-1">
                  Duration (M:SS)
                </label>
                <input
                  type="text"
                  value={customTrackDuration}
                  onChange={e => setCustomTrackDuration(e.target.value)}
                  placeholder="3:15"
                  className="w-full h-11 px-3 rounded-xl bg-white/[0.04] border border-white/10 text-xs font-bold font-mono text-white outline-none focus:border-[#1DB954]"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setShowAddTrackModal(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-zinc-400 hover:text-white"
              >
                Cancel
              </button>
              <button
                onClick={handleAddCustomTrack}
                disabled={!customTrackTitle.trim()}
                className="px-5 py-2.5 bg-[#1DB954] hover:bg-[#1ed760] text-black rounded-xl text-xs font-black uppercase tracking-wider disabled:opacity-40 cursor-pointer"
              >
                Add Track
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Paste Cover Art Image URL Modal */}
      {showCoverUrlModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3">
          <div className="bg-[#181818] border border-white/10 rounded-2xl p-5 w-full max-w-[400px] space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-black text-white uppercase tracking-tight flex items-center gap-2">
                <Icons.Upload size={16} className="text-[#1DB954]" />
                Custom Artwork URL
              </h3>
              <button
                onClick={() => setShowCoverUrlModal(false)}
                className="text-zinc-500 hover:text-white text-xs font-bold"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-zinc-400 leading-relaxed">
              Paste direct image link (PNG, JPG, WebP) for <span className="text-white font-bold">{albumData?.title}</span>.
            </p>

            <div className="space-y-3">
              <div>
                <label className="text-[10px] font-black uppercase tracking-widest text-zinc-400 block mb-1">
                  Image Web Address
                </label>
                <input
                  type="text"
                  value={customCoverUrl}
                  onChange={e => setCustomCoverUrl(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && handleApplyCoverUrl()}
                  placeholder="https://example.com/album-artwork.jpg"
                  className="w-full h-11 px-3 rounded-xl bg-white/[0.04] border border-white/10 text-xs font-bold text-white outline-none focus:border-[#1DB954]"
                />
              </div>

              {customCoverUrl.trim() && (
                <div className="flex items-center gap-3 p-3 rounded-xl bg-white/5 border border-white/10">
                  <img
                    src={customCoverUrl}
                    alt="Preview"
                    className="w-12 h-12 rounded-lg object-cover bg-black/40 border border-white/10"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="%23888" stroke-width="2"><rect width="18" height="18" x="3" y="3" rx="2"/><circle cx="9" cy="9" r="2"/></svg>';
                    }}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-white truncate">Image Preview</p>
                    <p className="text-[10px] text-zinc-400 truncate">{customCoverUrl}</p>
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => {
                  setShowCoverUrlModal(false);
                  setCustomCoverUrl('');
                }}
                className="px-4 py-2 rounded-xl text-xs font-bold text-zinc-400 hover:text-white"
              >
                Cancel
              </button>
              <button
                onClick={handleApplyCoverUrl}
                disabled={!customCoverUrl.trim()}
                className="px-5 py-2.5 bg-[#1DB954] hover:bg-[#1ed760] text-black rounded-xl text-xs font-black uppercase tracking-wider disabled:opacity-40 cursor-pointer"
              >
                Apply Artwork
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
