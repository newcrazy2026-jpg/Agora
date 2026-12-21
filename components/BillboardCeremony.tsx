import React, { useState, useMemo, useEffect } from 'react';
import { ArtistProfile, BbmaNomination, Tweet } from '../types';
import { Icons, POP_BASE_AVATAR, BBMA_LOGO } from '../constants';
import { motion, AnimatePresence } from 'framer-motion';

interface BillboardCeremonyProps {
  artist: ArtistProfile;
  onFinish: (winners: BbmaNomination[]) => void;
  onUpdateArtist: (updated: ArtistProfile) => void;
}

const BillboardCeremony: React.FC<BillboardCeremonyProps> = ({ artist, onFinish, onUpdateArtist }) => {
  const [currentCategoryIndex, setCurrentCategoryIndex] = useState(0);
  const [stage, setStage] = useState<'intro' | 'stats' | 'reveal' | 'finished'>('intro');
  const [ceremonyResults, setCeremonyResults] = useState<BbmaNomination[]>([]);

  const currentYearNoms = useMemo(() => {
    return (artist.bbmaHistory || []).filter(h => h.year === artist.currentYear && !h.isWinner);
  }, [artist.bbmaHistory, artist.currentYear]);

  const activeNom = currentYearNoms[currentCategoryIndex];

  const handleRevealWinner = () => {
    if (stage === 'reveal') return;
    
    // Billboard winners are strictly data-driven in this simulation
    // We use a high win chance (40%) if they were nominated because nominations already filter by high streams/chart performance
    const winChance = 0.4;
    const isWinner = Math.random() < winChance;
    
    if (isWinner) {
      setCeremonyResults(prev => [...prev, { ...activeNom, isWinner: true }]);
    }

    setStage('reveal');
  };

  const nextCategory = () => {
    if (currentCategoryIndex < currentYearNoms.length - 1) {
      setCurrentCategoryIndex(prev => prev + 1);
      setStage('stats');
    } else {
      setStage('finished');
    }
  };

  const finishCeremony = () => {
    onFinish(ceremonyResults);
  };

  if (currentYearNoms.length === 0) {
    return (
      <div className="h-full w-full bg-[#000814] flex items-center justify-center p-12">
        <div className="text-center space-y-8">
           <img src={BBMA_LOGO} className="w-64 mx-auto rounded-3xl" />
           <p className="text-2xl font-black uppercase tracking-tighter text-blue-400">No Finalist Placements This Year</p>
           <button onClick={() => onFinish([])} className="px-8 py-3 bg-white text-black font-black uppercase tracking-widest rounded-full">Return</button>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full w-full bg-[#000814] text-white flex flex-col font-sans overflow-hidden">
      <AnimatePresence mode="wait">
        {stage === 'intro' && (
          <motion.div 
            key="intro"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex-1 flex flex-col items-center justify-center p-12 space-y-12"
          >
             <motion.img 
               initial={{ scale: 0.8, y: 30 }}
               animate={{ scale: 1, y: 0 }}
               src={BBMA_LOGO} 
               className="w-96 rounded-[3rem] shadow-[0_0_80px_rgba(37,99,235,0.2)] border border-white/10" 
             />
             <div className="text-center space-y-4">
                <h2 className="text-6xl font-black uppercase tracking-tighter italic">Live from Las Vegas</h2>
                <p className="text-blue-500 font-black uppercase tracking-[0.4em] text-sm">The Billboard Music Awards</p>
             </div>
             <button 
               onClick={() => setStage('stats')}
               className="px-12 py-4 bg-white text-black font-black uppercase tracking-widest rounded-full hover:scale-105 transition-transform"
             >
               Start The Reveal
             </button>
          </motion.div>
        )}

        {(stage === 'stats' || stage === 'reveal') && activeNom && (
          <motion.div 
            key="category"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex-1 flex flex-col items-center justify-center p-12 space-y-16 max-w-5xl mx-auto w-full text-center"
          >
             <div className="space-y-4">
                <p className="text-blue-400 font-black uppercase tracking-[0.5em] text-xs">Now Presenting</p>
                <h3 className="text-5xl md:text-7xl font-black uppercase tracking-tighter text-white italic">{activeNom.category}</h3>
             </div>

             <div className="w-full h-px bg-gradient-to-r from-transparent via-white/20 to-transparent" />

             <div className="flex items-center gap-12 text-left">
                <div className="w-48 h-48 bg-zinc-900 rounded-3xl overflow-hidden shadow-2xl border border-white/10 ring-4 ring-blue-500/20">
                   {activeNom.coverArt && <img src={activeNom.coverArt} className="w-full h-full object-cover" />}
                </div>
                <div className="space-y-2">
                   <p className="text-zinc-500 font-bold uppercase tracking-widest text-[10px]">Your Finalist Entry</p>
                   <h4 className="text-5xl font-black tracking-tighter text-white uppercase italic leading-none">{activeNom.workTitle}</h4>
                   <p className="text-xl font-bold text-blue-500 uppercase tracking-widest">{artist.name}</p>
                </div>
             </div>

             {stage === 'stats' ? (
                <motion.button 
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  onClick={handleRevealWinner}
                  className="px-16 py-6 bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-black uppercase tracking-[0.3em] rounded-full shadow-2xl shadow-blue-600/40 hover:scale-105 transition-all"
                >
                  Reveal Winner
                </motion.button>
             ) : (
                <motion.div
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="flex flex-col items-center gap-8"
                >
                   {ceremonyResults.find(r => r.id === activeNom.id) ? (
                     <div className="space-y-6">
                        <div className="flex items-center gap-4 justify-center">
                           <Icons.Award size={40} className="text-yellow-400 animate-bounce" />
                           <h4 className="text-6xl font-black text-white italic uppercase tracking-tighter">Winner</h4>
                           <Icons.Award size={40} className="text-yellow-400 animate-bounce" />
                        </div>
                        <p className="text-blue-400 font-medium uppercase tracking-widest">Congratulations! The charts have spoken.</p>
                     </div>
                   ) : (
                     <div className="space-y-6">
                        <h4 className="text-5xl font-black text-zinc-600 italic uppercase tracking-tighter">Runner Up</h4>
                        <p className="text-zinc-500 font-medium uppercase tracking-widest">A strong showing on the charts this year.</p>
                     </div>
                   )}
                   <button 
                     onClick={nextCategory}
                     className="px-10 py-3 bg-white/5 border border-white/10 text-white font-black uppercase tracking-widest rounded-full hover:bg-white/10 transition-all mt-8"
                   >
                     {currentCategoryIndex < currentYearNoms.length - 1 ? 'Next Category' : 'Finish Show'}
                   </button>
                </motion.div>
             )}
          </motion.div>
        )}

        {stage === 'finished' && (
          <motion.div 
            key="finished"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex-1 flex flex-col items-center justify-center p-12 space-y-12"
          >
             <div className="text-center space-y-6">
                <h3 className="text-7xl font-black uppercase tracking-tighter italic text-white">Ceremony <span className="text-blue-500">Concluded</span></h3>
                <p className="text-zinc-500 font-medium text-xl">You took home {ceremonyResults.length} Billboard Music {ceremonyResults.length === 1 ? 'Award' : 'Awards'}!</p>
             </div>
             
             <div className="flex gap-4">
               {ceremonyResults.map(win => (
                 <div key={win.id} className="w-16 h-16 bg-blue-600 rounded-2xl flex items-center justify-center shadow-lg transform rotate-6 border border-white/20">
                    <Icons.Award size={32} className="text-white" />
                 </div>
               ))}
             </div>

             <button 
               onClick={finishCeremony}
               className="px-12 py-4 bg-white text-black font-black uppercase tracking-widest rounded-full hover:scale-105 transition-transform"
             >
               Go to Trophy Room
             </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default BillboardCeremony;
