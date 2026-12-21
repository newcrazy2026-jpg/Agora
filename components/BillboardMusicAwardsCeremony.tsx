import React, { useState, useEffect } from 'react';
import { ArtistProfile, BbmaNomination, Tweet } from '../types';
import { BBMA_LOGO } from '../constants';

interface BillboardMusicAwardsCeremonyProps {
  artist: ArtistProfile;
  onFinish: (winners: BbmaNomination[]) => void;
  onUpdateArtist: (updated: ArtistProfile) => void;
}

const BillboardMusicAwardsCeremony: React.FC<BillboardMusicAwardsCeremonyProps> = ({ artist, onFinish, onUpdateArtist }) => {
  const [step, setStep] = useState<'intro' | 'announcing' | 'outro'>('intro');
  const [currentNomIndex, setCurrentNomIndex] = useState(0);
  const [winners, setWinners] = useState<BbmaNomination[]>([]);
  const [isRevealing, setIsRevealing] = useState(false);

  const currentYearNoms = (artist.bbmaHistory || []).filter(h => h.year === artist.currentYear && !h.isWinner);

  useEffect(() => {
    if (currentYearNoms.length === 0) {
      setStep('outro');
    }
  }, [currentYearNoms]);

  const handleStart = () => {
    setStep('announcing');
    setIsRevealing(true);
    setTimeout(() => {
      determineWinner(currentYearNoms[0]);
    }, 3000);
  };

  const determineWinner = (nom: BbmaNomination) => {
    // 35% chance to win BBMAs as they are data-driven
    const won = Math.random() < 0.35;
    if (won) {
      setWinners(prev => [...prev, { ...nom, isWinner: true }]);
    }
    setIsRevealing(false);
  };

  const handleNext = () => {
    if (currentNomIndex < currentYearNoms.length - 1) {
      setCurrentNomIndex(prev => prev + 1);
      setIsRevealing(true);
      setTimeout(() => {
        determineWinner(currentYearNoms[currentNomIndex + 1]);
      }, 3000);
    } else {
      setStep('outro');
    }
  };

  const handleComplete = () => {
    const updatedHistory = (artist.bbmaHistory || []).map(h => {
      if (h.year === artist.currentYear) {
        const isWin = winners.some(w => w.id === h.id);
        return { ...h, isWinner: isWin };
      }
      return h;
    });

    let newTweets: Tweet[] = [];
    if (winners.length > 0) {
      const chartDataTweet: Tweet = {
        id: `chartdata-bbma-wins-${artist.currentYear}-${Date.now()}`,
        authorHandle: 'chartdata',
        authorName: 'chart data',
        authorAvatar: "https://pbs.twimg.com/profile_images/1946594761130786816/_7KMjnaA_400x400.jpg",
        content: `@[${artist.name.replace(/\s+/g, '').toLowerCase()}] won ${winners.length} awards at the ${artist.currentYear} Billboard Music Awards.`,
        timestamp: 'Just now',
        likes: 35000,
        retweets: 12000,
        replies: 1500,
        views: artist.stats.followers * 6,
        isVerified: true,
        headerMedia: BBMA_LOGO,
        media: artist.profilePic
      };
      newTweets.push(chartDataTweet);
    }

    onUpdateArtist({
      ...artist,
      bbmaHistory: updatedHistory,
      bbmaCeremonyCompletedYear: artist.currentYear,
      tweets: [...newTweets, ...(artist.tweets || [])]
    });
    
    onFinish(winners);
  };

  if (step === 'intro') {
    return (
      <div className="h-full w-full bg-black flex justify-center overflow-hidden">
        <div className="h-full w-full max-w-[430px] mx-auto bg-[#001f3f] text-white flex flex-col items-center justify-center p-5 relative overflow-hidden border-x border-white/10 shadow-2xl">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_100%,rgba(255,215,0,0.1),transparent_70%)]" />
          <div className="z-10 flex flex-col items-center space-y-6 text-center animate-in zoom-in duration-1000">
            <img src={BBMA_LOGO} alt="BBMAs" className="w-48 rounded-2xl shadow-2xl border-2 border-yellow-500/30" />
            <div className="space-y-2">
              <h1 className="text-3xl font-black tracking-tighter uppercase italic leading-tight">The {artist.currentYear} Billboard Music Awards</h1>
              <p className="text-xs font-bold text-yellow-500 uppercase tracking-widest">Honoring the Charts' Best</p>
            </div>
            <p className="text-zinc-300 text-sm leading-relaxed">
              Based on chart performance, you are a finalist for <span className="text-yellow-400 font-black">{currentYearNoms.length}</span> categories tonight.
            </p>
            <button 
              onClick={handleStart}
              className="w-full py-3.5 bg-yellow-500 text-black text-sm font-black uppercase tracking-widest rounded-full hover:scale-105 transition-transform shadow-[0_0_30px_rgba(234,179,8,0.4)]"
            >
              Enter the Gala
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (step === 'announcing') {
    const currentNom = currentYearNoms[currentNomIndex];
    const hasWon = winners.some(w => w.id === currentNom.id);

    return (
      <div className="h-full w-full bg-black flex justify-center overflow-hidden">
        <div className="h-full w-full max-w-[430px] mx-auto bg-black text-white flex flex-col items-center justify-center p-5 relative overflow-hidden border-x border-white/10 shadow-2xl">
          <div className={`absolute inset-0 transition-colors duration-1000 ${!isRevealing && hasWon ? 'bg-[radial-gradient(circle_at_50%_50%,rgba(234,179,8,0.2),transparent_70%)]' : 'bg-[radial-gradient(circle_at_50%_50%,rgba(255,255,255,0.05),transparent_70%)]'}`} />
          
          <div className="z-10 flex flex-col items-center w-full space-y-6">
            <div className="text-center space-y-2 animate-in slide-in-from-top-8 duration-700">
              <p className="text-[10px] font-black text-yellow-500 uppercase tracking-[0.25em]">Billboard Finalist: {currentNomIndex + 1} of {currentYearNoms.length}</p>
              <h2 className="text-2xl font-black tracking-tighter uppercase italic leading-tight">{currentNom.category}</h2>
            </div>

            <div className="flex flex-col items-center space-y-4">
              <div className={`w-44 h-44 rounded-2xl overflow-hidden shadow-2xl transition-all duration-1000 ${!isRevealing && hasWon ? 'scale-105 ring-4 ring-yellow-500 shadow-[0_0_50px_rgba(234,179,8,0.5)]' : 'ring-1 ring-zinc-800'}`}>
                 {currentNom.coverArt ? (
                   <img src={currentNom.coverArt} className="w-full h-full object-cover" />
                 ) : (
                   <div className="w-full h-full bg-[#001f3f] flex items-center justify-center">
                      <span className="text-yellow-500/50 font-black italic text-2xl underline">BILLBOARD</span>
                   </div>
                 )}
              </div>
              <div className="text-center space-y-1">
                 <h3 className="text-xl font-bold">{currentNom.workTitle}</h3>
                 <p className="text-xs text-zinc-400 font-medium">{artist.name}</p>
              </div>
            </div>

            <div className="min-h-[112px] flex items-center justify-center w-full">
              {isRevealing ? (
                <div className="flex flex-col items-center space-y-3 animate-pulse">
                  <div className="w-10 h-10 border-4 border-yellow-500 border-t-transparent rounded-full animate-spin" />
                  <p className="text-[10px] font-black uppercase tracking-widest text-yellow-500">Calculating chart dominance...</p>
                </div>
              ) : (
                <div className="flex flex-col items-center space-y-4 animate-in zoom-in duration-500 w-full">
                  {hasWon ? (
                    <div className="text-center space-y-1">
                      <h4 className="text-4xl font-black text-yellow-500 uppercase tracking-tighter italic">WINNER!</h4>
                      <p className="text-xs text-zinc-300 font-medium">You dominated the charts in this category!</p>
                    </div>
                  ) : (
                    <div className="text-center space-y-1">
                      <h4 className="text-2xl font-black text-zinc-500 uppercase tracking-tighter italic">Finalist</h4>
                      <p className="text-xs text-zinc-500 font-medium">Another artist had stronger chart activity.</p>
                    </div>
                  )}
                  <button 
                    onClick={handleNext}
                    className="px-8 py-2.5 bg-white text-black text-xs font-black uppercase tracking-widest rounded-full hover:scale-105 transition-transform"
                  >
                    {currentNomIndex < currentYearNoms.length - 1 ? 'Next Award' : 'Conclusion'}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full w-full bg-black flex justify-center overflow-hidden">
      <div className="h-full w-full max-w-[430px] mx-auto bg-[#001f3f] text-white flex flex-col items-center justify-center p-5 relative overflow-hidden border-x border-white/10 shadow-2xl">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(255,215,0,0.15),transparent_70%)]" />
        <div className="z-10 flex flex-col items-center space-y-6 text-center animate-in slide-in-from-bottom-12 duration-1000 w-full">
          <img src={BBMA_LOGO} alt="BBMAs" className="w-36 rounded-2xl shadow-2xl opacity-80" />
          <div className="space-y-2">
            <h1 className="text-3xl font-black tracking-tighter uppercase italic">Show Concluded</h1>
            <p className="text-base font-bold text-yellow-500 uppercase tracking-wider">
              You secured {winners.length} Billboard Music {winners.length === 1 ? 'Award' : 'Awards'}!
            </p>
          </div>
          <button 
            onClick={handleComplete}
            className="w-full py-3.5 bg-yellow-500 text-black text-sm font-black uppercase tracking-widest rounded-full hover:scale-105 transition-transform shadow-[0_0_30px_rgba(234,179,8,0.4)]"
          >
            Finalize Results
          </button>
        </div>
      </div>
    </div>
  );
};

export default BillboardMusicAwardsCeremony;
