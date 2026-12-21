import React, { useState, useMemo } from 'react';
import { ArtistProfile, VmaNomination, VmaSubmission, ReleaseType, Genre, Song, Tweet } from '../types';
import { Icons, VMA_CATEGORIES, MONTHS, VMA_LOGO, POP_BASE_AVATAR } from '../constants';
import { AwardScheduleBanner } from './AwardScheduleBanner';
import { generateAwardNominationsTweets, AWARD_SHOW_CONFIGS } from '../src/utils/awardTweets';

interface VMAsAppProps {
  artist: ArtistProfile;
  onUpdateArtist: (updated: ArtistProfile) => void;
  onBack: () => void;
}

const VMAsApp: React.FC<VMAsAppProps> = ({ artist, onUpdateArtist, onBack }) => {
  const [view, setView] = useState<'TrophyRoom' | 'Ceremony' | 'Categories' | 'Submissions'>('TrophyRoom');
  const [expandedYear, setExpandedYear] = useState<number | null>(null);
  const [selectedSubmissionWork, setSelectedSubmissionWork] = useState<{ id: string; title: string; cover: string | null; type: 'Song' | 'Album' | 'Video'; genre: string } | null>(null);

  const winsCount = useMemo(() => artist.vmaHistory?.filter(h => h.isWinner).length || 0, [artist.vmaHistory]);
  const nominationsCount = useMemo(() => artist.vmaHistory?.length || 0, [artist.vmaHistory]);

  const historyByYear = useMemo(() => {
    const years: Record<number, VmaNomination[]> = {};
    (artist.vmaHistory || []).forEach(nom => {
      if (!years[nom.year]) years[nom.year] = [];
      years[nom.year].push(nom);
    });
    return Object.entries(years).sort((a, b) => parseInt(b[0]) - parseInt(a[0]));
  }, [artist.vmaHistory]);

  // VMAs schedule: Submissions in June (5), Noms in August (7), Ceremony in September (8)
  const isSubmissionPeriod = artist.currentMonth === 5;
  const isNominationsPeriod = artist.currentMonth === 7;
  const isCeremonyPeriod = artist.currentMonth === 8 && artist.currentDay === 12;
  const ceremonyFinished = artist.vmaCeremonyCompletedYear === artist.currentYear;

  const activeVmaYear = artist.currentYear;

  const checkEligibility = (song: Song) => {
    if (!song.releaseDate || song.status !== 'Released') return false;
    const rel = song.releaseDate;
    const startVal = (artist.currentYear - 1) * 10000 + 6 * 100 + 1; // July 1st previous year
    const endVal = artist.currentYear * 10000 + 5 * 100 + 30;       // June 30th current year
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

    // Compute ineligible releases (released outside July 1 – June 30 window)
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
    
    const existing = artist.vmaSubmissions || [];
    const isAlreadySubmitted = existing.some(s => s.workId === selectedSubmissionWork.id && s.categoryId === categoryId && s.year === activeVmaYear);
    
    if (isAlreadySubmitted) {
        onUpdateArtist({
            ...artist,
            vmaSubmissions: existing.filter(s => !(s.workId === selectedSubmissionWork.id && s.categoryId === categoryId && s.year === activeVmaYear))
        });
        return;
    }

    const cat = VMA_CATEGORIES.find(c => c.id === categoryId);
    if (!cat) return;

    if (cat.genre !== 'General' && cat.genre !== selectedSubmissionWork.genre) {
      alert(`This work does not match the required genre (${cat.genre}) for this category.`);
      return;
    }

    if (existing.some(s => s.categoryId === categoryId && s.year === activeVmaYear)) {
      alert("You can only submit 1 work per category each year.");
      return;
    }

    if (categoryId === 'bna_vma') {
      if (existing.some(s => s.categoryId === 'bna_vma')) {
        alert("You can only submit for Best New Artist once in your career.");
        return;
      }
      if (artist.currentYear - (artist.startYear || 2024) > 3) {
        alert("You are only eligible for Best New Artist in your first 3 years.");
        return;
      }
    }

    // VMAs heavily require music videos for most song categories, especially Video of the Year and Direction
    if (categoryId === 'voty' || categoryId === 'direction_vma') {
      const video = artist.youtubeVideos?.find(v => v.songId === selectedSubmissionWork.id && v.type === 'Official Music Video');
      if (!video) {
        alert("This category requires an Official Music Video.");
        return;
      }
      if (video.views < 50000000) {
        alert("The music video must have at least 50 million views to be eligible.");
        return;
      }
    }

    const newSub: VmaSubmission = {
      workId: selectedSubmissionWork.id,
      categoryId: categoryId,
      year: activeVmaYear
    };

    onUpdateArtist({
      ...artist,
      vmaSubmissions: [...existing, newSub]
    });
  };

  const handleRevealNominations = () => {
    if (!isNominationsPeriod) return;
    
    if (artist.vmaNominationsRevealedYear === activeVmaYear) {
      alert("MTV has already revealed the nominations for this year.");
      return;
    }

    const submissions = (artist.vmaSubmissions || []).filter(s => s.year === activeVmaYear);
    if (submissions.length === 0) {
      alert("No works were submitted for consideration this cycle.");
      return;
    }

    const newNoms: VmaNomination[] = [];
    
    submissions.forEach(sub => {
      const cat = VMA_CATEGORIES.find(c => c.id === sub.categoryId);
      if (!cat) return;

      let workStreams = 0;
      let workCover: string | null = null;
      let workTitle = sub.workId;
      let song = artist.songs.find(s => s.id === sub.workId);
      let video = artist.youtubeVideos?.find(v => v.id === sub.workId || v.songId === sub.workId);
      
      if (!song && video) {
        song = artist.songs.find(s => s.id === video.songId);
      }
      
      const isAListDirector = video?.directorType === 'A-List';

      if (cat.type === 'Album') {
        const songs = (artist.songs || []).filter(s => s.projectTitle === sub.workId);
        workStreams = songs.reduce((acc, s) => acc + s.streams + (s.appleMusicStreams || 0) + (s.youtubeMusicStreams || 0), 0);
        workCover = songs[0]?.coverArt;
      } else {
        if (cat.id === 'voty' || cat.id === 'direction_vma' || cat.id === 'editing_vma' || cat.id === 'visual_effects_vma' || cat.id === 'choreography_vma') {
          workStreams = video?.views || 0;
        } else {
          workStreams = (song?.streams || 0) + (song?.appleMusicStreams || 0) + (song?.youtubeMusicStreams || 0);
        }
        workCover = video?.thumbnail || song?.originalCoverArt || song?.coverArt || null;
        workTitle = video?.title || song?.title || sub.workId;
      }

      // Stable seed for critical acclaim (Metacritic style)
      const seedVal = (workTitle || sub.workId).split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
      const acclaimScore = Math.floor((4.0 + (seedVal % 56) / 10) * 10.5); // 42 to 99 Metacritic rating

      // Fans voting strength
      const loyaltyFactor = artist.stats.loyalty || 60;
      const fanFactor = Math.min(1.0, (artist.stats.followers / 5000000)) * 0.3 + (loyaltyFactor / 100) * 0.7; // 0 to 1

      // VMA Nomination chance: blend fanFactor, acclaimScore, and stream impact
      const acclaimFactor = Math.max(0, (acclaimScore - 40) / 60); // 0 to 1
      const streamFactor = Math.min(1.0, workStreams / (cat.minStreams * 4)); // 0 to 1
      const baseChance = 0.05 + (fanFactor * 0.15) + (acclaimFactor * 0.15) + (streamFactor * 0.15);
      const directorBoost = isAListDirector ? 0.35 : 0;
      const finalChance = baseChance + directorBoost;

      if (workStreams >= cat.minStreams && Math.random() < finalChance) {
        newNoms.push({
          id: Math.random().toString(36).substring(2, 11) + Date.now().toString(36),
          year: activeVmaYear,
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
        config: AWARD_SHOW_CONFIGS.VMAs,
        year: activeVmaYear,
        newNoms,
        priorHistory: artist.vmaHistory || []
      });

      onUpdateArtist({
        ...artist,
        vmaHistory: [...(artist.vmaHistory || []), ...newNoms],
        tweets: [...awardTweets, ...(artist.tweets || [])],
        vmaNominationsRevealedYear: activeVmaYear
      });
      alert(`CONGRATULATIONS! You received ${newNoms.length} VMA nominations!`);
    } else {
      onUpdateArtist({
        ...artist,
        vmaNominationsRevealedYear: activeVmaYear
      });
      alert("MTV has revealed the nominations. Unfortunately, none of your submissions made the final cut.");
    }
    setView('TrophyRoom');
  };

  const handleSimulateCeremony = () => {
    if (ceremonyFinished) return;
    onBack();
  };

  const currentYearHistory = (artist.vmaHistory || []).filter(h => h.year === artist.currentYear);

  return (
    <div className="h-full w-full bg-black flex justify-center overflow-hidden">
      <div className="h-full w-full max-w-[430px] mx-auto bg-black text-white flex flex-col overflow-hidden font-sans select-none animate-in fade-in duration-700 relative border-x border-white/10 shadow-2xl">
        
        <div className="px-4 py-3 flex items-center justify-between gap-2 bg-zinc-950/90 border-b border-zinc-900 shrink-0 z-50">
          <div className="flex items-center bg-zinc-900 rounded-full p-1 border border-zinc-800 overflow-x-auto no-scrollbar">
             {['TrophyRoom', 'Ceremony', 'Categories'].map(t => (
               <button 
                 key={t}
                 onClick={() => setView(t as any)}
                 className={`px-3.5 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest transition-all whitespace-nowrap ${view === t ? 'bg-white text-black shadow-sm' : 'text-zinc-500 hover:text-white'}`}
               >
                 {t === 'TrophyRoom' ? 'Profile' : t === 'Ceremony' ? 'The Show' : 'Categories'}
               </button>
             ))}
          </div>
          <button onClick={onBack} className="p-2 bg-zinc-900 hover:bg-zinc-800 rounded-full border border-zinc-800 text-zinc-400 hover:text-white transition-all shrink-0">
            <Icons.Exit size={16} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto custom-scroll">
           
           {view === 'TrophyRoom' && (
             <div className="flex flex-col">
                <section className="relative w-full flex flex-col bg-black border-b border-zinc-900">
                   <div className="relative w-full aspect-[4/3]">
                      {artist.profilePic ? (
                        <img src={artist.profilePic} className="w-full h-full object-cover opacity-80" alt="Artist Profile" />
                      ) : (
                        <div className="w-full h-full bg-zinc-900 flex items-center justify-center">
                           <Icons.User size={72} className="text-zinc-800" />
                        </div>
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-black via-black/20 to-transparent" />
                      <div className="absolute bottom-4 left-4 right-4 space-y-1">
                         <h2 className="text-3xl font-black tracking-tighter uppercase italic text-white truncate">{artist.name}</h2>
                         <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-[0.25em]">MTV VMAs Profile</p>
                      </div>
                   </div>
                   
                   <div className="w-full p-5 flex flex-col justify-center bg-zinc-950">
                      <div className="grid grid-cols-2 gap-4">
                         <div className="space-y-1">
                            <p className="text-[9px] font-black uppercase tracking-[0.25em] text-zinc-500">Moon Persons</p>
                            <p className="text-5xl font-black text-white tracking-tighter">{winsCount}</p>
                         </div>
                         <div className="space-y-1">
                            <p className="text-[9px] font-black uppercase tracking-[0.25em] text-zinc-500">Nominations</p>
                            <p className="text-5xl font-black text-zinc-700 tracking-tighter">{nominationsCount}</p>
                         </div>
                      </div>
                   </div>
                </section>

                <section className="p-4 pb-0 w-full">
                   <AwardScheduleBanner 
                     title="MTV Video Music Awards"
                     themeColor="pink"
                     currentMonth={artist.currentMonth}
                     currentDay={artist.currentDay}
                     dark={true}
                     steps={[
                       { label: 'Submissions', date: 'June (June 1 – 30)', active: isSubmissionPeriod, desc: 'Submit released music videos and songs from July 1 of last year to June 30.' },
                       { label: 'Nominations', date: 'August (Aug 1 – 31)', active: isNominationsPeriod, desc: 'MTV announces the official nominations across all Moon Person categories.' },
                       { label: 'Ceremony', date: 'September 12th', active: isCeremonyPeriod && !ceremonyFinished, desc: 'Live telecast featuring high-octane performances and Moon Person reveals.' }
                     ]}
                   />
                </section>

                <section className="p-4 py-6 w-full space-y-6">
                   <div className="flex items-center justify-between border-b border-zinc-900 pb-3">
                      <h3 className="text-xs font-black uppercase tracking-[0.3em] text-zinc-400">Awards History</h3>
                   </div>

                   <div className="space-y-5">
                      {historyByYear.length > 0 ? historyByYear.map(([year, nominations]) => {
                        const wins = nominations.filter(n => n.isWinner);
                        const noms = nominations.filter(n => !n.isWinner);

                        return (
                          <div key={year} className="space-y-3">
                             <button 
                               onClick={() => setExpandedYear(expandedYear === parseInt(year) ? null : parseInt(year))}
                               className="w-full flex items-center justify-between group"
                             >
                                <div className="flex items-center gap-3">
                                   <h4 className="text-2xl font-black tracking-tighter italic text-white group-hover:text-pink-500 transition-colors">{year}</h4>
                                   <div className="flex items-center gap-2">
                                      {wins.length > 0 && <span className="px-2.5 py-0.5 bg-pink-500/10 text-pink-500 text-[9px] font-black uppercase tracking-widest rounded-full">{wins.length} Wins</span>}
                                      <span className="px-2.5 py-0.5 bg-zinc-900 text-zinc-400 text-[9px] font-black uppercase tracking-widest rounded-full">{nominations.length} Noms</span>
                                   </div>
                                </div>
                                <Icons.Plus className={`text-zinc-600 transition-transform ${expandedYear === parseInt(year) ? 'rotate-45' : ''}`} />
                             </button>

                             {expandedYear === parseInt(year) && (
                               <div className="grid grid-cols-1 gap-2.5 pt-2 animate-in slide-in-from-top-4 duration-300">
                                  {wins.map(win => (
                                    <div key={win.id} className="p-3.5 rounded-2xl bg-gradient-to-br from-pink-500/20 to-transparent border border-pink-500/30 flex items-center gap-3.5">
                                       <div className="w-11 h-11 bg-pink-500/20 rounded-xl flex items-center justify-center shrink-0">
                                          <Icons.User size={18} className="text-pink-500" />
                                       </div>
                                       <div className="space-y-0.5 min-w-0">
                                          <p className="text-[9px] font-black text-pink-500 uppercase tracking-widest leading-tight truncate">{win.category}</p>
                                          <p className="text-sm font-bold text-white leading-tight truncate">{win.workTitle}</p>
                                       </div>
                                    </div>
                                  ))}
                                  {noms.map(nom => (
                                    <div key={nom.id} className="p-3.5 rounded-2xl bg-zinc-900/50 border border-zinc-800 flex items-center gap-3.5">
                                       <div className="w-11 h-11 bg-zinc-800 rounded-xl flex items-center justify-center shrink-0">
                                          <Icons.User size={18} className="text-zinc-600" />
                                       </div>
                                       <div className="space-y-0.5 min-w-0">
                                          <p className="text-[9px] font-black text-zinc-500 uppercase tracking-widest leading-tight truncate">{nom.category}</p>
                                          <p className="text-sm font-bold text-zinc-300 leading-tight truncate">{nom.workTitle}</p>
                                       </div>
                                    </div>
                                  ))}
                               </div>
                             )}
                          </div>
                        );
                      }) : (
                        <div className="text-center py-12 space-y-3">
                           <Icons.User size={36} className="mx-auto text-zinc-800" />
                           <p className="text-xs font-bold text-zinc-600 uppercase tracking-widest">No VMA History Yet</p>
                        </div>
                      )}
                   </div>
                </section>
             </div>
           )}

           {view === 'Ceremony' && (
             <div className="p-5 w-full space-y-6">
                <div className="flex flex-col items-center text-center space-y-5 py-6">
                   <img src={VMA_LOGO} alt="VMAs" className="w-40 rounded-2xl shadow-[0_0_50px_rgba(236,72,153,0.3)]" />
                   <div className="space-y-2">
                      <h2 className="text-3xl font-black tracking-tighter uppercase italic text-transparent bg-clip-text bg-gradient-to-r from-pink-500 to-purple-500">The {activeVmaYear} VMAs</h2>
                      <p className="text-zinc-400 text-xs leading-relaxed">
                        {isSubmissionPeriod ? "The submission window is open. Submit your best videos and works from the eligibility period." :
                         isNominationsPeriod ? "MTV reveals the nominations. Only submitted works are eligible." :
                         isCeremonyPeriod ? "The biggest night in music videos is here. Find out who takes home a Moon Person." :
                         "The VMAs cycle is currently closed. Check back during the submission period."}
                      </p>
                   </div>

                   <div className="flex flex-col items-center gap-2.5 bg-zinc-900/50 p-4 rounded-2xl border border-zinc-800 w-full">
                      <h4 className="text-xs font-black uppercase tracking-widest text-pink-500">VMA Schedule</h4>
                      <div className="grid grid-cols-3 gap-2 w-full text-[10px] font-bold text-zinc-400">
                        <span>Sub: Jun 1-30</span>
                        <span>Noms: Aug 1-31</span>
                        <span>Show: Sept 12</span>
                      </div>
                   </div>

                   <div className="flex flex-col w-full gap-3 pt-2">
                      <button 
                        onClick={() => setView('Submissions')}
                        disabled={!isSubmissionPeriod}
                        className={`p-4 rounded-2xl text-xs font-black uppercase tracking-widest transition-all flex items-center justify-between ${isSubmissionPeriod ? 'bg-gradient-to-r from-pink-500 to-purple-500 text-white hover:scale-[1.02] shadow-lg' : 'bg-zinc-900 text-zinc-600 cursor-not-allowed'}`}
                      >
                        <span>1. Submissions</span>
                        {isSubmissionPeriod && <span className="w-2 h-2 bg-white rounded-full animate-pulse" />}
                      </button>

                      <button 
                        onClick={handleRevealNominations}
                        disabled={!isNominationsPeriod || artist.vmaNominationsRevealedYear === activeVmaYear}
                        className={`p-4 rounded-2xl text-xs font-black uppercase tracking-widest transition-all flex items-center justify-between ${isNominationsPeriod && artist.vmaNominationsRevealedYear !== activeVmaYear ? 'bg-gradient-to-r from-pink-500 to-purple-500 text-white hover:scale-[1.02] shadow-lg' : 'bg-zinc-900 text-zinc-600 cursor-not-allowed'}`}
                      >
                        <span>2. Nominations</span>
                        {isNominationsPeriod && artist.vmaNominationsRevealedYear !== activeVmaYear && <span className="w-2 h-2 bg-white rounded-full animate-pulse" />}
                      </button>

                      <button 
                        onClick={handleSimulateCeremony}
                        disabled={!isCeremonyPeriod || ceremonyFinished}
                        className={`p-4 rounded-2xl text-xs font-black uppercase tracking-widest transition-all flex items-center justify-between ${isCeremonyPeriod && !ceremonyFinished ? 'bg-gradient-to-r from-pink-500 to-purple-500 text-white hover:scale-[1.02] shadow-[0_0_40px_rgba(236,72,153,0.5)]' : 'bg-zinc-900 text-zinc-600 cursor-not-allowed'}`}
                      >
                        <span>3. The Show</span>
                        {isCeremonyPeriod && !ceremonyFinished && <span className="w-2 h-2 bg-white rounded-full animate-pulse" />}
                      </button>
                   </div>
                </div>
             </div>
           )}

           {view === 'Submissions' && (
             <div className="p-4 w-full space-y-6">
                <div className="flex items-center justify-between gap-2 border-b border-zinc-900 pb-4">
                   <div className="space-y-0.5 min-w-0">
                      <h3 className="text-lg font-black uppercase tracking-wider text-white italic">For Your Consideration</h3>
                      <p className="text-zinc-500 text-[10px] font-bold uppercase tracking-widest">July 1, {artist.currentYear - 1} — June 30, {artist.currentYear}</p>
                   </div>
                   <button onClick={() => { setView('Ceremony'); setSelectedSubmissionWork(null); }} className="text-[10px] font-black uppercase tracking-widest bg-zinc-900 text-white px-4 py-1.5 rounded-full border border-zinc-800 hover:bg-zinc-800 transition-all shrink-0">Back</button>
                </div>

                <div className="grid grid-cols-1 gap-6">
                   {selectedSubmissionWork ? (
                     <div className="space-y-5 animate-in zoom-in-95 duration-500">
                        <div className="flex items-center gap-4 border-b border-zinc-900 pb-4">
                           <div className="w-16 h-16 bg-zinc-900 rounded-xl overflow-hidden shadow-xl border border-zinc-800 shrink-0">
                              <img src={selectedSubmissionWork.cover || ''} className="w-full h-full object-cover" />
                           </div>
                           <div className="space-y-1 min-w-0">
                              <p className="text-[10px] font-black text-pink-500 uppercase tracking-widest">{selectedSubmissionWork.type} SUBMISSION</p>
                              <h4 className="text-xl font-black tracking-tighter uppercase italic leading-none text-white truncate">{selectedSubmissionWork.title}</h4>
                              <button onClick={() => setSelectedSubmissionWork(null)} className="text-[10px] font-black text-zinc-500 hover:text-pink-500 uppercase tracking-widest transition-colors mt-1 inline-block">Change Selection</button>
                           </div>
                        </div>

                        <div className="space-y-3">
                           <h5 className="text-[10px] font-black uppercase tracking-[0.3em] text-zinc-500">Select Target Category</h5>
                           <div className="grid grid-cols-1 gap-2.5">
                              {VMA_CATEGORIES.filter(c => selectedSubmissionWork.type === 'Video' ? c.type === 'Song' : c.type === selectedSubmissionWork.type).map(cat => {
                                 const existing = artist.vmaSubmissions || [];
                                 const isSubbed = existing.some(s => s.workId === selectedSubmissionWork.id && s.categoryId === cat.id && s.year === activeVmaYear);
                                 return (
                                   <button 
                                     key={cat.id}
                                     onClick={() => handleAddSubmission(cat.id)}
                                     className={`p-3.5 rounded-2xl border transition-all text-left flex items-center justify-between gap-2 group ${isSubbed ? 'bg-pink-500 border-pink-400 text-white' : 'bg-zinc-900 border-zinc-800 hover:border-pink-500/50'}`}
                                   >
                                      <div className="space-y-0.5 min-w-0">
                                         <p className={`text-xs font-black uppercase tracking-wider truncate ${isSubbed ? 'text-white' : 'text-zinc-300 group-hover:text-white'}`}>{cat.name}</p>
                                         <p className={`text-[9px] font-bold uppercase tracking-widest ${isSubbed ? 'text-pink-200' : 'text-zinc-600'}`}>{cat.genre} Field</p>
                                      </div>
                                      {isSubbed && <Icons.User size={16} className="text-white shrink-0" />}
                                   </button>
                                 );
                              })}
                           </div>
                        </div>
                     </div>
                   ) : (
                     <div className="space-y-8">
                        <div className="space-y-3">
                           <h4 className="text-[10px] font-black uppercase tracking-[0.3em] text-zinc-500">Eligible Albums & EPs</h4>
                           {eligibleForSubmission.albums.length > 0 || eligibleForSubmission.ineligibleAlbums.length > 0 ? (
                             <div className="grid grid-cols-1 gap-3">
                                {eligibleForSubmission.albums.map(album => (
                                  <button 
                                    key={album.title}
                                    onClick={() => setSelectedSubmissionWork({ id: album.title, title: album.title, cover: album.cover, type: 'Album', genre: album.genre })}
                                    className="p-3.5 rounded-2xl bg-zinc-900 border border-zinc-800 hover:border-pink-500/50 transition-all flex items-center gap-3.5 group"
                                  >
                                     <div className="w-12 h-12 bg-zinc-800 rounded-xl overflow-hidden shrink-0 shadow-md">
                                        {album.cover && <img src={album.cover} className="w-full h-full object-cover" />}
                                     </div>
                                     <div className="text-left space-y-0.5 min-w-0">
                                        <p className="text-xs font-black uppercase tracking-wider text-white group-hover:text-pink-500 transition-colors truncate">{album.title}</p>
                                        <p className="text-[9px] font-bold uppercase tracking-widest text-zinc-500">{album.songs.length} Tracks</p>
                                     </div>
                                  </button>
                                ))}
                                
                                {eligibleForSubmission.ineligibleAlbums.map(album => (
                                  <div 
                                    key={album.title}
                                    className="p-3.5 rounded-2xl bg-zinc-950 border border-zinc-900 opacity-50 flex items-center gap-3.5 relative overflow-hidden"
                                  >
                                     <div className="w-12 h-12 bg-zinc-900 rounded-xl overflow-hidden shrink-0 shadow-sm relative">
                                        {album.cover && <img src={album.cover} className="w-full h-full object-cover grayscale" />}
                                        <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                                           <Icons.Lock className="w-4 h-4 text-white" />
                                        </div>
                                     </div>
                                     <div className="text-left space-y-0.5 min-w-0 flex-1">
                                        <p className="text-xs font-black uppercase tracking-wider text-zinc-400 truncate leading-none mb-0.5">{album.title}</p>
                                        <p className="text-[9px] text-red-500 font-bold uppercase tracking-wider truncate">Ineligible • {album.releaseDate}</p>
                                        <p className="text-[8px] text-zinc-500 font-medium italic">Missed VMA window</p>
                                     </div>
                                  </div>
                                ))}
                             </div>
                           ) : (
                             <p className="text-xs font-bold text-zinc-600 italic">No eligible albums found for this cycle.</p>
                           )}
                        </div>

                        <div className="space-y-3">
                           <h4 className="text-[10px] font-black uppercase tracking-[0.3em] text-zinc-500">Eligible Music Videos</h4>
                            {eligibleForSubmission.videos.length > 0 || eligibleForSubmission.ineligibleVideos.length > 0 ? (
                              <div className="grid grid-cols-1 gap-3">
                                 {eligibleForSubmission.videos.map(video => (
                                   <button 
                                     key={video.id}
                                     onClick={() => setSelectedSubmissionWork({ id: video.id, title: video.title, cover: video.cover, type: 'Video', genre: video.genre })}
                                     className="p-3.5 rounded-2xl bg-zinc-900 border border-zinc-800 hover:border-pink-500/50 transition-all flex items-center gap-3.5 group"
                                   >
                                      <div className="w-12 h-12 bg-zinc-800 rounded-xl overflow-hidden shrink-0 shadow-md">
                                         {video.cover && <img src={video.cover} className="w-full h-full object-cover" />}
                                      </div>
                                      <div className="text-left space-y-0.5 min-w-0">
                                         <p className="text-xs font-black uppercase tracking-wider text-white group-hover:text-pink-500 transition-colors truncate">{video.title}</p>
                                         <p className="text-[9px] font-bold uppercase tracking-widest text-zinc-500">{video.genre}</p>
                                      </div>
                                   </button>
                                 ))}
                                 
                                 {eligibleForSubmission.ineligibleVideos.map(video => (
                                   <div 
                                     key={video.id}
                                     className="p-3.5 rounded-2xl bg-zinc-950 border border-zinc-900 opacity-50 flex items-center gap-3.5 relative overflow-hidden"
                                   >
                                      <div className="w-12 h-12 bg-zinc-900 rounded-xl overflow-hidden shrink-0 shadow-sm relative">
                                         {video.cover && <img src={video.cover} className="w-full h-full object-cover grayscale" />}
                                         <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                                            <Icons.Lock className="w-4 h-4 text-white" />
                                         </div>
                                      </div>
                                      <div className="text-left space-y-0.5 min-w-0 flex-1">
                                         <p className="text-xs font-black uppercase tracking-wider text-zinc-400 truncate leading-none mb-0.5">{video.title}</p>
                                         <p className="text-[9px] text-red-500 font-bold uppercase tracking-wider truncate">Ineligible • {video.releaseDate}</p>
                                          <p className="text-[8px] text-zinc-500 font-medium italic">Missed VMA window</p>
                                      </div>
                                   </div>
                                 ))}
                              </div>
                            ) : (
                              <p className="text-xs font-bold text-zinc-600 italic">No eligible music videos found for this cycle.</p>
                            )}
                         </div>

                         <div className="space-y-3">
                            <h4 className="text-[10px] font-black uppercase tracking-[0.3em] text-zinc-500">Eligible Tracks</h4>
                           {eligibleForSubmission.tracks.length > 0 || eligibleForSubmission.ineligibleTracks.length > 0 ? (
                             <div className="grid grid-cols-1 gap-3">
                                {eligibleForSubmission.tracks.map(song => (
                                  <button 
                                    key={song.id}
                                    onClick={() => setSelectedSubmissionWork({ id: song.id, title: song.title, cover: song.originalCoverArt || song.coverArt, type: 'Song', genre: song.genre })}
                                    className="p-3.5 rounded-2xl bg-zinc-900 border border-zinc-800 hover:border-pink-500/50 transition-all flex items-center gap-3.5 group"
                                  >
                                     <div className="w-12 h-12 bg-zinc-800 rounded-xl overflow-hidden shrink-0 shadow-md">
                                        {(song.originalCoverArt || song.coverArt) && <img src={song.originalCoverArt || song.coverArt || ''} className="w-full h-full object-cover" />}
                                     </div>
                                     <div className="text-left space-y-0.5 min-w-0">
                                        <p className="text-xs font-black uppercase tracking-wider text-white group-hover:text-pink-500 transition-colors truncate">{song.title}</p>
                                        <p className="text-[9px] font-bold uppercase tracking-widest text-zinc-500">{song.genre}</p>
                                     </div>
                                  </button>
                                ))}
                                
                                {eligibleForSubmission.ineligibleTracks.map(song => {
                                  const relStr = song.releaseDate ? `${MONTHS[song.releaseDate.month]} ${song.releaseDate.day}, ${song.releaseDate.year}` : 'N/A';
                                  return (
                                    <div 
                                      key={song.id}
                                      className="p-3.5 rounded-2xl bg-zinc-950 border border-zinc-900 opacity-50 flex items-center gap-3.5 relative overflow-hidden"
                                    >
                                       <div className="w-12 h-12 bg-zinc-900 rounded-xl overflow-hidden shrink-0 shadow-sm relative">
                                          {(song.originalCoverArt || song.coverArt) && <img src={song.originalCoverArt || song.coverArt || ''} className="w-full h-full object-cover grayscale" />}
                                          <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                                             <Icons.Lock className="w-4 h-4 text-white" />
                                          </div>
                                       </div>
                                       <div className="text-left space-y-0.5 min-w-0 flex-1">
                                          <p className="text-xs font-black uppercase tracking-wider text-zinc-500 truncate leading-none mb-0.5">{song.title}</p>
                                          <p className="text-[9px] text-red-500 font-bold uppercase tracking-wider truncate">Ineligible • {relStr}</p>
                                          <p className="text-[8px] text-zinc-500 font-medium italic">Missed VMA window</p>
                                       </div>
                                    </div>
                                  );
                                })}
                             </div>
                           ) : (
                             <p className="text-xs font-bold text-zinc-600 italic">No eligible tracks found for this cycle.</p>
                           )}
                        </div>
                     </div>
                   )}
                </div>
             </div>
           )}

           {view === 'Categories' && (
             <div className="p-4 w-full space-y-5">
                <div className="flex items-center justify-between border-b border-zinc-900 pb-3">
                   <h3 className="text-xs font-black uppercase tracking-[0.3em] text-pink-500">VMA Categories</h3>
                </div>
                <div className="grid grid-cols-1 gap-3">
                   {VMA_CATEGORIES.map(cat => (
                     <div key={cat.id} className="p-4 rounded-2xl bg-gradient-to-br from-zinc-900 to-zinc-950 border border-zinc-800 hover:border-pink-500/50 transition-all group">
                        <div className="space-y-1">
                           <h4 className="text-sm font-black uppercase tracking-wider text-white group-hover:text-pink-400 transition-colors">{cat.name}</h4>
                           <p className="text-[10px] font-bold text-pink-500 uppercase tracking-widest">{cat.genre} • {cat.type}</p>
                        </div>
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

export default VMAsApp;
