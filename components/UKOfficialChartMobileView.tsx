import React, { useMemo, useState } from 'react';
import { Icons } from '../constants';
import { ChevronLeft, Menu, Search, X, Calendar, ArrowLeft, Layers, Play } from 'lucide-react';

export interface UKChartMobileEntry {
  id: string;
  rank: number;
  lastWeek: number | null;
  peak: number;
  weeksOnChart: number;
  title: string;
  artistName: string;
  coverArt: string | null;
  isPlayer?: boolean;
  debutPosition?: number;
  peakDate?: string;
  points?: number;
  activity?: number;
  sales?: number;
  label?: string;
  rawEntry: any;
}

interface UKOfficialChartMobileViewProps {
  isAlbums: boolean;
  weekDate?: string;
  dateRangeLabel: string;
  entries: UKChartMobileEntry[];
  onSwitchToSingles: () => void;
  onSwitchToAlbums: () => void;
  onSwitchToHistory: () => void;
  onBack: () => void;
  onOpenBreakdown?: (rawEntry: any) => void;
  weekDates?: string[];
  selectedWeekIndex?: number;
  onSelectWeekIndex?: (idx: number) => void;
}

const OfficialChartsAngledMark: React.FC<{ color?: string; size?: number }> = ({
  color = '#0529fa',
  size = 24,
}) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true" className="shrink-0">
    <path
      d="M17.5 3.5L26 12L21.2 16.8L17.5 13.1V20.5L13.5 16.5V7.5L17.5 3.5Z"
      fill={color}
    />
    <path
      d="M14.5 28.5L6 20L10.8 15.2L14.5 18.9V11.5L18.5 15.5V24.5L14.5 28.5Z"
      fill={color}
    />
  </svg>
);

export const OfficialChartsBrandMark: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div className={`inline-flex items-center gap-1.5 select-none ${className}`}>
    <OfficialChartsAngledMark color="#0529fa" size={26} />
    <div className="text-left leading-[0.9] text-[#0529fa] font-black tracking-[-0.03em] text-[15px]">
      <span className="block">Official</span>
      <span className="block">Charts</span>
    </div>
  </div>
);

const formatUkUnits = (num?: number) => {
  if (num === undefined || num === null || num <= 0) return '—';
  return Math.round(num).toLocaleString('en-US');
};

type QuickFilter = 'all' | 'top40' | 'top10' | 'new' | 'mine';

export const UKOfficialChartMobileView: React.FC<UKOfficialChartMobileViewProps> = ({
  isAlbums,
  weekDate,
  dateRangeLabel,
  entries,
  onSwitchToSingles,
  onSwitchToAlbums,
  onSwitchToHistory,
  onBack,
  onOpenBreakdown,
  weekDates,
  selectedWeekIndex,
  onSelectWeekIndex,
}) => {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'list' | 'cards'>('list');
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [quickFilter, setQuickFilter] = useState<QuickFilter>('all');

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return entries.slice(0, 100).filter((entry) => {
      if (quickFilter === 'top40' && entry.rank > 40) return false;
      if (quickFilter === 'top10' && entry.rank > 10) return false;
      if (quickFilter === 'new' && entry.lastWeek !== null) return false;
      if (quickFilter === 'mine' && !entry.isPlayer) return false;
      if (q) {
        return (
          entry.title.toLowerCase().includes(q) ||
          entry.artistName.toLowerCase().includes(q) ||
          (entry.label && entry.label.toLowerCase().includes(q))
        );
      }
      return true;
    });
  }, [entries, quickFilter, searchQuery]);

  const canGoPrev = selectedWeekIndex !== undefined && selectedWeekIndex > 0;
  const canGoNext =
    selectedWeekIndex !== undefined &&
    weekDates !== undefined &&
    selectedWeekIndex < weekDates.length - 1;

  const renderMovementArrow = (entry: UKChartMobileEntry) => {
    if (entry.lastWeek === null) {
      if (entry.weeksOnChart > 1) {
        return (
          <span className="text-[9.5px] font-black uppercase tracking-wider text-[#0529fa] leading-none">
            RE
          </span>
        );
      }
      return (
        <span className="text-[9.5px] font-black uppercase tracking-wider text-[#f45ac2] leading-none">
          NEW
        </span>
      );
    }
    if (entry.lastWeek === entry.rank) {
      return (
        <span className="text-[12px] font-black text-zinc-400 leading-none" aria-label="Non-mover">
          —
        </span>
      );
    }
    if (entry.lastWeek > entry.rank) {
      return (
        <svg width="11" height="9" viewBox="0 0 12 10" fill="#f45ac2" aria-label="Up">
          <path d="M6 0.5L11.5 9.5H0.5L6 0.5Z" />
        </svg>
      );
    }
    return (
      <svg width="11" height="9" viewBox="0 0 12 10" fill="#0529fa" aria-label="Down">
        <path d="M6 9.5L11.5 0.5H0.5L6 9.5Z" />
      </svg>
    );
  };

  const getLwColorClass = (entry: UKChartMobileEntry) => {
    if (entry.lastWeek === null) return 'text-[#f45ac2]';
    if (entry.lastWeek > entry.rank) return 'text-[#f45ac2]';
    if (entry.lastWeek < entry.rank) return 'text-[#0529fa]';
    return 'text-zinc-800';
  };

  const renderExpandedPanel = (entry: UKChartMobileEntry) => (
    <div className="mt-3 bg-[#f3f2ed] border border-zinc-200 p-3 space-y-2.5 animate-in slide-in-from-top-1 duration-150">
      <div className="grid grid-cols-4 gap-1.5 text-center">
        <div className="bg-white border border-zinc-200 px-1.5 py-2">
          <p className="text-[8.5px] font-bold uppercase tracking-wider text-zinc-500">
            {isAlbums ? 'Position' : 'Debut Pos'}
          </p>
          <p className="text-[14px] font-black text-black tabular-nums mt-0.5">
            #{isAlbums ? entry.rank : entry.debutPosition || entry.rank}
          </p>
        </div>
        <div className="bg-white border border-zinc-200 px-1.5 py-2">
          <p className="text-[8.5px] font-bold uppercase tracking-wider text-zinc-500">
            Peak Pos
          </p>
          <p className="text-[14px] font-black text-[#0529fa] tabular-nums mt-0.5">
            #{entry.peak}
          </p>
        </div>
        <div className="bg-white border border-zinc-200 px-1.5 py-2">
          <p className="text-[8.5px] font-bold uppercase tracking-wider text-zinc-500">
            Last Week
          </p>
          <p className="text-[14px] font-black text-black tabular-nums mt-0.5">
            {entry.lastWeek ? `#${entry.lastWeek}` : 'NEW'}
          </p>
        </div>
        <div className="bg-white border border-zinc-200 px-1.5 py-2">
          <p className="text-[8.5px] font-bold uppercase tracking-wider text-zinc-500">
            Wks In
          </p>
          <p className="text-[14px] font-black text-[#f45ac2] tabular-nums mt-0.5">
            {entry.weeksOnChart}
          </p>
        </div>
      </div>

      {isAlbums ? (
        <div className="flex items-center justify-between text-[11px] bg-white border border-zinc-200 px-3 py-2">
          <div>
            <span className="text-zinc-500 uppercase font-bold text-[9px] tracking-wider block">
              UK Chart Units
            </span>
            <span className="font-black text-black tabular-nums">
              {formatUkUnits(entry.activity)}
            </span>
          </div>
          <div className="text-right">
            <span className="text-zinc-500 uppercase font-bold text-[9px] tracking-wider block">
              Pure Sales
            </span>
            <span className="font-black text-[#f45ac2] tabular-nums">
              {formatUkUnits(entry.sales)}
            </span>
          </div>
        </div>
      ) : (
        <div className="flex items-center justify-between text-[11px] bg-white border border-zinc-200 px-3 py-2">
          <div>
            <span className="text-zinc-500 uppercase font-bold text-[9px] tracking-wider block">
              Peak Date
            </span>
            <span className="font-bold text-black">
              {entry.peakDate || weekDate || 'Current Week'}
            </span>
          </div>
          {entry.points !== undefined && (
            <div className="text-right">
              <span className="text-zinc-500 uppercase font-bold text-[9px] tracking-wider block">
                Chart Score
              </span>
              <span className="font-black text-[#0529fa] tabular-nums">
                {entry.points.toFixed(1)} pts
              </span>
            </div>
          )}
        </div>
      )}

      {(entry.isPlayer || (onOpenBreakdown && entry.rawEntry?.breakdown)) && (
        <div className="flex items-center gap-2">
          {entry.isPlayer && (
            <button
              type="button"
              onClick={onSwitchToHistory}
              className="flex-1 py-2 px-3 bg-[#f45ac2] hover:brightness-105 text-white text-[11px] font-extrabold uppercase tracking-wider transition-all cursor-pointer"
            >
              Artist UK History
            </button>
          )}
          {onOpenBreakdown && entry.rawEntry?.breakdown && (
            <button
              type="button"
              onClick={() => onOpenBreakdown(entry.rawEntry)}
              className="flex-1 py-2 px-3 bg-[#0529fa] hover:brightness-110 text-white text-[11px] font-extrabold uppercase tracking-wider transition-all cursor-pointer"
            >
              Full Breakdown
            </button>
          )}
        </div>
      )}
    </div>
  );

  return (
    <div className="h-full w-full bg-[#e4e4e7] text-zinc-900 flex flex-col overflow-hidden font-sans select-none animate-in fade-in duration-300">
      <div className="flex-1 w-full max-w-[430px] mx-auto bg-[#fcfbf7] flex flex-col relative overflow-hidden shadow-2xl border-x border-zinc-200">
        {/* Top Official Charts Header */}
        <header className="h-[54px] bg-[#fcfbf7] px-2.5 flex items-center justify-between shrink-0 relative z-30 border-b border-zinc-200/70">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onBack}
              title="Back to Dashboard"
              aria-label="Back to Dashboard"
              className="w-8 h-9 flex items-center justify-center text-[#0529fa] hover:opacity-70 transition-opacity cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5 stroke-[2.4]" />
            </button>
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              title="Official Charts Menu"
              aria-label="Official Charts Menu"
              className="w-9 h-9 rounded-full bg-[#8ba1fb] hover:bg-[#7690fa] flex items-center justify-center text-white transition-colors cursor-pointer"
            >
              {menuOpen ? <X className="w-4 h-4 stroke-[2.4]" /> : <Menu className="w-4 h-4 stroke-[2.4]" />}
            </button>
          </div>

          <OfficialChartsBrandMark />

          <button
            type="button"
            onClick={() => {
              setSearchOpen((prev) => {
                if (prev) setSearchQuery('');
                return !prev;
              });
              setMenuOpen(false);
            }}
            title="Search Chart"
            aria-label="Search Chart"
            className="w-9 h-9 rounded-full bg-[#8ba1fb] hover:bg-[#7690fa] flex items-center justify-center text-white transition-colors cursor-pointer"
          >
            {searchOpen ? <X className="w-4 h-4 stroke-[2.4]" /> : <Search className="w-4 h-4 stroke-[2.4]" />}
          </button>
        </header>

        {/* Bright Pink Navigation Strip */}
        <nav className="bg-[#ff56c7] text-white px-4 h-[36px] flex items-center justify-between gap-2 text-[11.5px] font-semibold uppercase tracking-[0.04em] shrink-0 z-20">
          <button
            type="button"
            onClick={() => {
              onSwitchToSingles();
              setExpandedId(null);
            }}
            className={`whitespace-nowrap shrink-0 cursor-pointer ${
              !isAlbums ? 'underline underline-offset-4 font-extrabold' : 'opacity-90 hover:opacity-100'
            }`}
          >
            SINGLES
          </button>
          <button
            type="button"
            onClick={() => {
              onSwitchToAlbums();
              setExpandedId(null);
            }}
            className={`whitespace-nowrap shrink-0 cursor-pointer ${
              isAlbums ? 'underline underline-offset-4 font-extrabold' : 'opacity-90 hover:opacity-100'
            }`}
          >
            ALBUMS
          </button>
          <button
            type="button"
            onClick={onSwitchToHistory}
            className="whitespace-nowrap shrink-0 opacity-90 hover:opacity-100 hover:underline underline-offset-4 cursor-pointer"
          >
            HISTORY
          </button>
        </nav>

        {/* Inline Search Input */}
        {searchOpen && (
          <div className="bg-white border-b border-zinc-200 px-3.5 py-2.5 flex items-center gap-2 shrink-0 z-20">
            <Search className="w-4 h-4 text-zinc-400 shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={isAlbums ? 'Filter albums or artists...' : 'Filter songs or artists...'}
              autoFocus
              className="w-full text-[13px] text-zinc-900 placeholder:text-zinc-400 focus:outline-none bg-transparent font-medium"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="text-[11px] font-bold text-[#f45ac2] hover:underline px-1.5 cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>
        )}

        {/* Slide-down Menu Overlay */}
        {menuOpen && (
          <div
            className="absolute top-[90px] inset-x-0 bottom-0 bg-black/40 z-40 flex flex-col animate-in fade-in duration-150"
            onClick={() => setMenuOpen(false)}
          >
            <div
              className="bg-white border-b border-zinc-200 shadow-2xl p-4 space-y-3"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onBack();
                }}
                className="w-full py-2.5 px-3 bg-zinc-100 hover:bg-zinc-200 text-zinc-900 font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Return to Hub
              </button>

              <div className="divide-y divide-zinc-100 border border-zinc-200">
                <button
                  type="button"
                  onClick={() => {
                    onSwitchToSingles();
                    setMenuOpen(false);
                  }}
                  className={`w-full px-3.5 py-3 text-left text-xs font-extrabold uppercase tracking-wider flex items-center justify-between cursor-pointer ${
                    !isAlbums ? 'bg-[#0529fa] text-white' : 'text-zinc-900 hover:bg-zinc-50'
                  }`}
                >
                  <span>Official Singles Chart Top 100</span>
                  {!isAlbums && <span className="text-[#ff56c7] text-[10px]">ACTIVE</span>}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onSwitchToAlbums();
                    setMenuOpen(false);
                  }}
                  className={`w-full px-3.5 py-3 text-left text-xs font-extrabold uppercase tracking-wider flex items-center justify-between cursor-pointer ${
                    isAlbums ? 'bg-[#0529fa] text-white' : 'text-zinc-900 hover:bg-zinc-50'
                  }`}
                >
                  <span>Official Albums Chart Top 100</span>
                  {isAlbums && <span className="text-[#ff56c7] text-[10px]">ACTIVE</span>}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onSwitchToHistory();
                  }}
                  className="w-full px-3.5 py-3 text-left text-xs font-extrabold uppercase tracking-wider text-zinc-900 hover:bg-zinc-50 flex items-center justify-between cursor-pointer"
                >
                  <span>Your Official UK Chart History</span>
                  <span className="text-[#f45ac2] text-[10px]">VIEW</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Main Scrollable Content */}
        <div className="flex-1 overflow-y-auto bg-[#fcfbf7] custom-scroll">
          {/* Royal Blue Full-Width Official Chart Banner (matching reference screenshot) */}
          <div className="bg-[#0529fa] text-white px-4 py-3.5 flex items-center justify-center gap-2.5">
            <OfficialChartsAngledMark color="#ffffff" size={24} />
            <h1 className="text-[20px] tracking-[-0.01em] leading-none">
              <span className="font-black">Official</span>{' '}
              <span className="font-light">{isAlbums ? 'Albums Chart' : 'Singles Chart'}</span>
            </h1>
          </div>

          {/* Week Selector & Quick Filters */}
          <div className="px-3.5 pt-3 pb-2 bg-[#fcfbf7] border-b border-zinc-200/80 space-y-2.5">
            <div className="flex items-center justify-between border border-zinc-300 bg-white h-[36px] px-1.5 rounded-[3px]">
              <button
                type="button"
                disabled={!canGoPrev}
                onClick={() => {
                  if (onSelectWeekIndex && selectedWeekIndex !== undefined) {
                    onSelectWeekIndex(Math.max(0, selectedWeekIndex - 1));
                  }
                }}
                aria-label="Previous chart week"
                className="w-8 h-8 flex items-center justify-center text-[#0529fa] hover:text-[#f45ac2] disabled:opacity-30 transition-colors cursor-pointer font-black text-base"
              >
                ‹
              </button>
              <div className="flex items-center justify-center gap-1.5 min-w-0 px-1">
                <Calendar className="w-3.5 h-3.5 text-[#f45ac2] shrink-0" />
                <span className="text-[11.5px] font-bold text-zinc-900 truncate">
                  {dateRangeLabel}
                </span>
              </div>
              <button
                type="button"
                disabled={!canGoNext}
                onClick={() => {
                  if (onSelectWeekIndex && selectedWeekIndex !== undefined && weekDates) {
                    onSelectWeekIndex(Math.min(weekDates.length - 1, selectedWeekIndex + 1));
                  }
                }}
                aria-label="Next chart week"
                className="w-8 h-8 flex items-center justify-center text-[#0529fa] hover:text-[#f45ac2] disabled:opacity-30 transition-colors cursor-pointer font-black text-base"
              >
                ›
              </button>
            </div>

            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setViewMode((prev) => (prev === 'list' ? 'cards' : 'list'))}
                className="inline-flex items-center gap-1.5 text-[14px] text-zinc-900 hover:text-[#0529fa] transition-colors shrink-0 cursor-pointer"
              >
                <Layers className="w-4 h-4 stroke-[1.7]" />
                <span>{viewMode === 'list' ? 'view as cards' : 'view as list'}</span>
              </button>

              <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
                {([
                  { key: 'all', label: 'Top 100' },
                  { key: 'top40', label: 'Top 40' },
                  { key: 'top10', label: 'Top 10' },
                  { key: 'new', label: 'New' },
                  { key: 'mine', label: 'Mine' },
                ] as const).map((f) => {
                  const active = quickFilter === f.key;
                  return (
                    <button
                      key={f.key}
                      type="button"
                      onClick={() => setQuickFilter(f.key)}
                      className={`h-[26px] px-2 text-[10px] font-bold uppercase tracking-wider border rounded-[3px] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-[#0529fa] border-[#0529fa] text-white'
                          : 'bg-white border-zinc-300 text-zinc-800 hover:border-[#f45ac2] hover:text-[#f45ac2]'
                      }`}
                    >
                      {f.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Chart Entries List / Cards */}
          {filteredEntries.length > 0 ? (
            viewMode === 'cards' ? (
              <div className="p-3.5 grid grid-cols-2 gap-3">
                {filteredEntries.map((entry, idx) => {
                  const isExpanded = expandedId === entry.id;
                  return (
                    <div
                      key={`${entry.id}-${entry.rank}-${idx}`}
                      className="bg-white border border-zinc-200 rounded-[4px] overflow-hidden flex flex-col"
                    >
                      <div
                        onClick={() => setExpandedId(isExpanded ? null : entry.id)}
                        className="aspect-square bg-[#f4f3ef] relative overflow-hidden cursor-pointer"
                      >
                        {entry.coverArt ? (
                          <img
                            src={entry.coverArt}
                            alt={entry.title}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover block"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-zinc-300">
                            <Icons.Music className="w-8 h-8" />
                          </div>
                        )}
                        <div className="absolute top-1.5 left-1.5 bg-white/95 px-2 py-0.5 rounded-[3px] flex items-center gap-1.5 shadow-sm">
                          <span className="text-[14px] font-black text-black tabular-nums leading-none">
                            {entry.rank}
                          </span>
                          {renderMovementArrow(entry)}
                        </div>
                      </div>

                      <div className="p-2.5 flex-1 flex flex-col justify-between">
                        <div>
                          <h3 className="text-[12.5px] font-black uppercase text-black leading-tight line-clamp-2 break-words">
                            {entry.title}
                          </h3>
                          <p className="text-[11px] italic uppercase text-zinc-800 truncate mt-0.5">
                            {entry.artistName}
                          </p>
                        </div>

                        <div className="mt-2 pt-2 border-t border-zinc-100 flex items-center justify-between gap-1">
                          <div className="text-[11px] text-zinc-900 tabular-nums leading-tight">
                            LW:{' '}
                            <span className={`font-black ${getLwColorClass(entry)}`}>
                              {entry.lastWeek ?? 'NEW'}
                            </span>{' '}
                            Pk: <span className="font-black text-[#0529fa]">{entry.peak}</span> Wk:{' '}
                            <span className="font-black text-[#f45ac2]">{entry.weeksOnChart}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => setExpandedId(isExpanded ? null : entry.id)}
                            aria-label="Show chart facts"
                            className="w-6 h-6 rounded-full border-[1.6px] border-zinc-700 text-zinc-800 flex items-center justify-center font-serif font-bold text-[12px] shrink-0 cursor-pointer"
                          >
                            i
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="px-3.5 divide-y divide-zinc-300/80 border-b border-zinc-300/80">
                {filteredEntries.map((entry, idx) => {
                  const isExpanded = expandedId === entry.id;

                  return (
                    <div key={`${entry.id}-${entry.rank}-${idx}`} className="py-3.5">
                      <div className="flex items-center gap-3">
                        {/* Rank Number & Up/Down Triangle */}
                        <div className="w-[34px] shrink-0 flex flex-col items-center justify-center text-center">
                          <span className="text-[28px] font-black text-black leading-none tracking-tight tabular-nums">
                            {entry.rank}
                          </span>
                          <div className="mt-1.5 h-[12px] flex items-center justify-center">
                            {renderMovementArrow(entry)}
                          </div>
                        </div>

                        {/* Cover Art Square with Centered Play Circle Overlay */}
                        <div
                          onClick={() => setExpandedId(isExpanded ? null : entry.id)}
                          className="w-[68px] h-[68px] shrink-0 rounded-[4px] bg-[#f4f3ef] border border-zinc-200/80 relative overflow-hidden flex items-center justify-center cursor-pointer"
                        >
                          {entry.coverArt ? (
                            <>
                              <img
                                src={entry.coverArt}
                                alt={entry.title}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover block"
                              />
                              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                                <div className="w-8 h-8 rounded-full border-2 border-white/95 bg-black/20 flex items-center justify-center">
                                  <Play className="w-3.5 h-3.5 text-white fill-white ml-0.5" />
                                </div>
                              </div>
                            </>
                          ) : (
                            <div className="w-8 h-8 rounded-full border-2 border-white bg-zinc-200/80 flex items-center justify-center">
                              <Play className="w-3.5 h-3.5 text-white fill-white ml-0.5" />
                            </div>
                          )}
                        </div>

                        {/* Uppercase Title, Italic Artist, LW / Peak / Weeks */}
                        <div
                          onClick={() => setExpandedId(isExpanded ? null : entry.id)}
                          className="flex-1 min-w-0 cursor-pointer"
                        >
                          <h3 className="text-[15.5px] font-black uppercase tracking-[-0.01em] text-black leading-[1.12] line-clamp-2 break-words">
                            {entry.title}
                          </h3>
                          <p className="text-[13.5px] italic uppercase text-zinc-900 truncate mt-0.5 leading-tight">
                            {entry.artistName}
                            {entry.isPlayer && (
                              <span className="not-italic ml-1.5 text-[10px] font-black text-[#f45ac2]">
                                · YOU
                              </span>
                            )}
                          </p>
                          <p className="text-[12.5px] text-zinc-900 mt-1.5 leading-snug tabular-nums">
                            LW:{' '}
                            <span className={`font-black ${getLwColorClass(entry)}`}>
                              {entry.lastWeek ?? 'NEW'}
                            </span>{' '}
                            Peak: <span className="font-black text-[#0529fa]">{entry.peak}</span>,{' '}
                            Weeks: <span className="font-black text-[#f45ac2]">{entry.weeksOnChart}</span>
                          </p>
                        </div>

                        {/* Outlined (i) Info Button */}
                        <button
                          type="button"
                          onClick={() => setExpandedId(isExpanded ? null : entry.id)}
                          aria-label={isExpanded ? 'Hide chart facts' : 'Show chart facts'}
                          className={`w-7 h-7 rounded-full border-[1.8px] flex items-center justify-center font-serif font-bold text-[14px] shrink-0 transition-colors cursor-pointer ${
                            isExpanded
                              ? 'border-[#0529fa] bg-[#0529fa] text-white'
                              : 'border-zinc-700 text-zinc-800 hover:border-[#0529fa] hover:text-[#0529fa]'
                          }`}
                        >
                          i
                        </button>
                      </div>

                      {isExpanded && renderExpandedPanel(entry)}
                    </div>
                  );
                })}
              </div>
            )
          ) : (
            <div className="py-20 px-6 text-center space-y-2.5">
              <div className="w-11 h-11 bg-[#f3f2ed] flex items-center justify-center mx-auto text-[#0529fa]">
                <Icons.Music className="w-5 h-5" />
              </div>
              <p className="text-sm font-black text-zinc-900 uppercase tracking-tight">
                {searchQuery.trim()
                  ? 'No Matching Entries'
                  : quickFilter === 'mine'
                  ? 'None of Your Releases Charting Here'
                  : 'Chart Not Compiled Yet'}
              </p>
              <p className="text-xs text-zinc-500 leading-relaxed">
                {searchQuery.trim()
                  ? `No ${isAlbums ? 'albums' : 'singles'} matched "${searchQuery}" this week.`
                  : quickFilter !== 'all'
                  ? 'Try switching back to Top 100 to view the full Official Charts rundown.'
                  : `The Official ${isAlbums ? 'Albums' : 'Singles'} Chart updates every Friday.`}
              </p>
            </div>
          )}

          {/* Footer Disclaimer */}
          <footer className="px-4 py-5 bg-[#f3f2ed] border-t border-zinc-200 text-[10.5px] text-zinc-500 space-y-1">
            <p className="font-extrabold uppercase tracking-wider text-[#0529fa]">
              Official Charts Company · United Kingdom
            </p>
            <p className="leading-relaxed">
              Official UK Singles & Albums Charts are compiled weekly from Friday to Thursday and published every Friday.
            </p>
          </footer>
        </div>
      </div>
    </div>
  );
};

export default UKOfficialChartMobileView;
