
import React, { useState, useMemo } from 'react';
import { ArtistProfile } from '../types';
import { Icons } from '../constants';
import { ChevronDown, ChevronLeft, Menu, Search, X, Film, ArrowLeft, Check } from 'lucide-react';
import ChartHistoryVideoModal from './ChartHistoryVideoModal';
import { 
  getPlayerReleasedSongs, 
  getArtistNamesList, 
  getPlayerReleasedAlbums, 
  matchPlayerSongEntry, 
  matchPlayerAlbumEntry, 
  cleanTitleForMatching,
  matchesGenreFilter
} from '../src/utils/chartFilterUtils';

interface ChartHistoryAppProps {
  artist: ArtistProfile;
  onBack: () => void;
  onUpdateArtist?: (updated: ArtistProfile) => void;
}

interface SummaryStats {
  no1Hits: number;
  totalEntries: number;
  top10Hits: number;
}

type ChartViewKey =
  | 'hot100'
  | 'bb200'
  | 'global200'
  | 'globalExclUs'
  | 'alt100'
  | 'alt200'
  | 'rap100'
  | 'rap200'
  | 'country100'
  | 'country200';

const CHART_OPTIONS: { key: ChartViewKey; label: string; isAlbum?: boolean }[] = [
  { key: 'hot100', label: 'Billboard Hot 100™' },
  { key: 'bb200', label: 'Billboard 200™', isAlbum: true },
  { key: 'global200', label: 'Billboard Global 200' },
  { key: 'globalExclUs', label: 'Billboard Global Excl. U.S.' },
  { key: 'alt100', label: 'Alternative Songs' },
  { key: 'alt200', label: 'Alternative Albums', isAlbum: true },
  { key: 'rap100', label: 'Hot R&B/Hip-Hop Songs' },
  { key: 'rap200', label: 'Top R&B/Hip-Hop Albums', isAlbum: true },
  { key: 'country100', label: 'Hot Country Songs' },
  { key: 'country200', label: 'Top Country Albums', isAlbum: true },
];

const MONTH_NAME_MAP: Record<string, string> = {
  january: '1', jan: '1',
  february: '2', feb: '2',
  march: '3', mar: '3',
  april: '4', apr: '4',
  may: '5',
  june: '6', jun: '6',
  july: '7', jul: '7',
  august: '8', aug: '8',
  september: '9', sep: '9', sept: '9',
  october: '10', oct: '10',
  november: '11', nov: '11',
  december: '12', dec: '12',
};

const formatHistoryDate = (dateStr?: string): string => {
  if (!dateStr) return 'TBD';
  const trimmed = dateStr.trim();

  const textMatch = trimmed.match(/^([A-Za-z]+)\s+(\d{1,2}),?\s+(\d{4})$/);
  if (textMatch) {
    const m = MONTH_NAME_MAP[textMatch[1].toLowerCase()];
    if (m) {
      const dd = textMatch[2].padStart(2, '0');
      const yy = textMatch[3].slice(-2);
      return `${m}/${dd}/${yy}`;
    }
  }

  const isoMatch = trimmed.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (isoMatch) {
    const yy = isoMatch[1].slice(-2);
    const m = String(parseInt(isoMatch[2], 10));
    const dd = isoMatch[3].padStart(2, '0');
    return `${m}/${dd}/${yy}`;
  }

  const slashMatch = trimmed.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{2,4})$/);
  if (slashMatch) {
    const m = String(parseInt(slashMatch[1], 10));
    const dd = slashMatch[2].padStart(2, '0');
    const yy = slashMatch[3].slice(-2);
    return `${m}/${dd}/${yy}`;
  }

  const parsed = new Date(trimmed);
  if (!isNaN(parsed.getTime())) {
    const m = String(parsed.getMonth() + 1);
    const dd = String(parsed.getDate()).padStart(2, '0');
    const yy = String(parsed.getFullYear()).slice(-2);
    return `${m}/${dd}/${yy}`;
  }

  return trimmed;
};

type SortKey = 'peak' | 'weeks' | 'debut' | 'title';
type TierFilter = 'all' | 'no1' | 'top10';

const BillboardTrajectorySparkline: React.FC<{ trajectory: number[]; maxRank: number }> = ({
  trajectory,
  maxRank,
}) => {
  if (!trajectory || trajectory.length === 0) return null;

  const width = 340;
  const height = 74;
  const padX = 12;
  const padY = 10;
  const innerW = width - padX * 2;
  const innerH = height - padY * 2;
  const denom = Math.max(1, maxRank - 1);

  const points = trajectory.map((rank, idx) => {
    const x =
      trajectory.length === 1
        ? width / 2
        : padX + (idx / Math.max(1, trajectory.length - 1)) * innerW;
    const clamped = Math.max(1, Math.min(maxRank, rank));
    const y = padY + ((clamped - 1) / denom) * innerH;
    return { x, y, rank };
  });

  const polylinePoints = points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const yTop10 = padY + (Math.min(9, denom) / denom) * innerH;

  return (
    <div className="bg-black/45 border border-white/10 p-2.5">
      <div className="flex items-center justify-between text-[9px] font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
        <span>Chart Position Trajectory (#1 – #{maxRank})</span>
        <span className="text-[#fff200] tabular-nums">{trajectory.length} wks</span>
      </div>
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-[74px] overflow-visible">
        <line
          x1={padX}
          y1={yTop10}
          x2={width - padX}
          y2={yTop10}
          stroke="#fff200"
          strokeOpacity="0.22"
          strokeDasharray="3 3"
        />
        <text x={width - padX} y={yTop10 - 2} textAnchor="end" fontSize="7.5" fill="#fff200" fontWeight="700">
          TOP 10
        </text>
        {points.length > 1 && (
          <polyline
            fill="none"
            stroke="#3b82f6"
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
            fill={p.rank === 1 ? '#fff200' : p.rank <= 10 ? '#60a5fa' : '#94a3b8'}
            stroke="#16171e"
            strokeWidth="1"
          />
        ))}
      </svg>
    </div>
  );
};

const ChartHistoryApp: React.FC<ChartHistoryAppProps> = ({ artist, onBack, onUpdateArtist }) => {
  const [view, setView] = useState<ChartViewKey>('hot100');
  const [expandedItemId, setExpandedItemId] = useState<string | null>(null);
  const [highlightMode, setHighlightMode] = useState<'debut' | 'peak' | null>(null);
  const [showVideoModal, setShowVideoModal] = useState<boolean>(false);
  const [menuOpen, setMenuOpen] = useState<boolean>(false);
  const [dropdownOpen, setDropdownOpen] = useState<boolean>(false);
  const [searchOpen, setSearchOpen] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortBy, setSortBy] = useState<SortKey>('peak');
  const [tierFilter, setTierFilter] = useState<TierFilter>('all');
  const chartSectionRef = React.useRef<HTMLDivElement>(null);

  // Strictly identify player's RELEASED songs & albums
  const releasedSongs = useMemo(() => getPlayerReleasedSongs(artist), [artist.songs]);
  const artistNamesList = useMemo(() => getArtistNamesList(artist), [artist.name, artist.members, artist.groupMembers]);
  const releasedAlbums = useMemo(() => getPlayerReleasedAlbums(artist), [artist.songs, artist.albums]);

  const aggregateSongChart = (history: any[] | undefined, chartName?: string, hot100Fallback?: any[]) => {
    const map = new Map<string, { id: string; title: string; artistName: string; cover: string | null; debutDate: string; debutPos: number; peak: number; peakDate: string; weeks: number; number1Weeks: number; trajectory: number[] }>();

    (history || []).forEach(chart => {
      if (!chart || !Array.isArray(chart.entries) || !chart.weekDate) return;
      const weekDate = chart.weekDate;

      chart.entries.forEach((e: any) => {
        if (!e) return;
        const matchedSong = matchPlayerSongEntry(e, releasedSongs, artistNamesList);
        if (!matchedSong) return;

        const key = matchedSong.id;
        const existing = map.get(key);
        const rank = Number(e.rank) || 100;
        const creditName =
          e.artistName ||
          (matchedSong.featuredArtists && matchedSong.featuredArtists.length > 0
            ? `${matchedSong.artistName || artist.name} & ${matchedSong.featuredArtists.join(', ')}`
            : matchedSong.artistName || artist.name);

        if (!existing) {
          map.set(key, {
            id: key,
            title: matchedSong.title,
            artistName: creditName,
            cover: matchedSong.originalCoverArt || matchedSong.coverArt || e.coverArt || null,
            debutDate: weekDate,
            debutPos: rank,
            peak: rank,
            peakDate: weekDate,
            weeks: 1,
            number1Weeks: rank === 1 ? 1 : 0,
            trajectory: [rank]
          });
        } else {
          existing.weeks += 1;
          if (rank === 1) existing.number1Weeks += 1;
          existing.trajectory.push(rank);
          if (rank < existing.peak) {
            existing.peak = rank;
            existing.peakDate = weekDate;
          }
        }
      });
    });

    // Auto-heal from official Chart Data tweets with explicit peaks for released songs
    (artist.tweets || []).forEach(t => {
      if (!t || !t.content) return;
      const isChartTweet = t.authorHandle === 'chartdata' || (t.id && (
        t.id.startsWith('cd-hot100') || 
        t.id.startsWith('cd-debut-') || 
        t.id.startsWith('cd-us-peak') ||
        t.id.startsWith('cd-rap-') ||
        t.id.startsWith('cd-alt-') ||
        t.id.startsWith('cd-country-') ||
        t.id.startsWith('cd-bbglobal')
      ));
      if (!isChartTweet) return;

      const titleMatch = t.content.match(/["“]([^"”]+)["”]/);
      if (titleMatch) {
        const songTitle = titleMatch[1].trim();
        const matchedSong = releasedSongs.find(s => s.title.toLowerCase().trim() === songTitle.toLowerCase().trim());
        if (matchedSong && !map.has(matchedSong.id)) {
          const contentLower = t.content.toLowerCase();
          let matchesChart = !chartName;
          if (chartName === 'Hot 100') {
            matchesChart = contentLower.includes('#hot100') || contentLower.includes('hot 100');
          } else if (chartName === 'Global 200') {
            matchesChart = contentLower.includes('billboard global 200') || t.id?.startsWith('cd-bbglobal-');
          } else if (chartName === 'Global Excl') {
            matchesChart = contentLower.includes('global excl') || t.id?.startsWith('cd-bbglobalexclus-');
          } else if (chartName === 'Alternative') {
            matchesChart = contentLower.includes('alternative songs') || contentLower.includes('alternative') || t.id?.startsWith('cd-alt-') || matchesGenreFilter(matchedSong.genre, 'Alternative');
          } else if (chartName === 'Rap') {
            matchesChart = contentLower.includes('hot r&b/hip-hop') || contentLower.includes('hip-hop') || contentLower.includes('rap') || t.id?.startsWith('cd-rap-') || matchesGenreFilter(matchedSong.genre, 'Rap');
          } else if (chartName === 'Country') {
            matchesChart = contentLower.includes('hot country songs') || contentLower.includes('country') || t.id?.startsWith('cd-country-') || matchesGenreFilter(matchedSong.genre, 'Country');
          } else if (chartName) {
            matchesChart = contentLower.includes(chartName.toLowerCase());
          }

          if (matchesChart) {
            const peakMatch = t.content.match(/Peak:\s*#(\d+)/i) || t.content.match(/#(\d+)\s+on/i) || t.content.match(/debuts at\s*#(\d+)/i) || (t.content.includes('#1') ? ['#1', '1'] : null);
            const weeksMatch = t.content.match(/Weeks:\s*(\d+)/i);
            if (peakMatch) {
              const peakRank = parseInt(peakMatch[1], 10);
              const weeksCount = weeksMatch ? parseInt(weeksMatch[1], 10) : 1;
              if (peakRank >= 1 && peakRank <= 100) {
                const creditName =
                  matchedSong.featuredArtists && matchedSong.featuredArtists.length > 0
                    ? `${matchedSong.artistName || artist.name} & ${matchedSong.featuredArtists.join(', ')}`
                    : matchedSong.artistName || artist.name;
                map.set(matchedSong.id, {
                  id: matchedSong.id,
                  title: matchedSong.title,
                  artistName: creditName,
                  cover: matchedSong.originalCoverArt || matchedSong.coverArt || null,
                  debutDate: t.timestamp || 'Career Highlight',
                  debutPos: peakRank,
                  peak: peakRank,
                  peakDate: t.timestamp || 'Career Peak',
                  weeks: weeksCount,
                  number1Weeks: peakRank === 1 ? 1 : 0,
                  trajectory: [peakRank]
                });
              }
            }
          }
        }
      }
    });

    // Auto-heal genre songs from Hot 100 history or catalog if genre history was uninitialized
    if (chartName && ['Alternative', 'Rap', 'Country'].includes(chartName)) {
      releasedSongs.forEach(song => {
        if (!map.has(song.id) && matchesGenreFilter(song.genre, chartName)) {
          const hot100Match = (hot100Fallback || []).find(h => h.id === song.id);
          if (hot100Match) {
            const genrePeak = Math.max(1, Math.min(hot100Match.peak, Math.ceil(hot100Match.peak * 0.45)));
            const genreTrajectory = hot100Match.trajectory.map((r: number) => Math.max(1, Math.min(r, Math.ceil(r * 0.45))));
            map.set(song.id, {
              id: song.id,
              title: song.title,
              artistName: hot100Match.artistName || artist.name,
              cover: song.originalCoverArt || song.coverArt || null,
              debutDate: hot100Match.debutDate,
              debutPos: Math.max(1, Math.min(hot100Match.debutPos || hot100Match.peak, Math.ceil((hot100Match.debutPos || hot100Match.peak) * 0.45))),
              peak: genrePeak,
              peakDate: hot100Match.peakDate,
              weeks: hot100Match.weeks,
              number1Weeks: genreTrajectory.filter((r: number) => r === 1).length,
              trajectory: genreTrajectory
            });
          }
        }
      });
    }

    return Array.from(map.values()).sort((a, b) => a.peak - b.peak);
  };

  const aggregateAlbumChart = (history: any[] | undefined, chartName?: string, bb200Fallback?: any[]) => {
    const map = new Map<string, { id: string; title: string; artistName: string; cover: string | null; debutDate: string; debutPos: number; peak: number; peakDate: string; weeks: number; number1Weeks: number; trajectory: number[] }>();

    (history || []).forEach(chart => {
      if (!chart || !Array.isArray(chart.entries) || !chart.weekDate) return;
      const weekDate = chart.weekDate;

      chart.entries.forEach((e: any) => {
        if (!e) return;
        const matchedAlbum = matchPlayerAlbumEntry(e, releasedAlbums, artistNamesList);
        if (!matchedAlbum) return;

        const key = matchedAlbum.cleanTitle;
        const existing = map.get(key);
        const rank = Number(e.rank) || 200;

        if (!existing) {
          map.set(key, {
            id: key,
            title: matchedAlbum.title,
            artistName: e.artistName || artist.name,
            cover: matchedAlbum.coverArt || (e.coverArt || null),
            debutDate: weekDate,
            debutPos: rank,
            peak: rank,
            peakDate: weekDate,
            weeks: 1,
            number1Weeks: rank === 1 ? 1 : 0,
            trajectory: [rank]
          });
        } else {
          existing.weeks += 1;
          if (rank === 1) existing.number1Weeks += 1;
          existing.trajectory.push(rank);
          if (rank < existing.peak) {
            existing.peak = rank;
            existing.peakDate = weekDate;
          }
        }
      });
    });

    // Auto-heal albums from official Chart Data tweets with explicit peak
    (artist.tweets || []).forEach(t => {
      if (!t || !t.content) return;
      const isAlbumTweet = (t.id && (
        t.id.startsWith('cd-bb200-') || 
        t.id.startsWith('cd-album-') || 
        t.id.startsWith('cd-alt200-') || 
        t.id.startsWith('cd-rap200-') || 
        t.id.startsWith('cd-country200-')
      )) || (t.authorHandle === 'chartdata' && (
        t.content.includes('Billboard 200') ||
        t.content.includes('Alternative Albums') ||
        t.content.includes('Top R&B/Hip-Hop Albums') ||
        t.content.includes('Top Country Albums')
      ));
      if (!isAlbumTweet) return;

      const titleMatch = t.content.match(/['"“]([^'"”]+)['"”]/);
      if (titleMatch) {
        const albumTitleClean = cleanTitleForMatching(titleMatch[1]);
        const matchedAlbum = releasedAlbums.find(a => a.cleanTitle === albumTitleClean);
        if (matchedAlbum && !map.has(matchedAlbum.cleanTitle)) {
          const contentLower = t.content.toLowerCase();
          let matchesChart = !chartName;
          if (chartName === 'Billboard 200') {
            matchesChart = contentLower.includes('billboard 200') || t.id?.startsWith('cd-bb200-');
          } else if (chartName === 'Alternative') {
            matchesChart = contentLower.includes('alternative albums') || t.id?.startsWith('cd-alt200-');
          } else if (chartName === 'Rap') {
            matchesChart = contentLower.includes('top r&b/hip-hop albums') || contentLower.includes('hip-hop albums') || t.id?.startsWith('cd-rap200-');
          } else if (chartName === 'Country') {
            matchesChart = contentLower.includes('top country albums') || contentLower.includes('country albums') || t.id?.startsWith('cd-country200-');
          }

          if (matchesChart) {
            const peakMatch = t.content.match(/Peak:\s*#(\d+)/i) || t.content.match(/#(\d+)\s+on/i) || t.content.match(/debuts at\s*#(\d+)/i) || (t.content.includes('#1') ? ['#1', '1'] : null);
            const weeksMatch = t.content.match(/Weeks:\s*(\d+)/i);
            if (peakMatch) {
              const peakRank = parseInt(peakMatch[1], 10);
              const weeksCount = weeksMatch ? parseInt(weeksMatch[1], 10) : 1;
              if (peakRank >= 1 && peakRank <= 200) {
                map.set(matchedAlbum.cleanTitle, {
                  id: matchedAlbum.cleanTitle,
                  title: matchedAlbum.title,
                  artistName: artist.name,
                  cover: matchedAlbum.coverArt,
                  debutDate: t.timestamp || 'Debut',
                  debutPos: peakRank,
                  peak: peakRank,
                  peakDate: t.timestamp || 'Peak',
                  weeks: weeksCount,
                  number1Weeks: peakRank === 1 ? 1 : 0,
                  trajectory: [peakRank]
                });
              }
            }
          }
        }
      }
    });

    // Auto-heal genre albums from Billboard 200 history or catalog if genre history was uninitialized
    if (chartName && ['Alternative', 'Rap', 'Country'].includes(chartName)) {
      releasedAlbums.forEach(album => {
        if (!map.has(album.cleanTitle)) {
          const albumTracks = (artist.songs || []).filter(s => s.projectTitle && cleanTitleForMatching(s.projectTitle) === album.cleanTitle);
          const hasMatchingGenre = albumTracks.some(s => matchesGenreFilter(s.genre, chartName)) || matchesGenreFilter(artist.mainGenre, chartName);
          if (hasMatchingGenre) {
            const bb200Match = (bb200Fallback || []).find(b => b.id === album.cleanTitle);
            if (bb200Match) {
              const genrePeak = Math.max(1, Math.min(bb200Match.peak, Math.ceil(bb200Match.peak * 0.35)));
              const genreTrajectory = bb200Match.trajectory.map((r: number) => Math.max(1, Math.min(r, Math.ceil(r * 0.35))));
              map.set(album.cleanTitle, {
                id: album.cleanTitle,
                title: album.title,
                artistName: bb200Match.artistName || artist.name,
                cover: album.coverArt,
                debutDate: bb200Match.debutDate,
                debutPos: Math.max(1, Math.min(bb200Match.debutPos || bb200Match.peak, Math.ceil((bb200Match.debutPos || bb200Match.peak) * 0.35))),
                peak: genrePeak,
                peakDate: bb200Match.peakDate,
                weeks: bb200Match.weeks,
                number1Weeks: genreTrajectory.filter((r: number) => r === 1).length,
                trajectory: genreTrajectory
              });
            }
          }
        }
      });
    }

    return Array.from(map.values()).sort((a, b) => a.peak - b.peak);
  };

  // Aggregated data for all charts
  const hot100Data = useMemo(() => aggregateSongChart(artist.billboardHistory, 'Hot 100'), [artist.billboardHistory, artist.songs, artist.tweets, artist.name]);
  const bb200Data = useMemo(() => aggregateAlbumChart(artist.billboard200History, 'Billboard 200'), [artist.billboard200History, artist.songs, artist.tweets, artist.name]);
  const global200Data = useMemo(() => aggregateSongChart(artist.billboardGlobalHistory, 'Global 200'), [artist.billboardGlobalHistory, artist.songs, artist.tweets, artist.name]);
  const globalExclUsData = useMemo(() => aggregateSongChart(artist.billboardGlobalExclUsHistory, 'Global Excl'), [artist.billboardGlobalExclUsHistory, artist.songs, artist.tweets, artist.name]);
  const alt100Data = useMemo(() => aggregateSongChart(artist.billboardAlternativeHistory, 'Alternative', hot100Data), [artist.billboardAlternativeHistory, artist.songs, artist.tweets, artist.name, hot100Data]);
  const alt200Data = useMemo(() => aggregateAlbumChart(artist.billboardAlternative200History, 'Alternative', bb200Data), [artist.billboardAlternative200History, artist.songs, artist.tweets, artist.name, bb200Data]);
  const rap100Data = useMemo(() => aggregateSongChart(artist.billboardRapHistory, 'Rap', hot100Data), [artist.billboardRapHistory, artist.songs, artist.tweets, artist.name, hot100Data]);
  const rap200Data = useMemo(() => aggregateAlbumChart(artist.billboardRap200History, 'Rap', bb200Data), [artist.billboardRap200History, artist.songs, artist.tweets, artist.name, bb200Data]);
  const country100Data = useMemo(() => aggregateSongChart(artist.billboardCountryHistory, 'Country', hot100Data), [artist.billboardCountryHistory, artist.songs, artist.tweets, artist.name, hot100Data]);
  const country200Data = useMemo(() => aggregateAlbumChart(artist.billboardCountry200History, 'Country', bb200Data), [artist.billboardCountry200History, artist.songs, artist.tweets, artist.name, bb200Data]);

  const activeData = useMemo(() => {
    switch (view) {
      case 'hot100': return hot100Data;
      case 'bb200': return bb200Data;
      case 'global200': return global200Data;
      case 'globalExclUs': return globalExclUsData;
      case 'alt100': return alt100Data;
      case 'alt200': return alt200Data;
      case 'rap100': return rap100Data;
      case 'rap200': return rap200Data;
      case 'country100': return country100Data;
      case 'country200': return country200Data;
    }
  }, [view, hot100Data, bb200Data, global200Data, globalExclUsData, alt100Data, alt200Data, rap100Data, rap200Data, country100Data, country200Data]);

  const filteredData = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = activeData.filter((item) => {
      if (tierFilter === 'no1' && item.peak !== 1) return false;
      if (tierFilter === 'top10' && item.peak > 10) return false;
      if (q && !item.title.toLowerCase().includes(q) && !item.artistName.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'weeks') return b.weeks - a.weeks || a.peak - b.peak;
      if (sortBy === 'title') return a.title.localeCompare(b.title);
      if (sortBy === 'debut') {
        const tA = new Date(a.debutDate).getTime() || 0;
        const tB = new Date(b.debutDate).getTime() || 0;
        return tB - tA || a.peak - b.peak;
      }
      return a.peak - b.peak || b.weeks - a.weeks;
    });
  }, [activeData, searchQuery, tierFilter, sortBy]);

  const stats = useMemo((): SummaryStats => {
    return {
      no1Hits: activeData.filter(d => d.peak === 1).length,
      totalEntries: activeData.length,
      top10Hits: activeData.filter(d => d.peak <= 10).length
    };
  }, [activeData]);

  const activeOption = CHART_OPTIONS.find((opt) => opt.key === view) || CHART_OPTIONS[0];
  const isAlbumView = Boolean(activeOption.isAlbum);

  const switchChart = (key: ChartViewKey) => {
    setView(key);
    setExpandedItemId(null);
    setHighlightMode(null);
    setTierFilter('all');
  };

  return (
    <div className="h-full w-full bg-[#e4e4e7] text-black flex flex-col overflow-hidden font-sans select-none animate-in fade-in duration-300">
      {/* Mobile Viewport Frame */}
      <div className="flex-1 w-full max-w-[430px] mx-auto bg-white flex flex-col relative overflow-hidden shadow-2xl border-x border-zinc-200">
        {/* Top White Billboard Navbar */}
        <header className="h-[52px] bg-white px-2.5 flex items-center justify-between shrink-0 relative z-30 border-b border-zinc-200 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
          <div className="flex items-center">
            <button
              type="button"
              onClick={onBack}
              title="Back to Hub"
              aria-label="Back to Hub"
              className="w-8 h-10 flex items-center justify-center text-black hover:opacity-60 transition-opacity cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5 stroke-[2.4]" />
            </button>
            <button
              type="button"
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
            type="button"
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
            type="button"
            onClick={() => {
              setSearchOpen((prev) => {
                if (prev) setSearchQuery('');
                return !prev;
              });
              setMenuOpen(false);
              setDropdownOpen(false);
            }}
            title="Search Chart History"
            aria-label="Search Chart History"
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
              placeholder={isAlbumView ? 'Filter album title...' : 'Filter song or artist...'}
              autoFocus
              className="w-full text-[13px] text-black placeholder:text-zinc-400 focus:outline-none bg-transparent"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="text-[11px] font-bold text-zinc-400 hover:text-black px-1.5 cursor-pointer"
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
                  type="button"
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
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    setShowVideoModal(true);
                  }}
                  className="flex-1 py-2.5 px-3 bg-[#1550df] hover:bg-[#1142bd] text-white font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <Film className="w-3.5 h-3.5" />
                  Chart Run Video
                </button>
              </div>

              <div className="py-1">
                <p className="px-4 py-2 text-[10px] font-black uppercase tracking-widest text-zinc-400">
                  Chart Histories
                </p>
                {CHART_OPTIONS.map((opt) => {
                  const active = opt.key === view;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => {
                        switchChart(opt.key);
                        setMenuOpen(false);
                      }}
                      className={`w-full px-4 py-3 text-left flex items-center justify-between text-sm font-bold border-t border-zinc-100 transition-colors cursor-pointer ${
                        active ? 'bg-[#1550df]/10 text-[#1550df]' : 'text-zinc-900 hover:bg-zinc-50'
                      }`}
                    >
                      <span>{opt.label}</span>
                      {active && <Check className="w-4 h-4 text-[#1550df]" />}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Main Scrollable Area */}
        <div className="flex-1 overflow-y-auto bg-[#e5e7eb] custom-scroll">
          {/* Sage-Green EXPLORE Artist Section on Top (matching reference screenshot) */}
          <section>
            <div className="bg-black px-4 py-2 flex items-center justify-end">
              <button
                type="button"
                onClick={() => {
                  chartSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  setDropdownOpen(true);
                  setMenuOpen(false);
                }}
                className="px-2.5 py-1 border border-[#2bff97]/60 text-[#2bff97] hover:bg-[#2bff97]/10 rounded-[3px] text-[9.5px] font-bold uppercase tracking-[0.16em] transition-colors cursor-pointer"
              >
                ALL CHARTS
              </button>
            </div>
            <div className="bg-[#6c9687] px-4 pt-5 pb-6 text-white space-y-4">
              <div className="flex items-center gap-2 border-b border-[#2bff97]/60 pb-2">
                <span className="w-2.5 h-5 bg-[#2bff97] shrink-0" />
                <span className="text-[11px] font-bold uppercase tracking-[0.26em] text-[#2bff97]">
                  EXPLORE
                </span>
              </div>

              <h2
                className="text-[36px] font-black uppercase tracking-[-0.01em] text-[#2bff97] leading-[0.95] break-words"
                style={{ fontFamily: "'Anton', 'Archivo', 'Plus Jakarta Sans', sans-serif" }}
              >
                {artist.name}
              </h2>

              <div className="w-60 h-60 mx-auto bg-black/20 overflow-hidden shadow-md">
                {artist.profilePic ? (
                  <img
                    src={artist.profilePic}
                    alt={artist.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover block"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-white/50">
                    <Icons.User className="w-16 h-16" />
                  </div>
                )}
              </div>

              <div className="border-t border-white/25 pt-3">
                <p className="text-[12.5px] text-white/95 leading-relaxed">
                  {artist.name} is a {artist.mainGenre} recording artist based in {artist.country} with {stats.totalEntries} {isAlbumView ? 'charting titles' : 'charting songs'} and {stats.no1Hits} No. 1 {stats.no1Hits === 1 ? 'hit' : 'hits'} on the {activeOption.label}.
                </p>
              </div>
            </div>
          </section>

          {/* Black Billboard Chart History Hero Section */}
          <div ref={chartSectionRef} className="bg-black text-white px-4 pt-3 pb-0">
            {/* Top Bar: Video CTA + ALL CHARTS pill */}
            <div className="flex items-center justify-between gap-2 mb-3">
              <button
                type="button"
                onClick={() => setShowVideoModal(true)}
                title="Chart Run Video"
                className="px-2.5 py-1 border border-white/25 hover:border-[#2bff97] text-white hover:text-[#2bff97] rounded-[3px] text-[9.5px] font-bold uppercase tracking-[0.14em] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Film className="w-3 h-3" />
                <span>Chart Video</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setDropdownOpen((prev) => !prev);
                  setMenuOpen(false);
                }}
                className="px-2.5 py-1 border border-[#2bff97]/60 text-[#2bff97] hover:bg-[#2bff97]/10 rounded-[3px] text-[9.5px] font-bold uppercase tracking-[0.16em] transition-colors cursor-pointer"
              >
                ALL CHARTS
              </button>
            </div>

            {/* Bright Mint Green Chart Title Banner */}
            <div className="bg-[#2bff97] rounded-[6px] px-3 py-3 text-center">
              <h1
                className={`${
                  activeOption.label.length > 24 ? 'text-[18px]' : 'text-[22px]'
                } font-black uppercase tracking-[-0.01em] text-black leading-none`}
                style={{ fontFamily: "'Anton', 'Archivo', 'Plus Jakarta Sans', sans-serif" }}
              >
                {activeOption.label}
              </h1>
            </div>

            {/* 3 Dark Outlined Stat Boxes */}
            <div className="grid grid-cols-3 gap-2.5 mt-3.5">
              <button
                type="button"
                onClick={() => setTierFilter((prev) => (prev === 'no1' ? 'all' : 'no1'))}
                className={`bg-black border rounded-[5px] py-3.5 px-1.5 flex flex-col items-center justify-center text-center transition-colors cursor-pointer ${
                  tierFilter === 'no1' ? 'border-[#2bff97]' : 'border-white/25 hover:border-white/50'
                }`}
              >
                <span className="text-[32px] font-black text-white leading-none tabular-nums">
                  {stats.no1Hits}
                </span>
                <div className="w-4/5 border-t border-white/25 my-2.5" />
                <span className="text-[9.5px] font-bold uppercase tracking-[0.14em] text-white leading-none">
                  NO. 1 HITS
                </span>
              </button>

              <button
                type="button"
                onClick={() => setTierFilter('all')}
                className={`bg-black border rounded-[5px] py-3.5 px-1.5 flex flex-col items-center justify-center text-center transition-colors cursor-pointer ${
                  tierFilter === 'all' ? 'border-[#2bff97]' : 'border-white/25 hover:border-white/50'
                }`}
              >
                <span className="text-[32px] font-black text-white leading-none tabular-nums">
                  {stats.totalEntries}
                </span>
                <div className="w-4/5 border-t border-white/25 my-2.5" />
                <span className="text-[9.5px] font-bold uppercase tracking-[0.14em] text-white leading-none">
                  {isAlbumView ? 'TITLES' : 'SONGS'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setTierFilter((prev) => (prev === 'top10' ? 'all' : 'top10'))}
                className={`bg-black border rounded-[5px] py-3.5 px-1.5 flex flex-col items-center justify-center text-center transition-colors cursor-pointer ${
                  tierFilter === 'top10' ? 'border-[#2bff97]' : 'border-white/25 hover:border-white/50'
                }`}
              >
                <span className="text-[32px] font-black text-white leading-none tabular-nums">
                  {stats.top10Hits}
                </span>
                <div className="w-4/5 border-t border-white/25 my-2.5" />
                <span className="text-[9.5px] font-bold uppercase tracking-[0.14em] text-white leading-none">
                  TOP 10 HITS
                </span>
              </button>
            </div>

            {/* Split Mint-Outlined Chart Selector Dropdown */}
            <div className="mt-4 relative z-20">
              <div className="flex items-stretch h-[44px] border border-[#2bff97]/65 rounded-[4px] bg-black">
                <button
                  type="button"
                  onClick={() => {
                    setDropdownOpen((prev) => !prev);
                    setMenuOpen(false);
                  }}
                  className="flex-1 min-w-0 px-3.5 text-left text-[13.5px] font-medium text-[#2bff97] truncate cursor-pointer hover:bg-[#2bff97]/5 transition-colors"
                >
                  {activeOption.label}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDropdownOpen((prev) => !prev);
                    setMenuOpen(false);
                  }}
                  aria-label="Toggle chart selector"
                  className="w-[44px] shrink-0 border-l border-[#2bff97]/65 flex items-center justify-center text-[#2bff97] hover:bg-[#2bff97]/10 transition-colors cursor-pointer"
                >
                  <ChevronDown className={`w-4 h-4 transition-transform ${dropdownOpen ? 'rotate-180' : ''}`} />
                </button>
              </div>

              {dropdownOpen && (
                <div className="absolute left-0 right-[44px] top-full mt-0 bg-[#2bff97] shadow-2xl z-50 text-left divide-y divide-white/80 max-h-72 overflow-y-auto custom-scroll border border-black/15">
                  {CHART_OPTIONS.map((opt) => {
                    const active = opt.key === view;
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => {
                          switchChart(opt.key);
                          setDropdownOpen(false);
                        }}
                        className={`w-full px-3.5 py-3 text-[13px] text-left flex items-center justify-between transition-colors cursor-pointer ${
                          active
                            ? 'bg-black text-white font-semibold'
                            : 'bg-[#2bff97] text-black font-medium hover:bg-[#22e887]'
                        }`}
                      >
                        <span className="truncate">{opt.label}</span>
                        {active && <Check className="w-3.5 h-3.5 text-[#2bff97] shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Mint Green Column Headers Bar */}
            <div className="mt-3 pb-2 grid grid-cols-4 items-center text-center text-[9.5px] font-extrabold leading-[1.2] tracking-[0.04em] uppercase text-[#2bff97] select-none">
              <span>
                DEBUT
                <br />
                DATE
              </span>
              <span>
                PEAK
                <br />
                POS.
              </span>
              <span>
                PEAK
                <br />
                DATE
              </span>
              <span>
                WKS. ON
                <br />
                CHART
              </span>
            </div>
          </div>

          {/* Subtle Sort & Filter Controls Strip */}
          <div className="bg-[#e5e7eb] px-3 pt-2.5 pb-1 flex items-center justify-between gap-2 text-[11px]">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="font-bold text-zinc-600 uppercase tracking-wider text-[10px]">
                {tierFilter === 'no1'
                  ? 'No. 1 Hits Only'
                  : tierFilter === 'top10'
                  ? 'Top 10 Hits'
                  : `${filteredData.length} ${isAlbumView ? 'Titles' : 'Songs'}`}
              </span>
              {tierFilter !== 'all' && (
                <button
                  type="button"
                  onClick={() => setTierFilter('all')}
                  className="text-[10px] font-extrabold text-black underline cursor-pointer"
                >
                  Show All
                </button>
              )}
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <span className="text-[10px] font-bold uppercase text-zinc-500">Sort:</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortKey)}
                aria-label="Sort Billboard chart history"
                className="text-[11px] font-bold text-black bg-white border border-zinc-300 rounded-[3px] px-2 py-0.5 focus:outline-none cursor-pointer"
              >
                <option value="peak">Peak Pos.</option>
                <option value="weeks">Wks on Chart</option>
                <option value="debut">Debut Date</option>
                <option value="title">Title A–Z</option>
              </select>
            </div>
          </div>

          {/* White Chart Entry Cards List (with Cover Art on the side) */}
          <div className="p-2.5 space-y-2.5 bg-[#e5e7eb]">
            {filteredData.map((item) => {
              const isExpanded = expandedItemId === item.id;
              const isNo1 = item.peak === 1;

              return (
                <div key={item.id} className="bg-white rounded-[4px] border border-zinc-200/80 shadow-[0_1px_2px_rgba(0,0,0,0.04)] overflow-hidden">
                  {/* Top Title + Side Cover Art Row */}
                  <div
                    onClick={() => {
                      setExpandedItemId(isExpanded ? null : item.id);
                      setHighlightMode(null);
                    }}
                    className="flex items-center gap-3 px-3.5 pt-3 pb-2.5 cursor-pointer hover:bg-zinc-50/70 transition-colors"
                  >
                    <div className="w-[52px] h-[52px] shrink-0 bg-zinc-200 overflow-hidden border border-zinc-200 rounded-[2px]">
                      {item.cover ? (
                        <img
                          src={item.cover}
                          alt={item.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover block"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-zinc-400 bg-zinc-200">
                          <Icons.Music className="w-5 h-5" />
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <h3 className={`${
                        item.title.length > 34
                          ? 'text-[12px]'
                          : item.title.length > 24
                          ? 'text-[14px]'
                          : 'text-[16px]'
                      } font-black text-black leading-[1.18] break-words line-clamp-2`}>
                        {item.title}
                      </h3>
                      <p className="text-[13px] font-normal text-zinc-500 leading-[1.2] truncate mt-0.5">
                        {item.artistName}
                      </p>
                    </div>
                  </div>

                  {/* Bottom 4-Column Stats Strip */}
                  <div className="grid grid-cols-4 border-t border-zinc-100 divide-x divide-zinc-200 py-2.5 items-center text-center bg-white">
                    <button
                      type="button"
                      onClick={() => {
                        setExpandedItemId(item.id);
                        setHighlightMode('debut');
                      }}
                      className="text-[12.5px] font-medium text-black underline underline-offset-4 tabular-nums hover:opacity-70 cursor-pointer px-1"
                    >
                      {formatHistoryDate(item.debutDate)}
                    </button>

                    <div
                      onClick={() => {
                        setExpandedItemId(isExpanded ? null : item.id);
                        setHighlightMode(null);
                      }}
                      className="flex flex-col items-center justify-center cursor-pointer px-1"
                    >
                      <span className="text-[17px] font-black text-black leading-none tabular-nums">
                        {item.peak}
                      </span>
                      {isNo1 && (
                        <span className="mt-1 px-1.5 py-[2px] bg-[#2bff97] text-black text-[9px] font-black uppercase tracking-wider leading-none tabular-nums">
                          {Math.max(1, item.number1Weeks)} WKS
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setExpandedItemId(item.id);
                        setHighlightMode('peak');
                      }}
                      className="text-[12.5px] font-medium text-black underline underline-offset-4 tabular-nums hover:opacity-70 cursor-pointer px-1"
                    >
                      {formatHistoryDate(item.peakDate)}
                    </button>

                    <div
                      onClick={() => {
                        setExpandedItemId(isExpanded ? null : item.id);
                        setHighlightMode(null);
                      }}
                      className="text-[16px] font-black text-black tabular-nums cursor-pointer px-1"
                    >
                      {item.weeks}
                    </div>
                  </div>

                  {/* Expandable Weekly Trajectory Drawer */}
                  {isExpanded && (
                    <div className="bg-[#111217] text-white px-3.5 py-3.5 border-t border-zinc-800 space-y-3 animate-in slide-in-from-top-1 duration-150">
                      <div className="grid grid-cols-3 gap-2 text-center">
                        <div className={`p-2 border ${highlightMode === 'debut' ? 'bg-[#2bff97]/10 border-[#2bff97]' : 'bg-white/5 border-white/10'}`}>
                          <p className="text-[8.5px] font-bold uppercase tracking-wider text-zinc-400">Debut Pos</p>
                          <p className="text-sm font-black text-white tabular-nums mt-0.5">#{item.debutPos}</p>
                          <p className="text-[9px] text-zinc-400 truncate mt-0.5">{item.debutDate}</p>
                        </div>
                        <div className={`p-2 border ${highlightMode === 'peak' ? 'bg-[#2bff97]/15 border-[#2bff97]' : 'bg-white/5 border-white/10'}`}>
                          <p className="text-[8.5px] font-bold uppercase tracking-wider text-zinc-400">Peak Pos</p>
                          <p className="text-sm font-black text-[#2bff97] tabular-nums mt-0.5">#{item.peak}</p>
                          <p className="text-[9px] text-zinc-400 truncate mt-0.5">{item.peakDate}</p>
                        </div>
                        <div className="bg-white/5 border border-white/10 p-2">
                          <p className="text-[8.5px] font-bold uppercase tracking-wider text-zinc-400">Total Run</p>
                          <p className="text-sm font-black text-white tabular-nums mt-0.5">{item.weeks} wks</p>
                          <p className="text-[9px] text-zinc-400 mt-0.5">{isAlbumView ? 'BB200' : 'Chart'}</p>
                        </div>
                      </div>

                      <BillboardTrajectorySparkline
                        trajectory={item.trajectory}
                        maxRank={isAlbumView ? 200 : 100}
                      />

                      <div>
                        <p className="text-[9px] font-bold uppercase tracking-wider text-zinc-400 mb-2">
                          Weekly Chart Run
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {item.trajectory.map((pos, i) => {
                            const isDebutChip = highlightMode === 'debut' && i === 0;
                            const isPeakChip = highlightMode === 'peak' && pos === item.peak;
                            return (
                              <div
                                key={i}
                                title={`Week ${i + 1}: #${pos}`}
                                className={`w-8 h-8 flex items-center justify-center text-[11px] font-black border tabular-nums ${
                                  pos === 1
                                    ? 'bg-[#2bff97] text-black border-[#2bff97]'
                                    : pos <= 10
                                    ? 'bg-white/15 text-white border-white/30'
                                    : 'bg-transparent text-zinc-300 border-white/15'
                                } ${isDebutChip || isPeakChip ? 'ring-2 ring-[#2bff97]' : ''}`}
                              >
                                {pos}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}

            {filteredData.length === 0 && (
              <div className="bg-white rounded-[4px] border border-zinc-200 py-16 px-6 text-center space-y-3">
                <div className="w-12 h-12 bg-zinc-100 flex items-center justify-center mx-auto text-zinc-400">
                  <Icons.Music className="w-5 h-5" />
                </div>
                <p className="text-zinc-500 text-xs font-medium italic">
                  {searchQuery.trim()
                    ? `No entries matching "${searchQuery}"`
                    : tierFilter !== 'all'
                    ? `No ${tierFilter === 'no1' ? '#1 hits' : 'Top 10 hits'} recorded on ${activeOption.label} yet.`
                    : `No ${isAlbumView ? 'album' : 'song'} entries recorded on ${activeOption.label} yet.`}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {showVideoModal && (
        <ChartHistoryVideoModal
          artist={artist}
          initialChartType={view}
          onClose={() => setShowVideoModal(false)}
          onUpdateArtist={onUpdateArtist}
        />
      )}
    </div>
  );
};

export default ChartHistoryApp;
