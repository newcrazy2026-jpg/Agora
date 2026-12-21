import React, { useState, useMemo } from 'react';
import { Sparkles, X } from 'lucide-react';
import { ArtistProfile, GrammyNomination, Tweet } from '../types';
import { Icons } from '../constants';
import { generateAwardWinsTweets, AWARD_SHOW_CONFIGS } from '../src/utils/awardTweets';
import { GrammyNomineeVideoPlayer } from './GrammyNomineeVideoPlayer';
import {
  buildGrammyCategoryBundles,
  CategoryReelBundle,
  generateGrammyVideoTwitterPosts,
  getGrammyEditionLabel,
} from '../src/utils/grammyVideoHelpers';
import { prewarmGrammyVideoUrls } from '../src/utils/grammyMediaCache';

interface GrammyCeremonyProps {
  artist: ArtistProfile;
  onFinish: (winners: GrammyNomination[]) => void;
  onUpdateArtist: (updated: ArtistProfile) => void;
}

const GrammyCeremony: React.FC<GrammyCeremonyProps> = ({ artist, onFinish, onUpdateArtist }) => {
  const [currentCategoryIndex, setCurrentCategoryIndex] = useState(0);
  const [stage, setStage] = useState<'intro' | 'nominees' | 'reveal' | 'finished'>('intro');
  const [isEnvelopeOpen, setIsEnvelopeOpen] = useState(false);
  const [ceremonyResults, setCeremonyResults] = useState<GrammyNomination[]>([]);
  const [winnerVideoModalOpen, setWinnerVideoModalOpen] = useState(false);

  const currentYearNoms = useMemo(() => {
    const seen = new Set<string>();
    return (artist.grammyHistory || []).filter(h => {
      if (h.year !== artist.currentYear || h.isWinner) return false;
      const key = `${h.year}-${h.category}-${h.workTitle}`.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [artist.grammyHistory, artist.currentYear]);

  const editionLabel = getGrammyEditionLabel(artist.currentYear || 2025);

  const activeNom = currentYearNoms[currentCategoryIndex];

  const nomsWithResults = useMemo(() => {
    return currentYearNoms.map((nom) => {
      const won = ceremonyResults.some(
        (r) =>
          r.id === nom.id ||
          (r.category === nom.category &&
            r.workTitle.toLowerCase() === nom.workTitle.toLowerCase() &&
            r.year === nom.year)
      );
      return won ? { ...nom, isWinner: true } : nom;
    });
  }, [currentYearNoms, ceremonyResults]);

  const categoryReelBundles: CategoryReelBundle[] = useMemo(() => {
    return buildGrammyCategoryBundles(artist, nomsWithResults);
  }, [artist, nomsWithResults]);

  React.useEffect(() => {
    const prioritized: string[] = [];
    const rest: string[] = [];
    categoryReelBundles.forEach((b, idx) => {
      b.nominees.forEach((n) => {
        if (!n.videoUrl) return;
        if (idx === currentCategoryIndex) prioritized.push(n.videoUrl);
        else rest.push(n.videoUrl);
      });
    });
    if (prioritized.length > 0) {
      prewarmGrammyVideoUrls(prioritized, { priority: true, concurrency: 3 });
    }
    if (rest.length > 0) {
      prewarmGrammyVideoUrls(rest, { concurrency: 2 });
    }
  }, [categoryReelBundles, currentCategoryIndex]);

  const handlePostVideoTweet = (payload: {
    videoDataUrl: string;
    nom: GrammyNomination;
    isWinnerMode: boolean;
    isFullNight: boolean;
    aspectRatio: '16:9' | '9:16';
  }) => {
    const videoTweets = generateGrammyVideoTwitterPosts({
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
      tweets: [...videoTweets, ...(artist.tweets || [])],
    });
  };

  const tickerMessages = [
    "OMG @[artist] looks absolutely stunning on the red carpet! ✨ #GRAMMYs",
    "THE TENSION IN THE ROOM IS REAL. #GRAMMYs2025",
    "Predictions for Album of the Year? I'm betting on Agora Records this year.",
    "Whoever designed that gold stage deserves an award themselves. Wow.",
    "The Recording Academy outdid themselves with the venue this year. Iconic.",
    "Watching the #GRAMMYs live! Hope our favorite artist takes it home!",
    "67th Annual Grammy Awards: Live from Crypto.com Arena!",
    "Did you see that opening performance? Pure talent. #LiveBroadcast"
  ];

  const handleOpenEnvelope = () => {
    if (isEnvelopeOpen) return;
    setIsEnvelopeOpen(true);
    
    // Stable seed for player's critical acclaim rating (Metacritic rating)
    const workTitle = activeNom.workTitle;
    const workId = activeNom.id;
    const seed = (workTitle || workId).split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    const playerBaseScore = 4.0 + (seed % 56) / 10; // 4.0 to 9.5
    const playerAcclaim = Math.floor(playerBaseScore * 10.5); // 42 to 99 Metacritic rating

    // Calculate player's commercial success impact
    let commercialImpact = 45; // Default medium success
    if (activeNom.category.toLowerCase().includes('new artist')) {
      const totalStreams = (artist.songs || []).reduce((acc, s) => acc + s.streams + (s.appleMusicStreams || 0) + (s.youtubeMusicStreams || 0), 0);
      commercialImpact = Math.min(100, Math.floor((totalStreams / 100000000) * 100)); // Capped at 100M total streams
    } else if (activeNom.category.toLowerCase().includes('album')) {
      const albumSongs = (artist.songs || []).filter(s => s.projectTitle === activeNom.workTitle);
      const totalStreams = albumSongs.reduce((acc, s) => acc + s.streams + (s.appleMusicStreams || 0) + (s.youtubeMusicStreams || 0), 0);
      commercialImpact = Math.min(100, Math.floor((totalStreams / 120000000) * 100)); // Capped at 120M streams
    } else {
      const songObj = artist.songs.find(s => s.title === activeNom.workTitle);
      if (songObj) {
        const totalStreams = songObj.streams + (songObj.appleMusicStreams || 0) + (songObj.youtubeMusicStreams || 0);
        commercialImpact = Math.min(100, Math.floor((totalStreams / 50000000) * 100)); // Capped at 50M streams
      }
    }

    // Academy weights: 60% Critical Acclaim, 40% Commercial Impact
    const playerScore = (playerAcclaim * 0.60) + (commercialImpact * 0.40);

    // AI Nominee scores: base levels are slightly random but highly competitive
    const aiNomineeScores = Array.from({ length: 5 }).map((_, idx) => {
      const aiAcclaim = 55 + ((seed + idx) % 41); // 55 to 95
      const aiCommercial = 30 + ((seed * idx) % 71); // 30 to 100
      return (aiAcclaim * 0.60) + (aiCommercial * 0.40);
    });

    // Player wins if their blended score is higher than the max of other nominees
    const isWinner = playerScore > Math.max(...aiNomineeScores);
    
    if (isWinner) {
      setCeremonyResults(prev => [...prev, { ...activeNom, isWinner: true }]);
    }

    setTimeout(() => {
      setStage('reveal');
    }, 1500);
  };

  const nextCategory = () => {
    setWinnerVideoModalOpen(false);
    if (currentCategoryIndex < currentYearNoms.length - 1) {
      setCurrentCategoryIndex(prev => prev + 1);
      setStage('nominees');
      setIsEnvelopeOpen(false);
    } else {
      setStage('finished');
    }
  };

  const finishCeremony = () => {
    const snapshotByKey = new Map(
      categoryReelBundles.map((b) => [
        `${b.nom.year}-${b.nom.category}-${b.nom.workTitle}`.toLowerCase(),
        b.nominees.map((n) => ({
          title: n.title,
          artist: n.artist,
          isPlayer: n.isPlayer,
          cover: n.cover ?? null,
          videoUrl: n.videoUrl ?? null,
          audioUrl: n.audioUrl ?? null,
          credits: `${n.creditsLine1} | ${n.creditsLine2}`,
          audioSongTitle: n.audioSongTitle,
        })),
      ])
    );

    const updatedHistory = (artist.grammyHistory || []).map(h => {
      const key = `${h.year}-${h.category}-${h.workTitle}`.toLowerCase();
      const win = ceremonyResults.find(r => r.id === h.id || (r.category === h.category && r.workTitle.toLowerCase() === h.workTitle.toLowerCase() && r.year === h.year));
      const snapshot = snapshotByKey.get(key) || h.nomineesSnapshot;
      return {
        ...h,
        isWinner: win ? true : h.isWinner,
        nomineesSnapshot: snapshot,
      };
    });

    // Deduplicate history to ensure no duplicate entries exist in trophy room
    const uniqueHistory: GrammyNomination[] = [];
    const historyKeys = new Set<string>();
    updatedHistory.forEach(h => {
      const key = `${h.year}-${h.category}-${h.workTitle}`.toLowerCase();
      if (!historyKeys.has(key)) {
        historyKeys.add(key);
        uniqueHistory.push(h);
      } else {
        const existing = uniqueHistory.find(e => `${e.year}-${e.category}-${e.workTitle}`.toLowerCase() === key);
        if (existing) {
          if (h.isWinner) existing.isWinner = true;
          if (!existing.nomineesSnapshot && h.nomineesSnapshot) existing.nomineesSnapshot = h.nomineesSnapshot;
        }
      }
    });

    const existingAllYear = artist.grammyAllNominationsByYear?.[artist.currentYear];
    const updatedAllByYear = existingAllYear
      ? {
          ...(artist.grammyAllNominationsByYear || {}),
          [artist.currentYear]: existingAllYear.map((n) => {
            const matched = uniqueHistory.find(
              (h) =>
                h.year === artist.currentYear &&
                h.category.toLowerCase() === n.category.toLowerCase()
            );
            return matched
              ? {
                  ...n,
                  isWinner: matched.isWinner,
                  nomineesSnapshot: matched.nomineesSnapshot || n.nomineesSnapshot,
                }
              : n;
          }),
        }
      : artist.grammyAllNominationsByYear;

    const newTweets: Tweet[] = generateAwardWinsTweets({
      artist,
      config: AWARD_SHOW_CONFIGS.GRAMMYs,
      year: artist.currentYear,
      wins: ceremonyResults,
      totalNomsThisYear: currentYearNoms.length,
      priorHistory: artist.grammyHistory || []
    });

    onUpdateArtist({
      ...artist,
      grammyHistory: uniqueHistory,
      grammyAllNominationsByYear: updatedAllByYear,
      grammyCeremonyCompletedYear: artist.currentYear,
      tweets: [...newTweets, ...(artist.tweets || [])]
    });
    onFinish(ceremonyResults);
  };

  const particles = useMemo(() => Array.from({ length: 30 }).map((_, i) => ({
    id: i,
    left: `${Math.random() * 100}%`,
    top: `${Math.random() * 100}%`,
    size: `${Math.random() * 4 + 2}px`,
    delay: `${Math.random() * 5}s`,
    duration: `${Math.random() * 10 + 5}s`
  })), []);

  if (stage === 'intro') {
    return (
      <div className="fixed inset-0 z-[1000] bg-black flex justify-center overflow-hidden">
        <div className="h-full w-full max-w-[430px] mx-auto bg-black flex flex-col items-center justify-center text-white overflow-hidden animate-in fade-in duration-1000 relative border-x border-white/10 shadow-2xl">
          {particles.map(p => (
            <div key={p.id} className="particle" style={{ left: p.left, top: p.top, width: p.size, height: p.size, '--d': p.duration, animationDelay: p.delay } as any} />
          ))}
          <div className="text-center space-y-8 relative z-10 px-6 w-full">
             <div className="w-32 h-32 mx-auto bg-black border-4 border-[#c5a059] rounded-full flex items-center justify-center shadow-[0_0_80px_rgba(197,160,89,0.3)] animate-pulse">
                <img src="https://pbs.twimg.com/media/HAGbMMSaUAASA9k?format=jpg&name=medium" className="w-20 opacity-80" />
             </div>
             <div className="space-y-3">
                <p className="text-[#c5a059] font-black uppercase tracking-[0.45em] text-[10px] animate-in slide-in-from-bottom-4 duration-700">Live from Los Angeles</p>
                <h1 className="text-5xl font-black tracking-tighter italic uppercase leading-[0.85] animate-in slide-in-from-bottom-8 duration-1000">
                  THE {editionLabel} <br/> <span className="text-[#c5a059]">GRAMMYs</span>
                </h1>
             </div>
             <button 
               onClick={() => setStage(currentYearNoms.length > 0 ? 'nominees' : 'finished')}
               className="w-full max-w-xs py-4 bg-[#c5a059] text-black rounded-full font-black uppercase tracking-[0.35em] hover:scale-105 transition-all shadow-[0_20px_60px_rgba(197,160,89,0.4)] text-xs cursor-pointer"
             >
               Take Your Seat
             </button>
          </div>
        </div>
      </div>
    );
  }

  if (stage === 'finished') {
    return (
      <div className="fixed inset-0 z-[1000] bg-black flex justify-center overflow-hidden">
        <div className="h-full w-full max-w-[430px] mx-auto bg-black flex flex-col items-center justify-center text-white p-6 text-center animate-in fade-in duration-1000 border-x border-white/10 shadow-2xl overflow-y-auto">
          <div className="w-full space-y-6">
             <h2 className="text-4xl font-black italic tracking-tighter uppercase leading-none">THE SHOW HAS <br/><span className="text-[#c5a059]">CONCLUDED</span></h2>
             <p className="text-sm font-medium text-zinc-400 italic">"An unforgettable night for music. The history books have been written."</p>
             <div className="p-5 rounded-3xl bg-white/5 border border-white/10 space-y-4">
                <p className="text-xs font-black uppercase tracking-widest text-[#c5a059]">Awards Won</p>
                <div className="flex flex-wrap justify-center gap-3">
                   {ceremonyResults.length > 0 ? ceremonyResults.map(r => (
                     <div key={r.id} className="flex flex-col items-center">
                        <div className="w-12 h-12 bg-[#c5a059] rounded-full flex items-center justify-center text-black shadow-lg mb-1.5"><Icons.Award /></div>
                        <span className="text-[9px] font-bold uppercase max-w-[90px] leading-tight">{r.category}</span>
                     </div>
                   )) : <p className="text-xs text-zinc-500 italic">No wins this year, but the nominations speak for themselves.</p>}
                </div>
             </div>
             <button 
               onClick={finishCeremony}
               className="w-full py-4 bg-white text-black rounded-full font-black uppercase tracking-[0.3em] text-xs hover:scale-105 transition-all shadow-xl"
             >
               Return to Dashboard
             </button>
          </div>
        </div>
      </div>
    );
  }

  const currentWinner = activeNom ? ceremonyResults.find(r => r.id === activeNom.id) : undefined;
  const isActuallyWinner = stage === 'reveal' && Boolean(currentWinner);

  if (!activeNom) {
    return (
      <div className="fixed inset-0 z-[1000] bg-black flex justify-center overflow-hidden">
        <div className="h-full w-full max-w-[430px] mx-auto bg-black flex flex-col items-center justify-center text-white p-6 text-center border-x border-white/10 shadow-2xl">
          <div className="w-full space-y-5">
            <h2 className="text-2xl font-black uppercase tracking-tight">No Pending Nominations</h2>
            <p className="text-xs text-zinc-400">You don&apos;t have active Grammy nominations for {artist.currentYear}.</p>
            <button
              onClick={finishCeremony}
              className="w-full py-3.5 bg-[#c5a059] text-black rounded-full text-xs font-black uppercase tracking-widest cursor-pointer"
            >
              Return to Dashboard
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[1000] bg-black flex justify-center overflow-hidden">
      <div className="h-full w-full max-w-[430px] mx-auto bg-[#020202] text-white flex flex-col overflow-hidden font-sans relative border-x border-white/10 shadow-2xl">
        {/* Cinematic Particles */}
        {particles.map(p => (
          <div key={p.id} className="particle" style={{ left: p.left, top: p.top, width: p.size, height: p.size, '--d': p.duration, animationDelay: p.delay } as any} />
        ))}
        
        {/* Broadcast Header */}
        <div className="px-4 pt-3 pb-2 flex items-center justify-between gap-2 z-50 shrink-0 border-b border-white/5 bg-black/50">
          <div className="flex items-center gap-2">
             <div className="w-2 h-2 bg-red-600 rounded-full animate-pulse shadow-[0_0_15px_rgba(220,38,38,1)]" />
             <span className="text-[9px] font-black uppercase tracking-[0.25em] text-white/70 italic">LIVE WORLDWIDE</span>
          </div>

          <div className="flex items-center gap-2">
             <p className="text-[8px] font-bold text-white/40 uppercase tracking-[0.15em]">{editionLabel} GRAMMYs</p>
             <img src="https://pbs.twimg.com/media/HAGbMMSaUAASA9k?format=jpg&name=medium" alt="Grammy Awards" className="w-8 grayscale brightness-[3]" referrerPolicy="no-referrer" />
          </div>
        </div>

        <main className="flex-1 flex flex-col items-center justify-start relative z-20 px-4 py-4 overflow-y-auto custom-scroll">
           {stage === 'nominees' && (
             <div className="w-full space-y-4 animate-in fade-in slide-in-from-bottom-6 duration-700">
                {/* Compact Category Header */}
                <div className="text-center space-y-1">
                   <p className="text-[#c5a059] font-black uppercase tracking-[0.25em] text-[9px]">
                     Category {currentCategoryIndex + 1} of {currentYearNoms.length} · Official Nominees
                   </p>
                   <h2 className="text-xl font-black italic tracking-tight uppercase leading-tight">
                     {activeNom.category}
                   </h2>
                </div>

                {/* Official Grammy Nominee Announcement Video Reel + 1-Category Download */}
                <GrammyNomineeVideoPlayer
                  artist={artist}
                  editionLabel={editionLabel}
                  categories={categoryReelBundles}
                  activeCategoryIndex={currentCategoryIndex}
                  onSelectCategoryIndex={(idx) => {
                    setCurrentCategoryIndex(idx);
                    setIsEnvelopeOpen(false);
                  }}
                  onPostVideoTweet={handlePostVideoTweet}
                />

                {/* Compact All-Nominees Reference Strip + Envelope Trigger */}
                <div className="flex flex-col items-stretch gap-3 pt-1">
                   <div className="flex flex-wrap items-center justify-center gap-1.5">
                      {(categoryReelBundles[currentCategoryIndex]?.nominees || []).map((nominee, i) => (
                        <div
                          key={i}
                          className={`flex items-center gap-2 px-2 py-1 rounded-lg border text-left ${
                            nominee.isPlayer
                              ? 'bg-[#c5a059]/15 border-[#c5a059]/60'
                              : 'bg-white/[0.03] border-white/10'
                          }`}
                        >
                          <div className="w-6 h-6 rounded overflow-hidden bg-zinc-900 shrink-0">
                            {nominee.cover ? (
                              <img src={nominee.cover} alt={nominee.title} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-[9px] text-white/40">♪</div>
                            )}
                          </div>
                          <div className="max-w-[100px] min-w-0">
                            <p className={`text-[10px] font-black truncate ${nominee.isPlayer ? 'text-[#f3d999]' : 'text-white'}`}>{nominee.title}</p>
                            <p className="text-[8px] font-bold uppercase text-white/45 truncate">{nominee.artist}</p>
                          </div>
                        </div>
                      ))}
                   </div>

                   <button 
                     onClick={() => setStage('reveal')}
                     className="w-full py-3.5 bg-white text-black rounded-full font-black text-xs uppercase tracking-[0.2em] hover:scale-[1.02] active:scale-95 transition-all shadow-2xl cursor-pointer"
                   >
                     The Envelope, Please
                   </button>
                </div>
             </div>
           )}

           {stage === 'reveal' && (
             <div className="flex flex-col items-center justify-center animate-in zoom-in-95 duration-1000 w-full my-auto py-4">
                <div className="envelope-wrapper scale-[0.82] origin-center">
                   <div className={`envelope ${isEnvelopeOpen ? 'open' : ''} cursor-pointer`} onClick={handleOpenEnvelope}>
                      <div className="envelope-flap" />
                      <div className="envelope-card">
                         <img src="https://pbs.twimg.com/media/HAGbMMSaUAASA9k?format=jpg&name=medium" className="w-10 mb-3 opacity-10" />
                         <p className="text-[9px] font-bold uppercase tracking-[0.25em] mb-3 text-zinc-500">And the GRAMMY goes to...</p>
                         <div className="min-h-[85px] flex flex-col items-center justify-center">
                            {isEnvelopeOpen ? (
                               <div className="animate-in fade-in duration-1000 delay-500 text-center px-2">
                                  <h3 className="text-2xl font-serif italic font-black leading-none mb-1.5">
                                    {isActuallyWinner
                                      ? artist.name
                                      : (categoryReelBundles[currentCategoryIndex]?.nominees || []).find(n => !n.isPlayer)?.artist || "AI Artist"}
                                  </h3>
                                  <p className="text-xs font-serif opacity-60">
                                    {isActuallyWinner
                                      ? activeNom.workTitle
                                      : (categoryReelBundles[currentCategoryIndex]?.nominees || []).find(n => !n.isPlayer)?.title || "Global Smash"}
                                  </p>
                               </div>
                            ) : (
                              <p className="text-xs font-bold text-zinc-300 italic">Tap to reveal winner</p>
                            )}
                         </div>
                      </div>
                   </div>
                </div>

                {isEnvelopeOpen && (
                  <div className="mt-4 text-center animate-in fade-in duration-1000 delay-[1.5s] pb-6 space-y-4 w-full">
                     <h2 className={`text-4xl font-black italic tracking-tighter uppercase ${isActuallyWinner ? 'text-[#c5a059]' : 'text-white/40'}`}>
                        {isActuallyWinner ? 'YOU WON!' : 'BETTER LUCK NEXT YEAR'}
                     </h2>
                     <div className="flex flex-col items-stretch gap-2.5 w-full">
                       {isActuallyWinner && (
                         <button
                           type="button"
                           onClick={() => setWinnerVideoModalOpen(true)}
                           className="w-full py-3.5 bg-gradient-to-r from-amber-500 to-yellow-300 text-black rounded-full font-black text-[11px] uppercase tracking-[0.15em] hover:scale-[1.02] active:scale-95 transition-all shadow-2xl flex items-center justify-center gap-2 cursor-pointer"
                         >
                           <Sparkles size={14} />
                           <span>Watch / Download Winner Video</span>
                         </button>
                       )}
                       <button 
                         onClick={nextCategory}
                         className="w-full py-3.5 bg-[#c5a059] text-black rounded-full font-black text-xs uppercase tracking-[0.25em] hover:scale-[1.02] active:scale-95 transition-all shadow-2xl cursor-pointer"
                       >
                         {currentCategoryIndex < currentYearNoms.length - 1 ? 'Next Category' : 'End Ceremony'}
                       </button>
                     </div>
                  </div>
                )}

                {winnerVideoModalOpen && isActuallyWinner && (
                  <div className="fixed inset-0 z-[1200] bg-black/95 backdrop-blur-xl flex justify-center overflow-hidden animate-in fade-in duration-300">
                    <div className="h-full w-full max-w-[430px] mx-auto flex flex-col items-center justify-start overflow-y-auto p-4 custom-scroll border-x border-white/10">
                      <div className="w-full flex items-center justify-between mb-3 gap-2">
                        <div className="min-w-0">
                          <p className="text-[9px] font-black uppercase tracking-[0.25em] text-[#c5a059] truncate">
                            Winner Cut · {editionLabel} GRAMMYs
                          </p>
                          <h3 className="text-base font-black italic uppercase tracking-tight truncate">
                            {activeNom.category}
                          </h3>
                        </div>
                        <button
                          type="button"
                          onClick={() => setWinnerVideoModalOpen(false)}
                          className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer shrink-0"
                          aria-label="Close Winner Video Modal"
                        >
                          <X size={16} />
                        </button>
                      </div>
                      <GrammyNomineeVideoPlayer
                        artist={artist}
                        editionLabel={editionLabel}
                        categories={categoryReelBundles}
                        activeCategoryIndex={currentCategoryIndex}
                        initialWinnerRevealMode={true}
                        onSelectCategoryIndex={(idx) => setCurrentCategoryIndex(idx)}
                        onPostVideoTweet={handlePostVideoTweet}
                      />
                    </div>
                  </div>
                )}
             </div>
           )}
        </main>

        {/* Social Ticker */}
        <footer className="h-12 bg-black/80 backdrop-blur-3xl border-t border-[#c5a059]/20 flex items-center overflow-hidden shrink-0 z-50">
           <div className="px-3 bg-[#c5a059] h-full flex items-center shrink-0 z-10 shadow-[10px_0_25px_rgba(0,0,0,0.5)]">
              <span className="text-black font-black uppercase tracking-[0.2em] text-[9px]">Live Feed</span>
           </div>
           <div className="flex-1 flex items-center whitespace-nowrap overflow-hidden relative">
              <div className="flex gap-12 ticker-animate">
                 {tickerMessages.map((m, i) => (
                   <div key={i} className="flex items-center gap-3">
                      <span className="text-white/80 font-medium italic text-xs">"{m}"</span>
                      <div className="w-1 h-1 rounded-full bg-[#c5a059]" />
                   </div>
                 ))}
                 {tickerMessages.map((m, i) => (
                   <div key={`dup-${i}`} className="flex items-center gap-3">
                      <span className="text-white/80 font-medium italic text-xs">"{m}"</span>
                      <div className="w-1 h-1 rounded-full bg-[#c5a059]" />
                   </div>
                 ))}
              </div>
           </div>
        </footer>
      </div>
    </div>
  );
};

export default GrammyCeremony;
