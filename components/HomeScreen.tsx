
import React, { useRef, useState, useMemo } from 'react';
import { ArtistProfile, Song, Genre, ReleaseType, VideoType, Tweet, GrammyNomination, StudioTier, LyricDepth, ProductionTier, SongRemixVersion, RemixVersionType, deduplicateTweets } from '../types';
import { Icons, GENRES, MONTHS, COLLAB_ARTISTS, POP_BASE_AVATAR, MORGAN_WALLEN_TOUR_POSTER, DEMI_LOVATO_TOUR_POSTER, GRAMMY_LOGO, VMA_LOGO, BBMA_LOGO, BRIT_LOGO, AMA_LOGO, MAMA_LOGO, GOLDEN_DISC_LOGO } from '../constants';
import { compressImageFile } from '../src/utils/imageUtils';
const SpotifyApp = React.lazy(() => import('./SpotifyApp'));
const YouTubeApp = React.lazy(() => import('./YouTubeApp'));
const TikTokApp = React.lazy(() => import('./TikTokApp'));
const RadioApp = React.lazy(() => import('./RadioApp'));
const TwitterApp = React.lazy(() => import('./TwitterApp'));
const ChartsApp = React.lazy(() => import('./ChartsApp'));
const AppleMusicChartsApp = React.lazy(() => import('./AppleMusicChartsApp'));
const PromotionApp = React.lazy(() => import('./PromotionApp'));
const RIAAScreen = React.lazy(() => import('./RIAAScreen'));
const BillboardApp = React.lazy(() => import('./BillboardApp'));
const Billboard200App = React.lazy(() => import('./Billboard200App'));
const ChartHistoryApp = React.lazy(() => import('./ChartHistoryApp'));
const UKChartHistoryApp = React.lazy(() => import('./UKChartHistoryApp'));
const PitchforkApp = React.lazy(() => import('./PitchforkApp'));
const MerchStoreApp = React.lazy(() => import('./MerchStoreApp'));
const SalesGraphApp = React.lazy(() => import('./SalesGraphApp'));
const GrammysApp = React.lazy(() => import('./GrammysApp'));
const AppleMusicApp = React.lazy(() => import('./AppleMusicApp'));
const YouTubeMusicApp = React.lazy(() => import('./YouTubeMusicApp'));
const InstagramApp = React.lazy(() => import('./InstagramApp'));
const GrammyCeremony = React.lazy(() => import('./GrammyCeremony'));
const BillboardMusicAwardsCeremony = React.lazy(() => import('./BillboardMusicAwardsCeremony'));
const StationheadApp = React.lazy(() => import('./StationheadApp'));
import { Film, Trophy } from 'lucide-react';
const TouringApp = React.lazy(() => import('./TouringApp'));
const ConcertFilmsApp = React.lazy(() => import('./ConcertFilmsApp'));
const FestivalsApp = React.lazy(() => import('./FestivalsApp'));
const DiscographyApp = React.lazy(() => import('./DiscographyApp'));
const ITunesApp = React.lazy(() => import('./ITunesApp'));
const VMAsApp = React.lazy(() => import('./VMAsApp'));
const VMACeremony = React.lazy(() => import('./VMACeremony'));
const BillboardMusicAwardsApp = React.lazy(() => import('./BillboardMusicAwardsApp'));
const BritAwardsApp = React.lazy(() => import('./BritAwardsApp'));
const AMAsApp = React.lazy(() => import('./AMAsApp'));
const CountryPopularityApp = React.lazy(() => import('./CountryPopularityApp'));
const ChallengeStatsApp = React.lazy(() => import('./ChallengeStatsApp'));

const EmailApp = React.lazy(() => import('./EmailApp').then(m => ({ default: m.EmailApp })));
const MamaAwardsApp = React.lazy(() => import('./MamaAwardsApp').then(m => ({ default: m.MamaAwardsApp })));
const GoldenDiscAwardsApp = React.lazy(() => import('./GoldenDiscAwardsApp').then(m => ({ default: m.GoldenDiscAwardsApp })));
const GroupMemberManager = React.lazy(() => import('./GroupMemberManager').then(m => ({ default: m.GroupMemberManager })));
const SpotifyAlbumImporter = React.lazy(() => import('./SpotifyAlbumImporter').then(m => ({ default: m.SpotifyAlbumImporter })));
const GeniusAlbumImporter = React.lazy(() => import('./GeniusAlbumImporter').then(m => ({ default: m.GeniusAlbumImporter })));

const WikipediaApp = React.lazy(() => import('./WikipediaApp'));
const AOTYApp = React.lazy(() => import('./AOTYApp'));
import { getCreativeSuggestions } from '../src/services/geminiService';
import EvergreenHiatusModal from './EvergreenHiatusModal';

const SubAppLoader: React.FC = () => (
  <div className="h-full w-full min-h-[400px] flex items-center justify-center bg-black/40 backdrop-blur-sm animate-in fade-in duration-200">
    <div className="flex flex-col items-center gap-3">
      <div className="w-8 h-8 rounded-full border-2 border-indigo-500/20 border-t-indigo-500 animate-spin" />
      <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400">Loading module...</span>
    </div>
  </div>
);

class SubAppErrorBoundary extends React.Component<
  { children: React.ReactNode; onBack?: () => void; label?: string; silent?: boolean },
  { hasError: boolean; message: string; retryKey: number }
> {
  constructor(props: { children: React.ReactNode; onBack?: () => void; label?: string; silent?: boolean }) {
    super(props);
    this.state = { hasError: false, message: '', retryKey: 0 };
  }
  static getDerivedStateFromError(error: any) {
    return { hasError: true, message: error?.message || 'Unable to load this screen.' };
  }
  componentDidCatch(error: any) {
    console.error(`Sub-app (${this.props.label || 'module'}) render error:`, error);
  }
  render() {
    if (this.state.hasError) {
      if (this.props.silent) return null;
      return (
        <div
          style={{ backgroundColor: '#050505', color: '#ffffff' }}
          className="h-full w-full min-h-[360px] flex flex-col items-center justify-center p-6 text-center bg-[#050505]"
        >
          <div className="max-w-sm w-full p-6 rounded-3xl bg-zinc-900/95 border border-white/10 shadow-2xl space-y-4">
            <h3 className="text-base font-black uppercase tracking-tight text-white">
              {this.props.label ? `${this.props.label} Unavailable` : 'Screen Unavailable'}
            </h3>
            <p className="text-xs text-zinc-400 leading-relaxed break-words">
              {this.state.message || 'This section failed to load or encountered unexpected save data.'}
            </p>
            <div className="flex flex-col gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => this.setState((prev) => ({ hasError: false, message: '', retryKey: prev.retryKey + 1 }))}
                className="w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer"
              >
                Reload Section
              </button>
              {this.props.onBack && (
                <button
                  type="button"
                  onClick={() => {
                    this.setState({ hasError: false, message: '' });
                    this.props.onBack?.();
                  }}
                  className="w-full py-2.5 px-4 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-200 text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer"
                >
                  Back to Dashboard
                </button>
              )}
            </div>
          </div>
        </div>
      );
    }
    return <React.Fragment key={this.state.retryKey}>{this.props.children}</React.Fragment>;
  }
}

const LazySubApp: React.FC<{ children: React.ReactNode; onBack?: () => void; label?: string }> = ({ children, onBack, label }) => (
  <SubAppErrorBoundary onBack={onBack} label={label}>
    <React.Suspense fallback={<SubAppLoader />}>{children}</React.Suspense>
  </SubAppErrorBoundary>
);

const CHART_DATA_AVATAR = "https://pbs.twimg.com/profile_images/1946594761130786816/_7KMjnaA_400x400.jpg";

interface HomeScreenProps {
  artist: ArtistProfile;
  onUpdateArtist: (updated: ArtistProfile) => void;
  onExit: () => void;
  onNextDay: () => void;
  onFastForwardHiatus?: (days: number, hiatusType: string, onProgress?: (current: number, total: number, profile: ArtistProfile) => void) => Promise<ArtistProfile | null>;
}

const CalendarPicker: React.FC<{ 
  selectedDay: number; 
  selectedMonth: number; 
  selectedYear: number;
  currentDay: number;
  currentMonth: number;
  currentYear: number;
  onSelect: (d: number, m: number, y: number) => void 
}> = ({ selectedDay, selectedMonth, selectedYear, currentDay, currentMonth, currentYear, onSelect }) => {
  const [viewMonth, setViewMonth] = useState(selectedMonth);
  const [viewYear, setViewYear] = useState(selectedYear);

  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const firstDayOfMonth = new Date(viewYear, viewMonth, 1).getDay(); // 0 is Sunday

  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);
  const blanks = Array.from({ length: firstDayOfMonth }, (_, i) => i);

  const isToday = (d: number) => d === currentDay && viewMonth === currentMonth && viewYear === currentYear;
  const isSelected = (d: number) => d === selectedDay && viewMonth === selectedMonth && viewYear === selectedYear;
  const isPast = (d: number) => (viewYear < currentYear) || (viewYear === currentYear && viewMonth < currentMonth) || (viewYear === currentYear && viewMonth === currentMonth && d < currentDay);

  const handlePrev = () => {
    if (viewMonth === 0) { setViewMonth(11); setViewYear(viewYear - 1); }
    else setViewMonth(viewMonth - 1);
  };

  const handleNext = () => {
    if (viewMonth === 11) { setViewMonth(0); setViewYear(viewYear + 1); }
    else setViewMonth(viewMonth + 1);
  };

  return (
    <div className="w-full bg-zinc-900/40 rounded-2xl border border-white/5 p-3.5 space-y-3 shadow-2xl">
      <div className="flex items-center justify-between px-1">
        <div className="space-y-0.5">
          <h4 className="text-base font-black italic tracking-tighter uppercase">{MONTHS[viewMonth]} {viewYear}</h4>
          <p className="text-[8px] font-black text-zinc-500 uppercase tracking-widest">Industry Launch Scheduler</p>
        </div>
        <div className="flex gap-1.5">
          <button onClick={handlePrev} className="p-2 rounded-xl bg-white/5 hover:bg-white/10 transition-all"><Icons.ArrowLeft /></button>
          <button onClick={handleNext} className="p-2 rounded-xl bg-white/5 hover:bg-white/10 transition-all rotate-180"><Icons.ArrowLeft /></button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => (
          <div key={d} className={`text-center py-1 text-[8px] font-black uppercase tracking-wider ${d === 'Fri' ? 'text-[#1DB954]' : 'text-zinc-600'}`}>{d}</div>
        ))}
        {blanks.map(b => <div key={`b-${b}`} />)}
        {days.map(d => {
          const dayOfWeek = (firstDayOfMonth + d - 1) % 7;
          const isFriday = dayOfWeek === 5; // Start tracking
          const isThursday = dayOfWeek === 4; // End tracking
          const past = isPast(d);
          const active = isSelected(d);

          return (
            <button
              key={d}
              disabled={past}
              onClick={() => onSelect(d, viewMonth, viewYear)}
              className={`relative aspect-square rounded-xl flex flex-col items-center justify-center transition-all group border ${
                past ? 'opacity-10 cursor-not-allowed' : 'active:scale-95'
              } ${
                active ? 'bg-indigo-600 border-indigo-400 shadow-[0_0_15px_rgba(99,102,241,0.4)]' : 
                isFriday ? 'bg-[#1DB954]/5 border-[#1DB954]/20' : 
                isThursday ? 'bg-amber-500/5 border-amber-500/20' : 
                'bg-white/[0.02] border-transparent hover:border-white/10'
              }`}
            >
              <span className={`text-xs font-black ${active ? 'text-white' : isToday(d) ? 'text-indigo-400' : 'text-zinc-300'}`}>{d}</span>
              {isFriday && !active && (
                <span className="absolute top-1 right-1 w-1 h-1 rounded-full bg-[#1DB954] shadow-[0_0_5px_rgba(29,185,84,1)]" />
              )}
            </button>
          );
        })}
      </div>
      
      <div className="pt-2.5 border-t border-white/5 flex gap-3">
        <div className="flex items-center gap-1.5">
          <div className="w-2 h-2 rounded bg-[#1DB954]/40" />
          <span className="text-[8px] font-black uppercase text-zinc-500 tracking-wider">Tracking Start</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-2 h-2 rounded bg-indigo-600" />
          <span className="text-[8px] font-black uppercase text-zinc-500 tracking-wider">Scheduled</span>
        </div>
      </div>
    </div>
  );
};

const HomeScreen: React.FC<HomeScreenProps> = ({ artist, onUpdateArtist, onExit, onNextDay, onFastForwardHiatus }) => {
  if (!artist || !artist.stats) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen text-center p-6 space-y-4">
        <h2 className="text-xl font-bold text-white">Artist Profile Incomplete</h2>
        <p className="text-sm text-zinc-400">Loading session or profile data is missing. Return to slot selector to reload.</p>
        <button onClick={onExit} className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 rounded-xl text-white font-bold text-xs uppercase tracking-wider transition-all cursor-pointer">
          Return to Saves
        </button>
      </div>
    );
  }

  const [activeTab, setActiveTab] = useState<'dashboard' | 'studio' | 'release' | 'distribution' | 'radio' | 'charts' | 'apple_music_charts' | 'billboard' | 'billboard200' | 'billboard_rap' | 'billboard200_rap' | 'canadian_hot100' | 'canadian_albums' | 'promotion' | 'riaa' | 'history' | 'merch' | 'sales_graph' | 'grammys' | 'vmas' | 'bbmas' | 'brit' | 'amas' | 'stationhead' | 'touring' | 'concert_films' | 'festivals' | 'uk_singles_chart' | 'uk_albums_chart' | 'uk_chart_history' | 'email' | 'mama' | 'golden_disc'>('dashboard');
  const [openApp, setOpenApp] = useState<'spotify' | 'applemusic' | 'youtubemusic' | 'youtube' | 'tiktok' | 'radio' | 'twitter' | 'instagram' | 'pitchfork' | 'aoty' | 'discography' | 'wikipedia' | 'itunes' | 'email' | 'country_popularity' | 'spotify_charts' | 'apple_music_charts' | 'stats' | null>(null);
  const [appsSubTab, setAppsSubTab] = useState<'all' | 'email'>('all');
  const [appsCategory, setAppsCategory] = useState<'hub' | 'streaming' | 'awards' | 'socials' | 'charts' | 'touring' | 'other'>('hub');
  const [awardReturnTab, setAwardReturnTab] = useState<'dashboard' | 'distribution'>('dashboard');
  const [showEvergreenModal, setShowEvergreenModal] = useState<boolean>(false);
  const [evergreenInitialTab, setEvergreenInitialTab] = useState<'catalog' | 'hiatus'>('catalog');
  
  const [isRecording, setIsRecording] = useState(false);
  const [studioSection, setStudioSection] = useState<'booth' | 'spotify_import' | 'genius_import' | 'guest_feature'>('booth');
  const [isGeneratingSuggestions, setIsGeneratingSuggestions] = useState(false);
  const [isAdvancingDay, setIsAdvancingDay] = useState(false);
  const [saveFileToast, setSaveFileToast] = useState<string | null>(null);
  const [selectedStudioTier, setSelectedStudioTier] = useState<StudioTier>('Home');
  const [selectedLyricDepth, setSelectedLyricDepth] = useState<LyricDepth>('Standard');
  const [newTrack, setNewTrack] = useState({
    title: '',
    duration: '3:00',
    genre: artist.mainGenre || Genre.POP,
    coverArt: null as string | null,
    featuredArtists: [] as string[]
  });
  const coverInputRef = useRef<HTMLInputElement>(null);

  // Guest Feature Creation & Release State
  const [guestFeatureLeadArtist, setGuestFeatureLeadArtist] = useState('');
  const [guestFeatureSongName, setGuestFeatureSongName] = useState('');
  const [guestFeatureFormat, setGuestFeatureFormat] = useState<'Single' | 'Album'>('Single');
  const [guestFeatureAlbumTitle, setGuestFeatureAlbumTitle] = useState('');
  const [guestFeatureCoverArt, setGuestFeatureCoverArt] = useState<string | null>(null);
  const [guestFeatureGenre, setGuestFeatureGenre] = useState<Genre>(artist.mainGenre || Genre.POP);
  const [guestFeatureDuration, setGuestFeatureDuration] = useState('3:15');
  const [isRecordingGuestFeature, setIsRecordingGuestFeature] = useState(false);
  const guestCoverInputRef = useRef<HTMLInputElement>(null);
  const [selectedGuestFeatureSongId, setSelectedGuestFeatureSongId] = useState<string | null>(null);
  const [guestReleaseDay, setGuestReleaseDay] = useState(artist.currentDay);
  const [guestReleaseMonth, setGuestReleaseMonth] = useState(artist.currentMonth);
  const [guestReleaseYear, setGuestReleaseYear] = useState(artist.currentYear);

  // Dynamic Studio Recording Cost calculation based on fame tier & features
  const followersCount = artist.stats?.followers || 0;
  const studioFameMultiplier = followersCount > 50000000 ? 1.3 : followersCount > 5000000 ? 1.15 : 1.0;
  const studioBaseCost = Math.round((selectedStudioTier === 'TopTier' ? 15000 : selectedStudioTier === 'Indie' ? 2500 : 350) * studioFameMultiplier);
  const featureFeePerArtist = selectedStudioTier === 'TopTier' ? 6000 : selectedStudioTier === 'Indie' ? 2500 : 800;
  const featureTotalCost = newTrack.featuredArtists.length * featureFeePerArtist;
  const totalStudioRecordingCost = studioBaseCost + featureTotalCost;

  const [studioSearchQuery, setStudioSearchQuery] = useState('');
  const [isCollabAlbum, setIsCollabAlbum] = useState(false);
  const [collabAlbumArtists, setCollabAlbumArtists] = useState<string[]>([]);
  const [releaseCollabSearchQuery, setReleaseCollabSearchQuery] = useState('');

  const filteredStudioArtists = useMemo(() => {
    if (!studioSearchQuery) return COLLAB_ARTISTS;
    return COLLAB_ARTISTS.filter(a => 
      a.name.toLowerCase().includes(studioSearchQuery.toLowerCase()) ||
      a.genre.toLowerCase().includes(studioSearchQuery.toLowerCase())
    );
  }, [studioSearchQuery]);

  const filteredReleaseArtists = useMemo(() => {
    if (!releaseCollabSearchQuery) return COLLAB_ARTISTS;
    return COLLAB_ARTISTS.filter(a => 
      a.name.toLowerCase().includes(releaseCollabSearchQuery.toLowerCase()) ||
      a.genre.toLowerCase().includes(releaseCollabSearchQuery.toLowerCase())
    );
  }, [releaseCollabSearchQuery]);

  const [releaseConfig, setReleaseConfig] = useState<{
    type: ReleaseType;
    selectedSongIds: string[];
    releaseDay: number;
    releaseMonth: number;
    releaseYear: number;
    projectTitle: string;
    projectCover: string | null;
    baseProjectId: string | null;
    exclusivePlatform?: 'All' | 'Spotify' | 'Apple Music' | 'iTunes' | 'YouTube Music' | 'Amazon Music';
    bonusTrackIds?: string[];
    bonusTrackPlatform?: 'iTunes' | 'Apple Music' | 'Spotify' | 'Target' | 'Japanese Edition' | 'Deluxe';
    isLeadSingle?: boolean;
  }>({
    type: ReleaseType.SINGLE,
    selectedSongIds: [],
    releaseDay: artist.currentDay,
    releaseMonth: artist.currentMonth,
    releaseYear: artist.currentYear,
    projectTitle: '',
    projectCover: null,
    baseProjectId: null,
    exclusivePlatform: 'All',
    bonusTrackIds: [],
    bonusTrackPlatform: 'iTunes',
    isLeadSingle: false
  });

  const [selectedAlbumTitle, setSelectedAlbumTitle] = useState<string | null>(null);
  const [selectedTourId, setSelectedTourId] = useState<string | null>(null);

  // Strategic Multi-Version & Remix State
  const [distributionSection, setDistributionSection] = useState<'projects' | 'remixes' | 'guest_features'>('projects');
  const [selectedRemixSongId, setSelectedRemixSongId] = useState<string | null>(null);
  const [selectedRemixType, setSelectedRemixType] = useState<RemixVersionType>('Acoustic');
  const [customRemixTitle, setCustomRemixTitle] = useState('');
  const [remixFeaturedArtist, setRemixFeaturedArtist] = useState('');
  const [remixCoverArt, setRemixCoverArt] = useState<string | null>(null);
  const remixCoverInputRef = useRef<HTMLInputElement>(null);
  const [remixSearchQuery, setRemixSearchQuery] = useState('');

  const REMIX_COSTS: Record<RemixVersionType, number> = {
    'Acoustic': 1500,
    'Sped Up': 800,
    'Slowed + Reverb': 800,
    'Clean': 500,
    'Club / Dance Remix': 2500,
    'Feature Remix': 15000,
    'Orchestral': 3500,
    'Live / Tour Cut': 1000
  };

  const handleDropRemix = () => {
    if (!selectedRemixSongId) return;
    const targetSong = (artist.songs || []).find(s => s.id === selectedRemixSongId);
    if (!targetSong) return;

    const cost = REMIX_COSTS[selectedRemixType] || 1000;
    if (artist.stats.money < cost) {
      alert(`Insufficient funds! You need $${cost.toLocaleString()} to release this alternate version.`);
      return;
    }

    const defaultTitle = selectedRemixType === 'Feature Remix'
      ? `${targetSong.title} (feat. ${remixFeaturedArtist.trim() || 'Special Guest'} Remix)`
      : selectedRemixType === 'Sped Up'
      ? `${targetSong.title} (Sped Up Nightcore Edit)`
      : selectedRemixType === 'Slowed + Reverb'
      ? `${targetSong.title} (Slowed + Reverb)`
      : selectedRemixType === 'Clean'
      ? `${targetSong.title} (Clean Radio Edit)`
      : selectedRemixType === 'Club / Dance Remix'
      ? `${targetSong.title} (Extended Club Remix)`
      : selectedRemixType === 'Orchestral'
      ? `${targetSong.title} (Orchestral / Live Strings)`
      : selectedRemixType === 'Live / Tour Cut'
      ? `${targetSong.title} (Live Tour Recording)`
      : `${targetSong.title} (Acoustic Version)`;

    const finalTitle = customRemixTitle.trim() || defaultTitle;
    
    // Initial release impact
    const initialStreams = selectedRemixType === 'Feature Remix' 
      ? Math.floor(Math.random() * 80000 + 45000)
      : selectedRemixType === 'Sped Up'
      ? Math.floor(Math.random() * 50000 + 30000)
      : Math.floor(Math.random() * 30000 + 15000);

    const initialSales = selectedRemixType === 'Feature Remix'
      ? Math.floor(Math.random() * 800 + 400)
      : Math.floor(Math.random() * 350 + 100);

    const newRemix: SongRemixVersion = {
      id: `remix-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      versionType: selectedRemixType,
      title: finalTitle,
      featuredArtist: selectedRemixType === 'Feature Remix' ? (remixFeaturedArtist.trim() || undefined) : undefined,
      releaseDate: { day: artist.currentDay, month: artist.currentMonth, year: artist.currentYear },
      coverArt: remixCoverArt || targetSong.coverArt,
      streams: initialStreams,
      sales: initialSales,
      dailyStreamGains: [initialStreams],
      dailySalesGains: [initialSales],
      viralMultiplier: selectedRemixType === 'Sped Up' ? 1.5 : selectedRemixType === 'Feature Remix' ? 1.8 : 1.2
    };

    const updatedSongs = (artist.songs || []).map(s => {
      if (s.id === targetSong.id) {
        return {
          ...s,
          remixVersions: [...(s.remixVersions || []), newRemix],
          streams: (s.streams || 0) + initialStreams,
          sales: (s.sales || 0) + initialSales,
          dailyStreamGains: [...(s.dailyStreamGains || []), initialStreams],
          dailySalesGains: [...(s.dailySalesGains || []), initialSales]
        };
      }
      return s;
    });

    const tweetLikes = Math.floor(Math.random() * 25000 + 15000);
    const newTweet: Tweet = {
      id: `tweet-remix-${Date.now()}`,
      authorHandle: 'PopBase',
      authorName: 'Pop Base',
      authorAvatar: POP_BASE_AVATAR,
      content: `OUT NOW: ${artist.name} drops the official "${finalTitle}"! 🎧✨\n\nSales and streams from all official versions are combining into the main song on the Billboard charts! 🔥`,
      timestamp: 'Just now',
      likes: tweetLikes,
      retweets: Math.floor(tweetLikes / 6),
      replies: Math.floor(tweetLikes / 20),
      views: tweetLikes * 15,
      isVerified: true,
      media: remixCoverArt || targetSong.coverArt || null,
      headerMedia: displayProfilePic,
      postedDay: (artist.currentYear * 365) + (artist.currentMonth * 30) + artist.currentDay
    };

    onUpdateArtist({
      ...artist,
      songs: updatedSongs,
      stats: {
        ...artist.stats,
        money: Math.max(0, artist.stats.money - cost)
      },
      tweets: [newTweet, ...(artist.tweets || [])]
    });

    // Reset fields
    setCustomRemixTitle('');
    setRemixFeaturedArtist('');
    setRemixCoverArt(null);
  };

  const profileInputRef = useRef<HTMLInputElement>(null);
  const headerInputRef = useRef<HTMLInputElement>(null);
  const projectCoverInputRef = useRef<HTMLInputElement>(null);

  const formatCompact = (num: number) => {
    const safeNum = typeof num === 'number' ? num : Number(num);
    if (!Number.isFinite(safeNum)) return '0';
    if (safeNum >= 1000000000) return (safeNum / 1000000000).toFixed(1).replace(/\.0$/, '') + 'B';
    if (safeNum >= 1000000) return (safeNum / 1000000).toFixed(1).replace(/\.0$/, '') + 'M';
    if (safeNum >= 1000) return (safeNum / 1000).toFixed(1).replace(/\.0$/, '') + 'K';
    return safeNum.toLocaleString();
  };

  const totalStreams = useMemo(() => {
    return (artist.songs || [])
      .filter(s => s.status === 'Released')
      .reduce((acc, song) => acc + (song.streams || 0) + (song.appleMusicStreams || 0) + (song.youtubeMusicStreams || 0), 0);
  }, [artist.songs]);

  const isAlbumReleaseType = (rt: ReleaseType) =>
    rt === ReleaseType.EP ||
    rt === ReleaseType.ALBUM ||
    rt === ReleaseType.DELUXE ||
    rt === ReleaseType.RE_UP ||
    rt === ReleaseType.MIXTAPE ||
    rt === ReleaseType.LIVE_ALBUM ||
    rt === ReleaseType.COMPILATION ||
    rt === ReleaseType.COLLAB_ALBUM;

  const totalSingleSales = useMemo(() => {
    return (artist.songs || [])
      .filter(s => s.status === 'Released' && (s.releaseType === ReleaseType.SINGLE || s.wasSingle))
      .reduce((acc, song) => acc + (song.sales || 0) + (song.itunesSales || 0), 0);
  }, [artist.songs]);

  const totalAlbumSales = useMemo(() => {
    return (artist.songs || [])
      .filter(s => s.status === 'Released' && isAlbumReleaseType(s.releaseType))
      .reduce((acc, song) => acc + (song.sales || 0) + (song.itunesSales || 0), 0);
  }, [artist.songs]);

  const totalAllFollowers = useMemo(() => {
    const st = artist.stats;
    return (
      (st.followers || 0) +
      (st.instagramFollowers || 0) +
      (st.tiktokFollowers || 0) +
      (st.twitterFollowers || 0) +
      (st.youtubeSubscribers || 0) +
      (st.soundCloudFollowers || 0)
    );
  }, [artist.stats]);

  const isGroupSave = (artist.groupType && artist.groupType !== 'Solo') || (artist.members && artist.members.length > 0) || (artist.groupMembers && artist.groupMembers.length > 0);

  const activeMember = useMemo(() => {
    if (!artist.activeMemberPerspectiveId || !artist.groupMembers) return null;
    return artist.groupMembers.find(m => m.id === artist.activeMemberPerspectiveId) || null;
  }, [artist.activeMemberPerspectiveId, artist.groupMembers]);

  const effectiveArtist: ArtistProfile = useMemo(() => {
    if (!activeMember) {
      if (artist.groupMembers && artist.groupMembers.length > 0) {
        const memberIds = new Set(artist.groupMembers.map(m => m?.id).filter(Boolean));
        const memberNames = artist.groupMembers.map(m => String(m?.name || '').trim().toLowerCase()).filter(Boolean);
        const memberHandles = artist.groupMembers.map(m => String(m?.name || '').replace(/\s+/g, '').toLowerCase()).filter(Boolean);
        const soloSongs = (artist.songs || []).filter(s => s && (s.memberId || (s.artistName && s.artistName !== artist.name)));
        const soloSongTitles = soloSongs.map(s => String(s?.title || '').toLowerCase()).filter(Boolean);
        const soloSongIds = new Set(soloSongs.map(s => s?.id).filter(Boolean));

        const groupTweets = (artist.tweets || []).filter(t => {
          if (!t || typeof t !== 'object') return false;
          const tId = t.id != null ? String(t.id) : '';
          const contentLower = String(t.content || '').toLowerCase();
          if (t.memberId && memberIds.has(t.memberId)) return false;
          if (t.authorName && memberNames.includes(String(t.authorName).toLowerCase())) return false;
          if (t.authorHandle && memberHandles.includes(String(t.authorHandle).toLowerCase())) return false;
          if (tId && soloSongs.some(s => s?.id && tId.includes(String(s.id)))) return false;
          for (const title of soloSongTitles) {
            if (
              contentLower.includes(`“${title}”`) || 
              contentLower.includes(`"${title}"`) || 
              contentLower.includes(`'${title}'`) ||
              contentLower.includes(`${title} —`) ||
              contentLower.includes(`. ${title}`)
            ) {
              return false;
            }
          }
          if (memberNames.some(name => contentLower.includes(name))) {
            return false;
          }
          return true;
        });

        // Group songs ONLY (exclude any solo member singles or albums)
        const groupSongs = (artist.songs || []).filter(s => s && !s.memberId && (!s.artistName || s.artistName === artist.name));
        const groupReleasedSongs = groupSongs.filter(s => s.status === 'Released');
        const groupStreamsTotal = groupReleasedSongs.reduce((acc, s) => acc + (s.streams || 0) + (s.appleMusicStreams || 0) + (s.youtubeMusicStreams || 0), 0);
        const groupSingleSalesTotal = groupReleasedSongs.filter(s => s.releaseType === ReleaseType.SINGLE || s.wasSingle).reduce((acc, s) => acc + (s.sales || 0) + (s.itunesSales || 0), 0);
        const groupAlbumSalesTotal = groupReleasedSongs.filter(s => s.releaseType === ReleaseType.EP || s.releaseType === ReleaseType.ALBUM || s.releaseType === ReleaseType.DELUXE).reduce((acc, s) => acc + (s.sales || 0) + (s.itunesSales || 0), 0);
        const groupSalesTotal = groupSingleSalesTotal + groupAlbumSalesTotal;

        // Group YouTube videos & shorts ONLY (solo members' videos never show under the group)
        const groupYoutubeVideos = (artist.youtubeVideos || []).filter(v => {
          if (!v) return false;
          if (v.memberId && memberIds.has(v.memberId)) return false;
          if (v.songId && soloSongIds.has(v.songId)) return false;
          if ((artist.songs || []).some(s => s && s.id === v.songId && (s.memberId || (s.artistName && s.artistName !== artist.name)))) return false;
          if (memberNames.some(mName => String(v.title || '').toLowerCase().includes(mName))) return false;
          return true;
        });
        const groupYoutubeShorts = (artist.youtubeShorts || []).filter(s => {
          if (!s) return false;
          if (s.memberId && memberIds.has(s.memberId)) return false;
          if (s.songId && soloSongIds.has(s.songId)) return false;
          if ((artist.songs || []).some(so => so && so.id === s.songId && (so.memberId || (so.artistName && so.artistName !== artist.name)))) return false;
          if (memberNames.some(mName => String(s.title || '').toLowerCase().includes(mName))) return false;
          return true;
        });

        // Group TikTok videos ONLY
        const groupTiktokVideos = (artist.tiktokVideos || []).filter(t => t && !t.memberId && (!t.songId || !soloSongIds.has(t.songId)));

        // Group Instagram posts & stories ONLY
        const groupHandle = String(artist.name || '').replace(/\s+/g, '').toLowerCase();
        const groupInstagramPosts = (artist.instagramPosts || []).filter(p => p && !p.memberId && (!p.authorName || p.authorName === artist.name) && (!p.username || String(p.username).toLowerCase() === groupHandle));
        const groupInstagramStories = (artist.instagramStories || []).filter(s => s && !s.memberId && (!s.authorName || s.authorName === artist.name));

        // Group Merch ONLY
        const groupMerch = (artist.merch || []).filter(m => m && !m.memberId && (!m.projectId || !soloSongs.some(s => s.id === m.projectId || s.projectTitle === m.projectId)));

        // Group Airplay ONLY
        const groupAirplay = (artist.activeAirplay || []).filter(a => a && !soloSongIds.has(a.songId));

        return {
          ...artist,
          songs: groupSongs,
          youtubeVideos: groupYoutubeVideos,
          youtubeShorts: groupYoutubeShorts,
          tiktokVideos: groupTiktokVideos,
          instagramPosts: groupInstagramPosts,
          instagramStories: groupInstagramStories,
          merch: groupMerch,
          activeAirplay: groupAirplay,
          tweets: groupTweets,
          stats: {
            ...artist.stats,
            streams: groupStreamsTotal > 0 ? groupStreamsTotal : (artist.stats.streams || 0),
            sales: groupSalesTotal > 0 ? groupSalesTotal : (artist.stats.sales || 0)
          }
        };
      }
      return artist;
    }
    const soloSongs = (artist.songs || []).filter(s => s && (s.memberId === activeMember.id || s.artistName === activeMember.name));
    const soloReleasedSongs = soloSongs.filter(s => s.status === 'Released');
    const soloStreamsTotal = soloReleasedSongs.reduce((acc, s) => acc + (s.streams || 0) + (s.appleMusicStreams || 0) + (s.youtubeMusicStreams || 0), 0);
    const soloSingleSalesTotal = soloReleasedSongs.filter(s => s.releaseType === ReleaseType.SINGLE || s.wasSingle).reduce((acc, s) => acc + (s.sales || 0) + (s.itunesSales || 0), 0);
    const soloAlbumSalesTotal = soloReleasedSongs.filter(s => s.releaseType === ReleaseType.EP || s.releaseType === ReleaseType.ALBUM || s.releaseType === ReleaseType.DELUXE).reduce((acc, s) => acc + (s.sales || 0) + (s.itunesSales || 0), 0);
    const soloSalesTotal = soloSingleSalesTotal + soloAlbumSalesTotal;

    const soloMonthlyListeners = soloReleasedSongs.length > 0 ? (activeMember.soloMonthlyListeners || 0) : 0;
    const soloFollowers = activeMember.soloFollowers || 0;
    const activeMemberName = String(activeMember.name || 'Member');
    const activeMemberLower = activeMemberName.toLowerCase();
    const activeMemberHandle = activeMemberLower.replace(/\s+/g, '');
    const groupNameLower = String(artist.name || '').toLowerCase();
    const groupHandleLower = groupNameLower.replace(/\s+/g, '');

    return {
      ...artist,
      name: activeMemberName,
      groupType: 'Solo',
      members: [activeMemberName],
      groupMembers: artist.groupMembers,
      activeMemberPerspectiveId: activeMember.id,
      profilePic: activeMember.avatar || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=500",
      headerPic: activeMember.headerPic || artist.headerPic,
      stats: {
        ...artist.stats,
        money: activeMember.soloMoney || 10000,
        followers: soloFollowers,
        monthlyListeners: soloMonthlyListeners,
        appleMusicMonthlyListeners: Math.floor(soloMonthlyListeners * 0.4),
        amazonMusicMonthlyListeners: Math.floor(soloMonthlyListeners * 0.2),
        youtubeMusicMonthlyListeners: Math.floor(soloMonthlyListeners * 0.3),
        soundCloudMonthlyListeners: Math.floor(soloMonthlyListeners * 0.15),
        streams: soloStreamsTotal,
        sales: soloSalesTotal,
        youtubeSubscribers: activeMember.youtubeSubscribers ?? Math.floor(soloFollowers * 0.4),
        tiktokFollowers: activeMember.tiktokFollowers ?? Math.floor(soloFollowers * 0.6),
        tiktokLikes: activeMember.tiktokLikes ?? Math.floor(soloFollowers * 3.5),
        twitterFollowers: activeMember.twitterFollowers ?? Math.floor(soloFollowers * 0.5),
        twitterFollowing: 0,
        instagramFollowers: activeMember.instagramFollowers ?? Math.floor(soloFollowers * 0.8),
        instagramFollowing: 0,
        snapchatFollowers: activeMember.snapchatFollowers ?? Math.floor(soloFollowers * 0.25),
        snapchatDailyRevenue: 0,
      },
      songs: soloSongs,
      tours: [],
      merch: (artist.merch || []).filter(m => m && (!m.projectId || soloSongs.some(s => s.id === m.projectId || s.projectTitle === m.projectId))),
      activeAirplay: (artist.activeAirplay || []).filter(a => a && soloSongs.some(s => s.id === a.songId)),
      grammyHistory: (artist.grammyHistory || []).filter(g => g && soloSongs.some(s => s.title === g.workTitle || s.projectTitle === g.workTitle)),
      vmaHistory: (artist.vmaHistory || []).filter(v => v && soloSongs.some(s => s.title === v.workTitle || s.projectTitle === v.workTitle)),
      bbmaHistory: (artist.bbmaHistory || []).filter(b => b && soloSongs.some(s => s.title === b.workTitle || s.projectTitle === b.workTitle)),
      licensedSongs: (artist.licensedSongs || []).filter(ls => ls && soloSongs.some(s => s.id === ls.songId)),
      completedFilms: (artist.completedFilms || []).filter(f => f && (!f.leadSongId || soloSongs.some(s => s.id === f.leadSongId))),
      hollywoodHistory: (artist.hollywoodHistory || []).filter(h => h && soloSongs.some(s => s.title === h.movieTitle || s.projectTitle === h.movieTitle)),
      tweets: (artist.tweets || []).filter(t => {
        if (!t || typeof t !== 'object') return false;
        const tId = t.id != null ? String(t.id) : '';
        const contentLower = String(t.content || '').toLowerCase();
        if (t.memberId) return t.memberId === activeMember.id;
        if (t.authorName && String(t.authorName).toLowerCase() === activeMemberLower) return true;
        if (t.authorHandle && String(t.authorHandle).toLowerCase() === activeMemberHandle) return true;
        if (soloSongs.some(s => {
          const titleLower = String(s.title || '').toLowerCase();
          return (tId && s.id && tId.includes(String(s.id))) || (
            Boolean(titleLower) && (
              contentLower.includes(`“${titleLower}”`) ||
              contentLower.includes(`"${titleLower}"`) ||
              contentLower.includes(`'${titleLower}'`) ||
              contentLower.includes(`${titleLower} —`) ||
              contentLower.includes(`. ${titleLower}`)
            )
          );
        })) return true;
        if (activeMemberLower && contentLower.includes(activeMemberLower)) {
          const otherMember = (artist.groupMembers || []).some(m => m && m.id !== activeMember.id && m.name && contentLower.includes(String(m.name).toLowerCase()) && !contentLower.includes(activeMemberLower));
          return !otherMember;
        }
        // General industry tweets that do not mention other members and are not group player/debut tweets
        const mentionsOtherMember = (artist.groupMembers || []).some(m => m && m.id !== activeMember.id && m.name && (String(m.name).toLowerCase() === String(t.authorName || '').toLowerCase() || contentLower.includes(String(m.name).toLowerCase())));
        const isGroupTweet = Boolean(
          (t.authorName === artist.name || (groupHandleLower && String(t.authorHandle || '').toLowerCase() === groupHandleLower)) ||
          (groupNameLower && contentLower.includes(groupNameLower))
        );
        return !mentionsOtherMember && !isGroupTweet && !t.memberId;
      }),
      instagramPosts: (artist.instagramPosts || []).filter(p => p && ((p.memberId && p.memberId === activeMember.id) || (!p.memberId && (p.authorName === activeMember.name || String(p.username || '').toLowerCase() === activeMemberHandle)))),
      instagramStories: (artist.instagramStories || []).filter(s => s && ((s.memberId && s.memberId === activeMember.id) || (!s.memberId && s.authorName === activeMember.name))),
      youtubeVideos: (artist.youtubeVideos || []).filter(v => {
        if (!v) return false;
        if (v.memberId && v.memberId !== activeMember.id) return false;
        if (v.memberId === activeMember.id) return true;
        if (soloSongs.some(s => s.id === v.songId)) return true;
        if (activeMemberLower && String(v.title || '').toLowerCase().includes(activeMemberLower)) return true;
        return false;
      }),
      youtubeShorts: (artist.youtubeShorts || []).filter(s => {
        if (!s) return false;
        if (s.memberId && s.memberId !== activeMember.id) return false;
        if (s.memberId === activeMember.id) return true;
        if (soloSongs.some(so => so.id === s.songId)) return true;
        if (activeMemberLower && String(s.title || '').toLowerCase().includes(activeMemberLower)) return true;
        return false;
      }),
      tiktokVideos: (artist.tiktokVideos || []).filter(t => t && ((t.memberId && t.memberId === activeMember.id) || soloSongs.some(s => s.id === t.songId))),
      emails: (artist.emails || []).filter(e => {
        if (!e) return false;
        const subj = String(e.subject || '');
        const body = String(e.content || '');
        return (e.memberId && e.memberId === activeMember.id) ||
          subj.includes(activeMemberName) ||
          body.includes(activeMemberName) ||
          (!body.includes(String(artist.name || '')) && !subj.includes(String(artist.name || '')));
      })
    };
  }, [artist, activeMember]);

  const handleUpdateArtistEffective = (updatedEffective: ArtistProfile) => {
    if (!activeMember) {
      if (artist.groupMembers && artist.groupMembers.length > 0) {
        const soloSongs = (artist.songs || []).filter(s => s && (s.memberId || (s.artistName && s.artistName !== artist.name)));
        const soloSongIds = new Set(soloSongs.map(s => s.id));
        const soloVideos = (artist.youtubeVideos || []).filter(v => v && (v.memberId || (v.songId && soloSongIds.has(v.songId))));
        const soloShorts = (artist.youtubeShorts || []).filter(s => s && (s.memberId || (s.songId && soloSongIds.has(s.songId))));
        const soloTiktoks = (artist.tiktokVideos || []).filter(t => t && (t.memberId || (t.songId && soloSongIds.has(t.songId))));
        const soloPosts = (artist.instagramPosts || []).filter(p => p && (p.memberId || (p.authorName && p.authorName !== artist.name)));
        const soloStories = (artist.instagramStories || []).filter(s => s && (s.memberId || (s.authorName && s.authorName !== artist.name)));
        const soloMerch = (artist.merch || []).filter(m => m && (m.memberId || (m.projectId && soloSongs.some(s => s.id === m.projectId || s.projectTitle === m.projectId))));
        const soloAirplay = (artist.activeAirplay || []).filter(a => a && soloSongIds.has(a.songId));
        const soloTweets = (artist.tweets || []).filter(t => t && (t.memberId || soloSongIds.has(t.id)));

        const updatedGroupSongs = (updatedEffective.songs || []).filter(s => s && !s.memberId && (!s.artistName || s.artistName === artist.name));
        const updatedGroupVideos = (updatedEffective.youtubeVideos || []).filter(v => v && !v.memberId && (!v.songId || !soloSongIds.has(v.songId)));
        const updatedGroupShorts = (updatedEffective.youtubeShorts || []).filter(s => s && !s.memberId && (!s.songId || !soloSongIds.has(s.songId)));
        const updatedGroupTiktoks = (updatedEffective.tiktokVideos || []).filter(t => t && !t.memberId && (!t.songId || !soloSongIds.has(t.songId)));
        const updatedGroupPosts = (updatedEffective.instagramPosts || []).filter(p => p && !p.memberId && (!p.authorName || p.authorName === artist.name));
        const updatedGroupStories = (updatedEffective.instagramStories || []).filter(s => s && !s.memberId && (!s.authorName || s.authorName === artist.name));
        const updatedGroupMerch = (updatedEffective.merch || []).filter(m => m && !m.memberId && (!m.projectId || !soloSongs.some(s => s.id === m.projectId || s.projectTitle === m.projectId)));
        const updatedGroupAirplay = (updatedEffective.activeAirplay || []).filter(a => a && !soloSongIds.has(a.songId));

        onUpdateArtist({
          ...updatedEffective,
          songs: [...updatedGroupSongs, ...soloSongs],
          youtubeVideos: [...updatedGroupVideos, ...soloVideos],
          youtubeShorts: [...updatedGroupShorts, ...soloShorts],
          tiktokVideos: [...updatedGroupTiktoks, ...soloTiktoks],
          instagramPosts: [...updatedGroupPosts, ...soloPosts],
          instagramStories: [...updatedGroupStories, ...soloStories],
          merch: [...updatedGroupMerch, ...soloMerch],
          activeAirplay: [...updatedGroupAirplay, ...soloAirplay],
          tweets: deduplicateTweets([...(updatedEffective.tweets || []), ...soloTweets])
        });
        return;
      }
      onUpdateArtist(updatedEffective);
      return;
    }

    const activeMemberName = String(activeMember.name || '');
    const activeMemberLower = activeMemberName.toLowerCase().replace(/\s/g, '');

    const updatedMembers = (artist.groupMembers || []).map(m => {
      if (m.id === activeMember.id) {
        return {
          ...m,
          name: updatedEffective.name || m.name,
          avatar: updatedEffective.profilePic || m.avatar,
          headerPic: updatedEffective.headerPic || m.headerPic,
          soloMoney: updatedEffective.stats.money ?? m.soloMoney,
          soloFollowers: updatedEffective.stats.followers ?? m.soloFollowers,
          soloMonthlyListeners: updatedEffective.stats.monthlyListeners ?? m.soloMonthlyListeners,
          instagramFollowers: updatedEffective.stats.instagramFollowers ?? m.instagramFollowers,
          twitterFollowers: updatedEffective.stats.twitterFollowers ?? m.twitterFollowers,
          tiktokFollowers: updatedEffective.stats.tiktokFollowers ?? m.tiktokFollowers,
          tiktokLikes: updatedEffective.stats.tiktokLikes ?? m.tiktokLikes,
          youtubeSubscribers: updatedEffective.stats.youtubeSubscribers ?? m.youtubeSubscribers,
          snapchatFollowers: updatedEffective.stats.snapchatFollowers ?? m.snapchatFollowers,
        };
      }
      return m;
    });

    const otherSongs = (artist.songs || []).filter(s => s && s.memberId !== activeMember.id && s.artistName !== activeMember.name);
    const memberUpdatedSongs = (updatedEffective.songs || []).map(s => ({
      ...s,
      memberId: s.memberId || activeMember.id,
      artistName: s.artistName || activeMember.name
    }));

    const otherMerch = (artist.merch || []).filter(m => m && m.projectId && !memberUpdatedSongs.some(s => s.id === m.projectId || s.projectTitle === m.projectId));
    const memberMerch = updatedEffective.merch || [];

    const otherTours = (artist.tours || []).filter(t => t && !String(t.name || '').includes(activeMemberName));
    const memberTours = updatedEffective.tours || [];

    const otherInstagramPosts = (artist.instagramPosts || []).filter(p => p && p.memberId !== activeMember.id && p.authorName !== activeMember.name && String(p.username || '').toLowerCase() !== activeMemberLower);
    const memberInstagramPosts = (updatedEffective.instagramPosts || []).map(p => ({ ...p, memberId: p.memberId || activeMember.id, authorName: p.authorName || activeMember.name }));

    const otherInstagramStories = (artist.instagramStories || []).filter(s => s && s.memberId !== activeMember.id && s.authorName !== activeMember.name);
    const memberInstagramStories = (updatedEffective.instagramStories || []).map(s => ({ ...s, memberId: s.memberId || activeMember.id, authorName: s.authorName || activeMember.name }));

    const otherSnapchatStories = (artist.snapchatStories || []).filter(s => s && s.memberId !== activeMember.id && s.authorName !== activeMember.name);
    const memberSnapchatStories = (updatedEffective.snapchatStories || []).map(s => ({ ...s, memberId: s.memberId || activeMember.id, authorName: s.authorName || activeMember.name }));

    const otherTweets = (artist.tweets || []).filter(t => t && t.memberId !== activeMember.id && t.authorName !== activeMember.name && !String(t.content || '').includes(activeMemberName));
    const memberTweets = (updatedEffective.tweets || []).map(t => {
      if (t.isPlayerTweet) {
        return { ...t, memberId: t.memberId || activeMember.id, authorName: t.authorName || activeMember.name };
      }
      return t;
    });

    const otherYoutubeVideos = (artist.youtubeVideos || []).filter(v => v && v.memberId !== activeMember.id && !memberUpdatedSongs.some(s => s.id === v.songId));
    const memberYoutubeVideos = (updatedEffective.youtubeVideos || []).map(v => ({ ...v, memberId: v.memberId || activeMember.id }));

    const otherTiktokVideos = (artist.tiktokVideos || []).filter(t => t && t.memberId !== activeMember.id && !memberUpdatedSongs.some(s => s.id === t.songId));
    const memberTiktokVideos = (updatedEffective.tiktokVideos || []).map(t => ({ ...t, memberId: t.memberId || activeMember.id }));

    const currentMember = (artist.groupMembers || []).find(m => m.id === activeMember.id);
    const prevSoloFol = currentMember?.soloFollowers ?? (artist.stats.followers || 0);
    const newSoloFol = updatedEffective.stats.followers ?? prevSoloFol;
    const folDiff = Math.max(0, newSoloFol - prevSoloFol);

    const prevIg = currentMember?.instagramFollowers ?? 0;
    const newIg = updatedEffective.stats.instagramFollowers ?? prevIg;
    const igDiff = Math.max(0, newIg - prevIg);

    const prevTw = currentMember?.twitterFollowers ?? 0;
    const newTw = updatedEffective.stats.twitterFollowers ?? prevTw;
    const twDiff = Math.max(0, newTw - prevTw);

    const prevTt = currentMember?.tiktokFollowers ?? 0;
    const newTt = updatedEffective.stats.tiktokFollowers ?? prevTt;
    const ttDiff = Math.max(0, newTt - prevTt);

    onUpdateArtist({
      ...artist,
      activeMemberPerspectiveId: updatedEffective.activeMemberPerspectiveId !== undefined ? updatedEffective.activeMemberPerspectiveId : artist.activeMemberPerspectiveId,
      stats: artist.stats,
      groupMembers: updatedMembers,
      songs: [...otherSongs, ...memberUpdatedSongs],
      merch: [...otherMerch, ...memberMerch],
      tours: [...otherTours, ...memberTours],
      brandDeals: updatedEffective.brandDeals || artist.brandDeals,
      activeAirplay: updatedEffective.activeAirplay || artist.activeAirplay,
      activeBoosts: updatedEffective.activeBoosts || artist.activeBoosts,
      tweets: [...memberTweets, ...otherTweets],
      instagramPosts: [...memberInstagramPosts, ...otherInstagramPosts],
      instagramStories: [...memberInstagramStories, ...otherInstagramStories],
      snapchatStories: [...memberSnapchatStories, ...otherSnapchatStories],
      snapchatBio: updatedEffective.snapchatBio ?? artist.snapchatBio,
      snapchatProfilePic: updatedEffective.snapchatProfilePic ?? artist.snapchatProfilePic,
      snapchatRevenueHistory: updatedEffective.snapchatRevenueHistory || artist.snapchatRevenueHistory,
      emails: updatedEffective.emails || artist.emails,
      patreonData: updatedEffective.patreonData || artist.patreonData,
      countryPopularity: updatedEffective.countryPopularity || artist.countryPopularity,
      radioStationRelationships: updatedEffective.radioStationRelationships || artist.radioStationRelationships,
      corporateRadioDeals: updatedEffective.corporateRadioDeals || artist.corporateRadioDeals,
      playlistPlacements: updatedEffective.playlistPlacements || artist.playlistPlacements,
      grammySubmissions: updatedEffective.grammySubmissions || artist.grammySubmissions,
      vmaSubmissions: updatedEffective.vmaSubmissions || artist.vmaSubmissions,
      bbmaSubmissions: updatedEffective.bbmaSubmissions || artist.bbmaSubmissions,
      licensedSongs: updatedEffective.licensedSongs || artist.licensedSongs,
      youtubeVideos: [...memberYoutubeVideos, ...otherYoutubeVideos],
      youtubeBio: updatedEffective.youtubeBio ?? artist.youtubeBio,
      youtubeProfilePic: updatedEffective.youtubeProfilePic ?? artist.youtubeProfilePic,
      youtubeHeaderPic: updatedEffective.youtubeHeaderPic ?? artist.youtubeHeaderPic,
      tiktokVideos: [...memberTiktokVideos, ...otherTiktokVideos],
      tiktokSounds: updatedEffective.tiktokSounds || artist.tiktokSounds,
      aotyUserReviews: updatedEffective.aotyUserReviews || artist.aotyUserReviews,
      aotyReviewVotes: updatedEffective.aotyReviewVotes || artist.aotyReviewVotes,
      fashionHistory: updatedEffective.fashionHistory || artist.fashionHistory,
      festivalHistory: updatedEffective.festivalHistory || artist.festivalHistory,
      bookedFestivals: updatedEffective.bookedFestivals || artist.bookedFestivals,
    });
  };

  const catalogSongs = useMemo(() => {
    if (activeMember) {
      return (artist.songs || []).filter(s => s.memberId === activeMember.id || s.artistName === activeMember.name);
    }
    return (artist.songs || []).filter(s => !s.memberId || s.memberId === '' || s.artistName === artist.name);
  }, [artist.songs, activeMember, artist.name]);

  const displayName = activeMember ? activeMember.name : artist.name;
  const displayProfilePic = activeMember ? (activeMember.avatar || artist.profilePic) : artist.profilePic;
  const displayHeaderPic = activeMember ? (activeMember.headerPic || artist.headerPic) : artist.headerPic;
  const displayMoney = activeMember ? (activeMember.soloMoney || 10000) : artist.stats.money;
  const displayFollowers = activeMember
    ? (
        (activeMember.soloFollowers || 0) +
        (activeMember.instagramFollowers || 0) +
        (activeMember.twitterFollowers || 0) +
        (activeMember.tiktokFollowers || 0) +
        (activeMember.youtubeSubscribers || 0)
      )
    : totalAllFollowers;
  const displayStreams = activeMember ? (effectiveArtist.stats.streams || 0) : totalStreams;
  const displaySingleSales = activeMember ? (effectiveArtist.songs || []).filter(s => s.status === 'Released' && (s.releaseType === ReleaseType.SINGLE || s.wasSingle)).reduce((acc, s) => acc + (s.sales || 0) + (s.itunesSales || 0), 0) : totalSingleSales;
  const displayAlbumSales = activeMember ? (effectiveArtist.songs || []).filter(s => s.status === 'Released' && isAlbumReleaseType(s.releaseType)).reduce((acc, s) => acc + (s.sales || 0) + (s.itunesSales || 0), 0) : totalAlbumSales;
  const displayMonthlyListeners = activeMember ? effectiveArtist.stats.monthlyListeners : artist.stats.monthlyListeners;

  // Grammy Ceremony Logic
  const isCeremonyDay = artist.currentMonth === 1 && artist.currentDay === 2;
  const ceremonyFinished = artist.grammyCeremonyCompletedYear === artist.currentYear;
  const currentYearNoms = useMemo(() => {
    return (effectiveArtist.grammyHistory || []).filter(h => h.year === artist.currentYear && !h.isWinner);
  }, [effectiveArtist.grammyHistory, artist.currentYear]);

  const handleCeremonyFinish = (winners: GrammyNomination[]) => {
    // Persistent state handled in finishCeremony via onUpdateArtist
  };

  // VMA Ceremony Logic
  const isVmaCeremonyDay = artist.currentMonth === 8 && artist.currentDay === 12;
  const vmaCeremonyFinished = artist.vmaCeremonyCompletedYear === artist.currentYear;
  const currentYearVmaNoms = useMemo(() => {
    return (effectiveArtist.vmaHistory || []).filter(h => h.year === artist.currentYear && !h.isWinner);
  }, [effectiveArtist.vmaHistory, artist.currentYear]);

  const handleVmaCeremonyFinish = (winners: any[]) => {
    // Persistent state handled in finishCeremony via onUpdateArtist
  };

  // BBMA Ceremony Logic
  const isBbmaCeremonyDay = artist.currentMonth === 4 && artist.currentDay === 15; // May 15th
  const bbmaCeremonyFinished = artist.bbmaCeremonyCompletedYear === artist.currentYear;
  const currentYearBbmaNoms = useMemo(() => {
    return (effectiveArtist.bbmaHistory || []).filter(h => h.year === artist.currentYear && !h.isWinner);
  }, [effectiveArtist.bbmaHistory, artist.currentYear]);

  const handleBbmaCeremonyFinish = (winners: any[]) => {
    // Persistent state handled in ceremony via onUpdateArtist
  };

  // List of existing released projects for Deluxe selection
  const releasedProjects = useMemo(() => {
    const projects: Record<string, { title: string, cover: string | null, releaseDate: any, count: number }> = {};
    (effectiveArtist.songs || []).forEach(s => {
      if (s.status === 'Released' && (s.releaseType === ReleaseType.EP || s.releaseType === ReleaseType.ALBUM) && s.projectTitle && !s.wasSingle) {
        if (!projects[s.projectTitle]) {
          projects[s.projectTitle] = {
            title: s.projectTitle,
            cover: s.coverArt,
            releaseDate: s.releaseDate,
            count: 0
          };
        }
        projects[s.projectTitle].count++;
      }
    });
    return Object.values(projects).filter(p => p.count > 1);
  }, [effectiveArtist.songs]);

  // List of existing scheduled projects to allow easily adding singles/tracks to them
  const scheduledProjects = useMemo(() => {
    const projects: Record<string, { title: string, cover: string | null, releaseDate: any, type: ReleaseType, songs: typeof artist.songs }> = {};
    (effectiveArtist.songs || []).forEach(s => {
      if (s.status === 'Scheduled' && (s.releaseType === ReleaseType.EP || s.releaseType === ReleaseType.ALBUM || s.releaseType === ReleaseType.COLLAB_ALBUM || s.releaseType === ReleaseType.MIXTAPE || s.releaseType === ReleaseType.DELUXE) && s.projectTitle && !s.wasSingle) {
        if (!projects[s.projectTitle]) {
          projects[s.projectTitle] = {
            title: s.projectTitle,
            cover: s.coverArt,
            releaseDate: s.releaseDate,
            type: s.releaseType,
            songs: []
          };
        }
        projects[s.projectTitle].songs.push(s);
      }
    });
    return Object.values(projects).filter(p => p.songs.length > 1);
  }, [effectiveArtist.songs]);

  // List of unique projects with eligible tracks for Album / EP Single (both Released, Scheduled, and Recorded projects)
  const projectsWithEligibleSongs = useMemo(() => {
    const map: Record<string, { title: string, cover: string | null, isScheduled?: boolean, releaseDate?: any, songs: typeof artist.songs, type?: ReleaseType }> = {};
    (effectiveArtist.songs || []).forEach(s => {
      if ((s.status === 'Released' || s.status === 'Scheduled' || s.status === 'Recorded') && !s.wasSingle && s.releaseType !== ReleaseType.SINGLE && (s.releaseType === ReleaseType.ALBUM || s.releaseType === ReleaseType.EP || s.releaseType === ReleaseType.DELUXE || !s.releaseType) && s.projectTitle) {
        if (!map[s.projectTitle]) {
          map[s.projectTitle] = {
            title: s.projectTitle,
            cover: s.coverArt,
            isScheduled: s.status === 'Scheduled',
            releaseDate: s.releaseDate,
            songs: [],
            type: s.releaseType || ReleaseType.ALBUM
          };
        }
        if (s.status === 'Scheduled') {
          map[s.projectTitle].isScheduled = true;
        }
        if (s.releaseType === ReleaseType.EP) {
          map[s.projectTitle].type = ReleaseType.EP;
        }
        map[s.projectTitle].songs.push(s);
      }
    });
    return Object.values(map).filter(p => p.songs.length >= 1);
  }, [effectiveArtist.songs]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>, type: 'profile' | 'header' | 'cover' | 'projectCover') => {
    const file = e.target.files?.[0];
    if (file) {
      compressImageFile(file, 600, 0.82).then(result => {
        if (!result) return;
        if (type === 'cover') {
          setNewTrack(prev => ({ ...prev, coverArt: result }));
        } else if (type === 'projectCover') {
          setReleaseConfig(prev => ({ ...prev, projectCover: result }));
        } else {
          if (activeMember) {
            const updatedGroupMembers = (artist.groupMembers || []).map(m => {
              if (m.id === activeMember.id) {
                return {
                  ...m,
                  avatar: type === 'profile' ? result : m.avatar,
                  headerPic: type === 'header' ? result : m.headerPic
                };
              }
              return m;
            });
            onUpdateArtist({
              ...artist,
              groupMembers: updatedGroupMembers
            });
          } else {
            onUpdateArtist({
              ...artist,
              [type === 'profile' ? 'profilePic' : 'headerPic']: result
            });
          }
        }
      });
    }
    e.target.value = '';
  };

  const handleRecordSong = () => {
    if (!newTrack.title.trim()) return;
    const availableFunds = activeMember ? activeMember.soloMoney : artist.stats.money;
    if (availableFunds < totalStudioRecordingCost) return;
    setIsRecording(true);
    
    setTimeout(() => {
      const prodTier: ProductionTier = selectedStudioTier === 'TopTier' ? 'Master' : selectedStudioTier === 'Indie' ? 'Commercial' : 'Lo-Fi';
      const qualityScore = selectedStudioTier === 'TopTier' ? 95 : selectedStudioTier === 'Indie' ? 82 : 68;

      const newSong: Song = {
        id: Math.random().toString(36).substring(2, 11) + Date.now().toString(36),
        title: newTrack.title,
        artistName: activeMember ? activeMember.name : artist.name,
        memberId: activeMember ? activeMember.id : undefined,
        duration: newTrack.duration,
        genre: newTrack.genre,
        coverArt: newTrack.coverArt,
        originalCoverArt: newTrack.coverArt, 
        status: 'Recorded',
        releaseDate: null,
        streams: 0,
        appleMusicStreams: 0,
        youtubeMusicStreams: 0,
        amazonMusicStreams: 0,
        soundCloudStreams: 0,
        sales: 0,
        radioSpins: 0,
        releaseType: ReleaseType.SINGLE,
        dailyStreamGains: [],
        dailyAppleMusicStreamGains: [],
        dailyYoutubeMusicStreamGains: [],
        dailyAmazonMusicStreamGains: [],
        dailySoundCloudStreamGains: [],
        dailySalesGains: [],
        monthlyListeners: 0,
        wasSingle: false,
        featuredArtists: newTrack.featuredArtists,
        studioTier: selectedStudioTier,
        lyricDepth: selectedLyricDepth,
        productionTier: prodTier,
        recordingCost: totalStudioRecordingCost,
        quality: qualityScore
      };

      if (activeMember) {
        const updatedMembers = (artist.groupMembers || []).map(m => 
          m.id === activeMember.id ? { ...m, soloMoney: Math.max(0, m.soloMoney - totalStudioRecordingCost) } : m
        );
        onUpdateArtist({
          ...artist,
          groupMembers: updatedMembers,
          songs: [...artist.songs, newSong]
        });
      } else {
        onUpdateArtist({
          ...artist,
          songs: [...artist.songs, newSong],
          stats: {
            ...artist.stats,
            money: artist.stats.money - totalStudioRecordingCost 
          }
        });
      }
      setIsRecording(false);
      setNewTrack({
        title: '',
        duration: '3:00',
        genre: artist.mainGenre,
        coverArt: null,
        featuredArtists: []
      });
      setActiveTab('dashboard');
    }, 1500);
  };

  const handleGuestCoverUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      compressImageFile(file, 600, 0.82).then(result => {
        if (result) {
          setGuestFeatureCoverArt(result);
        }
      });
    }
    e.target.value = '';
  };

  const handleRecordGuestFeature = (launchImmediately: boolean = false, scheduleDate?: { day: number; month: number; year: number }) => {
    if (!guestFeatureLeadArtist.trim() || !guestFeatureSongName.trim()) {
      return;
    }
    if (guestFeatureFormat === 'Album' && !guestFeatureAlbumTitle.trim()) {
      return;
    }

    const isToday = launchImmediately || (scheduleDate && scheduleDate.day === artist.currentDay && scheduleDate.month === artist.currentMonth && scheduleDate.year === artist.currentYear);
    const isScheduled = !isToday && Boolean(scheduleDate);

    setIsRecordingGuestFeature(true);
    setTimeout(() => {
      const leadArtist = guestFeatureLeadArtist.trim();
      const leadHandle = leadArtist.replace(/\s+/g, '').toLowerCase();
      const songTitle = guestFeatureSongName.trim();
      const isAlbum = guestFeatureFormat === 'Album';
      const albumTitle = isAlbum ? guestFeatureAlbumTitle.trim() : undefined;
      const fallbackCover = "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=600&auto=format&fit=crop&q=80";
      const finalCover = guestFeatureCoverArt || fallbackCover;

      const finalRelDate = isToday
        ? { day: artist.currentDay, month: artist.currentMonth, year: artist.currentYear }
        : isScheduled
        ? scheduleDate!
        : null;

      const newSong: Song = {
        id: `feat-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
        title: songTitle,
        artistName: leadArtist,
        primaryArtist: leadArtist,
        isPlayerFeature: true,
        featureReleaseFormat: guestFeatureFormat,
        featureAlbumTitle: albumTitle,
        projectTitle: albumTitle,
        duration: guestFeatureDuration || '3:15',
        genre: guestFeatureGenre,
        coverArt: finalCover,
        originalCoverArt: finalCover,
        status: isToday ? 'Released' : isScheduled ? 'Scheduled' : 'Recorded',
        releaseDate: finalRelDate,
        originalReleaseDate: finalRelDate,
        wasSingle: guestFeatureFormat === 'Single',
        releaseType: guestFeatureFormat === 'Single' ? ReleaseType.SINGLE : ReleaseType.ALBUM,
        streams: 0,
        appleMusicStreams: 0,
        youtubeMusicStreams: 0,
        amazonMusicStreams: 0,
        soundCloudStreams: 0,
        sales: 0,
        radioSpins: 0,
        dailyStreamGains: [],
        dailyAppleMusicStreamGains: [],
        dailyYoutubeMusicStreamGains: [],
        dailyAmazonMusicStreamGains: [],
        dailySoundCloudStreamGains: [],
        dailySalesGains: [],
        monthlyListeners: 0,
        featuredArtists: [artist.name],
        quality: 95
      };

      let newTweets = [...(artist.tweets || [])];
      if (isToday) {
        const chartDataContent = isAlbum
          ? `OUT NOW: "${songTitle}" by ${leadArtist} featuring ${artist.name} is officially out as part of ${leadArtist}'s new album '${albumTitle}' (@${leadHandle}).`
          : `OUT NOW: "${songTitle}" by ${leadArtist} featuring ${artist.name} is out now on all streaming platforms (@${leadHandle}).`;

        const popBaseContent = isAlbum
          ? `OUT NOW: "${songTitle}" by ${leadArtist} featuring ${artist.name} from the new album '${albumTitle}'!`
          : `"${songTitle}" by ${leadArtist} featuring ${artist.name} has officially been released.`;

        const playerContent = isAlbum
          ? `Honored to be featured on @${leadHandle}'s new album '${albumTitle}' on the track "${songTitle}"! Out now on all platforms 💿✨`
          : `Excited to be featured on "${songTitle}" with @${leadHandle}! Out now everywhere 🎶🔥`;

        const cdTweet: Tweet = {
          id: `cd-feat-release-${Date.now()}`,
          authorHandle: 'chartdata',
          authorName: 'chart data',
          authorAvatar: CHART_DATA_AVATAR,
          content: chartDataContent,
          timestamp: 'Just now',
          likes: Math.floor(Math.random() * 8000) + 4000,
          retweets: Math.floor(Math.random() * 2000) + 800,
          replies: Math.floor(Math.random() * 500) + 200,
          views: Math.floor(Math.random() * 180000) + 80000,
          isVerified: true,
          media: finalCover,
          headerMedia: displayProfilePic
        };

        const pbTweet: Tweet = {
          id: `pb-feat-release-${Date.now() + 1}`,
          authorHandle: 'PopBase',
          authorName: 'Pop Base',
          authorAvatar: POP_BASE_AVATAR,
          content: popBaseContent,
          timestamp: 'Just now',
          likes: Math.floor(Math.random() * 9500) + 5000,
          retweets: Math.floor(Math.random() * 2500) + 1000,
          replies: Math.floor(Math.random() * 600) + 250,
          views: Math.floor(Math.random() * 220000) + 90000,
          isVerified: true,
          media: finalCover,
          headerMedia: displayProfilePic
        };

        const plTweet: Tweet = {
          id: `player-feat-release-${Date.now() + 2}`,
          authorHandle: artist.name.replace(/\s+/g, '').toLowerCase(),
          authorName: artist.name,
          authorAvatar: artist.profilePic,
          content: playerContent,
          timestamp: 'Just now',
          likes: Math.floor((artist.stats?.followers || 5000) * 0.05 + 1500),
          retweets: Math.floor((artist.stats?.followers || 5000) * 0.015 + 450),
          replies: Math.floor((artist.stats?.followers || 5000) * 0.008 + 180),
          views: Math.floor((artist.stats?.followers || 5000) * 0.5 + 15000),
          isVerified: true,
          media: finalCover,
          headerMedia: displayProfilePic,
          isPlayerTweet: true,
          postedDay: (artist.currentYear * 365) + (artist.currentMonth * 30) + artist.currentDay
        };

        newTweets = [cdTweet, pbTweet, plTweet, ...newTweets];
      } else if (isScheduled && scheduleDate) {
        const dateObj = new Date(scheduleDate.year, scheduleDate.month, scheduleDate.day);
        let weekday = 'Friday';
        try {
          if (!isNaN(dateObj.getTime())) {
            weekday = new Intl.DateTimeFormat('en-US', { weekday: 'long' }).format(dateObj);
          }
        } catch {
          weekday = 'Friday';
        }

        const chartDataContent = isAlbum
          ? `${leadArtist} announces that ${artist.name} will be featured on their upcoming album '${albumTitle}' with the track "${songTitle}" (@${leadHandle}).`
          : `"${songTitle}" by ${leadArtist} featuring ${artist.name} will be released this ${weekday}, ${MONTHS[scheduleDate.month]} ${scheduleDate.day} (@${leadHandle}).`;

        const popBaseContent = isAlbum
          ? `${artist.name} is confirmed to be featured on ${leadArtist}'s upcoming album '${albumTitle}' on the track "${songTitle}"!`
          : `${leadArtist} announces new single "${songTitle}" featuring ${artist.name}, dropping this ${weekday}!`;

        const playerContent = isAlbum
          ? `Honored to be featured on @${leadHandle}'s upcoming album '${albumTitle}' on the track "${songTitle}"! Can’t wait for you all to hear it 💿✨`
          : `Excited to be featured on "${songTitle}" with @${leadHandle}! Dropping this ${weekday}, ${MONTHS[scheduleDate.month]} ${scheduleDate.day} 🎶🔥`;

        const cdTweet: Tweet = {
          id: `cd-feat-sched-${Date.now()}`,
          authorHandle: 'chartdata',
          authorName: 'chart data',
          authorAvatar: CHART_DATA_AVATAR,
          content: chartDataContent,
          timestamp: 'Just now',
          likes: Math.floor(Math.random() * 8000) + 4000,
          retweets: Math.floor(Math.random() * 2000) + 800,
          replies: Math.floor(Math.random() * 500) + 200,
          views: Math.floor(Math.random() * 180000) + 80000,
          isVerified: true,
          media: finalCover,
          headerMedia: displayProfilePic
        };

        const pbTweet: Tweet = {
          id: `pb-feat-sched-${Date.now() + 1}`,
          authorHandle: 'PopBase',
          authorName: 'Pop Base',
          authorAvatar: POP_BASE_AVATAR,
          content: popBaseContent,
          timestamp: 'Just now',
          likes: Math.floor(Math.random() * 9500) + 5000,
          retweets: Math.floor(Math.random() * 2500) + 1000,
          replies: Math.floor(Math.random() * 600) + 250,
          views: Math.floor(Math.random() * 220000) + 90000,
          isVerified: true,
          media: finalCover,
          headerMedia: displayProfilePic
        };

        const plTweet: Tweet = {
          id: `player-feat-sched-${Date.now() + 2}`,
          authorHandle: artist.name.replace(/\s+/g, '').toLowerCase(),
          authorName: artist.name,
          authorAvatar: artist.profilePic,
          content: playerContent,
          timestamp: 'Just now',
          likes: Math.floor((artist.stats?.followers || 5000) * 0.05 + 1500),
          retweets: Math.floor((artist.stats?.followers || 5000) * 0.015 + 450),
          replies: Math.floor((artist.stats?.followers || 5000) * 0.008 + 180),
          views: Math.floor((artist.stats?.followers || 5000) * 0.5 + 15000),
          isVerified: true,
          media: finalCover,
          headerMedia: displayProfilePic,
          isPlayerTweet: true,
          postedDay: (artist.currentYear * 365) + (artist.currentMonth * 30) + artist.currentDay
        };

        newTweets = [cdTweet, pbTweet, plTweet, ...newTweets];
      }

      onUpdateArtist({
        ...artist,
        songs: [...artist.songs, newSong],
        tweets: newTweets
      });

      setIsRecordingGuestFeature(false);
      setGuestFeatureSongName('');
      setGuestFeatureLeadArtist('');
      setGuestFeatureAlbumTitle('');
      setGuestFeatureCoverArt(null);

      if (isToday) {
        setSaveFileToast('Guest Feature dropped today! Check X / Twitter for release tweets.');
        setActiveTab('dashboard');
      } else if (isScheduled) {
        setSaveFileToast('Guest Feature scheduled! Announcement tweets published on X / Twitter.');
        setActiveTab('dashboard');
      } else {
        setSaveFileToast('Guest Feature recorded! Go to the Release tab to schedule or release it.');
      }
      setTimeout(() => setSaveFileToast(null), 4000);
    }, 600);
  };

  const handleReleaseRecordedGuestFeature = (songId: string, day: number, month: number, year: number) => {
    const song = artist.songs.find(s => s.id === songId);
    if (!song) return;

    const leadArtist = song.primaryArtist || song.artistName || 'Artist';
    const leadHandle = leadArtist.replace(/\s+/g, '').toLowerCase();
    const isAlbum = song.featureReleaseFormat === 'Album' || Boolean(song.featureAlbumTitle);
    const albumName = song.featureAlbumTitle || 'their album';
    const isToday = day === artist.currentDay && month === artist.currentMonth && year === artist.currentYear;
    const cover = song.originalCoverArt || song.coverArt;

    const dateObj = new Date(year, month, day);
    let weekday = 'Friday';
    try {
      if (!isNaN(dateObj.getTime())) {
        weekday = new Intl.DateTimeFormat('en-US', { weekday: 'long' }).format(dateObj);
      }
    } catch {
      weekday = 'Friday';
    }

    const chartDataContent = isToday
      ? (isAlbum
          ? `OUT NOW: "${song.title}" by ${leadArtist} featuring ${artist.name} is officially out as part of ${leadArtist}'s new album '${albumName}' (@${leadHandle}).`
          : `OUT NOW: "${song.title}" by ${leadArtist} featuring ${artist.name} is out now on all streaming platforms (@${leadHandle}).`)
      : (isAlbum
          ? `${leadArtist} announces that ${artist.name} will be featured on their upcoming album '${albumName}' with the track "${song.title}" (@${leadHandle}).`
          : `"${song.title}" by ${leadArtist} featuring ${artist.name} will be released this ${weekday}, ${MONTHS[month]} ${day} (@${leadHandle}).`);

    const popBaseContent = isToday
      ? (isAlbum
          ? `OUT NOW: "${song.title}" by ${leadArtist} featuring ${artist.name} from the new album '${albumName}'!`
          : `"${song.title}" by ${leadArtist} featuring ${artist.name} has officially been released.`)
      : (isAlbum
          ? `${artist.name} is confirmed to be featured on ${leadArtist}'s upcoming album '${albumName}' on the track "${song.title}"!`
          : `${leadArtist} announces new single "${song.title}" featuring ${artist.name}, dropping this ${weekday}!`);

    const playerContent = isToday
      ? (isAlbum
          ? `Honored to be featured on @${leadHandle}'s new album '${albumName}' on "${song.title}"! Out now everywhere 💿✨`
          : `Excited to be featured on "${song.title}" with @${leadHandle}! Out now everywhere 🎶🔥`)
      : (isAlbum
          ? `Honored to be featured on @${leadHandle}'s upcoming album '${albumName}' on the track "${song.title}"! Can’t wait for you all to hear it 💿✨`
          : `Excited to be featured on "${song.title}" with @${leadHandle}! Dropping this ${weekday}, ${MONTHS[month]} ${day} 🎶🔥`);

    const cdTweet: Tweet = {
      id: `cd-feat-sched-${Date.now()}`,
      authorHandle: 'chartdata',
      authorName: 'chart data',
      authorAvatar: CHART_DATA_AVATAR,
      content: chartDataContent,
      timestamp: 'Just now',
      likes: Math.floor(Math.random() * 8000) + 4000,
      retweets: Math.floor(Math.random() * 2000) + 800,
      replies: Math.floor(Math.random() * 500) + 200,
      views: Math.floor(Math.random() * 180000) + 80000,
      isVerified: true,
      media: cover,
      headerMedia: displayProfilePic
    };

    const pbTweet: Tweet = {
      id: `pb-feat-sched-${Date.now() + 1}`,
      authorHandle: 'PopBase',
      authorName: 'Pop Base',
      authorAvatar: POP_BASE_AVATAR,
      content: popBaseContent,
      timestamp: 'Just now',
      likes: Math.floor(Math.random() * 9500) + 5000,
      retweets: Math.floor(Math.random() * 2500) + 1000,
      replies: Math.floor(Math.random() * 600) + 250,
      views: Math.floor(Math.random() * 220000) + 90000,
      isVerified: true,
      media: cover,
      headerMedia: displayProfilePic
    };

    const plTweet: Tweet = {
      id: `player-feat-sched-${Date.now() + 2}`,
      authorHandle: artist.name.replace(/\s+/g, '').toLowerCase(),
      authorName: artist.name,
      authorAvatar: artist.profilePic,
      content: playerContent,
      timestamp: 'Just now',
      likes: Math.floor((artist.stats?.followers || 5000) * 0.05 + 1500),
      retweets: Math.floor((artist.stats?.followers || 5000) * 0.015 + 450),
      replies: Math.floor((artist.stats?.followers || 5000) * 0.008 + 180),
      views: Math.floor((artist.stats?.followers || 5000) * 0.5 + 15000),
      isVerified: true,
      media: cover,
      headerMedia: displayProfilePic,
      isPlayerTweet: true,
      postedDay: (artist.currentYear * 365) + (artist.currentMonth * 30) + artist.currentDay
    };

    const updatedSongs = artist.songs.map(s => {
      if (s.id === songId) {
        return {
          ...s,
          status: isToday ? ('Released' as const) : ('Scheduled' as const),
          releaseDate: { day, month, year },
          originalReleaseDate: s.originalReleaseDate || { day, month, year }
        };
      }
      return s;
    });

    onUpdateArtist({
      ...artist,
      songs: updatedSongs,
      tweets: [cdTweet, pbTweet, plTweet, ...(artist.tweets || [])]
    });

    setSaveFileToast(isToday ? 'Guest Feature released today!' : 'Guest Feature scheduled successfully!');
    setTimeout(() => setSaveFileToast(null), 3500);
    setSelectedGuestFeatureSongId(null);
    setActiveTab('dashboard');
  };

  const handleAISuggestions = async () => {
    setIsGeneratingSuggestions(true);
    try {
      const suggestions = await getCreativeSuggestions(artist);
      const lines = suggestions.split('\n');
      const titleLine = lines.find(l => l.includes('Title') || l.match(/^\d\./));
      if (titleLine) {
        const cleanTitle = titleLine.replace(/^\d\.\s*/, '').replace(/Title:\s*/, '').replace(/["']/g, '').trim();
        setNewTrack(prev => ({ ...prev, title: cleanTitle }));
      }
    } catch (error) {
      console.error("Error generating suggestions:", error);
    } finally {
      setIsGeneratingSuggestions(false);
    }
  };

  const dateValue = (y: number, m: number, d: number) => y * 10000 + m * 100 + d;
  const currentDateVal = dateValue(artist.currentYear, artist.currentMonth, artist.currentDay);
  const selectedDateVal = dateValue(releaseConfig.releaseYear, releaseConfig.releaseMonth, releaseConfig.releaseDay);
  const isDateInPast = selectedDateVal < currentDateVal;

  const validateRelease = () => {
    const count = releaseConfig.selectedSongIds.length;
    if (isDateInPast) return false;
    if (releaseConfig.type === ReleaseType.SINGLE || releaseConfig.type === ReleaseType.ALBUM_SINGLE) return count === 1;
    if (releaseConfig.type === ReleaseType.EP) return count >= 2 && releaseConfig.projectTitle.trim() !== '';
    if (releaseConfig.type === ReleaseType.ALBUM) return count >= 8 && releaseConfig.projectTitle.trim() !== '';
    if (releaseConfig.type === ReleaseType.DELUXE || releaseConfig.type === ReleaseType.RE_UP) return count >= 1 && releaseConfig.baseProjectId !== null;
    if (releaseConfig.type === ReleaseType.MIXTAPE) return count >= 2 && releaseConfig.projectTitle.trim() !== '';
    if (releaseConfig.type === ReleaseType.LIVE_ALBUM) return count >= 1 && releaseConfig.projectTitle.trim() !== '';
    if (releaseConfig.type === ReleaseType.COMPILATION) return count >= 2 && releaseConfig.projectTitle.trim() !== '';
    if (releaseConfig.type === ReleaseType.COLLAB_ALBUM) return count >= 2 && releaseConfig.projectTitle.trim() !== '' && collabAlbumArtists.length > 0;
    return false;
  };

  const getValidationMessage = () => {
    if (isDateInPast) return "Release date cannot be in the past.";
    const count = releaseConfig.selectedSongIds.length;
    if ((releaseConfig.type === ReleaseType.DELUXE || releaseConfig.type === ReleaseType.RE_UP) && !releaseConfig.baseProjectId) return "Select a base project to expand.";
    if (releaseConfig.type !== ReleaseType.SINGLE && releaseConfig.type !== ReleaseType.ALBUM_SINGLE && releaseConfig.type !== ReleaseType.DELUXE && releaseConfig.type !== ReleaseType.RE_UP && releaseConfig.projectTitle.trim() === '') return "Project title required.";
    if (releaseConfig.type === ReleaseType.SINGLE || releaseConfig.type === ReleaseType.ALBUM_SINGLE) {
      return count === 1 ? null : `Pick exactly 1 track (Current: ${count})`;
    }
    if (releaseConfig.type === ReleaseType.EP) {
      return count >= 2 ? null : `Pick at least 2 tracks (Current: ${count})`;
    }
    if (releaseConfig.type === ReleaseType.ALBUM) {
      return count >= 8 ? null : `Pick at least 8 tracks (Current: ${count})`;
    }
    if (releaseConfig.type === ReleaseType.DELUXE || releaseConfig.type === ReleaseType.RE_UP) {
      return count >= 1 ? null : `Pick at least 1 bonus track (Current: ${count})`;
    }
    if (releaseConfig.type === ReleaseType.MIXTAPE) {
      return count >= 2 ? null : `Pick at least 2 tracks for mixtape (Current: ${count})`;
    }
    if (releaseConfig.type === ReleaseType.LIVE_ALBUM) {
      return count >= 1 ? null : "Select a tour with a non-empty setlist.";
    }
    if (releaseConfig.type === ReleaseType.COMPILATION) {
      return count >= 2 ? null : `Pick at least 2 tracks (Current: ${count})`;
    }
    if (releaseConfig.type === ReleaseType.COLLAB_ALBUM) {
      if (count < 2) return `Pick at least 2 tracks (Current: ${count})`;
      if (collabAlbumArtists.length === 0) return "Pick co-artists.";
      return null;
    }
    return null;
  };

  const handleScheduleRelease = () => {
    if (!validateRelease()) return;
    const isToday = selectedDateVal === currentDateVal;

    let originalProjectDate: any = null;
    if (releaseConfig.type === ReleaseType.DELUXE || releaseConfig.type === ReleaseType.RE_UP) {
      const base = releasedProjects.find(p => p.title === releaseConfig.baseProjectId);
      originalProjectDate = base?.releaseDate || null;
    }

    const currentArtistName = activeMember ? activeMember.name : artist.name;
    const currentArtistHandle = currentArtistName.replace(/\s+/g, '').toLowerCase();

    const updatedSongs = artist.songs.map(song => {
      if (releaseConfig.selectedSongIds.includes(song.id)) {
        const isActuallySingle = releaseConfig.type === ReleaseType.SINGLE || releaseConfig.type === ReleaseType.ALBUM_SINGLE;
        const isDeluxe = releaseConfig.type === ReleaseType.DELUXE || releaseConfig.type === ReleaseType.RE_UP;

        // An album track from an album or EP that was already released in the past (post-release single)
        const isAlreadyReleasedAlbumTrack = song.status === 'Released' && (song.releaseType === ReleaseType.ALBUM || song.releaseType === ReleaseType.EP || song.releaseType === ReleaseType.DELUXE || !!song.projectTitle);

        // A single released or scheduled from an album or EP that is currently scheduled (pre-release lead single from scheduled album/EP)
        const isSingleFromScheduledAlbum = isActuallySingle && song.status === 'Scheduled' && (song.releaseType === ReleaseType.ALBUM || song.releaseType === ReleaseType.EP || song.releaseType === ReleaseType.DELUXE || !!song.projectTitle);

        // A single that is already scheduled or released being placed onto an Album or EP
        const isPreScheduledOrReleasedSingle = !isActuallySingle && (song.status === 'Scheduled' || song.status === 'Released') && (song.wasSingle || song.releaseType === ReleaseType.SINGLE || song.releaseType === ReleaseType.ALBUM_SINGLE || !song.projectTitle || (releaseConfig.projectTitle && song.projectTitle !== releaseConfig.projectTitle));

        let newStatus: 'Released' | 'Scheduled' = 'Scheduled';
        if (isAlreadyReleasedAlbumTrack) {
          newStatus = 'Released';
        } else if (isActuallySingle) {
          newStatus = isToday ? 'Released' : 'Scheduled';
        } else if (isPreScheduledOrReleasedSingle) {
          newStatus = (song.status === 'Released' || isToday) ? 'Released' : 'Scheduled';
        } else {
          newStatus = isToday ? 'Released' : 'Scheduled';
        }

        let newReleaseDate = {
          day: releaseConfig.releaseDay,
          month: releaseConfig.releaseMonth,
          year: releaseConfig.releaseYear
        };

        if (isAlreadyReleasedAlbumTrack) {
          // Keep album's original release date, postReleaseSingleDate tracks single date
          newReleaseDate = song.releaseDate;
        } else if (isSingleFromScheduledAlbum) {
          // The single gets its own scheduled or immediate release date
          newReleaseDate = {
            day: releaseConfig.releaseDay,
            month: releaseConfig.releaseMonth,
            year: releaseConfig.releaseYear
          };
        } else if (isPreScheduledOrReleasedSingle) {
          if (song.status === 'Released') {
            newReleaseDate = song.releaseDate;
          } else if (isToday) {
            newReleaseDate = {
              day: releaseConfig.releaseDay,
              month: releaseConfig.releaseMonth,
              year: releaseConfig.releaseYear
            };
          } else if (song.releaseDate && typeof song.releaseDate === 'object' && typeof song.releaseDate.year === 'number') {
            const singleDateVal = dateValue(song.releaseDate.year, song.releaseDate.month ?? 0, song.releaseDate.day ?? 1);
            // If the single was scheduled before the album date, keep its earlier single release date so it drops when scheduled!
            if (singleDateVal < selectedDateVal) {
              newReleaseDate = song.releaseDate;
            } else {
              newReleaseDate = {
                day: releaseConfig.releaseDay,
                month: releaseConfig.releaseMonth,
                year: releaseConfig.releaseYear
              };
            }
          }
        }

        let newOriginalReleaseDate = song.originalReleaseDate || null;
        if (isActuallySingle) {
          newOriginalReleaseDate = isAlreadyReleasedAlbumTrack 
            ? (song.originalReleaseDate || song.releaseDate)
            : {
                day: releaseConfig.releaseDay,
                month: releaseConfig.releaseMonth,
                year: releaseConfig.releaseYear
              };
        } else if (isPreScheduledOrReleasedSingle) {
          newOriginalReleaseDate = song.originalReleaseDate || song.releaseDate || {
            day: releaseConfig.releaseDay,
            month: releaseConfig.releaseMonth,
            year: releaseConfig.releaseYear
          };
        } else if (isDeluxe) {
          newOriginalReleaseDate = originalProjectDate;
        }

        const newProjectTitle = isDeluxe 
          ? releaseConfig.projectTitle 
          : (releaseConfig.type === ReleaseType.SINGLE
              ? (song.projectTitle || '')
              : (isActuallySingle 
                  ? (song.projectTitle || selectedAlbumTitle || '') 
                  : releaseConfig.projectTitle));

        const newReleaseType = isActuallySingle
          ? (song.projectTitle ? ReleaseType.ALBUM_SINGLE : ReleaseType.SINGLE)
          : releaseConfig.type;

        return {
          ...song,
          artistName: song.isPlayerFeature && song.primaryArtist ? song.primaryArtist : (activeMember ? activeMember.name : (song.memberId ? song.artistName : artist.name)),
          memberId: activeMember ? activeMember.id : song.memberId,
          status: newStatus,
          releaseType: newReleaseType,
          projectTitle: newProjectTitle,
          coverArt: isAlreadyReleasedAlbumTrack ? song.coverArt : (song.isPlayerFeature ? (song.originalCoverArt || song.coverArt) : (releaseConfig.projectCover || song.coverArt || song.originalCoverArt)),
          releaseDate: newReleaseDate,
          // Permanent identifier for dual-identity logic
          wasSingle: song.wasSingle || isActuallySingle,
          isLeadSingle: isActuallySingle ? Boolean(releaseConfig.isLeadSingle) : song.isLeadSingle,
          postReleaseSingleDate: (isActuallySingle && isAlreadyReleasedAlbumTrack) ? {
            day: releaseConfig.releaseDay,
            month: releaseConfig.releaseMonth,
            year: releaseConfig.releaseYear
          } : song.postReleaseSingleDate,
          originalCoverArt: isAlreadyReleasedAlbumTrack ? (song.originalCoverArt || song.coverArt) : (song.isPlayerFeature ? (song.originalCoverArt || song.coverArt) : (releaseConfig.projectCover || song.originalCoverArt || song.coverArt)),
          originalReleaseDate: newOriginalReleaseDate,
          // Collab album metadata
          isCollabAlbum: (releaseConfig.type === ReleaseType.COLLAB_ALBUM) || (isCollabAlbum && (releaseConfig.type === ReleaseType.ALBUM || releaseConfig.type === ReleaseType.EP || releaseConfig.type === ReleaseType.DELUXE)),
          collabAlbumArtists: ((releaseConfig.type === ReleaseType.COLLAB_ALBUM) || (isCollabAlbum && (releaseConfig.type === ReleaseType.ALBUM || releaseConfig.type === ReleaseType.EP || releaseConfig.type === ReleaseType.DELUXE))) ? collabAlbumArtists : song.collabAlbumArtists,
          collabRoyaltySplit: ((releaseConfig.type === ReleaseType.COLLAB_ALBUM) || (isCollabAlbum && (releaseConfig.type === ReleaseType.ALBUM || releaseConfig.type === ReleaseType.EP || releaseConfig.type === ReleaseType.DELUXE))) ? (song.collabRoyaltySplit ?? Math.round(100 / (1 + (collabAlbumArtists.length || 1)))) : song.collabRoyaltySplit,
          collabMasterSplit: ((releaseConfig.type === ReleaseType.COLLAB_ALBUM) || (isCollabAlbum && (releaseConfig.type === ReleaseType.ALBUM || releaseConfig.type === ReleaseType.EP || releaseConfig.type === ReleaseType.DELUXE))) ? (song.collabMasterSplit ?? Math.round(100 / (1 + (collabAlbumArtists.length || 1)))) : song.collabMasterSplit,
          featuredArtists: ((releaseConfig.type === ReleaseType.COLLAB_ALBUM) || (isCollabAlbum && (releaseConfig.type === ReleaseType.ALBUM || releaseConfig.type === ReleaseType.EP || releaseConfig.type === ReleaseType.DELUXE))) 
            ? Array.from(new Set([...(song.featuredArtists || []), ...collabAlbumArtists]))
            : song.featuredArtists,
          // Platform Exclusivity & Bonus Track
          isBonusTrack: song.isBonusTrack || (releaseConfig.bonusTrackIds || []).includes(song.id),
          bonusTrackPlatform: (releaseConfig.bonusTrackIds || []).includes(song.id) 
            ? (releaseConfig.bonusTrackPlatform || 'iTunes') 
            : song.bonusTrackPlatform,
          exclusivePlatform: (releaseConfig.bonusTrackIds || []).includes(song.id)
            ? (releaseConfig.bonusTrackPlatform === 'iTunes' ? 'iTunes' : releaseConfig.bonusTrackPlatform === 'Apple Music' ? 'Apple Music' : releaseConfig.bonusTrackPlatform === 'Spotify' ? 'Spotify' : 'All')
            : (releaseConfig.exclusivePlatform && releaseConfig.exclusivePlatform !== 'All' ? releaseConfig.exclusivePlatform : (song.exclusivePlatform || 'All'))
        };
      }
      return song;
    });

    // Create a chart data announcement tweet
    const selectedTitle = (releaseConfig.type === ReleaseType.SINGLE || releaseConfig.type === ReleaseType.ALBUM_SINGLE)
      ? (artist.songs.find(s => s.id === releaseConfig.selectedSongIds[0])?.title || 'Unknown')
      : releaseConfig.projectTitle;
      
    const releaseDateObj = new Date(releaseConfig.releaseYear || 2026, releaseConfig.releaseMonth ?? 0, releaseConfig.releaseDay || 1);
    let weekday = 'Friday';
    try {
      if (!isNaN(releaseDateObj.getTime())) {
        weekday = new Intl.DateTimeFormat('en-US', { weekday: 'long' }).format(releaseDateObj);
      }
    } catch {
      weekday = 'Friday';
    }
    const firstSelectedSong = artist.songs.find(s => s.id === releaseConfig.selectedSongIds[0]);
    const targetMemberId = activeMember?.id || firstSelectedSong?.memberId;
    const targetMember = (artist.groupMembers || []).find(m => m.id === targetMemberId || m.name === firstSelectedSong?.artistName);
    const isSoloRelease = Boolean(targetMember);
    const soloPic = targetMember ? (targetMember.avatar || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=500") : displayProfilePic;
    const finalArtistName = isSoloRelease && targetMember ? targetMember.name : currentArtistName;
    const finalArtistHandle = isSoloRelease && targetMember ? targetMember.name.replace(/\s+/g, '').toLowerCase() : currentArtistHandle;
    const handle = finalArtistHandle;
    
    const getOrdinal = (n: number) => {
      const s = ["th", "st", "nd", "rd"];
      const v = n % 100;
      return n + (s[(v - 20) % 10] || s[v] || s[0]);
    };

    // Platform Exclusivity Suffix & Bonus Track Phrases
    const isExclusiveRelease = Boolean(releaseConfig.exclusivePlatform && releaseConfig.exclusivePlatform !== 'All');
    const exclusiveSuffix = isExclusiveRelease ? ` (exclusive ${releaseConfig.exclusivePlatform} release)` : '';
    
    const bonusTrackTitles = artist.songs
      .filter(s => (releaseConfig.bonusTrackIds || []).includes(s.id))
      .map(s => s.title);
    const bonusPhrase = bonusTrackTitles.length > 0
      ? `, featuring the exclusive ${releaseConfig.bonusTrackPlatform || 'iTunes'} bonus track "${bonusTrackTitles.join('", "')}"`
      : '';

    let tweetContent = '';
    let additionalTweets: Tweet[] = [];

    if (releaseConfig.type === ReleaseType.SINGLE || releaseConfig.type === ReleaseType.ALBUM_SINGLE) {
      const selectedSong = firstSelectedSong;
      const featuredList = selectedSong?.featuredArtists || [];
      const hasFeatures = featuredList.length > 0;
      const hasPriorSingle = (artist.songs || []).some(s =>
        !(releaseConfig.selectedSongIds || []).includes(s.id) &&
        (s.status === 'Released' || s.status === 'Scheduled') &&
        !s.isPlayerFeature &&
        (!isSoloRelease ? !s.memberId : s.memberId === targetMember?.id) &&
        (s.wasSingle || s.releaseType === ReleaseType.SINGLE || s.releaseType === ReleaseType.ALBUM_SINGLE)
      );
      const isDebutSingle = !hasPriorSingle;
      
      if (isSoloRelease && targetMember) {
        const prevSoloReleases = artist.songs.filter(s => (s.memberId === targetMember.id || s.artistName === targetMember.name) && (s.status === 'Released' || s.status === 'Scheduled'));
        const isFirstSoloRelease = prevSoloReleases.length === 0;

        if (isFirstSoloRelease) {
          // Category 1: Solo Debut & Announcement
          tweetContent = isToday
            ? `${targetMember.name} officially debuts as a solo artist today with their debut single "${selectedTitle}"${exclusiveSuffix}.`
            : `${targetMember.name} officially debuts as a solo artist with their debut single "${selectedTitle}" arriving this ${weekday}, ${MONTHS[releaseConfig.releaseMonth]} ${releaseConfig.releaseDay}${exclusiveSuffix}.`;
          
          // Member index calculation for breaking news tweet
          const otherMembersWithReleases = (artist.groupMembers || []).filter(m => 
            m.id !== targetMember.id && artist.songs.some(s => (s.memberId === m.id || s.artistName === m.name) && (s.status === 'Released' || s.status === 'Scheduled'))
          );
          const memberIndex = otherMembersWithReleases.length + 1;
          const breakingTweet: Tweet = {
            id: `cd-solo-breaking-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
            authorHandle: 'PopBase',
            authorName: 'Pop Base',
            authorAvatar: POP_BASE_AVATAR,
            content: `BREAKING: ${targetMember.name} becomes the ${getOrdinal(memberIndex)} member of ${artist.name} to officially release a solo single${exclusiveSuffix}.`,
            timestamp: 'Just now',
            likes: Math.floor(Math.random() * 8000) + 5000,
            retweets: Math.floor(Math.random() * 2500) + 1200,
            replies: Math.floor(Math.random() * 800) + 300,
            views: Math.floor(Math.random() * 250000) + 100000,
            isVerified: true,
            media: releaseConfig.projectCover || (selectedSong?.originalCoverArt || selectedSong?.coverArt || null),
            headerMedia: soloPic,
            memberId: targetMember.id
          };
          additionalTweets.push(breakingTweet);
        } else if (hasFeatures) {
          tweetContent = isToday
            ? `${targetMember.name}’s new single “${selectedTitle}” featuring ${featuredList.join(', ')} is out now${exclusiveSuffix} (@${handle}).`
            : `${targetMember.name}’s new single “${selectedTitle}” featuring ${featuredList.join(', ')} will be released this ${weekday}, ${MONTHS[releaseConfig.releaseMonth]} ${releaseConfig.releaseDay}${exclusiveSuffix} (@${handle}).`;
        } else {
          tweetContent = isToday
            ? `${targetMember.name}’s new single “${selectedTitle}” is out now${exclusiveSuffix} (@${handle}).`
            : `${targetMember.name}’s new single “${selectedTitle}” will be released this ${weekday}, ${MONTHS[releaseConfig.releaseMonth]} ${releaseConfig.releaseDay}${exclusiveSuffix} (@${handle}).`;
        }
      } else if (releaseConfig.type === ReleaseType.ALBUM_SINGLE || (selectedSong?.projectTitle && (selectedSong.releaseType === ReleaseType.EP || selectedSong.releaseType === ReleaseType.ALBUM))) {
        const projectName = selectedSong?.projectTitle || 'album';
        const isEP = selectedSong?.releaseType === ReleaseType.EP;
        const projectTerm = isEP ? 'EP' : 'album';
        const singlesFromProject = artist.songs.filter(s => s.projectTitle === projectName && s.wasSingle).length;
        const singleNumber = singlesFromProject + 1;
        
        if (hasFeatures) {
          tweetContent = isToday
            ? `"${selectedTitle}" by ${finalArtistName} featuring ${featuredList.join(', ')} is out now as the ${getOrdinal(singleNumber)} single from the '${projectName}' ${projectTerm} era${exclusiveSuffix}.`
            : `"${selectedTitle}" by ${finalArtistName} featuring ${featuredList.join(', ')} will serve as the ${getOrdinal(singleNumber)} single from the '${projectName}' ${projectTerm} era${exclusiveSuffix}.`;
        } else {
          tweetContent = isToday
            ? `"${selectedTitle}" by ${finalArtistName} is out now as the ${getOrdinal(singleNumber)} single from the '${projectName}' ${projectTerm} era${exclusiveSuffix}.`
            : `"${selectedTitle}" by ${finalArtistName} will serve as the ${getOrdinal(singleNumber)} single from the '${projectName}' ${projectTerm} era${exclusiveSuffix}.`;
        }
      } else if (selectedSong?.isPlayerFeature) {
        const leadArtist = selectedSong.primaryArtist || selectedSong.artistName || 'Artist';
        const leadHandle = leadArtist.replace(/\s+/g, '').toLowerCase();
        if (selectedSong.featureReleaseFormat === 'Album' || selectedSong.featureAlbumTitle) {
          const albumName = selectedSong.featureAlbumTitle || 'their album';
          tweetContent = `${leadArtist} announces that ${artist.name} will be featured on their upcoming album '${albumName}' with the track “${selectedTitle}”${exclusiveSuffix} (@${leadHandle}).`;
        } else {
          tweetContent = isToday
            ? `“${selectedTitle}” by ${leadArtist} featuring ${artist.name} is out now${exclusiveSuffix} (@${leadHandle}).`
            : `“${selectedTitle}” by ${leadArtist} featuring ${artist.name} will be released this ${weekday}, ${MONTHS[releaseConfig.releaseMonth]} ${releaseConfig.releaseDay}${exclusiveSuffix} (@${leadHandle}).`;
        }
      } else {
        const singleLabel = isDebutSingle ? 'debut single' : 'new single';
        if (hasFeatures) {
          tweetContent = isToday
            ? `${finalArtistName}’s ${singleLabel} “${selectedTitle}” featuring ${featuredList.join(', ')} is out now${exclusiveSuffix} (@${handle}).`
            : `${finalArtistName}’s ${singleLabel} “${selectedTitle}” featuring ${featuredList.join(', ')} will be released this ${weekday}, ${MONTHS[releaseConfig.releaseMonth]} ${releaseConfig.releaseDay}${exclusiveSuffix} (@${handle}).`;
        } else {
          tweetContent = isToday
            ? `${finalArtistName}’s ${singleLabel} “${selectedTitle}” is out now${exclusiveSuffix} (@${handle}).`
            : `${finalArtistName}’s ${singleLabel} “${selectedTitle}” will be released this ${weekday}, ${MONTHS[releaseConfig.releaseMonth]} ${releaseConfig.releaseDay}${exclusiveSuffix} (@${handle}).`;
        }
      }
    } else {
      const isCollab = (releaseConfig.type === ReleaseType.COLLAB_ALBUM) || (isCollabAlbum && collabAlbumArtists.length > 0);
      if (isCollab) {
        tweetContent = isToday
          ? `${finalArtistName} has released a new collab album “${selectedTitle}” with ${collabAlbumArtists.join(', ')}${exclusiveSuffix}${bonusPhrase} (@${handle}).`
          : `${finalArtistName} has announced a new collab album “${selectedTitle}” with ${collabAlbumArtists.join(', ')}, set for release this ${weekday}, ${MONTHS[releaseConfig.releaseMonth]} ${releaseConfig.releaseDay}${exclusiveSuffix}${bonusPhrase} (@${handle}).`;
      } else if (releaseConfig.type === ReleaseType.MIXTAPE) {
        tweetContent = isToday
          ? `${finalArtistName} has released a new street mixtape “${selectedTitle}”${exclusiveSuffix}${bonusPhrase} (@${handle}).`
          : `${finalArtistName} has announced a new street mixtape “${selectedTitle}”, arriving this ${weekday}, ${MONTHS[releaseConfig.releaseMonth]} ${releaseConfig.releaseDay}${exclusiveSuffix}${bonusPhrase} (@${handle}).`;
      } else if (releaseConfig.type === ReleaseType.RE_UP) {
        tweetContent = isToday
          ? `${finalArtistName} has released “${selectedTitle}” (Expanded Deluxe Re-Up)${exclusiveSuffix}${bonusPhrase} (@${handle}).`
          : `${finalArtistName} will re-package and drop “${selectedTitle}” (Expanded Deluxe Re-Up) this ${weekday}, ${MONTHS[releaseConfig.releaseMonth]} ${releaseConfig.releaseDay}${exclusiveSuffix}${bonusPhrase} (@${handle}).`;
      } else {
        tweetContent = isToday
          ? `${finalArtistName}’s new ${releaseConfig.type.toLowerCase()} “${selectedTitle}” is out now${exclusiveSuffix}${bonusPhrase} (@${handle}).`
          : `${finalArtistName}’s new ${releaseConfig.type.toLowerCase()} “${selectedTitle}” will be released this ${weekday}, ${MONTHS[releaseConfig.releaseMonth]} ${releaseConfig.releaseDay}${exclusiveSuffix}${bonusPhrase} (@${handle}).`;
      }
    }

    // If solo release, add a personal tweet from the solo member's own account
    if (isSoloRelease && targetMember) {
      additionalTweets.push({
        id: `player-announcement-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        authorHandle: targetMember.name.replace(/\s+/g, '').toLowerCase(),
        authorName: targetMember.name,
        authorAvatar: soloPic,
        content: `My new ${releaseConfig.type.toLowerCase()} “${selectedTitle}” is dropping this ${weekday}, ${MONTHS[releaseConfig.releaseMonth]} ${releaseConfig.releaseDay}!${exclusiveSuffix ? ` (exclusive ${releaseConfig.exclusivePlatform} release)` : ''}${bonusTrackTitles.length > 0 ? ` featuring our exclusive ${releaseConfig.bonusTrackPlatform || 'iTunes'} bonus track "${bonusTrackTitles[0]}"!` : ''} Can’t wait for you all to hear it 💿✨`,
        timestamp: 'Just now',
        likes: Math.floor((targetMember.twitterFollowers || 3000) * 0.05 + 800),
        retweets: Math.floor((targetMember.twitterFollowers || 3000) * 0.015 + 250),
        replies: Math.floor((targetMember.twitterFollowers || 3000) * 0.008 + 90),
        views: Math.floor((targetMember.twitterFollowers || 3000) * 0.5 + 8000),
        isVerified: true,
        media: releaseConfig.projectCover || (firstSelectedSong?.originalCoverArt || firstSelectedSong?.coverArt || null),
        headerMedia: isSoloRelease && targetMember ? soloPic : displayProfilePic,
        memberId: targetMember.id,
        isPlayerTweet: true,
        postedDay: (artist.currentYear * 365) + (artist.currentMonth * 30) + artist.currentDay
      });
    } else if (firstSelectedSong?.isPlayerFeature) {
      const leadArtist = firstSelectedSong.primaryArtist || firstSelectedSong.artistName || 'Artist';
      const leadHandle = leadArtist.replace(/\s+/g, '').toLowerCase();
      const isAlbumFeat = firstSelectedSong.featureReleaseFormat === 'Album' || Boolean(firstSelectedSong.featureAlbumTitle);
      const albumName = firstSelectedSong.featureAlbumTitle || 'their album';
      
      additionalTweets.push({
        id: `pb-feat-release-${Date.now()}`,
        authorHandle: 'PopBase',
        authorName: 'Pop Base',
        authorAvatar: POP_BASE_AVATAR,
        content: isAlbumFeat
          ? `${artist.name} is confirmed to be featured on ${leadArtist}'s upcoming album '${albumName}' on the track "${selectedTitle}"!${exclusiveSuffix}`
          : `${leadArtist} announces new single "${selectedTitle}" featuring ${artist.name}, dropping this ${weekday}!${exclusiveSuffix}`,
        timestamp: 'Just now',
        likes: Math.floor(Math.random() * 9000) + 5000,
        retweets: Math.floor(Math.random() * 2600) + 1000,
        replies: Math.floor(Math.random() * 600) + 200,
        views: Math.floor(Math.random() * 220000) + 100000,
        isVerified: true,
        media: releaseConfig.projectCover || (firstSelectedSong.originalCoverArt || firstSelectedSong.coverArt || null),
        headerMedia: displayProfilePic
      });

      additionalTweets.push({
        id: `player-feat-tweet-${Date.now() + 1}`,
        authorHandle: artist.name.replace(/\s+/g, '').toLowerCase(),
        authorName: artist.name,
        authorAvatar: artist.profilePic,
        content: isAlbumFeat
          ? `Honored to be featured on @${leadHandle}'s upcoming album '${albumName}' on the track "${selectedTitle}"!${exclusiveSuffix ? ` (exclusive ${releaseConfig.exclusivePlatform} release)` : ''} Can’t wait for you all to hear it 💿✨`
          : `Excited to be featured on "${selectedTitle}" with @${leadHandle}! Dropping this ${weekday}, ${MONTHS[releaseConfig.releaseMonth]} ${releaseConfig.releaseDay}${exclusiveSuffix ? ` (exclusive ${releaseConfig.exclusivePlatform} release)` : ''} 🎶🔥`,
        timestamp: 'Just now',
        likes: Math.floor((artist.stats?.followers || 5000) * 0.05 + 1200),
        retweets: Math.floor((artist.stats?.followers || 5000) * 0.015 + 400),
        replies: Math.floor((artist.stats?.followers || 5000) * 0.008 + 150),
        views: Math.floor((artist.stats?.followers || 5000) * 0.5 + 12000),
        isVerified: true,
        media: releaseConfig.projectCover || (firstSelectedSong.originalCoverArt || firstSelectedSong.coverArt || null),
        headerMedia: displayProfilePic,
        isPlayerTweet: true,
        postedDay: (artist.currentYear * 365) + (artist.currentMonth * 30) + artist.currentDay
      });
    } else {
      const personalExcl = isExclusiveRelease ? ` (exclusive ${releaseConfig.exclusivePlatform} release)` : '';
      const personalBonus = bonusTrackTitles.length > 0 ? ` featuring our exclusive ${releaseConfig.bonusTrackPlatform || 'iTunes'} bonus track "${bonusTrackTitles[0]}"!` : '';
      const actionText = isToday ? 'is officially out NOW' : `drops this ${weekday}, ${MONTHS[releaseConfig.releaseMonth]} ${releaseConfig.releaseDay}`;
      additionalTweets.push({
        id: `player-announcement-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        authorHandle: artist.name.replace(/\s+/g, '').toLowerCase(),
        authorName: artist.name,
        authorAvatar: displayProfilePic,
        content: `My new ${releaseConfig.type.toLowerCase()} “${selectedTitle}” ${actionText}!${personalExcl}${personalBonus} Go stream and share your favorites 💿✨`,
        timestamp: 'Just now',
        likes: Math.floor((artist.stats?.followers || 5000) * 0.05 + 1400),
        retweets: Math.floor((artist.stats?.followers || 5000) * 0.015 + 420),
        replies: Math.floor((artist.stats?.followers || 5000) * 0.008 + 160),
        views: Math.floor((artist.stats?.followers || 5000) * 0.5 + 14000),
        isVerified: true,
        media: releaseConfig.projectCover || (firstSelectedSong?.originalCoverArt || firstSelectedSong?.coverArt || null),
        headerMedia: displayProfilePic,
        isPlayerTweet: true,
        postedDay: (artist.currentYear * 365) + (artist.currentMonth * 30) + artist.currentDay
      });
    }

    const announcementTweet: Tweet = {
      id: `cd-announcement-${Date.now()}`,
      authorHandle: 'chartdata',
      authorName: 'chart data',
      authorAvatar: CHART_DATA_AVATAR,
      content: tweetContent,
      timestamp: 'Just now',
      likes: Math.floor(Math.random() * 5000) + 2000,
      retweets: Math.floor(Math.random() * 1200) + 400,
      replies: Math.floor(Math.random() * 300) + 100,
      views: Math.floor(Math.random() * 100000) + 50000,
      isVerified: true,
      media: releaseConfig.projectCover || (artist.songs.find(s => s.id === releaseConfig.selectedSongIds[0])?.originalCoverArt || artist.songs.find(s => s.id === releaseConfig.selectedSongIds[0])?.coverArt || null),
      headerMedia: isSoloRelease && targetMember ? soloPic : displayProfilePic,
      memberId: isSoloRelease && targetMember ? targetMember.id : undefined
    };

    // Second tweet for album announcements: features lineup by chart data
    const isAlbumProject = releaseConfig.type !== ReleaseType.SINGLE && releaseConfig.type !== ReleaseType.ALBUM_SINGLE && releaseConfig.selectedSongIds.length > 1;
    let featuresTweet: Tweet | null = null;

    if (isAlbumProject) {
      const projectSongs = updatedSongs.filter(s => 
        (releaseConfig.selectedSongIds || []).includes(s.id) || 
        (s.projectTitle && s.projectTitle.trim().toLowerCase() === releaseConfig.projectTitle.trim().toLowerCase())
      );

      const uniqueFeatures: string[] = [];
      const seenFeatures = new Set<string>();

      const excludedNames = [
        finalArtistName.toLowerCase().trim(),
        artist.name.toLowerCase().trim(),
        ...(targetMember ? [targetMember.name.toLowerCase().trim()] : [])
      ];

      projectSongs.forEach(song => {
        const candidateFeatures: string[] = [
          ...(Array.isArray(song.featuredArtists) ? song.featuredArtists : []),
          ...(Array.isArray(song.collabAlbumArtists) ? song.collabAlbumArtists : [])
        ];

        candidateFeatures.forEach(feat => {
          if (!feat || typeof feat !== 'string') return;
          const trimmed = feat.trim();
          if (!trimmed) return;
          const lower = trimmed.toLowerCase();

          if (excludedNames.includes(lower)) return;

          // If an artist is on more than 1 song they still only get said 1x
          if (!seenFeatures.has(lower)) {
            seenFeatures.add(lower);
            uniqueFeatures.push(trimmed);
          }
        });
      });

      const projectTypeWord = (releaseConfig.type === ReleaseType.EP)
        ? 'EP'
        : (releaseConfig.type === ReleaseType.MIXTAPE)
        ? 'mixtape'
        : 'album';

      let featuresTweetContent = '';
      if (uniqueFeatures.length === 0) {
        featuresTweetContent = `There are no features on ${finalArtistName}’s upcoming ${projectTypeWord} “${selectedTitle}”.`;
      } else if (uniqueFeatures.length === 1) {
        featuresTweetContent = `Features on ${finalArtistName}’s upcoming ${projectTypeWord} “${selectedTitle}” include ${uniqueFeatures[0]}.`;
      } else if (uniqueFeatures.length === 2) {
        featuresTweetContent = `Features on ${finalArtistName}’s upcoming ${projectTypeWord} “${selectedTitle}” include ${uniqueFeatures[0]} and ${uniqueFeatures[1]}.`;
      } else {
        const formattedList = `${uniqueFeatures.slice(0, -1).join(', ')}, and ${uniqueFeatures[uniqueFeatures.length - 1]}`;
        featuresTweetContent = `Features on ${finalArtistName}’s upcoming ${projectTypeWord} “${selectedTitle}” include ${formattedList}.`;
      }

      const cdFeaturesLikes = Math.floor(Math.random() * 5500) + 2600;
      featuresTweet = {
        id: `cd-features-announcement-${Date.now() + 10}`,
        authorHandle: 'chartdata',
        authorName: 'chart data',
        authorAvatar: CHART_DATA_AVATAR,
        content: featuresTweetContent,
        timestamp: 'Just now',
        likes: cdFeaturesLikes,
        retweets: Math.floor(cdFeaturesLikes / 5),
        replies: Math.floor(cdFeaturesLikes / 20),
        views: cdFeaturesLikes * 25,
        isVerified: true,
        media: releaseConfig.projectCover || (artist.songs.find(s => s.id === releaseConfig.selectedSongIds[0])?.originalCoverArt || artist.songs.find(s => s.id === releaseConfig.selectedSongIds[0])?.coverArt || null),
        headerMedia: isSoloRelease && targetMember ? soloPic : displayProfilePic,
        memberId: isSoloRelease && targetMember ? targetMember.id : undefined
      };
    }

    const followerGain = releaseConfig.type === ReleaseType.MIXTAPE ? 12000 : 0;

    const announcementTweets = featuresTweet ? [featuresTweet, announcementTweet] : [announcementTweet];
    const allNewTweets = [...announcementTweets, ...additionalTweets, ...(artist.tweets || [])];

    const isAlreadyExistingScheduledProject = scheduledProjects.some(sp => sp.title.trim().toLowerCase() === releaseConfig.projectTitle.trim().toLowerCase());
    const isQualifyingProject = (releaseConfig.type === ReleaseType.ALBUM || 
                                releaseConfig.type === ReleaseType.COLLAB_ALBUM || 
                                releaseConfig.type === ReleaseType.DELUXE ||
                                releaseConfig.type === ReleaseType.EP) && releaseConfig.selectedSongIds.length > 1 && !isAlreadyExistingScheduledProject;

    let updatedContract = artist.contract ? { ...artist.contract } : undefined;
    if (updatedContract && isQualifyingProject) {
      const curRemaining = updatedContract.albumsRemaining ?? 4;
      const newRemaining = Math.max(0, curRemaining - 1);
      const newDelivered = (updatedContract.albumsDelivered ?? 0) + 1;
      updatedContract = {
        ...updatedContract,
        albumsRemaining: newRemaining,
        albumsDelivered: newDelivered,
        isFreeAgent: newRemaining === 0
      };
    }

    if (activeMember) {
      const updatedMembers = (artist.groupMembers || []).map(m => 
        m.id === activeMember.id ? { ...m, soloFollowers: m.soloFollowers + followerGain } : m
      );
      onUpdateArtist({
        ...artist,
        groupMembers: updatedMembers,
        songs: updatedSongs,
        contract: updatedContract,
        tweets: allNewTweets
      });
    } else {
      onUpdateArtist({ 
        ...artist, 
        songs: updatedSongs, 
        contract: updatedContract,
        stats: { ...artist.stats, followers: artist.stats.followers + followerGain },
        tweets: allNewTweets 
      });
    }

    setReleaseConfig(prev => ({ 
      ...prev, 
      selectedSongIds: [],
      releaseDay: artist.currentDay,
      releaseMonth: artist.currentMonth,
      releaseYear: artist.currentYear,
      projectTitle: '',
      projectCover: null,
      baseProjectId: null,
      exclusivePlatform: 'All',
      bonusTrackIds: [],
      bonusTrackPlatform: 'iTunes',
      isLeadSingle: false
    }));
    setIsCollabAlbum(false);
    setCollabAlbumArtists([]);
    setSelectedAlbumTitle(null);
    setSelectedTourId(null);
    setActiveTab('dashboard');
  };

  const StatBox = ({ label, value, icon: Icon, color }: { label: string; value: string | number; icon: any; color: string }) => (
    <div className="glass-card rounded-2xl p-3.5 border border-white/5 flex flex-col justify-between h-24 group transition-all hover:bg-white/[0.04] hover:border-white/10 hover:shadow-xl relative overflow-hidden">
      <div className={`absolute -right-4 -top-4 w-16 h-16 bg-${color}-500/10 rounded-full blur-xl group-hover:bg-${color}-500/20 transition-all`} />
      <div className="flex items-center justify-between gap-1.5 relative z-10">
        <span className="text-[9px] font-black text-zinc-400 uppercase tracking-wider truncate">{label}</span>
        <div className={`p-1.5 rounded-lg bg-${color}-500/10 text-${color}-400 opacity-80 group-hover:opacity-100 transition-all border border-${color}-500/20 shrink-0`}>
          <Icon size={14} />
        </div>
      </div>
      <span className="text-lg font-black tracking-tighter text-white relative z-10 truncate">{value}</span>
    </div>
  );

  const getDayName = (day?: number, month?: number, year?: number) => {
    if (day === undefined || month === undefined || year === undefined || isNaN(day) || isNaN(month) || isNaN(year)) {
      return 'Today';
    }
    try {
      const d = new Date(year, month, day);
      if (isNaN(d.getTime())) return 'Today';
      return new Intl.DateTimeFormat('en-US', { weekday: 'long' }).format(d);
    } catch {
      return 'Today';
    }
  };

  if (isCeremonyDay && currentYearNoms.length > 0 && !ceremonyFinished) {
    return (
      <LazySubApp label="Grammy Ceremony" onBack={() => handleCeremonyFinish([])}>
        <GrammyCeremony artist={effectiveArtist} onFinish={handleCeremonyFinish} onUpdateArtist={handleUpdateArtistEffective} />
      </LazySubApp>
    );
  }

  if (isVmaCeremonyDay && currentYearVmaNoms.length > 0 && !vmaCeremonyFinished) {
    return (
      <LazySubApp label="VMA Ceremony" onBack={() => handleVmaCeremonyFinish([])}>
        <VMACeremony artist={effectiveArtist} onFinish={handleVmaCeremonyFinish} onUpdateArtist={handleUpdateArtistEffective} />
      </LazySubApp>
    );
  }

  if (isBbmaCeremonyDay && currentYearBbmaNoms.length > 0 && !bbmaCeremonyFinished) {
    return (
      <LazySubApp label="BBMA Ceremony" onBack={() => handleBbmaCeremonyFinish([])}>
        <BillboardMusicAwardsCeremony artist={effectiveArtist} onFinish={handleBbmaCeremonyFinish} onUpdateArtist={handleUpdateArtistEffective} />
      </LazySubApp>
    );
  }

  if (openApp === 'spotify') return <LazySubApp label="Spotify" onBack={() => setOpenApp(null)}><SpotifyApp artist={effectiveArtist} onUpdateArtist={handleUpdateArtistEffective} onBack={() => setOpenApp(null)} /></LazySubApp>;
  if (openApp === 'applemusic') return <LazySubApp label="Apple Music" onBack={() => setOpenApp(null)}><AppleMusicApp artist={effectiveArtist} onUpdateArtist={handleUpdateArtistEffective} onBack={() => setOpenApp(null)} /></LazySubApp>;
  if (openApp === 'youtubemusic') return <LazySubApp label="YouTube Music" onBack={() => setOpenApp(null)}><YouTubeMusicApp artist={effectiveArtist} onUpdateArtist={handleUpdateArtistEffective} onBack={() => setOpenApp(null)} /></LazySubApp>;
  if (openApp === 'youtube') return <LazySubApp label="YouTube" onBack={() => setOpenApp(null)}><YouTubeApp artist={effectiveArtist} onUpdateArtist={handleUpdateArtistEffective} onBack={() => setOpenApp(null)} /></LazySubApp>;
  if (openApp === 'tiktok') return <LazySubApp label="TikTok" onBack={() => setOpenApp(null)}><TikTokApp artist={effectiveArtist} onUpdateArtist={handleUpdateArtistEffective} onBack={() => setOpenApp(null)} /></LazySubApp>;
  if (openApp === 'radio') return <LazySubApp label="Radio" onBack={() => setOpenApp(null)}><RadioApp artist={effectiveArtist} onUpdateArtist={handleUpdateArtistEffective} onBack={() => setOpenApp(null)} /></LazySubApp>;
  if (openApp === 'twitter') return <LazySubApp label="Twitter" onBack={() => setOpenApp(null)}><TwitterApp artist={effectiveArtist} onUpdateArtist={handleUpdateArtistEffective} onBack={() => setOpenApp(null)} /></LazySubApp>;
  if (openApp === 'instagram') return <LazySubApp label="Instagram" onBack={() => setOpenApp(null)}><InstagramApp artist={effectiveArtist} onUpdateArtist={handleUpdateArtistEffective} onBack={() => setOpenApp(null)} /></LazySubApp>;
  if (openApp === 'pitchfork') return <LazySubApp label="Pitchfork" onBack={() => setOpenApp(null)}><PitchforkApp artist={effectiveArtist} onBack={() => setOpenApp(null)} /></LazySubApp>;
  if (openApp === 'aoty') return <LazySubApp label="AOTY" onBack={() => setOpenApp(null)}><AOTYApp artist={effectiveArtist} onUpdateArtist={handleUpdateArtistEffective} onBack={() => setOpenApp(null)} /></LazySubApp>;
  if (openApp === 'discography') return <LazySubApp label="Discography" onBack={() => setOpenApp(null)}><DiscographyApp artist={effectiveArtist} onUpdateArtist={handleUpdateArtistEffective} onBack={() => setOpenApp(null)} /></LazySubApp>;
  if (openApp === 'itunes') return <LazySubApp label="iTunes" onBack={() => setOpenApp(null)}><ITunesApp artist={effectiveArtist} onUpdateArtist={handleUpdateArtistEffective} onBack={() => setOpenApp(null)} /></LazySubApp>;
  if (openApp === 'email') return <LazySubApp label="Email" onBack={() => setOpenApp(null)}><EmailApp artist={effectiveArtist} onUpdateArtist={handleUpdateArtistEffective} onBack={() => setOpenApp(null)} /></LazySubApp>;
  if (openApp === 'country_popularity') return <LazySubApp label="Country Popularity" onBack={() => setOpenApp(null)}><CountryPopularityApp artist={effectiveArtist} onUpdateArtist={handleUpdateArtistEffective} onBack={() => setOpenApp(null)} /></LazySubApp>;

  if (openApp === 'spotify_charts') return <LazySubApp label="Spotify Charts" onBack={() => setOpenApp(null)}><ChartsApp artist={effectiveArtist} onBack={() => setOpenApp(null)} /></LazySubApp>;
  if (openApp === 'apple_music_charts') return <LazySubApp label="Apple Music Charts" onBack={() => setOpenApp(null)}><AppleMusicChartsApp artist={effectiveArtist} onBack={() => setOpenApp(null)} /></LazySubApp>;
  if (openApp === 'wikipedia') return <LazySubApp label="Wikipedia" onBack={() => setOpenApp(null)}><WikipediaApp artist={artist} initialSubjectId={artist.activeMemberPerspectiveId || 'main'} onBack={() => setOpenApp(null)} /></LazySubApp>;
  if (openApp === 'stats') return <LazySubApp label="Stats" onBack={() => setOpenApp(null)}><ChallengeStatsApp artist={artist} onBack={() => setOpenApp(null)} /></LazySubApp>;


  const isCoreHomeTab =
    activeTab === 'dashboard' ||
    activeTab === 'studio' ||
    activeTab === 'release' ||
    activeTab === 'distribution';

  return (
    <div className="h-full w-full flex flex-col mesh-bg text-white overflow-hidden">
      {isCoreHomeTab && (
        <header className="w-full max-w-[430px] mx-auto px-3 py-2.5 border-b border-white/10 bg-black/55 backdrop-blur-xl shrink-0 z-40">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <button
                onClick={onExit}
                title="Go Back to Save Slot"
                className="w-8 h-8 rounded-xl bg-white/[0.05] hover:bg-rose-500/20 border border-white/10 flex items-center justify-center text-zinc-400 hover:text-rose-400 transition-colors shrink-0"
              >
                <Icons.Exit size={14} />
              </button>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-[9px] font-black text-zinc-400 uppercase tracking-wider">
                  <span className="text-indigo-400">{getDayName(artist.currentDay, artist.currentMonth, artist.currentYear)}</span>
                  {artist.inHiatus && (artist.hiatusDaysRemaining ?? 0) > 0 && (
                    <span className="px-1.5 py-0.5 rounded bg-emerald-950/60 border border-emerald-500/30 text-emerald-300 text-[8px]">
                      Hiatus {artist.hiatusDaysRemaining}d
                    </span>
                  )}
                </div>
                <p className="text-xs font-black text-white truncate">
                  {MONTHS[artist.currentMonth] ?? 'Jan'} {artist.currentDay ?? 1}, {artist.currentYear ?? 2024}
                </p>
              </div>
            </div>

            <button
              onClick={() => {
                if (isAdvancingDay) return;
                setIsAdvancingDay(true);
                requestAnimationFrame(() => {
                  setTimeout(() => {
                    try {
                      onNextDay();
                    } finally {
                      setIsAdvancingDay(false);
                    }
                  }, 10);
                });
              }}
              disabled={isAdvancingDay}
              className="btn-primary px-3.5 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-[0_0_16px_rgba(99,102,241,0.3)] disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer shrink-0"
            >
              {isAdvancingDay ? (
                <span className="flex items-center gap-1.5">
                  <span className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Next...
                </span>
              ) : (
                <>Next Day <Icons.ArrowRight size={12} /></>
              )}
            </button>
          </div>
        </header>
      )}

      <main className="flex-1 overflow-y-auto custom-scroll relative flex flex-col">
        {activeTab === 'dashboard' && (
          <div className="w-full max-w-[430px] mx-auto px-3 py-4 space-y-4">
            {/* Group Member Switcher & Perspective Bar (Dashboard Only) */}
            {isGroupSave && (
              <SubAppErrorBoundary silent>
                <React.Suspense fallback={null}>
                  <GroupMemberManager artist={artist} onUpdateArtist={onUpdateArtist} />
                </React.Suspense>
              </SubAppErrorBoundary>
            )}

            {/* Solo Perspective Active Notice Banner (Dashboard Only) */}
            {activeMember && (
              <div className="bg-gradient-to-r from-rose-950/70 via-zinc-900 to-rose-950/70 border border-rose-500/30 rounded-2xl px-3.5 py-2.5 flex flex-col items-start gap-2 shadow-lg">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-rose-500 animate-ping shrink-0" />
                  <span className="text-[11px] font-black uppercase tracking-wider text-rose-300">
                    Solo View: <strong className="text-white font-extrabold">{activeMember.name}</strong>
                  </span>
                </div>
                <button
                  onClick={() => onUpdateArtist({ ...artist, activeMemberPerspectiveId: null })}
                  className="w-full px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-black text-[10px] uppercase tracking-wider border border-white/20 transition-all flex items-center justify-center gap-1.5"
                >
                  <Icons.ArrowLeft size={12} />
                  <span>Back to {artist.name} Group View</span>
                </button>
              </div>
            )}

            {/* Morgan Wallen Supporting Tour Offer Banner */}
            {artist.morganWallenInvitePending && (
              <div className="bg-gradient-to-r from-amber-950/90 via-zinc-900 to-amber-950/90 border border-amber-500/40 rounded-2xl px-3.5 py-3 flex flex-col items-start gap-2.5 shadow-2xl animate-in slide-in-from-top duration-500">
                <div className="flex items-start gap-3">
                  <div className="w-12 h-12 rounded-xl overflow-hidden border border-amber-500/40 shrink-0 shadow-lg">
                    <img src={MORGAN_WALLEN_TOUR_POSTER} className="w-full h-full object-cover" alt="One Night At A Time Tour" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="px-2 py-0.5 rounded-full bg-amber-400 text-black text-[8px] font-black uppercase tracking-wider animate-pulse">TOUR OFFER</span>
                      <span className="text-[11px] font-black text-amber-300 uppercase">One Night At A Time Tour</span>
                    </div>
                    <p className="text-[11px] text-zinc-300 mt-1 leading-snug">
                      Morgan Wallen invited you to support his stadium trek (24 dates, $500k guarantee, +250k country fans)!
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setActiveTab('touring')}
                  className="w-full px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-black font-black text-[11px] uppercase tracking-wider shadow-lg shadow-amber-400/20 transition-all active:scale-95 flex items-center justify-center gap-1.5"
                >
                  <span>View Tour Offer</span>
                  <Icons.ArrowRight size={13} />
                </button>
              </div>
            )}

            {/* Demi Lovato Supporting Tour Offer Banner */}
            {artist.demiLovatoInvitePending && (
              <div className="bg-gradient-to-r from-pink-950/90 via-zinc-900 to-rose-950/90 border border-pink-500/40 rounded-2xl px-3.5 py-3 flex flex-col items-start gap-2.5 shadow-2xl animate-in slide-in-from-top duration-500">
                <div className="flex items-start gap-3">
                  <div className="w-12 h-12 rounded-xl overflow-hidden border border-pink-500/40 shrink-0 shadow-lg">
                    <img src={DEMI_LOVATO_TOUR_POSTER} className="w-full h-full object-cover" alt="It's Not That Deep Tour" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="px-2 py-0.5 rounded-full bg-pink-400 text-black text-[8px] font-black uppercase tracking-wider animate-pulse">TOUR OFFER</span>
                      <span className="text-[11px] font-black text-pink-300 uppercase">It's Not That Deep Tour</span>
                    </div>
                    <p className="text-[11px] text-zinc-300 mt-1 leading-snug">
                      Demi Lovato invited you to support her arena run (19 dates, $450k guarantee, +200k pop fans)!
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setActiveTab('touring')}
                  className="w-full px-4 py-2 rounded-xl bg-gradient-to-r from-pink-400 to-rose-400 hover:from-pink-300 hover:to-rose-300 text-black font-black text-[11px] uppercase tracking-wider shadow-lg shadow-pink-400/20 transition-all active:scale-95 flex items-center justify-center gap-1.5"
                >
                  <span>View Tour Offer</span>
                  <Icons.ArrowRight size={13} />
                </button>
              </div>
            )}

            <div className="space-y-4 animate-in fade-in duration-500 w-full">
            <div className="relative rounded-3xl overflow-hidden group shadow-[0_20px_50px_rgba(0,0,0,0.5)] border border-white/10">
              <label className="h-44 w-full bg-zinc-900 cursor-pointer overflow-hidden relative block" onClick={(e) => e.stopPropagation()}>
                {displayHeaderPic ? (
                  <img src={displayHeaderPic} className="w-full h-full object-cover img-scale" alt="Header" loading="lazy" decoding="async" />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-zinc-800 to-indigo-900/40 flex items-center justify-center">
                    <Icons.Camera className="opacity-50" size={24} />
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-[#050505] via-[#050505]/45 to-transparent opacity-95" />
                <div className="absolute top-2.5 right-2.5 z-10 opacity-0 group-hover:opacity-100 transition-opacity bg-black/60 backdrop-blur-md px-2.5 py-1 rounded-full text-[10px] font-bold text-white flex items-center gap-1 border border-white/10 pointer-events-none">
                  <Icons.Camera size={12} /> Banner
                </div>
                <input type="file" className="hidden" accept="image/*" onChange={(e) => handleImageUpload(e, 'header')} />
              </label>
              <div className="absolute bottom-3 left-3 right-3 flex items-end gap-3 z-20 pointer-events-none">
                <label 
                  className="w-16 h-16 rounded-2xl border-2 border-[#050505] bg-zinc-800 overflow-hidden shadow-2xl group/pp cursor-pointer relative pointer-events-auto block shrink-0" 
                  onClick={(e) => e.stopPropagation()}
                >
                  {displayProfilePic ? (
                    <img src={displayProfilePic} className="w-full h-full object-cover img-scale" alt="Profile" loading="lazy" decoding="async" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-zinc-900"><Icons.User size={24} className="opacity-50" /></div>
                  )}
                  <div className="absolute inset-0 bg-black/50 opacity-0 group-hover/pp:opacity-100 transition-opacity flex flex-col items-center justify-center text-white pointer-events-none">
                    <Icons.Camera size={16} />
                  </div>
                  <input type="file" className="hidden" accept="image/*" onChange={(e) => handleImageUpload(e, 'profile')} />
                </label>
                <div className="min-w-0 flex-1 pointer-events-auto">
                   <div className="flex items-center gap-2">
                     <h1 className="text-2xl font-black tracking-tighter text-white drop-shadow-2xl truncate">{displayName}</h1>
                     {activeMember && (
                       <span className="px-2 py-0.5 rounded-lg bg-rose-500/20 border border-rose-500/40 text-rose-300 font-black text-[9px] uppercase tracking-wider shrink-0">
                         Solo Era
                       </span>
                     )}
                   </div>
                   <div className="flex items-center flex-wrap gap-1.5 mt-1.5">
                     <span className="px-2.5 py-0.5 bg-indigo-500/20 backdrop-blur-md rounded-full text-[9px] font-black uppercase tracking-wider text-indigo-300 border border-indigo-500/30">
                       {activeMember ? (activeMember.role || 'Solo Artist') : artist.mainGenre}
                     </span>
                     {activeMember ? (
                       <span className="px-2.5 py-0.5 bg-rose-500/20 backdrop-blur-md rounded-full text-[9px] font-black uppercase tracking-wider text-rose-300 border border-rose-500/30">
                         ⭐ {formatCompact(activeMember.soloStansCount)} Stans
                       </span>
                     ) : (
                       <span className="text-zinc-400 text-[10px] font-bold uppercase tracking-wider flex items-center gap-1">
                         {artist.age} yrs
                       </span>
                     )}
                     {activeMember && (
                       <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full border ${
                         activeMember.status === 'Active' ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30' :
                         activeMember.status === 'Hiatus' ? 'bg-amber-500/20 text-amber-300 border-amber-500/30' :
                         'bg-rose-500/20 text-rose-300 border-rose-500/30'
                       }`}>
                         {activeMember.status === 'Active' ? 'Member' : activeMember.status}
                       </span>
                     )}
                     <div
                       className="px-2.5 py-0.5 bg-amber-500/20 backdrop-blur-md rounded-full text-[9px] font-black uppercase tracking-wider text-amber-300 border border-amber-500/40 flex items-center gap-1 max-w-full"
                     >
                       <span>👑</span>
                       <span className="truncate">{artist.contract?.labelName || 'Independent'}</span>
                       <span className="text-emerald-300 shrink-0">{Math.round((artist.contract?.royaltyRate ?? 1.0) * 100)}%</span>
                     </div>
                   </div>
                </div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <StatBox 
                label={activeMember ? "Personal Balance" : "Balance"} 
                value={`$${formatCompact(displayMoney)}`} 
                icon={Icons.Dollar} 
                color="emerald" 
              />
              {activeMember ? (
                <StatBox 
                  label="Solo Stans Base" 
                  value={formatCompact(activeMember.soloStansCount)} 
                  icon={Icons.Star} 
                  color="rose" 
                />
              ) : (
                <StatBox 
                  label="Total Streams" 
                  value={formatCompact(totalStreams)} 
                  icon={Icons.Headphones} 
                  color="indigo" 
                />
              )}
              <StatBox 
                label={activeMember ? "Solo Total Followers" : "Total Followers"} 
                value={formatCompact(displayFollowers)} 
                icon={Icons.User} 
                color="pink" 
              />
              <StatBox 
                label={activeMember ? "Solo Listeners" : "Single Sales"} 
                value={activeMember ? `${formatCompact(displayMonthlyListeners)}/mo` : formatCompact(totalSingleSales)} 
                icon={activeMember ? Icons.Radio : Icons.Tag} 
                color="rose" 
              />
              <StatBox 
                label={activeMember ? "Solo Sales" : "Album Sales"} 
                value={formatCompact(activeMember ? (displaySingleSales + displayAlbumSales) : totalAlbumSales)} 
                icon={Icons.Music} 
                color="amber" 
              />
              <StatBox 
                label={activeMember ? "Group Status" : "Discography"} 
                value={activeMember ? activeMember.status : `${(artist.songs || []).filter(s => s.status === 'Released').length} Live`} 
                icon={Icons.Headphones} 
                color="orange" 
              />
            </div>
            <div className="glass-card rounded-3xl p-4 border border-white/5 shadow-2xl">
              <div className="flex items-center justify-between gap-2 mb-4">
                <h3 className="text-xs font-black uppercase tracking-[0.2em] flex items-center gap-2 truncate">
                  <div className={`w-2 h-2 rounded-full shrink-0 shadow-[0_0_10px_rgba(99,102,241,0.8)] ${activeMember ? 'bg-rose-500' : 'bg-indigo-500'}`} />
                  <span className="truncate">{activeMember ? `${activeMember.name}'s Solo` : 'Group Catalog'}</span>
                </h3>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => {
                      setEvergreenInitialTab('catalog');
                      setShowEvergreenModal(true);
                    }}
                    className="px-2.5 py-1 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 hover:border-emerald-400 text-emerald-400 text-[9px] font-black uppercase tracking-wider flex items-center gap-1 transition-all cursor-pointer"
                  >
                    <span>🌲</span> Vault
                  </button>
                  <span className="text-[9px] font-black text-zinc-500 uppercase tracking-wider">{catalogSongs.length}</span>
                </div>
              </div>
              {catalogSongs.length > 0 ? (
                <div className="space-y-2">
                  {catalogSongs.slice().reverse().map((song) => (
                    <div key={song.id} className="cv-auto flex items-center justify-between gap-2.5 p-3 rounded-xl bg-white/[0.02] border border-white/5 hover:bg-white/[0.06] hover:border-white/10 transition-all group relative overflow-hidden">
                      <div className="flex items-center gap-3 relative z-10 min-w-0 flex-1">
                         <div className="w-11 h-11 rounded-lg bg-zinc-800 overflow-hidden flex items-center justify-center shadow-lg border border-white/10 shrink-0">
                           {song.originalCoverArt ? <img src={song.originalCoverArt} className="w-full h-full object-cover" loading="lazy" decoding="async" /> : (song.coverArt ? <img src={song.coverArt} className="w-full h-full object-cover" loading="lazy" decoding="async" /> : <Icons.Music className="opacity-50" />)}
                         </div>
                         <div className="min-w-0 flex-1">
                            <p className="font-black text-sm text-white/90 group-hover:text-white transition-colors truncate">{song.title}</p>
                            <p className="text-[9px] text-zinc-500 uppercase font-black tracking-wider mt-0.5 flex items-center flex-wrap gap-1">
                              <span className={song.status === 'Released' ? 'text-emerald-400' : 'text-amber-400'}>{song.status === 'Scheduled' && (song.preSaves || 0) > 0 ? `${(song.preSaves || 0).toLocaleString()} Presaves` : song.status}</span> <span className="text-zinc-700">•</span> <span>{song.genre}</span>
                              {song.isEvergreen && (
                                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[8px] font-black uppercase">
                                  🌲 {song.evergreenTier}
                                </span>
                              )}
                            </p>
                         </div>
                      </div>
                      <div className="text-right relative z-10 shrink-0">
                         <p className="font-black text-sm text-white/90 group-hover:text-indigo-400 transition-colors">{song.status === 'Released' 
                              ? formatCompact((song.streams || 0) + (song.appleMusicStreams || 0) + (song.youtubeMusicStreams || 0))
                              : (song.releaseDate && typeof song.releaseDate === 'object' && typeof song.releaseDate.year === 'number' ? `${(song.releaseDate.month ?? 0) + 1}/${song.releaseDate.day ?? 1}/${song.releaseDate.year}` : '??')
                            }</p>
                          <p className="text-[8px] text-zinc-500 uppercase font-black tracking-wider">
                            {song.status === 'Released' ? 'Streams' : 'Target'}
                          </p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-12 border-2 border-dashed border-white/5 rounded-2xl bg-white/[0.01] px-4 text-center">
                  <div className="w-12 h-12 rounded-full bg-zinc-900 flex items-center justify-center mb-3 border border-white/5 shadow-inner">
                    <Icons.Music className="text-zinc-600" size={20} />
                  </div>
                  <p className="text-zinc-500 text-[11px] font-black uppercase tracking-wider">
                    {activeMember ? `No solo tracks recorded for ${activeMember.name} yet.` : 'No group songs in your library yet.'}
                  </p>
                  {activeMember && (
                    <p className="text-zinc-600 text-[10px] uppercase font-bold mt-1">Head to The Booth to record {activeMember.name}&apos;s debut solo track!</p>
                  )}
                </div>
              )}
            </div>
          </div>
          </div>
        )}
        {activeTab === 'studio' && (
          <div className="w-full max-w-[430px] mx-auto px-3 py-4 pb-16 animate-in zoom-in-95 duration-500">
            {/* Studio Section Switcher Tabs */}
            <div className="mb-5">
              <div className="grid grid-cols-2 gap-1.5 p-1.5 rounded-2xl bg-white/[0.03] border border-white/10 backdrop-blur-xl shadow-2xl w-full">
                <button
                  onClick={() => setStudioSection('booth')}
                  className={`flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer ${
                    studioSection === 'booth'
                      ? 'bg-indigo-600 text-white shadow-[0_0_20px_rgba(99,102,241,0.5)]'
                      : 'text-zinc-400 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <Icons.Mic size={13} />
                  <span className="truncate">The Booth</span>
                </button>
                <button
                  onClick={() => setStudioSection('spotify_import')}
                  className={`flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer ${
                    studioSection === 'spotify_import'
                      ? 'bg-[#1DB954] text-black shadow-[0_0_20px_rgba(29,185,84,0.4)]'
                      : 'text-zinc-400 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <Icons.Spotify size={13} />
                  <span className="truncate">Spotify Import</span>
                  <span className="text-[7px] px-1.5 py-0.5 rounded-full bg-black/20 font-mono font-black shrink-0">2ND</span>
                </button>
                <button
                  onClick={() => setStudioSection('genius_import')}
                  className={`flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer ${
                    studioSection === 'genius_import'
                      ? 'bg-[#FFFF64] text-black shadow-[0_0_20px_rgba(255,255,100,0.5)]'
                      : 'text-zinc-400 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <span className="px-1 py-0.5 rounded bg-black text-[#FFFF64] font-black text-[9px] shrink-0">G</span>
                  <span className="truncate">Genius Import</span>
                  <span className="text-[7px] px-1.5 py-0.5 rounded-full bg-black/20 font-mono font-black shrink-0">NEW</span>
                </button>
                <button
                  onClick={() => setStudioSection('guest_feature')}
                  className={`flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer ${
                    studioSection === 'guest_feature'
                      ? 'bg-gradient-to-r from-pink-500 to-rose-600 text-white shadow-[0_0_20px_rgba(244,63,94,0.4)]'
                      : 'text-zinc-400 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <Icons.Users size={13} />
                  <span className="truncate">Guest Feature</span>
                  <span className="text-[7px] px-1.5 py-0.5 rounded-full bg-white/20 font-mono font-black shrink-0">NEW</span>
                </button>
              </div>
            </div>

            {studioSection === 'spotify_import' ? (
              <LazySubApp label="Spotify Importer" onBack={() => setStudioSection('booth')}>
                <SpotifyAlbumImporter
                  artist={effectiveArtist}
                  activeMember={activeMember}
                  onUpdateArtist={handleUpdateArtistEffective}
                  onGoToRelease={(importedSongs?: Song[], albumTitle?: string, coverArt?: string) => {
                    setActiveTab('release');
                    if (importedSongs && importedSongs.length > 0) {
                      const isSingle = importedSongs.length === 1;
                      const isAlbum = importedSongs.length >= 8;
                      setReleaseConfig(prev => ({
                        ...prev,
                        type: isSingle ? ReleaseType.SINGLE : (isAlbum ? ReleaseType.ALBUM : ReleaseType.EP),
                        selectedSongIds: importedSongs.map(s => s.id),
                        projectTitle: isSingle ? '' : (albumTitle || prev.projectTitle),
                        projectCover: coverArt || prev.projectCover
                      }));
                    }
                  }}
                  onGoToDashboard={() => setActiveTab('dashboard')}
                />
              </LazySubApp>
            ) : studioSection === 'genius_import' ? (
              <LazySubApp label="Genius Importer" onBack={() => setStudioSection('booth')}>
                <GeniusAlbumImporter
                  artist={effectiveArtist}
                  activeMember={activeMember}
                  onUpdateArtist={handleUpdateArtistEffective}
                  onGoToRelease={(importedSongs?: Song[], albumTitle?: string, coverArt?: string) => {
                    setActiveTab('release');
                    if (importedSongs && importedSongs.length > 0) {
                      const isSingle = importedSongs.length === 1;
                      const isAlbum = importedSongs.length >= 8;
                      setReleaseConfig(prev => ({
                        ...prev,
                        type: isSingle ? ReleaseType.SINGLE : (isAlbum ? ReleaseType.ALBUM : ReleaseType.EP),
                        selectedSongIds: importedSongs.map(s => s.id),
                        projectTitle: isSingle ? '' : (albumTitle || prev.projectTitle),
                        projectCover: coverArt || prev.projectCover
                      }));
                    }
                  }}
                  onGoToDashboard={() => setActiveTab('dashboard')}
                />
              </LazySubApp>
            ) : studioSection === 'guest_feature' ? (
              <div className="space-y-5">
                <div className="text-center space-y-1.5 mb-4 flex flex-col items-center">
                  <div className="w-11 h-11 rounded-2xl bg-pink-500/20 flex items-center justify-center border border-pink-500/30 text-pink-400 shadow-[0_0_24px_rgba(244,63,94,0.25)] mb-1">
                    <Icons.Users size={22} />
                  </div>
                  <h2 className="text-2xl font-black tracking-tighter uppercase italic">Feature Studio</h2>
                  <p className="text-zinc-500 text-[9px] font-black uppercase tracking-[0.2em]">
                    Get Featured On Another Artist's Song or Album • Lead Artist First
                  </p>
                </div>

                <div className="glass-card rounded-3xl p-4 grid grid-cols-1 gap-5 border-white/10 shadow-[0_30px_60px_rgba(0,0,0,0.8)] relative overflow-hidden">
                  <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-pink-500 to-transparent opacity-60" />

                  {/* Left Column: Artwork & Live Mockup */}
                  <div className="space-y-4">
                    <div className="space-y-1.5">
                      <label className="text-[9px] font-black uppercase tracking-[0.2em] text-zinc-400 px-1 flex items-center justify-between">
                        <span>Cover Art</span>
                        <span className="text-zinc-600 font-mono text-[8px]">Official Release Artwork</span>
                      </label>
                      <div 
                        onClick={() => guestCoverInputRef.current?.click()}
                        className="aspect-square max-h-56 w-full rounded-2xl bg-white/[0.02] border-2 border-dashed border-white/10 flex flex-col items-center justify-center text-zinc-500 hover:text-white hover:border-pink-500/50 hover:bg-pink-500/5 transition-all cursor-pointer overflow-hidden relative group shadow-inner"
                      >
                        {guestFeatureCoverArt ? (
                          <>
                            <img loading="lazy" decoding="async" src={guestFeatureCoverArt} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" alt="Cover" />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-black/40 flex flex-col justify-between p-4 pointer-events-none">
                              <div className="flex items-center justify-between gap-2">
                                <span className="px-2.5 py-0.5 rounded-full bg-black/60 backdrop-blur-md text-[8px] font-black uppercase tracking-widest text-pink-400 border border-pink-500/30 truncate">
                                  {guestFeatureFormat === 'Single' ? 'Single' : `Album: ${guestFeatureAlbumTitle || 'Upcoming Album'}`}
                                </span>
                                <span className="px-2 py-0.5 rounded-full bg-black/60 text-[8px] font-mono text-zinc-300 shrink-0">
                                  Change
                                </span>
                              </div>
                              <div>
                                <p className="text-white font-black text-base italic uppercase tracking-tight truncate drop-shadow-md">
                                  {guestFeatureSongName || 'Untitled Track'}
                                </p>
                                <p className="text-zinc-300 text-[10px] font-bold uppercase tracking-wider drop-shadow-md truncate">
                                  {guestFeatureLeadArtist || 'Lead Artist'} <span className="text-pink-400 font-black">feat. {artist.name}</span>
                                </p>
                              </div>
                            </div>
                          </>
                        ) : (
                          <div className="flex flex-col items-center text-center p-4 space-y-2">
                            <div className="w-12 h-12 rounded-2xl bg-pink-500/10 flex items-center justify-center text-pink-400 group-hover:scale-110 transition-transform border border-pink-500/20">
                              <Icons.Upload size={22} />
                            </div>
                            <div>
                              <p className="text-[11px] font-black uppercase tracking-wider text-white">Upload Cover Artwork</p>
                              <p className="text-[9px] text-zinc-500 mt-0.5">PNG, JPG or WebP (square recommended)</p>
                            </div>
                          </div>
                        )}
                        <input type="file" ref={guestCoverInputRef} className="hidden" accept="image/*" onChange={handleGuestCoverUpload} />
                      </div>
                    </div>

                    {/* Image URL input */}
                    <div className="space-y-1.5">
                      <label className="text-[9px] font-black uppercase tracking-widest text-zinc-500 px-1">Or Paste Image URL</label>
                      <input
                        type="text"
                        value={guestFeatureCoverArt || ''}
                        onChange={(e) => setGuestFeatureCoverArt(e.target.value)}
                        placeholder="https://..."
                        className="w-full px-4 py-2.5 rounded-xl bg-white/[0.03] border border-white/10 text-white text-xs font-mono placeholder:text-zinc-600 focus:outline-none focus:border-pink-500/50"
                      />
                    </div>

                    {/* Aesthetic Preset Covers */}
                    <div className="space-y-2 pt-1">
                      <label className="text-[9px] font-black uppercase tracking-widest text-zinc-500 px-1">Studio Aesthetic Presets</label>
                      <div className="grid grid-cols-4 gap-2">
                        {[
                          { name: 'Midnight', url: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=600&auto=format&fit=crop&q=80' },
                          { name: 'Neon', url: 'https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?w=600&auto=format&fit=crop&q=80' },
                          { name: 'Velvet', url: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=600&auto=format&fit=crop&q=80' },
                          { name: 'Gold', url: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=600&auto=format&fit=crop&q=80' }
                        ].map(preset => (
                          <button
                            key={preset.name}
                            type="button"
                            onClick={() => setGuestFeatureCoverArt(preset.url)}
                            className="group relative aspect-square rounded-xl overflow-hidden border border-white/10 hover:border-pink-500/60 transition-all cursor-pointer"
                          >
                            <img src={preset.url} alt={preset.name} className="w-full h-full object-cover group-hover:scale-110 transition-transform" />
                            <span className="absolute inset-x-0 bottom-0 py-1 bg-black/70 text-[8px] font-black uppercase text-center text-zinc-300">
                              {preset.name}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Right Column: Song Info, Lead Artist, Placement */}
                  <div className="space-y-4">
                    {/* Lead Artist Name */}
                    <div className="space-y-1.5">
                      <label className="text-[9px] font-black uppercase tracking-[0.2em] text-zinc-400 px-1 flex items-center justify-between">
                        <span>Lead Artist (First Artist)</span>
                        <span className="text-pink-400 font-bold text-[8px]">Appears 1st</span>
                      </label>
                      <input
                        type="text"
                        value={guestFeatureLeadArtist}
                        onChange={(e) => setGuestFeatureLeadArtist(e.target.value)}
                        placeholder="e.g. Drake, Taylor Swift, Kendrick Lamar..."
                        className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-white text-sm font-bold placeholder:text-zinc-600 focus:outline-none focus:border-pink-500/50"
                      />
                      
                      {/* Popular Collaborator quick picks */}
                      <div className="space-y-1.5 pt-1">
                        <span className="text-[8px] font-black uppercase tracking-widest text-zinc-600 px-1">Quick Select Industry Icons:</span>
                        <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto no-scrollbar">
                          {['Drake', 'Taylor Swift', 'The Weeknd', 'Kendrick Lamar', 'SZA', 'Travis Scott', 'Ariana Grande', 'Billie Eilish', 'Beyoncé', 'Bad Bunny', 'Bruno Mars', 'Dua Lipa', 'Post Malone', 'Future', 'Rihanna'].map(name => (
                            <button
                              key={name}
                              type="button"
                              onClick={() => setGuestFeatureLeadArtist(name)}
                              className={`px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-wider transition-all cursor-pointer ${
                                guestFeatureLeadArtist === name
                                  ? 'bg-pink-500 text-white shadow-md shadow-pink-500/30'
                                  : 'bg-white/5 text-zinc-400 hover:text-white hover:bg-white/10 border border-white/5'
                              }`}
                            >
                              {name}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Featured Artist Notice */}
                    <div className="p-4 rounded-2xl bg-pink-500/5 border border-pink-500/20 flex items-center gap-4">
                      <div className="w-10 h-10 rounded-xl bg-pink-500/20 text-pink-400 flex items-center justify-center shrink-0 border border-pink-500/30">
                        <Icons.Sparkles size={18} />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[10px] font-black uppercase tracking-wider text-pink-300">You Are The Featured Artist</p>
                        <p className="text-xs font-bold text-white truncate mt-0.5">
                          {guestFeatureLeadArtist ? `${guestFeatureLeadArtist} feat. ${artist.name}` : `[Lead Artist] feat. ${artist.name}`}
                        </p>
                      </div>
                    </div>

                    {/* Song Title */}
                    <div className="space-y-1.5">
                      <label className="text-[9px] font-black uppercase tracking-[0.2em] text-zinc-400 px-1">
                        Song Name
                      </label>
                      <input
                        type="text"
                        value={guestFeatureSongName}
                        onChange={(e) => setGuestFeatureSongName(e.target.value)}
                        placeholder="e.g. Midnight Mirage, Velvet Waves..."
                        className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-white text-sm font-bold placeholder:text-zinc-600 focus:outline-none focus:border-pink-500/50"
                      />
                    </div>

                    {/* Format Selector: Single vs On Their Album */}
                    <div className="space-y-1.5">
                      <label className="text-[9px] font-black uppercase tracking-[0.2em] text-zinc-400 px-1">
                        Release Format / Placement
                      </label>
                      <div className="grid grid-cols-2 gap-2.5">
                        <button
                          type="button"
                          onClick={() => setGuestFeatureFormat('Single')}
                          className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                            guestFeatureFormat === 'Single'
                              ? 'bg-pink-500/15 border-pink-500/50 shadow-lg shadow-pink-500/10'
                              : 'bg-white/[0.02] border-white/5 hover:bg-white/[0.04]'
                          }`}
                        >
                          <div className="flex items-center justify-between mb-1.5">
                            <span className="text-[11px] font-black uppercase tracking-wider text-white">Standalone Single</span>
                            <div className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center shrink-0 ${guestFeatureFormat === 'Single' ? 'border-pink-500 bg-pink-500' : 'border-white/20'}`}>
                              {guestFeatureFormat === 'Single' && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                            </div>
                          </div>
                          <p className="text-[8px] text-zinc-400 leading-tight">
                            Dropped as their main single with your featured verse
                          </p>
                        </button>

                        <button
                          type="button"
                          onClick={() => setGuestFeatureFormat('Album')}
                          className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                            guestFeatureFormat === 'Album'
                              ? 'bg-pink-500/15 border-pink-500/50 shadow-lg shadow-pink-500/10'
                              : 'bg-white/[0.02] border-white/5 hover:bg-white/[0.04]'
                          }`}
                        >
                          <div className="flex items-center justify-between mb-1.5">
                            <span className="text-[11px] font-black uppercase tracking-wider text-white">On Their Album</span>
                            <div className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center shrink-0 ${guestFeatureFormat === 'Album' ? 'border-pink-500 bg-pink-500' : 'border-white/20'}`}>
                              {guestFeatureFormat === 'Album' && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                            </div>
                          </div>
                          <p className="text-[8px] text-zinc-400 leading-tight">
                            Track on their upcoming LP/album project
                          </p>
                        </button>
                      </div>
                    </div>

                    {/* Album Name (if On Their Album selected) */}
                    {guestFeatureFormat === 'Album' && (
                      <div className="space-y-1.5 animate-in fade-in slide-in-from-top-2 duration-200">
                        <label className="text-[9px] font-black uppercase tracking-[0.2em] text-pink-400 px-1 flex items-center justify-between">
                          <span>Their Album Title</span>
                          <span className="text-zinc-500 font-mono text-[8px]">In announcement tweet</span>
                        </label>
                        <input
                          type="text"
                          value={guestFeatureAlbumTitle}
                          onChange={(e) => setGuestFeatureAlbumTitle(e.target.value)}
                          placeholder="e.g. For All The Dogs, 1989 (Taylor's Version), SOS..."
                          className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-pink-500/30 text-white text-sm font-bold placeholder:text-zinc-600 focus:outline-none focus:border-pink-500"
                        />
                        <p className="text-[9px] text-zinc-500 px-1 leading-normal">
                          Announcement tweet will say: <span className="text-zinc-300 italic">&ldquo;{guestFeatureLeadArtist || '[Artist]'} announces that {artist.name} will be featured on their upcoming album &lsquo;{guestFeatureAlbumTitle || '[Album]'}&rsquo; with the track &ldquo;{guestFeatureSongName || '[Song]'}&rdquo;!&rdquo;</span>
                        </p>
                      </div>
                    )}

                    {/* Genre & Duration */}
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-[9px] font-black uppercase tracking-widest text-zinc-500 px-1">Genre</label>
                        <select
                          value={guestFeatureGenre}
                          onChange={(e) => setGuestFeatureGenre(e.target.value as Genre)}
                          className="w-full px-4 py-3 rounded-xl bg-white/[0.04] border border-white/10 text-white text-xs font-bold focus:outline-none focus:border-pink-500/50"
                        >
                          {GENRES.map(g => (
                            <option key={g} value={g} className="bg-zinc-900 text-white">{g}</option>
                          ))}
                        </select>
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-[9px] font-black uppercase tracking-widest text-zinc-500 px-1">Duration</label>
                        <input
                          type="text"
                          value={guestFeatureDuration}
                          onChange={(e) => setGuestFeatureDuration(e.target.value)}
                          placeholder="3:15"
                          className="w-full px-4 py-3 rounded-xl bg-white/[0.04] border border-white/10 text-white text-xs font-bold focus:outline-none focus:border-pink-500/50 font-mono"
                        />
                      </div>
                    </div>

                    {/* Action buttons */}
                    <div className="space-y-2.5 pt-1">
                      <button
                        type="button"
                        onClick={() => handleRecordGuestFeature(false)}
                        disabled={isRecordingGuestFeature || !guestFeatureLeadArtist.trim() || !guestFeatureSongName.trim() || (guestFeatureFormat === 'Album' && !guestFeatureAlbumTitle.trim())}
                        className="w-full py-3.5 bg-white/10 hover:bg-white/15 text-white rounded-2xl text-[11px] font-black uppercase tracking-[0.15em] border border-white/10 disabled:opacity-40 transition-all hover:scale-[1.01] active:scale-95 flex items-center justify-center gap-2 cursor-pointer"
                      >
                        {isRecordingGuestFeature ? (
                          <><div className="w-2 h-2 rounded-full bg-white animate-pulse" /> RECORDING & STORING FEATURE...</>
                        ) : (
                          <>Save Track to Vault (Schedule in Release Tab)</>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleRecordGuestFeature(true)}
                        disabled={isRecordingGuestFeature || !guestFeatureLeadArtist.trim() || !guestFeatureSongName.trim() || (guestFeatureFormat === 'Album' && !guestFeatureAlbumTitle.trim())}
                        className="w-full py-3.5 bg-gradient-to-r from-pink-500 to-rose-600 hover:from-pink-400 hover:to-rose-500 text-white rounded-2xl text-[11px] font-black uppercase tracking-[0.15em] shadow-lg shadow-pink-500/25 disabled:opacity-40 transition-all hover:scale-[1.01] active:scale-95 flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <Icons.Sparkles size={15} />
                        Drop Immediately (Post Tweets Today!)
                      </button>
                    </div>
                  </div>
                </div>

                {/* Vault of Existing Guest Features */}
                {(() => {
                  const guestSongs = (artist.songs || []).filter(s => s.isPlayerFeature);
                  if (guestSongs.length === 0) return null;
                  return (
                    <div className="glass-card rounded-3xl p-4 border border-white/5 space-y-4">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <div className="w-2 h-2 rounded-full bg-pink-500 shadow-[0_0_10px_rgba(244,63,94,0.8)] shrink-0" />
                          <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-white truncate">Guest Features ({guestSongs.length})</h4>
                        </div>
                        <button
                          onClick={() => { setActiveTab('release'); setDistributionSection('guest_features'); }}
                          className="text-[9px] font-black uppercase tracking-wider text-pink-400 hover:underline flex items-center gap-1 cursor-pointer shrink-0"
                        >
                          Manage →
                        </button>
                      </div>
                      <div className="grid grid-cols-1 gap-2.5">
                        {guestSongs.map(s => (
                          <div key={s.id} className="p-3 rounded-2xl bg-white/[0.02] border border-white/5 flex items-center justify-between gap-3">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div className="w-11 h-11 rounded-xl bg-zinc-800 overflow-hidden shrink-0 border border-white/10">
                                {s.originalCoverArt || s.coverArt ? (
                                  <img src={s.originalCoverArt || s.coverArt} className="w-full h-full object-cover" alt="" />
                                ) : (
                                  <div className="w-full h-full flex items-center justify-center text-zinc-600"><Icons.Music size={15} /></div>
                                )}
                              </div>
                              <div className="min-w-0">
                                <p className="font-bold text-white text-xs truncate">{s.title}</p>
                                <p className="text-[10px] text-zinc-400 truncate">
                                  {s.primaryArtist} feat. <span className="text-pink-400 font-bold">{artist.name}</span>
                                </p>
                                <span className="text-[8px] font-mono uppercase text-zinc-500 block">
                                  {s.featureReleaseFormat === 'Album' ? `Album: ${s.featureAlbumTitle || 'LP'}` : 'Single'}
                                </span>
                              </div>
                            </div>
                            <div className="text-right shrink-0 flex items-center gap-2">
                              <span className={`px-2 py-0.5 rounded-full text-[8px] font-black uppercase tracking-wider ${
                                s.status === 'Released'
                                  ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                                  : s.status === 'Scheduled'
                                  ? 'bg-indigo-500/20 text-indigo-400 border border-indigo-500/30'
                                  : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                              }`}>
                                {s.status}
                              </span>
                              {s.status === 'Recorded' && (
                                <button
                                  onClick={() => { setActiveTab('release'); setDistributionSection('guest_features'); setSelectedGuestFeatureSongId(s.id); }}
                                  className="px-2.5 py-1 rounded-full bg-pink-500 hover:bg-pink-400 text-white font-black text-[8px] uppercase tracking-wider transition-all cursor-pointer"
                                >
                                  Release
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })()}
              </div>
            ) : (
              <>
             <div className="text-center space-y-1.5 mb-5 flex flex-col items-center">
               <div className="w-11 h-11 rounded-2xl bg-indigo-500/20 flex items-center justify-center border border-indigo-500/30 text-indigo-400 shadow-[0_0_24px_rgba(99,102,241,0.2)] mb-1">
                 <Icons.Mic size={22} />
               </div>
               <h2 className="text-2xl font-black tracking-tighter uppercase italic">The Booth</h2>
               <p className="text-zinc-500 text-[9px] font-black uppercase tracking-[0.2em]">
                 Craft your next record • <span className="text-indigo-400 font-bold">{selectedStudioTier === 'TopTier' ? 'World-Class Analog' : selectedStudioTier === 'Indie' ? 'Commercial Pro' : 'Home / DIY'}</span>
               </p>
             </div>

             <div className="glass-card rounded-3xl p-4 grid grid-cols-1 gap-5 border-white/10 shadow-[0_30px_60px_rgba(0,0,0,0.8)] relative overflow-hidden">
               <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-indigo-500 to-transparent opacity-50" />
               
               {/* Left Column: Artwork & Studio Tier Selection */}
               <div className="space-y-4">
                  <div className="aspect-square max-h-56 w-full rounded-2xl bg-white/[0.02] border-2 border-dashed border-white/10 flex flex-col items-center justify-center text-zinc-600 hover:text-white hover:border-indigo-500 hover:bg-indigo-500/5 transition-all cursor-pointer overflow-hidden relative group shadow-inner" onClick={() => coverInputRef.current?.click()}>
                    {newTrack.coverArt ? (
                      <img loading="lazy" decoding="async" src={newTrack.coverArt} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" alt="Cover Art" />
                    ) : (
                      <>
                        <div className="w-12 h-12 bg-white/5 rounded-full flex items-center justify-center mb-2.5 group-hover:scale-110 transition-transform"><Icons.Upload /></div>
                        <span className="text-[10px] font-black uppercase tracking-widest">Select Artwork</span>
                      </>
                    )}
                    <input type="file" ref={coverInputRef} className="hidden" accept="image/*" onChange={(e) => handleImageUpload(e, 'cover')} />
                  </div>

                  {/* Studio Tier Selector */}
                  <div className="space-y-3 pt-2">
                    <label className="text-[9px] font-black text-zinc-500 uppercase tracking-[0.3em] px-1">Recording Studio Facility</label>
                    <div className="space-y-2.5">
                      {[
                        {
                          tier: 'Home' as StudioTier,
                          name: 'Bedroom / DIY Studio',
                          cost: '$350',
                          badge: 'Lo-Fi / Indie',
                          desc: 'Direct USB interface, raw acoustic space. Perfect for indie/DIY aesthetics.'
                        },
                        {
                          tier: 'Indie' as StudioTier,
                          name: 'Commercial Indie Studio',
                          cost: '$2,500',
                          badge: 'Pro Grade',
                          desc: 'SSL 4000 console, Neumann mics, dedicated mixing engineer.'
                        },
                        {
                          tier: 'TopTier' as StudioTier,
                          name: 'World-Class Analog Studio',
                          cost: '$15,000',
                          badge: 'Abbey Road / Electric Lady',
                          desc: 'Legendary tube gear, master tape warmth. Critical darling & audiophile mix.'
                        }
                      ].map(st => {
                        const isSelected = selectedStudioTier === st.tier;
                        return (
                          <div
                            key={st.tier}
                            onClick={() => setSelectedStudioTier(st.tier)}
                            className={`p-3 rounded-xl border transition-all cursor-pointer ${
                              isSelected
                                ? 'bg-indigo-600/15 border-indigo-500/60 shadow-[0_0_20px_rgba(99,102,241,0.15)]'
                                : 'bg-white/[0.02] border-white/5 hover:border-white/20 hover:bg-white/[0.04]'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-1.5 min-w-0">
                                <span className={`text-xs font-black tracking-tight truncate ${isSelected ? 'text-white' : 'text-zinc-300'}`}>
                                  {st.name}
                                </span>
                                <span className="text-[8px] font-black px-1.5 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 shrink-0">
                                  {st.badge}
                                </span>
                              </div>
                              <span className="text-xs font-black text-emerald-400 font-mono shrink-0">{st.cost}</span>
                            </div>
                            <p className="text-[10px] text-zinc-500 mt-1 font-medium leading-relaxed">{st.desc}</p>
                          </div>
                        );
                      })}
                    </div>
                  </div>
               </div>

               {/* Right Column: Metadata, Lyrics, Features, and Cost Breakdown */}
               <div className="flex flex-col justify-between space-y-5">
                  <div className="space-y-4">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between px-1">
                        <label className="text-[9px] font-black text-zinc-500 uppercase tracking-[0.2em]">Track Metadata</label>
                        <button 
                          onClick={handleAISuggestions}
                          disabled={isGeneratingSuggestions}
                          className="flex items-center gap-1.5 text-[9px] font-black text-indigo-400 uppercase tracking-widest hover:text-indigo-300 transition-colors disabled:opacity-50 bg-indigo-500/10 px-2.5 py-1 rounded-full border border-indigo-500/20"
                        >
                          <Icons.Sparkles size={11} /> {isGeneratingSuggestions ? "Thinking..." : "AI Suggest Title"}
                        </button>
                      </div>
                      <input type="text" value={newTrack.title} onChange={e => setNewTrack(prev => ({...prev, title: e.target.value}))} className="w-full h-11 px-4 rounded-xl bg-white/[0.03] border border-white/10 font-black text-sm placeholder:text-zinc-700 outline-none focus:border-indigo-500 focus:bg-indigo-500/5 transition-all shadow-inner text-white" placeholder="Enter song title..." />
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between px-1">
                          <label className="text-[9px] font-black text-zinc-500 uppercase tracking-[0.2em]">Length</label>
                          <span className="text-[8px] font-bold text-indigo-400/80">+20% 2:00-2:30</span>
                        </div>
                        <input type="text" value={newTrack.duration} onChange={e => setNewTrack(prev => ({...prev, duration: e.target.value}))} className="w-full h-11 px-3.5 rounded-xl bg-white/[0.03] border border-white/10 font-bold text-sm outline-none focus:border-indigo-500 transition-colors shadow-inner text-white" placeholder="2:25" />
                        <p className="text-[8px] text-zinc-500 px-1 leading-tight">Shorter tracks loop more frequently in playlists.</p>
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-[9px] font-black text-zinc-500 uppercase tracking-[0.2em] px-1">Sonic Genre</label>
                        <select value={newTrack.genre} onChange={e => setNewTrack(prev => ({...prev, genre: e.target.value as Genre}))} className="w-full h-11 px-3.5 rounded-xl bg-white/[0.03] border border-white/10 font-bold text-sm appearance-none cursor-pointer outline-none focus:border-indigo-500 transition-colors shadow-inner text-white">
                          {GENRES.map(g => <option key={g} value={g} className="text-black bg-white">{g}</option>)}
                        </select>
                      </div>
                    </div>

                    {/* Lyric Depth Selector */}
                    <div className="space-y-1.5">
                      <label className="text-[9px] font-black text-zinc-500 uppercase tracking-[0.2em] px-1">Lyricism & Compositional Depth</label>
                      <div className="grid grid-cols-3 gap-1.5">
                        {[
                          { id: 'Light' as LyricDepth, label: 'Light / Catchy', desc: 'Viral hooks' },
                          { id: 'Standard' as LyricDepth, label: 'Commercial Pro', desc: 'Balanced' },
                          { id: 'Poetic' as LyricDepth, label: 'Poetic / Deep', desc: 'Nuanced' }
                        ].map(ld => {
                          const isSel = selectedLyricDepth === ld.id;
                          return (
                            <button
                              key={ld.id}
                              type="button"
                              onClick={() => setSelectedLyricDepth(ld.id)}
                              className={`p-2 rounded-xl border text-left transition-all ${
                                isSel
                                  ? 'bg-purple-600/20 border-purple-500/70 text-purple-300 shadow-[0_0_15px_rgba(168,85,247,0.15)]'
                                  : 'bg-white/[0.02] border-white/5 hover:border-white/20 text-zinc-400'
                              }`}
                            >
                              <p className="text-[10px] font-black tracking-tight leading-tight">{ld.label}</p>
                              <p className="text-[8px] text-zinc-500 mt-0.5 leading-tight">{ld.desc}</p>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Collab / Features */}
                    <div className="space-y-2.5 border-t border-white/5 pt-3">
                      <div className="flex items-center justify-between px-1">
                        <label className="text-[9px] font-black text-zinc-500 uppercase tracking-[0.3em]">Collab / Features</label>
                        <span className="text-[9px] font-black text-indigo-400 bg-indigo-500/10 px-3 py-0.5 rounded-full border border-indigo-500/20">
                          {newTrack.featuredArtists.length} Selected (+${featureTotalCost.toLocaleString()})
                        </span>
                      </div>

                      <div className="relative">
                        <input 
                          type="text" 
                          value={studioSearchQuery} 
                          onChange={e => setStudioSearchQuery(e.target.value)} 
                          className="w-full h-10 pl-9 pr-4 rounded-xl bg-white/[0.03] border border-white/10 font-medium text-xs placeholder:text-zinc-600 outline-none focus:border-indigo-500 transition-all shadow-inner text-white"
                          placeholder="Search collaborators..." 
                        />
                        <div className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-600">
                          <Icons.Search size={13} />
                        </div>
                      </div>

                      <div className="max-h-28 overflow-y-auto rounded-xl border border-white/5 bg-black/40 divide-y divide-white/5 custom-scrollbar">
                        {filteredStudioArtists.map(art => {
                          const isSelected = newTrack.featuredArtists.includes(art.name);
                          return (
                            <div 
                              key={art.name} 
                              onClick={() => {
                                if (isSelected) {
                                  setNewTrack(prev => ({
                                    ...prev,
                                    featuredArtists: prev.featuredArtists.filter(name => name !== art.name)
                                  }));
                                } else {
                                  setNewTrack(prev => ({
                                    ...prev,
                                    featuredArtists: [...prev.featuredArtists, art.name]
                                  }));
                                }
                              }}
                              className={`flex items-center gap-3 p-2 cursor-pointer transition-all ${isSelected ? 'bg-indigo-500/10' : 'hover:bg-white/[0.01]'}`}
                            >
                              <span className="text-sm">{art.avatar || '🎙️'}</span>
                              <div className="flex-1 min-w-0">
                                <p className="font-bold text-[11px] text-white truncate">{art.name}</p>
                                <p className="text-[8px] text-zinc-500 truncate">{art.genre} • +${featureFeePerArtist.toLocaleString()} fee</p>
                              </div>
                              <div className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center ${isSelected ? 'border-indigo-500 bg-indigo-500' : 'border-white/20'}`}>
                                {isSelected && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Budget & Recording Commit */}
                  <div className="space-y-3 pt-2">
                    <div className="p-3.5 rounded-2xl bg-white/[0.02] border border-white/10 flex items-center justify-between text-xs font-bold">
                      <div className="space-y-0.5">
                        <p className="text-zinc-400 text-[10px] uppercase font-black tracking-widest">Total Recording Investment</p>
                        <p className="text-zinc-500 text-[9px]">
                          Facility: ${studioBaseCost.toLocaleString()} {studioFameMultiplier > 1 ? `(${Math.round((studioFameMultiplier - 1) * 100)}% fame security lockout)` : ''} {featureTotalCost > 0 ? `+ Guest Fees: $${featureTotalCost.toLocaleString()}` : ''}
                        </p>
                      </div>
                      <span className="text-base font-black text-emerald-400 font-mono">
                        ${totalStudioRecordingCost.toLocaleString()}
                      </span>
                    </div>

                    <button 
                      onClick={handleRecordSong} 
                      disabled={isRecording || !newTrack.title.trim() || artist.stats.money < totalStudioRecordingCost} 
                      className="w-full py-3.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl text-[11px] font-black uppercase tracking-[0.2em] shadow-[0_20px_50px_rgba(79,70,229,0.3)] disabled:opacity-40 transition-all hover:scale-[1.01] active:scale-95 flex items-center justify-center gap-2.5"
                    >
                      {isRecording ? (
                        <><div className="w-2 h-2 rounded-full bg-white animate-pulse" /> SPLICING & MASTERING STEMS...</>
                      ) : artist.stats.money < totalStudioRecordingCost ? (
                        `Insufficient Funds (Need $${totalStudioRecordingCost.toLocaleString()})`
                      ) : (
                        `Commit to Master (-$${totalStudioRecordingCost.toLocaleString()})`
                      )}
                    </button>
                  </div>
               </div>
             </div>
             </>
           )}
          </div>
        )}
        {activeTab === 'release' && (
          <div className="w-full max-w-[430px] mx-auto px-3 py-4 pb-16 animate-in slide-in-from-bottom-10 duration-500">
             <div className="flex flex-col gap-3 mb-5">
               <div className="space-y-1.5">
                 <div className="flex items-center gap-3">
                   <div className="w-9 h-9 rounded-xl bg-indigo-500/20 flex items-center justify-center border border-indigo-500/30 text-indigo-400 shadow-[0_0_20px_rgba(99,102,241,0.2)] shrink-0">
                     <Icons.Upload size={18} />
                   </div>
                   <h2 className="text-2xl font-black tracking-tighter uppercase italic leading-none">Distribution</h2>
                 </div>
                 <p className="text-zinc-500 text-[9px] font-black uppercase tracking-[0.2em]">Project Packaging, Remixes & Strategic Chart Battles</p>
               </div>

               {/* Section Mode Toggle (Projects vs Multi-Versions / Remixes vs Guest Features) */}
               <div className="grid grid-cols-3 gap-1 p-1 bg-white/5 rounded-2xl border border-white/5 shadow-2xl w-full">
                 <button
                   onClick={() => setDistributionSection('projects')}
                   className={`px-2 py-2 rounded-xl text-[9px] font-black uppercase tracking-wider transition-all flex items-center justify-center gap-1 cursor-pointer text-center ${
                     distributionSection === 'projects'
                       ? 'bg-indigo-600 text-white shadow-xl'
                       : 'text-zinc-400 hover:text-white hover:bg-white/5'
                   }`}
                 >
                   <Icons.Disc size={12} className="shrink-0" />
                   <span className="truncate">Projects</span>
                 </button>
                 <button
                   onClick={() => setDistributionSection('remixes')}
                   className={`px-2 py-2 rounded-xl text-[9px] font-black uppercase tracking-wider transition-all flex items-center justify-center gap-1 cursor-pointer text-center ${
                     distributionSection === 'remixes'
                       ? 'bg-[#00eb9c] text-black shadow-xl font-black'
                       : 'text-zinc-400 hover:text-white hover:bg-white/5'
                   }`}
                 >
                   <Icons.Sparkles size={12} className="shrink-0" />
                   <span className="truncate">Remixes</span>
                 </button>
                 <button
                   onClick={() => setDistributionSection('guest_features')}
                   className={`px-2 py-2 rounded-xl text-[9px] font-black uppercase tracking-wider transition-all flex items-center justify-center gap-1 cursor-pointer text-center ${
                     distributionSection === 'guest_features'
                       ? 'bg-gradient-to-r from-pink-500 to-rose-600 text-white shadow-xl font-black shadow-pink-500/25'
                       : 'text-zinc-400 hover:text-white hover:bg-white/5'
                   }`}
                 >
                   <Icons.Sparkles size={12} className="shrink-0" />
                   <span className="truncate">Features</span>
                 </button>
               </div>
             </div>

             {distributionSection === 'projects' ? (
               <>
                 <div className="flex p-1 bg-white/5 rounded-2xl border border-white/5 w-full shadow-2xl overflow-x-auto no-scrollbar mb-5">
                    {[ReleaseType.SINGLE, ReleaseType.ALBUM_SINGLE, ReleaseType.EP, ReleaseType.ALBUM, ReleaseType.COLLAB_ALBUM, ReleaseType.DELUXE, ReleaseType.RE_UP, ReleaseType.MIXTAPE, ReleaseType.LIVE_ALBUM, ReleaseType.COMPILATION].map(t => (
                      <button key={t} onClick={() => { setReleaseConfig(prev => ({ ...prev, type: t, selectedSongIds: [], baseProjectId: null, projectTitle: '', isLeadSingle: false })); setSelectedAlbumTitle(null); setSelectedTourId(null); }} className={`px-3.5 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all shrink-0 ${releaseConfig.type === t ? 'bg-indigo-600 text-white shadow-xl' : 'text-zinc-500 hover:text-white hover:bg-white/5'}`}>
                        {t === ReleaseType.ALBUM_SINGLE ? 'Album / EP Single' : t === ReleaseType.COMPILATION ? 'Compilation' : t === ReleaseType.COLLAB_ALBUM ? 'Collab Album' : t}
                      </button>
                    ))}
                 </div>
              
                 <div className="grid grid-cols-1 gap-5">
                   <div className="space-y-5">
                     <div className="glass-card rounded-3xl p-4 min-h-0 flex flex-col border-white/10 shadow-2xl">
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                           <h3 className="text-[11px] font-black uppercase tracking-[0.2em] flex items-center gap-2">
                             <div className="w-1.5 h-1.5 rounded-full bg-indigo-500 shadow-[0_0_10px_rgba(99,102,241,0.8)] shrink-0" />
                             <span className="truncate">{releaseConfig.type === ReleaseType.ALBUM_SINGLE ? (selectedAlbumTitle ? `${selectedAlbumTitle} Tracks` : "Select an Album or EP") : releaseConfig.type === ReleaseType.LIVE_ALBUM ? (selectedTourId ? "Setlist Tracks" : "Select a Tour") : "Track List Compilation"}</span>
                           </h3>
                           {selectedTourId && releaseConfig.type === ReleaseType.LIVE_ALBUM && (
                             <button
                               onClick={() => {
                                 setSelectedTourId(null);
                                 setReleaseConfig(prev => ({ ...prev, selectedSongIds: [], projectTitle: '', projectCover: null }));
                               }}
                               className="px-4 py-1.5 rounded-full text-[10px] font-black uppercase bg-white/5 hover:bg-white/10 text-indigo-400 border border-white/5 transition-all"
                             >
                               ← Back to Tours
                             </button>
                           )}
                           {selectedAlbumTitle && releaseConfig.type === ReleaseType.ALBUM_SINGLE && (
                             <button
                               onClick={() => setSelectedAlbumTitle(null)}
                               className="px-4 py-1.5 rounded-full text-[10px] font-black uppercase bg-white/5 hover:bg-white/10 text-indigo-400 border border-white/5 transition-all"
                             >
                               ← Back to Albums & EPs
                             </button>
                           )}
                           {(!selectedAlbumTitle || releaseConfig.type !== ReleaseType.ALBUM_SINGLE) && releaseConfig.type !== ReleaseType.LIVE_ALBUM && (
                             <div className="flex items-center gap-3">
                               {releaseConfig.type !== ReleaseType.SINGLE && (
                                 <button
                                   type="button"
                                   onClick={() => {
                                     const perspectiveSongs = activeMember
                                       ? (artist.songs || []).filter(s => s.memberId === activeMember.id || s.artistName === activeMember.name)
                                       : (artist.songs || []).filter(s => !s.memberId || s.artistName === artist.name);

                                     const eligibleSongs = perspectiveSongs.filter(s => {
                                       if (releaseConfig.type === ReleaseType.DELUXE || releaseConfig.type === ReleaseType.RE_UP) {
                                         const isRecordedBonus = s.status === 'Recorded' && (!s.projectTitle || s.projectTitle.trim() === '' || s.projectTitle !== releaseConfig.baseProjectId);
                                         const isPreSingleNotOnProject = (s.status === 'Released' || s.status === 'Scheduled') && (s.wasSingle || s.releaseType === ReleaseType.SINGLE || s.releaseType === ReleaseType.ALBUM_SINGLE) && (!s.projectTitle || s.projectTitle.trim() === '');
                                         return isRecordedBonus || isPreSingleNotOnProject;
                                       }
                                       if (releaseConfig.type === ReleaseType.COMPILATION) {
                                         return s.status === 'Released';
                                       }
                                       return s.status === 'Recorded' || 
                                              ((s.status === 'Released' || s.status === 'Scheduled') && (s.wasSingle || s.releaseType === ReleaseType.SINGLE || s.releaseType === ReleaseType.ALBUM_SINGLE || !s.projectTitle || (releaseConfig.projectTitle && s.projectTitle === releaseConfig.projectTitle)));
                                     });

                                     const allSelected = eligibleSongs.length > 0 && eligibleSongs.every(s => releaseConfig.selectedSongIds.includes(s.id));
                                     if (allSelected) {
                                       setReleaseConfig(prev => ({ ...prev, selectedSongIds: [] }));
                                     } else {
                                       const firstWithProject = eligibleSongs.find(s => s.projectTitle);
                                       setReleaseConfig(prev => ({
                                         ...prev,
                                         selectedSongIds: eligibleSongs.map(s => s.id),
                                         projectTitle: prev.projectTitle || firstWithProject?.projectTitle || '',
                                         projectCover: prev.projectCover || firstWithProject?.coverArt || firstWithProject?.originalCoverArt || null
                                       }));
                                     }
                                   }}
                                   className="px-3.5 py-1.5 rounded-full text-[10px] font-black uppercase bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-400 border border-indigo-500/30 transition-all hover:scale-105"
                                 >
                                   Select All Tracks
                                 </button>
                               )}
                               <span className="text-[10px] font-black text-indigo-400 bg-indigo-500/10 px-4 py-1.5 rounded-full uppercase tracking-widest border border-indigo-500/20">{releaseConfig.selectedSongIds.length} Selected</span>
                             </div>
                           )}
                        </div>
                        <div className="flex-1 grid grid-cols-1 gap-2.5 overflow-y-auto max-h-[380px] pr-1 custom-scroll">
                           {releaseConfig.type === ReleaseType.LIVE_ALBUM ? (
                             !selectedTourId ? (
                               (artist.tours && artist.tours.length > 0) ? (
                                 artist.tours.map(tour => (
                                   <button
                                     key={tour.id}
                                     onClick={() => {
                                       setSelectedTourId(tour.id);
                                       setReleaseConfig(prev => ({
                                         ...prev,
                                         selectedSongIds: tour.setlist || [],
                                         projectTitle: `Live from the ${tour.name}`,
                                         projectCover: tour.poster || null
                                       }));
                                     }}
                                     className="group relative flex items-center gap-3 p-3.5 rounded-2xl border border-white/5 bg-white/[0.01] hover:bg-white/5 hover:border-white/10 hover:shadow-xl text-left transition-all"
                                   >
                                     <div className="w-12 h-12 rounded-xl bg-zinc-800 flex items-center justify-center overflow-hidden shrink-0 shadow-xl border border-white/5 group-hover:scale-105 transition-transform">
                                       {tour.poster ? (
                                         <img loading="lazy" decoding="async" src={tour.poster} className="w-full h-full object-cover" />
                                       ) : (
                                         <div className="w-full h-full bg-indigo-500/10 flex items-center justify-center border border-indigo-500/20 text-indigo-400">
                                           <Icons.Calendar size={20} />
                                         </div>
                                       )}
                                     </div>
                                     <div className="min-w-0 pr-6">
                                       <p className="font-black text-white/90 group-hover:text-white text-sm tracking-tight truncate uppercase italic transition-colors">
                                         {tour.name}
                                       </p>
                                       <p className="text-[9px] text-zinc-500 font-bold uppercase tracking-widest mt-1 font-mono truncate">
                                         {tour.status} • {tour.setlist?.length || 0} Song{(tour.setlist?.length || 0) !== 1 ? 's' : ''}
                                       </p>
                                     </div>
                                     <div className="absolute right-4 text-zinc-600 group-hover:text-white transition-colors">
                                       <Icons.ChevronRight size={16} />
                                     </div>
                                   </button>
                                 ))
                               ) : (
                                 <div className="flex flex-col items-center justify-center text-zinc-700 space-y-3 py-12 px-4 text-center border-2 border-dashed border-white/5 rounded-2xl bg-white/[0.01]">
                                   <Icons.Map size={32} className="text-zinc-800" />
                                   <p className="text-[9px] font-black uppercase tracking-[0.2em] font-mono">
                                     No tours found. Go on a tour first to release a Live Album!
                                   </p>
                                 </div>
                               )
                             ) : (() => {
                               const tour = artist.tours?.find(t => t.id === selectedTourId);
                               const setlistSongs = (artist.songs || []).filter(s => tour?.setlist?.includes(s.id));
                               
                               return (
                                 <div className="space-y-4">
                                   <div className="flex items-center justify-between border-b border-white/5 pb-3">
                                     <div className="flex items-center gap-3 min-w-0">
                                       <div className="w-10 h-10 rounded-xl overflow-hidden bg-zinc-800 border border-white/10 shrink-0">
                                         {tour?.poster ? (
                                           <img loading="lazy" decoding="async" src={tour.poster} className="w-full h-full object-cover" />
                                         ) : (
                                           <div className="w-full h-full bg-indigo-500/10 flex items-center justify-center border border-indigo-500/20 text-indigo-400">
                                             <Icons.Calendar size={18} />
                                           </div>
                                         )}
                                       </div>
                                       <div className="min-w-0">
                                         <h4 className="font-black text-white text-sm uppercase italic tracking-tight truncate">{tour?.name}</h4>
                                         <p className="text-[9px] font-bold text-zinc-500 uppercase tracking-widest truncate">{tour?.status} • {tour?.type}</p>
                                       </div>
                                     </div>
                                   </div>
                                   
                                   <h5 className="text-[10px] font-black text-zinc-400 uppercase tracking-widest px-1">Tour Setlist Tracks ({setlistSongs.length})</h5>
                                   <div className="grid grid-cols-1 gap-2.5">
                                     {setlistSongs.map((s, index) => (
                                       <div key={s.id} className="flex items-center gap-3 p-3 rounded-xl bg-white/[0.02] border border-white/5">
                                         <div className="w-7 h-7 rounded-lg bg-indigo-600/20 flex items-center justify-center font-mono font-black text-[11px] text-indigo-400 shrink-0">
                                           {index + 1}
                                         </div>
                                         <div className="min-w-0 flex-1">
                                           <p className="font-bold text-white text-xs truncate uppercase italic">{s.title}</p>
                                           <p className="text-[9px] font-bold text-zinc-500 uppercase tracking-wider mt-0.5">{s.duration} • {s.genre}</p>
                                         </div>
                                       </div>
                                     ))}
                                   </div>
                                 </div>
                               );
                             })()
                           ) : releaseConfig.type === ReleaseType.ALBUM_SINGLE && !selectedAlbumTitle ? (
                             projectsWithEligibleSongs.length > 0 ? (
                               projectsWithEligibleSongs.map(project => (
                                 <button
                                   key={project.title}
                                   onClick={() => setSelectedAlbumTitle(project.title)}
                                   className="group relative flex items-center gap-3 p-3.5 rounded-2xl border border-white/5 bg-white/[0.01] hover:bg-white/5 hover:border-white/10 hover:shadow-xl text-left transition-all"
                                 >
                                   <div className="w-12 h-12 rounded-xl bg-zinc-800 flex items-center justify-center overflow-hidden shrink-0 shadow-xl border border-white/5 group-hover:scale-105 transition-transform">
                                     {project.cover ? (
                                       <img loading="lazy" decoding="async" src={project.cover} className="w-full h-full object-cover" />
                                     ) : (
                                       <Icons.Music className="text-zinc-500" />
                                     )}
                                   </div>
                                   <div className="min-w-0 pr-6">
                                     <p className="font-black text-white/90 group-hover:text-white text-sm tracking-tight truncate uppercase italic transition-colors">
                                       {project.title}
                                     </p>
                                     <p className="text-[9px] text-zinc-500 font-bold uppercase tracking-widest mt-1 font-mono truncate">
                                       {project.songs.length} Track{project.songs.length > 1 ? 's' : ''} {project.type === ReleaseType.EP ? <span className="text-purple-400 font-bold ml-1">• EP</span> : <span className="text-indigo-400 font-bold ml-1">• ALBUM</span>}{project.isScheduled && <span className="text-amber-400 font-bold ml-1">• SCHED</span>}
                                     </p>
                                   </div>
                                   <div className="absolute right-4 text-zinc-600 group-hover:text-white transition-colors">
                                     <Icons.ChevronRight size={16} />
                                   </div>
                                 </button>
                               ))
                             ) : (
                               <div className="flex flex-col items-center justify-center text-zinc-700 space-y-3 py-12 px-4 text-center border-2 border-dashed border-white/5 rounded-2xl bg-white/[0.01]">
                                 <Icons.Mic size={32} className="text-zinc-800" />
                                 <p className="text-[9px] font-black uppercase tracking-[0.2em] font-mono">
                                   No available albums or EPs found with unreleased singles.
                                 </p>
                               </div>
                             )
                           ) : (() => {
                             const perspectiveSongs = activeMember
                               ? (artist.songs || []).filter(s => s.memberId === activeMember.id || s.artistName === activeMember.name)
                               : (artist.songs || []).filter(s => !s.memberId || s.artistName === artist.name);

                             const songsToRender = perspectiveSongs.filter(s => {
                               if (releaseConfig.type === ReleaseType.SINGLE) {
                                  return s.status === 'Recorded' || ((s.status === 'Scheduled' || s.status === 'Released') && !s.wasSingle && !!s.projectTitle && (s.releaseType === ReleaseType.EP || s.releaseType === ReleaseType.ALBUM || s.releaseType === ReleaseType.DELUXE));
                               }
                               if (releaseConfig.type === ReleaseType.ALBUM_SINGLE) {
                                  return (s.status === 'Released' || s.status === 'Scheduled' || s.status === 'Recorded') && !s.wasSingle && (s.releaseType === ReleaseType.ALBUM || s.releaseType === ReleaseType.EP || s.releaseType === ReleaseType.DELUXE || !s.releaseType) && s.projectTitle === selectedAlbumTitle;
                               }
                               if (releaseConfig.type === ReleaseType.DELUXE || releaseConfig.type === ReleaseType.RE_UP) {
                                  const isRecordedBonus = s.status === 'Recorded' && (!s.projectTitle || s.projectTitle.trim() === '' || s.projectTitle !== releaseConfig.baseProjectId);
                                  const isPreSingleNotOnProject = (s.status === 'Released' || s.status === 'Scheduled') && (s.wasSingle || s.releaseType === ReleaseType.SINGLE || s.releaseType === ReleaseType.ALBUM_SINGLE) && (!s.projectTitle || s.projectTitle.trim() === '');
                                  return isRecordedBonus || isPreSingleNotOnProject;
                               }
                               if (releaseConfig.type === ReleaseType.COMPILATION) {
                                 return s.status === 'Released';
                               }
                               if (s.status === 'Recorded') return true;
                               if (s.status === 'Released' && (s.wasSingle || s.releaseType === ReleaseType.SINGLE)) return true;
                               if (s.status === 'Scheduled' && (s.wasSingle || s.releaseType === ReleaseType.SINGLE || s.releaseType === ReleaseType.ALBUM_SINGLE || !s.projectTitle || (releaseConfig.projectTitle && s.projectTitle === releaseConfig.projectTitle))) return true;
                               return false;
                             });

                             return songsToRender.length > 0 ? (
                               songsToRender.map(s => (
                                 <button key={s.id} onClick={() => {
                                     if (releaseConfig.type === ReleaseType.SINGLE) { 
                                         setReleaseConfig(prev => ({ 
                                           ...prev, 
                                           selectedSongIds: [s.id], 
                                           projectTitle: s.projectTitle || '',
                                          projectCover: s.coverArt || s.originalCoverArt || prev.projectCover || null
                                        })); 
                                      } else if (releaseConfig.type === ReleaseType.ALBUM_SINGLE) {
                                        setReleaseConfig(prev => ({ 
                                          ...prev, 
                                          selectedSongIds: [s.id], 
                                          projectTitle: s.projectTitle || selectedAlbumTitle || '',
                                          projectCover: s.coverArt || s.originalCoverArt || prev.projectCover || null
                                        })); 
                                      }
                                     else { 
                                       setReleaseConfig(prev => {
                                         const isSelected = prev.selectedSongIds.includes(s.id);
                                         const nextSelected = isSelected ? prev.selectedSongIds.filter(id => id !== s.id) : [...prev.selectedSongIds, s.id];
                                         return {
                                           ...prev,
                                           selectedSongIds: nextSelected,
                                           projectTitle: prev.projectTitle || s.projectTitle || '',
                                           projectCover: prev.projectCover || s.coverArt || s.originalCoverArt || null
                                         };
                                       }); 
                                     }
                                   }} className={`group relative flex items-center gap-3 p-3.5 rounded-2xl border text-left transition-all ${releaseConfig.selectedSongIds.includes(s.id) ? 'border-indigo-500 bg-indigo-500/10 shadow-[0_0_20px_rgba(99,102,241,0.15)]' : 'border-white/5 bg-white/[0.01] hover:bg-white/5 hover:border-white/10 hover:shadow-xl'}`}>
                                   <div className="w-12 h-12 rounded-xl bg-zinc-800 flex items-center justify-center overflow-hidden shrink-0 shadow-xl border border-white/5 group-hover:scale-105 transition-transform">
                                     {s.originalCoverArt ? <img loading="lazy" decoding="async" src={s.originalCoverArt} className="w-full h-full object-cover" /> : (s.coverArt ? <img loading="lazy" decoding="async" src={s.coverArt} className="w-full h-full object-cover" /> : <Icons.Music className="text-zinc-500" />)}
                                   </div>
                                   <div className="min-w-0 pr-8">
                                     <div className="flex items-center gap-1.5 flex-wrap">
                                       <p className="font-black text-white/90 group-hover:text-white text-sm tracking-tight truncate uppercase italic transition-colors">{s.title}</p>
                                       {releaseConfig.bonusTrackIds?.includes(s.id) && (
                                         <span className="px-2 py-0.5 rounded-full text-[8px] font-black uppercase tracking-wider bg-pink-500/20 text-pink-300 border border-pink-500/40">
                                           ★ {releaseConfig.bonusTrackPlatform || 'iTunes'} Bonus Track
                                         </span>
                                       )}
                                     </div>
                                     <p className="text-[9px] text-zinc-500 font-bold uppercase tracking-wider mt-1 font-mono">{s.duration} • {s.genre} {s.projectTitle && !s.wasSingle && s.releaseType !== ReleaseType.SINGLE && <span className="text-zinc-400 font-medium ml-1">({s.projectTitle})</span>} {s.status === 'Released' && <span className="text-indigo-400 ml-1">(LIVE)</span>} {s.status === 'Scheduled' && <span className="text-amber-400 ml-1">(SCHED)</span>}</p>
                                     {releaseConfig.type !== ReleaseType.SINGLE && releaseConfig.type !== ReleaseType.ALBUM_SINGLE && releaseConfig.selectedSongIds.includes(s.id) && (
                                       <div className="mt-1.5" onClick={(e) => e.stopPropagation()}>
                                         <button
                                           type="button"
                                           onClick={() => {
                                             setReleaseConfig(prev => {
                                               const current = prev.bonusTrackIds || [];
                                               const next = current.includes(s.id) ? current.filter(id => id !== s.id) : [...current, s.id];
                                               return { ...prev, bonusTrackIds: next };
                                             });
                                           }}
                                           className={`px-2 py-0.5 rounded-lg text-[8px] font-black uppercase tracking-wider border transition-all ${
                                             releaseConfig.bonusTrackIds?.includes(s.id)
                                               ? 'bg-pink-500 text-white border-pink-400 shadow-lg shadow-pink-500/30'
                                               : 'bg-white/5 hover:bg-pink-500/10 text-zinc-400 hover:text-pink-300 border-white/10'
                                           }`}
                                         >
                                           {releaseConfig.bonusTrackIds?.includes(s.id) ? `✓ Remove ${releaseConfig.bonusTrackPlatform || 'iTunes'} Bonus` : `+ Set as ${releaseConfig.bonusTrackPlatform || 'iTunes'} Bonus`}
                                         </button>
                                       </div>
                                     )}
                                   </div>
                                   <div className={`absolute right-3.5 w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all ${releaseConfig.selectedSongIds.includes(s.id) ? 'border-indigo-500 bg-indigo-600 shadow-[0_0_15px_rgba(79,70,229,0.5)] scale-105' : 'border-white/10 group-hover:border-white/30'}`}>
                                     {releaseConfig.selectedSongIds.includes(s.id) && <div className="w-2 h-2 rounded-full bg-white" />}
                                   </div>
                                 </button>
                               ))
                             ) : (
                               <div className="flex flex-col items-center justify-center text-zinc-700 space-y-3 py-12 px-4 text-center border-2 border-dashed border-white/5 rounded-2xl bg-white/[0.01]"><Icons.Mic size={32} className="text-zinc-800" /><p className="text-[9px] font-black uppercase tracking-[0.2em] font-mono">No available material found.</p></div>
                             );
                           })()}
                        </div>
                     </div>
                   </div>

                   <div className="space-y-5">
                      <div className="glass-card rounded-3xl p-4 space-y-5 border-white/10 shadow-2xl">
                         <h3 className="text-xs font-black uppercase tracking-[0.2em] flex items-center gap-2">
                           <div className="w-1.5 h-1.5 rounded-full bg-rose-500 shadow-[0_0_10px_rgba(244,63,94,0.8)]" />
                           Schedule Launch
                         </h3>
                         
                         {(releaseConfig.type === ReleaseType.DELUXE || releaseConfig.type === ReleaseType.RE_UP) && (
                           <div className="space-y-2 animate-in slide-in-from-top-4">
                              <label className="text-[9px] font-black text-zinc-500 uppercase tracking-widest px-1">Source Material</label>
                              <select 
                                value={releaseConfig.baseProjectId || ''} 
                                onChange={e => {
                                   const base = releasedProjects.find(p => p.title === e.target.value);
                                   const suffix = releaseConfig.type === ReleaseType.RE_UP ? '(Re-Up)' : '(Deluxe)';
                                   setReleaseConfig(prev => ({ 
                                      ...prev, 
                                      baseProjectId: e.target.value,
                                      projectTitle: `${e.target.value} ${suffix}`,
                                      projectCover: base?.cover || null
                                   }));
                                }}
                                className="w-full h-11 px-4 rounded-xl bg-white/[0.03] border border-white/10 font-bold text-sm appearance-none cursor-pointer outline-none focus:border-indigo-500 transition-colors"
                              >
                                 <option value="" disabled className="text-black bg-white">Select original project...</option>
                                 {releasedProjects.map(p => (
                                   <option key={p.title} value={p.title} className="text-black bg-white">{p.title}</option>
                                 ))}
                              </select>
                           </div>
                         )}

                          <div className="space-y-4 animate-in slide-in-from-top-4">
                            {releaseConfig.type !== ReleaseType.SINGLE && (
                              <div className="space-y-1.5">
                                <div className="flex items-center justify-between px-1">
                                  <label className="text-[9px] font-black text-zinc-500 uppercase tracking-widest">Project Name</label>
                                  {scheduledProjects.length > 0 && (
                                    <span className="text-[8px] text-zinc-500 font-bold uppercase tracking-wider">Scheduled available</span>
                                  )}
                                </div>
                                <input 
                                  type="text" 
                                  value={releaseConfig.projectTitle} 
                                  onChange={e => setReleaseConfig(prev => ({...prev, projectTitle: e.target.value}))}
                                  className="w-full h-12 px-4 rounded-xl bg-white/[0.03] border border-white/10 font-black text-base outline-none focus:border-indigo-500 focus:bg-indigo-500/5 transition-all uppercase placeholder:text-zinc-700"
                                  placeholder="Album title..."
                                />
                                {scheduledProjects.length > 0 && (
                                  <div className="flex flex-wrap gap-1.5 pt-1">
                                    <span className="text-[8px] font-black uppercase tracking-widest text-zinc-500 self-center mr-1">Scheduled:</span>
                                    {scheduledProjects.map(sp => (
                                      <button
                                        key={sp.title}
                                        type="button"
                                        onClick={() => {
                                          const spSongIds = sp.songs.map(s => s.id);
                                          setReleaseConfig(prev => ({
                                            ...prev,
                                            projectTitle: sp.title,
                                            projectCover: prev.projectCover || sp.cover,
                                            releaseDay: sp.releaseDate?.day || prev.releaseDay,
                                            releaseMonth: sp.releaseDate?.month || prev.releaseMonth,
                                            releaseYear: sp.releaseDate?.year || prev.releaseYear,
                                            selectedSongIds: Array.from(new Set([...prev.selectedSongIds, ...spSongIds]))
                                          }));
                                        }}
                                        className={`px-2 py-1 rounded-lg text-[8px] font-black uppercase border transition-all cursor-pointer ${
                                          releaseConfig.projectTitle.trim().toLowerCase() === sp.title.trim().toLowerCase()
                                            ? 'bg-indigo-600 text-white border-indigo-500 shadow-md'
                                            : 'bg-white/5 text-zinc-400 border-white/10 hover:text-white hover:bg-white/10'
                                        }`}
                                      >
                                        {sp.title} ({sp.songs.length} tracks)
                                      </button>
                                    ))}
                                  </div>
                                )}
                              </div>
                            )}

                            <div className="space-y-1.5">
                              <div className="flex items-center justify-between px-1">
                                <label className="text-[9px] font-black text-zinc-500 uppercase tracking-widest">
                                  {releaseConfig.type === ReleaseType.SINGLE ? "Single Artwork" : "Project Artwork"}
                                </label>
                                {releaseConfig.projectCover && (
                                  <span className="text-[9px] font-bold text-indigo-400">Custom Artwork Selected</span>
                                )}
                              </div>
                              <div 
                                onClick={() => projectCoverInputRef.current?.click()}
                                className="aspect-square max-h-56 w-full rounded-2xl bg-white/[0.02] border-2 border-dashed border-white/10 flex flex-col items-center justify-center text-zinc-600 hover:text-white hover:border-indigo-500 hover:bg-indigo-500/5 transition-all cursor-pointer overflow-hidden relative group shadow-inner"
                              >
                                {releaseConfig.projectCover ? (
                                  <>
                                    <img loading="lazy" decoding="async" src={releaseConfig.projectCover} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                                    <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center text-white gap-2 p-4">
                                      <Icons.Upload size={22} />
                                      <span className="text-[10px] font-black uppercase tracking-widest text-center">Click to Change Artwork</span>
                                    </div>
                                  </>
                                ) : (
                                  <>
                                    <div className="w-12 h-12 bg-white/5 rounded-full flex items-center justify-center mb-2.5 group-hover:scale-110 transition-transform"><Icons.Upload /></div>
                                    <span className="text-[10px] font-black uppercase tracking-widest">
                                      {releaseConfig.type === ReleaseType.SINGLE ? "Upload Single Artwork" : "Upload Artwork"}
                                    </span>
                                  </>
                                )}
                                <input type="file" ref={projectCoverInputRef} className="hidden" accept="image/*" onChange={(e) => handleImageUpload(e, "projectCover")} />
                              </div>
                            </div>

                             {releaseConfig.type === ReleaseType.COLLAB_ALBUM ? (
                               <div className="space-y-4 border-t border-white/5 pt-6 animate-in slide-in-from-top-4 duration-300">
                                 <div className="flex items-center justify-between px-1">
                                   <span className="text-[10px] font-bold text-zinc-400">Co-artists (Up to 3)</span>
                                   <span className="text-[9px] font-black text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded-full border border-indigo-500/20">{collabAlbumArtists.length} / 3</span>
                                 </div>

                                 <div className="relative">
                                   <input 
                                     type="text" 
                                     value={releaseCollabSearchQuery} 
                                     onChange={e => setReleaseCollabSearchQuery(e.target.value)} 
                                     className="w-full h-11 pl-9 pr-4 rounded-xl bg-white/[0.03] border border-white/10 font-medium text-xs placeholder:text-zinc-600 outline-none focus:border-indigo-500 transition-all text-white"
                                     placeholder="Search co-artists..." 
                                   />
                                   <div className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-600">
                                     <Icons.Search size={12} />
                                   </div>
                                 </div>

                                 <div className="max-h-36 overflow-y-auto rounded-xl border border-white/5 bg-black/40 divide-y divide-white/5 custom-scrollbar">
                                   {filteredReleaseArtists.map(art => {
                                     const isSelected = collabAlbumArtists.includes(art.name);
                                     return (
                                       <div 
                                         key={art.name} 
                                         onClick={() => {
                                           if (isSelected) {
                                             setCollabAlbumArtists(prev => prev.filter(name => name !== art.name));
                                           } else {
                                             if (collabAlbumArtists.length >= 3) return;
                                             setCollabAlbumArtists(prev => [...prev, art.name]);
                                           }
                                         }}
                                         className={`flex items-center gap-3 p-2 cursor-pointer transition-all ${(collabAlbumArtists.length >= 3 && !isSelected) ? 'opacity-40 cursor-not-allowed' : ''} ${isSelected ? 'bg-indigo-500/10' : 'hover:bg-white/[0.01]'}`}
                                       >
                                         <span className="text-sm">{art.avatar || '🎙️'}</span>
                                         <div className="flex-1 min-w-0">
                                           <p className="font-bold text-[11px] text-white truncate">{art.name}</p>
                                           <p className="text-[9px] text-zinc-500 truncate">{art.genre}</p>
                                         </div>
                                         <div className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center ${isSelected ? 'border-indigo-500 bg-indigo-500' : 'border-white/20'}`}>
                                           {isSelected && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                                         </div>
                                       </div>
                                     );
                                   })}
                                 </div>
                               </div>
                             ) : (
                               <div className="space-y-4 border-t border-white/5 pt-6 animate-in slide-in-from-top-4 duration-300">
                                 <div className="flex items-center justify-between">
                                   <label className="text-[9px] font-black text-zinc-500 uppercase tracking-widest px-1">Collab Album?</label>
                                   <button 
                                     type="button"
                                     onClick={() => {
                                       setIsCollabAlbum(!isCollabAlbum);
                                       if (!isCollabAlbum) {
                                         setCollabAlbumArtists([]);
                                       }
                                     }}
                                     className={`w-12 h-6 rounded-full p-1 transition-all duration-300 ${isCollabAlbum ? 'bg-indigo-600' : 'bg-white/10'}`}
                                   >
                                     <div className={`w-4 h-4 rounded-full bg-white transition-all duration-300 ${isCollabAlbum ? 'translate-x-6' : 'translate-x-0'}`} />
                                   </button>
                                 </div>

                                 {isCollabAlbum && (
                                   <div className="space-y-3 animate-in slide-in-from-top-4 duration-300">
                                     <div className="flex items-center justify-between px-1">
                                       <span className="text-[10px] font-bold text-zinc-400">Co-artists (Up to 3)</span>
                                       <span className="text-[9px] font-black text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded-full border border-indigo-500/20">{collabAlbumArtists.length} / 3</span>
                                     </div>

                                     <div className="relative">
                                       <input 
                                         type="text" 
                                         value={releaseCollabSearchQuery} 
                                         onChange={e => setReleaseCollabSearchQuery(e.target.value)} 
                                         className="w-full h-11 pl-9 pr-4 rounded-xl bg-white/[0.03] border border-white/10 font-medium text-xs placeholder:text-zinc-600 outline-none focus:border-indigo-500 transition-all text-white"
                                         placeholder="Search co-artists..." 
                                       />
                                       <div className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-600">
                                         <Icons.Search size={12} />
                                       </div>
                                     </div>

                                     <div className="max-h-36 overflow-y-auto rounded-xl border border-white/5 bg-black/40 divide-y divide-white/5 custom-scrollbar">
                                       {filteredReleaseArtists.map(art => {
                                         const isSelected = collabAlbumArtists.includes(art.name);
                                         return (
                                           <div 
                                             key={art.name} 
                                             onClick={() => {
                                               if (isSelected) {
                                                 setCollabAlbumArtists(prev => prev.filter(name => name !== art.name));
                                               } else {
                                                 if (collabAlbumArtists.length >= 3) return;
                                                 setCollabAlbumArtists(prev => [...prev, art.name]);
                                               }
                                             }}
                                             className={`flex items-center gap-3 p-2 cursor-pointer transition-all ${(collabAlbumArtists.length >= 3 && !isSelected) ? 'opacity-40 cursor-not-allowed' : ''} ${isSelected ? 'bg-indigo-500/10' : 'hover:bg-white/[0.01]'}`}
                                           >
                                             <span className="text-sm">{art.avatar || '🎙️'}</span>
                                             <div className="flex-1 min-w-0">
                                               <p className="font-bold text-[11px] text-white truncate">{art.name}</p>
                                               <p className="text-[9px] text-zinc-500 truncate">{art.genre}</p>
                                             </div>
                                             <div className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center ${isSelected ? 'border-indigo-500 bg-indigo-500' : 'border-white/20'}`}>
                                               {isSelected && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                                             </div>
                                           </div>
                                         );
                                       })}
                                     </div>
                                   </div>
                                 )}
                               </div>
                             )}
                           </div>

                          {/* Lead Single Checkbox (for Single & Album Single releases) */}
                          {(releaseConfig.type === ReleaseType.SINGLE || releaseConfig.type === ReleaseType.ALBUM_SINGLE) && (
                            <label className="flex items-center justify-between gap-3 p-3.5 rounded-2xl border border-white/10 bg-white/[0.02] hover:bg-white/[0.04] cursor-pointer transition-all select-none">
                              <div className="min-w-0">
                                <p className="text-xs font-black text-white uppercase tracking-wide">Lead Single</p>
                                <p className="text-[10px] text-zinc-400 mt-0.5">
                                  Check this box if this track is the lead single for your latest/upcoming album.
                                </p>
                              </div>
                              <input
                                type="checkbox"
                                checked={Boolean(releaseConfig.isLeadSingle)}
                                onChange={(e) => setReleaseConfig(prev => ({ ...prev, isLeadSingle: e.target.checked }))}
                                className="w-5 h-5 rounded accent-indigo-500 cursor-pointer shrink-0"
                              />
                            </label>
                          )}

                          {/* Platform Exclusivity Selector */}
                          <div className="space-y-4 border-t border-white/5 pt-6 animate-in slide-in-from-top-4">
                            <div className="flex items-center justify-between px-1">
                              <div>
                                <label className="text-[9px] font-black text-zinc-400 uppercase tracking-widest flex items-center gap-1.5">
                                  <span>Platform Exclusivity</span>
                                </label>
                                <p className="text-[10px] text-zinc-500 mt-0.5">
                                  {releaseConfig.type === ReleaseType.SINGLE || releaseConfig.type === ReleaseType.ALBUM_SINGLE
                                    ? "Release this single exclusively on one platform or everywhere globally."
                                    : "Choose if the entire project is tied to a specific streaming platform."}
                                </p>
                              </div>
                              {releaseConfig.exclusivePlatform && releaseConfig.exclusivePlatform !== "All" && (
                                <span className="px-2.5 py-1 rounded-full text-[9px] font-black uppercase bg-indigo-500/20 text-indigo-300 border border-indigo-500/40">
                                  {releaseConfig.exclusivePlatform} Exclusive
                                </span>
                              )}
                            </div>

                            <div className="grid grid-cols-2 gap-2">
                              {[
                                { id: "All", label: "All Platforms", badge: "Global", desc: "Standard distribution" },
                                { id: "Spotify", label: "Spotify Only", badge: "Exclusive", desc: "+25% Spotify surge" },
                                { id: "Apple Music", label: "Apple Music", badge: "Exclusive", desc: "+45% Apple Music" },
                                { id: "iTunes", label: "iTunes Only", badge: "Digital DL", desc: "Max digital sales" },
                                { id: "YouTube Music", label: "YouTube Music", badge: "Exclusive", desc: "+80% YouTube" },
                                { id: "Amazon Music", label: "Amazon Music", badge: "Exclusive", desc: "+80% Amazon" },
                              ].map(p => {
                                const isSelected = (releaseConfig.exclusivePlatform || "All") === p.id;
                                return (
                                  <button
                                    key={p.id}
                                    type="button"
                                    onClick={() => setReleaseConfig(prev => ({ ...prev, exclusivePlatform: p.id as any }))}
                                    className={`p-3 rounded-2xl border text-left transition-all flex flex-col justify-between ${
                                      isSelected 
                                        ? "border-indigo-500 bg-indigo-600/20 shadow-lg text-white ring-1 ring-indigo-500" 
                                        : "bg-white/[0.02] hover:bg-white/5 border-white/5 text-zinc-400 hover:text-white"
                                    }`}
                                  >
                                    <div className="flex items-center justify-between w-full">
                                      <span className={`text-[8px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded ${
                                        isSelected ? "bg-indigo-500 text-white" : "bg-white/5 text-zinc-500"
                                      }`}>
                                        {p.badge}
                                      </span>
                                      {isSelected && <div className="w-1.5 h-1.5 rounded-full bg-indigo-400" />}
                                    </div>
                                    <div className="mt-2">
                                      <p className="text-xs font-black truncate">{p.label}</p>
                                      <p className="text-[8px] text-zinc-500 mt-0.5 truncate">{p.desc}</p>
                                    </div>
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                          {/* Exclusive Platform Bonus Track Section (for Albums, EPs, Deluxe) */}
                          {releaseConfig.type !== ReleaseType.SINGLE && releaseConfig.type !== ReleaseType.ALBUM_SINGLE && (
                            <div className="space-y-4 border-t border-white/5 pt-6 animate-in slide-in-from-top-4">
                              <div className="flex items-center justify-between px-1">
                                <div>
                                  <label className="text-[9px] font-black text-zinc-400 uppercase tracking-widest flex items-center gap-1.5">
                                    <span>Exclusive Bonus Track</span>
                                    <span className="text-pink-400 font-bold">(e.g. iTunes Bonus Track)</span>
                                  </label>
                                  <p className="text-[10px] text-zinc-500 mt-0.5">
                                    Include an exclusive platform bonus track (like an iTunes bonus track) on your album.
                                  </p>
                                </div>
                                {(releaseConfig.bonusTrackIds || []).length > 0 && (
                                  <span className="px-2.5 py-1 rounded-full text-[9px] font-black uppercase bg-pink-500/20 text-pink-300 border border-pink-500/40">
                                    {releaseConfig.bonusTrackIds?.length} {releaseConfig.bonusTrackPlatform || "iTunes"} Bonus
                                  </span>
                                )}
                              </div>

                              {/* Platform selector for Bonus Track */}
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-[8px] font-black uppercase tracking-widest text-zinc-500">Bonus Platform:</span>
                                {[
                                  { id: "iTunes", label: "iTunes Bonus" },
                                  { id: "Apple Music", label: "Apple Music" },
                                  { id: "Spotify", label: "Spotify" },
                                  { id: "Target", label: "Target Edition" },
                                  { id: "Japanese Edition", label: "Japanese Edition" },
                                  { id: "Deluxe", label: "Deluxe Cut" },
                                ].map(bp => (
                                  <button
                                    key={bp.id}
                                    type="button"
                                    onClick={() => setReleaseConfig(prev => ({ ...prev, bonusTrackPlatform: bp.id as any }))}
                                    className={`px-3 py-1.5 rounded-xl text-[9px] font-black uppercase tracking-wider border transition-all ${
                                      (releaseConfig.bonusTrackPlatform || "iTunes") === bp.id
                                        ? "bg-pink-500 text-white border-pink-400 shadow-lg shadow-pink-500/30"
                                        : "bg-white/5 hover:bg-white/10 text-zinc-400 border-white/10"
                                    }`}
                                  >
                                    {bp.label}
                                  </button>
                                ))}
                              </div>

                              {/* Pick which track is the bonus track */}
                              {releaseConfig.selectedSongIds.length > 0 && (
                                <div className="space-y-2">
                                  <label className="text-[8px] font-black text-zinc-500 uppercase tracking-widest px-1">
                                    Select Album Track as {releaseConfig.bonusTrackPlatform || "iTunes"} Bonus:
                                  </label>
                                  <select
                                    value={(releaseConfig.bonusTrackIds && releaseConfig.bonusTrackIds[0]) || ""}
                                    onChange={(e) => {
                                      const trackId = e.target.value;
                                      setReleaseConfig(prev => ({
                                        ...prev,
                                        bonusTrackIds: trackId ? [trackId] : []
                                      }));
                                    }}
                                    className="w-full h-12 px-4 rounded-xl bg-white/[0.03] border border-white/10 font-bold text-xs appearance-none cursor-pointer outline-none focus:border-pink-500 transition-colors text-white"
                                  >
                                    <option value="" className="text-black bg-white">None (Standard Album Tracklist)</option>
                                    {artist.songs
                                      .filter(s => releaseConfig.selectedSongIds.includes(s.id))
                                      .map(s => (
                                        <option key={s.id} value={s.id} className="text-black bg-white">
                                          {s.title} ({releaseConfig.bonusTrackPlatform || "iTunes"} Bonus Track)
                                        </option>
                                      ))}
                                  </select>
                                </div>
                              )}
                            </div>
                          )}

                         <CalendarPicker 
                           selectedDay={releaseConfig.releaseDay}
                           selectedMonth={releaseConfig.releaseMonth}
                           selectedYear={releaseConfig.releaseYear}
                           currentDay={artist.currentDay}
                           currentMonth={artist.currentMonth}
                           currentYear={artist.currentYear}
                           onSelect={(d, m, y) => setReleaseConfig(prev => ({ ...prev, releaseDay: d, releaseMonth: m, releaseYear: y }))}
                         />

                         <div className="pt-4 border-t border-white/5 space-y-4">
                            <div className="flex items-center justify-between text-xs font-bold px-1"><span className="text-zinc-500 uppercase tracking-widest">Pre-Launch Audit</span>{getValidationMessage() ? <span className="text-rose-500 uppercase tracking-widest text-[9px] font-black flex items-center gap-1.5"><div className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse" />Hold Required</span> : <span className="text-emerald-500 uppercase tracking-widest text-[9px] font-black flex items-center gap-1.5"><div className="w-1.5 h-1.5 rounded-full bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.8)]" />Ready for Global</span>}</div>
                            {getValidationMessage() && <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-[10px] font-bold uppercase tracking-wider leading-relaxed italic">"{getValidationMessage()}"</div>}
                            <button onClick={handleScheduleRelease} disabled={!validateRelease()} className="w-full h-12 bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl text-xs font-black uppercase tracking-[0.2em] shadow-[0_20px_50px_rgba(79,70,229,0.3)] disabled:opacity-20 transition-all hover:scale-[1.01] active:scale-95 flex items-center justify-center gap-3">Initialize Distribution</button>
                         </div>
                      </div>
                      <div className="p-4 rounded-2xl text-center space-y-2 border border-indigo-500/20 bg-indigo-500/[0.02] shadow-inner"><p className="text-[10px] font-black text-indigo-400 uppercase tracking-[0.25em] flex items-center justify-center gap-2"><Icons.Sparkles size={12} /> Release Advisory</p><p className="text-[11px] text-zinc-500 leading-relaxed italic px-2">"Billboard tracking cycles start every Friday. Releasing on Friday maximizes your potential chart debut units."</p></div>
                   </div>
                 </div>
               </>
             ) : distributionSection === 'remixes' ? (
               /* ==================== STRATEGIC REMIXES & MULTI-VERSIONS TAB ==================== */
               <div className="space-y-5 animate-in fade-in duration-400">
                 {/* Billboard Strategic Multi-Version Banner */}
                 <div className="p-4 rounded-3xl bg-gradient-to-r from-emerald-950/40 via-zinc-900 to-indigo-950/40 border border-[#00eb9c]/30 shadow-2xl relative overflow-hidden">
                   <div className="relative z-10 flex flex-col gap-3">
                     <div className="space-y-1.5">
                       <div className="flex flex-wrap items-center gap-2">
                         <span className="px-2.5 py-0.5 rounded-full bg-[#00eb9c]/20 text-[#00eb9c] font-black text-[8px] uppercase tracking-widest border border-[#00eb9c]/30">
                           Billboard Chart Rules
                         </span>
                         <span className="text-[9px] text-zinc-400 font-bold uppercase tracking-wider font-mono">
                           Multi-Metric Rollup
                         </span>
                       </div>
                       <h3 className="text-lg font-black text-white tracking-tight uppercase italic">
                         Multi-Version & Strategic Remix Combination
                       </h3>
                       <p className="text-[11px] text-zinc-300 leading-relaxed">
                         Dropping an <span className="text-[#00eb9c] font-bold">Acoustic, Sped Up, Slowed Down, Clean, Club Remix</span>, or <span className="text-indigo-400 font-bold">Feature Remix</span> combines <span className="text-white font-bold underline">100% of all sales and streams</span> directly into the primary song's Billboard Hot 100 & Global 200 position. Use alternate versions to win neck-and-neck chart battles!
                       </p>
                     </div>
                     <div className="px-4 py-2.5 rounded-2xl bg-black/60 border border-white/10 flex items-center justify-between">
                       <p className="text-[9px] font-black uppercase text-zinc-400 tracking-widest">Available Balance</p>
                       <p className="text-base font-black text-emerald-400 font-mono">${(artist.stats.money || 0).toLocaleString()}</p>
                     </div>
                   </div>
                 </div>

                 {/* Main Remix Grid: Select Song (Left) vs Configure & Drop Version (Right) */}
                 <div className="grid grid-cols-1 gap-5">
                   {/* Left Column: Select Released Song */}
                   <div className="space-y-4">
                     <div className="glass-card rounded-3xl p-4 border-white/10 shadow-2xl flex flex-col max-h-[380px]">
                       <div className="flex items-center justify-between mb-3">
                         <h4 className="text-[11px] font-black uppercase tracking-[0.2em] text-white flex items-center gap-2">
                           <div className="w-2 h-2 rounded-full bg-[#00eb9c]" />
                           1. Select Live Song
                         </h4>
                         <span className="text-[9px] font-black uppercase px-2 py-0.5 rounded-full bg-white/5 text-zinc-400">
                           {(artist.songs || []).filter(s => s.status === 'Released').length} Live
                         </span>
                       </div>

                       <div className="relative mb-3">
                         <input
                           type="text"
                           value={remixSearchQuery}
                           onChange={e => setRemixSearchQuery(e.target.value)}
                           placeholder="Filter catalog songs..."
                           className="w-full h-10 pl-8 pr-3 rounded-xl bg-white/[0.03] border border-white/10 text-xs font-bold outline-none focus:border-[#00eb9c] transition-colors text-white placeholder:text-zinc-600"
                         />
                         <div className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500">
                           <Icons.Search size={12} />
                         </div>
                       </div>

                       <div className="flex-1 overflow-y-auto space-y-2.5 pr-1 custom-scroll">
                         {(artist.songs || [])
                           .filter(s => s.status === 'Released')
                           .filter(s => !remixSearchQuery || s.title.toLowerCase().includes(remixSearchQuery.toLowerCase()))
                           .map(song => {
                             const isSelected = selectedRemixSongId === song.id;
                             const versionsCount = song.remixVersions?.length || 0;
                             return (
                               <button
                                 key={song.id}
                                 onClick={() => {
                                   setSelectedRemixSongId(song.id);
                                   setCustomRemixTitle('');
                                 }}
                                 className={`w-full p-3 rounded-2xl border text-left transition-all flex items-center gap-3 group ${
                                   isSelected
                                     ? 'border-[#00eb9c] bg-[#00eb9c]/10 shadow-[0_0_20px_rgba(0,235,156,0.15)]'
                                     : 'border-white/5 bg-white/[0.02] hover:bg-white/5 hover:border-white/10'
                                 }`}
                               >
                                 <div className="w-11 h-11 rounded-xl overflow-hidden bg-zinc-800 shrink-0 border border-white/10">
                                   {song.coverArt ? (
                                     <img loading="lazy" decoding="async" src={song.coverArt} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                                   ) : (
                                     <div className="w-full h-full flex items-center justify-center text-zinc-600">
                                       <Icons.Music size={16} />
                                     </div>
                                   )}
                                 </div>
                                 <div className="min-w-0 flex-1">
                                   <div className="flex items-center gap-2">
                                     <p className="font-black text-white text-xs truncate uppercase italic">{song.title}</p>
                                   </div>
                                   <p className="text-[10px] font-mono text-zinc-400 mt-0.5 truncate">
                                     {formatCompact(song.streams)} streams • {formatCompact(song.sales)} sales
                                   </p>
                                   <div className="mt-1 flex items-center gap-2">
                                     {versionsCount > 0 ? (
                                       <span className="px-2 py-0.5 rounded-md bg-[#00eb9c]/20 text-[#00eb9c] text-[8px] font-black uppercase tracking-wider border border-[#00eb9c]/30">
                                         {versionsCount} Alternate Version{versionsCount > 1 ? 's' : ''}
                                       </span>
                                     ) : (
                                       <span className="text-[8px] font-bold text-zinc-600 uppercase">
                                         Original Version Only
                                       </span>
                                     )}
                                   </div>
                                 </div>
                                 <div className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 ${isSelected ? 'border-[#00eb9c] bg-[#00eb9c] text-black' : 'border-white/10'}`}>
                                   {isSelected && <span className="text-[10px] font-black">✓</span>}
                                 </div>
                               </button>
                             );
                           })}
                       </div>
                     </div>
                   </div>

                   {/* Right Column: Configure Alternate Version & Launch */}
                   <div className="space-y-5">
                     {selectedRemixSongId ? (() => {
                       const targetSong = (artist.songs || []).find(s => s.id === selectedRemixSongId)!;
                       const existingRemixes = targetSong.remixVersions || [];
                       const cost = REMIX_COSTS[selectedRemixType] || 1000;
                       const canAfford = (artist.stats.money || 0) >= cost;

                       const remixTypesList: { type: RemixVersionType; title: string; desc: string; cost: number; tag: string; icon: string }[] = [
                         { type: 'Acoustic', title: 'Acoustic Version', desc: 'Raw acoustic instrumentation (guitar/piano). Boosts adult contemporary radio & playlisting.', cost: 1500, tag: 'ORGANIC APPEAL', icon: '🎸' },
                         { type: 'Sped Up', title: 'Sped Up (Nightcore / TikTok Edit)', desc: 'High-tempo accelerated edit. Ignites explosive short-form TikTok viral streaming growth.', cost: 800, tag: 'VIRAL MULTIPLIER 1.5x', icon: '⚡' },
                         { type: 'Slowed + Reverb', title: 'Slowed + Reverb', desc: 'Deep mood aesthetic edit. Drives intense repeat listening density among superfans.', cost: 800, tag: 'REPEAT DENSITY', icon: '🌌' },
                         { type: 'Clean', title: 'Clean Radio Edit', desc: 'Censors profanity. Boosts daytime Top 40 US radio syndication & daytime airplay spins.', cost: 500, tag: 'RADIO AIRPLAY BOOST', icon: '📻' },
                         { type: 'Club / Dance Remix', title: 'Club / Extended Dance Remix', desc: '128 BPM electronic drops for nightlife, DJs, European charts, and dance playlists.', cost: 2500, tag: 'CLUB / GLOBAL APPEAL', icon: '🪩' },
                         { type: 'Feature Remix', title: 'Feature Remix (e.g. Star Guest Rapper)', desc: 'Massive chart battle weapon! Collab with an A-list guest for an immediate streaming surge.', cost: 15000, tag: 'CHART BATTLE WEAPON', icon: '🎙️' },
                         { type: 'Orchestral', title: 'Orchestral Strings Edition', desc: 'Full cinematic symphonic string section. Boosts prestige & Grammy voter attention.', cost: 3500, tag: 'PRESTIGE / CRITIC BUZZ', icon: '🎻' },
                         { type: 'Live / Tour Cut', title: 'Live / Tour Recording', desc: 'Captures authentic stadium crowd vocals and roaring arena atmosphere.', cost: 1000, tag: 'STAN ENGAGEMENT', icon: '🎤' },
                       ];

                       return (
                         <div className="glass-card rounded-3xl p-4 border-white/10 shadow-2xl space-y-5">
                           {/* Selected Song Status Header */}
                           <div className="flex flex-col gap-3 p-3.5 rounded-2xl bg-white/[0.02] border border-white/5">
                             <div className="flex items-center gap-3 min-w-0">
                               <div className="w-12 h-12 rounded-xl overflow-hidden bg-zinc-800 shrink-0 border border-white/10">
                                 {targetSong.coverArt ? (
                                   <img loading="lazy" decoding="async" src={targetSong.coverArt} className="w-full h-full object-cover" />
                                 ) : (
                                   <div className="w-full h-full flex items-center justify-center text-zinc-600">
                                     <Icons.Music />
                                   </div>
                                 )}
                               </div>
                               <div className="min-w-0 flex-1">
                                 <span className="text-[8px] font-black uppercase tracking-widest text-[#00eb9c]">Target Primary Song</span>
                                 <h3 className="text-base font-black text-white uppercase italic truncate">{targetSong.title}</h3>
                                 <p className="text-[10px] text-zinc-400 font-mono mt-0.5 truncate">
                                   {formatCompact(targetSong.streams)} Streams • {formatCompact(targetSong.sales)} Sales
                                 </p>
                               </div>
                             </div>
                             <div className="flex items-center justify-between pt-2 border-t border-white/5">
                               <span className="text-[9px] font-black uppercase tracking-widest text-zinc-400">Total Versions Live</span>
                               <p className="text-sm font-black text-white font-mono">{1 + existingRemixes.length}</p>
                             </div>
                           </div>

                           {/* Select Remix Type Grid */}
                           <div className="space-y-3">
                             <label className="text-[9px] font-black text-zinc-400 uppercase tracking-[0.2em] flex items-center gap-2">
                               <div className="w-1.5 h-1.5 rounded-full bg-[#00eb9c]" />
                               2. Select Alternate Version Style
                             </label>
                             <div className="grid grid-cols-1 gap-2.5">
                               {remixTypesList.map(item => {
                                 const isSelected = selectedRemixType === item.type;
                                 return (
                                   <button
                                     key={item.type}
                                     type="button"
                                     onClick={() => setSelectedRemixType(item.type)}
                                     className={`p-3.5 rounded-2xl border text-left transition-all relative overflow-hidden group ${
                                       isSelected
                                         ? 'border-[#00eb9c] bg-[#00eb9c]/10 shadow-[0_0_20px_rgba(0,235,156,0.15)]'
                                         : 'border-white/5 bg-white/[0.01] hover:bg-white/5 hover:border-white/10'
                                     }`}
                                   >
                                     <div className="flex items-start justify-between gap-2 mb-1.5">
                                       <div className="flex items-center gap-2 min-w-0">
                                         <span className="text-base shrink-0">{item.icon}</span>
                                         <span className="font-black text-white text-xs uppercase tracking-tight leading-tight">{item.title}</span>
                                       </div>
                                       <span className="text-[9px] font-black font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-md border border-emerald-500/20 shrink-0">
                                         ${item.cost.toLocaleString()}
                                       </span>
                                     </div>
                                     <p className="text-[10px] text-zinc-400 leading-relaxed mb-2">{item.desc}</p>
                                     <span className="text-[8px] font-black uppercase tracking-widest text-[#00eb9c] bg-[#00eb9c]/10 px-2 py-0.5 rounded-full border border-[#00eb9c]/20">
                                       {item.tag}
                                     </span>
                                   </button>
                                 );
                               })}
                             </div>
                           </div>

                           {/* Custom Title & Feature Config */}
                           <div className="grid grid-cols-1 gap-3 pt-3 border-t border-white/5">
                             <div className="space-y-1.5">
                               <label className="text-[9px] font-black text-zinc-400 uppercase tracking-widest">
                                 Custom Version Title (Optional)
                               </label>
                               <input
                                 type="text"
                                 value={customRemixTitle}
                                 onChange={e => setCustomRemixTitle(e.target.value)}
                                 placeholder={`e.g. ${targetSong.title} (${selectedRemixType})`}
                                 className="w-full h-11 px-4 rounded-xl bg-white/[0.03] border border-white/10 font-bold text-sm outline-none focus:border-[#00eb9c] transition-all text-white placeholder:text-zinc-600"
                               />
                             </div>

                             {selectedRemixType === 'Feature Remix' ? (
                               <div className="space-y-1.5">
                                 <label className="text-[9px] font-black text-zinc-400 uppercase tracking-widest">
                                   Featured Guest Artist
                                 </label>
                                 <input
                                   type="text"
                                   value={remixFeaturedArtist}
                                   onChange={e => setRemixFeaturedArtist(e.target.value)}
                                   placeholder="e.g. Drake, Doja Cat, Future, 21 Savage..."
                                   className="w-full h-11 px-4 rounded-xl bg-white/[0.03] border border-white/10 font-bold text-sm outline-none focus:border-[#00eb9c] transition-all text-white placeholder:text-zinc-600"
                                 />
                               </div>
                             ) : (
                               <div className="space-y-1.5">
                                 <label className="text-[9px] font-black text-zinc-400 uppercase tracking-widest">
                                   Artwork Variant (Optional)
                                 </label>
                                 <div className="flex items-center gap-2.5">
                                   <button
                                     type="button"
                                     onClick={() => remixCoverInputRef.current?.click()}
                                     className="h-11 px-4 rounded-xl bg-white/[0.03] border border-white/10 hover:border-white/20 font-bold text-[11px] uppercase tracking-wider text-zinc-300 flex items-center gap-2 transition-all flex-1"
                                   >
                                     <Icons.Upload size={14} />
                                     {remixCoverArt ? 'Custom Variant Uploaded' : 'Upload Variant Artwork'}
                                   </button>
                                   <input
                                     type="file"
                                     ref={remixCoverInputRef}
                                     className="hidden"
                                     accept="image/*"
                                     onChange={(e) => {
                                       const file = e.target.files?.[0];
                                       if (file) {
                                         const reader = new FileReader();
                                         reader.onload = () => setRemixCoverArt(reader.result as string);
                                         reader.readAsDataURL(file);
                                       }
                                     }}
                                   />
                                   {remixCoverArt && (
                                     <div className="w-11 h-11 rounded-xl overflow-hidden border border-white/20 shrink-0">
                                       <img loading="lazy" decoding="async" src={remixCoverArt} className="w-full h-full object-cover" />
                                     </div>
                                   )}
                                 </div>
                               </div>
                             )}
                           </div>

                           {/* Drop Action Button */}
                           <div className="pt-4 border-t border-white/5 space-y-3">
                             <div className="flex items-center justify-between text-xs font-bold px-1">
                               <span className="text-zinc-500 uppercase tracking-widest">Production Investment</span>
                               <span className="text-base font-black text-emerald-400 font-mono">${cost.toLocaleString()}</span>
                             </div>

                             <button
                               type="button"
                               onClick={handleDropRemix}
                               disabled={!canAfford}
                               className="w-full py-3.5 bg-[#00eb9c] hover:bg-[#00d68d] text-black font-black text-[11px] uppercase tracking-[0.2em] rounded-2xl shadow-[0_20px_50px_rgba(0,235,156,0.25)] disabled:opacity-30 transition-all hover:scale-[1.01] active:scale-95 flex items-center justify-center gap-2.5 cursor-pointer"
                             >
                               <Icons.Sparkles size={15} />
                               {canAfford ? `Drop ${selectedRemixType} (-$${cost.toLocaleString()})` : `Insufficient Balance (Need $${cost.toLocaleString()})`}
                             </button>
                           </div>

                           {/* Existing Alternate Versions for this track */}
                           {existingRemixes.length > 0 && (
                             <div className="pt-5 border-t border-white/5 space-y-3">
                               <h5 className="text-[11px] font-black text-white uppercase tracking-widest flex items-center justify-between gap-2">
                                 <span>Live Versions ({existingRemixes.length})</span>
                                 <span className="text-[8px] text-[#00eb9c] font-mono uppercase">100% Rolling into Billboard</span>
                               </h5>
                               <div className="space-y-2.5">
                                 {existingRemixes.map(remix => (
                                   <div key={remix.id} className="flex items-center justify-between gap-2 p-3 rounded-xl bg-white/[0.02] border border-white/5">
                                     <div className="flex items-center gap-2 min-w-0">
                                       <span className="px-2 py-0.5 rounded-md bg-indigo-500/20 text-indigo-400 font-black text-[8px] uppercase tracking-wider border border-indigo-500/30 shrink-0">
                                         {remix.versionType}
                                       </span>
                                       <p className="font-bold text-white text-xs truncate">{remix.title}</p>
                                     </div>
                                     <div className="text-right font-mono text-[9px] text-zinc-400 shrink-0">
                                       <span className="text-white font-bold">{formatCompact(remix.streams)}</span> • <span className="text-white font-bold">{formatCompact(remix.sales)}</span>
                                     </div>
                                   </div>
                                 ))}
                               </div>
                             </div>
                           )}
                         </div>
                       );
                     })() : (
                       <div className="glass-card rounded-3xl p-8 border-white/10 shadow-2xl flex flex-col items-center justify-center text-center space-y-4">
                         <div className="w-14 h-14 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-zinc-600">
                           <Icons.Sparkles size={26} />
                         </div>
                         <div className="space-y-1.5 max-w-xs">
                           <h4 className="text-base font-black text-white uppercase italic">Choose a Song to Remix</h4>
                           <p className="text-[11px] text-zinc-400 leading-relaxed">
                             Select any released song from your catalog above to configure and drop Acoustic, Sped Up, Slowed, Clean, Club, or Feature Remixes!
                           </p>
                         </div>
                       </div>
                     )}
                   </div>
                 </div>
               </div>
             ) : (
               /* ==================== GUEST FEATURES / FEATURED ON DISTRIBUTION ==================== */
               <div className="space-y-5 animate-in fade-in duration-400">
                 {/* Guest Feature Header Banner */}
                 <div className="p-4 rounded-3xl bg-gradient-to-r from-pink-950/40 via-zinc-900 to-rose-950/40 border border-pink-500/30 shadow-2xl relative overflow-hidden">
                   <div className="relative z-10 flex flex-col gap-3">
                     <div className="space-y-1.5">
                       <div className="flex flex-wrap items-center gap-2">
                         <span className="px-2.5 py-0.5 rounded-full bg-pink-500/20 text-pink-400 font-black text-[8px] uppercase tracking-widest border border-pink-500/30 flex items-center gap-1">
                           <Icons.Sparkles size={10} /> Featured Placement
                         </span>
                         <span className="text-[9px] text-zinc-400 font-bold uppercase tracking-wider font-mono">
                           Co-Billing & Rollout
                         </span>
                       </div>
                       <h3 className="text-lg font-black text-white tracking-tight uppercase italic">
                         Guest Feature Distribution Hub
                       </h3>
                       <p className="text-[11px] text-zinc-300 leading-relaxed">
                         Distribute and schedule songs where you appear as a <span className="text-pink-400 font-bold">featured guest artist</span>. The other creator is listed first as the lead artist, while you receive feature billing across all streaming platforms, official Billboard charts, and real-time Twitter/X news announcements.
                       </p>
                     </div>
                     <div className="px-4 py-2.5 rounded-2xl bg-black/60 border border-pink-500/20 flex items-center justify-between">
                       <div>
                         <p className="text-[9px] font-black uppercase text-pink-400 tracking-widest">Feature Catalog</p>
                         <p className="text-[8px] text-zinc-500 uppercase font-bold mt-0.5">
                           {(artist.songs || []).filter(s => s.isPlayerFeature && s.status === 'Released').length} Live On Air
                         </p>
                       </div>
                       <p className="text-base font-black text-white font-mono">
                         {(artist.songs || []).filter(s => s.isPlayerFeature).length} Tracks
                       </p>
                     </div>
                   </div>
                 </div>

                 {/* Main Guest Distribution Suite Grid */}
                 <div className="grid grid-cols-1 gap-5">
                   {/* Left 2 Columns: Source Selection & Track Setup */}
                   <div className="space-y-5">
                     {/* Vault Tracks (if any exist) */}
                     {(() => {
                       const vaultSongs = (artist.songs || []).filter(s => s.isPlayerFeature);
                       const recordedVault = vaultSongs.filter(s => s.status === 'Recorded');
                       return (
                         <div className="glass-card rounded-3xl p-4 border-white/10 shadow-2xl space-y-4">
                           <div className="flex flex-wrap items-center justify-between gap-2">
                             <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-white flex items-center gap-2">
                               <div className="w-2 h-2 rounded-full bg-pink-500 shadow-[0_0_10px_rgba(244,63,94,0.8)] shrink-0" />
                               1. Vault Features ({recordedVault.length})
                             </h4>
                             {selectedGuestFeatureSongId && (
                               <button
                                 type="button"
                                 onClick={() => setSelectedGuestFeatureSongId(null)}
                                 className="text-[9px] font-black uppercase tracking-wider text-zinc-400 hover:text-white"
                               >
                                 Clear / New Track
                               </button>
                             )}
                           </div>

                           {recordedVault.length > 0 ? (
                             <div className="grid grid-cols-1 gap-2.5">
                               {recordedVault.map(s => {
                                 const isSelected = selectedGuestFeatureSongId === s.id;
                                 return (
                                   <button
                                     key={s.id}
                                     type="button"
                                     onClick={() => setSelectedGuestFeatureSongId(s.id)}
                                     className={`p-3 rounded-2xl border text-left transition-all flex items-center gap-3 group cursor-pointer ${
                                       isSelected
                                         ? 'border-pink-500 bg-pink-500/15 shadow-[0_0_20px_rgba(236,72,153,0.2)]'
                                         : 'border-white/5 bg-white/[0.02] hover:bg-white/5 hover:border-white/10'
                                     }`}
                                   >
                                     <div className="w-11 h-11 rounded-xl overflow-hidden bg-zinc-800 shrink-0 border border-white/10">
                                       {s.originalCoverArt || s.coverArt ? (
                                         <img src={s.originalCoverArt || s.coverArt} className="w-full h-full object-cover group-hover:scale-105 transition-transform" alt="" />
                                       ) : (
                                         <div className="w-full h-full flex items-center justify-center text-zinc-600">
                                           <Icons.Music size={16} />
                                         </div>
                                       )}
                                     </div>
                                     <div className="min-w-0 flex-1">
                                       <p className="font-black text-white text-xs truncate uppercase italic">{s.title}</p>
                                       <p className="text-[10px] text-zinc-400 truncate mt-0.5">
                                         {s.primaryArtist} feat. <span className="text-pink-400 font-bold">{artist.name}</span>
                                       </p>
                                       <div className="flex items-center gap-2 mt-1">
                                         <span className="text-[8px] font-black uppercase px-2 py-0.5 rounded-md bg-white/5 text-zinc-400 border border-white/5 truncate max-w-[140px]">
                                           {s.featureReleaseFormat === 'Album' ? `Album: ${s.featureAlbumTitle || 'LP'}` : 'Single'}
                                         </span>
                                         <span className="text-[8px] font-mono text-amber-400 font-bold">Unscheduled</span>
                                       </div>
                                     </div>
                                     <div className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${isSelected ? 'border-pink-500 bg-pink-500' : 'border-white/20'}`}>
                                       {isSelected && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                                     </div>
                                   </button>
                                 );
                               })}
                             </div>
                           ) : (
                             <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/5 text-center space-y-1.5">
                               <p className="text-xs font-bold text-zinc-400">No unreleased tracks currently in vault.</p>
                               <p className="text-[10px] text-zinc-500">Configure and register a new feature song directly below, or record in Studio Tab!</p>
                             </div>
                           )}
                         </div>
                       );
                     })()}

                     {/* Direct Feature Creator Form (if no vault track selected) */}
                     {!selectedGuestFeatureSongId && (
                       <div className="glass-card rounded-3xl p-4 border-white/10 shadow-2xl space-y-4">
                         <div className="flex items-center justify-between gap-2">
                           <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-white flex items-center gap-2">
                             <div className="w-2 h-2 rounded-full bg-rose-500 shrink-0" />
                             2. Direct Feature Creator
                           </h4>
                           <span className="text-[8px] font-black uppercase px-2 py-0.5 rounded-full bg-pink-500/10 text-pink-400 border border-pink-500/20 shrink-0">
                             Direct Release
                           </span>
                         </div>

                         {/* Lead Artist */}
                         <div className="space-y-1.5">
                           <label className="text-[9px] font-black uppercase tracking-[0.2em] text-zinc-400 px-1 flex items-center justify-between">
                             <span>Lead Artist (First Artist)</span>
                             <span className="text-pink-400 font-bold text-[8px]">Credited 1st</span>
                           </label>
                           <input
                             type="text"
                             value={guestFeatureLeadArtist}
                             onChange={(e) => setGuestFeatureLeadArtist(e.target.value)}
                             placeholder="e.g. Drake, Taylor Swift, The Weeknd..."
                             className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-white text-sm font-bold placeholder:text-zinc-600 focus:outline-none focus:border-pink-500/50"
                           />

                           {/* Quick Select Star Chips */}
                           <div className="space-y-1.5 pt-1">
                             <span className="text-[8px] font-black uppercase tracking-widest text-zinc-600 px-1">Quick Select Industry Icons:</span>
                             <div className="flex flex-wrap gap-1.5 max-h-20 overflow-y-auto no-scrollbar">
                               {['Drake', 'Taylor Swift', 'The Weeknd', 'Kendrick Lamar', 'SZA', 'Travis Scott', 'Ariana Grande', 'Billie Eilish', 'Beyoncé', 'Bad Bunny', 'Bruno Mars', 'Dua Lipa', 'Post Malone', 'Future', 'Rihanna'].map(name => (
                                 <button
                                   key={name}
                                   type="button"
                                   onClick={() => setGuestFeatureLeadArtist(name)}
                                   className={`px-2.5 py-1 rounded-full text-[8px] font-black uppercase tracking-wider transition-all cursor-pointer ${
                                     guestFeatureLeadArtist === name
                                       ? 'bg-pink-500 text-white shadow-md shadow-pink-500/30'
                                       : 'bg-white/5 text-zinc-400 hover:text-white hover:bg-white/10 border border-white/5'
                                   }`}
                                 >
                                   {name}
                                 </button>
                               ))}
                             </div>
                           </div>
                         </div>

                         {/* Feature Crediting Preview Box */}
                         <div className="p-3 rounded-xl bg-pink-500/5 border border-pink-500/20 flex items-center gap-3">
                           <div className="w-9 h-9 rounded-xl bg-pink-500/20 text-pink-400 flex items-center justify-center shrink-0 border border-pink-500/30">
                             <Icons.Sparkles size={16} />
                           </div>
                           <div className="min-w-0">
                             <p className="text-[9px] font-black uppercase tracking-wider text-pink-300">Feature Crediting Display</p>
                             <p className="text-xs font-bold text-white truncate mt-0.5">
                               {guestFeatureLeadArtist ? `${guestFeatureLeadArtist} feat. ${artist.name}` : `[Lead Artist] feat. ${artist.name}`}
                             </p>
                           </div>
                         </div>

                         {/* Song Title */}
                         <div className="space-y-1.5">
                           <label className="text-[9px] font-black uppercase tracking-[0.2em] text-zinc-400 px-1">
                             Song Name
                           </label>
                           <input
                             type="text"
                             value={guestFeatureSongName}
                             onChange={(e) => setGuestFeatureSongName(e.target.value)}
                             placeholder="e.g. Midnight Mirage, Velvet Waves..."
                             className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-white text-sm font-bold placeholder:text-zinc-600 focus:outline-none focus:border-pink-500/50"
                           />
                         </div>

                         {/* Format Selector: Single vs On Their Album */}
                         <div className="space-y-1.5">
                           <label className="text-[9px] font-black uppercase tracking-[0.2em] text-zinc-400 px-1">
                             Release Placement Format
                           </label>
                           <div className="grid grid-cols-2 gap-2.5">
                             <button
                               type="button"
                               onClick={() => setGuestFeatureFormat('Single')}
                               className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                                 guestFeatureFormat === 'Single'
                                   ? 'bg-pink-500/15 border-pink-500/50 shadow-lg shadow-pink-500/10'
                                   : 'bg-white/[0.02] border-white/5 hover:bg-white/[0.04]'
                               }`}
                             >
                               <div className="flex items-center justify-between mb-1.5">
                                 <span className="text-[11px] font-black uppercase tracking-wider text-white">Standalone Single</span>
                                 <div className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center shrink-0 ${guestFeatureFormat === 'Single' ? 'border-pink-500 bg-pink-500' : 'border-white/20'}`}>
                                   {guestFeatureFormat === 'Single' && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                                 </div>
                               </div>
                               <p className="text-[8px] text-zinc-400 leading-tight">
                                 Lead commercial single with your guest verse
                               </p>
                             </button>

                             <button
                               type="button"
                               onClick={() => setGuestFeatureFormat('Album')}
                               className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                                 guestFeatureFormat === 'Album'
                                   ? 'bg-pink-500/15 border-pink-500/50 shadow-lg shadow-pink-500/10'
                                   : 'bg-white/[0.02] border-white/5 hover:bg-white/[0.04]'
                               }`}
                             >
                               <div className="flex items-center justify-between mb-1.5">
                                 <span className="text-[11px] font-black uppercase tracking-wider text-white">On Their Album</span>
                                 <div className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center shrink-0 ${guestFeatureFormat === 'Album' ? 'border-pink-500 bg-pink-500' : 'border-white/20'}`}>
                                   {guestFeatureFormat === 'Album' && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                                 </div>
                               </div>
                               <p className="text-[8px] text-zinc-400 leading-tight">
                                 Featured cut on their official LP project
                               </p>
                             </button>
                           </div>
                         </div>

                         {/* Their Album Title Input */}
                         {guestFeatureFormat === 'Album' && (
                           <div className="space-y-1.5 animate-in fade-in slide-in-from-top-2 duration-200">
                             <label className="text-[9px] font-black uppercase tracking-[0.2em] text-pink-400 px-1 flex items-center justify-between">
                               <span>Their Album Title</span>
                               <span className="text-zinc-500 font-mono text-[8px]">In announcement tweets</span>
                             </label>
                             <input
                               type="text"
                               value={guestFeatureAlbumTitle}
                               onChange={(e) => setGuestFeatureAlbumTitle(e.target.value)}
                               placeholder="e.g. For All The Dogs, 1989 (Taylor's Version), SOS..."
                               className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-pink-500/30 text-white text-sm font-bold placeholder:text-zinc-600 focus:outline-none focus:border-pink-500"
                             />
                             <p className="text-[9px] text-zinc-500 px-1 leading-normal">
                               Tweet copy will state: <span className="text-zinc-300 italic">&ldquo;{guestFeatureLeadArtist || '[Artist]'} announces that {artist.name} will be featured on their upcoming album &lsquo;{guestFeatureAlbumTitle || '[Album]'}&rsquo; with the track &ldquo;{guestFeatureSongName || '[Song]'}&rdquo;!&rdquo;</span>
                             </p>
                           </div>
                         )}

                         {/* Cover Artwork */}
                         <div className="space-y-2">
                           <label className="text-[9px] font-black uppercase tracking-[0.2em] text-zinc-400 px-1">
                             Cover Artwork
                           </label>
                           <div className="flex items-center gap-3">
                             <div className="w-16 h-16 rounded-xl overflow-hidden bg-zinc-900 border border-white/10 shrink-0">
                               {guestFeatureCoverArt ? (
                                 <img src={guestFeatureCoverArt} className="w-full h-full object-cover" alt="" />
                               ) : (
                                 <div className="w-full h-full flex items-center justify-center text-zinc-600">
                                   <Icons.Upload size={18} />
                                 </div>
                               )}
                             </div>
                             <div className="flex-1 space-y-1.5 min-w-0">
                               <button
                                 type="button"
                                 onClick={() => guestCoverInputRef.current?.click()}
                                 className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer flex items-center gap-2"
                               >
                                 <Icons.Upload size={12} /> Upload Artwork
                               </button>
                               <input
                                 type="text"
                                 value={guestFeatureCoverArt || ''}
                                 onChange={(e) => setGuestFeatureCoverArt(e.target.value)}
                                 placeholder="Or paste artwork image URL..."
                                 className="w-full px-3 py-1.5 rounded-xl bg-white/[0.03] border border-white/10 text-white text-xs font-mono placeholder:text-zinc-600 focus:outline-none focus:border-pink-500/50"
                               />
                             </div>
                           </div>
                         </div>
                       </div>
                     )}
                   </div>

                   {/* Right Column: Launchpad, Live Announcement Preview & Scheduling */}
                   <div className="space-y-5">
                     <div className="glass-card rounded-3xl p-4 border-white/10 shadow-2xl space-y-4">
                       <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-white flex items-center gap-2">
                         <div className="w-2 h-2 rounded-full bg-pink-500 shadow-[0_0_10px_rgba(244,63,94,0.8)] shrink-0" />
                         Schedule & Announcement Preview
                       </h4>

                       {/* Live Announcement Tweet Mockup */}
                       {(() => {
                         const targetSong = selectedGuestFeatureSongId
                           ? artist.songs.find(s => s.id === selectedGuestFeatureSongId)
                           : null;

                         const displayLead = targetSong ? (targetSong.primaryArtist || targetSong.artistName || 'Artist') : (guestFeatureLeadArtist.trim() || 'Artist');
                         const displaySong = targetSong ? targetSong.title : (guestFeatureSongName.trim() || 'Song Name');
                         const displayIsAlbum = targetSong ? (targetSong.featureReleaseFormat === 'Album' || Boolean(targetSong.featureAlbumTitle)) : (guestFeatureFormat === 'Album');
                         const displayAlbumName = targetSong ? (targetSong.featureAlbumTitle || 'their album') : (guestFeatureAlbumTitle.trim() || 'their album');
                         const displayCover = targetSong ? (targetSong.originalCoverArt || targetSong.coverArt) : (guestFeatureCoverArt || 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=600&auto=format&fit=crop&q=80');

                         const isToday = guestReleaseDay === artist.currentDay && guestReleaseMonth === artist.currentMonth && guestReleaseYear === artist.currentYear;
                         const dateObj = new Date(guestReleaseYear, guestReleaseMonth, guestReleaseDay);
                         let weekday = 'Friday';
                         try {
                           if (!isNaN(dateObj.getTime())) {
                             weekday = new Intl.DateTimeFormat('en-US', { weekday: 'long' }).format(dateObj);
                           }
                         } catch {
                           weekday = 'Friday';
                         }

                         const chartDataTweet = isToday
                           ? (displayIsAlbum
                               ? `OUT NOW: "${displaySong}" by ${displayLead} featuring ${artist.name} is officially out as part of ${displayLead}'s new album '${displayAlbumName}' (@${displayLead.replace(/\s+/g, '').toLowerCase()}).`
                               : `OUT NOW: "${displaySong}" by ${displayLead} featuring ${artist.name} is out now on all streaming platforms (@${displayLead.replace(/\s+/g, '').toLowerCase()}).`)
                           : (displayIsAlbum
                               ? `${displayLead} announces that ${artist.name} will be featured on their upcoming album '${displayAlbumName}' with the track "${displaySong}" (@${displayLead.replace(/\s+/g, '').toLowerCase()}).`
                               : `"${displaySong}" by ${displayLead} featuring ${artist.name} will be released this ${weekday}, ${MONTHS[guestReleaseMonth]} ${guestReleaseDay} (@${displayLead.replace(/\s+/g, '').toLowerCase()}).`);

                         const popBaseTweet = isToday
                           ? (displayIsAlbum
                               ? `OUT NOW: "${displaySong}" by ${displayLead} featuring ${artist.name} from the new album '${displayAlbumName}'!`
                               : `"${displaySong}" by ${displayLead} featuring ${artist.name} has officially been released.`)
                           : (displayIsAlbum
                               ? `${artist.name} is confirmed to be featured on ${displayLead}'s upcoming album '${displayAlbumName}' on the track "${displaySong}"!`
                               : `${displayLead} announces new single "${displaySong}" featuring ${artist.name}, dropping this ${weekday}!`);

                         return (
                           <div className="space-y-3">
                             <span className="text-[9px] font-black uppercase tracking-widest text-zinc-500 px-1">
                               Twitter / X Announcement Preview
                             </span>
                             <div className="p-4 rounded-2xl bg-black/40 border border-white/5 space-y-3">
                               <div className="flex items-center gap-3">
                                 <img src={CHART_DATA_AVATAR} className="w-8 h-8 rounded-full border border-white/10" alt="" />
                                 <div className="min-w-0">
                                   <div className="flex items-center gap-1.5">
                                     <span className="text-xs font-black text-white">chart data</span>
                                     <span className="text-[10px] text-zinc-500">@chartdata</span>
                                   </div>
                                 </div>
                               </div>
                               <p className="text-xs text-zinc-200 font-medium leading-relaxed">
                                 {chartDataTweet}
                               </p>
                               {displayCover && (
                                 <div className="w-full aspect-video rounded-xl overflow-hidden border border-white/10">
                                   <img src={displayCover} className="w-full h-full object-cover" alt="" />
                                 </div>
                               )}
                             </div>
                             <div className="p-3 rounded-xl bg-pink-500/5 border border-pink-500/20 text-[10px] text-pink-300">
                               <span className="font-bold">Pop Base copy:</span> {popBaseTweet}
                             </div>
                           </div>
                         );
                       })()}

                       {/* Calendar Date Picker */}
                       <div className="space-y-3 pt-2 border-t border-white/5">
                         <div className="flex items-center justify-between px-1">
                           <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400">Launch Date</span>
                           <button
                             type="button"
                             onClick={() => {
                               setGuestReleaseDay(artist.currentDay);
                               setGuestReleaseMonth(artist.currentMonth);
                               setGuestReleaseYear(artist.currentYear);
                             }}
                             className="text-[9px] font-black uppercase tracking-wider text-pink-400 hover:text-pink-300 cursor-pointer"
                           >
                             ⚡ Today ({MONTHS[artist.currentMonth]} {artist.currentDay})
                           </button>
                         </div>
                         <CalendarPicker
                           selectedDay={guestReleaseDay}
                           selectedMonth={guestReleaseMonth}
                           selectedYear={guestReleaseYear}
                           currentDay={artist.currentDay}
                           currentMonth={artist.currentMonth}
                           currentYear={artist.currentYear}
                           onSelect={(d, m, y) => {
                             setGuestReleaseDay(d);
                             setGuestReleaseMonth(m);
                             setGuestReleaseYear(y);
                           }}
                         />
                       </div>

                       {/* Action Launch Buttons */}
                       <div className="space-y-2.5 pt-3 border-t border-white/5">
                         {selectedGuestFeatureSongId ? (
                           <>
                             <button
                               type="button"
                               onClick={() => handleReleaseRecordedGuestFeature(selectedGuestFeatureSongId, guestReleaseDay, guestReleaseMonth, guestReleaseYear)}
                               className="w-full py-3.5 bg-gradient-to-r from-pink-500 to-rose-600 hover:from-pink-400 hover:to-rose-500 text-white rounded-2xl text-[11px] font-black uppercase tracking-[0.15em] shadow-lg shadow-pink-500/25 transition-all hover:scale-[1.01] active:scale-95 flex items-center justify-center gap-2 cursor-pointer"
                             >
                               <Icons.Sparkles size={15} />
                               {guestReleaseDay === artist.currentDay && guestReleaseMonth === artist.currentMonth && guestReleaseYear === artist.currentYear
                                 ? 'Drop Selected Track Today!'
                                 : 'Schedule Feature Release'}
                             </button>
                           </>
                         ) : (
                           <>
                             <button
                               type="button"
                               onClick={() => handleRecordGuestFeature(false, { day: guestReleaseDay, month: guestReleaseMonth, year: guestReleaseYear })}
                               disabled={isRecordingGuestFeature || !guestFeatureLeadArtist.trim() || !guestFeatureSongName.trim() || (guestFeatureFormat === 'Album' && !guestFeatureAlbumTitle.trim())}
                               className="w-full py-3.5 bg-gradient-to-r from-pink-500 to-rose-600 hover:from-pink-400 hover:to-rose-500 text-white rounded-2xl text-[11px] font-black uppercase tracking-[0.15em] shadow-lg shadow-pink-500/25 disabled:opacity-40 transition-all hover:scale-[1.01] active:scale-95 flex items-center justify-center gap-2 cursor-pointer"
                             >
                               <Icons.Sparkles size={15} />
                               {guestReleaseDay === artist.currentDay && guestReleaseMonth === artist.currentMonth && guestReleaseYear === artist.currentYear
                                 ? 'Drop Immediately Today!'
                                 : 'Schedule Feature Release'}
                             </button>

                             <button
                               type="button"
                               onClick={() => handleRecordGuestFeature(true)}
                               disabled={isRecordingGuestFeature || !guestFeatureLeadArtist.trim() || !guestFeatureSongName.trim() || (guestFeatureFormat === 'Album' && !guestFeatureAlbumTitle.trim())}
                               className="w-full py-2.5 bg-white/10 hover:bg-white/15 text-white rounded-2xl text-[10px] font-black uppercase tracking-[0.15em] border border-white/10 disabled:opacity-40 transition-all hover:scale-[1.01] active:scale-95 flex items-center justify-center gap-2 cursor-pointer"
                             >
                               ⚡ Instant Drop (Skip Calendar to Today)
                             </button>
                           </>
                         )}
                       </div>
                     </div>
                   </div>
                 </div>

                 {/* Catalog of All Player Guest Features */}
                 {(() => {
                   const allGuestSongs = (artist.songs || []).filter(s => s.isPlayerFeature);
                   if (allGuestSongs.length === 0) return null;
                   return (
                     <div className="glass-card rounded-3xl p-4 border-white/10 shadow-2xl space-y-4">
                       <div className="flex flex-wrap items-center justify-between gap-2">
                         <div className="flex items-center gap-2 min-w-0">
                           <div className="w-2 h-2 rounded-full bg-pink-500 shadow-[0_0_12px_rgba(244,63,94,0.9)] shrink-0" />
                           <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-white truncate">
                             Guest Features Discography ({allGuestSongs.length})
                           </h4>
                         </div>
                         <button
                           type="button"
                           onClick={() => setOpenApp('twitter')}
                           className="text-[9px] font-black uppercase tracking-wider text-pink-400 hover:text-pink-300 flex items-center gap-1 cursor-pointer shrink-0"
                         >
                           <Icons.Twitter size={12} /> Tweets →
                         </button>
                       </div>

                       <div className="grid grid-cols-1 gap-2.5">
                         {allGuestSongs.map(s => {
                           const isReleased = s.status === 'Released';
                           const isSched = s.status === 'Scheduled';
                           return (
                             <div
                               key={s.id}
                               className="p-3 rounded-2xl bg-white/[0.02] border border-white/5 flex items-center justify-between gap-3 hover:border-pink-500/30 transition-all"
                             >
                               <div className="flex items-center gap-2.5 min-w-0">
                                 <div className="w-11 h-11 rounded-xl bg-zinc-800 overflow-hidden shrink-0 border border-white/10">
                                   {s.originalCoverArt || s.coverArt ? (
                                     <img src={s.originalCoverArt || s.coverArt} className="w-full h-full object-cover" alt="" />
                                   ) : (
                                     <div className="w-full h-full flex items-center justify-center text-zinc-600">
                                       <Icons.Music size={16} />
                                     </div>
                                   )}
                                 </div>
                                 <div className="min-w-0">
                                   <p className="font-bold text-white text-xs truncate">{s.title}</p>
                                   <p className="text-[10px] text-zinc-400 truncate mt-0.5">
                                     {s.primaryArtist} feat. <span className="text-pink-400 font-bold">{artist.name}</span>
                                   </p>
                                   <span className="text-[8px] font-mono uppercase text-zinc-500 block mt-0.5 truncate">
                                     {s.featureReleaseFormat === 'Album' ? `Album: ${s.featureAlbumTitle || 'LP'}` : 'Single'}
                                   </span>
                                 </div>
                               </div>

                               <div className="text-right shrink-0 space-y-1">
                                 <span className={`inline-block px-2 py-0.5 rounded-full text-[8px] font-black uppercase tracking-wider ${
                                   isReleased
                                     ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                                     : isSched
                                     ? 'bg-indigo-500/20 text-indigo-400 border border-indigo-500/30'
                                     : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                                 }`}>
                                   {s.status}
                                 </span>
                                 {isReleased && (
                                   <p className="text-[9px] font-mono text-zinc-400 font-bold">
                                     {formatCompact(s.streams)} streams
                                   </p>
                                 )}
                                 {isSched && s.releaseDate && typeof s.releaseDate === 'object' && typeof s.releaseDate.month === 'number' && (
                                   <p className="text-[8px] font-mono text-indigo-300">
                                     {MONTHS[s.releaseDate.month]} {s.releaseDate.day ?? 1}
                                   </p>
                                 )}
                                 {s.status === 'Recorded' && (
                                   <button
                                     type="button"
                                     onClick={() => {
                                       setSelectedGuestFeatureSongId(s.id);
                                       setDistributionSection('guest_features');
                                     }}
                                     className="block ml-auto px-2.5 py-0.5 rounded-full bg-pink-500 hover:bg-pink-400 text-white font-black text-[8px] uppercase tracking-wider transition-all cursor-pointer mt-1"
                                   >
                                     Release
                                   </button>
                                 )}
                               </div>
                             </div>
                           );
                         })}
                       </div>
                     </div>
                   );
                 })()}
               </div>
             )}
          </div>
        )}
        <LazySubApp key={activeTab} label="App View" onBack={() => setActiveTab('dashboard')}>

          {activeTab === 'touring' && <div className="h-full w-full"><TouringApp artist={effectiveArtist} onUpdateArtist={handleUpdateArtistEffective} onBack={() => setActiveTab(awardReturnTab)} /></div>}
          {activeTab === 'concert_films' && <div className="h-full w-full"><ConcertFilmsApp artist={effectiveArtist} onUpdateArtist={handleUpdateArtistEffective} onBack={() => setActiveTab(awardReturnTab)} /></div>}
          {activeTab === 'festivals' && <div className="h-full w-full"><FestivalsApp artist={effectiveArtist} onUpdateArtist={handleUpdateArtistEffective} onBack={() => setActiveTab(awardReturnTab)} /></div>}

          {activeTab === 'promotion' && <div className="h-full w-full"><PromotionApp artist={effectiveArtist} onUpdateArtist={handleUpdateArtistEffective} onBack={() => setActiveTab(awardReturnTab)} /></div>}
          {activeTab === 'stationhead' && <div className="h-full w-full"><StationheadApp artist={effectiveArtist} onUpdateArtist={handleUpdateArtistEffective} onBack={() => setActiveTab(awardReturnTab)} /></div>}
          {activeTab === 'radio' && <div className="h-full w-full"><RadioApp artist={effectiveArtist} onUpdateArtist={handleUpdateArtistEffective} onBack={() => setActiveTab(awardReturnTab)} /></div>}
          {activeTab === 'charts' && <div className="h-full w-full"><ChartsApp artist={effectiveArtist} onBack={() => setActiveTab(awardReturnTab)} /></div>}
          {activeTab === 'apple_music_charts' && <div className="h-full w-full"><AppleMusicChartsApp artist={effectiveArtist} onBack={() => setActiveTab(awardReturnTab)} /></div>}
          {activeTab === 'billboard' && <div className="h-full w-full"><BillboardApp artist={effectiveArtist} onUpdateArtist={handleUpdateArtistEffective} onBack={() => setActiveTab(awardReturnTab)} /></div>}
          {activeTab === 'billboard_rap' && <div className="h-full w-full"><BillboardApp artist={effectiveArtist} defaultView="rap100" onUpdateArtist={handleUpdateArtistEffective} onBack={() => setActiveTab(awardReturnTab)} /></div>}
          {activeTab === 'canadian_hot100' && <div className="h-full w-full"><BillboardApp artist={effectiveArtist} defaultView="canadianHot100" onUpdateArtist={handleUpdateArtistEffective} onBack={() => setActiveTab(awardReturnTab)} /></div>}
          {activeTab === 'uk_singles_chart' && <div className="h-full w-full"><BillboardApp artist={effectiveArtist} defaultView="ukSingles" onUpdateArtist={handleUpdateArtistEffective} onBack={() => setActiveTab(awardReturnTab)} /></div>}
          {activeTab === 'uk_albums_chart' && <div className="h-full w-full"><BillboardApp artist={effectiveArtist} defaultView="ukAlbums" onUpdateArtist={handleUpdateArtistEffective} onBack={() => setActiveTab(awardReturnTab)} /></div>}
          {activeTab === 'uk_chart_history' && <div className="h-full w-full"><UKChartHistoryApp artist={effectiveArtist} onBack={() => setActiveTab(awardReturnTab)} onOpenUkSingles={() => setActiveTab('uk_singles_chart')} onOpenUkAlbums={() => setActiveTab('uk_albums_chart')} /></div>}
          {activeTab === 'billboard200' && <div className="h-full w-full"><Billboard200App artist={effectiveArtist} onUpdateArtist={handleUpdateArtistEffective} onBack={() => setActiveTab(awardReturnTab)} /></div>}
          {activeTab === 'billboard200_rap' && <div className="h-full w-full"><Billboard200App artist={effectiveArtist} genreFilter={Genre.RAP} onUpdateArtist={handleUpdateArtistEffective} onBack={() => setActiveTab(awardReturnTab)} /></div>}
          {activeTab === 'canadian_albums' && <div className="h-full w-full"><Billboard200App artist={effectiveArtist} defaultView="canadianAlbums" onUpdateArtist={handleUpdateArtistEffective} onBack={() => setActiveTab(awardReturnTab)} /></div>}
          {activeTab === 'history' && <div className="h-full w-full"><ChartHistoryApp artist={effectiveArtist} onUpdateArtist={handleUpdateArtistEffective} onBack={() => setActiveTab(awardReturnTab)} /></div>}
          {activeTab === 'riaa' && <div className="h-full w-full"><RIAAScreen artist={effectiveArtist} onBack={() => setActiveTab(awardReturnTab)} /></div>}
          {activeTab === 'merch' && <div className="h-full w-full"><MerchStoreApp artist={effectiveArtist} onUpdateArtist={handleUpdateArtistEffective} onBack={() => setActiveTab(awardReturnTab)} /></div>}

          {activeTab === 'sales_graph' && <div className="h-full w-full"><SalesGraphApp artist={effectiveArtist} onUpdateArtist={handleUpdateArtistEffective} onBack={() => setActiveTab(awardReturnTab)} /></div>}
          {activeTab === 'grammys' && <div className="h-full w-full"><GrammysApp artist={effectiveArtist} onUpdateArtist={handleUpdateArtistEffective} onBack={() => setActiveTab(awardReturnTab)} /></div>}
          {activeTab === 'vmas' && <div className="h-full w-full"><VMAsApp artist={effectiveArtist} onUpdateArtist={handleUpdateArtistEffective} onBack={() => setActiveTab(awardReturnTab)} /></div>}
          {activeTab === 'bbmas' && <div className="h-full w-full"><BillboardMusicAwardsApp artist={effectiveArtist} onUpdateArtist={handleUpdateArtistEffective} onBack={() => setActiveTab(awardReturnTab)} /></div>}
          {activeTab === 'brit' && <div className="h-full w-full"><BritAwardsApp artist={effectiveArtist} onUpdateArtist={handleUpdateArtistEffective} onBack={() => setActiveTab(awardReturnTab)} /></div>}
          {activeTab === 'amas' && <div className="h-full w-full"><AMAsApp artist={effectiveArtist} onUpdateArtist={handleUpdateArtistEffective} onBack={() => setActiveTab(awardReturnTab)} /></div>}
          {activeTab === 'mama' && <div className="h-full w-full"><MamaAwardsApp artist={effectiveArtist} onUpdateArtist={handleUpdateArtistEffective} onBack={() => setActiveTab(awardReturnTab)} /></div>}
          {activeTab === 'golden_disc' && <div className="h-full w-full"><GoldenDiscAwardsApp artist={effectiveArtist} onUpdateArtist={handleUpdateArtistEffective} onBack={() => setActiveTab(awardReturnTab)} /></div>}

          {activeTab === 'email' && <div className="h-full w-full"><EmailApp artist={effectiveArtist} onUpdateArtist={handleUpdateArtistEffective} onBack={() => setActiveTab('dashboard')} /></div>}
        </LazySubApp>
        {activeTab === 'distribution' && (
          <div className="w-full max-w-[430px] mx-auto px-3 py-4 animate-in fade-in duration-500 flex-1 flex flex-col">
            {/* Header within Apps & Social */}
            <div className="border-b border-white/10 pb-3.5 mb-4 space-y-3 shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-indigo-500/20 flex items-center justify-center border border-indigo-500/30 text-indigo-400 shrink-0">
                  <Icons.Headphones size={20} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h1 className="text-xl font-black tracking-tight truncate">Apps & Social</h1>
                    {appsCategory !== 'hub' && (
                      <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-white/10 text-zinc-300 border border-white/15">
                        {appsCategory === 'streaming' ? 'Streaming' : appsCategory === 'charts' ? 'Charts' : appsCategory === 'awards' ? 'Awards' : appsCategory === 'socials' ? 'Socials' : appsCategory === 'touring' ? 'Touring' : 'Other'}
                      </span>
                    )}
                  </div>
                  <p className="text-zinc-500 text-[10px] font-bold uppercase tracking-wider mt-0.5 truncate">
                    {appsCategory === 'hub' ? 'Connect, Promote & Publish' : appsCategory === 'streaming' ? 'Streaming, Stores & Airplay' : appsCategory === 'charts' ? 'Official Charts & Career History' : appsCategory === 'awards' ? 'Ceremonies & Trophies' : appsCategory === 'socials' ? 'Social Media & Fanbases' : appsCategory === 'touring' ? 'Tours, Concert Films & Boxscore' : 'Festivals, Promo, Merch & More'}
                  </p>
                </div>
              </div>
              
              {/* Internal Tab selectors & Hub Navigation */}
              <div className="flex items-center gap-2">
                {appsCategory !== 'hub' && (
                  <button
                    onClick={() => setAppsCategory('hub')}
                    className="px-3 py-2 rounded-xl font-black text-[10px] tracking-wider uppercase bg-white/10 hover:bg-white/20 text-white border border-white/20 transition-all flex items-center gap-1.5 cursor-pointer shrink-0"
                  >
                    <Icons.ArrowLeft size={12} />
                    Hub
                  </button>
                )}
                <div className="flex-1 grid grid-cols-2 bg-white/[0.02] border border-white/10 p-1 rounded-xl">
                  <button
                    onClick={() => {
                      setAppsSubTab('all');
                      setAppsCategory('hub');
                    }}
                    className={`py-2 rounded-lg font-black text-[10px] tracking-wider uppercase transition-all flex items-center justify-center gap-1.5 ${
                      appsSubTab === 'all'
                        ? 'bg-indigo-500 text-black shadow-lg shadow-indigo-500/25'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    <Icons.Grid size={12} />
                    App Market
                  </button>
                  <button
                    onClick={() => setOpenApp('email')}
                    className="py-2 rounded-lg font-black text-[10px] tracking-wider uppercase transition-all flex items-center justify-center gap-1.5 relative text-zinc-400 hover:text-white"
                  >
                    <Icons.Mail size={12} />
                    Email
                    {artist.emails?.some(e => !e.isRead) && (
                      <span className="w-2 h-2 rounded-full bg-indigo-400 absolute top-1.5 right-4 animate-pulse" />
                    )}
                  </button>
                </div>
              </div>
            </div>

            {appsSubTab === 'all' ? (
              <div className="overflow-y-auto flex-1 pb-4 custom-scroll">
                {/* ===================== VIEW 1: MAIN HUB OVERVIEW ===================== */}
                {appsCategory === 'hub' && (
                  <div className="space-y-4 animate-in fade-in duration-300">
                    {/* The 6 Main Category Gateway Buttons */}
                    <div className="grid grid-cols-2 gap-3">
                      {/* 1. Streaming Platforms Button */}
                      <button
                        onClick={() => setAppsCategory('streaming')}
                        className="group relative text-left p-4 rounded-3xl bg-gradient-to-br from-emerald-950/40 via-zinc-900/80 to-[#0a1a12] border border-emerald-500/30 hover:border-emerald-400/60 shadow-xl transition-all flex flex-col justify-between min-h-[156px] cursor-pointer overflow-hidden"
                      >
                        <div className="space-y-2.5 relative z-10">
                          <div className="flex items-center justify-between gap-1">
                            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-green-600 flex items-center justify-center text-black shadow-md">
                              <Icons.Headphones size={18} />
                            </div>
                            <span className="px-2 py-0.5 rounded-full text-[8px] font-black uppercase bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                              6 Apps
                            </span>
                          </div>
                          <div>
                            <h3 className="text-sm font-black text-white uppercase italic tracking-tight leading-tight">
                              Streaming
                            </h3>
                            <p className="text-[10px] text-zinc-400 mt-1 leading-snug line-clamp-2">
                              Spotify, Apple, YT Music, iTunes & Radio.
                            </p>
                          </div>
                        </div>

                        <div className="pt-2 border-t border-white/10 flex items-center justify-between text-[10px] font-black uppercase tracking-wider text-emerald-400 relative z-10">
                          <span>Open</span>
                          <span>→</span>
                        </div>
                      </button>

                      {/* 2. Chart Apps Button */}
                      <button
                        onClick={() => setAppsCategory('charts')}
                        className="group relative text-left p-4 rounded-3xl bg-gradient-to-br from-teal-950/40 via-zinc-900/80 to-[#031c18] border border-[#00eb9c]/30 hover:border-[#00eb9c]/60 shadow-xl transition-all flex flex-col justify-between min-h-[156px] cursor-pointer overflow-hidden"
                      >
                        <div className="space-y-2.5 relative z-10">
                          <div className="flex items-center justify-between gap-1">
                            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#00eb9c] to-emerald-600 flex items-center justify-center text-black shadow-md">
                              <Icons.BarChart size={18} />
                            </div>
                            <span className="px-2 py-0.5 rounded-full text-[8px] font-black uppercase bg-[#00eb9c]/20 text-[#00eb9c] border border-[#00eb9c]/40">
                              11 Apps
                            </span>
                          </div>
                          <div>
                            <h3 className="text-sm font-black text-white uppercase italic tracking-tight leading-tight">
                              Chart Apps
                            </h3>
                            <p className="text-[10px] text-zinc-400 mt-1 leading-snug line-clamp-2">
                              Billboard, Canada, UK, DSP Charts & History.
                            </p>
                          </div>
                        </div>

                        <div className="pt-2 border-t border-white/10 flex items-center justify-between text-[10px] font-black uppercase tracking-wider text-[#00eb9c] relative z-10">
                          <span>Open</span>
                          <span>→</span>
                        </div>
                      </button>

                      {/* 3. Award Shows Button */}
                      <button
                        onClick={() => setAppsCategory('awards')}
                        className="group relative text-left p-4 rounded-3xl bg-gradient-to-br from-amber-950/40 via-zinc-900/80 to-[#1c1503] border border-amber-500/30 hover:border-amber-400/60 shadow-xl transition-all flex flex-col justify-between min-h-[156px] cursor-pointer overflow-hidden"
                      >
                        <div className="space-y-2.5 relative z-10">
                          <div className="flex items-center justify-between gap-1">
                            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-400 via-amber-500 to-yellow-600 flex items-center justify-center text-black shadow-md">
                              <Icons.Award size={18} />
                            </div>
                            <span className="px-2 py-0.5 rounded-full text-[8px] font-black uppercase bg-amber-500/20 text-amber-300 border border-amber-500/40">
                              9 Shows
                            </span>
                          </div>
                          <div>
                            <h3 className="text-sm font-black text-white uppercase italic tracking-tight leading-tight">
                              Award Shows
                            </h3>
                            <p className="text-[10px] text-zinc-400 mt-1 leading-snug line-clamp-2">
                              GRAMMYs, VMAs, BBMAs, BRITs & More.
                            </p>
                          </div>
                        </div>

                        <div className="pt-2 border-t border-white/10 flex items-center justify-between text-[10px] font-black uppercase tracking-wider text-amber-400 relative z-10">
                          <span>Enter</span>
                          <span>→</span>
                        </div>
                      </button>

                      {/* 4. Socials Button */}
                      <button
                        onClick={() => setAppsCategory('socials')}
                        className="group relative text-left p-4 rounded-3xl bg-gradient-to-br from-purple-950/40 via-zinc-900/80 to-[#120524] border border-purple-500/30 hover:border-purple-400/60 shadow-xl transition-all flex flex-col justify-between min-h-[156px] cursor-pointer overflow-hidden"
                      >
                        <div className="space-y-2.5 relative z-10">
                          <div className="flex items-center justify-between gap-1">
                            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500 via-pink-500 to-rose-500 flex items-center justify-center text-white shadow-md">
                              <Icons.Twitter size={18} />
                            </div>
                            <span className="px-2 py-0.5 rounded-full text-[8px] font-black uppercase bg-purple-500/20 text-purple-300 border border-purple-500/40">
                              4 Apps
                            </span>
                          </div>
                          <div>
                            <h3 className="text-sm font-black text-white uppercase italic tracking-tight leading-tight">
                              Socials
                            </h3>
                            <p className="text-[10px] text-zinc-400 mt-1 leading-snug line-clamp-2">
                              X / Twitter, Instagram, YouTube & TikTok.
                            </p>
                          </div>
                        </div>

                        <div className="pt-2 border-t border-white/10 flex items-center justify-between text-[10px] font-black uppercase tracking-wider text-purple-400 relative z-10">
                          <span>Open</span>
                          <span>→</span>
                        </div>
                      </button>

                      {/* 5. Touring Button */}
                      <button
                        onClick={() => setAppsCategory('touring')}
                        className="group relative text-left p-4 rounded-3xl bg-gradient-to-br from-blue-950/40 via-zinc-900/80 to-[#061126] border border-blue-500/30 hover:border-blue-400/60 shadow-xl transition-all flex flex-col justify-between min-h-[156px] cursor-pointer overflow-hidden"
                      >
                        <div className="space-y-2.5 relative z-10">
                          <div className="flex items-center justify-between gap-1">
                            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white shadow-md">
                              <Icons.Globe size={18} />
                            </div>
                            <span className="px-2 py-0.5 rounded-full text-[8px] font-black uppercase bg-blue-500/20 text-blue-300 border border-blue-500/40">
                              1 App
                            </span>
                          </div>
                          <div>
                            <h3 className="text-sm font-black text-white uppercase italic tracking-tight leading-tight">
                              Touring
                            </h3>
                            <p className="text-[10px] text-zinc-400 mt-1 leading-snug line-clamp-2">
                              World Tours, Concert Films & Boxscore.
                            </p>
                          </div>
                        </div>

                        <div className="pt-2 border-t border-white/10 flex items-center justify-between text-[10px] font-black uppercase tracking-wider text-blue-400 relative z-10">
                          <span>Open</span>
                          <span>→</span>
                        </div>
                      </button>

                      {/* 6. Other Button */}
                      <button
                        onClick={() => setAppsCategory('other')}
                        className="group relative text-left p-4 rounded-3xl bg-gradient-to-br from-indigo-950/40 via-zinc-900/80 to-[#0e0c1f] border border-indigo-500/30 hover:border-indigo-400/60 shadow-xl transition-all flex flex-col justify-between min-h-[156px] cursor-pointer overflow-hidden"
                      >
                        <div className="space-y-2.5 relative z-10">
                          <div className="flex items-center justify-between gap-1">
                            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center text-white shadow-md">
                              <Icons.Grid size={18} />
                            </div>
                            <span className="px-2 py-0.5 rounded-full text-[8px] font-black uppercase bg-indigo-500/20 text-indigo-300 border border-indigo-500/40">
                              10 Apps
                            </span>
                          </div>
                          <div>
                            <h3 className="text-sm font-black text-white uppercase italic tracking-tight leading-tight">
                              Other
                            </h3>
                            <p className="text-[10px] text-zinc-400 mt-1 leading-snug line-clamp-2">
                              Festivals, Promo, Merch, RIAA, Label & More.
                            </p>
                          </div>
                        </div>

                        <div className="pt-2 border-t border-white/10 flex items-center justify-between text-[10px] font-black uppercase tracking-wider text-indigo-400 relative z-10">
                          <span>Open</span>
                          <span>→</span>
                        </div>
                      </button>
                    </div>
                  </div>
                )}

                {/* ===================== VIEW 2: STREAMING PLATFORMS ===================== */}
                {appsCategory === 'streaming' && (
                  <div className="space-y-3 animate-in fade-in duration-300">
                    <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-950/40 via-zinc-900 to-green-950/40 border border-emerald-500/30">
                      <div className="flex items-center gap-1.5 text-emerald-400 text-[10px] font-black uppercase tracking-wider mb-0.5">
                        <Icons.Headphones size={12} /> Streaming & Airplay
                      </div>
                      <h2 className="text-base font-black text-white tracking-tight">Streaming Platforms</h2>
                    </div>

                    <div className="grid grid-cols-1 gap-2.5">
                      {/* Spotify */}
                      <button onClick={() => setOpenApp('spotify')} className="w-full text-left group glass-card rounded-2xl p-3.5 flex items-center gap-3.5 hover:bg-white/[0.04] transition-all border border-white/5 hover:border-emerald-500/40 cursor-pointer">
                        <div className="w-12 h-12 rounded-xl bg-[#1DB954] flex items-center justify-center shadow-lg text-black shrink-0">
                          <Icons.Spotify size={22} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <h3 className="text-sm font-black text-white/90 group-hover:text-emerald-400 transition-colors">Spotify</h3>
                          <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider truncate">Global Streaming & Playlists</p>
                        </div>
                      </button>

                      {/* Apple Music */}
                      <button onClick={() => setOpenApp('applemusic')} className="w-full text-left group glass-card rounded-2xl p-3.5 flex items-center gap-3.5 hover:bg-white/[0.04] transition-all border border-white/5 hover:border-rose-500/40 cursor-pointer">
                        <div className="w-12 h-12 rounded-xl bg-white flex items-center justify-center shadow-lg text-black border border-zinc-200 overflow-hidden shrink-0">
                          <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor"><path d="M17.05 20.28c-.96.95-2.22 1.48-3.53 1.48-1.32 0-2.58-.53-3.53-1.48-1.95-1.95-1.95-5.11 0-7.06.96-.96 2.22-1.48 3.53-1.48s2.58.53 3.53 1.48c1.95 1.95 1.95 5.11 0 7.06zM13.52 13.06c-.94 0-1.83.37-2.51 1.05-.68.68-1.05 1.57-1.05 2.51s.37 1.83 1.05 2.51c.68.68 1.57 1.05 2.51 1.05s1.83-.37 2.51-1.05c.68-.68 1.05-1.57 1.05-2.51s-.37-1.83-1.05-2.51c-.68-.68-1.57-1.05-2.51-1.05zM12.44 2.25l-.22.22c-.1.1-.15.24-.15.38v8.32c0 .28.22.5.5.5h.31c.28 0 .5-.22.5-.5V2.85c0-.14-.05-.28-.15-.38l-.22-.22c-.19-.19-.51-.19-.7 0z"/></svg>
                        </div>
                        <div className="min-w-0 flex-1">
                          <h3 className="text-sm font-black text-white/90 group-hover:text-rose-400 transition-colors">Apple Music</h3>
                          <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider truncate">Lossless Audio & Spatial Music</p>
                        </div>
                      </button>

                      {/* YouTube Music */}
                      <button onClick={() => setOpenApp('youtubemusic')} className="w-full text-left group glass-card rounded-2xl p-3.5 flex items-center gap-3.5 hover:bg-white/[0.04] transition-all border border-white/5 hover:border-red-500/40 cursor-pointer">
                        <div className="w-12 h-12 rounded-xl bg-red-600 flex items-center justify-center shadow-lg text-white shrink-0">
                          <Icons.Play size={22} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <h3 className="text-sm font-black text-white/90 group-hover:text-red-400 transition-colors">YouTube Music</h3>
                          <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider truncate">Music Streaming & Official Tracks</p>
                        </div>
                      </button>

                      {/* iTunes Store */}
                      <button onClick={() => setOpenApp('itunes')} className="w-full text-left group glass-card rounded-2xl p-3.5 flex items-center gap-3.5 hover:bg-white/[0.04] transition-all border border-white/5 hover:border-purple-500/40 cursor-pointer">
                        <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-purple-500 via-pink-500 to-orange-500 flex items-center justify-center shadow-lg text-white shrink-0">
                          <Icons.Music size={22} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <h3 className="text-sm font-black text-white/90 group-hover:text-purple-300 transition-colors">iTunes Store</h3>
                          <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider truncate">Paid Downloads & Digital Sales</p>
                        </div>
                      </button>

                      {/* Stationhead */}
                      <button onClick={() => { setAwardReturnTab('distribution'); setActiveTab('stationhead'); }} className="w-full text-left group glass-card rounded-2xl p-3.5 flex items-center gap-3.5 hover:bg-white/[0.04] transition-all border border-white/5 hover:border-pink-500/40 cursor-pointer">
                        <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-pink-500 to-purple-600 flex items-center justify-center shadow-lg text-white shrink-0">
                          <Icons.Headphones size={22} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <h3 className="text-sm font-black text-white/90 group-hover:text-pink-400 transition-colors">Stationhead</h3>
                          <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider truncate">Live Fan Streaming Parties</p>
                        </div>
                      </button>

                      {/* Radio Ops */}
                      <button onClick={() => { setAwardReturnTab('distribution'); setActiveTab('radio'); }} className="w-full text-left group glass-card rounded-2xl p-3.5 flex items-center gap-3.5 hover:bg-white/[0.04] transition-all border border-white/5 hover:border-indigo-500/40 cursor-pointer">
                        <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-indigo-500 to-blue-600 flex items-center justify-center shadow-lg text-white shrink-0">
                          <Icons.Radio size={22} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <h3 className="text-sm font-black text-white/90 group-hover:text-indigo-400 transition-colors">Radio Ops</h3>
                          <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider truncate">Mediabase Spins & Radio Deals</p>
                        </div>
                      </button>
                    </div>
                  </div>
                )}

                {/* ===================== VIEW 3: CHART APPS ===================== */}
                {appsCategory === 'charts' && (
                  <div className="space-y-3 animate-in fade-in duration-300">
                    <div className="p-4 rounded-2xl bg-gradient-to-r from-teal-950/40 via-zinc-900 to-emerald-950/40 border border-[#00eb9c]/30">
                      <div className="flex items-center gap-1.5 text-[#00eb9c] text-[10px] font-black uppercase tracking-wider mb-0.5">
                        <Icons.BarChart size={12} /> Official Rankings & History
                      </div>
                      <h2 className="text-base font-black text-white tracking-tight">Chart Apps Suite</h2>
                    </div>

                    <div className="grid grid-cols-1 gap-2.5">
                      <button onClick={() => { setAwardReturnTab('distribution'); setActiveTab('billboard'); }} className="w-full text-left group glass-card rounded-2xl p-3.5 flex items-center gap-3.5 hover:bg-white/[0.04] transition-all border border-white/5 hover:border-[#00eb9c]/40 cursor-pointer">
                        <div className="w-12 h-12 rounded-xl bg-zinc-900 border border-[#00eb9c]/30 flex items-center justify-center text-[#00eb9c] shrink-0"><Icons.BarChart size={22} /></div>
                        <div className="min-w-0 flex-1">
                          <h3 className="text-sm font-black text-white/90 group-hover:text-[#00eb9c] truncate">Billboard Hot 100</h3>
                          <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider truncate">Premier US Songs Chart</p>
                        </div>
                      </button>

                      <button onClick={() => { setAwardReturnTab('distribution'); setActiveTab('billboard200'); }} className="w-full text-left group glass-card rounded-2xl p-3.5 flex items-center gap-3.5 hover:bg-white/[0.04] transition-all border border-white/5 hover:border-[#00eb9c]/40 cursor-pointer">
                        <div className="w-12 h-12 rounded-xl bg-zinc-900 border border-[#00eb9c]/30 flex items-center justify-center text-[#00eb9c] shrink-0"><Icons.BarChart2 size={22} /></div>
                        <div className="min-w-0 flex-1">
                          <h3 className="text-sm font-black text-white/90 group-hover:text-[#00eb9c] truncate">Billboard 200</h3>
                          <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider truncate">Premier US Albums Chart</p>
                        </div>
                      </button>

                      <button onClick={() => { setAwardReturnTab('distribution'); setActiveTab('history'); }} className="w-full text-left group glass-card rounded-2xl p-3.5 flex items-center gap-3.5 hover:bg-white/[0.04] transition-all border border-white/5 hover:border-[#00eb9c]/40 cursor-pointer">
                        <div className="w-12 h-12 rounded-xl bg-zinc-900 border border-[#00eb9c]/30 flex items-center justify-center text-[#00eb9c] shrink-0"><Icons.History size={22} /></div>
                        <div className="min-w-0 flex-1">
                          <h3 className="text-sm font-black text-white/90 group-hover:text-[#00eb9c] truncate">US Chart History</h3>
                          <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider truncate">Career Peaks & Longevity</p>
                        </div>
                      </button>

                      <button onClick={() => { setAwardReturnTab('distribution'); setActiveTab('canadian_hot100'); }} className="w-full text-left group glass-card rounded-2xl p-3.5 flex items-center gap-3.5 hover:bg-white/[0.04] transition-all border border-white/5 hover:border-red-500/40 cursor-pointer">
                        <div className="w-12 h-12 rounded-xl bg-zinc-900 border border-red-500/30 flex items-center justify-center text-red-400 shrink-0"><Icons.BarChart size={22} /></div>
                        <div className="min-w-0 flex-1">
                          <h3 className="text-sm font-black text-white/90 group-hover:text-red-400 truncate">Canadian Hot 100</h3>
                          <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider truncate">Top 100 Songs in Canada</p>
                        </div>
                      </button>

                      <button onClick={() => { setAwardReturnTab('distribution'); setActiveTab('canadian_albums'); }} className="w-full text-left group glass-card rounded-2xl p-3.5 flex items-center gap-3.5 hover:bg-white/[0.04] transition-all border border-white/5 hover:border-red-500/40 cursor-pointer">
                        <div className="w-12 h-12 rounded-xl bg-zinc-900 border border-red-500/30 flex items-center justify-center text-red-400 shrink-0"><Icons.BarChart2 size={22} /></div>
                        <div className="min-w-0 flex-1">
                          <h3 className="text-sm font-black text-white/90 group-hover:text-red-400 truncate">Canadian Albums</h3>
                          <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider truncate">Top 200 Albums in Canada</p>
                        </div>
                      </button>

                      <button onClick={() => { setAwardReturnTab('distribution'); setActiveTab('uk_singles_chart'); }} className="w-full text-left group glass-card rounded-2xl p-3.5 flex items-center gap-3.5 hover:bg-white/[0.04] transition-all border border-white/5 hover:border-blue-500/40 cursor-pointer">
                        <div className="w-12 h-12 rounded-xl bg-zinc-900 border border-blue-500/30 flex items-center justify-center text-blue-400 shrink-0"><Icons.BarChart size={22} /></div>
                        <div className="min-w-0 flex-1">
                          <h3 className="text-sm font-black text-white/90 group-hover:text-blue-400 truncate">Official UK Singles</h3>
                          <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider truncate">Top 100 UK Singles</p>
                        </div>
                      </button>

                      <button onClick={() => { setAwardReturnTab('distribution'); setActiveTab('uk_albums_chart'); }} className="w-full text-left group glass-card rounded-2xl p-3.5 flex items-center gap-3.5 hover:bg-white/[0.04] transition-all border border-white/5 hover:border-blue-500/40 cursor-pointer">
                        <div className="w-12 h-12 rounded-xl bg-zinc-900 border border-blue-500/30 flex items-center justify-center text-blue-400 shrink-0"><Icons.BarChart2 size={22} /></div>
                        <div className="min-w-0 flex-1">
                          <h3 className="text-sm font-black text-white/90 group-hover:text-blue-400 truncate">Official UK Albums</h3>
                          <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider truncate">Top 100 UK Albums</p>
                        </div>
                      </button>

                      <button onClick={() => { setAwardReturnTab('distribution'); setActiveTab('uk_chart_history'); }} className="w-full text-left group glass-card rounded-2xl p-3.5 flex items-center gap-3.5 hover:bg-white/[0.04] transition-all border border-white/5 hover:border-blue-500/40 cursor-pointer">
                        <div className="w-12 h-12 rounded-xl bg-zinc-900 border border-blue-500/30 flex items-center justify-center text-blue-400 shrink-0"><Icons.History size={22} /></div>
                        <div className="min-w-0 flex-1">
                          <h3 className="text-sm font-black text-white/90 group-hover:text-blue-400 truncate">UK Chart History</h3>
                          <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider truncate">British Career Archive</p>
                        </div>
                      </button>

                      <button onClick={() => setOpenApp('spotify_charts')} className="w-full text-left group glass-card rounded-2xl p-3.5 flex items-center gap-3.5 hover:bg-white/[0.04] transition-all border border-white/5 hover:border-emerald-500/40 cursor-pointer">
                        <div className="w-12 h-12 rounded-xl bg-zinc-900 border border-emerald-500/30 flex items-center justify-center text-[#1DB954] shrink-0"><Icons.Spotify size={22} /></div>
                        <div className="min-w-0 flex-1">
                          <h3 className="text-sm font-black text-white/90 group-hover:text-emerald-400 truncate">Spotify Charts</h3>
                          <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider truncate">Global Top 50 & Viral 50</p>
                        </div>
                      </button>

                      <button onClick={() => setOpenApp('apple_music_charts')} className="w-full text-left group glass-card rounded-2xl p-3.5 flex items-center gap-3.5 hover:bg-white/[0.04] transition-all border border-white/5 hover:border-rose-500/40 cursor-pointer">
                        <div className="w-12 h-12 rounded-xl bg-zinc-900 border border-rose-500/30 flex items-center justify-center text-[#fa233b] shrink-0"><Icons.AppleMusic size={22} /></div>
                        <div className="min-w-0 flex-1">
                          <h3 className="text-sm font-black text-white/90 group-hover:text-rose-400 truncate">Apple Music Charts</h3>
                          <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider truncate">Daily Top 100 Cities & Countries</p>
                        </div>
                      </button>

                      <button onClick={() => { setAwardReturnTab('distribution'); setActiveTab('sales_graph'); }} className="w-full text-left group glass-card rounded-2xl p-3.5 flex items-center gap-3.5 hover:bg-white/[0.04] transition-all border border-white/5 hover:border-amber-500/40 cursor-pointer">
                        <div className="w-12 h-12 rounded-xl bg-zinc-900 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0"><Icons.TrendingUp size={22} /></div>
                        <div className="min-w-0 flex-1">
                          <h3 className="text-sm font-black text-white/90 group-hover:text-amber-400 truncate">Sales Graphs</h3>
                          <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider truncate">Weekly Sales & Trajectories</p>
                        </div>
                      </button>
                    </div>
                  </div>
                )}

                {/* ===================== VIEW 4: AWARD SHOWS ===================== */}
                {appsCategory === 'awards' && (
                  <div className="space-y-3 animate-in fade-in duration-300">
                    <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-950/40 via-zinc-900 to-yellow-950/40 border border-amber-500/30">
                      <div className="flex items-center gap-1.5 text-amber-400 text-[10px] font-black uppercase tracking-wider mb-0.5">
                        <Icons.Award size={12} /> Major Music Ceremonies
                      </div>
                      <h2 className="text-base font-black text-white tracking-tight">Award Shows Suite</h2>
                    </div>

                    <div className="grid grid-cols-1 gap-2.5">
                      {[
                        { id: 'grammys', name: 'GRAMMYs™', subtitle: 'The Recording Academy', logo: GRAMMY_LOGO, color: 'text-amber-400 border-amber-500/30' },
                        { id: 'vmas', name: 'MTV VMAs', subtitle: 'Video Music Awards', logo: VMA_LOGO, color: 'text-pink-400 border-pink-500/30' },
                        { id: 'bbmas', name: 'Billboard Music Awards', subtitle: 'Chart Performance Honors', logo: BBMA_LOGO, color: 'text-blue-400 border-blue-500/30' },
                        { id: 'brit', name: 'BRIT Awards', subtitle: 'British Phonographic Industry', logo: BRIT_LOGO, color: 'text-red-400 border-red-500/30' },
                        { id: 'amas', name: 'AMAs', subtitle: 'American Music Awards', logo: AMA_LOGO, color: 'text-amber-300 border-amber-400/30' },
                        { id: 'mama', name: 'MAMA Awards', subtitle: 'Mnet Asian Music Awards', logo: MAMA_LOGO, color: 'text-fuchsia-400 border-fuchsia-500/30' },
                        { id: 'golden_disc', name: 'Golden Disc Awards', subtitle: 'South Korea Music Awards', logo: GOLDEN_DISC_LOGO, color: 'text-yellow-400 border-yellow-500/30' }
                      ].map((show) => (
                        <button
                          key={show.id}
                          onClick={() => {
                            setAwardReturnTab('distribution');
                            setActiveTab(show.id as any);
                          }}
                          className="w-full text-left group glass-card rounded-2xl p-3.5 flex items-center gap-3.5 hover:bg-white/[0.04] transition-all border border-white/5 hover:border-amber-500/40 cursor-pointer"
                        >
                          <div className="w-12 h-12 rounded-xl bg-zinc-900 border border-white/10 overflow-hidden flex items-center justify-center p-1.5 shrink-0 shadow-md">
                            <img src={show.logo} alt={show.name} className="w-full h-full object-contain" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <h3 className="text-sm font-black text-white/90 group-hover:text-amber-300 transition-colors truncate">
                              {show.name}
                            </h3>
                            <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider truncate">
                              {show.subtitle}
                            </p>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* ===================== VIEW 5: SOCIAL PLATFORMS ===================== */}
                {appsCategory === 'socials' && (
                  <div className="space-y-3 animate-in fade-in duration-300">
                    <div className="p-4 rounded-2xl bg-gradient-to-r from-purple-950/40 via-zinc-900 to-rose-950/40 border border-purple-500/30">
                      <div className="flex items-center gap-1.5 text-purple-400 text-[10px] font-black uppercase tracking-wider mb-0.5">
                        <Icons.Twitter size={12} /> Social Media Networks
                      </div>
                      <h2 className="text-base font-black text-white tracking-tight">Social Platforms Suite</h2>
                    </div>

                    <div className="grid grid-cols-1 gap-2.5">
                      <button onClick={() => setOpenApp('twitter')} className="w-full text-left group glass-card rounded-2xl p-3.5 flex items-center gap-3.5 hover:bg-white/[0.04] transition-all border border-white/5 hover:border-white/20 cursor-pointer">
                        <div className="w-12 h-12 rounded-xl bg-black border border-white/10 flex items-center justify-center shadow-lg text-white shrink-0">
                          <Icons.Twitter size={22} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <h3 className="text-sm font-black text-white group-hover:text-blue-400">X / Twitter</h3>
                            <span className="px-1.5 py-0.5 rounded-full text-[8px] font-black uppercase bg-blue-500/20 text-blue-400 border border-blue-500/30">Verified</span>
                          </div>
                          <p className="text-[10px] text-zinc-400 font-bold truncate">Real-time Feed, Spaces & Stan Twitter</p>
                          <p className="text-[9px] text-zinc-500 uppercase tracking-wider font-mono mt-0.5">{formatCompact(artist.stats?.followers || 0)} Followers</p>
                        </div>
                      </button>

                      <button onClick={() => setOpenApp('instagram')} className="w-full text-left group glass-card rounded-2xl p-3.5 flex items-center gap-3.5 hover:bg-white/[0.04] transition-all border border-white/5 hover:border-pink-500/40 cursor-pointer">
                        <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-yellow-400 via-red-500 to-purple-600 flex items-center justify-center shadow-lg text-white shrink-0">
                          <Icons.Instagram size={22} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <h3 className="text-sm font-black text-white group-hover:text-pink-400">Instagram</h3>
                            <span className="px-1.5 py-0.5 rounded-full text-[8px] font-black uppercase bg-pink-500/20 text-pink-400 border border-pink-500/30">Visual</span>
                          </div>
                          <p className="text-[10px] text-zinc-400 font-bold truncate">Photo Feed, Stories & Aesthetics</p>
                          <p className="text-[9px] text-zinc-500 uppercase tracking-wider font-mono mt-0.5">{formatCompact(Math.round((artist.stats?.followers || 0) * 1.4))} Followers</p>
                        </div>
                      </button>

                      <button onClick={() => setOpenApp('youtube')} className="w-full text-left group glass-card rounded-2xl p-3.5 flex items-center gap-3.5 hover:bg-white/[0.04] transition-all border border-white/5 hover:border-red-500/40 cursor-pointer">
                        <div className="w-12 h-12 rounded-xl bg-red-600 flex items-center justify-center shadow-lg text-white shrink-0">
                          <Icons.Play size={22} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <h3 className="text-sm font-black text-white group-hover:text-red-400">YouTube</h3>
                            <span className="px-1.5 py-0.5 rounded-full text-[8px] font-black uppercase bg-red-500/20 text-red-400 border border-red-500/30">Video</span>
                          </div>
                          <p className="text-[10px] text-zinc-400 font-bold truncate">Music Videos, Shorts & Channel</p>
                          <p className="text-[9px] text-zinc-500 uppercase tracking-wider font-mono mt-0.5">{formatCompact(Math.round((artist.stats?.followers || 0) * 0.8))} Subscribers</p>
                        </div>
                      </button>

                      <button onClick={() => setOpenApp('tiktok')} className="w-full text-left group glass-card rounded-2xl p-3.5 flex items-center gap-3.5 hover:bg-white/[0.04] transition-all border border-white/5 hover:border-rose-500/40 cursor-pointer">
                        <div className="w-12 h-12 rounded-xl bg-black border border-white/10 flex items-center justify-center shadow-lg overflow-hidden relative shrink-0">
                          <div className="absolute inset-0 bg-gradient-to-br from-cyan-400 via-transparent to-rose-500 opacity-20" />
                          <Icons.Music size={22} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <h3 className="text-sm font-black text-white group-hover:text-rose-400">TikTok</h3>
                            <span className="px-1.5 py-0.5 rounded-full text-[8px] font-black uppercase bg-cyan-500/20 text-cyan-400 border border-cyan-500/30">Viral</span>
                          </div>
                          <p className="text-[10px] text-zinc-400 font-bold truncate">Sound Trends & Short-Form Video</p>
                          <p className="text-[9px] text-zinc-500 uppercase tracking-wider font-mono mt-0.5">{formatCompact(Math.round((artist.stats?.followers || 0) * 1.8))} Followers</p>
                        </div>
                      </button>
                    </div>
                  </div>
                )}

                {/* ===================== VIEW 6: TOURING ===================== */}
                {appsCategory === 'touring' && (
                  <div className="space-y-3 animate-in fade-in duration-300">
                    <div className="p-4 rounded-2xl bg-gradient-to-r from-blue-950/40 via-zinc-900 to-indigo-950/40 border border-blue-500/30">
                      <div className="flex items-center gap-1.5 text-blue-400 text-[10px] font-black uppercase tracking-wider mb-0.5">
                        <Icons.Globe size={12} /> Live Concert Touring
                      </div>
                      <h2 className="text-base font-black text-white tracking-tight">Touring Suite</h2>
                    </div>

                    <div className="grid grid-cols-1 gap-2.5">
                      <button
                        onClick={() => {
                          setAwardReturnTab('distribution');
                          setActiveTab('touring');
                        }}
                        className="w-full text-left group glass-card rounded-2xl p-3.5 flex items-center gap-3.5 hover:bg-white/[0.04] transition-all border border-white/5 hover:border-blue-500/40 cursor-pointer"
                      >
                        <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-blue-500 to-indigo-600 flex items-center justify-center shadow-lg text-white shrink-0">
                          <Icons.Globe size={22} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <h3 className="text-sm font-black text-white/90 group-hover:text-blue-400 transition-colors truncate">
                            World Tour
                          </h3>
                          <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider truncate">
                            Live Shows, Venues &amp; Boxscore
                          </p>
                        </div>
                      </button>

                      <button
                        onClick={() => {
                          setAwardReturnTab('distribution');
                          setActiveTab('concert_films');
                        }}
                        className="w-full text-left group glass-card rounded-2xl p-3.5 flex items-center gap-3.5 hover:bg-white/[0.04] transition-all border border-white/5 hover:border-amber-500/40 cursor-pointer"
                      >
                        <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-amber-500 to-orange-600 flex items-center justify-center shadow-lg text-white shrink-0">
                          <Film size={22} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="text-sm font-black text-white/90 group-hover:text-amber-400 transition-colors truncate">
                              Concert Films
                            </h3>
                            {(effectiveArtist.concertFilms || []).some(
                              f =>
                                f.releaseRoute === 'Theatrical' &&
                                (f.phase === 'Theatrical Complete' || f.phase === 'PVOD Window') &&
                                !f.streamingDeal
                            ) && (
                              <span className="px-2 py-0.5 rounded bg-amber-500 text-black text-[9px] font-black uppercase tracking-wider shrink-0">
                                Offer Ready
                              </span>
                            )}
                          </div>
                          <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider truncate">
                            Box Office, Netflix, Disney+ &amp; Specials
                          </p>
                        </div>
                      </button>
                    </div>
                  </div>
                )}

                {/* ===================== VIEW 7: OTHER ===================== */}
                {appsCategory === 'other' && (
                  <div className="space-y-3 animate-in fade-in duration-300">
                    <div className="p-4 rounded-2xl bg-gradient-to-r from-indigo-950/40 via-zinc-900 to-violet-950/40 border border-indigo-500/30">
                      <div className="flex items-center gap-1.5 text-indigo-400 text-[10px] font-black uppercase tracking-wider mb-0.5">
                        <Icons.Grid size={12} /> Career, Business & Catalog
                      </div>
                      <h2 className="text-base font-black text-white tracking-tight">Other Apps</h2>
                    </div>

                    <div className="grid grid-cols-1 gap-2.5">
                      <button onClick={() => setOpenApp('stats')} className="w-full text-left group glass-card rounded-2xl p-3.5 flex items-center gap-3.5 hover:bg-white/[0.04] transition-all border border-indigo-500/25 hover:border-indigo-400/60 cursor-pointer">
                        <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-indigo-600 to-purple-600 flex items-center justify-center shadow-lg text-white shrink-0"><Trophy size={22} /></div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <h3 className="text-sm font-black text-white/90 group-hover:text-indigo-300 truncate">Stats</h3>
                            {artist.challengeServer?.code && (
                              <span className="px-1.5 py-0.5 rounded bg-indigo-500/25 border border-indigo-400/40 text-[9px] font-black font-mono text-indigo-200 shrink-0">
                                #{artist.challengeServer.code}
                              </span>
                            )}
                          </div>
                          <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider truncate">
                            {artist.challengeServer?.code ? 'Live Server Leaderboards' : 'Career Stats & Leaderboards'}
                          </p>
                        </div>
                      </button>

                      <button onClick={() => { setAwardReturnTab('distribution'); setActiveTab('festivals'); }} className="w-full text-left group glass-card rounded-2xl p-3.5 flex items-center gap-3.5 hover:bg-white/[0.04] transition-all border border-white/5 hover:border-amber-500/40 cursor-pointer">
                        <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-amber-500 to-orange-600 flex items-center justify-center shadow-lg text-white shrink-0"><Icons.Calendar size={22} /></div>
                        <div className="min-w-0 flex-1">
                          <h3 className="text-sm font-black text-white/90 group-hover:text-amber-400 truncate">Festivals</h3>
                          <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider truncate">Headlines & Live Billing</p>
                        </div>
                      </button>

                      <button onClick={() => { setAwardReturnTab('distribution'); setActiveTab('promotion'); }} className="w-full text-left group glass-card rounded-2xl p-3.5 flex items-center gap-3.5 hover:bg-white/[0.04] transition-all border border-white/5 hover:border-indigo-500/40 cursor-pointer">
                        <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg text-white shrink-0"><Icons.TrendUp size={22} /></div>
                        <div className="min-w-0 flex-1">
                          <h3 className="text-sm font-black text-white/90 group-hover:text-indigo-400 truncate">Promotion</h3>
                          <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider truncate">Campaigns, Media & TV</p>
                        </div>
                      </button>

                      <button onClick={() => { setAwardReturnTab('distribution'); setActiveTab('merch'); }} className="w-full text-left group glass-card rounded-2xl p-3.5 flex items-center gap-3.5 hover:bg-white/[0.04] transition-all border border-white/5 hover:border-emerald-500/40 cursor-pointer">
                        <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-emerald-500 to-teal-600 flex items-center justify-center shadow-lg text-white shrink-0"><Icons.Dollar size={22} /></div>
                        <div className="min-w-0 flex-1">
                          <h3 className="text-sm font-black text-white/90 group-hover:text-emerald-400 truncate">Merch Store</h3>
                          <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider truncate">Vinyl, CDs & Apparel Drops</p>
                        </div>
                      </button>

                      <button onClick={() => { setAwardReturnTab('distribution'); setActiveTab('riaa'); }} className="w-full text-left group glass-card rounded-2xl p-3.5 flex items-center gap-3.5 hover:bg-white/[0.04] transition-all border border-white/5 hover:border-yellow-500/40 cursor-pointer">
                        <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-yellow-500 to-amber-600 flex items-center justify-center shadow-lg text-black shrink-0"><Icons.Award size={22} /></div>
                        <div className="min-w-0 flex-1">
                          <h3 className="text-sm font-black text-white/90 group-hover:text-yellow-400 truncate">RIAA Certs</h3>
                          <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider truncate">Gold, Platinum & Diamond</p>
                        </div>
                      </button>

                      <button onClick={() => setOpenApp('pitchfork')} className="w-full text-left group glass-card rounded-2xl p-3.5 flex items-center gap-3.5 hover:bg-white/[0.04] transition-all border border-white/5 hover:border-white/25 cursor-pointer">
                        <div className="w-12 h-12 rounded-xl bg-black flex items-center justify-center shadow-lg text-white border border-white/10 shrink-0"><Icons.Pitchfork size={22} /></div>
                        <div className="min-w-0 flex-1">
                          <h3 className="text-sm font-black text-white/90 group-hover:text-white truncate">Pitchfork</h3>
                          <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider truncate">Album Reviews & Scores</p>
                        </div>
                      </button>

                      <button onClick={() => setOpenApp('aoty')} className="w-full text-left group glass-card rounded-2xl p-3.5 flex items-center gap-3.5 hover:bg-white/[0.04] transition-all border border-white/5 hover:border-emerald-500/40 cursor-pointer">
                        <div className="w-12 h-12 rounded-xl bg-[#181B1F] flex items-center justify-center shadow-lg border border-white/15 shrink-0">
                          <svg width="24" height="24" viewBox="0 0 28 28" fill="none" aria-hidden="true">
                            <rect x="2" y="2" width="11" height="11" rx="2" fill="#2D9F4B" />
                            <rect x="15" y="2" width="11" height="11" rx="2" fill="#CC1C24" />
                            <rect x="2" y="15" width="11" height="11" rx="2" fill="#EAB308" />
                            <rect x="15" y="15" width="11" height="11" rx="2" fill="#FFFFFF" />
                          </svg>
                        </div>
                        <div className="min-w-0 flex-1">
                          <h3 className="text-sm font-black text-white/90 group-hover:text-emerald-400 truncate">AOTY / Metacritic</h3>
                          <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider truncate">Critic & User Scores, Stan Wars & Top 50</p>
                        </div>
                      </button>

                      <button onClick={() => setOpenApp('discography')} className="w-full text-left group glass-card rounded-2xl p-3.5 flex items-center gap-3.5 hover:bg-white/[0.04] transition-all border border-white/5 hover:border-indigo-500/40 cursor-pointer">
                        <div className="w-12 h-12 rounded-xl bg-indigo-600 flex items-center justify-center shadow-lg text-white border border-white/10 shrink-0"><Icons.Music size={22} /></div>
                        <div className="min-w-0 flex-1">
                          <h3 className="text-sm font-black text-white/90 group-hover:text-indigo-400 truncate">Discography</h3>
                          <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider truncate">Lifetime Catalog & Songs</p>
                        </div>
                      </button>

                      <button onClick={() => setOpenApp('wikipedia')} className="w-full text-left group glass-card rounded-2xl p-3.5 flex items-center gap-3.5 hover:bg-white/[0.04] transition-all border border-white/5 hover:border-white/30 cursor-pointer">
                        <div className="w-12 h-12 rounded-xl bg-[#F8F9FA] flex items-center justify-center shadow-lg text-[#202122] font-serif font-bold text-xl border border-[#A2A9B1] shrink-0">W</div>
                        <div className="min-w-0 flex-1">
                          <h3 className="text-sm font-black text-white/90 group-hover:text-white truncate">Wikipedia</h3>
                          <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider truncate">Artist Bio &amp; Full Discography</p>
                        </div>
                      </button>

                      <button onClick={() => { setEvergreenInitialTab('hiatus'); setShowEvergreenModal(true); }} className="w-full text-left group glass-card rounded-2xl p-3.5 flex items-center gap-3.5 hover:bg-white/[0.04] transition-all border border-white/5 hover:border-emerald-500/40 cursor-pointer">
                        <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-500 flex items-center justify-center shadow-lg text-white border border-white/10 text-lg shrink-0">🌿</div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <h3 className="text-sm font-black text-white/90 group-hover:text-emerald-400 truncate">Studio Retreat & Hiatus</h3>
                            {artist.inHiatus && (
                              <span className="px-1.5 py-0.5 rounded-full text-[8px] font-black uppercase bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 shrink-0">Active</span>
                            )}
                          </div>
                          <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider truncate">Well-being & Evergreen Boost</p>
                        </div>
                      </button>

                      <button onClick={() => setOpenApp('country_popularity')} className="w-full text-left group glass-card rounded-2xl p-3.5 flex items-center gap-3.5 hover:bg-white/[0.04] transition-all border border-white/5 hover:border-teal-500/40 cursor-pointer">
                        <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-emerald-500 to-teal-600 flex items-center justify-center shadow-lg text-white border border-white/10 shrink-0"><Icons.Globe size={22} /></div>
                        <div className="min-w-0 flex-1">
                          <h3 className="text-sm font-black text-white/90 group-hover:text-teal-400 truncate">Country Popularity</h3>
                          <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider truncate">Global Market Share & Fans</p>
                        </div>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="w-full max-w-[430px] mx-auto h-[680px] overflow-hidden rounded-3xl border border-white/10 bg-black/50 flex flex-col">
                <LazySubApp label="Email" onBack={() => setAppsSubTab('all')}>
                  <EmailApp artist={effectiveArtist} onUpdateArtist={handleUpdateArtistEffective} onBack={() => setAppsSubTab('all')} />
                </LazySubApp>
              </div>
            )}
          </div>
        )}
      </main>

      {isCoreHomeTab && (
        <nav className="w-full max-w-[430px] mx-auto border-t border-white/10 bg-black/75 backdrop-blur-xl grid grid-cols-4 px-2 py-1.5 shrink-0 z-40">
          {[
            { id: 'dashboard', label: 'Dashboard', icon: Icons.Home },
            { id: 'studio', label: 'Studio', icon: Icons.Mic },
            { id: 'release', label: 'Release', icon: Icons.Tag },
            { id: 'distribution', label: 'Apps', icon: Icons.Headphones },
          ].map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setAwardReturnTab('dashboard');
                  setActiveTab(item.id as any);
                  if (item.id === 'release') {
                    setReleaseConfig(prev => ({
                      ...prev,
                      releaseDay: artist.currentDay,
                      releaseMonth: artist.currentMonth,
                      releaseYear: artist.currentYear
                    }));
                  }
                }}
                className={`flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl transition-all ${
                  isActive
                    ? 'bg-indigo-500/20 text-white border border-indigo-500/35'
                    : 'text-zinc-400 hover:text-white border border-transparent'
                }`}
              >
                <div className="scale-90">
                  <item.icon />
                </div>
                <span className="text-[9px] font-black uppercase tracking-wider leading-none">{item.label}</span>
              </button>
            );
          })}
        </nav>
      )}

      {/* Floating Toast Notification */}
      {saveFileToast && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 w-[calc(100%-24px)] max-w-[400px] z-50 px-4 py-3 rounded-2xl bg-indigo-600 border border-indigo-400 text-white font-black text-xs uppercase tracking-wider shadow-2xl flex items-center justify-between gap-2.5 animate-in slide-in-from-bottom duration-300">
          <div className="flex items-center gap-2.5 min-w-0">
            <Icons.Check size={16} className="shrink-0" />
            <span className="truncate">{saveFileToast}</span>
          </div>
          <button
            type="button"
            aria-label="Dismiss toast"
            onClick={() => setSaveFileToast(null)}
            className="p-1 text-white/80 hover:text-white hover:bg-white/15 rounded-full transition-colors shrink-0 cursor-pointer"
          >
            <Icons.Close size={14} />
          </button>
        </div>
      )}

      {/* Evergreen Catalog & Hiatus Modal */}
      {showEvergreenModal && (
        <EvergreenHiatusModal
          artist={effectiveArtist}
          onClose={() => setShowEvergreenModal(false)}
          onFastForwardHiatus={onFastForwardHiatus}
          onUpdateArtist={handleUpdateArtistEffective}
          initialTab={evergreenInitialTab}
        />
      )}
    </div>
  );
};

export default React.memo(HomeScreen);
