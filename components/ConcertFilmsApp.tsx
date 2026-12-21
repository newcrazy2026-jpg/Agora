import React from 'react';
import { Film } from 'lucide-react';
import { ArtistProfile } from '../types';
import { Icons } from '../constants';
import ConcertFilmHub from './touring/ConcertFilmHub';
import { formatFilmMoney } from './touring/concertFilmUtils';

interface ConcertFilmsAppProps {
  artist: ArtistProfile;
  onUpdateArtist: (updated: ArtistProfile) => void;
  onBack: () => void;
}

const ConcertFilmsApp: React.FC<ConcertFilmsAppProps> = ({ artist, onUpdateArtist, onBack }) => {
  return (
    <div className="h-full w-full bg-black flex justify-center overflow-hidden">
      <div className="h-full w-full max-w-[430px] mx-auto bg-[#050608] text-white flex flex-col overflow-hidden font-sans relative border-x border-white/10 shadow-2xl">
        <header className="px-4 py-3 border-b border-white/[0.08] bg-[#08090d] z-30 shrink-0 flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onBack}
              className="w-11 h-11 rounded-full bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 flex items-center justify-center text-zinc-300 hover:text-white transition-colors shrink-0"
              aria-label="Back to Touring Suite"
            >
              <Icons.ArrowLeft size={16} />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-[0.18em] text-[#D4A853]">
                <Film size={11} />
                <span>Theatrical &amp; Streaming</span>
              </div>
              <h1 className="font-serif text-lg font-semibold tracking-tight text-[#F4F4F0] truncate leading-tight">
                Concert Films
              </h1>
            </div>
          </div>

          <div className="text-right shrink-0">
            <p className="text-[9px] font-mono uppercase tracking-wider text-zinc-500">Cash</p>
            <p className="text-xs font-bold text-emerald-400 tabular-nums">
              {formatFilmMoney(artist.stats.money)}
            </p>
          </div>
        </header>

        <ConcertFilmHub artist={artist} onUpdateArtist={onUpdateArtist} />
      </div>
    </div>
  );
};

export default ConcertFilmsApp;
