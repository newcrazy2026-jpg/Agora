import React, { useState } from 'react';
import { TourVenue } from '../../types';

interface TourStagePreviewProps {
  venue: TourVenue | null;
  tourName: string;
  posterUrl?: string | null;
  stageLayout: 'End Stage' | 'Center Stage' | 'In The Round' | 'Thrust Stage';
  stageProduction?: string;
  attendance: number;
  capacity: number;
  isPerforming?: boolean;
}

export const TourStagePreview: React.FC<TourStagePreviewProps> = ({
  venue,
  tourName,
  posterUrl,
  stageLayout,
  stageProduction = 'Basic Lighting',
  attendance,
  capacity,
  isPerforming = false
}) => {
  const [activeTab, setActiveTab] = useState<'3D View' | 'Stage View'>('Stage View');

  const soldPct = Math.min(100, Math.round((attendance / (capacity || 1)) * 100));

  return (
    <div className="w-full bg-[#0b0e14] rounded-2xl border border-white/5 overflow-hidden shadow-2xl flex flex-col">
      {/* Header */}
      <div className="px-3.5 py-2.5 border-b border-white/5 bg-[#0e121b]/90 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h3 className="text-[11px] font-black uppercase tracking-wider text-white flex items-center gap-1.5">
            <span className="truncate">Stage & Venue</span>
            {isPerforming && (
              <span className="px-1.5 py-0.5 rounded-full bg-rose-500/20 text-rose-400 border border-rose-500/30 text-[8px] font-mono font-bold animate-pulse shrink-0">
                LIVE
              </span>
            )}
          </h3>
          <p className="text-[9px] text-zinc-400 font-mono truncate">
            {venue?.name || 'Grand Arena'} • {venue?.city || 'Worldwide'}
          </p>
        </div>

        {/* View mode toggle */}
        <div className="flex bg-black/50 p-0.5 rounded-lg border border-white/10 text-[9px] font-medium shrink-0">
          <button
            onClick={() => setActiveTab('3D View')}
            className={`px-2 py-1 rounded-md transition-all ${
              activeTab === '3D View' ? 'bg-cyan-500 text-black font-bold shadow-sm' : 'text-zinc-400 hover:text-white'
            }`}
          >
            3D
          </button>
          <button
            onClick={() => setActiveTab('Stage View')}
            className={`px-2 py-1 rounded-md transition-all ${
              activeTab === 'Stage View' ? 'bg-cyan-500 text-black font-bold shadow-sm' : 'text-zinc-400 hover:text-white'
            }`}
          >
            Stage
          </button>
        </div>
      </div>

      {/* Visualizer Canvas Area */}
      <div className="relative aspect-[16/9] w-full bg-[#07090e] overflow-hidden group">
        {/* Stage Lighting & Beam FX */}
        <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-black/60 z-10 pointer-events-none" />

        {/* Lighting Rig Beams */}
        <div className="absolute top-0 inset-x-0 h-36 pointer-events-none z-10 overflow-hidden flex justify-around opacity-75">
          <div className="w-12 h-40 bg-gradient-to-b from-cyan-400/50 via-cyan-500/10 to-transparent transform -rotate-25 origin-top blur-sm animate-pulse" />
          <div className="w-14 h-44 bg-gradient-to-b from-purple-500/60 via-purple-500/10 to-transparent transform -rotate-10 origin-top blur-sm" />
          <div className="w-14 h-44 bg-gradient-to-b from-pink-500/60 via-pink-500/10 to-transparent transform rotate-10 origin-top blur-sm" />
          <div className="w-12 h-40 bg-gradient-to-b from-cyan-400/50 via-cyan-500/10 to-transparent transform rotate-25 origin-top blur-sm animate-pulse" />
        </div>

        {/* Massive Stadium LED Screen Background */}
        <div className="absolute inset-x-4 top-4 bottom-12 rounded-xl overflow-hidden border border-white/20 bg-zinc-950 flex items-center justify-center shadow-[0_0_50px_rgba(56,189,248,0.2)]">
          {posterUrl ? (
            <img src={posterUrl} alt="Tour LED Visuals" className="w-full h-full object-cover filter brightness-90 contrast-125" />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-indigo-950 via-purple-900 to-black flex flex-col items-center justify-center p-4 text-center relative overflow-hidden">
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(56,189,248,0.3)_0%,transparent_70%)] animate-pulse" />
              <p className="text-[9px] font-mono tracking-[0.3em] text-cyan-400 uppercase font-bold z-10">WORLD TOUR 2026</p>
              <h2 className="text-lg font-black italic tracking-tighter uppercase text-white drop-shadow-[0_0_25px_rgba(255,255,255,0.8)] z-10 my-0.5 truncate max-w-full px-2">
                {tourName}
              </h2>
              <p className="text-[8px] font-mono uppercase tracking-widest text-zinc-300 z-10">{stageProduction}</p>
            </div>
          )}

          {/* Scanline Overlay on LED screen */}
          <div className="absolute inset-0 bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.35)_50%)] bg-[length:100%_4px] pointer-events-none opacity-40" />
        </div>

        {/* Elevated Concert Stage Deck */}
        <div className="absolute inset-x-6 bottom-5 h-10 bg-gradient-to-t from-zinc-900 to-zinc-800 border-t-2 border-cyan-400/80 rounded-t-lg z-20 flex items-center justify-center shadow-[0_-10px_30px_rgba(6,182,212,0.3)]">
          {/* Stage Glow Floor */}
          <div className="w-32 h-1 bg-cyan-400 shadow-[0_0_15px_#22d3ee] rounded-full" />
          {/* Stage Layout Identifier */}
          <span className="absolute right-3 text-[8px] font-mono uppercase text-zinc-400 tracking-wider">
            {stageLayout}
          </span>
        </div>

        {/* Animated Silhouette Stadium Audience */}
        <div className="absolute inset-x-0 bottom-0 h-8 z-30 flex items-end justify-between px-2 pointer-events-none opacity-90">
          {Array.from({ length: 24 }).map((_, i) => (
            <div key={i} className="flex flex-col items-center">
              {i % 3 === 0 && (
                <div
                  className="w-1 h-1 rounded-full bg-white shadow-[0_0_8px_#ffffff] mb-0.5 animate-pulse"
                  style={{ animationDelay: `${(i * 120) % 1500}ms` }}
                />
              )}
              <div
                className="w-2.5 bg-black rounded-t-full"
                style={{ height: `${14 + ((i * 7) % 12)}px` }}
              />
            </div>
          ))}
        </div>
      </div>

      {/* Capacity Overview Bar matching mockup */}
      <div className="p-3.5 bg-[#090b10] border-t border-white/5 space-y-1.5">
        <div className="flex items-center justify-between text-[11px]">
          <span className="text-zinc-400 font-mono text-[10px] font-medium">Capacity</span>
          <div className="flex items-center gap-1.5">
            <span className={`font-mono text-[11px] font-bold ${soldPct >= 95 ? 'text-emerald-400' : 'text-cyan-400'}`}>
              {soldPct}% Sold
            </span>
            <span className="text-zinc-500 font-mono text-[10px]">
              ({attendance.toLocaleString()} / {capacity.toLocaleString()})
            </span>
          </div>
        </div>

        <div className="w-full h-1.5 bg-zinc-900 rounded-full overflow-hidden border border-white/5">
          <div
            className={`h-full transition-all duration-700 rounded-full ${
              soldPct >= 95
                ? 'bg-gradient-to-r from-emerald-500 to-teal-400 shadow-[0_0_10px_rgba(16,185,129,0.5)]'
                : 'bg-gradient-to-r from-cyan-500 to-blue-500 shadow-[0_0_10px_rgba(6,182,212,0.5)]'
            }`}
            style={{ width: `${soldPct}%` }}
          />
        </div>
      </div>
    </div>
  );
};

export default TourStagePreview;
