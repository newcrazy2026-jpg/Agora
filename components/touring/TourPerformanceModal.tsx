import React, { useState, useEffect } from 'react';
import { TourShow, Tour, ArtistProfile, Song } from '../../types';
import { Icons } from '../../constants';

interface TourPerformanceModalProps {
  show: TourShow;
  tour: Tour;
  artist: ArtistProfile;
  onFinishShow: (updatedShow: TourShow, artistProfit: number) => void;
  onClose: () => void;
}

export const TourPerformanceModal: React.FC<TourPerformanceModalProps> = ({
  show,
  tour,
  artist,
  onFinishShow,
  onClose
}) => {
  const [currentSongIdx, setCurrentSongIdx] = useState(0);
  const [crowdDecibels, setCrowdDecibels] = useState(95);
  const [isPlaying, setIsPlaying] = useState(true);
  const [fanReactions, setFanReactions] = useState<string[]>([]);
  const [isCompleted, setIsCompleted] = useState(false);

  // Derive songs in the setlist
  const setlistSongs = (tour.setlist || [])
    .map(id => (artist.songs || []).find(s => s.id === id))
    .filter(Boolean) as Song[];

  const songsToPerform = setlistSongs.length > 0 ? setlistSongs : (artist.songs || []).slice(0, 5);

  const FAN_COMMENTS = [
    'THAT OPENING CHORD LITERALLY GAVE ME CHILLS! 😭🔥',
    'THE WHOLE STADIUM IS SINGING EVERY SINGLE WORD!',
    'THOSE LASER VISUALS ARE INSANE! BEST TOUR EVER!',
    'I LOST MY VOICE ON THE CHORUS AHHHHH 🎤✨',
    'The vocal control tonight is out of this world!',
    'EVERY PHONE LIGHT IS IN THE AIR RIGHT NOW 📱✨',
    'Can’t believe I got front row for this masterpiece!'
  ];

  useEffect(() => {
    if (!isPlaying || isCompleted) return;

    const timer = setInterval(() => {
      setCrowdDecibels(prev => Math.min(128, Math.max(90, prev + Math.floor(Math.random() * 9) - 3)));
      
      // Random reaction
      if (Math.random() > 0.4) {
        const randComment = FAN_COMMENTS[Math.floor(Math.random() * FAN_COMMENTS.length)];
        setFanReactions(prev => [randComment, ...prev.slice(0, 4)]);
      }

      // Progress song
      setCurrentSongIdx(prev => {
        if (prev + 1 >= songsToPerform.length) {
          setIsPlaying(false);
          setIsCompleted(true);
          return prev;
        }
        return prev + 1;
      });
    }, 1800);

    return () => clearInterval(timer);
  }, [isPlaying, isCompleted, songsToPerform.length]);

  const handleCompleteAndSettle = () => {
    // Calculate final settled finances
    const ticketGross = show.ticketGross || (show.revenue * 1.35);
    const merchGross = show.merchGross || Math.floor(show.attendance * 7.5);
    const venueMerchCut = Math.floor(merchGross * 0.20);
    const promoterCut = Math.floor(ticketGross * 0.12);
    const productionCosts = show.productionCosts || 25000;
    const taxDeductions = Math.floor((ticketGross + merchGross - venueMerchCut - promoterCut - productionCosts) * 0.08);

    const netArtistProfit = Math.max(
      1000,
      ticketGross + merchGross - venueMerchCut - promoterCut - productionCosts - taxDeductions
    );

    const updatedShow: TourShow = {
      ...show,
      status: 'Completed',
      revenue: netArtistProfit,
      ticketGross,
      merchGross,
      venueMerchCut,
      promoterCut,
      productionCosts,
      taxDeductions,
      performanceRating: Math.floor(88 + Math.random() * 12),
      vocalHealthOnShow: Math.max(65, (artist.vocalHealth || 90) - 5)
    };

    onFinishShow(updatedShow, netArtistProfit);
  };

  const currentSong = songsToPerform[currentSongIdx];
  const progressPct = Math.round(((currentSongIdx + (isCompleted ? 1 : 0)) / songsToPerform.length) * 100);

  return (
    <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-xl flex items-center justify-center p-3">
      <div className="w-full max-w-[400px] bg-[#0b0e16] border border-white/10 rounded-3xl overflow-hidden shadow-[0_0_80px_rgba(0,0,0,0.9)] flex flex-col max-h-[90vh]">
        {/* Top Header */}
        <div className="px-4 py-3 border-b border-white/10 bg-[#0e121e] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-ping shrink-0" />
            <h3 className="text-[11px] font-black uppercase tracking-wider text-white font-mono truncate">
              LIVE • {show.venueName} ({show.city})
            </h3>
          </div>
          <button
            onClick={onClose}
            className="w-7 h-7 rounded-full bg-zinc-900 border border-white/10 text-zinc-400 hover:text-white flex items-center justify-center shrink-0 text-xs"
          >
            ✕
          </button>
        </div>

        {/* Stage & Atmosphere Simulation Canvas */}
        <div className="relative aspect-[16/10] w-full bg-[#05070d] overflow-hidden border-b border-white/5 flex flex-col justify-between p-3.5">
          {/* Lighting effects */}
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(56,189,248,0.35)_0%,transparent_70%)] animate-pulse pointer-events-none" />
          <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black via-black/40 to-transparent pointer-events-none z-10" />

          {/* Decibel Meter Widget */}
          <div className="relative z-20 flex items-center justify-between gap-2">
            <div className="px-2.5 py-1 rounded-xl bg-black/60 backdrop-blur-md border border-white/15 flex items-center gap-2">
              <Icons.Volume2 size={13} className="text-cyan-400 shrink-0" />
              <div>
                <p className="text-[8px] font-mono text-zinc-400 uppercase">Noise</p>
                <p className="text-[10px] font-mono font-bold text-white">
                  {crowdDecibels} dB <span className="text-rose-400 font-bold">({crowdDecibels > 115 ? 'DEAFENING' : 'ELECTRIC'})</span>
                </p>
              </div>
            </div>

            <div className="px-2.5 py-1 rounded-xl bg-black/60 backdrop-blur-md border border-white/15 text-right font-mono">
              <p className="text-[8px] text-zinc-400 uppercase">Attendance</p>
              <p className="text-[10px] font-bold text-emerald-400">{show.attendance.toLocaleString()}</p>
            </div>
          </div>

          {/* Main Visualizer Focus */}
          <div className="relative z-20 text-center space-y-1 py-2">
            <p className="text-[9px] font-mono uppercase tracking-[0.2em] text-cyan-400">
              NOW PERFORMING ({currentSongIdx + 1} / {songsToPerform.length})
            </p>
            <h2 className="text-xl font-black italic tracking-tight uppercase text-white drop-shadow-[0_0_30px_rgba(255,255,255,0.7)] truncate px-2">
              {currentSong?.title || 'Concert Anthem'}
            </h2>
            <p className="text-[10px] text-zinc-400 font-mono truncate px-2">
              {tour.stageLayout || 'End Stage'} • {tour.stageProduction || 'LED Visual Wall'}
            </p>
          </div>

          {/* Live Fan Reactions Stream */}
          <div className="relative z-20 flex flex-wrap gap-1.5 overflow-hidden h-7">
            {fanReactions.map((reaction, i) => (
              <span
                key={i}
                className="px-2.5 py-0.5 rounded-full bg-white/10 backdrop-blur-md border border-white/15 text-[9px] font-bold text-white shadow-lg animate-in fade-in slide-in-from-bottom-2 truncate max-w-full"
              >
                💬 {reaction}
              </span>
            ))}
          </div>
        </div>

        {/* Progress & Financial Settlement Area */}
        <div className="p-4 bg-[#090b12] flex-1 overflow-y-auto custom-scroll space-y-4">
          {/* Setlist Progress Bar */}
          <div className="space-y-1.5">
            <div className="flex justify-between text-[11px] font-mono">
              <span className="text-zinc-400">Setlist Progression</span>
              <span className="text-cyan-400 font-bold">{progressPct}%</span>
            </div>
            <div className="w-full h-2 bg-zinc-950 rounded-full overflow-hidden border border-white/10">
              <div
                className="h-full bg-gradient-to-r from-cyan-500 via-purple-500 to-emerald-400 transition-all duration-500"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          {/* Settled Boxscore Breakdown (if completed) */}
          {isCompleted && (
            <div className="p-3.5 rounded-2xl bg-black/40 border border-emerald-500/20 space-y-3 animate-in fade-in">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 font-mono flex items-center gap-1.5">
                  <Icons.CheckCircle size={12} /> Settlement Complete
                </h4>
                <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 font-mono text-[9px] font-bold border border-emerald-500/20 shrink-0">
                  SOLD OUT
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs font-mono">
                <div>
                  <p className="text-[9px] text-zinc-500 uppercase">Gross Tickets</p>
                  <p className="text-white font-bold">${Math.floor(show.revenue * 1.35).toLocaleString()}</p>
                </div>
                <div>
                  <p className="text-[9px] text-zinc-500 uppercase">Merch Gross</p>
                  <p className="text-white font-bold">${Math.floor(show.attendance * 7.5).toLocaleString()}</p>
                </div>
                <div>
                  <p className="text-[9px] text-zinc-500 uppercase">Production & Cuts</p>
                  <p className="text-rose-400 font-bold">-${Math.floor(show.revenue * 0.35).toLocaleString()}</p>
                </div>
                <div>
                  <p className="text-[9px] text-emerald-400 uppercase">Net Artist Profit</p>
                  <p className="text-emerald-400 font-black text-sm">${show.revenue.toLocaleString()}</p>
                </div>
              </div>
            </div>
          )}

          {/* Bottom Action Controls */}
          <div className="flex items-center justify-end gap-2 pt-1">
            {!isCompleted ? (
              <button
                onClick={() => {
                  setCurrentSongIdx(songsToPerform.length - 1);
                  setIsCompleted(true);
                  setIsPlaying(false);
                }}
                className="w-full px-4 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-300 text-xs font-mono font-bold"
              >
                Fast-Forward Encore ⏭
              </button>
            ) : (
              <button
                onClick={handleCompleteAndSettle}
                className="w-full px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 text-black text-[11px] font-black uppercase tracking-wider font-mono shadow-[0_0_25px_rgba(16,185,129,0.4)]"
              >
                Accept Settle Funds & Post Boxscore ✓
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default TourPerformanceModal;
