import React from 'react';
import { ArtistProfile } from '../types';

interface ContractScreenProps {
  artist: ArtistProfile;
  onSign: (updatedArtist: ArtistProfile) => void;
}

const ContractScreen: React.FC<ContractScreenProps> = ({ artist, onSign }) => {
  const handleSign = () => {
    const updatedArtist: ArtistProfile = {
      ...artist,
      stats: {
        ...artist.stats,
        money: artist.stats.money + 2000000,
      },
      contract: {
        advance: 2000000,
        royaltyRate: 0.08,
        masterOwnership: 0,
        albumsRemaining: 5,
        freePromo: true,
        guaranteedPlaylisting: true,
      }
    };
    onSign(updatedArtist);
  };

  return (
    <div className="flex items-center justify-center min-h-full mesh-bg px-3 py-4 text-zinc-100 font-sans">
      <div className="max-w-[430px] w-full glass-card rounded-3xl shadow-[0_30px_100px_rgba(0,0,0,0.8)] overflow-hidden flex flex-col border border-white/5">
        {/* Header */}
        <div className="bg-white/[0.02] p-4 border-b border-white/5 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-lg font-black tracking-tight text-white uppercase italic leading-tight">Exclusive Recording Agreement</h1>
            <p className="text-zinc-400 text-[10px] font-black uppercase tracking-widest mt-1 truncate">Universal Records & {artist.name}</p>
          </div>
          <div className="w-10 h-10 bg-white/5 rounded-xl flex items-center justify-center border border-white/10 text-lg shadow-inner shrink-0">
            📝
          </div>
        </div>

        {/* Content */}
        <div className="p-4 space-y-6 flex-1 overflow-y-auto custom-scroll">
          <div className="space-y-3">
            <h2 className="text-xs font-black text-indigo-400 uppercase tracking-widest border-b border-white/5 pb-2">The Perks</h2>
            <ul className="space-y-3">
              <li className="flex items-start">
                <span className="text-emerald-500 mr-2.5 mt-0.5 text-base">✓</span>
                <div>
                  <span className="font-black text-white block text-xs uppercase tracking-wide">$2,000,000 Cash Advance</span>
                  <span className="text-[11px] text-zinc-400 font-medium">Transferred immediately upon signing.</span>
                </div>
              </li>
              <li className="flex items-start">
                <span className="text-emerald-500 mr-2.5 mt-0.5 text-base">✓</span>
                <div>
                  <span className="font-black text-white block text-xs uppercase tracking-wide">20% Off Editorial Playlist Submissions</span>
                  <span className="text-[11px] text-zinc-400 font-medium">Skip indie follower/stream gates and save 20% on every playlist pitch.</span>
                </div>
              </li>
              <li className="flex items-start">
                <span className="text-emerald-500 mr-2.5 mt-0.5 text-base">✓</span>
                <div>
                  <span className="font-black text-white block text-xs uppercase tracking-wide">Free Radio Promo</span>
                  <span className="text-[11px] text-zinc-400 font-medium">We handle the radio stations. Your songs will dominate Pop Radio.</span>
                </div>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h2 className="text-xs font-black text-rose-400 uppercase tracking-widest border-b border-white/5 pb-2">The Catch</h2>
            <ul className="space-y-3">
              <li className="flex items-start">
                <span className="text-red-500 mr-2.5 mt-0.5 text-base">✗</span>
                <div>
                  <span className="font-black text-white block text-xs uppercase tracking-wide">8% Streaming Royalties</span>
                  <span className="text-[11px] text-zinc-400 font-medium">We keep 92% of your streaming revenue to recoup our investment.</span>
                </div>
              </li>
              <li className="flex items-start">
                <span className="text-red-500 mr-2.5 mt-0.5 text-base">✗</span>
                <div>
                  <span className="font-black text-white block text-xs uppercase tracking-wide">0% Master Ownership</span>
                  <span className="text-[11px] text-zinc-400 font-medium">We own your master recordings in perpetuity throughout the universe.</span>
                </div>
              </li>
              <li className="flex items-start">
                <span className="text-red-500 mr-2.5 mt-0.5 text-base">✗</span>
                <div>
                  <span className="font-black text-white block text-xs uppercase tracking-wide">5-Album commitment</span>
                  <span className="text-[11px] text-zinc-400 font-medium">You cannot leave the label until you deliver 5 commercially viable albums.</span>
                </div>
              </li>
            </ul>
          </div>

          <div className="bg-black/40 p-3.5 rounded-2xl border border-white/5 text-[11px] text-zinc-400 italic leading-relaxed">
            "By signing below, the Artist agrees to surrender all creative control, master rights, and the majority of streaming royalties in exchange for mainstream success and a massive cash advance."
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 bg-white/[0.01] border-t border-white/5 flex flex-col items-center">
          <button
            onClick={handleSign}
            className="w-full btn-primary py-3.5 rounded-xl text-xs font-black uppercase tracking-[0.2em] shadow-[0_0_25px_rgba(99,102,241,0.35)] hover:shadow-[0_0_35px_rgba(99,102,241,0.55)] transition-all duration-300"
          >
            Sign Contract
          </button>
          <p className="text-[9px] font-black text-rose-500/80 mt-3 uppercase tracking-[0.2em]">There is no turning back.</p>
        </div>
      </div>
    </div>
  );
};

export default ContractScreen;
