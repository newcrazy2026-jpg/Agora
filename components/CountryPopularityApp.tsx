import React, { useState } from 'react';
import { ArtistProfile, CountryPopularity } from '../types';
import * as Icons from 'lucide-react';

interface CountryPopularityAppProps {
  artist: ArtistProfile;
  onUpdateArtist: (updated: ArtistProfile) => void;
  onBack: () => void;
}

const DEFAULT_COUNTRIES: Record<string, CountryPopularity> = {
  US: { country: 'United States', code: 'US', flag: '🇺🇸', popularity: 68, fans: 2500000 },
  UK: { country: 'United Kingdom', code: 'UK', flag: '🇬🇧', popularity: 48, fans: 850000 },
  CA: { country: 'Canada', code: 'CA', flag: '🇨🇦', popularity: 42, fans: 520000 },
  AU: { country: 'Australia', code: 'AU', flag: '🇦🇺', popularity: 38, fans: 380000 },
  KR: { country: 'South Korea', code: 'KR', flag: '🇰🇷', popularity: 36, fans: 390000 },
  JP: { country: 'Japan', code: 'JP', flag: '🇯🇵', popularity: 28, fans: 240000 },
  DE: { country: 'Germany', code: 'DE', flag: '🇩🇪', popularity: 32, fans: 310000 },
  FR: { country: 'France', code: 'FR', flag: '🇫🇷', popularity: 30, fans: 280000 },
  BR: { country: 'Brazil', code: 'BR', flag: '🇧🇷', popularity: 40, fans: 490000 },
};

export const CountryPopularityApp: React.FC<CountryPopularityAppProps> = ({ artist, onUpdateArtist, onBack }) => {
  const [selectedCountry, setSelectedCountry] = useState<string | null>(null);
  const [campaignSuccess, setCampaignSuccess] = useState<string | null>(null);

  // Merge stored country popularity with defaults
  const countryData: Record<string, CountryPopularity> = {
    ...DEFAULT_COUNTRIES,
    ...(artist.countryPopularity || {})
  };

  // Adjust fans dynamically based on artist's total followers
  const totalFollowers = artist.stats.followers || 50000;
  const list = Object.values(countryData).map(c => {
    const computedFans = Math.floor((totalFollowers * (c.popularity / 100)) * (c.code === 'US' ? 1.5 : c.code === 'UK' ? 0.6 : 0.4));
    return {
      ...c,
      fans: Math.max(c.fans, computedFans)
    };
  });

  const averagePopularity = Math.round(list.reduce((acc, curr) => acc + curr.popularity, 0) / list.length);
  const topMarket = [...list].sort((a, b) => b.popularity - a.popularity)[0];
  const totalGlobalFans = list.reduce((acc, curr) => acc + curr.fans, 0);

  const formatCompact = (num: number) => {
    if (num >= 1000000000) return (num / 1000000000).toFixed(1).replace(/\.0$/, '') + 'B';
    if (num >= 1000000) return (num / 1000000).toFixed(1).replace(/\.0$/, '') + 'M';
    if (num >= 1000) return (num / 1000).toFixed(1).replace(/\.0$/, '') + 'K';
    return num.toLocaleString();
  };

  const getStatusBadge = (pop: number) => {
    if (pop >= 75) return { label: 'Dominant Force', color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30' };
    if (pop >= 50) return { label: 'Mainstream Star', color: 'text-blue-400 bg-blue-500/10 border-blue-500/30' };
    if (pop >= 30) return { label: 'Rising Force', color: 'text-amber-400 bg-amber-500/10 border-amber-500/30' };
    return { label: 'Emerging Market', color: 'text-purple-400 bg-purple-500/10 border-purple-500/30' };
  };

  return (
    <div className="h-full w-full bg-[#09090b] flex flex-col overflow-hidden select-none">
      <div className="flex-1 w-full max-w-[430px] mx-auto bg-[#0b0b0f] border-x border-white/10 shadow-2xl flex flex-col overflow-hidden animate-in fade-in duration-300">
        {/* Sticky Mobile Header */}
        <header className="px-4 py-3.5 border-b border-white/10 bg-[#0b0b0f]/95 backdrop-blur-md flex items-center gap-3 shrink-0">
          <button
            onClick={onBack}
            className="w-10 h-10 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 flex items-center justify-center text-white transition-all active:scale-95 shrink-0"
          >
            <Icons.ArrowLeft size={18} />
          </button>
          <div className="min-w-0 flex-1">
            <h1 className="text-base font-black tracking-tight text-white flex items-center gap-2 truncate">
              <Icons.Globe className="text-indigo-400 shrink-0" size={18} />
              <span className="truncate">Global Market Popularity</span>
            </h1>
            <p className="text-zinc-400 text-[10px] font-bold uppercase tracking-wider truncate">
              Country Reach & Fan Density
            </p>
          </div>
        </header>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto custom-scroll p-4 space-y-5">
          {campaignSuccess && (
            <div className="p-3.5 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-bold text-[11px] uppercase tracking-wider flex items-center gap-2.5 animate-in fade-in">
              <Icons.CheckCircle2 size={16} className="shrink-0" />
              <span>{campaignSuccess}</span>
            </div>
          )}

          {/* Overview Stat Cards */}
          <div className="grid grid-cols-3 gap-2">
            <div className="glass-card rounded-2xl p-3 border border-indigo-500/20 bg-indigo-500/5">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[8px] font-black text-indigo-400 uppercase tracking-wider truncate">Avg Index</span>
                <Icons.BarChart2 size={12} className="text-indigo-400 shrink-0" />
              </div>
              <p className="text-xl font-black text-white tracking-tight tabular-nums">{averagePopularity}%</p>
              <p className="text-[8px] text-zinc-400 font-bold uppercase tracking-wider mt-1 truncate">Reach Score</p>
            </div>

            <div className="glass-card rounded-2xl p-3 border border-emerald-500/20 bg-emerald-500/5">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[8px] font-black text-emerald-400 uppercase tracking-wider truncate">Top Market</span>
                <span className="text-sm leading-none">{topMarket.flag}</span>
              </div>
              <p className="text-sm font-black text-white tracking-tight truncate leading-tight mt-0.5">{topMarket.country}</p>
              <p className="text-[8px] text-emerald-400 font-bold uppercase tracking-wider mt-1.5 tabular-nums truncate">{topMarket.popularity}% Dom.</p>
            </div>

            <div className="glass-card rounded-2xl p-3 border border-purple-500/20 bg-purple-500/5">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[8px] font-black text-purple-400 uppercase tracking-wider truncate">Fanbase</span>
                <Icons.Users size={12} className="text-purple-400 shrink-0" />
              </div>
              <p className="text-xl font-black text-white tracking-tight tabular-nums">{formatCompact(totalGlobalFans)}</p>
              <p className="text-[8px] text-zinc-400 font-bold uppercase tracking-wider mt-1 truncate">Loyalists</p>
            </div>
          </div>

          {/* Country Popularity Cards List */}
          <div className="space-y-3 pb-6">
            <h3 className="text-[10px] font-black text-zinc-400 uppercase tracking-[0.22em] flex items-center gap-1.5 px-1">
              <Icons.MapPin size={12} className="text-indigo-400 shrink-0" />
              Territory Popularity & Distribution
            </h3>

            <div className="grid grid-cols-1 gap-3">
              {list.map(item => {
                const status = getStatusBadge(item.popularity);
                return (
                  <div
                    key={item.code}
                    className="glass-card rounded-2xl p-4 border border-white/10 hover:border-white/20 transition-all space-y-3 bg-white/[0.02]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="text-2xl shrink-0">{item.flag}</span>
                        <div className="min-w-0">
                          <h4 className="text-base font-black text-white truncate">{item.country}</h4>
                          <span className={`inline-block text-[8px] font-black uppercase px-2 py-0.5 rounded-full border mt-0.5 ${status.color}`}>
                            {status.label}
                          </span>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-xl font-black text-white tracking-tight tabular-nums">{item.popularity}%</p>
                        <p className="text-[9px] font-black text-indigo-400 uppercase tracking-wider tabular-nums">
                          {formatCompact(item.fans)} Fans
                        </p>
                      </div>
                    </div>

                    {/* Progress Bar */}
                    <div className="space-y-1">
                      <div className="w-full h-2.5 rounded-full bg-white/10 overflow-hidden relative p-0.5">
                        <div
                          className={`h-full rounded-full transition-all duration-700 ${
                            item.popularity >= 75
                              ? 'bg-gradient-to-r from-emerald-500 to-teal-400 shadow-[0_0_12px_rgba(16,185,129,0.5)]'
                              : item.popularity >= 50
                              ? 'bg-gradient-to-r from-indigo-500 to-blue-400 shadow-[0_0_12px_rgba(99,102,241,0.5)]'
                              : item.popularity >= 30
                              ? 'bg-gradient-to-r from-amber-500 to-yellow-400'
                              : 'bg-gradient-to-r from-purple-500 to-pink-500'
                          }`}
                          style={{ width: `${item.popularity}%` }}
                        />
                      </div>
                      <div className="flex justify-between text-[9px] font-bold text-zinc-500 uppercase tracking-wider tabular-nums">
                        <span>Chart Influence: +{Math.round(item.popularity * 0.5)}% Streams</span>
                        <span>Target: 100%</span>
                      </div>
                    </div>

                    {/* Strategy Note & Organic Growth Badge */}
                    <div className="pt-2.5 border-t border-white/5 flex flex-col items-start gap-2">
                      <p className="text-[10px] text-zinc-400 italic leading-relaxed">
                        {item.code === 'UK'
                          ? '💡 Perform on Music Box or The 5 O’Clock Show to grow UK fans organically!'
                          : item.code === 'US'
                          ? '💡 Book SNL, Fallon, & US Radio tours for organic Billboard power.'
                          : item.code === 'JP'
                          ? '💡 Host Tokyo Dome listening parties & Japanese translations.'
                          : '💡 Release music, radio spins, and live shows to expand regional fanbase organically.'}
                      </p>
                      <span className="px-2.5 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-[8px] font-black uppercase text-emerald-400 tracking-wider inline-flex items-center gap-1">
                        <Icons.TrendingUp size={11} className="text-emerald-400" /> Organic Fan Growth
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CountryPopularityApp;
