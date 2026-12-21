import React, { useState, useMemo } from 'react';
import { ArtistProfile, KoreanAwardNomination, KoreanAwardSubmission, ReleaseType, Genre, Song, Tweet } from '../types';
import { Icons, GOLDEN_DISC_LOGO, GOLDEN_DISC_CATEGORIES, MONTHS, POP_BASE_AVATAR } from '../constants';
import { KoreanAwardsCeremony } from './KoreanAwardsCeremony';
import { AwardScheduleBanner } from './AwardScheduleBanner';
import { generateAwardNominationsTweets, generateAwardWinsTweets, AWARD_SHOW_CONFIGS } from '../src/utils/awardTweets';

interface GoldenDiscAwardsAppProps {
  artist: ArtistProfile;
  onUpdateArtist: (updated: ArtistProfile) => void;
  onBack: () => void;
}

export const GoldenDiscAwardsApp: React.FC<GoldenDiscAwardsAppProps> = ({ artist, onUpdateArtist, onBack }) => {
  const [view, setView] = useState<'TrophyRoom' | 'Ceremony' | 'Categories' | 'Submissions' | 'CeremonySimulation'>('TrophyRoom');
  const [selectedSubmissionWork, setSelectedSubmissionWork] = useState<{ id: string; title: string; cover: string | null; type: 'Song' | 'Album'; genre: string } | null>(null);

  const awardHistory = artist.goldenDiscHistory || [];
  const submissions = artist.goldenDiscSubmissions || [];

  // Golden Disc Schedule: Submissions in Nov (Month 10), Noms announced in Dec (Month 11, Day 5), Ceremony in Jan (Month 0, Day 6)
  const isSubmissionPeriod = artist.currentMonth === 10;
  const isNominationsPeriod = (artist.currentMonth === 11 && artist.currentDay >= 5) || (artist.currentMonth === 0 && artist.currentDay <= 5);
  const isCeremonyPeriod = artist.currentMonth === 0 && artist.currentDay >= 6;
  const ceremonyFinished = artist.goldenDiscCeremonyCompletedYear === artist.currentYear;
  const nomsRevealed = artist.goldenDiscNominationsRevealedYear === artist.currentYear;

  const winsCount = useMemo(() => awardHistory.filter(h => h.isWinner).length, [awardHistory]);
  const nominationsCount = useMemo(() => awardHistory.length, [awardHistory]);

  const historyByYear = useMemo(() => {
    const years: Record<number, KoreanAwardNomination[]> = {};
    awardHistory.forEach(nom => {
      if (!years[nom.year]) years[nom.year] = [];
      years[nom.year].push(nom);
    });
    return Object.entries(years).sort((a, b) => parseInt(b[0]) - parseInt(a[0]));
  }, [awardHistory]);

  const currentYearNoms = useMemo(() => {
    return awardHistory.filter(h => h.year === artist.currentYear && !h.isWinner);
  }, [awardHistory, artist.currentYear]);

  const isKpopGenre = (g?: string) => {
    const val = String(g || '').toLowerCase();
    return val === 'k-pop' || val === 'kpop' || val.includes('k-pop');
  };

  const isKpopArtist = useMemo(() => {
    if (isKpopGenre(artist.mainGenre)) return true;
    const anyKpopMember = (artist.groupMembers || []).some(m => isKpopGenre((m as any).genre));
    if (anyKpopMember) return true;
    return (artist.songs || []).some(s => s.status === 'Released' && isKpopGenre(s.genre));
  }, [artist.mainGenre, artist.groupMembers, artist.songs]);

  const eligibleReleases = useMemo(() => {
    const released = (artist.songs || []).filter(s => s.status === 'Released' && isKpopGenre(s.genre));
    const albums: Record<string, { id: string; title: string; cover: string | null; type: 'Album'; genre: string }> = {};
    const tracks: { id: string; title: string; cover: string | null; type: 'Song'; genre: string }[] = [];

    released.forEach(s => {
      tracks.push({ id: s.id, title: s.title, cover: s.coverArt, type: 'Song', genre: s.genre });
      if ((s.releaseType === ReleaseType.ALBUM || s.releaseType === ReleaseType.EP || s.releaseType === ReleaseType.DELUXE) && s.projectTitle) {
        if (!albums[s.projectTitle]) {
          albums[s.projectTitle] = { id: s.projectTitle, title: s.projectTitle, cover: s.coverArt, type: 'Album', genre: s.genre };
        }
      }
    });

    return { tracks, albums: Object.values(albums) };
  }, [artist.songs]);

  const handleAddSubmission = (catId: string) => {
    if (!isKpopArtist) {
      alert('Only K-Pop artists, songs, and albums are eligible for the Golden Disc Awards.');
      return;
    }
    if (!selectedSubmissionWork || !isKpopGenre(selectedSubmissionWork.genre)) return;
    const cat = GOLDEN_DISC_CATEGORIES.find(c => c.id === catId);
    if (!cat) return;

    const existingSubs = artist.goldenDiscSubmissions || [];
    if (existingSubs.some(s => s.category === cat.name && s.year === artist.currentYear)) {
      alert(`Already submitted for ${cat.name} this year!`);
      return;
    }

    const newSub: KoreanAwardSubmission = {
      id: `gda-sub-${Date.now()}`,
      awardShow: 'Golden Disc',
      category: cat.name,
      workTitle: selectedSubmissionWork.title,
      year: artist.currentYear
    };

    onUpdateArtist({
      ...artist,
      goldenDiscSubmissions: [...existingSubs, newSub]
    });
    alert(`Successfully submitted "${selectedSubmissionWork.title}" for ${cat.name} at the Golden Disc Awards!`);
  };

  const handleRevealNominations = () => {
    if (!isKpopArtist) {
      alert('Only K-Pop artists, songs, and albums can be nominated at the Golden Disc Awards.');
      return;
    }
    const subs = artist.goldenDiscSubmissions || [];
    const releasedSongs = (artist.songs || []).filter(s => s.status === 'Released' && isKpopGenre(s.genre));
    const newNoms: KoreanAwardNomination[] = [];

    subs.filter(s => s.year === artist.currentYear).forEach(sub => {
      const targetSong = releasedSongs.find(
        s => s.title.toLowerCase() === sub.workTitle.toLowerCase() || (s.projectTitle || '').toLowerCase() === sub.workTitle.toLowerCase()
      );
      if (!targetSong) return;
      const cat = GOLDEN_DISC_CATEGORIES.find(c => c.name === sub.category);
      const streams = targetSong?.streams || 0;
      const threshold = cat?.minStreams || 60000000;

      if (streams >= threshold * 0.6 || Math.random() < 0.65) {
        newNoms.push({
          id: `gda-nom-${Date.now()}-${Math.random()}`,
          awardShow: 'Golden Disc',
          category: sub.category,
          workTitle: sub.workTitle,
          year: artist.currentYear,
          isWinner: false,
          coverArt: targetSong?.coverArt || null
        });
      }
    });

    if (subs.length > 0 && newNoms.length === 0) {
      const firstSub = subs.find(sub =>
        releasedSongs.some(
          s => s.title.toLowerCase() === sub.workTitle.toLowerCase() || (s.projectTitle || '').toLowerCase() === sub.workTitle.toLowerCase()
        )
      );
      if (firstSub) {
        const targetSong = releasedSongs.find(
          s => s.title.toLowerCase() === firstSub.workTitle.toLowerCase() || (s.projectTitle || '').toLowerCase() === firstSub.workTitle.toLowerCase()
        );
        newNoms.push({
          id: `gda-nom-auto-${Date.now()}`,
          awardShow: 'Golden Disc',
          category: firstSub.category,
          workTitle: firstSub.workTitle,
          year: artist.currentYear,
          isWinner: false,
          coverArt: targetSong?.coverArt || null
        });
      }
    }

    let awardTweets: Tweet[] = [];
    if (newNoms.length > 0) {
      awardTweets = generateAwardNominationsTweets({
        artist,
        config: AWARD_SHOW_CONFIGS.GoldenDiscAwards,
        year: artist.currentYear,
        newNoms,
        priorHistory: artist.goldenDiscHistory || []
      });
    }

    onUpdateArtist({
      ...artist,
      goldenDiscHistory: [...(artist.goldenDiscHistory || []), ...newNoms],
      goldenDiscNominationsRevealedYear: artist.currentYear,
      tweets: [...awardTweets, ...(artist.tweets || [])]
    });

    alert(newNoms.length > 0 ? `Congratulations! You received ${newNoms.length} Golden Disc Awards nomination(s)!` : "Golden Disc nominations announced. None of your submissions made the shortlist this year.");
    setView('TrophyRoom');
  };

  const handleFinishCeremony = (winners: KoreanAwardNomination[]) => {
    const updatedHistory = (artist.goldenDiscHistory || []).map(nom => {
      if (winners.some(w => w.category === nom.category && w.year === nom.year && w.workTitle === nom.workTitle)) {
        return { ...nom, isWinner: true };
      }
      return nom;
    });

    const newTweets: Tweet[] = generateAwardWinsTweets({
      artist,
      config: AWARD_SHOW_CONFIGS.GoldenDiscAwards,
      year: artist.currentYear,
      wins: winners,
      totalNomsThisYear: currentYearNoms.length,
      priorHistory: artist.goldenDiscHistory || []
    });

    onUpdateArtist({
      ...artist,
      goldenDiscHistory: updatedHistory,
      goldenDiscCeremonyCompletedYear: artist.currentYear,
      tweets: [...newTweets, ...(artist.tweets || [])]
    });

    setView('TrophyRoom');
  };

  if (view === 'CeremonySimulation') {
    return (
      <KoreanAwardsCeremony 
        artist={artist}
        awardShow="Golden Disc"
        onFinish={handleFinishCeremony}
        onUpdateArtist={onUpdateArtist}
      />
    );
  }

  return (
    <div className="h-full w-full bg-black flex justify-center overflow-hidden select-none">
      <div className="h-full w-full max-w-[430px] mx-auto bg-[#080602] text-white flex flex-col overflow-hidden font-sans border-x border-white/10 shadow-2xl relative animate-in fade-in duration-500">
        {/* Compact Mobile Top Navigation Bar */}
        <div className="px-3 py-2.5 border-b border-amber-900/30 bg-[#140f04]/95 backdrop-blur-md flex items-center justify-between gap-2 shrink-0 z-50">
          <div className="flex items-center bg-black/50 p-1 rounded-full border border-amber-900/40 overflow-x-auto no-scrollbar flex-1 min-w-0">
            {[
              { id: 'TrophyRoom', label: 'Trophy Room' },
              { id: 'Submissions', label: 'Submissions' },
              { id: 'Categories', label: 'Categories' }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setView(tab.id as any)}
                className={`px-3 py-1.5 rounded-full text-[9px] font-black uppercase tracking-wider transition-all whitespace-nowrap shrink-0 ${
                  view === tab.id
                    ? 'bg-gradient-to-r from-amber-500 to-yellow-400 text-black shadow-lg shadow-amber-900/50'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <button
            onClick={onBack}
            aria-label="Close Golden Disc Awards"
            className="p-2 bg-amber-950/50 hover:bg-white/10 text-zinc-300 hover:text-white transition-all rounded-full border border-amber-800/40 shrink-0"
          >
            <Icons.Exit size={16} />
          </button>
        </div>

        {/* Main Body */}
        <div className="flex-1 overflow-y-auto custom-scroll">
          {view === 'TrophyRoom' && (
            <div className="flex flex-col">
              {/* Hero Cover Card */}
              <section className="relative w-full flex flex-col bg-gradient-to-b from-[#1f1704] via-[#140e02] to-[#080602] border-b border-amber-900/30">
                <div className="relative w-full aspect-[4/3] overflow-hidden">
                  {artist.profilePic ? (
                    <img src={artist.profilePic} className="w-full h-full object-cover opacity-85" alt={artist.name} />
                  ) : (
                    <div className="w-full h-full bg-[#1f1704] flex items-center justify-center">
                      <Icons.Award size={80} className="text-amber-900/40" />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#080602] via-black/20 to-transparent" />
                  <div className="absolute bottom-4 left-4 right-4 space-y-1">
                    <p className="text-[9px] font-black uppercase tracking-[0.22em] text-amber-300 truncate">
                      📀 41st Golden Disc Awards • Seoul
                    </p>
                    <h2 className="text-3xl font-black tracking-tighter uppercase italic text-white leading-none truncate">
                      {artist.name}
                    </h2>
                  </div>
                </div>

                <div className="flex flex-col justify-center p-5 space-y-5 relative z-10">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-0.5">
                      <p className="text-[9px] font-black uppercase tracking-[0.2em] text-zinc-400">GDA Wins</p>
                      <p className="text-5xl font-black text-amber-400 tracking-tighter tabular-nums">{winsCount}</p>
                    </div>
                    <div className="space-y-0.5">
                      <p className="text-[9px] font-black uppercase tracking-[0.2em] text-zinc-400">Nominations</p>
                      <p className="text-5xl font-black text-amber-200 tracking-tighter tabular-nums">{nominationsCount}</p>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-white/10 space-y-3">
                    <div>
                      <p className="text-[10px] font-black text-amber-400 uppercase tracking-widest">Current Season ({artist.currentYear})</p>
                      <p className="text-xs font-bold text-zinc-300 mt-0.5 leading-snug">
                        {isSubmissionPeriod ? '🔵 Submissions Open (November). Submit based on Circle Chart performance!' :
                         isCeremonyPeriod ? (ceremonyFinished ? '✅ Ceremony completed for this year.' : '🏆 The 41st Golden Disc Awards Live Gala is TONIGHT!') :
                         isNominationsPeriod ? '🗳️ Official GDA Bonsang & Daesang nominees announced!' : '⏳ Tracking Circle physical album shipments and digital streaming.'}
                      </p>
                    </div>
                    {isCeremonyPeriod && !ceremonyFinished && currentYearNoms.length > 0 && (
                      <button
                        onClick={() => setView('CeremonySimulation')}
                        className="w-full py-3 rounded-full bg-gradient-to-r from-amber-500 to-yellow-400 text-black font-black text-xs uppercase tracking-widest hover:brightness-110 transition-all shadow-lg shadow-amber-900/50"
                      >
                        Enter Telecast
                      </button>
                    )}
                  </div>
                </div>
              </section>

              {/* Timeline Banner */}
              <div className="w-full px-4 pt-4">
                <AwardScheduleBanner
                  title="Golden Disc Awards Schedule"
                  themeColor="amber"
                  currentMonth={artist.currentMonth}
                  currentDay={artist.currentDay}
                  dark={true}
                  steps={[
                    { label: 'Candidate Submissions', date: 'November (Nov 1 – 30)', active: isSubmissionPeriod, desc: 'Evaluations based strictly on Circle Chart verified sales.' },
                    { label: 'Nominees Shortlist', date: 'December (Dec 5)', active: isNominationsPeriod, desc: 'Digital Song Bonsang & Album Bonsang candidates revealed.' },
                    { label: 'Grand Live Gala', date: 'January 6', active: isCeremonyPeriod && !ceremonyFinished, desc: 'Annual awards ceremony crowning Digital & Disc Daesangs.' }
                  ]}
                />
              </div>

              {/* Trophies & History Feed */}
              <div className="w-full p-4 py-5 space-y-4">
                <h3 className="text-sm font-black uppercase tracking-wider italic text-amber-400">Golden Disc Awards History</h3>
                {historyByYear.length === 0 ? (
                  <div className="p-8 rounded-2xl bg-white/[0.02] border border-amber-900/20 text-center text-zinc-500 font-bold uppercase tracking-widest text-[11px] leading-relaxed">
                    No nominations or wins on record yet. Maintain strong Circle Chart numbers and enter the Submissions portal in November!
                  </div>
                ) : (
                  historyByYear.map(([year, noms]) => (
                    <div key={year} className="p-4 rounded-2xl bg-[#140e02]/40 border border-amber-900/30 space-y-3">
                      <div className="flex items-center justify-between gap-2 border-b border-amber-900/30 pb-2.5">
                        <span className="text-lg font-black italic tracking-tighter text-amber-300 truncate">{year} Golden Disc</span>
                        <span className="text-[10px] font-black uppercase text-zinc-400 shrink-0">{noms.filter(n => n.isWinner).length} Won · {noms.length} Noms</span>
                      </div>
                      <div className="grid grid-cols-1 gap-2.5">
                        {noms.map(nom => (
                          <div key={nom.id} className={`p-3 rounded-2xl flex items-center gap-3 border ${nom.isWinner ? 'bg-gradient-to-r from-amber-950/40 to-yellow-900/20 border-amber-500/50 shadow-lg shadow-amber-900/20' : 'bg-black/40 border-white/5'}`}>
                            {nom.coverArt ? (
                              <img src={nom.coverArt} className="w-12 h-12 rounded-xl object-cover shrink-0" />
                            ) : (
                              <div className="w-12 h-12 rounded-xl bg-amber-950 flex items-center justify-center font-black text-[10px] text-amber-400 shrink-0">GDA</div>
                            )}
                            <div className="flex-1 min-w-0">
                              <span className="text-[9px] font-black text-amber-400 uppercase tracking-wider block truncate">{nom.category}</span>
                              <p className="text-xs font-black text-white truncate">{nom.workTitle}</p>
                            </div>
                            {nom.isWinner && (
                              <span className="px-2.5 py-1 rounded-full bg-gradient-to-r from-amber-500 to-yellow-400 text-black font-black text-[9px] uppercase tracking-wider shrink-0">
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

          {/* Submissions Portal */}
          {view === 'Submissions' && (
            <div className="w-full p-4 space-y-5">
              <div className="border-b border-amber-900/30 pb-4 space-y-3">
                <div>
                  <h2 className="text-xl font-black uppercase italic tracking-tighter text-white">Golden Disc Submissions</h2>
                  <p className="text-[10px] text-amber-400 font-bold uppercase tracking-widest mt-0.5">
                    Circle Chart Certified Entry · 41st Golden Disc
                  </p>
                </div>
                {isNominationsPeriod && !nomsRevealed && (
                  <button
                    onClick={handleRevealNominations}
                    className="w-full py-3 rounded-full bg-gradient-to-r from-amber-500 to-yellow-400 text-black font-black text-xs uppercase tracking-widest hover:brightness-110 transition-all shadow-lg"
                  >
                    Reveal Nominations
                  </button>
                )}
              </div>

              {/* Select Work */}
              <div className="space-y-3">
                <h3 className="text-[11px] font-black uppercase tracking-wider text-zinc-400">1. Select Eligible K-Pop Song or Album</h3>
                {(!isKpopArtist || (eligibleReleases.tracks.length === 0 && eligibleReleases.albums.length === 0)) ? (
                  <div className="p-6 rounded-2xl bg-amber-950/20 border border-amber-500/30 text-center space-y-1.5">
                    <p className="text-xs font-black text-amber-300 uppercase tracking-wider">K-Pop Releases Only</p>
                    <p className="text-[11px] text-zinc-400 leading-relaxed">
                      Only K-Pop artists, K-Pop songs, and K-Pop albums are eligible to submit, be nominated, or win at the Golden Disc Awards.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-2.5">
                    {[...eligibleReleases.tracks, ...eligibleReleases.albums].map(work => {
                      const isSelected = selectedSubmissionWork?.id === work.id;
                      return (
                        <div
                          key={work.id}
                          onClick={() => setSelectedSubmissionWork(work)}
                          className={`p-3 rounded-2xl border flex items-center gap-3 cursor-pointer transition-all ${
                            isSelected
                              ? 'bg-amber-900/40 border-amber-400 shadow-lg shadow-amber-900/40'
                              : 'bg-black/30 border-white/10 hover:border-amber-500/30'
                          }`}
                        >
                          {work.cover ? (
                            <img src={work.cover} className="w-11 h-11 rounded-xl object-cover shrink-0" />
                          ) : (
                            <div className="w-11 h-11 rounded-xl bg-amber-950 flex items-center justify-center font-bold text-[10px] shrink-0">{work.type}</div>
                          )}
                          <div className="min-w-0 flex-1">
                            <span className="text-[9px] font-black uppercase text-amber-400 block">{work.type} · K-Pop</span>
                            <p className="font-black text-xs text-white truncate">{work.title}</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Select Category */}
              {selectedSubmissionWork && (
                <div className="space-y-3 pt-4 border-t border-amber-900/30">
                  <h3 className="text-[11px] font-black uppercase tracking-wider text-zinc-400">
                    2. Submit "{selectedSubmissionWork.title}" into GDA Division
                  </h3>
                  <div className="grid grid-cols-1 gap-2.5">
                    {GOLDEN_DISC_CATEGORIES.map(cat => {
                      const isSubmitted = submissions.some(s => s.category === cat.name && s.year === artist.currentYear);
                      return (
                        <div key={cat.id} className="p-3.5 rounded-2xl bg-black/40 border border-amber-900/30 flex items-center justify-between gap-3">
                          <div className="min-w-0 flex-1">
                            <p className="font-black text-xs text-white truncate">{cat.name}</p>
                            <p className="text-[9px] text-zinc-400 uppercase tracking-wider mt-0.5 truncate">Division: {cat.type} · {(cat.minStreams / 1000000).toFixed(0)}M Points</p>
                          </div>
                          <button
                            disabled={isSubmitted}
                            onClick={() => handleAddSubmission(cat.id)}
                            className={`px-3.5 py-2 rounded-full text-[9px] font-black uppercase tracking-wider transition-all shrink-0 ${
                              isSubmitted
                                ? 'bg-zinc-800 text-zinc-500 cursor-not-allowed'
                                : 'bg-gradient-to-r from-amber-500 to-yellow-400 text-black hover:brightness-110'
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

          {/* Categories Tab */}
          {view === 'Categories' && (
            <div className="w-full p-4 space-y-4">
              <div>
                <h2 className="text-xl font-black uppercase italic tracking-tighter text-white">Golden Disc Divisions</h2>
                <p className="text-[10px] text-amber-400 font-bold uppercase tracking-widest mt-0.5">
                  South Korea's Most Prestigious Record Ceremony
                </p>
              </div>
              <div className="grid grid-cols-1 gap-3">
                {GOLDEN_DISC_CATEGORIES.map(cat => (
                  <div key={cat.id} className="p-4 rounded-2xl bg-[#140e02]/40 border border-amber-900/30 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-black text-sm text-white min-w-0 truncate">{cat.name}</span>
                      <span className="px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 text-[9px] font-black uppercase tracking-wider shrink-0">{cat.type}</span>
                    </div>
                    <p className="text-xs text-zinc-400 leading-relaxed">
                      Calculated with strict weighting: 60% Circle Chart verified sales and streaming metrics + 40% expert evaluation committee score.
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
