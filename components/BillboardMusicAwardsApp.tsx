import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArtistProfile, BbmaNomination, BbmaSubmission, ReleaseType, Genre, Song, Tweet } from '../types';
import { Icons, BBMA_CATEGORIES, MONTHS, BBMA_LOGO, POP_BASE_AVATAR } from '../constants';
import BillboardCeremony from './BillboardCeremony';
import { AwardScheduleBanner } from './AwardScheduleBanner';
import { generateAwardNominationsTweets, generateAwardWinsTweets, AWARD_SHOW_CONFIGS } from '../src/utils/awardTweets';

interface BillboardMusicAwardsAppProps {
  artist: ArtistProfile;
  onUpdateArtist: (updated: ArtistProfile) => void;
  onBack: () => void;
}

const BillboardMusicAwardsApp: React.FC<BillboardMusicAwardsAppProps> = ({ artist, onUpdateArtist, onBack }) => {
  const [view, setView] = useState<'TrophyRoom' | 'Ceremony' | 'Categories' | 'Submissions' | 'CeremonySimulation'>('TrophyRoom');
  const [expandedYear, setExpandedYear] = useState<number | null>(null);
  const [selectedSubmissionWork, setSelectedSubmissionWork] = useState<{ id: string; title: string; cover: string | null; type: 'Song' | 'Album' | 'Video'; genre: string } | null>(null);

  const winsCount = useMemo(() => artist.bbmaHistory?.filter(h => h.isWinner).length || 0, [artist.bbmaHistory]);
  const nominationsCount = useMemo(() => artist.bbmaHistory?.length || 0, [artist.bbmaHistory]);

  const historyByYear = useMemo(() => {
    const years: Record<number, BbmaNomination[]> = {};
    (artist.bbmaHistory || []).forEach(nom => {
      if (!years[nom.year]) years[nom.year] = [];
      years[nom.year].push(nom);
    });
    return Object.entries(years).sort((a, b) => parseInt(b[0]) - parseInt(a[0]));
  }, [artist.bbmaHistory]);

  // BBMAs schedule: Submissions in March (2), Noms in April (3), Ceremony in May (4)
  const isSubmissionPeriod = artist.currentMonth === 2;
  const isNominationsPeriod = artist.currentMonth === 3;
  const isCeremonyPeriod = artist.currentMonth === 4 && artist.currentDay === 15;
  const ceremonyFinished = artist.bbmaCeremonyCompletedYear === artist.currentYear;

  const activeBbmaYear = artist.currentYear;

  const checkEligibility = (song: Song) => {
    if (!song.releaseDate || song.status !== 'Released') return false;
    const rel = song.releaseDate;
    const startVal = (artist.currentYear - 1) * 10000 + 3 * 100 + 1; // April 1st previous year
    const endVal = artist.currentYear * 10000 + 2 * 100 + 31;       // March 31st current year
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
      
      const mv = artist.youtubeVideos.find(v => v.songId === s.id && v.type === 'Official Music Video');
      if (mv) {
        videos.push({ id: mv.id, title: mv.title, cover: mv.thumbnail || s.coverArt, songId: s.id, genre: s.genre });
      }
    });

    return { albums: Object.values(albums), tracks, videos };
  }, [artist.songs, artist.youtubeVideos, artist.currentYear]);

  const handleAddSubmission = (categoryId: string) => {
    if (!selectedSubmissionWork) return;
    
    const existing = artist.bbmaSubmissions || [];
    const isAlreadySubmitted = existing.some(s => s.workId === selectedSubmissionWork.id && s.categoryId === categoryId && s.year === activeBbmaYear);
    
    if (isAlreadySubmitted) {
        onUpdateArtist({
            ...artist,
            bbmaSubmissions: existing.filter(s => !(s.workId === selectedSubmissionWork.id && s.categoryId === categoryId && s.year === activeBbmaYear))
        });
        return;
    }

    const cat = BBMA_CATEGORIES.find(c => c.id === categoryId);
    if (!cat) return;

    if (cat.genre !== 'General' && cat.genre !== selectedSubmissionWork.genre) {
      alert(`This work does not match the required genre (${cat.genre}) for this category.`);
      return;
    }

    if (existing.some(s => s.categoryId === categoryId && s.year === activeBbmaYear)) {
      alert("You can only submit 1 work per category each year.");
      return;
    }

    const newSub: BbmaSubmission = {
      workId: selectedSubmissionWork.id,
      categoryId: categoryId,
      year: activeBbmaYear
    };

    onUpdateArtist({
      ...artist,
      bbmaSubmissions: [...existing, newSub]
    });
  };

  const handleRevealNominations = () => {
    if (!isNominationsPeriod) return;
    
    if (artist.bbmaNominationsRevealedYear === activeBbmaYear) {
      alert("Billboard has already revealed the nominations for this year.");
      return;
    }

    const submissions = (artist.bbmaSubmissions || []).filter(s => s.year === activeBbmaYear);
    if (submissions.length === 0) {
      alert("No works were submitted for consideration this cycle.");
      return;
    }

    const newNoms: BbmaNomination[] = [];
    
    submissions.forEach(sub => {
      const cat = BBMA_CATEGORIES.find(c => c.id === sub.categoryId);
      if (!cat) return;

      let workStreams = 0;
      let workCover: string | null = null;
      let workTitle = sub.workId;

      if (cat.type === 'Album') {
        const songs = (artist.songs || []).filter(s => s.projectTitle === sub.workId);
        workStreams = songs.reduce((acc, s) => acc + s.streams + (s.appleMusicStreams || 0) + (s.youtubeMusicStreams || 0), 0);
        workCover = songs[0]?.coverArt;
      } else if (cat.id === 'top_music_video') {
        const video = (artist.youtubeVideos || []).find(v => v.id === sub.workId);
        if (video) {
            // Recalculate views roughly like YouTubeApp does
            const song = artist.songs.find(s => s.id === video.songId);
            const ratios = { 'Official Music Video': 0.55, 'Official Lyric Video': 0.22, 'Official Audio': 0.15, 'Official Visualizer': 0.18 };
            let videoMultiplier = ratios[video.type as keyof typeof ratios] || 0.1;
            if (video.directorType === 'A-List') videoMultiplier *= 3.0;
            else if (video.directorType === 'Indie') videoMultiplier *= 1.3;
            const totalPotentialViews = Math.floor((song?.streams || 0) * videoMultiplier);
            const curTotal = (artist.currentYear * 365) + (artist.currentMonth * 30) + artist.currentDay;
            const upTotal = (video.uploadDate.year * 365) + (video.uploadDate.month * 30) + video.uploadDate.day;
            const daysSinceUpload = Math.max(1, curTotal - upTotal);
            let growthFactor = video.directorType === 'Indie' ? Math.min(1.2, (Math.log10(daysSinceUpload + 1) / Math.log10(180))) : Math.min(1, (Math.log10(daysSinceUpload + 1) / Math.log10(31)));
            workStreams = Math.floor(totalPotentialViews * growthFactor);
            workCover = video.thumbnail || song?.coverArt || null;
            workTitle = video.title;
        }
      } else {
        const song = artist.songs.find(s => s.id === sub.workId);
        workStreams = (song?.streams || 0) + (song?.appleMusicStreams || 0) + (song?.youtubeMusicStreams || 0);
        workCover = song?.originalCoverArt || song?.coverArt || null;
        workTitle = song?.title || sub.workId;
      }

      // BBMAs are very performance based, so higher stream requirement and higher chance if met
      if (workStreams >= cat.minStreams && Math.random() < 0.4) {
        newNoms.push({
          id: Math.random().toString(36).substring(2, 11) + Date.now().toString(36),
          year: activeBbmaYear,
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
        config: AWARD_SHOW_CONFIGS.BBMAs,
        year: activeBbmaYear,
        newNoms,
        priorHistory: artist.bbmaHistory || []
      });

      onUpdateArtist({
        ...artist,
        bbmaHistory: [...(artist.bbmaHistory || []), ...newNoms],
        tweets: [...awardTweets, ...(artist.tweets || [])],
        bbmaNominationsRevealedYear: activeBbmaYear
      });
      alert(`CONGRATULATIONS! You received ${newNoms.length} BBMA nominations!`);
    } else {
      onUpdateArtist({
        ...artist,
        bbmaNominationsRevealedYear: activeBbmaYear
      });
      alert("Billboard has revealed the nominations. Unfortunately, none of your submissions made the final cut.");
    }
    setView('TrophyRoom');
  };

  const handleSimulateCeremony = () => {
    if (ceremonyFinished) return;
    setView('CeremonySimulation');
  };

  const handleCeremonyFinish = (winners: BbmaNomination[]) => {
    const updatedHistory = (artist.bbmaHistory || []).map(h => {
      const win = winners.find(w => w.id === h.id);
      if (win) return { ...h, isWinner: true };
      return h;
    });

    const currentYearNoms = (artist.bbmaHistory || []).filter(h => h.year === activeBbmaYear);
    const newTweets: Tweet[] = generateAwardWinsTweets({
      artist,
      config: AWARD_SHOW_CONFIGS.BBMAs,
      year: activeBbmaYear,
      wins: winners,
      totalNomsThisYear: currentYearNoms.length,
      priorHistory: artist.bbmaHistory || []
    });

    onUpdateArtist({
      ...artist,
      bbmaHistory: updatedHistory,
      tweets: [...newTweets, ...(artist.tweets || [])],
      bbmaCeremonyCompletedYear: activeBbmaYear
    });

    setView('TrophyRoom');
  };

  if (view === 'CeremonySimulation') {
    return <BillboardCeremony artist={artist} onFinish={handleCeremonyFinish} onUpdateArtist={onUpdateArtist} />;
  }

  return (
    <div className="h-full w-full bg-black flex justify-center overflow-hidden select-none">
      <div className="h-full w-full max-w-[430px] mx-auto bg-[#000814] text-white flex flex-col overflow-hidden font-sans border-x border-white/10 shadow-2xl relative">
        {/* Background Decorative Elements */}
        <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
          <div className="absolute top-[-10%] right-[-10%] w-[60%] h-[60%] bg-blue-600/5 blur-[100px] rounded-full" />
          <div className="absolute bottom-[-10%] left-[-10%] w-[60%] h-[60%] bg-indigo-600/5 blur-[100px] rounded-full" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-full bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] opacity-[0.03]" />
        </div>
        
        <div className="px-3 py-2.5 border-b border-white/10 bg-[#000814]/95 backdrop-blur-xl flex items-center justify-between gap-2 shrink-0 z-50">
          <div className="flex items-center bg-zinc-900/90 rounded-full p-1 border border-white/10 overflow-x-auto no-scrollbar flex-1 min-w-0">
             {['TrophyRoom', 'Ceremony', 'Categories'].map(t => (
               <button 
                 key={t}
                 onClick={() => setView(t as any)}
                 className={`px-3.5 py-1.5 rounded-full text-[9px] font-black uppercase tracking-wider transition-all relative whitespace-nowrap shrink-0 ${view === t ? 'text-black' : 'text-zinc-500 hover:text-white'}`}
               >
                 {view === t && (
                   <motion.div 
                     layoutId="activeTab"
                     className="absolute inset-0 bg-white shadow-[0_0_15px_rgba(255,255,255,0.3)]"
                     style={{ borderRadius: 9999 }}
                     transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
                   />
                 )}
                 <span className="relative z-10">{t === 'TrophyRoom' ? 'Artist Hub' : t === 'Ceremony' ? 'The Show' : 'Categories'}</span>
               </button>
             ))}
          </div>
          <button onClick={onBack} className="p-2 bg-white/5 hover:bg-white/10 rounded-full transition-all text-white border border-white/10 shrink-0">
            <Icons.Exit />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto custom-scroll relative z-10">
           <AnimatePresence mode="wait">
             {view === 'TrophyRoom' && (
               <motion.div 
                 key="trophy"
                 initial={{ opacity: 0, y: 20 }}
                 animate={{ opacity: 1, y: 0 }}
                 exit={{ opacity: 0, y: -20 }}
                 className="flex flex-col"
               >
                  <section className="relative w-full flex flex-col bg-gradient-to-b from-[#000814] to-[#001226] border-b border-white/5">
                     <div className="relative w-full aspect-[4/3] overflow-hidden">
                        {artist.profilePic ? (
                          <motion.img 
                            initial={{ scale: 1.1, filter: 'grayscale(100%)' }}
                            animate={{ scale: 1, filter: 'grayscale(0%)' }}
                            transition={{ duration: 1.5 }}
                            src={artist.profilePic} 
                            className="w-full h-full object-cover opacity-50" 
                            alt="Artist Profile" 
                          />
                        ) : (
                          <div className="w-full h-full bg-[#001226] flex items-center justify-center">
                             <Icons.User size={80} className="text-blue-900/30" />
                          </div>
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-[#000814] via-[#000814]/40 to-transparent" />
                        
                        <div className="absolute bottom-4 left-4 right-4 space-y-2.5">
                           <motion.div
                             initial={{ opacity: 0, y: 10 }}
                             animate={{ opacity: 1, y: 0 }}
                             transition={{ delay: 0.3 }}
                             className="flex items-center gap-2"
                           >
                              <span className="px-2 py-0.5 bg-blue-600 text-white text-[8px] font-black uppercase tracking-[0.25em] rounded-sm">Official</span>
                              <span className="text-[9px] font-black text-blue-400 uppercase tracking-[0.15em]">Billboard Chart Artist</span>
                           </motion.div>
                           <motion.h2 
                             initial={{ opacity: 0, x: -20 }}
                             animate={{ opacity: 1, x: 0 }}
                             transition={{ delay: 0.4, type: "spring" }}
                             className="text-4xl font-black tracking-tighter uppercase text-white drop-shadow-[0_6px_20px_rgba(0,0,0,0.6)] leading-none truncate"
                           >
                             {artist.name}
                           </motion.h2>
                           <div className="flex items-center gap-4">
                              <div className="flex flex-col">
                                 <span className="text-[8px] font-black text-zinc-400 uppercase tracking-widest">Career Peak</span>
                                 <span className="text-xs font-black text-white tracking-tight">#1 Billboard 200</span>
                              </div>
                              <div className="w-px h-6 bg-white/10" />
                              <div className="flex flex-col">
                                 <span className="text-[8px] font-black text-zinc-400 uppercase tracking-widest">Active Cycle</span>
                                 <span className="text-xs font-black text-blue-500 tracking-tight">{activeBbmaYear}</span>
                              </div>
                           </div>
                        </div>
                     </div>
                     
                     <div className="w-full p-5 flex flex-col justify-center bg-black/40 backdrop-blur-md relative overflow-hidden">
                        <div className="grid grid-cols-2 gap-6 relative z-10">
                           <div className="space-y-1">
                              <p className="text-[9px] font-black uppercase tracking-[0.3em] text-blue-500/80">Wins</p>
                              <div className="flex items-baseline gap-1.5">
                                 <motion.span 
                                   initial={{ scale: 0.5, opacity: 0 }}
                                   animate={{ scale: 1, opacity: 1 }}
                                   className="text-5xl font-black text-white tracking-tighter"
                                 >
                                   {winsCount}
                                 </motion.span>
                                 <Icons.Award className="text-blue-600 mb-2" size={18} />
                              </div>
                           </div>
                           <div className="space-y-1">
                              <p className="text-[9px] font-black uppercase tracking-[0.3em] text-zinc-500">Finalist</p>
                              <motion.span 
                                initial={{ scale: 0.5, opacity: 0 }}
                                animate={{ scale: 1, opacity: 1 }}
                                transition={{ delay: 0.1 }}
                                className="text-5xl font-black text-zinc-700 tracking-tighter block"
                              >
                                {nominationsCount}
                              </motion.span>
                           </div>
                        </div>
                        
                        <div className="mt-5 pt-4 border-t border-white/5 space-y-2.5">
                           <div className="flex items-center justify-between">
                              <span className="text-[9px] font-black text-zinc-500 uppercase tracking-widest">Chart Dominance</span>
                              <span className="text-[9px] font-black text-blue-400 uppercase tracking-widest">Top 1%</span>
                           </div>
                           <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden">
                              <motion.div 
                                initial={{ width: 0 }}
                                animate={{ width: `${Math.min(100, (winsCount * 20) + (nominationsCount * 5))}%` }}
                                className="h-full bg-gradient-to-r from-blue-600 to-indigo-600"
                              />
                           </div>
                        </div>
                     </div>
                  </section>

                  <section className="px-4 pt-4 pb-0 w-full">
                     <AwardScheduleBanner 
                       title="Billboard Music Awards Season"
                       themeColor="blue"
                       currentMonth={artist.currentMonth}
                       currentDay={artist.currentDay}
                       dark={true}
                       steps={[
                         { label: 'Submissions', date: 'March (March 1 – 31)', active: isSubmissionPeriod, desc: 'Submit tracks & albums eligible based on chart tracking period (April 1 to March 31).' },
                         { label: 'Nominations', date: 'April (April 1 – 30)', active: isNominationsPeriod, desc: 'Billboard reveals the official finalists driven by Billboard chart performance & streams.' },
                         { label: 'Ceremony', date: 'May 15th', active: isCeremonyPeriod && !ceremonyFinished, desc: 'The biggest night in chart success. Live telecast and award trophy reveals.' }
                       ]}
                     />
                  </section>

                  <section className="p-4 py-6 w-full space-y-5">
                     <div className="flex items-center justify-between border-b border-white/5 pb-3">
                        <h3 className="text-lg font-black uppercase tracking-tighter text-white">Awards <span className="text-blue-500">Archive</span></h3>
                        <div className="flex items-center gap-3">
                          <div className="flex items-center gap-1.5">
                            <div className="w-2 h-2 rounded-full bg-blue-500" />
                            <span className="text-[8px] font-black text-zinc-500 uppercase tracking-widest">Wins</span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <div className="w-2 h-2 rounded-full bg-blue-900" />
                            <span className="text-[8px] font-black text-zinc-500 uppercase tracking-widest">Noms</span>
                          </div>
                        </div>
                     </div>

                     <div className="space-y-4">
                        {historyByYear.length > 0 ? historyByYear.map(([year, nominations], idx) => {
                          const wins = nominations.filter(n => n.isWinner);
                          const noms = nominations.filter(n => !n.isWinner);

                          return (
                            <motion.div 
                              key={year} 
                              initial={{ opacity: 0, y: 20 }}
                              whileInView={{ opacity: 1, y: 0 }}
                              viewport={{ once: true }}
                              transition={{ delay: idx * 0.1 }}
                              className="space-y-3"
                            >
                               <button 
                                 onClick={() => setExpandedYear(expandedYear === parseInt(year) ? null : parseInt(year))}
                                 className="w-full flex items-center justify-between group text-left"
                               >
                                  <div className="flex items-center gap-3">
                                     <h4 className="text-2xl font-black tracking-tighter text-white group-hover:text-blue-400 transition-all duration-300">{year}</h4>
                                     <div className="flex items-center gap-2">
                                        {wins.length > 0 && (
                                          <div className="px-2.5 py-1 bg-blue-600 text-white text-[9px] font-black uppercase tracking-wider rounded-full shadow">
                                            {wins.length} {wins.length === 1 ? 'Win' : 'Wins'}
                                          </div>
                                        )}
                                        <div className="px-2.5 py-1 bg-white/5 text-blue-400 text-[9px] font-black uppercase tracking-wider rounded-full border border-white/10">
                                          {nominations.length} {nominations.length === 1 ? 'Nom' : 'Noms'}
                                        </div>
                                     </div>
                                  </div>
                                  <div className={`w-8 h-8 rounded-full bg-white/5 flex items-center justify-center transition-all duration-300 group-hover:bg-white/10 ${expandedYear === parseInt(year) ? 'rotate-45' : ''}`}>
                                    <Icons.Plus size={14} className="text-blue-500" />
                                  </div>
                               </button>

                               <AnimatePresence>
                                 {expandedYear === parseInt(year) && (
                                   <motion.div 
                                     initial={{ height: 0, opacity: 0 }}
                                     animate={{ height: 'auto', opacity: 1 }}
                                     exit={{ height: 0, opacity: 0 }}
                                     className="overflow-hidden"
                                   >
                                     <div className="grid grid-cols-1 gap-3 pt-2">
                                        {wins.map(win => (
                                          <div key={win.id} className="p-4 rounded-2xl bg-gradient-to-br from-blue-600/20 to-indigo-600/20 border border-blue-500/30 flex items-center gap-3.5 relative overflow-hidden group">
                                             <div className="w-12 h-12 bg-blue-500 rounded-xl flex items-center justify-center shrink-0 shadow-lg">
                                                {win.coverArt ? <img src={win.coverArt} className="w-full h-full object-cover rounded-xl" /> : <Icons.User size={18} className="text-white" />}
                                             </div>
                                             <div className="space-y-0.5 min-w-0 flex-1">
                                                <p className="text-[9px] font-black text-blue-400 uppercase tracking-wider leading-tight truncate">{win.category}</p>
                                                <p className="text-sm font-black text-white leading-tight tracking-tight truncate">{win.workTitle}</p>
                                             </div>
                                             <span className="text-[9px] font-black text-blue-300 uppercase tracking-widest shrink-0">Winner</span>
                                          </div>
                                        ))}
                                        {noms.map(nom => (
                                          <div key={nom.id} className="p-4 rounded-2xl bg-white/[0.02] border border-white/5 flex items-center gap-3.5 group hover:bg-white/[0.04] transition-all">
                                             <div className="w-12 h-12 bg-white/5 rounded-xl flex items-center justify-center shrink-0 border border-white/10">
                                                {nom.coverArt ? <img src={nom.coverArt} className="w-full h-full object-cover rounded-xl" /> : <Icons.User size={18} className="text-blue-900/50" />}
                                             </div>
                                             <div className="space-y-0.5 min-w-0 flex-1">
                                                <p className="text-[9px] font-black text-blue-500/60 uppercase tracking-wider leading-tight truncate">{nom.category}</p>
                                                <p className="text-sm font-black text-blue-100/80 leading-tight tracking-tight truncate">{nom.workTitle}</p>
                                             </div>
                                             <span className="text-[9px] font-black text-zinc-500 uppercase tracking-widest shrink-0">Finalist</span>
                                          </div>
                                        ))}
                                     </div>
                                   </motion.div>
                                 )}
                               </AnimatePresence>
                            </motion.div>
                          );
                        }) : (
                          <div className="text-center py-12 px-4 space-y-3 bg-white/[0.01] rounded-2xl border border-dashed border-white/5">
                             <div className="w-14 h-14 bg-white/5 rounded-full flex items-center justify-center mx-auto">
                                <Icons.User size={24} className="text-blue-900/40" />
                             </div>
                             <div className="space-y-1">
                                <p className="text-sm font-black text-white uppercase tracking-widest">No BBMA History</p>
                                <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider">Your journey to the Billboard charts begins now.</p>
                             </div>
                          </div>
                        )}
                     </div>
                  </section>
               </motion.div>
             )}

             {view === 'Ceremony' && (
               <motion.div 
                 key="ceremony"
                 initial={{ opacity: 0, scale: 0.95 }}
                 animate={{ opacity: 1, scale: 1 }}
                 exit={{ opacity: 0, scale: 0.95 }}
                 className="p-4 py-6 w-full"
               >
                  <div className="flex flex-col items-center text-center space-y-6 py-4">
                     <motion.div 
                       initial={{ y: 20, opacity: 0 }}
                       animate={{ y: 0, opacity: 1 }}
                       className="relative"
                     >
                       <div className="absolute inset-0 bg-blue-500/20 blur-[40px] rounded-full" />
                       <img src={BBMA_LOGO} alt="BBMAs" className="w-56 rounded-2xl shadow-2xl relative z-10 border border-white/10" />
                     </motion.div>
                     
                     <div className="space-y-2">
                        <motion.h2 
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          transition={{ delay: 0.2 }}
                          className="text-4xl font-black tracking-tighter uppercase italic text-white leading-none"
                        >
                          The {activeBbmaYear} <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-indigo-400">BBMAs</span>
                        </motion.h2>
                        <motion.p 
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          transition={{ delay: 0.3 }}
                          className="text-zinc-400 text-xs font-medium leading-relaxed"
                        >
                          {isSubmissionPeriod ? "The submission window is open. Submit your best performing works from the eligibility period." :
                           isNominationsPeriod ? "Billboard reveals the finalists based on chart performance." :
                           isCeremonyPeriod ? "The biggest night in chart success is here. Find out who dominated the year." :
                           "The BBMA cycle is currently closed. Check back during the submission period."}
                        </motion.p>
                     </div>

                     <div className="grid grid-cols-1 gap-2.5 w-full">
                        {[
                          { label: 'Submissions', date: 'March', active: isSubmissionPeriod },
                          { label: 'Nominations', date: 'April', active: isNominationsPeriod },
                          { label: 'Ceremony', date: 'May 15', active: isCeremonyPeriod }
                        ].map((step) => (
                          <div key={step.label} className={`p-4 rounded-2xl border transition-all duration-700 relative overflow-hidden flex items-center justify-between ${step.active ? 'bg-blue-600/10 border-blue-500/40 shadow-lg' : 'bg-white/[0.02] border-white/5 opacity-40'}`}>
                             {step.active && <div className="absolute top-0 left-0 w-1 h-full bg-blue-500" />}
                             <h4 className="text-xs font-black uppercase tracking-widest text-white">{step.label}</h4>
                             <p className="text-[10px] font-black uppercase tracking-wider text-blue-400">{step.date}</p>
                          </div>
                        ))}
                     </div>

                     <div className="flex flex-col w-full gap-3 pt-2">
                        <button 
                          onClick={() => setView('Submissions')}
                          disabled={!isSubmissionPeriod}
                          className={`group p-4 rounded-2xl font-black text-xs uppercase tracking-[0.2em] transition-all flex items-center justify-between relative overflow-hidden ${isSubmissionPeriod ? 'bg-white text-black shadow-xl' : 'bg-white/5 text-zinc-600 cursor-not-allowed border border-white/5'}`}
                        >
                          <span className="relative z-10">1. Open Submissions</span>
                          {isSubmissionPeriod && (
                            <Icons.ArrowRight size={16} />
                          )}
                        </button>

                        <button 
                          onClick={handleRevealNominations}
                          disabled={!isNominationsPeriod || artist.bbmaNominationsRevealedYear === activeBbmaYear}
                          className={`group p-4 rounded-2xl font-black text-xs uppercase tracking-[0.2em] transition-all flex items-center justify-between relative overflow-hidden ${isNominationsPeriod && artist.bbmaNominationsRevealedYear !== activeBbmaYear ? 'bg-white text-black shadow-xl' : 'bg-white/5 text-zinc-600 cursor-not-allowed border border-white/5'}`}
                        >
                          <span className="relative z-10">2. Reveal Finalists</span>
                          {isNominationsPeriod && artist.bbmaNominationsRevealedYear !== activeBbmaYear && (
                            <div className="w-2.5 h-2.5 bg-blue-500 rounded-full" />
                          )}
                        </button>

                        <button 
                          onClick={handleSimulateCeremony}
                          disabled={!isCeremonyPeriod || ceremonyFinished}
                          className={`group p-4 rounded-2xl font-black text-xs uppercase tracking-[0.2em] transition-all flex items-center justify-between relative overflow-hidden ${isCeremonyPeriod && !ceremonyFinished ? 'bg-blue-600 text-white shadow-xl' : 'bg-white/5 text-zinc-600 cursor-not-allowed border border-white/5'}`}
                        >
                          <span className="relative z-10">3. Enter Ceremony</span>
                          {isCeremonyPeriod && !ceremonyFinished && (
                            <Icons.Sparkles size={16} />
                          )}
                        </button>
                     </div>
                  </div>
               </motion.div>
             )}

             {view === 'Submissions' && (
               <motion.div 
                 key="submissions"
                 initial={{ opacity: 0, x: 20 }}
                 animate={{ opacity: 1, x: 0 }}
                 exit={{ opacity: 0, x: -20 }}
                 className="p-4 py-5 w-full space-y-5"
               >
                  <div className="flex items-start justify-between gap-2 border-b border-white/5 pb-4">
                     <div className="space-y-1 min-w-0">
                        <h3 className="text-2xl font-black uppercase tracking-tighter text-white italic">Billboard <span className="text-blue-500">Submissions</span></h3>
                        <p className="text-[10px] font-black text-zinc-400 uppercase tracking-wider">April 1, {artist.currentYear - 1} — March 31, {artist.currentYear}</p>
                     </div>
                     <button onClick={() => { setView('Ceremony'); setSelectedSubmissionWork(null); }} className="px-3.5 py-1.5 rounded-full bg-white/5 border border-white/10 text-[10px] font-black uppercase tracking-wider hover:bg-white/10 transition-all shrink-0">Cancel</button>
                  </div>

                  <div className="grid grid-cols-1 gap-6">
                     {selectedSubmissionWork ? (
                       <div className="space-y-5 animate-in zoom-in-95 duration-500">
                          <div className="flex items-center gap-4 bg-white/[0.02] p-4 rounded-2xl border border-white/5">
                             <motion.div 
                               initial={{ scale: 0.8, opacity: 0 }}
                               animate={{ scale: 1, opacity: 1 }}
                               className="w-16 h-16 bg-white/5 rounded-xl overflow-hidden shadow-lg border border-white/10 shrink-0"
                             >
                                <img src={selectedSubmissionWork.cover || ''} className="w-full h-full object-cover" />
                             </motion.div>
                             <div className="space-y-1 min-w-0">
                                <span className="px-2 py-0.5 bg-blue-500/20 text-blue-400 text-[8px] font-black uppercase tracking-widest rounded-full border border-blue-500/30">{selectedSubmissionWork.type}</span>
                                <h4 className="text-lg font-black tracking-tight uppercase text-white leading-tight truncate">{selectedSubmissionWork.title}</h4>
                                <button onClick={() => setSelectedSubmissionWork(null)} className="flex items-center gap-1 text-[10px] font-black text-blue-500 hover:text-blue-300 uppercase tracking-wider transition-colors">
                                  <Icons.ArrowLeft size={11} /> Change Selection
                                </button>
                             </div>
                          </div>

                          <div className="space-y-3">
                             <h5 className="text-[10px] font-black uppercase tracking-[0.3em] text-blue-500/60">Available Categories</h5>
                             <div className="grid grid-cols-1 gap-2.5">
                                {BBMA_CATEGORIES.filter(c => selectedSubmissionWork.type === 'Video' ? c.id === 'top_music_video' : c.type === selectedSubmissionWork.type).map(cat => {
                                   const existing = artist.bbmaSubmissions || [];
                                   const isSubbed = existing.some(s => s.workId === selectedSubmissionWork.id && s.categoryId === cat.id && s.year === activeBbmaYear);
                                   return (
                                     <button 
                                       key={cat.id}
                                       onClick={() => handleAddSubmission(cat.id)}
                                       className={`p-3.5 rounded-2xl border transition-all text-left flex items-center justify-between gap-3 group relative overflow-hidden ${isSubbed ? 'bg-blue-600 border-blue-400 text-white shadow-lg' : 'bg-white/[0.02] border-white/5 hover:border-blue-500/50 hover:bg-white/[0.04]'}`}
                                     >
                                        <div className="space-y-0.5 min-w-0">
                                           <p className={`text-sm font-black uppercase tracking-tight leading-tight truncate ${isSubbed ? 'text-white' : 'text-blue-100/80 group-hover:text-white'}`}>{cat.name}</p>
                                           <p className={`text-[9px] font-black uppercase tracking-wider ${isSubbed ? 'text-blue-200' : 'text-blue-500/50'}`}>{cat.genre} Field</p>
                                        </div>
                                        {isSubbed && <Icons.Check size={18} className="text-white shrink-0" />}
                                     </button>
                                   );
                                })}
                             </div>
                          </div>
                       </div>
                     ) : (
                       <div className="space-y-6">
                          <div className="space-y-3">
                             <h4 className="text-[10px] font-black uppercase tracking-[0.3em] text-blue-500/60">Albums & EPs</h4>
                             {eligibleForSubmission.albums.length > 0 ? (
                               <div className="grid grid-cols-1 gap-2.5">
                                  {eligibleForSubmission.albums.map(album => (
                                    <button 
                                      key={album.title}
                                      onClick={() => setSelectedSubmissionWork({ id: album.title, title: album.title, cover: album.cover, type: 'Album', genre: album.genre })}
                                      className="p-3.5 rounded-2xl bg-white/[0.02] border border-white/5 hover:border-blue-500/50 hover:bg-white/[0.04] transition-all flex items-center gap-3.5 group"
                                    >
                                       <div className="w-14 h-14 bg-white/5 rounded-xl overflow-hidden shrink-0 shadow border border-white/10">
                                          {album.cover && <img src={album.cover} className="w-full h-full object-cover" />}
                                       </div>
                                       <div className="text-left space-y-0.5 min-w-0 flex-1">
                                          <p className="text-sm font-black uppercase tracking-tight text-white group-hover:text-blue-400 transition-colors truncate">{album.title}</p>
                                          <p className="text-[10px] font-black uppercase tracking-wider text-zinc-500">{album.songs.length} Tracks • {album.genre}</p>
                                       </div>
                                    </button>
                                  ))}
                               </div>
                             ) : (
                               <div className="p-5 rounded-2xl border border-dashed border-white/5 text-center">
                                 <p className="text-xs font-black text-zinc-600 uppercase tracking-widest">No eligible albums found for this cycle.</p>
                               </div>
                             )}
                          </div>

                          <div className="space-y-3">
                             <h4 className="text-[10px] font-black uppercase tracking-[0.3em] text-blue-500/60">Music Videos</h4>
                             {eligibleForSubmission.videos.length > 0 ? (
                               <div className="grid grid-cols-1 gap-2.5">
                                  {eligibleForSubmission.videos.map(video => (
                                    <button 
                                      key={video.id}
                                      onClick={() => setSelectedSubmissionWork({ id: video.id, title: video.title, cover: video.cover, type: 'Video', genre: video.genre })}
                                      className="p-3.5 rounded-2xl bg-white/[0.02] border border-white/5 hover:border-blue-500/50 hover:bg-white/[0.04] transition-all flex items-center gap-3.5 group"
                                    >
                                       <div className="w-14 h-14 bg-white/5 rounded-xl overflow-hidden shrink-0 shadow border border-white/10">
                                          {video.cover && <img src={video.cover} className="w-full h-full object-cover" />}
                                       </div>
                                       <div className="text-left space-y-0.5 min-w-0 flex-1">
                                          <p className="text-sm font-black uppercase tracking-tight text-white group-hover:text-blue-400 transition-colors truncate">{video.title}</p>
                                          <p className="text-[10px] font-black uppercase tracking-wider text-zinc-500">{video.genre}</p>
                                       </div>
                                    </button>
                                  ))}
                               </div>
                             ) : (
                               <div className="p-5 rounded-2xl border border-dashed border-white/5 text-center">
                                 <p className="text-xs font-black text-zinc-600 uppercase tracking-widest">No music videos found for this cycle.</p>
                               </div>
                             )}
                          </div>

                          <div className="space-y-3">
                             <h4 className="text-[10px] font-black uppercase tracking-[0.3em] text-blue-500/60">Released Tracks</h4>
                             {eligibleForSubmission.tracks.length > 0 ? (
                               <div className="grid grid-cols-1 gap-2.5">
                                  {eligibleForSubmission.tracks.map(song => (
                                    <button 
                                      key={song.id}
                                      onClick={() => setSelectedSubmissionWork({ id: song.id, title: song.title, cover: song.originalCoverArt || song.coverArt, type: 'Song', genre: song.genre })}
                                      className="p-3.5 rounded-2xl bg-white/[0.02] border border-white/5 hover:border-blue-500/50 hover:bg-white/[0.04] transition-all flex items-center gap-3.5 group"
                                    >
                                       <div className="w-14 h-14 bg-white/5 rounded-xl overflow-hidden shrink-0 shadow border border-white/10">
                                          {(song.originalCoverArt || song.coverArt) && <img src={song.originalCoverArt || song.coverArt || ''} className="w-full h-full object-cover" />}
                                       </div>
                                       <div className="text-left space-y-0.5 min-w-0 flex-1">
                                          <p className="text-sm font-black uppercase tracking-tight text-white group-hover:text-blue-400 transition-colors truncate">{song.title}</p>
                                          <p className="text-[10px] font-black uppercase tracking-wider text-zinc-500">{song.genre}</p>
                                       </div>
                                    </button>
                                  ))}
                               </div>
                             ) : (
                               <div className="p-5 rounded-2xl border border-dashed border-white/5 text-center">
                                 <p className="text-xs font-black text-zinc-600 uppercase tracking-widest">No eligible tracks found for this cycle.</p>
                               </div>
                             )}
                          </div>
                       </div>
                     )}
                  </div>
               </motion.div>
             )}

             {view === 'Categories' && (
               <motion.div 
                 key="categories"
                 initial={{ opacity: 0, scale: 0.98 }}
                 animate={{ opacity: 1, scale: 1 }}
                 exit={{ opacity: 0, scale: 0.98 }}
                 className="p-4 py-5 w-full space-y-4"
               >
                  <div className="flex items-center justify-between border-b border-white/5 pb-3">
                     <h3 className="text-[10px] font-black uppercase tracking-[0.3em] text-blue-500/70">BBMA Categories</h3>
                     <span className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">{BBMA_CATEGORIES.length} Total</span>
                  </div>
                  <div className="grid grid-cols-1 gap-3">
                     {BBMA_CATEGORIES.map((cat, idx) => (
                       <motion.div 
                         key={cat.id} 
                         initial={{ opacity: 0, y: 10 }}
                         animate={{ opacity: 1, y: 0 }}
                         transition={{ delay: idx * 0.02 }}
                         className="p-4 rounded-2xl bg-white/[0.02] border border-white/5 hover:border-blue-500/50 transition-all space-y-2.5 group hover:bg-white/[0.04]"
                       >
                          <div className="space-y-1">
                             <h4 className="text-sm font-black uppercase tracking-tight text-white group-hover:text-blue-400 transition-colors leading-tight">{cat.name}</h4>
                             <div className="flex items-center gap-2">
                                <p className="text-[9px] font-black text-blue-500/70 uppercase tracking-wider">{cat.genre}</p>
                                <div className="w-1 h-1 rounded-full bg-white/10" />
                                <p className="text-[9px] font-black text-zinc-500 uppercase tracking-wider">{cat.type}</p>
                             </div>
                          </div>
                          <div className="pt-2 border-t border-white/5">
                             <p className="text-[9px] font-black text-zinc-500 uppercase tracking-widest">Min. {cat.minStreams.toLocaleString()} Streams</p>
                          </div>
                       </motion.div>
                     ))}
                  </div>
               </motion.div>
             )}
           </AnimatePresence>
        </div>
      </div>
    </div>
  );
};

export default BillboardMusicAwardsApp;
