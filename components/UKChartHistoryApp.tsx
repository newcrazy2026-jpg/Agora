import React, { useState, useMemo, useRef } from 'react';
import { ArtistProfile } from '../types';
import { Icons } from '../constants';
import { ChevronLeft, Menu, Search, X, ArrowLeft, Layers } from 'lucide-react';
import {
  getPlayerReleasedSongs,
  getArtistNamesList,
  getPlayerReleasedAlbums,
  matchPlayerSongEntry,
  matchPlayerAlbumEntry,
  cleanTitleForMatching,
} from '../src/utils/chartFilterUtils';

interface UKChartHistoryAppProps {
  artist: ArtistProfile;
  onBack: () => void;
  onOpenUkSingles?: () => void;
  onOpenUkAlbums?: () => void;
}

interface ItemSummary {
  id: string;
  title: string;
  artistCredit: string;
  cover: string | null;
  debutDate: string;
  debutPos: number;
  peak: number;
  peakDate: string;
  weeks: number;
  top10Weeks: number;
  top40Weeks: number;
  top75Weeks: number;
  number1Weeks: number;
  trajectory: { week: number; date: string; rank: number }[];
}

interface GridStatSummary {
  no1s: number;
  top10s: number;
  top40s: number;
  top75s: number;
  weeksAtNo1: number;
  weeksInTop10: number;
  weeksInTop40: number;
  weeksInTop75: number;
}

type SortKey = 'recent' | 'peak' | 'weeks' | 'title';
type ZoneFilter = 'all' | 'no1' | 'top10' | 'top40' | 'top75';

const MONTHS_UPPER = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

const parseStackedDate = (dateStr?: string): { day: string; month: string; year: string } => {
  if (!dateStr) return { day: '--', month: 'TBD', year: '----' };
  const trimmed = dateStr.trim();

  const parsed = new Date(trimmed);
  if (!isNaN(parsed.getTime())) {
    return {
      day: String(parsed.getDate()).padStart(2, '0'),
      month: MONTHS_UPPER[parsed.getMonth()] || 'JAN',
      year: String(parsed.getFullYear()),
    };
  }

  const slashMatch = trimmed.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{2,4})$/);
  if (slashMatch) {
    const mIdx = Math.max(0, Math.min(11, parseInt(slashMatch[1], 10) - 1));
    const day = slashMatch[2].padStart(2, '0');
    const year = slashMatch[3].length === 2 ? `20${slashMatch[3]}` : slashMatch[3];
    return { day, month: MONTHS_UPPER[mIdx] || 'JAN', year };
  }

  return { day: '--', month: trimmed.slice(0, 3).toUpperCase(), year: '' };
};

const formatUkShortDate = (dateStr?: string): string => {
  if (!dateStr) return 'TBD';
  const parsed = new Date(dateStr);
  if (!isNaN(parsed.getTime())) {
    return parsed.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  }
  return dateStr;
};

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

const ChartRunSparkline: React.FC<{ trajectory: { week: number; date: string; rank: number }[] }> = ({
  trajectory,
}) => {
  if (!trajectory || trajectory.length === 0) return null;

  const width = 340;
  const height = 74;
  const padX = 12;
  const padY = 10;
  const innerW = width - padX * 2;
  const innerH = height - padY * 2;

  const points = trajectory.map((pt, idx) => {
    const x =
      trajectory.length === 1
        ? width / 2
        : padX + (idx / Math.max(1, trajectory.length - 1)) * innerW;
    const clampedRank = Math.max(1, Math.min(100, pt.rank));
    const y = padY + ((clampedRank - 1) / 99) * innerH;
    return { x, y, ...pt };
  });

  const polylinePoints = points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const yTop10 = padY + (9 / 99) * innerH;
  const yTop40 = padY + (39 / 99) * innerH;

  return (
    <div className="bg-white border border-zinc-200 p-2.5">
      <div className="flex items-center justify-between text-[9.5px] font-bold uppercase tracking-wider text-zinc-500 mb-1.5">
        <span>Chart Position Trajectory (#1 – #100)</span>
        <span className="text-[#0529fa] tabular-nums">{trajectory.length} wks</span>
      </div>
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-[74px] overflow-visible">
        <line
          x1={padX}
          y1={yTop10}
          x2={width - padX}
          y2={yTop10}
          stroke="#f45ac2"
          strokeOpacity="0.35"
          strokeDasharray="3 3"
        />
        <line
          x1={padX}
          y1={yTop40}
          x2={width - padX}
          y2={yTop40}
          stroke="#0529fa"
          strokeOpacity="0.2"
          strokeDasharray="3 3"
        />
        <text x={width - padX} y={yTop10 - 2} textAnchor="end" fontSize="7.5" fill="#f45ac2" fontWeight="700">
          TOP 10
        </text>
        <text x={width - padX} y={yTop40 - 2} textAnchor="end" fontSize="7.5" fill="#0529fa" fontWeight="700">
          TOP 40
        </text>

        {points.length > 1 && (
          <polyline
            fill="none"
            stroke="#0529fa"
            strokeWidth="2"
            strokeLinejoin="round"
            strokeLinecap="round"
            points={polylinePoints}
          />
        )}

        {points.map((p, idx) => (
          <circle
            key={idx}
            cx={p.x}
            cy={p.y}
            r={p.rank === 1 ? 4 : 2.8}
            fill={p.rank === 1 ? '#f45ac2' : p.rank <= 10 ? '#0529fa' : '#64748b'}
            stroke="#ffffff"
            strokeWidth="1"
          />
        ))}
      </svg>
    </div>
  );
};

const computeGridStats = (items: ItemSummary[]): GridStatSummary => ({
  no1s: items.filter((i) => i.peak === 1).length,
  top10s: items.filter((i) => i.peak <= 10).length,
  top40s: items.filter((i) => i.peak <= 40).length,
  top75s: items.filter((i) => i.peak <= 75).length,
  weeksAtNo1: items.reduce((acc, i) => acc + i.number1Weeks, 0),
  weeksInTop10: items.reduce((acc, i) => acc + i.top10Weeks, 0),
  weeksInTop40: items.reduce((acc, i) => acc + i.top40Weeks, 0),
  weeksInTop75: items.reduce((acc, i) => acc + i.top75Weeks, 0),
});

export const UKChartHistoryApp: React.FC<UKChartHistoryAppProps> = ({
  artist,
  onBack,
  onOpenUkSingles,
  onOpenUkAlbums,
}) => {
  const [singlesOpen, setSinglesOpen] = useState<boolean>(true);
  const [albumsOpen, setAlbumsOpen] = useState<boolean>(false);
  const [viewMode, setViewMode] = useState<'list' | 'cards'>('list');
  const [expandedItemKey, setExpandedItemKey] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState<boolean>(false);
  const [searchOpen, setSearchOpen] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortBy, setSortBy] = useState<SortKey>('recent');
  const [singlesZoneFilter, setSinglesZoneFilter] = useState<ZoneFilter>('all');
  const [albumsZoneFilter, setAlbumsZoneFilter] = useState<ZoneFilter>('all');

  const topBioRef = useRef<HTMLDivElement>(null);
  const songsStatsRef = useRef<HTMLElement>(null);
  const albumsStatsRef = useRef<HTMLElement>(null);
  const hitsSectionRef = useRef<HTMLElement>(null);
  const albumsAccordionRef = useRef<HTMLDivElement>(null);

  const releasedSongs = useMemo(() => getPlayerReleasedSongs(artist), [artist.songs]);
  const artistNamesList = useMemo(
    () => getArtistNamesList(artist),
    [artist.name, artist.members, artist.groupMembers]
  );
  const releasedAlbums = useMemo(
    () => getPlayerReleasedAlbums(artist),
    [artist.songs, artist.albums]
  );

  // Aggregated data for UK Singles Chart
  const ukSinglesData = useMemo(() => {
    const map = new Map<string, ItemSummary>();

    (artist.ukSinglesHistory || []).forEach((chart) => {
      if (!chart || !Array.isArray(chart.entries) || !chart.weekDate) return;
      chart.entries.forEach((e) => {
        if (!e) return;
        const matchedSong = matchPlayerSongEntry(e, releasedSongs, artistNamesList);
        if (!matchedSong) return;

        const key = matchedSong.id;
        const rank = Number(e.rank) || 100;
        const creditName =
          e.artistName ||
          (matchedSong.featuredArtists && matchedSong.featuredArtists.length > 0
            ? `${matchedSong.artistName || artist.name} ft. ${matchedSong.featuredArtists.join(', ')}`
            : matchedSong.artistName || artist.name);

        const existing = map.get(key);
        if (!existing) {
          map.set(key, {
            id: key,
            title: matchedSong.title,
            artistCredit: creditName,
            cover: matchedSong.originalCoverArt || matchedSong.coverArt || e.coverArt || null,
            debutDate: chart.weekDate || 'Week 1',
            debutPos: rank,
            peak: rank,
            peakDate: chart.weekDate || 'Week 1',
            weeks: 1,
            top10Weeks: rank <= 10 ? 1 : 0,
            top40Weeks: rank <= 40 ? 1 : 0,
            top75Weeks: rank <= 75 ? 1 : 0,
            number1Weeks: rank === 1 ? 1 : 0,
            trajectory: [{ week: 1, date: chart.weekDate, rank }],
          });
        } else {
          existing.weeks += 1;
          existing.trajectory.push({ week: existing.weeks, date: chart.weekDate, rank });
          if (rank <= 10) existing.top10Weeks += 1;
          if (rank <= 40) existing.top40Weeks += 1;
          if (rank <= 75) existing.top75Weeks += 1;
          if (rank === 1) existing.number1Weeks += 1;
          if (rank < existing.peak) {
            existing.peak = rank;
            existing.peakDate = chart.weekDate;
          }
        }
      });
    });

    // Auto-heal UK singles from official Chart Data tweets
    (artist.tweets || []).forEach((t) => {
      if (!t || !t.content) return;
      const isUkTweet =
        (t.id && (t.id.includes('uk') || t.id.startsWith('cd-uk-'))) ||
        (t.authorHandle === 'chartdata' && t.content.includes('Official Singles Chart'));
      if (!isUkTweet) return;

      const titleMatch = t.content.match(/["“]([^"”]+)["”]/);
      if (titleMatch) {
        const songTitle = titleMatch[1].trim();
        const matchedSong = releasedSongs.find(
          (s) => s.title.toLowerCase().trim() === songTitle.toLowerCase().trim()
        );
        if (matchedSong && !map.has(matchedSong.id)) {
          const peakMatch =
            t.content.match(/Peak:\s*#(\d+)/i) ||
            t.content.match(/#(\d+)\s+on/i) ||
            t.content.match(/debuts at\s*#(\d+)/i) ||
            (t.content.includes('#1') ? ['#1', '1'] : null);
          const weeksMatch = t.content.match(/Weeks:\s*(\d+)/i);
          if (peakMatch) {
            const peakRank = parseInt(peakMatch[1], 10);
            const weeksCount = weeksMatch ? parseInt(weeksMatch[1], 10) : 1;
            if (peakRank >= 1 && peakRank <= 100) {
              const creditName =
                matchedSong.featuredArtists && matchedSong.featuredArtists.length > 0
                  ? `${matchedSong.artistName || artist.name} ft. ${matchedSong.featuredArtists.join(', ')}`
                  : matchedSong.artistName || artist.name;
              map.set(matchedSong.id, {
                id: matchedSong.id,
                title: matchedSong.title,
                artistCredit: creditName,
                cover: matchedSong.originalCoverArt || matchedSong.coverArt || null,
                debutDate: t.timestamp || 'Debut',
                debutPos: peakRank,
                peak: peakRank,
                peakDate: t.timestamp || 'Peak',
                weeks: weeksCount,
                top10Weeks: peakRank <= 10 ? weeksCount : 0,
                top40Weeks: peakRank <= 40 ? weeksCount : 0,
                top75Weeks: peakRank <= 75 ? weeksCount : 0,
                number1Weeks: peakRank === 1 ? weeksCount : 0,
                trajectory: [{ week: 1, date: t.timestamp || 'Debut', rank: peakRank }],
              });
            }
          }
        }
      }
    });

    return Array.from(map.values());
  }, [artist.ukSinglesHistory, releasedSongs, artistNamesList, artist.tweets, artist.name]);

  // Aggregated data for UK Albums Chart
  const ukAlbumsData = useMemo(() => {
    const map = new Map<string, ItemSummary>();

    (artist.ukAlbumsHistory || []).forEach((chart) => {
      if (!chart || !Array.isArray(chart.entries) || !chart.weekDate) return;
      chart.entries.forEach((e) => {
        if (!e) return;
        const matchedAlbum = matchPlayerAlbumEntry(e, releasedAlbums, artistNamesList);
        if (!matchedAlbum) return;

        const key = matchedAlbum.cleanTitle;
        const rank = Number(e.rank) || 100;
        const existing = map.get(key);
        if (!existing) {
          map.set(key, {
            id: key,
            title: matchedAlbum.title,
            artistCredit: e.artistName || artist.name,
            cover: matchedAlbum.coverArt || e.coverArt || null,
            debutDate: chart.weekDate || 'Week 1',
            debutPos: rank,
            peak: rank,
            peakDate: chart.weekDate || 'Week 1',
            weeks: 1,
            top10Weeks: rank <= 10 ? 1 : 0,
            top40Weeks: rank <= 40 ? 1 : 0,
            top75Weeks: rank <= 75 ? 1 : 0,
            number1Weeks: rank === 1 ? 1 : 0,
            trajectory: [{ week: 1, date: chart.weekDate, rank }],
          });
        } else {
          existing.weeks += 1;
          existing.trajectory.push({ week: existing.weeks, date: chart.weekDate, rank });
          if (rank <= 10) existing.top10Weeks += 1;
          if (rank <= 40) existing.top40Weeks += 1;
          if (rank <= 75) existing.top75Weeks += 1;
          if (rank === 1) existing.number1Weeks += 1;
          if (rank < existing.peak) {
            existing.peak = rank;
            existing.peakDate = chart.weekDate;
          }
        }
      });
    });

    // Auto-heal UK albums from official tweets
    (artist.tweets || []).forEach((t) => {
      if (!t || !t.content) return;
      const isUkAlbumTweet =
        (t.id && (t.id.includes('uk-album') || t.id.startsWith('cd-uk-album-'))) ||
        (t.authorHandle === 'chartdata' && t.content.includes('Official Albums Chart'));
      if (!isUkAlbumTweet) return;

      const titleMatch = t.content.match(/['"“]([^'"”]+)['"”]/);
      if (titleMatch) {
        const albumClean = cleanTitleForMatching(titleMatch[1]);
        const matchedAlbum = releasedAlbums.find((a) => a.cleanTitle === albumClean);
        if (matchedAlbum && !map.has(matchedAlbum.cleanTitle)) {
          const peakMatch =
            t.content.match(/Peak:\s*#(\d+)/i) ||
            t.content.match(/#(\d+)\s+on/i) ||
            t.content.match(/debuts at\s*#(\d+)/i) ||
            (t.content.includes('#1') ? ['#1', '1'] : null);
          const weeksMatch = t.content.match(/Weeks:\s*(\d+)/i);
          if (peakMatch) {
            const peakRank = parseInt(peakMatch[1], 10);
            const weeksCount = weeksMatch ? parseInt(weeksMatch[1], 10) : 1;
            if (peakRank >= 1 && peakRank <= 100) {
              map.set(matchedAlbum.cleanTitle, {
                id: matchedAlbum.cleanTitle,
                title: matchedAlbum.title,
                artistCredit: artist.name,
                cover: matchedAlbum.coverArt,
                debutDate: t.timestamp || 'Debut',
                debutPos: peakRank,
                peak: peakRank,
                peakDate: t.timestamp || 'Peak',
                weeks: weeksCount,
                top10Weeks: peakRank <= 10 ? weeksCount : 0,
                top40Weeks: peakRank <= 40 ? weeksCount : 0,
                top75Weeks: peakRank <= 75 ? weeksCount : 0,
                number1Weeks: peakRank === 1 ? weeksCount : 0,
                trajectory: [{ week: 1, date: t.timestamp || 'Debut', rank: peakRank }],
              });
            }
          }
        }
      }
    });

    return Array.from(map.values());
  }, [artist.ukAlbumsHistory, releasedAlbums, artistNamesList, artist.tweets, artist.name]);

  const singlesStats = useMemo(() => computeGridStats(ukSinglesData), [ukSinglesData]);
  const albumsStats = useMemo(() => computeGridStats(ukAlbumsData), [ukAlbumsData]);

  const filterAndSort = (items: ItemSummary[], zone: ZoneFilter) => {
    const q = searchQuery.toLowerCase().trim();
    const filtered = items.filter((item) => {
      if (zone === 'no1' && item.peak !== 1) return false;
      if (zone === 'top10' && item.peak > 10) return false;
      if (zone === 'top40' && item.peak > 40) return false;
      if (zone === 'top75' && item.peak > 75) return false;
      if (q && !item.title.toLowerCase().includes(q) && !item.artistCredit.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === 'peak') return a.peak - b.peak || b.weeks - a.weeks;
      if (sortBy === 'weeks') return b.weeks - a.weeks || a.peak - b.peak;
      if (sortBy === 'title') return a.title.localeCompare(b.title);
      const tA = new Date(a.debutDate).getTime() || 0;
      const tB = new Date(b.debutDate).getTime() || 0;
      return tA - tB || a.peak - b.peak;
    });
  };

  const filteredSingles = useMemo(
    () => filterAndSort(ukSinglesData, singlesZoneFilter),
    [ukSinglesData, singlesZoneFilter, searchQuery, sortBy]
  );

  const filteredAlbums = useMemo(
    () => filterAndSort(ukAlbumsData, albumsZoneFilter),
    [ukAlbumsData, albumsZoneFilter, searchQuery, sortBy]
  );

  const isGroupArtist = Boolean((artist.members && artist.members.length > 1) || (artist.groupMembers && artist.groupMembers.length > 1));

  const renderStatGrid = (
    stats: GridStatSummary,
    activeFilter: ZoneFilter,
    onSelectFilter: (zone: ZoneFilter) => void
  ) => (
    <div className="bg-white border border-[#f8b8e5] grid grid-cols-2 divide-x divide-[#f8b8e5]">
      {/* Column 1 / Row 1 */}
      <button
        type="button"
        onClick={() => onSelectFilter(activeFilter === 'no1' ? 'all' : 'no1')}
        className={`py-5 px-2.5 text-center border-b border-[#f8b8e5] transition-colors cursor-pointer ${
          activeFilter === 'no1' ? 'bg-[#fdf2fa]' : 'hover:bg-[#fdf2fa]/60'
        }`}
      >
        <span className="block text-[38px] font-black leading-none text-[#f45ac2] tabular-nums">
          {stats.no1s}
        </span>
        <span className="block text-[13.5px] text-zinc-800 mt-1.5">UK No1s</span>
      </button>

      {/* Column 2 / Row 1 */}
      <button
        type="button"
        onClick={() => onSelectFilter(activeFilter === 'top10' ? 'all' : 'top10')}
        className={`py-5 px-2.5 text-center border-b border-[#f8b8e5] transition-colors cursor-pointer ${
          activeFilter === 'top10' ? 'bg-[#fdf2fa]' : 'hover:bg-[#fdf2fa]/60'
        }`}
      >
        <span className="block text-[38px] font-black leading-none text-[#f45ac2] tabular-nums">
          {stats.top10s}
        </span>
        <span className="block text-[13.5px] text-zinc-800 mt-1.5">UK Top 10s</span>
      </button>

      {/* Column 1 / Row 2 */}
      <button
        type="button"
        onClick={() => onSelectFilter(activeFilter === 'top40' ? 'all' : 'top40')}
        className={`py-5 px-2.5 text-center border-b border-[#f8b8e5] transition-colors cursor-pointer ${
          activeFilter === 'top40' ? 'bg-[#fdf2fa]' : 'hover:bg-[#fdf2fa]/60'
        }`}
      >
        <span className="block text-[38px] font-black leading-none text-[#f45ac2] tabular-nums">
          {stats.top40s}
        </span>
        <span className="block text-[13.5px] text-zinc-800 mt-1.5">UK Top 40s</span>
      </button>

      {/* Column 2 / Row 2 */}
      <button
        type="button"
        onClick={() => onSelectFilter(activeFilter === 'top75' ? 'all' : 'top75')}
        className={`py-5 px-2.5 text-center border-b border-[#f8b8e5] transition-colors cursor-pointer ${
          activeFilter === 'top75' ? 'bg-[#fdf2fa]' : 'hover:bg-[#fdf2fa]/60'
        }`}
      >
        <span className="block text-[38px] font-black leading-none text-[#f45ac2] tabular-nums">
          {stats.top75s}
        </span>
        <span className="block text-[13.5px] text-zinc-800 mt-1.5">UK Top 75s</span>
      </button>

      {/* Column 1 / Row 3 */}
      <div className="py-5 px-2.5 text-center border-b border-[#f8b8e5]">
        <span className="block text-[38px] font-black leading-none text-[#f45ac2] tabular-nums">
          {stats.weeksAtNo1}
        </span>
        <span className="block text-[13.5px] text-zinc-800 mt-1.5">Weeks at No1</span>
      </div>

      {/* Column 2 / Row 3 */}
      <div className="py-5 px-2.5 text-center border-b border-[#f8b8e5]">
        <span className="block text-[38px] font-black leading-none text-[#f45ac2] tabular-nums">
          {stats.weeksInTop10}
        </span>
        <span className="block text-[13.5px] text-zinc-800 mt-1.5 leading-snug">
          Weeks in the Top
          <br />
          10
        </span>
      </div>

      {/* Column 1 / Row 4 */}
      <div className="py-5 px-2.5 text-center">
        <span className="block text-[38px] font-black leading-none text-[#f45ac2] tabular-nums">
          {stats.weeksInTop40}
        </span>
        <span className="block text-[13.5px] text-zinc-800 mt-1.5 leading-snug">
          Weeks in the Top
          <br />
          40
        </span>
      </div>

      {/* Column 2 / Row 4 */}
      <div className="py-5 px-2.5 text-center">
        <span className="block text-[38px] font-black leading-none text-[#f45ac2] tabular-nums">
          {stats.weeksInTop75}
        </span>
        <span className="block text-[13.5px] text-zinc-800 mt-1.5 leading-snug">
          Weeks in the Top
          <br />
          75
        </span>
      </div>
    </div>
  );

  const renderChartRows = (
    items: ItemSummary[],
    kind: 'singles' | 'albums',
    zoneFilter: ZoneFilter,
    onResetZone: () => void
  ) => (
    <div className="bg-[#fcfbf7] px-3.5 pt-3 pb-5">
      {/* Toolbar: view as cards + optional active filter/sort */}
      <div className="flex items-center justify-between gap-2 pb-2.5">
        <button
          type="button"
          onClick={() => setViewMode((prev) => (prev === 'list' ? 'cards' : 'list'))}
          className="inline-flex items-center gap-1.5 text-[14px] text-zinc-900 hover:text-[#0529fa] transition-colors cursor-pointer"
        >
          <Layers className="w-4 h-4 stroke-[1.7]" />
          <span>{viewMode === 'list' ? 'view as cards' : 'view as list'}</span>
        </button>

        <div className="flex items-center gap-2">
          {zoneFilter !== 'all' && (
            <button
              type="button"
              onClick={onResetZone}
              className="text-[11px] font-bold text-[#f45ac2] hover:underline cursor-pointer"
            >
              Show All
            </button>
          )}
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortKey)}
            aria-label={`Sort UK ${kind}`}
            className="text-[11px] font-bold text-zinc-800 bg-white border border-zinc-300 rounded px-2 py-0.5 focus:outline-none cursor-pointer"
          >
            <option value="recent">Chronological</option>
            <option value="peak">Peak Pos</option>
            <option value="weeks">Most Weeks</option>
            <option value="title">Title A–Z</option>
          </select>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="py-10 px-4 text-center border-t border-zinc-200 space-y-1.5">
          <p className="text-[13px] font-bold text-zinc-700">
            {searchQuery
              ? `No ${kind} matching "${searchQuery}"`
              : zoneFilter !== 'all'
              ? `No ${kind} matching this filter.`
              : `No Official UK ${kind === 'singles' ? 'Singles' : 'Albums'} Chart entries yet.`}
          </p>
        </div>
      ) : viewMode === 'cards' ? (
        <div className="grid grid-cols-2 gap-3 pt-1">
          {items.map((item) => {
            const rowKey = `${kind}-${item.id}`;
            const isExpanded = expandedItemKey === rowKey;
            const stacked = parseStackedDate(item.debutDate);

            return (
              <div
                key={rowKey}
                className="bg-white border border-zinc-200 rounded-[4px] overflow-hidden flex flex-col"
              >
                <div
                  onClick={() => setExpandedItemKey(isExpanded ? null : rowKey)}
                  className="aspect-square bg-[#f4f3ef] relative overflow-hidden cursor-pointer"
                >
                  {item.cover ? (
                    <img
                      src={item.cover}
                      alt={item.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover block"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-zinc-300">
                      <Icons.Music className="w-8 h-8" />
                    </div>
                  )}
                  <span className="absolute top-1.5 left-1.5 bg-white/95 px-1.5 py-0.5 text-[10px] font-black text-black uppercase tabular-nums rounded-[2px]">
                    {stacked.day} {stacked.month} {stacked.year}
                  </span>
                </div>

                <div className="p-2.5 flex-1 flex flex-col justify-between">
                  <div>
                    <h4 className="text-[12.5px] font-black uppercase text-black leading-tight line-clamp-2 break-words">
                      {item.title}
                    </h4>
                    <p className="text-[11px] italic uppercase text-zinc-700 truncate mt-0.5">
                      {item.artistCredit}
                    </p>
                  </div>

                  <div className="mt-2 pt-2 border-t border-zinc-100 flex items-center justify-between gap-1">
                    <div className="text-[11px] text-zinc-900 leading-tight tabular-nums">
                      <div>
                        Peak: <span className="font-black text-[#0529fa]">{item.peak}</span>, Wks:{' '}
                        <span className="font-black text-[#f45ac2]">{item.weeks}</span>
                      </div>
                      {item.peak === 1 && (
                        <div>
                          No. 1:{' '}
                          <span className="font-black text-[#f45ac2]">
                            {Math.max(1, item.number1Weeks)}
                          </span>
                        </div>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => setExpandedItemKey(isExpanded ? null : rowKey)}
                      aria-label="Chart run info"
                      className="w-6 h-6 rounded-full border-[1.6px] border-zinc-700 text-zinc-800 flex items-center justify-center font-serif font-bold text-[12px] shrink-0 hover:border-[#0529fa] hover:text-[#0529fa] cursor-pointer"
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
        <div className="divide-y divide-zinc-300/80 border-b border-zinc-300/80">
          {items.map((item) => {
            const rowKey = `${kind}-${item.id}`;
            const isExpanded = expandedItemKey === rowKey;
            const stacked = parseStackedDate(item.debutDate);

            return (
              <div key={rowKey} className="py-3">
                <div className="flex items-center gap-3">
                  {/* Stacked Date Column (DD / MMM / YYYY) */}
                  <div className="w-[42px] shrink-0 text-left leading-none text-black">
                    <span className="block text-[22px] font-black tracking-tight tabular-nums">
                      {stacked.day}
                    </span>
                    <span className="block text-[11px] font-black uppercase tracking-[0.06em] mt-1">
                      {stacked.month}
                    </span>
                    <span className="block text-[11px] font-bold mt-0.5 tabular-nums">
                      {stacked.year}
                    </span>
                  </div>

                  {/* Cover Art Square */}
                  <div
                    onClick={() => setExpandedItemKey(isExpanded ? null : rowKey)}
                    className="w-[62px] h-[62px] shrink-0 rounded-[4px] bg-[#f4f3ef] border border-zinc-200/80 overflow-hidden flex items-center justify-center cursor-pointer"
                  >
                    {item.cover ? (
                      <img
                        src={item.cover}
                        alt={item.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover block"
                      />
                    ) : (
                      <div className="w-7 h-7 rounded-full border-2 border-white bg-zinc-200/80 flex items-center justify-center text-white">
                        <Icons.Music className="w-3.5 h-3.5 text-zinc-400" />
                      </div>
                    )}
                  </div>

                  {/* Title, Italic Artist, Peak/Weeks */}
                  <div
                    onClick={() => setExpandedItemKey(isExpanded ? null : rowKey)}
                    className="flex-1 min-w-0 cursor-pointer"
                  >
                    <h4 className="text-[15px] font-black uppercase tracking-[-0.01em] text-black leading-[1.15] break-words line-clamp-2">
                      {item.title}
                    </h4>
                    <p className="text-[13px] italic uppercase text-zinc-900 truncate mt-0.5 leading-tight">
                      {item.artistCredit}
                    </p>
                    <div className="text-[12.5px] text-zinc-900 mt-1 leading-snug tabular-nums">
                      <span>
                        Peak: <span className="font-black text-[#0529fa]">{item.peak}</span>, Weeks:{' '}
                        <span className="font-black text-[#f45ac2]">{item.weeks}</span>
                        {item.peak === 1 ? ',' : ''}
                      </span>
                      {item.peak === 1 && (
                        <span className="block">
                          Weeks No. 1:{' '}
                          <span className="font-black text-[#f45ac2]">
                            {Math.max(1, item.number1Weeks)}
                          </span>
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Outlined (i) Info Button */}
                  <button
                    type="button"
                    onClick={() => setExpandedItemKey(isExpanded ? null : rowKey)}
                    aria-label={isExpanded ? 'Hide chart details' : 'Show chart details'}
                    className={`w-7 h-7 rounded-full border-[1.8px] flex items-center justify-center font-serif font-bold text-[14px] shrink-0 transition-colors cursor-pointer ${
                      isExpanded
                        ? 'border-[#0529fa] bg-[#0529fa] text-white'
                        : 'border-zinc-700 text-zinc-800 hover:border-[#0529fa] hover:text-[#0529fa]'
                    }`}
                  >
                    i
                  </button>
                </div>

                {/* Expanded Weekly Trajectory Drawer */}
                {isExpanded && (
                  <div className="mt-3 bg-[#f3f2ed] border border-zinc-200 p-3 space-y-2.5 animate-in slide-in-from-top-1 duration-150">
                    <div className="grid grid-cols-4 gap-1.5 text-center">
                      <div className="bg-white border border-zinc-200 px-1.5 py-2">
                        <span className="block text-[8.5px] font-bold uppercase tracking-wider text-zinc-500">
                          Debut Pos
                        </span>
                        <span className="block text-[14px] font-black text-black tabular-nums mt-0.5">
                          #{item.debutPos}
                        </span>
                      </div>
                      <div className="bg-white border border-zinc-200 px-1.5 py-2">
                        <span className="block text-[8.5px] font-bold uppercase tracking-wider text-zinc-500">
                          Peak Date
                        </span>
                        <span className="block text-[10px] font-black text-[#0529fa] mt-1 truncate">
                          {formatUkShortDate(item.peakDate)}
                        </span>
                      </div>
                      <div className="bg-white border border-zinc-200 px-1.5 py-2">
                        <span className="block text-[8.5px] font-bold uppercase tracking-wider text-zinc-500">
                          Top 10 Wks
                        </span>
                        <span className="block text-[14px] font-black text-black tabular-nums mt-0.5">
                          {item.top10Weeks}
                        </span>
                      </div>
                      <div className="bg-white border border-zinc-200 px-1.5 py-2">
                        <span className="block text-[8.5px] font-bold uppercase tracking-wider text-zinc-500">
                          Top 40 Wks
                        </span>
                        <span className="block text-[14px] font-black text-[#f45ac2] tabular-nums mt-0.5">
                          {item.top40Weeks}
                        </span>
                      </div>
                    </div>

                    <ChartRunSparkline trajectory={item.trajectory} />

                    <div className="bg-white border border-zinc-200 overflow-hidden">
                      <div className="bg-[#0529fa] text-white px-3 py-1.5 flex items-center text-[9px] font-black uppercase tracking-wider">
                        <span className="w-10">Wk</span>
                        <span className="flex-1">Chart Week</span>
                        <span className="w-14 text-right">Pos</span>
                      </div>
                      <div className="max-h-44 overflow-y-auto divide-y divide-zinc-100 custom-scroll">
                        {item.trajectory.map((pt, idx) => (
                          <div
                            key={idx}
                            className={`px-3 py-1.5 flex items-center text-[11px] tabular-nums ${
                              pt.rank === 1 ? 'bg-[#fdf2fa]' : 'bg-white'
                            }`}
                          >
                            <span className="w-10 font-bold text-zinc-500">W{pt.week}</span>
                            <span className="flex-1 font-semibold text-zinc-900 truncate pr-2">
                              {formatUkShortDate(pt.date)}
                            </span>
                            <span
                              className={`w-12 text-right font-black ${
                                pt.rank === 1
                                  ? 'text-[#f45ac2]'
                                  : pt.rank <= 10
                                  ? 'text-[#0529fa]'
                                  : 'text-zinc-700'
                              }`}
                            >
                              #{pt.rank}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );

  return (
    <div className="h-full w-full bg-[#e4e4e7] text-zinc-900 flex flex-col overflow-hidden font-sans select-none animate-in fade-in duration-300">
      <div className="flex-1 w-full max-w-[430px] mx-auto bg-[#fcfbf7] flex flex-col relative overflow-hidden shadow-2xl border-x border-zinc-200">
        {/* Top Official Charts Header (matching reference screenshot 4) */}
        <header className="h-[54px] bg-[#fcfbf7] px-2.5 flex items-center justify-between shrink-0 relative z-30 border-b border-zinc-200/70">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onBack}
              title="Back to Hub"
              aria-label="Back to Hub"
              className="w-8 h-9 flex items-center justify-center text-[#0529fa] hover:opacity-70 transition-opacity cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5 stroke-[2.4]" />
            </button>
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              title="Menu"
              aria-label="Open Official Charts Menu"
              className="w-9 h-9 rounded-full bg-[#8ba1fb] hover:bg-[#7690fa] flex items-center justify-center text-white transition-colors cursor-pointer"
            >
              {menuOpen ? <X className="w-4 h-4 stroke-[2.4]" /> : <Menu className="w-4 h-4 stroke-[2.4]" />}
            </button>
          </div>

          <button
            type="button"
            onClick={() => topBioRef.current?.scrollTo({ top: 0, behavior: 'smooth' })}
            className="inline-flex items-center gap-1.5 cursor-pointer"
          >
            <OfficialChartsAngledMark color="#0529fa" size={26} />
            <div className="text-left leading-[0.9] text-[#0529fa] font-black tracking-[-0.03em] text-[15px]">
              <span className="block">Official</span>
              <span className="block">Charts</span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              setSearchOpen((prev) => {
                if (prev) setSearchQuery('');
                return !prev;
              });
              setMenuOpen(false);
            }}
            title="Search Chart History"
            aria-label="Search Chart History"
            className="w-9 h-9 rounded-full bg-[#8ba1fb] hover:bg-[#7690fa] flex items-center justify-center text-white transition-colors cursor-pointer"
          >
            {searchOpen ? <X className="w-4 h-4 stroke-[2.4]" /> : <Search className="w-4 h-4 stroke-[2.4]" />}
          </button>
        </header>

        {/* Bright Pink Official Charts Navigation Strip */}
        <nav className="bg-[#ff56c7] text-white px-3 h-[36px] flex items-center justify-between gap-2 text-[11.5px] font-semibold uppercase tracking-[0.04em] shrink-0 z-20">
          <button
            type="button"
            onClick={() => songsStatsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
            className="whitespace-nowrap shrink-0 hover:underline cursor-pointer"
          >
            SONGS
          </button>
          <button
            type="button"
            onClick={() => albumsStatsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
            className="whitespace-nowrap shrink-0 hover:underline cursor-pointer"
          >
            ALBUMS
          </button>
          <button
            type="button"
            onClick={() => {
              if (onOpenUkSingles) onOpenUkSingles();
              else hitsSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }}
            className="whitespace-nowrap shrink-0 hover:underline cursor-pointer"
          >
            CHARTS
          </button>
          <button
            type="button"
            onClick={() => topBioRef.current?.scrollTo({ top: 0, behavior: 'smooth' })}
            className="whitespace-nowrap shrink-0 hover:underline cursor-pointer"
          >
            ARTISTS
          </button>
        </nav>

        {/* Hamburger Menu Drawer */}
        {menuOpen && (
          <div
            className="absolute top-[90px] inset-x-0 bottom-0 bg-black/35 z-40 flex flex-col animate-in fade-in duration-150"
            onClick={() => setMenuOpen(false)}
          >
            <div
              className="bg-white border-b border-zinc-200 shadow-xl p-3 space-y-2"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onBack();
                }}
                className="w-full py-2.5 px-3 bg-zinc-100 hover:bg-zinc-200 text-zinc-900 font-bold text-xs uppercase tracking-wider flex items-center gap-2 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                Back to Hub
              </button>
              {onOpenUkSingles && (
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onOpenUkSingles();
                  }}
                  className="w-full py-2.5 px-3 bg-[#0529fa] text-white font-bold text-xs uppercase tracking-wider text-left cursor-pointer"
                >
                  Official Singles Chart Top 100
                </button>
              )}
              {onOpenUkAlbums && (
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onOpenUkAlbums();
                  }}
                  className="w-full py-2.5 px-3 bg-[#f45ac2] text-white font-bold text-xs uppercase tracking-wider text-left cursor-pointer"
                >
                  Official Albums Chart Top 100
                </button>
              )}
            </div>
          </div>
        )}

        {/* Inline Search Input */}
        {searchOpen && (
          <div className="bg-white border-b border-zinc-200 px-3.5 py-2.5 flex items-center gap-2 shrink-0 z-20">
            <Search className="w-4 h-4 text-zinc-400 shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search UK singles or albums..."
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

        {/* Main Scrollable Content */}
        <div ref={topBioRef} className="flex-1 overflow-y-auto bg-[#fcfbf7] custom-scroll">
          {/* Full-Width Artist Portrait Banner with Centered White Uppercase Name */}
          <div className="relative w-full h-[215px] bg-zinc-200 overflow-hidden">
            {artist.profilePic ? (
              <img
                src={artist.profilePic}
                alt={artist.name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-top block"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#0529fa]/80 to-[#f45ac2]/75 text-white/60">
                <Icons.User className="w-16 h-16" />
              </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent pointer-events-none" />
            <div className="absolute inset-x-0 bottom-3.5 px-4 text-center">
              <h1
                className="text-[28px] font-black uppercase tracking-[0.01em] text-white leading-none drop-shadow-[0_2px_8px_rgba(0,0,0,0.6)] break-words"
                style={{ fontFamily: "'Plus Jakarta Sans', 'Outfit', sans-serif" }}
              >
                {artist.name}
              </h1>
            </div>
          </div>

          {/* Editorial "Who is / Who are" Pink Heading & Bio */}
          <section className="px-4 pt-6 pb-7">
            <h2 className="text-[22px] font-black text-[#f45ac2] tracking-[-0.01em] leading-tight">
              {isGroupArtist ? `Who are ${artist.name}?` : `Who is ${artist.name}?`}
            </h2>
            <div className="mt-3 space-y-3.5 text-[15px] text-zinc-900 leading-[1.6]">
              <p>
                {artist.name} {isGroupArtist ? 'are' : 'is'} a {artist.mainGenre} artist from{' '}
                {artist.country} with a growing catalogue of releases across the Official UK Charts.
              </p>
              <p>
                Across {ukSinglesData.length} Official Singles Chart {ukSinglesData.length === 1 ? 'entry' : 'entries'} and{' '}
                {ukAlbumsData.length} Official Albums Chart {ukAlbumsData.length === 1 ? 'entry' : 'entries'},{' '}
                {artist.name} {isGroupArtist ? 'have' : 'has'} achieved {singlesStats.no1s} UK Number 1{' '}
                {singlesStats.no1s === 1 ? 'single' : 'singles'}, {singlesStats.top40s} UK Top 40 hits, and{' '}
                {albumsStats.no1s} UK Number 1 {albumsStats.no1s === 1 ? 'album' : 'albums'}.
              </p>
            </div>
          </section>

          {/* {ARTIST NAME} SONGS 2x4 Pink Grid */}
          <section ref={songsStatsRef} className="px-4 pb-8">
            <h2 className="text-[22px] font-black uppercase text-[#0529fa] tracking-[-0.02em] leading-tight mb-2.5 break-words">
              {artist.name} SONGS
            </h2>
            {renderStatGrid(singlesStats, singlesZoneFilter, (zone) => {
              setSinglesZoneFilter(zone);
              setSinglesOpen(true);
              hitsSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            })}
          </section>

          {/* {ARTIST NAME} ALBUMS 2x4 Pink Grid */}
          <section ref={albumsStatsRef} className="px-4 pb-8">
            <h2 className="text-[22px] font-black uppercase text-[#0529fa] tracking-[-0.02em] leading-tight mb-2.5 break-words">
              {artist.name} ALBUMS
            </h2>
            {renderStatGrid(albumsStats, albumsZoneFilter, (zone) => {
              setAlbumsZoneFilter(zone);
              setAlbumsOpen(true);
              albumsAccordionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            })}
          </section>

          {/* {ARTIST NAME} HITS Accordions */}
          <section ref={hitsSectionRef} className="pb-8">
            <h2 className="text-[22px] font-black uppercase text-[#0529fa] tracking-[-0.02em] leading-tight px-4 mb-3 break-words">
              {artist.name} HITS
            </h2>

            {/* Accordion 1: Official Singles Chart */}
            <div className="mx-3.5 rounded-t-[6px] overflow-hidden">
              <button
                type="button"
                onClick={() => setSinglesOpen((prev) => !prev)}
                className="w-full bg-[#0529fa] text-white px-4 py-3 flex items-center justify-between cursor-pointer"
              >
                <span className="w-6 shrink-0" />
                <span className="inline-flex items-center gap-2.5 text-[16px] font-semibold tracking-tight">
                  <OfficialChartsAngledMark color="#ffffff" size={20} />
                  <span>Official Singles Chart</span>
                </span>
                <span className="w-6 text-right text-[24px] font-light leading-none">
                  {singlesOpen ? '−' : '+'}
                </span>
              </button>

              {singlesOpen &&
                renderChartRows(filteredSingles, 'singles', singlesZoneFilter, () =>
                  setSinglesZoneFilter('all')
                )}
            </div>

            {/* Accordion 2: Official Albums Chart */}
            <div ref={albumsAccordionRef} className="mx-3.5 mt-3 rounded-t-[6px] overflow-hidden">
              <button
                type="button"
                onClick={() => setAlbumsOpen((prev) => !prev)}
                className="w-full bg-[#0529fa] text-white px-4 py-3 flex items-center justify-between cursor-pointer"
              >
                <span className="w-6 shrink-0" />
                <span className="inline-flex items-center gap-2.5 text-[16px] font-semibold tracking-tight">
                  <OfficialChartsAngledMark color="#ffffff" size={20} />
                  <span>Official Albums Chart</span>
                </span>
                <span className="w-6 text-right text-[24px] font-light leading-none">
                  {albumsOpen ? '−' : '+'}
                </span>
              </button>

              {albumsOpen &&
                renderChartRows(filteredAlbums, 'albums', albumsZoneFilter, () =>
                  setAlbumsZoneFilter('all')
                )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};

export default UKChartHistoryApp;
