import React, { useState, useMemo } from 'react';
import {
  ArtistProfile,
  ActiveAirplay,
  Song,
  RadioRotation,
  Genre,
  ReleaseType,
  Tweet,
  CorporateRadioDeal
} from '../types';
import {
  RADIO_STATIONS,
  REAL_ARTISTS,
  POP_BASE_AVATAR,
  CHART_DATA_AVATAR,
  US_RADIO_UPDATER_AVATAR,
  MEDIABASE_POP_AVATAR,
  getSongCoverArt,
  RADIO_CHART_AI_COVER,
  getAIChartCoverArt,
  MONTHS
} from '../constants';
import { isSameArtistName } from '../src/utils/aiChartEngine';
import {
  ArrowLeft,
  Radio as RadioIcon,
  BarChart3,
  Send,
  Mic,
  Search,
  TrendingUp,
  TrendingDown,
  Check,
  X,
  ChevronRight,
  ChevronDown,
  Users,
  Star,
  Flame,
  Sunrise,
  Sun,
  Sunset,
  Moon,
  AlertTriangle,
  CheckCircle2,
  Music,
  Globe,
  Layers,
  Award,
  SlidersHorizontal
} from 'lucide-react';

interface RadioAppProps {
  artist: ArtistProfile;
  onUpdateArtist: (updated: ArtistProfile) => void;
  onBack: () => void;
}

interface RadioPromoter {
  id: string;
  name: string;
  initials: string;
  role: string;
  firm: string;
  monthlyFee: number;
  pitchBonus: number;
  maxTier: 'Regional' | 'National' | 'Global';
  networks: string[];
  description: string;
}

const PROMOTERS: RadioPromoter[] = [
  {
    id: 'p1',
    name: 'Sarah Jenkins',
    initials: 'SJ',
    role: 'Indie & Regional Plugger',
    firm: 'Apex Radio Promotions',
    monthlyFee: 3500,
    pitchBonus: 0.25,
    maxTier: 'Regional',
    networks: ['Independent Dials', 'Regional Pop', 'College Radio'],
    description: 'Works directly with regional Music Directors and college stations to build early grassroots spins.'
  },
  {
    id: 'p2',
    name: 'Marcus Vance',
    initials: 'MV',
    role: 'Major Network Director',
    firm: 'Vance Airplay Group',
    monthlyFee: 12000,
    pitchBonus: 0.45,
    maxTier: 'National',
    networks: ['iHeartMedia', 'Audacy', 'Capital FM UK'],
    description: 'Direct line to Program Directors across top 50 markets for steady Medium & Heavy adds.'
  },
  {
    id: 'p3',
    name: 'Sir Thomas Wright',
    initials: 'TW',
    role: 'Global Syndicate Chairman',
    firm: 'Global Airplay Enterprises',
    monthlyFee: 35000,
    pitchBonus: 0.70,
    maxTier: 'Global',
    networks: ['BBC Radio 1', 'SiriusXM Hits 1', 'Apple Beats 1', 'iHeart Global'],
    description: 'Senior executive connecting artists directly to flagship national and international stations.'
  }
];

interface RadioChartEntry {
  title: string;
  artistName: string;
  coverArt: string;
  spins: number;
  spinGain: number;
  stationsCount: number;
  audienceImpressions: number;
  peakRank: number;
  weeksOnChart: number;
  lastWeekRank?: number;
  isUser: boolean;
  songId?: string;
  genre?: string;
  rank: number;
}

interface CountdownShow {
  id: string;
  title: string;
  host: string;
  format: string;
  genreFocus: Genre[];
  affiliatesCount: number;
  reach: number;
  entryFee: number;
  description: string;
}

const SYNDICATED_COUNTDOWNS: CountdownShow[] = [
  {
    id: 'at40',
    title: 'American Top 40',
    host: 'Ryan Seacrest',
    format: 'CHR / Pop & Hot AC',
    genreFocus: [Genre.POP, Genre.RB, Genre.ELECTRONIC, Genre.ROCK, Genre.COUNTRY, Genre.RAP],
    affiliatesCount: 480,
    reach: 28500000,
    entryFee: 25000,
    description: 'Weekend national countdown aired across nearly 500 affiliate stations.'
  },
  {
    id: 'iheart20',
    title: 'iHeart Top 20 Countdown',
    host: 'Mario Lopez',
    format: 'CHR / Pop & Rhythmic',
    genreFocus: [Genre.POP, Genre.RAP, Genre.RB, Genre.ELECTRONIC, Genre.LATIN],
    affiliatesCount: 340,
    reach: 22000000,
    entryFee: 18000,
    description: 'Weekly trending countdown across flagship iHeartMedia metro stations.'
  },
  {
    id: 'bbc_chart',
    title: 'BBC Official Chart Show',
    host: 'Jack Saunders',
    format: 'UK & Global Top 40',
    genreFocus: [Genre.POP, Genre.ALTERNATIVE, Genre.ELECTRONIC, Genre.ROCK, Genre.RAP, Genre.RB, Genre.INDIE],
    affiliatesCount: 120,
    reach: 18500000,
    entryFee: 20000,
    description: 'Official UK singles countdown broadcast on BBC Radio 1 and global partners.'
  }
];

interface InterviewQuestion {
  id: string;
  text: string;
  options: {
    text: string;
    type: 'PR' | 'Confident' | 'Bold';
    impactText: string;
    effects: (artist: ArtistProfile, selectedSongId: string, stationId: string) => {
      updates: Partial<ArtistProfile>;
      log: string;
    };
  }[];
}

interface TuesdayAddEntry {
  id: string;
  stationName: string;
  format: string;
  decision: 'ADDED_POWER' | 'ADDED_HEAVY' | 'ADDED_MEDIUM' | 'ADDED_LIGHT' | 'PASSED';
  pdNote: string;
}

type RadioChartType =
  | 'Mediabase Pop (CHR) Airplay Top 40'
  | 'Billboard Radio Songs (Overall Top 50)'
  | 'US Top 40 Airplay Chart'
  | 'Billboard Global Radio 100'
  | 'Rhythmic Airplay Top 30'
  | 'Urban / Hip-Hop Airplay Top 30'
  | 'Alternative Songs Airplay Top 25'
  | 'Hot AC & AC (Adult Contemporary) Top 30';

const CORPORATE_DEALS: {
  dealType: 'On The Verge' | 'Pick of the Week' | 'Impact Week Blast';
  title: string;
  provider: 'iHeartMedia' | 'Audacy' | 'BDS / Mediabase';
  cost: number;
  durationDays: number;
  spinsBoostMultiplier: number;
  stationsCount: number;
  description: string;
}[] = [
  {
    dealType: 'On The Verge',
    title: 'iHeartMedia "On The Verge"',
    provider: 'iHeartMedia',
    cost: 75000,
    durationDays: 14,
    spinsBoostMultiplier: 2.5,
    stationsCount: 850,
    description: 'Hourly spins across 850+ iHeart stations with Power Rotation and drive-time placement.'
  },
  {
    dealType: 'Pick of the Week',
    title: 'Audacy "Pick of the Week"',
    provider: 'Audacy',
    cost: 40000,
    durationDays: 10,
    spinsBoostMultiplier: 1.8,
    stationsCount: 240,
    description: 'Featured rotation across top 50 Audacy markets during morning and afternoon commutes.'
  },
  {
    dealType: 'Impact Week Blast',
    title: 'BDS Spindicator Blitz',
    provider: 'BDS / Mediabase',
    cost: 25000,
    durationDays: 7,
    spinsBoostMultiplier: 1.5,
    stationsCount: 160,
    description: 'One-week spin boost protecting station adds and building Mediabase bullet velocity.'
  }
];

const formatNumber = (num: number) => {
  if (num >= 1000000000) return (num / 1000000000).toFixed(1).replace(/\.0$/, '') + 'B';
  if (num >= 1000000) return (num / 1000000).toFixed(1).replace(/\.0$/, '') + 'M';
  if (num >= 1000) return (num / 1000).toFixed(1).replace(/\.0$/, '') + 'K';
  return num.toLocaleString();
};

const getOrdinal = (n: number) => {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
};

const RadioApp: React.FC<RadioAppProps> = ({ artist, onUpdateArtist, onBack }) => {
  // Primary 4 Mobile Navigation Tabs
  const [activeTab, setActiveTab] = useState<'send' | 'onair' | 'charts' | 'promo'>('send');

  // Released Singles for Radio Servicing
  const releasedSingles = useMemo(() => {
    return (artist.songs || [])
      .filter(s => s.status === 'Released' && (s.releaseType === ReleaseType.SINGLE || s.wasSingle === true || (artist.songs || []).length === 1))
      .sort((a, b) => (b.streams || 0) - (a.streams || 0));
  }, [artist.songs]);

  const allReleasedSongs = useMemo(() => {
    return (artist.songs || [])
      .filter(s => s.status === 'Released')
      .sort((a, b) => (b.streams || 0) - (a.streams || 0));
  }, [artist.songs]);

  // --- SEND TO RADIO STATE ---
  const [selectedSongId, setSelectedSongId] = useState<string>(() => releasedSingles[0]?.id || '');
  const [selectedFormat, setSelectedFormat] = useState<'Auto' | 'CHR/Pop' | 'Urban' | 'Country' | 'Alternative' | 'Rhythmic' | 'AC'>('Auto');
  const [impactTier, setImpactTier] = useState<'Standard' | 'Regional' | 'National' | 'Global'>('Standard');
  const [enableCrossoverBridge, setEnableCrossoverBridge] = useState<boolean>(false);
  const [hiredPromoterId, setHiredPromoterId] = useState<string | null>('p1');
  const [showPromoterSheet, setShowPromoterSheet] = useState<boolean>(false);
  const [promoterNotice, setPromoterNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [showStationPicker, setShowStationPicker] = useState<boolean>(false);
  const [stationSearch, setStationSearch] = useState<string>('');
  const [isSendingAddDay, setIsSendingAddDay] = useState<boolean>(false);
  const [pitchingStationId, setPitchingStationId] = useState<string | null>(null);
  const [sendFeedback, setSendFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [addDayLogs, setAddDayLogs] = useState<TuesdayAddEntry[]>([]);

  // --- ON AIR STATE ---
  const [selectedOnAirSongId, setSelectedOnAirSongId] = useState<string>('');

  // --- CHARTS STATE ---
  const [selectedRadioChart, setSelectedRadioChart] = useState<RadioChartType>('Mediabase Pop (CHR) Airplay Top 40');
  const [chartSearchQuery, setChartSearchQuery] = useState<string>('');
  const [filterUserOnly, setFilterUserOnly] = useState<boolean>(false);
  const [selectedChartEntry, setSelectedChartEntry] = useState<RadioChartEntry | null>(null);

  // --- PROMO TAB STATE ---
  const [promoSubTab, setPromoSubTab] = useState<'premiere' | 'deals' | 'tour'>('premiere');
  const [selectedPremiereSongId, setSelectedPremiereSongId] = useState<string>('');
  const [selectedPremiereStationId, setSelectedPremiereStationId] = useState<string>('');
  const [premiereResult, setPremiereResult] = useState<{ ok: boolean; text: string } | null>(null);

  const [selectedDealsSongId, setSelectedDealsSongId] = useState<string>(() => releasedSingles[0]?.id || '');
  const [dealsResult, setDealsResult] = useState<{ ok: boolean; text: string } | null>(null);

  const [selectedTourStationId, setSelectedTourStationId] = useState<string>('');
  const [tourSongId, setTourSongId] = useState<string>(() => releasedSingles[0]?.id || '');
  const [interviewStep, setInterviewStep] = useState<number>(-1);
  const [interviewLogs, setInterviewLogs] = useState<string[]>([]);
  const [currentQuestionsPool, setCurrentQuestionsPool] = useState<InterviewQuestion[]>([]);

  // Ensure selectedSongId stays valid
  const activeSendSong = useMemo(() => {
    return releasedSingles.find(s => s.id === selectedSongId) || releasedSingles[0] || null;
  }, [releasedSingles, selectedSongId]);

  const impactOptions: Record<'Standard' | 'Regional' | 'National' | 'Global', { label: string; cost: number; desc: string; chanceBonus: number }> = {
    Standard: { label: 'Standard Servicing', cost: 0, desc: 'Digital send to matching Program Directors', chanceBonus: 0 },
    Regional: { label: 'Regional Push', cost: 15000, desc: '+25% PD add odds across metro dials', chanceBonus: 0.25 },
    National: { label: 'National Impact Day', cost: 60000, desc: '+50% odds & starts in Medium rotation', chanceBonus: 0.50 },
    Global: { label: 'Global Blitz', cost: 180000, desc: '+80% odds & starts in Heavy rotation', chanceBonus: 0.80 }
  };

  const currentDaysElapsed = useMemo(() => {
    return (artist.currentYear || 0) * 365 + (artist.currentMonth || 0) * 30 + (artist.currentDay || 1);
  }, [artist.currentYear, artist.currentMonth, artist.currentDay]);

  const stationRelationships = useMemo(() => {
    return artist.radioStationRelationships || {};
  }, [artist.radioStationRelationships]);

  const lastTourDay = artist.lastRadioTourDay || 0;
  const tourCooldownDaysLeft = Math.max(0, 7 - (currentDaysElapsed - lastTourDay));

  const activeExclusivesMap = useMemo(() => {
    const map: Record<string, string> = {};
    (artist.activeAirplay || []).forEach(air => {
      if (air.isExclusivePremiere && (air.exclusivePremiereDaysLeft || 0) > 0) {
        map[air.songId] = air.stationId;
      }
    });
    return map;
  }, [artist.activeAirplay]);

  const activePromoter = useMemo(() => {
    return PROMOTERS.find(p => p.id === hiredPromoterId) || null;
  }, [hiredPromoterId]);

  // Matching stations for the selected song & format in Send tab
  const matchingStations = useMemo(() => {
    const song = activeSendSong;
    return RADIO_STATIONS.filter(st => {
      if (selectedFormat !== 'Auto') {
        if (selectedFormat === 'AC') {
          if (st.format !== 'AC' && st.format !== 'CHR/Pop') return false;
        } else if (st.format !== selectedFormat) {
          return false;
        }
      }
      if (stationSearch.trim()) {
        const q = stationSearch.toLowerCase();
        if (!st.name.toLowerCase().includes(q) && !st.country.toLowerCase().includes(q) && !(st.format || '').toLowerCase().includes(q)) {
          return false;
        }
      }
      if (!song) return true;
      const genreMatches = st.genreFocus.includes(song.genre);
      const crossoverAllows = enableCrossoverBridge && st.format === 'CHR/Pop';
      return genreMatches || crossoverAllows;
    });
  }, [activeSendSong, selectedFormat, enableCrossoverBridge, stationSearch]);

  const totalWeeklySpins = useMemo(() => {
    return (artist.songs || []).reduce((acc, s) => acc + (s.radioSpins || 0), 0);
  }, [artist.songs]);

  const totalAudienceReach = useMemo(() => {
    return (artist.activeAirplay || []).reduce((acc, a) => {
      const st = RADIO_STATIONS.find(s => s.id === a.stationId);
      return acc + (st?.audienceReach || 0);
    }, 0);
  }, [artist.activeAirplay]);

  const handleHirePromoter = (p: RadioPromoter) => {
    if (hiredPromoterId === p.id) {
      setShowPromoterSheet(false);
      return;
    }
    if (artist.stats.money < p.monthlyFee) {
      setPromoterNotice({
        ok: false,
        text: `You need $${p.monthlyFee.toLocaleString()} to retain ${p.name}.`
      });
      return;
    }
    onUpdateArtist({
      ...artist,
      stats: { ...artist.stats, money: artist.stats.money - p.monthlyFee }
    });
    setHiredPromoterId(p.id);
    setPromoterNotice(null);
    setShowPromoterSheet(false);
    setSendFeedback({
      ok: true,
      text: `Retained ${p.name} (+${Math.round(p.pitchBonus * 100)}% Program Director add odds).`
    });
  };

  // Real-life Tuesday Add Day Servicing (pitches up to 8 matching un-serviced stations at once)
  const handleSendTuesdayAdds = () => {
    const song = activeSendSong;
    if (!song) return;

    if (activeExclusivesMap[song.id]) {
      const exStation = RADIO_STATIONS.find(s => s.id === activeExclusivesMap[song.id]);
      setSendFeedback({
        ok: false,
        text: `"${song.title}" is currently in an exclusive premiere window with ${exStation?.name || 'another station'}.`
      });
      return;
    }

    const crossoverCost = song.genre !== Genre.POP && enableCrossoverBridge ? 15000 : 0;
    const totalCost = impactOptions[impactTier].cost + crossoverCost;

    if (artist.stats.money < totalCost) {
      setSendFeedback({
        ok: false,
        text: `Insufficient funds. Need $${totalCost.toLocaleString()} for this servicing push.`
      });
      return;
    }

    const candidates = matchingStations.filter(
      st => !(artist.activeAirplay || []).some(a => a.stationId === st.id && a.songId === song.id)
    );

    if (candidates.length === 0) {
      setSendFeedback({
        ok: false,
        text: `No new ${selectedFormat === 'Auto' ? song.genre : selectedFormat} stations are left to service for "${song.title}".`
      });
      return;
    }

    // Prioritize realistic progression: stations whose stream requirement is closest to/below artist's streams first
    const sortedCandidates = [...candidates].sort((a, b) => {
      const aMeets = (song.monthlyListeners || artist.stats.monthlyListeners || 0) >= a.minStreamsRequired ? 0 : 1;
      const bMeets = (song.monthlyListeners || artist.stats.monthlyListeners || 0) >= b.minStreamsRequired ? 0 : 1;
      if (aMeets !== bMeets) return aMeets - bMeets;
      return b.audienceReach - a.audienceReach;
    });

    const targetBatch = sortedCandidates.slice(0, 8);
    setIsSendingAddDay(true);
    setSendFeedback(null);

    setTimeout(() => {
      const newAirplayBatch: ActiveAirplay[] = [];
      const newLogEntries: TuesdayAddEntry[] = [];
      const updatedRelationships = { ...stationRelationships };

      targetBatch.forEach(st => {
        const isPopStation = st.format === 'CHR/Pop';
        const isNonPop = song.genre !== Genre.POP;
        const crossoverValidated =
          !isPopStation ||
          !isNonPop ||
          (song.radioSpins || 0) >= 1000 ||
          (song.streams || 0) >= 5000000 ||
          enableCrossoverBridge;

        if (!crossoverValidated) {
          newLogEntries.push({
            id: `add-${Date.now()}-${st.id}`,
            stationName: st.name,
            format: st.format || 'CHR/Pop',
            decision: 'PASSED',
            pdNote: `Pop PDs want 5M+ streams, 1K core spins, or Pop Crossover Bridge before adding ${song.genre}.`
          });
          return;
        }

        let chance = 0.25;
        const rel = updatedRelationships[st.id] || 50;
        chance += (rel - 50) * 0.005;
        if (st.genreFocus.includes(song.genre)) chance += 0.25;
        if ((song.monthlyListeners || artist.stats.monthlyListeners || 0) >= st.minStreamsRequired) {
          chance += 0.28;
        }
        if (activePromoter) chance += activePromoter.pitchBonus;
        chance += impactOptions[impactTier].chanceBonus;
        if (enableCrossoverBridge && isPopStation && isNonPop) chance += 0.15;

        if (Math.random() < Math.min(0.95, chance)) {
          const roll = Math.random();
          let rotation: RadioRotation = impactTier === 'Global' ? 'Heavy' : impactTier === 'National' ? 'Medium' : 'Light';
          if (roll > 0.78) rotation = 'Power';
          else if (roll > 0.45 && rotation === 'Light') rotation = 'Medium';

          const decision: TuesdayAddEntry['decision'] =
            rotation === 'Power' ? 'ADDED_POWER' : rotation === 'Heavy' ? 'ADDED_HEAVY' : rotation === 'Medium' ? 'ADDED_MEDIUM' : 'ADDED_LIGHT';

          newAirplayBatch.push({
            stationId: st.id,
            songId: song.id,
            totalSpins: 0,
            rotation,
            consecutiveDays: 0,
            performanceScore: 100,
            positiveScore: Math.max(35, Math.min(98, Math.floor((song.quality || 55) + Math.random() * 18))),
            negativeScore: Math.floor(Math.random() * 8 + 4),
            burnoutScore: 0,
            impactCampaignActive: impactTier !== 'Standard',
            impactCampaignDaysLeft: impactTier !== 'Standard' ? 7 : 0,
            hasBullet: true,
            spinChangeWeekly: 40,
            dayparts: { morningDrive: 0, midday: 0, afternoonDrive: 0, overnight: 0 }
          });

          updatedRelationships[st.id] = Math.min(100, rel + 3);
          newLogEntries.push({
            id: `add-${Date.now()}-${st.id}`,
            stationName: st.name,
            format: st.format || 'Radio',
            decision,
            pdNote: `Added "${song.title}" into ${rotation} Rotation.`
          });
        } else {
          newLogEntries.push({
            id: `add-${Date.now()}-${st.id}`,
            stationName: st.name,
            format: st.format || 'Radio',
            decision: 'PASSED',
            pdNote: `Passed this week — waiting for stronger streaming traction.`
          });
        }
      });

      const addedCount = newAirplayBatch.length;
      const newTweets: Tweet[] = [];

      if (addedCount > 0) {
        const songCover = song.coverArt || getSongCoverArt(song);
        const likesCount = Math.floor((song.monthlyListeners || 50000) / 50 + 2800);

        const cdTweet: Tweet = {
          id: `cd-tuesday-adds-${song.id}-${Date.now()}`,
          authorHandle: 'chartdata',
          authorName: 'chart data',
          authorAvatar: CHART_DATA_AVATAR,
          content: `"${song.title}" by ${artist.name} picked up ${addedCount} new radio station adds this week.`,
          timestamp: 'Just now',
          likes: likesCount,
          retweets: Math.floor(likesCount / 8),
          replies: Math.floor(likesCount / 30),
          views: likesCount * 20,
          isVerified: true,
          media: songCover,
          headerMedia: artist.profilePic
        };

        const mbTweet: Tweet = {
          id: `mb-tuesday-adds-${song.id}-${Date.now()}`,
          authorHandle: 'MediabasePop',
          authorName: 'Mediabase Pop',
          authorAvatar: MEDIABASE_POP_AVATAR,
          content: `Mediabase Radio Most Added:\n#1. ${artist.name} — "${song.title}" (${addedCount} adds)`,
          timestamp: 'Just now',
          likes: Math.floor(likesCount * 0.8),
          retweets: Math.floor(likesCount / 10),
          replies: Math.floor(likesCount / 35),
          views: likesCount * 15,
          isVerified: true,
          media: songCover,
          headerMedia: artist.profilePic
        };

        newTweets.push(cdTweet, mbTweet);

        const artistHandle = (artist.name || '').replace(/\s+/g, '');
        const hasImpactTweet = (artist.tweets || []).some(t => t.id && t.id.startsWith(`usradio-impact-${song.id}`));
        if (!hasImpactTweet) {
          const cMonth = MONTHS[artist.currentMonth || 0];
          let d1 = (artist.currentDay || 1) + 3;
          let d2 = (artist.currentDay || 1) + 4;
          let m1 = cMonth;
          let m2 = cMonth;
          if (d1 > 30) { d1 -= 30; m1 = MONTHS[((artist.currentMonth || 0) + 1) % 12]; }
          if (d2 > 30) { d2 -= 30; m2 = MONTHS[((artist.currentMonth || 0) + 1) % 12]; }
          newTweets.unshift({
            id: `usradio-impact-${song.id}-${Date.now()}`,
            authorHandle: 'USRadioUpdater',
            authorName: 'U.S. Radio Updater',
            authorAvatar: US_RADIO_UPDATER_AVATAR,
            content: `.@${artistHandle}’s “${song.title}” is going for immediate airplay at US Radio.\n\nOfficial impact begins ${m1} ${getOrdinal(d1)} & ${m2} ${getOrdinal(d2)}.`,
            timestamp: 'Just now',
            likes: Math.floor(likesCount * 1.5 + 2000),
            retweets: Math.floor(likesCount / 5 + 400),
            replies: Math.floor(likesCount / 20 + 80),
            views: likesCount * 25,
            isVerified: true,
            media: songCover,
            headerMedia: artist.profilePic
          });
        }
      }

      onUpdateArtist({
        ...artist,
        stats: { ...artist.stats, money: artist.stats.money - totalCost },
        activeAirplay: [...(artist.activeAirplay || []), ...newAirplayBatch],
        radioStationRelationships: updatedRelationships,
        tweets: newTweets.length > 0 ? [...newTweets, ...(artist.tweets || [])] : artist.tweets
      });

      setAddDayLogs(prev => [...newLogEntries, ...prev]);
      setSendFeedback(
        addedCount > 0
          ? { ok: true, text: `Serviced "${song.title}" — added by ${addedCount} of ${targetBatch.length} stations!` }
          : { ok: false, text: `Program Directors passed this round. Try adding a stronger Impact push or building streams.` }
      );
      setIsSendingAddDay(false);
    }, 800);
  };

  // Pitch a single specific station
  const handlePitchSingleStation = (stationId: string) => {
    const song = activeSendSong;
    const station = RADIO_STATIONS.find(s => s.id === stationId);
    if (!song || !station) return;

    if (activeExclusivesMap[song.id]) {
      const exStation = RADIO_STATIONS.find(s => s.id === activeExclusivesMap[song.id]);
      setSendFeedback({
        ok: false,
        text: `Locked under 48-hour exclusive premiere with ${exStation?.name || 'another station'}.`
      });
      return;
    }

    const isPopStation = station.format === 'CHR/Pop';
    const isNonPop = song.genre !== Genre.POP;
    const crossoverCost = isPopStation && isNonPop && enableCrossoverBridge ? 15000 : 0;

    if (isPopStation && isNonPop && !enableCrossoverBridge && (song.radioSpins || 0) < 1000 && (song.streams || 0) < 5000000) {
      setSendFeedback({
        ok: false,
        text: `Top 40 stations require 5M+ streams, 1K core spins, or the Pop Crossover Bridge ($15K) for ${song.genre} tracks.`
      });
      return;
    }

    const totalCost = impactOptions[impactTier].cost + crossoverCost;
    if (artist.stats.money < totalCost) {
      setSendFeedback({ ok: false, text: `Need $${totalCost.toLocaleString()} for this pitch.` });
      return;
    }

    setPitchingStationId(stationId);
    setSendFeedback(null);

    setTimeout(() => {
      let chance = 0.24;
      const rel = stationRelationships[station.id] || 50;
      chance += (rel - 50) * 0.006;
      if (station.genreFocus.includes(song.genre)) chance += 0.28;
      if ((song.monthlyListeners || artist.stats.monthlyListeners || 0) >= station.minStreamsRequired) chance += 0.30;
      if (activePromoter) chance += activePromoter.pitchBonus;
      chance += impactOptions[impactTier].chanceBonus;
      if (isPopStation && isNonPop && enableCrossoverBridge) chance += 0.20;

      if (Math.random() < Math.min(0.95, chance)) {
        const startRotation: RadioRotation = impactTier === 'Global' ? 'Heavy' : impactTier === 'National' ? 'Medium' : 'Light';
        const newAirplay: ActiveAirplay = {
          stationId: station.id,
          songId: song.id,
          totalSpins: 0,
          rotation: startRotation,
          consecutiveDays: 0,
          performanceScore: 100,
          positiveScore: Math.max(35, Math.min(98, Math.floor((song.quality || 55) + Math.random() * 18))),
          negativeScore: Math.floor(Math.random() * 8 + 4),
          burnoutScore: 0,
          impactCampaignActive: impactTier !== 'Standard',
          impactCampaignDaysLeft: impactTier !== 'Standard' ? 7 : 0,
          hasBullet: true,
          spinChangeWeekly: 40,
          dayparts: { morningDrive: 0, midday: 0, afternoonDrive: 0, overnight: 0 }
        };

        const songCover = song.coverArt || getSongCoverArt(song);
        const likesCount = Math.floor(station.audienceReach / 1000 + 1200);
        const radioTweet: Tweet = {
          id: `usradio-add-${song.id}-${station.id}-${Date.now()}`,
          authorHandle: 'USRadioUpdater',
          authorName: 'U.S. Radio Updater',
          authorAvatar: US_RADIO_UPDATER_AVATAR,
          content: `${(station.format || 'RADIO').toUpperCase()}:\n"${song.title}" by ${artist.name}\nOfficially added to ${station.name} rotation.`,
          timestamp: 'Just now',
          likes: likesCount,
          retweets: Math.floor(likesCount / 7),
          replies: Math.floor(likesCount / 25),
          views: likesCount * 18,
          isVerified: true,
          media: songCover,
          headerMedia: artist.profilePic
        };

        onUpdateArtist({
          ...artist,
          stats: { ...artist.stats, money: artist.stats.money - totalCost },
          activeAirplay: [...(artist.activeAirplay || []), newAirplay],
          radioStationRelationships: { ...stationRelationships, [station.id]: Math.min(100, rel + 4) },
          tweets: [radioTweet, ...(artist.tweets || [])]
        });

        setSendFeedback({ ok: true, text: `${station.name} added "${song.title}" to ${startRotation} rotation.` });
      } else {
        onUpdateArtist({
          ...artist,
          stats: { ...artist.stats, money: artist.stats.money - totalCost },
          radioStationRelationships: { ...stationRelationships, [station.id]: Math.max(15, rel - 2) }
        });
        setSendFeedback({ ok: false, text: `${station.name} Program Director passed on "${song.title}" this week.` });
      }
      setPitchingStationId(null);
    }, 650);
  };

  const handlePullTrack = (stationId: string, songId: string) => {
    const updatedAirplay = (artist.activeAirplay || []).filter(a => !(a.stationId === stationId && a.songId === songId));
    onUpdateArtist({ ...artist, activeAirplay: updatedAirplay });
  };

  // --- ON AIR ANALYTICS ---
  const mediabaseSongs = useMemo(() => {
    return (artist.songs || [])
      .filter(s => s.status === 'Released' && ((s.radioSpins || 0) > 0 || (artist.activeAirplay || []).some(a => a.songId === s.id)))
      .map(song => {
        const dailySpins = song.dailyRadioSpins || [];
        const len = dailySpins.length;
        const currentWeekSpins = len > 0 ? dailySpins.slice(-7).reduce((a, b) => a + b, 0) : Math.floor((song.radioSpins || 0) * 0.15 + 10);
        const lastWeekSpins = len > 7 ? dailySpins.slice(-14, -7).reduce((a, b) => a + b, 0) : Math.floor(currentWeekSpins * 0.85);
        const spinChange = currentWeekSpins - lastWeekSpins;
        const activeAir = (artist.activeAirplay || []).filter(a => a.songId === song.id);
        const audienceReach = activeAir.reduce((acc, a) => {
          const st = RADIO_STATIONS.find(rs => rs.id === a.stationId);
          return acc + (st?.audienceReach || 0);
        }, 0);
        return {
          song,
          currentWeekSpins,
          spinChange,
          weeklyAudience: currentWeekSpins * 125000 + audienceReach * 2,
          activeAir
        };
      })
      .sort((a, b) => b.activeAir.length - a.activeAir.length || b.currentWeekSpins - a.currentWeekSpins);
  }, [artist.songs, artist.activeAirplay]);

  const activeOnAirEntry = useMemo(() => {
    return mediabaseSongs.find(m => m.song.id === selectedOnAirSongId) || mediabaseSongs[0] || null;
  }, [mediabaseSongs, selectedOnAirSongId]);

  const calloutScores = useMemo(() => {
    if (!activeOnAirEntry) return { positive: 65, negative: 10, burnout: 0, advice: 'No active radio data yet.' };
    const list = activeOnAirEntry.activeAir;
    let positive = 65;
    let negative = 10;
    let burnout = 0;

    if (list.length > 0) {
      positive = Math.round(list.reduce((acc, a) => acc + (a.positiveScore ?? 65), 0) / list.length);
      negative = Math.round(list.reduce((acc, a) => acc + (a.negativeScore ?? 10), 0) / list.length);
      burnout = Math.round(list.reduce((acc, a) => acc + (a.burnoutScore ?? 0), 0) / list.length);
    } else {
      positive = Math.max(35, Math.min(95, Math.floor((activeOnAirEntry.song.quality || 55) + 12)));
    }

    let advice = 'Holding steady across current stations.';
    if (burnout > 60) advice = 'High listener fatigue. Programmers may drop this track soon—consider withdrawing or pivoting to a new single.';
    else if (negative > 20) advice = 'Polarizing callout scores. A radio interview tour can help win over listeners.';
    else if (positive > 72 && burnout < 25) advice = 'Strong callout scores and low burnout. Ready for Power Rotation and major network pushes.';
    else if (positive > 62) advice = 'Healthy listener feedback and consistent spin momentum.';

    return { positive, negative, burnout, advice };
  }, [activeOnAirEntry]);

  // --- PREMIERES, DEALS, COUNTDOWNS, INTERVIEWS ---
  const eligiblePremiereSongs = useMemo(() => {
    return (artist.songs || []).filter(s => {
      const isScheduled = s.status === 'Scheduled' && s.wasSingle;
      const isNewSingle = s.status === 'Released' && s.wasSingle && !(artist.activeAirplay || []).some(a => a.songId === s.id && a.consecutiveDays > 0);
      return isScheduled || isNewSingle;
    });
  }, [artist.songs, artist.activeAirplay]);

  const handleProposePremiere = () => {
    if (!selectedPremiereSongId || !selectedPremiereStationId) return;
    const song = artist.songs.find(s => s.id === selectedPremiereSongId);
    const station = RADIO_STATIONS.find(s => s.id === selectedPremiereStationId);
    if (!song || !station) return;

    if (!station.genreFocus.includes(song.genre)) {
      setPremiereResult({
        ok: false,
        text: `${station.name} only premieres ${station.genreFocus.join('/')} singles.`
      });
      return;
    }

    const rel = stationRelationships[station.id] || 50;
    let chance = 0.35 + rel * 0.007 + (activePromoter?.pitchBonus || 0);
    if (Math.random() < Math.min(0.95, chance)) {
      const newAirplay: ActiveAirplay = {
        stationId: station.id,
        songId: song.id,
        totalSpins: 0,
        rotation: 'Power',
        consecutiveDays: 0,
        performanceScore: 100,
        positiveScore: Math.floor((song.quality || 50) + 15),
        negativeScore: 5,
        burnoutScore: 0,
        isExclusivePremiere: true,
        exclusivePremiereDaysLeft: 2
      };

      const updatedSongs = artist.songs.map(s =>
        s.id === song.id && s.status === 'Scheduled'
          ? { ...s, status: 'Released' as const, releaseDate: { day: artist.currentDay, month: artist.currentMonth, year: artist.currentYear } }
          : s
      );

      const songCover = song.coverArt || getSongCoverArt(song);
      const likesCount = Math.floor(station.audienceReach / 2000 + 4200);
      const premiereTweet: Tweet = {
        id: `popbase-premiere-${song.id}-${Date.now()}`,
        authorHandle: 'PopBase',
        authorName: 'Pop Base',
        authorAvatar: POP_BASE_AVATAR,
        content: `${artist.name}’s new single "${song.title}" makes its World Premiere on ${station.name}.`,
        timestamp: 'Just now',
        likes: likesCount,
        retweets: Math.floor(likesCount / 6),
        replies: Math.floor(likesCount / 20),
        views: likesCount * 22,
        isVerified: true,
        media: songCover,
        headerMedia: artist.profilePic
      };

      onUpdateArtist({
        ...artist,
        songs: updatedSongs,
        activeAirplay: [...(artist.activeAirplay || []), newAirplay],
        tweets: [premiereTweet, ...(artist.tweets || [])]
      });

      setPremiereResult({
        ok: true,
        text: `Locked 48-hour World Premiere on ${station.name} in Power Rotation.`
      });
    } else {
      setPremiereResult({
        ok: false,
        text: `${station.name} passed on the exclusive premiere offer.`
      });
    }
  };

  const handleSignCorporateDeal = (deal: typeof CORPORATE_DEALS[0]) => {
    const song = releasedSingles.find(s => s.id === selectedDealsSongId) || releasedSingles[0];
    if (!song) return;

    if (artist.stats.money < deal.cost) {
      setDealsResult({ ok: false, text: `Need $${deal.cost.toLocaleString()} for ${deal.title}.` });
      return;
    }

    const existing = (artist.corporateRadioDeals || []).find(d => d.songId === song.id && d.dealType === deal.dealType && d.daysLeft > 0);
    if (existing) {
      setDealsResult({ ok: false, text: `"${song.title}" already has ${deal.title} active (${existing.daysLeft}d left).` });
      return;
    }

    const newDeal: CorporateRadioDeal = {
      id: `corp-${deal.dealType.toLowerCase().replace(/\s+/g, '-')}-${song.id}-${Date.now()}`,
      dealType: deal.dealType,
      title: deal.title,
      provider: deal.provider,
      cost: deal.cost,
      songId: song.id,
      songTitle: song.title,
      daysLeft: deal.durationDays,
      totalDays: deal.durationDays,
      stationsCount: deal.stationsCount,
      spinsBoostMultiplier: deal.spinsBoostMultiplier,
      badge: deal.provider,
      description: deal.description
    };

    const targetStations = RADIO_STATIONS.filter(st => {
      if (deal.provider === 'iHeartMedia') return st.name.includes('iHeart') || st.tier === 'National' || st.tier === 'Global';
      if (deal.provider === 'Audacy') return st.name.includes('Audacy') || st.tier === 'National';
      return true;
    }).slice(0, 8);

    const updatedAirplay = [...(artist.activeAirplay || [])];
    targetStations.forEach(st => {
      const idx = updatedAirplay.findIndex(a => a.stationId === st.id && a.songId === song.id);
      if (idx >= 0) {
        updatedAirplay[idx] = {
          ...updatedAirplay[idx],
          rotation: deal.dealType === 'On The Verge' ? 'Power' : 'Heavy',
          performanceScore: Math.min(100, updatedAirplay[idx].performanceScore + 20),
          positiveScore: Math.min(100, (updatedAirplay[idx].positiveScore ?? 65) + 15),
          hasBullet: true
        };
      } else {
        updatedAirplay.push({
          stationId: st.id,
          songId: song.id,
          totalSpins: 20,
          rotation: deal.dealType === 'On The Verge' ? 'Power' : 'Heavy',
          consecutiveDays: 1,
          performanceScore: 100,
          positiveScore: 85,
          negativeScore: 5,
          burnoutScore: 0,
          hasBullet: true,
          spinChangeWeekly: 140,
          dayparts: { morningDrive: 6, midday: 5, afternoonDrive: 7, overnight: 2 }
        });
      }
    });

    const songCover = song.coverArt || getSongCoverArt(song);
    const likesCount = Math.floor(deal.stationsCount * 110 + 4200);
    const corpTweet: Tweet = {
      id: `corp-deal-tweet-${song.id}-${Date.now()}`,
      authorHandle: 'chartdata',
      authorName: 'chart data',
      authorAvatar: CHART_DATA_AVATAR,
      content: `${deal.provider} selected "${song.title}" by ${artist.name} for "${deal.dealType}" across ${deal.stationsCount}+ stations.`,
      timestamp: 'Just now',
      likes: likesCount,
      retweets: Math.floor(likesCount / 6),
      replies: Math.floor(likesCount / 20),
      views: likesCount * 25,
      isVerified: true,
      media: songCover,
      headerMedia: artist.profilePic
    };

    onUpdateArtist({
      ...artist,
      stats: { ...artist.stats, money: artist.stats.money - deal.cost },
      corporateRadioDeals: [...(artist.corporateRadioDeals || []), newDeal],
      activeAirplay: updatedAirplay,
      tweets: [corpTweet, ...(artist.tweets || [])]
    });

    setDealsResult({
      ok: true,
      text: `${deal.title} active for "${song.title}" (${deal.spinsBoostMultiplier}x daily spins for ${deal.durationDays} days).`
    });
  };

  const handlePitchCountdownShow = (show: CountdownShow) => {
    const song = allReleasedSongs.find(s => s.id === selectedDealsSongId) || allReleasedSongs[0];
    if (!song) return;

    if (!show.genreFocus.includes(song.genre)) {
      setDealsResult({ ok: false, text: `${show.title} programs ${show.genreFocus.join('/')} tracks, not ${song.genre}.` });
      return;
    }

    if (artist.stats.money < show.entryFee) {
      setDealsResult({ ok: false, text: `Need $${show.entryFee.toLocaleString()} for ${show.title}.` });
      return;
    }

    if (Math.random() < 0.75) {
      const addedSpins = Math.floor(Math.random() * 500 + 800);
      const updatedSongs = artist.songs.map(s => (s.id === song.id ? { ...s, radioSpins: (s.radioSpins || 0) + addedSpins } : s));
      const songCover = song.coverArt || getSongCoverArt(song);
      const likesCount = Math.floor(show.reach / 10000 + 3000);
      const countdownTweet: Tweet = {
        id: `popbase-countdown-${song.id}-${Date.now()}`,
        authorHandle: 'PopBase',
        authorName: 'Pop Base',
        authorAvatar: POP_BASE_AVATAR,
        content: `"${song.title}" by ${artist.name} aired on '${show.title}' hosted by ${show.host}, reaching ${formatNumber(show.reach)} listeners.`,
        timestamp: 'Just now',
        likes: likesCount,
        retweets: Math.floor(likesCount / 7),
        replies: Math.floor(likesCount / 22),
        views: likesCount * 18,
        isVerified: true,
        media: songCover,
        headerMedia: artist.profilePic
      };

      onUpdateArtist({
        ...artist,
        songs: updatedSongs,
        stats: { ...artist.stats, money: artist.stats.money - show.entryFee },
        tweets: [countdownTweet, ...(artist.tweets || [])]
      });
      setDealsResult({ ok: true, text: `Featured on ${show.title}! +${addedSpins} national spins.` });
    } else {
      onUpdateArtist({ ...artist, stats: { ...artist.stats, money: artist.stats.money - show.entryFee } });
      setDealsResult({ ok: false, text: `${show.title} producers passed this weekend due to heavy chart competition.` });
    }
  };

  // --- INTERVIEW TOUR ---
  const TOUR_STATIONS = useMemo(() => RADIO_STATIONS.filter(s => s.tier === 'National' || s.tier === 'Global'), []);

  const startInterviewTour = (stationId: string, songId: string) => {
    const song = artist.songs.find(s => s.id === songId);
    if (!song) return;

    const questionsPool: InterviewQuestion[] = [
      {
        id: 'q1',
        text: `"${song.title}" is getting huge traction right now. How does it feel seeing listeners embrace this record?`,
        options: [
          {
            text: "Grateful for the fans — they're the reason every record connects.",
            type: 'PR',
            impactText: 'Station relation +15, Callouts +8%',
            effects: (cur, sId, stId) => {
              const rels = cur.radioStationRelationships || {};
              return {
                updates: {
                  radioStationRelationships: { ...rels, [stId]: Math.min(100, (rels[stId] || 50) + 15) },
                  activeAirplay: cur.activeAirplay.map(a => (a.songId === sId ? { ...a, positiveScore: Math.min(100, (a.positiveScore ?? 65) + 8) } : a))
                },
                log: 'Program Director loved the grounded answer.'
              };
            }
          },
          {
            text: "Honestly I knew it would take off — the sound speaks for itself.",
            type: 'Confident',
            impactText: '+20K followers, Relation +10, Burnout +10%',
            effects: (cur, sId, stId) => {
              const rels = cur.radioStationRelationships || {};
              return {
                updates: {
                  stats: { ...cur.stats, followers: cur.stats.followers + 20000 },
                  radioStationRelationships: { ...rels, [stId]: Math.min(100, (rels[stId] || 50) + 10) },
                  activeAirplay: cur.activeAirplay.map(a => (a.songId === sId ? { ...a, burnoutScore: Math.min(100, (a.burnoutScore ?? 0) + 10) } : a))
                },
                log: 'Confident clip trended with fans online.'
              };
            }
          },
          {
            text: "The label picked this one — I have even better tracks waiting in the vault.",
            type: 'Bold',
            impactText: '50%: +50K followers / 50%: Pulled from station',
            effects: (cur, sId, stId) => {
              const rels = cur.radioStationRelationships || {};
              if (Math.random() < 0.5) {
                return {
                  updates: {
                    stats: { ...cur.stats, followers: cur.stats.followers + 50000, streams: cur.stats.streams + 500000 },
                    radioStationRelationships: { ...rels, [stId]: Math.max(0, (rels[stId] || 50) - 15) }
                  },
                  log: 'Honest quote went viral and drove huge streams.'
                };
              }
              return {
                updates: {
                  radioStationRelationships: { ...rels, [stId]: Math.max(10, (rels[stId] || 50) - 30) },
                  activeAirplay: cur.activeAirplay.filter(a => !(a.stationId === stId && a.songId === sId))
                },
                log: 'Station manager pulled the single after the comment.'
              };
            }
          }
        ]
      },
      {
        id: 'q2',
        text: 'Some listeners say your sound is evolving fast. Where are you taking things next?',
        options: [
          {
            text: 'Always pushing forward while staying true to what fans fell in love with.',
            type: 'PR',
            impactText: 'Station relation +12, Dislikes -5%',
            effects: (cur, sId, stId) => {
              const rels = cur.radioStationRelationships || {};
              return {
                updates: {
                  radioStationRelationships: { ...rels, [stId]: Math.min(100, (rels[stId] || 50) + 12) },
                  activeAirplay: cur.activeAirplay.map(a => (a.songId === sId ? { ...a, negativeScore: Math.max(0, (a.negativeScore ?? 10) - 5) } : a))
                },
                log: 'Reassured programmers and lowered negative callout feedback.'
              };
            }
          },
          {
            text: "We're building the next wave — nobody else is making records like this.",
            type: 'Confident',
            impactText: '+15K followers, Relation +8',
            effects: (cur, _sId, stId) => {
              const rels = cur.radioStationRelationships || {};
              return {
                updates: {
                  stats: { ...cur.stats, followers: cur.stats.followers + 15000 },
                  radioStationRelationships: { ...rels, [stId]: Math.min(100, (rels[stId] || 50) + 8) }
                },
                log: 'Rallied listeners behind the new era.'
              };
            }
          }
        ]
      }
    ];

    setCurrentQuestionsPool(questionsPool);
    setInterviewLogs([]);
    setInterviewStep(0);
  };

  const handleSelectInterviewAnswer = (optionIdx: number) => {
    const q = currentQuestionsPool[interviewStep];
    const opt = q.options[optionIdx];
    const result = opt.effects(artist, tourSongId, selectedTourStationId);

    setInterviewLogs(prev => [...prev, result.log]);

    const updatedProfile: ArtistProfile = {
      ...artist,
      ...result.updates,
      stats: result.updates.stats ? { ...artist.stats, ...result.updates.stats } : artist.stats,
      activeAirplay: result.updates.activeAirplay || artist.activeAirplay,
      radioStationRelationships: result.updates.radioStationRelationships
        ? { ...stationRelationships, ...result.updates.radioStationRelationships }
        : stationRelationships,
      lastRadioTourDay: interviewStep >= currentQuestionsPool.length - 1 ? currentDaysElapsed : artist.lastRadioTourDay
    };

    onUpdateArtist(updatedProfile);
    setInterviewStep(interviewStep < currentQuestionsPool.length - 1 ? interviewStep + 1 : currentQuestionsPool.length);
  };

  // --- RADIO CHARTS DATA ---
  const radioChartsConfig: Record<RadioChartType, { shortLabel: string; limit: number; description: string }> = {
    'Mediabase Pop (CHR) Airplay Top 40': {
      shortLabel: 'Pop (CHR)',
      limit: 40,
      description: 'Weekly spins across top metro Pop / Top 40 stations.'
    },
    'Billboard Radio Songs (Overall Top 50)': {
      shortLabel: 'Overall Top 50',
      limit: 50,
      description: 'Combined US radio audience impressions across all formats.'
    },
    'US Top 40 Airplay Chart': {
      shortLabel: 'US Top 40',
      limit: 40,
      description: 'Weekly spins and reach across US CHR stations.'
    },
    'Billboard Global Radio 100': {
      shortLabel: 'Global 100',
      limit: 100,
      description: 'Worldwide syndicated radio airplay leaderboard.'
    },
    'Rhythmic Airplay Top 30': {
      shortLabel: 'Rhythmic',
      limit: 30,
      description: 'Hip-hop and R&B crossover hits in heavy rotation.'
    },
    'Urban / Hip-Hop Airplay Top 30': {
      shortLabel: 'Urban',
      limit: 30,
      description: 'Spin leaders across major Urban & Hip-Hop stations.'
    },
    'Alternative Songs Airplay Top 25': {
      shortLabel: 'Alternative',
      limit: 25,
      description: 'Alternative, rock, and indie radio airplay.'
    },
    'Hot AC & AC (Adult Contemporary) Top 30': {
      shortLabel: 'Hot AC',
      limit: 30,
      description: 'Adult contemporary radio hits with low burnout.'
    }
  };

  const computedRadioChartEntries = useMemo(() => {
    const limit = radioChartsConfig[selectedRadioChart].limit;
    const resolveCover = (artistName: string, songTitle: string) =>
      getAIChartCoverArt(artistName, RADIO_CHART_AI_COVER, songTitle, false);

    let baseDraft: {
      title: string;
      artistName: string;
      spins: number;
      spinGain: number;
      stationsCount: number;
      audienceImpressions: number;
      peakRank: number;
      weeksOnChart: number;
      lastWeekRank?: number;
    }[] = [];

    if (selectedRadioChart === 'Billboard Radio Songs (Overall Top 50)') {
      baseDraft = [
        { title: 'Espresso', artistName: 'Sabrina Carpenter', spins: 8640, spinGain: 320, stationsCount: 172, audienceImpressions: 88.4, peakRank: 1, weeksOnChart: 22, lastWeekRank: 1 },
        { title: 'BIRDS OF A FEATHER', artistName: 'Billie Eilish', spins: 8120, spinGain: 480, stationsCount: 168, audienceImpressions: 82.6, peakRank: 1, weeksOnChart: 16, lastWeekRank: 3 },
        { title: 'I Had Some Help', artistName: 'Post Malone', spins: 7850, spinGain: -90, stationsCount: 164, audienceImpressions: 79.1, peakRank: 1, weeksOnChart: 20, lastWeekRank: 2 },
        { title: 'Not Like Us', artistName: 'Kendrick Lamar', spins: 7420, spinGain: -110, stationsCount: 158, audienceImpressions: 74.8, peakRank: 1, weeksOnChart: 18, lastWeekRank: 4 },
        { title: 'Good Luck, Babe!', artistName: 'Chappell Roan', spins: 7150, spinGain: 640, stationsCount: 154, audienceImpressions: 71.3, peakRank: 2, weeksOnChart: 19, lastWeekRank: 6 },
        { title: 'Too Sweet', artistName: 'Hozier', spins: 6680, spinGain: -160, stationsCount: 148, audienceImpressions: 66.5, peakRank: 1, weeksOnChart: 26, lastWeekRank: 5 },
        { title: 'Lose Control', artistName: 'Teddy Swims', spins: 6340, spinGain: 90, stationsCount: 142, audienceImpressions: 62.1, peakRank: 1, weeksOnChart: 42, lastWeekRank: 7 },
        { title: 'Cruel Summer', artistName: 'Taylor Swift', spins: 5980, spinGain: -220, stationsCount: 138, audienceImpressions: 58.4, peakRank: 1, weeksOnChart: 42, lastWeekRank: 8 },
        { title: 'Beautiful Things', artistName: 'Benson Boone', spins: 5620, spinGain: -140, stationsCount: 134, audienceImpressions: 54.7, peakRank: 2, weeksOnChart: 30, lastWeekRank: 9 },
        { title: 'Houdini', artistName: 'Dua Lipa', spins: 5310, spinGain: -190, stationsCount: 130, audienceImpressions: 51.2, peakRank: 3, weeksOnChart: 34, lastWeekRank: 10 },
        { title: 'APT.', artistName: 'ROSÉ & Bruno Mars', spins: 5120, spinGain: 820, stationsCount: 126, audienceImpressions: 49.5, peakRank: 4, weeksOnChart: 7, lastWeekRank: 14 },
        { title: 'Dancing In The Flames', artistName: 'The Weeknd', spins: 4940, spinGain: 350, stationsCount: 122, audienceImpressions: 47.8, peakRank: 5, weeksOnChart: 9, lastWeekRank: 12 },
        { title: 'Taste', artistName: 'Sabrina Carpenter', spins: 4760, spinGain: 510, stationsCount: 118, audienceImpressions: 45.9, peakRank: 6, weeksOnChart: 8, lastWeekRank: 15 },
        { title: '360', artistName: 'Charli XCX', spins: 4580, spinGain: 280, stationsCount: 115, audienceImpressions: 43.7, peakRank: 7, weeksOnChart: 15, lastWeekRank: 13 },
        { title: 'MILLION DOLLAR BABY', artistName: 'Tommy Richman', spins: 4420, spinGain: -80, stationsCount: 112, audienceImpressions: 41.9, peakRank: 3, weeksOnChart: 21, lastWeekRank: 11 },
        { title: 'vampire', artistName: 'Olivia Rodrigo', spins: 4250, spinGain: -150, stationsCount: 108, audienceImpressions: 40.2, peakRank: 1, weeksOnChart: 40, lastWeekRank: 16 },
        { title: 'Kill Bill', artistName: 'SZA', spins: 4090, spinGain: -210, stationsCount: 104, audienceImpressions: 38.6, peakRank: 1, weeksOnChart: 44, lastWeekRank: 17 },
        { title: 'Paint The Town Red', artistName: 'Doja Cat', spins: 3930, spinGain: -170, stationsCount: 100, audienceImpressions: 37.0, peakRank: 1, weeksOnChart: 44, lastWeekRank: 18 },
        { title: 'HOT TO GO!', artistName: 'Chappell Roan', spins: 3780, spinGain: 420, stationsCount: 96, audienceImpressions: 35.4, peakRank: 12, weeksOnChart: 12, lastWeekRank: 22 },
        { title: 'The Emptiness Machine', artistName: 'Linkin Park', spins: 3620, spinGain: 390, stationsCount: 92, audienceImpressions: 33.8, peakRank: 14, weeksOnChart: 6, lastWeekRank: 24 }
      ];
    } else if (selectedRadioChart === 'US Top 40 Airplay Chart' || selectedRadioChart === 'Mediabase Pop (CHR) Airplay Top 40') {
      baseDraft = [
        { title: 'Espresso', artistName: 'Sabrina Carpenter', spins: 9680, spinGain: 380, stationsCount: 176, audienceImpressions: 92.4, peakRank: 1, weeksOnChart: 21, lastWeekRank: 1 },
        { title: 'BIRDS OF A FEATHER', artistName: 'Billie Eilish', spins: 9140, spinGain: 560, stationsCount: 172, audienceImpressions: 86.8, peakRank: 1, weeksOnChart: 15, lastWeekRank: 3 },
        { title: 'Good Luck, Babe!', artistName: 'Chappell Roan', spins: 8520, spinGain: 720, stationsCount: 168, audienceImpressions: 80.1, peakRank: 2, weeksOnChart: 18, lastWeekRank: 4 },
        { title: 'I Had Some Help', artistName: 'Post Malone', spins: 8180, spinGain: -110, stationsCount: 164, audienceImpressions: 76.5, peakRank: 1, weeksOnChart: 19, lastWeekRank: 2 },
        { title: 'Taste', artistName: 'Sabrina Carpenter', spins: 7750, spinGain: 840, stationsCount: 160, audienceImpressions: 71.9, peakRank: 3, weeksOnChart: 7, lastWeekRank: 7 },
        { title: 'APT.', artistName: 'ROSÉ & Bruno Mars', spins: 7320, spinGain: 980, stationsCount: 155, audienceImpressions: 67.4, peakRank: 4, weeksOnChart: 6, lastWeekRank: 9 },
        { title: 'Please Please Please', artistName: 'Sabrina Carpenter', spins: 6890, spinGain: 120, stationsCount: 150, audienceImpressions: 63.2, peakRank: 1, weeksOnChart: 15, lastWeekRank: 5 },
        { title: 'Too Sweet', artistName: 'Hozier', spins: 6460, spinGain: -180, stationsCount: 145, audienceImpressions: 59.0, peakRank: 1, weeksOnChart: 25, lastWeekRank: 6 },
        { title: 'Beautiful Things', artistName: 'Benson Boone', spins: 6040, spinGain: -140, stationsCount: 140, audienceImpressions: 54.8, peakRank: 2, weeksOnChart: 29, lastWeekRank: 8 },
        { title: 'Dancing In The Flames', artistName: 'The Weeknd', spins: 5630, spinGain: 460, stationsCount: 135, audienceImpressions: 50.7, peakRank: 7, weeksOnChart: 8, lastWeekRank: 12 },
        { title: 'Houdini', artistName: 'Dua Lipa', spins: 5240, spinGain: -220, stationsCount: 130, audienceImpressions: 46.9, peakRank: 2, weeksOnChart: 33, lastWeekRank: 10 },
        { title: 'Cruel Summer', artistName: 'Taylor Swift', spins: 4860, spinGain: -260, stationsCount: 125, audienceImpressions: 43.2, peakRank: 1, weeksOnChart: 41, lastWeekRank: 11 },
        { title: '360', artistName: 'Charli XCX', spins: 4490, spinGain: 310, stationsCount: 120, audienceImpressions: 39.6, peakRank: 10, weeksOnChart: 14, lastWeekRank: 14 },
        { title: 'HOT TO GO!', artistName: 'Chappell Roan', spins: 4130, spinGain: 520, stationsCount: 115, audienceImpressions: 36.1, peakRank: 11, weeksOnChart: 11, lastWeekRank: 17 },
        { title: 'MILLION DOLLAR BABY', artistName: 'Tommy Richman', spins: 3790, spinGain: -90, stationsCount: 110, audienceImpressions: 32.8, peakRank: 4, weeksOnChart: 20, lastWeekRank: 13 },
        { title: 'Lose Control', artistName: 'Teddy Swims', spins: 3460, spinGain: 40, stationsCount: 105, audienceImpressions: 29.6, peakRank: 1, weeksOnChart: 40, lastWeekRank: 15 },
        { title: 'vampire', artistName: 'Olivia Rodrigo', spins: 3140, spinGain: -170, stationsCount: 100, audienceImpressions: 26.5, peakRank: 1, weeksOnChart: 38, lastWeekRank: 16 },
        { title: 'Water', artistName: 'Tyla', spins: 2550, spinGain: -150, stationsCount: 88, audienceImpressions: 20.8, peakRank: 3, weeksOnChart: 35, lastWeekRank: 18 },
        { title: 'Training Season', artistName: 'Dua Lipa', spins: 2280, spinGain: -110, stationsCount: 82, audienceImpressions: 18.2, peakRank: 8, weeksOnChart: 21, lastWeekRank: 19 },
        { title: 'Feather', artistName: 'Sabrina Carpenter', spins: 960, spinGain: -90, stationsCount: 46, audienceImpressions: 6.3, peakRank: 6, weeksOnChart: 32, lastWeekRank: 20 }
      ];
    } else if (selectedRadioChart === 'Billboard Global Radio 100') {
      baseDraft = [
        { title: 'APT.', artistName: 'ROSÉ & Bruno Mars', spins: 14200, spinGain: 1450, stationsCount: 310, audienceImpressions: 154.0, peakRank: 1, weeksOnChart: 6, lastWeekRank: 1 },
        { title: 'Espresso', artistName: 'Sabrina Carpenter', spins: 13400, spinGain: 310, stationsCount: 295, audienceImpressions: 142.5, peakRank: 1, weeksOnChart: 24, lastWeekRank: 2 },
        { title: 'BIRDS OF A FEATHER', artistName: 'Billie Eilish', spins: 12600, spinGain: 680, stationsCount: 280, audienceImpressions: 131.8, peakRank: 1, weeksOnChart: 17, lastWeekRank: 4 },
        { title: 'Dancing In The Flames', artistName: 'The Weeknd', spins: 11800, spinGain: 890, stationsCount: 268, audienceImpressions: 122.4, peakRank: 2, weeksOnChart: 9, lastWeekRank: 5 },
        { title: 'Good Luck, Babe!', artistName: 'Chappell Roan', spins: 11100, spinGain: 950, stationsCount: 255, audienceImpressions: 113.8, peakRank: 3, weeksOnChart: 19, lastWeekRank: 7 },
        { title: 'I Had Some Help', artistName: 'Post Malone', spins: 10450, spinGain: -120, stationsCount: 245, audienceImpressions: 105.9, peakRank: 1, weeksOnChart: 21, lastWeekRank: 3 },
        { title: 'Houdini', artistName: 'Dua Lipa', spins: 9820, spinGain: -180, stationsCount: 236, audienceImpressions: 98.6, peakRank: 1, weeksOnChart: 35, lastWeekRank: 6 },
        { title: 'Taste', artistName: 'Sabrina Carpenter', spins: 9240, spinGain: 1120, stationsCount: 228, audienceImpressions: 91.8, peakRank: 5, weeksOnChart: 7, lastWeekRank: 12 },
        { title: 'Too Sweet', artistName: 'Hozier', spins: 8680, spinGain: -210, stationsCount: 220, audienceImpressions: 85.4, peakRank: 1, weeksOnChart: 27, lastWeekRank: 8 },
        { title: '360', artistName: 'Charli XCX', spins: 8150, spinGain: 480, stationsCount: 212, audienceImpressions: 79.5, peakRank: 6, weeksOnChart: 16, lastWeekRank: 11 }
      ];
    } else if (selectedRadioChart === 'Rhythmic Airplay Top 30') {
      baseDraft = [
        { title: 'Not Like Us', artistName: 'Kendrick Lamar', spins: 6840, spinGain: -30, stationsCount: 114, audienceImpressions: 56.2, peakRank: 1, weeksOnChart: 17, lastWeekRank: 1 },
        { title: 'MILLION DOLLAR BABY', artistName: 'Tommy Richman', spins: 6180, spinGain: 220, stationsCount: 108, audienceImpressions: 50.4, peakRank: 1, weeksOnChart: 16, lastWeekRank: 2 },
        { title: 'Type Shit', artistName: 'Future & Metro Boomin', spins: 5540, spinGain: -110, stationsCount: 102, audienceImpressions: 44.9, peakRank: 2, weeksOnChart: 23, lastWeekRank: 3 },
        { title: 'Water', artistName: 'Tyla', spins: 4950, spinGain: -180, stationsCount: 96, audienceImpressions: 39.8, peakRank: 1, weeksOnChart: 35, lastWeekRank: 4 },
        { title: 'TGIF', artistName: 'GloRilla', spins: 4410, spinGain: 380, stationsCount: 90, audienceImpressions: 35.1, peakRank: 3, weeksOnChart: 11, lastWeekRank: 7 },
        { title: 'Paint The Town Red', artistName: 'Doja Cat', spins: 3920, spinGain: -140, stationsCount: 85, audienceImpressions: 30.8, peakRank: 1, weeksOnChart: 42, lastWeekRank: 5 },
        { title: 'Slime You Out', artistName: 'Drake', spins: 3480, spinGain: -160, stationsCount: 80, audienceImpressions: 26.9, peakRank: 1, weeksOnChart: 26, lastWeekRank: 6 },
        { title: 'Agora Hills', artistName: 'Doja Cat', spins: 2720, spinGain: -120, stationsCount: 70, audienceImpressions: 20.2, peakRank: 2, weeksOnChart: 30, lastWeekRank: 8 },
        { title: 'Kill Bill', artistName: 'SZA', spins: 2090, spinGain: -190, stationsCount: 60, audienceImpressions: 14.7, peakRank: 1, weeksOnChart: 44, lastWeekRank: 9 },
        { title: 'Snooze', artistName: 'SZA', spins: 1160, spinGain: -130, stationsCount: 40, audienceImpressions: 6.9, peakRank: 1, weeksOnChart: 45, lastWeekRank: 10 }
      ];
    } else if (selectedRadioChart === 'Urban / Hip-Hop Airplay Top 30') {
      baseDraft = [
        { title: 'Not Like Us', artistName: 'Kendrick Lamar', spins: 6420, spinGain: -20, stationsCount: 98, audienceImpressions: 52.8, peakRank: 1, weeksOnChart: 17, lastWeekRank: 1 },
        { title: 'TGIF', artistName: 'GloRilla', spins: 5750, spinGain: 360, stationsCount: 94, audienceImpressions: 46.9, peakRank: 2, weeksOnChart: 11, lastWeekRank: 3 },
        { title: 'Type Shit', artistName: 'Future & Metro Boomin', spins: 5120, spinGain: -130, stationsCount: 90, audienceImpressions: 41.4, peakRank: 1, weeksOnChart: 22, lastWeekRank: 2 },
        { title: 'Slime You Out', artistName: 'Drake', spins: 3980, spinGain: -170, stationsCount: 81, audienceImpressions: 31.6, peakRank: 1, weeksOnChart: 25, lastWeekRank: 4 },
        { title: 'squabble up', artistName: 'Kendrick Lamar', spins: 3470, spinGain: 490, stationsCount: 76, audienceImpressions: 27.2, peakRank: 5, weeksOnChart: 4, lastWeekRank: 9 },
        { title: 'Paint The Town Red', artistName: 'Doja Cat', spins: 3000, spinGain: -150, stationsCount: 71, audienceImpressions: 23.2, peakRank: 1, weeksOnChart: 40, lastWeekRank: 5 },
        { title: 'Like That', artistName: 'Future & Metro Boomin', spins: 2180, spinGain: -190, stationsCount: 61, audienceImpressions: 16.2, peakRank: 1, weeksOnChart: 23, lastWeekRank: 6 },
        { title: 'Agora Hills', artistName: 'Doja Cat', spins: 1020, spinGain: -120, stationsCount: 41, audienceImpressions: 6.5, peakRank: 3, weeksOnChart: 29, lastWeekRank: 8 }
      ];
    } else if (selectedRadioChart === 'Alternative Songs Airplay Top 25') {
      baseDraft = [
        { title: 'The Emptiness Machine', artistName: 'Linkin Park', spins: 3420, spinGain: 410, stationsCount: 72, audienceImpressions: 25.4, peakRank: 1, weeksOnChart: 6, lastWeekRank: 1 },
        { title: 'Overcompensated', artistName: 'Twenty One Pilots', spins: 2980, spinGain: -60, stationsCount: 68, audienceImpressions: 21.8, peakRank: 1, weeksOnChart: 18, lastWeekRank: 2 },
        { title: 'Too Sweet', artistName: 'Hozier', spins: 2640, spinGain: -110, stationsCount: 64, audienceImpressions: 19.2, peakRank: 1, weeksOnChart: 26, lastWeekRank: 3 },
        { title: 'Stick Season', artistName: 'Noah Kahan', spins: 2310, spinGain: -90, stationsCount: 60, audienceImpressions: 16.8, peakRank: 2, weeksOnChart: 34, lastWeekRank: 4 },
        { title: 'BIRDS OF A FEATHER', artistName: 'Billie Eilish', spins: 2070, spinGain: 280, stationsCount: 56, audienceImpressions: 15.7, peakRank: 5, weeksOnChart: 14, lastWeekRank: 6 },
        { title: 'Heather', artistName: 'Conan Gray', spins: 1760, spinGain: -80, stationsCount: 52, audienceImpressions: 13.3, peakRank: 4, weeksOnChart: 38, lastWeekRank: 5 },
        { title: '360', artistName: 'Charli XCX', spins: 1470, spinGain: 190, stationsCount: 48, audienceImpressions: 11.1, peakRank: 7, weeksOnChart: 12, lastWeekRank: 8 }
      ];
    } else {
      baseDraft = [
        { title: 'Cruel Summer', artistName: 'Taylor Swift', spins: 5840, spinGain: -80, stationsCount: 124, audienceImpressions: 51.8, peakRank: 1, weeksOnChart: 42, lastWeekRank: 1 },
        { title: 'Lose Control', artistName: 'Teddy Swims', spins: 5380, spinGain: 140, stationsCount: 118, audienceImpressions: 47.4, peakRank: 1, weeksOnChart: 41, lastWeekRank: 2 },
        { title: 'Flowers', artistName: 'Miley Cyrus', spins: 4760, spinGain: -160, stationsCount: 112, audienceImpressions: 41.8, peakRank: 1, weeksOnChart: 45, lastWeekRank: 3 },
        { title: 'Beautiful Things', artistName: 'Benson Boone', spins: 4180, spinGain: -110, stationsCount: 106, audienceImpressions: 36.6, peakRank: 2, weeksOnChart: 32, lastWeekRank: 4 },
        { title: 'Too Sweet', artistName: 'Hozier', spins: 3640, spinGain: -130, stationsCount: 100, audienceImpressions: 31.8, peakRank: 1, weeksOnChart: 24, lastWeekRank: 5 },
        { title: 'Espresso', artistName: 'Sabrina Carpenter', spins: 2680, spinGain: 280, stationsCount: 88, audienceImpressions: 23.2, peakRank: 6, weeksOnChart: 16, lastWeekRank: 7 },
        { title: 'BIRDS OF A FEATHER', artistName: 'Billie Eilish', spins: 2260, spinGain: 340, stationsCount: 82, audienceImpressions: 19.5, peakRank: 7, weeksOnChart: 12, lastWeekRank: 9 }
      ];
    }

    // Pad remaining slots smoothly from REAL_ARTISTS up to limit
    const existingKeys = new Set(baseDraft.map(d => `${d.artistName}-${d.title}`));
    let idx = 0;
    while (baseDraft.length < limit && idx < REAL_ARTISTS.length * 4) {
      const ra = REAL_ARTISTS[idx % REAL_ARTISTS.length];
      if (isSameArtistName(ra.name, artist.name)) {
        idx++;
        continue;
      }
      const title = ra.songs[idx % ra.songs.length];
      const key = `${ra.name}-${title}`;
      if (!existingKeys.has(key)) {
        existingKeys.add(key);
        const rankPos = baseDraft.length + 1;
        const aud = Number(Math.max(0.4, 24 - rankPos * 0.25).toFixed(1));
        baseDraft.push({
          title,
          artistName: ra.name,
          spins: Math.max(40, Math.floor(aud * 90)),
          spinGain: ((idx % 5) - 2) * 35,
          stationsCount: Math.max(4, Math.floor(110 - rankPos)),
          audienceImpressions: aud,
          peakRank: Math.max(1, rankPos - (idx % 4)),
          weeksOnChart: Math.min(48, rankPos + 3),
          lastWeekRank: rankPos + (idx % 2 === 0 ? 1 : -1)
        });
      }
      idx++;
    }

    const userEntries = releasedSingles
      .filter(s => (artist.activeAirplay || []).some(a => a.songId === s.id) || (s.radioSpins || 0) > 0)
      .map(song => {
        const airList = (artist.activeAirplay || []).filter(a => a.songId === song.id);
        let weeklySpinsFromRotations = 0;
        airList.forEach(air => {
          const mult = air.rotation === 'Power' ? 95 : air.rotation === 'Heavy' ? 65 : air.rotation === 'Medium' ? 35 : 15;
          weeklySpinsFromRotations += air.totalSpins ? Math.min(air.totalSpins, mult * 2) : mult;
        });
        const totalSpins = Math.max(weeklySpinsFromRotations, Math.floor((song.radioSpins || 0) * 0.12));
        const activeReach = airList.reduce((acc, a) => {
          const st = RADIO_STATIONS.find(rs => rs.id === a.stationId);
          return acc + (st?.audienceReach || 0);
        }, 0);
        const estimatedAudienceM = Number(((activeReach + totalSpins * 7500) / 1000000).toFixed(1));

        return {
          title: song.title,
          artistName: artist.name,
          coverArt: song.coverArt || getSongCoverArt(song),
          spins: totalSpins,
          spinGain: airList.length * 20,
          stationsCount: airList.length,
          audienceImpressions: estimatedAudienceM,
          peakRank: 99,
          weeksOnChart: Math.max(1, Math.floor((artist.currentDay || 1) / 7)),
          lastWeekRank: undefined as number | undefined,
          isUser: true,
          songId: song.id,
          genre: song.genre,
          rank: 0
        };
      })
      .filter(e => {
        if (e.spins <= 0 && e.audienceImpressions <= 0) return false;
        if (selectedRadioChart === 'Mediabase Pop (CHR) Airplay Top 40' || selectedRadioChart === 'US Top 40 Airplay Chart') {
          return ['Pop', 'Electronic', 'R&B', 'Rap', 'K-Pop', 'Latin'].includes(e.genre || '');
        }
        if (selectedRadioChart === 'Rhythmic Airplay Top 30') {
          return ['Rap', 'R&B', 'Pop', 'Electronic', 'Latin', 'Afrobeats'].includes(e.genre || '');
        }
        if (selectedRadioChart === 'Urban / Hip-Hop Airplay Top 30') {
          return ['Rap', 'R&B', 'Afrobeats'].includes(e.genre || '');
        }
        if (selectedRadioChart === 'Alternative Songs Airplay Top 25') {
          return ['Alternative', 'Rock', 'Indie'].includes(e.genre || '');
        }
        if (selectedRadioChart === 'Hot AC & AC (Adult Contemporary) Top 30') {
          return ['Pop', 'R&B', 'Rock', 'Country', 'Indie'].includes(e.genre || '');
        }
        return true;
      });

    const combined: RadioChartEntry[] = [
      ...userEntries,
      ...baseDraft.map(c => ({
        title: c.title,
        artistName: c.artistName,
        coverArt: resolveCover(c.artistName, c.title),
        spins: c.spins,
        spinGain: c.spinGain,
        stationsCount: c.stationsCount,
        audienceImpressions: c.audienceImpressions,
        peakRank: c.peakRank,
        weeksOnChart: c.weeksOnChart,
        lastWeekRank: c.lastWeekRank,
        isUser: false,
        rank: 0
      }))
    ];

    if (selectedRadioChart === 'Billboard Radio Songs (Overall Top 50)' || selectedRadioChart === 'Billboard Global Radio 100') {
      combined.sort((a, b) => b.audienceImpressions - a.audienceImpressions);
    } else {
      combined.sort((a, b) => b.spins - a.spins);
    }

    return combined.slice(0, limit).map((item, idx) => ({
      ...item,
      rank: idx + 1,
      peakRank: item.isUser ? idx + 1 : Math.min(item.peakRank, idx + 1),
      lastWeekRank: item.lastWeekRank || idx + 2
    }));
  }, [selectedRadioChart, releasedSingles, artist.activeAirplay, artist.name, artist.currentDay]);

  const filteredChartEntries = useMemo(() => {
    return computedRadioChartEntries.filter(entry => {
      if (filterUserOnly && !entry.isUser) return false;
      if (chartSearchQuery.trim()) {
        const q = chartSearchQuery.toLowerCase();
        return entry.title.toLowerCase().includes(q) || entry.artistName.toLowerCase().includes(q);
      }
      return true;
    });
  }, [computedRadioChartEntries, filterUserOnly, chartSearchQuery]);

  const activeSongStationCount = activeSendSong
    ? (artist.activeAirplay || []).filter(a => a.songId === activeSendSong.id).length
    : 0;

  const totalSendCost =
    impactOptions[impactTier].cost +
    (activeSendSong && activeSendSong.genre !== Genre.POP && enableCrossoverBridge ? 15000 : 0);

  return (
    <div className="h-full w-full bg-[#09090b] text-zinc-100 flex flex-col overflow-hidden select-none">
      {/* Mobile App Container */}
      <div className="flex-1 w-full max-w-[430px] mx-auto bg-[#0f0f13] flex flex-col relative overflow-hidden shadow-2xl border-x border-white/10">
        {/* Compact Sticky Mobile Top Bar (54px) */}
        <header className="h-[54px] px-3 flex items-center justify-between border-b border-white/10 bg-[#0f0f13]/95 backdrop-blur-md shrink-0 z-30">
          <button
            onClick={onBack}
            aria-label="Back"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-zinc-300 hover:text-white active:scale-95 transition-transform cursor-pointer"
          >
            <ArrowLeft size={21} />
          </button>

          <h1 className="text-base font-bold tracking-tight text-white truncate">Radio</h1>

          <div className="min-w-[44px] px-2 text-right">
            <span className="text-xs font-semibold text-zinc-400 tabular-nums whitespace-nowrap">
              ${formatNumber(artist.stats.money)}
            </span>
          </div>
        </header>

        {/* Main Scrollable Content Area */}
        <div className="flex-1 overflow-y-auto custom-scroll pb-24 px-4 pt-4 space-y-5">
          {/* ============================================================== */}
          {/* TAB 1: SEND TO RADIO (REAL-LIFE ARTIST WORKFLOW)                */}
          {/* ============================================================== */}
          {activeTab === 'send' && (
            <div className="space-y-5 animate-in fade-in duration-200">
              {/* Step 1: Pick Single */}
              <section className="space-y-2.5">
                <div className="flex items-baseline justify-between">
                  <h2 className="text-sm font-semibold text-white">1. Choose a Single</h2>
                  <span className="text-xs text-zinc-500 tabular-nums">
                    {releasedSingles.length} {releasedSingles.length === 1 ? 'single' : 'singles'}
                  </span>
                </div>

                {releasedSingles.length === 0 ? (
                  <div className="p-6 rounded-2xl bg-white/[0.03] border border-white/10 text-center space-y-2">
                    <Music size={26} className="mx-auto text-zinc-500" />
                    <p className="text-sm font-semibold text-white">No released singles yet</p>
                    <p className="text-xs text-zinc-400">
                      Release a single from the Release Portal first, then send it to radio here.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2 max-h-52 overflow-y-auto pr-0.5 custom-scroll">
                    {releasedSingles.map(song => {
                      const isSelected = activeSendSong?.id === song.id;
                      const stationCount = (artist.activeAirplay || []).filter(a => a.songId === song.id).length;
                      const cover = song.coverArt || getSongCoverArt(song);
                      return (
                        <button
                          key={song.id}
                          onClick={() => {
                            setSelectedSongId(song.id);
                            setSendFeedback(null);
                          }}
                          className={`w-full min-h-[60px] p-2.5 rounded-2xl border flex items-center gap-3 text-left transition-colors cursor-pointer ${
                            isSelected
                              ? 'bg-indigo-500/15 border-indigo-400/60'
                              : 'bg-white/[0.02] border-white/10 hover:bg-white/[0.04]'
                          }`}
                        >
                          <div className="w-11 h-11 rounded-xl bg-zinc-800 overflow-hidden shrink-0">
                            {cover ? (
                              <img src={cover} alt={song.title} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-zinc-500">
                                <Music size={18} />
                              </div>
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-semibold text-white truncate">{song.title}</p>
                            <p className="text-xs text-zinc-400 truncate tabular-nums">
                              {song.genre} · {formatNumber(song.streams || 0)} streams
                              {stationCount > 0 ? ` · ${stationCount} stations` : ''}
                            </p>
                          </div>
                          {isSelected && (
                            <div className="w-6 h-6 rounded-full bg-indigo-500 flex items-center justify-center text-white shrink-0">
                              <Check size={14} />
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </section>

              {activeSendSong && (
                <>
                  {/* Step 2: Radio Format & Plugger */}
                  <section className="space-y-3">
                    <div className="flex items-baseline justify-between">
                      <h2 className="text-sm font-semibold text-white">2. Radio Format & Team</h2>
                      <span className="text-xs text-zinc-500 tabular-nums">
                        {matchingStations.length} matching stations
                      </span>
                    </div>

                    {/* Horizontal Format Picker */}
                    <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
                      {(
                        [
                          { id: 'Auto', label: `Auto (${activeSendSong.genre})` },
                          { id: 'CHR/Pop', label: 'Pop / Top 40' },
                          { id: 'Rhythmic', label: 'Rhythmic' },
                          { id: 'Urban', label: 'Urban' },
                          { id: 'Country', label: 'Country' },
                          { id: 'Alternative', label: 'Alt / Rock' },
                          { id: 'AC', label: 'Hot AC' }
                        ] as const
                      ).map(fmt => (
                        <button
                          key={fmt.id}
                          onClick={() => setSelectedFormat(fmt.id)}
                          className={`min-h-[44px] px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                            selectedFormat === fmt.id
                              ? 'bg-white text-black border-white'
                              : 'bg-white/[0.03] text-zinc-300 border-white/10 hover:bg-white/[0.06]'
                          }`}
                        >
                          {fmt.label}
                        </button>
                      ))}
                    </div>

                    {/* Optional Crossover Toggle for non-Pop songs */}
                    {activeSendSong.genre !== Genre.POP && (
                      <button
                        type="button"
                        onClick={() => setEnableCrossoverBridge(!enableCrossoverBridge)}
                        className={`w-full min-h-[52px] p-3.5 rounded-2xl border flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
                          enableCrossoverBridge
                            ? 'bg-indigo-500/15 border-indigo-400/60'
                            : 'bg-white/[0.02] border-white/10 hover:bg-white/[0.04]'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-white">Pop Crossover Push (+$15K)</p>
                          <p className="text-[11px] text-zinc-400">
                            Pitch {activeSendSong.genre} directly to Top 40 Pop stations
                          </p>
                        </div>
                        <span className="text-xs font-semibold text-indigo-300 shrink-0">
                          {enableCrossoverBridge ? 'Included' : 'Add'}
                        </span>
                      </button>
                    )}

                    {/* Radio Plugger Row */}
                    <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/10 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-zinc-800 border border-white/10 flex items-center justify-center text-xs font-bold text-zinc-200 shrink-0">
                          {activePromoter ? activePromoter.initials : '—'}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-white truncate">
                            {activePromoter ? activePromoter.name : 'No Radio Plugger'}
                          </p>
                          <p className="text-[11px] text-zinc-400 truncate tabular-nums">
                            {activePromoter
                              ? `${activePromoter.maxTier} · +${Math.round(activePromoter.pitchBonus * 100)}% add odds`
                              : 'Hire a plugger to boost station adds'}
                          </p>
                        </div>
                      </div>
                      <button
                        onClick={() => {
                          setPromoterNotice(null);
                          setShowPromoterSheet(true);
                        }}
                        className="min-h-[44px] px-3.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-white shrink-0 cursor-pointer"
                      >
                        Change
                      </button>
                    </div>
                  </section>

                  {/* Step 3: Impact Level & Send */}
                  <section className="space-y-3">
                    <h2 className="text-sm font-semibold text-white">3. Servicing Budget</h2>
                    <div className="grid grid-cols-2 gap-2.5">
                      {(['Standard', 'Regional', 'National', 'Global'] as const).map(tier => {
                        const info = impactOptions[tier];
                        const isSelected = impactTier === tier;
                        return (
                          <button
                            key={tier}
                            onClick={() => setImpactTier(tier)}
                            className={`min-h-[68px] p-3 rounded-2xl border text-left transition-colors cursor-pointer flex flex-col justify-between ${
                              isSelected
                                ? 'bg-indigo-500/15 border-indigo-400/60'
                                : 'bg-white/[0.02] border-white/10 hover:bg-white/[0.04]'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1">
                              <span className="text-xs font-semibold text-white">{tier}</span>
                              <span className="text-xs font-semibold text-indigo-300 tabular-nums">
                                {info.cost === 0 ? 'Free' : `$${formatNumber(info.cost)}`}
                              </span>
                            </div>
                            <p className="text-[11px] text-zinc-400 leading-tight mt-1">
                              {tier === 'Standard'
                                ? 'Base PD servicing'
                                : tier === 'Regional'
                                ? '+25% add odds'
                                : tier === 'National'
                                ? '+50% · Medium start'
                                : '+80% · Heavy start'}
                            </p>
                          </button>
                        );
                      })}
                    </div>

                    {sendFeedback && (
                      <div
                        className={`p-3.5 rounded-2xl border text-xs font-medium flex items-start gap-2.5 ${
                          sendFeedback.ok
                            ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                            : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                        }`}
                      >
                        {sendFeedback.ok ? (
                          <CheckCircle2 size={16} className="shrink-0 mt-0.5" />
                        ) : (
                          <AlertTriangle size={16} className="shrink-0 mt-0.5" />
                        )}
                        <span>{sendFeedback.text}</span>
                      </div>
                    )}

                    {/* Primary Servicing CTA */}
                    <button
                      onClick={handleSendTuesdayAdds}
                      disabled={isSendingAddDay}
                      className="w-full min-h-[50px] px-4 rounded-2xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-lg shadow-indigo-600/20 active:scale-[0.99] transition-all cursor-pointer"
                    >
                      {isSendingAddDay ? (
                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      ) : (
                        <Send size={17} />
                      )}
                      <span>
                        {isSendingAddDay
                          ? 'Sending to Program Directors...'
                          : totalSendCost > 0
                          ? `Send for Tuesday Adds ($${formatNumber(totalSendCost)})`
                          : 'Send for Tuesday Adds (Free)'}
                      </span>
                    </button>

                    <p className="text-[11px] text-zinc-500 text-center tabular-nums">
                      Currently playing on {activeSongStationCount} {activeSongStationCount === 1 ? 'station' : 'stations'}
                    </p>
                  </section>

                  {/* Recent Add Day Results */}
                  {addDayLogs.length > 0 && (
                    <section className="space-y-2.5 pt-2 border-t border-white/10">
                      <div className="flex items-center justify-between">
                        <h3 className="text-xs font-semibold text-zinc-300">Latest Program Director Decisions</h3>
                        <button
                          onClick={() => setAddDayLogs([])}
                          className="text-xs text-zinc-500 hover:text-zinc-300 min-h-[32px] px-2 cursor-pointer"
                        >
                          Clear
                        </button>
                      </div>
                      <div className="space-y-2">
                        {addDayLogs.slice(0, 6).map(entry => {
                          const isAdded = entry.decision.startsWith('ADDED');
                          const tierText =
                            entry.decision === 'ADDED_POWER'
                              ? 'Power'
                              : entry.decision === 'ADDED_HEAVY'
                              ? 'Heavy'
                              : entry.decision === 'ADDED_MEDIUM'
                              ? 'Medium'
                              : entry.decision === 'ADDED_LIGHT'
                              ? 'Light'
                              : 'Passed';
                          return (
                            <div
                              key={entry.id}
                              className="p-3 rounded-2xl bg-white/[0.02] border border-white/10 flex items-center justify-between gap-3"
                            >
                              <div className="min-w-0">
                                <p className="text-xs font-semibold text-white truncate">{entry.stationName}</p>
                                <p className="text-[11px] text-zinc-400 truncate">
                                  {entry.format} · {entry.pdNote}
                                </p>
                              </div>
                              <span
                                className={`text-xs font-semibold shrink-0 ${
                                  isAdded ? 'text-emerald-400' : 'text-zinc-500'
                                }`}
                              >
                                {isAdded ? `Added (${tierText})` : 'Passed'}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </section>
                  )}

                  {/* Optional Direct Station Pitching */}
                  <section className="pt-2 border-t border-white/10">
                    <button
                      onClick={() => setShowStationPicker(!showStationPicker)}
                      className="w-full min-h-[46px] px-3.5 rounded-2xl bg-white/[0.02] hover:bg-white/[0.05] border border-white/10 flex items-center justify-between text-xs font-semibold text-zinc-200 cursor-pointer"
                    >
                      <span>Pick Specific Stations ({matchingStations.length})</span>
                      <ChevronDown
                        size={16}
                        className={`text-zinc-400 transition-transform ${showStationPicker ? 'rotate-180' : ''}`}
                      />
                    </button>

                    {showStationPicker && (
                      <div className="mt-3 space-y-3">
                        <div className="relative">
                          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500" />
                          <input
                            type="text"
                            value={stationSearch}
                            onChange={e => setStationSearch(e.target.value)}
                            placeholder="Search station, city, or country..."
                            className="w-full min-h-[44px] bg-black/50 border border-white/10 rounded-xl pl-9 pr-8 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-indigo-500"
                          />
                          {stationSearch && (
                            <button
                              onClick={() => setStationSearch('')}
                              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white p-1 cursor-pointer"
                            >
                              <X size={14} />
                            </button>
                          )}
                        </div>

                        <div className="space-y-2 max-h-72 overflow-y-auto pr-0.5 custom-scroll">
                          {matchingStations.map(st => {
                            const isPlaying = (artist.activeAirplay || []).some(
                              a => a.stationId === st.id && a.songId === activeSendSong.id
                            );
                            const isThisPitching = pitchingStationId === st.id;
                            return (
                              <div
                                key={st.id}
                                className="p-3 rounded-2xl bg-white/[0.02] border border-white/10 flex items-center justify-between gap-3"
                              >
                                <div className="min-w-0 flex-1">
                                  <p className="text-xs font-semibold text-white truncate">{st.name}</p>
                                  <p className="text-[11px] text-zinc-400 truncate tabular-nums">
                                    {st.format} · {st.country} · {formatNumber(st.audienceReach)} reach
                                  </p>
                                </div>
                                {isPlaying ? (
                                  <span className="text-xs font-semibold text-emerald-400 shrink-0 px-2">
                                    On Air
                                  </span>
                                ) : (
                                  <button
                                    onClick={() => handlePitchSingleStation(st.id)}
                                    disabled={pitchingStationId !== null}
                                    className="min-h-[40px] px-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-xs font-semibold text-white shrink-0 cursor-pointer"
                                  >
                                    {isThisPitching ? '...' : 'Pitch'}
                                  </button>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </section>
                </>
              )}
            </div>
          )}

          {/* ============================================================== */}
          {/* TAB 2: ON AIR (LIVE STATIONS, CALLOUTS & DAYPARTS)              */}
          {/* ============================================================== */}
          {activeTab === 'onair' && (
            <div className="space-y-5 animate-in fade-in duration-200">
              {/* Top 2x2 Summary Strip */}
              <div className="grid grid-cols-2 gap-2.5">
                <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/10">
                  <p className="text-[11px] text-zinc-400">Total Radio Spins</p>
                  <p className="text-xl font-bold text-white tabular-nums mt-0.5">{formatNumber(totalWeeklySpins)}</p>
                </div>
                <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/10">
                  <p className="text-[11px] text-zinc-400">Active Stations</p>
                  <p className="text-xl font-bold text-emerald-400 tabular-nums mt-0.5">
                    {(artist.activeAirplay || []).length}
                  </p>
                </div>
                <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/10">
                  <p className="text-[11px] text-zinc-400">Audience Reach</p>
                  <p className="text-xl font-bold text-white tabular-nums mt-0.5">{formatNumber(totalAudienceReach)}</p>
                </div>
                <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/10">
                  <p className="text-[11px] text-zinc-400">Radio Plugger</p>
                  <p className="text-sm font-bold text-indigo-300 truncate mt-1.5">
                    {activePromoter ? activePromoter.name : 'None'}
                  </p>
                </div>
              </div>

              {/* Active Corporate Deals */}
              {(artist.corporateRadioDeals || []).filter(d => d.daysLeft > 0).length > 0 && (
                <section className="space-y-2">
                  <h2 className="text-sm font-semibold text-white">Active Network Packages</h2>
                  <div className="space-y-2">
                    {(artist.corporateRadioDeals || [])
                      .filter(d => d.daysLeft > 0)
                      .map(deal => (
                        <div
                          key={deal.id}
                          className="p-3.5 rounded-2xl bg-indigo-500/10 border border-indigo-400/30 flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-white truncate">{deal.title}</p>
                            <p className="text-[11px] text-zinc-300 truncate">
                              {deal.songTitle} · {deal.spinsBoostMultiplier}x spins
                            </p>
                          </div>
                          <span className="text-xs font-semibold text-emerald-400 tabular-nums shrink-0">
                            {deal.daysLeft}d left
                          </span>
                        </div>
                      ))}
                  </div>
                </section>
              )}

              {mediabaseSongs.length === 0 ? (
                <div className="p-8 rounded-2xl bg-white/[0.02] border border-white/10 text-center space-y-3">
                  <RadioIcon size={28} className="mx-auto text-zinc-500" />
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-white">No singles on radio yet</p>
                    <p className="text-xs text-zinc-400">
                      Send a single to Program Directors to start building daily spins and audience impressions.
                    </p>
                  </div>
                  <button
                    onClick={() => setActiveTab('send')}
                    className="min-h-[44px] px-5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white cursor-pointer"
                  >
                    Send a Single to Radio
                  </button>
                </div>
              ) : (
                <>
                  {/* Song Switcher if multiple songs have radio activity */}
                  {mediabaseSongs.length > 1 && (
                    <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
                      {mediabaseSongs.map(entry => {
                        const isSelected = activeOnAirEntry?.song.id === entry.song.id;
                        return (
                          <button
                            key={entry.song.id}
                            onClick={() => setSelectedOnAirSongId(entry.song.id)}
                            className={`min-h-[44px] px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                              isSelected
                                ? 'bg-white text-black border-white'
                                : 'bg-white/[0.03] text-zinc-300 border-white/10 hover:bg-white/[0.06]'
                            }`}
                          >
                            {entry.song.title}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {activeOnAirEntry && (
                    <>
                      {/* Selected Song Summary & Listener Callout Research */}
                      <section className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 space-y-4">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 rounded-xl bg-zinc-800 overflow-hidden shrink-0">
                            <img
                              src={activeOnAirEntry.song.coverArt || getSongCoverArt(activeOnAirEntry.song)}
                              alt={activeOnAirEntry.song.title}
                              className="w-full h-full object-cover"
                              referrerPolicy="no-referrer"
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-bold text-white truncate">{activeOnAirEntry.song.title}</p>
                            <p className="text-xs text-zinc-400 tabular-nums">
                              {formatNumber(activeOnAirEntry.currentWeekSpins)} wk spins · {formatNumber(activeOnAirEntry.weeklyAudience)} audience
                            </p>
                          </div>
                          <span
                            className={`text-xs font-semibold tabular-nums shrink-0 ${
                              activeOnAirEntry.spinChange >= 0 ? 'text-emerald-400' : 'text-rose-400'
                            }`}
                          >
                            {activeOnAirEntry.spinChange >= 0 ? `+${activeOnAirEntry.spinChange}` : activeOnAirEntry.spinChange}
                          </span>
                        </div>

                        {/* Callout Bars */}
                        <div className="space-y-2.5 pt-2 border-t border-white/10">
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-zinc-300 font-medium">Positive Callout</span>
                            <span className="text-emerald-400 font-semibold tabular-nums">{calloutScores.positive}%</span>
                          </div>
                          <div className="h-2 bg-black/50 rounded-full overflow-hidden">
                            <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${calloutScores.positive}%` }} />
                          </div>

                          <div className="flex items-center justify-between text-xs pt-1">
                            <span className="text-zinc-300 font-medium">Listener Burnout</span>
                            <span className="text-amber-400 font-semibold tabular-nums">{calloutScores.burnout}%</span>
                          </div>
                          <div className="h-2 bg-black/50 rounded-full overflow-hidden">
                            <div className="h-full bg-amber-500 rounded-full" style={{ width: `${calloutScores.burnout}%` }} />
                          </div>

                          <div className="flex items-center justify-between text-xs pt-1">
                            <span className="text-zinc-300 font-medium">Negative Response</span>
                            <span className="text-rose-400 font-semibold tabular-nums">{calloutScores.negative}%</span>
                          </div>
                          <div className="h-2 bg-black/50 rounded-full overflow-hidden">
                            <div className="h-full bg-rose-500 rounded-full" style={{ width: `${calloutScores.negative}%` }} />
                          </div>
                        </div>

                        <p className="text-xs text-zinc-400 leading-relaxed pt-1">{calloutScores.advice}</p>
                      </section>

                      {/* 24-Hour Daypart Breakdown */}
                      <section className="space-y-2">
                        <h3 className="text-sm font-semibold text-white">Daypart Spins</h3>
                        <div className="grid grid-cols-2 gap-2.5">
                          <div className="p-3 rounded-2xl bg-white/[0.02] border border-white/10 flex items-center justify-between">
                            <div>
                              <p className="text-xs font-semibold text-white flex items-center gap-1.5">
                                <Sunrise size={13} className="text-amber-400" /> Morning
                              </p>
                              <p className="text-[11px] text-zinc-500">6am–10am</p>
                            </div>
                            <span className="text-sm font-bold text-white tabular-nums">
                              {formatNumber(Math.round((activeOnAirEntry.song.radioSpins || 0) * 0.32))}
                            </span>
                          </div>
                          <div className="p-3 rounded-2xl bg-white/[0.02] border border-white/10 flex items-center justify-between">
                            <div>
                              <p className="text-xs font-semibold text-white flex items-center gap-1.5">
                                <Sun size={13} className="text-yellow-400" /> Midday
                              </p>
                              <p className="text-[11px] text-zinc-500">10am–3pm</p>
                            </div>
                            <span className="text-sm font-bold text-white tabular-nums">
                              {formatNumber(Math.round((activeOnAirEntry.song.radioSpins || 0) * 0.24))}
                            </span>
                          </div>
                          <div className="p-3 rounded-2xl bg-white/[0.02] border border-white/10 flex items-center justify-between">
                            <div>
                              <p className="text-xs font-semibold text-white flex items-center gap-1.5">
                                <Sunset size={13} className="text-rose-400" /> Afternoon
                              </p>
                              <p className="text-[11px] text-zinc-500">3pm–7pm</p>
                            </div>
                            <span className="text-sm font-bold text-white tabular-nums">
                              {formatNumber(Math.round((activeOnAirEntry.song.radioSpins || 0) * 0.34))}
                            </span>
                          </div>
                          <div className="p-3 rounded-2xl bg-white/[0.02] border border-white/10 flex items-center justify-between">
                            <div>
                              <p className="text-xs font-semibold text-white flex items-center gap-1.5">
                                <Moon size={13} className="text-indigo-400" /> Overnight
                              </p>
                              <p className="text-[11px] text-zinc-500">7pm–6am</p>
                            </div>
                            <span className="text-sm font-bold text-white tabular-nums">
                              {formatNumber(Math.round((activeOnAirEntry.song.radioSpins || 0) * 0.10))}
                            </span>
                          </div>
                        </div>
                      </section>

                      {/* Stations Spinning This Track */}
                      <section className="space-y-2.5">
                        <div className="flex items-baseline justify-between">
                          <h3 className="text-sm font-semibold text-white">Stations On Air</h3>
                          <span className="text-xs text-zinc-500 tabular-nums">
                            {activeOnAirEntry.activeAir.length} active
                          </span>
                        </div>

                        {activeOnAirEntry.activeAir.length === 0 ? (
                          <p className="text-xs text-zinc-500 py-3">
                            Catalog spins recorded, but no stations are currently rotating this track.
                          </p>
                        ) : (
                          <div className="space-y-2">
                            {activeOnAirEntry.activeAir.map(air => {
                              const station = RADIO_STATIONS.find(s => s.id === air.stationId);
                              return (
                                <div
                                  key={`${air.stationId}-${air.songId}`}
                                  className="p-3.5 rounded-2xl bg-white/[0.02] border border-white/10 flex items-center justify-between gap-3"
                                >
                                  <div className="min-w-0 flex-1">
                                    <p className="text-xs font-semibold text-white truncate">
                                      {station?.name || air.stationId}
                                    </p>
                                    <p className="text-[11px] text-zinc-400 truncate tabular-nums">
                                      {air.rotation} · {air.totalSpins.toLocaleString()} spins · {formatNumber(station?.audienceReach || 0)} reach
                                      {air.isExclusivePremiere ? ` · Premiere (${air.exclusivePremiereDaysLeft}d)` : ''}
                                    </p>
                                  </div>
                                  <button
                                    onClick={() => handlePullTrack(air.stationId, air.songId)}
                                    className="min-h-[40px] px-3 rounded-xl border border-rose-500/30 text-rose-400 hover:bg-rose-500/10 text-xs font-semibold shrink-0 cursor-pointer"
                                  >
                                    Pull
                                  </button>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </section>
                    </>
                  )}
                </>
              )}
            </div>
          )}

          {/* ============================================================== */}
          {/* TAB 3: RADIO CHARTS (MOBILE-FIRST LEADERBOARD)                 */}
          {/* ============================================================== */}
          {activeTab === 'charts' && (
            <div className="space-y-4 animate-in fade-in duration-200">
              {/* Horizontal Chart Switcher */}
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
                {(Object.keys(radioChartsConfig) as RadioChartType[]).map(chartKey => {
                  const active = selectedRadioChart === chartKey;
                  return (
                    <button
                      key={chartKey}
                      onClick={() => setSelectedRadioChart(chartKey)}
                      className={`min-h-[44px] px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                        active
                          ? 'bg-white text-black border-white'
                          : 'bg-white/[0.03] text-zinc-300 border-white/10 hover:bg-white/[0.06]'
                      }`}
                    >
                      {radioChartsConfig[chartKey].shortLabel}
                    </button>
                  );
                })}
              </div>

              <div className="space-y-0.5">
                <h2 className="text-base font-bold text-white">{selectedRadioChart}</h2>
                <p className="text-xs text-zinc-400">{radioChartsConfig[selectedRadioChart].description}</p>
              </div>

              {/* Search & My Songs Filter */}
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500" />
                  <input
                    type="text"
                    value={chartSearchQuery}
                    onChange={e => setChartSearchQuery(e.target.value)}
                    placeholder="Search song or artist..."
                    className="w-full min-h-[44px] bg-black/50 border border-white/10 rounded-xl pl-9 pr-8 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-indigo-500"
                  />
                  {chartSearchQuery && (
                    <button
                      onClick={() => setChartSearchQuery('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white p-1 cursor-pointer"
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>
                <button
                  onClick={() => setFilterUserOnly(!filterUserOnly)}
                  className={`min-h-[44px] px-3.5 rounded-xl text-xs font-semibold border whitespace-nowrap shrink-0 cursor-pointer ${
                    filterUserOnly
                      ? 'bg-amber-500/20 border-amber-400/60 text-amber-300'
                      : 'bg-white/[0.03] border-white/10 text-zinc-300'
                  }`}
                >
                  My Songs
                </button>
              </div>

              {/* Mobile Chart List */}
              <div className="divide-y divide-white/10 border-t border-b border-white/10">
                {filteredChartEntries.length === 0 ? (
                  <div className="py-12 text-center space-y-2">
                    <p className="text-sm font-semibold text-white">No matching songs on this chart</p>
                    <p className="text-xs text-zinc-400">
                      {filterUserOnly
                        ? 'Send a single to radio in this format to enter the chart.'
                        : 'Try clearing your search filter.'}
                    </p>
                  </div>
                ) : (
                  filteredChartEntries.map(entry => {
                    const moveDiff = (entry.lastWeekRank || entry.rank + 1) - entry.rank;
                    return (
                      <button
                        key={`${entry.rank}-${entry.title}-${entry.artistName}`}
                        onClick={() => setSelectedChartEntry(entry)}
                        className={`w-full min-h-[64px] py-2.5 px-2 flex items-center gap-3 text-left transition-colors cursor-pointer ${
                          entry.isUser ? 'bg-amber-500/10 hover:bg-amber-500/15' : 'hover:bg-white/[0.03]'
                        }`}
                      >
                        {/* Rank & Move */}
                        <div className="w-9 text-center shrink-0">
                          <p
                            className={`text-sm font-bold tabular-nums ${
                              entry.rank === 1 ? 'text-amber-400' : entry.isUser ? 'text-amber-300' : 'text-white'
                            }`}
                          >
                            {entry.rank}
                          </p>
                          <p className="text-[10px] font-semibold tabular-nums flex items-center justify-center gap-0.5">
                            {moveDiff > 0 ? (
                              <span className="text-emerald-400 flex items-center">
                                <TrendingUp size={10} /> {moveDiff}
                              </span>
                            ) : moveDiff < 0 ? (
                              <span className="text-rose-400 flex items-center">
                                <TrendingDown size={10} /> {Math.abs(moveDiff)}
                              </span>
                            ) : (
                              <span className="text-zinc-500">—</span>
                            )}
                          </p>
                        </div>

                        {/* Cover */}
                        <div className="w-11 h-11 rounded-lg bg-zinc-800 overflow-hidden shrink-0">
                          <img
                            src={entry.coverArt}
                            alt={entry.title}
                            className="w-full h-full object-cover"
                            referrerPolicy="no-referrer"
                          />
                        </div>

                        {/* Title & Artist */}
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold text-white truncate">
                            {entry.title}
                            {entry.isUser && <span className="text-amber-400 text-xs ml-1.5">· You</span>}
                          </p>
                          <p className="text-xs text-zinc-400 truncate">{entry.artistName}</p>
                        </div>

                        {/* Spins & Audience */}
                        <div className="text-right shrink-0 tabular-nums">
                          <p className="text-xs font-bold text-white">{formatNumber(entry.spins)} spins</p>
                          <p className="text-[11px] text-zinc-400">{entry.audienceImpressions}M aud</p>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* TAB 4: PROMO (PREMIERES, NETWORK DEALS, COUNTDOWNS, TOUR)      */}
          {/* ============================================================== */}
          {activeTab === 'promo' && (
            <div className="space-y-5 animate-in fade-in duration-200">
              {/* Sub-mode Segmented Control */}
              <div className="grid grid-cols-3 gap-1 p-1 rounded-2xl bg-white/[0.04] border border-white/10">
                {(
                  [
                    { id: 'premiere', label: 'Premiere' },
                    { id: 'deals', label: 'Deals & Shows' },
                    { id: 'tour', label: 'Radio Tour' }
                  ] as const
                ).map(item => (
                  <button
                    key={item.id}
                    onClick={() => {
                      setPromoSubTab(item.id);
                      setPremiereResult(null);
                      setDealsResult(null);
                      if (item.id !== 'tour') setInterviewStep(-1);
                    }}
                    className={`min-h-[42px] rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      promoSubTab === item.id ? 'bg-indigo-600 text-white' : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              {/* SUBTAB A: WORLD PREMIERE */}
              {promoSubTab === 'premiere' && (
                <div className="space-y-4">
                  <div className="space-y-1">
                    <h2 className="text-base font-bold text-white">48-Hour World Premiere</h2>
                    <p className="text-xs text-zinc-400">
                      Lock an exclusive first-play premiere on a major network for a new or scheduled single to open in Power Rotation.
                    </p>
                  </div>

                  {eligiblePremiereSongs.length === 0 ? (
                    <div className="p-6 rounded-2xl bg-white/[0.02] border border-white/10 text-center space-y-2">
                      <Star size={24} className="mx-auto text-zinc-500" />
                      <p className="text-sm font-semibold text-white">No eligible new singles</p>
                      <p className="text-xs text-zinc-400">
                        Only scheduled singles or brand-new day-one singles can book a World Premiere.
                      </p>
                    </div>
                  ) : (
                    <>
                      <div className="space-y-2">
                        <p className="text-xs font-semibold text-zinc-300">Select Qualifying Single</p>
                        <div className="space-y-2 max-h-44 overflow-y-auto custom-scroll">
                          {eligiblePremiereSongs.map(s => (
                            <button
                              key={s.id}
                              onClick={() => setSelectedPremiereSongId(s.id)}
                              className={`w-full min-h-[54px] p-2.5 rounded-2xl border flex items-center gap-3 text-left cursor-pointer ${
                                selectedPremiereSongId === s.id
                                  ? 'border-amber-400/60 bg-amber-500/15'
                                  : 'border-white/10 bg-white/[0.02]'
                              }`}
                            >
                              <div className="w-10 h-10 rounded-lg bg-zinc-800 overflow-hidden shrink-0">
                                {s.coverArt && <img src={s.coverArt} alt={s.title} className="w-full h-full object-cover" referrerPolicy="no-referrer" />}
                              </div>
                              <div className="min-w-0 flex-1">
                                <p className="text-xs font-semibold text-white truncate">{s.title}</p>
                                <p className="text-[11px] text-zinc-400">
                                  {s.genre} · {s.status === 'Scheduled' ? 'Upcoming' : 'Day-One Single'}
                                </p>
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="space-y-2">
                        <p className="text-xs font-semibold text-zinc-300">Select Flagship Partner</p>
                        <div className="space-y-2 max-h-48 overflow-y-auto custom-scroll">
                          {RADIO_STATIONS.filter(st => {
                            if (st.tier !== 'National' && st.tier !== 'Global') return false;
                            const song = eligiblePremiereSongs.find(sg => sg.id === selectedPremiereSongId);
                            if (song && !st.genreFocus.includes(song.genre)) return false;
                            return true;
                          }).map(st => (
                            <button
                              key={st.id}
                              onClick={() => setSelectedPremiereStationId(st.id)}
                              className={`w-full min-h-[52px] p-3 rounded-2xl border flex items-center justify-between text-left cursor-pointer ${
                                selectedPremiereStationId === st.id
                                  ? 'border-amber-400/60 bg-amber-500/15'
                                  : 'border-white/10 bg-white/[0.02]'
                              }`}
                            >
                              <div className="min-w-0">
                                <p className="text-xs font-semibold text-white truncate">{st.name}</p>
                                <p className="text-[11px] text-zinc-400 truncate tabular-nums">
                                  {st.format} · {formatNumber(st.audienceReach)} reach
                                </p>
                              </div>
                              {selectedPremiereStationId === st.id && <Check size={16} className="text-amber-400 shrink-0" />}
                            </button>
                          ))}
                        </div>
                      </div>

                      {premiereResult && (
                        <div
                          className={`p-3.5 rounded-2xl border text-xs font-medium ${
                            premiereResult.ok
                              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                              : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                          }`}
                        >
                          {premiereResult.text}
                        </div>
                      )}

                      <button
                        onClick={handleProposePremiere}
                        disabled={!selectedPremiereSongId || !selectedPremiereStationId}
                        className="w-full min-h-[48px] rounded-2xl bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-black font-semibold text-sm cursor-pointer"
                      >
                        Offer 48-Hour Premiere Exclusive
                      </button>
                    </>
                  )}
                </div>
              )}

              {/* SUBTAB B: NETWORK DEALS & SYNDICATED COUNTDOWNS */}
              {promoSubTab === 'deals' && (
                <div className="space-y-5">
                  {/* Single Selector */}
                  <div className="space-y-2">
                    <p className="text-xs font-semibold text-zinc-300">Single for Campaign</p>
                    {allReleasedSongs.length === 0 ? (
                      <p className="text-xs text-zinc-500">Release a song first to sign network deals or countdown placements.</p>
                    ) : (
                      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
                        {allReleasedSongs.map(s => (
                          <button
                            key={s.id}
                            onClick={() => {
                              setSelectedDealsSongId(s.id);
                              setDealsResult(null);
                            }}
                            className={`min-h-[44px] px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 border cursor-pointer ${
                              (selectedDealsSongId || allReleasedSongs[0]?.id) === s.id
                                ? 'bg-white text-black border-white'
                                : 'bg-white/[0.03] text-zinc-300 border-white/10'
                            }`}
                          >
                            {s.title}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {dealsResult && (
                    <div
                      className={`p-3.5 rounded-2xl border text-xs font-medium ${
                        dealsResult.ok
                          ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                          : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                      }`}
                    >
                      {dealsResult.text}
                    </div>
                  )}

                  {/* Corporate Syndication Deals */}
                  <section className="space-y-2.5">
                    <h3 className="text-sm font-semibold text-white">Network Syndication Deals</h3>
                    <div className="space-y-2.5">
                      {CORPORATE_DEALS.map(deal => (
                        <div
                          key={deal.dealType}
                          className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 space-y-3"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="text-sm font-bold text-white">{deal.title}</p>
                              <p className="text-xs text-zinc-400 tabular-nums">
                                {deal.provider} · {deal.stationsCount}+ stations · {deal.durationDays}d ({deal.spinsBoostMultiplier}x)
                              </p>
                            </div>
                            <span className="text-xs font-bold text-white tabular-nums shrink-0">
                              ${formatNumber(deal.cost)}
                            </span>
                          </div>
                          <p className="text-xs text-zinc-400 leading-relaxed">{deal.description}</p>
                          <button
                            onClick={() => handleSignCorporateDeal(deal)}
                            disabled={allReleasedSongs.length === 0}
                            className="w-full min-h-[44px] rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-40 text-white text-xs font-semibold cursor-pointer"
                          >
                            Sign {deal.dealType}
                          </button>
                        </div>
                      ))}
                    </div>
                  </section>

                  {/* Syndicated Countdown Shows */}
                  <section className="space-y-2.5 pt-2 border-t border-white/10">
                    <h3 className="text-sm font-semibold text-white">Syndicated Countdown Shows</h3>
                    <div className="space-y-2.5">
                      {SYNDICATED_COUNTDOWNS.map(show => (
                        <div
                          key={show.id}
                          className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 space-y-3"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="text-sm font-bold text-white">{show.title}</p>
                              <p className="text-xs text-zinc-400 tabular-nums">
                                Hosted by {show.host} · {formatNumber(show.reach)} reach
                              </p>
                            </div>
                            <span className="text-xs font-bold text-indigo-300 tabular-nums shrink-0">
                              ${formatNumber(show.entryFee)}
                            </span>
                          </div>
                          <p className="text-xs text-zinc-400 leading-relaxed">{show.description}</p>
                          <button
                            onClick={() => handlePitchCountdownShow(show)}
                            disabled={allReleasedSongs.length === 0}
                            className="w-full min-h-[44px] rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white text-xs font-semibold cursor-pointer"
                          >
                            Submit to {show.title}
                          </button>
                        </div>
                      ))}
                    </div>
                  </section>
                </div>
              )}

              {/* SUBTAB C: RADIO INTERVIEW TOUR */}
              {promoSubTab === 'tour' && (
                <div className="space-y-4">
                  {interviewStep === -1 ? (
                    <>
                      <div className="space-y-1">
                        <h2 className="text-base font-bold text-white">Live Radio Interview Tour</h2>
                        <p className="text-xs text-zinc-400">
                          Visit a flagship station ($15K travel budget) to boost station relations, gain followers, and improve callout scores.
                        </p>
                      </div>

                      {tourCooldownDaysLeft > 0 ? (
                        <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-xs font-medium text-rose-300 flex items-center gap-2.5">
                          <AlertTriangle size={16} className="shrink-0" />
                          <span>Media team resting — next interview tour unlocks in {tourCooldownDaysLeft} days.</span>
                        </div>
                      ) : artist.stats.money < 15000 ? (
                        <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-xs font-medium text-rose-300 flex items-center gap-2.5">
                          <AlertTriangle size={16} className="shrink-0" />
                          <span>You need at least $15,000 for travel and booking fees.</span>
                        </div>
                      ) : releasedSingles.length === 0 ? (
                        <div className="p-6 rounded-2xl bg-white/[0.02] border border-white/10 text-center">
                          <p className="text-xs text-zinc-400">Release a single before booking a radio interview tour.</p>
                        </div>
                      ) : (
                        <>
                          {/* Single Selector */}
                          <div className="space-y-2">
                            <p className="text-xs font-semibold text-zinc-300">Single to Promote</p>
                            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
                              {releasedSingles.map(s => (
                                <button
                                  key={s.id}
                                  onClick={() => setTourSongId(s.id)}
                                  className={`min-h-[44px] px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 border cursor-pointer ${
                                    (tourSongId || releasedSingles[0]?.id) === s.id
                                      ? 'bg-white text-black border-white'
                                      : 'bg-white/[0.03] text-zinc-300 border-white/10'
                                  }`}
                                >
                                  {s.title}
                                </button>
                              ))}
                            </div>
                          </div>

                          {/* Flagship Stations */}
                          <div className="space-y-2">
                            <p className="text-xs font-semibold text-zinc-300">Choose Flagship Station</p>
                            <div className="space-y-2 max-h-72 overflow-y-auto custom-scroll">
                              {TOUR_STATIONS.map(st => {
                                const rel = stationRelationships[st.id] || 50;
                                const locked = artist.stats.monthlyListeners < st.minStreamsRequired;
                                const chosenSong = releasedSingles.find(s => s.id === (tourSongId || releasedSingles[0]?.id));
                                const genreMatch = chosenSong ? st.genreFocus.includes(chosenSong.genre) : true;
                                const disabled = locked || !genreMatch;

                                return (
                                  <button
                                    key={st.id}
                                    disabled={disabled}
                                    onClick={() => setSelectedTourStationId(st.id)}
                                    className={`w-full min-h-[58px] p-3 rounded-2xl border flex items-center justify-between gap-3 text-left transition-colors ${
                                      disabled
                                        ? 'opacity-40 bg-white/[0.01] border-white/5 cursor-not-allowed'
                                        : selectedTourStationId === st.id
                                        ? 'border-indigo-400/60 bg-indigo-500/15 cursor-pointer'
                                        : 'border-white/10 bg-white/[0.02] hover:bg-white/[0.04] cursor-pointer'
                                    }`}
                                  >
                                    <div className="min-w-0 flex-1">
                                      <p className="text-xs font-semibold text-white truncate">{st.name}</p>
                                      <p className="text-[11px] text-zinc-400 truncate tabular-nums">
                                        {st.tier} · {formatNumber(st.audienceReach)} reach · {rel}% relation
                                      </p>
                                    </div>
                                    <span className="text-[11px] text-zinc-400 shrink-0">
                                      {locked
                                        ? `Need ${formatNumber(st.minStreamsRequired)}`
                                        : !genreMatch
                                        ? 'Genre mismatch'
                                        : selectedTourStationId === st.id
                                        ? 'Selected'
                                        : 'Select'}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                          <button
                            disabled={!selectedTourStationId}
                            onClick={() => {
                              const songToUse = tourSongId || releasedSingles[0]?.id;
                              if (!songToUse || !selectedTourStationId) return;
                              setTourSongId(songToUse);
                              onUpdateArtist({
                                ...artist,
                                stats: { ...artist.stats, money: artist.stats.money - 15000 }
                              });
                              startInterviewTour(selectedTourStationId, songToUse);
                            }}
                            className="w-full min-h-[48px] rounded-2xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white font-semibold text-sm cursor-pointer"
                          >
                            Book Interview Tour ($15K)
                          </button>
                        </>
                      )}
                    </>
                  ) : interviewStep < currentQuestionsPool.length ? (
                    <div className="space-y-4">
                      <div className="space-y-1">
                        <p className="text-xs text-indigo-400 font-semibold">
                          On Air · {RADIO_STATIONS.find(s => s.id === selectedTourStationId)?.name}
                        </p>
                        <p className="text-sm font-bold text-white leading-snug">
                          “{currentQuestionsPool[interviewStep]?.text}”
                        </p>
                      </div>

                      <div className="space-y-2.5">
                        {currentQuestionsPool[interviewStep]?.options.map((opt, idx) => (
                          <button
                            key={idx}
                            onClick={() => handleSelectInterviewAnswer(idx)}
                            className="w-full p-4 rounded-2xl bg-white/[0.03] hover:bg-indigo-500/10 border border-white/10 hover:border-indigo-400/50 text-left space-y-1.5 transition-colors cursor-pointer"
                          >
                            <p className="text-xs font-semibold text-white leading-snug">{opt.text}</p>
                            <p className="text-[11px] text-indigo-300">
                              {opt.type} · {opt.impactText}
                            </p>
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="p-5 rounded-2xl bg-white/[0.03] border border-white/10 text-center space-y-4">
                      <CheckCircle2 size={32} className="mx-auto text-emerald-400" />
                      <div className="space-y-1">
                        <h3 className="text-base font-bold text-white">Interview Wrapped</h3>
                        {interviewLogs.map((log, i) => (
                          <p key={i} className="text-xs text-zinc-400">
                            {log}
                          </p>
                        ))}
                      </div>
                      <button
                        onClick={() => {
                          setInterviewStep(-1);
                          setActiveTab('onair');
                        }}
                        className="w-full min-h-[46px] rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold cursor-pointer"
                      >
                        View On Air Metrics
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Fixed Mobile Bottom Navigation Bar (58px) */}
        <nav className="absolute bottom-0 inset-x-0 h-[58px] bg-[#0f0f13]/95 backdrop-blur-md border-t border-white/10 grid grid-cols-4 items-center z-30">
          {(
            [
              { id: 'send', label: 'Send', icon: Send },
              { id: 'onair', label: 'On Air', icon: RadioIcon },
              { id: 'charts', label: 'Charts', icon: BarChart3 },
              { id: 'promo', label: 'Promo', icon: Mic }
            ] as const
          ).map(item => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`h-full flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
                  active ? 'text-indigo-400' : 'text-zinc-500 hover:text-zinc-300'
                }`}
              >
                <Icon size={19} />
                <span className="text-[11px] font-semibold leading-none">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Bottom Sheet: Select / Hire Radio Plugger */}
        {showPromoterSheet && (
          <div
            onClick={() => setShowPromoterSheet(false)}
            className="absolute inset-0 bg-black/70 backdrop-blur-xs z-50 flex items-end justify-center animate-in fade-in duration-150"
          >
            <div
              onClick={e => e.stopPropagation()}
              className="w-full bg-[#16161c] border-t border-white/15 rounded-t-3xl p-5 space-y-4 max-h-[82%] overflow-y-auto custom-scroll"
            >
              <div className="w-10 h-1 bg-zinc-700 rounded-full mx-auto" />
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-white">Radio Pluggers</h3>
                  <p className="text-xs text-zinc-400">Pluggers pitch Program Directors to boost add odds.</p>
                </div>
                <button
                  onClick={() => setShowPromoterSheet(false)}
                  className="min-w-[44px] min-h-[44px] flex items-center justify-center text-zinc-400 hover:text-white cursor-pointer"
                >
                  <X size={20} />
                </button>
              </div>

              {promoterNotice && (
                <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
                  {promoterNotice.text}
                </div>
              )}

              <div className="space-y-3">
                {PROMOTERS.map(p => {
                  const isHired = hiredPromoterId === p.id;
                  return (
                    <div
                      key={p.id}
                      className={`p-4 rounded-2xl border space-y-3 ${
                        isHired ? 'bg-indigo-500/15 border-indigo-400/60' : 'bg-white/[0.02] border-white/10'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-11 h-11 rounded-xl bg-zinc-800 border border-white/10 flex items-center justify-center text-sm font-bold text-white shrink-0">
                          {p.initials}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-bold text-white truncate">{p.name}</p>
                          <p className="text-xs text-indigo-300 truncate">
                            {p.role} · +{Math.round(p.pitchBonus * 100)}% add odds
                          </p>
                        </div>
                        <span className="text-xs font-bold text-white tabular-nums shrink-0">
                          ${formatNumber(p.monthlyFee)}
                        </span>
                      </div>
                      <p className="text-xs text-zinc-400 leading-relaxed">{p.description}</p>
                      <button
                        onClick={() => handleHirePromoter(p)}
                        className={`w-full min-h-[44px] rounded-xl text-xs font-semibold cursor-pointer ${
                          isHired
                            ? 'bg-indigo-600 text-white'
                            : 'bg-white/10 hover:bg-white/15 text-white'
                        }`}
                      >
                        {isHired ? 'Currently Retained' : `Retain ${p.name} ($${p.monthlyFee.toLocaleString()})`}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Bottom Sheet: Chart Entry Details */}
        {selectedChartEntry && (
          <div
            onClick={() => setSelectedChartEntry(null)}
            className="absolute inset-0 bg-black/70 backdrop-blur-xs z-50 flex items-end justify-center animate-in fade-in duration-150"
          >
            <div
              onClick={e => e.stopPropagation()}
              className="w-full bg-[#16161c] border-t border-white/15 rounded-t-3xl p-5 space-y-4"
            >
              <div className="w-10 h-1 bg-zinc-700 rounded-full mx-auto" />
              <div className="flex items-center gap-3.5">
                <div className="w-14 h-14 rounded-xl bg-zinc-800 overflow-hidden shrink-0">
                  <img
                    src={selectedChartEntry.coverArt}
                    alt={selectedChartEntry.title}
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-amber-400 tabular-nums">
                    Rank #{selectedChartEntry.rank} · Peak #{selectedChartEntry.peakRank}
                  </p>
                  <h3 className="text-base font-bold text-white truncate">{selectedChartEntry.title}</h3>
                  <p className="text-xs text-zinc-400 truncate">{selectedChartEntry.artistName}</p>
                </div>
                <button
                  onClick={() => setSelectedChartEntry(null)}
                  className="min-w-[44px] min-h-[44px] flex items-center justify-center text-zinc-400 hover:text-white cursor-pointer"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="grid grid-cols-3 gap-2.5 text-center">
                <div className="p-3 rounded-2xl bg-white/[0.03] border border-white/10">
                  <p className="text-[11px] text-zinc-400">Spins</p>
                  <p className="text-sm font-bold text-white tabular-nums mt-0.5">
                    {formatNumber(selectedChartEntry.spins)}
                  </p>
                </div>
                <div className="p-3 rounded-2xl bg-white/[0.03] border border-white/10">
                  <p className="text-[11px] text-zinc-400">Stations</p>
                  <p className="text-sm font-bold text-white tabular-nums mt-0.5">
                    {selectedChartEntry.stationsCount}
                  </p>
                </div>
                <div className="p-3 rounded-2xl bg-white/[0.03] border border-white/10">
                  <p className="text-[11px] text-zinc-400">Audience</p>
                  <p className="text-sm font-bold text-emerald-400 tabular-nums mt-0.5">
                    {selectedChartEntry.audienceImpressions}M
                  </p>
                </div>
              </div>

              {selectedChartEntry.isUser ? (
                <button
                  onClick={() => {
                    if (selectedChartEntry.songId) setSelectedSongId(selectedChartEntry.songId);
                    setSelectedChartEntry(null);
                    setActiveTab('send');
                  }}
                  className="w-full min-h-[46px] rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold cursor-pointer"
                >
                  Push This Single on Radio
                </button>
              ) : (
                <button
                  onClick={() => setSelectedChartEntry(null)}
                  className="w-full min-h-[46px] rounded-2xl bg-white/10 hover:bg-white/15 text-white text-sm font-semibold cursor-pointer"
                >
                  Close
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default RadioApp;
