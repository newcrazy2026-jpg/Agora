import React, { useState, useEffect } from 'react';
import { ArtistProfile, VmaNomination, Tweet } from '../types';
import { VMA_LOGO } from '../constants';
import { generateAwardWinsTweets, AWARD_SHOW_CONFIGS } from '../src/utils/awardTweets';

interface VMACeremonyProps {
  artist: ArtistProfile;
  onFinish: (winners: VmaNomination[]) => void;
  onUpdateArtist: (updated: ArtistProfile) => void;
}

const VMACeremony: React.FC<VMACeremonyProps> = ({ artist, onFinish, onUpdateArtist }) => {
  const [step, setStep] = useState<'intro' | 'announcing' | 'outro'>('intro');
  const [currentNomIndex, setCurrentNomIndex] = useState(0);
  const [winners, setWinners] = useState<VmaNomination[]>([]);
  const [isRevealing, setIsRevealing] = useState(false);

  const currentYearNoms = (artist.vmaHistory || []).filter(h => h.year === artist.currentYear && !h.isWinner);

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

  const determineWinner = (nom: VmaNomination) => {
    // Stable seed for player's critical acclaim rating (Metacritic rating)
    const workTitle = nom.workTitle;
    const workId = nom.id;
    const seed = (workTitle || workId).split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    const playerBaseScore = 4.0 + (seed % 56) / 10; // 4.0 to 9.5
    const playerAcclaim = Math.floor(playerBaseScore * 10.5); // 42 to 99 Metacritic rating

    // Fans voting strength (VMAs are fan voted, so let's weight artist stats.followers & loyalty heavily!)
    const loyaltyFactor = artist.stats.loyalty || 60;
    const fanStrength = Math.min(100, Math.floor((artist.stats.followers / 2500000) * 100)) * 0.40 + loyaltyFactor * 0.60;

    // We blend: 50% Fan voting strength, 30% Commercial success, 20% Critical acclaim
    let commercialImpact = 45;
    const songObj = artist.songs.find(s => s.title === nom.workTitle);
    if (songObj) {
      const totalStreams = songObj.streams + (songObj.appleMusicStreams || 0) + (songObj.youtubeMusicStreams || 0);
      commercialImpact = Math.min(100, Math.floor((totalStreams / 40000000) * 100)); // Capped at 40M streams
    }
    
    const playerScore = (fanStrength * 0.50) + (commercialImpact * 0.30) + (playerAcclaim * 0.20);

    // AI Nominees Score
    const aiNomineeScores = Array.from({ length: 5 }).map((_, idx) => {
      const aiFan = 45 + ((seed * (idx + 1)) % 51); // 45 to 95
      const aiAcclaim = 50 + ((seed + idx) % 46); // 50 to 95
      const aiCommercial = 30 + ((seed * idx) % 71); // 30 to 100
      return (aiFan * 0.50) + (aiCommercial * 0.30) + (aiAcclaim * 0.20);
    });

    const won = playerScore > Math.max(...aiNomineeScores);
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
    const updatedHistory = (artist.vmaHistory || []).map(h => {
      if (h.year === artist.currentYear) {
        const isWin = winners.some(w => w.id === h.id);
        return { ...h, isWinner: isWin };
      }
      return h;
    });

    let newTweets: Tweet[] = [];
    if (winners.length > 0) {
      newTweets = generateAwardWinsTweets({
        artist,
        config: AWARD_SHOW_CONFIGS.VMAs,
        year: artist.currentYear,
        wins: winners,
        totalNomsThisYear: currentYearNoms.length,
        priorHistory: artist.vmaHistory || []
      });
    }

    onUpdateArtist({
      ...artist,
      vmaHistory: updatedHistory,
      vmaCeremonyCompletedYear: artist.currentYear,
      tweets: [...newTweets, ...(artist.tweets || [])]
    });
    
    onFinish(winners);
  };

  if (step === 'intro') {
    return (
      <div className="fixed inset-0 z-[1000] bg-black flex justify-center overflow-hidden">
        <div className="h-full w-full max-w-[430px] mx-auto bg-black text-white flex flex-col items-center justify-center p-6 relative overflow-hidden border-x border-white/10 shadow-2xl">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(236,72,153,0.15),transparent_70%)]" />
          <div className="z-10 flex flex-col items-center space-y-6 text-center animate-in zoom-in duration-1000 w-full">
            <img src={VMA_LOGO} alt="VMAs" className="w-40 rounded-2xl shadow-2xl shadow-pink-500/20" />
            <div className="space-y-2">
              <h1 className="text-4xl font-black tracking-tighter uppercase italic">The {artist.currentYear} VMAs</h1>
              <p className="text-xs font-bold text-pink-500 uppercase tracking-widest">Live from New York</p>
            </div>
            <p className="text-zinc-400 max-w-xs text-sm">
              You are nominated for <span className="text-white font-black">{currentYearNoms.length}</span> awards tonight. 
              Will you take home a Moon Person?
            </p>
            <button 
              onClick={handleStart}
              className="px-8 py-3.5 bg-white text-black text-sm font-black uppercase tracking-widest rounded-full hover:scale-105 transition-transform shadow-[0_0_40px_rgba(255,255,255,0.3)]"
            >
              Take Your Seat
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
      <div className="fixed inset-0 z-[1000] bg-black flex justify-center overflow-hidden">
        <div className="h-full w-full max-w-[430px] mx-auto bg-black text-white flex flex-col items-center justify-center p-5 relative overflow-hidden border-x border-white/10 shadow-2xl">
          <div className={`absolute inset-0 transition-colors duration-1000 ${!isRevealing && hasWon ? 'bg-[radial-gradient(circle_at_50%_50%,rgba(236,72,153,0.3),transparent_70%)]' : 'bg-[radial-gradient(circle_at_50%_50%,rgba(255,255,255,0.05),transparent_70%)]'}`} />
          
          <div className="z-10 flex flex-col items-center w-full space-y-6">
            <div className="text-center space-y-2 animate-in slide-in-from-top-8 duration-700">
              <p className="text-[10px] font-black text-pink-500 uppercase tracking-[0.3em]">Category {currentNomIndex + 1} of {currentYearNoms.length}</p>
              <h2 className="text-2xl font-black tracking-tighter uppercase italic leading-tight">{currentNom.category}</h2>
            </div>

            <div className="flex flex-col items-center space-y-4">
              <div className={`w-44 h-44 rounded-3xl overflow-hidden shadow-2xl transition-all duration-1000 ${!isRevealing && hasWon ? 'scale-105 ring-4 ring-pink-500 shadow-[0_0_60px_rgba(236,72,153,0.5)]' : 'ring-1 ring-zinc-800'}`}>
                 {currentNom.coverArt ? (
                   <img src={currentNom.coverArt} className="w-full h-full object-cover" />
                 ) : (
                   <div className="w-full h-full bg-zinc-900 flex items-center justify-center">
                      <span className="text-zinc-700 font-black italic text-3xl">VMA</span>
                   </div>
                 )}
              </div>
              <div className="text-center space-y-1">
                 <h3 className="text-xl font-bold">{currentNom.workTitle}</h3>
                 <p className="text-zinc-400 text-sm font-medium">{artist.name}</p>
              </div>
            </div>

            <div className="min-h-[110px] flex items-center justify-center w-full">
              {isRevealing ? (
                <div className="flex flex-col items-center space-y-3 animate-pulse">
                  <div className="w-10 h-10 border-4 border-pink-500 border-t-transparent rounded-full animate-spin" />
                  <p className="text-[10px] font-black uppercase tracking-widest text-pink-500">And the Moon Person goes to...</p>
                </div>
              ) : (
                <div className="flex flex-col items-center space-y-5 animate-in zoom-in duration-500">
                  {hasWon ? (
                    <div className="text-center space-y-1">
                      <h4 className="text-4xl font-black text-pink-500 uppercase tracking-tighter italic">YOU WON!</h4>
                      <p className="text-zinc-300 text-xs font-medium">Congratulations on your Moon Person!</p>
                    </div>
                  ) : (
                    <div className="text-center space-y-1">
                      <h4 className="text-2xl font-black text-zinc-600 uppercase tracking-tighter italic">Not This Time</h4>
                      <p className="text-zinc-500 text-xs font-medium">The award went to another artist.</p>
                    </div>
                  )}
                  <button 
                    onClick={handleNext}
                    className="px-7 py-2.5 bg-white text-black text-xs font-black uppercase tracking-widest rounded-full hover:scale-105 transition-transform"
                  >
                    {currentNomIndex < currentYearNoms.length - 1 ? 'Next Category' : 'Finish Show'}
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
    <div className="fixed inset-0 z-[1000] bg-black flex justify-center overflow-hidden">
      <div className="h-full w-full max-w-[430px] mx-auto bg-black text-white flex flex-col items-center justify-center p-6 relative overflow-hidden border-x border-white/10 shadow-2xl">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(236,72,153,0.15),transparent_70%)]" />
        <div className="z-10 flex flex-col items-center space-y-7 text-center animate-in slide-in-from-bottom-12 duration-1000 w-full">
          <img src={VMA_LOGO} alt="VMAs" className="w-36 rounded-2xl shadow-2xl opacity-80" />
          <div className="space-y-2">
            <h1 className="text-4xl font-black tracking-tighter uppercase italic">Show Concluded</h1>
            <p className="text-base font-bold text-pink-500 uppercase tracking-widest">
              You won {winners.length} Moon {winners.length === 1 ? 'Person' : 'Persons'}!
            </p>
          </div>
          <button 
            onClick={handleComplete}
            className="w-full max-w-xs py-3.5 bg-white text-black text-sm font-black uppercase tracking-widest rounded-full hover:scale-105 transition-transform shadow-[0_0_40px_rgba(255,255,255,0.3)]"
          >
            Return to Dashboard
          </button>
        </div>
      </div>
    </div>
  );
};

export default VMACeremony;
