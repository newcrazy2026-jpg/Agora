import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  ArtistProfile,
  Song,
  ActiveBoost,
  ReleaseType,
  StationheadBroadcastRecord,
  StationheadScheduledParty,
  StationheadData,
} from '../types';
import { MONTHS, REAL_ARTISTS, getSongCoverArt } from '../constants';
import { isSameArtistName } from '../src/utils/aiChartEngine';
import {
  Radio,
  Mic,
  MicOff,
  Users,
  Heart,
  Share2,
  SkipForward,
  Plus,
  Repeat,
  ShoppingBag,
  Search,
  Bell,
  User,
  ChevronLeft,
  ChevronDown,
  ChevronUp,
  Calendar,
  Check,
  Music,
  ListMusic,
  X,
  Send,
  Pin,
  CheckCircle2,
  Volume2,
  Megaphone,
  UserPlus,
  Receipt,
  ArrowUpRight,
} from 'lucide-react';

interface StationheadAppProps {
  artist: ArtistProfile;
  onUpdateArtist: (updated: ArtistProfile) => void;
  onBack: () => void;
}

type StationheadTab = 'home' | 'discover' | 'activity' | 'profile';
type PartyMode = 'listening' | 'buying' | 'album';

interface LiveChatMessage {
  id: string;
  user: string;
  handle: string;
  msg: string;
  dsp?: 'Spotify' | 'Apple Music';
  role?: 'host' | 'mod' | 'system' | 'receipt' | 'guest';
  timestamp: string;
}

interface FloatingHeart {
  id: number;
  leftPct: number;
  color: string;
}

interface LiveCommunityStation {
  id: string;
  title: string;
  hostName: string;
  hostHandle: string;
  hostAvatar: string | null;
  isVerified: boolean;
  mode: PartyMode;
  songTitle: string;
  artistName: string;
  coverArt: string | null;
  listeners: number;
  dsp: 'Spotify' | 'Apple Music' | 'Both';
  pinnedNote: string;
  isArtistFandom: boolean;
  songId?: string;
}

interface BroadcastSummary {
  title: string;
  mode: PartyMode;
  focusTitle: string;
  coverArt: string | null;
  durationSec: number;
  peakListeners: number;
  sessionStreams: number;
  spotifyStreams: number;
  appleStreams: number;
  buyingCopiesEligible: number;
  buyingCopiesFiltered: number;
  buyingRevenue: number;
  multiplierApplied: number;
  boostNote: string;
  followersGained: number;
  stationFollowersGained: number;
}

const STAN_HANDLES = [
  'chartdata_hq',
  'midnightloops',
  'vinyls_archive',
  'popcrave_stan',
  'streamteam_us',
  'london_stans',
  'melody_core',
  'tourdiaries',
  'billboardwatch',
  'applemusic_army',
  'spotifylooping',
  'tokyo_nights',
];

const LISTENING_MESSAGES = [
  'Streaming with volume at 50% on Spotify, not muted!',
  'Make sure crossfade is off and repeat is off if looping a playlist!',
  'Checking in from London! Streams counting 1:1',
  'That bridge hits different every single time',
  'Switched from Apple Music to Spotify for the push hour',
  'On air audio sounds super crisp right now',
  'Stationhead army never misses a release week',
  'Added to 3 playlists and running the queue nonstop',
  'Love hearing the track-by-track stories on mic',
  'Keep the stream alive everyone, we are climbing!',
];

const BUYING_MESSAGES = [
  'Just grabbed my copy on iTunes US! Receipt posted',
  'Remember: buy 1 copy per account so Billboard counts every sale!',
  'Purchased on iTunes + streaming on Apple Music right now',
  'Bought the $0.69 version and gifted 1 to a mutual!',
  'Check your iTunes download icon to make sure it downloaded',
  'Just bought 1 copy from Canada iTunes!',
  'US stans lock in for the next 15 minutes — every copy matters',
  'Purchased! Back to looping in the room',
];

const FAN_GUESTS = [
  { name: 'Maya', handle: 'maya_charts' },
  { name: 'Devon', handle: 'devon_onair' },
  { name: 'Kira', handle: 'kiraloops' },
  { name: 'Jules', handle: 'julesradio' },
];

const formatCompact = (num: number): string => {
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1)}M`;
  if (num >= 1_000) return `${(num / 1_000).toFixed(1)}K`;
  return Math.max(0, Math.floor(num)).toLocaleString();
};

const formatTimer = (seconds: number): string => {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
};

const parseDurationSeconds = (dur?: string): number => {
  if (!dur) return 195;
  const parts = dur.split(':').map(Number);
  if (parts.length === 2 && !isNaN(parts[0]) && !isNaN(parts[1])) {
    return Math.max(90, parts[0] * 60 + parts[1]);
  }
  return 195;
};

const StationheadApp: React.FC<StationheadAppProps> = ({ artist, onUpdateArtist, onBack }) => {
  const stationheadData: StationheadData = artist.stationheadData || {};
  const artistHandle = useMemo(() => {
    if (stationheadData.handle) return stationheadData.handle;
    return artist.name.toLowerCase().replace(/[^a-z0-9]/g, '') || 'artiststation';
  }, [artist.name, stationheadData.handle]);

  const totalCurrentDay = useMemo(
    () => (artist.currentYear * 365) + (artist.currentMonth * 30) + artist.currentDay,
    [artist.currentYear, artist.currentMonth, artist.currentDay]
  );

  const dateStr = useMemo(
    () => `${MONTHS[artist.currentMonth] || 'Jan'} ${artist.currentDay}, ${artist.currentYear}`,
    [artist.currentMonth, artist.currentDay, artist.currentYear]
  );

  const releasedSongs = useMemo(
    () => (artist.songs || []).filter((s) => s.status === 'Released' && !s.memberId),
    [artist.songs]
  );

  const albumProjects = useMemo(() => {
    const map = new Map<string, { title: string; type: ReleaseType; coverArt: string | null; tracks: Song[] }>();
    releasedSongs.forEach((s) => {
      if (!s.projectTitle) return;
      const isProject =
        s.releaseType === ReleaseType.ALBUM ||
        s.releaseType === ReleaseType.EP ||
        s.releaseType === ReleaseType.DELUXE ||
        s.releaseType === ReleaseType.RE_UP ||
        s.releaseType === ReleaseType.MIXTAPE ||
        s.releaseType === ReleaseType.COLLAB_ALBUM ||
        s.releaseType === ReleaseType.LIVE_ALBUM;
      if (!isProject) return;
      const existing = map.get(s.projectTitle);
      if (existing) {
        existing.tracks.push(s);
      } else {
        map.set(s.projectTitle, {
          title: s.projectTitle,
          type: s.releaseType,
          coverArt: s.coverArt || artist.profilePic || null,
          tracks: [s],
        });
      }
    });
    return Array.from(map.values()).filter((p) => p.tracks.length >= 2);
  }, [releasedSongs, artist.profilePic]);

  // Navigation & UI state
  const [activeTab, setActiveTab] = useState<StationheadTab>('home');
  const [discoverFilter, setDiscoverFilter] = useState<'all' | PartyMode>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [connectedDsp, setConnectedDsp] = useState<'Spotify' | 'Apple Music'>(
    stationheadData.connectedDsp || 'Spotify'
  );
  const [showDspModal, setShowDspModal] = useState(false);
  const [showSetupModal, setShowSetupModal] = useState(false);
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [showQueueSheet, setShowQueueSheet] = useState(false);
  const [showEditPinModal, setShowEditPinModal] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Studio Setup Draft State
  const [setupMode, setSetupMode] = useState<PartyMode>('listening');
  const [setupSongId, setSetupSongId] = useState<string>('');
  const [setupAlbumTitle, setSetupAlbumTitle] = useState<string>('');
  const [setupStationTitle, setSetupStationTitle] = useState('');
  const [setupPinnedNote, setSetupPinnedNote] = useState(
    'Keep volume up (not muted!) · Sync Spotify or Apple Music so every stream counts!'
  );
  const [setupLoopFocus, setSetupLoopFocus] = useState(true);
  const [setupQueueIds, setSetupQueueIds] = useState<string[]>([]);
  const [setupBuyingGoal, setSetupBuyingGoal] = useState<number>(250);
  const [setupFanFundMatch, setSetupFanFundMatch] = useState<number>(0);

  // Schedule Modal Draft State
  const [schedTitle, setSchedTitle] = useState('');
  const [schedMode, setSchedMode] = useState<PartyMode>('listening');
  const [schedSongId, setSchedSongId] = useState('');
  const [schedTimeLabel, setSchedTimeLabel] = useState('Tonight · 8:00 PM EST');

  // Active Broadcast / Tuned-in Room State
  const [isRoomActive, setIsRoomActive] = useState(false);
  const [isRoomMinimized, setIsRoomMinimized] = useState(false);
  const [isHosting, setIsHosting] = useState(true);
  const [tunedStation, setTunedStation] = useState<LiveCommunityStation | null>(null);

  const [roomMode, setRoomMode] = useState<PartyMode>('listening');
  const [roomTitle, setRoomTitle] = useState('');
  const [roomPinnedNote, setRoomPinnedNote] = useState('');
  const [pinDraft, setPinDraft] = useState('');
  const [queueSongIds, setQueueSongIds] = useState<string[]>([]);
  const [queueIndex, setQueueIndex] = useState(0);
  const [loopFocus, setLoopFocus] = useState(true);
  const [trackElapsedSec, setTrackElapsedSec] = useState(0);

  const [micOn, setMicOn] = useState(true);
  const [guestSpeaker, setGuestSpeaker] = useState<{ name: string; handle: string } | null>(null);
  const [hype, setHype] = useState(62);
  const [listeners, setListeners] = useState(0);
  const [peakListeners, setPeakListeners] = useState(0);
  const [sessionDuration, setSessionDuration] = useState(0);
  const [sessionPlays, setSessionPlays] = useState(0);
  const [buyingGoal, setBuyingGoal] = useState(250);
  const [fanFundUsed, setFanFundUsed] = useState(0);
  const [liveBuyingCount, setLiveBuyingCount] = useState(0);
  const [shoutoutCooldown, setShoutoutCooldown] = useState(0);
  const [hostMessagesCount, setHostMessagesCount] = useState(0);
  const [heartCount, setHeartCount] = useState(0);
  const [floatingHearts, setFloatingHearts] = useState<FloatingHeart[]>([]);

  const [chat, setChat] = useState<LiveChatMessage[]>([]);
  const [chatDraft, setChatDraft] = useState('');
  const [summaryModal, setSummaryModal] = useState<BroadcastSummary | null>(null);

  // Activity & RSVP local state merged with persisted data
  const [rsvpMap, setRsvpMap] = useState<Record<string, boolean>>({});
  const [activityFeed, setActivityFeed] = useState<
    Array<{ id: string; text: string; time: string; kind: 'buy' | 'live' | 'follow' }>
  >(() => [
    {
      id: 'act-1',
      text: `@${artistHandle}charts scheduled a Listening Hour for your catalog`,
      time: '2h ago',
      kind: 'live',
    },
    {
      id: 'act-2',
      text: `${Math.max(12, Math.floor((artist.stats.followers || 1000) * 0.002))} fans tuned into community stations today`,
      time: '5h ago',
      kind: 'follow',
    },
  ]);

  const chatEndRef = useRef<HTMLDivElement>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMsg(null), 2600);
  };

  // Realistic Turnout Formula (scaled to real Stationhead room sizes: ~15 indie, ~1k mid, ~10k-45k megastar)
  const maxPotentialListeners = useMemo(() => {
    const followers = Math.max(0, artist.stats.followers || 0);
    const monthly = Math.max(0, artist.stats.monthlyListeners || 0);
    const base = followers * 0.0011 + Math.sqrt(followers) * 0.55 + Math.sqrt(monthly) * 0.15;
    return Math.max(14, Math.min(55000, Math.floor(base)));
  }, [artist.stats.followers, artist.stats.monthlyListeners]);

  const stationFollowers = useMemo(() => {
    if (typeof stationheadData.stationFollowers === 'number') {
      return stationheadData.stationFollowers;
    }
    return Math.max(25, Math.floor((artist.stats.followers || 0) * 0.032));
  }, [stationheadData.stationFollowers, artist.stats.followers]);

  const pastBroadcasts: StationheadBroadcastRecord[] = useMemo(
    () => stationheadData.pastBroadcasts || [],
    [stationheadData.pastBroadcasts]
  );

  // Default selected song when opening setup
  useEffect(() => {
    if (!setupSongId && releasedSongs.length > 0) {
      const topSong = [...releasedSongs].sort((a, b) => (b.streams || 0) - (a.streams || 0))[0];
      if (topSong) {
        setSetupSongId(topSong.id);
        setSchedSongId(topSong.id);
        setSetupQueueIds([topSong.id]);
      }
    }
    if (!setupAlbumTitle && albumProjects.length > 0) {
      setSetupAlbumTitle(albumProjects[0].title);
    }
  }, [releasedSongs, albumProjects, setupSongId, setupAlbumTitle]);

  const selectedFocusSong = useMemo(
    () => releasedSongs.find((s) => s.id === setupSongId) || releasedSongs[0] || null,
    [releasedSongs, setupSongId]
  );

  const selectedAlbumProject = useMemo(
    () => albumProjects.find((p) => p.title === setupAlbumTitle) || albumProjects[0] || null,
    [albumProjects, setupAlbumTitle]
  );

  // Check if selected track is blocked from iTunes or already did a buying party today
  const buyingEligibility = useMemo(() => {
    const targetSong =
      setupMode === 'album' ? selectedAlbumProject?.tracks[0] : selectedFocusSong;
    if (!targetSong) {
      return { ok: false, reason: 'Release a song or album first to host a Buying Party.' };
    }
    const excl = targetSong.exclusivePlatform;
    if (
      excl === 'Spotify' ||
      excl === 'Apple Music' ||
      excl === 'YouTube Music' ||
      excl === 'Amazon Music' ||
      excl === 'SoundCloud'
    ) {
      return {
        ok: false,
        reason: `This release is exclusive to ${excl} and is not available to buy on iTunes.`,
      };
    }
    const lastDay = stationheadData.lastBuyingPartyDayBySong?.[targetSong.id];
    if (lastDay === totalCurrentDay) {
      return {
        ok: false,
        reason:
          'Daily Buying Party push already completed for this release today. Try another track or host a Listening Party.',
      };
    }
    return { ok: true, reason: '' };
  }, [setupMode, selectedAlbumProject, selectedFocusSong, stationheadData.lastBuyingPartyDayBySong, totalCurrentDay]);

  // Compute realistic expected turnout & buying party projections for Studio Setup preview
  const setupProjections = useMemo(() => {
    const modeFactor = setupMode === 'buying' ? 0.72 : setupMode === 'album' ? 0.92 : 1.0;
    const estPeak = Math.max(10, Math.floor(maxPotentialListeners * modeFactor));
    const estBoostPct = Math.min(
      setupMode === 'buying' ? 9 : 15,
      Math.max(3, Math.round(Math.log10(Math.max(10, estPeak)) * 2.5 + (setupMode === 'buying' ? 1 : 3)))
    );

    const targetSong = selectedFocusSong;
    const isDiscounted = Boolean(
      targetSong?.isItunesDiscounted ||
        (typeof targetSong?.itunesPrice === 'number' && targetSong.itunesPrice < 0.99)
    );
    const conversionRate = isDiscounted ? 0.13 : 0.085;
    const organicBuyers = Math.max(4, Math.floor(estPeak * conversionRate));
    const unitPrice = targetSong?.itunesPrice || 1.29;
    const fundCopies = setupFanFundMatch > 0 ? Math.floor(setupFanFundMatch / (unitPrice * 1.25)) : 0;
    const totalEstCopies = Math.min(3200, organicBuyers + fundCopies);

    return { estPeak, estBoostPct, totalEstCopies, unitPrice, isDiscounted };
  }, [setupMode, maxPotentialListeners, selectedFocusSong, setupFanFundMatch]);

  // Live Community & Peer Artist Stations for Home / Discover
  const communityStations: LiveCommunityStation[] = useMemo(() => {
    const list: LiveCommunityStation[] = [];
    const leadSong = [...releasedSongs].sort((a, b) => (b.streams || 0) - (a.streams || 0))[0];
    const secondSong = [...releasedSongs].sort((a, b) => (b.streams || 0) - (a.streams || 0))[1] || leadSong;

    if (leadSong) {
      list.push({
        id: 'fan-station-charts',
        title: `${leadSong.title} 24/7 Stream Team`,
        hostName: `${artist.name} Charts`,
        hostHandle: `${artistHandle}charts`,
        hostAvatar: artist.profilePic || leadSong.coverArt || null,
        isVerified: true,
        mode: 'listening',
        songTitle: leadSong.title,
        artistName: artist.name,
        coverArt: leadSong.coverArt || artist.profilePic || null,
        listeners: Math.max(8, Math.floor(maxPotentialListeners * 0.24)),
        dsp: 'Both',
        pinnedNote: `Streaming "${leadSong.title}" nonstop! Connect Spotify or Apple Music above.`,
        isArtistFandom: true,
        songId: leadSong.id,
      });

      list.push({
        id: 'fan-station-buying',
        title: `iTunes Buying Hour · ${secondSong?.title || leadSong.title}`,
        hostName: `${artist.name} Nation`,
        hostHandle: `${artistHandle}nation`,
        hostAvatar: secondSong?.coverArt || artist.profilePic || null,
        isVerified: false,
        mode: 'buying',
        songTitle: secondSong?.title || leadSong.title,
        artistName: artist.name,
        coverArt: secondSong?.coverArt || artist.profilePic || null,
        listeners: Math.max(5, Math.floor(maxPotentialListeners * 0.14)),
        dsp: 'Apple Music',
        pinnedNote: `Goal: Buy 1 copy on iTunes & keep the track looping!`,
        isArtistFandom: true,
        songId: secondSong?.id || leadSong.id,
      });
    }

    // Peer stations from REAL_ARTISTS
    const peerOffsets = [0, 3, 7, 11];
    peerOffsets.forEach((idx, i) => {
      const ra = REAL_ARTISTS[(idx + artist.currentDay) % REAL_ARTISTS.length];
      if (!ra || isSameArtistName(ra.name, artist.name)) return;
      const track = ra.songs[i % ra.songs.length] || 'Top Hits';
      const cover = getSongCoverArt(ra.name, track, ra.photo);
      const handle = ra.name.toLowerCase().replace(/[^a-z0-9]/g, '');
      list.push({
        id: `peer-station-${handle}-${i}`,
        title: i % 2 === 0 ? `${ra.name} Global Radio` : `${track} Listening Room`,
        hostName: `${ra.name} HQ`,
        hostHandle: `${handle}hq`,
        hostAvatar: ra.photo || cover || null,
        isVerified: i < 2,
        mode: i === 2 ? 'buying' : 'listening',
        songTitle: track,
        artistName: ra.name,
        coverArt: cover || ra.photo || null,
        listeners: 420 + ((idx * 173 + artist.currentDay * 47) % 3800),
        dsp: i % 2 === 0 ? 'Spotify' : 'Both',
        pinnedNote: `Spinning ${ra.name}'s biggest tracks with fans worldwide.`,
        isArtistFandom: false,
      });
    });

    return list;
  }, [releasedSongs, artist.name, artist.profilePic, artist.currentDay, artistHandle, maxPotentialListeners]);

  // Scheduled Parties (merged persisted + community)
  const scheduledParties: StationheadScheduledParty[] = useMemo(() => {
    const custom = stationheadData.scheduledParties || [];
    const leadSong = releasedSongs[0];
    const defaults: StationheadScheduledParty[] = leadSong
      ? [
          {
            id: 'sched-default-1',
            title: `${leadSong.title} Late Night Stream Party`,
            hostHandle: `${artistHandle}charts`,
            hostName: `${artist.name} Charts`,
            mode: 'listening',
            focusSongId: leadSong.id,
            focusTitle: leadSong.title,
            coverArt: leadSong.coverArt || artist.profilePic || null,
            scheduledLabel: 'Tonight · 9:00 PM EST',
            rsvpCount: Math.max(18, Math.floor(maxPotentialListeners * 0.45)),
            isOfficial: false,
          },
          {
            id: 'sched-default-2',
            title: `Chart Push: iTunes Buying Hour`,
            hostHandle: `${artistHandle}updates`,
            hostName: `${artist.name} Updates`,
            mode: 'buying',
            focusSongId: leadSong.id,
            focusTitle: leadSong.title,
            coverArt: leadSong.coverArt || artist.profilePic || null,
            scheduledLabel: 'Tomorrow · 6:00 PM EST',
            rsvpCount: Math.max(12, Math.floor(maxPotentialListeners * 0.28)),
            isOfficial: false,
          },
        ]
      : [];
    return [...custom, ...defaults];
  }, [stationheadData.scheduledParties, releasedSongs, artistHandle, artist.name, artist.profilePic, maxPotentialListeners]);

  const activeQueueSongs = useMemo(() => {
    const mapped = queueSongIds
      .map((id) => releasedSongs.find((s) => s.id === id))
      .filter((s): s is Song => Boolean(s));
    return mapped.length > 0 ? mapped : releasedSongs.slice(0, 1);
  }, [queueSongIds, releasedSongs]);

  const currentPlayingSong = useMemo(() => {
    if (!isHosting && tunedStation) {
      return {
        id: tunedStation.songId || tunedStation.id,
        title: tunedStation.songTitle,
        artistName: tunedStation.artistName,
        coverArt: tunedStation.coverArt,
        duration: '3:14',
      };
    }
    const s = activeQueueSongs[queueIndex % Math.max(1, activeQueueSongs.length)];
    if (!s) return null;
    return {
      id: s.id,
      title: s.title,
      artistName: artist.name,
      coverArt: s.coverArt || artist.profilePic || null,
      duration: s.duration || '3:12',
    };
  }, [isHosting, tunedStation, activeQueueSongs, queueIndex, artist.name, artist.profilePic]);

  // Open Studio Setup Modal cleanly
  const openStudioSetup = (presetMode: PartyMode = 'listening', songOverrideId?: string) => {
    if (releasedSongs.length === 0) {
      showToast('Release at least one song before going on air.');
      return;
    }
    setSetupMode(presetMode);
    const targetId = songOverrideId || setupSongId || releasedSongs[0].id;
    setSetupSongId(targetId);
    const targetSong = releasedSongs.find((s) => s.id === targetId) || releasedSongs[0];
    if (presetMode === 'album' && albumProjects.length > 0) {
      const alb = albumProjects[0];
      setSetupAlbumTitle(alb.title);
      setSetupQueueIds(alb.tracks.map((t) => t.id));
      setSetupStationTitle(`${alb.title} Listening Party`);
      setSetupPinnedNote(`Listening through "${alb.title}" front to back! Tell us your favorite track.`);
    } else {
      setSetupQueueIds([targetSong.id]);
      setSetupStationTitle(
        presetMode === 'buying'
          ? `${targetSong.title} iTunes Buying Hour`
          : `${targetSong.title} Listening Party`
      );
      setSetupPinnedNote(
        presetMode === 'buying'
          ? `BUYING PARTY: Buy 1 copy of "${targetSong.title}" on iTunes & keep streaming!`
          : `Keep volume up (not muted!) · Streaming "${targetSong.title}" on ${connectedDsp}!`
      );
    }
    setSetupBuyingGoal(Math.max(25, Math.min(2000, Math.round((maxPotentialListeners * 0.1) / 5) * 5 || 50)));
    setSetupFanFundMatch(0);
    setShowSetupModal(true);
  };

  // Start Hosting Broadcast
  const handleStartBroadcast = () => {
    if (setupMode === 'buying') {
      if (!buyingEligibility.ok) {
        showToast(buyingEligibility.reason);
        return;
      }
      if (setupFanFundMatch > 0 && artist.stats.money < setupFanFundMatch) {
        showToast('Not enough artist funds for that Fan Fund match.');
        return;
      }
    }

    let finalQueue: string[] = [];
    let focusTitle = '';
    if (setupMode === 'album' && selectedAlbumProject) {
      finalQueue = selectedAlbumProject.tracks.map((t) => t.id);
      focusTitle = selectedAlbumProject.title;
    } else if (selectedFocusSong) {
      finalQueue = setupQueueIds.length > 0 ? setupQueueIds : [selectedFocusSong.id];
      if (!finalQueue.includes(selectedFocusSong.id)) {
        finalQueue = [selectedFocusSong.id, ...finalQueue];
      }
      focusTitle = selectedFocusSong.title;
    }

    if (finalQueue.length === 0) return;

    const modeTurnoutFactor = setupMode === 'buying' ? 0.72 : setupMode === 'album' ? 0.92 : 1.0;
    const initialTurnout = Math.max(
      4,
      Math.floor(maxPotentialListeners * modeTurnoutFactor * 0.28)
    );

    setIsHosting(true);
    setTunedStation(null);
    setRoomMode(setupMode);
    setRoomTitle(setupStationTitle.trim() || `${focusTitle} Live Party`);
    setRoomPinnedNote(setupPinnedNote.trim() || `Streaming ${focusTitle} live on Stationhead!`);
    setQueueSongIds(finalQueue);
    setQueueIndex(0);
    setLoopFocus(setupMode === 'album' ? false : setupLoopFocus);
    setTrackElapsedSec(0);
    setMicOn(true);
    setGuestSpeaker(null);
    setHype(68);
    setListeners(initialTurnout);
    setPeakListeners(initialTurnout);
    setSessionDuration(0);
    setSessionPlays(0);
    setBuyingGoal(setupBuyingGoal);
    setFanFundUsed(setupMode === 'buying' ? setupFanFundMatch : 0);
    setLiveBuyingCount(0);
    setShoutoutCooldown(0);
    setHostMessagesCount(0);
    setHeartCount(0);

    setChat([
      {
        id: `sys-${Date.now()}`,
        user: 'Stationhead',
        handle: 'stationhead',
        msg:
          setupMode === 'buying'
            ? `ON AIR · Buying Party started for "${focusTitle}". Connected DSPs (${connectedDsp}) & iTunes tracking active.`
            : `ON AIR · ${artist.name} is live! Streams via Spotify & Apple Music count 1:1 on the charts.`,
        role: 'system',
        timestamp: 'Now',
      },
    ]);

    setShowSetupModal(false);
    setIsRoomActive(true);
    setIsRoomMinimized(false);
  };

  // Tune into a community/peer live station (listener mode)
  const handleTuneInStation = (station: LiveCommunityStation) => {
    setIsHosting(false);
    setTunedStation(station);
    setRoomMode(station.mode);
    setRoomTitle(station.title);
    setRoomPinnedNote(station.pinnedNote);
    setListeners(station.listeners);
    setPeakListeners(station.listeners);
    setSessionDuration(18);
    setSessionPlays(Math.floor(station.listeners * 0.4));
    setTrackElapsedSec(44);
    setMicOn(false);
    setGuestSpeaker(null);
    setHeartCount(Math.floor(station.listeners * 1.4));
    setChat([
      {
        id: `sys-tune-${Date.now()}`,
        user: 'Stationhead',
        handle: 'stationhead',
        msg: `Tuned into @${station.hostHandle} · Syncing streams via ${connectedDsp}.`,
        role: 'system',
        timestamp: 'Now',
      },
    ]);
    setIsRoomActive(true);
    setIsRoomMinimized(false);
  };

  const liveStateRef = useRef({
    listeners,
    peakListeners,
    hype,
    micOn,
    loopFocus,
    maxPotentialListeners,
    tunedStation,
    fanFundUsed,
    activeQueueSongs,
    trackDuration: currentPlayingSong?.duration,
    trackTitle: currentPlayingSong?.title,
  });

  liveStateRef.current = {
    listeners,
    peakListeners,
    hype,
    micOn,
    loopFocus,
    maxPotentialListeners,
    tunedStation,
    fanFundUsed,
    activeQueueSongs,
    trackDuration: currentPlayingSong?.duration,
    trackTitle: currentPlayingSong?.title,
  };

  // Live simulation loop (ref-backed to avoid per-second interval resets or nested setStates)
  useEffect(() => {
    if (!isRoomActive) return;

    const interval = window.setInterval(() => {
      const snap = liveStateRef.current;

      setSessionDuration((prev) => prev + 1);
      setShoutoutCooldown((prev) => Math.max(0, prev - 1));

      // Track progress scrubber & auto-advance / loop queue
      const durSec = parseDurationSeconds(snap.trackDuration);
      setTrackElapsedSec((prev) => {
        if (prev + 3 >= durSec) {
          if (isHosting && (!snap.loopFocus || roomMode === 'album') && snap.activeQueueSongs.length > 1) {
            setQueueIndex((qi) => (qi + 1) % snap.activeQueueSongs.length);
          }
          return 0;
        }
        return prev + 3;
      });

      // Realistic listener growth & gentle natural fluctuation
      const modeTurnoutFactor = roomMode === 'buying' ? 0.72 : roomMode === 'album' ? 0.92 : 1.0;
      const baseMax = isHosting
        ? Math.max(12, Math.floor(snap.maxPotentialListeners * modeTurnoutFactor))
        : (snap.tunedStation?.listeners || 250);
      const targetListeners = Math.max(5, Math.floor(baseMax * (0.35 + (snap.hype / 100) * 0.65)));

      const diff = targetListeners - snap.listeners;
      const step = diff * 0.08 + (Math.random() * 6 - 2.5);
      const nextListeners = Math.max(4, Math.floor(snap.listeners + step));
      const nextPeak = Math.max(snap.peakListeners, nextListeners);

      setListeners(nextListeners);
      if (nextPeak > snap.peakListeners) {
        setPeakListeners(nextPeak);
      }

      // Realistic live stream accumulation (~0.065 streams per active listener per sec, capped per session)
      const playCap = Math.floor(nextPeak * 4.0);
      setSessionPlays((sp) => {
        if (sp >= playCap) return sp;
        const add = Math.max(1, Math.round(nextListeners * 0.065));
        return Math.min(playCap, sp + add);
      });

      // Live Buying Party incremental receipt simulation (realistic conversion preview)
      if (isHosting && roomMode === 'buying') {
        const targetSong = snap.activeQueueSongs[0];
        const isDisc = Boolean(
          targetSong?.isItunesDiscounted ||
            (typeof targetSong?.itunesPrice === 'number' && targetSong.itunesPrice < 0.99)
        );
        const conv = isDisc ? 0.13 : 0.085;
        const fundExtra =
          snap.fanFundUsed > 0
            ? Math.floor(snap.fanFundUsed / ((targetSong?.itunesPrice || 1.29) * 1.25))
            : 0;
        const capCopies = Math.min(3200, Math.max(3, Math.floor(nextListeners * conv) + fundExtra));
        setLiveBuyingCount((bc) => {
          if (bc >= capCopies) return bc;
          const stepBuy = Math.max(1, Math.ceil((capCopies - bc) * 0.07));
          return Math.min(capCopies, bc + stepBuy);
        });
      }

      // Hype gentle decay (much slower if mic is on!)
      setHype((prev) => {
        const decay = snap.micOn ? 0.25 : 0.65;
        return Math.max(18, prev - decay);
      });

      // Simulated fan chat & buying receipts
      if (Math.random() > 0.36) {
        const randHandle = STAN_HANDLES[Math.floor(Math.random() * STAN_HANDLES.length)];
        const dspPick: 'Spotify' | 'Apple Music' = Math.random() > 0.35 ? 'Spotify' : 'Apple Music';
        const isReceipt = roomMode === 'buying' && Math.random() > 0.55;
        const msgPool = roomMode === 'buying' ? BUYING_MESSAGES : LISTENING_MESSAGES;
        const body = isReceipt
          ? `Bought ${Math.random() > 0.78 ? '2 copies' : '1 copy'} of "${snap.trackTitle || 'the track'}" on iTunes!`
          : msgPool[Math.floor(Math.random() * msgPool.length)];

        setChat((prev) => [
          ...prev.slice(-34),
          {
            id: `chat-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            user: randHandle,
            handle: randHandle,
            msg: body,
            dsp: dspPick,
            role: isReceipt ? 'receipt' : undefined,
            timestamp: 'now',
          },
        ]);
      }
    }, 1000);

    return () => window.clearInterval(interval);
  }, [isRoomActive, isHosting, roomMode]);

  useEffect(() => {
    if (!isRoomMinimized) {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chat, isRoomMinimized]);

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = chatDraft.trim();
    if (!trimmed) return;
    setChat((prev) => [
      ...prev.slice(-34),
      {
        id: `host-${Date.now()}`,
        user: isHosting ? artist.name : `@${artistHandle}`,
        handle: artistHandle,
        msg: trimmed,
        dsp: connectedDsp,
        role: isHosting ? 'host' : undefined,
        timestamp: 'now',
      },
    ]);
    setChatDraft('');
    if (isHosting) {
      setHostMessagesCount((c) => c + 1);
      setHype((h) => Math.min(100, h + 4));
    }
  };

  const handleHostShoutout = () => {
    if (shoutoutCooldown > 0) return;
    setShoutoutCooldown(6);
    setHype((prev) => Math.min(100, prev + 12));
    const shoutText =
      roomMode === 'buying'
        ? `Shoutout everyone grabbing copies on iTunes right now! Check your downloads & keep streaming!`
        : `Thank you to all ${listeners.toLocaleString()} listeners tuned in! Drop a heart if you're loving this track!`;
    setChat((prev) => [
      ...prev.slice(-34),
      {
        id: `shout-${Date.now()}`,
        user: artist.name,
        handle: artistHandle,
        msg: shoutText,
        dsp: connectedDsp,
        role: 'host',
        timestamp: 'now',
      },
    ]);
  };

  const handleToggleGuestSpeaker = () => {
    if (guestSpeaker) {
      setChat((prev) => [
        ...prev.slice(-34),
        {
          id: `sys-guest-off-${Date.now()}`,
          user: 'Stationhead',
          handle: 'stationhead',
          msg: `@${guestSpeaker.handle} stepped down from the mic stage.`,
          role: 'system',
          timestamp: 'now',
        },
      ]);
      setGuestSpeaker(null);
      return;
    }
    const picked = FAN_GUESTS[Math.floor(Math.random() * FAN_GUESTS.length)];
    setGuestSpeaker(picked);
    setHype((h) => Math.min(100, h + 8));
    setChat((prev) => [
      ...prev.slice(-34),
      {
        id: `sys-guest-on-${Date.now()}`,
        user: 'Stationhead',
        handle: 'stationhead',
        msg: `@${picked.handle} joined ${artist.name} live on the mic!`,
        role: 'system',
        timestamp: 'now',
      },
    ]);
    setTimeout(() => {
      setChat((prev) => [
        ...prev.slice(-34),
        {
          id: `guest-say-${Date.now()}`,
          user: picked.name,
          handle: picked.handle,
          msg: `OMG hi ${artist.name}!! Everyone in chat is screaming, thank you for bringing me up!`,
          role: 'guest',
          dsp: connectedDsp,
          timestamp: 'now',
        },
      ]);
    }, 900);
  };

  const triggerHeartBurst = () => {
    setHeartCount((c) => c + 1);
    const colors = ['#FF2956', '#EC4899', '#A855F7', '#38BDF8'];
    const newHearts: FloatingHeart[] = Array.from({ length: 3 }, (_, idx) => ({
      id: Date.now() + idx + Math.random(),
      leftPct: 68 + Math.random() * 24,
      color: colors[Math.floor(Math.random() * colors.length)],
    }));
    setFloatingHearts((prev) => [...prev.slice(-12), ...newHearts]);
    window.setTimeout(() => {
      setFloatingHearts((prev) => prev.filter((fh) => !newHearts.some((nh) => nh.id === fh.id)));
    }, 1100);
  };

  // End Broadcast & Apply REALISTIC Boosts + Buying Party Sales
  const handleEndBroadcast = () => {
    setIsRoomActive(false);
    setIsRoomMinimized(false);

    if (!isHosting) {
      setTunedStation(null);
      showToast(`Left @${tunedStation?.hostHandle || 'station'}`);
      return;
    }

    const focusSong = activeQueueSongs[0];
    if (!focusSong) return;

    const finalPeak = Math.max(peakListeners, listeners, 4);
    const finalStreams = Math.max(finalPeak > 0 ? Math.min(sessionPlays, finalPeak * 4) : 0, sessionDuration >= 5 ? Math.max(5, sessionPlays) : 0);
    const spotifyShare = connectedDsp === 'Spotify' ? 0.72 : 0.48;
    const spotifyAdd = Math.floor(finalStreams * spotifyShare);
    const appleAdd = Math.max(0, finalStreams - spotifyAdd);

    // Realistic 2-day Chart Boost Multiplier (capped strictly at 1.15x for listening/album, 1.09x for buying)
    // Requires staying live ~30s+ for full potential; ending in 2s yields minimal ~1.01x-1.02x
    const durationFactor = Math.min(1, Math.max(0.15, sessionDuration / 32));
    const scaleCurve = Math.min(0.10, Math.log10(Math.max(10, finalPeak)) * 0.022);
    const engageCurve = Math.min(
      0.05,
      (hype / 100) * 0.03 + (hostMessagesCount > 0 ? 0.01 : 0) + (micOn ? 0.01 : 0)
    );
    const maxCap = roomMode === 'buying' ? 1.09 : 1.15;
    const rawMult = 1 + (scaleCurve + engageCurve) * durationFactor;
    const finalMultiplier = Number(Math.min(maxCap, Math.max(1.02, rawMult)).toFixed(3));

    // Check same-day boost anti-stacking
    const existingBoost = (artist.activeBoosts || []).find(
      (b) => b.id.startsWith(`stationhead-boost-${focusSong.id}`)
    );
    const effectiveMultiplier = existingBoost
      ? Math.max(existingBoost.multiplier, finalMultiplier)
      : finalMultiplier;

    const boostNote = existingBoost
      ? `Refreshed Stationhead chart boost (${effectiveMultiplier.toFixed(2)}x · max cap enforced)`
      : `+${Math.round((effectiveMultiplier - 1) * 100)}% streaming boost (${effectiveMultiplier.toFixed(2)}x) for 2 days`;

    // Buying Party Realistic Sales Calculation
    let buyingEligible = 0;
    let buyingFiltered = 0;
    let buyingRevenue = 0;
    const alreadyBoughtToday =
      stationheadData.lastBuyingPartyDayBySong?.[focusSong.id] === totalCurrentDay;

    if (roomMode === 'buying' && !alreadyBoughtToday) {
      const unitPrice =
        focusSong.itunesPrice ||
        (focusSong.releaseType === ReleaseType.ALBUM ? 9.99 : 1.29);
      const isDisc = Boolean(
        focusSong.isItunesDiscounted ||
          (typeof focusSong.itunesPrice === 'number' && focusSong.itunesPrice < 0.99)
      );
      const baseConversion = isDisc ? 0.13 : 0.085;
      const organicEligible = Math.max(
        sessionDuration >= 10 ? 3 : 1,
        Math.floor(finalPeak * baseConversion * Math.min(1, Math.max(0.35, sessionDuration / 25)))
      );
      const fundCopies =
        fanFundUsed > 0 ? Math.floor(fanFundUsed / (unitPrice * 1.25)) : 0;

      buyingEligible = Math.min(3200, organicEligible + fundCopies);
      // Simulate realistic 10-16% bulk-filtered copies (never counted on charts)
      buyingFiltered = Math.floor(buyingEligible * (0.10 + Math.random() * 0.06));
      buyingRevenue = parseFloat((buyingEligible * unitPrice * 0.7).toFixed(2));
    }

    // Realistic follower gains (no inflated numbers)
    const alreadyBoostedToday =
      stationheadData.lastListeningBoostDayBySong?.[focusSong.id] === totalCurrentDay;
    const followersGained = alreadyBoostedToday
      ? Math.max(2, Math.floor(finalPeak * 0.008))
      : Math.max(4, Math.floor(finalPeak * 0.032 * durationFactor));
    const stationFollowersGained = Math.max(3, Math.floor(followersGained * 0.65));

    // Apply streams & buying party sales cleanly to artist.songs
    // Anchor track only for sales so Billboard 200 doesn't double-count multi-track albums
    const updatedSongs = artist.songs.map((s) => {
      const isFocus = s.id === focusSong.id;
      const isInQueue = activeQueueSongs.some((qs) => qs.id === s.id);
      if (!isFocus && !isInQueue) return s;

      // Distribute live session streams realistically across queued songs (focus gets 70%+)
      const streamShare = isFocus
        ? activeQueueSongs.length > 1
          ? 0.7
          : 1
        : 0.3 / Math.max(1, activeQueueSongs.length - 1);

      const addSpot = Math.floor(spotifyAdd * streamShare);
      const addApple = Math.floor(appleAdd * streamShare);

      const nextDailySpot = [...(s.dailyStreamGains || [])];
      if (nextDailySpot.length > 0) nextDailySpot[nextDailySpot.length - 1] += addSpot;
      else if (addSpot > 0) nextDailySpot.push(addSpot);

      const nextDailyApple = [...(s.dailyAppleMusicStreamGains || [])];
      if (nextDailyApple.length > 0) nextDailyApple[nextDailyApple.length - 1] += addApple;
      else if (addApple > 0) nextDailyApple.push(addApple);

      let nextSales = s.sales || 0;
      let nextItunesSales = s.itunesSales || 0;
      let nextUsaSales = s.usaSales || 0;
      let nextUkSales = s.ukSales || 0;
      let nextBulkFiltered = s.bulkFilteredSalesCount || 0;
      const nextDailySales = [...(s.dailySalesGains || [])];
      const nextDailyUsaSales = [...(s.dailyUsaSalesGains || [])];
      const nextDailyUkSales = [...(s.dailyUkSalesGains || [])];
      const nextDailyItunesSales = [...(s.dailyItunesSalesGains || [])];
      const nextDailyBulk = [...(s.dailyBulkFilteredSales || [])];

      if (isFocus && buyingEligible > 0) {
        const usaCopies = Math.floor(buyingEligible * 0.74);
        const ukCopies = Math.floor(buyingEligible * 0.11);
        nextSales += buyingEligible;
        nextItunesSales += buyingEligible;
        nextUsaSales += usaCopies;
        nextUkSales += ukCopies;
        nextBulkFiltered += buyingFiltered;

        if (nextDailySales.length > 0) nextDailySales[nextDailySales.length - 1] += buyingEligible;
        else nextDailySales.push(buyingEligible);

        if (nextDailyUsaSales.length > 0) nextDailyUsaSales[nextDailyUsaSales.length - 1] += usaCopies;
        else nextDailyUsaSales.push(usaCopies);

        if (nextDailyUkSales.length > 0) nextDailyUkSales[nextDailyUkSales.length - 1] += ukCopies;
        else nextDailyUkSales.push(ukCopies);

        if (nextDailyItunesSales.length > 0) {
          nextDailyItunesSales[nextDailyItunesSales.length - 1] += buyingEligible;
        } else {
          nextDailyItunesSales.push(buyingEligible);
        }

        if (buyingFiltered > 0) {
          if (nextDailyBulk.length > 0) nextDailyBulk[nextDailyBulk.length - 1] += buyingFiltered;
          else nextDailyBulk.push(buyingFiltered);
        }
      }

      return {
        ...s,
        streams: (s.streams || 0) + addSpot,
        appleMusicStreams: (s.appleMusicStreams || 0) + addApple,
        dailyStreamGains: nextDailySpot,
        dailyAppleMusicStreamGains: nextDailyApple,
        sales: nextSales,
        itunesSales: nextItunesSales,
        usaSales: nextUsaSales,
        ukSales: nextUkSales,
        bulkFilteredSalesCount: nextBulkFiltered,
        dailySalesGains: nextDailySales,
        dailyUsaSalesGains: nextDailyUsaSales,
        dailyUkSalesGains: nextDailyUkSales,
        dailyItunesSalesGains: nextDailyItunesSales,
        dailyBulkFilteredSales: nextDailyBulk,
      };
    });

    // Deduplicate Stationhead boost per songId so it NEVER stacks infinitely
    const filteredBoosts = (artist.activeBoosts || []).filter(
      (b) => !b.id.startsWith(`stationhead-boost-${focusSong.id}`)
    );
    const newBoost: ActiveBoost = {
      id: `stationhead-boost-${focusSong.id}`,
      multiplier: effectiveMultiplier,
      daysLeft: 2,
      songId: roomMode === 'album' ? undefined : focusSong.id,
      albumTitle: roomMode === 'album' ? focusSong.projectTitle : undefined,
      type: 'Stream',
      source: roomMode === 'buying' ? 'Stationhead Buying Party' : 'Stationhead Listening Party',
    };

    const focusDisplayTitle =
      roomMode === 'album' && focusSong.projectTitle ? focusSong.projectTitle : focusSong.title;

    const newRecord: StationheadBroadcastRecord = {
      id: `sh-rec-${Date.now()}`,
      title: roomTitle,
      mode: roomMode,
      focusSongId: focusSong.id,
      focusTitle: focusDisplayTitle,
      coverArt: focusSong.coverArt || artist.profilePic || null,
      peakListeners: finalPeak,
      durationSec: sessionDuration,
      sessionStreams: finalStreams,
      buyingPartySales: buyingEligible,
      multiplierApplied: effectiveMultiplier,
      followersGained,
      dateStr,
      dayStamp: totalCurrentDay,
    };

    const nextStationheadData: StationheadData = {
      ...stationheadData,
      handle: artistHandle,
      connectedDsp,
      stationFollowers: stationFollowers + stationFollowersGained,
      totalBroadcasts: (stationheadData.totalBroadcasts || pastBroadcasts.length) + 1,
      allTimeListeners: (stationheadData.allTimeListeners || 0) + finalPeak,
      totalBuyingPartySales: (stationheadData.totalBuyingPartySales || 0) + buyingEligible,
      pastBroadcasts: [newRecord, ...pastBroadcasts].slice(0, 25),
      lastListeningBoostDayBySong: {
        ...(stationheadData.lastListeningBoostDayBySong || {}),
        [focusSong.id]: totalCurrentDay,
      },
      lastBuyingPartyDayBySong:
        roomMode === 'buying' && buyingEligible > 0
          ? {
              ...(stationheadData.lastBuyingPartyDayBySong || {}),
              [focusSong.id]: totalCurrentDay,
            }
          : stationheadData.lastBuyingPartyDayBySong,
    };

    onUpdateArtist({
      ...artist,
      songs: updatedSongs,
      activeBoosts: [...filteredBoosts, newBoost],
      stationheadData: nextStationheadData,
      stats: {
        ...artist.stats,
        followers: (artist.stats.followers || 0) + followersGained,
        streams: (artist.stats.streams || 0) + spotifyAdd,
        appleMusicStreams: (artist.stats.appleMusicStreams || 0) + appleAdd,
        money: Math.max(0, parseFloat(((artist.stats.money || 0) - fanFundUsed + buyingRevenue).toFixed(2))),
      },
    });

    setActivityFeed((prev) => [
      {
        id: `act-end-${Date.now()}`,
        text:
          buyingEligible > 0
            ? `Buying Party "${roomTitle}" moved ${buyingEligible.toLocaleString()} chart-eligible iTunes copies!`
            : `Hosted "${roomTitle}" (${finalPeak.toLocaleString()} peak listeners · +${finalStreams.toLocaleString()} live plays)`,
        time: 'Just now',
        kind: buyingEligible > 0 ? 'buy' : 'live',
      },
      ...prev.slice(0, 14),
    ]);

    setSummaryModal({
      title: roomTitle,
      mode: roomMode,
      focusTitle: focusDisplayTitle,
      coverArt: focusSong.coverArt || artist.profilePic || null,
      durationSec: sessionDuration,
      peakListeners: finalPeak,
      sessionStreams: finalStreams,
      spotifyStreams: spotifyAdd,
      appleStreams: appleAdd,
      buyingCopiesEligible: buyingEligible,
      buyingCopiesFiltered: buyingFiltered,
      buyingRevenue,
      multiplierApplied: effectiveMultiplier,
      boostNote,
      followersGained,
      stationFollowersGained,
    });
  };

  const handleSaveScheduledParty = () => {
    const song = releasedSongs.find((s) => s.id === schedSongId) || releasedSongs[0];
    if (!song) return;
    const newParty: StationheadScheduledParty = {
      id: `sched-${Date.now()}`,
      title: schedTitle.trim() || `${song.title} Official ${schedMode === 'buying' ? 'Buying' : 'Listening'} Party`,
      hostHandle: artistHandle,
      hostName: artist.name,
      mode: schedMode,
      focusSongId: song.id,
      focusTitle: song.title,
      coverArt: song.coverArt || artist.profilePic || null,
      scheduledLabel: schedTimeLabel,
      rsvpCount: Math.max(10, Math.floor(maxPotentialListeners * 0.35)),
      isRsvped: true,
      isOfficial: true,
    };
    onUpdateArtist({
      ...artist,
      stationheadData: {
        ...stationheadData,
        handle: artistHandle,
        connectedDsp,
        scheduledParties: [newParty, ...(stationheadData.scheduledParties || [])].slice(0, 10),
      },
    });
    setShowScheduleModal(false);
    setSchedTitle('');
    showToast('Scheduled party posted to Stationhead feed!');
  };

  const handleSwitchDsp = (dsp: 'Spotify' | 'Apple Music') => {
    setConnectedDsp(dsp);
    onUpdateArtist({
      ...artist,
      stationheadData: {
        ...stationheadData,
        handle: artistHandle,
        connectedDsp: dsp,
      },
    });
    setShowDspModal(false);
    showToast(`Connected ${dsp} for 1:1 chart-counted streams`);
  };

  const filteredDiscoverStations = useMemo(() => {
    return communityStations.filter((st) => {
      if (discoverFilter !== 'all' && st.mode !== discoverFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          st.title.toLowerCase().includes(q) ||
          st.hostHandle.toLowerCase().includes(q) ||
          st.songTitle.toLowerCase().includes(q) ||
          st.artistName.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [communityStations, discoverFilter, searchQuery]);

  // ============================================================================
  // RENDER: FULL-SCREEN LIVE BROADCAST ROOM (when active & not minimized)
  // ============================================================================
  if (isRoomActive && !isRoomMinimized) {
    const trackTotalSec = parseDurationSeconds(currentPlayingSong?.duration);
    const trackPct = Math.min(100, (trackElapsedSec / trackTotalSec) * 100);
    const buyingPct = buyingGoal > 0 ? Math.min(100, (liveBuyingCount / buyingGoal) * 100) : 0;

    return (
      <div className="h-full w-full bg-[#050507] text-white flex justify-center overflow-hidden select-none">
        <div className="h-full w-full max-w-[430px] mx-auto bg-[#09090D] border-x border-white/10 shadow-2xl flex flex-col relative overflow-hidden">
          {/* Ambient Blurred Cover Art Backdrop */}
          {currentPlayingSong?.coverArt && (
            <img
              src={currentPlayingSong.coverArt}
              alt=""
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover opacity-20 blur-3xl scale-125 pointer-events-none"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-b from-black/75 via-[#09090D]/90 to-black pointer-events-none" />

          {/* Floating Heart Animations */}
          <div className="absolute inset-0 pointer-events-none z-40 overflow-hidden">
            {floatingHearts.map((fh) => (
              <div
                key={fh.id}
                style={{ left: `${fh.leftPct}%`, color: fh.color }}
                className="absolute bottom-24 animate-bounce opacity-90 transition-all duration-1000"
              >
                <Heart size={20} fill="currentColor" />
              </div>
            ))}
          </div>

          {/* 1. LIVE TOP BAR */}
          <header className="relative z-20 px-4 pt-3 pb-2.5 flex items-center justify-between gap-2 border-b border-white/[0.08] bg-black/40 backdrop-blur-md shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={() => setIsRoomMinimized(true)}
                className="w-9 h-9 rounded-full bg-white/[0.07] hover:bg-white/15 flex items-center justify-center shrink-0 transition-colors"
                title="Minimize station"
              >
                <ChevronDown size={19} />
              </button>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#FF2956] text-[9px] font-extrabold tracking-wider text-white shrink-0">
                    LIVE
                  </span>
                  <span className="text-xs font-bold text-white truncate">{roomTitle}</span>
                </div>
                <p className="text-[11px] text-zinc-400 truncate">
                  @{isHosting ? artistHandle : tunedStation?.hostHandle} · {formatTimer(sessionDuration)}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <div className="flex items-center gap-1 text-xs font-bold text-zinc-200 tabular-nums bg-white/[0.07] px-2.5 py-1.5 rounded-full">
                <Users size={13} className="text-[#FF2956]" />
                <span>{listeners.toLocaleString()}</span>
              </div>
              <button
                type="button"
                onClick={() => showToast('Copied station invite link!')}
                className="w-8 h-8 rounded-full bg-white/[0.07] hover:bg-white/15 flex items-center justify-center text-zinc-200 transition-colors"
                title="Share station"
              >
                <Share2 size={15} />
              </button>
              <button
                type="button"
                onClick={handleEndBroadcast}
                className="px-3 py-1.5 rounded-full bg-[#FF2956] hover:bg-[#ff4269] text-[11px] font-bold text-white transition-colors cursor-pointer"
              >
                {isHosting ? 'End' : 'Leave'}
              </button>
            </div>
          </header>

          {/* 2. ON-STAGE SPEAKERS & NOW PLAYING MODULE */}
          <div className="relative z-10 px-4 pt-3 pb-2.5 space-y-2.5 shrink-0 border-b border-white/[0.08]">
            {/* Speakers on Stage */}
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                {/* Host Bubble */}
                <div className="flex items-center gap-2">
                  <div
                    className={`relative w-10 h-10 rounded-full p-0.5 ${
                      micOn ? 'bg-gradient-to-tr from-[#FF2956] to-pink-500 animate-pulse' : 'bg-zinc-700'
                    }`}
                  >
                    <div className="w-full h-full rounded-full overflow-hidden bg-zinc-900">
                      {(isHosting ? artist.profilePic : tunedStation?.hostAvatar) ? (
                        <img
                          src={(isHosting ? artist.profilePic : tunedStation?.hostAvatar) || ''}
                          alt=""
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-xs font-bold">
                          {(isHosting ? artist.name : tunedStation?.hostName || 'H').charAt(0)}
                        </div>
                      )}
                    </div>
                    <div
                      className={`absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full flex items-center justify-center border border-black ${
                        micOn ? 'bg-[#FF2956] text-white' : 'bg-zinc-800 text-zinc-400'
                      }`}
                    >
                      {micOn ? <Mic size={9} /> : <MicOff size={9} />}
                    </div>
                  </div>
                  <div>
                    <p className="text-[11px] font-bold text-white flex items-center gap-1">
                      <span>{isHosting ? artist.name : tunedStation?.hostName}</span>
                      <CheckCircle2 size={11} className="text-[#38BDF8]" />
                    </p>
                    <p className="text-[10px] text-zinc-400">
                      {micOn ? 'On Mic · Voice + Music' : 'Spinning Music'}
                    </p>
                  </div>
                </div>

                {/* Guest Co-Host / Stan Speaker */}
                {guestSpeaker && (
                  <div className="flex items-center gap-2 pl-2 border-l border-white/10">
                    <div className="relative w-9 h-9 rounded-full p-0.5 bg-gradient-to-tr from-sky-400 to-indigo-500">
                      <div className="w-full h-full rounded-full bg-zinc-800 flex items-center justify-center text-xs font-bold text-white">
                        {guestSpeaker.name.charAt(0)}
                      </div>
                      <div className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-sky-500 text-white flex items-center justify-center border border-black">
                        <Mic size={8} />
                      </div>
                    </div>
                    <div>
                      <p className="text-[11px] font-bold text-sky-300">@{guestSpeaker.handle}</p>
                      <p className="text-[10px] text-zinc-400">Guest Mic</p>
                    </div>
                  </div>
                )}
              </div>

              {/* Connected DSP indicator */}
              <button
                type="button"
                onClick={() => setShowDspModal(true)}
                className="flex items-center gap-1.5 text-[11px] font-semibold text-zinc-300 bg-white/[0.06] hover:bg-white/10 px-2.5 py-1 rounded-full shrink-0 transition-colors"
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    connectedDsp === 'Spotify' ? 'bg-[#1DB954]' : 'bg-[#FA2D48]'
                  }`}
                />
                <span>{connectedDsp}</span>
              </button>
            </div>

            {/* Now Playing Card */}
            {currentPlayingSong && (
              <div className="bg-[#15151C]/90 border border-white/[0.08] rounded-2xl p-3 space-y-2.5 shadow-xl">
                <div className="flex items-center gap-3">
                  <div className="w-16 h-16 rounded-xl overflow-hidden bg-zinc-800 shrink-0 shadow-md relative">
                    {currentPlayingSong.coverArt ? (
                      <img
                        src={currentPlayingSong.coverArt}
                        alt={currentPlayingSong.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-zinc-500">
                        <Music size={22} />
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 text-[10px] font-semibold text-zinc-400">
                      <Volume2 size={11} className="text-[#FF2956]" />
                      <span>
                        {roomMode === 'buying'
                          ? 'Buying Party Focus'
                          : loopFocus && activeQueueSongs.length <= 1
                          ? 'Auto-Looping · Counts 1:1'
                          : 'Spinning Live · Counts 1:1'}
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-white truncate mt-0.5">
                      {currentPlayingSong.title}
                    </h3>
                    <p className="text-xs text-zinc-400 truncate">{currentPlayingSong.artistName}</p>
                  </div>

                  {isHosting && (
                    <button
                      type="button"
                      onClick={() => setShowQueueSheet(true)}
                      className="h-9 px-2.5 rounded-xl bg-white/[0.07] hover:bg-white/15 flex items-center gap-1 text-[11px] font-semibold text-zinc-200 shrink-0 transition-colors"
                    >
                      <ListMusic size={14} />
                      <span>Queue ({activeQueueSongs.length})</span>
                    </button>
                  )}
                </div>

                {/* Live Track Scrubber */}
                <div className="space-y-1">
                  <div className="h-1 w-full bg-white/10 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-[#FF2956] to-pink-400 transition-all duration-700"
                      style={{ width: `${trackPct}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[10px] text-zinc-500 tabular-nums">
                    <span>{formatTimer(trackElapsedSec)}</span>
                    <span>{currentPlayingSong.duration}</span>
                  </div>
                </div>

                {/* Unboxed Session Telemetry Strip */}
                <div className="flex items-center justify-between text-[11px] text-zinc-300 pt-1 border-t border-white/[0.06] tabular-nums">
                  <span>
                    <strong className="text-white font-bold">{sessionPlays.toLocaleString()}</strong> session plays
                  </span>
                  <span aria-hidden="true" className="text-zinc-600">·</span>
                  <span>
                    Peak <strong className="text-white font-bold">{peakListeners.toLocaleString()}</strong>
                  </span>
                  <span aria-hidden="true" className="text-zinc-600">·</span>
                  <span>
                    Est. <strong className="text-emerald-400 font-bold">+{Math.min(roomMode === 'buying' ? 9 : 15, Math.max(2, Math.round(Math.log10(Math.max(10, peakListeners)) * 2.5 + (hype / 100) * 3)))}%</strong> boost
                  </span>
                </div>

                {/* Live Buying Party Goal Progress */}
                {isHosting && roomMode === 'buying' && (
                  <div className="pt-1.5 border-t border-white/[0.06] space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-pink-300 flex items-center gap-1">
                        <Receipt size={12} />
                        <span>Confirmed iTunes Buys</span>
                      </span>
                      <span className="font-bold text-white tabular-nums">
                        {liveBuyingCount.toLocaleString()} / {buyingGoal.toLocaleString()} copies
                      </span>
                    </div>
                    <div className="h-1.5 w-full bg-white/10 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-emerald-400 to-cyan-400 transition-all duration-700"
                        style={{ width: `${buyingPct}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* 3. PINNED HOST MESSAGE */}
          <div className="relative z-10 px-4 py-2 bg-white/[0.04] border-b border-white/[0.06] flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <Pin size={12} className="text-[#FF2956] shrink-0" />
              <p className="text-[11px] text-zinc-200 truncate">{roomPinnedNote}</p>
            </div>
            {isHosting && (
              <button
                type="button"
                onClick={() => {
                  setPinDraft(roomPinnedNote);
                  setShowEditPinModal(true);
                }}
                className="text-[11px] font-semibold text-zinc-400 hover:text-white shrink-0"
              >
                Edit
              </button>
            )}
          </div>

          {/* 4. LIVE CHAT FEED */}
          <div className="relative z-10 flex-1 min-h-0 overflow-y-auto px-4 py-3 space-y-2.5 custom-scroll">
            {chat.map((m) => (
              <div key={m.id} className="text-xs leading-snug">
                {m.role === 'system' ? (
                  <div className="py-1.5 px-2.5 rounded-lg bg-white/[0.04] border border-white/[0.06] text-[11px] text-zinc-300">
                    {m.msg}
                  </div>
                ) : m.role === 'receipt' ? (
                  <div className="py-1.5 px-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/25 text-[11px] text-emerald-200 flex items-center gap-1.5">
                    <ShoppingBag size={12} className="text-emerald-400 shrink-0" />
                    <span>
                      <strong className="font-bold text-white">@{m.handle}</strong> {m.msg}
                    </span>
                  </div>
                ) : (
                  <div className="flex items-baseline gap-1.5">
                    <span
                      className={`font-bold shrink-0 ${
                        m.role === 'host'
                          ? 'text-[#FF2956]'
                          : m.role === 'guest'
                          ? 'text-sky-400'
                          : 'text-zinc-300'
                      }`}
                    >
                      {m.role === 'host' ? `${m.user} [HOST]` : `@${m.handle}`}
                    </span>
                    {m.dsp && m.role !== 'host' && (
                      <span
                        className={`text-[9px] font-bold shrink-0 ${
                          m.dsp === 'Spotify' ? 'text-[#1DB954]' : 'text-[#FA2D48]'
                        }`}
                      >
                        {m.dsp === 'Spotify' ? 'S' : 'AM'}
                      </span>
                    )}
                    <span className="text-zinc-200 break-words">{m.msg}</span>
                  </div>
                )}
              </div>
            ))}
            <div ref={chatEndRef} />
          </div>

          {/* 5. CHAT INPUT & HOST STUDIO CONTROLS */}
          <div className="relative z-20 px-3 pt-2 pb-3 border-t border-white/[0.08] bg-black/80 backdrop-blur-md space-y-2 shrink-0">
            <form onSubmit={handleSendChat} className="flex items-center gap-2">
              <input
                type="text"
                value={chatDraft}
                onChange={(e) => setChatDraft(e.target.value)}
                placeholder={isHosting ? `Chat as ${artist.name}...` : 'Say something to the room...'}
                className="flex-1 h-10 px-3.5 rounded-full bg-white/[0.08] border border-white/10 text-xs text-white placeholder:text-zinc-500 outline-none focus:border-[#FF2956]"
              />
              <button
                type="submit"
                className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white shrink-0 transition-colors"
                aria-label="Send message"
              >
                <Send size={15} />
              </button>
              <button
                type="button"
                onClick={triggerHeartBurst}
                className="h-10 px-3 rounded-full bg-[#FF2956]/15 hover:bg-[#FF2956]/25 border border-[#FF2956]/30 flex items-center gap-1 text-[#FF2956] text-xs font-bold shrink-0 active:scale-95 transition-transform"
              >
                <Heart size={15} fill="currentColor" />
                {heartCount > 0 && <span className="tabular-nums">{formatCompact(heartCount)}</span>}
              </button>
            </form>

            {isHosting && (
              <div className="grid grid-cols-4 gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setMicOn((m) => !m);
                    showToast(!micOn ? 'Mic is live — voice ducking enabled' : 'Mic muted');
                  }}
                  className={`h-10 rounded-xl flex items-center justify-center gap-1.5 text-[11px] font-semibold transition-colors ${
                    micOn
                      ? 'bg-[#FF2956] text-white'
                      : 'bg-white/[0.07] text-zinc-300 hover:bg-white/15'
                  }`}
                >
                  {micOn ? <Mic size={14} /> : <MicOff size={14} />}
                  <span>{micOn ? 'Mic On' : 'Muted'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleToggleGuestSpeaker}
                  className={`h-10 rounded-xl flex items-center justify-center gap-1.5 text-[11px] font-semibold transition-colors ${
                    guestSpeaker
                      ? 'bg-sky-500/20 border border-sky-400/40 text-sky-300'
                      : 'bg-white/[0.07] text-zinc-300 hover:bg-white/15'
                  }`}
                >
                  <UserPlus size={14} />
                  <span>{guestSpeaker ? 'Drop Guest' : 'Call-In'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleHostShoutout}
                  disabled={shoutoutCooldown > 0}
                  className="h-10 rounded-xl bg-white/[0.07] hover:bg-white/15 disabled:opacity-45 text-zinc-200 flex items-center justify-center gap-1 text-[11px] font-semibold transition-colors"
                >
                  <Megaphone size={14} />
                  <span>{shoutoutCooldown > 0 ? `${shoutoutCooldown}s` : 'Rally'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowQueueSheet(true)}
                  className="h-10 rounded-xl bg-white/[0.07] hover:bg-white/15 text-zinc-200 flex items-center justify-center gap-1 text-[11px] font-semibold transition-colors"
                >
                  <SkipForward size={14} />
                  <span>Queue</span>
                </button>
              </div>
            )}
          </div>

          {/* LIVE QUEUE SHEET */}
          {showQueueSheet && (
            <div
              onClick={() => setShowQueueSheet(false)}
              className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end justify-center"
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-[430px] max-h-[75vh] bg-[#15151C] rounded-t-3xl p-5 flex flex-col gap-3 border-t border-white/10"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-base font-bold text-white">Station Spin Queue</h3>
                    <p className="text-xs text-zinc-400">Add or skip tracks during your live party</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowQueueSheet(false)}
                    className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-white"
                  >
                    <X size={16} />
                  </button>
                </div>

                {roomMode !== 'album' && (
                  <button
                    type="button"
                    onClick={() => setLoopFocus((l) => !l)}
                    className={`w-full py-2.5 px-3 rounded-xl flex items-center justify-between text-xs font-semibold border transition-colors ${
                      loopFocus
                        ? 'bg-[#FF2956]/15 border-[#FF2956]/40 text-white'
                        : 'bg-white/5 border-white/10 text-zinc-300'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <Repeat size={14} className={loopFocus ? 'text-[#FF2956]' : ''} />
                      <span>Auto-Loop Focus Track</span>
                    </span>
                    <span>{loopFocus ? 'On' : 'Off'}</span>
                  </button>
                )}

                <div className="flex-1 overflow-y-auto space-y-2 custom-scroll pr-1">
                  <p className="text-[11px] font-semibold text-zinc-400">Up Next</p>
                  {activeQueueSongs.map((s, idx) => {
                    const isCurr = idx === queueIndex % activeQueueSongs.length;
                    return (
                      <div
                        key={`${s.id}-${idx}`}
                        className={`p-2.5 rounded-xl flex items-center gap-3 ${
                          isCurr ? 'bg-[#FF2956]/15 border border-[#FF2956]/30' : 'bg-white/5'
                        }`}
                      >
                        <img
                          src={s.coverArt || artist.profilePic || ''}
                          alt=""
                          referrerPolicy="no-referrer"
                          className="w-10 h-10 rounded-lg object-cover bg-zinc-800 shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold text-white truncate">{s.title}</p>
                          <p className="text-[11px] text-zinc-400">
                            {isCurr ? 'Now Spinning' : `Track ${idx + 1}`}
                          </p>
                        </div>
                        {!isCurr && (
                          <button
                            type="button"
                            onClick={() => {
                              setQueueIndex(idx);
                              setTrackElapsedSec(0);
                              setShowQueueSheet(false);
                            }}
                            className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] font-semibold text-white"
                          >
                            Play
                          </button>
                        )}
                      </div>
                    );
                  })}

                  <p className="text-[11px] font-semibold text-zinc-400 pt-2">Add from Catalog</p>
                  {releasedSongs
                    .filter((s) => !queueSongIds.includes(s.id))
                    .slice(0, 8)
                    .map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => {
                          setQueueSongIds((prev) => [...prev, s.id]);
                          showToast(`Added "${s.title}" to queue`);
                        }}
                        className="w-full p-2.5 rounded-xl bg-white/[0.04] hover:bg-white/10 flex items-center gap-3 text-left transition-colors"
                      >
                        <img
                          src={s.coverArt || artist.profilePic || ''}
                          alt=""
                          referrerPolicy="no-referrer"
                          className="w-9 h-9 rounded-lg object-cover bg-zinc-800 shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-semibold text-white truncate">{s.title}</p>
                          <p className="text-[11px] text-zinc-500">{s.duration || '3:12'}</p>
                        </div>
                        <Plus size={16} className="text-[#FF2956] shrink-0" />
                      </button>
                    ))}
                </div>
              </div>
            </div>
          )}

          {/* EDIT PINNED MESSAGE MODAL */}
          {showEditPinModal && (
            <div
              onClick={() => setShowEditPinModal(false)}
              className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-[390px] bg-[#15151C] rounded-2xl p-5 space-y-3 border border-white/10"
              >
                <h3 className="text-sm font-bold text-white">Edit Pinned Host Note</h3>
                <input
                  type="text"
                  maxLength={110}
                  value={pinDraft}
                  onChange={(e) => setPinDraft(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl bg-black/50 border border-white/10 text-xs text-white outline-none focus:border-[#FF2956]"
                />
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setShowEditPinModal(false)}
                    className="flex-1 h-10 rounded-xl bg-white/10 text-xs font-semibold text-zinc-300"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setRoomPinnedNote(pinDraft.trim() || roomPinnedNote);
                      setShowEditPinModal(false);
                    }}
                    className="flex-1 h-10 rounded-xl bg-[#FF2956] text-xs font-bold text-white"
                  >
                    Save Pin
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ============================================================================
  // RENDER: MAIN STATIONHEAD APP SHELL (Home / Discover / Activity / Channel)
  // ============================================================================
  return (
    <div className="h-full w-full bg-[#050507] text-white flex justify-center overflow-hidden select-none">
      <div className="h-full w-full max-w-[430px] mx-auto bg-[#09090D] border-x border-white/10 shadow-2xl flex flex-col relative overflow-hidden">
        {/* Toast notification */}
        {toastMsg && (
          <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[60] max-w-[360px] px-4 py-2 rounded-full bg-white text-black text-xs font-bold shadow-2xl animate-in fade-in duration-150">
            {toastMsg}
          </div>
        )}

        {/* TOP APP HEADER */}
        <header className="px-4 py-3 flex items-center justify-between gap-3 border-b border-white/[0.08] bg-[#09090D]/95 backdrop-blur-md shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={onBack}
              className="w-9 h-9 rounded-full bg-white/[0.06] hover:bg-white/12 flex items-center justify-center text-white shrink-0 transition-colors"
              aria-label="Back to phone"
            >
              <ChevronLeft size={20} />
            </button>
            <div className="flex items-center gap-1.5 min-w-0">
              <div className="w-6 h-6 rounded-full bg-gradient-to-tr from-[#FF2956] to-pink-500 flex items-center justify-center shrink-0">
                <Radio size={13} className="text-white" />
              </div>
              <span className="text-base font-black tracking-tight lowercase text-white whitespace-nowrap">
                stationhead
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowDspModal(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/[0.07] hover:bg-white/15 border border-white/10 text-[11px] font-semibold text-zinc-200 shrink-0 transition-colors"
          >
            <span
              className={`w-2 h-2 rounded-full ${
                connectedDsp === 'Spotify' ? 'bg-[#1DB954]' : 'bg-[#FA2D48]'
              }`}
            />
            <span>{connectedDsp}</span>
          </button>
        </header>

        {/* SCROLLABLE BODY */}
        <main className="flex-1 min-h-0 overflow-y-auto custom-scroll pb-4">
          {/* ---------------- TAB 1: HOME ---------------- */}
          {activeTab === 'home' && (
            <div className="px-4 py-4 space-y-6">
              {/* Your Official Station Banner */}
              <section className="rounded-2xl bg-[#14141B] border border-white/[0.08] p-4 space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full overflow-hidden bg-zinc-800 shrink-0 border border-white/10">
                    {artist.profilePic ? (
                      <img
                        src={artist.profilePic}
                        alt={artist.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-base font-bold text-zinc-400">
                        {artist.name.charAt(0)}
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1">
                      <h2 className="text-sm font-bold text-white truncate">{artist.name}</h2>
                      <CheckCircle2 size={13} className="text-[#38BDF8] shrink-0" />
                    </div>
                    <p className="text-xs text-zinc-400 truncate">
                      @{artistHandle} · {formatCompact(stationFollowers)} station followers
                    </p>
                  </div>
                  <span className="text-[11px] font-semibold text-zinc-400 tabular-nums shrink-0">
                    ~{formatCompact(maxPotentialListeners)} reach
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => openStudioSetup('listening')}
                    className="h-11 rounded-xl bg-[#FF2956] hover:bg-[#ff4068] text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Mic size={14} />
                    <span>Listening Party</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openStudioSetup('buying')}
                    className="h-11 rounded-xl bg-white/[0.08] hover:bg-white/15 text-white text-xs font-bold flex items-center justify-center gap-1.5 border border-white/10 transition-colors cursor-pointer"
                  >
                    <ShoppingBag size={14} className="text-emerald-400" />
                    <span>Buying Party</span>
                  </button>
                </div>
              </section>

              {/* Live Now Channels */}
              <section className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-bold text-white">Live Channels</h3>
                  <button
                    type="button"
                    onClick={() => setActiveTab('discover')}
                    className="text-xs font-semibold text-zinc-400 hover:text-white"
                  >
                    See all
                  </button>
                </div>

                {communityStations.slice(0, 4).map((st) => (
                  <div
                    key={st.id}
                    onClick={() => handleTuneInStation(st)}
                    className="rounded-2xl bg-[#14141B] hover:bg-[#1A1A23] border border-white/[0.07] p-3.5 flex items-center gap-3 cursor-pointer transition-colors"
                  >
                    <div className="relative w-14 h-14 rounded-xl overflow-hidden bg-zinc-800 shrink-0">
                      {st.coverArt ? (
                        <img
                          src={st.coverArt}
                          alt={st.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-zinc-500">
                          <Radio size={20} />
                        </div>
                      )}
                      <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded bg-[#FF2956] text-[8px] font-extrabold text-white">
                        LIVE
                      </span>
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1">
                        <h4 className="text-xs font-bold text-white truncate">{st.title}</h4>
                      </div>
                      <p className="text-[11px] text-zinc-400 truncate mt-0.5">
                        @{st.hostHandle} · Spinning {st.songTitle}
                      </p>
                      <div className="flex items-center gap-2 text-[11px] text-zinc-400 mt-1 tabular-nums">
                        <span className="text-zinc-200 font-semibold">{st.listeners.toLocaleString()} listening</span>
                        <span aria-hidden="true">·</span>
                        <span>{st.mode === 'buying' ? 'Buying Party' : 'Listening Party'}</span>
                      </div>
                    </div>

                    <span className="px-3 py-1.5 rounded-full bg-white text-black text-[11px] font-bold shrink-0">
                      Tune In
                    </span>
                  </div>
                ))}
              </section>

              {/* Upcoming Scheduled Parties */}
              <section className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-bold text-white">Upcoming Parties</h3>
                  <button
                    type="button"
                    onClick={() => {
                      if (releasedSongs.length === 0) {
                        showToast('Release a track first to schedule a party.');
                        return;
                      }
                      setShowScheduleModal(true);
                    }}
                    className="text-xs font-semibold text-[#FF2956] hover:underline flex items-center gap-1"
                  >
                    <Plus size={13} />
                    <span>Schedule</span>
                  </button>
                </div>

                {scheduledParties.length === 0 ? (
                  <div className="rounded-2xl bg-[#14141B] border border-white/[0.07] p-5 text-center space-y-1">
                    <p className="text-xs font-semibold text-zinc-300">No upcoming parties yet</p>
                    <p className="text-[11px] text-zinc-500">
                      Release a song to unlock fan and official listening parties.
                    </p>
                  </div>
                ) : (
                  scheduledParties.map((party) => {
                    const isGoing = Boolean(rsvpMap[party.id] ?? party.isRsvped);
                    return (
                      <div
                        key={party.id}
                        className="rounded-2xl bg-[#14141B] border border-white/[0.07] p-3.5 flex items-center gap-3"
                      >
                        <div className="w-12 h-12 rounded-xl overflow-hidden bg-zinc-800 shrink-0">
                          {party.coverArt ? (
                            <img
                              src={party.coverArt}
                              alt=""
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-zinc-500">
                              <Calendar size={18} />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <h4 className="text-xs font-bold text-white truncate">{party.title}</h4>
                          <p className="text-[11px] text-zinc-400 truncate mt-0.5">
                            {party.scheduledLabel} · @{party.hostHandle}
                          </p>
                          <p className="text-[11px] text-zinc-500 mt-0.5 tabular-nums">
                            {(party.rsvpCount + (isGoing ? 1 : 0)).toLocaleString()} going
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setRsvpMap((prev) => ({ ...prev, [party.id]: !isGoing }));
                            showToast(!isGoing ? 'Reminder set for party!' : 'Removed reminder');
                          }}
                          className={`px-3 py-1.5 rounded-full text-[11px] font-bold shrink-0 transition-colors ${
                            isGoing
                              ? 'bg-white/10 text-emerald-400 border border-emerald-500/30'
                              : 'bg-white/10 hover:bg-white/20 text-white'
                          }`}
                        >
                          {isGoing ? 'Going' : 'Remind Me'}
                        </button>
                      </div>
                    );
                  })
                )}
              </section>
            </div>
          )}

          {/* ---------------- TAB 2: DISCOVER ---------------- */}
          {activeTab === 'discover' && (
            <div className="px-4 py-4 space-y-5">
              <div className="relative">
                <Search
                  size={15}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500"
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search stations, artists, or songs..."
                  className="w-full h-10 pl-9 pr-4 rounded-full bg-[#15151C] border border-white/10 text-xs text-white placeholder:text-zinc-500 outline-none focus:border-[#FF2956]"
                />
              </div>

              <div className="flex items-center gap-1.5 p-1 bg-[#14141B] rounded-xl">
                {(
                  [
                    { id: 'all', label: 'All Live' },
                    { id: 'listening', label: 'Listening' },
                    { id: 'buying', label: 'Buying' },
                    { id: 'album', label: 'Albums' },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setDiscoverFilter(f.id)}
                    className={`flex-1 py-2 rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap ${
                      discoverFilter === f.id
                        ? 'bg-white text-black'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <section className="space-y-2.5">
                <h3 className="text-sm font-bold text-white">Trending Stations</h3>
                {filteredDiscoverStations.length === 0 ? (
                  <div className="rounded-2xl bg-[#14141B] p-5 text-center text-xs text-zinc-400">
                    No live channels match that filter right now. Start your own station below!
                  </div>
                ) : (
                  filteredDiscoverStations.map((st, idx) => (
                    <div
                      key={st.id}
                      onClick={() => handleTuneInStation(st)}
                      className="rounded-2xl bg-[#14141B] hover:bg-[#1B1B24] border border-white/[0.07] p-3 flex items-center gap-3 cursor-pointer transition-colors"
                    >
                      <span className="w-5 text-center text-xs font-bold text-zinc-500 tabular-nums shrink-0">
                        {idx + 1}
                      </span>
                      <img
                        src={st.coverArt || artist.profilePic || ''}
                        alt=""
                        referrerPolicy="no-referrer"
                        className="w-12 h-12 rounded-xl object-cover bg-zinc-800 shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <h4 className="text-xs font-bold text-white truncate">{st.title}</h4>
                        <p className="text-[11px] text-zinc-400 truncate">
                          @{st.hostHandle} · {st.songTitle}
                        </p>
                        <p className="text-[11px] text-zinc-500 tabular-nums">
                          {st.listeners.toLocaleString()} listeners · {st.dsp === 'Both' ? 'Spotify & Apple' : st.dsp}
                        </p>
                      </div>
                      <ArrowUpRight size={16} className="text-zinc-400 shrink-0" />
                    </div>
                  ))
                )}
              </section>

              {/* Quick Launch Buying Goals for Player's Singles */}
              {releasedSongs.length > 0 && (
                <section className="space-y-2.5">
                  <h3 className="text-sm font-bold text-white">Your Buying Party Targets</h3>
                  {releasedSongs.slice(0, 4).map((song) => {
                    const price = song.itunesPrice || 1.29;
                    const doneToday =
                      stationheadData.lastBuyingPartyDayBySong?.[song.id] === totalCurrentDay;
                    return (
                      <div
                        key={song.id}
                        className="rounded-2xl bg-[#14141B] border border-white/[0.07] p-3 flex items-center gap-3"
                      >
                        <img
                          src={song.coverArt || artist.profilePic || ''}
                          alt=""
                          referrerPolicy="no-referrer"
                          className="w-11 h-11 rounded-lg object-cover bg-zinc-800 shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <h4 className="text-xs font-bold text-white truncate">{song.title}</h4>
                          <p className="text-[11px] text-zinc-400 tabular-nums">
                            ${price.toFixed(2)} iTunes · {(song.itunesSales || 0).toLocaleString()} sold
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => openStudioSetup('buying', song.id)}
                          disabled={doneToday}
                          className="px-3 py-1.5 rounded-full bg-white/10 hover:bg-[#FF2956] disabled:opacity-40 text-[11px] font-bold text-white transition-colors shrink-0"
                        >
                          {doneToday ? 'Done Today' : 'Host Push'}
                        </button>
                      </div>
                    );
                  })}
                </section>
              )}
            </div>
          )}

          {/* ---------------- TAB 3: ACTIVITY ---------------- */}
          {activeTab === 'activity' && (
            <div className="px-4 py-4 space-y-4">
              <h2 className="text-base font-bold text-white">Station Activity</h2>
              <div className="space-y-2.5">
                {activityFeed.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-2xl bg-[#14141B] border border-white/[0.07] p-3.5 flex items-start gap-3"
                  >
                    <div
                      className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                        item.kind === 'buy'
                          ? 'bg-emerald-500/15 text-emerald-400'
                          : item.kind === 'live'
                          ? 'bg-[#FF2956]/15 text-[#FF2956]'
                          : 'bg-sky-500/15 text-sky-400'
                      }`}
                    >
                      {item.kind === 'buy' ? (
                        <ShoppingBag size={16} />
                      ) : item.kind === 'live' ? (
                        <Radio size={16} />
                      ) : (
                        <Users size={16} />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs text-zinc-200 leading-snug">{item.text}</p>
                      <p className="text-[11px] text-zinc-500 mt-1">{item.time}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ---------------- TAB 4: PROFILE / CHANNEL ---------------- */}
          {activeTab === 'profile' && (
            <div className="px-4 py-4 space-y-6">
              <div className="flex items-center gap-3.5">
                <div className="w-16 h-16 rounded-full overflow-hidden bg-zinc-800 border-2 border-[#FF2956] shrink-0">
                  {artist.profilePic ? (
                    <img
                      src={artist.profilePic}
                      alt={artist.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-xl font-bold text-zinc-400">
                      {artist.name.charAt(0)}
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <h2 className="text-base font-bold text-white truncate">{artist.name}</h2>
                    <CheckCircle2 size={14} className="text-[#38BDF8] shrink-0" />
                  </div>
                  <p className="text-xs text-zinc-400">@{artistHandle}</p>
                  <p className="text-xs text-zinc-300 mt-1">
                    Official Stationhead channel · Connected to {connectedDsp}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5 text-center">
                <div className="rounded-2xl bg-[#14141B] border border-white/[0.07] p-3">
                  <p className="text-base font-bold text-white tabular-nums">
                    {formatCompact(stationFollowers)}
                  </p>
                  <p className="text-[11px] text-zinc-400">Followers</p>
                </div>
                <div className="rounded-2xl bg-[#14141B] border border-white/[0.07] p-3">
                  <p className="text-base font-bold text-white tabular-nums">
                    {stationheadData.totalBroadcasts || pastBroadcasts.length}
                  </p>
                  <p className="text-[11px] text-zinc-400">Shows</p>
                </div>
                <div className="rounded-2xl bg-[#14141B] border border-white/[0.07] p-3">
                  <p className="text-base font-bold text-white tabular-nums">
                    {formatCompact(stationheadData.totalBuyingPartySales || 0)}
                  </p>
                  <p className="text-[11px] text-zinc-400">iTunes Sold</p>
                </div>
              </div>

              {/* Past Broadcasts Archive */}
              <section className="space-y-2.5">
                <h3 className="text-sm font-bold text-white">Past Broadcasts</h3>
                {pastBroadcasts.length === 0 ? (
                  <div className="rounded-2xl bg-[#14141B] border border-white/[0.07] p-5 text-center space-y-2">
                    <p className="text-xs text-zinc-400">You haven't hosted a Stationhead show yet.</p>
                    <button
                      type="button"
                      onClick={() => openStudioSetup('listening')}
                      className="px-4 py-2 rounded-full bg-[#FF2956] text-xs font-bold text-white"
                    >
                      Go On Air
                    </button>
                  </div>
                ) : (
                  pastBroadcasts.map((rec) => (
                    <div
                      key={rec.id}
                      className="rounded-2xl bg-[#14141B] border border-white/[0.07] p-3 flex items-center gap-3"
                    >
                      <img
                        src={rec.coverArt || artist.profilePic || ''}
                        alt=""
                        referrerPolicy="no-referrer"
                        className="w-11 h-11 rounded-lg object-cover bg-zinc-800 shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <h4 className="text-xs font-bold text-white truncate">{rec.title}</h4>
                        <p className="text-[11px] text-zinc-400 truncate">
                          {rec.focusTitle} · {rec.dateStr}
                        </p>
                        <p className="text-[11px] text-zinc-500 tabular-nums mt-0.5">
                          {rec.peakListeners.toLocaleString()} peak · {rec.sessionStreams.toLocaleString()} plays
                          {rec.buyingPartySales > 0 ? ` · ${rec.buyingPartySales.toLocaleString()} copies` : ''}
                        </p>
                      </div>
                      <span className="text-[11px] font-bold text-emerald-400 tabular-nums shrink-0">
                        {rec.multiplierApplied.toFixed(2)}x
                      </span>
                    </div>
                  ))
                )}
              </section>
            </div>
          )}
        </main>

        {/* PERSISTENT MINI-PLAYER (when Live Room is minimized) */}
        {isRoomActive && isRoomMinimized && currentPlayingSong && (
          <div
            onClick={() => setIsRoomMinimized(false)}
            className="mx-3 mb-2 rounded-2xl bg-[#1B1B24] border border-white/15 p-2.5 flex items-center gap-2.5 shadow-2xl cursor-pointer shrink-0"
          >
            <img
              src={currentPlayingSong.coverArt || ''}
              alt=""
              referrerPolicy="no-referrer"
              className="w-10 h-10 rounded-lg object-cover bg-zinc-800 shrink-0"
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span className="px-1.5 py-0.2 rounded bg-[#FF2956] text-[8px] font-extrabold text-white">
                  LIVE
                </span>
                <p className="text-xs font-bold text-white truncate">{roomTitle}</p>
              </div>
              <p className="text-[11px] text-zinc-400 truncate tabular-nums">
                {currentPlayingSong.title} · {listeners.toLocaleString()} listening
              </p>
            </div>
            {isHosting && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setMicOn((m) => !m);
                }}
                className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                  micOn ? 'bg-[#FF2956] text-white' : 'bg-white/10 text-zinc-400'
                }`}
              >
                {micOn ? <Mic size={15} /> : <MicOff size={15} />}
              </button>
            )}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setIsRoomMinimized(false);
              }}
              className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center text-white shrink-0"
            >
              <ChevronUp size={16} />
            </button>
          </div>
        )}

        {/* REAL STATIONHEAD 5-TAB BOTTOM NAVIGATION BAR */}
        <nav className="grid grid-cols-5 items-center h-16 px-2 border-t border-white/[0.08] bg-[#09090D]/95 backdrop-blur-md shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('home')}
            className={`flex flex-col items-center justify-center gap-1 h-full ${
              activeTab === 'home' ? 'text-white' : 'text-zinc-500 hover:text-zinc-300'
            }`}
          >
            <Radio size={20} className={activeTab === 'home' ? 'text-[#FF2956]' : ''} />
            <span className="text-[10px] font-semibold">Home</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('discover')}
            className={`flex flex-col items-center justify-center gap-1 h-full ${
              activeTab === 'discover' ? 'text-white' : 'text-zinc-500 hover:text-zinc-300'
            }`}
          >
            <Search size={20} className={activeTab === 'discover' ? 'text-[#FF2956]' : ''} />
            <span className="text-[10px] font-semibold">Discover</span>
          </button>

          <div className="flex items-center justify-center">
            <button
              type="button"
              onClick={() => openStudioSetup('listening')}
              className="w-12 h-12 rounded-full bg-gradient-to-tr from-[#FF2956] to-pink-500 hover:scale-105 active:scale-95 text-white flex items-center justify-center shadow-lg shadow-[#FF2956]/30 transition-transform cursor-pointer"
              title="Go On Air"
            >
              <Plus size={24} strokeWidth={2.5} />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setActiveTab('activity')}
            className={`flex flex-col items-center justify-center gap-1 h-full ${
              activeTab === 'activity' ? 'text-white' : 'text-zinc-500 hover:text-zinc-300'
            }`}
          >
            <Bell size={20} className={activeTab === 'activity' ? 'text-[#FF2956]' : ''} />
            <span className="text-[10px] font-semibold">Activity</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('profile')}
            className={`flex flex-col items-center justify-center gap-1 h-full ${
              activeTab === 'profile' ? 'text-white' : 'text-zinc-500 hover:text-zinc-300'
            }`}
          >
            <User size={20} className={activeTab === 'profile' ? 'text-[#FF2956]' : ''} />
            <span className="text-[10px] font-semibold">Channel</span>
          </button>
        </nav>

        {/* ==================================================================== */}
        {/* MODAL: CONNECT STREAMING ACCOUNT (Spotify / Apple Music)            */}
        {/* ==================================================================== */}
        {showDspModal && (
          <div
            onClick={() => setShowDspModal(false)}
            className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[430px] bg-[#15151C] rounded-t-3xl sm:rounded-3xl p-5 space-y-4 border border-white/10"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-white">Connect Streaming Service</h3>
                <button
                  type="button"
                  onClick={() => setShowDspModal(false)}
                  className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-white"
                >
                  <X size={16} />
                </button>
              </div>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Stationhead links directly with your streaming account so every play inside live listening parties counts 1:1 on Spotify, Apple Music, and Billboard charts.
              </p>

              <div className="space-y-2.5">
                {(['Spotify', 'Apple Music'] as const).map((dsp) => {
                  const active = connectedDsp === dsp;
                  return (
                    <button
                      key={dsp}
                      type="button"
                      onClick={() => handleSwitchDsp(dsp)}
                      className={`w-full p-3.5 rounded-2xl border flex items-center justify-between transition-colors ${
                        active
                          ? 'bg-white/10 border-white/30'
                          : 'bg-white/[0.03] border-white/[0.08] hover:bg-white/[0.07]'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-9 h-9 rounded-xl flex items-center justify-center text-white font-bold text-xs ${
                            dsp === 'Spotify' ? 'bg-[#1DB954]' : 'bg-[#FA2D48]'
                          }`}
                        >
                          {dsp === 'Spotify' ? 'SP' : 'AM'}
                        </div>
                        <div className="text-left">
                          <p className="text-sm font-bold text-white">{dsp}</p>
                          <p className="text-[11px] text-zinc-400">
                            {dsp === 'Spotify' ? 'Premium 1:1 Stream Sync' : 'Subscription 1:1 Stream Sync'}
                          </p>
                        </div>
                      </div>
                      {active && <Check size={18} className="text-emerald-400" />}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* ==================================================================== */}
        {/* MODAL: GO ON AIR STUDIO SETUP                                        */}
        {/* ==================================================================== */}
        {showSetupModal && (
          <div
            onClick={() => setShowSetupModal(false)}
            className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[430px] max-h-[90vh] bg-[#14141B] rounded-t-3xl sm:rounded-3xl p-5 flex flex-col gap-4 border border-white/10 overflow-y-auto custom-scroll"
            >
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-white">Go On Air</h3>
                  <p className="text-xs text-zinc-400">Set up your live Stationhead broadcast</p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowSetupModal(false)}
                  className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-white"
                >
                  <X size={16} />
                </button>
              </div>

              {/* Mode Selector */}
              <div className="grid grid-cols-3 gap-1.5 p-1 bg-black/50 rounded-xl">
                {(
                  [
                    { id: 'listening', label: 'Listening' },
                    { id: 'buying', label: 'Buying Party' },
                    { id: 'album', label: 'Album Party' },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    disabled={m.id === 'album' && albumProjects.length === 0}
                    onClick={() => {
                      setSetupMode(m.id);
                      if (m.id === 'album' && selectedAlbumProject) {
                        setSetupQueueIds(selectedAlbumProject.tracks.map((t) => t.id));
                        setSetupStationTitle(`${selectedAlbumProject.title} Listening Party`);
                        setSetupPinnedNote(
                          `Track-by-track listening party for "${selectedAlbumProject.title}"!`
                        );
                      } else if (selectedFocusSong) {
                        setSetupQueueIds([selectedFocusSong.id]);
                        setSetupStationTitle(
                          m.id === 'buying'
                            ? `${selectedFocusSong.title} iTunes Buying Hour`
                            : `${selectedFocusSong.title} Listening Party`
                        );
                        setSetupPinnedNote(
                          m.id === 'buying'
                            ? `BUYING PARTY: Buy 1 copy of "${selectedFocusSong.title}" on iTunes & keep streaming!`
                            : `Keep volume up (not muted!) · Streaming "${selectedFocusSong.title}" on ${connectedDsp}!`
                        );
                      }
                    }}
                    className={`py-2 rounded-lg text-xs font-bold transition-colors disabled:opacity-30 ${
                      setupMode === m.id
                        ? 'bg-[#FF2956] text-white'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              {/* Focus Song or Album Selector */}
              {setupMode === 'album' ? (
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-zinc-300">Select Album / EP</label>
                  <select
                    value={setupAlbumTitle}
                    onChange={(e) => {
                      setSetupAlbumTitle(e.target.value);
                      const proj = albumProjects.find((p) => p.title === e.target.value);
                      if (proj) {
                        setSetupQueueIds(proj.tracks.map((t) => t.id));
                        setSetupStationTitle(`${proj.title} Listening Party`);
                      }
                    }}
                    className="w-full h-11 px-3 rounded-xl bg-black/50 border border-white/10 text-xs font-semibold text-white outline-none focus:border-[#FF2956]"
                  >
                    {albumProjects.map((p) => (
                      <option key={p.title} value={p.title} className="bg-zinc-900">
                        {p.title} ({p.tracks.length} tracks)
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-zinc-300">Focus Single / Track</label>
                  <select
                    value={setupSongId}
                    onChange={(e) => {
                      const nextId = e.target.value;
                      setSetupSongId(nextId);
                      setSetupQueueIds([nextId]);
                      const s = releasedSongs.find((x) => x.id === nextId);
                      if (s) {
                        setSetupStationTitle(
                          setupMode === 'buying'
                            ? `${s.title} iTunes Buying Hour`
                            : `${s.title} Listening Party`
                        );
                      }
                    }}
                    className="w-full h-11 px-3 rounded-xl bg-black/50 border border-white/10 text-xs font-semibold text-white outline-none focus:border-[#FF2956]"
                  >
                    {releasedSongs.map((s) => (
                      <option key={s.id} value={s.id} className="bg-zinc-900">
                        {s.title} ({formatCompact(s.streams || 0)} streams)
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Station Title & Pinned Banner */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-300">Station Title</label>
                <input
                  type="text"
                  maxLength={54}
                  value={setupStationTitle}
                  onChange={(e) => setSetupStationTitle(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl bg-black/50 border border-white/10 text-xs text-white outline-none focus:border-[#FF2956]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-300">Pinned Room Message</label>
                <input
                  type="text"
                  maxLength={100}
                  value={setupPinnedNote}
                  onChange={(e) => setSetupPinnedNote(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl bg-black/50 border border-white/10 text-xs text-white outline-none focus:border-[#FF2956]"
                />
              </div>

              {/* Buying Party Options */}
              {setupMode === 'buying' && (
                <div className="space-y-3 rounded-2xl bg-black/40 border border-white/[0.08] p-3.5">
                  {!buyingEligibility.ok ? (
                    <p className="text-xs text-rose-400 font-semibold">{buyingEligibility.reason}</p>
                  ) : (
                    <>
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-zinc-300">Buying Goal</span>
                        <span className="font-bold text-white tabular-nums">
                          {setupBuyingGoal.toLocaleString()} copies
                        </span>
                      </div>
                      <input
                        type="range"
                        min={25}
                        max={2500}
                        step={25}
                        value={setupBuyingGoal}
                        onChange={(e) => setSetupBuyingGoal(Number(e.target.value))}
                        className="w-full accent-[#FF2956]"
                      />

                      <div className="space-y-1.5 pt-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-zinc-300">
                            Optional Fan Fund Match
                          </span>
                          <span className="text-[11px] text-zinc-400 tabular-nums">
                            Balance: ${Math.floor(artist.stats.money || 0).toLocaleString()}
                          </span>
                        </div>
                        <div className="grid grid-cols-4 gap-1.5">
                          {[0, 500, 1500, 3500].map((amt) => (
                            <button
                              key={amt}
                              type="button"
                              disabled={amt > (artist.stats.money || 0)}
                              onClick={() => setSetupFanFundMatch(amt)}
                              className={`py-2 rounded-lg text-[11px] font-bold transition-colors disabled:opacity-30 ${
                                setupFanFundMatch === amt
                                  ? 'bg-emerald-500 text-black'
                                  : 'bg-white/[0.07] text-zinc-300 hover:bg-white/15'
                              }`}
                            >
                              {amt === 0 ? 'Organic' : `$${amt.toLocaleString()}`}
                            </button>
                          ))}
                        </div>
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* Realistic Forecast Summary */}
              <div className="rounded-2xl bg-white/[0.04] border border-white/[0.07] p-3.5 space-y-1.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-zinc-400">Expected Turnout</span>
                  <span className="font-bold text-white tabular-nums">
                    ~{setupProjections.estPeak.toLocaleString()} listeners
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-zinc-400">Realistic 2-Day Boost</span>
                  <span className="font-bold text-emerald-400 tabular-nums">
                    Up to +{setupProjections.estBoostPct}% streams
                  </span>
                </div>
                {setupMode === 'buying' && buyingEligibility.ok && (
                  <div className="flex items-center justify-between">
                    <span className="text-zinc-400">Est. iTunes Pure Sales</span>
                    <span className="font-bold text-pink-300 tabular-nums">
                      ~{setupProjections.totalEstCopies.toLocaleString()} copies
                    </span>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={handleStartBroadcast}
                disabled={setupMode === 'buying' && !buyingEligibility.ok}
                className="w-full h-12 rounded-full bg-[#FF2956] hover:bg-[#ff4068] disabled:opacity-35 text-white text-sm font-bold flex items-center justify-center gap-2 shadow-xl cursor-pointer transition-colors"
              >
                <Radio size={17} />
                <span>Go On Air</span>
              </button>
            </div>
          </div>
        )}

        {/* ==================================================================== */}
        {/* MODAL: SCHEDULE PARTY                                                */}
        {/* ==================================================================== */}
        {showScheduleModal && (
          <div
            onClick={() => setShowScheduleModal(false)}
            className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[430px] bg-[#14141B] rounded-t-3xl sm:rounded-3xl p-5 space-y-4 border border-white/10"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-white">Schedule Stationhead Party</h3>
                <button
                  type="button"
                  onClick={() => setShowScheduleModal(false)}
                  className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-white"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {(['listening', 'buying'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setSchedMode(m)}
                    className={`py-2.5 rounded-xl text-xs font-bold ${
                      schedMode === m ? 'bg-[#FF2956] text-white' : 'bg-white/[0.06] text-zinc-400'
                    }`}
                  >
                    {m === 'listening' ? 'Listening Party' : 'Buying Party'}
                  </button>
                ))}
              </div>

              <select
                value={schedSongId}
                onChange={(e) => setSchedSongId(e.target.value)}
                className="w-full h-11 px-3 rounded-xl bg-black/50 border border-white/10 text-xs font-semibold text-white outline-none"
              >
                {releasedSongs.map((s) => (
                  <option key={s.id} value={s.id} className="bg-zinc-900">
                    {s.title}
                  </option>
                ))}
              </select>

              <input
                type="text"
                value={schedTitle}
                onChange={(e) => setSchedTitle(e.target.value)}
                placeholder="Party title (optional)"
                className="w-full h-10 px-3 rounded-xl bg-black/50 border border-white/10 text-xs text-white placeholder:text-zinc-500 outline-none"
              />

              <select
                value={schedTimeLabel}
                onChange={(e) => setSchedTimeLabel(e.target.value)}
                className="w-full h-11 px-3 rounded-xl bg-black/50 border border-white/10 text-xs font-semibold text-white outline-none"
              >
                <option value="Tonight · 8:00 PM EST" className="bg-zinc-900">Tonight · 8:00 PM EST</option>
                <option value="Tomorrow · 12:00 PM EST" className="bg-zinc-900">Tomorrow · 12:00 PM EST</option>
                <option value="Friday · Midnight Release Hour" className="bg-zinc-900">Friday · Midnight Release Hour</option>
              </select>

              <button
                type="button"
                onClick={handleSaveScheduledParty}
                className="w-full h-11 rounded-full bg-[#FF2956] text-xs font-bold text-white"
              >
                Post to Upcoming Feed
              </button>
            </div>
          </div>
        )}

        {/* ==================================================================== */}
        {/* MODAL: POST-BROADCAST SUMMARY RECAP                                  */}
        {/* ==================================================================== */}
        {summaryModal && (
          <div
            onClick={() => setSummaryModal(null)}
            className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[430px] bg-[#14141B] rounded-t-3xl sm:rounded-3xl p-5 space-y-4 border border-white/10 shadow-2xl"
            >
              <div className="flex items-center gap-3">
                <img
                  src={summaryModal.coverArt || artist.profilePic || ''}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="w-14 h-14 rounded-xl object-cover bg-zinc-800 shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-bold text-[#FF2956]">Broadcast Ended</p>
                  <h3 className="text-base font-bold text-white truncate">{summaryModal.title}</h3>
                  <p className="text-xs text-zinc-400 truncate">
                    {summaryModal.focusTitle} · {formatTimer(summaryModal.durationSec)}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 text-center">
                <div className="rounded-2xl bg-black/40 border border-white/[0.07] p-3">
                  <p className="text-lg font-bold text-white tabular-nums">
                    {summaryModal.peakListeners.toLocaleString()}
                  </p>
                  <p className="text-[11px] text-zinc-400">Peak Listeners</p>
                </div>
                <div className="rounded-2xl bg-black/40 border border-white/[0.07] p-3">
                  <p className="text-lg font-bold text-white tabular-nums">
                    +{summaryModal.sessionStreams.toLocaleString()}
                  </p>
                  <p className="text-[11px] text-zinc-400">Session Plays</p>
                </div>
              </div>

              <div className="rounded-2xl bg-black/40 border border-white/[0.07] p-3.5 space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-zinc-400">Spotify Plays Added</span>
                  <span className="font-semibold text-[#1DB954] tabular-nums">
                    +{summaryModal.spotifyStreams.toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-400">Apple Music Plays Added</span>
                  <span className="font-semibold text-[#FA2D48] tabular-nums">
                    +{summaryModal.appleStreams.toLocaleString()}
                  </span>
                </div>
                {summaryModal.buyingCopiesEligible > 0 && (
                  <>
                    <div className="flex justify-between pt-1.5 border-t border-white/[0.06]">
                      <span className="text-zinc-300 font-semibold">iTunes Chart-Eligible Sales</span>
                      <span className="font-bold text-emerald-400 tabular-nums">
                        +{summaryModal.buyingCopiesEligible.toLocaleString()} copies
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-zinc-500">Bulk-Filtered (Luminate)</span>
                      <span className="text-zinc-500 tabular-nums">
                        {summaryModal.buyingCopiesFiltered.toLocaleString()} copies
                      </span>
                    </div>
                  </>
                )}
                <div className="flex justify-between pt-1.5 border-t border-white/[0.06]">
                  <span className="text-zinc-400">New Followers</span>
                  <span className="font-semibold text-white tabular-nums">
                    +{summaryModal.followersGained.toLocaleString()}
                  </span>
                </div>
              </div>

              <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/25 px-3.5 py-2.5 text-xs text-emerald-300 font-semibold">
                {summaryModal.boostNote}
              </div>

              <button
                type="button"
                onClick={() => setSummaryModal(null)}
                className="w-full h-11 rounded-full bg-white text-black text-xs font-bold"
              >
                Done
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default StationheadApp;
