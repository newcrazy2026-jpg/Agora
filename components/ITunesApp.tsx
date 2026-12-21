import React, { useMemo, useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArtistProfile,
  ReleaseType,
  Song,
  deduplicateTweets,
} from '../types';
import {
  Music,
  Search,
  Star,
  Play,
  Pause,
  Square,
  ChevronLeft,
  ChevronRight,
  Receipt,
  Check,
  Download,
  Tag,
  ShieldAlert,
  X,
  SlidersHorizontal,
  Bell,
  Sparkles,
  List,
  DollarSign,
} from 'lucide-react';
import {
  REAL_ARTISTS,
  MONTHS,
  getAlbumCoverArt,
  getSongCoverArt,
} from '../constants';
import { isSameArtistName } from '../src/utils/aiChartEngine';
import {
  ITUNES_ALBUM_PRICE_TIERS,
  ITUNES_SINGLE_PRICE_TIERS,
  ItunesChartEntry,
  ItunesRegion,
  buildItunesTopCharts,
  generateItunesPriceChartDataTweet,
  getEffectiveAlbumItunesPrice,
  getEffectiveSongItunesPrice,
  isProjectReleaseType,
  normalizeItunesGenre,
} from '../src/utils/itunesCharts';

interface ITunesAppProps {
  artist: ArtistProfile;
  onUpdateArtist: (updated: ArtistProfile) => void;
  onBack: () => void;
}

interface iTunesReview {
  id: string;
  songTitle: string;
  author: string;
  stars: number;
  headline: string;
  content: string;
  date: string;
}

interface PreviewTrack {
  id: string;
  title: string;
  artistName: string;
  coverArt: string;
  price: number;
  entry?: ItunesChartEntry;
}

interface DetailItem {
  kind: 'album' | 'song';
  id: string;
  title: string;
  artistName: string;
  genre: string;
  coverArt: string;
  releaseDateStr: string;
  trackCount: number;
  price: number;
  originalPrice: number;
  isDiscounted: boolean;
  isExplicit: boolean;
  isPreOrder: boolean;
  isPlayer: boolean;
  rating: number;
  ratingCount: number;
  editorialBlurb?: string;
  tracks: Array<{
    id: string;
    number: number;
    title: string;
    duration: string;
    popularity: number; // 1..12 bars
    price: number;
    originalPrice: number;
    isDiscounted: boolean;
    isExplicit: boolean;
    isSingleHighlight?: boolean;
    playerSong?: Song;
    coverArt: string;
  }>;
  playerAlbum?: {
    title: string;
    cover: string | null;
    sales: number;
    type: ReleaseType;
    year: number;
    trackCount: number;
    songs: Song[];
  };
  playerSong?: Song;
}

interface SeeAllConfig {
  title: string;
  kind: 'songs' | 'albums' | 'videos';
  showMoreButton?: boolean;
  items: ItunesChartEntry[];
  ranked?: boolean;
}

type BottomTab = 'Music' | 'Search' | 'Tones' | 'Purchased' | 'Downloads';
type MusicSegment = 'Featured' | 'Charts';

const GENRE_FILTERS = [
  'All',
  'Pop',
  'Hip-Hop/Rap',
  'R&B/Soul',
  'Country',
  'Alternative',
  'Rock',
];

function deterministicHash(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h >>> 0);
}

function formatDurationFromSeed(seed: string): string {
  const h = deterministicHash(seed);
  const mins = 2 + (h % 3); // 02..04
  const secs = 10 + (h % 49); // 10..58
  return `0${mins}:${secs.toString().padStart(2, '0')}`;
}

function formatReleaseDateLabel(
  date?: { day: number; month: number; year: number } | null,
  fallbackYear = 2026
): string {
  if (!date) return `Released ${MONTHS[0]?.slice(0, 3) || 'Jan'} 15, ${fallbackYear}`;
  const m = MONTHS[date.month] ? MONTHS[date.month].slice(0, 3) : 'Jan';
  return `Released ${m} ${date.day || 1}, ${date.year || fallbackYear}`;
}

const ExplicitBadge: React.FC<{ className?: string }> = ({ className = '' }) => (
  <span
    className={`inline-flex items-center justify-center w-[13px] h-[13px] rounded-[2px] bg-[#8E8E93] text-[#000000] text-[8.5px] font-black leading-none shrink-0 ${className}`}
  >
    E
  </span>
);

const StarRatingRow: React.FC<{
  rating: number;
  count: number;
  size?: number;
}> = ({ rating, count, size = 11 }) => {
  const fullStars = Math.round(rating);
  return (
    <div className="flex items-center gap-1 mt-1">
      <div className="flex items-center gap-[1.5px]">
        {[1, 2, 3, 4, 5].map((i) => (
          <Star
            key={i}
            size={size}
            className={
              i <= fullStars
                ? 'text-[#FF9F0A] fill-[#FF9F0A]'
                : 'text-[#FF9F0A]/75'
            }
          />
        ))}
      </div>
      <span className="text-[12px] text-[#EBEBF5]/85 tabular-nums leading-none">
        ({count})
      </span>
    </div>
  );
};

const PopularityBars: React.FC<{ level: number }> = ({ level }) => {
  const total = 11;
  const activeCount = Math.max(2, Math.min(total, level));
  return (
    <div className="flex items-center gap-[1.5px] h-3.5" aria-label={`Popularity ${level} of ${total}`}>
      {Array.from({ length: total }).map((_, idx) => (
        <span
          key={idx}
          className={`w-[1.5px] h-3 rounded-[0.5px] ${
            idx < activeCount ? 'bg-[#8E8E93]' : 'bg-[#2C2C2E]'
          }`}
        />
      ))}
    </div>
  );
};

// Custom iOS iTunes Purchased tab icon ("P" loop with downward arrow)
const PurchasedTabIcon: React.FC<{ active?: boolean }> = ({ active }) => (
  <svg
    width="22"
    height="22"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={active ? 2.1 : 1.8}
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M10 15V7.5a4.5 4.5 0 0 1 9 0 4.5 4.5 0 0 1-4.5 4.5H10" />
    <path d="M10 15v5" />
    <path d="M6.5 16.5 10 20l3.5-3.5" />
  </svg>
);

// Custom iOS iTunes Downloads tab icon (rounded box with downward arrow)
const DownloadsTabIcon: React.FC<{ active?: boolean }> = ({ active }) => (
  <svg
    width="22"
    height="22"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={active ? 2.1 : 1.8}
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <rect x="4" y="4" width="16" height="16" rx="4" fill={active ? 'currentColor' : 'currentColor'} fillOpacity={active ? 0.25 : 0.16} stroke="none" />
    <path d="M12 7v8" />
    <path d="M8.5 12 12 15.5 15.5 12" />
    <path d="M8 18h8" />
  </svg>
);

const ArtworkTile: React.FC<{
  src?: string | null;
  alt: string;
  className?: string;
}> = ({ src, alt, className = 'w-12 h-12 rounded-[2px]' }) => {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return (
      <div
        className={`${className} bg-gradient-to-br from-[#FF2D55] via-[#AF52DE] to-[#0A84FF] flex items-center justify-center text-white shrink-0`}
        aria-label={alt}
      >
        <Music className="w-1/2 h-1/2 opacity-90" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${className} object-cover bg-[#1C1C1E] shrink-0`}
    />
  );
};

export const ITunesApp: React.FC<ITunesAppProps> = ({
  artist,
  onUpdateArtist,
  onBack,
}) => {
  // Bottom Tab Bar navigation (exact real iOS iTunes Store tabs)
  const [activeTab, setActiveTab] = useState<BottomTab>('Music');
  const [musicSegment, setMusicSegment] = useState<MusicSegment>('Featured');

  // Drill-down subviews inside current tab
  const [detailView, setDetailView] = useState<DetailItem | null>(null);
  const [detailSegment, setDetailSegment] = useState<'Songs' | 'Reviews' | 'Related'>('Songs');
  const [isEditorialExpanded, setIsEditorialExpanded] = useState(false);
  const [seeAllView, setSeeAllView] = useState<SeeAllConfig | null>(null);
  const [artistSubView, setArtistSubView] = useState<'none' | 'store' | 'pricing'>('none');

  // Store Modals & Sheets
  const [showGenresSheet, setShowGenresSheet] = useState(false);
  const [showStoreMenuSheet, setShowStoreMenuSheet] = useState(false);

  // Charts & Filter controls
  const [chartRegion, setChartRegion] = useState<ItunesRegion>('USA');
  const [chartGenre, setChartGenre] = useState<string>('All');

  // Artist Storefront & Pricing controls
  const [selectedStoreArtistName, setSelectedStoreArtistName] = useState<string>(artist.name);
  const [artistPricingScope, setArtistPricingScope] = useState<'songs' | 'albums'>('songs');
  const [expandedPricingId, setExpandedPricingId] = useState<string | null>(null);
  const [localPurchasedIds, setLocalPurchasedIds] = useState<Set<string>>(
    () => new Set(artist.itunesPurchasedIds || [])
  );
  const [preOrderedIds, setPreOrderedIds] = useState<Set<string>>(() => new Set());
  const [followedStoreArtists, setFollowedStoreArtists] = useState<Set<string>>(
    () => new Set([artist.name])
  );

  const purchasedIds = useMemo(() => {
    const combined = new Set(localPurchasedIds);
    (artist.itunesPurchasedIds || []).forEach((id) => combined.add(id));
    return combined;
  }, [localPurchasedIds, artist.itunesPurchasedIds]);

  // Search view state
  const [searchQuery, setSearchQuery] = useState('');

  // Audio Preview Player states
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTrack, setCurrentTrack] = useState<PreviewTrack | null>(null);
  const [playbackProgress, setPlaybackProgress] = useState(0);

  // Purchase / Campaign Modal states
  const [purchaseItem, setPurchaseItem] = useState<{
    song?: Song;
    album?: { title: string; cover: string | null; sales: number; type?: ReleaseType };
    unitPrice: number;
  } | null>(null);
  const [purchaseCopies, setPurchaseCopies] = useState<1 | 5 | 25 | 100>(1);
  const [isProcessingPurchase, setIsProcessingPurchase] = useState(false);
  const [completedInvoice, setCompletedInvoice] = useState<{
    id: string;
    date: string;
    amount: number;
    copies: number;
    chartEligibleCopies: number;
    filteredBulkCopies: number;
    serviceCharge: number;
    total: number;
    artistRoyalty: number;
  } | null>(null);
  const [recentDownloads, setRecentDownloads] = useState<
    Array<{ id: string; title: string; artistName: string; coverArt: string; price: number; status: 'Downloaded' | 'Downloading' }>
  >([]);

  // Reviews composer
  const [newReviewStars, setNewReviewStars] = useState(5);
  const [newReviewHeadline, setNewReviewHeadline] = useState('Instant Classic!');
  const [newReviewContent, setNewReviewContent] = useState('');
  const [selectedReviewSong, setSelectedReviewSong] = useState<string>('All Released Songs');

  // Toast message
  const [appNotification, setAppNotification] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setAppNotification(msg);
    setTimeout(() => {
      setAppNotification((prev) => (prev === msg ? null : prev));
    }, 3200);
  };

  const formatNumber = (num: number) => {
    if (!num) return '0';
    if (num >= 1000000) return (num / 1000000).toFixed(1).replace(/\.0$/, '') + 'M';
    if (num >= 1000) return (num / 1000).toFixed(1).replace(/\.0$/, '') + 'K';
    return num.toLocaleString();
  };

  const releasedSongs = useMemo(
    () => (artist.songs || []).filter((s) => s.status === 'Released'),
    [artist.songs]
  );

  const scheduledSongs = useMemo(
    () => (artist.songs || []).filter((s) => s.status === 'Scheduled'),
    [artist.songs]
  );

  const playerAlbums = useMemo(() => {
    const groups: Record<
      string,
      {
        title: string;
        cover: string | null;
        type: ReleaseType;
        sales: number;
        year: number;
        releaseDate?: { day: number; month: number; year: number };
        genre: string;
        tracks: Song[];
      }
    > = {};

    releasedSongs.forEach((s) => {
      if (isProjectReleaseType(s.releaseType)) {
        const projectTitle = (s.projectTitle || '').trim() || s.title;
        if (!groups[projectTitle]) {
          groups[projectTitle] = {
            title: projectTitle,
            cover: s.coverArt || s.originalCoverArt || null,
            type: s.releaseType || ReleaseType.ALBUM,
            sales: 0,
            year: s.releaseDate?.year || artist.currentYear || 2026,
            releaseDate: s.releaseDate,
            genre: normalizeItunesGenre(s.genre),
            tracks: [],
          };
        }
        groups[projectTitle].sales += s.itunesSales || 0;
        groups[projectTitle].tracks.push(s);
      }
    });

    return Object.values(groups).sort((a, b) => b.sales - a.sales);
  }, [releasedSongs, artist.currentYear]);

  const scheduledAlbums = useMemo(() => {
    const groups: Record<
      string,
      {
        title: string;
        cover: string | null;
        type: ReleaseType;
        year: number;
        releaseDate?: { day: number; month: number; year: number };
        genre: string;
        tracks: Song[];
      }
    > = {};

    scheduledSongs.forEach((s) => {
      if (isProjectReleaseType(s.releaseType)) {
        const projectTitle = (s.projectTitle || '').trim() || s.title;
        if (!groups[projectTitle]) {
          groups[projectTitle] = {
            title: projectTitle,
            cover: s.coverArt || s.originalCoverArt || null,
            type: s.releaseType || ReleaseType.ALBUM,
            year: s.releaseDate?.year || artist.currentYear || 2026,
            releaseDate: s.releaseDate,
            genre: normalizeItunesGenre(s.genre),
            tracks: [],
          };
        }
        groups[projectTitle].tracks.push(s);
      }
    });

    return Object.values(groups);
  }, [scheduledSongs, artist.currentYear]);

  // Real Top 100 Songs & Top 100 Albums Charts (Player + Real Artists)
  const topSongsChart = useMemo(
    () => buildItunesTopCharts(artist, 'songs', chartRegion, chartGenre),
    [artist, chartRegion, chartGenre]
  );

  const topAlbumsChart = useMemo(
    () => buildItunesTopCharts(artist, 'albums', chartRegion, chartGenre),
    [artist, chartRegion, chartGenre]
  );

  // Unfiltered US Top Songs/Albums for Storefront shelves
  const storefrontSongs = useMemo(
    () => buildItunesTopCharts(artist, 'songs', 'USA', chartGenre),
    [artist, chartGenre]
  );

  const storefrontAlbums = useMemo(
    () => buildItunesTopCharts(artist, 'albums', 'USA', chartGenre),
    [artist, chartGenre]
  );

  // Music Videos chart entries (Player + Real Artists)
  const chartMusicVideos = useMemo(() => {
    const list: Array<{
      id: string;
      rank: number;
      title: string;
      artistName: string;
      coverArt: string;
      price: number;
      isPlayer: boolean;
    }> = [];

    if (artist.youtubeVideos && artist.youtubeVideos.length > 0) {
      artist.youtubeVideos.slice(0, 4).forEach((v) => {
        list.push({
          id: `mv-${v.id}`,
          rank: list.length + 1,
          title: v.title,
          artistName: artist.name,
          coverArt: v.thumbnail || artist.profilePic || '',
          price: 1.99,
          isPlayer: true,
        });
      });
    }

    storefrontSongs.slice(0, 12).forEach((s) => {
      if (list.length >= 15) return;
      list.push({
        id: `mv-chart-${s.id}`,
        rank: list.length + 1,
        title: s.isPlayer ? `${s.title} (Official Video)` : `${s.title} (Preview)`,
        artistName: s.artistName,
        coverArt: s.coverArt,
        price: 1.99,
        isPlayer: s.isPlayer,
      });
    });

    return list;
  }, [artist.youtubeVideos, artist.profilePic, artist.name, storefrontSongs]);

  // Pre-Orders entries (Player scheduled albums + curated upcoming hits)
  const preOrderEntries = useMemo(() => {
    const playerPreOrders: ItunesChartEntry[] = scheduledAlbums.map((alb, idx) => ({
      id: `preorder-player-${alb.title}-${idx}`,
      rank: idx + 1,
      movement: 0,
      isNew: true,
      title: alb.title,
      artistName: artist.name,
      albumTitle: alb.title,
      genre: alb.genre,
      coverArt: alb.cover || artist.profilePic || '',
      price: alb.type === ReleaseType.EP ? 6.99 : 9.99,
      originalPrice: alb.type === ReleaseType.EP ? 6.99 : 9.99,
      isDiscounted: false,
      isExplicit: alb.tracks.some((t) => t.isExplicit),
      isPlayer: true,
      playerAlbum: {
        title: alb.title,
        cover: alb.cover,
        sales: 0,
        type: alb.type,
        year: alb.year,
        trackCount: alb.tracks.length,
        songs: alb.tracks,
      },
      dailySales: 0,
      totalSales: 0,
    }));

    const catalogPreOrders = storefrontAlbums.slice(12, 20).map((e, i) => ({
      ...e,
      id: `preorder-cat-${e.id}-${i}`,
    }));

    return [...playerPreOrders, ...catalogPreOrders].slice(0, 12);
  }, [scheduledAlbums, artist.name, artist.profilePic, storefrontAlbums]);

  // 4-row column chunk helper (exact iTunes Storefront pattern)
  const make4RowColumns = (items: ItunesChartEntry[]) => {
    const cols: ItunesChartEntry[][] = [];
    for (let i = 0; i < items.length; i += 4) {
      cols.push(items.slice(i, i + 4));
    }
    return cols;
  };

  const todaysHitsList = useMemo(() => storefrontSongs.slice(0, 20), [storefrontSongs]);
  const viralHitsList = useMemo(() => storefrontSongs.slice(16, 36), [storefrontSongs]);
  const bestNewSongsList = useMemo(() => storefrontSongs.slice(32, 52), [storefrontSongs]);

  const todaysHitsCols = useMemo(() => make4RowColumns(todaysHitsList), [todaysHitsList]);
  const viralHitsCols = useMemo(() => make4RowColumns(viralHitsList), [viralHitsList]);
  const bestNewSongsCols = useMemo(() => make4RowColumns(bestNewSongsList), [bestNewSongsList]);
  const chartSongsCols = useMemo(() => make4RowColumns(topSongsChart.slice(0, 24)), [topSongsChart]);

  // Album shelves
  const popAlbumsShelf = useMemo(() => {
    const popOnly = storefrontAlbums.filter((a) => a.genre === 'Pop' || a.isPlayer);
    return (popOnly.length >= 4 ? popOnly : storefrontAlbums).slice(0, 12);
  }, [storefrontAlbums]);

  const recentReleasesShelf = useMemo(() => storefrontAlbums.slice(6, 18), [storefrontAlbums]);
  const trendingNowShelf = useMemo(() => storefrontAlbums.slice(14, 26), [storefrontAlbums]);
  const bestOfYearShelf = useMemo(() => storefrontAlbums.slice(0, 12), [storefrontAlbums]);

  // Top Banner Slides (Screenshots 2 & 8!)
  const bannerSlides = useMemo(() => {
    const slides: Array<{
      id: string;
      caption: string;
      title: string;
      artistName: string;
      coverArt: string;
      entry?: ItunesChartEntry;
    }> = [];

    if (playerAlbums.length > 0) {
      const p = playerAlbums[0];
      const match = storefrontAlbums.find((a) => a.isPlayer && a.title === p.title);
      slides.push({
        id: `banner-p-${p.title}`,
        caption: 'New Exclusive Version',
        title: p.title,
        artistName: artist.name,
        coverArt: p.cover || artist.headerPic || artist.profilePic || '',
        entry: match,
      });
    }

    storefrontAlbums.slice(0, 4).forEach((alb, idx) => {
      slides.push({
        id: `banner-c-${alb.id}`,
        caption: idx === 0 ? 'New Exclusive Version' : idx === 1 ? 'Pre-Order' : 'New Album',
        title: alb.title,
        artistName: alb.artistName,
        coverArt: alb.coverArt,
        entry: alb,
      });
    });

    return slides;
  }, [playerAlbums, storefrontAlbums, artist.name, artist.headerPic, artist.profilePic]);

  // Unified Search Results (Player catalog + REAL_ARTISTS)
  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return { songs: [] as ItunesChartEntry[], albums: [] as ItunesChartEntry[] };

    const matchingSongs: ItunesChartEntry[] = [];
    const matchingAlbums: ItunesChartEntry[] = [];
    const seenIds = new Set<string>();

    storefrontSongs.forEach((item) => {
      if (
        item.title.toLowerCase().includes(q) ||
        item.artistName.toLowerCase().includes(q) ||
        item.genre.toLowerCase().includes(q)
      ) {
        seenIds.add(item.id);
        matchingSongs.push(item);
      }
    });

    storefrontAlbums.forEach((item) => {
      if (
        item.title.toLowerCase().includes(q) ||
        item.artistName.toLowerCase().includes(q) ||
        item.genre.toLowerCase().includes(q)
      ) {
        seenIds.add(item.id);
        matchingAlbums.push(item);
      }
    });

    REAL_ARTISTS.forEach((ra) => {
      const canonical =
        ra.name === 'Sexxy Red' ? 'Sexyy Red' : ra.name === 'Chxrry22' ? 'Chxrry' : ra.name;
      if (isSameArtistName(canonical, artist.name)) return;
      (ra.songs || []).forEach((sTitle) => {
        const id = `real-song-${canonical}-${sTitle}`;
        if (seenIds.has(id)) return;
        if (sTitle.toLowerCase().includes(q) || canonical.toLowerCase().includes(q)) {
          seenIds.add(id);
          matchingSongs.push({
            id,
            rank: 0,
            movement: 0,
            isNew: false,
            title: sTitle,
            artistName: canonical,
            albumTitle: ra.albums?.[0] || `${sTitle} - Single`,
            genre: 'Pop',
            coverArt: getSongCoverArt(ra.name, sTitle, ra.photo),
            price: 1.29,
            originalPrice: 1.29,
            isDiscounted: false,
            isExplicit: false,
            isPlayer: false,
            dailySales: 0,
            totalSales: 0,
          });
        }
      });

      (ra.albums || []).forEach((aTitle) => {
        const id = `real-album-${canonical}-${aTitle}`;
        if (seenIds.has(id)) return;
        if (aTitle.toLowerCase().includes(q) || canonical.toLowerCase().includes(q)) {
          seenIds.add(id);
          matchingAlbums.push({
            id,
            rank: 0,
            movement: 0,
            isNew: false,
            title: aTitle,
            artistName: canonical,
            albumTitle: aTitle,
            genre: 'Pop',
            coverArt: getAlbumCoverArt(ra.name, aTitle, ra.photo),
            price: 9.99,
            originalPrice: 9.99,
            isDiscounted: false,
            isExplicit: false,
            isPlayer: false,
            dailySales: 0,
            totalSales: 0,
          });
        }
      });
    });

    return {
      songs: matchingSongs.slice(0, 30),
      albums: matchingAlbums.slice(0, 20),
    };
  }, [searchQuery, storefrontSongs, storefrontAlbums]);

  // 90-second iTunes Preview Playback Ticker
  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    if (isPlaying && currentTrack) {
      interval = setInterval(() => {
        setPlaybackProgress((prev) => {
          if (prev >= 100) {
            setIsPlaying(false);
            return 0;
          }
          return prev + 1.5;
        });
      }, 500);
    }
    return () => clearInterval(interval);
  }, [isPlaying, currentTrack]);

  const [reviewsList, setReviewsList] = useState<iTunesReview[]>([
    {
      id: 'rev-1',
      songTitle: 'Lead Single',
      author: 'applemusic_fan99',
      stars: 5,
      headline: 'Instant iTunes #1 classic',
      content:
        'Purchased the digital single immediately on release night. The vocal clarity and bridge hit so hard on lossless headphones.',
      date: 'Recent',
    },
    {
      id: 'rev-2',
      songTitle: 'Album Release',
      author: 'pop_charts_daily',
      stars: 5,
      headline: 'Worth every penny on the album chart',
      content:
        'Zero skips from start to finish. Supporting real pure sales right here on the iTunes Store.',
      date: 'Recent',
    },
    {
      id: 'rev-3',
      songTitle: 'Catalog Track',
      author: 'vinyl_and_itunes',
      stars: 4,
      headline: 'Crisp production & replay value',
      content:
        'Clean mix, standout chorus, and great value when discounted.',
      date: 'Recent',
    },
  ]);

  const handlePlayPreview = (track: PreviewTrack) => {
    if (currentTrack?.id === track.id) {
      setIsPlaying(!isPlaying);
    } else {
      setCurrentTrack(track);
      setIsPlaying(true);
      setPlaybackProgress(0);
    }
  };

  // Open Album / Single Detail View (Exact Screenshots 9 & 11)
  const openEntryDetail = (entry: ItunesChartEntry, kind: 'album' | 'song') => {
    setDetailSegment('Songs');
    setIsEditorialExpanded(false);

    if (kind === 'song') {
      const h = deterministicHash(entry.title + entry.artistName);
      setDetailView({
        kind: 'song',
        id: entry.id,
        title: entry.title.includes(' - ') ? entry.title : `${entry.title} - Single`,
        artistName: entry.artistName,
        genre: entry.genre,
        coverArt: entry.coverArt,
        releaseDateStr: entry.playerSong?.releaseDate
          ? formatReleaseDateLabel(entry.playerSong.releaseDate, artist.currentYear)
          : `Released ${MONTHS[(h % 12)]?.slice(0, 3) || 'Jul'} ${10 + (h % 18)}, ${artist.currentYear}`,
        trackCount: 1,
        price: entry.price,
        originalPrice: entry.originalPrice,
        isDiscounted: entry.isDiscounted,
        isExplicit: entry.isExplicit,
        isPreOrder: false,
        isPlayer: entry.isPlayer,
        rating: 4.7,
        ratingCount: 12 + (h % 85),
        playerSong: entry.playerSong,
        tracks: [
          {
            id: entry.id,
            number: 1,
            title: entry.title,
            duration: formatDurationFromSeed(entry.title),
            popularity: 9,
            price: entry.price,
            originalPrice: entry.originalPrice,
            isDiscounted: entry.isDiscounted,
            isExplicit: entry.isExplicit,
            isSingleHighlight: true,
            playerSong: entry.playerSong,
            coverArt: entry.coverArt,
          },
        ],
      });
      return;
    }

    // Album / Project Detail
    if (entry.isPlayer && entry.playerAlbum) {
      const alb = entry.playerAlbum;
      const tracks = alb.songs.map((s, idx) => {
        const sp = getEffectiveSongItunesPrice(s, artist);
        return {
          id: `song-${s.id}`,
          number: idx + 1,
          title: s.title,
          duration: formatDurationFromSeed(s.title),
          popularity: Math.max(3, 10 - idx),
          price: sp.price,
          originalPrice: sp.originalPrice,
          isDiscounted: sp.isDiscounted,
          isExplicit: Boolean(s.isExplicit),
          playerSong: s,
          coverArt: s.coverArt || s.originalCoverArt || entry.coverArt,
        };
      });

      setDetailView({
        kind: 'album',
        id: entry.id,
        title: alb.title,
        artistName: entry.artistName,
        genre: entry.genre,
        coverArt: entry.coverArt,
        releaseDateStr: formatReleaseDateLabel(alb.songs[0]?.releaseDate, alb.year),
        trackCount: tracks.length || alb.trackCount,
        price: entry.price,
        originalPrice: entry.originalPrice,
        isDiscounted: entry.isDiscounted,
        isExplicit: entry.isExplicit,
        isPreOrder: Boolean(alb.songs[0]?.status === 'Scheduled'),
        isPlayer: true,
        rating: 4.8,
        ratingCount: Math.max(24, Math.floor((alb.sales || 120) / 10)),
        editorialBlurb: `Following massive streaming momentum, ${artist.name} delivers "${alb.title}" with polished vocal arrangements, standout hooks, and cohesive ${entry.genre} production across every track.`,
        tracks,
        playerAlbum: alb,
      });
      return;
    }

    // Real NPC Album Detail
    const npcMatch = REAL_ARTISTS.find(
      (r) =>
        !isSameArtistName(r.name, artist.name) &&
        (r.name.toLowerCase() === entry.artistName.toLowerCase() ||
          (entry.artistName === 'Sexyy Red' && r.name === 'Sexxy Red') ||
          (entry.artistName === 'Chxrry' && r.name === 'Chxrry22'))
    );
    const seedSongs = npcMatch?.songs?.length ? npcMatch.songs : [entry.title, 'Intro', 'Interlude', 'Finale'];
    const expandedTrackTitles = [
      ...seedSongs,
      `${entry.title} (Intro)`,
      'Late Night Drive',
      'Encore',
      'Afterglow',
      'Mirror Ball',
      'End of the World',
      'More to Lose',
      'Interlude 1',
    ].slice(0, 12);

    const h = deterministicHash(entry.title + entry.artistName);
    setDetailView({
      kind: 'album',
      id: entry.id,
      title: entry.title,
      artistName: entry.artistName,
      genre: entry.genre,
      coverArt: entry.coverArt,
      releaseDateStr: `Released ${MONTHS[h % 12]?.slice(0, 3) || 'Sep'} ${1 + (h % 28)}, ${artist.currentYear}`,
      trackCount: expandedTrackTitles.length,
      price: entry.price,
      originalPrice: entry.originalPrice,
      isDiscounted: entry.isDiscounted,
      isExplicit: entry.isExplicit,
      isPreOrder: entry.id.startsWith('preorder-'),
      isPlayer: false,
      rating: 4.5,
      ratingCount: 15 + (h % 260),
      editorialBlurb: `On "${entry.title}", ${entry.artistName} pushes their signature ${entry.genre} sound into sharper territory, pairing sharp songwriting with big-stage production that resonates across global charts.`,
      tracks: expandedTrackTitles.map((t, idx) => ({
        id: `npc-trk-${entry.id}-${idx}`,
        number: idx + 1,
        title: t,
        duration: formatDurationFromSeed(t + entry.artistName),
        popularity: Math.max(2, 10 - (idx % 7)),
        price: idx === 0 && entry.isDiscounted ? 0.69 : 1.29,
        originalPrice: 1.29,
        isDiscounted: idx === 0 && entry.isDiscounted,
        isExplicit: entry.isExplicit && idx % 2 === 0,
        coverArt: entry.coverArt,
      })),
    });
  };

  const openArtistStorefront = (artistName: string) => {
    setDetailView(null);
    setSeeAllView(null);
    setSelectedStoreArtistName(artistName);
    setArtistSubView('store');
  };

  // Update Song Price / Discount + Post @chartdata Tweet
  const handleSetSongPrice = (song: Song, newPrice: number) => {
    const currentPricing = getEffectiveSongItunesPrice(song, artist);
    if (Math.abs(currentPricing.price - newPrice) < 0.005) {
      showToast(`"${song.title}" is already set to $${newPrice.toFixed(2)}.`);
      return;
    }

    const baseOriginal =
      newPrice < 1.29 ? Math.max(currentPricing.originalPrice, 1.29) : newPrice;
    const isDiscount = newPrice < baseOriginal;

    const updatedSongs = artist.songs.map((s) =>
      s.id === song.id
        ? {
            ...s,
            itunesPrice: newPrice,
            itunesOriginalPrice: baseOriginal,
            isItunesDiscounted: isDiscount,
          }
        : s
    );

    const songCover =
      song.coverArt || song.originalCoverArt || artist.profilePic || '';
    const memberMatch =
      song.memberId && artist.groupMembers
        ? artist.groupMembers.find((m) => m.id === song.memberId)
        : undefined;

    const priceTweet = generateItunesPriceChartDataTweet(artist, {
      type: 'song',
      title: song.title,
      coverArt: songCover,
      newPrice,
      originalPrice: currentPricing.price,
      isDiscount: newPrice < currentPricing.price || isDiscount,
      memberId: song.memberId,
      customArtistName: memberMatch?.name || song.artistName || artist.name,
      customArtistPic: memberMatch?.avatar || artist.profilePic,
    });

    onUpdateArtist({
      ...artist,
      songs: updatedSongs,
      tweets: deduplicateTweets([priceTweet, ...(artist.tweets || [])]),
    });

    showToast(
      isDiscount
        ? `"${song.title}" discounted to $${newPrice.toFixed(2)} — posted by @chartdata`
        : `"${song.title}" priced at $${newPrice.toFixed(2)} — posted by @chartdata`
    );
  };

  // Update Album Price / Discount + Post @chartdata Tweet
  const handleSetAlbumPrice = (
    album: { title: string; cover: string | null; type: ReleaseType; tracks: Song[] },
    newPrice: number
  ) => {
    const currentPricing = getEffectiveAlbumItunesPrice(album.title, artist, album.type);
    if (Math.abs(currentPricing.price - newPrice) < 0.005) {
      showToast(`"${album.title}" is already set to $${newPrice.toFixed(2)}.`);
      return;
    }

    const standardDefault = album.type === ReleaseType.EP ? 6.99 : 9.99;
    const baseOriginal =
      newPrice < standardDefault
        ? Math.max(currentPricing.originalPrice, standardDefault)
        : newPrice;
    const isDiscount = newPrice < baseOriginal;
    const currentTotalDay =
      (artist.currentYear || 2026) * 365 +
      (artist.currentMonth || 0) * 30 +
      (artist.currentDay || 1);

    const updatedAlbumPrices = {
      ...(artist.albumItunesPrices || {}),
      [album.title]: {
        price: newPrice,
        originalPrice: baseOriginal,
        isDiscounted: isDiscount,
        updatedDay: currentTotalDay,
      },
    };

    const albumCover = album.cover || artist.profilePic || '';
    const firstTrack = album.tracks[0];
    const memberMatch =
      firstTrack?.memberId && artist.groupMembers
        ? artist.groupMembers.find((m) => m.id === firstTrack.memberId)
        : undefined;

    const priceTweet = generateItunesPriceChartDataTweet(artist, {
      type: 'album',
      title: album.title,
      coverArt: albumCover,
      newPrice,
      originalPrice: currentPricing.price,
      isDiscount: newPrice < currentPricing.price || isDiscount,
      memberId: firstTrack?.memberId || null,
      customArtistName: memberMatch?.name || artist.name,
      customArtistPic: memberMatch?.avatar || artist.profilePic,
    });

    onUpdateArtist({
      ...artist,
      albumItunesPrices: updatedAlbumPrices,
      tweets: deduplicateTweets([priceTweet, ...(artist.tweets || [])]),
    });

    showToast(
      isDiscount
        ? `"${album.title}" discounted to $${newPrice.toFixed(2)} — posted by @chartdata`
        : `"${album.title}" priced at $${newPrice.toFixed(2)} — posted by @chartdata`
    );
  };

  // Helper to mark an NPC item/video/tone as purchased
  const handleStorefrontPurchaseDirect = (
    itemId: string,
    title: string,
    artistName: string,
    coverArt: string,
    price: number
  ) => {
    if (purchasedIds.has(itemId)) {
      showToast(`"${title}" is already in your Purchased library.`);
      return;
    }
    const nextList = Array.from(new Set([...(artist.itunesPurchasedIds || []), itemId]));
    setLocalPurchasedIds((prev) => {
      const next = new Set(prev);
      next.add(itemId);
      return next;
    });
    setRecentDownloads((prev) => [
      { id: itemId, title, artistName, coverArt, price, status: 'Downloaded' },
      ...prev.filter((d) => d.id !== itemId),
    ]);
    onUpdateArtist({
      ...artist,
      itunesPurchasedIds: nextList,
    });
    showToast(`Purchased "${title}" for $${price.toFixed(2)} ✓`);
  };

  // Start Purchase Modal for Player Track / Album or direct purchase/preview
  const handlePriceButtonAction = (entry: ItunesChartEntry) => {
    if (entry.isPlayer && entry.playerSong) {
      setPurchaseItem({ song: entry.playerSong, unitPrice: entry.price });
      setPurchaseCopies(1);
      setCompletedInvoice(null);
      return;
    }
    if (entry.isPlayer && entry.playerAlbum) {
      setPurchaseItem({
        album: {
          title: entry.playerAlbum.title,
          cover: entry.playerAlbum.cover,
          sales: entry.playerAlbum.sales,
          type: entry.playerAlbum.type,
        },
        unitPrice: entry.price,
      });
      setPurchaseCopies(1);
      setCompletedInvoice(null);
      return;
    }

    handleStorefrontPurchaseDirect(
      entry.id,
      entry.title,
      entry.artistName,
      entry.coverArt,
      entry.price
    );
  };

  const handleConfirmPurchase = () => {
    if (!purchaseItem) return;
    setIsProcessingPurchase(true);

    const price = purchaseItem.unitPrice;
    const totalRawCost = parseFloat((price * purchaseCopies).toFixed(2));
    const networkServiceCharge = parseFloat((totalRawCost * 0.05).toFixed(2));
    const grandTotal = parseFloat((totalRawCost + networkServiceCharge).toFixed(2));
    const artistEarnedRoyalty = parseFloat((totalRawCost * 0.7).toFixed(2));

    let chartEligibleCopies = 1;
    if (purchaseCopies === 1) chartEligibleCopies = 1;
    else if (purchaseCopies === 5) chartEligibleCopies = 1;
    else if (purchaseCopies === 25) chartEligibleCopies = 2;
    else if (purchaseCopies === 100) chartEligibleCopies = 4;
    const filteredBulkCopies = purchaseCopies - chartEligibleCopies;

    setTimeout(() => {
      let updatedSongs = [...artist.songs];

      const applySalesToSong = (s: Song): Song => {
        const updatedSalesGains = [...(s.dailySalesGains || [])];
        if (updatedSalesGains.length > 0) {
          updatedSalesGains[updatedSalesGains.length - 1] += chartEligibleCopies;
        }
        const updatedUsaSalesGains = [...(s.dailyUsaSalesGains || [])];
        if (updatedUsaSalesGains.length > 0) {
          updatedUsaSalesGains[updatedUsaSalesGains.length - 1] += chartEligibleCopies;
        }
        const updatedItunesSalesGains = [...(s.dailyItunesSalesGains || [])];
        if (updatedItunesSalesGains.length > 0) {
          updatedItunesSalesGains[updatedItunesSalesGains.length - 1] += purchaseCopies;
        }
        const updatedBulkFiltered = [...(s.dailyBulkFilteredSales || [])];
        if (updatedBulkFiltered.length > 0) {
          updatedBulkFiltered[updatedBulkFiltered.length - 1] += filteredBulkCopies;
        } else if (filteredBulkCopies > 0) {
          updatedBulkFiltered.push(filteredBulkCopies);
        }

        return {
          ...s,
          itunesSales: (s.itunesSales || 0) + purchaseCopies,
          sales: (s.sales || 0) + purchaseCopies,
          usaSales: (s.usaSales || 0) + chartEligibleCopies,
          bulkFilteredSalesCount: (s.bulkFilteredSalesCount || 0) + filteredBulkCopies,
          dailySalesGains: updatedSalesGains,
          dailyUsaSalesGains: updatedUsaSalesGains,
          dailyItunesSalesGains: updatedItunesSalesGains,
          dailyBulkFilteredSales: updatedBulkFiltered,
        };
      };

      if (purchaseItem.song) {
        updatedSongs = artist.songs.map((s) =>
          s.id === purchaseItem.song?.id ? applySalesToSong(s) : s
        );
      } else if (purchaseItem.album) {
        updatedSongs = artist.songs.map((s) =>
          s.projectTitle === purchaseItem.album?.title ? applySalesToSong(s) : s
        );
      }

      const fansFormulaGain = purchaseCopies * (purchaseItem.song ? 25 : 180);
      const followersFormulaGain = purchaseCopies * (purchaseItem.song ? 45 : 320);

      const newlyPurchasedId = purchaseItem.song
        ? `song-${purchaseItem.song.id}`
        : purchaseItem.album
        ? `album-${purchaseItem.album.title}`
        : null;
      const nextPurchasedList = Array.from(
        new Set([
          ...(artist.itunesPurchasedIds || []),
          ...(newlyPurchasedId ? [newlyPurchasedId] : []),
        ])
      );
      if (newlyPurchasedId) {
        setLocalPurchasedIds((prev) => {
          const next = new Set(prev);
          next.add(newlyPurchasedId);
          return next;
        });
        setRecentDownloads((prev) => [
          {
            id: newlyPurchasedId,
            title: purchaseItem.song?.title || purchaseItem.album?.title || 'Download',
            artistName: artist.name,
            coverArt:
              purchaseItem.song?.coverArt ||
              purchaseItem.album?.cover ||
              artist.profilePic ||
              '',
            price: purchaseItem.unitPrice,
            status: 'Downloaded',
          },
          ...prev.filter((d) => d.id !== newlyPurchasedId),
        ]);
      }

      onUpdateArtist({
        ...artist,
        songs: updatedSongs,
        itunesPurchasedIds: nextPurchasedList,
        stats: {
          ...artist.stats,
          followers: (artist.stats.followers || 0) + fansFormulaGain,
          twitterFollowers: (artist.stats.twitterFollowers || 0) + followersFormulaGain,
          money: Math.max(
            0,
            parseFloat(
              ((artist.stats.money || 0) - grandTotal + artistEarnedRoyalty).toFixed(2)
            )
          ),
        },
      });

      setCompletedInvoice({
        id: `ITN-${Math.floor(100000 + Math.random() * 900000)}-AP`,
        date:
          new Date().toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
          }) +
          ' ' +
          new Date().toLocaleTimeString('en-US', {
            hour: '2-digit',
            minute: '2-digit',
          }),
        amount: totalRawCost,
        copies: purchaseCopies,
        chartEligibleCopies,
        filteredBulkCopies,
        serviceCharge: networkServiceCharge,
        total: grandTotal,
        artistRoyalty: artistEarnedRoyalty,
      });

      setIsProcessingPurchase(false);
      showToast(
        filteredBulkCopies > 0
          ? `Bought ${purchaseCopies} copies ($${artistEarnedRoyalty.toFixed(2)} earned, ${chartEligibleCopies} chart-eligible).`
          : `Purchased 1 verified copy ($${artistEarnedRoyalty.toFixed(2)} royalties credited).`
      );
    }, 650);
  };

  const handlePublishReview = () => {
    if (!newReviewContent.trim()) {
      showToast('Enter your review text before posting.');
      return;
    }
    const review: iTunesReview = {
      id: `custom-rev-${Date.now()}`,
      songTitle: selectedReviewSong,
      author: `${artist.name.toLowerCase().replace(/\s+/g, '')}_verified`,
      stars: newReviewStars,
      headline: newReviewHeadline || 'Great Release',
      content: newReviewContent.trim(),
      date: 'Just now',
    };
    setReviewsList((prev) => [review, ...prev]);
    setNewReviewContent('');
    showToast('Review submitted to iTunes Store.');
  };

  // Authentic Dark-Mode Oval/Pill Blue Price Button (Screenshots 1–8, 10)
  const renderOvalPriceButton = (entry: ItunesChartEntry) => {
    const owned = purchasedIds.has(entry.id);
    return (
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          handlePriceButtonAction(entry);
        }}
        className={`h-[29px] min-w-[68px] px-3 rounded-full border-[1.25px] text-[13px] font-semibold tracking-tight flex items-center justify-center shrink-0 tabular-nums transition-colors active:scale-95 ${
          owned
            ? 'border-[#636366] text-[#8E8E93] bg-transparent'
            : 'border-[#0A84FF] text-[#0A84FF] hover:bg-[#0A84FF]/15'
        }`}
      >
        {owned ? 'Purchased' : `$${entry.price.toFixed(2)}`}
      </button>
    );
  };

  // Active discounts count
  const activeDiscountCount = useMemo(() => {
    const songDiscounts = releasedSongs.filter(
      (s) => getEffectiveSongItunesPrice(s, artist).isDiscounted
    ).length;
    const albumDiscounts = playerAlbums.filter(
      (a) => getEffectiveAlbumItunesPrice(a.title, artist, a.type).isDiscounted
    ).length;
    return songDiscounts + albumDiscounts;
  }, [releasedSongs, playerAlbums, artist]);

  const totalItunesSalesCount = useMemo(
    () => releasedSongs.reduce((acc, s) => acc + (s.itunesSales || 0), 0),
    [releasedSongs]
  );

  const estimatedTotalRoyalties = useMemo(() => {
    return releasedSongs.reduce((acc, s) => {
      const p = getEffectiveSongItunesPrice(s, artist).price;
      return acc + (s.itunesSales || 0) * p * 0.7;
    }, 0);
  }, [releasedSongs, artist]);

  // Storefront data builder for ANY artist (Player or REAL_ARTISTS)
  const storefrontArtistData = useMemo(() => {
    const isPlayerArtist =
      selectedStoreArtistName.toLowerCase() === artist.name.toLowerCase();

    if (isPlayerArtist) {
      const topStoreSongs = [...releasedSongs]
        .sort((a, b) => (b.itunesSales || 0) - (a.itunesSales || 0))
        .map((s) => {
          const pricing = getEffectiveSongItunesPrice(s, artist);
          return {
            id: `song-${s.id}`,
            rawId: s.id,
            title: s.title,
            albumTitle: s.projectTitle || `${s.title} - Single`,
            cover: s.coverArt || s.originalCoverArt || artist.profilePic || '',
            price: pricing.price,
            originalPrice: pricing.originalPrice,
            isDiscounted: pricing.isDiscounted,
            isExplicit: Boolean(s.isExplicit),
            isPreOrder: false,
            playerSong: s,
          };
        });

      const scheduledStoreSongs = scheduledSongs.map((s) => ({
        id: `preorder-song-${s.id}`,
        rawId: s.id,
        title: s.title,
        albumTitle: s.projectTitle || `${s.title} - Single`,
        cover: s.coverArt || s.originalCoverArt || artist.profilePic || '',
        price: 1.29,
        originalPrice: 1.29,
        isDiscounted: false,
        isExplicit: Boolean(s.isExplicit),
        isPreOrder: true,
        playerSong: s,
      }));

      const topStoreAlbums = [
        ...scheduledAlbums.map((alb) => ({
          id: `preorder-album-${alb.title}`,
          title: alb.title,
          cover: alb.cover || artist.profilePic || '',
          year: alb.year,
          trackCount: alb.tracks.length,
          trackIds: alb.tracks.map((t) => `song-${t.id}`),
          price: alb.type === ReleaseType.EP ? 6.99 : 9.99,
          originalPrice: alb.type === ReleaseType.EP ? 6.99 : 9.99,
          isDiscounted: false,
          isExplicit: alb.tracks.some((t) => t.isExplicit),
          isPreOrder: true,
          type: alb.type,
          sales: 0,
        })),
        ...playerAlbums.map((alb) => {
          const pricing = getEffectiveAlbumItunesPrice(alb.title, artist, alb.type);
          return {
            id: `album-${alb.title}`,
            title: alb.title,
            cover: alb.cover || artist.profilePic || '',
            year: alb.year,
            trackCount: alb.tracks.length,
            trackIds: alb.tracks.map((t) => `song-${t.id}`),
            price: pricing.price,
            originalPrice: pricing.originalPrice,
            isDiscounted: pricing.isDiscounted,
            isExplicit: alb.tracks.some((t) => t.isExplicit),
            isPreOrder: false,
            type: alb.type,
            sales: alb.sales,
          };
        }),
      ];

      const storeVideos =
        artist.youtubeVideos && artist.youtubeVideos.length > 0
          ? artist.youtubeVideos.slice(0, 6).map((v) => ({
              id: `mv-${v.id}`,
              title: v.title,
              cover: v.thumbnail || artist.profilePic || '',
              price: 1.99,
            }))
          : releasedSongs.slice(0, 4).map((s) => ({
              id: `mv-${s.id}`,
              title: `${s.title} (Music Video)`,
              cover: s.coverArt || s.originalCoverArt || artist.profilePic || '',
              price: 1.99,
            }));

      return {
        isPlayer: true,
        name: artist.name,
        photo: artist.profilePic || artist.headerPic || '',
        genre: normalizeItunesGenre(artist.mainGenre),
        songs: [...scheduledStoreSongs, ...topStoreSongs],
        albums: topStoreAlbums,
        videos: storeVideos,
        avgRating: reviewsList.length
          ? (
              reviewsList.reduce((acc, r) => acc + r.stars, 0) / reviewsList.length
            ).toFixed(1)
          : '4.9',
        ratingCount: Math.max(142, totalItunesSalesCount + reviewsList.length * 38),
        starBreakdown: [
          { stars: 5, pct: 84 },
          { stars: 4, pct: 11 },
          { stars: 3, pct: 3 },
          { stars: 2, pct: 1 },
          { stars: 1, pct: 1 },
        ],
        reviews: reviewsList.slice(0, 4),
      };
    }

    const availableNpcArtists = REAL_ARTISTS.filter((r) => !isSameArtistName(r.name, artist.name));
    const npc =
      availableNpcArtists.find(
        (r) =>
          r.name.toLowerCase() === selectedStoreArtistName.toLowerCase() ||
          (selectedStoreArtistName === 'Sexyy Red' && r.name === 'Sexxy Red') ||
          (selectedStoreArtistName === 'Chxrry' && r.name === 'Chxrry22')
      ) || availableNpcArtists[0] || REAL_ARTISTS[0];

    const npcCanonical =
      npc.name === 'Sexxy Red' ? 'Sexyy Red' : npc.name === 'Chxrry22' ? 'Chxrry' : npc.name;

    const inferredGenre = normalizeItunesGenre(artist.mainGenre);
    const npcIdx = REAL_ARTISTS.findIndex((r) => r.name === npc.name);
    const pseudoPopularity = 78 + ((npcIdx >= 0 ? npcIdx : 3) % 18);

    const npcSongs = (npc.songs || []).map((title, idx) => ({
      id: `real-song-${npcCanonical}-${title}`,
      rawId: `real-song-${idx}`,
      title,
      albumTitle: npc.albums?.[0] || `${title} - Single`,
      cover: getSongCoverArt(npc.name, title, npc.photo),
      price: idx === 0 && pseudoPopularity > 85 ? 0.69 : 1.29,
      originalPrice: 1.29,
      isDiscounted: idx === 0 && pseudoPopularity > 85,
      isExplicit: inferredGenre === 'Hip-Hop/Rap' || idx % 3 === 0,
      isPreOrder: false,
      playerSong: undefined as Song | undefined,
    }));

    const npcAlbums = (npc.albums || []).map((aTitle, idx) => ({
      id: `real-album-${npcCanonical}-${aTitle}`,
      title: aTitle,
      cover: getAlbumCoverArt(npc.name, aTitle, npc.photo),
      year: artist.currentYear - idx,
      trackCount: 12 + idx * 2,
      trackIds: npcSongs.slice(0, 2).map((s) => s.id),
      price: idx === 1 ? 7.99 : 9.99,
      originalPrice: 9.99,
      isDiscounted: idx === 1,
      isExplicit: inferredGenre === 'Hip-Hop/Rap',
      isPreOrder: false,
      type: ReleaseType.ALBUM,
      sales: 0,
    }));

    const npcVideos = (npc.songs || []).slice(0, 3).map((title) => ({
      id: `real-mv-${npcCanonical}-${title}`,
      title: `${title} (Official Video)`,
      cover: getSongCoverArt(npc.name, title, npc.photo),
      price: 1.99,
    }));

    return {
      isPlayer: false,
      name: npcCanonical,
      photo: npc.photo,
      genre: inferredGenre,
      songs: npcSongs,
      albums: npcAlbums,
      videos: npcVideos,
      avgRating: '4.8',
      ratingCount: 1240 + pseudoPopularity * 29,
      starBreakdown: [
        { stars: 5, pct: 81 },
        { stars: 4, pct: 12 },
        { stars: 3, pct: 4 },
        { stars: 2, pct: 2 },
        { stars: 1, pct: 1 },
      ],
      reviews: [
        {
          id: `npc-rev-1-${npcCanonical}`,
          songTitle: npcAlbums[0]?.title || npcSongs[0]?.title || 'Release',
          author: 'itunes_chart_watcher',
          stars: 5,
          headline: `${npcCanonical} never misses`,
          content: `Immediate digital buy. Sound quality and vocal mixing on this ${inferredGenre} era are top tier.`,
          date: 'Recent',
        },
        {
          id: `npc-rev-2-${npcCanonical}`,
          songTitle: npcSongs[0]?.title || 'Lead Single',
          author: 'lossless_collector',
          stars: 5,
          headline: 'Replay button broken',
          content: `Worth adding straight to my permanent iTunes library.`,
          date: 'Recent',
        },
      ],
    };
  }, [
    selectedStoreArtistName,
    artist,
    releasedSongs,
    scheduledSongs,
    scheduledAlbums,
    playerAlbums,
    reviewsList,
    totalItunesSalesCount,
  ]);

  const listenersAlsoBought = useMemo(() => {
    return REAL_ARTISTS.filter(
      (r) =>
        !isSameArtistName(r.name, artist.name) &&
        !isSameArtistName(r.name, detailView?.artistName || storefrontArtistData.name)
    )
      .slice(0, 6)
      .map((r) => {
        const canonical = r.name === 'Sexxy Red' ? 'Sexyy Red' : r.name === 'Chxrry22' ? 'Chxrry' : r.name;
        const albumTitle = r.albums?.[0] || `${canonical} Essentials`;
        return {
          artistName: canonical,
          albumTitle,
          cover: getAlbumCoverArt(r.name, albumTitle, r.photo),
          price: 9.99,
        };
      });
  }, [detailView?.artistName, storefrontArtistData.name]);

  // Featured sticky preview track shown right below header (Screenshots 8 & 10)
  const topPreviewBarTrack: PreviewTrack | null = useMemo(() => {
    if (currentTrack) return currentTrack;
    const spotlight =
      releasedSongs.length > 0 && storefrontSongs.find((s) => s.isPlayer)
        ? storefrontSongs.find((s) => s.isPlayer)!
        : topSongsChart[0];
    if (!spotlight) return null;
    return {
      id: spotlight.id,
      title: spotlight.title,
      artistName: spotlight.artistName,
      coverArt: spotlight.coverArt,
      price: spotlight.price,
      entry: spotlight,
    };
  }, [currentTrack, releasedSongs.length, storefrontSongs, topSongsChart]);

  // Helper to render a 4-row horizontal column track shelf (Screenshots 2, 4, 5, 7)
  const renderHorizontal4RowShelf = (
    title: string,
    cols: ItunesChartEntry[][],
    allItems: ItunesChartEntry[]
  ) => (
    <section className="pt-4 pb-2 border-t border-white/[0.12]">
      <div className="px-4 pb-2 flex items-center justify-between">
        <h2 className="text-[20px] font-bold tracking-tight text-white">{title}</h2>
        <button
          type="button"
          onClick={() =>
            setSeeAllView({
              title,
              kind: 'songs',
              showMoreButton: true,
              items: allItems,
            })
          }
          className="text-[14px] font-normal text-[#8E8E93] hover:text-white flex items-center gap-0.5"
        >
          <span>See All</span>
          <ChevronRight size={15} className="text-[#8E8E93]" />
        </button>
      </div>

      <div className="flex gap-4 overflow-x-auto px-4 snap-x snap-mandatory no-scrollbar">
        {cols.map((col, colIdx) => (
          <div
            key={`${title}-col-${colIdx}`}
            className="snap-start shrink-0 w-[332px] divide-y divide-white/[0.12]"
          >
            {col.map((entry) => {
              const isTrackPlaying = currentTrack?.id === entry.id && isPlaying;
              return (
                <div
                  key={entry.id}
                  onClick={() => openEntryDetail(entry, 'song')}
                  className="py-2 flex items-center gap-3 cursor-pointer active:bg-white/[0.04] transition-colors"
                >
                  <div
                    onClick={(e) => {
                      e.stopPropagation();
                      handlePlayPreview({
                        id: entry.id,
                        title: entry.title,
                        artistName: entry.artistName,
                        coverArt: entry.coverArt,
                        price: entry.price,
                        entry,
                      });
                    }}
                    className="relative w-[48px] h-[48px] shrink-0"
                  >
                    <ArtworkTile
                      src={entry.coverArt}
                      alt={entry.title}
                      className="w-[48px] h-[48px] rounded-[2px]"
                    />
                    {isTrackPlaying && (
                      <div className="absolute inset-0 bg-black/50 flex items-center justify-center text-white">
                        <Pause size={15} className="fill-current" />
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <p className="text-[14.5px] font-normal text-white truncate leading-tight">
                        {entry.title}
                      </p>
                      {entry.isExplicit && <ExplicitBadge />}
                    </div>
                    <p
                      onClick={(e) => {
                        e.stopPropagation();
                        openArtistStorefront(entry.artistName);
                      }}
                      className="text-[12.5px] text-[#8E8E93] hover:text-white truncate mt-0.5 cursor-pointer"
                    >
                      {entry.artistName} — {entry.albumTitle}
                    </p>
                  </div>

                  {renderOvalPriceButton(entry)}
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </section>
  );

  // Helper to render a 4-across square album shelf (Screenshots 2, 3, 4, 5, 7, 8)
  const renderHorizontalAlbumShelf = (
    title: string,
    items: ItunesChartEntry[]
  ) => (
    <section className="pt-4 pb-3 border-t border-white/[0.12]">
      <div className="px-4 pb-2.5 flex items-center justify-between">
        <h2 className="text-[20px] font-bold tracking-tight text-white">{title}</h2>
        <button
          type="button"
          onClick={() =>
            setSeeAllView({
              title,
              kind: 'albums',
              items,
            })
          }
          className="text-[14px] font-normal text-[#8E8E93] hover:text-white flex items-center gap-0.5"
        >
          <span>See All</span>
          <ChevronRight size={15} className="text-[#8E8E93]" />
        </button>
      </div>

      <div className="flex gap-2.5 overflow-x-auto px-4 pb-1 snap-x snap-mandatory no-scrollbar">
        {items.map((alb) => (
          <div
            key={`${title}-${alb.id}`}
            onClick={() => openEntryDetail(alb, 'album')}
            className="snap-start shrink-0 w-[94px] cursor-pointer active:opacity-80 transition-opacity"
          >
            <div className="w-[94px] h-[94px] rounded-[2px] overflow-hidden border border-white/10 mb-1.5">
              <ArtworkTile
                src={alb.coverArt}
                alt={alb.title}
                className="w-full h-full"
              />
            </div>
            <div className="flex items-start justify-between gap-1">
              <p className="text-[12px] font-normal text-white leading-[1.25] line-clamp-2 flex-1">
                {alb.title}
              </p>
              {alb.isExplicit && <ExplicitBadge className="mt-0.5" />}
            </div>
            <p
              onClick={(e) => {
                e.stopPropagation();
                openArtistStorefront(alb.artistName);
              }}
              className="text-[11.5px] text-[#8E8E93] truncate mt-0.5"
            >
              {alb.artistName}
            </p>
          </div>
        ))}
      </div>
    </section>
  );

  // Determine whether we are in a sub-page (Detail, See All, Artist Storefront, Pricing)
  const isSubPage = Boolean(detailView || seeAllView || artistSubView !== 'none');

  const handleSubPageBack = () => {
    if (detailView) {
      setDetailView(null);
      return;
    }
    if (seeAllView) {
      setSeeAllView(null);
      return;
    }
    if (artistSubView !== 'none') {
      setArtistSubView('none');
      return;
    }
  };

  return (
    <div className="h-full w-full bg-[#000000] flex justify-center overflow-hidden select-none">
      <div className="h-full w-full max-w-[430px] mx-auto bg-[#000000] text-white flex flex-col font-sans overflow-hidden relative border-x border-white/[0.08]">
        {/* iOS Dark Toast Notification */}
        <AnimatePresence>
          {appNotification && (
            <motion.div
              initial={{ opacity: 0, y: -24 }}
              animate={{ opacity: 1, y: 10 }}
              exit={{ opacity: 0, y: -16 }}
              className="absolute top-14 left-1/2 -translate-x-1/2 z-[120] max-w-[390px] w-[calc(100%-24px)] px-4 py-2.5 bg-[#2C2C2E]/95 backdrop-blur-xl border border-white/15 text-white rounded-xl text-[12px] font-medium shadow-2xl flex items-center gap-2"
            >
              <Check size={14} className="text-[#30D158] shrink-0" />
              <span className="truncate">{appNotification}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ==============================================================
            AUTHENTIC iOS DARK iTUNES STORE HEADER
           ============================================================== */}
        <header className="sticky top-0 z-30 bg-[#121212]/90 backdrop-blur-xl border-b border-white/[0.08] px-3.5 h-[48px] flex items-center justify-between shrink-0">
          {/* Left Zone */}
          {isSubPage ? (
            <button
              type="button"
              onClick={handleSubPageBack}
              className="min-h-[44px] -ml-1.5 px-1.5 flex items-center gap-0.5 text-[#0A84FF] active:opacity-60 text-[16px] font-normal whitespace-nowrap shrink-0"
            >
              <ChevronLeft size={22} strokeWidth={2.2} />
              <span>Music</span>
            </button>
          ) : activeTab === 'Music' ? (
            <div className="flex items-center gap-1 -ml-1.5 shrink-0">
              <button
                type="button"
                onClick={onBack}
                aria-label="Back to Home"
                className="min-h-[44px] px-1 flex items-center justify-center text-[#0A84FF] active:opacity-60"
              >
                <ChevronLeft size={21} strokeWidth={2.2} />
              </button>
              <button
                type="button"
                onClick={() => setShowGenresSheet(true)}
                className="min-h-[44px] pr-1 flex items-center text-[#0A84FF] text-[16px] font-normal active:opacity-60 whitespace-nowrap"
              >
                {chartGenre === 'All' ? 'Genres' : chartGenre}
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onBack}
              className="min-h-[44px] -ml-1.5 px-1.5 flex items-center gap-0.5 text-[#0A84FF] active:opacity-60 text-[16px] font-normal whitespace-nowrap shrink-0"
            >
              <ChevronLeft size={22} strokeWidth={2.2} />
              <span>Home</span>
            </button>
          )}

          {/* Center Zone */}
          {isSubPage ? (
            <span className="text-[16px] font-bold tracking-tight text-white truncate max-w-[200px]">
              {detailView
                ? ''
                : seeAllView
                ? seeAllView.title
                : artistSubView === 'pricing'
                ? 'Price Manager'
                : storefrontArtistData.name}
            </span>
          ) : activeTab === 'Music' ? (
            <div className="bg-[#2C2C2E] p-[2px] rounded-[8px] flex items-center w-[178px] h-[30px] shrink-0">
              <button
                type="button"
                onClick={() => setMusicSegment('Featured')}
                className={`flex-1 h-full rounded-[6.5px] text-[13px] font-semibold transition-all ${
                  musicSegment === 'Featured'
                    ? 'bg-[#636366] text-white shadow-sm'
                    : 'text-white/90'
                }`}
              >
                Featured
              </button>
              <button
                type="button"
                onClick={() => setMusicSegment('Charts')}
                className={`flex-1 h-full rounded-[6.5px] text-[13px] font-semibold transition-all ${
                  musicSegment === 'Charts'
                    ? 'bg-[#636366] text-white shadow-sm'
                    : 'text-white/90'
                }`}
              >
                Charts
              </button>
            </div>
          ) : (
            <span className="text-[16px] font-bold tracking-tight text-white">
              {activeTab}
            </span>
          )}

          {/* Right Zone */}
          <div className="flex items-center justify-end min-w-[44px] shrink-0">
            {detailView && detailView.isPlayer ? (
              <button
                type="button"
                onClick={() => {
                  setDetailView(null);
                  setArtistSubView('pricing');
                }}
                className="text-[14px] font-medium text-[#0A84FF] whitespace-nowrap"
              >
                Price
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setShowStoreMenuSheet(true)}
                aria-label="Store Options"
                className="min-h-[44px] min-w-[36px] flex items-center justify-end text-[#0A84FF] active:opacity-60"
              >
                <List size={21} strokeWidth={2} />
              </button>
            )}
          </div>
        </header>

        {/* STICKY MINI PREVIEW STRIP BELOW HEADER (Exact Screenshots 8 & 10!) */}
        {!isSubPage &&
          activeTab === 'Music' &&
          topPreviewBarTrack &&
          (musicSegment === 'Charts' || currentTrack !== null) && (
            <div className="bg-[#000000] border-b border-white/[0.12] px-4 py-2 flex items-center gap-3 shrink-0 z-20">
              <button
                type="button"
                onClick={() => handlePlayPreview(topPreviewBarTrack)}
                aria-label={isPlaying && currentTrack?.id === topPreviewBarTrack.id ? 'Stop preview' : 'Play preview'}
                className="w-[34px] h-[34px] rounded-full border-[1.5px] border-[#0A84FF] flex items-center justify-center text-[#0A84FF] shrink-0 relative active:scale-95 transition-transform"
              >
                {isPlaying && currentTrack?.id === topPreviewBarTrack.id ? (
                  <Square size={11} className="fill-current" />
                ) : (
                  <Play size={13} className="fill-current ml-0.5" />
                )}
              </button>
              <div
                onClick={() =>
                  topPreviewBarTrack.entry && openEntryDetail(topPreviewBarTrack.entry, 'song')
                }
                className="min-w-0 flex-1 cursor-pointer"
              >
                <p className="text-[15px] font-normal text-white truncate leading-tight">
                  {topPreviewBarTrack.title}
                </p>
                <p className="text-[12.5px] text-[#8E8E93] truncate leading-tight mt-0.5">
                  {topPreviewBarTrack.artistName}
                </p>
              </div>
              {topPreviewBarTrack.entry ? (
                <button
                  type="button"
                  onClick={() => handlePriceButtonAction(topPreviewBarTrack.entry!)}
                  className="h-[29px] min-w-[66px] px-3 rounded-[6px] border-[1.25px] border-[#0A84FF] text-[#0A84FF] hover:bg-[#0A84FF]/15 text-[13px] font-semibold tabular-nums shrink-0"
                >
                  ${topPreviewBarTrack.price.toFixed(2)}
                </button>
              ) : (
                <span className="h-[29px] min-w-[66px] px-3 rounded-[6px] border-[1.25px] border-[#0A84FF] text-[#0A84FF] text-[13px] font-semibold flex items-center justify-center tabular-nums shrink-0">
                  ${topPreviewBarTrack.price.toFixed(2)}
                </span>
              )}
            </div>
          )}

        {/* ==============================================================
            MAIN SCROLLABLE VIEWPORT
           ============================================================== */}
        <div className="flex-1 overflow-y-auto overscroll-contain bg-[#000000]">
          <div className="w-full pb-20">
            {/* ============================================================
                SUB-VIEW 1: ALBUM / SINGLE DETAIL VIEW (Screenshots 9 & 11)
               ============================================================ */}
            {detailView ? (
              <div className="pt-3 pb-6">
                {/* Album / Single Top Split */}
                <div className="px-4 flex items-stretch gap-3.5">
                  <div className="w-[136px] h-[136px] rounded-[3px] overflow-hidden border border-white/10 shrink-0">
                    <ArtworkTile
                      src={detailView.coverArt}
                      alt={detailView.title}
                      className="w-full h-full"
                    />
                  </div>

                  <div className="min-w-0 flex-1 flex flex-col justify-between py-0.5">
                    <div>
                      <h1 className="text-[18px] font-bold text-white leading-[1.2] line-clamp-2">
                        {detailView.title}
                      </h1>
                      <button
                        type="button"
                        onClick={() => openArtistStorefront(detailView.artistName)}
                        className="text-[15px] text-[#8E8E93] hover:text-white flex items-center gap-0.5 mt-0.5 text-left"
                      >
                        <span className="truncate">{detailView.artistName}</span>
                        <ChevronRight size={14} className="shrink-0 mt-0.5" />
                      </button>
                    </div>

                    <div className="flex items-end justify-between gap-2 mt-2">
                      <div className="text-[11px] leading-[1.35] text-[#8E8E93] min-w-0">
                        <p className="truncate">{detailView.genre}</p>
                        <p>
                          {detailView.trackCount} {detailView.trackCount === 1 ? 'Song' : 'Songs'}
                        </p>
                        <p className="truncate">{detailView.releaseDateStr}</p>
                        <StarRatingRow
                          rating={detailView.rating}
                          count={detailView.ratingCount}
                          size={10}
                        />
                      </div>

                      {purchasedIds.has(detailView.id) ? (
                        <span className="h-[30px] px-3 rounded-[5px] border border-[#636366] text-[#8E8E93] text-[12px] font-semibold flex items-center justify-center shrink-0">
                          Purchased
                        </span>
                      ) : detailView.isPreOrder ? (
                        <button
                          type="button"
                          onClick={() => {
                            setPreOrderedIds((prev) => new Set(prev).add(detailView.id));
                            showToast(`Pre-ordered "${detailView.title}" ($${detailView.price.toFixed(2)})`);
                          }}
                          className="h-[30px] px-3 rounded-[5px] border-[1.25px] border-[#0A84FF] text-[#0A84FF] text-[13px] font-bold shrink-0"
                        >
                          {preOrderedIds.has(detailView.id)
                            ? 'Pre-Ordered'
                            : `$${detailView.price.toFixed(2)}`}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            if (detailView.isPlayer && detailView.playerSong) {
                              setPurchaseItem({
                                song: detailView.playerSong,
                                unitPrice: detailView.price,
                              });
                              setPurchaseCopies(1);
                              setCompletedInvoice(null);
                            } else if (detailView.isPlayer && detailView.playerAlbum) {
                              setPurchaseItem({
                                album: {
                                  title: detailView.playerAlbum.title,
                                  cover: detailView.playerAlbum.cover,
                                  sales: detailView.playerAlbum.sales,
                                  type: detailView.playerAlbum.type,
                                },
                                unitPrice: detailView.price,
                              });
                              setPurchaseCopies(1);
                              setCompletedInvoice(null);
                            } else {
                              handleStorefrontPurchaseDirect(
                                detailView.id,
                                detailView.title,
                                detailView.artistName,
                                detailView.coverArt,
                                detailView.price
                              );
                            }
                          }}
                          className="h-[30px] min-w-[68px] px-3 rounded-[5px] border-[1.25px] border-[#0A84FF] text-[#0A84FF] hover:bg-[#0A84FF]/15 text-[14px] font-bold tabular-nums shrink-0"
                        >
                          ${detailView.price.toFixed(2)}
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Full-Width iOS Segmented Control: Songs | Reviews | Related */}
                <div className="px-4 mt-4">
                  <div className="bg-[#1C1C1E] p-[2px] rounded-[9px] grid grid-cols-3 h-[34px]">
                    {(['Songs', 'Reviews', 'Related'] as const).map((seg) => (
                      <button
                        key={seg}
                        type="button"
                        onClick={() => setDetailSegment(seg)}
                        className={`rounded-[7px] text-[13.5px] font-semibold transition-all ${
                          detailSegment === seg
                            ? 'bg-[#636366] text-white shadow-sm'
                            : 'text-white/90'
                        }`}
                      >
                        {seg}
                      </button>
                    ))}
                  </div>
                </div>

                {/* DETAIL SEGMENT: SONGS */}
                {detailSegment === 'Songs' && (
                  <div className="mt-5">
                    {detailView.kind === 'album' && detailView.editorialBlurb && (
                      <div className="px-4 mb-5">
                        <h2 className="text-[20px] font-bold text-white mb-1.5">
                          iTunes Review
                        </h2>
                        <p className="text-[13.5px] text-[#EBEBF5]/90 leading-[1.4]">
                          {isEditorialExpanded
                            ? detailView.editorialBlurb
                            : detailView.editorialBlurb.slice(0, 140)}
                          {!isEditorialExpanded && detailView.editorialBlurb.length > 140 && (
                            <>
                              ...{' '}
                              <button
                                type="button"
                                onClick={() => setIsEditorialExpanded(true)}
                                className="text-[#0A84FF] font-normal"
                              >
                                more
                              </button>
                            </>
                          )}
                        </p>
                      </div>
                    )}

                    {/* Track Table Column Header (Screenshots 9 & 11) */}
                    <div className="px-4 pb-1.5 border-b border-white/[0.15] grid grid-cols-[24px_1fr_54px_56px_70px] items-center gap-2 text-[10px] font-normal uppercase tracking-wide text-[#8E8E93]">
                      <span />
                      <span>NAME</span>
                      <span className="text-right">DURATION</span>
                      <span className="text-center">POPULARITY</span>
                      <span className="text-right pr-1">PRICE</span>
                    </div>

                    <div className="divide-y divide-white/[0.12]">
                      {detailView.tracks.map((trk) => {
                        const isTrackPlaying = currentTrack?.id === trk.id && isPlaying;
                        const trkOwned = purchasedIds.has(trk.id);
                        return (
                          <div
                            key={trk.id}
                            onClick={() =>
                              handlePlayPreview({
                                id: trk.id,
                                title: trk.title,
                                artistName: detailView.artistName,
                                coverArt: trk.coverArt,
                                price: trk.price,
                              })
                            }
                            className="px-4 py-2.5 grid grid-cols-[24px_1fr_54px_56px_70px] items-center gap-2 cursor-pointer active:bg-white/[0.04]"
                          >
                            <span className="text-[14px] text-white tabular-nums">
                              {isTrackPlaying ? (
                                <Pause size={12} className="text-[#0A84FF] fill-current" />
                              ) : (
                                trk.number
                              )}
                            </span>

                            <div className="min-w-0 flex items-center gap-1.5">
                              <span
                                className={`text-[15px] leading-[1.25] line-clamp-2 ${
                                  trk.isSingleHighlight || isTrackPlaying
                                    ? 'text-[#0A84FF]'
                                    : 'text-white'
                                }`}
                              >
                                {trk.title}
                              </span>
                              {trk.isExplicit && <ExplicitBadge />}
                            </div>

                            <span className="text-[13px] text-[#0A84FF] text-right tabular-nums">
                              {trk.duration}
                            </span>

                            <div className="flex justify-center">
                              <PopularityBars level={trk.popularity} />
                            </div>

                            <div className="flex justify-end">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (trk.playerSong) {
                                    setPurchaseItem({
                                      song: trk.playerSong,
                                      unitPrice: trk.price,
                                    });
                                    setPurchaseCopies(1);
                                    setCompletedInvoice(null);
                                  } else {
                                    handleStorefrontPurchaseDirect(
                                      trk.id,
                                      trk.title,
                                      detailView.artistName,
                                      trk.coverArt,
                                      trk.price
                                    );
                                  }
                                }}
                                className={`h-[29px] min-w-[64px] px-2.5 rounded-[5px] border-[1.25px] text-[13px] font-bold tabular-nums ${
                                  trkOwned
                                    ? 'border-[#636366] text-[#8E8E93]'
                                    : 'border-[#0A84FF] text-[#0A84FF] hover:bg-[#0A84FF]/15'
                                }`}
                              >
                                {trkOwned ? 'Owned' : `$${trk.price.toFixed(2)}`}
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* DETAIL SEGMENT: REVIEWS */}
                {detailSegment === 'Reviews' && (
                  <div className="px-4 mt-5 space-y-4">
                    <div className="bg-[#1C1C1E] rounded-xl p-4 flex items-center gap-5 border border-white/[0.08]">
                      <div className="text-center shrink-0">
                        <p className="text-[36px] font-black text-white leading-none tabular-nums">
                          {detailView.rating.toFixed(1)}
                        </p>
                        <p className="text-[11px] text-[#8E8E93] mt-1">out of 5</p>
                      </div>
                      <div className="flex-1 space-y-1">
                        {[
                          { stars: 5, pct: 82 },
                          { stars: 4, pct: 12 },
                          { stars: 3, pct: 4 },
                          { stars: 2, pct: 1 },
                          { stars: 1, pct: 1 },
                        ].map((row) => (
                          <div key={row.stars} className="flex items-center gap-2">
                            <span className="text-[10px] font-semibold text-[#8E8E93] w-4 text-right tabular-nums">
                              {row.stars}★
                            </span>
                            <div className="flex-1 h-1.5 rounded-full bg-[#2C2C2E] overflow-hidden">
                              <div
                                className="h-full bg-[#FF9F0A] rounded-full"
                                style={{ width: `${row.pct}%` }}
                              />
                            </div>
                          </div>
                        ))}
                        <p className="text-[11px] text-[#8E8E93] text-right pt-0.5">
                          {detailView.ratingCount} Ratings
                        </p>
                      </div>
                    </div>

                    <div className="divide-y divide-white/[0.12]">
                      {reviewsList.map((rev) => (
                        <div key={rev.id} className="py-3.5 space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-[14px] font-semibold text-white truncate">
                              {rev.headline}
                            </p>
                            <span className="text-[11px] text-[#8E8E93] shrink-0">
                              {rev.date}
                            </span>
                          </div>
                          <StarRatingRow rating={rev.stars} count={rev.stars} size={11} />
                          <p className="text-[13px] text-[#EBEBF5]/85 leading-relaxed">
                            {rev.content}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* DETAIL SEGMENT: RELATED */}
                {detailSegment === 'Related' && (
                  <div className="px-4 mt-5 space-y-4">
                    <h2 className="text-[18px] font-bold text-white">Listeners Also Bought</h2>
                    <div className="grid grid-cols-3 gap-3">
                      {listenersAlsoBought.map((item) => (
                        <div
                          key={`${item.artistName}-${item.albumTitle}`}
                          onClick={() => openArtistStorefront(item.artistName)}
                          className="cursor-pointer"
                        >
                          <div className="aspect-square rounded-[3px] overflow-hidden border border-white/10 mb-1.5">
                            <ArtworkTile
                              src={item.cover}
                              alt={item.albumTitle}
                              className="w-full h-full"
                            />
                          </div>
                          <p className="text-[12px] text-white truncate">{item.albumTitle}</p>
                          <p className="text-[11px] text-[#8E8E93] truncate">{item.artistName}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : seeAllView ? (
              /* ============================================================
                 SUB-VIEW 2: SEE ALL LIST VIEW (Exact Screenshots 1 & 6)
                 ============================================================ */
              <div>
                {seeAllView.showMoreButton && (
                  <div className="py-2.5 flex justify-center border-b border-white/[0.12]">
                    <button
                      type="button"
                      onClick={() => setShowGenresSheet(true)}
                      className="px-5 py-1.5 rounded-[10px] bg-[#2C2C2E] hover:bg-[#3A3A3C] text-white text-[14px] font-semibold"
                    >
                      More
                    </button>
                  </div>
                )}

                <div className="divide-y divide-white/[0.12]">
                  {seeAllView.items.map((entry, idx) => (
                    <div
                      key={`${seeAllView.title}-${entry.id}`}
                      onClick={() =>
                        openEntryDetail(
                          entry,
                          seeAllView.kind === 'albums' ? 'album' : 'song'
                        )
                      }
                      className="px-4 py-3 flex items-center gap-3.5 cursor-pointer active:bg-white/[0.04]"
                    >
                      {seeAllView.ranked && (
                        <span className="w-6 text-center text-[15px] font-bold text-[#8E8E93] tabular-nums shrink-0">
                          {entry.rank || idx + 1}
                        </span>
                      )}

                      <ArtworkTile
                        src={entry.coverArt}
                        alt={entry.title}
                        className={
                          seeAllView.kind === 'albums'
                            ? 'w-[62px] h-[62px] rounded-[2px]'
                            : seeAllView.kind === 'videos'
                            ? 'w-[80px] h-[46px] rounded-[3px]'
                            : 'w-[52px] h-[52px] rounded-[2px]'
                        }
                      />

                      <div className="min-w-0 flex-1">
                        <div className="flex items-start gap-1.5">
                          <p className="text-[15.5px] font-bold text-white leading-[1.2] line-clamp-2">
                            {entry.title}
                          </p>
                          {entry.isExplicit && <ExplicitBadge className="mt-0.5" />}
                        </div>
                        <p
                          onClick={(e) => {
                            e.stopPropagation();
                            openArtistStorefront(entry.artistName);
                          }}
                          className="text-[13.5px] text-[#8E8E93] hover:text-white truncate mt-0.5"
                        >
                          {seeAllView.kind === 'albums'
                            ? entry.artistName
                            : `${entry.artistName} — ${entry.albumTitle}`}
                        </p>
                        {seeAllView.kind === 'albums' && (
                          <StarRatingRow
                            rating={4.5}
                            count={4 + (deterministicHash(entry.title) % 270)}
                            size={11}
                          />
                        )}
                      </div>

                      {renderOvalPriceButton(entry)}
                    </div>
                  ))}
                </div>
              </div>
            ) : artistSubView === 'pricing' ? (
              /* ============================================================
                 SUB-VIEW 3: ARTIST PRICE MANAGER (DARK iOS THEME)
                 ============================================================ */
              <div className="p-4 space-y-5">
                <div className="bg-[#1C1C1E] rounded-2xl border border-white/[0.1] p-4 flex items-center gap-3.5">
                  <ArtworkTile
                    src={artist.profilePic}
                    alt={artist.name}
                    className="w-16 h-16 rounded-full border border-white/10"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-[#0A84FF]">
                      iTunes Price Manager
                    </p>
                    <h1 className="text-[20px] font-bold text-white truncate">
                      {artist.name}
                    </h1>
                    <p className="text-[13px] text-[#8E8E93] tabular-nums">
                      {releasedSongs.length} Singles · {playerAlbums.length} Albums ·{' '}
                      {activeDiscountCount} Active {activeDiscountCount === 1 ? 'Discount' : 'Discounts'}
                    </p>
                  </div>
                </div>

                <div className="bg-[#1C1C1E] rounded-xl border border-white/[0.08] px-4 py-3 text-[13px] text-[#EBEBF5]/80 leading-snug">
                  Set official iTunes store prices or launch a{' '}
                  <strong className="text-[#0A84FF]">$0.69 single</strong> or{' '}
                  <strong className="text-[#0A84FF]">$4.99 album discount</strong> to boost
                  daily pure sales and climb the charts. Price drops are posted by{' '}
                  <strong className="text-white">@chartdata</strong>.
                </div>

                <div className="bg-[#1C1C1E] p-1 rounded-xl grid grid-cols-2 gap-1">
                  <button
                    type="button"
                    onClick={() => setArtistPricingScope('songs')}
                    className={`min-h-[36px] rounded-lg text-[13.5px] font-semibold transition-all ${
                      artistPricingScope === 'songs'
                        ? 'bg-[#636366] text-white'
                        : 'text-[#8E8E93]'
                    }`}
                  >
                    Songs ({releasedSongs.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setArtistPricingScope('albums')}
                    className={`min-h-[36px] rounded-lg text-[13.5px] font-semibold transition-all ${
                      artistPricingScope === 'albums'
                        ? 'bg-[#636366] text-white'
                        : 'text-[#8E8E93]'
                    }`}
                  >
                    Albums ({playerAlbums.length})
                  </button>
                </div>

                {artistPricingScope === 'songs' && (
                  <div className="space-y-3">
                    {releasedSongs.length === 0 ? (
                      <div className="bg-[#1C1C1E] rounded-xl p-10 text-center space-y-1">
                        <p className="text-[15px] font-semibold text-white">
                          No Released Songs Yet
                        </p>
                        <p className="text-[13px] text-[#8E8E93]">
                          Release a single or album first to manage iTunes Store pricing.
                        </p>
                      </div>
                    ) : (
                      releasedSongs.map((song) => {
                        const pricing = getEffectiveSongItunesPrice(song, artist);
                        const isExpanded = expandedPricingId === `song-${song.id}`;
                        return (
                          <div
                            key={song.id}
                            className="bg-[#1C1C1E] rounded-xl border border-white/[0.08] overflow-hidden"
                          >
                            <div className="p-3.5 flex items-center gap-3">
                              <ArtworkTile
                                src={song.coverArt || song.originalCoverArt || artist.profilePic}
                                alt={song.title}
                                className="w-12 h-12 rounded-[4px]"
                              />
                              <div className="min-w-0 flex-1">
                                <p className="text-[15px] font-semibold text-white truncate">
                                  {song.title}
                                </p>
                                <p className="text-[12px] text-[#8E8E93] truncate tabular-nums">
                                  {formatNumber(song.itunesSales || 0)} iTunes Sales ·{' '}
                                  {pricing.isDiscounted ? (
                                    <span className="text-[#FF453A] font-semibold">
                                      On Sale (${pricing.price.toFixed(2)})
                                    </span>
                                  ) : (
                                    <span>${pricing.price.toFixed(2)}</span>
                                  )}
                                </p>
                              </div>

                              <div className="flex items-center gap-2 shrink-0">
                                {!pricing.isDiscounted ? (
                                  <button
                                    type="button"
                                    onClick={() => handleSetSongPrice(song, 0.69)}
                                    className="h-[32px] px-3 rounded-full border border-[#0A84FF] text-[#0A84FF] hover:bg-[#0A84FF] hover:text-white text-[12px] font-semibold whitespace-nowrap transition-colors"
                                  >
                                    Discount $0.69
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => handleSetSongPrice(song, 1.29)}
                                    className="h-[32px] px-3 rounded-full border border-[#8E8E93] text-white text-[12px] font-semibold whitespace-nowrap"
                                  >
                                    Reset $1.29
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() =>
                                    setExpandedPricingId(
                                      isExpanded ? null : `song-${song.id}`
                                    )
                                  }
                                  className="w-8 h-8 rounded-full bg-[#2C2C2E] text-white flex items-center justify-center"
                                  aria-label="Choose price tier"
                                >
                                  <SlidersHorizontal size={15} />
                                </button>
                              </div>
                            </div>

                            {isExpanded && (
                              <div className="px-3.5 pb-3.5 pt-2.5 border-t border-white/[0.08] bg-[#141416]">
                                <p className="text-[11px] font-semibold uppercase tracking-wide text-[#8E8E93] mb-2">
                                  Select Official iTunes Single Price
                                </p>
                                <div className="grid grid-cols-2 gap-2">
                                  {ITUNES_SINGLE_PRICE_TIERS.map((tier) => {
                                    const isSelected =
                                      Math.abs(pricing.price - tier.price) < 0.005;
                                    return (
                                      <button
                                        key={tier.price}
                                        type="button"
                                        onClick={() => handleSetSongPrice(song, tier.price)}
                                        className={`min-h-[44px] px-3 py-2 rounded-lg border text-left transition-all ${
                                          isSelected
                                            ? 'border-[#0A84FF] bg-[#0A84FF]/15 text-[#0A84FF]'
                                            : 'border-white/[0.1] bg-[#1C1C1E] text-white hover:bg-[#2C2C2E]'
                                        }`}
                                      >
                                        <p className="text-[14px] font-bold tabular-nums leading-tight">
                                          {tier.label}
                                        </p>
                                        <p className="text-[11px] text-[#8E8E93] leading-tight mt-0.5">
                                          {tier.tag}
                                        </p>
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                )}

                {artistPricingScope === 'albums' && (
                  <div className="space-y-3">
                    {playerAlbums.length === 0 ? (
                      <div className="bg-[#1C1C1E] rounded-xl p-10 text-center space-y-1">
                        <p className="text-[15px] font-semibold text-white">
                          No Released Albums or EPs Yet
                        </p>
                        <p className="text-[13px] text-[#8E8E93]">
                          Release an album or EP to set album pricing and launch sale weeks.
                        </p>
                      </div>
                    ) : (
                      playerAlbums.map((album) => {
                        const pricing = getEffectiveAlbumItunesPrice(
                          album.title,
                          artist,
                          album.type
                        );
                        const isExpanded = expandedPricingId === `album-${album.title}`;
                        const standardPrice =
                          album.type === ReleaseType.EP ? 6.99 : 9.99;
                        return (
                          <div
                            key={album.title}
                            className="bg-[#1C1C1E] rounded-xl border border-white/[0.08] overflow-hidden"
                          >
                            <div className="p-3.5 flex items-center gap-3">
                              <ArtworkTile
                                src={album.cover || artist.profilePic}
                                alt={album.title}
                                className="w-14 h-14 rounded-[4px]"
                              />
                              <div className="min-w-0 flex-1">
                                <p className="text-[15px] font-semibold text-white truncate">
                                  {album.title}
                                </p>
                                <p className="text-[12px] text-[#8E8E93] truncate tabular-nums">
                                  {album.tracks.length} Tracks · {formatNumber(album.sales)}{' '}
                                  Sales ·{' '}
                                  {pricing.isDiscounted ? (
                                    <span className="text-[#FF453A] font-semibold">
                                      Discounted (${pricing.price.toFixed(2)})
                                    </span>
                                  ) : (
                                    <span>${pricing.price.toFixed(2)}</span>
                                  )}
                                </p>
                              </div>

                              <div className="flex items-center gap-2 shrink-0">
                                {!pricing.isDiscounted ? (
                                  <button
                                    type="button"
                                    onClick={() => handleSetAlbumPrice(album, 4.99)}
                                    className="h-[32px] px-3 rounded-full border border-[#0A84FF] text-[#0A84FF] hover:bg-[#0A84FF] hover:text-white text-[12px] font-semibold whitespace-nowrap"
                                  >
                                    Discount $4.99
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => handleSetAlbumPrice(album, standardPrice)}
                                    className="h-[32px] px-3 rounded-full border border-[#8E8E93] text-white text-[12px] font-semibold whitespace-nowrap"
                                  >
                                    Reset ${standardPrice.toFixed(2)}
                                  </button>
                                )}

                                <button
                                  type="button"
                                  onClick={() =>
                                    setExpandedPricingId(
                                      isExpanded ? null : `album-${album.title}`
                                    )
                                  }
                                  className="w-8 h-8 rounded-full bg-[#2C2C2E] text-white flex items-center justify-center"
                                  aria-label="Choose album price tier"
                                >
                                  <SlidersHorizontal size={15} />
                                </button>
                              </div>
                            </div>

                            {isExpanded && (
                              <div className="px-3.5 pb-3.5 pt-2.5 border-t border-white/[0.08] bg-[#141416]">
                                <p className="text-[11px] font-semibold uppercase tracking-wide text-[#8E8E93] mb-2">
                                  Select Official iTunes Album Price
                                </p>
                                <div className="grid grid-cols-2 gap-2">
                                  {ITUNES_ALBUM_PRICE_TIERS.map((tier) => {
                                    const isSelected =
                                      Math.abs(pricing.price - tier.price) < 0.005;
                                    return (
                                      <button
                                        key={tier.price}
                                        type="button"
                                        onClick={() => handleSetAlbumPrice(album, tier.price)}
                                        className={`min-h-[44px] px-3 py-2 rounded-lg border text-left transition-all ${
                                          isSelected
                                            ? 'border-[#0A84FF] bg-[#0A84FF]/15 text-[#0A84FF]'
                                            : 'border-white/[0.1] bg-[#1C1C1E] text-white hover:bg-[#2C2C2E]'
                                        }`}
                                      >
                                        <p className="text-[14px] font-bold tabular-nums leading-tight">
                                          {tier.label}
                                        </p>
                                        <p className="text-[11px] text-[#8E8E93] leading-tight mt-0.5">
                                          {tier.tag}
                                        </p>
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                )}
              </div>
            ) : artistSubView === 'store' ? (
              /* ============================================================
                 SUB-VIEW 4: ARTIST STOREFRONT (DARK iOS THEME)
                 ============================================================ */
              <div className="p-4 space-y-5">
                <div className="bg-[#1C1C1E] rounded-2xl border border-white/[0.1] p-4 flex items-center gap-3.5">
                  <ArtworkTile
                    src={storefrontArtistData.photo}
                    alt={storefrontArtistData.name}
                    className="w-16 h-16 rounded-full border border-white/10"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-[#0A84FF]">
                      iTunes Store · {storefrontArtistData.genre}
                    </p>
                    <h1 className="text-[20px] font-bold text-white truncate">
                      {storefrontArtistData.name}
                    </h1>
                    <StarRatingRow
                      rating={parseFloat(storefrontArtistData.avgRating)}
                      count={storefrontArtistData.ratingCount}
                      size={11}
                    />
                  </div>
                  {storefrontArtistData.isPlayer ? (
                    <button
                      type="button"
                      onClick={() => setArtistSubView('pricing')}
                      className="h-[32px] px-3 rounded-full border border-[#0A84FF] text-[#0A84FF] text-[12px] font-semibold shrink-0"
                    >
                      Manage Prices
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setFollowedStoreArtists((prev) => {
                          const next = new Set(prev);
                          if (next.has(storefrontArtistData.name)) {
                            next.delete(storefrontArtistData.name);
                            showToast(`Release alerts off for ${storefrontArtistData.name}`);
                          } else {
                            next.add(storefrontArtistData.name);
                            showToast(`Alert set for new ${storefrontArtistData.name} releases`);
                          }
                          return next;
                        });
                      }}
                      className={`h-[32px] px-3 rounded-full text-[12px] font-semibold flex items-center gap-1 shrink-0 transition-colors ${
                        followedStoreArtists.has(storefrontArtistData.name)
                          ? 'bg-[#0A84FF] text-white'
                          : 'border border-[#0A84FF] text-[#0A84FF]'
                      }`}
                    >
                      <Bell size={12} />
                      <span>
                        {followedStoreArtists.has(storefrontArtistData.name)
                          ? 'Alert On'
                          : 'Follow'}
                      </span>
                    </button>
                  )}
                </div>

                {/* Top Songs */}
                <section className="border-t border-white/[0.12] pt-4">
                  <div className="flex items-center justify-between mb-2">
                    <h2 className="text-[19px] font-bold text-white">Top Songs</h2>
                    <span className="text-[12px] text-[#8E8E93]">Tap to preview</span>
                  </div>
                  <div className="divide-y divide-white/[0.12]">
                    {storefrontArtistData.songs.slice(0, 10).map((songItem, idx) => {
                      const isPreviewing = currentTrack?.id === songItem.id && isPlaying;
                      const isPurchased = purchasedIds.has(songItem.id);
                      return (
                        <div
                          key={songItem.id}
                          onClick={() =>
                            handlePlayPreview({
                              id: songItem.id,
                              title: songItem.title,
                              artistName: storefrontArtistData.name,
                              coverArt: songItem.cover,
                              price: songItem.price,
                            })
                          }
                          className="py-2.5 flex items-center gap-3 cursor-pointer"
                        >
                          <span className="w-5 text-center text-[13px] font-semibold text-[#8E8E93] tabular-nums shrink-0">
                            {idx + 1}
                          </span>
                          <ArtworkTile
                            src={songItem.cover}
                            alt={songItem.title}
                            className="w-11 h-11 rounded-[2px]"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <p
                                className={`text-[14.5px] truncate ${
                                  isPreviewing ? 'text-[#0A84FF]' : 'text-white'
                                }`}
                              >
                                {songItem.title}
                              </p>
                              {songItem.isExplicit && <ExplicitBadge />}
                            </div>
                            <p className="text-[12px] text-[#8E8E93] truncate">
                              {songItem.albumTitle}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              if (songItem.playerSong) {
                                setPurchaseItem({
                                  song: songItem.playerSong,
                                  unitPrice: songItem.price,
                                });
                                setPurchaseCopies(1);
                                setCompletedInvoice(null);
                              } else {
                                handleStorefrontPurchaseDirect(
                                  songItem.id,
                                  songItem.title,
                                  storefrontArtistData.name,
                                  songItem.cover,
                                  songItem.price
                                );
                              }
                            }}
                            className={`h-[29px] min-w-[66px] px-3 rounded-full border-[1.25px] text-[13px] font-semibold tabular-nums shrink-0 ${
                              isPurchased
                                ? 'border-[#636366] text-[#8E8E93]'
                                : 'border-[#0A84FF] text-[#0A84FF]'
                            }`}
                          >
                            {isPurchased ? 'Purchased' : `$${songItem.price.toFixed(2)}`}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </section>

                {/* Top Albums */}
                <section className="border-t border-white/[0.12] pt-4 space-y-3">
                  <h2 className="text-[19px] font-bold text-white">Albums</h2>
                  <div className="divide-y divide-white/[0.12]">
                    {storefrontArtistData.albums.map((alb) => {
                      const isPurchased = purchasedIds.has(alb.id);
                      const ownedSinglesCount = alb.trackIds.filter((tid) =>
                        purchasedIds.has(tid)
                      ).length;
                      const completeCredit =
                        ownedSinglesCount > 0
                          ? Math.min(alb.price - 0.99, ownedSinglesCount * 1.29)
                          : 0;
                      const effectiveAlbumPrice = Math.max(
                        0.99,
                        parseFloat((alb.price - completeCredit).toFixed(2))
                      );

                      return (
                        <div key={alb.id} className="py-3 space-y-2">
                          <div className="flex items-center gap-3.5">
                            <ArtworkTile
                              src={alb.cover}
                              alt={alb.title}
                              className="w-16 h-16 rounded-[2px]"
                            />
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5">
                                <p className="text-[15px] font-bold text-white truncate">
                                  {alb.title}
                                </p>
                                {alb.isExplicit && <ExplicitBadge />}
                              </div>
                              <p className="text-[12.5px] text-[#8E8E93]">
                                {alb.year} · {alb.trackCount}{' '}
                                {alb.trackCount === 1 ? 'Song' : 'Songs'}
                              </p>
                              <StarRatingRow rating={4.7} count={64} size={10} />
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                if (storefrontArtistData.isPlayer) {
                                  setPurchaseItem({
                                    album: {
                                      title: alb.title,
                                      cover: alb.cover,
                                      sales: alb.sales,
                                      type: alb.type,
                                    },
                                    unitPrice: effectiveAlbumPrice,
                                  });
                                  setPurchaseCopies(1);
                                  setCompletedInvoice(null);
                                } else {
                                  handleStorefrontPurchaseDirect(
                                    alb.id,
                                    alb.title,
                                    storefrontArtistData.name,
                                    alb.cover,
                                    effectiveAlbumPrice
                                  );
                                }
                              }}
                              className={`h-[30px] min-w-[70px] px-3 rounded-full border-[1.25px] text-[13px] font-semibold tabular-nums shrink-0 ${
                                isPurchased
                                  ? 'border-[#636366] text-[#8E8E93]'
                                  : 'border-[#0A84FF] text-[#0A84FF]'
                              }`}
                            >
                              {isPurchased
                                ? 'Purchased'
                                : `$${effectiveAlbumPrice.toFixed(2)}`}
                            </button>
                          </div>

                          {!isPurchased && !alb.isPreOrder && completeCredit > 0 && (
                            <div className="px-3 py-1.5 rounded-lg bg-[#0A84FF]/10 border border-[#0A84FF]/25 flex items-center justify-between text-[11.5px] text-[#0A84FF]">
                              <span className="flex items-center gap-1.5 font-medium">
                                <Sparkles size={12} /> Complete My Album ({ownedSinglesCount}{' '}
                                owned)
                              </span>
                              <span className="font-bold tabular-nums">
                                -${completeCredit.toFixed(2)}
                              </span>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>
              </div>
            ) : activeTab === 'Music' && musicSegment === 'Featured' ? (
              /* ============================================================
                 TAB 1A: MUSIC -> FEATURED (EXACT SCREENSHOTS 2, 3, 4, 5, 7, 8)
                 ============================================================ */
              <div className="pt-2.5 space-y-1">
                {/* Top Wide Banner Carousel (Screenshot 8) */}
                <div className="flex gap-2.5 overflow-x-auto px-4 pb-3 snap-x snap-mandatory no-scrollbar">
                  {bannerSlides.map((slide) => (
                    <button
                      key={slide.id}
                      type="button"
                      onClick={() => slide.entry && openEntryDetail(slide.entry, 'album')}
                      className="snap-center shrink-0 w-[308px] h-[144px] rounded-[10px] overflow-hidden relative bg-[#1C1C1E] border border-white/10"
                    >
                      <ArtworkTile
                        src={slide.coverArt}
                        alt={slide.title}
                        className="w-full h-full"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent flex items-end justify-center pb-2.5 px-3">
                        <span className="text-[14px] font-semibold text-white drop-shadow">
                          {slide.caption}
                        </span>
                      </div>
                    </button>
                  ))}
                </div>

                {/* Featured Artist Video Spotlight (Screenshot 8: Doja Cat: New Teaser) */}
                {chartMusicVideos.length >= 2 && (
                  <section className="pt-3 pb-3 border-t border-white/[0.12]">
                    <div className="px-4 pb-2.5 flex items-center justify-between">
                      <h2 className="text-[20px] font-bold tracking-tight text-white truncate">
                        {releasedSongs.length > 0
                          ? `${artist.name}: New Teaser`
                          : 'Featured Music Videos'}
                      </h2>
                    </div>
                    <div className="px-4 grid grid-cols-2 gap-3">
                      {chartMusicVideos.slice(0, 2).map((mv) => (
                        <div
                          key={mv.id}
                          onClick={() =>
                            handlePlayPreview({
                              id: mv.id,
                              title: mv.title,
                              artistName: mv.artistName,
                              coverArt: mv.coverArt,
                              price: mv.price,
                            })
                          }
                          className="aspect-[16/10] rounded-[10px] overflow-hidden relative bg-[#1C1C1E] border border-white/10 cursor-pointer"
                        >
                          <ArtworkTile
                            src={mv.coverArt}
                            alt={mv.title}
                            className="w-full h-full"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent flex items-end justify-center pb-2">
                            <span className="text-[12.5px] font-semibold text-white">
                              Exclusive Video
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>
                )}

                {/* Today's Hits (4-Row Horizontal Columns — Screenshot 5 & 7) */}
                {renderHorizontal4RowShelf("Today's Hits", todaysHitsCols, todaysHitsList)}

                {/* Pre-Orders (4-Across Square Covers — Screenshot 2) */}
                {preOrderEntries.length > 0 &&
                  renderHorizontalAlbumShelf('Pre-Orders', preOrderEntries)}

                {/* Promo Duo Banners (Screenshot 2: New Album + Bonus Track / New Album) */}
                {storefrontAlbums.length >= 2 && (
                  <div className="px-4 py-3 border-t border-white/[0.12] grid grid-cols-2 gap-3">
                    {storefrontAlbums.slice(0, 2).map((alb, i) => (
                      <div
                        key={`duo-${alb.id}`}
                        onClick={() => openEntryDetail(alb, 'album')}
                        className="aspect-[16/9] rounded-[10px] overflow-hidden relative bg-[#1C1C1E] border border-white/10 cursor-pointer"
                      >
                        <ArtworkTile
                          src={alb.coverArt}
                          alt={alb.title}
                          className="w-full h-full"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent flex items-end justify-center pb-2 px-2">
                          <span className="text-[12.5px] font-semibold text-white text-center truncate">
                            {i === 0 ? 'New Album + Bonus Track' : 'New Album'}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Top Pop Albums (4-Across Square Covers — Screenshot 2) */}
                {renderHorizontalAlbumShelf('Top Pop Albums', popAlbumsShelf)}

                {/* Viral Hits (4-Row Horizontal Columns — Screenshot 4) */}
                {renderHorizontal4RowShelf('Viral Hits', viralHitsCols, viralHitsList)}

                {/* Recent Releases (4-Across Square Covers — Screenshot 3) */}
                {renderHorizontalAlbumShelf('Recent Releases', recentReleasesShelf)}

                {/* Best New Songs (4-Row Horizontal Columns — Screenshot 4) */}
                {renderHorizontal4RowShelf('Best New Songs', bestNewSongsCols, bestNewSongsList)}

                {/* Trending Now (4-Across Square Covers — Screenshot 3) */}
                {renderHorizontalAlbumShelf('Trending Now', trendingNowShelf)}

                {/* Best Albums of 2026 (4-Across Square Covers — Screenshot 4) */}
                {renderHorizontalAlbumShelf(
                  `Best Albums of ${artist.currentYear || 2026}`,
                  bestOfYearShelf
                )}
              </div>
            ) : activeTab === 'Music' && musicSegment === 'Charts' ? (
              /* ============================================================
                 TAB 1B: MUSIC -> CHARTS (EXACT SCREENSHOT 10!)
                 ============================================================ */
              <div className="pb-4">
                {/* Quiet Region Filter Bar */}
                <div className="px-4 py-2 flex items-center justify-between border-b border-white/[0.08]">
                  <span className="text-[12px] text-[#8E8E93]">
                    {chartRegion} Charts{chartGenre !== 'All' ? ` · ${chartGenre}` : ''}
                  </span>
                  <div className="flex items-center gap-1">
                    {(['USA', 'Worldwide', 'UK'] as ItunesRegion[]).map((reg) => (
                      <button
                        key={reg}
                        type="button"
                        onClick={() => setChartRegion(reg)}
                        className={`px-2 py-0.5 rounded text-[11.5px] font-semibold transition-colors ${
                          chartRegion === reg
                            ? 'bg-[#2C2C2E] text-white'
                            : 'text-[#8E8E93] hover:text-white'
                        }`}
                      >
                        {reg}
                      </button>
                    ))}
                  </div>
                </div>

                {/* SONGS (4-Row Ranked Horizontal Columns — Screenshot 10) */}
                <section className="pt-3.5 pb-2">
                  <div className="px-4 pb-2 flex items-center justify-between">
                    <h2 className="text-[20px] font-bold tracking-tight text-white">Songs</h2>
                    <button
                      type="button"
                      onClick={() =>
                        setSeeAllView({
                          title: 'Top Songs',
                          kind: 'songs',
                          ranked: true,
                          items: topSongsChart,
                        })
                      }
                      className="text-[14px] font-normal text-[#8E8E93] hover:text-white flex items-center gap-0.5"
                    >
                      <span>See All</span>
                      <ChevronRight size={15} className="text-[#8E8E93]" />
                    </button>
                  </div>

                  <div className="flex gap-4 overflow-x-auto px-4 snap-x snap-mandatory no-scrollbar">
                    {chartSongsCols.map((col, colIdx) => (
                      <div
                        key={`chart-song-col-${colIdx}`}
                        className="snap-start shrink-0 w-[332px] divide-y divide-white/[0.12]"
                      >
                        {col.map((entry) => (
                          <div
                            key={entry.id}
                            onClick={() => openEntryDetail(entry, 'song')}
                            className="py-2 flex items-center gap-3 cursor-pointer active:bg-white/[0.04]"
                          >
                            <div
                              onClick={(e) => {
                                e.stopPropagation();
                                handlePlayPreview({
                                  id: entry.id,
                                  title: entry.title,
                                  artistName: entry.artistName,
                                  coverArt: entry.coverArt,
                                  price: entry.price,
                                  entry,
                                });
                              }}
                              className="w-[48px] h-[48px] shrink-0 relative"
                            >
                              <ArtworkTile
                                src={entry.coverArt}
                                alt={entry.title}
                                className="w-[48px] h-[48px] rounded-[2px]"
                              />
                              {currentTrack?.id === entry.id && isPlaying && (
                                <div className="absolute inset-0 bg-black/50 flex items-center justify-center text-white">
                                  <Pause size={14} className="fill-current" />
                                </div>
                              )}
                            </div>

                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5">
                                <p className="text-[14.5px] text-white truncate tabular-nums">
                                  {entry.rank}. {entry.title}
                                </p>
                                {entry.isExplicit && <ExplicitBadge />}
                              </div>
                              <p
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openArtistStorefront(entry.artistName);
                                }}
                                className="text-[12.5px] text-[#8E8E93] hover:text-white truncate mt-0.5 cursor-pointer"
                              >
                                {entry.artistName} — {entry.albumTitle}
                              </p>
                            </div>

                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handlePriceButtonAction(entry);
                              }}
                              className="h-[29px] min-w-[66px] px-3 rounded-[6px] border-[1.25px] border-[#0A84FF] text-[#0A84FF] hover:bg-[#0A84FF]/15 text-[13px] font-semibold tabular-nums shrink-0"
                            >
                              {purchasedIds.has(entry.id)
                                ? 'Owned'
                                : `$${entry.price.toFixed(2)}`}
                            </button>
                          </div>
                        ))}
                      </div>
                    ))}
                  </div>
                </section>

                {/* ALBUMS (Horizontal Ranked Cards — Screenshot 10) */}
                <section className="pt-4 pb-3 border-t border-white/[0.12]">
                  <div className="px-4 pb-2.5 flex items-center justify-between">
                    <h2 className="text-[20px] font-bold tracking-tight text-white">Albums</h2>
                    <button
                      type="button"
                      onClick={() =>
                        setSeeAllView({
                          title: 'Top Albums',
                          kind: 'albums',
                          ranked: true,
                          items: topAlbumsChart,
                        })
                      }
                      className="text-[14px] font-normal text-[#8E8E93] hover:text-white flex items-center gap-0.5"
                    >
                      <span>See All</span>
                      <ChevronRight size={15} className="text-[#8E8E93]" />
                    </button>
                  </div>

                  <div className="flex gap-2.5 overflow-x-auto px-4 pb-1 snap-x snap-mandatory no-scrollbar">
                    {topAlbumsChart.slice(0, 14).map((alb) => (
                      <div
                        key={`chart-alb-${alb.id}`}
                        onClick={() => openEntryDetail(alb, 'album')}
                        className="snap-start shrink-0 w-[94px] cursor-pointer active:opacity-80"
                      >
                        <div className="w-[94px] h-[94px] rounded-[2px] overflow-hidden border border-white/10 mb-1.5">
                          <ArtworkTile
                            src={alb.coverArt}
                            alt={alb.title}
                            className="w-full h-full"
                          />
                        </div>
                        <div className="flex items-start justify-between gap-1">
                          <p className="text-[12px] text-white leading-[1.25] line-clamp-2 tabular-nums flex-1">
                            {alb.rank}. {alb.title}
                          </p>
                          {alb.isExplicit && <ExplicitBadge className="mt-0.5" />}
                        </div>
                        <p
                          onClick={(e) => {
                            e.stopPropagation();
                            openArtistStorefront(alb.artistName);
                          }}
                          className="text-[11.5px] text-[#8E8E93] truncate mt-0.5"
                        >
                          {alb.artistName}
                        </p>
                      </div>
                    ))}
                  </div>
                </section>

                {/* MUSIC VIDEOS (Horizontal Ranked 16:9 Cards — Screenshot 10) */}
                <section className="pt-4 pb-3 border-t border-white/[0.12]">
                  <div className="px-4 pb-2.5 flex items-center justify-between">
                    <h2 className="text-[20px] font-bold tracking-tight text-white">
                      Music Videos
                    </h2>
                    <button
                      type="button"
                      onClick={() =>
                        setSeeAllView({
                          title: 'Top Music Videos',
                          kind: 'videos',
                          ranked: true,
                          items: chartMusicVideos.map((v) => ({
                            id: v.id,
                            rank: v.rank,
                            movement: 0,
                            isNew: false,
                            title: v.title,
                            artistName: v.artistName,
                            albumTitle: 'Music Video',
                            genre: 'Pop',
                            coverArt: v.coverArt,
                            price: v.price,
                            originalPrice: v.price,
                            isDiscounted: false,
                            isExplicit: false,
                            isPlayer: v.isPlayer,
                            dailySales: 0,
                            totalSales: 0,
                          })),
                        })
                      }
                      className="text-[14px] font-normal text-[#8E8E93] hover:text-white flex items-center gap-0.5"
                    >
                      <span>See All</span>
                      <ChevronRight size={15} className="text-[#8E8E93]" />
                    </button>
                  </div>

                  <div className="flex gap-3 overflow-x-auto px-4 pb-1 snap-x snap-mandatory no-scrollbar">
                    {chartMusicVideos.map((mv) => (
                      <div
                        key={mv.id}
                        onClick={() =>
                          handlePlayPreview({
                            id: mv.id,
                            title: mv.title,
                            artistName: mv.artistName,
                            coverArt: mv.coverArt,
                            price: mv.price,
                          })
                        }
                        className="snap-start shrink-0 w-[148px] cursor-pointer"
                      >
                        <div className="aspect-video w-full rounded-[3px] overflow-hidden border border-white/10 mb-1.5 relative">
                          <ArtworkTile
                            src={mv.coverArt}
                            alt={mv.title}
                            className="w-full h-full"
                          />
                        </div>
                        <p className="text-[12.5px] text-white truncate tabular-nums">
                          {mv.rank}. {mv.title}
                        </p>
                        <p className="text-[11.5px] text-[#8E8E93] truncate">
                          {mv.artistName}
                        </p>
                      </div>
                    ))}
                  </div>
                </section>
              </div>
            ) : activeTab === 'Search' ? (
              /* ============================================================
                 TAB 2: SEARCH (DARK iOS THEME)
                 ============================================================ */
              <div className="p-4 space-y-5">
                <div>
                  <h1 className="text-[28px] font-bold tracking-tight text-white mb-3">
                    Search
                  </h1>
                  <div className="relative">
                    <Search className="w-4 h-4 text-[#8E8E93] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Artists, Songs, Albums & Genres"
                      className="w-full min-h-[42px] bg-[#1C1C1E] focus:bg-[#2C2C2E] border border-white/[0.08] focus:border-[#0A84FF] rounded-[10px] pl-10 pr-10 text-[15px] text-white placeholder:text-[#8E8E93] outline-none transition-all"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center text-[#8E8E93] hover:text-white"
                        aria-label="Clear search"
                      >
                        <X size={16} />
                      </button>
                    )}
                  </div>
                </div>

                {!searchQuery.trim() ? (
                  <div className="space-y-3">
                    <h2 className="text-[17px] font-bold text-white">Trending</h2>
                    <div className="divide-y divide-white/[0.12] border-y border-white/[0.12]">
                      {[
                        artist.name,
                        'Sabrina Carpenter',
                        'Kendrick Lamar',
                        'Taylor Swift',
                        'Billie Eilish',
                        'Chappell Roan',
                        'Miley Cyrus',
                      ]
                        .filter(Boolean)
                        .map((term) => (
                          <button
                            key={term}
                            type="button"
                            onClick={() => setSearchQuery(term)}
                            className="w-full min-h-[46px] flex items-center justify-between text-left text-[15px] text-[#0A84FF]"
                          >
                            <span>{term}</span>
                            <ChevronRight size={16} className="text-[#636366]" />
                          </button>
                        ))}
                    </div>
                  </div>
                ) : searchResults.songs.length === 0 && searchResults.albums.length === 0 ? (
                  <div className="py-12 text-center space-y-1">
                    <p className="text-[16px] font-semibold text-white">
                      No Results for &ldquo;{searchQuery}&rdquo;
                    </p>
                    <p className="text-[13px] text-[#8E8E93]">
                      Try another song, album, or artist name.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-6">
                    {(() => {
                      const q = searchQuery.trim().toLowerCase();
                      const matchingArtists = [
                        ...(artist.name.toLowerCase().includes(q)
                          ? [
                              {
                                name: artist.name,
                                photo: artist.profilePic || '',
                                genre: normalizeItunesGenre(artist.mainGenre),
                              },
                            ]
                          : []),
                        ...REAL_ARTISTS.filter(
                          (r) =>
                            !isSameArtistName(r.name, artist.name) &&
                            r.name.toLowerCase().includes(q)
                        )
                          .slice(0, 5)
                          .map((r) => ({
                            name:
                              r.name === 'Sexxy Red'
                                ? 'Sexyy Red'
                                : r.name === 'Chxrry22'
                                ? 'Chxrry'
                                : r.name,
                            photo: r.photo,
                            genre: normalizeItunesGenre(artist.mainGenre),
                          })),
                      ];
                      if (matchingArtists.length === 0) return null;
                      return (
                        <section>
                          <h2 className="text-[17px] font-bold text-white mb-2">
                            Artists ({matchingArtists.length})
                          </h2>
                          <div className="divide-y divide-white/[0.12] border-y border-white/[0.12]">
                            {matchingArtists.map((a) => (
                              <div
                                key={a.name}
                                onClick={() => openArtistStorefront(a.name)}
                                className="py-2.5 flex items-center gap-3 cursor-pointer"
                              >
                                <ArtworkTile
                                  src={a.photo}
                                  alt={a.name}
                                  className="w-11 h-11 rounded-full"
                                />
                                <div className="min-w-0 flex-1">
                                  <p className="text-[15px] font-semibold text-white truncate">
                                    {a.name}
                                  </p>
                                  <p className="text-[12px] text-[#8E8E93] truncate">
                                    {a.genre} · Artist Store
                                  </p>
                                </div>
                                <ChevronRight size={16} className="text-[#8E8E93]" />
                              </div>
                            ))}
                          </div>
                        </section>
                      );
                    })()}

                    {searchResults.songs.length > 0 && (
                      <section>
                        <h2 className="text-[17px] font-bold text-white mb-2">
                          Songs ({searchResults.songs.length})
                        </h2>
                        <div className="divide-y divide-white/[0.12] border-y border-white/[0.12]">
                          {searchResults.songs.map((entry) => (
                            <div
                              key={entry.id}
                              onClick={() => openEntryDetail(entry, 'song')}
                              className="py-2.5 flex items-center gap-3 cursor-pointer"
                            >
                              <ArtworkTile
                                src={entry.coverArt}
                                alt={entry.title}
                                className="w-12 h-12 rounded-[2px]"
                              />
                              <div className="min-w-0 flex-1">
                                <p className="text-[15px] text-white truncate">
                                  {entry.title}
                                </p>
                                <p className="text-[13px] text-[#8E8E93] truncate">
                                  {entry.artistName}
                                </p>
                              </div>
                              {renderOvalPriceButton(entry)}
                            </div>
                          ))}
                        </div>
                      </section>
                    )}

                    {searchResults.albums.length > 0 && (
                      <section>
                        <h2 className="text-[17px] font-bold text-white mb-2">
                          Albums ({searchResults.albums.length})
                        </h2>
                        <div className="divide-y divide-white/[0.12] border-y border-white/[0.12]">
                          {searchResults.albums.map((entry) => (
                            <div
                              key={entry.id}
                              onClick={() => openEntryDetail(entry, 'album')}
                              className="py-2.5 flex items-center gap-3 cursor-pointer"
                            >
                              <ArtworkTile
                                src={entry.coverArt}
                                alt={entry.title}
                                className="w-12 h-12 rounded-[2px]"
                              />
                              <div className="min-w-0 flex-1">
                                <p className="text-[15px] text-white truncate">
                                  {entry.title}
                                </p>
                                <p className="text-[13px] text-[#8E8E93] truncate">
                                  {entry.artistName}
                                </p>
                              </div>
                              {renderOvalPriceButton(entry)}
                            </div>
                          ))}
                        </div>
                      </section>
                    )}
                  </div>
                )}
              </div>
            ) : activeTab === 'Tones' ? (
              /* ============================================================
                 TAB 3: TONES (RINGTONES + QUICK PRICING ACCESS)
                 ============================================================ */
              <div className="p-4 space-y-5">
                <div className="flex items-center justify-between">
                  <div>
                    <h1 className="text-[28px] font-bold tracking-tight text-white">Tones</h1>
                    <p className="text-[13px] text-[#8E8E93]">
                      Ringtones, Alerts &amp; Song Pricing Tools
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setArtistSubView('pricing')}
                    className="h-[32px] px-3 rounded-full border border-[#0A84FF] text-[#0A84FF] text-[12.5px] font-semibold flex items-center gap-1"
                  >
                    <DollarSign size={13} />
                    <span>Manage Prices</span>
                  </button>
                </div>

                <section className="space-y-2">
                  <h2 className="text-[18px] font-bold text-white">Featured Ringtones</h2>
                  <div className="divide-y divide-white/[0.12] border-y border-white/[0.12]">
                    {storefrontSongs.slice(0, 12).map((entry) => {
                      const toneId = `tone-${entry.id}`;
                      const owned = purchasedIds.has(toneId);
                      return (
                        <div
                          key={toneId}
                          onClick={() =>
                            handlePlayPreview({
                              id: toneId,
                              title: `${entry.title} (Ringtone)`,
                              artistName: entry.artistName,
                              coverArt: entry.coverArt,
                              price: 1.29,
                            })
                          }
                          className="py-2.5 flex items-center gap-3 cursor-pointer"
                        >
                          <ArtworkTile
                            src={entry.coverArt}
                            alt={entry.title}
                            className="w-11 h-11 rounded-[2px]"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="text-[14.5px] text-white truncate">
                              {entry.title} (Chorus Tone)
                            </p>
                            <p className="text-[12.5px] text-[#8E8E93] truncate">
                              {entry.artistName} · 0:30 Ringtone
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleStorefrontPurchaseDirect(
                                toneId,
                                `${entry.title} (Ringtone)`,
                                entry.artistName,
                                entry.coverArt,
                                1.29
                              );
                            }}
                            className={`h-[29px] min-w-[66px] px-3 rounded-full border-[1.25px] text-[13px] font-semibold tabular-nums shrink-0 ${
                              owned
                                ? 'border-[#636366] text-[#8E8E93]'
                                : 'border-[#0A84FF] text-[#0A84FF]'
                            }`}
                          >
                            {owned ? 'Owned' : '$1.29'}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </section>
              </div>
            ) : activeTab === 'Purchased' ? (
              /* ============================================================
                 TAB 4: PURCHASED (LIBRARY, ROYALTIES & CUSTOMER REVIEWS)
                 ============================================================ */
              <div className="p-4 space-y-5">
                <div className="flex items-center justify-between">
                  <h1 className="text-[28px] font-bold tracking-tight text-white">
                    Purchased
                  </h1>
                  <button
                    type="button"
                    onClick={() => setArtistSubView('pricing')}
                    className="h-[32px] px-3 rounded-full border border-[#0A84FF] text-[#0A84FF] text-[12px] font-semibold"
                  >
                    Price Manager
                  </button>
                </div>

                {/* Sales & Royalties KPI Strip */}
                <div className="grid grid-cols-3 gap-2.5">
                  <div className="bg-[#1C1C1E] rounded-xl border border-white/[0.08] p-3">
                    <p className="text-[11px] text-[#8E8E93]">Pure Downloads</p>
                    <p className="text-[17px] font-bold text-white tabular-nums mt-0.5">
                      {formatNumber(totalItunesSalesCount)}
                    </p>
                  </div>
                  <div className="bg-[#1C1C1E] rounded-xl border border-white/[0.08] p-3">
                    <p className="text-[11px] text-[#8E8E93]">Est. Royalties</p>
                    <p className="text-[17px] font-bold text-[#30D158] tabular-nums mt-0.5">
                      ${formatNumber(Math.round(estimatedTotalRoyalties))}
                    </p>
                  </div>
                  <div className="bg-[#1C1C1E] rounded-xl border border-white/[0.08] p-3">
                    <p className="text-[11px] text-[#8E8E93]">Wallet</p>
                    <p className="text-[17px] font-bold text-[#0A84FF] tabular-nums mt-0.5">
                      ${formatNumber(Math.round(artist.stats.money || 0))}
                    </p>
                  </div>
                </div>

                {/* Released Catalog Quick Buy / Stan Party */}
                {releasedSongs.length > 0 && (
                  <section className="space-y-2">
                    <h2 className="text-[17px] font-bold text-white">Your Store Catalog</h2>
                    <div className="divide-y divide-white/[0.12] border-y border-white/[0.12]">
                      {releasedSongs.map((song) => {
                        const pricing = getEffectiveSongItunesPrice(song, artist);
                        return (
                          <div key={song.id} className="py-2.5 flex items-center gap-3">
                            <ArtworkTile
                              src={song.coverArt || song.originalCoverArt || artist.profilePic}
                              alt={song.title}
                              className="w-11 h-11 rounded-[2px]"
                            />
                            <div className="min-w-0 flex-1">
                              <p className="text-[14.5px] text-white truncate">
                                {song.title}
                              </p>
                              <p className="text-[12px] text-[#8E8E93] tabular-nums">
                                {formatNumber(song.itunesSales || 0)} iTunes Sales
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                setPurchaseItem({ song, unitPrice: pricing.price });
                                setPurchaseCopies(1);
                                setCompletedInvoice(null);
                              }}
                              className="h-[29px] px-3 rounded-full border-[1.25px] border-[#0A84FF] text-[#0A84FF] text-[13px] font-semibold tabular-nums shrink-0"
                            >
                              ${pricing.price.toFixed(2)}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </section>
                )}

                {/* Write a Customer Review */}
                <section className="bg-[#1C1C1E] rounded-xl border border-white/[0.08] p-4 space-y-3">
                  <h2 className="text-[16px] font-bold text-white">Write a Store Review</h2>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((starVal) => (
                        <button
                          key={starVal}
                          type="button"
                          onClick={() => setNewReviewStars(starVal)}
                          className="min-h-[34px] min-w-[34px] flex items-center justify-center"
                          aria-label={`Rate ${starVal} stars`}
                        >
                          <Star
                            size={19}
                            className={
                              starVal <= newReviewStars
                                ? 'text-[#FF9F0A] fill-[#FF9F0A]'
                                : 'text-[#48484A]'
                            }
                          />
                        </button>
                      ))}
                    </div>
                    <select
                      value={selectedReviewSong}
                      onChange={(e) => setSelectedReviewSong(e.target.value)}
                      className="min-h-[36px] px-2.5 py-1 rounded-lg bg-[#2C2C2E] border border-white/10 text-[13px] text-white outline-none"
                    >
                      <option value="All Released Songs">All Released Songs</option>
                      {releasedSongs.map((s) => (
                        <option key={s.id} value={s.title}>
                          {s.title}
                        </option>
                      ))}
                    </select>
                  </div>

                  <input
                    type="text"
                    value={newReviewHeadline}
                    onChange={(e) => setNewReviewHeadline(e.target.value)}
                    placeholder="Headline"
                    className="w-full min-h-[40px] px-3 rounded-lg bg-[#2C2C2E] border border-white/10 text-[14px] text-white outline-none focus:border-[#0A84FF]"
                  />
                  <textarea
                    rows={2}
                    value={newReviewContent}
                    onChange={(e) => setNewReviewContent(e.target.value)}
                    placeholder="Share customer review feedback..."
                    className="w-full p-3 rounded-lg bg-[#2C2C2E] border border-white/10 text-[14px] text-white outline-none focus:border-[#0A84FF] resize-none"
                  />
                  <button
                    type="button"
                    onClick={handlePublishReview}
                    className="w-full min-h-[42px] rounded-xl bg-[#0A84FF] hover:bg-[#0070E0] text-white text-[14px] font-semibold transition-colors"
                  >
                    Submit Review
                  </button>
                </section>
              </div>
            ) : (
              /* ============================================================
                 TAB 5: DOWNLOADS (RECENT PURCHASES & CAMPAIGN QUEUE)
                 ============================================================ */
              <div className="p-4 space-y-5">
                <div className="flex items-center justify-between">
                  <h1 className="text-[28px] font-bold tracking-tight text-white">
                    Downloads
                  </h1>
                  <button
                    type="button"
                    onClick={() => setArtistSubView('store')}
                    className="text-[14px] text-[#0A84FF]"
                  >
                    My Store
                  </button>
                </div>

                {recentDownloads.length === 0 ? (
                  <div className="py-16 text-center space-y-2">
                    <Download size={36} className="text-[#48484A] mx-auto" />
                    <p className="text-[16px] font-semibold text-white">No Downloads</p>
                    <p className="text-[13px] text-[#8E8E93] max-w-[260px] mx-auto">
                      Music, albums, and ringtones you purchase from the iTunes Store appear here.
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-white/[0.12] border-y border-white/[0.12]">
                    {recentDownloads.map((dl) => (
                      <div key={dl.id} className="py-3 flex items-center gap-3">
                        <ArtworkTile
                          src={dl.coverArt}
                          alt={dl.title}
                          className="w-12 h-12 rounded-[2px]"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-[15px] text-white truncate">{dl.title}</p>
                          <p className="text-[12.5px] text-[#8E8E93] truncate">
                            {dl.artistName} · ${dl.price.toFixed(2)}
                          </p>
                        </div>
                        <span className="text-[12px] font-semibold text-[#30D158] flex items-center gap-1">
                          <Check size={14} /> {dl.status}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* ==============================================================
            AUTHENTIC iOS DARK BOTTOM TAB BAR (Exact Screenshots 1–7)
           ============================================================== */}
        <nav className="bg-[#161618]/92 backdrop-blur-2xl border-t border-white/[0.12] h-[58px] px-1 flex items-center justify-around shrink-0 z-30">
          <button
            type="button"
            onClick={() => {
              setDetailView(null);
              setSeeAllView(null);
              setArtistSubView('none');
              setActiveTab('Music');
            }}
            className={`min-h-[48px] flex-1 flex flex-col items-center justify-center gap-1 transition-colors ${
              activeTab === 'Music' ? 'text-[#0A84FF]' : 'text-[#8E8E93]'
            }`}
          >
            <Music size={21} strokeWidth={activeTab === 'Music' ? 2.2 : 1.8} />
            <span className="text-[10px] font-medium leading-none">Music</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setDetailView(null);
              setSeeAllView(null);
              setArtistSubView('none');
              setActiveTab('Search');
            }}
            className={`min-h-[48px] flex-1 flex flex-col items-center justify-center gap-1 transition-colors ${
              activeTab === 'Search' ? 'text-[#0A84FF]' : 'text-[#8E8E93]'
            }`}
          >
            <Search size={21} strokeWidth={activeTab === 'Search' ? 2.2 : 1.8} />
            <span className="text-[10px] font-medium leading-none">Search</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setDetailView(null);
              setSeeAllView(null);
              setArtistSubView('none');
              setActiveTab('Tones');
            }}
            className={`min-h-[48px] flex-1 flex flex-col items-center justify-center gap-1 transition-colors ${
              activeTab === 'Tones' ? 'text-[#0A84FF]' : 'text-[#8E8E93]'
            }`}
          >
            <Bell
              size={21}
              className={activeTab === 'Tones' ? 'fill-current' : 'fill-[#8E8E93]'}
            />
            <span className="text-[10px] font-medium leading-none">Tones</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setDetailView(null);
              setSeeAllView(null);
              setArtistSubView('none');
              setActiveTab('Purchased');
            }}
            className={`min-h-[48px] flex-1 flex flex-col items-center justify-center gap-1 transition-colors ${
              activeTab === 'Purchased' ? 'text-[#0A84FF]' : 'text-[#8E8E93]'
            }`}
          >
            <PurchasedTabIcon active={activeTab === 'Purchased'} />
            <span className="text-[10px] font-medium leading-none">Purchased</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setDetailView(null);
              setSeeAllView(null);
              setArtistSubView('none');
              setActiveTab('Downloads');
            }}
            className={`min-h-[48px] flex-1 flex flex-col items-center justify-center gap-1 transition-colors ${
              activeTab === 'Downloads' ? 'text-[#0A84FF]' : 'text-[#8E8E93]'
            }`}
          >
            <DownloadsTabIcon active={activeTab === 'Downloads'} />
            <span className="text-[10px] font-medium leading-none">Downloads</span>
          </button>
        </nav>

        {/* ==============================================================
            GENRES ACTION SHEET MODAL
           ============================================================== */}
        <AnimatePresence>
          {showGenresSheet && (
            <div className="absolute inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-sm p-3">
              <motion.div
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 20 }}
                className="w-full space-y-2"
              >
                <div className="bg-[#1C1C1E] rounded-2xl overflow-hidden divide-y divide-white/[0.1] text-center">
                  <div className="py-2.5 text-[12px] font-semibold text-[#8E8E93]">
                    Select Music Genre
                  </div>
                  {GENRE_FILTERS.map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => {
                        setChartGenre(g);
                        setShowGenresSheet(false);
                      }}
                      className={`w-full py-3.5 text-[16px] flex items-center justify-center gap-2 ${
                        chartGenre === g
                          ? 'text-[#0A84FF] font-semibold'
                          : 'text-white'
                      }`}
                    >
                      <span>{g === 'All' ? 'All Genres' : g}</span>
                      {chartGenre === g && <Check size={16} />}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setShowGenresSheet(false)}
                  className="w-full py-3.5 bg-[#1C1C1E] rounded-2xl text-[16px] font-bold text-[#0A84FF]"
                >
                  Cancel
                </button>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* ==============================================================
            TOP-RIGHT LIST MENU ACTION SHEET (PRICING / MY STORE / CHARTS)
           ============================================================== */}
        <AnimatePresence>
          {showStoreMenuSheet && (
            <div className="absolute inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-sm p-3">
              <motion.div
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 20 }}
                className="w-full space-y-2"
              >
                <div className="bg-[#1C1C1E] rounded-2xl overflow-hidden divide-y divide-white/[0.1] text-center font-medium text-[16px]">
                  <button
                    type="button"
                    onClick={() => {
                      setShowStoreMenuSheet(false);
                      setDetailView(null);
                      setSeeAllView(null);
                      setArtistSubView('pricing');
                    }}
                    className="w-full py-3.5 text-[#0A84FF] flex items-center justify-center gap-2"
                  >
                    <Tag size={17} />
                    <span>Manage My iTunes Pricing ($0.69 / $4.99)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setShowStoreMenuSheet(false);
                      openArtistStorefront(artist.name);
                    }}
                    className="w-full py-3.5 text-white flex items-center justify-center gap-2"
                  >
                    <Music size={17} className="text-[#0A84FF]" />
                    <span>View {artist.name} Storefront</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setShowStoreMenuSheet(false);
                      setDetailView(null);
                      setSeeAllView({
                        title: 'Top Songs',
                        kind: 'songs',
                        ranked: true,
                        items: topSongsChart,
                      });
                    }}
                    className="w-full py-3.5 text-white"
                  >
                    Top 100 Songs ({chartRegion})
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setShowStoreMenuSheet(false);
                      setDetailView(null);
                      setSeeAllView({
                        title: 'Top Albums',
                        kind: 'albums',
                        ranked: true,
                        items: topAlbumsChart,
                      });
                    }}
                    className="w-full py-3.5 text-white"
                  >
                    Top 100 Albums ({chartRegion})
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setShowStoreMenuSheet(false);
                      onBack();
                    }}
                    className="w-full py-3.5 text-[#FF453A]"
                  >
                    Exit iTunes Store
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setShowStoreMenuSheet(false)}
                  className="w-full py-3.5 bg-[#1C1C1E] rounded-2xl text-[16px] font-bold text-[#0A84FF]"
                >
                  Cancel
                </button>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* ==============================================================
            iOS DARK SHEET MODAL: CHECKOUT & APPLE BILLING RECEIPT
           ============================================================== */}
        <AnimatePresence>
          {purchaseItem && (
            <div className="absolute inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-sm">
              <motion.div
                initial={{ opacity: 0, y: 40 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 30 }}
                className="w-full bg-[#1C1C1E] rounded-t-2xl overflow-hidden shadow-2xl flex flex-col max-h-[88%] border-t border-white/10"
              >
                <div className="bg-[#2C2C2E] px-4 py-3.5 border-b border-white/[0.1] flex items-center justify-between shrink-0">
                  <div className="flex items-center gap-2">
                    <Receipt size={18} className="text-[#0A84FF]" />
                    <span className="text-[16px] font-semibold text-white">
                      iTunes Store Checkout
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPurchaseItem(null)}
                    className="min-h-[36px] px-2.5 text-[14px] font-medium text-[#0A84FF]"
                  >
                    Cancel
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto p-4 space-y-4 select-text">
                  {!completedInvoice ? (
                    <>
                      <div className="bg-[#2C2C2E] rounded-xl border border-white/[0.08] p-3.5 flex items-center gap-3.5">
                        <ArtworkTile
                          src={
                            purchaseItem.song
                              ? purchaseItem.song.coverArt ||
                                purchaseItem.song.originalCoverArt ||
                                artist.profilePic
                              : purchaseItem.album?.cover || artist.profilePic
                          }
                          alt={
                            purchaseItem.song
                              ? purchaseItem.song.title
                              : purchaseItem.album?.title || 'Release'
                          }
                          className="w-16 h-16 rounded-[4px]"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-[11px] font-semibold uppercase tracking-wide text-[#0A84FF]">
                            {purchaseItem.song ? 'Digital Single' : 'Digital Album'}
                          </p>
                          <h3 className="text-[16px] font-bold text-white truncate">
                            {purchaseItem.song
                              ? purchaseItem.song.title
                              : purchaseItem.album?.title}
                          </h3>
                          <p className="text-[13px] text-[#8E8E93] truncate">
                            {artist.name} · ${purchaseItem.unitPrice.toFixed(2)} each
                          </p>
                        </div>
                      </div>

                      <div className="bg-[#FF9F0A]/10 border border-[#FF9F0A]/25 rounded-xl p-3 flex items-start gap-2.5 text-[12px] text-[#FFD60A]">
                        <ShieldAlert size={16} className="text-[#FF9F0A] shrink-0 mt-0.5" />
                        <p className="leading-snug">
                          <strong>Luminate Chart Rule:</strong> Digital downloads are capped at
                          1 copy per unique card/IP per week for Billboard points. Bulk drives
                          still earn 70% artist royalties.
                        </p>
                      </div>

                      <div className="space-y-2">
                        {[
                          {
                            copies: 1 as const,
                            title: 'Single Verified Purchase (1x)',
                            desc: '100% chart-eligible customer sale.',
                          },
                          {
                            copies: 5 as const,
                            title: 'Stan Buying Party (5x)',
                            desc: '1 copy chart-eligible; 4 bulk duplicates filtered.',
                          },
                          {
                            copies: 25 as const,
                            title: 'Fandom Campaign Drive (25x)',
                            desc: '2 unique copies chart-eligible; 23 filtered.',
                          },
                          {
                            copies: 100 as const,
                            title: 'Mass Sweep Campaign (100x)',
                            desc: '4 unique copies chart-eligible; 96 filtered.',
                          },
                        ].map((tier) => {
                          const cost = purchaseItem.unitPrice * tier.copies;
                          const hasFunds = (artist.stats.money || 0) >= cost;
                          const isActive = purchaseCopies === tier.copies;
                          return (
                            <button
                              key={tier.copies}
                              type="button"
                              disabled={!hasFunds}
                              onClick={() => setPurchaseCopies(tier.copies)}
                              className={`w-full p-3 rounded-xl border text-left flex items-center justify-between gap-3 transition-all ${
                                !hasFunds
                                  ? 'opacity-40 bg-[#2C2C2E] border-white/[0.06] cursor-not-allowed'
                                  : isActive
                                  ? 'bg-[#0A84FF]/15 border-[#0A84FF]'
                                  : 'bg-[#2C2C2E] border-white/[0.08] hover:bg-[#3A3A3C]'
                              }`}
                            >
                              <div className="min-w-0">
                                <p className="text-[14px] font-semibold text-white">
                                  {tier.title}
                                </p>
                                <p className="text-[12px] text-[#8E8E93]">{tier.desc}</p>
                              </div>
                              <span className="text-[14px] font-bold text-[#0A84FF] tabular-nums shrink-0">
                                ${cost.toFixed(2)}
                              </span>
                            </button>
                          );
                        })}
                      </div>

                      <div className="bg-[#2C2C2E] rounded-xl border border-white/[0.08] p-3.5 space-y-1.5 text-[13px]">
                        <div className="flex justify-between">
                          <span className="text-[#8E8E93]">Wallet Balance</span>
                          <span className="font-semibold tabular-nums text-white">
                            ${(artist.stats.money || 0).toFixed(2)}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-[#8E8E93]">70% Artist Royalty Credit</span>
                          <span className="font-semibold tabular-nums text-[#30D158]">
                            +${(purchaseItem.unitPrice * purchaseCopies * 0.7).toFixed(2)}
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={
                          isProcessingPurchase ||
                          (artist.stats.money || 0) <
                            purchaseItem.unitPrice * purchaseCopies
                        }
                        onClick={handleConfirmPurchase}
                        className="w-full min-h-[48px] rounded-xl bg-[#0A84FF] hover:bg-[#0070E0] disabled:opacity-45 text-white text-[15px] font-semibold flex items-center justify-center gap-2 transition-colors"
                      >
                        {isProcessingPurchase ? (
                          <span>Authorizing Apple Purchase...</span>
                        ) : (
                          <>
                            <Download size={16} />
                            <span>
                              Pay ${(purchaseItem.unitPrice * purchaseCopies).toFixed(2)}
                            </span>
                          </>
                        )}
                      </button>
                    </>
                  ) : (
                    <div className="space-y-4">
                      <div className="text-center py-2 space-y-1">
                        <div className="w-12 h-12 rounded-full bg-[#30D158]/20 text-[#30D158] flex items-center justify-center mx-auto">
                          <Check size={24} />
                        </div>
                        <h4 className="text-[17px] font-bold text-white">
                          Purchase Complete
                        </h4>
                        <p className="text-[12px] text-[#8E8E93]">
                          Apple Receipt {completedInvoice.id}
                        </p>
                      </div>

                      <div className="bg-[#2C2C2E] rounded-xl border border-white/[0.08] p-4 space-y-2 text-[13px]">
                        <div className="flex justify-between">
                          <span className="text-[#8E8E93]">Gross Copies</span>
                          <span className="font-semibold text-white tabular-nums">
                            {completedInvoice.copies}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-[#8E8E93]">Chart-Eligible Copies</span>
                          <span className="font-semibold text-[#30D158] tabular-nums">
                            +{completedInvoice.chartEligibleCopies}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-[#8E8E93]">Audited / Filtered</span>
                          <span className="font-semibold text-[#FF453A] tabular-nums">
                            {completedInvoice.filteredBulkCopies}
                          </span>
                        </div>
                        <div className="border-t border-white/[0.1] pt-2 flex justify-between">
                          <span className="text-[#8E8E93]">Total Charged</span>
                          <span className="font-semibold text-white tabular-nums">
                            ${completedInvoice.total.toFixed(2)}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-[#8E8E93]">70% Artist Royalty Earned</span>
                          <span className="font-bold text-[#30D158] tabular-nums">
                            +${completedInvoice.artistRoyalty.toFixed(2)}
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => setPurchaseItem(null)}
                        className="w-full min-h-[46px] rounded-xl bg-[#0A84FF] text-white text-[15px] font-semibold"
                      >
                        Done
                      </button>
                    </div>
                  )}
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default ITunesApp;
