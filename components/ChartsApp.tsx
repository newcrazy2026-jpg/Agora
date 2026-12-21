import React, { useState, useMemo, useEffect } from 'react';
import { ArtistProfile } from '../types';
import { Icons, REAL_ARTISTS, MONTHS, getAdjustedPlayerFactor, SPOTIFY_CHART_AI_COVER, getAIChartCoverArt } from '../constants';
import { getDeduplicatedRealSongs, getDeduplicatedRealAlbums, getDeduplicatedKoreanSongs, getDeduplicatedKoreanAlbums, rankCatalogForWeek, canonicalizeRealArtistName, normalizeSlug, isSameArtistName } from '../src/utils/aiChartEngine';
import { ChevronDown, ChevronLeft, ArrowDown, ArrowUp, Check, Menu, X, ArrowLeft, Search } from 'lucide-react';

interface ChartsAppProps {
  artist: ArtistProfile;
  onBack: () => void;
  onUpdateArtist?: (artist: ArtistProfile) => void;
}

interface ChartEntry {
  rank: number;
  lastRank: number | null;
  title: string;
  artistName: string;
  streams: number;
  unfilteredStreams?: number;
  filterRatePct?: number;
  coverArt: string | null;
  isPlayer: boolean;
  peak: number;
  streak: number;
  id: string;
  type?: 'song' | 'album' | 'artist';
}

const REGIONS = [
  'Global', 'USA', 'UK', 'Canada', 'Australia', 'Germany',
  'Japan', 'South Korea', 'Brazil', 'France', 'Mexico',
  'Philippines', 'Spain', 'Italy'
];

const formatChartStreams = (num?: number) => {
  if (num === undefined || num === null || num <= 0) return '0';
  if (num >= 1000000) {
    const tenths = Math.floor(num / 100000);
    const whole = Math.floor(tenths / 10);
    const dec = tenths % 10;
    return dec === 0 ? `${whole} million` : `${whole}.${dec} million`;
  }
  return Math.floor(num).toLocaleString('en-US');
};

const QuestionCircle = () => (
  <span className="inline-flex items-center justify-center w-[12px] h-[12px] rounded-full border border-[#8f8f8f] text-[8.5px] font-bold text-[#757575] leading-none shrink-0">
    ?
  </span>
);

const ChartsApp: React.FC<ChartsAppProps> = ({ artist, onBack }) => {
  const [activeChart, setActiveChart] = useState<string>('Global');
  const [chartCategory, setChartCategory] = useState<'songs' | 'albums' | 'artists'>('songs');
  const [chartFrequency, setChartFrequency] = useState<'daily' | 'weekly'>('daily');
  const [chartLimit, setChartLimit] = useState<50 | 200>(50);
  const [expandedTrackId, setExpandedTrackId] = useState<string | null>(null);

  const [menuOpen, setMenuOpen] = useState(false);
  const [freqDropdownOpen, setFreqDropdownOpen] = useState(false);
  const [chartPickerOpen, setChartPickerOpen] = useState(false);
  const [heroRegionDropdownOpen, setHeroRegionDropdownOpen] = useState(false);
  const [metricTooltip, setMetricTooltip] = useState<string | null>(null);
  const [mineOnly, setMineOnly] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [heroSpotlightIdx, setHeroSpotlightIdx] = useState(0);

  useEffect(() => {
    setHeroSpotlightIdx(0);
  }, [activeChart, chartCategory, chartFrequency]);

  const isWeekly = chartFrequency === 'weekly';
  const currentTotalDays = (artist.currentYear * 365) + (artist.currentMonth * 30) + artist.currentDay;
  const lastFridayTotalDays = artist.lastBillboardUpdateDay || currentTotalDays;
  const rem = lastFridayTotalDays % 365;
  const lastFridayMonth = Math.min(11, Math.max(0, Math.floor(rem / 30)));
  const lastFridayDay = Math.max(1, rem % 30 || 30);
  const lastFridayYear = Math.floor(lastFridayTotalDays / 365) || artist.currentYear;

  const weekStartTotalDays = Math.max(0, lastFridayTotalDays - 6);
  const startRem = weekStartTotalDays % 365;
  const weekStartMonth = Math.min(11, Math.max(0, Math.floor(startRem / 30)));
  const weekStartDay = Math.max(1, startRem % 30 || 30);

  const datePillLabel = isWeekly
    ? (weekStartMonth === lastFridayMonth
        ? `${MONTHS[lastFridayMonth].slice(0, 3)} ${weekStartDay} - ${lastFridayDay}`
        : `${MONTHS[weekStartMonth].slice(0, 3)} ${weekStartDay} - ${MONTHS[lastFridayMonth].slice(0, 3)} ${lastFridayDay}`)
    : `${MONTHS[artist.currentMonth].slice(0, 3)} ${artist.currentDay}`;

  const heroFullDateLabel = isWeekly
    ? (weekStartMonth === lastFridayMonth
        ? `${MONTHS[lastFridayMonth]} ${weekStartDay} - ${lastFridayDay}, ${lastFridayYear}`
        : `${MONTHS[weekStartMonth]} ${weekStartDay} - ${MONTHS[lastFridayMonth]} ${lastFridayDay}, ${lastFridayYear}`)
    : `${MONTHS[artist.currentMonth]} ${artist.currentDay}, ${artist.currentYear}`;

  const chartCategoryTitle = chartCategory === 'songs' ? 'Top Songs' : chartCategory === 'albums' ? 'Top Albums' : 'Top Artists';
  const chartTitle = `${isWeekly ? 'Weekly' : 'Daily'} ${chartCategoryTitle} ${activeChart}`;

  const chartSubtitle = `Your ${isWeekly ? 'weekly' : 'daily'} update of the most played ${
    chartCategory === 'songs' ? 'tracks' : chartCategory === 'albums' ? 'albums' : 'artists'
  } right now.`;

  const spotifyChartData = useMemo(() => {
    const region = activeChart;
    const scales: Record<string, { max: number; min: number; playerFactor: number; regionKey: number }> = {
      'Global': { max: 10800000, min: 1150000, playerFactor: 1.0, regionKey: 1000 },
      'USA': { max: 2750000, min: 280000, playerFactor: 0.27, regionKey: 2000 },
      'UK': { max: 620000, min: 55000, playerFactor: 0.12, regionKey: 3000 },
      'Canada': { max: 780000, min: 65000, playerFactor: 0.15, regionKey: 4000 },
      'Australia': { max: 520000, min: 42000, playerFactor: 0.10, regionKey: 5000 },
      'Germany': { max: 940000, min: 82000, playerFactor: 0.18, regionKey: 6000 },
      'Japan': { max: 1250000, min: 95000, playerFactor: 0.22, regionKey: 7000 },
      'South Korea': { max: 1380000, min: 110000, playerFactor: 0.20, regionKey: 7500 },
      'Brazil': { max: 1750000, min: 140000, playerFactor: 0.25, regionKey: 8000 },
      'France': { max: 710000, min: 58000, playerFactor: 0.14, regionKey: 9000 },
      'Mexico': { max: 2100000, min: 180000, playerFactor: 0.28, regionKey: 9500 },
      'Philippines': { max: 1100000, min: 85000, playerFactor: 0.16, regionKey: 9800 },
      'Spain': { max: 850000, min: 72000, playerFactor: 0.17, regionKey: 9900 },
      'Italy': { max: 780000, min: 68000, playerFactor: 0.15, regionKey: 9950 }
    };

    const config = scales[region] || scales['Global'];
    const regionKey = config.regionKey;
    const daysSinceFriday = Math.max(0, currentTotalDays - lastFridayTotalDays);
    const dateSeed = isWeekly
      ? lastFridayTotalDays
      : artist.currentDay + artist.currentMonth * 31 + artist.currentYear * 365;
    const timeFactor = isWeekly ? 6.8 : 1.0;

    let playerEntries: ChartEntry[] = [];

    if (chartCategory === 'songs') {
      playerEntries = (artist.songs || [])
        .filter(s => s.status === 'Released')
        .map(s => {
          let streams = 0;
          let rawStreams = 0;
          const isGlobal = region === 'Global' || region.toLowerCase() === 'global';
          const adjustedFactor = isGlobal ? 1.0 : getAdjustedPlayerFactor(s, region, config.playerFactor, artist);
          const rawGains = s.dailyStreamGains || [];
          const filteredGains = (s.dailyFilteredStreamGains && s.dailyFilteredStreamGains.length > 0)
            ? s.dailyFilteredStreamGains
            : rawGains.map(g => Math.floor(g * 0.92));

          if (isWeekly) {
            const endOffset = rawGains.length - 1 - daysSinceFriday;
            const startOffset = Math.max(0, endOffset - 7);
            let weeklyFiltered = endOffset > startOffset
              ? filteredGains.slice(startOffset, endOffset).reduce((a, b) => a + b, 0)
              : 0;
            let weeklyRaw = endOffset > startOffset
              ? rawGains.slice(startOffset, endOffset).reduce((a, b) => a + b, 0)
              : 0;
            if (weeklyFiltered === 0 && filteredGains.length > 0) {
              weeklyFiltered = filteredGains.slice(-7).reduce((a, b) => a + b, 0);
              weeklyRaw = rawGains.slice(-7).reduce((a, b) => a + b, 0);
            }
            streams = Math.floor(weeklyFiltered * adjustedFactor);
            rawStreams = Math.floor(weeklyRaw * adjustedFactor);
          } else {
            const latestRaw = rawGains.length > 0 ? (rawGains[rawGains.length - 1] || 0) : (s.streams || 0);
            const latestFiltered = (filteredGains.length > 0 && filteredGains[filteredGains.length - 1] > 0)
              ? filteredGains[filteredGains.length - 1]
              : (s.filteredStreams || Math.floor(latestRaw * 0.92));
            streams = Math.floor(latestFiltered * adjustedFactor);
            rawStreams = Math.floor(latestRaw * adjustedFactor);
          }

          const filterRatePct = rawStreams > 0 ? Math.round(((rawStreams - streams) / rawStreams) * 1000) / 10 : 8.0;
          const streak = Math.max(1, Math.ceil((s.dailyStreamGains || []).length / (isWeekly ? 7 : 1)));
          const peak = 1;
          const credit = s.featuredArtists && s.featuredArtists.length > 0
            ? `${s.artistName || artist.name}, ${s.featuredArtists.join(', ')}`
            : (s.artistName || artist.name);

          return {
            rank: 0,
            lastRank: 0,
            title: s.title,
            artistName: credit,
            coverArt: s.coverArt || s.originalCoverArt || artist.profilePic,
            isPlayer: true,
            peak,
            streak,
            id: s.id,
            streams,
            unfilteredStreams: rawStreams,
            filterRatePct,
            type: 'song'
          };
        });
    } else if (chartCategory === 'albums') {
      const albumMap = new Map<string, { streams: number; raw: number; count: number; coverArt: string | null }>();
      (artist.songs || []).filter(s => s.status === 'Released' && s.projectTitle).forEach(s => {
        const isGlobal = region === 'Global' || region.toLowerCase() === 'global';
        const adjustedFactor = isGlobal ? 1.0 : getAdjustedPlayerFactor(s, region, config.playerFactor, artist);
        const rawGains = s.dailyStreamGains || [];
        const filteredGains = (s.dailyFilteredStreamGains && s.dailyFilteredStreamGains.length > 0)
          ? s.dailyFilteredStreamGains
          : rawGains.map(g => Math.floor(g * 0.92));

        let sFiltered = 0;
        let sRaw = 0;
        if (isWeekly) {
          const endOffset = rawGains.length - 1 - daysSinceFriday;
          const startOffset = Math.max(0, endOffset - 7);
          sFiltered = endOffset > startOffset ? filteredGains.slice(startOffset, endOffset).reduce((a, b) => a + b, 0) : 0;
          sRaw = endOffset > startOffset ? rawGains.slice(startOffset, endOffset).reduce((a, b) => a + b, 0) : 0;
          if (sFiltered === 0 && filteredGains.length > 0) {
            sFiltered = filteredGains.slice(-7).reduce((a, b) => a + b, 0);
            sRaw = rawGains.slice(-7).reduce((a, b) => a + b, 0);
          }
        } else {
          sRaw = rawGains.length > 0 ? (rawGains[rawGains.length - 1] || 0) : (s.streams || 0);
          sFiltered = (filteredGains.length > 0 && filteredGains[filteredGains.length - 1] > 0)
            ? filteredGains[filteredGains.length - 1]
            : (s.filteredStreams || Math.floor(sRaw * 0.92));
        }

        const proj = s.projectTitle!;
        if (!albumMap.has(proj)) {
          albumMap.set(proj, { streams: 0, raw: 0, count: 0, coverArt: s.coverArt || artist.profilePic });
        }
        const data = albumMap.get(proj)!;
        data.streams += Math.floor(sFiltered * adjustedFactor);
        data.raw += Math.floor(sRaw * adjustedFactor);
        data.count++;
      });

      playerEntries = Array.from(albumMap.entries()).map(([title, data], idx) => ({
        rank: 0,
        lastRank: 0,
        title,
        artistName: artist.name,
        coverArt: data.coverArt,
        isPlayer: true,
        peak: 1,
        streak: 1,
        id: `player-album-${idx}`,
        streams: data.streams,
        unfilteredStreams: data.raw,
        filterRatePct: data.raw > 0 ? Math.round(((data.raw - data.streams) / data.raw) * 1000) / 10 : 8.0,
        type: 'album'
      }));
    } else {
      let totalFiltered = 0;
      let totalRaw = 0;
      (artist.songs || []).filter(s => s.status === 'Released').forEach(s => {
        const isGlobal = region === 'Global' || region.toLowerCase() === 'global';
        const adjustedFactor = isGlobal ? 1.0 : getAdjustedPlayerFactor(s, region, config.playerFactor, artist);
        const rawGains = s.dailyStreamGains || [];
        const filteredGains = (s.dailyFilteredStreamGains && s.dailyFilteredStreamGains.length > 0)
          ? s.dailyFilteredStreamGains
          : rawGains.map(g => Math.floor(g * 0.92));

        let sFiltered = 0;
        let sRaw = 0;
        if (isWeekly) {
          const endOffset = rawGains.length - 1 - daysSinceFriday;
          const startOffset = Math.max(0, endOffset - 7);
          sFiltered = endOffset > startOffset ? filteredGains.slice(startOffset, endOffset).reduce((a, b) => a + b, 0) : 0;
          sRaw = endOffset > startOffset ? rawGains.slice(startOffset, endOffset).reduce((a, b) => a + b, 0) : 0;
          if (sFiltered === 0 && filteredGains.length > 0) {
            sFiltered = filteredGains.slice(-7).reduce((a, b) => a + b, 0);
            sRaw = rawGains.slice(-7).reduce((a, b) => a + b, 0);
          }
        } else {
          sRaw = rawGains.length > 0 ? (rawGains[rawGains.length - 1] || 0) : (s.streams || 0);
          sFiltered = (filteredGains.length > 0 && filteredGains[filteredGains.length - 1] > 0)
            ? filteredGains[filteredGains.length - 1]
            : (s.filteredStreams || Math.floor(sRaw * 0.92));
        }
        totalFiltered += Math.floor(sFiltered * adjustedFactor);
        totalRaw += Math.floor(sRaw * adjustedFactor);
      });

      playerEntries = [{
        rank: 0,
        lastRank: 0,
        title: artist.name,
        artistName: `${formatChartStreams(artist.stats.monthlyListeners || 0)} Monthly Listeners`,
        coverArt: artist.profilePic,
        isPlayer: true,
        peak: 1,
        streak: 1,
        id: `player-artist-entry`,
        streams: totalFiltered,
        unfilteredStreams: totalRaw,
        filterRatePct: totalRaw > 0 ? Math.round(((totalRaw - totalFiltered) / totalRaw) * 1000) / 10 : 8.0,
        type: 'artist'
      }];
    }

    const aiEntries: ChartEntry[] = [];
    const poolSize = 220;
    const isKor = region === 'South Korea';
    const isCan = region === 'Canada';
    const isUkReg = region === 'UK';
    const isGlb = region === 'Global';
    const weekNumber = Math.floor(dateSeed / 7);
    const prevWeekNumber = isWeekly ? Math.max(0, weekNumber - 1) : Math.floor(Math.max(0, dateSeed - 1) / 7);
    const chartKey = `spotify-${chartCategory}-${region.toLowerCase().replace(/[^a-z0-9]/g, '')}`;

    const prevRankMap = new Map<string, number>();

    if (chartCategory === 'artists') {
      const seenArtists = new Set<string>();
      const artistPool = REAL_ARTISTS
        .map(ra => ({ artistName: canonicalizeRealArtistName(ra.name), title: canonicalizeRealArtistName(ra.name), genreTag: 'Pop', popularity: 91 }))
        .filter(item => {
          if (isSameArtistName(item.artistName, artist.name)) return false;
          const k = item.artistName.toLowerCase();
          if (seenArtists.has(k)) return false;
          seenArtists.add(k);
          return true;
        });

      const prevRanked = rankCatalogForWeek(artistPool, { chartKey, weekNumber: prevWeekNumber, limit: poolSize, isUk: isUkReg, isCanada: isCan, isGlobal: isGlb, isKorea: isKor, excludeArtistName: artist.name });
      prevRanked.forEach((c, idx) => {
        prevRankMap.set(c.item.artistName.toLowerCase(), idx + 1);
      });

      const rankedNow = rankCatalogForWeek(artistPool, { chartKey, weekNumber, limit: poolSize, isUk: isUkReg, isCanada: isCan, isGlobal: isGlb, isKorea: isKor, excludeArtistName: artist.name });
      rankedNow.forEach((c, i) => {
        const rank = i + 1;
        const songSeed = (dateSeed + i * 19 + regionKey) % 1000;
        let baseStreams = config.min + Math.pow(1 - i / Math.max(1, rankedNow.length), 6.2) * (config.max - config.min);
        baseStreams *= timeFactor * 1.4;
        const filteredStreams = Math.floor(baseStreams * (0.95 + ((songSeed % 10) / 100)));
        const rawStreams = Math.floor(filteredStreams * 1.085);
        const filterRatePct = Math.round(((rawStreams - filteredStreams) / rawStreams) * 1000) / 10;
        const prevR = prevRankMap.get(c.item.artistName.toLowerCase());
        const streak = isWeekly
          ? Math.min(48, Math.max(1, c.eraWeekIndex + 1))
          : Math.min(200, Math.max(1, (c.eraWeekIndex * 7) + (dateSeed % 7) + 1));

        aiEntries.push({
          rank: 0,
          lastRank: (prevR && prevR <= chartLimit && !c.isNewReleaseThisWeek) ? prevR : null,
          title: c.item.artistName,
          artistName: `${formatChartStreams(Math.floor(filteredStreams * 1.8))} Monthly Listeners`,
          coverArt: getAIChartCoverArt(c.item.artistName, SPOTIFY_CHART_AI_COVER, c.item.artistName, false),
          isPlayer: false,
          peak: prevR ? Math.min(rank, prevR) : rank,
          streak,
          id: `ai-artist-${normalizeSlug(c.item.artistName)}`,
          streams: filteredStreams,
          unfilteredStreams: rawStreams,
          filterRatePct,
          type: 'artist',
        });
      });
    } else {
      const basePool = chartCategory === 'albums'
        ? (isKor ? [...getDeduplicatedKoreanAlbums(), ...getDeduplicatedRealAlbums()] : getDeduplicatedRealAlbums())
        : (isKor ? [...getDeduplicatedKoreanSongs(), ...getDeduplicatedRealSongs()] : getDeduplicatedRealSongs());

      const seenPoolKeys = new Set<string>();
      const uniquePool = basePool.filter(item => {
        const k = `${item.artistName.toLowerCase()}::${item.title.toLowerCase()}`;
        if (seenPoolKeys.has(k)) return false;
        seenPoolKeys.add(k);
        return true;
      });

      const prevRanked = rankCatalogForWeek(uniquePool, { chartKey, weekNumber: prevWeekNumber, limit: poolSize, isUk: isUkReg, isCanada: isCan, isGlobal: isGlb, isKorea: isKor, excludeArtistName: artist.name });
      prevRanked.forEach((c, idx) => {
        prevRankMap.set(`${c.item.artistName.toLowerCase()}::${c.item.title.toLowerCase()}`, idx + 1);
      });

      const rankedNow = rankCatalogForWeek(uniquePool, { chartKey, weekNumber, limit: poolSize, isUk: isUkReg, isCanada: isCan, isGlobal: isGlb, isKorea: isKor, excludeArtistName: artist.name });
      rankedNow.forEach((c, i) => {
        const rank = i + 1;
        const songSeed = (dateSeed + i * 23 + regionKey) % 1000;
        let baseStreams = 0;
        if (region === 'Global') {
          if (rank <= 2) baseStreams = 7900000 + (songSeed % 21) * 100000;
          else if (rank <= 4) baseStreams = 7100000 + (songSeed % 8) * 100000;
          else if (rank <= 9) baseStreams = 6100000 + (songSeed % 10) * 100000;
          else if (rank <= 14) baseStreams = 5100000 + (songSeed % 10) * 100000;
          else if (rank <= 19) baseStreams = 4600000 + (songSeed % 5) * 100000;
          else if (rank <= 29) baseStreams = 4100000 + (songSeed % 5) * 100000;
          else if (rank <= 49) baseStreams = 3600000 + (songSeed % 5) * 100000;
          else if (rank <= 84) baseStreams = 2600000 + (songSeed % 10) * 100000;
          else if (rank <= 99) baseStreams = 2100000 + (songSeed % 5) * 100000;
          else if (rank <= 149) baseStreams = 1600000 + (songSeed % 5) * 100000;
          else baseStreams = 1200000 + (songSeed % 4) * 100000;
        } else {
          const rankFactor = 1 - (i / Math.max(1, rankedNow.length));
          baseStreams = config.min + Math.pow(rankFactor, 7.0) * (config.max - config.min);
        }

        baseStreams *= timeFactor;
        const jitter = 0.95 + ((songSeed % 10) / 100);
        const filteredStreams = Math.floor(baseStreams * jitter);
        const rawStreams = Math.floor(filteredStreams * 1.085);
        const filterRatePct = Math.round(((rawStreams - filteredStreams) / rawStreams) * 1000) / 10;

        const itemKey = `${c.item.artistName.toLowerCase()}::${c.item.title.toLowerCase()}`;
        const prevR = prevRankMap.get(itemKey);
        const isNewEntry = c.isNewReleaseThisWeek || !prevR || prevR > chartLimit;
        const streak = isWeekly
          ? (isNewEntry ? 1 : Math.min(48, Math.max(1, c.eraWeekIndex + 1)))
          : (isNewEntry ? 1 : Math.min(200, Math.max(1, (c.eraWeekIndex * 7) + (dateSeed % 7) + 1)));

        aiEntries.push({
          rank: 0,
          lastRank: isNewEntry ? null : prevR!,
          title: c.item.title,
          artistName: c.item.artistName,
          coverArt: getAIChartCoverArt(c.item.artistName, SPOTIFY_CHART_AI_COVER, c.item.title, chartCategory === 'albums'),
          isPlayer: false,
          peak: isNewEntry ? rank : Math.min(rank, prevR!),
          streak,
          id: `ai-${normalizeSlug(c.item.artistName)}-${normalizeSlug(c.item.title)}`,
          streams: filteredStreams,
          unfilteredStreams: rawStreams,
          filterRatePct,
          type: chartCategory === 'albums' ? 'album' : 'song'
        });
      });
    }

    const allEntries = [...playerEntries, ...aiEntries];
    allEntries.sort((a, b) => b.streams - a.streams);

    return allEntries.slice(0, chartLimit).map((entry, index) => {
      const rank = index + 1;
      if (entry.isPlayer) {
        const lastRank = entry.streak <= 1 ? null : Math.max(1, rank + (((dateSeed + index) % 5) - 2));
        return { ...entry, rank, lastRank, peak: Math.min(entry.peak || rank, rank) };
      }
      return {
        ...entry,
        rank,
        peak: entry.lastRank === null ? rank : Math.min(entry.peak || rank, rank),
      };
    });
  }, [artist, activeChart, chartCategory, chartFrequency, chartLimit, currentTotalDays, lastFridayTotalDays, isWeekly]);

  const displayedEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return spotifyChartData.filter((entry) => {
      if (mineOnly && !entry.isPlayer) return false;
      if (q && !entry.title.toLowerCase().includes(q) && !entry.artistName.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [spotifyChartData, mineOnly, searchQuery]);

  const heroEntry = spotifyChartData[heroSpotlightIdx] || spotifyChartData[0] || null;
  const heroHeadline = heroEntry
    ? chartCategory === 'artists'
      ? `${heroEntry.title} is #${heroEntry.rank} on ${chartCategoryTitle} ${activeChart}`
      : `“${heroEntry.title}” by ${heroEntry.artistName} is #${heroEntry.rank} on ${chartCategoryTitle} ${activeChart}`
    : `${chartCategoryTitle} ${activeChart}`;

  const renderMovementBadge = (entry: ChartEntry) => {
    if (entry.lastRank === null) {
      return (
        <span className="inline-flex items-center justify-center rounded-full bg-[#e0f2fe] text-[#0369a1] px-2 h-[20px] text-[9.5px] font-extrabold uppercase tracking-wide leading-none">
          NEW
        </span>
      );
    }
    if (entry.lastRank === entry.rank) {
      return (
        <span className="inline-flex items-center justify-center rounded-full bg-[#f3f4f6] text-[#525252] px-2 h-[20px] text-[10.5px] font-bold leading-none">
          –
        </span>
      );
    }
    if (entry.lastRank > entry.rank) {
      return (
        <span className="inline-flex items-center justify-center gap-0.5 rounded-full bg-[#dcfce7] text-[#15803d] px-2 h-[20px] text-[10.5px] font-bold leading-none tabular-nums">
          <ArrowUp className="w-2.5 h-2.5 stroke-[2.5]" />
          <span>{entry.lastRank - entry.rank}</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center justify-center gap-0.5 rounded-full bg-[#fee2e2] text-[#dc2626] px-2 h-[20px] text-[10.5px] font-bold leading-none tabular-nums">
        <ArrowDown className="w-2.5 h-2.5 stroke-[2.5]" />
        <span>{entry.rank - entry.lastRank}</span>
      </span>
    );
  };

  return (
    <div className="h-full w-full bg-[#e4e4e7] text-[#111111] flex flex-col overflow-hidden font-sans select-none animate-in fade-in duration-300">
      {/* Mobile Viewport Frame */}
      <div className="flex-1 w-full max-w-[430px] mx-auto bg-white flex flex-col relative overflow-hidden shadow-2xl border-x border-zinc-200">
        {/* Real-Life Spotify Charts Mobile Top Bar */}
        <nav className="h-[54px] bg-black text-white px-3.5 flex items-center justify-between shrink-0 relative z-40">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onBack}
              title="Back to Dashboard"
              aria-label="Back to Dashboard"
              className="w-7 h-8 -ml-1 flex items-center justify-center text-white/80 hover:text-white transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5 stroke-[2.2]" />
            </button>

            <button
              type="button"
              onClick={() => {
                setMenuOpen((prev) => !prev);
                setFreqDropdownOpen(false);
                setChartPickerOpen(false);
                setHeroRegionDropdownOpen(false);
              }}
              className="flex items-center gap-2 cursor-pointer"
            >
              <span className="text-[#1ed760] flex items-center justify-center">
                <Icons.Spotify className="w-6 h-6" />
              </span>
              <span className="text-[17px] font-extrabold tracking-tight text-white leading-none">
                Charts
              </span>
            </button>
          </div>

          <div className="flex items-center gap-3">
            <div className="w-7 h-7 rounded-full overflow-hidden bg-zinc-800 border border-white/20 flex items-center justify-center text-[11px] font-bold text-white shrink-0">
              {artist.profilePic ? (
                <img src={artist.profilePic} alt={artist.name} className="w-full h-full object-cover" />
              ) : (
                artist.name[0]
              )}
            </div>
            <button
              type="button"
              onClick={() => {
                setMenuOpen((prev) => !prev);
                setFreqDropdownOpen(false);
                setChartPickerOpen(false);
                setHeroRegionDropdownOpen(false);
              }}
              title="Open Charts Menu"
              aria-label="Open Charts Menu"
              className="w-8 h-8 flex items-center justify-center text-white hover:opacity-75 transition-opacity cursor-pointer"
            >
              {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </nav>

        {/* Hamburger Slide-Down Menu */}
        {menuOpen && (
          <div
            className="absolute top-[54px] inset-x-0 bottom-0 bg-black/50 z-50 flex flex-col animate-in fade-in duration-150"
            onClick={() => setMenuOpen(false)}
          >
            <div
              className="bg-[#121212] text-white border-b border-white/10 shadow-2xl max-h-[82%] overflow-y-auto custom-scroll p-4 space-y-4"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onBack();
                }}
                className="w-full py-2.5 px-3 rounded-full bg-white/10 hover:bg-white/15 text-white font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back to Dashboard
              </button>

              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-zinc-400 mb-2">
                  Chart Category
                </p>
                <div className="grid grid-cols-3 gap-1.5">
                  {([
                    { key: 'songs', label: 'Top Songs' },
                    { key: 'albums', label: 'Top Albums' },
                    { key: 'artists', label: 'Top Artists' }
                  ] as const).map((cat) => (
                    <button
                      key={cat.key}
                      type="button"
                      onClick={() => {
                        setChartCategory(cat.key);
                        setMenuOpen(false);
                      }}
                      className={`py-2 px-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                        chartCategory === cat.key
                          ? 'bg-[#1ed760] text-black'
                          : 'bg-white/10 text-white hover:bg-white/15'
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-widest text-zinc-400 mb-2">
                    Frequency
                  </p>
                  <div className="flex gap-1.5">
                    {(['daily', 'weekly'] as const).map((freq) => (
                      <button
                        key={freq}
                        type="button"
                        onClick={() => {
                          setChartFrequency(freq);
                          setMenuOpen(false);
                        }}
                        className={`flex-1 py-2 rounded-lg text-xs font-bold capitalize transition-colors cursor-pointer ${
                          chartFrequency === freq
                            ? 'bg-[#1ed760] text-black'
                            : 'bg-white/10 text-white hover:bg-white/15'
                        }`}
                      >
                        {freq}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-widest text-zinc-400 mb-2">
                    Chart Size
                  </p>
                  <div className="flex gap-1.5">
                    {([50, 200] as const).map((limit) => (
                      <button
                        key={limit}
                        type="button"
                        onClick={() => {
                          setChartLimit(limit);
                          setMenuOpen(false);
                        }}
                        className={`flex-1 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                          chartLimit === limit
                            ? 'bg-[#1ed760] text-black'
                            : 'bg-white/10 text-white hover:bg-white/15'
                        }`}
                      >
                        Top {limit}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-zinc-400 mb-2">
                  Territory
                </p>
                <div className="grid grid-cols-2 gap-1.5">
                  {REGIONS.map((region) => (
                    <button
                      key={region}
                      type="button"
                      onClick={() => {
                        setActiveChart(region);
                        setMenuOpen(false);
                      }}
                      className={`px-3 py-2 rounded-lg text-left text-xs font-bold flex items-center justify-between transition-colors cursor-pointer ${
                        activeChart === region
                          ? 'bg-[#1ed760] text-black'
                          : 'bg-white/5 text-white hover:bg-white/10'
                      }`}
                    >
                      <span>{region}</span>
                      {activeChart === region && <Check className="w-3.5 h-3.5" />}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Main Scrollable Content (New Spotify Charts Look) */}
        <div
          className="flex-1 overflow-y-auto bg-white custom-scroll"
          onClick={() => {
            if (freqDropdownOpen) setFreqDropdownOpen(false);
            if (chartPickerOpen) setChartPickerOpen(false);
            if (heroRegionDropdownOpen) setHeroRegionDropdownOpen(false);
          }}
        >
          {/* Warm Bronze Hero Banner */}
          <section className="bg-[#966d42] text-white px-4 pt-3.5 pb-4 relative">
            {/* Outlined Region Selector Box */}
            <div className="relative inline-block w-[205px] max-w-[66%]" onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                onClick={() => {
                  setHeroRegionDropdownOpen((prev) => !prev);
                  setFreqDropdownOpen(false);
                  setChartPickerOpen(false);
                }}
                className="w-full h-[38px] px-3.5 rounded-[4px] border border-white/55 hover:border-white bg-black/5 hover:bg-black/15 flex items-center justify-between text-[13px] font-medium text-white transition-colors cursor-pointer"
              >
                <span className="truncate">{activeChart}</span>
                <ChevronDown className="w-4 h-4 text-white/90 shrink-0" />
              </button>

              {heroRegionDropdownOpen && (
                <div className="absolute left-0 top-full mt-1.5 w-56 bg-white text-[#111111] border border-zinc-200 rounded-xl shadow-2xl z-50 py-1.5 max-h-64 overflow-y-auto custom-scroll">
                  {REGIONS.map((region) => (
                    <button
                      key={region}
                      type="button"
                      onClick={() => {
                        setActiveChart(region);
                        setHeroRegionDropdownOpen(false);
                      }}
                      className="w-full px-3.5 py-2 text-left text-xs font-bold flex items-center justify-between hover:bg-zinc-100 text-[#111111] cursor-pointer"
                    >
                      <span>{region}</span>
                      {activeChart === region && <Check className="w-3.5 h-3.5 text-[#1db954]" />}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* < ALL GLOBAL CHARTS */}
            <div className="mt-4">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setMenuOpen(true);
                }}
                className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-[0.07em] uppercase text-white/95 hover:text-white transition-opacity cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5 stroke-[2.5]" />
                <span>ALL {activeChart.toUpperCase()} CHARTS</span>
              </button>
            </div>

            {/* Spotlight Headline Left + Cover Art Right */}
            <div className="mt-4 flex items-center justify-between gap-3.5">
              <div className="flex-1 min-w-0">
                <h2
                  className={`${
                    heroHeadline.length > 68
                      ? 'text-[14.5px]'
                      : heroHeadline.length > 48
                      ? 'text-[16px]'
                      : 'text-[18.5px]'
                  } font-extrabold leading-[1.2] tracking-[-0.02em] text-white break-words`}
                >
                  {heroHeadline}
                </h2>
              </div>

              <div className="w-[104px] h-[104px] rounded-[4px] overflow-hidden shadow-[0_8px_24px_rgba(0,0,0,0.35)] bg-black/25 shrink-0">
                {heroEntry?.coverArt ? (
                  <img
                    src={heroEntry.coverArt}
                    alt={heroEntry.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover block"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-white/40">
                    <Icons.Music className="w-7 h-7" />
                  </div>
                )}
              </div>
            </div>

            {/* Date Metadata + Carousel Indicator Dots */}
            <p className="mt-4 text-[11.5px] font-medium text-white/90">
              {chartCategoryTitle} {activeChart} · {heroFullDateLabel}
            </p>
            <div className="mt-2.5 flex items-center gap-2">
              {[0, 1, 2, 3].map((dotIdx) => (
                <button
                  key={dotIdx}
                  type="button"
                  aria-label={`Spotlight #${dotIdx + 1}`}
                  onClick={() => setHeroSpotlightIdx(dotIdx)}
                  className={`w-[6px] h-[6px] rounded-full transition-colors cursor-pointer ${
                    heroSpotlightIdx === dotIdx ? 'bg-white' : 'bg-white/40 hover:bg-white/70'
                  }`}
                />
              ))}
            </div>
          </section>

          {/* Chart Section Header & Controls */}
          <header className="bg-white px-4 pt-5 pb-3 relative z-30">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setChartPickerOpen((prev) => !prev);
                setFreqDropdownOpen(false);
                setHeroRegionDropdownOpen(false);
              }}
              className="text-[22px] font-extrabold tracking-[-0.03em] text-[#111111] leading-tight text-left hover:opacity-75 transition-opacity cursor-pointer break-words"
            >
              {chartTitle}
            </button>

            <p className="text-[12.5px] font-normal text-[#5e5e5e] leading-snug mt-1">
              {chartSubtitle}
            </p>

            {/* Filter Pills Row: [Weekly v] [Feb 11 - 17 v] ... [Mine] [Search] */}
            <div className="flex items-center justify-between gap-2 mt-4 relative">
              <div className="flex items-center gap-2 min-w-0">
                {/* Pill 1: Daily / Weekly */}
                <div className="relative" onClick={(e) => e.stopPropagation()}>
                  <button
                    type="button"
                    onClick={() => {
                      setFreqDropdownOpen((prev) => !prev);
                      setChartPickerOpen(false);
                      setHeroRegionDropdownOpen(false);
                    }}
                    className="h-[34px] px-3.5 rounded-full border border-[#d4d4d4] bg-white hover:border-[#999999] flex items-center gap-1.5 text-[12px] font-bold text-[#111111] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>{isWeekly ? 'Weekly' : 'Daily'}</span>
                    <ChevronDown className="w-3.5 h-3.5 text-[#111111] stroke-[2]" />
                  </button>

                  {freqDropdownOpen && (
                    <div className="absolute left-0 top-full mt-1.5 w-44 bg-white border border-zinc-200 rounded-2xl shadow-xl z-50 py-1.5 overflow-hidden">
                      <p className="px-3.5 py-1 text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                        Frequency
                      </p>
                      {(['daily', 'weekly'] as const).map((freq) => (
                        <button
                          key={freq}
                          type="button"
                          onClick={() => {
                            setChartFrequency(freq);
                            setFreqDropdownOpen(false);
                          }}
                          className="w-full px-3.5 py-2 text-left text-xs font-bold flex items-center justify-between hover:bg-zinc-50 text-[#111111] cursor-pointer"
                        >
                          <span className="capitalize">{freq}</span>
                          {chartFrequency === freq && <Check className="w-3.5 h-3.5 text-[#1db954]" />}
                        </button>
                      ))}
                      <div className="my-1 border-t border-zinc-100" />
                      <p className="px-3.5 py-1 text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                        Chart Size
                      </p>
                      {([50, 200] as const).map((limit) => (
                        <button
                          key={limit}
                          type="button"
                          onClick={() => {
                            setChartLimit(limit);
                            setFreqDropdownOpen(false);
                          }}
                          className="w-full px-3.5 py-2 text-left text-xs font-bold flex items-center justify-between hover:bg-zinc-50 text-[#111111] cursor-pointer"
                        >
                          <span>Top {limit}</span>
                          {chartLimit === limit && <Check className="w-3.5 h-3.5 text-[#1db954]" />}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Pill 2: Date / Chart Category & Territory Picker */}
                <div className="relative" onClick={(e) => e.stopPropagation()}>
                  <button
                    type="button"
                    onClick={() => {
                      setChartPickerOpen((prev) => !prev);
                      setFreqDropdownOpen(false);
                      setHeroRegionDropdownOpen(false);
                    }}
                    className="h-[34px] px-3.5 rounded-full border border-[#d4d4d4] bg-white hover:border-[#999999] flex items-center gap-1.5 text-[12px] font-bold text-[#111111] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>{datePillLabel}</span>
                    <ChevronDown className="w-3.5 h-3.5 text-[#111111] stroke-[2]" />
                  </button>

                  {chartPickerOpen && (
                    <div className="absolute left-0 top-full mt-1.5 w-60 bg-white border border-zinc-200 rounded-2xl shadow-2xl z-50 py-2 max-h-80 overflow-y-auto custom-scroll">
                      <p className="px-3.5 py-1 text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                        Chart Type
                      </p>
                      <div className="px-2 pb-2 flex gap-1">
                        {([
                          { key: 'songs', label: 'Songs' },
                          { key: 'albums', label: 'Albums' },
                          { key: 'artists', label: 'Artists' }
                        ] as const).map((cat) => (
                          <button
                            key={cat.key}
                            type="button"
                            onClick={() => setChartCategory(cat.key)}
                            className={`flex-1 py-1.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                              chartCategory === cat.key
                                ? 'bg-[#111111] text-white'
                                : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'
                            }`}
                          >
                            {cat.label}
                          </button>
                        ))}
                      </div>
                      <div className="border-t border-zinc-100 my-1" />
                      <p className="px-3.5 py-1 text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                        Territory
                      </p>
                      {REGIONS.map((region) => (
                        <button
                          key={region}
                          type="button"
                          onClick={() => {
                            setActiveChart(region);
                            setChartPickerOpen(false);
                          }}
                          className="w-full px-3.5 py-2 text-left text-xs font-bold flex items-center justify-between hover:bg-zinc-50 text-[#111111] cursor-pointer"
                        >
                          <span>{region}</span>
                          {activeChart === region && <Check className="w-3.5 h-3.5 text-[#1db954]" />}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Right Group: Mine + Search */}
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setMineOnly((prev) => !prev)}
                  className={`h-[34px] px-3.5 rounded-full border text-[12px] font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    mineOnly
                      ? 'border-[#111111] bg-[#111111] text-white'
                      : 'border-[#d4d4d4] bg-white text-[#111111] hover:border-[#999999]'
                  }`}
                >
                  Mine
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSearchOpen((prev) => {
                      if (prev) setSearchQuery('');
                      return !prev;
                    });
                  }}
                  aria-label="Search chart"
                  className={`w-[34px] h-[34px] rounded-full border flex items-center justify-center transition-colors shrink-0 cursor-pointer ${
                    searchOpen
                      ? 'border-[#111111] bg-[#111111] text-white'
                      : 'border-[#d4d4d4] bg-white text-[#111111] hover:border-[#999999]'
                  }`}
                >
                  <Search className="w-4 h-4 stroke-[2]" />
                </button>
              </div>
            </div>

            {/* Inline Chart Search Bar */}
            {searchOpen && (
              <div className="mt-3 flex items-center gap-2 px-3 h-9 rounded-full border border-[#d4d4d4] bg-[#fafafa]">
                <Search className="w-3.5 h-3.5 text-[#757575] shrink-0" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={`Search ${chartCategory === 'songs' ? 'tracks' : chartCategory}...`}
                  autoFocus
                  className="flex-1 bg-transparent text-xs font-medium text-[#111111] placeholder:text-[#8f8f8f] outline-none min-w-0"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="text-zinc-500 hover:text-black cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            )}
          </header>

          {/* Optional Metric Info Strip */}
          {metricTooltip && (
            <div className="mx-4 mb-2 px-3 py-1.5 rounded-lg bg-zinc-100 border border-zinc-200 flex items-center justify-between text-[10.5px] text-zinc-700">
              <span>{metricTooltip}</span>
              <button
                type="button"
                onClick={() => setMetricTooltip(null)}
                className="ml-2 font-bold text-zinc-500 hover:text-black cursor-pointer"
              >
                ✕
              </button>
            </div>
          )}

          {/* Column Header Bar: # | TRACK | STREAMS */}
          <div className="px-4 py-2.5 bg-white border-b border-[#ebebeb] flex items-center text-[10.5px] font-semibold tracking-[0.06em] uppercase text-[#757575] select-none">
            <div className="w-[66px] shrink-0">#</div>
            <div className="flex-1 min-w-0">
              {chartCategory === 'songs' ? 'TRACK' : chartCategory === 'albums' ? 'ALBUM' : 'ARTIST'}
            </div>
            <button
              type="button"
              onClick={() => setMetricTooltip('Streams: Official Spotify filtered streams (10-stream cap).')}
              className="shrink-0 flex items-center justify-end gap-1 hover:text-black cursor-pointer"
            >
              <QuestionCircle />
              <span>STREAMS</span>
            </button>
          </div>

          {/* Chart Entries List */}
          <div className="bg-white divide-y divide-[#efefef]">
            {displayedEntries.length === 0 ? (
              <div className="px-4 py-12 text-center space-y-2.5">
                <p className="text-sm font-bold text-[#111111]">
                  {mineOnly ? 'None of your releases are currently on this chart.' : 'No matching entries found.'}
                </p>
                <p className="text-xs text-[#666666]">
                  {mineOnly ? 'Try switching region, frequency, or viewing all charting tracks.' : 'Try a different search term.'}
                </p>
                {mineOnly && (
                  <button
                    type="button"
                    onClick={() => setMineOnly(false)}
                    className="mt-1 px-4 py-1.5 rounded-full border border-[#d4d4d4] text-xs font-bold text-[#111111] hover:bg-zinc-50 cursor-pointer"
                  >
                    Show all entries
                  </button>
                )}
              </div>
            ) : (
              displayedEntries.map((entry) => {
                const isExpanded = expandedTrackId === entry.id;
                const titleSizeClass =
                  entry.title.length > 32
                    ? 'text-[12px]'
                    : entry.title.length > 22
                    ? 'text-[13px]'
                    : 'text-[14px]';

                return (
                  <div key={entry.id} className="flex flex-col bg-white">
                    <div
                      onClick={() => setExpandedTrackId(isExpanded ? null : entry.id)}
                      className="px-4 py-3 flex items-center gap-2.5 cursor-pointer transition-colors hover:bg-zinc-50/80"
                    >
                      {/* Rank & Movement Pill */}
                      <div className="w-[64px] shrink-0 flex items-center gap-1.5">
                        <span className="w-[20px] text-center text-[13.5px] font-bold text-[#111111] tabular-nums shrink-0">
                          {entry.rank}
                        </span>
                        <div className="flex-1 flex items-center justify-start">
                          {renderMovementBadge(entry)}
                        </div>
                      </div>

                      {/* Cover Art + Title & Artist */}
                      <div className="flex-1 min-w-0 flex items-center gap-2.5">
                        <div className="w-[50px] h-[50px] rounded-[4px] bg-zinc-100 shrink-0 overflow-hidden">
                          {entry.coverArt ? (
                            <img
                              src={entry.coverArt}
                              alt={entry.title}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover block"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-zinc-400">
                              <Icons.Music className="w-5 h-5" />
                            </div>
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <p className={`${titleSizeClass} font-bold text-[#111111] leading-[1.22] break-words line-clamp-2`}>
                            {entry.title}
                          </p>
                          <p className="text-[12px] font-normal text-[#666666] leading-[1.25] truncate mt-0.5">
                            {entry.artistName}
                          </p>
                        </div>
                      </div>

                      {/* Streams */}
                      <div className="shrink-0 text-right text-[12px] font-semibold text-[#111111] tabular-nums whitespace-nowrap pl-1">
                        {formatChartStreams(entry.streams)}
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="px-4 py-2.5 bg-[#f8f8f8] border-t border-[#efefef] grid grid-cols-3 gap-2 text-[11px] text-zinc-600">
                        <div>
                          <span className="font-semibold text-zinc-800">Peak: </span>
                          <span className="tabular-nums">#{entry.peak}</span>
                        </div>
                        <div>
                          <span className="font-semibold text-zinc-800">Prev: </span>
                          <span className="tabular-nums">{entry.lastRank ?? '—'}</span>
                        </div>
                        <div className="text-right">
                          <span className="font-semibold text-zinc-800">Streak: </span>
                          <span className="tabular-nums">{entry.streak}{isWeekly ? 'w' : 'd'}</span>
                        </div>
                        <div className="col-span-2">
                          <span className="font-semibold text-zinc-800">Unfiltered: </span>
                          <span className="tabular-nums">{formatChartStreams(entry.unfilteredStreams || entry.streams)}</span>
                        </div>
                        <div className="text-right">
                          <span className="font-semibold text-zinc-800">Filtered: </span>
                          <span className="tabular-nums">{entry.filterRatePct ?? 8.0}%</span>
                        </div>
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

export default ChartsApp;
