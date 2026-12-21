import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArtistProfile, AmaNomination, AmaSubmission, ReleaseType, Genre, Song, Tweet } from '../types';
import { Icons, AMA_CATEGORIES, MONTHS, AMA_LOGO, POP_BASE_AVATAR } from '../constants';
import { AwardScheduleBanner } from './AwardScheduleBanner';
import { generateAwardNominationsTweets, generateAwardWinsTweets, AWARD_SHOW_CONFIGS } from '../src/utils/awardTweets';

interface AMAsAppProps {
  artist: ArtistProfile;
  onUpdateArtist: (updated: ArtistProfile) => void;
  onBack: () => void;
}

const AMAsApp: React.FC<AMAsAppProps> = ({ artist, onUpdateArtist, onBack }) => {
  const [view, setView] = useState<'TrophyRoom' | 'Ceremony' | 'Categories' | 'Submissions' | 'CeremonySimulation'>('TrophyRoom');
  const [expandedYear, setExpandedYear] = useState<number | null>(null);
  const [selectedSubmissionWork, setSelectedSubmissionWork] = useState<{ id: string; title: string; cover: string | null; type: 'Song' | 'Album' | 'Video'; genre: string } | null>(null);
  
  // Ceremony Simulation states
  const [ceremonyIndex, setCeremonyIndex] = useState(0);
  const [ceremonyStage, setCeremonyStage] = useState<'intro' | 'nominees' | 'reveal' | 'finished'>('intro');
  const [ceremonyResults, setCeremonyResults] = useState<AmaNomination[]>([]);

  const winsCount = useMemo(() => artist.amaHistory?.filter(h => h.isWinner).length || 0, [artist.amaHistory]);
  const nominationsCount = useMemo(() => artist.amaHistory?.length || 0, [artist.amaHistory]);

  const historyByYear = useMemo(() => {
    const years: Record<number, AmaNomination[]> = {};
    (artist.amaHistory || []).forEach(nom => {
      if (!years[nom.year]) years[nom.year] = [];
      years[nom.year].push(nom);
    });
    return Object.entries(years).sort((a, b) => parseInt(b[0]) - parseInt(a[0]));
  }, [artist.amaHistory]);

  // AMAs schedule: Submissions in September (Month 8), Noms in October (Month 9), Ceremony in November (Month 10, Day 20)
  const isSubmissionPeriod = artist.currentMonth === 8;
  const isNominationsPeriod = artist.currentMonth === 9;
  const isCeremonyPeriod = artist.currentMonth === 10 && artist.currentDay >= 20;
  const ceremonyFinished = artist.amaCeremonyCompletedYear === artist.currentYear;
  const activeAmaYear = artist.currentYear;

  const checkEligibility = (song: Song) => {
    if (!song.releaseDate || song.status !== 'Released') return false;
    const rel = song.releaseDate;
    const startVal = (artist.currentYear - 1) * 10000 + 10 * 100 + 1; // Oct 1st previous year
    const endVal = artist.currentYear * 10000 + 9 * 100 + 30;         // Sept 30th current year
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

    return { albums: Object.values(albums), tracks, videos };
  }, [artist.songs, artist.youtubeVideos, artist.currentYear]);

  const handleAddSubmission = (categoryId: string) => {
    if (!selectedSubmissionWork) return;
    
    const existing = artist.amaSubmissions || [];
    const isAlreadySubmitted = existing.some(s => s.workId === selectedSubmissionWork.id && s.categoryId === categoryId && s.year === activeAmaYear);
    
    if (isAlreadySubmitted) {
      onUpdateArtist({
        ...artist,
        amaSubmissions: existing.filter(s => !(s.workId === selectedSubmissionWork.id && s.categoryId === categoryId && s.year === activeAmaYear))
      });
      return;
    }

    const cat = AMA_CATEGORIES.find(c => c.id === categoryId);
    if (!cat) return;

    if (cat.genre !== 'General' && cat.genre !== selectedSubmissionWork.genre) {
      alert(`This work does not match the required genre (${cat.genre}) for this category.`);
      return;
    }

    if (existing.some(s => s.categoryId === categoryId && s.year === activeAmaYear)) {
      alert("You can only submit 1 work per category each year.");
      return;
    }

    const newSub: AmaSubmission = {
      workId: selectedSubmissionWork.id,
      categoryId: categoryId,
      year: activeAmaYear
    };

    onUpdateArtist({
      ...artist,
      amaSubmissions: [...existing, newSub]
    });
  };

  const handleRevealNominations = () => {
    if (!isNominationsPeriod) return;
    
    if (artist.amaNominationsRevealedYear === activeAmaYear) {
      alert("The American Music Awards have already revealed nominations for this year.");
      return;
    }

    const submissions = (artist.amaSubmissions || []).filter(s => s.year === activeAmaYear);
    if (submissions.length === 0) {
      alert("No works were submitted for AMA consideration this cycle.");
      return;
    }

    const newNoms: AmaNomination[] = [];
    
    submissions.forEach(sub => {
      const cat = AMA_CATEGORIES.find(c => c.id === sub.categoryId);
      if (!cat) return;

      let workStreams = 0;
      let workCover: string | null = null;
      let workTitle = sub.workId;
      const song = (artist.songs || []).find(s => s.id === sub.workId);

      if (cat.type === 'Album') {
        const songs = (artist.songs || []).filter(s => s.projectTitle === sub.workId);
        workStreams = songs.reduce((acc, s) => acc + s.streams + (s.appleMusicStreams || 0) + (s.sales * 1500), 0);
        workCover = songs[0]?.coverArt;
      } else {
        workStreams = (song?.streams || 0) + (song?.appleMusicStreams || 0) + ((song?.sales || 0) * 1500);
        workCover = song?.coverArt || null;
        workTitle = song?.title || sub.workId;
      }

      // AMA metric: Commercial impact (Billboard/Luminate) + massive fan voting power
      const commercialFactor = Math.min(1.0, workStreams / cat.minStreams);
      const stanPower = ((artist.stats.loyalty || 60) / 100) * 0.5 + Math.min(1.0, artist.stats.followers / 5000000) * 0.5;
      const winChance = 0.15 + (commercialFactor * 0.45) + (stanPower * 0.35);

      if (workStreams >= (cat.minStreams * 0.5) && Math.random() < winChance) {
        newNoms.push({
          id: Math.random().toString(36).substring(2, 11) + Date.now().toString(36),
          year: activeAmaYear,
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
        config: AWARD_SHOW_CONFIGS.AMAs,
        year: activeAmaYear,
        newNoms,
        priorHistory: artist.amaHistory || []
      });

      onUpdateArtist({
        ...artist,
        amaHistory: [...(artist.amaHistory || []), ...newNoms],
        tweets: [...awardTweets, ...(artist.tweets || [])],
        amaNominationsRevealedYear: activeAmaYear
      });
      alert(`CONGRATULATIONS! You received ${newNoms.length} American Music Award nomination(s)!`);
    } else {
      onUpdateArtist({
        ...artist,
        amaNominationsRevealedYear: activeAmaYear
      });
      alert("The American Music Awards nominations have been revealed. Unfortunately, none of your submissions made the final list this year.");
    }
    setView('TrophyRoom');
  };

  const currentYearNoms = useMemo(() => {
    return (artist.amaHistory || []).filter(h => h.year === artist.currentYear && !h.isWinner);
  }, [artist.amaHistory, artist.currentYear]);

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

    // AMAs are 100% fan-voted; loyalty & fanbase size strongly dominate
    const loyalty = (artist.stats.loyalty || 60) / 100;
    const winProbability = 0.25 + (loyalty * 0.45);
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
    const updatedHistory = (artist.amaHistory || []).map(nom => {
      if (ceremonyResults.some(w => w.id === nom.id || (w.category === nom.category && w.year === nom.year && w.workTitle === nom.workTitle))) {
        return { ...nom, isWinner: true };
      }
      return nom;
    });

    const newTweets: Tweet[] = generateAwardWinsTweets({
      artist,
      config: AWARD_SHOW_CONFIGS.AMAs,
      year: activeAmaYear,
      wins: ceremonyResults,
      totalNomsThisYear: currentYearNoms.length,
      priorHistory: artist.amaHistory || []
    });

    onUpdateArtist({
      ...artist,
      amaHistory: updatedHistory,
      amaCeremonyCompletedYear: artist.currentYear,
      tweets: [...newTweets, ...(artist.tweets || [])],
      stats: {
        ...artist.stats,
        followers: artist.stats.followers + (ceremonyResults.length * 75000) + 25000,
        loyalty: Math.min(100, (artist.stats.loyalty || 60) + (ceremonyResults.length * 4))
      }
    });

    setView('TrophyRoom');
  };

  return (
    <div className="h-full w-full bg-black flex justify-center overflow-hidden select-none">
      <div className="h-full w-full max-w-[430px] mx-auto bg-[#0a0a0f] text-white flex flex-col overflow-hidden font-sans border-x border-white/10 shadow-2xl relative animate-in fade-in duration-500">
        {/* Compact Mobile Navigation Header Bar */}
        <div className="px-3 py-2.5 border-b border-emerald-500/20 bg-zinc-950/90 backdrop-blur-xl flex items-center justify-between gap-2 shrink-0 z-50">
          <div className="flex items-center bg-zinc-900 rounded-full p-1 border border-emerald-500/20 overflow-x-auto no-scrollbar flex-1 min-w-0">
            {[
              { id: 'TrophyRoom', label: 'Profile' },
              { id: 'Ceremony', label: 'The Show' },
              { id: 'Submissions', label: 'Submissions' },
              { id: 'Categories', label: 'Categories' }
            ].map(t => (
              <button
                key={t.id}
                onClick={() => setView(t.id as any)}
                className={`px-3 py-1.5 rounded-full text-[9px] font-black uppercase tracking-wider transition-all whitespace-nowrap shrink-0 ${
                  view === t.id
                    ? 'bg-gradient-to-r from-emerald-500 to-cyan-500 text-black shadow-lg shadow-emerald-900/40'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
          <button
            onClick={onBack}
            aria-label="Close AMAs"
            className="p-2 bg-zinc-900 hover:bg-zinc-800 rounded-full border border-zinc-800 text-zinc-400 hover:text-white transition-all shrink-0"
          >
            <Icons.Exit size={16} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto custom-scroll">
          {/* TROPHY ROOM */}
          {view === 'TrophyRoom' && (
            <div className="flex flex-col">
              <section className="relative w-full flex flex-col bg-gradient-to-b from-[#04241e] to-[#02110e] border-b border-emerald-900/30">
                <div className="relative w-full aspect-[4/3] overflow-hidden">
                  {artist.profilePic ? (
                    <img src={artist.profilePic} className="w-full h-full object-cover opacity-80" alt="Artist Profile" />
                  ) : (
                    <div className="w-full h-full bg-[#04241e] flex items-center justify-center">
                      <Icons.User size={80} className="text-emerald-900/40" />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#02110e] via-black/20 to-transparent" />
                  <div className="absolute bottom-4 left-4 right-4 space-y-1">
                    <p className="text-[9px] font-black uppercase tracking-[0.22em] text-emerald-300">
                      🏆 American Music Awards • 100% Fan-Voted
                    </p>
                    <h2 className="text-3xl font-black tracking-tighter uppercase italic text-white leading-none truncate">
                      {artist.name}
                    </h2>
                  </div>
                </div>

                <div className="flex flex-col justify-center p-5 space-y-5 relative z-10">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-0.5">
                      <p className="text-[9px] font-black uppercase tracking-[0.2em] text-zinc-400">AMA Pyramids</p>
                      <p className="text-5xl font-black text-emerald-400 tracking-tighter tabular-nums">{winsCount}</p>
                    </div>
                    <div className="space-y-0.5">
                      <p className="text-[9px] font-black uppercase tracking-[0.2em] text-zinc-400">Nominations</p>
                      <p className="text-5xl font-black text-cyan-400 tracking-tighter tabular-nums">{nominationsCount}</p>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-white/10 space-y-3">
                    <div>
                      <p className="text-[10px] font-black text-emerald-400 uppercase tracking-widest">Current Season ({artist.currentYear})</p>
                      <p className="text-xs font-bold text-zinc-300 mt-0.5 leading-snug">
                        {isSubmissionPeriod ? '🔵 Submissions Open (September). Submit your singles & albums for consideration!' :
                         isCeremonyPeriod ? (ceremonyFinished ? '✅ Ceremony completed for this year.' : '🏆 The American Music Awards Live Broadcast is TONIGHT!') :
                         isNominationsPeriod ? '🗳️ AMAs Nominees announced! Global fan voting active on Twitter/Web.' : '⏳ Tracking commercial performance & fan voting power.'}
                      </p>
                    </div>
                    {isCeremonyPeriod && !ceremonyFinished && currentYearNoms.length > 0 && (
                      <button
                        onClick={handleStartCeremony}
                        className="w-full py-3 rounded-full bg-gradient-to-r from-emerald-500 to-cyan-500 font-black text-xs text-black uppercase tracking-widest hover:brightness-110 transition-all shadow-lg shadow-emerald-900/40"
                      >
                        Enter Telecast
                      </button>
                    )}
                  </div>
                </div>
              </section>

              {/* AMAs Timeline Banner */}
              <div className="w-full px-4 pt-4">
                <AwardScheduleBanner
                  title="American Music Awards Season Schedule"
                  themeColor="emerald"
                  currentMonth={artist.currentMonth}
                  currentDay={artist.currentDay}
                  dark={true}
                  steps={[
                    { label: 'Submissions', date: 'September (Sept 1 – 30)', active: isSubmissionPeriod, desc: 'Submit tracks & albums released from Oct 1 (previous year) to Sept 30 (current year).' },
                    { label: 'Nominations', date: 'October (Oct 1 – 31)', active: isNominationsPeriod, desc: 'Official nominations announced based on Billboard sales/streaming & global fan voting starts.' },
                    { label: 'Ceremony', date: 'November 20th', active: isCeremonyPeriod && !ceremonyFinished, desc: 'Live from the Microsoft Theater in Los Angeles. Winners unveiled on live TV.' }
                  ]}
                />
              </div>

              {/* History Feed */}
              <div className="w-full p-4 py-5 space-y-4">
                <h3 className="text-sm font-black uppercase tracking-wider italic text-emerald-400">American Music Awards History</h3>
                {historyByYear.length === 0 ? (
                  <div className="p-8 rounded-2xl bg-white/[0.02] border border-white/5 text-center text-zinc-500 font-bold uppercase tracking-widest text-[11px] leading-relaxed">
                    No nominations or wins recorded yet. Submit eligible releases during September!
                  </div>
                ) : (
                  historyByYear.map(([year, noms]) => (
                    <div key={year} className="p-4 rounded-2xl bg-white/[0.02] border border-emerald-900/20 space-y-3">
                      <div className="flex items-center justify-between gap-2 border-b border-white/5 pb-2.5">
                        <span className="text-lg font-black italic tracking-tighter text-emerald-400 truncate">{year} AMAs</span>
                        <span className="text-[10px] font-black uppercase text-zinc-500 shrink-0">{noms.filter(n => n.isWinner).length} Won · {noms.length} Noms</span>
                      </div>
                      <div className="grid grid-cols-1 gap-2.5">
                        {noms.map(nom => (
                          <div key={nom.id} className={`p-3 rounded-2xl flex items-center gap-3 border ${nom.isWinner ? 'bg-gradient-to-r from-emerald-950/40 to-cyan-950/40 border-emerald-500/40 shadow-lg' : 'bg-black/40 border-white/5'}`}>
                            {nom.coverArt ? (
                              <img src={nom.coverArt} className="w-12 h-12 rounded-xl object-cover shrink-0" />
                            ) : (
                              <div className="w-12 h-12 rounded-xl bg-zinc-800 flex items-center justify-center font-black text-xs shrink-0">AMA</div>
                            )}
                            <div className="flex-1 min-w-0">
                              <span className="text-[9px] font-black text-zinc-400 uppercase tracking-wider block truncate">{nom.category}</span>
                              <p className="text-xs font-black text-white truncate">{nom.workTitle}</p>
                            </div>
                            {nom.isWinner && (
                              <span className="px-2.5 py-1 rounded-full bg-emerald-500 text-black font-black text-[9px] uppercase tracking-wider shrink-0">
                                WINNER
                              </span>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* SUBMISSIONS PORTAL */}
          {view === 'Submissions' && (
            <div className="w-full p-4 space-y-5">
              <div className="border-b border-white/10 pb-4 space-y-3">
                <div>
                  <h2 className="text-xl font-black uppercase italic tracking-tighter">AMAs Submission Portal</h2>
                  <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-widest mt-0.5">
                    Eligibility: Oct 1, {artist.currentYear - 1} – Sept 30, {artist.currentYear}
                  </p>
                </div>
                {isNominationsPeriod && (
                  <button
                    onClick={handleRevealNominations}
                    className="w-full py-3 rounded-full bg-gradient-to-r from-emerald-500 to-cyan-500 font-black text-xs text-black uppercase tracking-widest hover:brightness-110 transition-all shadow-lg"
                  >
                    Reveal Fan-Voted Finalists
                  </button>
                )}
              </div>

              {/* Work Selection */}
              <div className="space-y-3">
                <h3 className="text-[11px] font-black uppercase tracking-widest text-zinc-400">1. Select Release to Submit</h3>
                {eligibleForSubmission.albums.length === 0 && eligibleForSubmission.tracks.length === 0 ? (
                  <div className="p-6 rounded-2xl bg-white/[0.02] border border-white/5 text-center text-zinc-500 text-xs font-bold">
                    No eligible releases found for this cycle.
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2.5">
                    {eligibleForSubmission.albums.map(alb => (
                      <button
                        key={alb.title}
                        onClick={() => setSelectedSubmissionWork({ id: alb.title, title: alb.title, cover: alb.cover, type: 'Album', genre: alb.genre })}
                        className={`p-2.5 rounded-2xl border text-left flex flex-col gap-2 transition-all ${
                          selectedSubmissionWork?.id === alb.title ? 'bg-emerald-600/30 border-emerald-500 ring-2 ring-emerald-500' : 'bg-white/[0.02] border-white/5 hover:border-white/20'
                        }`}
                      >
                        <img src={alb.cover || POP_BASE_AVATAR} className="w-full aspect-square rounded-xl object-cover" />
                        <div className="min-w-0">
                          <span className="text-[8px] font-black text-emerald-400 uppercase tracking-widest block">Album</span>
                          <p className="text-xs font-bold truncate text-white">{alb.title}</p>
                        </div>
                      </button>
                    ))}
                    {eligibleForSubmission.tracks.map(trk => (
                      <button
                        key={trk.id}
                        onClick={() => setSelectedSubmissionWork({ id: trk.id, title: trk.title, cover: trk.coverArt, type: 'Song', genre: trk.genre })}
                        className={`p-2.5 rounded-2xl border text-left flex flex-col gap-2 transition-all ${
                          selectedSubmissionWork?.id === trk.id ? 'bg-emerald-600/30 border-emerald-500 ring-2 ring-emerald-500' : 'bg-white/[0.02] border-white/5 hover:border-white/20'
                        }`}
                      >
                        <img src={trk.coverArt || POP_BASE_AVATAR} className="w-full aspect-square rounded-xl object-cover" />
                        <div className="min-w-0">
                          <span className="text-[8px] font-black text-cyan-400 uppercase tracking-widest block">Single / Track</span>
                          <p className="text-xs font-bold truncate text-white">{trk.title}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Categories */}
              {selectedSubmissionWork && (
                <div className="space-y-3 pt-4 border-t border-white/10">
                  <h3 className="text-[11px] font-black uppercase tracking-widest text-zinc-400">
                    2. Choose Category for "{selectedSubmissionWork.title}"
                  </h3>
                  <div className="grid grid-cols-1 gap-2.5">
                    {AMA_CATEGORIES.filter(c => c.type === selectedSubmissionWork.type || c.genre === 'General' || c.genre === selectedSubmissionWork.genre).map(cat => {
                      const isSubmitted = (artist.amaSubmissions || []).some(s => s.workId === selectedSubmissionWork.id && s.categoryId === cat.id && s.year === activeAmaYear);
                      return (
                        <div key={cat.id} className="p-3.5 rounded-2xl bg-white/[0.02] border border-white/10 flex items-center justify-between gap-3">
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-black text-white truncate">{cat.name}</p>
                            <p className="text-[9px] font-mono text-zinc-500 mt-0.5 truncate">Req: {(cat.minStreams / 1000000).toFixed(0)}M Streams · {cat.genre}</p>
                          </div>
                          <button
                            onClick={() => handleAddSubmission(cat.id)}
                            className={`px-3.5 py-2 rounded-xl font-black text-[10px] uppercase tracking-wider transition-all shrink-0 ${
                              isSubmitted ? 'bg-emerald-500 text-black' : 'bg-white/10 text-zinc-300 hover:bg-white hover:text-black'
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

          {/* CATEGORIES */}
          {view === 'Categories' && (
            <div className="w-full p-4 space-y-4">
              <h2 className="text-xl font-black uppercase italic tracking-tighter">Official AMA Categories</h2>
              <div className="grid grid-cols-1 gap-3">
                {AMA_CATEGORIES.map(cat => (
                  <div key={cat.id} className="p-4 rounded-2xl bg-white/[0.02] border border-white/5 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-sm font-black text-white min-w-0 truncate">{cat.name}</h4>
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[9px] font-black uppercase tracking-wider border border-emerald-500/30 shrink-0">
                        {cat.type}
                      </span>
                    </div>
                    <p className="text-xs text-zinc-400 font-medium leading-relaxed">
                      100% Fan-Voted across social media and Billboard data. Min: <span className="text-white font-bold">{(cat.minStreams / 1000000).toFixed(0)}M equivalent streams</span>.
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* CEREMONY HUB */}
          {view === 'Ceremony' && (
            <div className="w-full p-4 py-6 text-center space-y-6">
              <img src={AMA_LOGO} className="w-36 mx-auto rounded-2xl bg-white/5 p-3 border border-emerald-500/30 shadow-2xl shadow-emerald-900/50" />
              <div className="space-y-2">
                <h2 className="text-2xl font-black uppercase italic tracking-tighter">The American Music Awards</h2>
                <p className="text-[11px] font-bold text-zinc-400 leading-relaxed">
                  Live from Los Angeles. The world's largest fan-voted awards show honoring the biggest icons in music.
                </p>
              </div>

              <AwardScheduleBanner
                title="AMAs Season Timeline & Milestones"
                themeColor="emerald"
                currentMonth={artist.currentMonth}
                currentDay={artist.currentDay}
                dark={true}
                steps={[
                  { label: 'Submissions', date: 'September (Sept 1 – 30)', active: isSubmissionPeriod, desc: 'Submit tracks & albums released from Oct 1 to Sept 30.' },
                  { label: 'Nominations', date: 'October (Oct 1 – 31)', active: isNominationsPeriod, desc: 'Nominations revealed and global fan voting goes live.' },
                  { label: 'Ceremony', date: 'November 20th', active: isCeremonyPeriod && !ceremonyFinished, desc: 'Broadcast live from the Microsoft Theater in Los Angeles.' }
                ]}
              />

              {currentYearNoms.length > 0 ? (
                <div className="p-5 rounded-2xl bg-white/[0.02] border border-emerald-500/30 space-y-4">
                  <p className="text-xs font-black text-emerald-300 uppercase tracking-wider">
                    You have {currentYearNoms.length} fan-voted nomination(s) in tonight's show!
                  </p>
                  <button
                    onClick={handleStartCeremony}
                    className="w-full py-3.5 rounded-full bg-gradient-to-r from-emerald-500 to-cyan-500 font-black text-xs text-black uppercase tracking-widest hover:brightness-110 transition-all shadow-xl shadow-emerald-900/50"
                  >
                    Watch Live Telecast & Reveal Winners
                  </button>
                </div>
              ) : (
                <div className="p-5 rounded-2xl bg-white/[0.02] border border-white/5 text-zinc-500 font-bold uppercase tracking-widest text-[11px]">
                  No active finalists for this year's ceremony.
                </div>
              )}
            </div>
          )}

          {/* LIVE CEREMONY SIMULATION */}
          {view === 'CeremonySimulation' && (
            <div className="w-full p-4 py-8 flex flex-col items-center justify-center min-h-[420px] text-center space-y-6">
              {ceremonyStage === 'intro' && (
                <div className="space-y-6 w-full animate-in zoom-in duration-500">
                  <img src={AMA_LOGO} className="w-40 mx-auto rounded-2xl bg-white/5 p-3 shadow-2xl border border-emerald-500/30" />
                  <div className="space-y-2">
                    <h2 className="text-3xl font-black uppercase italic tracking-tighter">Live from Los Angeles</h2>
                    <p className="text-emerald-400 font-black uppercase tracking-[0.25em] text-[10px]">The American Music Awards</p>
                  </div>
                  <button
                    onClick={() => setCeremonyStage('nominees')}
                    className="w-full py-3.5 bg-white text-black font-black text-xs uppercase tracking-widest rounded-full hover:brightness-95 transition-all"
                  >
                    Begin Fan-Vote Reveals
                  </button>
                </div>
              )}

              {(ceremonyStage === 'nominees' || ceremonyStage === 'reveal') && currentYearNoms[ceremonyIndex] && (
                <div className="w-full space-y-5 animate-in fade-in duration-500">
                  <div className="space-y-1.5">
                    <span className="text-[10px] font-black uppercase tracking-[0.25em] text-emerald-400">Category {ceremonyIndex + 1} of {currentYearNoms.length}</span>
                    <h3 className="text-2xl font-black uppercase italic tracking-tighter text-white leading-tight">
                      {currentYearNoms[ceremonyIndex].category}
                    </h3>
                  </div>

                  <div className="p-4 rounded-2xl bg-zinc-950 border border-emerald-500/20 w-full flex items-center gap-4 text-left">
                    {currentYearNoms[ceremonyIndex].coverArt ? (
                      <img src={currentYearNoms[ceremonyIndex].coverArt!} className="w-16 h-16 rounded-xl object-cover border border-white/10 shrink-0" />
                    ) : (
                      <div className="w-16 h-16 rounded-xl bg-zinc-800 flex items-center justify-center font-black text-xs shrink-0">AMA</div>
                    )}
                    <div className="min-w-0 flex-1">
                      <span className="text-[9px] font-black uppercase tracking-widest text-zinc-500 block">Your Nominated Work</span>
                      <h4 className="text-lg font-black uppercase italic text-white leading-tight truncate">{currentYearNoms[ceremonyIndex].workTitle}</h4>
                      <p className="text-[11px] font-bold text-emerald-400 uppercase tracking-wider truncate">{artist.name}</p>
                    </div>
                  </div>

                  {ceremonyStage === 'nominees' ? (
                    <button
                      onClick={handleRevealCeremonyWinner}
                      className="w-full py-3.5 bg-gradient-to-r from-emerald-500 to-cyan-500 text-black font-black text-xs uppercase tracking-widest rounded-full hover:brightness-110 transition-all shadow-xl"
                    >
                      Open Envelope & Reveal Winner
                    </button>
                  ) : (
                    <div className="space-y-4 animate-in zoom-in duration-500">
                      {ceremonyResults.some(r => r.id === currentYearNoms[ceremonyIndex].id) ? (
                        <div className="p-5 rounded-2xl bg-emerald-600/20 border border-emerald-500 text-center space-y-2">
                          <span className="text-3xl">🔺🏆</span>
                          <h4 className="text-xl font-black uppercase italic text-white leading-snug">AND THE AMA GOES TO... {artist.name.toUpperCase()}!</h4>
                          <p className="text-[11px] font-bold text-emerald-300 uppercase tracking-wider">Winning {currentYearNoms[ceremonyIndex].category}!</p>
                        </div>
                      ) : (
                        <div className="p-5 rounded-2xl bg-zinc-900 border border-white/10 text-center space-y-1.5">
                          <h4 className="text-lg font-black uppercase italic text-zinc-300">Winner: Rival Fanbase Nominee</h4>
                          <p className="text-[11px] text-zinc-500 font-bold uppercase tracking-wider">Decided by millions of fan votes across the globe.</p>
                        </div>
                      )}
                      <button
                        onClick={handleNextCeremonyCategory}
                        className="w-full py-3 bg-white text-black font-black text-xs uppercase tracking-widest rounded-full hover:brightness-95 transition-all"
                      >
                        Next Category →
                      </button>
                    </div>
                  )}
                </div>
              )}

              {ceremonyStage === 'finished' && (
                <div className="space-y-6 w-full animate-in fade-in duration-500">
                  <h2 className="text-2xl font-black uppercase italic tracking-tighter">The AMAs Have Concluded</h2>
                  <p className="text-xs font-bold text-zinc-400 uppercase tracking-wider">
                    You took home <span className="text-white font-black">{ceremonyResults.length} American Music Award(s)</span>!
                  </p>
                  <button
                    onClick={handleFinishCeremony}
                    className="w-full py-3.5 bg-white text-black font-black text-xs uppercase tracking-widest rounded-full hover:brightness-95 transition-all"
                  >
                    Save Results & Return to Trophy Room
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

export default AMAsApp;
