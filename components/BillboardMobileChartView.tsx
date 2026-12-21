import React, { useState } from 'react';
import { Icons } from '../constants';
import { ChevronDown, ChevronLeft, Menu, Search, X, Film, ArrowLeft, Calendar, Check } from 'lucide-react';

export interface MobileBillboardChartOption {
  key: string;
  label: string;
  badge?: string;
}

export interface MobileBillboardEntry {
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

interface BillboardMobileChartViewProps {
  chartTitle: string;
  weekDate?: string;
  entries: MobileBillboardEntry[];
  chartOptions: MobileBillboardChartOption[];
  currentView: string;
  onSelectView: (key: string) => void;
  onBack: () => void;
  onOpenBreakdown: (rawEntry: any) => void;
  onOpenVideoModal: () => void;
  weekDates?: string[];
  selectedWeekIndex?: number;
  onSelectWeekIndex?: (idx: number) => void;
  emptyMessage: string;
  isAlbumChart?: boolean;
}

const formatCompactNumber = (num?: number) => {
  if (num === undefined || num === null) return '0';
  if (num >= 1000000) return (num / 1000000).toFixed(1).replace(/\.0$/, '') + 'M';
  if (num >= 1000) return (num / 1000).toFixed(1).replace(/\.0$/, '') + 'K';
  return num.toLocaleString();
};

const UpArrowIcon = () => (
  <svg width="11" height="11" viewBox="0 0 12 12" fill="none" className="text-[#059669]">
    <path d="M6 1.5V10.5M6 1.5L2.5 5M6 1.5L9.5 5" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const DownArrowIcon = () => (
  <svg width="11" height="11" viewBox="0 0 12 12" fill="none" className="text-[#dc2626]">
    <path d="M6 10.5V1.5M6 10.5L2.5 7M6 10.5L9.5 7" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const SteadyArrowIcon = () => (
  <svg width="11" height="11" viewBox="0 0 12 12" fill="none" className="text-zinc-500">
    <path d="M1.5 6H10.5M10.5 6L7 2.5M10.5 6L7 9.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const SolidStarIcon = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" className="text-black">
    <path d="M12 2l2.9 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l7.1-1.01L12 2z" />
  </svg>
);

const CircledStarIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className="text-black">
    <circle cx="12" cy="12" r="9.5" stroke="currentColor" strokeWidth="1.6" />
    <path
      d="M12 6.3l1.65 3.55 3.9.55-2.82 2.75.67 3.88L12 15.18l-3.4 1.85.67-3.88-2.82-2.75 3.9-.55L12 6.3z"
      fill="currentColor"
    />
  </svg>
);

export const BillboardMobileChartView: React.FC<BillboardMobileChartViewProps> = ({
  chartTitle,
  weekDate,
  entries,
  chartOptions,
  currentView,
  onSelectView,
  onBack,
  onOpenBreakdown,
  onOpenVideoModal,
  weekDates,
  selectedWeekIndex,
  onSelectWeekIndex,
  emptyMessage,
  isAlbumChart = false,
}) => {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showInfoModal, setShowInfoModal] = useState(false);

  const filteredEntries = searchQuery.trim()
    ? entries.filter(
        (e) =>
          e.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          e.artistName.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : entries;

  const renderTrendIndicator = (entry: MobileBillboardEntry) => {
    if (entry.lastWeek === null) {
      if (entry.weeksOnChart > 1) {
        return <span className="text-[8.5px] font-black tracking-tight text-sky-400 uppercase leading-none">RE</span>;
      }
      return <span className="text-[8.5px] font-black tracking-tight text-[#10b981] uppercase leading-none">NEW</span>;
    }
    if (entry.lastWeek > entry.rank) return <UpArrowIcon />;
    if (entry.lastWeek < entry.rank) return <DownArrowIcon />;
    return <SteadyArrowIcon />;
  };

  const renderAwardIcon = (entry: MobileBillboardEntry) => {
    // Circled star: Debut OR major gain of 4+ positions (e.g., Dark Horse 11 -> 6)
    if (entry.lastWeek === null || entry.lastWeek - entry.rank >= 4) {
      return <CircledStarIcon />;
    }
    // Solid star: #1 OR rising on the chart
    if (entry.rank === 1 || entry.lastWeek > entry.rank) {
      return <SolidStarIcon />;
    }
    return null;
  };

  return (
    <div className="h-full w-full bg-[#e4e4e7] text-black flex flex-col overflow-hidden font-sans select-none animate-in fade-in duration-300">
      {/* Mobile Viewport Frame */}
      <div className="flex-1 w-full max-w-[430px] mx-auto bg-white flex flex-col relative overflow-hidden shadow-2xl border-x border-zinc-200">
        {/* Top White Navbar */}
        <header className="h-[52px] bg-white px-2.5 flex items-center justify-between shrink-0 relative z-30 border-b border-zinc-200 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
          <div className="flex items-center">
            <button
              onClick={onBack}
              title="Back to Dashboard"
              aria-label="Back to Dashboard"
              className="w-8 h-10 flex items-center justify-center text-black hover:opacity-60 transition-opacity cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5 stroke-[2.4]" />
            </button>
            <button
              onClick={() => {
                setMenuOpen((prev) => !prev);
                setDropdownOpen(false);
              }}
              title="Menu"
              aria-label="Open Billboard Menu"
              className="w-9 h-10 flex items-center justify-center text-black hover:opacity-60 transition-opacity cursor-pointer"
            >
              {menuOpen ? <X className="w-5 h-5 stroke-[2.4]" /> : <Menu className="w-6 h-6 stroke-[2.2]" />}
            </button>
          </div>

          <button
            onClick={() => {
              setDropdownOpen((prev) => !prev);
              setMenuOpen(false);
            }}
            className="text-[26px] font-black lowercase text-black leading-none tracking-[-0.065em] select-none cursor-pointer"
            style={{ fontFamily: "'Plus Jakarta Sans', 'Arial Black', 'Helvetica Neue', sans-serif" }}
            title="Switch Chart"
          >
            billboard
          </button>

          <button
            onClick={() => {
              setSearchOpen((prev) => {
                if (prev) setSearchQuery('');
                return !prev;
              });
              setMenuOpen(false);
              setDropdownOpen(false);
            }}
            title="Search Chart"
            aria-label="Search Chart"
            className="w-10 h-10 flex items-center justify-center text-black hover:opacity-60 transition-opacity cursor-pointer"
          >
            {searchOpen ? <X className="w-5 h-5 stroke-[2.2]" /> : <Search className="w-[22px] h-[22px] stroke-[2]" />}
          </button>
        </header>

        {/* Inline Search Input */}
        {searchOpen && (
          <div className="bg-white border-b border-zinc-200 px-3 py-2 flex items-center gap-2 shrink-0 z-20">
            <Search className="w-4 h-4 text-zinc-400 shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter song or artist..."
              autoFocus
              className="w-full text-[13px] text-black placeholder:text-zinc-400 focus:outline-none bg-transparent"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="text-[11px] font-bold text-zinc-400 hover:text-black px-1.5"
              >
                Clear
              </button>
            )}
          </div>
        )}

        {/* Hamburger Slide-Down Menu */}
        {menuOpen && (
          <div className="absolute top-[52px] inset-x-0 bottom-0 bg-black/40 z-40 flex flex-col animate-in fade-in duration-150" onClick={() => setMenuOpen(false)}>
            <div
              className="bg-white border-b border-zinc-200 shadow-xl max-h-[82%] overflow-y-auto custom-scroll"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-3 border-b border-zinc-100 flex items-center justify-between gap-2">
                <button
                  onClick={() => {
                    setMenuOpen(false);
                    onBack();
                  }}
                  className="flex-1 py-2.5 px-3 bg-zinc-100 hover:bg-zinc-200 text-black font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Dashboard
                </button>
                <button
                  onClick={() => {
                    setMenuOpen(false);
                    onOpenVideoModal();
                  }}
                  className="flex-1 py-2.5 px-3 bg-[#1550df] hover:bg-[#1142bd] text-white font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <Film className="w-3.5 h-3.5" />
                  Chart Video
                </button>
              </div>

              {weekDates && weekDates.length > 1 && onSelectWeekIndex && selectedWeekIndex !== undefined && (
                <div className="px-4 py-3 border-b border-zinc-100 bg-zinc-50 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-zinc-600 uppercase tracking-wider">
                    <Calendar className="w-3.5 h-3.5 text-[#1550df]" />
                    <span>Chart Week</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      disabled={selectedWeekIndex <= 0}
                      onClick={() => onSelectWeekIndex(Math.max(0, selectedWeekIndex - 1))}
                      className="px-2.5 py-1 bg-white border border-zinc-300 text-xs font-bold disabled:opacity-40 hover:bg-zinc-100 cursor-pointer"
                    >
                      ‹ Prev
                    </button>
                    <span className="text-[11px] font-bold text-black px-1.5 tabular-nums">
                      {selectedWeekIndex + 1}/{weekDates.length}
                    </span>
                    <button
                      disabled={selectedWeekIndex >= weekDates.length - 1}
                      onClick={() => onSelectWeekIndex(Math.min(weekDates.length - 1, selectedWeekIndex + 1))}
                      className="px-2.5 py-1 bg-white border border-zinc-300 text-xs font-bold disabled:opacity-40 hover:bg-zinc-100 cursor-pointer"
                    >
                      Next ›
                    </button>
                  </div>
                </div>
              )}

              <div className="py-1">
                <p className="px-4 py-2 text-[10px] font-black uppercase tracking-widest text-zinc-400">
                  Billboard Charts
                </p>
                {chartOptions.map((opt) => {
                  const active = opt.key === currentView;
                  return (
                    <button
                      key={opt.key}
                      onClick={() => {
                        onSelectView(opt.key);
                        setMenuOpen(false);
                      }}
                      className={`w-full px-4 py-3 text-left flex items-center justify-between text-sm font-bold border-t border-zinc-100 transition-colors cursor-pointer ${
                        active ? 'bg-[#1550df]/10 text-[#1550df]' : 'text-zinc-900 hover:bg-zinc-50'
                      }`}
                    >
                      <span>{opt.label}</span>
                      <div className="flex items-center gap-2">
                        {opt.badge && (
                          <span className="text-[9px] bg-black text-white px-1.5 py-0.5 font-mono font-bold uppercase">
                            {opt.badge}
                          </span>
                        )}
                        {active && <Check className="w-4 h-4 text-[#1550df]" />}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Chart Title & Week Banner */}
        <div className="bg-[#f1f1f1] px-4 py-3.5 text-center shrink-0 border-b border-zinc-200/70 relative z-20">
          <div className="relative inline-block">
            <button
              onClick={() => {
                setDropdownOpen((prev) => !prev);
                setMenuOpen(false);
              }}
              className={`inline-flex items-center justify-center gap-1.5 ${
                chartTitle.length > 26 ? 'text-[17px]' : chartTitle.length > 20 ? 'text-[19.5px]' : 'text-[23px]'
              } font-[900] tracking-[-0.03em] text-black leading-tight hover:opacity-80 transition-opacity cursor-pointer max-w-full`}
            >
              <span className="break-words">{chartTitle}</span>
              <ChevronDown className={`w-4 h-4 shrink-0 text-zinc-500 transition-transform ${dropdownOpen ? 'rotate-180' : ''}`} />
            </button>

            {dropdownOpen && (
              <div className="absolute left-1/2 -translate-x-1/2 top-full mt-2 w-72 bg-white border border-zinc-300 shadow-xl z-50 text-left divide-y divide-zinc-100 max-h-80 overflow-y-auto custom-scroll">
                {chartOptions.map((opt) => (
                  <button
                    key={opt.key}
                    onClick={() => {
                      onSelectView(opt.key);
                      setDropdownOpen(false);
                    }}
                    className={`w-full px-4 py-3 text-xs font-extrabold uppercase tracking-wider flex items-center justify-between transition-colors cursor-pointer ${
                      opt.key === currentView ? 'bg-[#1550df] text-white' : 'text-black hover:bg-zinc-100'
                    }`}
                  >
                    <span>{opt.label}</span>
                    {opt.badge && (
                      <span className={`text-[9px] px-1.5 py-0.5 font-mono font-bold ${opt.key === currentView ? 'bg-white text-[#1550df]' : 'bg-black text-white'}`}>
                        {opt.badge}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>

          <p className="text-[11px] font-bold tracking-[0.13em] text-[#1f1f1f] uppercase mt-1">
            WEEK OF {(weekDate || 'TBD').toUpperCase()}
          </p>
        </div>

        {/* Royal Blue Column Header Bar */}
        <div className="bg-[#1550df] text-white flex items-stretch shrink-0 select-none">
          <div className="w-[70px] shrink-0" />
          <div className="w-[50px] shrink-0 py-2 flex flex-col items-center justify-center text-center text-[9px] font-bold leading-[1.15] tracking-[0.03em] uppercase">
            <span>THIS</span>
            <span>WEEK</span>
          </div>
          <div className="flex-1 min-w-0 flex items-stretch">
            <div className="flex-1 py-1.5 flex flex-col items-center justify-center text-center">
              <span className="text-[9px] font-bold leading-[1.1] tracking-[0.03em] uppercase">AWARD</span>
              <button
                onClick={() => setShowInfoModal(true)}
                title="Chart Award Legend"
                aria-label="Chart Award Legend"
                className="mt-0.5 w-3.5 h-3.5 rounded-full bg-white text-[#1550df] font-black text-[9px] leading-none flex items-center justify-center hover:scale-110 transition-transform cursor-pointer"
              >
                i
              </button>
            </div>
            <div className="flex-1 py-2 flex flex-col items-center justify-center text-center text-[9px] font-bold leading-[1.15] tracking-[0.03em] uppercase">
              <span>LAST</span>
              <span>WEEK</span>
            </div>
            <div className="flex-1 py-2 flex flex-col items-center justify-center text-center text-[9px] font-bold leading-[1.15] tracking-[0.03em] uppercase px-0.5">
              <span>PEAK POS.</span>
            </div>
            <div className="flex-1 py-2 flex flex-col items-center justify-center text-center text-[9px] font-bold leading-[1.15] tracking-[0.03em] uppercase">
              <span>WKS ON</span>
              <span>CHART</span>
            </div>
            <div className="w-[32px] shrink-0" />
          </div>
        </div>

        {/* Scrollable Chart Rows */}
        <div className="flex-1 overflow-y-auto bg-white custom-scroll">
          {filteredEntries.map((entry, idx) => {
            const isExpanded = expandedId === entry.id;
            const awardIcon = renderAwardIcon(entry);

            return (
              <div key={`${entry.id}-${entry.rank}-${idx}`} className="flex flex-col border-b border-zinc-200">
                <div
                  onClick={() => onOpenBreakdown(entry.rawEntry)}
                  className="flex items-stretch min-h-[86px] bg-white cursor-pointer hover:bg-zinc-50/80 transition-colors"
                >
                  {/* Left Artwork */}
                  <div className="w-[70px] shrink-0 bg-zinc-200 relative overflow-hidden">
                    {entry.coverArt ? (
                      <img
                        src={entry.coverArt}
                        alt={entry.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover block"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-zinc-400 bg-zinc-200">
                        <Icons.Music />
                      </div>
                    )}
                  </div>

                  {/* Dark Rank Column */}
                  <div className="w-[50px] shrink-0 bg-[#16171e] text-white flex flex-col items-center justify-center py-2 px-1 border-b border-white/10">
                    <span className="text-[22px] font-black leading-none tracking-tight text-white tabular-nums">
                      {entry.rank}
                    </span>
                    <div className="mt-1.5 flex items-center justify-center">
                      {renderTrendIndicator(entry)}
                    </div>
                  </div>

                  {/* Right Info & Stats Strip */}
                  <div className="flex-1 min-w-0 flex flex-col">
                    {/* Top White Title & Artist */}
                    <div className="flex-1 px-2.5 py-2 flex flex-col justify-center bg-white min-w-0">
                      <h3 className={`${
                        entry.title.length > 34
                          ? 'text-[10.5px]'
                          : entry.title.length > 24
                          ? 'text-[12px]'
                          : entry.title.length > 16
                          ? 'text-[13.5px]'
                          : 'text-[15px]'
                      } font-extrabold text-black leading-[1.18] break-words line-clamp-2`}>
                        {entry.title}
                      </h3>
                      <p className={`${
                        entry.artistName.length > 34
                          ? 'text-[9.5px]'
                          : entry.artistName.length > 24
                          ? 'text-[10.5px]'
                          : entry.artistName.length > 16
                          ? 'text-[11.5px]'
                          : 'text-[13px]'
                      } font-normal text-[#262626] leading-[1.18] break-words line-clamp-2 mt-0.5`}>
                        {entry.artistName}
                      </p>
                    </div>

                    {/* Bottom Light Grey 5-Cell Stats Strip */}
                    <div className="h-[34px] shrink-0 flex items-stretch bg-[#f3f3f5] border-t border-zinc-100">
                      <div className="flex-1 flex items-center justify-center border-r border-white">
                        {awardIcon}
                      </div>
                      <div className="flex-1 flex items-center justify-center border-r border-white text-[13px] font-normal text-zinc-800 tabular-nums">
                        {entry.lastWeek ?? '–'}
                      </div>
                      <div className="flex-1 flex items-center justify-center border-r border-white text-[13px] font-normal text-zinc-800 tabular-nums">
                        {entry.peak}
                      </div>
                      <div className="flex-1 flex items-center justify-center border-r border-white text-[13px] font-normal text-zinc-800 tabular-nums">
                        {entry.weeksOnChart}
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setExpandedId(isExpanded ? null : entry.id);
                        }}
                        aria-label={isExpanded ? 'Collapse details' : 'Expand details'}
                        className="w-[32px] shrink-0 flex items-center justify-center bg-[#ebebee] hover:bg-[#dfe0e4] text-zinc-500 hover:text-black text-[17px] font-medium leading-none transition-colors cursor-pointer"
                      >
                        {isExpanded ? '−' : '+'}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Expanded Panel */}
                {isExpanded && (
                  <div className="bg-[#16171e] text-white px-4 py-4 border-t border-zinc-800 space-y-3 animate-in slide-in-from-top-1 duration-150">
                    {isAlbumChart ? (
                      <div className="grid grid-cols-3 gap-2 text-center">
                        <div className="bg-white/5 p-2.5 rounded">
                          <p className="text-[9px] font-bold uppercase tracking-wider text-zinc-400">Activity</p>
                          <p className="text-base font-black text-white tabular-nums mt-0.5">
                            {formatCompactNumber(entry.activity)}
                          </p>
                        </div>
                        <div className="bg-white/5 p-2.5 rounded">
                          <p className="text-[9px] font-bold uppercase tracking-wider text-zinc-400">Albums</p>
                          <p className="text-base font-black text-white tabular-nums mt-0.5">
                            {formatCompactNumber(entry.sales)}
                          </p>
                        </div>
                        <div className="bg-white/5 p-2.5 rounded">
                          <p className="text-[9px] font-bold uppercase tracking-wider text-zinc-400">Peak</p>
                          <p className="text-base font-black text-[#00eb9c] tabular-nums mt-0.5">
                            #{entry.peak}
                          </p>
                        </div>
                      </div>
                    ) : (
                      <div className="grid grid-cols-3 gap-2 text-center">
                        <div className="bg-white/5 p-2.5 rounded">
                          <p className="text-[9px] font-bold uppercase tracking-wider text-zinc-400">Debut Pos</p>
                          <p className="text-base font-black text-[#00eb9c] tabular-nums mt-0.5">
                            #{entry.debutPosition || entry.rank}
                          </p>
                        </div>
                        <div className="bg-white/5 p-2.5 rounded">
                          <p className="text-[9px] font-bold uppercase tracking-wider text-zinc-400">Peak Date</p>
                          <p className="text-[11px] font-bold text-white mt-1 truncate">
                            {entry.peakDate || 'TBD'}
                          </p>
                        </div>
                        <div className="bg-white/5 p-2.5 rounded">
                          <p className="text-[9px] font-bold uppercase tracking-wider text-zinc-400">Points</p>
                          <p className="text-base font-black text-white tabular-nums mt-0.5">
                            {entry.points ? entry.points.toFixed(1) : '–'}
                          </p>
                        </div>
                      </div>
                    )}

                    {isAlbumChart && entry.label && (
                      <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 text-center truncate">
                        {entry.label}
                      </p>
                    )}

                    <button
                      type="button"
                      onClick={() => onOpenBreakdown(entry.rawEntry)}
                      className="w-full py-2.5 px-3 bg-[#1550df] hover:bg-[#1245c4] text-white font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      <Icons.BarChart size={14} />
                      Open Breakdown Drawer
                    </button>
                  </div>
                )}
              </div>
            );
          })}

          {filteredEntries.length === 0 && (
            <div className="py-28 px-6 text-center space-y-3">
              <div className="w-12 h-12 bg-zinc-100 rounded-full flex items-center justify-center mx-auto text-zinc-400">
                <Icons.Music />
              </div>
              <p className="text-zinc-500 text-xs font-medium italic">
                {searchQuery.trim() ? `No entries matching "${searchQuery}"` : emptyMessage}
              </p>
            </div>
          )}
        </div>

        {/* Award Info Modal */}
        {showInfoModal && (
          <div
            className="absolute inset-0 z-50 bg-black/50 flex items-center justify-center p-5 animate-in fade-in duration-150"
            onClick={() => setShowInfoModal(false)}
          >
            <div
              className="w-full max-w-[360px] bg-white border border-zinc-200 shadow-2xl p-5 space-y-4 text-black"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
                <h4 className="text-sm font-black uppercase tracking-wider">Chart Award Legend</h4>
                <button
                  onClick={() => setShowInfoModal(false)}
                  className="text-zinc-400 hover:text-black cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="space-y-3 text-xs text-zinc-700">
                <div className="flex items-center gap-3">
                  <div className="w-7 h-7 bg-[#f3f3f5] flex items-center justify-center shrink-0">
                    <SolidStarIcon />
                  </div>
                  <p>
                    <strong className="text-black">Bullet Gainer:</strong> Title with an increase in chart points or holding #1.
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-7 h-7 bg-[#f3f3f5] flex items-center justify-center shrink-0">
                    <CircledStarIcon />
                  </div>
                  <p>
                    <strong className="text-black">Hot Shot / Greatest Gainer:</strong> New chart debut or jump of 4+ positions.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowInfoModal(false)}
                className="w-full py-2.5 bg-[#1550df] text-white text-xs font-bold uppercase tracking-wider cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
