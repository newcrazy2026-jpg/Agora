import React, { useState, useMemo } from 'react';
import { ArtistProfile } from '../types';
import { Icons } from '../constants';
import {
  APPLE_MUSIC_REGIONS,
  APPLE_MUSIC_GENRES,
  AppleMusicRegion,
  AppleMusicGenreFilter,
  generateAppleMusicChartData,
} from '../src/utils/appleMusicCharts';
import { ChevronLeft, ChevronDown, ArrowUp, ArrowDown, Disc3, Play } from 'lucide-react';

interface AppleMusicChartsAppProps {
  artist: ArtistProfile;
  onBack: () => void;
}

const AppleMusicChartsApp: React.FC<AppleMusicChartsAppProps> = ({ artist, onBack }) => {
  const [chartType, setChartType] = useState<'songs' | 'albums'>('songs');
  const [selectedRegion, setSelectedRegion] = useState<AppleMusicRegion>('Global');
  const [selectedGenre, setSelectedGenre] = useState<AppleMusicGenreFilter>('All');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [regionMenuOpen, setRegionMenuOpen] = useState(false);

  const chartEntries = useMemo(() => {
    return generateAppleMusicChartData({
      artist,
      chartType,
      region: selectedRegion,
      genre: selectedGenre,
    });
  }, [artist, chartType, selectedRegion, selectedGenre]);

  const topEntry = chartEntries[0] || null;
  const playerEntry = useMemo(() => chartEntries.find(e => e.isPlayer) || null, [chartEntries]);

  const heroTitle = useMemo(() => {
    const noun = chartType === 'albums' ? 'Top Albums' : 'Top 100';
    if (selectedGenre !== 'All') return `${selectedGenre}`;
    return `${noun}: ${selectedRegion}`;
  }, [chartType, selectedRegion, selectedGenre]);

  const heroSubtitle = useMemo(() => {
    const noun = chartType === 'albums' ? 'Top Albums' : 'Top Songs';
    if (selectedGenre !== 'All') return `Apple Music ${selectedRegion} · ${noun}`;
    return `Apple Music · Daily ${noun}`;
  }, [chartType, selectedRegion, selectedGenre]);

  const renderRankDelta = (rank: number, lastRank: number | null) => {
    if (lastRank === null) {
      return <span className="w-2 h-2 rounded-full bg-[#fa243c] inline-block" title="New entry" />;
    }
    if (lastRank > rank) {
      return (
        <span className="flex items-center gap-0.5 text-[9px] font-semibold text-emerald-400 tabular-nums">
          <ArrowUp className="w-2.5 h-2.5 stroke-[2.5]" />
          {lastRank - rank}
        </span>
      );
    }
    if (lastRank < rank) {
      return (
        <span className="flex items-center gap-0.5 text-[9px] font-semibold text-[#ff453a] tabular-nums">
          <ArrowDown className="w-2.5 h-2.5 stroke-[2.5]" />
          {rank - lastRank}
        </span>
      );
    }
    return <span className="text-[10px] font-medium text-white/30">–</span>;
  };

  return (
    <div className="h-full w-full bg-black text-white flex flex-col overflow-hidden font-sans select-none">
      {/* Mobile Black Glassy Apple Music Frame */}
      <div className="flex-1 w-full max-w-[430px] mx-auto bg-[#050507] flex flex-col relative overflow-hidden border-x border-white/[0.08]">
        {/* Ambient Liquid Glass Glow */}
        <div
          className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[420px] h-[340px] rounded-full opacity-45 blur-[90px]"
          style={{
            background:
              selectedGenre === 'K-Pop'
                ? 'radial-gradient(circle, rgba(236,72,153,0.65) 0%, rgba(168,85,247,0.28) 55%, rgba(0,0,0,0) 100%)'
                : selectedGenre === 'Country'
                ? 'radial-gradient(circle, rgba(245,158,11,0.5) 0%, rgba(250,36,60,0.3) 55%, rgba(0,0,0,0) 100%)'
                : selectedGenre === 'Alternative' || selectedGenre === 'Rock'
                ? 'radial-gradient(circle, rgba(59,130,246,0.45) 0%, rgba(250,36,60,0.28) 55%, rgba(0,0,0,0) 100%)'
                : 'radial-gradient(circle, rgba(250,36,60,0.62) 0%, rgba(127,29,29,0.26) 55%, rgba(0,0,0,0) 100%)',
          }}
        />
        {topEntry?.coverArt && (
          <img
            src={topEntry.coverArt}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className="pointer-events-none absolute top-0 inset-x-0 w-full h-[290px] object-cover opacity-[0.18] blur-3xl scale-125"
          />
        )}

        {/* Frosted Glass Sticky Navigation Header */}
        <header className="relative z-40 shrink-0 px-3 pt-2.5 pb-2.5 bg-black/50 backdrop-blur-2xl border-b border-white/[0.1]">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={onBack}
              className="min-h-[40px] px-2 -ml-1 rounded-full flex items-center gap-0.5 text-[#fa243c] hover:bg-white/[0.06] active:scale-95 transition cursor-pointer shrink-0"
              aria-label="Back"
            >
              <ChevronLeft className="w-5 h-5 stroke-[2.5]" />
              <span className="text-[15px] font-medium tracking-tight">Back</span>
            </button>

            <div className="flex items-center gap-1.5 shrink-0">
              <span className="w-5 h-5 rounded-[6px] bg-gradient-to-b from-[#ff5c72] to-[#fa243c] text-white flex items-center justify-center shadow-lg shadow-[#fa243c]/30">
                <Icons.AppleNote size={12} />
              </span>
              <span className="text-[15px] font-semibold tracking-tight text-white">
                Charts
              </span>
            </div>

            {/* Region Picker (Global, USA, UK, Canada ONLY) */}
            <div className="relative shrink-0">
              <button
                type="button"
                onClick={() => setRegionMenuOpen(v => !v)}
                className="min-h-[34px] px-3 rounded-full bg-white/[0.09] hover:bg-white/[0.14] border border-white/[0.14] backdrop-blur-xl text-white text-[12px] font-semibold flex items-center gap-1 transition cursor-pointer"
              >
                <span>{selectedRegion}</span>
                <ChevronDown className="w-3.5 h-3.5 text-white/70" />
              </button>

              {regionMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setRegionMenuOpen(false)}
                  />
                  <div className="absolute right-0 top-full mt-2 w-36 rounded-2xl bg-[#18181b]/90 backdrop-blur-2xl border border-white/[0.15] shadow-2xl py-1.5 z-50 overflow-hidden">
                    {APPLE_MUSIC_REGIONS.map(region => {
                      const active = selectedRegion === region;
                      return (
                        <button
                          key={region}
                          type="button"
                          onClick={() => {
                            setSelectedRegion(region);
                            setRegionMenuOpen(false);
                            setExpandedId(null);
                          }}
                          className={`w-full px-3.5 py-2.5 text-left text-[13px] flex items-center justify-between transition cursor-pointer ${
                            active
                              ? 'text-[#fa243c] font-semibold bg-white/[0.08]'
                              : 'text-white/90 hover:bg-white/[0.06]'
                          }`}
                        >
                          <span>{region}</span>
                          {active && <span className="w-1.5 h-1.5 rounded-full bg-[#fa243c]" />}
                        </button>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          </div>

          {/* iOS Glassy Songs / Albums Segmented Control */}
          <div className="mt-2.5 p-1 rounded-xl bg-white/[0.07] border border-white/[0.1] grid grid-cols-2 gap-1">
            {(['songs', 'albums'] as const).map(type => {
              const active = chartType === type;
              return (
                <button
                  key={type}
                  type="button"
                  onClick={() => {
                    setChartType(type);
                    setExpandedId(null);
                  }}
                  className={`py-1.5 rounded-[9px] text-[13px] font-semibold transition-all cursor-pointer ${
                    active
                      ? 'bg-white/[0.18] text-white shadow-sm border border-white/[0.14]'
                      : 'text-white/55 hover:text-white/85'
                  }`}
                >
                  {type === 'songs' ? 'Songs' : 'Albums'}
                </button>
              );
            })}
          </div>

          {/* Genre Charts Strip (for BOTH Songs and Albums) */}
          <div className="mt-2.5 flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {APPLE_MUSIC_GENRES.map(genre => {
              const active = selectedGenre === genre;
              return (
                <button
                  key={genre}
                  type="button"
                  onClick={() => {
                    setSelectedGenre(genre);
                    setExpandedId(null);
                  }}
                  className={`px-3 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap shrink-0 transition-all border cursor-pointer ${
                    active
                      ? 'bg-[#fa243c] border-[#fa243c] text-white shadow-md shadow-[#fa243c]/25'
                      : 'bg-white/[0.06] border-white/[0.1] text-white/70 hover:bg-white/[0.11] hover:text-white'
                  }`}
                >
                  {genre}
                </button>
              );
            })}
          </div>
        </header>

        {/* Scrollable Glassy Chart Body */}
        <div className="relative z-10 flex-1 overflow-y-auto px-3.5 pt-4 pb-8 space-y-4">
          {/* Hero Glass Card */}
          <div className="rounded-3xl bg-white/[0.06] backdrop-blur-2xl border border-white/[0.12] p-4 shadow-2xl">
            <div className="flex items-end justify-between gap-3">
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-semibold uppercase tracking-widest text-[#ff5c72]">
                  {selectedRegion}
                </p>
                <h1 className="text-[28px] font-bold tracking-tight leading-tight text-white truncate mt-0.5">
                  {heroTitle}
                </h1>
                <p className="text-[12px] text-white/60 mt-1 truncate">
                  {heroSubtitle}
                </p>
                {playerEntry && (
                  <div className="mt-2.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#fa243c]/20 border border-[#fa243c]/40 text-[11px] font-semibold text-[#ff7b8d]">
                    <span>Your Peak: #{playerEntry.rank}</span>
                    <span className="text-white/40">·</span>
                    <span className="truncate max-w-[140px] text-white/90">{playerEntry.title}</span>
                  </div>
                )}
              </div>

              {topEntry?.coverArt && (
                <div className="w-[82px] h-[82px] rounded-2xl overflow-hidden shrink-0 border border-white/[0.16] shadow-xl relative">
                  <img
                    src={topEntry.coverArt}
                    alt={topEntry.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent flex items-end justify-end p-1.5">
                    <span className="w-6 h-6 rounded-full bg-black/55 backdrop-blur-md border border-white/20 flex items-center justify-center">
                      <Play className="w-3 h-3 text-white fill-white ml-0.5" />
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Top 3 Podium Glass Cards */}
          {chartEntries.length >= 3 && (
            <div className="grid grid-cols-3 gap-2">
              {chartEntries.slice(0, 3).map(item => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setExpandedId(prev => (prev === item.id ? null : item.id))}
                  className={`rounded-2xl p-2 bg-white/[0.05] hover:bg-white/[0.09] backdrop-blur-xl border text-left transition cursor-pointer ${
                    item.isPlayer ? 'border-[#fa243c]/60 ring-1 ring-[#fa243c]/30' : 'border-white/[0.1]'
                  }`}
                >
                  <div className="aspect-square w-full rounded-xl overflow-hidden bg-zinc-900 border border-white/[0.1] relative">
                    {item.coverArt ? (
                      <img
                        src={item.coverArt}
                        alt={item.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-white/30">
                        <Disc3 className="w-6 h-6" />
                      </div>
                    )}
                    <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded-md bg-black/65 backdrop-blur-md text-[10px] font-bold text-white border border-white/15">
                      #{item.rank}
                    </span>
                  </div>
                  <p className="text-[11px] font-semibold text-white truncate mt-1.5 leading-tight">
                    {item.title}
                  </p>
                  <p className="text-[10px] text-white/55 truncate leading-tight mt-0.5">
                    {item.artistName}
                  </p>
                </button>
              ))}
            </div>
          )}

          {/* Chart List Container (NO STREAMS SHOWN — Authentic Apple Music) */}
          <div className="rounded-3xl bg-white/[0.04] backdrop-blur-2xl border border-white/[0.1] overflow-hidden divide-y divide-white/[0.07]">
            {chartEntries.length === 0 ? (
              <div className="py-12 px-6 text-center text-white/50 text-sm">
                No chart entries available for this selection yet.
              </div>
            ) : (
              chartEntries.map(entry => {
                const isExpanded = expandedId === entry.id;
                return (
                  <div
                    key={entry.id}
                    className={`transition-colors ${
                      entry.isPlayer ? 'bg-[#fa243c]/[0.12]' : 'hover:bg-white/[0.04]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setExpandedId(prev => (prev === entry.id ? null : entry.id))}
                      className="w-full px-3.5 py-2.5 flex items-center gap-3 text-left cursor-pointer"
                    >
                      {/* Rank & movement indicator */}
                      <div className="w-7 flex flex-col items-center justify-center shrink-0">
                        <span
                          className={`text-[15px] font-semibold tabular-nums leading-none ${
                            entry.isPlayer ? 'text-[#ff5c72]' : 'text-white/90'
                          }`}
                        >
                          {entry.rank}
                        </span>
                        <div className="mt-1 h-3 flex items-center justify-center">
                          {renderRankDelta(entry.rank, entry.lastRank)}
                        </div>
                      </div>

                      {/* Artwork */}
                      <div className="w-12 h-12 rounded-[10px] overflow-hidden bg-zinc-900 border border-white/[0.12] shrink-0 shadow-md">
                        {entry.coverArt ? (
                          <img
                            src={entry.coverArt}
                            alt={entry.title}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-white/30">
                            <Disc3 className="w-5 h-5" />
                          </div>
                        )}
                      </div>

                      {/* Title & Artist (NO stream count) */}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <p className="text-[14px] font-semibold text-white truncate leading-snug">
                            {entry.title}
                          </p>
                          {entry.isPlayer && (
                            <span className="px-1.5 py-0.5 rounded bg-[#fa243c] text-[8px] font-bold uppercase tracking-wider text-white shrink-0">
                              You
                            </span>
                          )}
                        </div>
                        <p className="text-[12px] text-white/55 truncate leading-snug">
                          {entry.artistName}
                        </p>
                      </div>

                      {/* Subtle genre/audio chevron */}
                      <ChevronDown
                        className={`w-4 h-4 text-white/30 shrink-0 transition-transform ${
                          isExpanded ? 'rotate-180 text-[#fa243c]' : ''
                        }`}
                      />
                    </button>

                    {/* Expanded Metadata Drawer — Chart Facts ONLY, ZERO Streams */}
                    {isExpanded && (
                      <div className="px-4 pb-3 pt-1 flex items-center justify-between gap-2 text-[11px] bg-black/25 border-t border-white/[0.06]">
                        <div className="flex items-center gap-4 text-white/75">
                          <div>
                            <span className="text-white/40 block text-[9px] uppercase tracking-wider">Previous</span>
                            <span className="font-semibold tabular-nums">
                              {entry.lastRank !== null ? `#${entry.lastRank}` : 'New'}
                            </span>
                          </div>
                          <div>
                            <span className="text-white/40 block text-[9px] uppercase tracking-wider">Peak</span>
                            <span className="font-semibold tabular-nums text-white">#{entry.peak}</span>
                          </div>
                          <div>
                            <span className="text-white/40 block text-[9px] uppercase tracking-wider">Genre</span>
                            <span className="font-semibold text-white">{entry.genre || 'Pop'}</span>
                          </div>
                        </div>
                        <span className="px-2 py-0.5 rounded-md bg-white/[0.08] border border-white/[0.12] text-[9px] font-semibold tracking-wide text-white/75 shrink-0">
                          {entry.audioBadge || 'Lossless'}
                        </span>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AppleMusicChartsApp;
