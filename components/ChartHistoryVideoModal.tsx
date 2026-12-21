import React, { useState, useEffect, useRef, useMemo } from 'react';
import { ArtistProfile, Song, BillboardHistory, BillboardEntry, Billboard200History, Billboard200Entry, Tweet } from '../types';
import { Play, Pause, RotateCcw, Download, Camera, X, Volume2, VolumeX, BarChart2, Share2, CheckCircle2 } from 'lucide-react';
import { fetchAudioPreview, ChartAudioSynthesizer, ChartAudioEngine } from '../src/utils/chartAudioUtils';
import { 
  getPlayerReleasedSongs, 
  getArtistNamesList, 
  getPlayerReleasedAlbums, 
  matchPlayerSongEntry, 
  matchPlayerAlbumEntry, 
  cleanTitleForMatching 
} from '../src/utils/chartFilterUtils';

export type ChartType = 
  | 'hot100' 
  | 'bb200' 
  | 'global200' 
  | 'globalExclUs' 
  | 'ukSingles' 
  | 'rap100' 
  | 'rap200'
  | 'country100' 
  | 'country200'
  | 'alt100'
  | 'alt200';

interface ChartHistoryVideoModalProps {
  artist: ArtistProfile;
  onClose: () => void;
  initialEra?: string;
  initialChartType?: ChartType;
  onUpdateArtist?: (updated: ArtistProfile) => void;
}

interface SongTrajectoryPoint {
  date: string;
  rank: number; // 1 - 100, or 105 for off-chart
}

interface ProcessedTrackData {
  id: string;
  title: string;
  coverArt: string | null;
  color: string;
  points: SongTrajectoryPoint[];
  peakRank: number;
  weeksOnChart: number;
  projectTitle?: string;
  hasCharted: boolean;
  weeklyRanks: Map<string, number>;
}

const NEON_PALETTE = [
  '#ff2d75', // Hot Pink
  '#00e5ff', // Electric Cyan
  '#ff9100', // Amber Orange
  '#00e676', // Neon Lime
  '#a855f7', // Vibrant Purple
  '#38bdf8', // Sky Blue
  '#f43f5e', // Rose Red
  '#facc15', // Radiant Yellow
  '#e879f9', // Bubblegum
  '#2dd4bf', // Teal
];

const CHART_LABELS: Record<ChartType, string> = {
  hot100: 'Billboard Hot 100™',
  bb200: 'Billboard 200™ Albums',
  global200: 'Billboard Global 200',
  globalExclUs: 'Billboard Global Excl. U.S.',
  ukSingles: 'Official UK Singles Chart',
  rap100: 'Hot R&B/Hip-Hop Songs',
  rap200: 'Top R&B/Hip-Hop Albums',
  country100: 'Hot Country Songs',
  country200: 'Top Country Albums',
  alt100: 'Alternative Songs',
  alt200: 'Alternative Albums'
};

export const ChartHistoryVideoModal: React.FC<ChartHistoryVideoModalProps> = ({
  artist,
  onClose,
  initialEra,
  initialChartType = 'hot100',
  onUpdateArtist
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const synthRef = useRef<ChartAudioSynthesizer | null>(null);
  const audioEngineRef = useRef<ChartAudioEngine | null>(null);
  const animationFrameId = useRef<number | null>(null);
  const weekFloatRef = useRef<number>(0);
  const currentPlayingSongIdRef = useRef<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const isRecordingRef = useRef<boolean>(false);
  const startWeekRef = useRef<number>(0);
  const autoPostToXRef = useRef<boolean>(false);

  // Video State
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1.0);
  const [currentWeekIndex, setCurrentWeekIndex] = useState<number>(0);
  const [selectedChartType, setSelectedChartType] = useState<ChartType>(initialChartType);
  const [selectedEra, setSelectedEra] = useState<string>(initialEra || 'All');
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [volume, setVolume] = useState<number>(0.75);
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [recordingProgress, setRecordingProgress] = useState<number>(0);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [audioLoading, setAudioLoading] = useState<boolean>(true);
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
  const [shareToast, setShareToast] = useState<string | null>(null);
  const [isPostingToX, setIsPostingToX] = useState<boolean>(false);

  // Strictly identify player's RELEASED songs & albums
  const releasedSongs = useMemo(() => getPlayerReleasedSongs(artist), [artist.songs]);
  const artistNamesList = useMemo(() => getArtistNamesList(artist), [artist.name, artist.members, artist.groupMembers]);
  const releasedAlbums = useMemo(() => getPlayerReleasedAlbums(artist), [artist.songs, artist.albums]);

  // Get active chart history based on chart type selection
  const rawChartHistory = useMemo(() => {
    switch (selectedChartType) {
      case 'bb200':
        return artist.billboard200History || [];
      case 'alt200':
        return artist.billboardAlternative200History || [];
      case 'rap200':
        return artist.billboardRap200History || [];
      case 'country200':
        return artist.billboardCountry200History || [];
      case 'global200':
        return artist.billboardGlobalHistory || [];
      case 'globalExclUs':
        return artist.billboardGlobalExclUsHistory || [];
      case 'ukSingles':
        return artist.ukSinglesHistory || [];
      case 'rap100':
        return artist.billboardRapHistory || [];
      case 'country100':
        return artist.billboardCountryHistory || [];
      case 'alt100':
        return artist.billboardAlternativeHistory || [];
      case 'hot100':
      default:
        return artist.billboardHistory || [];
    }
  }, [artist, selectedChartType]);

  const isAlbumChart = selectedChartType === 'bb200' || selectedChartType === 'alt200' || selectedChartType === 'rap200' || selectedChartType === 'country200';

  // Distinct Eras list from released songs & albums
  const availableEras = useMemo(() => {
    const set = new Set<string>();
    releasedAlbums.forEach(a => set.add(a.title));
    return Array.from(set);
  }, [releasedAlbums]);

  // Build 100% REAL Chronological Timeline and Track Trajectories (Released works ONLY)
  const { allDates, processedTracks, currentEraTitle, eraCoverArt, totalPlayerEntriesInHistory } = useMemo(() => {
    // 1. Gather ONLY REAL chronological weeks from the actual chart history
    const weeksList = (rawChartHistory || []).filter(w => w && w.weekDate && Array.isArray(w.entries));
    const dates = weeksList.map(w => w.weekDate);

    // 2. Identify every player work that actually charted in this history
    const playerTrackMap = new Map<string, {
      id: string;
      title: string;
      coverArt: string | null;
      peakRank: number;
      weeksOnChart: number;
      projectTitle?: string;
      weeklyRanks: Map<string, number>;
    }>();

    let totalEntriesFound = 0;

    weeksList.forEach(week => {
      const date = week.weekDate;
      (week.entries || []).forEach(e => {
        if (!e) return;
        if (isAlbumChart) {
          const matchedAlbum = matchPlayerAlbumEntry(e, releasedAlbums, artistNamesList);
          if (!matchedAlbum) return;

          totalEntriesFound++;
          const canonTitle = matchedAlbum.title;
          const key = matchedAlbum.cleanTitle;

          let record = playerTrackMap.get(key);
          if (!record) {
            record = {
              id: key,
              title: canonTitle,
              coverArt: matchedAlbum.coverArt || (e.coverArt || null),
              peakRank: Number(e.rank) || 200,
              weeksOnChart: 1,
              projectTitle: canonTitle,
              weeklyRanks: new Map<string, number>()
            };
            playerTrackMap.set(key, record);
          } else {
            record.weeksOnChart += 1;
          }

          const rankNum = Number(e.rank) || 200;
          record.weeklyRanks.set(date, rankNum);
          if (rankNum < record.peakRank) {
            record.peakRank = rankNum;
          }
        } else {
          const matchedSong = matchPlayerSongEntry(e, releasedSongs, artistNamesList);
          if (!matchedSong) return;

          totalEntriesFound++;
          const canonTitle = matchedSong.title;
          const key = matchedSong.id;

          let record = playerTrackMap.get(key);
          if (!record) {
            record = {
              id: key,
              title: canonTitle,
              coverArt: matchedSong.originalCoverArt || matchedSong.coverArt || e.coverArt || null,
              peakRank: Number(e.rank) || 100,
              weeksOnChart: 1,
              projectTitle: matchedSong.projectTitle,
              weeklyRanks: new Map<string, number>()
            };
            playerTrackMap.set(key, record);
          } else {
            record.weeksOnChart += 1;
          }

          const rankNum = Number(e.rank) || 100;
          record.weeklyRanks.set(date, rankNum);
          if (rankNum < record.peakRank) {
            record.peakRank = rankNum;
          }
        }
      });
    });

    // 3. Filter by Era if selected
    let candidateTracks = Array.from(playerTrackMap.values());
    if (selectedEra !== 'All') {
      const cleanSelectedEra = cleanTitleForMatching(selectedEra);
      candidateTracks = candidateTracks.filter(t => {
        if (!t.projectTitle) return false;
        return cleanTitleForMatching(t.projectTitle) === cleanSelectedEra;
      });
    }

    // Sort by best peak rank (e.g. #1 first, #2 second)
    candidateTracks.sort((a, b) => a.peakRank - b.peakRank);

    // 4. Construct point trajectories using strictly REAL weekly ranks
    const processed: ProcessedTrackData[] = candidateTracks.map((track, idx) => {
      const color = NEON_PALETTE[idx % NEON_PALETTE.length];
      const points: SongTrajectoryPoint[] = [];

      dates.forEach(date => {
        if (track.weeklyRanks.has(date)) {
          points.push({ date, rank: track.weeklyRanks.get(date)! });
        } else {
          points.push({ date, rank: 105 }); // Off chart this week
        }
      });

      return {
        id: track.id,
        title: track.title,
        coverArt: track.coverArt,
        color,
        points,
        peakRank: track.peakRank,
        weeksOnChart: track.weeksOnChart,
        projectTitle: track.projectTitle,
        hasCharted: track.weeklyRanks.size > 0,
        weeklyRanks: track.weeklyRanks
      };
    });

    // Determine Era Title
    let eraTitle = CHART_LABELS[selectedChartType];
    if (selectedEra !== 'All') {
      eraTitle = `'${selectedEra}' Era`;
    } else if (candidateTracks.length > 0 && candidateTracks[0].projectTitle) {
      eraTitle = `'${candidateTracks[0].projectTitle}' Era`;
    }

    const cover = candidateTracks[0]?.coverArt || artist.profilePic || null;

    return {
      allDates: dates,
      processedTracks: processed,
      currentEraTitle: eraTitle,
      eraCoverArt: cover,
      totalPlayerEntriesInHistory: totalEntriesFound
    };
  }, [
    rawChartHistory,
    isAlbumChart,
    selectedChartType,
    selectedEra,
    artist.profilePic,
    releasedSongs,
    releasedAlbums,
    artistNamesList
  ]);

  const maxWeeks = allDates.length;

  // Determine earliest charting week index:
  // - For album eras (selectedEra !== 'All'): starts on the first single/track from that album era that charted
  // - For all eras (selectedEra === 'All'): starts at week 0 to show the full complete history
  const firstChartingWeekIndex = useMemo(() => {
    if (!allDates || allDates.length === 0 || !processedTracks || processedTracks.length === 0) {
      return 0;
    }

    if (selectedEra === 'All') {
      return 0;
    }

    for (let i = 0; i < allDates.length; i++) {
      const date = allDates[i];
      const hasChartEntry = processedTracks.some(t => t.weeklyRanks && t.weeklyRanks.has(date));
      if (hasChartEntry) {
        return i;
      }
    }

    return 0;
  }, [allDates, processedTracks, selectedEra]);

  // Synchronize starting timeline position when era or chart type changes
  useEffect(() => {
    weekFloatRef.current = firstChartingWeekIndex;
    setCurrentWeekIndex(firstChartingWeekIndex);
  }, [firstChartingWeekIndex, selectedEra, selectedChartType]);

  // Detect player's highest charting song in the CURRENT MOMENT (active week)
  const currentMomentData = useMemo(() => {
    if (!processedTracks || processedTracks.length === 0 || maxWeeks === 0) {
      const defaultSong = releasedSongs[0] || (artist.songs || [])[0] || null;
      return { song: defaultSong, rank: 0, title: defaultSong?.title || 'Theme' };
    }

    const weekIdx = Math.min(Math.max(0, currentWeekIndex), maxWeeks - 1);
    const dateAtWeek = allDates[weekIdx];

    // 1. Check all tracks charting this specific week
    const chartingThisWeek: { track: ProcessedTrackData; rank: number }[] = [];
    processedTracks.forEach(t => {
      if (t.weeklyRanks && dateAtWeek && t.weeklyRanks.has(dateAtWeek)) {
        chartingThisWeek.push({ track: t, rank: t.weeklyRanks.get(dateAtWeek)! });
      } else if (t.points && t.points[weekIdx]) {
        const r = t.points[weekIdx].rank;
        if (r <= (isAlbumChart ? 200 : 100)) {
          chartingThisWeek.push({ track: t, rank: r });
        }
      }
    });

    if (chartingThisWeek.length > 0) {
      // Sort by lowest numeric rank (highest position on chart: #1 beats #2)
      chartingThisWeek.sort((a, b) => a.rank - b.rank);
      const topInMoment = chartingThisWeek[0];
      const track = topInMoment.track;

      if (isAlbumChart) {
        const albumSongs = releasedSongs.filter(s =>
          s.projectTitle && cleanTitleForMatching(s.projectTitle) === cleanTitleForMatching(track.title)
        );
        if (albumSongs.length > 0) {
          const topAlbumSong = [...albumSongs].sort((a, b) => (b.streams || 0) - (a.streams || 0))[0];
          return { song: topAlbumSong, rank: topInMoment.rank, title: `${topAlbumSong.title}` };
        }
      }

      const songMatch = releasedSongs.find(s => s.id === track.id) ||
                        releasedSongs.find(s => cleanTitleForMatching(s.title) === cleanTitleForMatching(track.title)) ||
                        (artist.songs || []).find(s => s.id === track.id) ||
                        (artist.songs || []).find(s => cleanTitleForMatching(s.title) === cleanTitleForMatching(track.title)) ||
                        releasedSongs.find(s => {
                          const c1 = cleanTitleForMatching(s.title);
                          const c2 = cleanTitleForMatching(track.title);
                          return c1.length >= 4 && c2.length >= 4 && (c1.startsWith(c2) || c2.startsWith(c1));
                        });
      if (songMatch) {
        return { song: songMatch, rank: topInMoment.rank, title: songMatch.title };
      }

      return {
        song: { id: track.id, title: track.title, artistName: artist.name, previewUrl: null } as any,
        rank: topInMoment.rank,
        title: track.title
      };
    }

    // 2. If no track charting in this exact week, find the track from the closest week that had a charting track
    let closestTrack: ProcessedTrackData | null = null;
    let closestRank = 205;
    let minDistance = Infinity;

    for (let w = 0; w < maxWeeks; w++) {
      const dist = Math.abs(w - weekIdx);
      if (dist > minDistance) continue;
      const checkDate = allDates[w];

      processedTracks.forEach(t => {
        let r = 205;
        if (t.weeklyRanks && checkDate && t.weeklyRanks.has(checkDate)) {
          r = t.weeklyRanks.get(checkDate)!;
        } else if (t.points && t.points[w]) {
          r = t.points[w].rank;
        }

        if (r <= (isAlbumChart ? 200 : 100) && (dist < minDistance || (dist === minDistance && r < closestRank))) {
          minDistance = dist;
          closestRank = r;
          closestTrack = t;
        }
      });
    }

    if (closestTrack) {
      const track = closestTrack as ProcessedTrackData;
      if (isAlbumChart) {
        const albumSongs = releasedSongs.filter(s =>
          s.projectTitle && cleanTitleForMatching(s.projectTitle) === cleanTitleForMatching(track.title)
        );
        if (albumSongs.length > 0) {
          const topAlbumSong = [...albumSongs].sort((a, b) => (b.streams || 0) - (a.streams || 0))[0];
          return { song: topAlbumSong, rank: closestRank, title: `${topAlbumSong.title}` };
        }
      }

      const songMatch = releasedSongs.find(s => s.id === track.id) ||
                        releasedSongs.find(s => cleanTitleForMatching(s.title) === cleanTitleForMatching(track.title)) ||
                        (artist.songs || []).find(s => s.id === track.id) ||
                        (artist.songs || []).find(s => cleanTitleForMatching(s.title) === cleanTitleForMatching(track.title)) ||
                        releasedSongs.find(s => {
                          const c1 = cleanTitleForMatching(s.title);
                          const c2 = cleanTitleForMatching(track.title);
                          return c1.length >= 4 && c2.length >= 4 && (c1.startsWith(c2) || c2.startsWith(c1));
                        });
      if (songMatch) {
        return { song: songMatch, rank: closestRank, title: songMatch.title };
      }

      return {
        song: { id: track.id, title: track.title, artistName: artist.name, previewUrl: null } as any,
        rank: closestRank,
        title: track.title
      };
    }

    // 3. Fallback to first released song
    const fallbackSong = releasedSongs[0] || (artist.songs || [])[0] || null;
    return { song: fallbackSong, rank: 0, title: fallbackSong?.title || 'Theme Music' };
  }, [processedTracks, maxWeeks, currentWeekIndex, releasedSongs, isAlbumChart, artist.songs, allDates, artist.name]);

  const activeMomentSong = currentMomentData.song;

  // Pre-load audio preview URLs in the background for all released songs
  const [audioUrlMap, setAudioUrlMap] = useState<Record<string, string>>(() => {
    const initialMap: Record<string, string> = {};
    (releasedSongs || []).forEach(s => {
      if (s.previewUrl) {
        initialMap[s.id] = s.previewUrl;
      }
    });
    return initialMap;
  });
  const [currentPlayingSongId, setCurrentPlayingSongId] = useState<string | null>(null);

  useEffect(() => {
    let isCancelled = false;

    async function prefetchAudio() {
      let anyChanged = false;

      // Populate existing previews immediately into audioUrlMap so they can be played without waiting for network
      releasedSongs.forEach(s => {
        if (s.previewUrl) {
          setAudioUrlMap(prev => prev[s.id] ? prev : { ...prev, [s.id]: s.previewUrl! });
        }
      });

      // Parallel batch fetching for all released songs to ensure 100% authentic studio preview URLs
      await Promise.allSettled(
        releasedSongs.map(async (s) => {
          try {
            const url = await fetchAudioPreview(s.title, s.artistName || artist.name, {
              primaryArtist: s.primaryArtist,
              featuredArtists: s.featuredArtists,
              projectTitle: s.projectTitle,
              genre: s.genre,
              songId: s.id,
              existingPreviewUrl: s.previewUrl,
              catalogSongs: releasedSongs,
              coverArt: s.coverArt || (s as any).originalCoverArt
            });
            if (url && !isCancelled) {
              setAudioUrlMap(prev => ({ ...prev, [s.id]: url }));
              if (s.previewUrl !== url) {
                s.previewUrl = url;
                anyChanged = true;
              }
            } else if (s.previewUrl && !isCancelled) {
              setAudioUrlMap(prev => ({ ...prev, [s.id]: s.previewUrl! }));
            }
          } catch {
            if (s.previewUrl && !isCancelled) {
              setAudioUrlMap(prev => ({ ...prev, [s.id]: s.previewUrl! }));
            }
          }
        })
      );

      if (anyChanged && !isCancelled && onUpdateArtist && Array.isArray(artist.songs)) {
        onUpdateArtist({
          ...artist,
          songs: [...artist.songs]
        });
      }
    }

    prefetchAudio();
    return () => {
      isCancelled = true;
    };
  }, [releasedSongs, artist.name]);

  // Fetch / resolve audio for the song that is highest in the current moment without interrupting on sub-frame ticks
  useEffect(() => {
    if (!activeMomentSong) return;

    // Direct authentic preview for this song: check audioUrlMap or the song's own audioUrl/previewUrl
    const directPreview = activeMomentSong.audioUrl || activeMomentSong.previewUrl || null;
    const songDirectUrl = audioUrlMap[activeMomentSong.id] || directPreview;

    // If this song is already active and its audio is playing, avoid redundant restarts
    if (activeMomentSong.id === currentPlayingSongIdRef.current && audioUrl && audioUrl === songDirectUrl) {
      return;
    }

    currentPlayingSongIdRef.current = activeMomentSong.id;
    setCurrentPlayingSongId(activeMomentSong.id);

    // 1. Prefetched verified audio preview URL in map
    if (audioUrlMap[activeMomentSong.id]) {
      setAudioUrl(audioUrlMap[activeMomentSong.id]);
      setAudioLoading(false);
      return;
    }

    // 2. If the song itself already has an audioUrl or previewUrl, play it immediately!
    if (directPreview) {
      setAudioUrl(directPreview);
      setAudioUrlMap(prev => ({ ...prev, [activeMomentSong.id]: directPreview }));
      setAudioLoading(false);
      return;
    }

    // 3. Network fetch preview from iTunes API with rich song attributes
    let isCurrentSong = true;
    setAudioLoading(true);
    fetchAudioPreview(activeMomentSong.title, activeMomentSong.artistName || artist.name, {
      primaryArtist: (activeMomentSong as any).primaryArtist,
      featuredArtists: (activeMomentSong as any).featuredArtists,
      projectTitle: (activeMomentSong as any).projectTitle,
      genre: (activeMomentSong as any).genre,
      songId: activeMomentSong.id,
      existingPreviewUrl: directPreview,
      catalogSongs: releasedSongs,
      coverArt: (activeMomentSong as any).coverArt || (activeMomentSong as any).originalCoverArt
    })
      .then(found => {
        if (isCurrentSong && currentPlayingSongIdRef.current === activeMomentSong.id) {
          const finalUrl = found || activeMomentSong.previewUrl || null;
          setAudioUrl(finalUrl);
          if (finalUrl) {
            setAudioUrlMap(prev => ({ ...prev, [activeMomentSong.id]: finalUrl }));
            if (activeMomentSong.previewUrl !== finalUrl) {
              activeMomentSong.previewUrl = finalUrl;
            }
          }
          setAudioLoading(false);
        }
      })
      .catch(() => {
        if (isCurrentSong && currentPlayingSongIdRef.current === activeMomentSong.id) {
          if (activeMomentSong.previewUrl) {
            setAudioUrl(activeMomentSong.previewUrl);
          }
          setAudioLoading(false);
        }
      });

    return () => {
      isCurrentSong = false;
    };
  }, [activeMomentSong?.id, activeMomentSong?.title, activeMomentSong?.previewUrl, artist.name, audioUrlMap, audioUrl, releasedSongs]);

  // Dynamic Volume effect
  useEffect(() => {
    if (audioEngineRef.current) {
      audioEngineRef.current.setVolume(volume);
      audioEngineRef.current.setMuted(isMuted);
    }
  }, [volume, isMuted]);

  // Continuous Audio Playback effect: Always plays real song audio, seamlessly routes through Web Audio engine
  useEffect(() => {
    if (!audioEngineRef.current) {
      audioEngineRef.current = new ChartAudioEngine();
    }
    const engine = audioEngineRef.current;
    synthRef.current = engine as any;
    engine.setVolume(volume);
    engine.setMuted(isMuted);

    if (!isPlaying) {
      engine.pause();
      return;
    }

    engine.playSong(audioUrl);
  }, [isPlaying, isMuted, volume, audioUrl]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (audioEngineRef.current) {
        audioEngineRef.current.cleanup();
      }
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        try {
          mediaRecorderRef.current.stop();
        } catch {}
      }
      isRecordingRef.current = false;
      mediaRecorderRef.current = null;
    };
  }, []);

  const togglePlay = () => {
    const nextPlaying = !isPlaying;
    setIsPlaying(nextPlaying);
    if (!audioEngineRef.current) {
      audioEngineRef.current = new ChartAudioEngine();
    }
    const engine = audioEngineRef.current;
    synthRef.current = engine as any;
    if (nextPlaying) {
      engine.playSong(audioUrl);
    } else {
      engine.pause();
    }
  };

  // Pre-load images for smooth Canvas rendering
  const loadedImagesRef = useRef<Map<string, HTMLImageElement>>(new Map());
  useEffect(() => {
    processedTracks.forEach(t => {
      if (t.coverArt && !loadedImagesRef.current.has(t.coverArt)) {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.src = t.coverArt;
        img.onload = () => {
          loadedImagesRef.current.set(t.coverArt!, img);
        };
      }
    });

    if (eraCoverArt && !loadedImagesRef.current.has(eraCoverArt)) {
      const bgImg = new Image();
      bgImg.crossOrigin = 'anonymous';
      bgImg.src = eraCoverArt;
      bgImg.onload = () => {
        loadedImagesRef.current.set(eraCoverArt!, bgImg);
      };
    }
  }, [processedTracks, eraCoverArt]);

  // Main Canvas Render Loop (Faithfully renders the YouTube chart evolution layout using REAL stats)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let localWeekFloat = weekFloatRef.current;

    const renderFrame = () => {
      const width = canvas.width;
      const height = canvas.height;

      // 1. Dark Starfield Space Background
      ctx.fillStyle = '#06070a';
      ctx.fillRect(0, 0, width, height);

      // Star particles
      ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
      for (let i = 0; i < 90; i++) {
        const sx = ((i * 137.5) % width);
        const sy = ((i * 229.3) % height);
        const sr = (i % 3 === 0) ? 1.5 : 0.8;
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fill();
      }

      // If no weeks or no player entries recorded in real history yet
      if (maxWeeks === 0 || processedTracks.length === 0) {
        ctx.save();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
        ctx.font = 'bold 20px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
        ctx.fillText(`No ${CHART_LABELS[selectedChartType]} entries recorded in your history yet.`, width / 2, height / 2 - 20);
        ctx.font = '14px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
        ctx.fillStyle = 'rgba(0, 235, 156, 0.8)';
        ctx.fillText('Release music and advance past the Friday tracking update to record real chart data!', width / 2, height / 2 + 15);
        ctx.restore();
        return;
      }

      // 2. Centered Translucent Album Art Vignette
      if (eraCoverArt && loadedImagesRef.current.has(eraCoverArt)) {
        const bgImg = loadedImagesRef.current.get(eraCoverArt)!;
        ctx.save();
        ctx.globalAlpha = 0.18;
        const bgSize = Math.min(width * 0.7, height * 0.75);
        const bgX = (width - bgSize) / 2;
        const bgY = (height - bgSize) / 2 + 30;
        ctx.drawImage(bgImg, bgX, bgY, bgSize, bgSize);
        ctx.restore();
      }

      // 3. Grid Coordinates
      const gridLeft = 70;
      const gridRight = width - 40;
      const gridTop = 130;
      const gridBottom = height - 70;
      const gridHeight = gridBottom - gridTop;
      const gridWidth = gridRight - gridLeft;

      // Inverted Y-Axis: Rank 1 is near top, Rank 100 is at bottom
      const rankToY = (rank: number) => {
        if (rank <= 1) return gridTop + 15;
        if (rank > 100) return gridBottom + 40; // Off-screen
        const normalized = (rank - 1) / 99;
        return gridTop + 15 + normalized * (gridHeight - 30);
      };

      // 4. Horizontal Grid Lines (10, 20, 30, 40, 50, 60, 70, 80, 90, 100)
      const rankMarkers = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100];
      ctx.lineWidth = 1;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.font = 'bold 13px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';

      rankMarkers.forEach(rank => {
        const y = rankToY(rank);
        ctx.beginPath();
        ctx.moveTo(gridLeft, y);
        ctx.lineTo(gridRight, y);
        ctx.stroke();

        ctx.fillText(rank.toString(), gridLeft - 12, y);
      });

      // Top line for #1
      ctx.strokeStyle = 'rgba(0, 235, 156, 0.25)';
      ctx.beginPath();
      ctx.moveTo(gridLeft, rankToY(1));
      ctx.lineTo(gridRight, rankToY(1));
      ctx.stroke();

      // 5. Real Timeline Dates (Angled 45° across top axis)
      const visibleWeeksCount = Math.min(14, Math.max(6, maxWeeks));
      const windowStartWeek = Math.max(0, localWeekFloat - visibleWeeksCount + 3);
      const windowEndWeek = windowStartWeek + visibleWeeksCount;

      const weekToX = (weekIdx: number) => {
        if (maxWeeks <= 1) return gridLeft + gridWidth / 2;
        const norm = (weekIdx - windowStartWeek) / visibleWeeksCount;
        return gridLeft + norm * gridWidth;
      };

      ctx.save();
      ctx.font = 'bold 11px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.textAlign = 'left';

      for (let w = Math.floor(windowStartWeek); w <= Math.ceil(windowEndWeek); w++) {
        if (w >= 0 && w < allDates.length) {
          const dateX = weekToX(w);
          if (dateX >= gridLeft - 20 && dateX <= gridRight + 20) {
            ctx.save();
            ctx.translate(dateX, gridTop - 18);
            ctx.rotate(-Math.PI / 4); // 45° tilt
            ctx.fillText(allDates[w], 0, 0);
            ctx.restore();
          }
        }
      }
      ctx.restore();

      // 6. Draw Trajectory Lines for Each Song Using REAL Ranks
      let hasSongAtNo1 = false;
      let hasSongInTop10 = false;

      processedTracks.forEach((track) => {
        const points = track.points;
        if (!points || points.length === 0) return;

        const coords: { x: number; y: number; rank: number }[] = [];
        const floorWeek = Math.floor(localWeekFloat);
        const frac = localWeekFloat - floorWeek;

        for (let i = 0; i <= floorWeek && i < points.length; i++) {
          const r = points[i].rank;
          if (r <= 100) {
            coords.push({
              x: weekToX(i),
              y: rankToY(r),
              rank: r
            });
          }
        }

        // Interpolate current head position using real consecutive points
        let currentHeadX = 0;
        let currentHeadY = 0;
        let currentRank = 105;

        if (floorWeek < points.length) {
          const currentPt = points[floorWeek];
          const nextPt = points[Math.min(points.length - 1, floorWeek + 1)];
          const r1 = currentPt ? currentPt.rank : 105;
          const r2 = nextPt ? nextPt.rank : r1;

          if (r1 <= 100 || r2 <= 100) {
            currentRank = Math.round(r1 + (r2 - r1) * frac);
            currentHeadX = weekToX(localWeekFloat);
            currentHeadY = rankToY(currentRank);

            if (currentRank <= 1) hasSongAtNo1 = true;
            if (currentRank <= 10) hasSongInTop10 = true;
          }
        }

        // Draw smooth polyline for real charted weeks
        if (coords.length > 0) {
          ctx.save();
          ctx.strokeStyle = track.color;
          ctx.lineWidth = 4.5;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.shadowColor = track.color;
          ctx.shadowBlur = 10;

          ctx.beginPath();
          ctx.moveTo(coords[0].x, coords[0].y);

          for (let i = 1; i < coords.length; i++) {
            const xc = (coords[i].x + coords[i - 1].x) / 2;
            const yc = (coords[i].y + coords[i - 1].y) / 2;
            ctx.quadraticCurveTo(coords[i - 1].x, coords[i - 1].y, xc, yc);
          }

          if (currentRank <= 100 && currentHeadX > 0) {
            ctx.lineTo(currentHeadX, currentHeadY);
          }
          ctx.stroke();
          ctx.restore();
        }

        // Draw Floating Artwork Bubble Node + Song Title & Real Rank Label
        if (currentRank <= 100 && currentHeadX >= gridLeft - 10 && currentHeadX <= gridRight + 20) {
          ctx.save();

          const radius = 13;
          ctx.beginPath();
          ctx.arc(currentHeadX, currentHeadY, radius + 2, 0, Math.PI * 2);
          ctx.fillStyle = track.color;
          ctx.shadowColor = track.color;
          ctx.shadowBlur = 14;
          ctx.fill();

          const img = track.coverArt ? loadedImagesRef.current.get(track.coverArt) : null;
          ctx.save();
          ctx.beginPath();
          ctx.arc(currentHeadX, currentHeadY, radius, 0, Math.PI * 2);
          ctx.clip();

          if (img) {
            ctx.drawImage(img, currentHeadX - radius, currentHeadY - radius, radius * 2, radius * 2);
          } else {
            ctx.fillStyle = '#222';
            ctx.fillRect(currentHeadX - radius, currentHeadY - radius, radius * 2, radius * 2);
          }
          ctx.restore();

          // Title & Real Chart Rank
          ctx.font = '900 15px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
          ctx.fillStyle = track.color;
          ctx.shadowColor = '#000';
          ctx.shadowBlur = 6;
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillText(` ${track.title} ${currentRank}`, currentHeadX + radius + 4, currentHeadY);

          ctx.restore();
        }
      });

      // 7. Top Badges & Era Title
      // Top Left: TOP 10 badge with circle arrow up
      ctx.save();
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';

      ctx.beginPath();
      ctx.arc(36, 42, 14, 0, Math.PI * 2);
      ctx.fillStyle = hasSongInTop10 ? 'rgba(0, 235, 156, 0.3)' : 'rgba(255, 255, 255, 0.08)';
      ctx.strokeStyle = hasSongInTop10 ? '#00eb9c' : '#ffffff';
      ctx.lineWidth = 2.5;
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = hasSongInTop10 ? '#00eb9c' : '#ffffff';
      ctx.font = 'bold 15px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('↑', 36, 43);

      ctx.textAlign = 'left';
      ctx.font = '900 24px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      ctx.fillStyle = hasSongInTop10 ? '#00eb9c' : '#ffffff';
      if (hasSongInTop10) {
        ctx.shadowColor = '#00eb9c';
        ctx.shadowBlur = 12;
      }
      ctx.fillText('TOP 10', 58, 43);
      ctx.restore();

      // Center Title: "'Era Name' Era" or Chart Name
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = 'bold 24px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = 'rgba(0, 0, 0, 0.8)';
      ctx.shadowBlur = 8;
      ctx.fillText(currentEraTitle, width / 2, 42);
      ctx.restore();

      // Top Right: #1 badge with circle arrow up
      ctx.save();
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';

      const iconX = width - 78;
      ctx.beginPath();
      ctx.arc(iconX, 42, 14, 0, Math.PI * 2);
      ctx.fillStyle = hasSongAtNo1 ? 'rgba(0, 235, 156, 0.35)' : 'rgba(255, 255, 255, 0.08)';
      ctx.strokeStyle = hasSongAtNo1 ? '#00eb9c' : '#ffffff';
      ctx.lineWidth = 2.5;
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = hasSongAtNo1 ? '#00eb9c' : '#ffffff';
      ctx.font = 'bold 15px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('↑', iconX, 43);

      ctx.textAlign = 'right';
      ctx.font = '900 24px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      ctx.fillStyle = hasSongAtNo1 ? '#00eb9c' : '#ffffff';
      if (hasSongAtNo1) {
        ctx.shadowColor = '#00eb9c';
        ctx.shadowBlur = 16;
      }
      ctx.fillText('#1', width - 25, 43);
      ctx.restore();

      // Advance week float if playing
      if (isPlaying && maxWeeks > 1) {
        const currentIntWeek = Math.min(Math.max(0, Math.floor(localWeekFloat)), maxWeeks - 1);
        const currentDate = allDates[currentIntWeek];
        const isChartingThisWeek = processedTracks.some(t => t.weeklyRanks && t.weeklyRanks.has(currentDate));

        // For recording full history, ensure step speed smoothly captures all weeks
        const totalWeeks = Math.max(1, (maxWeeks - 1) - (isRecordingRef.current ? startWeekRef.current : 0));
        const baseStep = 0.035 * playbackSpeed;
        const recordingStep = isRecordingRef.current
          ? Math.max(baseStep, (totalWeeks / (32 * 60)) * Math.max(1.0, playbackSpeed))
          : baseStep;

        if (!isChartingThisWeek) {
          // If player is not charting in this part, speed up significantly (6.5x) so it doesn't take a while
          const fastMultiplier = 6.5;
          const fastStep = recordingStep * fastMultiplier;
          const projectedWeek = Math.floor(localWeekFloat + fastStep);

          // Find if there is a week ahead in this fast step window where the player starts charting
          let nextChartingWeek = -1;
          for (let w = currentIntWeek + 1; w <= projectedWeek && w < maxWeeks; w++) {
            const checkDate = allDates[w];
            if (processedTracks.some(t => t.weeklyRanks && t.weeklyRanks.has(checkDate))) {
              nextChartingWeek = w;
              break;
            }
          }

          if (nextChartingWeek !== -1) {
            // Smoothly snap to the very start of the next charting week
            localWeekFloat = nextChartingWeek;
          } else {
            localWeekFloat += fastStep;
          }
        } else {
          localWeekFloat += recordingStep;
        }

        // Live progress tracking while recording full history
        if (isRecordingRef.current) {
          const recordedSpan = Math.max(0, localWeekFloat - startWeekRef.current);
          const totalToRecord = Math.max(1, (maxWeeks - 1) - startWeekRef.current);
          const pct = Math.min(99, Math.round((recordedSpan / totalToRecord) * 100));
          setRecordingProgress(pct);
        }

        if (localWeekFloat >= maxWeeks - 1) {
          localWeekFloat = maxWeeks - 1;
          setIsPlaying(false);

          if (isRecordingRef.current && mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
            isRecordingRef.current = false;
            setRecordingProgress(99);
            // Hold on final frame for 1.2s so the complete trajectory and final milestones are fully captured
            setTimeout(() => {
              if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
                mediaRecorderRef.current.stop();
              }
            }, 1200);
          }
        }

        weekFloatRef.current = localWeekFloat;
        const newIntWeek = Math.floor(localWeekFloat);
        if (newIntWeek !== currentWeekIndex) {
          setCurrentWeekIndex(newIntWeek);
        }
      }
    };

    const loop = () => {
      renderFrame();
      if (isPlaying && maxWeeks > 1) {
        animationFrameId.current = requestAnimationFrame(loop);
      }
    };

    loop();

    return () => {
      if (animationFrameId.current) {
        cancelAnimationFrame(animationFrameId.current);
      }
    };
  }, [
    isPlaying,
    currentWeekIndex,
    playbackSpeed,
    allDates,
    processedTracks,
    currentEraTitle,
    eraCoverArt,
    maxWeeks,
    selectedChartType
  ]);

  // Video Recording & Download Trigger (Browser MediaRecorder)
  const handleDownloadVideo = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    try {
      setIsRecording(true);
      setRecordingProgress(0);

      if (!audioEngineRef.current) {
        audioEngineRef.current = new ChartAudioEngine();
      }
      const engine = audioEngineRef.current;
      synthRef.current = engine as any;
      await engine.resume();

      // Reset timeline: for full history ('All' eras), start from week 0 to capture the full thing; otherwise first charting week of the era
      const startWeek = selectedEra === 'All' ? 0 : firstChartingWeekIndex;
      startWeekRef.current = startWeek;
      weekFloatRef.current = startWeek;
      setCurrentWeekIndex(startWeek);

      // Pre-resolve and buffer audio for all songs that appear on this chart timeline
      const targetTracks = processedTracks.map(t => {
        return releasedSongs.find(s => s.id === t.id || cleanTitleForMatching(s.title) === cleanTitleForMatching(t.title)) ||
               (artist.songs || []).find(s => s.id === t.id || cleanTitleForMatching(s.title) === cleanTitleForMatching(t.title));
      }).filter(Boolean) as Song[];

      for (const trackSong of targetTracks) {
        if (!audioUrlMap[trackSong.id]) {
          try {
            const resolvedUrl = await fetchAudioPreview(trackSong.title, trackSong.artistName || artist.name, {
              primaryArtist: trackSong.primaryArtist,
              featuredArtists: trackSong.featuredArtists,
              projectTitle: trackSong.projectTitle,
              genre: trackSong.genre,
              songId: trackSong.id,
              existingPreviewUrl: trackSong.previewUrl,
              catalogSongs: releasedSongs,
              coverArt: (trackSong as any).coverArt || (trackSong as any).originalCoverArt
            });
            if (resolvedUrl) {
              setAudioUrlMap(prev => ({ ...prev, [trackSong.id]: resolvedUrl }));
              await engine.loadAudioBuffer(resolvedUrl);
            }
          } catch {}
        } else {
          await engine.loadAudioBuffer(audioUrlMap[trackSong.id]);
        }
      }

      // Resolve the audio preview to play for the start of the recording
      let targetAudioUrl = audioUrl;
      if (!targetAudioUrl && activeMomentSong) {
        targetAudioUrl = audioUrlMap[activeMomentSong.id] || activeMomentSong.previewUrl || null;
        if (!targetAudioUrl) {
          try {
            targetAudioUrl = await fetchAudioPreview(activeMomentSong.title, activeMomentSong.artistName || artist.name, {
              primaryArtist: (activeMomentSong as any).primaryArtist,
              featuredArtists: (activeMomentSong as any).featuredArtists,
              projectTitle: (activeMomentSong as any).projectTitle,
              genre: (activeMomentSong as any).genre,
              songId: activeMomentSong.id,
              existingPreviewUrl: activeMomentSong.previewUrl,
              catalogSongs: releasedSongs,
              coverArt: (activeMomentSong as any).coverArt || (activeMomentSong as any).originalCoverArt
            });
            if (targetAudioUrl) {
              setAudioUrlMap(prev => ({ ...prev, [activeMomentSong.id]: targetAudioUrl! }));
            }
          } catch {}
        }
      }

      // Pre-load and start the song's audio at offset 0
      await engine.playSong(targetAudioUrl, 0);

      const videoStream = canvas.captureStream(30);
      const audioStream = engine.getMediaStream();

      // Combine video and Web Audio destination stream tracks
      const combinedTracks: MediaStreamTrack[] = [
        ...videoStream.getVideoTracks(),
        ...audioStream.getAudioTracks()
      ];

      const combinedStream = new MediaStream(combinedTracks);

      let mimeType = '';
      const preferredTypes = [
        'video/mp4;codecs=avc1,mp4a.40.2',
        'video/mp4',
        'video/webm;codecs=vp8,opus',
        'video/webm;codecs=h264,opus',
        'video/webm;codecs=vp9,opus',
        'video/webm'
      ];
      for (const t of preferredTypes) {
        if (typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t)) {
          mimeType = t;
          break;
        }
      }
      if (!mimeType) mimeType = 'video/webm';

      const recorderOptions: MediaRecorderOptions = mimeType
        ? { mimeType, audioBitsPerSecond: 128000 }
        : {};

      const mediaRecorder = new MediaRecorder(combinedStream, recorderOptions);
      const chunks: Blob[] = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          chunks.push(e.data);
        }
      };

      mediaRecorder.onstop = () => {
        const ext = mimeType.includes('mp4') ? 'mp4' : 'webm';
        const blob = new Blob(chunks, { type: mimeType || 'video/webm' });
        setRecordedBlob(blob);

        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        const cleanName = artist.name.replace(/[^a-zA-Z0-9_-]/g, '_');
        a.download = `${cleanName}_${selectedChartType}_Chart_History.${ext}`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 60000);

        setIsRecording(false);
        isRecordingRef.current = false;
        mediaRecorderRef.current = null;
        setRecordingProgress(100);

        if (autoPostToXRef.current && onUpdateArtist) {
          autoPostToXRef.current = false;
          setIsPostingToX(true);
          const reader = new FileReader();
          reader.onloadend = () => {
            const dataUrl = reader.result as string;
            postTweetWithVideo(dataUrl);
            setIsPostingToX(false);
          };
          reader.readAsDataURL(blob);
        } else {
          setShareToast("Video recorded & downloaded! You can now post it to X (Twitter).");
          setTimeout(() => setShareToast(null), 4000);
        }
      };

      mediaRecorderRef.current = mediaRecorder;
      isRecordingRef.current = true;
      setIsPlaying(true);
      mediaRecorder.start(250);

      // Safety timeout: 5 minutes max to avoid hanging indefinitely if the tab is throttled,
      // while the renderFrame loop stops the recording cleanly as soon as the full history completes!
      setTimeout(() => {
        if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
          mediaRecorderRef.current.stop();
        }
      }, 300000);

    } catch (err) {
      console.error('Recording failed:', err);
      setIsRecording(false);
      isRecordingRef.current = false;
      mediaRecorderRef.current = null;
      alert('Unable to capture video file directly. Downloading snapshot instead!');
      handleDownloadSnapshot();
    }
  };

  const postTweetWithVideo = (videoDataUrl: string) => {
    if (!onUpdateArtist) return;
    const peak = processedTracks[0]?.peakRank || 1;
    const peakSong = processedTracks[0]?.title || 'Release';
    const newTweet: Tweet = {
      id: `tweet-chart-vid-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      authorHandle: artist.name.replace(/\s+/g, '').toLowerCase(),
      authorName: artist.name,
      authorAvatar: artist.profilePic,
      content: `Official Billboard chart trajectory video for ${currentEraTitle}! 📈✨ Tracking all weeks on the ${CHART_LABELS[selectedChartType]} from debut up to peak #${peak}! Thank you to everyone supporting "${peakSong}"! 💿🔥 #Billboard #Hot100`,
      timestamp: 'Just now',
      likes: Math.floor((artist.stats.followers || 5000) * 0.18) + 1200,
      retweets: Math.floor((artist.stats.followers || 5000) * 0.06) + 400,
      replies: Math.floor((artist.stats.followers || 5000) * 0.02) + 150,
      views: Math.floor((artist.stats.followers || 5000) * 0.95) + 8500,
      isVerified: true,
      media: videoDataUrl,
      isPlayerTweet: true,
      postedDay: (artist.currentYear * 365) + (artist.currentMonth * 30) + artist.currentDay
    };

    onUpdateArtist({
      ...artist,
      tweets: [newTweet, ...(artist.tweets || [])]
    });
    setShareToast("🎉 Chart history video posted to X (Twitter)! Check your Twitter feed to watch.");
    setTimeout(() => setShareToast(null), 5000);
  };

  const handlePostToTwitter = async () => {
    if (!onUpdateArtist) {
      alert("Twitter integration is available from Dashboard.");
      return;
    }
    if (recordedBlob) {
      setIsPostingToX(true);
      const reader = new FileReader();
      reader.onloadend = () => {
        postTweetWithVideo(reader.result as string);
        setIsPostingToX(false);
      };
      reader.readAsDataURL(recordedBlob);
    } else {
      autoPostToXRef.current = true;
      setShareToast("Recording full trajectory for Twitter video... Please wait.");
      await handleDownloadVideo();
    }
  };

  // High-Resolution Snapshot Download (Instant fallback)
  const handleDownloadSnapshot = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `${artist.name.replace(/\s+/g, '_')}_${selectedChartType}_Snapshot.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const activeDate = allDates[Math.min(allDates.length - 1, currentWeekIndex)] || 'No Chart Data';

  return (
    <div className="fixed inset-0 z-[200] bg-black/95 flex items-center justify-center p-2 backdrop-blur-xl animate-in fade-in duration-300 select-none">
      <div className="relative w-full max-w-[430px] max-h-[92vh] bg-[#06070a] rounded-2xl overflow-hidden shadow-[0_0_60px_rgba(0,235,156,0.15)] border border-white/10 flex flex-col">
        {/* Top Control Bar */}
        <div className="px-3.5 py-3 flex flex-col gap-2 bg-black/90 border-b border-white/10 shrink-0">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-black uppercase tracking-widest text-[#00eb9c] flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#00eb9c] animate-pulse" />
              REAL CHART TRAJECTORY
            </span>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 border border-white/10 text-white transition-colors cursor-pointer"
            >
              <X size={16} />
            </button>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <select
              value={selectedChartType}
              onChange={(e) => setSelectedChartType(e.target.value as ChartType)}
              className="flex-1 min-w-0 bg-white/10 hover:bg-white/15 border border-white/20 rounded-lg px-2.5 py-1.5 text-[11px] font-bold text-white uppercase tracking-wider outline-none cursor-pointer"
            >
              <option value="hot100" className="bg-zinc-900 text-white">Billboard Hot 100™</option>
              <option value="bb200" className="bg-zinc-900 text-white">Billboard 200™ Albums</option>
              <option value="global200" className="bg-zinc-900 text-white">Billboard Global 200</option>
              <option value="globalExclUs" className="bg-zinc-900 text-white">Billboard Global Excl. U.S.</option>
              <option value="ukSingles" className="bg-zinc-900 text-white">Official UK Singles</option>
              <option value="rap100" className="bg-zinc-900 text-white">Hot R&B/Hip-Hop Songs</option>
              <option value="rap200" className="bg-zinc-900 text-white">Top R&B/Hip-Hop Albums</option>
              <option value="country100" className="bg-zinc-900 text-white">Hot Country Songs</option>
              <option value="country200" className="bg-zinc-900 text-white">Top Country Albums</option>
              <option value="alt100" className="bg-zinc-900 text-white">Alternative Songs</option>
              <option value="alt200" className="bg-zinc-900 text-white">Alternative Albums</option>
            </select>

            {availableEras.length > 0 && (
              <select
                value={selectedEra}
                onChange={(e) => setSelectedEra(e.target.value)}
                className="flex-1 min-w-0 bg-white/10 hover:bg-white/15 border border-white/20 rounded-lg px-2.5 py-1.5 text-[11px] font-bold text-white uppercase tracking-wider outline-none cursor-pointer"
              >
                <option value="All" className="bg-zinc-900 text-white">All Eras</option>
                {availableEras.map(era => (
                  <option key={era} value={era} className="bg-zinc-900 text-white">{era} Era</option>
                ))}
              </select>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleDownloadSnapshot}
              title="Save Image Snapshot"
              className="p-2 rounded-lg bg-white/10 hover:bg-white/20 border border-white/10 text-white transition-all text-[11px] font-bold flex items-center gap-1 cursor-pointer"
            >
              <Camera size={13} />
            </button>

            <button
              onClick={handleDownloadVideo}
              disabled={isRecording || maxWeeks === 0 || processedTracks.length === 0}
              className={`flex-1 px-3 py-1.5 rounded-lg font-black text-[10px] uppercase tracking-wider flex items-center justify-center gap-1.5 shadow transition-all cursor-pointer ${
                isRecording 
                  ? 'bg-red-600 text-white animate-pulse' 
                  : (maxWeeks === 0 || processedTracks.length === 0)
                  ? 'bg-zinc-800 text-zinc-500 cursor-not-allowed'
                  : 'bg-[#00eb9c] hover:bg-[#00c985] text-black'
              }`}
            >
              <Download size={13} />
              {isRecording ? `Recording (${recordingProgress}%)` : 'Download Video'}
            </button>

            {onUpdateArtist && (
              <button
                type="button"
                onClick={handlePostToTwitter}
                disabled={isRecording || maxWeeks === 0 || processedTracks.length === 0 || isPostingToX}
                className="px-3 py-1.5 rounded-lg font-black text-[10px] uppercase tracking-wider flex items-center gap-1.5 shadow transition-all cursor-pointer bg-[#1d9bf0] hover:bg-[#1a8cd8] text-white disabled:opacity-50"
              >
                <Share2 size={13} />
                <span>{isPostingToX ? 'Posting...' : 'Post to X'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Share Toast Banner */}
        {shareToast && (
          <div className="mx-3 mt-2 flex items-center gap-2 bg-[#00eb9c] text-black text-[11px] font-black px-3 py-2 rounded-xl border border-white/20 shadow-lg">
            <CheckCircle2 size={14} className="shrink-0" />
            <span>{shareToast}</span>
          </div>
        )}

        {/* 16:9 Canvas Screen */}
        <div className="w-full aspect-[16/9] relative flex items-center justify-center overflow-hidden bg-[#06070a]">
          <canvas
            ref={canvasRef}
            width={1280}
            height={720}
            className="w-full h-full object-contain cursor-pointer"
            onClick={togglePlay}
          />

          {isRecording && (
            <div className="absolute top-2 left-2 z-20 flex items-center gap-1.5 bg-red-600/90 text-white text-[9px] font-black uppercase px-2.5 py-0.5 rounded-full border border-red-400">
              <span className="w-2 h-2 rounded-full bg-white animate-ping" />
              Recording...
            </div>
          )}
        </div>

        {/* Bottom Playback Toolbar */}
        <div className="px-3.5 py-3 bg-black/90 border-t border-white/10 flex flex-col gap-2.5 shrink-0">
          {/* Timeline Scrubber */}
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono text-zinc-400 truncate max-w-[75px]">{activeDate}</span>
            <input
              type="range"
              min={0}
              max={Math.max(1, maxWeeks - 1)}
              value={currentWeekIndex}
              disabled={maxWeeks <= 1}
              onChange={(e) => {
                const val = parseInt(e.target.value, 10);
                weekFloatRef.current = val;
                setCurrentWeekIndex(val);
              }}
              className="flex-1 h-1.5 bg-zinc-700 accent-[#00eb9c] rounded-full cursor-pointer disabled:opacity-40"
            />
            <span className="text-[10px] font-mono text-zinc-400 shrink-0">
              {maxWeeks > 0 ? `Wk ${currentWeekIndex + 1}/${maxWeeks}` : '0 Wks'}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2">
            {/* Play/Pause & Replay */}
            <div className="flex items-center gap-2">
              <button
                onClick={togglePlay}
                disabled={maxWeeks <= 1}
                className={`w-8 h-8 rounded-full flex items-center justify-center transition-all shadow ${
                  maxWeeks <= 1 ? 'bg-zinc-800 text-zinc-600 cursor-not-allowed' : 'bg-white text-black cursor-pointer'
                }`}
              >
                {isPlaying ? <Pause size={15} /> : <Play size={15} className="ml-0.5" />}
              </button>

              <button
                onClick={() => {
                  weekFloatRef.current = firstChartingWeekIndex;
                  setCurrentWeekIndex(firstChartingWeekIndex);
                  setIsPlaying(true);
                  if (!audioEngineRef.current) audioEngineRef.current = new ChartAudioEngine();
                  audioEngineRef.current.playSong(audioUrl, 0);
                }}
                title="Restart Video"
                className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-zinc-400 hover:text-white transition-colors cursor-pointer"
              >
                <RotateCcw size={14} />
              </button>

              <div className="flex items-center gap-0.5 bg-white/5 rounded-lg p-0.5 border border-white/10">
                {[0.5, 1.0, 1.5, 2.0].map(s => (
                  <button
                    key={s}
                    onClick={() => setPlaybackSpeed(s)}
                    className={`px-1.5 py-0.5 rounded text-[9px] font-black cursor-pointer ${
                      playbackSpeed === s ? 'bg-[#00eb9c] text-black' : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    {s}x
                  </button>
                ))}
              </div>
            </div>

            {/* Mute toggle */}
            <button
              onClick={() => {
                const nextMuted = !isMuted;
                setIsMuted(nextMuted);
                if (audioEngineRef.current) {
                  audioEngineRef.current.setMuted(nextMuted);
                }
              }}
              className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-white transition-colors cursor-pointer"
            >
              {isMuted ? <VolumeX size={15} /> : <Volume2 size={15} />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ChartHistoryVideoModal;
