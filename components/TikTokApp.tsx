import React, { useState, useRef, useMemo, useEffect } from 'react';
import {
  ArtistProfile,
  TikTokVideo,
  TikTokComment,
  Song,
} from '../types';
import { REAL_ARTISTS, getSongCoverArt, POP_BASE_AVATAR } from '../constants';
import { isSameArtistName } from '../src/utils/aiChartEngine';
import {
  ChevronLeft,
  ChevronDown,
  ChevronUp,
  Bell,
  Share2,
  Bookmark,
  Heart,
  MessageCircle,
  Search,
  Play,
  Pause,
  Music,
  Video,
  Plus,
  Home,
  BarChart2,
  User,
  List,
  MapPin,
  X,
  Check,
  TrendingUp,
  Volume2,
  VolumeX,
  Send,
  Image as ImageIcon,
  Film,
  Sparkles,
  Link as LinkIcon,
  SlidersHorizontal,
  Pin,
  ChevronRight,
} from 'lucide-react';

interface TikTokAppProps {
  artist: ArtistProfile;
  onUpdateArtist: (updated: ArtistProfile) => void;
  onBack: () => void;
}

type MainTab = 'ForYou' | 'Charts' | 'Upload' | 'Analytics' | 'Profile';
type ProfileSubTab = 'sounds' | 'videos' | 'liked';
type ChartType = 'Top 50' | 'Viral 50';
type ChartRegion = 'US' | 'Global' | 'UK';

interface SoundEntry {
  id: string;
  songId?: string;
  title: string;
  artistName: string;
  artistAvatar: string;
  handle: string;
  coverArt: string;
  creations: number;
  duration: string;
  isPinned: boolean;
  isNew: boolean;
  isPlayer: boolean;
  isVerified: boolean;
  chartRank?: number;
  viralRank?: number;
  similarCount: number;
  playerSong?: Song;
}

interface FeedVideoItem {
  id: string;
  videoUrl?: string | null;
  thumbnail: string;
  caption: string;
  authorName: string;
  authorHandle: string;
  authorAvatar: string;
  isAuthorVerified: boolean;
  isArtistPost: boolean;
  isPlayerPost: boolean;
  views: number;
  likes: number;
  commentsCount: number;
  comments: TikTokComment[];
  soundId: string;
  soundTitle: string;
  soundArtist: string;
  soundCover: string;
  isLiked?: boolean;
  isPinned?: boolean;
  location?: string;
  backdropGradient?: string;
}

const LOCATIONS = [
  'Recording Studio',
  'Los Angeles, CA',
  'New York, NY',
  'London, UK',
  'Tour Backstage',
  'Nashville, TN',
  'Atlanta, GA',
];

const GRADIENT_BACKDROPS = [
  'from-rose-900 via-zinc-900 to-black',
  'from-indigo-950 via-slate-900 to-black',
  'from-fuchsia-950 via-zinc-900 to-black',
  'from-cyan-950 via-slate-900 to-black',
  'from-amber-950 via-stone-900 to-black',
  'from-emerald-950 via-zinc-900 to-black',
];

const formatNumber = (num: number | undefined | null): string => {
  if (!num || num < 0) return '0';
  if (num >= 1000000000) return (num / 1000000000).toFixed(1).replace(/\.0$/, '') + 'B';
  if (num >= 1000000) return (num / 1000000).toFixed(1).replace(/\.0$/, '') + 'M';
  if (num >= 1000) return (num / 1000).toFixed(1).replace(/\.0$/, '') + 'K';
  return Math.floor(num).toLocaleString();
};

const deterministicHash = (seed: string): number => {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h >>> 0);
};

const isVideoMedia = (src: string | null | undefined): boolean => {
  if (!src || typeof src !== 'string') return false;
  const s = src.toLowerCase().trim();
  if (s.startsWith('data:video/')) return true;
  if (s.startsWith('blob:') && !s.includes('image')) return true;
  const clean = s.split('?')[0].split('#')[0];
  return (
    clean.endsWith('.mp4') ||
    clean.endsWith('.webm') ||
    clean.endsWith('.mov') ||
    clean.endsWith('.ogg') ||
    clean.endsWith('.m4v')
  );
};

const VerifiedBadge: React.FC<{ size?: number }> = ({ size = 14 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    className="inline-block shrink-0"
    aria-label="Verified"
  >
    <circle cx="12" cy="12" r="10" fill="#20D5EC" />
    <path
      d="M8.5 12.2l2.3 2.3 4.8-4.8"
      stroke="#FFFFFF"
      strokeWidth="2.3"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

// Realistic TikTok video creations count (balanced & rewarding, never broken/extreme)
const getRealisticSoundCreations = (
  song: Song,
  artist: ArtistProfile,
  postsForSong: TikTokVideo[]
): number => {
  const streams = Math.max(0, song.streams || 0);
  // Smooth tiered curve based on real-life TikTok sound usage vs streaming tiers
  let streamBase = 0;
  if (streams < 10000) {
    streamBase = Math.floor(streams / 220);
  } else if (streams < 250000) {
    streamBase = Math.floor(45 + (streams - 10000) / 380);
  } else if (streams < 5000000) {
    streamBase = Math.floor(680 + (streams - 250000) / 850);
  } else if (streams < 50000000) {
    streamBase = Math.floor(6300 + (streams - 5000000) / 1100);
  } else {
    streamBase = Math.floor(47200 + (streams - 50000000) / 1450);
  }

  const postSparks = postsForSong.reduce(
    (sum, v) => sum + Math.floor(Math.sqrt(Math.max(100, v.views)) * 0.55 + 14),
    0
  );

  const ttFollowSpark = Math.floor(Math.sqrt(Math.max(0, artist.stats.tiktokFollowers || 0)) * 0.45);
  const hasSpedUp =
    Boolean(song.remixVersions?.some((r) => r.versionType === 'Sped Up')) ||
    song.title.toLowerCase().includes('sped up');
  const viralMult =
    (hasSpedUp ? 1.35 : 1) *
    (song.trajectoryArchetype === 'ViralTikTokSpike' ? 1.45 : 1);

  const savedEntry = (artist.tiktokSounds || []).find((ts) => ts.songId === song.id);
  const computed = Math.max(12, Math.floor((streamBase + postSparks + ttFollowSpark) * viralMult));
  return Math.max(computed, savedEntry?.creations || 0);
};

// Realistic TikTok views & engagement when posting a video (balanced by tier + FYP luck)
const computeRealisticVideoLaunchStats = (
  artist: ArtistProfile,
  song?: Song,
  hasRealVideo?: boolean
) => {
  const ttFollowers = Math.max(200, artist.stats.tiktokFollowers || 800);

  // Realistic organic FYP reach multiplier that tapers smoothly at mega-scale
  let baseViews = 0;
  if (ttFollowers < 5000) {
    baseViews = ttFollowers * (0.7 + Math.random() * 1.1) + 450 + Math.random() * 1200;
  } else if (ttFollowers < 100000) {
    baseViews = ttFollowers * (0.45 + Math.random() * 0.85) + 3500;
  } else if (ttFollowers < 2000000) {
    baseViews = ttFollowers * (0.28 + Math.random() * 0.55) + 25000;
  } else {
    // Superstar tier (like 10M-35M followers -> realistic 1.8M - 24M views)
    baseViews = Math.pow(ttFollowers, 0.91) * (0.45 + Math.random() * 0.95);
  }

  const songBoost = song
    ? 1 + Math.min(0.85, Math.log10(Math.max(100, song.streams || 100)) * 0.08)
    : 1;
  const mediaBoost = hasRealVideo ? 1.18 : 1.0;

  // ~14% chance of an organic For You Page push (still realistic, 2.2x-4.2x, not 1000x!)
  const fypRoll = Math.random();
  const viralMultiplier = fypRoll > 0.86 ? 2.2 + Math.random() * 1.8 : 0.85 + Math.random() * 0.45;

  const views = Math.max(320, Math.floor(baseViews * songBoost * mediaBoost * viralMultiplier));
  const likes = Math.max(28, Math.floor(views * (0.095 + Math.random() * 0.055)));
  const commentsCount = Math.max(3, Math.floor(views * (0.0045 + Math.random() * 0.0045)));

  // Balanced follower gain
  const gainedTtFollowers = Math.max(
    45,
    Math.min(
      Math.floor(ttFollowers * 0.035 + 15000),
      Math.floor(views * (0.011 + Math.random() * 0.009))
    )
  );
  const gainedTotalFollowers = Math.floor(gainedTtFollowers * 0.42);

  return {
    views,
    likes,
    commentsCount,
    gainedTtFollowers,
    gainedTotalFollowers,
    isBreakout: fypRoll > 0.86,
  };
};

const generateRealisticComments = (
  seedId: string,
  songTitle: string,
  artistName: string,
  countHint: number
): TikTokComment[] => {
  const handles = [
    'popcrave_stan',
    'vinylgirlie99',
    'nightdrive.wav',
    'tay_edits04',
    'chordprogressions',
    'festivalwristband',
    'midnightreplay',
    'chartwatcher.us',
    'melodyloopz',
    'tourbuspov',
  ];
  const templates = [
    `Wait "${songTitle}" is literally stuck in my head all day 😭🔥`,
    `The bridge on ${songTitle} >>> everything else on my fyp`,
    `${artistName} really knew what they were doing with this sound`,
    `Why is nobody talking about how clean this transition is`,
    `Added ${songTitle} straight to my liked songs after hearing 4 seconds`,
    `Okay wait drop the full visual for ${songTitle} right now!!`,
    `This sound is taking over my entire For You page 😭`,
    `Running this up to Top 50 this week no debate 📈`,
  ];

  const h = deterministicHash(seedId + songTitle);
  const totalComments = Math.min(8, Math.max(4, Math.floor(countHint > 100 ? 6 : 4)));
  const times = ['2m', '14m', '41m', '1h', '3h', '6h', '1d', '2d'];

  return Array.from({ length: totalComments }).map((_, idx) => {
    const pick = (h + idx * 7) % handles.length;
    const textPick = (h + idx * 3) % templates.length;
    const baseLikes = Math.max(4, Math.floor(((h >> (idx % 8)) % 420) * (countHint > 1000 ? 4 : 1)));
    return {
      id: `tt-c-${seedId}-${idx}`,
      author: handles[pick].replace(/[._]/g, ' '),
      handle: handles[pick],
      text: templates[textPick],
      likes: baseLikes,
      timeAgo: times[idx % times.length],
      isLiked: false,
      isCreatorLiked: idx === 0 && countHint > 50,
    };
  });
};

// Generates realistic creator/fan videos for any sound page or chart card
const buildCreatorVideosForSound = (
  sound: SoundEntry,
  playerVideos: TikTokVideo[],
  artist: ArtistProfile
): FeedVideoItem[] => {
  const playerMatching: FeedVideoItem[] = playerVideos
    .filter((v) => v.songId === sound.songId)
    .map((v) => ({
      id: v.id,
      videoUrl: v.videoUrl || (isVideoMedia(v.thumbnail) ? v.thumbnail : null),
      thumbnail: (!isVideoMedia(v.thumbnail) && v.thumbnail) ? v.thumbnail : sound.coverArt,
      caption: v.caption,
      authorName: artist.name,
      authorHandle: artist.name.replace(/\s+/g, '').toLowerCase(),
      authorAvatar: artist.profilePic || sound.coverArt,
      isAuthorVerified: true,
      isArtistPost: true,
      isPlayerPost: true,
      views: v.views,
      likes: v.likes,
      commentsCount: v.commentsCount ?? Math.max(6, Math.floor(v.likes * 0.06)),
      comments:
        v.comments && v.comments.length > 0
          ? v.comments
          : generateRealisticComments(v.id, sound.title, sound.artistName, v.views),
      soundId: sound.id,
      soundTitle: sound.title,
      soundArtist: sound.artistName,
      soundCover: sound.coverArt,
      isLiked: v.isLiked,
      isPinned: v.isPinned,
      location: v.location,
    }));

  // Scale number of fan cards to look realistic (1 to 12 cards depending on creations)
  const fanPoolCount = sound.creations < 30 ? 3 : sound.creations < 200 ? 6 : 9;
  const fanHandles = [
    'chloecore_',
    'marcus.moves',
    'mia.lip.sync',
    'lucas.on.tour',
    'aria_edits',
    'kenzie.pov',
    'devon_fx',
    'sienna.soundcheck',
    'jayden.replays',
  ];
  const fanCaptions = [
    `POV you heard "${sound.title}" once and now it's your whole personality`,
    `Me every morning getting ready to ${sound.title} by ${sound.artistName}`,
    `Attempting the ${sound.title} transition 😭 did it eat?`,
    `Car concert to ${sound.title} at 11pm hits different`,
    `This ${sound.artistName} bridge deserves a Grammy idc`,
    `Fit check while streaming ${sound.title} on loop ✨`,
    `When ${sound.title} comes on at the function`,
    `Wait for the beat drop on ${sound.title}!!`,
    `Core memory unlocked with ${sound.title}`,
  ];

  const baseScale = Math.max(400, Math.min(2800000, sound.creations * 14));
  const h = deterministicHash(sound.id + sound.title);

  const fanVideos: FeedVideoItem[] = Array.from({ length: fanPoolCount }).map((_, idx) => {
    const ratio = Math.max(0.08, 1 - idx * 0.14);
    const likes = Math.max(
      42,
      Math.floor((baseScale * 0.09 * ratio) * (0.6 + ((h + idx * 17) % 80) / 100))
    );
    const views = Math.max(likes * 8, Math.floor(likes * (8.5 + (idx % 4))));
    const handle = fanHandles[(h + idx) % fanHandles.length];
    return {
      id: `fan-${sound.id}-${idx}`,
      thumbnail: sound.coverArt,
      caption: fanCaptions[(h + idx * 3) % fanCaptions.length],
      authorName: handle.replace(/[._]/g, ' ').trim(),
      authorHandle: handle,
      authorAvatar: sound.artistAvatar || sound.coverArt,
      isAuthorVerified: idx === 0 && sound.creations > 50000,
      isArtistPost: idx === 0 && !sound.isPlayer,
      isPlayerPost: false,
      views,
      likes,
      commentsCount: Math.max(5, Math.floor(likes * 0.04)),
      comments: generateRealisticComments(`fan-${sound.id}-${idx}`, sound.title, sound.artistName, views),
      soundId: sound.id,
      soundTitle: sound.title,
      soundArtist: sound.artistName,
      soundCover: sound.coverArt,
      backdropGradient: GRADIENT_BACKDROPS[(h + idx) % GRADIENT_BACKDROPS.length],
    };
  });

  return [...playerMatching, ...fanVideos];
};

const TikTokApp: React.FC<TikTokAppProps> = ({ artist, onUpdateArtist, onBack }) => {
  const [activeTab, setActiveTab] = useState<MainTab>('Profile');
  const [profileSubTab, setProfileSubTab] = useState<ProfileSubTab>('sounds');
  const [viewingArtistName, setViewingArtistName] = useState<string | null>(null);
  const [selectedSoundPage, setSelectedSoundPage] = useState<SoundEntry | null>(null);

  // Charts state
  const [chartType, setChartType] = useState<ChartType>('Top 50');
  const [chartRegion, setChartRegion] = useState<ChartRegion>('US');
  const [showRegionMenu, setShowRegionMenu] = useState(false);

  // Audio / Sound Preview
  const [playingSoundId, setPlayingSoundId] = useState<string | null>(null);
  const [expandedSimilarIds, setExpandedSimilarIds] = useState<Set<string>>(() => new Set());
  const [showArtistAccountBanner, setShowArtistAccountBanner] = useState(true);

  // Profile Edit & Bio state
  const [showEditBioModal, setShowEditBioModal] = useState(false);
  const [bioDraft, setBioDraft] = useState(
    artist.tiktokBio || `Official ${artist.name} TikTok`
  );

  // Full-Screen Video Player & Comment Section
  const [activeVideoList, setActiveVideoList] = useState<FeedVideoItem[]>([]);
  const [activeVideoIndex, setActiveVideoIndex] = useState<number | null>(null);
  const [isPlayerPaused, setIsPlayerPaused] = useState(false);
  const [isPlayerMuted, setIsPlayerMuted] = useState(false);
  const [showCommentsDrawer, setShowCommentsDrawer] = useState(false);
  const [newCommentText, setNewCommentText] = useState('');
  const [heartBurst, setHeartBurst] = useState(false);

  // Local state synced for non-player videos (fan & NPC videos liked/commented)
  const [localVideoLikesMap, setLocalVideoLikesMap] = useState<Record<string, boolean>>(() => {
    const map: Record<string, boolean> = {};
    (artist.tiktokLikedVideoIds || []).forEach((id) => {
      map[id] = true;
    });
    return map;
  });
  const [localCommentsMap, setLocalCommentsMap] = useState<Record<string, TikTokComment[]>>({});
  const [localCommentLikesMap, setLocalCommentLikesMap] = useState<Record<string, boolean>>({});
  const [followedArtists, setFollowedArtists] = useState<Set<string>>(() => new Set());
  const [savedSounds, setSavedSounds] = useState<Set<string>>(
    () => new Set(artist.tiktokSavedSoundIds || [])
  );

  // Upload / Post Screen state
  const [caption, setCaption] = useState('');
  const [selectedSongId, setSelectedSongId] = useState('');
  const [uploadedVideoUrl, setUploadedVideoUrl] = useState<string | null>(null);
  const [thumbnailPic, setThumbnailPic] = useState<string | null>(null);
  const [postLocation, setPostLocation] = useState('Recording Studio');
  const [postVisibility, setPostVisibility] = useState<'Everyone' | 'Followers' | 'Only me'>('Everyone');
  const [allowComments, setAllowComments] = useState(true);
  const [pinToProfile, setPinToProfile] = useState(false);
  const [showSoundPickerModal, setShowSoundPickerModal] = useState(false);
  const [soundSearchQuery, setSoundSearchQuery] = useState('');
  const [soundPageSearchQuery, setSoundPageSearchQuery] = useState('');

  const mediaInputRef = useRef<HTMLInputElement>(null);
  const thumbInputRef = useRef<HTMLInputElement>(null);

  // Toast feedback
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 2800);
  };

  // Filtered player TikTok videos (respecting active group member perspective if active)
  const playerVideos = useMemo(() => {
    const all = artist.tiktokVideos || [];
    if (artist.activeMemberPerspectiveId) {
      return all.filter((v) => v.memberId === artist.activeMemberPerspectiveId);
    }
    return all;
  }, [artist.tiktokVideos, artist.activeMemberPerspectiveId]);

  const releasedSongs = useMemo(
    () => (artist.songs || []).filter((s) => s.status === 'Released'),
    [artist.songs]
  );
  const allRecordedSongs = useMemo(() => artist.songs || [], [artist.songs]);

  const playerHandle = useMemo(
    () => artist.name.replace(/[^a-zA-Z0-9_]/g, '').toLowerCase() || 'artist',
    [artist.name]
  );

  // Build Official Sounds for Player Artist Profile (Screenshots 2 & 4)
  const playerOfficialSounds: SoundEntry[] = useMemo(() => {
    const pinnedId = artist.tiktokPinnedSongId || releasedSongs[0]?.id;
    const sorted = [...releasedSongs].sort((a, b) => {
      if (a.id === pinnedId) return -1;
      if (b.id === pinnedId) return 1;
      return (b.streams || 0) - (a.streams || 0);
    });

    return sorted.map((song, idx) => {
      const posts = playerVideos.filter((v) => v.songId === song.id);
      const creations = getRealisticSoundCreations(song, artist, posts);
      const h = deterministicHash(song.id + song.title);
      return {
        id: `sound-player-${song.id}`,
        songId: song.id,
        title: song.title,
        artistName: artist.name,
        artistAvatar: artist.profilePic || POP_BASE_AVATAR,
        handle: playerHandle,
        coverArt: song.coverArt || song.originalCoverArt || artist.profilePic || POP_BASE_AVATAR,
        creations,
        duration: idx === 0 ? '00:42' : '01:00',
        isPinned: song.id === pinnedId,
        isNew: idx <= 1 || (song.dailyStreamGains?.length || 0) <= 14,
        isPlayer: true,
        isVerified: true,
        similarCount: 2 + (h % 4),
        playerSong: song,
      };
    });
  }, [releasedSongs, playerVideos, artist, playerHandle]);

  // Build TikTok Music Charts (Top 50 & Viral 50 across US / Global / UK)
  const { top50Sounds, viral50Sounds } = useMemo(() => {
    const regionSeed = chartRegion === 'US' ? 11 : chartRegion === 'Global' ? 37 : 53;
    const allChartCandidates: Array<
      SoundEntry & { topScore: number; viralScore: number; movement: number }
    > = [];

    // 1. Curated Iconic Charting Reference Tracks + REAL_ARTISTS
    const seededChartHits = [
      { artist: 'Kid Cudi', title: 'Maui Wowie', baseTop: 950000, baseViral: 420000 },
      { artist: 'YoungBoy Never Broke Again', title: 'What You Is', baseTop: 880000, baseViral: 790000 },
      { artist: 'Taylor Swift', title: 'The Fate of Ophelia', baseTop: 483600, baseViral: 610000 },
      { artist: 'Taylor Swift', title: 'Opalite', baseTop: 833800, baseViral: 520000 },
    ];

    const seenKeys = new Set<string>();

    seededChartHits.forEach((item, idx) => {
      if (isSameArtistName(item.artist, artist.name)) return;
      const key = `${item.artist.toLowerCase()}::${item.title.toLowerCase()}`;
      seenKeys.add(key);
      const ra = REAL_ARTISTS.find((r) =>
        r.name.toLowerCase().includes(item.artist.split(' ')[0].toLowerCase())
      );
      const cover = getSongCoverArt(item.artist, item.title, ra?.photo || POP_BASE_AVATAR);
      const h = deterministicHash(key + regionSeed);
      allChartCandidates.push({
        id: `chart-npc-${idx}-${h}`,
        title: item.title,
        artistName: item.artist,
        artistAvatar: ra?.photo || cover,
        handle: item.artist.replace(/[^a-zA-Z0-9]/g, '').toLowerCase(),
        coverArt: cover,
        creations: item.baseTop,
        duration: '01:00',
        isPinned: false,
        isNew: idx === 2,
        isPlayer: false,
        isVerified: true,
        similarCount: 3 + (h % 4),
        topScore: item.baseTop * (0.9 + ((h % 25) / 100)),
        viralScore: item.baseViral * (0.9 + ((h % 30) / 100)),
        movement: idx % 3 === 0 ? 0 : idx % 2 === 0 ? 1 : -1,
      });
    });

    REAL_ARTISTS.forEach((ra) => {
      const canonical =
        ra.name === 'Sexxy Red' ? 'Sexyy Red' : ra.name === 'Chxrry22' ? 'Chxrry' : ra.name;
      if (isSameArtistName(canonical, artist.name)) return;
      (ra.songs || []).slice(0, 3).forEach((sTitle, sIdx) => {
        const key = `${canonical.toLowerCase()}::${sTitle.toLowerCase()}`;
        if (seenKeys.has(key)) return;
        seenKeys.add(key);

        const h = deterministicHash(key + regionSeed + (artist.currentDay || 1));
        const creations = Math.floor(
          (42000 + (h % 460000)) * (sIdx === 0 ? 1.45 : sIdx === 1 ? 0.9 : 0.6)
        );
        const viralScore = Math.floor(
          (30000 + ((h * 7) % 540000)) * (sIdx === 0 ? 1.25 : 0.85)
        );
        const cover = getSongCoverArt(ra.name, sTitle, ra.photo);

        allChartCandidates.push({
          id: `chart-ra-${canonical}-${sTitle}`,
          title: sTitle,
          artistName: canonical,
          artistAvatar: ra.photo,
          handle: canonical.replace(/[^a-zA-Z0-9]/g, '').toLowerCase(),
          coverArt: cover,
          creations,
          duration: sIdx % 2 === 0 ? '00:48' : '01:00',
          isPinned: false,
          isNew: h % 11 === 0,
          isPlayer: false,
          isVerified: true,
          similarCount: 2 + (h % 5),
          topScore: creations,
          viralScore,
          movement: h % 5 === 0 ? 2 : h % 6 === 0 ? -1 : 0,
        });
      });
    });

    // 2. Player Released Songs — Balanced & Fun Progression!
    playerOfficialSounds.forEach((ps) => {
      const song = ps.playerSong!;
      const posts = playerVideos.filter((v) => v.songId === song.id);
      const recentGain =
        song.dailyStreamGains && song.dailyStreamGains.length > 0
          ? song.dailyStreamGains[song.dailyStreamGains.length - 1]
          : 0;
      const postViewsSum = posts.reduce((acc, p) => acc + p.views, 0);

      // Fair, realistic chart score: creations + streaming velocity + player TikToks
      const topScore =
        ps.creations * 2.2 +
        Math.sqrt(Math.max(0, song.streams || 0)) * 38 +
        postViewsSum * 0.08;
      const hasSpedUp =
        Boolean(song.remixVersions?.some((r) => r.versionType === 'Sped Up')) ||
        song.title.toLowerCase().includes('sped up');
      const viralScore =
        ps.creations * 3.1 +
        recentGain * 0.25 +
        postViewsSum * 0.22 +
        (hasSpedUp ? 45000 : 0) +
        ((song.dailyStreamGains?.length || 0) <= 10 ? 25000 : 0);

      allChartCandidates.push({
        ...ps,
        topScore,
        viralScore,
        movement: posts.length > 0 ? 1 : 0,
      });
    });

    const sortedTop = [...allChartCandidates]
      .sort((a, b) => b.topScore - a.topScore)
      .slice(0, 50)
      .map((item, idx) => ({
        ...item,
        chartRank: idx + 1,
      }));

    const sortedViral = [...allChartCandidates]
      .sort((a, b) => b.viralScore - a.viralScore)
      .slice(0, 50)
      .map((item, idx) => ({
        ...item,
        viralRank: idx + 1,
      }));

    // Attach chartRank / viralRank back onto top50 & viral50
    const topRankMap = new Map(sortedTop.map((s) => [s.id, s.chartRank]));
    const viralRankMap = new Map(sortedViral.map((s) => [s.id, s.viralRank]));

    return {
      top50Sounds: sortedTop.map((s) => ({ ...s, viralRank: viralRankMap.get(s.id) })),
      viral50Sounds: sortedViral.map((s) => ({ ...s, chartRank: topRankMap.get(s.id) })),
    };
  }, [chartRegion, artist.currentDay, playerOfficialSounds, playerVideos]);

  // Enrich playerOfficialSounds with live chartRank / viralRank
  const enrichedPlayerSounds: SoundEntry[] = useMemo(() => {
    const topMap = new Map(top50Sounds.map((s) => [s.id, s.chartRank]));
    const viralMap = new Map(viral50Sounds.map((s) => [s.id, s.viralRank]));
    return playerOfficialSounds.map((s) => ({
      ...s,
      chartRank: topMap.get(s.id),
      viralRank: viralMap.get(s.id),
    }));
  }, [playerOfficialSounds, top50Sounds, viral50Sounds]);

  // Profile Videos formatted as FeedVideoItem
  const playerFeedVideos: FeedVideoItem[] = useMemo(() => {
    return [...playerVideos]
      .sort((a, b) => (b.isPinned ? 1 : 0) - (a.isPinned ? 1 : 0))
      .map((v) => {
        const song = (artist.songs || []).find((s) => s.id === v.songId);
        const sTitle = v.soundTitle || song?.title || 'Original Sound';
        const sCover =
          song?.coverArt ||
          song?.originalCoverArt ||
          artist.profilePic ||
          POP_BASE_AVATAR;
        const comments =
          v.comments && v.comments.length > 0
            ? v.comments
            : generateRealisticComments(v.id, sTitle, artist.name, v.views);
        return {
          id: v.id,
          videoUrl: v.videoUrl || (isVideoMedia(v.thumbnail) ? v.thumbnail : null),
          thumbnail: (!isVideoMedia(v.thumbnail) && v.thumbnail) ? v.thumbnail : sCover,
          caption: v.caption,
          authorName: artist.name,
          authorHandle: playerHandle,
          authorAvatar: artist.profilePic || POP_BASE_AVATAR,
          isAuthorVerified: true,
          isArtistPost: true,
          isPlayerPost: true,
          views: v.views,
          likes: v.likes,
          commentsCount: v.commentsCount ?? comments.length + Math.floor(v.likes * 0.04),
          comments,
          soundId: song ? `sound-player-${song.id}` : `sound-orig-${v.id}`,
          soundTitle: sTitle,
          soundArtist: v.soundArtist || artist.name,
          soundCover: sCover,
          isLiked: Boolean(v.isLiked || localVideoLikesMap[v.id]),
          isPinned: v.isPinned,
          location: v.location,
        };
      });
  }, [playerVideos, artist.songs, artist.name, artist.profilePic, playerHandle, localVideoLikesMap]);

  // For You mixed feed (Player videos + Charting creator videos)
  const forYouVideos: FeedVideoItem[] = useMemo(() => {
    const chartSamples: FeedVideoItem[] = top50Sounds.slice(0, 8).flatMap((snd) => {
      const vids = buildCreatorVideosForSound(snd, [], artist);
      return vids.slice(0, 1);
    });
    return [...playerFeedVideos, ...chartSamples];
  }, [playerFeedVideos, top50Sounds, artist]);

  // Liked videos across Profile + Charts
  const likedFeedVideos: FeedVideoItem[] = useMemo(() => {
    const allKnown = [...playerFeedVideos, ...forYouVideos];
    const seen = new Set<string>();
    return allKnown.filter((v) => {
      const liked = Boolean(v.isLiked || localVideoLikesMap[v.id]);
      if (!liked || seen.has(v.id)) return false;
      seen.add(v.id);
      return true;
    });
  }, [playerFeedVideos, forYouVideos, localVideoLikesMap]);

  // Viewing Artist Data (Player or clicked NPC artist from Charts / Sound page!)
  const viewedArtistData = useMemo(() => {
    if (!viewingArtistName || viewingArtistName.toLowerCase() === artist.name.toLowerCase()) {
      return {
        isSelf: true,
        name: artist.name,
        handle: playerHandle,
        avatar: artist.profilePic || POP_BASE_AVATAR,
        bio: artist.tiktokBio || `Official ${artist.name} TikTok account`,
        link: `instagram.com/${playerHandle}`,
        following: 0,
        followers: artist.stats.tiktokFollowers || 0,
        likes: artist.stats.tiktokLikes || 0,
        sounds: enrichedPlayerSounds,
        videos: playerFeedVideos,
      };
    }

    const ra = REAL_ARTISTS.find(
      (r) =>
        r.name.toLowerCase() === viewingArtistName.toLowerCase() ||
        (viewingArtistName === 'Sexyy Red' && r.name === 'Sexxy Red') ||
        (viewingArtistName === 'Chxrry' && r.name === 'Chxrry22')
    );
    const npcName = ra
      ? ra.name === 'Sexxy Red'
        ? 'Sexyy Red'
        : ra.name === 'Chxrry22'
        ? 'Chxrry'
        : ra.name
      : viewingArtistName;
    const handle = npcName.replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
    const npcAvatar = ra?.photo || POP_BASE_AVATAR;

    const npcSounds = top50Sounds.filter(
      (s) => s.artistName.toLowerCase() === npcName.toLowerCase()
    );
    const fallbackSounds: SoundEntry[] =
      npcSounds.length > 0
        ? npcSounds
        : (ra?.songs || [npcName]).map((st, idx) => ({
            id: `npc-prof-snd-${npcName}-${idx}`,
            title: st,
            artistName: npcName,
            artistAvatar: npcAvatar,
            handle,
            coverArt: getSongCoverArt(ra?.name || npcName, st, npcAvatar),
            creations: 120000 + idx * 45000,
            duration: idx === 0 ? '00:42' : '01:00',
            isPinned: idx === 0,
            isNew: idx === 0,
            isPlayer: false,
            isVerified: true,
            similarCount: 3,
          }));

    const npcVideos: FeedVideoItem[] = fallbackSounds.slice(0, 6).flatMap((snd) => {
      const vids = buildCreatorVideosForSound(snd, [], artist);
      return vids.slice(0, 2).map((v) => ({
        ...v,
        authorName: npcName,
        authorHandle: handle,
        authorAvatar: npcAvatar,
        isArtistPost: true,
      }));
    });

    const h = deterministicHash(npcName);
    const followers = 2800000 + (h % 31000000);
    return {
      isSelf: false,
      name: npcName,
      handle,
      avatar: npcAvatar,
      bio: `Official ${npcName} TikTok`,
      link: `instagram.com/${handle}`,
      following: h % 12,
      followers,
      likes: followers * 7,
      sounds: fallbackSounds,
      videos: npcVideos,
    };
  }, [
    viewingArtistName,
    artist,
    playerHandle,
    enrichedPlayerSounds,
    playerFeedVideos,
    top50Sounds,
  ]);

  // Open Full-Screen Video Player
  const openVideoPlayer = (list: FeedVideoItem[], index: number) => {
    setActiveVideoList(list);
    setActiveVideoIndex(index);
    setIsPlayerPaused(false);
    setShowCommentsDrawer(false);
  };

  // Toggle Video Like (updates live + persists in artist.tiktokVideos / tiktokLikedVideoIds)
  const handleToggleVideoLike = (video: FeedVideoItem) => {
    const currentlyLiked = Boolean(video.isLiked || localVideoLikesMap[video.id]);
    const nextLiked = !currentlyLiked;
    const delta = nextLiked ? 1 : -1;

    setLocalVideoLikesMap((prev) => ({ ...prev, [video.id]: nextLiked }));
    setActiveVideoList((prev) =>
      prev.map((v) =>
        v.id === video.id
          ? { ...v, isLiked: nextLiked, likes: Math.max(0, v.likes + delta) }
          : v
      )
    );

    const updatedLikedIds = nextLiked
      ? Array.from(new Set([...(artist.tiktokLikedVideoIds || []), video.id]))
      : (artist.tiktokLikedVideoIds || []).filter((id) => id !== video.id);

    if (video.isPlayerPost) {
      const updatedVideos = (artist.tiktokVideos || []).map((tv) =>
        tv.id === video.id
          ? { ...tv, isLiked: nextLiked, likes: Math.max(0, tv.likes + delta) }
          : tv
      );
      onUpdateArtist({
        ...artist,
        tiktokVideos: updatedVideos,
        tiktokLikedVideoIds: updatedLikedIds,
        stats: {
          ...artist.stats,
          tiktokLikes: Math.max(0, (artist.stats.tiktokLikes || 0) + delta),
        },
      });
    } else {
      onUpdateArtist({
        ...artist,
        tiktokLikedVideoIds: updatedLikedIds,
      });
    }
  };

  // Post Comment on Video (persists to artist.tiktokVideos if player's post)
  const handleAddComment = (video: FeedVideoItem) => {
    const txt = newCommentText.trim();
    if (!txt) return;

    const newComment: TikTokComment = {
      id: `tt-user-c-${Date.now()}`,
      author: artist.name,
      handle: playerHandle,
      avatar: artist.profilePic || undefined,
      text: txt,
      likes: 1,
      timeAgo: 'Just now',
      isLiked: true,
      isCreatorLiked: video.isPlayerPost,
    };

    setLocalCommentsMap((prev) => ({
      ...prev,
      [video.id]: [newComment, ...(prev[video.id] || [])],
    }));

    setActiveVideoList((prev) =>
      prev.map((v) =>
        v.id === video.id
          ? {
              ...v,
              comments: [newComment, ...v.comments],
              commentsCount: v.commentsCount + 1,
            }
          : v
      )
    );

    if (video.isPlayerPost) {
      const updatedVideos = (artist.tiktokVideos || []).map((tv) =>
        tv.id === video.id
          ? {
              ...tv,
              comments: [newComment, ...(tv.comments || [])],
              commentsCount: (tv.commentsCount ?? tv.likes * 0.05) + 1,
            }
          : tv
      );
      onUpdateArtist({
        ...artist,
        tiktokVideos: updatedVideos,
      });
    }

    setNewCommentText('');
  };

  // Toggle Like on an individual Comment
  const handleToggleCommentLike = (video: FeedVideoItem, comment: TikTokComment) => {
    const key = `${video.id}::${comment.id}`;
    const wasLiked = Boolean(localCommentLikesMap[key] ?? comment.isLiked);
    const nextLiked = !wasLiked;
    setLocalCommentLikesMap((prev) => ({ ...prev, [key]: nextLiked }));

    setActiveVideoList((prev) =>
      prev.map((v) =>
        v.id === video.id
          ? {
              ...v,
              comments: v.comments.map((c) =>
                c.id === comment.id
                  ? {
                      ...c,
                      isLiked: nextLiked,
                      isCreatorLiked: video.isPlayerPost ? nextLiked : c.isCreatorLiked,
                      likes: Math.max(0, c.likes + (nextLiked ? 1 : -1)),
                    }
                  : c
              ),
            }
          : v
      )
    );
  };

  // Upload Handlers (Supports real video file AND/OR custom thumbnail pic!)
  const handleMediaFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.type.startsWith('video/')) {
      if (file.size <= 2 * 1024 * 1024) {
        const reader = new FileReader();
        reader.onloadend = () => {
          setUploadedVideoUrl(reader.result as string);
          showToast('Video loaded! You can also upload a custom cover thumbnail.');
        };
        reader.readAsDataURL(file);
      } else {
        const blobUrl = URL.createObjectURL(file);
        setUploadedVideoUrl(blobUrl);
        showToast('Video loaded! Upload a custom cover pic if desired.');
      }
    } else {
      const reader = new FileReader();
      reader.onloadend = () => {
        setThumbnailPic(reader.result as string);
        setUploadedVideoUrl(null);
        showToast('Photo thumbnail selected!');
      };
      reader.readAsDataURL(file);
    }
  };

  const handleThumbPicUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => {
      setThumbnailPic(reader.result as string);
      showToast('Custom thumbnail cover updated!');
    };
    reader.readAsDataURL(file);
  };

  // Post Video Handler (realistic views, likes, comments, sound creations boost)
  const handlePostVideo = () => {
    const pickedSong = (artist.songs || []).find((s) => s.id === selectedSongId);
    if (!pickedSong && !uploadedVideoUrl && !thumbnailPic) {
      showToast('Select a sound or upload a video/thumbnail first.');
      return;
    }

    const coverFallback =
      pickedSong?.coverArt ||
      pickedSong?.originalCoverArt ||
      artist.profilePic ||
      POP_BASE_AVATAR;

    const launch = computeRealisticVideoLaunchStats(
      artist,
      pickedSong,
      Boolean(uploadedVideoUrl)
    );

    const newVideoId = `ttv-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const songTitle = pickedSong?.title || 'Original Sound';
    const seededComments = allowComments
      ? generateRealisticComments(newVideoId, songTitle, artist.name, launch.views)
      : [];

    const newVideo: TikTokVideo = {
      id: newVideoId,
      songId: pickedSong?.id || '',
      memberId: artist.activeMemberPerspectiveId || undefined,
      caption:
        caption.trim() ||
        (pickedSong
          ? `Listen to "${pickedSong.title}" out now! 🎵 #${artist.name.replace(/\s+/g, '')} #newmusic`
          : `Studio moments ✨ #${artist.name.replace(/\s+/g, '')}`),
      thumbnail: thumbnailPic || uploadedVideoUrl || coverFallback,
      videoUrl: uploadedVideoUrl || null,
      views: launch.views,
      likes: launch.likes,
      commentsCount: launch.commentsCount,
      comments: seededComments,
      isPinned: pinToProfile,
      location: postLocation,
      soundTitle: songTitle,
      soundArtist: artist.name,
      uploadDate: {
        day: artist.currentDay,
        month: artist.currentMonth,
        year: artist.currentYear,
      },
    };

    // Update sound creations realistically
    const existingSounds = [...(artist.tiktokSounds || [])];
    if (pickedSong) {
      const idx = existingSounds.findIndex((ts) => ts.songId === pickedSong.id);
      const currentCreations = getRealisticSoundCreations(
        pickedSong,
        artist,
        playerVideos.filter((v) => v.songId === pickedSong.id)
      );
      const addedCreations = Math.max(
        12,
        Math.floor(Math.sqrt(launch.views) * 0.65 + (launch.isBreakout ? 180 : 18))
      );
      if (idx >= 0) {
        existingSounds[idx] = {
          ...existingSounds[idx],
          creations: Math.max(existingSounds[idx].creations, currentCreations) + addedCreations,
          views: existingSounds[idx].views + launch.views,
        };
      } else {
        existingSounds.push({
          songId: pickedSong.id,
          creations: currentCreations + addedCreations,
          views: launch.views,
        });
      }
    }

    onUpdateArtist({
      ...artist,
      tiktokVideos: [newVideo, ...(artist.tiktokVideos || [])],
      tiktokSounds: existingSounds,
      stats: {
        ...artist.stats,
        tiktokLikes: (artist.stats.tiktokLikes || 0) + newVideo.likes,
        tiktokFollowers: (artist.stats.tiktokFollowers || 0) + launch.gainedTtFollowers,
        followers: (artist.stats.followers || 0) + launch.gainedTotalFollowers,
      },
    });

    setCaption('');
    setSelectedSongId('');
    setUploadedVideoUrl(null);
    setThumbnailPic(null);
    setPinToProfile(false);
    setActiveTab('Profile');
    setProfileSubTab('videos');
    setViewingArtistName(null);
    showToast(
      launch.isBreakout
        ? `Posted! Your video caught the For You Page (${formatNumber(launch.views)} views) 🔥`
        : `Posted to TikTok! ${formatNumber(launch.views)} initial views.`
    );
  };

  // Pin a song to top of Artist Sounds Tab
  const handlePinSound = (songId: string) => {
    onUpdateArtist({
      ...artist,
      tiktokPinnedSongId: songId,
    });
    showToast('Sound pinned to top of your Artist profile!');
  };

  const handleToggleSaveSound = (soundId: string) => {
    setSavedSounds((prev) => {
      const next = new Set(prev);
      const added = !next.has(soundId);
      if (added) next.add(soundId);
      else next.delete(soundId);

      onUpdateArtist({
        ...artist,
        tiktokSavedSoundIds: Array.from(next),
      });
      showToast(added ? 'Added to Favorites' : 'Removed from Favorites');
      return next;
    });
  };

  // Active full-screen video helper
  const activeVideo =
    activeVideoIndex !== null && activeVideoList[activeVideoIndex]
      ? activeVideoList[activeVideoIndex]
      : null;

  // Use sound shortcut -> switches directly to Post Screen with that sound
  const triggerUseSound = (songId?: string, soundTitle?: string) => {
    if (songId) {
      setSelectedSongId(songId);
    } else if (releasedSongs.length > 0) {
      setSelectedSongId(releasedSongs[0].id);
    }
    setSelectedSoundPage(null);
    setActiveVideoIndex(null);
    setActiveTab('Upload');
    if (soundTitle) {
      showToast(`Using sound "${soundTitle}"`);
    }
  };

  // Sound Page computed videos (Screenshot 1)
  const soundPageVideos: FeedVideoItem[] = useMemo(() => {
    if (!selectedSoundPage) return [];
    const vids = buildCreatorVideosForSound(selectedSoundPage, playerVideos, artist);
    const q = soundPageSearchQuery.trim().toLowerCase();
    if (!q) return vids;
    return vids.filter(
      (v) =>
        v.caption.toLowerCase().includes(q) ||
        v.authorHandle.toLowerCase().includes(q)
    );
  }, [selectedSoundPage, playerVideos, artist, soundPageSearchQuery]);

  const isDarkBottomBar = activeTab === 'ForYou' || activeVideo !== null;

  return (
    <div className="h-full w-full bg-[#09090B] flex justify-center overflow-hidden select-none font-sans">
      <div className="h-full w-full max-w-[430px] mx-auto bg-white text-[#161823] flex flex-col overflow-hidden relative border-x border-black/15 shadow-2xl">
        {/* Toast Pill */}
        {toastMsg && (
          <div className="absolute top-12 left-1/2 -translate-x-1/2 z-[140] max-w-[380px] w-[calc(100%-32px)] px-4 py-2.5 rounded-xl bg-[#161823]/95 text-white text-[12.5px] font-semibold shadow-2xl flex items-center gap-2 animate-in fade-in slide-in-from-top-3">
            <Check size={14} className="text-[#25F4EE] shrink-0" />
            <span className="truncate">{toastMsg}</span>
          </div>
        )}

        {/* ==============================================================
            MAIN VIEWPORT CONTAINER
           ============================================================== */}
        <div className="flex-1 overflow-y-auto overscroll-contain relative">
          {/* ============================================================
              OVERLAY VIEW A: SOUND PAGE (Exact Screenshot 1 QqJLm5c6!)
             ============================================================ */}
          {selectedSoundPage ? (
            <div className="min-h-full bg-white text-[#161823] pb-24">
              {/* Sticky Search Top Bar */}
              <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md px-3 py-2.5 flex items-center gap-2.5 border-b border-zinc-100">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedSoundPage(null);
                    setSoundPageSearchQuery('');
                  }}
                  className="p-1 text-[#161823] hover:opacity-70"
                  aria-label="Back"
                >
                  <ChevronLeft size={24} strokeWidth={2.2} />
                </button>
                <div className="flex-1 h-[36px] rounded-[8px] border border-zinc-300 bg-white px-2.5 flex items-center gap-2">
                  <Search size={16} className="text-zinc-500 shrink-0" />
                  <input
                    type="text"
                    value={soundPageSearchQuery}
                    onChange={(e) => setSoundPageSearchQuery(e.target.value)}
                    placeholder={selectedSoundPage.title}
                    className="w-full text-[14px] text-[#161823] placeholder:text-zinc-500 outline-none bg-transparent"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => showToast(`Copied link to "${selectedSoundPage.title}" sound`)}
                  className="p-1 text-[#161823] hover:opacity-70"
                  aria-label="Share Sound"
                >
                  <Share2 size={21} />
                </button>
              </header>

              {/* Sound Header Card */}
              <div className="px-4 pt-3 pb-4 space-y-3.5">
                <div className="flex items-start gap-3.5">
                  <button
                    type="button"
                    onClick={() =>
                      setPlayingSoundId(
                        playingSoundId === selectedSoundPage.id ? null : selectedSoundPage.id
                      )
                    }
                    className="w-[82px] h-[82px] rounded-[6px] overflow-hidden relative shrink-0 bg-zinc-200 border border-black/5"
                  >
                    <img
                      src={selectedSoundPage.coverArt}
                      alt={selectedSoundPage.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-black/20 flex items-center justify-center">
                      {playingSoundId === selectedSoundPage.id ? (
                        <Pause size={26} className="text-white fill-white drop-shadow" />
                      ) : (
                        <Play size={26} className="text-white fill-white ml-0.5 drop-shadow" />
                      )}
                    </div>
                  </button>

                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h1 className="text-[19px] font-bold text-[#161823] leading-tight">
                        {selectedSoundPage.title}
                      </h1>
                      {selectedSoundPage.isNew && (
                        <span className="px-1.5 py-0.5 rounded-[4px] border border-[#FE2C55]/30 text-[#FE2C55] text-[10.5px] font-semibold leading-none">
                          New
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 flex-wrap">
                      <button
                        type="button"
                        onClick={() => {
                          setViewingArtistName(selectedSoundPage.artistName);
                          setSelectedSoundPage(null);
                          setActiveTab('Profile');
                        }}
                        className="flex items-center gap-1.5 hover:opacity-80"
                      >
                        <img
                          src={selectedSoundPage.artistAvatar}
                          alt={selectedSoundPage.artistName}
                          referrerPolicy="no-referrer"
                          className="w-5 h-5 rounded-full object-cover"
                        />
                        <span className="text-[13.5px] font-semibold text-[#161823]">
                          {selectedSoundPage.artistName}
                        </span>
                        {selectedSoundPage.isVerified && <VerifiedBadge size={13} />}
                      </button>

                      {!selectedSoundPage.isPlayer && (
                        <button
                          type="button"
                          onClick={() => {
                            setFollowedArtists((prev) => {
                              const next = new Set(prev);
                              if (next.has(selectedSoundPage.artistName)) {
                                next.delete(selectedSoundPage.artistName);
                              } else {
                                next.add(selectedSoundPage.artistName);
                                showToast(`Following ${selectedSoundPage.artistName}`);
                              }
                              return next;
                            });
                          }}
                          className="text-[13px] font-bold text-[#FE2C55] ml-1"
                        >
                          {followedArtists.has(selectedSoundPage.artistName)
                            ? 'Following'
                            : '+ Follow'}
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-2 flex-wrap pt-0.5">
                      <span className="text-[13px] text-zinc-500 font-medium tabular-nums">
                        {formatNumber(selectedSoundPage.creations)} posts
                      </span>
                      {(selectedSoundPage.chartRank || selectedSoundPage.viralRank) && (
                        <button
                          type="button"
                          onClick={() => {
                            setChartType(selectedSoundPage.chartRank ? 'Top 50' : 'Viral 50');
                            setSelectedSoundPage(null);
                            setActiveTab('Charts');
                          }}
                          className="px-2 py-0.5 rounded-[5px] bg-zinc-100 hover:bg-zinc-200 text-[#161823] text-[12px] font-semibold flex items-center gap-1"
                        >
                          <TrendingUp size={12} className="text-[#161823]" />
                          <span>
                            {selectedSoundPage.chartRank
                              ? `Top 50 No. ${selectedSoundPage.chartRank}`
                              : `Viral 50 No. ${selectedSoundPage.viralRank}`}
                          </span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Add to Favorites Full-Width Gray Pill */}
                <button
                  type="button"
                  onClick={() => handleToggleSaveSound(selectedSoundPage.id)}
                  className="w-full py-2.5 rounded-[8px] bg-[#F1F1F2] hover:bg-zinc-200 text-[#161823] text-[14px] font-semibold flex items-center justify-center gap-2 transition-colors"
                >
                  <Bookmark
                    size={16}
                    className={
                      savedSounds.has(selectedSoundPage.id)
                        ? 'fill-[#161823] text-[#161823]'
                        : ''
                    }
                  />
                  <span>
                    {savedSounds.has(selectedSoundPage.id)
                      ? 'Added to Favorites'
                      : 'Add to Favorites'}
                  </span>
                </button>
              </div>

              {/* 3-Column Videos Grid Using This Sound */}
              <div className="grid grid-cols-3 gap-[1.5px]">
                {soundPageVideos.map((vid, idx) => (
                  <div
                    key={vid.id}
                    onClick={() => openVideoPlayer(soundPageVideos, idx)}
                    className={`aspect-[3/4] relative overflow-hidden cursor-pointer bg-gradient-to-br ${
                      vid.backdropGradient || 'from-zinc-800 to-black'
                    }`}
                  >
                    {vid.videoUrl ? (
                      <video
                        src={vid.videoUrl}
                        className="w-full h-full object-cover"
                        muted
                        playsInline
                        loop
                      />
                    ) : (
                      <img
                        src={vid.thumbnail}
                        alt={vid.caption}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-black/15" />

                    {vid.isArtistPost && (
                      <span className="absolute top-1.5 left-1.5 bg-white text-[#161823] text-[10.5px] font-bold px-1.5 py-0.5 rounded-[4px] shadow">
                        Artist
                      </span>
                    )}

                    <div className="absolute bottom-1.5 left-1.5 right-1.5 text-white text-[10.5px] font-semibold flex items-center justify-between drop-shadow">
                      <span className="flex items-center gap-1 tabular-nums">
                        <Play size={11} className="fill-white" />
                        {formatNumber(vid.views)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Floating Dual Pill Bar at Bottom (Add to Story + Use sound) */}
              <div className="fixed bottom-[64px] left-1/2 -translate-x-1/2 w-full max-w-[430px] px-4 z-30 flex items-center gap-3 pointer-events-none">
                <button
                  type="button"
                  onClick={() =>
                    showToast(`Shared "${selectedSoundPage.title}" to your Story!`)
                  }
                  className="pointer-events-auto flex-1 h-[44px] rounded-full bg-white text-[#161823] border border-zinc-200 shadow-lg text-[14px] font-bold flex items-center justify-center gap-1.5 active:scale-95 transition-transform"
                >
                  <Music size={16} />
                  <span>Add to Story</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    triggerUseSound(selectedSoundPage.songId, selectedSoundPage.title)
                  }
                  className="pointer-events-auto flex-1 h-[44px] rounded-full bg-[#FE2C55] hover:bg-[#ef294e] text-white shadow-lg text-[14px] font-bold flex items-center justify-center gap-1.5 active:scale-95 transition-transform"
                >
                  <Video size={17} className="fill-white" />
                  <span>Use sound</span>
                </button>
              </div>
            </div>
          ) : activeTab === 'Charts' ? (
            /* ============================================================
               TAB 2: TIKTOK MUSIC CHARTS (Exact Screenshots 3 & 5!)
               ============================================================ */
            <div className="min-h-full bg-white text-[#161823] pb-20">
              {/* Top Header with Scalloped #1 Artwork Badge */}
              <div className="px-4 pt-3 pb-2 flex items-start justify-between">
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() => setActiveTab('Profile')}
                    className="p-1 -ml-1 text-[#161823]"
                    aria-label="Back"
                  >
                    <ChevronLeft size={24} strokeWidth={2.2} />
                  </button>
                  <div>
                    <div className="flex items-center gap-1 text-[16px] font-black tracking-tight text-[#161823]">
                      <Music size={16} className="stroke-[2.6]" />
                      <span>TikTok</span>
                    </div>
                    <h1 className="text-[30px] font-black tracking-tight text-[#161823] leading-[0.95] mt-0.5">
                      Music
                      <br />
                      Charts
                    </h1>
                  </div>
                </div>

                {/* Scalloped Stamp Artwork Badge of #1 Entry */}
                {(() => {
                  const activeList = chartType === 'Top 50' ? top50Sounds : viral50Sounds;
                  const topOne = activeList[0];
                  return (
                    <div
                      onClick={() => topOne && setSelectedSoundPage(topOne)}
                      className="w-[126px] h-[126px] shrink-0 cursor-pointer relative flex items-center justify-center"
                      title={topOne ? `#1 ${topOne.title}` : ''}
                    >
                      <div
                        className="w-full h-full overflow-hidden shadow-md border-2 border-zinc-100"
                        style={{
                          clipPath:
                            'polygon(50% 0%, 61% 6%, 73% 3%, 81% 13%, 93% 15%, 95% 27%, 100% 38%, 95% 50%, 100% 62%, 95% 73%, 93% 85%, 81% 87%, 73% 97%, 61% 94%, 50% 100%, 39% 94%, 27% 97%, 19% 87%, 7% 85%, 5% 73%, 0% 62%, 5% 50%, 0% 38%, 5% 27%, 7% 15%, 19% 13%, 27% 3%, 39% 6%)',
                        }}
                      >
                        <img
                          src={topOne?.coverArt || artist.profilePic || POP_BASE_AVATAR}
                          alt={topOne?.title || 'Chart #1'}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </div>
                    </div>
                  );
                })()}
              </div>

              {/* Sticky Chart Segment Bar: Top 50 | Viral 50 + US Region Pill */}
              <div className="sticky top-0 z-20 bg-white/95 backdrop-blur-md border-b border-zinc-200 px-4 pt-2 flex items-center justify-between">
                <div className="flex items-center gap-6">
                  {(['Top 50', 'Viral 50'] as ChartType[]).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setChartType(t)}
                      className={`pb-2.5 text-[15px] font-bold border-b-2 transition-colors ${
                        chartType === t
                          ? 'border-[#161823] text-[#161823]'
                          : 'border-transparent text-zinc-400 hover:text-zinc-600'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>

                <div className="relative pb-1.5">
                  <button
                    type="button"
                    onClick={() => setShowRegionMenu(!showRegionMenu)}
                    className="px-3 py-1 rounded-full bg-zinc-100 hover:bg-zinc-200 text-[#161823] text-[13px] font-bold flex items-center gap-1"
                  >
                    <span>{chartRegion}</span>
                    <ChevronDown size={14} />
                  </button>

                  {showRegionMenu && (
                    <div className="absolute right-0 mt-1 w-28 bg-white rounded-xl shadow-xl border border-zinc-200 py-1 z-30">
                      {(['US', 'Global', 'UK'] as ChartRegion[]).map((reg) => (
                        <button
                          key={reg}
                          type="button"
                          onClick={() => {
                            setChartRegion(reg);
                            setShowRegionMenu(false);
                          }}
                          className={`w-full px-3 py-2 text-left text-[13px] font-semibold flex items-center justify-between hover:bg-zinc-50 ${
                            chartRegion === reg ? 'text-[#FE2C55]' : 'text-[#161823]'
                          }`}
                        >
                          <span>{reg}</span>
                          {chartRegion === reg && <Check size={13} />}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Ranked Chart Entries (Matching Screenshots 3 & 5!) */}
              <div className="divide-y divide-zinc-100">
                {(chartType === 'Top 50' ? top50Sounds : viral50Sounds).map((entry, idx) => {
                  const rank = idx + 1;
                  const sampleVideos = buildCreatorVideosForSound(
                    entry,
                    entry.isPlayer ? playerVideos : [],
                    artist
                  ).slice(0, 4);

                  return (
                    <div key={`${chartType}-${entry.id}`} className="py-3.5 space-y-2.5">
                      {/* Song Header Row */}
                      <div className="px-4 flex items-center gap-3">
                        <div
                          onClick={() => setSelectedSoundPage(entry)}
                          className="w-[46px] h-[46px] rounded-[6px] overflow-hidden shrink-0 cursor-pointer border border-black/10"
                        >
                          <img
                            src={entry.coverArt}
                            alt={entry.title}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        </div>

                        <div
                          onClick={() => setSelectedSoundPage(entry)}
                          className="min-w-0 flex-1 cursor-pointer"
                        >
                          <div className="flex items-center gap-1.5">
                            <p className="text-[15px] font-bold text-[#161823] truncate">
                              {entry.title}
                            </p>
                            {entry.isPlayer && (
                              <span className="px-1.5 py-0.5 rounded bg-[#FE2C55]/10 text-[#FE2C55] text-[10px] font-bold shrink-0">
                                You
                              </span>
                            )}
                          </div>
                          <p
                            onClick={(e) => {
                              e.stopPropagation();
                              setViewingArtistName(entry.artistName);
                              setActiveTab('Profile');
                            }}
                            className="text-[13.5px] text-zinc-500 hover:underline truncate"
                          >
                            {entry.artistName}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => triggerUseSound(entry.songId, entry.title)}
                          className="w-[54px] h-[30px] rounded-full bg-[#FE2C55] hover:bg-[#ef294e] text-white flex items-center justify-center shrink-0 active:scale-95 transition-transform"
                          aria-label={`Use ${entry.title}`}
                        >
                          <Video size={16} className="fill-white" />
                        </button>
                      </div>

                      {/* Left Rank Column + Horizontal Portrait Video Cards */}
                      <div className="flex items-start pl-4">
                        <div className="w-[46px] mr-3 pt-1 flex flex-col items-center shrink-0">
                          <span className="text-[18px] font-black text-[#161823] tabular-nums leading-none">
                            {rank}
                          </span>
                          {entry.movement > 0 ? (
                            <span className="text-[#10B981] text-[10px] font-bold mt-1">
                              ▲
                            </span>
                          ) : entry.movement < 0 ? (
                            <span className="text-[#FE2C55] text-[10px] font-bold mt-1">
                              ▼
                            </span>
                          ) : (
                            <span className="text-zinc-300 text-[12px] leading-none mt-1">
                              •
                            </span>
                          )}
                        </div>

                        <div className="flex-1 flex gap-2 overflow-x-auto pr-4 no-scrollbar">
                          {sampleVideos.map((vid, vIdx) => (
                            <div
                              key={vid.id}
                              onClick={() => openVideoPlayer(sampleVideos, vIdx)}
                              className={`w-[162px] aspect-[9/14] rounded-[10px] overflow-hidden relative shrink-0 cursor-pointer bg-gradient-to-br ${
                                vid.backdropGradient || 'from-zinc-800 to-black'
                              }`}
                            >
                              {vid.videoUrl ? (
                                <video
                                  src={vid.videoUrl}
                                  className="w-full h-full object-cover"
                                  muted
                                  playsInline
                                  loop
                                />
                              ) : (
                                <img
                                  src={vid.thumbnail}
                                  alt={vid.caption}
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-cover"
                                />
                              )}
                              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
                              <div className="absolute bottom-2 left-2.5 right-2.5 flex items-center justify-between text-white">
                                <span className="flex items-center gap-1 text-[12px] font-bold tabular-nums drop-shadow">
                                  <Heart size={13} className="stroke-[2.2]" />
                                  {formatNumber(vid.likes)}
                                </span>
                                <Volume2 size={15} className="opacity-90 drop-shadow" />
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : activeTab === 'ForYou' ? (
            /* ============================================================
               TAB 1: FOR YOU VERTICAL TIKTOK FEED
               ============================================================ */
            <div className="min-h-full bg-black text-white">
              {/* Top Floating Header */}
              <div className="sticky top-0 z-20 px-4 py-3 flex items-center justify-between bg-gradient-to-b from-black/80 to-transparent">
                <button
                  type="button"
                  onClick={onBack}
                  className="text-white/90 hover:text-white"
                  aria-label="Back"
                >
                  <ChevronLeft size={24} />
                </button>
                <div className="flex items-center gap-4 text-[15px] font-bold">
                  <button
                    type="button"
                    onClick={() => setActiveTab('Charts')}
                    className="text-white/65 hover:text-white"
                  >
                    Charts
                  </button>
                  <span className="text-white border-b-2 border-white pb-0.5">
                    For You
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('Upload')}
                  className="text-white/90 hover:text-white"
                  aria-label="Post"
                >
                  <Plus size={22} />
                </button>
              </div>

              {/* Feed Cards */}
              <div className="divide-y divide-white/10 pb-16">
                {forYouVideos.map((vid, idx) => {
                  const liked = Boolean(vid.isLiked || localVideoLikesMap[vid.id]);
                  return (
                    <div
                      key={`fyp-${vid.id}`}
                      onClick={() => openVideoPlayer(forYouVideos, idx)}
                      className="relative w-full aspect-[9/14] max-h-[580px] overflow-hidden cursor-pointer bg-zinc-950"
                    >
                      {vid.videoUrl ? (
                        <video
                          src={vid.videoUrl}
                          className="w-full h-full object-cover"
                          muted
                          loop
                          autoPlay
                          playsInline
                        />
                      ) : (
                        <img
                          src={vid.thumbnail}
                          alt={vid.caption}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-black/20" />

                      {/* Right Action Rail */}
                      <div
                        onClick={(e) => e.stopPropagation()}
                        className="absolute right-3 bottom-4 flex flex-col items-center gap-4 z-10"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setViewingArtistName(vid.authorName);
                            setActiveTab('Profile');
                          }}
                          className="w-11 h-11 rounded-full border-2 border-white overflow-hidden"
                        >
                          <img
                            src={vid.authorAvatar}
                            alt={vid.authorName}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        </button>

                        <button
                          type="button"
                          onClick={() => handleToggleVideoLike(vid)}
                          className="flex flex-col items-center gap-0.5"
                        >
                          <Heart
                            size={28}
                            className={
                              liked ? 'text-[#FE2C55] fill-[#FE2C55]' : 'text-white fill-white/15'
                            }
                          />
                          <span className="text-[11px] font-bold tabular-nums">
                            {formatNumber(vid.likes)}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            openVideoPlayer(forYouVideos, idx);
                            setShowCommentsDrawer(true);
                          }}
                          className="flex flex-col items-center gap-0.5"
                        >
                          <MessageCircle size={27} className="text-white fill-white/15" />
                          <span className="text-[11px] font-bold tabular-nums">
                            {formatNumber(vid.commentsCount)}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            const match = [...top50Sounds, ...enrichedPlayerSounds].find(
                              (s) => s.id === vid.soundId || s.title === vid.soundTitle
                            );
                            if (match) setSelectedSoundPage(match);
                          }}
                          className="w-10 h-10 rounded-full border-[6px] border-zinc-800 overflow-hidden animate-spin"
                          style={{ animationDuration: '5s' }}
                        >
                          <img
                            src={vid.soundCover}
                            alt={vid.soundTitle}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        </button>
                      </div>

                      {/* Bottom Left Caption & Sound */}
                      <div className="absolute left-3.5 right-16 bottom-4 space-y-1.5 z-10">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[15px] font-bold">@{vid.authorHandle}</span>
                          {vid.isAuthorVerified && <VerifiedBadge size={13} />}
                        </div>
                        <p className="text-[13.5px] text-white/95 line-clamp-2 leading-snug">
                          {vid.caption}
                        </p>
                        <div className="flex items-center gap-1.5 text-[12.5px] font-semibold text-white/90">
                          <Music size={13} />
                          <span className="truncate">
                            {vid.soundTitle} — {vid.soundArtist}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : activeTab === 'Upload' ? (
            /* ============================================================
               TAB 3: REAL iOS TIKTOK POST SCREEN
               ============================================================ */
            <div className="min-h-full bg-white text-[#161823] flex flex-col">
              {/* Top Header */}
              <header className="px-4 py-3 border-b border-zinc-200 flex items-center justify-between shrink-0">
                <button
                  type="button"
                  onClick={() => setActiveTab('Profile')}
                  className="p-1 -ml-1 text-[#161823]"
                  aria-label="Back"
                >
                  <ChevronLeft size={24} />
                </button>
                <h2 className="text-[16px] font-bold text-[#161823]">Post</h2>
                <button
                  type="button"
                  onClick={() => {
                    setCaption('');
                    setUploadedVideoUrl(null);
                    setThumbnailPic(null);
                    setSelectedSongId('');
                  }}
                  className="text-[13px] font-semibold text-zinc-500"
                >
                  Clear
                </button>
              </header>

              <div className="flex-1 p-4 space-y-4">
                {/* Authentic Top Split: Caption Left + 9:16 Cover Preview Right */}
                <div className="flex gap-3 pb-3 border-b border-zinc-100">
                  <div className="flex-1 flex flex-col justify-between min-h-[144px]">
                    <textarea
                      value={caption}
                      onChange={(e) => setCaption(e.target.value)}
                      maxLength={4000}
                      placeholder="Create more informative content when you go into greater detail with 4000 characters."
                      className="w-full h-[108px] text-[14px] text-[#161823] placeholder:text-zinc-400 outline-none resize-none leading-snug"
                    />
                    <div className="flex items-center gap-1.5 flex-wrap pt-1">
                      <button
                        type="button"
                        onClick={() => setCaption((c) => `${c} #newmusic`.trim())}
                        className="px-2.5 py-1 rounded-[5px] bg-zinc-100 text-[12px] font-semibold text-[#161823]"
                      >
                        # Hashtags
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setCaption((c) => `${c} @${playerHandle}`.trim())
                        }
                        className="px-2.5 py-1 rounded-[5px] bg-zinc-100 text-[12px] font-semibold text-[#161823]"
                      >
                        @ Mention
                      </button>
                    </div>
                  </div>

                  {/* Right 9:16 Upload Box with "Edit cover" */}
                  <div className="w-[104px] shrink-0 space-y-1.5">
                    <div
                      onClick={() => mediaInputRef.current?.click()}
                      className="w-[104px] h-[142px] rounded-[8px] bg-zinc-100 border border-zinc-200 overflow-hidden relative cursor-pointer flex flex-col items-center justify-center group"
                    >
                      {thumbnailPic ? (
                        <img
                          src={thumbnailPic}
                          alt="Thumbnail cover"
                          className="w-full h-full object-cover"
                        />
                      ) : uploadedVideoUrl ? (
                        <video
                          src={uploadedVideoUrl}
                          className="w-full h-full object-cover"
                          muted
                          autoPlay
                          loop
                          playsInline
                        />
                      ) : (
                        <div className="p-2 text-center text-zinc-400 space-y-1">
                          <Film size={22} className="mx-auto text-zinc-500" />
                          <p className="text-[10.5px] font-bold text-[#161823] leading-tight">
                            Upload video or pic
                          </p>
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          thumbInputRef.current?.click();
                        }}
                        className="absolute bottom-0 inset-x-0 py-1 bg-black/65 text-white text-[10.5px] font-semibold text-center hover:bg-black/80"
                      >
                        Edit cover
                      </button>
                    </div>

                    <input
                      ref={mediaInputRef}
                      type="file"
                      className="hidden"
                      accept="video/*,image/*,video/mp4,video/webm,video/quicktime"
                      onChange={handleMediaFileUpload}
                    />
                    <input
                      ref={thumbInputRef}
                      type="file"
                      className="hidden"
                      accept="image/*"
                      onChange={handleThumbPicUpload}
                    />
                  </div>
                </div>

                {/* Upload Actions Strip (Real Video + Custom Thumbnail Pic) */}
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => mediaInputRef.current?.click()}
                    className="py-2.5 px-3 rounded-lg bg-zinc-100 hover:bg-zinc-200 text-[#161823] text-[12.5px] font-semibold flex items-center justify-center gap-1.5"
                  >
                    <Film size={15} className="text-[#FE2C55]" />
                    <span>{uploadedVideoUrl ? 'Change Video' : 'Upload Video'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => thumbInputRef.current?.click()}
                    className="py-2.5 px-3 rounded-lg bg-zinc-100 hover:bg-zinc-200 text-[#161823] text-[12.5px] font-semibold flex items-center justify-center gap-1.5"
                  >
                    <ImageIcon size={15} className="text-[#20D5EC]" />
                    <span>{thumbnailPic ? 'Cover Set ✓' : 'Thumbnail Pic'}</span>
                  </button>
                </div>

                {/* Real TikTok Settings Rows */}
                <div className="divide-y divide-zinc-100 border-t border-zinc-100">
                  {/* Add Sound */}
                  <button
                    type="button"
                    onClick={() => setShowSoundPickerModal(true)}
                    className="w-full py-3.5 flex items-center justify-between text-left"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Music size={18} className="text-[#161823] shrink-0" />
                      <div className="min-w-0">
                        <p className="text-[14.5px] font-medium text-[#161823]">
                          Add sound
                        </p>
                        {selectedSongId && (
                          <p className="text-[12px] text-[#FE2C55] font-semibold truncate">
                            🎵{' '}
                            {allRecordedSongs.find((s) => s.id === selectedSongId)?.title ||
                              'Selected Sound'}
                          </p>
                        )}
                      </div>
                    </div>
                    <ChevronRight size={17} className="text-zinc-400 shrink-0" />
                  </button>

                  {/* Location */}
                  <button
                    type="button"
                    onClick={() => {
                      const idx = LOCATIONS.indexOf(postLocation);
                      setPostLocation(LOCATIONS[(idx + 1) % LOCATIONS.length]);
                    }}
                    className="w-full py-3.5 flex items-center justify-between text-left"
                  >
                    <div className="flex items-center gap-3">
                      <MapPin size={18} className="text-[#161823]" />
                      <span className="text-[14.5px] font-medium text-[#161823]">
                        Location
                      </span>
                    </div>
                    <span className="text-[13px] text-zinc-500 flex items-center gap-1">
                      {postLocation} <ChevronRight size={16} className="text-zinc-400" />
                    </span>
                  </button>

                  {/* Visibility */}
                  <button
                    type="button"
                    onClick={() =>
                      setPostVisibility((prev) =>
                        prev === 'Everyone'
                          ? 'Followers'
                          : prev === 'Followers'
                          ? 'Only me'
                          : 'Everyone'
                      )
                    }
                    className="w-full py-3.5 flex items-center justify-between text-left"
                  >
                    <div className="flex items-center gap-3">
                      <User size={18} className="text-[#161823]" />
                      <span className="text-[14.5px] font-medium text-[#161823]">
                        Who can watch this video
                      </span>
                    </div>
                    <span className="text-[13px] text-zinc-500 flex items-center gap-1">
                      {postVisibility} <ChevronRight size={16} className="text-zinc-400" />
                    </span>
                  </button>

                  {/* Allow comments */}
                  <div className="py-3.5 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <MessageCircle size={18} className="text-[#161823]" />
                      <span className="text-[14.5px] font-medium text-[#161823]">
                        Allow comments
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setAllowComments(!allowComments)}
                      className={`w-11 h-6 rounded-full transition-colors p-0.5 ${
                        allowComments ? 'bg-[#20D5EC]' : 'bg-zinc-300'
                      }`}
                    >
                      <div
                        className={`w-5 h-5 rounded-full bg-white shadow transition-transform ${
                          allowComments ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>

                  {/* Pin to profile */}
                  <div className="py-3.5 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Pin size={18} className="text-[#161823]" />
                      <span className="text-[14.5px] font-medium text-[#161823]">
                        Pin to profile
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPinToProfile(!pinToProfile)}
                      className={`w-11 h-6 rounded-full transition-colors p-0.5 ${
                        pinToProfile ? 'bg-[#FE2C55]' : 'bg-zinc-300'
                      }`}
                    >
                      <div
                        className={`w-5 h-5 rounded-full bg-white shadow transition-transform ${
                          pinToProfile ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>
                </div>
              </div>

              {/* Bottom Sticky Post Buttons */}
              <div className="p-4 border-t border-zinc-200 bg-white flex items-center gap-3 shrink-0 pb-5">
                <button
                  type="button"
                  onClick={() => {
                    showToast('Saved to Drafts');
                    setActiveTab('Profile');
                  }}
                  className="flex-1 h-[44px] rounded-[8px] bg-[#F1F1F2] hover:bg-zinc-200 text-[#161823] text-[14.5px] font-bold"
                >
                  Drafts
                </button>
                <button
                  type="button"
                  onClick={handlePostVideo}
                  disabled={!selectedSongId && !uploadedVideoUrl && !thumbnailPic}
                  className="flex-1 h-[44px] rounded-[8px] bg-[#FE2C55] hover:bg-[#ef294e] disabled:opacity-40 text-white text-[14.5px] font-bold shadow-sm transition-all"
                >
                  Post
                </button>
              </div>
            </div>
          ) : activeTab === 'Analytics' ? (
            /* ============================================================
               TAB 4: TIKTOK CREATOR STUDIO ANALYTICS
               ============================================================ */
            <div className="min-h-full bg-[#F8F8F9] text-[#161823] p-4 space-y-4 pb-20">
              <div className="flex items-center justify-between">
                <div>
                  <h1 className="text-[22px] font-black tracking-tight">Creator Studio</h1>
                  <p className="text-[12.5px] text-zinc-500">
                    Artist Sound &amp; Video Performance
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('Charts')}
                  className="px-3 py-1.5 rounded-full bg-white border border-zinc-200 text-[12px] font-bold text-[#161823]"
                >
                  View Charts
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                {[
                  {
                    label: 'Followers',
                    val: formatNumber(artist.stats.tiktokFollowers || 0),
                    sub: 'Official Artist Account',
                  },
                  {
                    label: 'Post Views',
                    val: formatNumber(
                      playerVideos.reduce((s, v) => s + v.views, 0) +
                        Math.floor((artist.stats.tiktokFollowers || 0) * 2.4)
                    ),
                    sub: `${playerVideos.length} posted videos`,
                  },
                  {
                    label: 'Total Likes',
                    val: formatNumber(artist.stats.tiktokLikes || 0),
                    sub: 'Across videos & sounds',
                  },
                  {
                    label: 'Sound Uses',
                    val: formatNumber(
                      enrichedPlayerSounds.reduce((s, sn) => s + sn.creations, 0)
                    ),
                    sub: `${enrichedPlayerSounds.length} official sounds`,
                  },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="bg-white rounded-xl border border-zinc-200/80 p-3.5 space-y-1"
                  >
                    <p className="text-[11px] font-semibold text-zinc-500 uppercase">
                      {stat.label}
                    </p>
                    <p className="text-[22px] font-black text-[#161823] tabular-nums leading-tight">
                      {stat.val}
                    </p>
                    <p className="text-[11px] text-zinc-400">{stat.sub}</p>
                  </div>
                ))}
              </div>

              {/* Deterministic 14-day Growth Chart */}
              <div className="bg-white rounded-xl border border-zinc-200/80 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-[14px] font-bold text-[#161823]">
                    14-Day Engagement Trend
                  </h2>
                  <span className="text-[11px] font-semibold text-[#10B981]">
                    Steady Growth
                  </span>
                </div>
                <div className="h-28 flex items-end justify-between gap-1.5">
                  {Array.from({ length: 14 }).map((_, i) => {
                    const hPct =
                      24 + ((deterministicHash(`${artist.name}-${i}-${artist.currentDay}`) % 70));
                    return (
                      <div
                        key={i}
                        className="w-full rounded-t bg-[#FE2C55]/25 hover:bg-[#FE2C55] transition-colors"
                        style={{ height: `${hPct}%` }}
                      />
                    );
                  })}
                </div>
              </div>

              {/* Top Sounds Breakdown */}
              <div className="bg-white rounded-xl border border-zinc-200/80 p-4 space-y-3">
                <h2 className="text-[14px] font-bold text-[#161823]">
                  Top Official Sounds
                </h2>
                {enrichedPlayerSounds.length === 0 ? (
                  <p className="text-[12.5px] text-zinc-400 italic">
                    Release songs to track TikTok sound creations and chart ranks.
                  </p>
                ) : (
                  <div className="divide-y divide-zinc-100">
                    {enrichedPlayerSounds.slice(0, 6).map((snd) => (
                      <div
                        key={snd.id}
                        onClick={() => setSelectedSoundPage(snd)}
                        className="py-2.5 flex items-center gap-3 cursor-pointer"
                      >
                        <img
                          src={snd.coverArt}
                          alt={snd.title}
                          referrerPolicy="no-referrer"
                          className="w-10 h-10 rounded-[4px] object-cover shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-[13.5px] font-bold text-[#161823] truncate">
                            {snd.title}
                          </p>
                          <p className="text-[11.5px] text-zinc-500 tabular-nums">
                            {formatNumber(snd.creations)} videos created
                          </p>
                        </div>
                        {snd.chartRank ? (
                          <span className="px-2 py-0.5 rounded bg-zinc-100 text-[11px] font-bold text-[#161823]">
                            Top 50 #{snd.chartRank}
                          </span>
                        ) : snd.viralRank ? (
                          <span className="px-2 py-0.5 rounded bg-[#FE2C55]/10 text-[11px] font-bold text-[#FE2C55]">
                            Viral #{snd.viralRank}
                          </span>
                        ) : (
                          <ChevronRight size={15} className="text-zinc-400" />
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* ============================================================
               TAB 5: OFFICIAL ARTIST PROFILE (Exact Screenshots 2, 4, 6!)
               ============================================================ */
            <div className="min-h-full bg-white text-[#161823] pb-20">
              {/* Top Profile Header Bar */}
              <header className="sticky top-0 z-20 bg-white/95 backdrop-blur-md px-3.5 h-[46px] flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => {
                    if (!viewedArtistData.isSelf) {
                      setViewingArtistName(null);
                    } else {
                      onBack();
                    }
                  }}
                  className="p-1 -ml-1 text-[#161823]"
                  aria-label="Back"
                >
                  <ChevronLeft size={24} strokeWidth={2.2} />
                </button>

                <span className="text-[15px] font-bold text-[#161823] truncate max-w-[190px]">
                  {viewedArtistData.name}
                </span>

                <div className="flex items-center gap-3 text-[#161823]">
                  <button
                    type="button"
                    onClick={() => setActiveTab('Charts')}
                    aria-label="Music Charts"
                    className="hover:opacity-70"
                  >
                    <Bell size={20} strokeWidth={2} />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      showToast(`Copied @${viewedArtistData.handle} profile link`)
                    }
                    aria-label="Share Profile"
                    className="hover:opacity-70"
                  >
                    <Share2 size={20} strokeWidth={2} />
                  </button>
                </div>
              </header>

              {/* Centered Profile Identity */}
              <div className="px-4 pt-2 pb-4 flex flex-col items-center text-center">
                <div className="w-[90px] h-[90px] rounded-full overflow-hidden border border-black/10 mb-2.5 bg-zinc-100">
                  <img
                    src={viewedArtistData.avatar}
                    alt={viewedArtistData.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>

                <h1 className="text-[18px] font-bold text-[#161823] leading-tight">
                  {viewedArtistData.name}
                </h1>

                <div className="flex items-center gap-1 mt-0.5">
                  <span className="text-[13.5px] font-medium text-[#161823]">
                    @{viewedArtistData.handle}
                  </span>
                  <VerifiedBadge size={13} />
                </div>

                <span className="text-[12.5px] text-zinc-500 mt-0.5 font-medium">
                  Artist
                </span>

                {/* Stats Row: Following | Followers | Likes */}
                <div className="flex items-center justify-center gap-6 mt-3.5">
                  <div className="flex flex-col items-center">
                    <span className="text-[17px] font-bold text-[#161823] tabular-nums leading-tight">
                      {formatNumber(viewedArtistData.following)}
                    </span>
                    <span className="text-[12px] text-zinc-500">Following</span>
                  </div>
                  <div className="h-5 w-[1px] bg-zinc-200" />
                  <div className="flex flex-col items-center">
                    <span className="text-[17px] font-bold text-[#161823] tabular-nums leading-tight">
                      {formatNumber(viewedArtistData.followers)}
                    </span>
                    <span className="text-[12px] text-zinc-500">Followers</span>
                  </div>
                  <div className="h-5 w-[1px] bg-zinc-200" />
                  <div className="flex flex-col items-center">
                    <span className="text-[17px] font-bold text-[#161823] tabular-nums leading-tight">
                      {formatNumber(viewedArtistData.likes)}
                    </span>
                    <span className="text-[12px] text-zinc-500">Likes</span>
                  </div>
                </div>

                {/* Action Buttons Row */}
                <div className="flex items-center justify-center gap-1.5 mt-4">
                  {viewedArtistData.isSelf ? (
                    <>
                      <button
                        type="button"
                        onClick={() => setActiveTab('Upload')}
                        className="h-[42px] px-7 rounded-[6px] bg-[#FE2C55] hover:bg-[#ef294e] text-white text-[14.5px] font-bold transition-colors"
                      >
                        Post video
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveTab('Analytics')}
                        className="h-[42px] px-5 rounded-[6px] bg-[#F1F1F2] hover:bg-zinc-200 text-[#161823] text-[14.5px] font-semibold transition-colors"
                      >
                        Analytics
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setBioDraft(
                            artist.tiktokBio || `Official ${artist.name} TikTok account`
                          );
                          setShowEditBioModal(true);
                        }}
                        className="w-[42px] h-[42px] rounded-[6px] bg-[#F1F1F2] hover:bg-zinc-200 text-[#161823] flex items-center justify-center"
                        aria-label="Edit profile"
                      >
                        <ChevronDown size={17} />
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setFollowedArtists((prev) => {
                            const next = new Set(prev);
                            if (next.has(viewedArtistData.name)) {
                              next.delete(viewedArtistData.name);
                            } else {
                              next.add(viewedArtistData.name);
                              showToast(`Following ${viewedArtistData.name}`);
                            }
                            return next;
                          });
                        }}
                        className={`h-[42px] px-8 rounded-[6px] text-[14.5px] font-bold transition-colors ${
                          followedArtists.has(viewedArtistData.name)
                            ? 'bg-[#F1F1F2] text-[#161823]'
                            : 'bg-[#FE2C55] text-white'
                        }`}
                      >
                        {followedArtists.has(viewedArtistData.name)
                          ? 'Following'
                          : 'Follow'}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          showToast(`Sent collab DM request to ${viewedArtistData.name}`)
                        }
                        className="h-[42px] px-6 rounded-[6px] bg-[#F1F1F2] text-[#161823] text-[14.5px] font-semibold"
                      >
                        Message
                      </button>
                      <button
                        type="button"
                        onClick={() => setViewingArtistName(null)}
                        className="w-[42px] h-[42px] rounded-[6px] bg-[#F1F1F2] text-[#161823] flex items-center justify-center"
                        aria-label="Return to my profile"
                      >
                        <ChevronDown size={17} />
                      </button>
                    </>
                  )}
                </div>

                {/* Bio + Link */}
                <p className="text-[13.5px] text-[#161823] mt-3.5 max-w-[300px] leading-snug">
                  {viewedArtistData.bio}
                </p>
                <div className="flex items-center gap-1 mt-1 text-[13px] font-semibold text-[#161823]">
                  <LinkIcon size={13} />
                  <span>{viewedArtistData.link}</span>
                </div>
              </div>

              {/* 3-Icon Profile Tab Bar (♪ Music | ||| Videos | ♡ Liked) */}
              <div className="border-t border-b border-zinc-200 grid grid-cols-3 h-[42px]">
                <button
                  type="button"
                  onClick={() => setProfileSubTab('sounds')}
                  className={`flex items-center justify-center border-b-2 transition-colors ${
                    profileSubTab === 'sounds'
                      ? 'border-[#161823] text-[#161823]'
                      : 'border-transparent text-zinc-400'
                  }`}
                  aria-label="Music Sounds"
                >
                  <Music size={19} />
                </button>
                <button
                  type="button"
                  onClick={() => setProfileSubTab('videos')}
                  className={`flex items-center justify-center border-b-2 transition-colors ${
                    profileSubTab === 'videos'
                      ? 'border-[#161823] text-[#161823]'
                      : 'border-transparent text-zinc-400'
                  }`}
                  aria-label="Videos Grid"
                >
                  <SlidersHorizontal size={19} className="rotate-90" />
                </button>
                <button
                  type="button"
                  onClick={() => setProfileSubTab('liked')}
                  className={`flex items-center justify-center border-b-2 transition-colors ${
                    profileSubTab === 'liked'
                      ? 'border-[#161823] text-[#161823]'
                      : 'border-transparent text-zinc-400'
                  }`}
                  aria-label="Liked Videos"
                >
                  <Heart size={19} />
                </button>
              </div>

              {/* SUB-TAB 1: OFFICIAL MUSIC SOUNDS (Exact Screenshots 2 & 4!) */}
              {profileSubTab === 'sounds' && (
                <div>
                  {showArtistAccountBanner && (
                    <div className="px-4 py-2.5 flex items-center justify-between gap-2.5 border-b border-zinc-100">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-6 h-6 rounded bg-[#FE2C55]/15 text-[#FE2C55] flex items-center justify-center shrink-0">
                          <Sparkles size={14} />
                        </span>
                        <p className="text-[12.5px] font-medium text-[#161823] leading-tight">
                          {viewedArtistData.isSelf
                            ? 'Artist account active · Highlight & pin your tracks on your profile.'
                            : 'Get an Artist account to feature your music on your profile.'}{' '}
                          <button
                            type="button"
                            onClick={() => setActiveTab('Analytics')}
                            className="text-[#FE2C55] font-semibold"
                          >
                            Learn more
                          </button>
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowArtistAccountBanner(false)}
                        className="text-zinc-400 hover:text-zinc-700 p-1"
                        aria-label="Dismiss"
                      >
                        <X size={15} />
                      </button>
                    </div>
                  )}

                  {viewedArtistData.sounds.length === 0 ? (
                    <div className="py-14 px-6 text-center space-y-2">
                      <Music size={30} className="mx-auto text-zinc-300" />
                      <p className="text-[14px] font-bold text-[#161823]">
                        No Official Sounds Yet
                      </p>
                      <p className="text-[12.5px] text-zinc-500">
                        Release a song to unlock your Official TikTok Artist Sound catalog.
                      </p>
                    </div>
                  ) : (
                    <div>
                      {viewedArtistData.sounds.map((snd, idx) => {
                        const isHighlighted = idx === 0;
                        const isSimilarOpen = expandedSimilarIds.has(snd.id);
                        return (
                          <div
                            key={snd.id}
                            className={
                              isHighlighted
                                ? 'bg-[#F1FAF4] px-4 py-3 border-b border-zinc-100'
                                : 'px-4 py-3 border-b border-zinc-100'
                            }
                          >
                            {isHighlighted && (
                              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white shadow-xs mb-2.5">
                                <img
                                  src={viewedArtistData.avatar}
                                  alt={viewedArtistData.name}
                                  referrerPolicy="no-referrer"
                                  className="w-4 h-4 rounded-full object-cover"
                                />
                                <span className="text-[11.5px] font-bold text-[#161823]">
                                  Highlighted by {viewedArtistData.name}
                                </span>
                              </div>
                            )}

                            <div className="flex items-center gap-3">
                              <button
                                type="button"
                                onClick={() => setSelectedSoundPage(snd)}
                                className="w-[62px] h-[62px] rounded-[4px] overflow-hidden relative shrink-0 bg-zinc-200 border border-black/5"
                              >
                                <img
                                  src={snd.coverArt}
                                  alt={snd.title}
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-cover"
                                />
                                <div className="absolute inset-0 bg-black/20 flex items-center justify-center">
                                  <Play size={22} className="text-white fill-white ml-0.5" />
                                </div>
                              </button>

                              <div
                                onClick={() => setSelectedSoundPage(snd)}
                                className="min-w-0 flex-1 cursor-pointer space-y-1"
                              >
                                <p className="text-[15.5px] font-bold text-[#161823] truncate">
                                  {snd.title}
                                </p>
                                <p className="text-[13px] text-zinc-500 tabular-nums">
                                  Used by {formatNumber(snd.creations)} videos
                                </p>
                                <div className="flex items-center gap-1.5">
                                  <span className="text-[12px] text-zinc-500 tabular-nums">
                                    {snd.duration}
                                  </span>
                                  {snd.isPinned && (
                                    <span className="px-1.5 py-[1px] rounded-[3px] border border-[#FE2C55]/30 text-[#FE2C55] text-[10.5px] font-semibold leading-tight">
                                      Pinned
                                    </span>
                                  )}
                                  {snd.isNew && (
                                    <span className="px-1.5 py-[1px] rounded-[3px] border border-[#FE2C55]/30 text-[#FE2C55] text-[10.5px] font-semibold leading-tight">
                                      New
                                    </span>
                                  )}
                                </div>
                              </div>

                              <div className="flex items-center gap-2.5 text-[#161823] shrink-0">
                                <button
                                  type="button"
                                  onClick={() => handleToggleSaveSound(snd.id)}
                                  aria-label="Save sound"
                                >
                                  <Bookmark
                                    size={19}
                                    className={
                                      savedSounds.has(snd.id)
                                        ? 'fill-[#161823]'
                                        : 'text-zinc-700'
                                    }
                                  />
                                </button>
                                {viewedArtistData.isSelf && snd.songId ? (
                                  <button
                                    type="button"
                                    onClick={() => handlePinSound(snd.songId!)}
                                    title="Pin sound to top"
                                    aria-label="Pin sound"
                                  >
                                    <List size={19} className="text-zinc-700" />
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setSelectedSoundPage(snd)}
                                    aria-label="Sound details"
                                  >
                                    <List size={19} className="text-zinc-700" />
                                  </button>
                                )}
                              </div>
                            </div>

                            {/* Expandable Similar Sounds Row */}
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedSimilarIds((prev) => {
                                  const next = new Set(prev);
                                  if (next.has(snd.id)) next.delete(snd.id);
                                  else next.add(snd.id);
                                  return next;
                                })
                              }
                              className="mt-2.5 flex items-center gap-1 text-[12.5px] font-semibold text-zinc-500 hover:text-[#161823]"
                            >
                              <span>{snd.similarCount} similar sounds</span>
                              {isSimilarOpen ? (
                                <ChevronUp size={14} />
                              ) : (
                                <ChevronDown size={14} />
                              )}
                            </button>

                            {isSimilarOpen && (
                              <div className="mt-2 pl-2 border-l-2 border-zinc-200 space-y-2">
                                {['Sped Up', 'Slowed + Reverb', 'Live Tour Clip'].map(
                                  (variant, vIdx) => (
                                    <div
                                      key={variant}
                                      onClick={() => setSelectedSoundPage(snd)}
                                      className="flex items-center justify-between text-[12.5px] cursor-pointer py-0.5"
                                    >
                                      <span className="font-medium text-[#161823]">
                                        {snd.title} ({variant})
                                      </span>
                                      <span className="text-zinc-400 tabular-nums">
                                        {formatNumber(Math.floor(snd.creations / (4 + vIdx * 3)))} videos
                                      </span>
                                    </div>
                                  )
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* SUB-TAB 2: VIDEOS 3-COLUMN GRID (Exact Screenshot 6!) */}
              {profileSubTab === 'videos' && (
                <div>
                  {viewedArtistData.videos.length === 0 ? (
                    <div className="py-14 px-6 text-center space-y-2.5">
                      <Film size={32} className="mx-auto text-zinc-300" />
                      <p className="text-[14.5px] font-bold text-[#161823]">
                        No Videos Posted Yet
                      </p>
                      <p className="text-[12.5px] text-zinc-500">
                        Upload a real video or thumbnail photo to promote your sound and hit TikTok Charts.
                      </p>
                      {viewedArtistData.isSelf && (
                        <button
                          type="button"
                          onClick={() => setActiveTab('Upload')}
                          className="mt-1 px-5 py-2 rounded-md bg-[#FE2C55] text-white text-[13px] font-bold"
                        >
                          Post first video
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="grid grid-cols-3 gap-[1.5px]">
                      {viewedArtistData.videos.map((vid, idx) => (
                        <div
                          key={vid.id}
                          onClick={() => openVideoPlayer(viewedArtistData.videos, idx)}
                          className={`aspect-[3/4] relative overflow-hidden cursor-pointer bg-gradient-to-br ${
                            vid.backdropGradient || 'from-zinc-800 to-black'
                          }`}
                        >
                          {vid.videoUrl ? (
                            <video
                              src={vid.videoUrl}
                              className="w-full h-full object-cover"
                              muted
                              playsInline
                              loop
                            />
                          ) : (
                            <img
                              src={vid.thumbnail}
                              alt={vid.caption}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          )}
                          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                          {vid.isPinned && (
                            <span className="absolute top-1.5 left-1.5 bg-[#FE2C55] text-white text-[10px] font-bold px-1.5 py-0.5 rounded-[3px]">
                              Pinned
                            </span>
                          )}
                          <div className="absolute bottom-1.5 left-2 flex items-center gap-1 text-white text-[12px] font-bold tabular-nums drop-shadow">
                            <Play size={11} className="stroke-[2.4]" />
                            <span>{formatNumber(vid.views)}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* SUB-TAB 3: LIKED VIDEOS GRID */}
              {profileSubTab === 'liked' && (
                <div>
                  {likedFeedVideos.length === 0 ? (
                    <div className="py-14 px-6 text-center space-y-2">
                      <Heart size={30} className="mx-auto text-zinc-300" />
                      <p className="text-[14px] font-bold text-[#161823]">
                        No Liked Videos Yet
                      </p>
                      <p className="text-[12.5px] text-zinc-500">
                        Tap the heart on any TikTok video to save it here.
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-3 gap-[1.5px]">
                      {likedFeedVideos.map((vid, idx) => (
                        <div
                          key={`liked-${vid.id}`}
                          onClick={() => openVideoPlayer(likedFeedVideos, idx)}
                          className="aspect-[3/4] relative overflow-hidden cursor-pointer bg-zinc-900"
                        >
                          <img
                            src={vid.thumbnail}
                            alt={vid.caption}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                          <div className="absolute bottom-1.5 left-2 flex items-center gap-1 text-white text-[12px] font-bold tabular-nums">
                            <Play size={11} className="stroke-[2.4]" />
                            <span>{formatNumber(vid.views)}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* ==============================================================
            AUTHENTIC 5-TAB TIKTOK BOTTOM NAVIGATION BAR
           ============================================================== */}
        {!activeVideo && (
          <nav
            className={`h-[56px] px-2 border-t flex items-center justify-around shrink-0 z-30 ${
              isDarkBottomBar
                ? 'bg-[#000000] border-white/10 text-white'
                : 'bg-white border-zinc-200 text-[#161823]'
            }`}
          >
            <button
              type="button"
              onClick={() => {
                setSelectedSoundPage(null);
                setActiveTab('ForYou');
              }}
              className={`flex-1 flex flex-col items-center justify-center gap-0.5 ${
                activeTab === 'ForYou'
                  ? isDarkBottomBar
                    ? 'text-white'
                    : 'text-[#161823]'
                  : 'text-zinc-400'
              }`}
            >
              <Home size={20} strokeWidth={activeTab === 'ForYou' ? 2.4 : 1.9} />
              <span className="text-[10px] font-semibold">Home</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setSelectedSoundPage(null);
                setActiveTab('Charts');
              }}
              className={`flex-1 flex flex-col items-center justify-center gap-0.5 ${
                activeTab === 'Charts'
                  ? isDarkBottomBar
                    ? 'text-white'
                    : 'text-[#161823]'
                  : 'text-zinc-400'
              }`}
            >
              <TrendingUp size={20} strokeWidth={activeTab === 'Charts' ? 2.4 : 1.9} />
              <span className="text-[10px] font-semibold">Charts</span>
            </button>

            {/* Authentic Center TikTok [+] Button */}
            <button
              type="button"
              onClick={() => {
                setSelectedSoundPage(null);
                setActiveTab('Upload');
              }}
              className="flex-1 flex items-center justify-center"
              aria-label="Create Post"
            >
              <div className="relative w-[44px] h-[29px] flex items-center justify-center">
                <div className="absolute inset-0 left-0 right-1.5 rounded-[8px] bg-[#25F4EE]" />
                <div className="absolute inset-0 left-1.5 right-0 rounded-[8px] bg-[#FE2C55]" />
                <div
                  className={`relative w-[38px] h-[29px] rounded-[8px] flex items-center justify-center ${
                    isDarkBottomBar ? 'bg-white text-black' : 'bg-[#161823] text-white'
                  }`}
                >
                  <Plus size={18} strokeWidth={2.8} />
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                setSelectedSoundPage(null);
                setActiveTab('Analytics');
              }}
              className={`flex-1 flex flex-col items-center justify-center gap-0.5 ${
                activeTab === 'Analytics'
                  ? isDarkBottomBar
                    ? 'text-white'
                    : 'text-[#161823]'
                  : 'text-zinc-400'
              }`}
            >
              <BarChart2 size={20} strokeWidth={activeTab === 'Analytics' ? 2.4 : 1.9} />
              <span className="text-[10px] font-semibold">Studio</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setSelectedSoundPage(null);
                setViewingArtistName(null);
                setActiveTab('Profile');
              }}
              className={`flex-1 flex flex-col items-center justify-center gap-0.5 ${
                activeTab === 'Profile'
                  ? isDarkBottomBar
                    ? 'text-white'
                    : 'text-[#161823]'
                  : 'text-zinc-400'
              }`}
            >
              <User size={20} strokeWidth={activeTab === 'Profile' ? 2.4 : 1.9} />
              <span className="text-[10px] font-semibold">Profile</span>
            </button>
          </nav>
        )}

        {/* ==============================================================
            FULL-SCREEN INTERACTIVE VIDEO PLAYER + ACTIVE COMMENTS & LIKES
           ============================================================== */}
        {activeVideo && (
          <div className="absolute inset-0 z-50 bg-black text-white flex flex-col overflow-hidden">
            {/* Media Stage */}
            <div
              onClick={() => setIsPlayerPaused(!isPlayerPaused)}
              onDoubleClick={() => {
                if (!Boolean(activeVideo.isLiked || localVideoLikesMap[activeVideo.id])) {
                  handleToggleVideoLike(activeVideo);
                }
                setHeartBurst(true);
                setTimeout(() => setHeartBurst(false), 650);
              }}
              className="flex-1 relative overflow-hidden flex items-center justify-center bg-black cursor-pointer"
            >
              {activeVideo.videoUrl ? (
                <video
                  src={activeVideo.videoUrl}
                  className="w-full h-full object-cover"
                  autoPlay={!isPlayerPaused}
                  loop
                  muted={isPlayerMuted}
                  playsInline
                />
              ) : (
                <img
                  src={activeVideo.thumbnail}
                  alt={activeVideo.caption}
                  referrerPolicy="no-referrer"
                  className={`w-full h-full object-cover transition-transform duration-[4000ms] ${
                    isPlayerPaused ? 'scale-100' : 'scale-105'
                  }`}
                />
              )}

              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/35 pointer-events-none" />

              {isPlayerPaused && (
                <div className="w-16 h-16 rounded-full bg-black/45 backdrop-blur-sm flex items-center justify-center pointer-events-none">
                  <Play size={32} className="text-white fill-white ml-1" />
                </div>
              )}

              {heartBurst && (
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none animate-ping">
                  <Heart size={76} className="text-[#FE2C55] fill-[#FE2C55]" />
                </div>
              )}

              {/* Top Player Controls */}
              <div
                onClick={(e) => e.stopPropagation()}
                className="absolute top-3 left-3.5 right-3.5 flex items-center justify-between z-20"
              >
                <button
                  type="button"
                  onClick={() => {
                    setActiveVideoIndex(null);
                    setShowCommentsDrawer(false);
                  }}
                  className="w-9 h-9 rounded-full bg-black/45 backdrop-blur-md flex items-center justify-center"
                  aria-label="Close Video"
                >
                  <ChevronLeft size={22} />
                </button>

                <div className="flex items-center gap-2">
                  {activeVideoList.length > 1 && (
                    <div className="flex items-center gap-1 bg-black/45 backdrop-blur-md rounded-full px-2 py-1 text-[11px] font-bold">
                      <button
                        type="button"
                        disabled={activeVideoIndex === 0}
                        onClick={() =>
                          setActiveVideoIndex((i) => (i !== null && i > 0 ? i - 1 : i))
                        }
                        className="disabled:opacity-30 px-1"
                      >
                        ▲
                      </button>
                      <span>
                        {(activeVideoIndex ?? 0) + 1}/{activeVideoList.length}
                      </span>
                      <button
                        type="button"
                        disabled={activeVideoIndex === activeVideoList.length - 1}
                        onClick={() =>
                          setActiveVideoIndex((i) =>
                            i !== null && i < activeVideoList.length - 1 ? i + 1 : i
                          )
                        }
                        className="disabled:opacity-30 px-1"
                      >
                        ▼
                      </button>
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => setIsPlayerMuted(!isPlayerMuted)}
                    className="w-9 h-9 rounded-full bg-black/45 backdrop-blur-md flex items-center justify-center"
                    aria-label="Toggle Mute"
                  >
                    {isPlayerMuted ? <VolumeX size={18} /> : <Volume2 size={18} />}
                  </button>
                </div>
              </div>

              {/* Right Action Rail (Avatar, Like, Comments, Bookmark, Share, Sound Disc) */}
              <div
                onClick={(e) => e.stopPropagation()}
                className="absolute right-3 bottom-5 flex flex-col items-center gap-4 z-20"
              >
                <button
                  type="button"
                  onClick={() => {
                    setActiveVideoIndex(null);
                    setViewingArtistName(activeVideo.authorName);
                    setActiveTab('Profile');
                  }}
                  className="relative"
                >
                  <img
                    src={activeVideo.authorAvatar}
                    alt={activeVideo.authorName}
                    referrerPolicy="no-referrer"
                    className="w-11 h-11 rounded-full object-cover border-2 border-white"
                  />
                </button>

                {/* Active Like Button */}
                <button
                  type="button"
                  onClick={() => handleToggleVideoLike(activeVideo)}
                  className="flex flex-col items-center gap-0.5 active:scale-110 transition-transform"
                >
                  <Heart
                    size={30}
                    className={
                      Boolean(activeVideo.isLiked || localVideoLikesMap[activeVideo.id])
                        ? 'text-[#FE2C55] fill-[#FE2C55]'
                        : 'text-white fill-white/15'
                    }
                  />
                  <span className="text-[11.5px] font-bold tabular-nums">
                    {formatNumber(activeVideo.likes)}
                  </span>
                </button>

                {/* Active Comments Button */}
                <button
                  type="button"
                  onClick={() => setShowCommentsDrawer(true)}
                  className="flex flex-col items-center gap-0.5"
                >
                  <MessageCircle size={29} className="text-white fill-white/15" />
                  <span className="text-[11.5px] font-bold tabular-nums">
                    {formatNumber(activeVideo.commentsCount)}
                  </span>
                </button>

                {/* Save Sound Bookmark */}
                <button
                  type="button"
                  onClick={() => handleToggleSaveSound(activeVideo.soundId)}
                  className="flex flex-col items-center gap-0.5"
                >
                  <Bookmark
                    size={26}
                    className={
                      savedSounds.has(activeVideo.soundId)
                        ? 'text-[#FACE15] fill-[#FACE15]'
                        : 'text-white fill-white/15'
                    }
                  />
                  <span className="text-[11px] font-semibold">Save</span>
                </button>

                {/* Share */}
                <button
                  type="button"
                  onClick={() => showToast('Link copied!')}
                  className="flex flex-col items-center gap-0.5"
                >
                  <Share2 size={25} />
                  <span className="text-[11px] font-semibold">Share</span>
                </button>

                {/* Spinning Sound Disc -> Opens Sound Page */}
                <button
                  type="button"
                  onClick={() => {
                    const match = [...top50Sounds, ...enrichedPlayerSounds].find(
                      (s) =>
                        s.id === activeVideo.soundId || s.title === activeVideo.soundTitle
                    );
                    if (match) {
                      setActiveVideoIndex(null);
                      setSelectedSoundPage(match);
                    }
                  }}
                  className="w-10 h-10 rounded-full border-[6px] border-zinc-800 overflow-hidden animate-spin"
                  style={{ animationDuration: '5s' }}
                  aria-label="Open Sound Page"
                >
                  <img
                    src={activeVideo.soundCover}
                    alt={activeVideo.soundTitle}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </button>
              </div>

              {/* Bottom Left Author + Caption + Sound Bar */}
              <div
                onClick={(e) => e.stopPropagation()}
                className="absolute left-3.5 right-16 bottom-5 space-y-1.5 z-20"
              >
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveVideoIndex(null);
                      setViewingArtistName(activeVideo.authorName);
                      setActiveTab('Profile');
                    }}
                    className="text-[15.5px] font-bold hover:underline"
                  >
                    @{activeVideo.authorHandle}
                  </button>
                  {activeVideo.isAuthorVerified && <VerifiedBadge size={14} />}
                  {activeVideo.location && (
                    <span className="text-[11px] text-white/75 ml-1">
                      · 📍 {activeVideo.location}
                    </span>
                  )}
                </div>

                <p className="text-[13.5px] text-white/95 leading-snug line-clamp-3">
                  {activeVideo.caption}
                </p>

                <button
                  type="button"
                  onClick={() => {
                    const match = [...top50Sounds, ...enrichedPlayerSounds].find(
                      (s) =>
                        s.id === activeVideo.soundId || s.title === activeVideo.soundTitle
                    );
                    if (match) {
                      setActiveVideoIndex(null);
                      setSelectedSoundPage(match);
                    }
                  }}
                  className="flex items-center gap-1.5 text-[13px] font-semibold text-white/95 hover:underline"
                >
                  <Music size={14} />
                  <span className="truncate">
                    {activeVideo.soundTitle} — {activeVideo.soundArtist}
                  </span>
                </button>
              </div>
            </div>

            {/* Slide-Up Interactive Comment Section Drawer */}
            {showCommentsDrawer && (
              <div className="absolute inset-x-0 bottom-0 h-[68%] bg-white text-[#161823] rounded-t-2xl z-40 flex flex-col shadow-2xl animate-in slide-in-from-bottom duration-200">
                <div className="px-4 py-3 border-b border-zinc-200 flex items-center justify-between shrink-0">
                  <div className="w-6" />
                  <span className="text-[13.5px] font-bold tabular-nums">
                    {formatNumber(activeVideo.commentsCount)} comments
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowCommentsDrawer(false)}
                    className="p-1 text-[#161823]"
                    aria-label="Close comments"
                  >
                    <X size={18} />
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto p-4 space-y-4">
                  {(localCommentsMap[activeVideo.id]
                    ? [
                        ...localCommentsMap[activeVideo.id].filter(
                          (lc) => !activeVideo.comments.some((c) => c.id === lc.id)
                        ),
                        ...activeVideo.comments,
                      ]
                    : activeVideo.comments
                  ).map((comment) => {
                    const cKey = `${activeVideo.id}::${comment.id}`;
                    const cLiked = Boolean(localCommentLikesMap[cKey] ?? comment.isLiked);
                    return (
                      <div key={comment.id} className="flex items-start gap-2.5">
                        <div className="w-8 h-8 rounded-full bg-zinc-200 overflow-hidden shrink-0 flex items-center justify-center text-[11px] font-bold text-zinc-600">
                          {comment.avatar ? (
                            <img
                              src={comment.avatar}
                              alt={comment.author}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            comment.handle.slice(0, 2).toUpperCase()
                          )}
                        </div>

                        <div className="min-w-0 flex-1 space-y-0.5">
                          <div className="flex items-center gap-1.5">
                            <span className="text-[12px] font-semibold text-zinc-500">
                              {comment.handle}
                            </span>
                            {comment.handle === playerHandle && (
                              <span className="px-1.5 py-[1px] rounded bg-[#FE2C55]/10 text-[#FE2C55] text-[10px] font-bold">
                                Creator
                              </span>
                            )}
                          </div>
                          <p className="text-[13.5px] text-[#161823] leading-snug">
                            {comment.text}
                          </p>
                          <div className="flex items-center gap-3 text-[11.5px] text-zinc-400 pt-0.5">
                            <span>{comment.timeAgo}</span>
                            {comment.isCreatorLiked && (
                              <span className="px-1.5 py-[1px] rounded bg-zinc-100 text-zinc-600 font-semibold text-[10px]">
                                Liked by creator
                              </span>
                            )}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleToggleCommentLike(activeVideo, comment)}
                          className="flex flex-col items-center gap-0.5 pt-1 text-zinc-400 shrink-0"
                        >
                          <Heart
                            size={15}
                            className={
                              cLiked ? 'text-[#FE2C55] fill-[#FE2C55]' : 'text-zinc-400'
                            }
                          />
                          <span className="text-[11px] tabular-nums">
                            {formatNumber(comment.likes)}
                          </span>
                        </button>
                      </div>
                    );
                  })}
                </div>

                {/* Comment Input Bar */}
                <div className="p-3 border-t border-zinc-200 bg-white flex items-center gap-2 shrink-0">
                  <img
                    src={artist.profilePic || POP_BASE_AVATAR}
                    alt={artist.name}
                    referrerPolicy="no-referrer"
                    className="w-8 h-8 rounded-full object-cover shrink-0"
                  />
                  <input
                    type="text"
                    value={newCommentText}
                    onChange={(e) => setNewCommentText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleAddComment(activeVideo);
                    }}
                    placeholder="Add comment..."
                    className="flex-1 h-[38px] px-3.5 rounded-full bg-[#F1F1F2] text-[13.5px] text-[#161823] placeholder:text-zinc-500 outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => handleAddComment(activeVideo)}
                    disabled={!newCommentText.trim()}
                    className="w-9 h-9 rounded-full bg-[#FE2C55] disabled:opacity-35 text-white flex items-center justify-center shrink-0"
                    aria-label="Send comment"
                  >
                    <Send size={15} />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ==============================================================
            MODAL: ADD SOUND PICKER (FOR POSTING SCREEN)
           ============================================================== */}
        {showSoundPickerModal && (
          <div className="absolute inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end">
            <div className="w-full h-[76%] bg-white text-[#161823] rounded-t-2xl flex flex-col overflow-hidden animate-in slide-in-from-bottom duration-200">
              <div className="px-4 py-3 border-b border-zinc-200 flex items-center justify-between">
                <h3 className="text-[16px] font-bold">Sounds</h3>
                <button
                  type="button"
                  onClick={() => setShowSoundPickerModal(false)}
                  className="p-1 text-[#161823]"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="p-3 border-b border-zinc-100">
                <div className="h-[36px] px-3 rounded-[8px] bg-[#F1F1F2] flex items-center gap-2">
                  <Search size={15} className="text-zinc-500" />
                  <input
                    type="text"
                    value={soundSearchQuery}
                    onChange={(e) => setSoundSearchQuery(e.target.value)}
                    placeholder="Search your songs..."
                    className="w-full bg-transparent text-[13.5px] outline-none"
                  />
                </div>
              </div>

              <div className="flex-1 overflow-y-auto divide-y divide-zinc-100 p-3">
                {allRecordedSongs
                  .filter(
                    (s) =>
                      !soundSearchQuery.trim() ||
                      s.title.toLowerCase().includes(soundSearchQuery.toLowerCase())
                  )
                  .map((s) => {
                    const isPicked = selectedSongId === s.id;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => {
                          setSelectedSongId(s.id);
                          setShowSoundPickerModal(false);
                        }}
                        className="w-full py-2.5 flex items-center gap-3 text-left"
                      >
                        <img
                          src={s.coverArt || artist.profilePic || POP_BASE_AVATAR}
                          alt={s.title}
                          referrerPolicy="no-referrer"
                          className="w-12 h-12 rounded-[4px] object-cover shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-[14.5px] font-bold text-[#161823] truncate">
                            {s.title}
                          </p>
                          <p className="text-[12px] text-zinc-500">
                            {artist.name} · {s.status}
                          </p>
                        </div>
                        <span
                          className={`px-3 py-1 rounded-full text-[12px] font-bold ${
                            isPicked
                              ? 'bg-[#161823] text-white'
                              : 'bg-[#FE2C55] text-white'
                          }`}
                        >
                          {isPicked ? 'Selected' : 'Use'}
                        </span>
                      </button>
                    );
                  })}
                {allRecordedSongs.length === 0 && (
                  <p className="text-center text-zinc-400 text-[13px] py-10">
                    Record or release a song first to attach it as an official sound!
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ==============================================================
            MODAL: EDIT ARTIST BIO
           ============================================================== */}
        {showEditBioModal && (
          <div className="absolute inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="w-full max-w-[340px] bg-white text-[#161823] rounded-2xl p-4 space-y-3 shadow-2xl">
              <h3 className="text-[16px] font-bold">Edit TikTok Artist Bio</h3>
              <textarea
                rows={3}
                value={bioDraft}
                onChange={(e) => setBioDraft(e.target.value)}
                className="w-full p-3 rounded-lg bg-[#F1F1F2] text-[13.5px] outline-none resize-none"
                placeholder="Write your TikTok artist bio..."
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowEditBioModal(false)}
                  className="flex-1 py-2.5 rounded-lg bg-[#F1F1F2] text-[13.5px] font-bold"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onUpdateArtist({
                      ...artist,
                      tiktokBio: bioDraft.trim() || `Official ${artist.name} TikTok`,
                    });
                    setShowEditBioModal(false);
                    showToast('TikTok bio updated!');
                  }}
                  className="flex-1 py-2.5 rounded-lg bg-[#FE2C55] text-white text-[13.5px] font-bold"
                >
                  Save
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default TikTokApp;
