import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArtistProfile, BritNomination, BritSubmission, ReleaseType, Genre, Song, Tweet } from '../types';
import { Icons, BRIT_CATEGORIES, MONTHS, BRIT_LOGO, POP_BASE_AVATAR } from '../constants';
import { AwardScheduleBanner } from './AwardScheduleBanner';
import { generateAwardNominationsTweets, generateAwardWinsTweets, AWARD_SHOW_CONFIGS } from '../src/utils/awardTweets';

interface BritAwardsAppProps {
  artist: ArtistProfile;
  onUpdateArtist: (updated: ArtistProfile) => void;
  onBack: () => void;
}

const BritAwardsApp: React.FC<BritAwardsAppProps> = ({ artist, onUpdateArtist, onBack }) => {
  const [view, setView] = useState<'TrophyRoom' | 'Ceremony' | 'Categories' | 'Submissions' | 'CeremonySimulation'>('TrophyRoom');
  const [expandedYear, setExpandedYear] = useState<number | null>(null);
  const [selectedSubmissionWork, setSelectedSubmissionWork] = useState<{ id: string; title: string; cover: string | null; type: 'Song' | 'Album' | 'Video'; genre: string } | null>(null);
  
  // Ceremony Simulation states
  const [ceremonyIndex, setCeremonyIndex] = useState(0);
  const [ceremonyStage, setCeremonyStage] = useState<'intro' | 'nominees' | 'reveal' | 'finished'>('intro');
  const [ceremonyResults, setCeremonyResults] = useState<BritNomination[]>([]);

  const winsCount = useMemo(() => artist.britHistory?.filter(h => h.isWinner).length || 0, [artist.britHistory]);
  const nominationsCount = useMemo(() => artist.britHistory?.length || 0, [artist.britHistory]);

  const historyByYear = useMemo(() => {
    const years: Record<number, BritNomination[]> = {};
    (artist.britHistory || []).forEach(nom => {
      if (!years[nom.year]) years[nom.year] = [];
      years[nom.year].push(nom);
    });
    return Object.entries(years).sort((a, b) => parseInt(b[0]) - parseInt(a[0]));
  }, [artist.britHistory]);

  // BRITs schedule: Submissions in January (Month 0), Noms revealed in Jan/Feb (Month 0 or 1), Ceremony in February (Month 1, Day 18)
  const isSubmissionPeriod = artist.currentMonth === 0;
  const isNominationsPeriod = artist.currentMonth === 0 || artist.currentMonth === 1;
  const isCeremonyPeriod = artist.currentMonth === 1 && artist.currentDay >= 18;
  const ceremonyFinished = artist.britCeremonyCompletedYear === artist.currentYear;
  const activeBritYear = artist.currentYear;

  const checkEligibility = (song: Song) => {
    if (!song.releaseDate || song.status !== 'Released') return false;
    const rel = song.releaseDate;
    const startVal = (artist.currentYear - 1) * 10000 + 1 * 100 + 1; // Jan 1st previous year
    const endVal = (artist.currentYear - 1) * 10000 + 12 * 100 + 31; // Dec 31st previous year
    const relVal = rel.year * 10000 + rel.month * 100 + rel.day;
    return relVal >= startVal && relVal <= endVal;
  };

  const eligibleForSubmission = useMemo(() => {
    const released = (artist.songs || []).filter(s => s.status === 'Released' && checkEligibility(s));
    const albums: Record<string, { title: string; cover: string | null; genre: Genre; songs: Song[] }> = {};
    const tracks: Song[] = [];
    const videos: { id: string; title: string; cover: string | null; songId: string; genre: Genre }[] = [];

    released.forEach(s => {
      tracks.push(s);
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

    const ineligibleTracksList = (artist.songs || []).filter(s => s.status === 'Released' && !checkEligibility(s));
    const ineligibleAlbumsList: Record<string, { title: string; cover: string | null; genre: Genre; songs: Song[]; releaseDate: string }> = {};

    ineligibleTracksList.forEach(s => {
      const relStr = s.releaseDate ? `${MONTHS[s.releaseDate.month]} ${s.releaseDate.day}, ${s.releaseDate.year}` : 'N/A';
      if ((s.releaseType === ReleaseType.ALBUM || s.releaseType === ReleaseType.EP || s.releaseType === ReleaseType.DELUXE) && s.projectTitle) {
        if (!ineligibleAlbumsList[s.projectTitle]) {
          ineligibleAlbumsList[s.projectTitle] = { title: s.projectTitle, cover: s.coverArt, genre: s.genre, songs: [], releaseDate: relStr };
        }
        ineligibleAlbumsList[s.projectTitle].songs.push(s);
      }
    });

    return { 
      albums: Object.values(albums), 
      tracks, 
      videos, 
      ineligibleAlbums: Object.values(ineligibleAlbumsList), 
      ineligibleTracks: ineligibleTracksList 
    };
  }, [artist.songs, artist.youtubeVideos, artist.currentYear]);

  const handleAddSubmission = (categoryId: string) => {
    if (!selectedSubmissionWork) return;
    
    const existing = artist.britSubmissions || [];
    const isAlreadySubmitted = existing.some(s => s.workId === selectedSubmissionWork.id && s.categoryId === categoryId && s.year === activeBritYear);
    
    if (isAlreadySubmitted) {
      onUpdateArtist({
        ...artist,
        britSubmissions: existing.filter(s => !(s.workId === selectedSubmissionWork.id && s.categoryId === categoryId && s.year === activeBritYear))
      });
      return;
    }

    const cat = BRIT_CATEGORIES.find(c => c.id === categoryId);
    if (!cat) return;

    if (cat.genre !== 'General' && cat.genre !== selectedSubmissionWork.genre) {
      alert(`This work does not match the required genre (${cat.genre}) for this category.`);
      return;
    }

    if (existing.some(s => s.categoryId === categoryId && s.year === activeBritYear)) {
      alert("You can only submit 1 work per category each year.");
      return;
    }

    if (categoryId === 'brit_bna') {
      if (existing.some(s => s.categoryId === 'brit_bna')) {
        alert("You can only submit for Best New Artist once in your career.");
        return;
      }
      if (artist.currentYear - (artist.startYear || 2024) > 3) {
        alert("You are only eligible for Best New Artist in your first 3 years.");
        return;
      }
    }

    const newSub: BritSubmission = {
      workId: selectedSubmissionWork.id,
      categoryId: categoryId,
      year: activeBritYear
    };

    onUpdateArtist({
      ...artist,
      britSubmissions: [...existing, newSub]
    });
  };

  const handleRevealNominations = () => {
    if (!isNominationsPeriod) return;
    
    if (artist.britNominationsRevealedYear === activeBritYear) {
      alert("The BRIT Voting Academy has already revealed the nominations for this year.");
      return;
    }

    const submissions = (artist.britSubmissions || []).filter(s => s.year === activeBritYear);
    if (submissions.length === 0) {
      alert("No works were submitted for BRIT consideration this cycle.");
      return;
    }

    const newNoms: BritNomination[] = [];
    
    submissions.forEach(sub => {
      const cat = BRIT_CATEGORIES.find(c => c.id === sub.categoryId);
      if (!cat) return;

      let workStreams = 0;
      let workCover: string | null = null;
      let workTitle = sub.workId;
      const song = (artist.songs || []).find(s => s.id === sub.workId);

      if (cat.type === 'Album') {
        const songs = (artist.songs || []).filter(s => s.projectTitle === sub.workId);
        workStreams = songs.reduce((acc, s) => acc + s.streams + (s.appleMusicStreams || 0), 0);
        workCover = songs[0]?.coverArt;
      } else {
        workStreams = (song?.streams || 0) + (song?.appleMusicStreams || 0);
        workCover = song?.coverArt || null;
        workTitle = song?.title || sub.workId;
      }

      // UK Voting Academy criteria: streams + UK relevance + critical buzz
      const streamFactor = Math.min(1.0, workStreams / cat.minStreams);
      const ukPopularity = ((artist.countryPopularity?.['UK'] || artist.countryPopularity?.['United Kingdom'])?.popularity || 40) / 100;
      const winChance = 0.15 + (streamFactor * 0.4) + (ukPopularity * 0.35);

      if (workStreams >= (cat.minStreams * 0.6) && Math.random() < winChance) {
        newNoms.push({
          id: Math.random().toString(36).substring(2, 11) + Date.now().toString(36),
          year: activeBritYear,
          category: cat.name,
          workTitle: workTitle,
          isWinner: false,
          coverArt: workCover
        });
      }
    });

    if (newNoms.length > 0) {
      const awardTweets = generateAwardNominationsTweets({
        artist,
        config: AWARD_SHOW_CONFIGS.BRITs,
        year: activeBritYear,
        newNoms,
        priorHistory: artist.britHistory || []
      });

      onUpdateArtist({
        ...artist,
        britHistory: [...(artist.britHistory || []), ...newNoms],
        tweets: [...awardTweets, ...(artist.tweets || [])],
        britNominationsRevealedYear: activeBritYear
      });
      alert(`CONGRATULATIONS! You received ${newNoms.length} BRIT Award nomination(s)!`);
    } else {
      onUpdateArtist({
        ...artist,
        britNominationsRevealedYear: activeBritYear
      });
      alert("The BRIT Awards nominations have been revealed. Unfortunately, none of your submissions made the final shortlist this year.");
    }
    setView('TrophyRoom');
  };

  const currentYearNoms = useMemo(() => {
    return (artist.britHistory || []).filter(h => h.year === artist.currentYear && !h.isWinner);
  }, [artist.britHistory, artist.currentYear]);

  const handleStartCeremony = () => {
    setCeremonyIndex(0);
    setCeremonyStage('intro');
    setCeremonyResults([]);
    setView('CeremonySimulation');
  };

  const handleRevealCeremonyWinner = () => {
    if (ceremonyStage === 'reveal') return;
    const activeNom = currentYearNoms[ceremonyIndex];
    if (!activeNom) return;

    const ukPopularity = ((artist.countryPopularity?.['UK'] || artist.countryPopularity?.['United Kingdom'])?.popularity || 40) / 100;
    const winProbability = 0.35 + (ukPopularity * 0.35);
    const isWinner = Math.random() < winProbability;

    if (isWinner) {
      setCeremonyResults(prev => [...prev, { ...activeNom, isWinner: true }]);
    }
    setCeremonyStage('reveal');
  };

  const handleNextCeremonyCategory = () => {
    if (ceremonyIndex < currentYearNoms.length - 1) {
      setCeremonyIndex(prev => prev + 1);
      setCeremonyStage('nominees');
    } else {
      setCeremonyStage('finished');
    }
  };

  const handleFinishCeremony = () => {
    const updatedHistory = (artist.britHistory || []).map(nom => {
      if (ceremonyResults.some(w => w.id === nom.id || (w.category === nom.category && w.year === nom.year && w.workTitle === nom.workTitle))) {
        return { ...nom, isWinner: true };
      }
      return nom;
    });

    const newTweets: Tweet[] = generateAwardWinsTweets({
      artist,
      config: AWARD_SHOW_CONFIGS.BRITs,
      year: activeBritYear,
      wins: ceremonyResults,
      totalNomsThisYear: currentYearNoms.length,
      priorHistory: artist.britHistory || []
    });

    // Boost UK popularity and stats
    const existingUKObj = artist.countryPopularity?.['UK'] || { country: 'United Kingdom', code: 'UK', flag: '🇬🇧', popularity: 48, fans: 850000 };
    const currentUKPop = existingUKObj.popularity || 48;
    const newUKPop = Math.min(100, currentUKPop + (ceremonyResults.length > 0 ? 15 : 4));

    onUpdateArtist({
      ...artist,
      britHistory: updatedHistory,
      britCeremonyCompletedYear: artist.currentYear,
      tweets: [...newTweets, ...(artist.tweets || [])],
      countryPopularity: {
        ...(artist.countryPopularity || {}),
        UK: {
          ...existingUKObj,
          popularity: newUKPop,
          fans: existingUKObj.fans + (ceremonyResults.length * 35000) + 10000
        }
      },
      stats: {
        ...artist.stats,
        followers: artist.stats.followers + (ceremonyResults.length * 45000) + 15000
      }
    });

    setView('TrophyRoom');
  };

  return (
    <div className="h-full w-full bg-black text-white flex flex-col overflow-hidden font-sans select-none">
      <div className="flex-1 w-full max-w-[430px] mx-auto bg-[#0d0714] flex flex-col relative overflow-hidden border-x border-purple-900/30">
        {/* Compact Sticky Mobile Top Bar */}
        <header className="shrink-0 bg-[#0d0714]/95 backdrop-blur-xl border-b border-purple-500/20 px-3 pt-2.5 pb-2 z-40 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <img
                src={BRIT_LOGO}
                alt="BRIT Awards"
                className="w-7 h-7 rounded-lg object-cover border border-purple-500/40 shrink-0"
              />
              <div className="min-w-0">
                <h1 className="text-sm font-black uppercase italic tracking-tight text-white leading-none truncate">
                  The BRIT Awards
                </h1>
                <p className="text-[9px] font-bold uppercase tracking-widest text-purple-300/80 mt-0.5 truncate">
                  The O2 · London · {artist.currentYear}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onBack}
              aria-label="Exit BRIT Awards"
              className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/15 border border-white/10 flex items-center justify-center text-white shrink-0 cursor-pointer"
            >
              <Icons.Exit size={16} />
            </button>
          </div>

          {/* Compact Mobile Tab Strip */}
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
            {[
              { id: 'TrophyRoom', label: 'Trophies' },
              { id: 'Ceremony', label: 'Ceremony' },
              { id: 'Submissions', label: 'Submit' },
              { id: 'Categories', label: 'Categories' },
            ].map(t => (
              <button
                key={t.id}
                type="button"
                onClick={() => setView(t.id as any)}
                className={`flex-1 min-w-[74px] px-2.5 py-1.5 rounded-full text-[10px] font-black uppercase tracking-wider whitespace-nowrap transition-all cursor-pointer ${
                  view === t.id
                    ? 'bg-gradient-to-r from-red-600 to-purple-600 text-white shadow-md shadow-purple-900/40'
                    : 'bg-white/5 text-zinc-400 hover:text-white border border-white/5'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </header>

        <div className="flex-1 overflow-y-auto custom-scroll pb-8">
          {/* TROPHY ROOM */}
          {view === 'TrophyRoom' && (
            <div className="flex flex-col">
              {/* Mobile Hero Card */}
              <section className="relative w-full bg-gradient-to-b from-[#1f0b33] to-[#0d0714] border-b border-purple-900/30">
                <div className="relative w-full h-[210px] overflow-hidden">
                  {artist.profilePic ? (
                    <img src={artist.profilePic} className="w-full h-full object-cover opacity-85" alt={artist.name} />
                  ) : (
                    <div className="w-full h-full bg-[#180a29] flex items-center justify-center">
                      <Icons.User size={72} className="text-purple-900/50" />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0d0714] via-[#0d0714]/40 to-transparent" />
                  <div className="absolute bottom-3 left-4 right-4 space-y-1.5">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-red-600/25 border border-red-500/40 text-red-300 text-[9px] font-black uppercase tracking-widest">
                      🇬🇧 BRITs {artist.currentYear}
                    </span>
                    <h2 className="text-3xl font-black tracking-tight uppercase italic text-white leading-none truncate">
                      {artist.name}
                    </h2>
                  </div>
                </div>

                <div className="px-4 py-4 space-y-4">
                  {/* Wins / Nominations Mobile Stats */}
                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="p-3.5 rounded-2xl bg-white/[0.04] border border-red-500/25 text-center">
                      <p className="text-[9px] font-black uppercase tracking-widest text-zinc-400">BRIT Wins</p>
                      <p className="text-4xl font-black text-red-500 tracking-tight mt-0.5 tabular-nums">{winsCount}</p>
                    </div>
                    <div className="p-3.5 rounded-2xl bg-white/[0.04] border border-purple-500/25 text-center">
                      <p className="text-[9px] font-black uppercase tracking-widest text-zinc-400">Nominations</p>
                      <p className="text-4xl font-black text-purple-400 tracking-tight mt-0.5 tabular-nums">{nominationsCount}</p>
                    </div>
                  </div>

                  {/* Season Status */}
                  <div className="p-3.5 rounded-2xl bg-black/40 border border-white/10 space-y-2.5">
                    <div>
                      <p className="text-[9px] font-black text-purple-400 uppercase tracking-widest">Current Season ({artist.currentYear})</p>
                      <p className="text-xs font-semibold text-zinc-200 mt-0.5 leading-snug">
                        {isSubmissionPeriod
                          ? 'Submissions Open (January). Submit eligible singles & albums!'
                          : isCeremonyPeriod
                          ? ceremonyFinished
                            ? 'Ceremony completed for this year.'
                            : 'The BRIT Awards Live Gala is TONIGHT at The O2!'
                          : isNominationsPeriod
                          ? 'BRIT Nominations announced! UK Voting Academy ballots open.'
                          : 'Tracking UK chart metrics and radio airplay.'}
                      </p>
                    </div>
                    {isCeremonyPeriod && !ceremonyFinished && currentYearNoms.length > 0 && (
                      <button
                        type="button"
                        onClick={handleStartCeremony}
                        className="w-full py-2.5 rounded-xl bg-gradient-to-r from-red-600 to-purple-600 font-black text-xs text-white uppercase tracking-widest shadow-lg shadow-purple-900/40 cursor-pointer"
                      >
                        Enter Telecast
                      </button>
                    )}
                  </div>
                </div>
              </section>

              {/* BRITs Timeline Banner */}
              <div className="px-3.5 pt-4">
                <AwardScheduleBanner
                  title="BRIT Awards Schedule"
                  themeColor="purple"
                  currentMonth={artist.currentMonth}
                  currentDay={artist.currentDay}
                  dark={true}
                  steps={[
                    { label: 'Submissions', date: 'Jan 1 – 31', active: isSubmissionPeriod, desc: 'Submit tracks & albums released in the previous calendar year.' },
                    { label: 'Nominations', date: 'Jan 25', active: isNominationsPeriod, desc: 'BRIT Trust Voting Academy reveals the shortlist.' },
                    { label: 'Ceremony', date: 'Feb 18', active: isCeremonyPeriod && !ceremonyFinished, desc: 'Live telecast from The O2 Arena, London.' },
                  ]}
                />
              </div>

              {/* History Feed */}
              <div className="px-3.5 pt-5 space-y-3.5">
                <h3 className="text-sm font-black uppercase tracking-wider italic text-purple-300">
                  BRIT Awards History
                </h3>
                {historyByYear.length === 0 ? (
                  <div className="p-8 rounded-2xl bg-white/[0.03] border border-white/10 text-center text-zinc-400 font-bold text-xs leading-relaxed">
                    No nominations or wins recorded yet. Submit eligible releases during January!
                  </div>
                ) : (
                  historyByYear.map(([year, noms]) => (
                    <div key={year} className="p-3.5 rounded-2xl bg-white/[0.03] border border-purple-900/30 space-y-3">
                      <button
                        type="button"
                        onClick={() => setExpandedYear(prev => (prev === parseInt(year) ? null : parseInt(year)))}
                        className="w-full flex items-center justify-between text-left border-b border-white/10 pb-2 cursor-pointer"
                      >
                        <span className="text-base font-black italic tracking-tight text-purple-300">{year} BRITs</span>
                        <span className="text-[10px] font-bold uppercase text-zinc-400">
                          {noms.filter(n => n.isWinner).length} Won · {noms.length} Noms
                        </span>
                      </button>
                      {(expandedYear === null || expandedYear === parseInt(year)) && (
                        <div className="space-y-2">
                          {noms.map(nom => (
                            <div
                              key={nom.id}
                              className={`p-3 rounded-xl flex items-center gap-3 border ${
                                nom.isWinner
                                  ? 'bg-gradient-to-r from-red-900/30 to-purple-900/30 border-red-500/40'
                                  : 'bg-black/40 border-white/5'
                              }`}
                            >
                              {nom.coverArt ? (
                                <img src={nom.coverArt} className="w-11 h-11 rounded-lg object-cover shrink-0" alt={nom.workTitle} />
                              ) : (
                                <div className="w-11 h-11 rounded-lg bg-zinc-800 flex items-center justify-center text-[10px] font-black shrink-0">
                                  BRIT
                                </div>
                              )}
                              <div className="flex-1 min-w-0">
                                <span className="text-[9px] font-black text-zinc-400 uppercase tracking-wider block truncate">
                                  {nom.category}
                                </span>
                                <p className="text-xs font-black text-white truncate">{nom.workTitle}</p>
                              </div>
                              {nom.isWinner && (
                                <span className="px-2 py-0.5 rounded-full bg-red-600 text-white font-black text-[9px] uppercase tracking-wider shrink-0">
                                  Won
                                </span>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* SUBMISSIONS PORTAL */}
          {view === 'Submissions' && (
            <div className="px-3.5 pt-4 space-y-5">
              <div className="border-b border-white/10 pb-3.5 space-y-3">
                <div>
                  <h2 className="text-xl font-black uppercase italic tracking-tight">Submission Portal</h2>
                  <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider mt-0.5">
                    Eligible: Jan 1, {artist.currentYear - 1} – Dec 31, {artist.currentYear - 1}
                  </p>
                </div>
                {isNominationsPeriod && (
                  <button
                    type="button"
                    onClick={handleRevealNominations}
                    className="w-full py-2.5 rounded-xl bg-gradient-to-r from-red-600 to-purple-600 font-black text-[11px] uppercase tracking-widest shadow-lg cursor-pointer"
                  >
                    Reveal Academy Shortlist
                  </button>
                )}
              </div>

              <div className="space-y-2.5">
                <h3 className="text-[10px] font-black uppercase tracking-widest text-zinc-400">
                  1. Select Work to Submit
                </h3>
                {eligibleForSubmission.albums.length === 0 && eligibleForSubmission.tracks.length === 0 ? (
                  <div className="p-6 rounded-2xl bg-white/[0.03] border border-white/10 text-center text-xs text-zinc-400">
                    No releases from {artist.currentYear - 1} are eligible right now.
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2.5">
                    {eligibleForSubmission.albums.map(alb => (
                      <button
                        key={alb.title}
                        type="button"
                        onClick={() => setSelectedSubmissionWork({ id: alb.title, title: alb.title, cover: alb.cover, type: 'Album', genre: alb.genre })}
                        className={`p-2.5 rounded-2xl border text-left flex flex-col gap-2 transition-all cursor-pointer ${
                          selectedSubmissionWork?.id === alb.title
                            ? 'bg-purple-600/30 border-purple-400 ring-1 ring-purple-400'
                            : 'bg-white/[0.03] border-white/10'
                        }`}
                      >
                        <img src={alb.cover || POP_BASE_AVATAR} className="w-full aspect-square rounded-xl object-cover" alt={alb.title} />
                        <div className="min-w-0">
                          <span className="text-[8px] font-black text-purple-300 uppercase tracking-widest">Album</span>
                          <p className="text-[11px] font-bold truncate text-white">{alb.title}</p>
                        </div>
                      </button>
                    ))}
                    {eligibleForSubmission.tracks.map(trk => (
                      <button
                        key={trk.id}
                        type="button"
                        onClick={() => setSelectedSubmissionWork({ id: trk.id, title: trk.title, cover: trk.coverArt, type: 'Song', genre: trk.genre })}
                        className={`p-2.5 rounded-2xl border text-left flex flex-col gap-2 transition-all cursor-pointer ${
                          selectedSubmissionWork?.id === trk.id
                            ? 'bg-purple-600/30 border-purple-400 ring-1 ring-purple-400'
                            : 'bg-white/[0.03] border-white/10'
                        }`}
                      >
                        <img src={trk.coverArt || POP_BASE_AVATAR} className="w-full aspect-square rounded-xl object-cover" alt={trk.title} />
                        <div className="min-w-0">
                          <span className="text-[8px] font-black text-red-400 uppercase tracking-widest">Track</span>
                          <p className="text-[11px] font-bold truncate text-white">{trk.title}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {selectedSubmissionWork && (
                <div className="space-y-2.5 pt-4 border-t border-white/10">
                  <h3 className="text-[10px] font-black uppercase tracking-widest text-zinc-400">
                    2. Choose Category for &ldquo;{selectedSubmissionWork.title}&rdquo;
                  </h3>
                  <div className="space-y-2">
                    {BRIT_CATEGORIES.filter(c => c.type === selectedSubmissionWork.type || c.genre === 'General' || c.genre === selectedSubmissionWork.genre).map(cat => {
                      const isSubmitted = (artist.britSubmissions || []).some(s => s.workId === selectedSubmissionWork.id && s.categoryId === cat.id && s.year === activeBritYear);
                      return (
                        <div key={cat.id} className="p-3 rounded-2xl bg-white/[0.03] border border-white/10 flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-xs font-black text-white truncate">{cat.name}</p>
                            <p className="text-[10px] text-zinc-400 mt-0.5">
                              Req: {(cat.minStreams / 1000000).toFixed(0)}M Streams · {cat.genre}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleAddSubmission(cat.id)}
                            className={`px-3 py-1.5 rounded-xl font-black text-[10px] uppercase tracking-wider shrink-0 cursor-pointer ${
                              isSubmitted ? 'bg-red-600 text-white' : 'bg-white/10 text-zinc-200 hover:bg-white hover:text-black'
                            }`}
                          >
                            {isSubmitted ? 'Submitted' : 'Submit'}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* CATEGORIES REFERENCE */}
          {view === 'Categories' && (
            <div className="px-3.5 pt-4 space-y-3.5">
              <h2 className="text-xl font-black uppercase italic tracking-tight">Official Categories</h2>
              <div className="space-y-2.5">
                {BRIT_CATEGORIES.map(cat => (
                  <div key={cat.id} className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/10 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-sm font-black text-white truncate">{cat.name}</h4>
                      <span className="px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 text-[9px] font-black uppercase tracking-wider border border-purple-500/30 shrink-0">
                        {cat.type}
                      </span>
                    </div>
                    <p className="text-[11px] text-zinc-400 leading-snug">
                      Awarded by the BRIT Trust Voting Academy. Min threshold:{' '}
                      <span className="text-white font-bold">{(cat.minStreams / 1000000).toFixed(0)}M streams</span>.
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* THE CEREMONY HUB */}
          {view === 'Ceremony' && (
            <div className="px-3.5 pt-5 text-center space-y-5">
              <img src={BRIT_LOGO} className="w-28 h-28 object-cover mx-auto rounded-3xl border border-purple-500/30 shadow-2xl shadow-purple-900/50" alt="BRIT Awards" />
              <div className="space-y-1.5">
                <h2 className="text-2xl font-black uppercase italic tracking-tight leading-tight">
                  The BRIT Awards
                </h2>
                <p className="text-[11px] font-medium text-zinc-400 leading-relaxed">
                  Live from The O2 Arena, London. Celebrating the biggest music achievements across the UK and worldwide.
                </p>
              </div>

              <div className="text-left">
                <AwardScheduleBanner
                  title="BRITs Season Timeline"
                  themeColor="purple"
                  currentMonth={artist.currentMonth}
                  currentDay={artist.currentDay}
                  dark={true}
                  steps={[
                    { label: 'Submissions', date: 'Jan 1 – 31', active: isSubmissionPeriod, desc: 'Submit tracks and albums from the prior year.' },
                    { label: 'Nominations', date: 'Jan 25', active: isNominationsPeriod, desc: 'BRIT Trust reveals official nominations.' },
                    { label: 'Ceremony', date: 'Feb 18', active: isCeremonyPeriod && !ceremonyFinished, desc: 'Winners announced live at The O2.' },
                  ]}
                />
              </div>

              {currentYearNoms.length > 0 ? (
                <div className="p-5 rounded-2xl bg-white/[0.04] border border-purple-500/30 space-y-4">
                  <p className="text-xs font-black text-purple-300 uppercase tracking-wider">
                    You have {currentYearNoms.length} nomination{currentYearNoms.length > 1 ? 's' : ''} tonight!
                  </p>
                  <button
                    type="button"
                    onClick={handleStartCeremony}
                    className="w-full py-3 rounded-xl bg-gradient-to-r from-red-600 to-purple-600 font-black text-xs uppercase tracking-widest shadow-xl cursor-pointer"
                  >
                    Watch Live Telecast
                  </button>
                </div>
              ) : (
                <div className="p-5 rounded-2xl bg-white/[0.03] border border-white/10 text-zinc-400 font-bold text-xs">
                  No active finalists for this year&apos;s ceremony.
                </div>
              )}
            </div>
          )}

          {/* LIVE CEREMONY SIMULATION */}
          {view === 'CeremonySimulation' && (
            <div className="px-4 py-8 flex flex-col items-center justify-center min-h-[460px] text-center space-y-6">
              {ceremonyStage === 'intro' && (
                <div className="space-y-6 w-full">
                  <img src={BRIT_LOGO} className="w-36 h-36 object-cover mx-auto rounded-3xl shadow-2xl border border-red-500/30" alt="BRITs Live" />
                  <div className="space-y-1.5">
                    <h2 className="text-3xl font-black uppercase italic tracking-tight">Live from The O2</h2>
                    <p className="text-purple-400 font-black uppercase tracking-[0.2em] text-[10px]">The BRIT Awards Ceremony</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCeremonyStage('nominees')}
                    className="w-full py-3.5 bg-white text-black font-black text-xs uppercase tracking-widest rounded-2xl cursor-pointer"
                  >
                    Begin Nominations Showcase
                  </button>
                </div>
              )}

              {(ceremonyStage === 'nominees' || ceremonyStage === 'reveal') && currentYearNoms[ceremonyIndex] && (
                <div className="w-full space-y-5">
                  <div className="space-y-1.5">
                    <span className="text-[10px] font-black uppercase tracking-[0.25em] text-red-400">
                      Category {ceremonyIndex + 1} of {currentYearNoms.length}
                    </span>
                    <h3 className="text-2xl font-black uppercase italic tracking-tight text-white leading-tight">
                      {currentYearNoms[ceremonyIndex].category}
                    </h3>
                  </div>

                  <div className="p-4 rounded-2xl bg-zinc-950 border border-purple-500/25 flex items-center gap-3.5 text-left">
                    {currentYearNoms[ceremonyIndex].coverArt ? (
                      <img src={currentYearNoms[ceremonyIndex].coverArt!} className="w-16 h-16 rounded-xl object-cover border border-white/10 shrink-0" alt={currentYearNoms[ceremonyIndex].workTitle} />
                    ) : (
                      <div className="w-16 h-16 rounded-xl bg-zinc-800 flex items-center justify-center text-xs font-black shrink-0">BRIT</div>
                    )}
                    <div className="min-w-0">
                      <span className="text-[9px] font-black uppercase tracking-widest text-zinc-500 block">Your Nominated Entry</span>
                      <h4 className="text-base font-black uppercase italic text-white leading-tight truncate">{currentYearNoms[ceremonyIndex].workTitle}</h4>
                      <p className="text-[11px] font-bold text-purple-400 uppercase tracking-wider truncate">{artist.name}</p>
                    </div>
                  </div>

                  {ceremonyStage === 'nominees' ? (
                    <button
                      type="button"
                      onClick={handleRevealCeremonyWinner}
                      className="w-full py-3.5 bg-gradient-to-r from-red-600 to-purple-600 font-black text-xs uppercase tracking-widest rounded-2xl shadow-xl cursor-pointer"
                    >
                      Open Envelope &amp; Reveal
                    </button>
                  ) : (
                    <div className="space-y-4">
                      {ceremonyResults.some(r => r.id === currentYearNoms[ceremonyIndex].id) ? (
                        <div className="p-5 rounded-2xl bg-red-600/20 border border-red-500 text-center space-y-1.5">
                          <span className="text-3xl">🏆</span>
                          <h4 className="text-xl font-black uppercase italic text-white">AND THE BRIT GOES TO... YOU!</h4>
                          <p className="text-[11px] font-bold text-red-200">{artist.name} wins {currentYearNoms[ceremonyIndex].category}!</p>
                        </div>
                      ) : (
                        <div className="p-5 rounded-2xl bg-zinc-900 border border-white/10 text-center space-y-1.5">
                          <h4 className="text-lg font-black uppercase italic text-zinc-300">Winner: Competitor Artist</h4>
                          <p className="text-[11px] text-zinc-500 font-semibold">Decided by the BRIT Voting Academy.</p>
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={handleNextCeremonyCategory}
                        className="w-full py-3 bg-white text-black font-black text-xs uppercase tracking-widest rounded-2xl cursor-pointer"
                      >
                        Next Category →
                      </button>
                    </div>
                  )}
                </div>
              )}

              {ceremonyStage === 'finished' && (
                <div className="space-y-5 w-full">
                  <h2 className="text-2xl font-black uppercase italic tracking-tight">Ceremony Concluded</h2>
                  <p className="text-xs font-bold text-zinc-300">
                    You took home <span className="text-white font-black">{ceremonyResults.length} BRIT Award(s)</span> tonight!
                  </p>
                  <button
                    type="button"
                    onClick={handleFinishCeremony}
                    className="w-full py-3.5 bg-white text-black font-black text-xs uppercase tracking-widest rounded-2xl cursor-pointer"
                  >
                    Save &amp; Return to Trophies
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default BritAwardsApp;
