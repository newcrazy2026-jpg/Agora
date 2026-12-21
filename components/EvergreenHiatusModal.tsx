import React, { useState, useMemo, useEffect, useRef } from 'react';
import { ArtistProfile, Song, Tweet } from '../types';
import { 
  getSongEvergreenInfo, 
  getArtistEvergreenSummary, 
  HIATUS_PRESETS, 
  HiatusPreset, 
  generateHiatusReturnTweet,
  SongEvergreenInfo
} from '../src/utils/evergreenCatalog';
import { 
  TreePine, 
  Sparkles, 
  Calendar, 
  Coffee, 
  Heart, 
  Zap, 
  TrendingUp, 
  DollarSign, 
  CheckCircle2, 
  Play, 
  Pause, 
  X, 
  ArrowRight, 
  ShieldCheck, 
  Music, 
  Award, 
  Flame, 
  FastForward,
  ChevronRight,
  Info,
  SunMedium,
  Check
} from 'lucide-react';
import { MONTHS } from '../constants';

interface EvergreenHiatusModalProps {
  artist: ArtistProfile;
  isOpen?: boolean;
  onClose: () => void;
  onUpdateArtist: (updated: ArtistProfile) => void;
  onFastForwardHiatus?: (
    days: number, 
    hiatusType: string, 
    onProgress?: (current: number, total: number, profile: ArtistProfile) => void
  ) => Promise<ArtistProfile | null>;
  initialTab?: 'catalog' | 'hiatus' | 'evergreen';
}

export const EvergreenHiatusModal: React.FC<EvergreenHiatusModalProps> = ({
  artist,
  isOpen = true,
  onClose,
  onUpdateArtist,
  onFastForwardHiatus,
  initialTab = 'evergreen'
}) => {
  if (!isOpen) return null;

  const [activeTab, setActiveTab] = useState<'evergreen' | 'hiatus'>(initialTab === 'hiatus' ? 'hiatus' : 'evergreen');
  const [selectedPreset, setSelectedPreset] = useState<HiatusPreset>(HIATUS_PRESETS[1]); // Default 1 month
  const [customDays, setCustomDays] = useState<number>(30);
  const [isCustom, setIsCustom] = useState<boolean>(false);
  const [filterGenre, setFilterGenre] = useState<string>('all');
  const [hiatusError, setHiatusError] = useState<string | null>(null);

  // Simulation running state
  const [isSimulating, setIsSimulating] = useState<boolean>(false);
  const [simDaysCompleted, setSimDaysCompleted] = useState<number>(0);
  const [simTotalDays, setSimTotalDays] = useState<number>(0);
  const [simAccumulatedStreams, setSimAccumulatedStreams] = useState<number>(0);
  const [simAccumulatedRoyalties, setSimAccumulatedRoyalties] = useState<number>(0);
  const [simProfile, setSimProfile] = useState<ArtistProfile>(artist);
  const [simCompleted, setSimCompleted] = useState<boolean>(false);
  const [completedReport, setCompletedReport] = useState<{
    days: number;
    streams: number;
    royalties: number;
    presetName: string;
    newLoyalty: number;
    newSatisfaction: number;
  } | null>(null);

  const evergreenSummary = useMemo(() => getArtistEvergreenSummary(artist), [artist]);

  const releasedSongs = useMemo(() => {
    return (artist.songs || []).filter(s => s.status === 'Released');
  }, [artist.songs]);

  const songsWithEvergreen = useMemo(() => {
    return releasedSongs.map(s => ({
      song: s,
      info: getSongEvergreenInfo(s)
    })).sort((a, b) => {
      // Evergreen songs first, sorted by stream floor, then by progress to gold
      if (a.info.isEvergreen && !b.info.isEvergreen) return -1;
      if (!a.info.isEvergreen && b.info.isEvergreen) return 1;
      if (a.info.isEvergreen && b.info.isEvergreen) {
        return b.info.streamFloor - a.info.streamFloor;
      }
      return b.info.totalStreams - a.info.totalStreams;
    });
  }, [releasedSongs]);

  const filteredSongsList = useMemo(() => {
    if (filterGenre === 'all') return songsWithEvergreen;
    if (filterGenre === 'evergreen_only') return songsWithEvergreen.filter(item => item.info.isEvergreen);
    return songsWithEvergreen.filter(item => item.song.genre === filterGenre);
  }, [songsWithEvergreen, filterGenre]);

  const effectiveDays = isCustom ? customDays : selectedPreset.durationDays;
  const projectedStreams = evergreenSummary.totalDailyGuaranteedStreams * effectiveDays;
  const projectedRoyalties = evergreenSummary.totalDailyPassiveRoyalties * effectiveDays;

  const formatCompact = (num: number) => {
    if (num >= 1000000000) return (num / 1000000000).toFixed(1).replace(/\.0$/, '') + 'B';
    if (num >= 1000000) return (num / 1000000).toFixed(1).replace(/\.0$/, '') + 'M';
    if (num >= 1000) return (num / 1000).toFixed(0) + 'K';
    return num.toLocaleString();
  };

  const formatCurrency = (num: number) => {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(num);
  };

  const getTierColor = (tier: string | null) => {
    if (tier === 'Diamond') return 'from-cyan-400 to-blue-500 text-cyan-200 border-cyan-400/40 bg-cyan-500/10';
    if (tier === 'Multi-Platinum') return 'from-purple-400 to-pink-500 text-purple-200 border-purple-400/40 bg-purple-500/10';
    if (tier === 'Platinum') return 'from-zinc-200 to-slate-400 text-zinc-100 border-zinc-300/40 bg-zinc-500/10';
    if (tier === 'Gold') return 'from-amber-300 to-yellow-500 text-amber-200 border-amber-400/40 bg-amber-500/10';
    return 'border-zinc-800 text-zinc-400 bg-zinc-900';
  };

  // Launch Hiatus simulation
  const handleStartHiatus = async () => {
    setHiatusError(null);
    if (!onFastForwardHiatus) {
      setHiatusError("Fast-forward engine not initialized.");
      return;
    }

    const totalToRun = effectiveDays;
    const presetLabel = isCustom ? `${customDays}-Day Custom Retreat` : selectedPreset.name;

    setIsSimulating(true);
    setSimDaysCompleted(0);
    setSimTotalDays(totalToRun);
    setSimAccumulatedStreams(0);
    setSimAccumulatedRoyalties(0);
    setSimCompleted(false);

    const initialStreams = artist.stats.streams;
    const initialMoney = artist.stats.money;

    try {
      const finalProfile = await onFastForwardHiatus(
        totalToRun,
        presetLabel,
        (current, total, progressProfile) => {
          setSimDaysCompleted(current);
          setSimTotalDays(total);
          setSimProfile(progressProfile);
          const streamsGained = Math.max(0, progressProfile.stats.streams - initialStreams);
          const royaltiesGained = Math.max(0, progressProfile.stats.money - initialMoney);
          setSimAccumulatedStreams(streamsGained);
          setSimAccumulatedRoyalties(royaltiesGained);
        }
      );

      if (finalProfile) {
        const finalStreamsGained = Math.max(0, finalProfile.stats.streams - initialStreams);
        const finalRoyaltiesGained = Math.max(0, finalProfile.stats.money - initialMoney);

        // Generate return tweet
        const returnTweet = generateHiatusReturnTweet(
          finalProfile,
          totalToRun,
          finalStreamsGained,
          finalRoyaltiesGained,
          presetLabel
        );

        const updatedWithTweet = {
          ...finalProfile,
          tweets: [returnTweet, ...(finalProfile.tweets || [])]
        };

        onUpdateArtist(updatedWithTweet);

        setCompletedReport({
          days: totalToRun,
          streams: finalStreamsGained,
          royalties: finalRoyaltiesGained,
          presetName: presetLabel,
          newLoyalty: Math.round(updatedWithTweet.stats.loyalty || 80),
          newSatisfaction: Math.round(updatedWithTweet.stats.satisfaction || 100)
        });
        setSimCompleted(true);
      }
    } catch (err) {
      console.error("Hiatus simulation error:", err);
      setHiatusError("Unable to complete retreat simulation. Please try again.");
    } finally {
      setIsSimulating(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/85 backdrop-blur-xl p-3 overflow-hidden animate-in fade-in duration-300 select-none">
      <div className="w-full max-w-[430px] bg-[#0c0d12] border border-emerald-500/20 rounded-3xl shadow-[0_25px_70px_rgba(0,0,0,0.85)] flex flex-col max-h-[90vh] overflow-hidden text-white relative">
        
        {/* Glow accent */}
        <div className="absolute top-0 right-1/4 w-64 h-64 bg-emerald-500/10 rounded-full blur-[90px] pointer-events-none" />
        <div className="absolute bottom-0 left-1/4 w-64 h-64 bg-indigo-500/10 rounded-full blur-[90px] pointer-events-none" />

        {/* Modal Header */}
        <div className="px-4 py-3.5 border-b border-white/5 flex items-center justify-between gap-2.5 shrink-0 relative z-10">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500/20 to-teal-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shadow-[0_0_20px_rgba(16,185,129,0.2)] shrink-0">
              <TreePine size={20} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h2 className="text-sm font-black tracking-tight truncate">Evergreen & Studio Retreat</h2>
                <span className="px-1.5 py-0.5 rounded-full text-[8px] font-black uppercase tracking-wider bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 shrink-0">
                  NEW
                </span>
              </div>
              <p className="text-[10px] text-zinc-400 font-medium truncate mt-0.5">
                Lock streaming floors & take breaks between eras.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-white/5 hover:bg-white/10 flex items-center justify-center text-zinc-400 hover:text-white transition-all cursor-pointer border border-white/5 shrink-0"
          >
            <X size={16} />
          </button>
        </div>

        {/* Navigation Tabs & Compact Quick Stats */}
        <div className="px-4 py-2.5 bg-white/[0.02] border-b border-white/5 space-y-2 shrink-0 relative z-10">
          <div className="grid grid-cols-2 gap-1.5">
            <button
              onClick={() => setActiveTab('evergreen')}
              className={`flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer whitespace-nowrap ${
                activeTab === 'evergreen'
                  ? 'bg-emerald-500 text-black shadow-[0_0_15px_rgba(16,185,129,0.4)]'
                  : 'text-zinc-400 hover:text-white bg-white/[0.03]'
              }`}
            >
              <TreePine size={13} />
              <span>Catalog ({evergreenSummary.totalEvergreenCount})</span>
            </button>
            <button
              onClick={() => setActiveTab('hiatus')}
              className={`flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer whitespace-nowrap ${
                activeTab === 'hiatus'
                  ? 'bg-gradient-to-r from-emerald-500 to-teal-400 text-black shadow-[0_0_15px_rgba(16,185,129,0.4)]'
                  : 'text-zinc-400 hover:text-white bg-white/[0.03]'
              }`}
            >
              <Coffee size={13} />
              <span>Studio Retreat</span>
            </button>
          </div>

          <div className="flex items-center justify-between text-[10px] font-bold text-zinc-400 px-1">
            <div className="flex items-center gap-1">
              <span className="text-emerald-400 font-black tabular-nums">+{formatCompact(evergreenSummary.totalDailyGuaranteedStreams)}</span>
              <span className="text-[9px] uppercase tracking-wider text-zinc-500">Streams/Day Floor</span>
            </div>
            <div className="flex items-center gap-1">
              <span className="text-emerald-400 font-black tabular-nums">{formatCurrency(evergreenSummary.totalDailyPassiveRoyalties)}</span>
              <span className="text-[9px] uppercase tracking-wider text-zinc-500">Daily Royalties</span>
            </div>
          </div>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto custom-scroll p-4">
          {hiatusError && (
            <div className="mb-4 p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs font-bold flex items-center justify-between gap-2">
              <span>{hiatusError}</span>
              <button onClick={() => setHiatusError(null)} className="text-rose-200 hover:text-white"><X size={14} /></button>
            </div>
          )}

          {/* TAB 1: EVERGREEN CATALOG */}
          {activeTab === 'evergreen' && (
            <div className="space-y-5 animate-in fade-in duration-300">
              {/* Overview Metric Cards */}
              <div className="grid grid-cols-2 gap-2.5">
                <div className="p-3.5 rounded-2xl bg-gradient-to-br from-emerald-500/10 to-teal-500/5 border border-emerald-500/20">
                  <div className="flex items-center justify-between text-emerald-400 mb-1">
                    <span className="text-[9px] font-black uppercase tracking-wider">Evergreen Hits</span>
                    <TreePine size={14} />
                  </div>
                  <p className="text-xl font-black tracking-tight tabular-nums">{evergreenSummary.totalEvergreenCount}</p>
                  <p className="text-[9px] text-zinc-500 font-medium mt-0.5 truncate">
                    {evergreenSummary.diamondCount > 0 && `${evergreenSummary.diamondCount} Dia • `}
                    {evergreenSummary.platinumCount + evergreenSummary.multiPlatinumCount} Plat • {evergreenSummary.goldCount} Gold
                  </p>
                </div>

                <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/5">
                  <div className="flex items-center justify-between text-indigo-400 mb-1">
                    <span className="text-[9px] font-black uppercase tracking-wider">Daily Floor</span>
                    <TrendingUp size={14} />
                  </div>
                  <p className="text-xl font-black tracking-tight text-white tabular-nums">
                    +{formatCompact(evergreenSummary.totalDailyGuaranteedStreams)}
                  </p>
                  <p className="text-[9px] text-zinc-500 font-medium mt-0.5 truncate">
                    Non-decaying baseline
                  </p>
                </div>

                <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/5">
                  <div className="flex items-center justify-between text-amber-400 mb-1">
                    <span className="text-[9px] font-black uppercase tracking-wider">Monthly Royalties</span>
                    <DollarSign size={14} />
                  </div>
                  <p className="text-xl font-black tracking-tight text-emerald-400 tabular-nums">
                    {formatCurrency(evergreenSummary.totalMonthlyPassiveRoyalties)}
                  </p>
                  <p className="text-[9px] text-zinc-500 font-medium mt-0.5 truncate">
                    {formatCurrency(evergreenSummary.totalWeeklyPassiveRoyalties)} / wk passive
                  </p>
                </div>

                <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/5">
                  <div className="flex items-center justify-between text-purple-400 mb-1">
                    <span className="text-[9px] font-black uppercase tracking-wider">Valuation</span>
                    <Award size={14} />
                  </div>
                  <p className="text-xl font-black tracking-tight text-white tabular-nums">
                    {formatCurrency(evergreenSummary.totalCatalogValuation)}
                  </p>
                  <p className="text-[9px] text-zinc-500 font-medium mt-0.5 truncate">
                    15x recurring royalties
                  </p>
                </div>
              </div>

              {/* Informational Banner */}
              <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-start gap-2.5 text-emerald-200">
                <Info size={16} className="shrink-0 text-emerald-400 mt-0.5" />
                <div className="text-[11px] space-y-1">
                  <p className="font-bold">How Evergreen Catalog Status Works:</p>
                  <p className="text-zinc-300 leading-relaxed">
                    When a song crosses <span className="text-amber-300 font-bold">50M streams</span> or <span className="text-amber-300 font-bold">RIAA Gold</span> (500k units), it ascends into <span className="text-emerald-300 font-bold">Evergreen Catalog</span> status.
                    Evergreen songs never suffer full promotional decay and continually generate daily streams and passive royalties even during hiatus.
                  </p>
                </div>
              </div>

              {/* Songs Catalog Cards */}
              <div className="space-y-3">
                <div className="flex flex-col gap-2">
                  <h3 className="text-xs font-black uppercase tracking-[0.16em] flex items-center gap-1.5">
                    <Music size={14} className="text-emerald-400 shrink-0" />
                    <span>Catalog ({releasedSongs.length} Released)</span>
                  </h3>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setFilterGenre('all')}
                      className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer ${
                        filterGenre === 'all' ? 'bg-white/15 text-white' : 'bg-white/5 text-zinc-400 hover:text-white'
                      }`}
                    >
                      All
                    </button>
                    <button
                      onClick={() => setFilterGenre('evergreen_only')}
                      className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer ${
                        filterGenre === 'evergreen_only' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' : 'bg-white/5 text-zinc-400 hover:text-white'
                      }`}
                    >
                      🌲 Evergreen ({evergreenSummary.totalEvergreenCount})
                    </button>
                  </div>
                </div>

                <div className="space-y-2.5">
                  {filteredSongsList.map(({ song, info }) => (
                    <div
                      key={song.id}
                      className={`p-3.5 rounded-2xl border transition-all flex flex-col gap-3 ${
                        info.isEvergreen
                          ? 'bg-gradient-to-r from-emerald-500/[0.04] to-transparent border-emerald-500/30'
                          : 'bg-white/[0.02] border-white/5'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-12 h-12 rounded-xl overflow-hidden bg-zinc-800 shrink-0 border border-white/10 relative shadow">
                          {song.coverArt || song.originalCoverArt ? (
                            <img src={song.coverArt || song.originalCoverArt || ''} alt="" className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-zinc-600">
                              <Music size={18} />
                            </div>
                          )}
                          {info.isEvergreen && (
                            <div className="absolute top-1 left-1 w-4 h-4 rounded-full bg-emerald-500 text-black flex items-center justify-center text-[9px] font-black shadow">
                              🌲
                            </div>
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <h4 className="font-black text-sm truncate text-white">{song.title}</h4>
                            {info.isEvergreen && info.tier && (
                              <span className={`px-2 py-0.5 rounded-full text-[8px] font-black uppercase tracking-wider border ${getTierColor(info.tier)}`}>
                                🌲 {info.tier}
                              </span>
                            )}
                          </div>
                          <p className="text-[10px] text-zinc-400 font-medium flex items-center gap-1.5 mt-0.5 truncate">
                            <span>{song.genre}</span>
                            <span>•</span>
                            <span className="tabular-nums">{formatCompact(info.totalStreams)} Streams</span>
                            <span>•</span>
                            <span className="tabular-nums">{formatCompact(info.totalUnits)} Units</span>
                          </p>
                        </div>
                      </div>

                      {/* Status / Metrics */}
                      <div className="border-t border-white/5 pt-2.5">
                        {info.isEvergreen ? (
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[9px] font-black uppercase tracking-wider text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                              Guaranteed Floor
                            </span>
                            <div className="text-right">
                              <span className="font-black text-white text-xs tabular-nums block">
                                +{formatCompact(info.streamFloor)}/day
                              </span>
                              <p className="text-[9px] text-emerald-300 font-bold tabular-nums">
                                +{formatCurrency(info.dailyPassiveRoyalties)}/day royalties
                              </p>
                            </div>
                          </div>
                        ) : (
                          <div className="w-full space-y-1">
                            <div className="flex items-center justify-between text-[9px] font-black text-zinc-500 uppercase tracking-wider">
                              <span>Path to Evergreen Gold</span>
                              <span className="text-amber-400 tabular-nums">{Math.round(info.progressToGold * 100)}%</span>
                            </div>
                            <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
                              <div
                                className="h-full bg-gradient-to-r from-amber-500 to-yellow-400 rounded-full transition-all duration-500"
                                style={{ width: `${Math.round(info.progressToGold * 100)}%` }}
                              />
                            </div>
                            <p className="text-[9px] text-zinc-500 text-right tabular-nums">
                              {formatCompact(info.streamsToGold)} streams needed for 50M
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}

                  {filteredSongsList.length === 0 && (
                    <div className="text-center py-10 border-2 border-dashed border-white/5 rounded-2xl">
                      <TreePine size={28} className="mx-auto text-zinc-600 mb-2" />
                      <p className="text-zinc-400 text-xs font-bold uppercase tracking-wider">No songs match this filter.</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: STUDIO RETREAT & HIATUS MODE */}
          {activeTab === 'hiatus' && (
            <div className="space-y-5 animate-in fade-in duration-300">
              {/* Active Hiatus / Simulation Running View */}
              {isSimulating && (
                <div className="p-4 rounded-2xl bg-gradient-to-br from-emerald-950/60 to-black border-2 border-emerald-500/40 shadow-2xl space-y-4 animate-pulse">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-emerald-500 text-black flex items-center justify-center font-black animate-spin shrink-0">
                        <FastForward size={18} />
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-sm font-black text-white truncate">Retreat in Progress...</h3>
                        <p className="text-[10px] text-emerald-300 font-medium truncate">
                          Simulating days & passive loops
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <span className="text-lg font-black text-white tracking-tight tabular-nums">
                        Day {simDaysCompleted} <span className="text-zinc-500 text-xs">/ {simTotalDays}</span>
                      </span>
                      <p className="text-[9px] text-zinc-400 font-bold uppercase tracking-wider">
                        {MONTHS[simProfile.currentMonth]} {simProfile.currentDay}, {simProfile.currentYear}
                      </p>
                    </div>
                  </div>

                  {/* Progress Bar */}
                  <div className="w-full h-2.5 rounded-full bg-white/10 overflow-hidden relative p-0.5">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-300 transition-all duration-300 shadow-[0_0_15px_rgba(16,185,129,0.5)]"
                      style={{ width: `${Math.min(100, (simDaysCompleted / Math.max(1, simTotalDays)) * 100)}%` }}
                    />
                  </div>

                  {/* Live Simulation Tickers */}
                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="p-3 rounded-xl bg-white/[0.03] border border-white/5">
                      <span className="text-[8px] font-black uppercase tracking-wider text-zinc-400">Streams Generated</span>
                      <p className="text-base font-black text-white mt-0.5 tabular-nums">+{formatCompact(simAccumulatedStreams)}</p>
                    </div>
                    <div className="p-3 rounded-xl bg-white/[0.03] border border-white/5">
                      <span className="text-[8px] font-black uppercase tracking-wider text-emerald-400">Passive Royalties</span>
                      <p className="text-base font-black text-emerald-400 mt-0.5 tabular-nums">+{formatCurrency(simAccumulatedRoyalties)}</p>
                    </div>
                    <div className="p-3 rounded-xl bg-white/[0.03] border border-white/5">
                      <span className="text-[8px] font-black uppercase tracking-wider text-indigo-400">Vocal Health</span>
                      <p className="text-base font-black text-indigo-300 mt-0.5">100% Locked</p>
                    </div>
                    <div className="p-3 rounded-xl bg-white/[0.03] border border-white/5">
                      <span className="text-[8px] font-black uppercase tracking-wider text-purple-400">Anticipation</span>
                      <p className="text-base font-black text-purple-300 mt-0.5">Rising 🔥</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Completed Report View */}
              {simCompleted && completedReport && (
                <div className="p-4 rounded-2xl bg-gradient-to-br from-emerald-950/80 via-black to-emerald-950/40 border-2 border-emerald-500/50 shadow-2xl space-y-4 animate-in zoom-in-95 duration-500">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-xl bg-emerald-500 text-black flex items-center justify-center font-black shadow-[0_0_20px_rgba(16,185,129,0.5)] shrink-0">
                      <CheckCircle2 size={24} />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-base font-black text-white leading-tight">Retreat Concluded — Comeback Ready!</h3>
                      <p className="text-[11px] text-zinc-300 font-medium mt-0.5">
                        Fast-forwarded {completedReport.days} days on {completedReport.presetName}.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 p-3.5 rounded-2xl bg-black/60 border border-white/10">
                    <div>
                      <p className="text-[9px] font-black text-zinc-500 uppercase tracking-wider">Days Rested</p>
                      <p className="text-lg font-black text-white mt-0.5 tabular-nums">{completedReport.days} Days</p>
                    </div>
                    <div>
                      <p className="text-[9px] font-black text-zinc-500 uppercase tracking-wider">Evergreen Streams</p>
                      <p className="text-lg font-black text-white mt-0.5 tabular-nums">+{formatCompact(completedReport.streams)}</p>
                    </div>
                    <div>
                      <p className="text-[9px] font-black text-zinc-500 uppercase tracking-wider">Royalties Deposited</p>
                      <p className="text-lg font-black text-emerald-400 mt-0.5 tabular-nums">+{formatCurrency(completedReport.royalties)}</p>
                    </div>
                    <div>
                      <p className="text-[9px] font-black text-zinc-500 uppercase tracking-wider">Mental Battery</p>
                      <p className="text-lg font-black text-indigo-400 mt-0.5">100% Recharged</p>
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-white/[0.04] border border-white/10 flex flex-col gap-3 text-xs text-zinc-300">
                    <span className="flex items-start gap-2 text-[11px]">
                      <Sparkles size={15} className="text-amber-400 shrink-0 mt-0.5" />
                      <span>An official Chart Data tweet announcing your return has been posted to X!</span>
                    </span>
                    <button
                      onClick={() => {
                        setSimCompleted(false);
                        setCompletedReport(null);
                        onClose();
                      }}
                      className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-black uppercase text-xs tracking-wider transition-all cursor-pointer shadow-lg"
                    >
                      Return to Dashboard
                    </button>
                  </div>
                </div>
              )}

              {/* Configuration & Selection Form */}
              {!isSimulating && !simCompleted && (
                <>
                  <div className="space-y-3">
                    <div>
                      <h3 className="text-base font-black tracking-tight">Choose Your Retreat Sabbatical</h3>
                      <p className="text-[11px] text-zinc-400 leading-relaxed mt-0.5">
                        Select a hiatus duration. Daily promo decay is suspended while evergreen hits supply passive revenue.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 gap-2.5">
                      {HIATUS_PRESETS.map(preset => {
                        const isSelected = !isCustom && selectedPreset.id === preset.id;
                        return (
                          <div
                            key={preset.id}
                            onClick={() => {
                              setSelectedPreset(preset);
                              setIsCustom(false);
                            }}
                            className={`p-4 rounded-2xl border transition-all cursor-pointer relative overflow-hidden flex flex-col justify-between ${
                              isSelected
                                ? 'bg-gradient-to-br from-emerald-500/15 to-transparent border-emerald-500 shadow-[0_0_20px_rgba(16,185,129,0.2)] ring-1 ring-emerald-500/50'
                                : 'bg-white/[0.02] border-white/5 hover:border-white/20 hover:bg-white/[0.04]'
                            }`}
                          >
                            <div className="space-y-1.5">
                              <div className="flex items-center justify-between">
                                <span className="text-xl">{preset.icon}</span>
                                <span className={`text-[9px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${
                                  isSelected ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30' : 'bg-white/5 text-zinc-400 border-white/10'
                                }`}>
                                  {preset.durationLabel}
                                </span>
                              </div>
                              <h4 className="font-black text-sm text-white">{preset.name}</h4>
                              <p className="text-[11px] text-zinc-400 leading-relaxed">{preset.description}</p>
                            </div>

                            <div className="mt-3 pt-2.5 border-t border-white/5 space-y-1">
                              {preset.perks.slice(0, 2).map((perk, i) => (
                                <p key={i} className="text-[10px] text-emerald-300/90 font-medium flex items-center gap-1.5">
                                  <Check size={12} className="text-emerald-400 shrink-0" />
                                  <span>{perk}</span>
                                </p>
                              ))}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Projected Yield & Summary Card */}
                  <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/10 space-y-3.5">
                    <div className="flex flex-col gap-1.5">
                      <span className="text-[11px] font-black uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
                        <Calendar size={13} className="text-emerald-400 shrink-0" />
                        <span>Duration: <span className="text-white">{isCustom ? `${customDays} Days` : selectedPreset.durationLabel}</span></span>
                      </span>

                      <button
                        onClick={() => setIsCustom(!isCustom)}
                        className="text-left text-[11px] font-bold text-emerald-400 hover:underline cursor-pointer"
                      >
                        {isCustom ? "Choose standard preset" : "Set custom days"}
                      </button>
                    </div>

                    {isCustom && (
                      <div className="space-y-2 p-3 rounded-xl bg-black/40 border border-white/5">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-bold text-zinc-400">Custom Duration:</span>
                          <span className="font-black text-emerald-400 tabular-nums">{customDays} Days ({Math.round(customDays / 30)} Mo)</span>
                        </div>
                        <input
                          type="range"
                          min={7}
                          max={365}
                          step={7}
                          value={customDays}
                          onChange={(e) => setCustomDays(parseInt(e.target.value))}
                          className="w-full accent-emerald-500 cursor-pointer"
                        />
                        <div className="flex justify-between text-[8px] text-zinc-500 uppercase font-bold">
                          <span>7 Days</span>
                          <span>180 Days</span>
                          <span>365 Days</span>
                        </div>
                      </div>
                    )}

                    {/* Projected Benefits Grid */}
                    <div className="grid grid-cols-2 gap-2.5 pt-1">
                      <div className="p-3 rounded-xl bg-white/[0.02] border border-white/5">
                        <span className="text-[8px] font-black uppercase tracking-wider text-zinc-400">Guaranteed Streams</span>
                        <p className="text-base font-black text-white mt-0.5 tabular-nums">+{formatCompact(projectedStreams)}</p>
                      </div>

                      <div className="p-3 rounded-xl bg-white/[0.02] border border-white/5">
                        <span className="text-[8px] font-black uppercase tracking-wider text-emerald-400">Projected Royalties</span>
                        <p className="text-base font-black text-emerald-400 mt-0.5 tabular-nums">+{formatCurrency(projectedRoyalties)}</p>
                      </div>

                      <div className="p-3 rounded-xl bg-white/[0.02] border border-white/5">
                        <span className="text-[8px] font-black uppercase tracking-wider text-indigo-400">Creative Recharge</span>
                        <p className="text-base font-black text-indigo-300 mt-0.5">100% Battery</p>
                      </div>

                      <div className="p-3 rounded-xl bg-white/[0.02] border border-white/5">
                        <span className="text-[8px] font-black uppercase tracking-wider text-amber-400">Promo Decay</span>
                        <p className="text-base font-black text-amber-300 mt-0.5">Frozen</p>
                      </div>
                    </div>

                    {/* Launch Action Button */}
                    <div className="pt-1">
                      <button
                        onClick={handleStartHiatus}
                        className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 text-black font-black uppercase tracking-[0.12em] text-[11px] flex items-center justify-center gap-2 shadow-[0_0_25px_rgba(16,185,129,0.35)] transition-all cursor-pointer group"
                      >
                        <span>Begin {effectiveDays}-Day Retreat</span>
                        <ArrowRight size={15} className="group-hover:translate-x-1 transition-transform shrink-0" />
                      </button>
                      <p className="text-center text-[9px] text-zinc-500 mt-2 leading-relaxed">
                        Fast-forwards day-by-day simulations while preserving your stats.
                      </p>
                    </div>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default EvergreenHiatusModal;
