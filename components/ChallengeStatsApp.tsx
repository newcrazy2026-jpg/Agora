import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  Copy,
  Check,
  RefreshCw,
  Trophy,
  Users,
  DollarSign,
  Disc3,
  Music,
  Play,
  Tag,
  TrendingUp,
  Flame,
  Calendar,
  Crown,
  ChevronRight,
} from 'lucide-react';
import { ArtistProfile, ChallengePlayerSnapshot } from '../types';
import { MONTHS } from '../constants';
import {
  fetchChallengeServerMeta,
  fetchChallengeServerPlayersOnce,
  subscribeToChallengeServer,
  syncChallengePlayerStats,
} from '../src/services/challengeService';
import { auth, onAuthStateChanged, signInAnonymouslyForChallenge } from '../src/services/firebaseService';
import {
  isSupabaseConfigured,
  ensureSupabaseChallengeSession,
  onSupabaseAuthChange,
} from '../src/services/supabaseService';
import { computeChallengePlayerSnapshot } from '../src/utils/challengeStats';

type LeaderboardCategory =
  | 'albums'
  | 'songs'
  | 'hot100Entries'
  | 'longestHot100'
  | 'netWorth'
  | 'followers'
  | 'albumSales'
  | 'singleSales'
  | 'spotifyStreams'
  | 'musicVideo';

type MediaShape = 'album' | 'song' | 'artist' | 'video';

interface CategoryConfig {
  id: LeaderboardCategory;
  title: string;
  shortTitle: string;
  subtitle: string;
  mediaShape: MediaShape;
  accentGradient: string;
  glowColor: string;
  badgeClass: string;
  iconBg: string;
  icon: React.ComponentType<{ className?: string }>;
}

const CATEGORIES: CategoryConfig[] = [
  {
    id: 'albums',
    title: 'Most Streamed Albums',
    shortTitle: 'Top Albums',
    subtitle: 'Spotify album streams',
    mediaShape: 'album',
    accentGradient: 'from-violet-600/30 via-fuchsia-600/15 to-transparent',
    glowColor: 'rgba(139,92,246,0.42)',
    badgeClass: 'bg-violet-500/20 text-violet-200 border-violet-400/40',
    iconBg: 'from-violet-500 to-fuchsia-600',
    icon: Disc3,
  },
  {
    id: 'songs',
    title: 'Most Streamed Songs',
    shortTitle: 'Top Songs',
    subtitle: 'Spotify song streams',
    mediaShape: 'song',
    accentGradient: 'from-emerald-600/30 via-teal-600/15 to-transparent',
    glowColor: 'rgba(16,185,129,0.4)',
    badgeClass: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40',
    iconBg: 'from-emerald-500 to-teal-600',
    icon: Music,
  },
  {
    id: 'hot100Entries',
    title: 'Most Hot 100 Entries',
    shortTitle: 'Hot 100 Entries',
    subtitle: 'Unique Billboard Hot 100 hits',
    mediaShape: 'artist',
    accentGradient: 'from-rose-600/30 via-orange-500/15 to-transparent',
    glowColor: 'rgba(244,63,94,0.42)',
    badgeClass: 'bg-rose-500/20 text-rose-200 border-rose-400/40',
    iconBg: 'from-rose-500 to-orange-500',
    icon: Flame,
  },
  {
    id: 'longestHot100',
    title: 'Longest on Hot 100',
    shortTitle: 'Longest Hot 100',
    subtitle: 'Most weeks charting on Hot 100',
    mediaShape: 'song',
    accentGradient: 'from-amber-500/30 via-red-500/15 to-transparent',
    glowColor: 'rgba(245,158,11,0.42)',
    badgeClass: 'bg-amber-500/20 text-amber-200 border-amber-400/40',
    iconBg: 'from-amber-500 to-rose-600',
    icon: Calendar,
  },
  {
    id: 'musicVideo',
    title: 'Most Viewed Music Video',
    shortTitle: 'Top Music Video',
    subtitle: 'Highest YouTube MV views',
    mediaShape: 'video',
    accentGradient: 'from-red-600/30 via-rose-700/15 to-transparent',
    glowColor: 'rgba(239,68,68,0.42)',
    badgeClass: 'bg-red-500/20 text-red-200 border-red-400/40',
    iconBg: 'from-red-500 to-rose-700',
    icon: Play,
  },
  {
    id: 'spotifyStreams',
    title: 'Total Spotify Streams',
    shortTitle: 'Spotify Streams',
    subtitle: 'Lifetime catalog streams',
    mediaShape: 'artist',
    accentGradient: 'from-green-600/30 via-emerald-600/15 to-transparent',
    glowColor: 'rgba(29,185,84,0.4)',
    badgeClass: 'bg-green-500/20 text-green-200 border-green-400/40',
    iconBg: 'from-[#1DB954] to-emerald-700',
    icon: TrendingUp,
  },
  {
    id: 'netWorth',
    title: 'Net Worth',
    shortTitle: 'Net Worth',
    subtitle: 'Career earnings & balance',
    mediaShape: 'artist',
    accentGradient: 'from-yellow-500/28 via-amber-600/15 to-transparent',
    glowColor: 'rgba(234,179,8,0.4)',
    badgeClass: 'bg-yellow-500/20 text-yellow-200 border-yellow-400/40',
    iconBg: 'from-amber-400 to-yellow-600',
    icon: DollarSign,
  },
  {
    id: 'followers',
    title: 'Total Followers',
    shortTitle: 'Followers',
    subtitle: 'Combined fanbase across apps',
    mediaShape: 'artist',
    accentGradient: 'from-pink-600/30 via-purple-600/15 to-transparent',
    glowColor: 'rgba(236,72,153,0.42)',
    badgeClass: 'bg-pink-500/20 text-pink-200 border-pink-400/40',
    iconBg: 'from-pink-500 to-purple-600',
    icon: Users,
  },
  {
    id: 'albumSales',
    title: 'Total Album Sales',
    shortTitle: 'Album Sales',
    subtitle: 'Albums, EPs & mixtapes sold',
    mediaShape: 'artist',
    accentGradient: 'from-indigo-600/30 via-blue-600/15 to-transparent',
    glowColor: 'rgba(99,102,241,0.42)',
    badgeClass: 'bg-indigo-500/20 text-indigo-200 border-indigo-400/40',
    iconBg: 'from-indigo-500 to-blue-600',
    icon: Disc3,
  },
  {
    id: 'singleSales',
    title: 'Total Single Sales',
    shortTitle: 'Single Sales',
    subtitle: 'All released singles sold',
    mediaShape: 'artist',
    accentGradient: 'from-cyan-600/30 via-sky-600/15 to-transparent',
    glowColor: 'rgba(6,182,212,0.4)',
    badgeClass: 'bg-cyan-500/20 text-cyan-200 border-cyan-400/40',
    iconBg: 'from-cyan-500 to-sky-600',
    icon: Tag,
  },
];

interface ChallengeStatsAppProps {
  artist: ArtistProfile;
  onBack: () => void;
}

function formatCompact(num: number): string {
  const safe = Number(num) || 0;
  if (safe >= 1_000_000_000) return `${(safe / 1_000_000_000).toFixed(2).replace(/\.?0+$/, '')}B`;
  if (safe >= 1_000_000) return `${(safe / 1_000_000).toFixed(2).replace(/\.?0+$/, '')}M`;
  if (safe >= 1_000) return `${(safe / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
  return Math.round(safe).toLocaleString();
}

function formatCurrency(num: number): string {
  return `$${formatCompact(num)}`;
}

function formatCareerDate(player: ChallengePlayerSnapshot): string {
  const monthName = MONTHS[player.careerMonth] || 'Jan';
  return `${monthName.slice(0, 3)} ${player.careerDay}, ${player.careerYear}`;
}

function getInitials(name: string): string {
  return (
    (name || '?')
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() || '')
      .join('') || '?'
  );
}

interface RankedRow {
  key: string;
  primaryText: string;
  secondaryText: string;
  extraMeta?: string;
  value: number;
  valueDisplay: string;
  valueUnit?: string;
  mediaUrl: string | null;
  artistName: string;
  isMe: boolean;
}

function computeRowsForCategory(
  category: LeaderboardCategory,
  players: ChallengePlayerSnapshot[],
  myUid: string
): RankedRow[] {
  if (category === 'albums') {
    const items: RankedRow[] = [];
    for (const p of players) {
      for (let i = 0; i < (p.topAlbums || []).length; i++) {
        const alb = p.topAlbums[i];
        if (!alb || !alb.title) continue;
        items.push({
          key: `${p.uid}-alb-${alb.title}-${i}`,
          primaryText: alb.title,
          secondaryText: p.artistName,
          extraMeta: alb.releaseType || 'Album',
          value: Number(alb.streams) || 0,
          valueDisplay: formatCompact(alb.streams),
          valueUnit: 'streams',
          mediaUrl: alb.coverUrl || p.avatarUrl || null,
          artistName: p.artistName,
          isMe: p.uid === myUid,
        });
      }
    }
    return items.sort((a, b) => b.value - a.value).slice(0, 50);
  }

  if (category === 'songs') {
    const items: RankedRow[] = [];
    for (const p of players) {
      for (let i = 0; i < (p.topSongs || []).length; i++) {
        const s = p.topSongs[i];
        if (!s || !s.title) continue;
        items.push({
          key: `${p.uid}-song-${s.title}-${i}`,
          primaryText: s.title,
          secondaryText: p.artistName,
          value: Number(s.streams) || 0,
          valueDisplay: formatCompact(s.streams),
          valueUnit: 'streams',
          mediaUrl: s.coverUrl || p.avatarUrl || null,
          artistName: p.artistName,
          isMe: p.uid === myUid,
        });
      }
    }
    return items.sort((a, b) => b.value - a.value).slice(0, 50);
  }

  if (category === 'longestHot100') {
    const items: RankedRow[] = [];
    for (const p of players) {
      for (let i = 0; i < (p.topHot100Songs || []).length; i++) {
        const s = p.topHot100Songs![i];
        if (!s || !s.title) continue;
        const weeks = Number(s.weeks) || 0;
        if (weeks <= 0) continue;
        items.push({
          key: `${p.uid}-h100-${s.title}-${i}`,
          primaryText: s.title,
          secondaryText: p.artistName,
          extraMeta: s.peak ? `Peak #${s.peak}` : undefined,
          value: weeks,
          valueDisplay: `${weeks}`,
          valueUnit: weeks === 1 ? 'week' : 'weeks',
          mediaUrl: s.coverUrl || p.avatarUrl || null,
          artistName: p.artistName,
          isMe: p.uid === myUid,
        });
      }
    }
    return items.sort((a, b) => b.value - a.value).slice(0, 50);
  }

  if (category === 'musicVideo') {
    const items: RankedRow[] = [];
    for (const p of players) {
      if (!p.topMusicVideo || !p.topMusicVideo.views) continue;
      items.push({
        key: `${p.uid}-mv`,
        primaryText: p.topMusicVideo.title,
        secondaryText: p.artistName,
        extraMeta: p.topMusicVideo.videoType || 'Official Music Video',
        value: Number(p.topMusicVideo.views) || 0,
        valueDisplay: formatCompact(p.topMusicVideo.views),
        valueUnit: 'views',
        mediaUrl: p.topMusicVideo.thumbnailUrl || p.avatarUrl || null,
        artistName: p.artistName,
        isMe: p.uid === myUid,
      });
    }
    return items.sort((a, b) => b.value - a.value);
  }

  const artistGetters: Record<
    'hot100Entries' | 'netWorth' | 'followers' | 'albumSales' | 'singleSales' | 'spotifyStreams',
    (p: ChallengePlayerSnapshot) => { value: number; display: string; unit?: string }
  > = {
    hot100Entries: (p) => {
      const n = Number(p.hot100Entries) || 0;
      return { value: n, display: `${n}`, unit: n === 1 ? 'entry' : 'entries' };
    },
    netWorth: (p) => ({ value: p.netWorth, display: formatCurrency(p.netWorth) }),
    followers: (p) => ({ value: p.totalFollowers, display: formatCompact(p.totalFollowers), unit: 'followers' }),
    albumSales: (p) => ({ value: p.totalAlbumSales, display: formatCompact(p.totalAlbumSales), unit: 'units' }),
    singleSales: (p) => ({ value: p.totalSingleSales, display: formatCompact(p.totalSingleSales), unit: 'units' }),
    spotifyStreams: (p) => ({ value: p.totalSpotifyStreams, display: formatCompact(p.totalSpotifyStreams), unit: 'streams' }),
  };

  const getter = artistGetters[category];
  return players
    .map((p) => {
      const res = getter(p);
      return {
        key: `${p.uid}-${category}`,
        primaryText: p.artistName,
        secondaryText: `${p.genre} · ${formatCareerDate(p)}`,
        value: res.value,
        valueDisplay: res.display,
        valueUnit: res.unit,
        mediaUrl: p.avatarUrl || null,
        artistName: p.artistName,
        isMe: p.uid === myUid,
      };
    })
    .sort((a, b) => b.value - a.value);
}

const ArtworkThumb: React.FC<{
  url: string | null;
  alt: string;
  artistName: string;
  shape: MediaShape;
  size: 'tile' | 'wideTile' | 'row' | 'hero';
}> = ({ url, alt, artistName, shape, size }) => {
  const dimClass =
    size === 'hero'
      ? shape === 'video'
        ? 'w-full aspect-video rounded-2xl'
        : shape === 'artist'
        ? 'w-24 h-24 rounded-full'
        : 'w-24 h-24 rounded-2xl'
      : size === 'wideTile'
      ? 'w-[116px] aspect-video rounded-xl'
      : size === 'row'
      ? shape === 'video'
        ? 'w-[76px] aspect-video rounded-lg'
        : shape === 'artist'
        ? 'w-11 h-11 rounded-full'
        : 'w-11 h-11 rounded-xl'
      : shape === 'video'
      ? 'w-full h-20 rounded-xl'
      : shape === 'artist'
      ? 'w-12 h-12 rounded-full'
      : 'w-12 h-12 rounded-xl';

  const FallbackIcon = shape === 'album' ? Disc3 : shape === 'song' ? Music : shape === 'video' ? Play : null;

  return (
    <div
      className={`${dimClass} overflow-hidden bg-zinc-900 border border-white/15 flex items-center justify-center shrink-0 relative shadow-lg`}
    >
      {url ? (
        <img
          src={url}
          alt={alt}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
        />
      ) : FallbackIcon ? (
        <FallbackIcon className={size === 'hero' ? 'w-8 h-8 text-white/35' : 'w-4 h-4 text-white/35'} />
      ) : (
        <span className={size === 'hero' ? 'text-2xl font-black text-zinc-200' : 'text-xs font-black text-zinc-300'}>
          {getInitials(artistName)}
        </span>
      )}
      {shape === 'video' && (
        <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent flex items-center justify-center">
          <span
            className={`${
              size === 'hero' ? 'w-12 h-12' : 'w-6 h-6'
            } rounded-full bg-black/60 backdrop-blur-md border border-white/25 flex items-center justify-center shadow-xl`}
          >
            <Play
              className={`${
                size === 'hero' ? 'w-5 h-5' : 'w-2.5 h-2.5'
              } text-white fill-white ml-0.5`}
            />
          </span>
        </div>
      )}
    </div>
  );
};

const ChallengeStatsApp: React.FC<ChallengeStatsAppProps> = ({ artist, onBack }) => {
  const serverCode = artist.challengeServer?.code || '';
  const isChallengeMode = Boolean(serverCode);

  // null = Stats Apps Hub; non-null = opened dedicated stat app
  const [selectedApp, setSelectedApp] = useState<LeaderboardCategory | null>(null);
  const [authUserUid, setAuthUserUid] = useState<string | null>(() =>
    isSupabaseConfigured ? null : auth?.currentUser?.uid || null
  );
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [players, setPlayers] = useState<ChallengePlayerSnapshot[]>([]);
  const [serverName, setServerName] = useState<string>(
    artist.challengeServer?.serverName || (serverCode ? `Server #${serverCode}` : '')
  );
  const [isLoading, setIsLoading] = useState<boolean>(isChallengeMode);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  useEffect(() => {
    if (isSupabaseConfigured) {
      const unsubscribe = onSupabaseAuthChange((uid) => {
        setAuthUserUid(uid);
        setAuthReady(true);
      });
      return unsubscribe;
    }
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setAuthUserUid(u?.uid || null);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!isChallengeMode || !authReady) return;
    if (!authUserUid) {
      setIsLoading(true);
      const signInPromise = isSupabaseConfigured
        ? ensureSupabaseChallengeSession()
        : signInAnonymouslyForChallenge();
      signInPromise
        .then((u) => {
          setAuthUserUid(u.uid);
        })
        .catch((err: any) => {
          setIsLoading(false);
          const code = err?.code || '';
          setErrorMsg(
            code === 'auth/operation-not-allowed' || code === 'auth/admin-restricted-operation'
              ? 'Anonymous sign-in is disabled in Firebase Console. Enable Authentication → Sign-in method → Anonymous.'
              : err?.message || 'Unable to connect to Challenge Mode.'
          );
        });
      return;
    }

    let active = true;
    setIsLoading(true);
    setErrorMsg(null);

    syncChallengePlayerStats(authUserUid, artist, { force: true }).catch(() => {});

    fetchChallengeServerMeta(serverCode)
      .then((meta) => {
        if (active && meta?.serverName) setServerName(meta.serverName);
      })
      .catch(() => {});

    const unsubscribe = subscribeToChallengeServer(
      serverCode,
      (list) => {
        if (!active) return;
        setPlayers(list);
        setIsLoading(false);
      },
      (err) => {
        if (!active) return;
        setIsLoading(false);
        setErrorMsg(parseErrorMessage(err));
      }
    );

    return () => {
      active = false;
      unsubscribe();
    };
  }, [isChallengeMode, serverCode, authReady, authUserUid]);

  // Show full-resolution local artwork immediately for the current artist
  const mergedPlayers = useMemo(() => {
    const localUid = isChallengeMode ? authUserUid || 'local' : 'local';
    const localSnap = computeChallengePlayerSnapshot(artist, serverCode || '0000', localUid, {
      includeFullLocalArtwork: true,
    });
    if (!isChallengeMode) return [localSnap];
    const others = players.filter((p) => p.uid !== localUid);
    return [localSnap, ...others];
  }, [isChallengeMode, players, artist, serverCode, authUserUid]);

  const myUid = isChallengeMode ? authUserUid || 'local' : 'local';

  // Precompute all 10 leaderboards once so hub tiles always display live #1 artwork & values
  const allBoards = useMemo(() => {
    const map = {} as Record<LeaderboardCategory, RankedRow[]>;
    for (const cat of CATEGORIES) {
      map[cat.id] = computeRowsForCategory(cat.id, mergedPlayers, myUid);
    }
    return map;
  }, [mergedPlayers, myUid]);

  const handleCopyCode = async () => {
    if (!serverCode) return;
    try {
      await navigator.clipboard.writeText(serverCode);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    } catch {}
  };

  const handleManualRefresh = async () => {
    if (!isChallengeMode || !authUserUid || isRefreshing) return;
    setIsRefreshing(true);
    setErrorMsg(null);
    try {
      await syncChallengePlayerStats(authUserUid, artist, { force: true });
      const fresh = await fetchChallengeServerPlayersOnce(serverCode);
      setPlayers(fresh);
    } catch (err) {
      setErrorMsg(parseErrorMessage(err));
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleSignIn = async () => {
    setErrorMsg(null);
    setIsLoading(true);
    try {
      const u = isSupabaseConfigured
        ? await ensureSupabaseChallengeSession()
        : await signInAnonymouslyForChallenge();
      setAuthUserUid(u.uid);
    } catch (err: any) {
      const code = err?.code || '';
      setErrorMsg(
        code === 'auth/operation-not-allowed' || code === 'auth/admin-restricted-operation'
          ? 'Anonymous sign-in is disabled in Firebase Console. Enable Authentication → Sign-in method → Anonymous.'
          : err?.message || 'Unable to connect to Challenge Mode.'
      );
      setIsLoading(false);
    }
  };

  // =========================================================================
  // DEDICATED INDIVIDUAL STAT APP VIEW
  // =========================================================================
  if (selectedApp) {
    const cfg = CATEGORIES.find((c) => c.id === selectedApp)!;
    const Icon = cfg.icon;
    const rows = allBoards[selectedApp] || [];
    const leader = rows[0] || null;
    const rest = rows.slice(1);

    return (
      <div className="h-full w-full bg-[#050508] text-white flex flex-col overflow-hidden">
        <div className="flex-1 w-full max-w-[430px] mx-auto bg-[#07070c] flex flex-col relative overflow-hidden border-x border-white/[0.08]">
          {/* Dynamic ambient glow matching category */}
          <div
            className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[380px] h-[300px] rounded-full blur-[90px] opacity-60"
            style={{ background: `radial-gradient(circle, ${cfg.glowColor} 0%, rgba(0,0,0,0) 72%)` }}
          />
          {leader?.mediaUrl && (
            <img
              src={leader.mediaUrl}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              className="pointer-events-none absolute top-0 inset-x-0 w-full h-64 object-cover opacity-[0.16] blur-3xl scale-125"
            />
          )}

          {/* Header */}
          <header className="relative z-20 shrink-0 px-3 pt-3 pb-3 bg-black/45 backdrop-blur-2xl border-b border-white/[0.1] flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setSelectedApp(null)}
              className="min-h-[40px] px-2.5 -ml-1 rounded-full bg-white/[0.06] hover:bg-white/[0.12] flex items-center gap-1 text-white text-xs font-semibold transition cursor-pointer shrink-0"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Stats</span>
            </button>

            <div className="flex items-center gap-1.5 min-w-0">
              <span className={`w-6 h-6 rounded-lg bg-gradient-to-tr ${cfg.iconBg} flex items-center justify-center shrink-0 shadow-md`}>
                <Icon className="w-3.5 h-3.5 text-white" />
              </span>
              <span className="text-[13px] font-extrabold tracking-tight text-white truncate">
                {cfg.shortTitle}
              </span>
            </div>

            {isChallengeMode ? (
              <button
                type="button"
                onClick={handleManualRefresh}
                disabled={isRefreshing || !authUserUid}
                className="min-h-[36px] w-[36px] rounded-full bg-white/[0.07] hover:bg-white/[0.14] border border-white/10 flex items-center justify-center text-zinc-200 transition cursor-pointer disabled:opacity-50 shrink-0"
                title="Refresh"
                aria-label="Refresh"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
              </button>
            ) : (
              <div className="w-[36px] shrink-0" />
            )}
          </header>

          {/* Content */}
          <div className="relative z-10 flex-1 overflow-y-auto px-3.5 pt-4 pb-8 space-y-4">
            <div className="px-1">
              <h1 className="text-2xl font-black tracking-tight text-white leading-tight">
                {cfg.title}
              </h1>
              <p className="text-xs text-zinc-400 mt-0.5 flex items-center gap-2">
                <span>{cfg.subtitle}</span>
                {isChallengeMode && (
                  <>
                    <span className="text-white/25">·</span>
                    <span className="font-mono text-indigo-300 font-bold">#{serverCode}</span>
                  </>
                )}
              </p>
            </div>

            {errorMsg && (
              <div className="px-3.5 py-3 rounded-2xl bg-red-950/70 border border-red-500/40 text-red-100 text-xs">
                {errorMsg}
              </div>
            )}

            {isLoading ? (
              <div className="rounded-3xl bg-white/[0.04] border border-white/10 py-16 flex flex-col items-center gap-3">
                <div className="w-7 h-7 border-2 border-indigo-400 border-t-transparent rounded-full animate-spin" />
                <p className="text-xs text-zinc-400 font-semibold">Loading rankings...</p>
              </div>
            ) : !leader ? (
              <div className="rounded-3xl bg-white/[0.04] border border-white/10 py-16 px-6 text-center space-y-1.5">
                <div className={`w-12 h-12 mx-auto rounded-2xl bg-gradient-to-tr ${cfg.iconBg} flex items-center justify-center opacity-80 mb-2`}>
                  <Icon className="w-6 h-6 text-white" />
                </div>
                <p className="text-sm font-bold text-white">No Entries Yet</p>
                <p className="text-xs text-zinc-400">
                  {selectedApp === 'albums'
                    ? 'Release an album, EP, or mixtape to claim #1.'
                    : selectedApp === 'songs'
                    ? 'Release songs to compete here.'
                    : selectedApp === 'musicVideo'
                    ? 'Upload a music video on YouTube to claim #1.'
                    : selectedApp === 'longestHot100'
                    ? 'Chart a song on the Billboard Hot 100 to appear here.'
                    : 'Keep playing your career to climb the chart.'}
                </p>
              </div>
            ) : (
              <>
                {/* #1 Champion Hero Card */}
                <div
                  className={`rounded-3xl p-4 bg-gradient-to-br ${cfg.accentGradient} bg-zinc-900/75 backdrop-blur-2xl border border-white/15 shadow-2xl relative overflow-hidden`}
                >
                  <div className="flex items-center justify-between mb-3">
                    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[10px] font-black uppercase tracking-wider ${cfg.badgeClass}`}>
                      <Crown className="w-3 h-3" />
                      <span>#1 Leader</span>
                    </span>
                    {leader.isMe && isChallengeMode && (
                      <span className="px-2 py-0.5 rounded-full bg-indigo-500 text-[9px] font-black uppercase tracking-wider text-white">
                        You
                      </span>
                    )}
                  </div>

                  {cfg.mediaShape === 'video' ? (
                    <div className="space-y-3">
                      <ArtworkThumb
                        url={leader.mediaUrl}
                        alt={leader.primaryText}
                        artistName={leader.artistName}
                        shape="video"
                        size="hero"
                      />
                      <div className="flex items-end justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <h2 className="text-lg font-black text-white leading-tight truncate">
                            {leader.primaryText}
                          </h2>
                          <p className="text-xs text-zinc-300 truncate mt-0.5">
                            {leader.secondaryText}
                            {leader.extraMeta ? ` · ${leader.extraMeta}` : ''}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-2xl font-black font-mono text-white leading-none tabular-nums">
                            {leader.valueDisplay}
                          </p>
                          {leader.valueUnit && (
                            <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 mt-1">
                              {leader.valueUnit}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center gap-4">
                      <ArtworkThumb
                        url={leader.mediaUrl}
                        alt={leader.primaryText}
                        artistName={leader.artistName}
                        shape={cfg.mediaShape}
                        size="hero"
                      />
                      <div className="min-w-0 flex-1">
                        <h2 className="text-lg font-black text-white leading-tight truncate">
                          {leader.primaryText}
                        </h2>
                        <p className="text-xs text-zinc-300 truncate mt-0.5">
                          {leader.secondaryText}
                        </p>
                        {leader.extraMeta && (
                          <p className="text-[10px] font-bold text-white/60 uppercase tracking-wider mt-1">
                            {leader.extraMeta}
                          </p>
                        )}
                        <div className="mt-2.5 flex items-baseline gap-1.5">
                          <span className="text-2xl font-black font-mono text-white leading-none tabular-nums">
                            {leader.valueDisplay}
                          </span>
                          {leader.valueUnit && (
                            <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                              {leader.valueUnit}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Ranked List (#2+) */}
                {rest.length > 0 && (
                  <div className="rounded-3xl bg-white/[0.04] backdrop-blur-xl border border-white/[0.09] overflow-hidden divide-y divide-white/[0.07]">
                    {rest.map((row, idx) => {
                      const rank = idx + 2;
                      const rankColor =
                        rank === 2
                          ? 'text-zinc-200'
                          : rank === 3
                          ? 'text-amber-500'
                          : 'text-zinc-500';
                      return (
                        <div
                          key={row.key}
                          className={`px-3.5 py-3 flex items-center gap-3 ${
                            row.isMe && isChallengeMode ? 'bg-indigo-500/[0.12]' : ''
                          }`}
                        >
                          <span className={`w-6 text-center text-sm font-black tabular-nums shrink-0 ${rankColor}`}>
                            {rank}
                          </span>

                          <ArtworkThumb
                            url={row.mediaUrl}
                            alt={row.primaryText}
                            artistName={row.artistName}
                            shape={cfg.mediaShape}
                            size="row"
                          />

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <p className="text-[13px] font-bold text-white truncate leading-snug">
                                {row.primaryText}
                              </p>
                              {row.isMe && isChallengeMode && (
                                <span className="px-1.5 py-0.5 rounded bg-indigo-500 text-[8px] font-black uppercase tracking-wider text-white shrink-0">
                                  You
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-zinc-400 truncate leading-snug mt-0.5">
                              {row.secondaryText}
                              {row.extraMeta ? ` · ${row.extraMeta}` : ''}
                            </p>
                          </div>

                          <div className="text-right shrink-0 pl-1">
                            <p className="text-sm font-black font-mono text-white tabular-nums leading-none">
                              {row.valueDisplay}
                            </p>
                            {row.valueUnit && (
                              <p className="text-[9px] font-semibold uppercase tracking-wide text-zinc-500 mt-1">
                                {row.valueUnit}
                              </p>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // STATS APPS HUB (each stat has its own dedicated app tile with real art)
  // =========================================================================
  return (
    <div className="h-full w-full bg-[#050508] text-white flex flex-col overflow-hidden">
      <div className="flex-1 w-full max-w-[430px] mx-auto bg-[#07070c] flex flex-col relative overflow-hidden border-x border-white/[0.08]">
        {/* Ambient glow */}
        <div
          className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[420px] h-[300px] rounded-full blur-[95px] opacity-50"
          style={{ background: 'radial-gradient(circle, rgba(99,102,241,0.45) 0%, rgba(168,85,247,0.18) 45%, rgba(0,0,0,0) 75%)' }}
        />

        {/* Header */}
        <header className="relative z-20 shrink-0 px-3 pt-3 pb-3 bg-black/50 backdrop-blur-2xl border-b border-white/[0.1] space-y-3">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={onBack}
              className="min-h-[40px] px-2.5 -ml-1 rounded-full bg-white/[0.06] hover:bg-white/[0.12] flex items-center gap-1 text-white text-xs font-semibold transition cursor-pointer shrink-0"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Back</span>
            </button>

            <div className="flex items-center gap-1.5 min-w-0">
              <Trophy className="w-4 h-4 text-amber-400 shrink-0" />
              <h1 className="text-base font-black tracking-tight text-white truncate">Stats</h1>
            </div>

            {isChallengeMode ? (
              <button
                type="button"
                onClick={handleManualRefresh}
                disabled={isRefreshing || !authUserUid}
                className="min-h-[38px] w-[38px] rounded-full bg-white/[0.07] hover:bg-white/[0.14] border border-white/10 flex items-center justify-center text-zinc-200 transition cursor-pointer disabled:opacity-50 shrink-0"
                title="Refresh Stats"
                aria-label="Refresh Stats"
              >
                <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin text-indigo-400' : ''}`} />
              </button>
            ) : (
              <div className="w-[38px] shrink-0" />
            )}
          </div>

          {isChallengeMode ? (
            <div className="rounded-2xl bg-gradient-to-r from-indigo-950/90 via-zinc-900/90 to-purple-950/75 border border-indigo-400/35 px-3.5 py-2.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[10px] font-black uppercase tracking-wider text-indigo-300 truncate">
                  {serverName}
                </p>
                <p className="text-xs text-zinc-200 flex items-center gap-1.5 mt-0.5 tabular-nums">
                  <Users className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                  <span>{mergedPlayers.length} {mergedPlayers.length === 1 ? 'player' : 'players'} live</span>
                </p>
              </div>
              <button
                type="button"
                onClick={handleCopyCode}
                className="min-h-[38px] px-3 rounded-xl bg-black/55 hover:bg-black/75 border border-white/15 flex items-center gap-1.5 text-xs font-mono font-black tracking-widest text-white transition cursor-pointer shrink-0"
                title="Copy server code"
              >
                <span>#{serverCode}</span>
                {copiedCode ? (
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <Copy className="w-3.5 h-3.5 text-zinc-400" />
                )}
              </button>
            </div>
          ) : (
            <div className="rounded-2xl bg-white/[0.05] border border-white/10 px-3.5 py-2.5">
              <p className="text-xs font-bold text-white">Solo Career Stats</p>
              <p className="text-[11px] text-zinc-400 mt-0.5">
                Start a new career in Challenge Mode to compete live with friends.
              </p>
            </div>
          )}
        </header>

        {/* Scrollable Grid of Dedicated Stat Apps */}
        <div className="relative z-10 flex-1 overflow-y-auto px-3.5 pt-4 pb-8 space-y-3">
          {isChallengeMode && authReady && !authUserUid ? (
            <div className="rounded-3xl bg-zinc-900/80 border border-white/10 p-6 text-center space-y-4 mt-4">
              <h2 className="text-base font-bold text-white">
                {errorMsg ? 'Connection Needed' : 'Connecting to Server...'}
              </h2>
              <p className="text-xs text-zinc-400 leading-relaxed">
                {errorMsg || `Connecting to Challenge server #${serverCode} without login...`}
              </p>
              {errorMsg && (
                <button
                  type="button"
                  onClick={handleSignIn}
                  className="w-full min-h-[48px] rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-sm transition cursor-pointer"
                >
                  Retry Connection
                </button>
              )}
            </div>
          ) : (
            <>
              {errorMsg && (
                <div className="px-3.5 py-3 rounded-2xl bg-red-950/70 border border-red-500/40 text-red-100 text-xs">
                  {errorMsg}
                </div>
              )}

              <div className="flex items-center justify-between px-1">
                <p className="text-[11px] font-black uppercase tracking-widest text-zinc-400">
                  Leaderboards
                </p>
                <span className="text-[11px] text-zinc-500 font-semibold">
                  {CATEGORIES.length} Apps
                </span>
              </div>

              {isLoading ? (
                <div className="rounded-3xl bg-white/[0.04] border border-white/10 py-16 flex flex-col items-center gap-3">
                  <div className="w-7 h-7 border-2 border-indigo-400 border-t-transparent rounded-full animate-spin" />
                  <p className="text-xs text-zinc-400 font-semibold">Syncing live server stats...</p>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2.5">
                  {CATEGORIES.map((cfg) => {
                    const Icon = cfg.icon;
                    const leader = allBoards[cfg.id]?.[0] || null;
                    const isWide = cfg.id === 'musicVideo';

                    return (
                      <button
                        key={cfg.id}
                        type="button"
                        onClick={() => setSelectedApp(cfg.id)}
                        className={`${
                          isWide ? 'col-span-2' : 'col-span-1'
                        } text-left rounded-3xl p-3.5 bg-gradient-to-br ${cfg.accentGradient} bg-zinc-900/75 hover:bg-zinc-800/80 border border-white/[0.11] hover:border-white/25 backdrop-blur-xl transition-all active:scale-[0.98] cursor-pointer flex flex-col justify-between gap-3 shadow-xl`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className={`w-8 h-8 rounded-xl bg-gradient-to-tr ${cfg.iconBg} flex items-center justify-center shadow-md shrink-0`}>
                            <Icon className="w-4 h-4 text-white" />
                          </span>
                          <ChevronRight className="w-4 h-4 text-white/35 shrink-0" />
                        </div>

                        {leader && isWide ? (
                          <div className="flex items-center gap-3">
                            <ArtworkThumb
                              url={leader.mediaUrl}
                              alt={leader.primaryText}
                              artistName={leader.artistName}
                              shape="video"
                              size="wideTile"
                            />
                            <div className="min-w-0 flex-1">
                              <p className="text-[11px] font-bold text-zinc-300 truncate">
                                {cfg.shortTitle}
                              </p>
                              <p className="text-sm font-black text-white truncate mt-0.5 leading-tight">
                                {leader.primaryText}
                              </p>
                              <p className="text-[11px] font-mono font-bold text-red-300 mt-0.5 tabular-nums">
                                {leader.valueDisplay} {leader.valueUnit || ''}
                              </p>
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-2.5">
                            {leader ? (
                              <div className="flex items-center gap-2.5">
                                <ArtworkThumb
                                  url={leader.mediaUrl}
                                  alt={leader.primaryText}
                                  artistName={leader.artistName}
                                  shape={cfg.mediaShape}
                                  size="tile"
                                />
                                <div className="min-w-0 flex-1">
                                  <p className="text-[13px] font-black font-mono text-white leading-tight tabular-nums truncate">
                                    {leader.valueDisplay}
                                  </p>
                                  <p className="text-[10px] text-zinc-300 truncate mt-0.5">
                                    {leader.primaryText}
                                  </p>
                                </div>
                              </div>
                            ) : (
                              <div className="h-12 flex items-center text-[11px] text-zinc-500 font-semibold">
                                No leader yet
                              </div>
                            )}

                            <div>
                              <h3 className="text-[13px] font-extrabold text-white leading-tight truncate">
                                {cfg.shortTitle}
                              </h3>
                              <p className="text-[10px] text-zinc-400 truncate mt-0.5">
                                {cfg.subtitle}
                              </p>
                            </div>
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

function parseErrorMessage(err: any): string {
  const raw = err?.message || String(err || '');
  if (raw.startsWith('{')) {
    try {
      const parsed = JSON.parse(raw);
      if (parsed?.error) return String(parsed.error);
    } catch {}
  }
  return raw || 'Unable to load server stats right now.';
}

export default ChallengeStatsApp;
