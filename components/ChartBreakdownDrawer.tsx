import React from 'react';
import { BillboardEntry, Billboard200Entry, BillboardChartBreakdown, Billboard200ChartBreakdown } from '../types';
import { Icons } from '../constants';
import { ShieldAlert, ShieldCheck } from 'lucide-react';

interface ChartBreakdownDrawerProps {
  entry: BillboardEntry | Billboard200Entry | null;
  type?: 'hot100' | 'billboard200';
  onClose: () => void;
}

export const ChartBreakdownDrawer: React.FC<ChartBreakdownDrawerProps> = ({
  entry,
  type = 'hot100',
  onClose
}) => {
  if (!entry) return null;

  const isHot100 = type === 'hot100';
  const hot100Entry = isHot100 ? (entry as BillboardEntry) : null;
  const b200Entry = !isHot100 ? (entry as Billboard200Entry) : null;

  const hot100Breakdown = isHot100 ? (entry.breakdown as BillboardChartBreakdown | undefined) : undefined;
  const b200Breakdown = !isHot100 ? (entry.breakdown as Billboard200ChartBreakdown | undefined) : undefined;

  const formatMillions = (val: number | undefined) => {
    if (val === undefined || val === null) return '0';
    if (val >= 1000000) {
      return `${(val / 1000000).toFixed(1).replace(/\.0$/, '')}M`;
    }
    if (val >= 1000) {
      return `${(val / 1000).toFixed(1).replace(/\.0$/, '')}k`;
    }
    return val.toLocaleString();
  };

  const formatThousands = (val: number | undefined) => {
    if (val === undefined || val === null) return '0';
    if (val >= 1000000) {
      return `${(val / 1000000).toFixed(2)}M`;
    }
    if (val >= 1000) {
      return `${(val / 1000).toFixed(1).replace(/\.0$/, '')}k`;
    }
    return val.toLocaleString();
  };

  // Hot 100 defaults if breakdown is missing
  const streams = hot100Breakdown?.weeklyStreams ?? 0;
  const streamsPts = hot100Breakdown?.streamsPoints ?? Math.round((hot100Entry?.points || 0) * 0.55);
  const radioImpr = hot100Breakdown?.weeklyRadioImpressions ?? 0;
  const radioPts = hot100Breakdown?.radioPoints ?? Math.round((hot100Entry?.points || 0) * 0.35);
  const sales = hot100Breakdown?.weeklySales ?? (b200Entry?.sales || 0);
  const salesPts = hot100Breakdown?.salesPoints ?? Math.round((hot100Entry?.points || 0) * 0.10);
  const totalPts = hot100Breakdown?.totalPoints ?? (hot100Entry?.points || 0);

  // Billboard 200 breakdown
  const totalUnits = b200Entry?.activity || b200Breakdown?.totalUnits || 0;
  const pureSales = b200Breakdown?.pureAlbumSales ?? (b200Entry?.sales || 0);
  const seaUnits = b200Breakdown?.seaUnits ?? Math.max(0, totalUnits - pureSales);
  const teaUnits = b200Breakdown?.teaUnits ?? 0;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center p-0 bg-black/80 backdrop-blur-md animate-in fade-in duration-300">
      <div 
        className="w-full max-w-[430px] mx-auto bg-zinc-950 border-t border-x border-zinc-800 rounded-t-[2rem] p-4 max-h-[88vh] overflow-y-auto custom-scroll shadow-2xl text-white animate-in slide-in-from-bottom-8 duration-300"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Header */}
        <div className="flex items-start justify-between gap-3 pb-4 border-b border-zinc-800/80">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-14 h-14 rounded-xl bg-zinc-900 overflow-hidden border border-zinc-700/60 shrink-0 shadow-lg relative group">
              {entry.coverArt ? (
                <img src={entry.coverArt} alt={entry.title} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-zinc-600">
                  <Icons.Music size={24} />
                </div>
              )}
              <div className="absolute top-1 left-1 bg-black/80 backdrop-blur-sm px-1.5 py-0.5 rounded font-black text-[10px] text-[#00eb9c] border border-white/10">
                #{entry.rank}
              </div>
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="px-2 py-0.5 rounded-full text-[8px] font-black uppercase tracking-wider bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                  {isHot100 ? 'Hot 100 Breakdown' : 'Billboard 200 Breakdown'}
                </span>
                {entry.isPlayer && (
                  <span className="px-2 py-0.5 rounded-full text-[8px] font-black uppercase tracking-wider bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                    Your Track
                  </span>
                )}
              </div>
              <h2 className="text-lg font-black text-white uppercase italic tracking-tight truncate mt-1">
                {entry.title}
              </h2>
              <p className="text-xs font-semibold text-zinc-400 uppercase tracking-wider truncate">
                {entry.artistName}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-zinc-900 hover:bg-zinc-800 border border-zinc-700/80 flex items-center justify-center text-zinc-400 hover:text-white transition-all shrink-0 text-xs"
          >
            ✕
          </button>
        </div>

        {/* Highlighted Banner Requested by User */}
        {isHot100 ? (
          <div className="my-6 p-4.5 rounded-2xl bg-gradient-to-r from-cyan-950/40 via-indigo-950/40 to-purple-950/40 border border-indigo-500/30 shadow-inner">
            <p className="text-[10px] font-black uppercase tracking-[0.25em] text-indigo-300 mb-2">
              Billboard Point Formula Breakdown
            </p>
            <p className="font-mono font-black text-sm sm:text-base text-zinc-100 leading-snug">
              <span className="text-cyan-400">{formatMillions(streams)} US Streams</span> = <span className="text-white">{streamsPts} pts</span>
              {' '}<span className="text-zinc-600">|</span>{' '}
              <span className="text-emerald-400">{formatMillions(radioImpr)} Radio Impressions</span> = <span className="text-white">{radioPts} pts</span>
              {' '}<span className="text-zinc-600">|</span>{' '}
              <span className="text-purple-400">{formatThousands(sales)} Sales</span> = <span className="text-white">{salesPts} pts</span>
              {' '}<span className="text-zinc-600">|</span>{' '}
              <span className="text-amber-400">Total: {totalPts} pts</span>
            </p>
          </div>
        ) : (
          <div className="my-6 p-4.5 rounded-2xl bg-gradient-to-r from-red-950/40 via-purple-950/40 to-indigo-950/40 border border-red-500/30 shadow-inner">
            <p className="text-[10px] font-black uppercase tracking-[0.25em] text-red-300 mb-2">
              Billboard 200 Album Units Formula
            </p>
            <p className="font-mono font-black text-sm sm:text-base text-zinc-100 leading-snug">
              <span className="text-amber-400">{formatThousands(pureSales)} Pure Sales</span>
              {' '}<span className="text-zinc-600">+</span>{' '}
              <span className="text-cyan-400">{formatThousands(seaUnits)} SEA (Streams)</span>
              {' '}<span className="text-zinc-600">+</span>{' '}
              <span className="text-purple-400">{formatThousands(teaUnits)} TEA (Tracks)</span>
              {' '}<span className="text-zinc-600">=</span>{' '}
              <span className="text-emerald-400">Total: {formatThousands(totalUnits)} Units</span>
            </p>
          </div>
        )}

        {/* Visual Contribution Bar */}
        {isHot100 && (
          <div className="mb-6 space-y-2">
            <div className="flex justify-between items-center text-[10px] font-black uppercase tracking-widest text-zinc-400">
              <span>Metric Share</span>
              <span>100% of Chart Weight</span>
            </div>
            <div className="w-full h-3.5 bg-zinc-900 rounded-full overflow-hidden flex p-0.5 border border-zinc-800">
              <div 
                className="bg-cyan-500 h-full rounded-l-full transition-all duration-500" 
                style={{ width: `${hot100Breakdown?.streamingPct ?? 55}%` }} 
                title={`Streams: ${hot100Breakdown?.streamingPct ?? 55}%`}
              />
              <div 
                className="bg-emerald-500 h-full transition-all duration-500" 
                style={{ width: `${hot100Breakdown?.radioPct ?? 35}%` }} 
                title={`Radio: ${hot100Breakdown?.radioPct ?? 35}%`}
              />
              <div 
                className="bg-purple-500 h-full rounded-r-full transition-all duration-500" 
                style={{ width: `${hot100Breakdown?.salesPct ?? 10}%` }} 
                title={`Sales: ${hot100Breakdown?.salesPct ?? 10}%`}
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-bold text-zinc-400 px-1 pt-1">
              <div className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-cyan-500" />
                <span>Streams ({hot100Breakdown?.streamingPct ?? 50}%)</span>
              </div>
              <div className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                <span>Radio ({hot100Breakdown?.radioPct ?? 35}%)</span>
              </div>
              <div className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-purple-500" />
                <span>Sales ({hot100Breakdown?.salesPct ?? 15}%)</span>
              </div>
            </div>
          </div>
        )}

        {/* Detailed Metric Cards */}
        <div className="space-y-4">
          {/* Card 1: Streaming Tier Details */}
          <div className="p-5 rounded-2xl bg-zinc-900/80 border border-zinc-800 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-cyan-400">
                <Icons.Headphones size={18} />
                <h3 className="text-xs font-black uppercase tracking-wider">Tiered Audio & Video Streams</h3>
              </div>
              <span className="font-mono text-sm font-black text-cyan-300">
                {isHot100 ? `${streamsPts} pts` : `${formatThousands(seaUnits)} SEA Units`}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-2.5 pt-2">
              <div className="p-3 rounded-xl bg-black/40 border border-zinc-800">
                <p className="text-[9px] font-black uppercase tracking-wider text-zinc-500">Paid / Subscription (1,250:1)</p>
                <p className="text-base font-black text-zinc-200 mt-0.5">
                  {formatMillions(hot100Breakdown?.paidAudioStreams ?? Math.round(streams * 0.62))}
                </p>
                <p className="text-[9px] text-zinc-500">Apple Music / Spotify Prem</p>
              </div>

              <div className="p-3 rounded-xl bg-black/40 border border-zinc-800">
                <p className="text-[9px] font-black uppercase tracking-wider text-zinc-500">Ad-Supported (3,750:1)</p>
                <p className="text-base font-black text-zinc-200 mt-0.5">
                  {formatMillions(hot100Breakdown?.adSupportedAudioStreams ?? Math.round(streams * 0.28))}
                </p>
                <p className="text-[9px] text-zinc-500">Spotify Free / Amazon</p>
              </div>

              <div className="p-3 rounded-xl bg-black/40 border border-zinc-800">
                <p className="text-[9px] font-black uppercase tracking-wider text-zinc-500">Video / Programmed (3,750:1)</p>
                <p className="text-base font-black text-zinc-200 mt-0.5">
                  {formatMillions(hot100Breakdown?.programmedVideoStreams ?? Math.round(streams * 0.10))}
                </p>
                <p className="text-[9px] text-zinc-500">YouTube Music & Official Visuals</p>
              </div>
            </div>
          </div>

          {/* Card 2: Radio Impressions (Hot 100) */}
          {isHot100 && (
            <div className="p-5 rounded-2xl bg-zinc-900/80 border border-zinc-800 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-emerald-400">
                  <Icons.Radio size={18} />
                  <h3 className="text-xs font-black uppercase tracking-wider">Radio Airplay Audience Reach</h3>
                </div>
                <span className="font-mono text-sm font-black text-emerald-300">
                  {radioPts} pts
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2">
                <div className="p-3 rounded-xl bg-black/40 border border-zinc-800">
                  <p className="text-[9px] font-black uppercase tracking-wider text-zinc-500">Audience Impressions</p>
                  <p className="text-lg font-black text-zinc-200 mt-0.5">{formatMillions(radioImpr)}</p>
                  <p className="text-[9px] text-zinc-500">Mediabase & BDS monitored reach</p>
                </div>

                <div className="p-3 rounded-xl bg-black/40 border border-zinc-800">
                  <p className="text-[9px] font-black uppercase tracking-wider text-zinc-500">Weekly Radio Spins</p>
                  <p className="text-lg font-black text-zinc-200 mt-0.5">
                    {(hot100Breakdown?.weeklyRadioSpins ?? Math.round(radioImpr / 18500)).toLocaleString()} spins
                  </p>
                  <p className="text-[9px] text-zinc-500">Across Pop/CHR, Urban, AC, Hot AC</p>
                </div>
              </div>
            </div>
          )}

          {/* Card 3: Digital & Pure Sales */}
          <div className="p-5 rounded-2xl bg-zinc-900/80 border border-zinc-800 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-purple-400">
                <Icons.DollarSign size={18} />
                <h3 className="text-xs font-black uppercase tracking-wider">
                  {isHot100 ? 'Digital & Pure Track Sales' : 'Pure Album Sales & D2C Downloads'}
                </h3>
              </div>
              <span className="font-mono text-sm font-black text-purple-300">
                {isHot100 ? `${salesPts} pts` : `${formatThousands(pureSales)} Units`}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2">
              <div className="p-3 rounded-xl bg-black/40 border border-zinc-800">
                <p className="text-[9px] font-black uppercase tracking-wider text-zinc-500">
                  {((hot100Breakdown?.filteredBulkSales || 0) > 0 || (b200Breakdown?.filteredBulkSales || 0) > 0)
                    ? 'Certified Chart Sales'
                    : 'Total Track / Album Purchases'}
                </p>
                <p className="text-lg font-black text-zinc-200 mt-0.5">{formatThousands(sales)}</p>
                <p className="text-[9px] text-zinc-500">Counts toward official points</p>
              </div>

              <div className="p-3 rounded-xl bg-black/40 border border-zinc-800">
                <p className="text-[9px] font-black uppercase tracking-wider text-zinc-500">iTunes & D2C Store Split</p>
                <p className="text-lg font-black text-zinc-200 mt-0.5">
                  {formatThousands(hot100Breakdown?.itunesSales ?? Math.round(sales * 0.45))}
                </p>
                <p className="text-[9px] text-zinc-500">iTunes, Amazon & Artist Webstore</p>
              </div>
            </div>

            {/* Luminate Bulk-Buy & Fandom Audit Breakdown */}
            {((hot100Breakdown?.filteredBulkSales || 0) > 0 || (b200Breakdown?.filteredBulkSales || 0) > 0) && (
              <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-200/90 text-xs space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-amber-300 font-black uppercase tracking-wider text-[10px]">
                    <ShieldAlert size={14} className="text-amber-400" />
                    <span>Luminate Bulk-Buying & Fandom Audit</span>
                  </div>
                  <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
                    Audit Filter Applied
                  </span>
                </div>
                <p className="text-[11px] text-zinc-300 leading-relaxed">
                  Under Billboard and Luminate’s chart audit policy, digital downloads are capped at 1 copy per customer/card/IP per week. Coordinated fandom buying sprees and duplicate downloads were audited:
                </p>
                <div className="grid grid-cols-3 gap-2 text-center pt-1 font-mono">
                  <div className="bg-black/40 p-2 rounded-lg border border-zinc-800">
                    <span className="text-[8.5px] uppercase font-sans text-zinc-500 block">Gross Sales</span>
                    <span className="text-xs font-bold text-zinc-200">
                      {formatThousands(
                        isHot100 
                          ? (hot100Breakdown?.rawWeeklySales ?? (sales + (hot100Breakdown?.filteredBulkSales || 0)))
                          : (b200Breakdown?.rawPureSales ?? (sales + (b200Breakdown?.filteredBulkSales || 0)))
                      )}
                    </span>
                  </div>
                  <div className="bg-black/40 p-2 rounded-lg border border-zinc-800">
                    <span className="text-[8.5px] uppercase font-sans text-amber-400 block">Filtered Bulk</span>
                    <span className="text-xs font-bold text-rose-400">
                      -{formatThousands(isHot100 ? (hot100Breakdown?.filteredBulkSales || 0) : (b200Breakdown?.filteredBulkSales || 0))}
                    </span>
                  </div>
                  <div className="bg-black/40 p-2 rounded-lg border border-zinc-800">
                    <span className="text-[8.5px] uppercase font-sans text-emerald-400 block">Eligible Units</span>
                    <span className="text-xs font-bold text-emerald-300">{formatThousands(sales)}</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Card 4: Multi-Version / Remix Rollup (If applicable) */}
          {(hot100Breakdown?.combinedVersionsCount && hot100Breakdown.combinedVersionsCount > 0) ? (
            <div className="p-5 rounded-2xl bg-gradient-to-r from-indigo-950/60 to-purple-950/60 border border-indigo-500/40 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-indigo-300">
                  <Icons.Disc size={18} />
                  <h3 className="text-xs font-black uppercase tracking-wider">Multi-Version & Remix Combination Active</h3>
                </div>
                <span className="text-[10px] font-black uppercase tracking-widest px-2.5 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                  {hot100Breakdown.combinedVersionsCount} Versions Combined
                </span>
              </div>
              <p className="text-xs text-zinc-300 leading-relaxed">
                As per Billboard rules, all streams and sales from alternate releases (Sped Up, Slowed, Acoustic, Club, Feature Remixes) are combined into this primary entry as long as the original version remains dominant.
              </p>
              {hot100Breakdown.versionsList && hot100Breakdown.versionsList.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {hot100Breakdown.versionsList.map((ver, i) => (
                    <span key={i} className="px-2.5 py-1 rounded-lg text-[10px] font-bold bg-black/40 border border-white/10 text-zinc-300">
                      ⚡ {ver}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ) : null}
        </div>

        {/* Chart History Footer Stats */}
        <div className="mt-6 pt-4 border-t border-zinc-800/80 flex items-center justify-between text-xs text-zinc-400">
          <div>
            <span className="text-zinc-500 uppercase text-[10px] font-black tracking-widest mr-1.5">Peak Position:</span>
            <span className="text-white font-bold">#{entry.peak}</span>
          </div>
          <div>
            <span className="text-zinc-500 uppercase text-[10px] font-black tracking-widest mr-1.5">Weeks On Chart:</span>
            <span className="text-white font-bold">{entry.weeksOnChart} wks</span>
          </div>
          <div>
            <span className="text-zinc-500 uppercase text-[10px] font-black tracking-widest mr-1.5">Last Week:</span>
            <span className="text-white font-bold">{entry.lastWeek ? `#${entry.lastWeek}` : 'NEW'}</span>
          </div>
        </div>
      </div>
    </div>
  );
};
