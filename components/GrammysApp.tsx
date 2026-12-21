import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Film, Play, Sparkles, X } from 'lucide-react';
import { ArtistProfile, GrammyNomination, GrammySubmission, ReleaseType, Genre, Song, Tweet } from '../types';
import { Icons, GRAMMY_CATEGORIES, MONTHS, GRAMMY_LOGO, POP_BASE_AVATAR } from '../constants';
import { AwardScheduleBanner } from './AwardScheduleBanner';
import { generateAwardNominationsTweets, AWARD_SHOW_CONFIGS } from '../src/utils/awardTweets';
import { GrammyNomineeVideoPlayer } from './GrammyNomineeVideoPlayer';
import {
  buildAllCategoryNominationsForYear,
  buildGrammyCategoryBundles,
  CARDI_B_ARTIST,
  CARDI_B_VIDEO_URL,
  CHARLI_GUESS_ARTIST,
  CHARLI_GUESS_VIDEO_URL,
  CHXRRY_BOTTLES_ARTIST,
  CHXRRY_BOTTLES_VIDEO_URL,
  DRAKE_ARTIST,
  DRAKE_VIDEO_URL,
  generateGrammyVideoTwitterPosts,
  getGrammyEditionLabel,
  JT_ARTIST,
  JT_VIDEO_URL,
  KATSEYE_HOOTIE_ARTIST,
  KATSEYE_HOOTIE_VIDEO_URL,
  LIL_BABY_ARTIST,
  LIL_BABY_VIDEO_URL,
  ROSE_APT_ARTIST,
  ROSE_APT_VIDEO_URL,
  STUNNA_SANDY_ARTIST,
  TAME_DRACULA_ARTIST,
  TAME_DRACULA_VIDEO_URL,
  TIESTO_1035_ARTIST,
  TIESTO_1035_VIDEO_URL,
  YUNG_MIAMI_ARTIST,
  YUNG_MIAMI_VIDEO_URL,
} from '../src/utils/grammyVideoHelpers';
import {
  fetchSingleVideoMedia,
  getCachedVideoBlobUrl,
  prewarmGrammyVideoUrls,
} from '../src/utils/grammyMediaCache';

interface GrammysAppProps {
  artist: ArtistProfile;
  onUpdateArtist: (updated: ArtistProfile) => void;
  onBack: () => void;
}

const NomineeThumbVideo: React.FC<{ src: string; paused: boolean }> = ({ src, paused }) => {
  const ref = useRef<HTMLVideoElement | null>(null);
  const [inView, setInView] = useState<boolean>(false);
  const [resolvedSrc, setResolvedSrc] = useState<string | null>(() => getCachedVideoBlobUrl(src));

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) {
          setInView(entry.isIntersecting);
        }
      },
      { rootMargin: '160px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    let cancelled = false;
    const cached = getCachedVideoBlobUrl(src);
    if (cached) {
      setResolvedSrc(cached);
      return;
    }
    if (!inView || paused) return;
    fetchSingleVideoMedia(src).then((media) => {
      if (!cancelled) {
        setResolvedSrc(media?.blobUrl || src);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [src, inView, paused]);

  useEffect(() => {
    const v = ref.current;
    if (!v || !resolvedSrc) return;
    if (paused || !inView) {
      try {
        if (!v.paused) v.pause();
      } catch {}
    } else {
      v.play().catch(() => {});
    }
  }, [paused, inView, resolvedSrc]);

  return (
    <video
      ref={ref}
      src={resolvedSrc || undefined}
      autoPlay={!paused && inView}
      muted
      loop
      playsInline
      preload={resolvedSrc ? 'metadata' : 'none'}
      className="w-full h-full object-cover"
    />
  );
};

const GrammysApp: React.FC<GrammysAppProps> = ({ artist, onUpdateArtist, onBack }) => {
  const [view, setView] = useState<'TrophyRoom' | 'Nominees' | 'Ceremony' | 'Categories' | 'Submissions'>('TrophyRoom');
  const [expandedYear, setExpandedYear] = useState<number | null>(null);
  const [selectedSubmissionWork, setSelectedSubmissionWork] = useState<{ id: string; title: string; cover: string | null; type: 'Song' | 'Album' | 'Video' | 'Artist'; genre: string } | null>(null);
  const [trophyVideoModal, setTrophyVideoModal] = useState<{ year: number; categoryIndex: number; winnerMode: boolean; scope?: 'trophy' | 'all' } | null>(null);
  const [selectedNomYear, setSelectedNomYear] = useState<number | null>(null);
  const [nomFieldFilter, setNomFieldFilter] = useState<string>('All');

  const handlePostTrophyVideoTweet = (payload: {
    videoDataUrl: string;
    nom: GrammyNomination;
    isWinnerMode: boolean;
    isFullNight: boolean;
    aspectRatio: '16:9' | '9:16';
  }) => {
    const editionLabel = getGrammyEditionLabel(payload.nom.year || artist.currentYear);
    const tweets = generateGrammyVideoTwitterPosts({
      artist,
      videoDataUrl: payload.videoDataUrl,
      nom: payload.nom,
      isWinnerMode: payload.isWinnerMode,
      isFullNight: payload.isFullNight,
      editionLabel,
      aspectRatio: payload.aspectRatio,
    });
    onUpdateArtist({
      ...artist,
      tweets: [...tweets, ...(artist.tweets || [])],
    });
  };

  const winsCount = useMemo(() => artist.grammyHistory?.filter(h => h.isWinner).length || 0, [artist.grammyHistory]);
  const nominationsCount = useMemo(() => artist.grammyHistory?.length || 0, [artist.grammyHistory]);

  const historyByYear = useMemo(() => {
    const years: Record<number, GrammyNomination[]> = {};
    (artist.grammyHistory || []).forEach(nom => {
      if (!years[nom.year]) years[nom.year] = [];
      years[nom.year].push(nom);
    });
    return Object.entries(years).sort((a, b) => parseInt(b[0]) - parseInt(a[0]));
  }, [artist.grammyHistory]);

  const isSubmissionPeriod = artist.currentMonth === 7;
  const isNominationsPeriod = artist.currentMonth === 10;
  const isCeremonyPeriod = artist.currentMonth === 1 && artist.currentDay === 2;
  const ceremonyFinished = artist.grammyCeremonyCompletedYear === artist.currentYear;

  const activeGrammyYear = (artist.currentMonth >= 7) ? artist.currentYear + 1 : artist.currentYear;

  const nominationsOutForActiveYear = useMemo(() => {
    if (artist.grammyNominationsRevealedYear === activeGrammyYear) return true;
    if ((artist.grammyAllNominationsByYear?.[activeGrammyYear] || []).length > 0) return true;
    if ((artist.grammyHistory || []).some((h) => h.year === activeGrammyYear)) return true;
    if (artist.currentMonth === 10 && artist.currentDay >= 10) return true;
    if (artist.currentMonth === 11 || artist.currentMonth <= 6) return true;
    return false;
  }, [
    artist.grammyNominationsRevealedYear,
    artist.grammyAllNominationsByYear,
    artist.grammyHistory,
    artist.currentMonth,
    artist.currentDay,
    activeGrammyYear,
  ]);

  const availableNomYears = useMemo(() => {
    const years = new Set<number>();
    Object.keys(artist.grammyAllNominationsByYear || {}).forEach((y) => {
      const num = parseInt(y, 10);
      if (!Number.isNaN(num)) years.add(num);
    });
    (artist.grammyHistory || []).forEach((h) => years.add(h.year));
    if (nominationsOutForActiveYear) years.add(activeGrammyYear);
    return Array.from(years).sort((a, b) => b - a);
  }, [artist.grammyAllNominationsByYear, artist.grammyHistory, nominationsOutForActiveYear, activeGrammyYear]);

  const effectiveNomYear =
    selectedNomYear !== null && availableNomYears.includes(selectedNomYear)
      ? selectedNomYear
      : availableNomYears[0] ?? activeGrammyYear;

  const allCategoryNomsForSelectedYear = useMemo(() => {
    if (!availableNomYears.includes(effectiveNomYear)) return [];
    const stored = artist.grammyAllNominationsByYear?.[effectiveNomYear];
    const playerNomsForYear = (artist.grammyHistory || []).filter((n) => n.year === effectiveNomYear);
    if (stored && stored.length === GRAMMY_CATEGORIES.length) {
      return buildAllCategoryNominationsForYear(artist, effectiveNomYear, [
        ...playerNomsForYear,
        ...stored.filter((s) => s.isPlayerNominated),
      ]).map((catNom) => {
        const prev = stored.find((s) => s.category.toLowerCase() === catNom.category.toLowerCase());
        if (prev && !catNom.isPlayerNominated && prev.nomineesSnapshot?.length) {
          const catLow = catNom.category.toLowerCase().trim();
          const isSpecialRap = catLow.includes('best rap song') || catLow === 'best rap performance';
          const isPopDuo = catLow.includes('best pop duo/group performance');
          const hasAllRequiredRap =
            !isSpecialRap ||
            (prev.nomineesSnapshot.some((sn) => sn.artist.toLowerCase() === STUNNA_SANDY_ARTIST.toLowerCase()) &&
              prev.nomineesSnapshot.some(
                (sn) => sn.artist.toLowerCase() === CARDI_B_ARTIST.toLowerCase() && sn.videoUrl === CARDI_B_VIDEO_URL
              ) &&
              prev.nomineesSnapshot.some(
                (sn) => sn.artist.toLowerCase() === YUNG_MIAMI_ARTIST.toLowerCase() && sn.videoUrl === YUNG_MIAMI_VIDEO_URL
              ) &&
              prev.nomineesSnapshot.some(
                (sn) => sn.artist.toLowerCase() === DRAKE_ARTIST.toLowerCase() && sn.videoUrl === DRAKE_VIDEO_URL
              ) &&
              prev.nomineesSnapshot.some(
                (sn) => sn.artist.toLowerCase() === LIL_BABY_ARTIST.toLowerCase() && sn.videoUrl === LIL_BABY_VIDEO_URL
              ) &&
              prev.nomineesSnapshot.some(
                (sn) => sn.artist.toLowerCase() === JT_ARTIST.toLowerCase() && sn.videoUrl === JT_VIDEO_URL
              ));
          const hasRequiredPopDuo =
            !isPopDuo ||
            (prev.nomineesSnapshot.some(
              (sn) =>
                sn.artist.toLowerCase() === CHARLI_GUESS_ARTIST.toLowerCase() &&
                sn.videoUrl === CHARLI_GUESS_VIDEO_URL
            ) &&
              prev.nomineesSnapshot.some(
                (sn) =>
                  sn.artist.toLowerCase() === KATSEYE_HOOTIE_ARTIST.toLowerCase() &&
                  sn.videoUrl === KATSEYE_HOOTIE_VIDEO_URL
              ) &&
              prev.nomineesSnapshot.some(
                (sn) =>
                  sn.artist.toLowerCase() === ROSE_APT_ARTIST.toLowerCase() &&
                  sn.videoUrl === ROSE_APT_VIDEO_URL
              ) &&
              prev.nomineesSnapshot.some(
                (sn) =>
                  sn.artist.toLowerCase() === CHXRRY_BOTTLES_ARTIST.toLowerCase() &&
                  sn.videoUrl === CHXRRY_BOTTLES_VIDEO_URL
              ) &&
              prev.nomineesSnapshot.some(
                (sn) =>
                  sn.artist.toLowerCase() === TAME_DRACULA_ARTIST.toLowerCase() &&
                  sn.videoUrl === TAME_DRACULA_VIDEO_URL
              ) &&
              prev.nomineesSnapshot.some(
                (sn) =>
                  sn.artist.toLowerCase() === TIESTO_1035_ARTIST.toLowerCase() &&
                  sn.videoUrl === TIESTO_1035_VIDEO_URL
              ));
          if (hasAllRequiredRap && hasRequiredPopDuo && prev.nomineesSnapshot.length === 6) {
            return { ...prev, isWinner: catNom.isWinner || prev.isWinner };
          }
        }
        return catNom;
      });
    }
    return buildAllCategoryNominationsForYear(artist, effectiveNomYear, playerNomsForYear);
  }, [artist, effectiveNomYear, availableNomYears]);

  const allCategoryBundlesForSelectedYear = useMemo(() => {
    if (allCategoryNomsForSelectedYear.length === 0) return [];
    return buildGrammyCategoryBundles(artist, allCategoryNomsForSelectedYear);
  }, [artist, allCategoryNomsForSelectedYear]);

  const trophyModalBundles = useMemo(() => {
    if (!trophyVideoModal) return [];
    if (trophyVideoModal.scope === 'all') {
      if (trophyVideoModal.year === effectiveNomYear && allCategoryBundlesForSelectedYear.length > 0) {
        return allCategoryBundlesForSelectedYear;
      }
      const stored = artist.grammyAllNominationsByYear?.[trophyVideoModal.year];
      const playerNoms = (artist.grammyHistory || []).filter((n) => n.year === trophyVideoModal.year);
      const allNoms = stored?.length
        ? buildAllCategoryNominationsForYear(artist, trophyVideoModal.year, [
            ...playerNoms,
            ...stored.filter((s) => s.isPlayerNominated),
          ])
        : buildAllCategoryNominationsForYear(artist, trophyVideoModal.year, playerNoms);
      return buildGrammyCategoryBundles(artist, allNoms);
    }
    const nomsForYear = (artist.grammyHistory || []).filter((n) => n.year === trophyVideoModal.year);
    return buildGrammyCategoryBundles(artist, nomsForYear);
  }, [trophyVideoModal, artist, effectiveNomYear, allCategoryBundlesForSelectedYear]);

  // Background pre-warm nominee MP4s as soon as bundles are available so opening reels is instant
  useEffect(() => {
    const urls: string[] = [];
    allCategoryBundlesForSelectedYear.forEach((b) => {
      b.nominees.forEach((n) => {
        if (n.videoUrl) urls.push(n.videoUrl);
      });
    });
    if (urls.length > 0) {
      prewarmGrammyVideoUrls(urls, { concurrency: 2 });
    }
  }, [allCategoryBundlesForSelectedYear]);

  const checkEligibility = (song: Song) => {
    if (!song.releaseDate || song.status !== 'Released') return false;
    const rel = song.releaseDate;
    // Eligibility window is strictly Sept 1 (activeGrammyYear - 2) to Aug 31 (activeGrammyYear - 1)
    const startVal = (activeGrammyYear - 2) * 10000 + 8 * 100 + 1; // Sept 1st
    const endVal = (activeGrammyYear - 1) * 10000 + 7 * 100 + 31;  // Aug 31st
    const relVal = rel.year * 10000 + rel.month * 100 + rel.day;
    const withinWindow = relVal >= startVal && relVal <= endVal;
    // Edge case: Work cannot have already been submitted or won in a previous Grammy cycle
    const alreadySubmittedPrior = (artist.grammyHistory || []).some(h => 
      h.year < activeGrammyYear && 
      (h.workTitle.toLowerCase() === song.title.toLowerCase() || (song.projectTitle && h.workTitle.toLowerCase() === song.projectTitle.toLowerCase()))
    );
    return withinWindow && !alreadySubmittedPrior;
  };

  const eligibleForSubmission = useMemo(() => {
    const released = (artist.songs || []).filter(s => s.status === 'Released' && checkEligibility(s));
    const albums: Record<string, { title: string; cover: string | null; genre: Genre; songs: Song[] }> = {};
    const tracks: Song[] = [];
    const videos: { id: string; title: string; cover: string | null; songId: string; genre: Genre }[] = [];

    released.forEach(s => {
      // Every eligible released song can be a track submission, regardless of release type
      tracks.push(s);

      // Group into albums/EPs for album categories
      if ((s.releaseType === ReleaseType.ALBUM || s.releaseType === ReleaseType.EP || s.releaseType === ReleaseType.DELUXE) && s.projectTitle) {
        if (!albums[s.projectTitle]) {
          albums[s.projectTitle] = { title: s.projectTitle, cover: s.coverArt, genre: s.genre, songs: [] };
        }
        albums[s.projectTitle].songs.push(s);
      }

      const mv = (artist.youtubeVideos || []).find(v => v.songId === s.id && v.type === 'Official Music Video');
      if (mv) {
        videos.push({ id: mv.id, title: mv.title, cover: mv.thumbnail || s.coverArt, songId: s.id, genre: s.genre });
      }
    });

    // Compute ineligible releases (released outside Sept 1 – Aug 31 window)
    const ineligibleTracksList = (artist.songs || []).filter(s => s.status === 'Released' && !checkEligibility(s));
    const ineligibleAlbumsList: Record<string, { title: string; cover: string | null; genre: Genre; songs: Song[]; releaseDate: string }> = {};
    const ineligibleVideosList: { id: string; title: string; cover: string | null; songId: string; genre: Genre; releaseDate: string }[] = [];

    ineligibleTracksList.forEach(s => {
      const relStr = s.releaseDate ? `${MONTHS[s.releaseDate.month]} ${s.releaseDate.day}, ${s.releaseDate.year}` : 'N/A';
      if ((s.releaseType === ReleaseType.ALBUM || s.releaseType === ReleaseType.EP || s.releaseType === ReleaseType.DELUXE) && s.projectTitle) {
        if (!ineligibleAlbumsList[s.projectTitle]) {
          ineligibleAlbumsList[s.projectTitle] = { title: s.projectTitle, cover: s.coverArt, genre: s.genre, songs: [], releaseDate: relStr };
        }
        ineligibleAlbumsList[s.projectTitle].songs.push(s);
      }

      const mv = artist.youtubeVideos.find(v => v.songId === s.id && v.type === 'Official Music Video');
      if (mv) {
        ineligibleVideosList.push({ id: mv.id, title: mv.title, cover: mv.thumbnail || s.coverArt, songId: s.id, genre: s.genre, releaseDate: relStr });
      }
    });

    return { 
      albums: Object.values(albums), 
      tracks, 
      videos,
      ineligibleAlbums: Object.values(ineligibleAlbumsList),
      ineligibleTracks: ineligibleTracksList,
      ineligibleVideos: ineligibleVideosList
    };
  }, [artist.songs, artist.youtubeVideos, artist.currentYear]);

  const handleAddSubmission = (categoryId: string) => {
    if (!selectedSubmissionWork) return;
    
    const existing = artist.grammySubmissions || [];
    const isAlreadySubmitted = existing.some(s => s.categoryId === categoryId && (categoryId === 'bna' || s.workId === selectedSubmissionWork.id) && s.year === activeGrammyYear);
    
    if (isAlreadySubmitted) {
        onUpdateArtist({
            ...artist,
            grammySubmissions: existing.filter(s => !(s.categoryId === categoryId && (categoryId === 'bna' || s.workId === selectedSubmissionWork.id) && s.year === activeGrammyYear)),
            grammySubmissionPendingTweet: true
        });
        return;
    }

    const cat = GRAMMY_CATEGORIES.find(c => c.id === categoryId);
    if (!cat) return;

    // Genre Validation
    if (cat.genre !== 'General' && cat.genre !== selectedSubmissionWork.genre) {
      alert(`This work does not match the required genre (${cat.genre}) for this category.`);
      return;
    }

    // Category Limit Validation (1 per category per year)
    if (existing.some(s => s.categoryId === categoryId && s.year === activeGrammyYear)) {
      alert("You can only submit 1 work per category each year.");
      return;
    }

    // Best New Artist Validation
    if (categoryId === 'bna') {
      if (existing.some(s => s.categoryId === 'bna' && s.year !== activeGrammyYear)) {
        alert("You can only submit for Best New Artist once in your career.");
        return;
      }
      if (artist.currentYear - (artist.startYear || 2024) > 3) {
        alert("You are only eligible for Best New Artist in your first 3 years.");
        return;
      }
    }

    // Music Video Validation
    if (categoryId === 'music_video') {
      const video = artist.youtubeVideos?.find(v => v.songId === selectedSubmissionWork.id && v.type === 'Official Music Video');
      if (!video) {
        alert("This song does not have an Official Music Video.");
        return;
      }
      if (video.views < 50000000) {
        alert("The music video must have at least 50 million views to be eligible.");
        return;
      }
    }

    // Rap Collaboration Validation
    if (categoryId === 'rap_collab') {
      const song = artist.songs.find(s => s.id === selectedSubmissionWork.id);
      const isCollab = (song?.featuredArtists && song.featuredArtists.length > 0) || 
                       song?.title?.toLowerCase().includes('feat.') || 
                       song?.title?.toLowerCase().includes('ft.') ||
                       song?.isCollabAlbum ||
                       Boolean(artist.groupType) ||
                       Boolean(artist.members && artist.members.length > 1);
      if (!isCollab) {
        alert("Best Rap Duo or Group Performance / Best Rap Collaboration requires a featured artist or collaboration.");
        return;
      }
    }

    // Remixed Recording Validation
    if (categoryId === 'remix_rec') {
      const song = artist.songs.find(s => s.id === selectedSubmissionWork.id);
      const isRemix = (song?.remixVersions && song.remixVersions.length > 0) ||
                      song?.title?.toLowerCase().includes('remix') ||
                      song?.releaseType === ReleaseType.DELUXE ||
                      song?.releaseType === ReleaseType.RE_UP;
      if (!isRemix) {
        alert("Best Remixed Recording requires a song with an official remix version or a title containing 'Remix'.");
        return;
      }
    }

    const newSub: GrammySubmission = {
      workId: categoryId === 'bna' ? artist.name : selectedSubmissionWork.id,
      categoryId: categoryId,
      year: activeGrammyYear
    };

    onUpdateArtist({
      ...artist,
      grammySubmissions: [...existing.filter(s => !(s.categoryId === categoryId && categoryId === 'bna' && s.year === activeGrammyYear)), newSub],
      grammySubmissionPendingTweet: true
    });
  };

  const handleRevealNominations = () => {
    if (!isNominationsPeriod) return;
    
    if (artist.grammyNominationsRevealedYear === activeGrammyYear) {
      setSelectedNomYear(activeGrammyYear);
      setView('Nominees');
      return;
    }

    const submissions = (artist.grammySubmissions || []).filter(s => s.year === activeGrammyYear);
    const newNoms: GrammyNomination[] = [];
    
    submissions.forEach(sub => {
      const cat = GRAMMY_CATEGORIES.find(c => c.id === sub.categoryId);
      if (!cat) return;

      let workStreams = 0;
      let workCover: string | null = null;
      let workTitle = sub.workId;

      if (cat.id === 'bna' || cat.type === 'Artist') {
        workTitle = artist.name;
        workCover = artist.profilePic || null;
        workStreams = (artist.songs || []).reduce((acc, s) => acc + s.streams + (s.appleMusicStreams || 0) + (s.youtubeMusicStreams || 0), 0);
      } else if (cat.type === 'Album') {
        const songs = (artist.songs || []).filter(s => s.projectTitle === sub.workId);
        workStreams = songs.reduce((acc, s) => acc + s.streams + (s.appleMusicStreams || 0) + (s.youtubeMusicStreams || 0), 0);
        workCover = songs[0]?.coverArt;
      } else {
        let song = artist.songs.find(s => s.id === sub.workId);
        let video = artist.youtubeVideos?.find(v => v.id === sub.workId || (v.songId === sub.workId && v.type === 'Official Music Video'));
        
        if (!song && video) {
          song = artist.songs.find(s => s.id === video.songId);
        }

        if (cat.id === 'music_video') {
          workStreams = video?.views || 0;
          workCover = video?.thumbnail || song?.originalCoverArt || song?.coverArt || null;
          workTitle = video?.title || song?.title || sub.workId;
        } else {
          workStreams = (song?.streams || 0) + (song?.appleMusicStreams || 0) + (song?.youtubeMusicStreams || 0);
          workCover = song?.originalCoverArt || song?.coverArt || null;
          workTitle = song?.title || sub.workId;
        }
      }

      // Stable seed for critical acclaim (Metacritic style)
      const seedVal = (workTitle || sub.workId).split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
      let acclaimScore = Math.floor((4.0 + (seedVal % 56) / 10) * 10.5); // 42 to 99 Metacritic rating

      if (cat.id === 'engineered_album') {
        const albumSongs = (artist.songs || []).filter(s => s.projectTitle === sub.workId);
        const avgQuality = albumSongs.length > 0 ? (albumSongs.reduce((acc, s) => acc + (s.quality || 50), 0) / albumSongs.length) : 50;
        const hasHiRes = albumSongs.some(s => s.spatialAudioDolbyAtmos || s.appleDigitalMaster || s.losslessTier === 'Hi-Res Lossless');
        acclaimScore = Math.min(99, Math.round(acclaimScore * 0.6 + avgQuality * 0.3 + (hasHiRes ? 10 : 0)));
      }

      // Nomination chance is based on both Streams and Critical Acclaim!
      // Base chance of 10% + up to 35% chance based on acclaim (40 to 100 rating)
      const acclaimFactor = Math.max(0, (acclaimScore - 40) / 60); // 0 to 1
      const streamFactor = Math.min(1.0, workStreams / (cat.minStreams * 5)); // 0 to 1
      const nominationChance = 0.10 + (acclaimFactor * 0.35) + (streamFactor * 0.15);

      if (workStreams >= cat.minStreams && Math.random() < nominationChance) {
        newNoms.push({
          id: Math.random().toString(36).substring(2, 11) + Date.now().toString(36),
          year: activeGrammyYear,
          category: cat.name,
          workTitle: workTitle,
          isWinner: false,
          coverArt: workCover
        });
      }
    });

    const existingHistory = (artist.grammyHistory || []).filter(h => 
      !newNoms.some(n => n.year === h.year && n.category.toLowerCase() === h.category.toLowerCase() && n.workTitle.toLowerCase() === h.workTitle.toLowerCase())
    );
    const updatedHistory = [...existingHistory, ...newNoms];
    const yearPlayerNoms = updatedHistory.filter(h => h.year === activeGrammyYear);
    const fullShortlist = buildAllCategoryNominationsForYear(artist, activeGrammyYear, yearPlayerNoms);

    if (newNoms.length > 0) {
      const awardTweets = generateAwardNominationsTweets({
        artist,
        config: AWARD_SHOW_CONFIGS.GRAMMYs,
        year: activeGrammyYear,
        newNoms,
        priorHistory: artist.grammyHistory || []
      });

      onUpdateArtist({
        ...artist,
        grammyHistory: updatedHistory,
        grammyAllNominationsByYear: {
          ...(artist.grammyAllNominationsByYear || {}),
          [activeGrammyYear]: fullShortlist,
        },
        tweets: [...awardTweets, ...(artist.tweets || [])],
        grammyNominationsRevealedYear: activeGrammyYear
      });
    } else {
      onUpdateArtist({
        ...artist,
        grammyAllNominationsByYear: {
          ...(artist.grammyAllNominationsByYear || {}),
          [activeGrammyYear]: fullShortlist,
        },
        grammyNominationsRevealedYear: activeGrammyYear
      });
    }
    setSelectedNomYear(activeGrammyYear);
    setView('Nominees');
  };

  const handleSimulateCeremony = () => {
    // This is the cinematic trigger check. In HomeScreen, this is automatic.
    // If the user clicks here, it should just confirm participation if not finished.
    if (ceremonyFinished) return;
    
    // Redirect to parent trigger logic or simply inform the user
    // Since HomeScreen handles the return of GrammyCeremony component based on date + !ceremonyFinished,
    // we simply close the app here and let the automatic Feb 2nd render take over if they click.
    onBack();
  };

  const currentYearHistory = (artist.grammyHistory || []).filter(h => h.year === artist.currentYear);

  return (
    <div className="h-full w-full bg-black flex justify-center overflow-hidden select-none animate-in fade-in duration-700">
      <div className="h-full w-full max-w-[430px] mx-auto bg-white text-black flex flex-col overflow-hidden font-sans border-x border-white/10 shadow-2xl relative">
      
        <div className="px-3 py-2.5 border-b border-zinc-200 bg-white/95 backdrop-blur-md flex items-center justify-between gap-2 shrink-0 z-50">
          <div className="flex items-center bg-zinc-100 rounded-full p-1 border border-zinc-200 overflow-x-auto no-scrollbar flex-1 min-w-0">
            {['TrophyRoom', 'Nominees', 'Ceremony', 'Categories'].map(t => (
              <button 
                key={t}
                onClick={() => setView(t as any)}
                className={`px-3 py-1.5 rounded-full text-[9px] font-black uppercase tracking-wider transition-all whitespace-nowrap flex items-center gap-1 shrink-0 ${view === t ? 'bg-white text-black shadow-sm' : 'text-zinc-400 hover:text-zinc-600'}`}
              >
                <span>{t === 'TrophyRoom' ? 'Profile' : t === 'Nominees' ? 'Nominees' : t === 'Ceremony' ? 'Season' : 'Fields'}</span>
                {t === 'Nominees' && nominationsOutForActiveYear && (
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500 inline-block" />
                )}
              </button>
            ))}
          </div>
          <button onClick={onBack} className="p-2 hover:bg-zinc-100 rounded-full transition-all shrink-0 text-zinc-700">
            <Icons.Exit />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto custom-scroll">
         
         {view === 'TrophyRoom' && (
           <div className="flex flex-col">
              <section className="relative w-full flex flex-col bg-white border-b border-zinc-100">
                 <div className="relative w-full aspect-[4/3] overflow-hidden">
                    {artist.profilePic ? (
                      <img src={artist.profilePic} className="w-full h-full object-cover" alt="Artist Profile" />
                    ) : (
                      <div className="w-full h-full bg-zinc-100 flex items-center justify-center"><Icons.User /></div>
                    )}
                 </div>
                 
                 <div className="flex flex-col justify-center p-5 space-y-5">
                    <div className="space-y-1">
                       <p className="text-[10px] font-black uppercase tracking-[0.3em] text-zinc-500">ARTIST</p>
                       <h2 className="text-4xl font-black tracking-tighter leading-[0.88] uppercase italic break-words">{artist.name}</h2>
                    </div>

                    <div className="flex items-center gap-10">
                       <div className="space-y-0.5">
                          <p className="text-[9px] font-black uppercase tracking-widest text-zinc-400">WINS</p>
                          <p className="text-5xl font-medium text-amber-600 tracking-tighter">{winsCount}</p>
                       </div>
                       <div className="space-y-0.5">
                          <p className="text-[9px] font-black uppercase tracking-widest text-zinc-400">NOMS</p>
                          <p className="text-5xl font-medium text-zinc-400 tracking-tighter">{nominationsCount}</p>
                       </div>
                    </div>

                    <div className="pt-4 border-t border-zinc-100 space-y-3">
                       <p className="text-xs font-bold text-zinc-400 uppercase tracking-widest">{activeGrammyYear} Annual GRAMMY Awards</p>
                       {currentYearHistory.length > 0 ? (
                         <div className="flex items-center gap-3.5 group">
                            <div className="w-14 h-14 bg-zinc-100 rounded-lg overflow-hidden shadow-md border border-zinc-200 shrink-0">
                               <img src={currentYearHistory[0].coverArt || ''} className="w-full h-full object-cover" />
                            </div>
                            <div className="space-y-0.5 min-w-0">
                               <p className={`text-[9px] font-black uppercase tracking-widest ${currentYearHistory[0].isWinner ? 'text-amber-600' : 'text-zinc-400'}`}>
                                  {currentYearHistory[0].isWinner ? 'WINNER' : 'NOMINEE'}
                               </p>
                               <h4 className="text-sm font-black uppercase truncate">{currentYearHistory[0].category}</h4>
                               <p className="text-xs font-medium text-zinc-500 italic truncate">"{currentYearHistory[0].workTitle}"</p>
                            </div>
                         </div>
                       ) : (
                         <p className="text-xs text-zinc-400 italic font-medium">No personal nominations recorded for the current cycle.</p>
                       )}
                       {nominationsOutForActiveYear && (
                         <div>
                           <button
                             type="button"
                             onClick={() => {
                               setSelectedNomYear(activeGrammyYear);
                               setView('Nominees');
                             }}
                             className="w-full px-4 py-2.5 rounded-full bg-zinc-950 hover:bg-amber-600 text-white text-[10px] font-black uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-all cursor-pointer shadow-sm"
                           >
                             <Play size={11} />
                             <span>All {GRAMMY_CATEGORIES.length} Category Noms &amp; Videos ({activeGrammyYear})</span>
                           </button>
                         </div>
                       )}
                    </div>
                 </div>
              </section>

              <section className="w-full px-4 pt-4 pb-1">
                 <AwardScheduleBanner 
                   title="GRAMMYs™ Season Timeline"
                   themeColor="amber"
                   currentMonth={artist.currentMonth}
                   currentDay={artist.currentDay}
                   dark={false}
                   steps={[
                     { label: 'Submissions', date: 'August (Aug 1 – 31)', active: isSubmissionPeriod, desc: 'Submit released works from eligibility window (Sept 1 – Aug 31) for Academy peer review.' },
                     { label: 'Nominations', date: 'November (Nov 10)', active: isNominationsPeriod, desc: 'Recording Academy reveals the final official shortlist of nominees across all categories.' },
                     { label: 'Ceremony', date: 'February 2nd', active: isCeremonyPeriod && !ceremonyFinished, desc: 'Music’s biggest night live telecast. Golden gramophones awarded to winners.' }
                   ]}
                 />
              </section>

              <section className="w-full px-4 py-6">
                 <div className="border-t border-zinc-200 divide-y divide-zinc-200">
                    {historyByYear.length > 0 ? historyByYear.map(([year, nominations]) => {
                      const numericYear = parseInt(year, 10);
                      const isExpanded = expandedYear === numericYear;
                      const wins = nominations.filter(n => n.isWinner);
                      const noms = nominations.filter(n => !n.isWinner);
                      const yearBundles = isExpanded ? buildGrammyCategoryBundles(artist, nominations) : [];
                      const findBundleIdx = (target: GrammyNomination) =>
                        Math.max(
                          0,
                          yearBundles.findIndex(
                            (b) =>
                              b.nom.id === target.id ||
                              (b.nom.category.toLowerCase() === target.category.toLowerCase() &&
                                b.nom.workTitle.toLowerCase() === target.workTitle.toLowerCase())
                          )
                        );

                      return (
                        <div key={year} className="flex flex-col">
                           <button 
                             onClick={() => setExpandedYear(isExpanded ? null : numericYear)}
                             className="w-full flex items-center justify-between py-4 px-2 hover:bg-zinc-50 transition-all text-left"
                           >
                              <span className="text-base font-black uppercase tracking-tight">{year} Annual GRAMMY Awards</span>
                              <div className={`transition-transform duration-300 shrink-0 ${isExpanded ? 'rotate-180' : ''}`}>
                                 <Icons.Plus />
                              </div>
                           </button>

                           {isExpanded && (
                             <div className="px-1 pb-6 animate-in slide-in-from-top-4 duration-500 space-y-5">
                                {yearBundles.length > 0 && (
                                  <div className="flex flex-col gap-3 bg-zinc-950 text-white rounded-2xl p-4 shadow-lg border border-amber-500/30">
                                    <div>
                                      <p className="text-[9px] font-black uppercase tracking-[0.3em] text-amber-400">
                                        {getGrammyEditionLabel(numericYear)} Annual GRAMMY Vault
                                      </p>
                                      <p className="text-xs font-bold text-zinc-200 mt-0.5">
                                        Replay, customize &amp; download broadcast nominee &amp; winner reels
                                      </p>
                                    </div>
                                    <div className="flex flex-col gap-2">
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setSelectedNomYear(numericYear);
                                          setView('Nominees');
                                        }}
                                        className="w-full px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white font-black text-[10px] uppercase tracking-wider flex items-center justify-center gap-2 transition-all cursor-pointer"
                                      >
                                        <span>All {GRAMMY_CATEGORIES.length} Categories</span>
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setTrophyVideoModal({
                                            year: numericYear,
                                            categoryIndex: 0,
                                            winnerMode: wins.length > 0,
                                            scope: 'trophy',
                                          })
                                        }
                                        className="w-full px-3 py-2 rounded-xl bg-gradient-to-r from-[#c88b61] via-[#ecc199] to-[#c88b61] text-black font-black text-[10px] uppercase tracking-wider flex items-center justify-center gap-2 hover:brightness-110 active:scale-95 transition-all cursor-pointer"
                                      >
                                        <Film size={13} />
                                        <span>Full Night Video Highlights ({yearBundles.length})</span>
                                      </button>
                                    </div>
                                  </div>
                                )}

                                <div className="grid grid-cols-1 gap-6">
                                   <div className="space-y-4">
                                      <h4 className="text-xs font-black uppercase tracking-widest text-amber-600">Wins</h4>
                                      {wins.length > 0 ? wins.map(win => (
                                        <div key={win.id} className="space-y-3 animate-in fade-in duration-700">
                                           <div className="aspect-video w-full bg-zinc-100 rounded-xl overflow-hidden shadow-lg relative">
                                              <img src="https://media.grammy.com/styles/news_detail_header/s3/awards-grammy-trophy-1920.jpg" className="w-full h-full object-cover" alt="Grammy Trophy" />
                                           </div>
                                           <div className="space-y-0.5">
                                              <p className="text-sm font-black uppercase leading-tight">{win.category}</p>
                                              <p className="text-sm font-medium text-zinc-500 italic">{win.workTitle}</p>
                                           </div>
                                           <button
                                             type="button"
                                             onClick={() =>
                                               setTrophyVideoModal({
                                                 year: numericYear,
                                                 categoryIndex: findBundleIdx(win),
                                                 winnerMode: true,
                                               })
                                             }
                                             className="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-[10px] font-black uppercase tracking-widest inline-flex items-center gap-1.5 transition-all cursor-pointer shadow-sm"
                                           >
                                             <Sparkles size={12} />
                                             <span>Winner Video &amp; Download</span>
                                           </button>
                                        </div>
                                      )) : <p className="text-zinc-400 italic text-xs">No wins recorded this year.</p>}
                                   </div>

                                   <div className="space-y-4">
                                      <h4 className="text-xs font-black uppercase tracking-widest text-zinc-400">Nominations</h4>
                                      <div className="grid grid-cols-1 gap-3">
                                         {noms.map(nom => (
                                           <div key={nom.id} className="flex gap-3 items-start p-3 rounded-xl border border-zinc-100 bg-zinc-50/50">
                                              <div className="w-12 h-12 bg-zinc-900 shrink-0 relative overflow-hidden flex items-center justify-center border border-zinc-800 rounded-lg shadow">
                                                 <div className="absolute inset-0 opacity-20 bg-[repeating-linear-gradient(45deg,#000,#000_5px,#333_5px,#333_10px)]" />
                                                 <div className="scale-75 text-amber-500 relative z-10"><Icons.Award /></div>
                                              </div>
                                              <div className="space-y-1 min-w-0 flex-1">
                                                 <p className="text-[11px] font-black uppercase leading-tight tracking-tight">{nom.category}</p>
                                                 <p className="text-xs font-medium text-zinc-500 italic truncate">{nom.workTitle}</p>
                                                 <button
                                                   type="button"
                                                   onClick={() =>
                                                     setTrophyVideoModal({
                                                       year: numericYear,
                                                       categoryIndex: findBundleIdx(nom),
                                                       winnerMode: false,
                                                     })
                                                   }
                                                   className="px-2.5 py-1 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-white text-[9px] font-black uppercase tracking-wider inline-flex items-center gap-1 transition-all cursor-pointer"
                                                 >
                                                   <Play size={9} />
                                                   <span>Nominee Video</span>
                                                 </button>
                                              </div>
                                           </div>
                                         ))}
                                      </div>
                                   </div>
                                </div>
                             </div>
                           )}
                        </div>
                      );
                    }) : (
                      <div className="py-16 text-center text-zinc-400 italic font-medium text-xs">
                         Your journey with the Recording Academy begins now.
                      </div>
                    )}
                 </div>
              </section>
           </div>
         )}

         {view === 'Ceremony' && (
           <div className="p-4 py-6 space-y-6 animate-in fade-in duration-700">
              <div className="text-center space-y-2">
                 <h2 className="text-4xl font-black tracking-tighter uppercase italic leading-none">THE SEASON</h2>
                 <p className="text-zinc-500 text-[10px] font-black uppercase tracking-[0.3em]">Peer Review & Awards Cycle</p>
              </div>

              <div className="grid grid-cols-1 gap-3">
                 {[
                   { label: 'Submissions', date: 'August 14th', active: isSubmissionPeriod, desc: 'Artists submit works for consideration.' },
                   { label: 'Nominations', date: 'November 10th', active: isNominationsPeriod, desc: 'Final shortlist revealed to the public.' },
                   { label: 'Ceremony', date: 'February 2nd', active: isCeremonyPeriod && !ceremonyFinished, desc: 'Winners announced at the live event.' }
                 ].map((step, i) => (
                   <div key={i} className={`p-4 rounded-2xl border transition-all space-y-1.5 ${step.active ? 'border-indigo-500 bg-indigo-50 shadow-md' : 'border-zinc-100 opacity-60'}`}>
                      <div className="flex items-center justify-between">
                         <span className={`text-[10px] font-black uppercase tracking-widest ${step.active ? 'text-indigo-600' : 'text-zinc-400'}`}>{step.label}</span>
                         {step.active && <div className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse" />}
                      </div>
                      <p className="text-lg font-black tracking-tighter">{step.date}</p>
                      <p className="text-xs text-zinc-500 italic leading-relaxed">{step.desc}</p>
                   </div>
                 ))}
              </div>

              <div className="glass-card rounded-2xl p-5 space-y-5 border border-zinc-200 bg-white shadow-lg text-center">
                 <div className="space-y-2">
                    <h3 className="text-2xl font-black italic tracking-tighter uppercase">
                       {isSubmissionPeriod ? 'SUBMISSION PORTAL' : isNominationsPeriod ? 'NOMINATION REVEAL' : (ceremonyFinished ? 'SEASON COMPLETE' : 'ATTEND CEREMONY')}
                    </h3>
                    <p className="text-xs text-zinc-500 italic leading-relaxed">
                       {isSubmissionPeriod ? "Select eligible songs and albums from your catalog to submit to the Academy for peer review." : 
                        isNominationsPeriod ? "The Academy reveals the nominations for the upcoming cycle. Only submitted works are eligible." :
                        (ceremonyFinished ? "The 68th Annual GRAMMY Awards have concluded. Check your Trophy Room for results." : "Music's biggest night. Results are based on artistic merit, chart dominance, and Academy voting.")}
                    </p>
                 </div>

                 {isSubmissionPeriod ? (
                    <button onClick={() => setView('Submissions')} className="w-full h-14 bg-black text-white hover:bg-zinc-800 rounded-2xl font-black text-xs uppercase tracking-[0.25em] transition-all flex items-center justify-center gap-3 active:scale-95 shadow-lg">
                       Enter Portal
                    </button>
                 ) : isNominationsPeriod ? (
                    <button onClick={handleRevealNominations} className="w-full h-14 bg-black text-white hover:bg-zinc-800 rounded-2xl font-black text-xs uppercase tracking-[0.25em] transition-all flex items-center justify-center gap-3 active:scale-95 shadow-lg">
                       Open Shortlist
                    </button>
                 ) : (
                    <button 
                      onClick={handleSimulateCeremony}
                      disabled={!isCeremonyPeriod || ceremonyFinished}
                      className="w-full h-14 bg-black text-white hover:bg-zinc-800 disabled:opacity-20 rounded-2xl font-black text-xs uppercase tracking-[0.25em] transition-all flex items-center justify-center gap-3 active:scale-95 shadow-lg"
                    >
                       {ceremonyFinished ? 'Ceremony Concluded' : isCeremonyPeriod ? 'Attend Award Show' : 'Wait for Ceremony Date'}
                    </button>
                 )}

                 {!isSubmissionPeriod && !isNominationsPeriod && !isCeremonyPeriod && (
                    <p className="text-[10px] font-black text-amber-600 uppercase tracking-widest">
                       Next Active Phase: {artist.currentMonth < 7 ? 'Submissions (Aug)' : artist.currentMonth < 10 ? 'Nominations (Nov)' : 'Ceremony (Feb)'}
                    </p>
                 )}
              </div>
           </div>
         )}

         {view === 'Submissions' && (
           <div className="p-4 py-5 space-y-6 animate-in slide-in-from-right-10 duration-700">
              <div className="flex items-start justify-between gap-3 border-b-2 border-black pb-4">
                 <div className="space-y-1 min-w-0">
                    <h3 className="text-2xl font-black italic tracking-tighter uppercase leading-none">SUBMISSIONS</h3>
                    <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider">Eligibility: Sept 1, {activeGrammyYear - 2} — Aug 31, {activeGrammyYear - 1}</p>
                 </div>
                 <button onClick={() => { setView('Ceremony'); setSelectedSubmissionWork(null); }} className="text-[10px] font-black uppercase tracking-widest bg-zinc-100 px-3.5 py-1.5 rounded-full border border-zinc-200 hover:bg-white transition-all shrink-0">Back</button>
              </div>

              <div className="grid grid-cols-1 gap-6">
                 {selectedSubmissionWork ? (
                   <div className="space-y-5 animate-in zoom-in-95 duration-500">
                      <div className="flex items-center gap-4 border-b border-zinc-100 pb-4">
                         <div className="w-16 h-16 bg-zinc-100 rounded-xl overflow-hidden shadow-lg border border-zinc-200 shrink-0">
                            <img src={selectedSubmissionWork.cover || ''} className="w-full h-full object-cover" />
                         </div>
                         <div className="space-y-1 min-w-0">
                            <p className="text-[10px] font-black text-indigo-500 uppercase tracking-widest">{selectedSubmissionWork.type} SUBMISSION</p>
                            <h4 className="text-xl font-black tracking-tight uppercase italic leading-tight truncate">{selectedSubmissionWork.title}</h4>
                            <button onClick={() => setSelectedSubmissionWork(null)} className="text-[10px] font-black text-zinc-400 hover:text-rose-500 uppercase tracking-widest transition-colors">Change Selection</button>
                         </div>
                      </div>

                      <div className="space-y-3">
                         <h5 className="text-[10px] font-black uppercase tracking-[0.3em] text-zinc-400">Select Target Field</h5>
                         <div className="grid grid-cols-1 gap-2.5">
                            {GRAMMY_CATEGORIES.filter(c => {
                              if (selectedSubmissionWork.type === 'Video') return c.id === 'music_video';
                              if (selectedSubmissionWork.type === 'Artist') return c.id === 'bna' || c.type === 'Artist';
                              return c.type === selectedSubmissionWork.type && c.id !== 'bna';
                            }).map(cat => {
                               const existing = artist.grammySubmissions || [];
                               const isSubbed = existing.some(s => s.categoryId === cat.id && s.year === activeGrammyYear && (cat.id === 'bna' || s.workId === selectedSubmissionWork.id));
                               return (
                                 <button 
                                   key={cat.id}
                                   onClick={() => handleAddSubmission(cat.id)}
                                   className={`p-3.5 rounded-2xl border text-left transition-all flex items-center justify-between gap-3 ${
                                     isSubbed ? 'border-indigo-600 bg-indigo-50' : 'border-zinc-100 hover:bg-zinc-50'
                                   }`}
                                 >
                                    <div className="min-w-0">
                                       <p className="text-[9px] font-black text-zinc-400 uppercase tracking-widest mb-0.5">{cat.genre} FIELD</p>
                                       <p className="text-sm font-black uppercase tracking-tight leading-tight truncate">{cat.name}</p>
                                    </div>
                                    <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 transition-all ${isSubbed ? 'bg-indigo-600 border-indigo-600' : 'border-zinc-200'}`}>
                                       {isSubbed && <div className="w-2 h-2 bg-white rounded-full" />}
                                    </div>
                                 </button>
                               );
                            })}
                         </div>
                      </div>
                   </div>
                 ) : (
                   <div className="space-y-6">
                      {/* ARTIST (BEST NEW ARTIST) */}
                      {(() => {
                        const isBnaSubmitted = (artist.grammySubmissions || []).some(s => s.categoryId === 'bna' && s.year === activeGrammyYear);
                        const isBnaPriorSubmitted = (artist.grammySubmissions || []).some(s => s.categoryId === 'bna' && s.year < activeGrammyYear) ||
                          (artist.grammyHistory || []).some(h => h.category.toLowerCase().includes('best new artist') && h.year < activeGrammyYear);
                        const isBnaCareerIneligible = (artist.currentYear - (artist.startYear || 2024)) > 3;
                        const isBnaEligible = !isBnaPriorSubmitted && !isBnaCareerIneligible;

                        return (
                          <div className="space-y-3">
                             <div className="flex items-center justify-between">
                                <h4 className="text-xs font-black uppercase tracking-[0.25em] text-zinc-400">BEST NEW ARTIST</h4>
                                <span className="text-[9px] font-bold text-zinc-400 uppercase tracking-widest">General Field</span>
                             </div>
                             <div className="grid grid-cols-1 gap-3">
                                {isBnaEligible || isBnaSubmitted ? (
                                  <button 
                                    onClick={() => setSelectedSubmissionWork({ id: artist.name, title: artist.name, cover: artist.profilePic, type: 'Artist', genre: 'General' })}
                                    className="p-3.5 rounded-2xl border border-zinc-100 hover:bg-zinc-50 transition-all flex items-center gap-3 text-left group"
                                  >
                                     <div className="w-14 h-14 bg-zinc-200 rounded-xl overflow-hidden shrink-0 shadow">
                                        {artist.profilePic ? (
                                          <img src={artist.profilePic} className="w-full h-full object-cover" />
                                        ) : (
                                          <div className="w-full h-full bg-zinc-100 flex items-center justify-center font-black text-base text-zinc-400">{artist.name.slice(0, 1)}</div>
                                        )}
                                     </div>
                                     <div className="flex-1 min-w-0">
                                        <p className="text-sm font-black truncate uppercase italic leading-tight mb-0.5">{artist.name}</p>
                                        <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider truncate">
                                          {isBnaSubmitted ? '✓ Submitted for Best New Artist' : 'Best New Artist • Self Submission'}
                                        </p>
                                     </div>
                                     <div className="text-indigo-500 font-black text-[10px] uppercase tracking-wider shrink-0">
                                       {isBnaSubmitted ? 'Edit ›' : 'Select ›'}
                                     </div>
                                  </button>
                                ) : (
                                  <div className="p-3.5 rounded-2xl border border-zinc-200 bg-zinc-50 opacity-60 flex items-center gap-3 relative overflow-hidden text-left">
                                     <div className="w-14 h-14 bg-zinc-300 rounded-xl overflow-hidden shrink-0 shadow-sm relative">
                                        {artist.profilePic && <img src={artist.profilePic} className="w-full h-full object-cover grayscale" />}
                                        <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
                                           <Icons.Lock className="w-5 h-5 text-white" />
                                        </div>
                                     </div>
                                     <div className="flex-1 min-w-0">
                                        <p className="text-sm font-black truncate uppercase italic leading-tight mb-0.5 text-zinc-500">{artist.name}</p>
                                        <p className="text-[10px] text-red-500 font-bold uppercase tracking-wider">
                                          {isBnaPriorSubmitted ? 'Ineligible • Already submitted' : 'Ineligible • Past first 3 years'}
                                        </p>
                                        <p className="text-[9px] text-zinc-400 mt-0.5 font-medium italic">Best New Artist Rules</p>
                                     </div>
                                  </div>
                                )}
                             </div>
                          </div>
                        );
                      })()}

                      <div className="space-y-3">
                         <h4 className="text-xs font-black uppercase tracking-[0.25em] text-zinc-400">PROJECTS</h4>
                         <div className="grid grid-cols-1 gap-2.5">
                            {eligibleForSubmission.albums.map(album => (
                              <button 
                                key={album.title}
                                onClick={() => setSelectedSubmissionWork({ id: album.title, title: album.title, cover: album.cover, type: 'Album', genre: album.genre })}
                                className="p-3.5 rounded-2xl border border-zinc-100 hover:bg-zinc-50 transition-all flex items-center gap-3"
                              >
                                 <div className="w-14 h-14 bg-zinc-200 rounded-xl overflow-hidden shrink-0 shadow">
                                    {album.cover && <img src={album.cover} className="w-full h-full object-cover" />}
                                 </div>
                                 <div className="flex-1 min-w-0 text-left">
                                    <p className="text-sm font-black truncate uppercase italic leading-tight mb-0.5">{album.title}</p>
                                    <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider">{album.genre} • {album.songs[0].releaseType}</p>
                                 </div>
                                 <div className="text-indigo-500 font-black text-[10px] uppercase tracking-wider shrink-0">Select ›</div>
                              </button>
                            ))}
                            
                            {eligibleForSubmission.ineligibleAlbums.map(album => (
                              <div 
                                key={album.title}
                                className="p-3.5 rounded-2xl border border-zinc-200 bg-zinc-50 opacity-60 flex items-center gap-3 relative overflow-hidden text-left"
                              >
                                 <div className="w-14 h-14 bg-zinc-300 rounded-xl overflow-hidden shrink-0 shadow-sm relative">
                                    {album.cover && <img src={album.cover} className="w-full h-full object-cover grayscale" />}
                                    <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
                                       <Icons.Lock className="w-5 h-5 text-white" />
                                    </div>
                                 </div>
                                 <div className="flex-1 min-w-0">
                                    <p className="text-sm font-black truncate uppercase italic leading-tight mb-0.5 text-zinc-500">{album.title}</p>
                                    <p className="text-[10px] text-red-500 font-bold uppercase tracking-wider truncate">Ineligible • Released {album.releaseDate}</p>
                                    <p className="text-[9px] text-zinc-400 font-medium italic">Missed Sept 1 – Aug 31 window</p>
                                 </div>
                              </div>
                            ))}
                         </div>
                      </div>

                      <div className="space-y-3">
                         <h4 className="text-xs font-black uppercase tracking-[0.25em] text-zinc-400">MUSIC VIDEOS</h4>
                         {eligibleForSubmission.videos.length > 0 || eligibleForSubmission.ineligibleVideos.length > 0 ? (
                           <div className="grid grid-cols-1 gap-2.5">
                              {eligibleForSubmission.videos.map(video => (
                                <button 
                                  key={video.id}
                                  onClick={() => setSelectedSubmissionWork({ id: video.id, title: video.title, cover: video.cover, type: 'Video', genre: video.genre })}
                                  className="p-3.5 rounded-2xl border border-zinc-100 hover:bg-zinc-50 transition-all flex items-center gap-3"
                                >
                                   <div className="w-14 h-14 bg-zinc-200 rounded-xl overflow-hidden shrink-0 shadow">
                                      {video.cover && <img src={video.cover} className="w-full h-full object-cover" />}
                                   </div>
                                   <div className="flex-1 min-w-0 text-left">
                                      <p className="text-sm font-black truncate uppercase italic leading-tight mb-0.5">{video.title}</p>
                                      <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider">{video.genre}</p>
                                   </div>
                                   <div className="text-indigo-500 font-black text-[10px] uppercase tracking-wider shrink-0">Select ›</div>
                                </button>
                              ))}
                              
                              {eligibleForSubmission.ineligibleVideos.map(video => (
                                <div 
                                  key={video.id}
                                  className="p-3.5 rounded-2xl border border-zinc-200 bg-zinc-50 opacity-60 flex items-center gap-3 relative overflow-hidden text-left"
                                >
                                   <div className="w-14 h-14 bg-zinc-300 rounded-xl overflow-hidden shrink-0 shadow-sm relative">
                                      {video.cover && <img src={video.cover} className="w-full h-full object-cover grayscale" />}
                                      <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
                                         <Icons.Lock className="w-5 h-5 text-white" />
                                      </div>
                                   </div>
                                   <div className="flex-1 min-w-0">
                                      <p className="text-sm font-black truncate uppercase italic leading-tight mb-0.5 text-zinc-500">{video.title}</p>
                                      <p className="text-[10px] text-red-500 font-bold uppercase tracking-wider truncate">Ineligible • Released {video.releaseDate}</p>
                                      <p className="text-[9px] text-zinc-400 font-medium italic">Missed Sept 1 – Aug 31 window</p>
                                   </div>
                                </div>
                              ))}
                           </div>
                         ) : (
                           <p className="text-xs font-bold text-zinc-500 italic">No eligible music videos found for this cycle.</p>
                         )}
                      </div>

                      <div className="space-y-3">
                         <h4 className="text-xs font-black uppercase tracking-[0.25em] text-zinc-400">INDIVIDUAL TRACKS</h4>
                         <div className="grid grid-cols-1 gap-2.5">
                            {eligibleForSubmission.tracks.map(song => (
                              <button 
                                key={song.id}
                                onClick={() => setSelectedSubmissionWork({ id: song.id, title: song.title, cover: song.originalCoverArt || song.coverArt, type: 'Song', genre: song.genre })}
                                className="p-3.5 rounded-2xl border border-zinc-100 hover:bg-zinc-50 transition-all flex items-center gap-3"
                              >
                                 <div className="w-14 h-14 bg-zinc-200 rounded-xl overflow-hidden shrink-0 shadow">
                                    {(song.originalCoverArt || song.coverArt) && <img src={song.originalCoverArt || song.coverArt || ''} className="w-full h-full object-cover" />}
                                 </div>
                                 <div className="flex-1 min-w-0 text-left">
                                    <p className="text-sm font-black truncate uppercase italic leading-tight mb-0.5">{song.title}</p>
                                    <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider">{song.genre} • {song.duration}</p>
                                 </div>
                                 <div className="text-indigo-500 font-black text-[10px] uppercase tracking-wider shrink-0">Select ›</div>
                              </button>
                            ))}
                            
                            {eligibleForSubmission.ineligibleTracks.map(song => {
                              const relStr = song.releaseDate ? `${MONTHS[song.releaseDate.month]} ${song.releaseDate.day}, ${song.releaseDate.year}` : 'N/A';
                              return (
                                <div 
                                  key={song.id}
                                  className="p-3.5 rounded-2xl border border-zinc-200 bg-zinc-50 opacity-60 flex items-center gap-3 relative overflow-hidden text-left"
                                >
                                   <div className="w-14 h-14 bg-zinc-300 rounded-xl overflow-hidden shrink-0 shadow-sm relative">
                                      {(song.originalCoverArt || song.coverArt) && <img src={song.originalCoverArt || song.coverArt || ''} className="w-full h-full object-cover grayscale" />}
                                      <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
                                         <Icons.Lock className="w-5 h-5 text-white" />
                                      </div>
                                   </div>
                                   <div className="flex-1 min-w-0">
                                      <p className="text-sm font-black truncate uppercase italic leading-tight mb-0.5 text-zinc-500">{song.title}</p>
                                      <p className="text-[10px] text-red-500 font-bold uppercase tracking-wider truncate">Ineligible • Released {relStr}</p>
                                      <p className="text-[9px] text-zinc-400 font-medium italic">Missed Sept 1 – Aug 31 window</p>
                                   </div>
                                </div>
                              );
                            })}
                         </div>
                      </div>
                   </div>
                 )}

                 <div className="pt-4 flex flex-col items-center space-y-4">
                    <p className="text-[11px] text-zinc-400 font-medium italic text-center">Nominations will be revealed in November by the Recording Academy based on industry impact and artistic achievement.</p>
                    <button 
                      onClick={() => { 
                        setView('Ceremony'); 
                        setSelectedSubmissionWork(null);
                        if ((artist.grammySubmissions || []).length > 0) {
                          onUpdateArtist({ ...artist, grammySubmissionPendingTweet: true });
                        }
                      }} 
                      className="w-full py-3.5 bg-indigo-600 text-white rounded-full font-black text-xs uppercase tracking-[0.25em] hover:bg-indigo-700 transition-all shadow-lg active:scale-95"
                    >
                      Save Submissions
                    </button>
                 </div>
              </div>
           </div>
         )}

          {view === 'Nominees' && (
            <div className="p-4 py-5 space-y-5 animate-in fade-in duration-500">
              <div className="flex flex-col gap-3 border-b-2 border-black pb-4">
                <div className="space-y-1">
                  <p className="text-[9px] font-black uppercase tracking-[0.3em] text-amber-600">
                    The Recording Academy · {getGrammyEditionLabel(effectiveNomYear)} Annual GRAMMYs
                  </p>
                  <h3 className="text-3xl font-black italic tracking-tighter uppercase leading-none">
                    ALL NOMINATIONS
                  </h3>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                    {allCategoryBundlesForSelectedYear.length > 0
                      ? `${allCategoryBundlesForSelectedYear.length} Categories · Watch Official Broadcast Videos`
                      : `Official shortlist releases November 10th for ${effectiveNomYear}`}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {availableNomYears.map((yr) => (
                    <button
                      key={yr}
                      type="button"
                      onClick={() => setSelectedNomYear(yr)}
                      className={`px-3 py-1.5 rounded-full text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer ${
                        effectiveNomYear === yr
                          ? 'bg-black text-white shadow-sm'
                          : 'bg-zinc-100 text-zinc-500 hover:text-black'
                      }`}
                    >
                      {yr} GRAMMYs
                    </button>
                  ))}
                  {isNominationsPeriod && artist.grammyNominationsRevealedYear !== activeGrammyYear && (
                    <button
                      type="button"
                      onClick={handleRevealNominations}
                      className="px-3.5 py-1.5 rounded-full bg-amber-500 hover:bg-amber-600 text-black text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer shadow-sm"
                    >
                      Reveal {activeGrammyYear} Shortlist
                    </button>
                  )}
                </div>
              </div>

              {allCategoryBundlesForSelectedYear.length === 0 ? (
                <div className="p-5 rounded-2xl border border-zinc-200 bg-zinc-50 text-center space-y-3">
                  <p className="text-[10px] font-black uppercase tracking-[0.3em] text-amber-600">
                    {activeGrammyYear} Annual GRAMMY Awards
                  </p>
                  <h4 className="text-xl font-black italic uppercase tracking-tight">
                    Nominations Have Not Come Out Yet
                  </h4>
                  <p className="text-xs text-zinc-500">
                    {isSubmissionPeriod
                      ? 'Submissions are currently open in August. All 33 category nominations and nominee videos will appear here when the shortlist comes out in November.'
                      : isNominationsPeriod
                      ? 'The Recording Academy shortlist is ready to open for November. Click below to reveal all 33 categories and nominee videos.'
                      : 'All 33 categories and nominee announcement videos appear automatically once November nominations open.'}
                  </p>
                  {isNominationsPeriod && (
                    <button
                      type="button"
                      onClick={handleRevealNominations}
                      className="w-full py-3 bg-black text-white rounded-full text-[11px] font-black uppercase tracking-[0.2em] hover:bg-zinc-800 transition-all cursor-pointer"
                    >
                      Open {activeGrammyYear} Shortlist
                    </button>
                  )}
                  {isSubmissionPeriod && (
                    <button
                      type="button"
                      onClick={() => setView('Submissions')}
                      className="w-full py-3 bg-indigo-600 text-white rounded-full text-[11px] font-black uppercase tracking-[0.2em] hover:bg-indigo-700 transition-all cursor-pointer"
                    >
                      Go to Submission Portal
                    </button>
                  )}
                </div>
              ) : (
                <>
                  {(() => {
                    const playerNomsCount = allCategoryBundlesForSelectedYear.filter((b) => b.isPlayerNominated).length;
                    const filterOptions = [
                      'All',
                      ...(playerNomsCount > 0 ? [`Your Noms (${playerNomsCount})`] : []),
                      'General',
                      'Pop',
                      'Rap',
                      'R&B',
                      'Rock',
                      'Country',
                      'Electronic',
                    ];

                    const filteredBundles = allCategoryBundlesForSelectedYear
                      .map((bundle, originalIdx) => ({ bundle, originalIdx }))
                      .filter(({ bundle }) => {
                        if (nomFieldFilter === 'All') return true;
                        if (nomFieldFilter.startsWith('Your Noms')) return bundle.isPlayerNominated;
                        const catMeta = GRAMMY_CATEGORIES.find(
                          (c) => c.name.toLowerCase() === bundle.nom.category.toLowerCase()
                        );
                        const genre = (catMeta?.genre || '').toLowerCase();
                        if (nomFieldFilter === 'Rock') {
                          return genre === 'rock' || genre === 'alternative';
                        }
                        return genre === nomFieldFilter.toLowerCase();
                      });

                    return (
                      <div className="space-y-4">
                        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
                          {filterOptions.map((opt) => (
                            <button
                              key={opt}
                              type="button"
                              onClick={() => setNomFieldFilter(opt)}
                              className={`px-3 py-1.5 rounded-full text-[10px] font-black uppercase tracking-wider border transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                                nomFieldFilter === opt
                                  ? 'bg-zinc-950 text-white border-zinc-950 shadow-sm'
                                  : 'bg-white text-zinc-500 border-zinc-200 hover:border-zinc-400 hover:text-black'
                              }`}
                            >
                              {opt}
                            </button>
                          ))}
                        </div>

                        <div className="grid grid-cols-1 gap-4">
                          {filteredBundles.map(({ bundle, originalIdx }) => {
                            const catMeta = GRAMMY_CATEGORIES.find(
                              (c) => c.name.toLowerCase() === bundle.nom.category.toLowerCase()
                            );
                            const isBestRapSong = bundle.nom.category.toLowerCase().includes('best rap song');
                            return (
                              <div
                                key={`${effectiveNomYear}-${bundle.nom.category}`}
                                className={`rounded-2xl border p-4 transition-all flex flex-col justify-between gap-3.5 ${
                                  bundle.isPlayerNominated
                                    ? 'border-amber-400 bg-amber-50/40 shadow-sm'
                                    : isBestRapSong
                                    ? 'border-zinc-300 bg-white shadow-sm'
                                    : 'border-zinc-200 bg-white hover:border-zinc-300'
                                }`}
                              >
                                <div className="space-y-3">
                                  <div className="flex items-start justify-between gap-2 border-b border-zinc-100 pb-3">
                                    <div className="min-w-0 space-y-1">
                                      <div className="flex flex-wrap items-center gap-1.5">
                                        <span className="text-[8px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded bg-zinc-100 text-zinc-500 border border-zinc-200">
                                          {catMeta?.genre || 'Academy'}
                                        </span>
                                        {bundle.isPlayerNominated && (
                                          <span className="text-[8px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded bg-amber-500 text-black">
                                            {bundle.nom.isWinner ? 'WINNER' : 'NOMINATED'}
                                          </span>
                                        )}
                                      </div>
                                      <h4 className="text-base font-black uppercase tracking-tight leading-tight">
                                        {bundle.nom.category}
                                      </h4>
                                    </div>

                                    <button
                                      type="button"
                                      onClick={() =>
                                        setTrophyVideoModal({
                                          year: effectiveNomYear,
                                          categoryIndex: originalIdx,
                                          winnerMode: Boolean(bundle.nom.isWinner),
                                          scope: 'all',
                                        })
                                      }
                                      className="px-2.5 py-1.5 rounded-lg bg-zinc-950 hover:bg-amber-600 text-white text-[9px] font-black uppercase tracking-wider inline-flex items-center gap-1 shrink-0 transition-all cursor-pointer shadow-sm"
                                    >
                                      <Play size={10} />
                                      <span>Video</span>
                                    </button>
                                  </div>

                                  <div className="space-y-2">
                                    {bundle.nominees.map((nom, idx) => (
                                      <div
                                        key={`${bundle.nom.category}-${nom.artist}-${idx}`}
                                        className={`flex items-center gap-2.5 p-2 rounded-xl border ${
                                          nom.isPlayer
                                            ? 'bg-amber-100/70 border-amber-300'
                                            : nom.videoUrl
                                            ? 'bg-zinc-950 text-white border-zinc-800'
                                            : 'bg-zinc-50 border-zinc-100'
                                        }`}
                                      >
                                        <div className="w-10 h-10 rounded-lg overflow-hidden bg-zinc-900 shrink-0 relative border border-black/10">
                                          {nom.videoUrl ? (
                                            <NomineeThumbVideo src={nom.videoUrl} paused={Boolean(trophyVideoModal)} />
                                          ) : nom.cover ? (
                                            <img
                                              src={nom.cover}
                                              alt={nom.title}
                                              className="w-full h-full object-cover"
                                              referrerPolicy="no-referrer"
                                            />
                                          ) : (
                                            <div className="w-full h-full flex items-center justify-center text-xs text-zinc-400">
                                              ♪
                                            </div>
                                          )}
                                        </div>

                                        <div className="min-w-0 flex-1">
                                          <div className="flex items-center gap-1.5">
                                            <p
                                              className={`text-xs font-black truncate ${
                                                nom.videoUrl ? 'text-white' : 'text-black'
                                              }`}
                                            >
                                              {nom.title}
                                            </p>
                                            {nom.isPlayer && (
                                              <span className="text-[7px] font-black uppercase tracking-wider px-1 py-0.5 rounded bg-amber-500 text-black shrink-0">
                                                YOU
                                              </span>
                                            )}
                                            {nom.videoUrl && (
                                              <span className="text-[7px] font-black uppercase tracking-wider px-1 py-0.5 rounded bg-amber-400 text-black shrink-0">
                                                VIDEO
                                              </span>
                                            )}
                                          </div>
                                          <p
                                            className={`text-[10px] font-bold truncate ${
                                              nom.videoUrl ? 'text-amber-300' : 'text-zinc-500'
                                            }`}
                                          >
                                            {nom.artist}
                                          </p>
                                          <p className="text-[9px] truncate text-zinc-400">
                                            {nom.creditsLine1}
                                          </p>
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })()}
                </>
              )}
            </div>
          )}

          {view === 'Categories' && (
            <div className="p-4 py-5 space-y-5 animate-in slide-in-from-right-10 duration-700">
               <div className="space-y-1 border-b-2 border-black pb-4">
                  <h3 className="text-2xl font-black italic tracking-tighter uppercase">FIELDS & CRITERIA</h3>
                  <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest">Recording Academy Peer Review Guidelines</p>
               </div>

               <div className="grid grid-cols-1 gap-3">
                  {GRAMMY_CATEGORIES.map(cat => (
                     <div key={cat.id} className="p-4 bg-white border border-zinc-100 rounded-2xl shadow-sm hover:shadow-md transition-all border-l-4 border-l-zinc-100 hover:border-l-amber-500 flex flex-col justify-between">
                        <div className="space-y-2">
                           <div className="flex items-center justify-between gap-2">
                              <span className="text-[9px] font-black text-zinc-400 uppercase tracking-widest bg-zinc-50 px-2 py-0.5 rounded border border-zinc-100">{cat.genre} FIELD</span>
                              <span className="text-[9px] font-black text-zinc-400 uppercase tracking-widest">{cat.type}</span>
                           </div>
                           <h4 className="text-base font-black uppercase tracking-tight leading-tight">{cat.name}</h4>
                        </div>
                        
                        <p className="text-[11px] text-zinc-400 font-medium italic mt-3 border-t border-zinc-50 pt-2.5">
                           Requires high artistic achievement and significant cultural impact within the distribution window.
                        </p>
                     </div>
                  ))}
               </div>
            </div>
          )}
       </div>

      <footer className="px-4 py-3 border-t border-zinc-100 bg-white flex justify-between items-center text-[8px] font-black text-zinc-400 uppercase tracking-widest shrink-0">
         <span>© 2025 RECORDING ACADEMY</span>
         <div className="flex gap-4">
            <span className="cursor-pointer hover:text-black">Privacy</span>
            <span className="cursor-pointer hover:text-black">Contact</span>
         </div>
      </footer>

      {trophyVideoModal && trophyModalBundles.length > 0 && (
        <div className="fixed inset-0 z-[1200] bg-black flex justify-center overflow-hidden animate-in fade-in duration-300">
          <div className="w-full max-w-[430px] mx-auto h-full bg-zinc-950 text-white border-x border-white/10 shadow-2xl overflow-y-auto p-3 flex flex-col items-center justify-start custom-scroll">
            <div className="w-full flex items-center justify-between gap-2 mb-3">
              <div className="min-w-0">
                <p className="text-[9px] font-black uppercase tracking-[0.25em] text-[#c88b61] truncate">
                  {trophyVideoModal.year} GRAMMYs · {trophyVideoModal.scope === 'all' ? 'Nominee Reel' : 'Trophy Archive'}
                </p>
                <h3 className="text-base font-black italic uppercase tracking-tight truncate">
                  {trophyModalBundles[trophyVideoModal.categoryIndex]?.nom.category || 'Official Nominee Reel'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setTrophyVideoModal(null)}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer shrink-0"
                aria-label="Close Video Replay"
              >
                <X size={16} />
              </button>
            </div>

            <GrammyNomineeVideoPlayer
              artist={artist}
              editionLabel={getGrammyEditionLabel(trophyVideoModal.year)}
              categories={trophyModalBundles}
              activeCategoryIndex={Math.min(trophyVideoModal.categoryIndex, trophyModalBundles.length - 1)}
              initialWinnerRevealMode={trophyVideoModal.winnerMode}
              onSelectCategoryIndex={(idx) =>
                setTrophyVideoModal((prev) => (prev ? { ...prev, categoryIndex: idx } : prev))
              }
              onPostVideoTweet={handlePostTrophyVideoTweet}
            />
          </div>
        </div>
      )}
      </div>
    </div>
  );
};

export default GrammysApp;
