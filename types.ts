
export enum Gender {
  MALE = 'Male',
  FEMALE = 'Female'
}

export enum Genre {
  POP = 'Pop',
  RAP = 'Rap',
  RB = 'R&B',
  ROCK = 'Rock',
  ELECTRONIC = 'Electronic',
  COUNTRY = 'Country',
  ALTERNATIVE = 'Alternative',
  INDIE = 'Indie',
  KPOP = 'K-Pop',
  LATIN = 'Latin',
  AFROBEATS = 'Afrobeats'
}

export enum ReleaseType {
  SINGLE = 'Single',
  ALBUM_SINGLE = 'Album Single',
  EP = 'EP',
  ALBUM = 'Album',
  DELUXE = 'Deluxe',
  RE_UP = 'Re-Up / Expanded Deluxe',
  MIXTAPE = 'Mixtape',
  LIVE_ALBUM = 'Live Album',
  COMPILATION = 'Compilation',
  COLLAB_ALBUM = 'Collab Album'
}

export interface CountryPopularity {
  country: string;
  code: string;
  flag: string;
  popularity: number;
  fans: number;
}

export type VideoType = 'Official Music Video' | 'Official Lyric Video' | 'Official Audio' | 'Official Visualizer' | 'Live Performance' | 'Interview' | 'MV Teaser' | 'Behind The Scenes' | 'Choreography Version' | 'Performance Video' | 'Official Trailer';
export type DirectorType = 'A-List' | 'Indie' | 'Standard';
export type VideoBudgetTier = 'DIY' | 'Lyric' | 'Standard' | 'Cinematic' | 'Lyric Video' | 'Standard MV' | 'Big-Budget MV' | 'Cinematic Blockbuster MV';
export type StudioTier = 'Home' | 'Indie' | 'TopTier' | 'Bedroom' | 'Local' | 'Commercial' | 'Legendary' | 'Home Studio ($250)' | 'Indie Studio ($1,200)' | 'Top Tier Studio ($5,000)';
export type LyricDepth = 'Light' | 'Standard' | 'Poetic' | 'Deep / Conceptual' | 'Standard Pop / Story' | 'Simple / Repetitive';
export type ProductionTier = 'Lo-Fi' | 'Commercial' | 'Master' | 'Masterclass / Legendary Producer' | 'Industry Pro / Polished' | 'DIY / Rough Demo';

export interface SnapchatStory {
  id: string;
  image: string;
  dayPosted: number;
  views: number;
  memberId?: string;
  authorName?: string;
}

export interface SnapchatCreatorRevenue {
  day: number;
  amount: number;
}

export enum TourType {
  BARS_CLUBS = 'Bars & Clubs',
  MINI_TOUR = 'Mini-Tour',
  THEATER_TOUR = 'Theater Tour',
  ARENA_TOUR = 'Arena Tour',
  STADIUM_TOUR = 'Stadium Tour'
}

export interface TourVenueTier {
  name: string;
  capacity: number;
}

export interface TourVenue {
  id: string;
  name: string;
  city: string;
  capacity: number;
  cost: number;
  tiers?: TourVenueTier[];
}

export interface VenueSettings {
  nights: number;
  prices: Record<string, number>; // tierName -> price
  startDate: { day: number; month: number; year: number };
}

export interface TourShow {
  id: string;
  venueId: string;
  venueName: string;
  city: string;
  date: { day: number; month: number; year: number };
  status: 'Upcoming' | 'Completed' | 'Cancelled';
  revenue: number;
  attendance: number;
  capacity: number;
  isPreSaleActive: boolean;
  preSaleSoldOut: boolean;
  preSaleRevenue: number;
  reportPosted?: boolean;
  ticketsSold?: number;
  performanceRating?: number; // 0-100
  loyaltyGain?: number;
  satisfactionGain?: number;
  completedPressRuns?: string[];
  merchGross?: number;
  venueMerchCut?: number;
  promoterCut?: number;
  productionCosts?: number;
  taxDeductions?: number;
  ticketGross?: number;
  vocalHealthOnShow?: number;
  energyOnShow?: number;
  travelDistance?: number;
  travelFatigueRating?: 'None' | 'Mild' | 'High' | 'Severe';
  restDays?: number;
}

export interface Tour {
  id: string;
  name: string;
  type: TourType;
  venues: TourVenue[];
  venueSettings?: Record<string, VenueSettings>; // venueId -> settings
  shows: TourShow[];
  nightsPerShow: number; 
  numShows: number;
  status: 'Planning' | 'Active' | 'Completed';
  totalCost: number;
  projectedRevenue: number;
  actualRevenue?: number;
  attendancePct?: number;
  startDate?: { day: number; month: number; year: number };
  endDate?: { day: number; month: number; year: number };
  poster?: string | null;
  preSaleDuration?: number;
  setlist?: string[]; // Array of song IDs
  setlistStrategy?: 'The Hits' | 'Deep Cuts' | 'Viral Moments';
  tourBus?: string;
  backingBand?: string;
  stageProduction?: string;
  viralSongId?: string | null;
  hiredCrew?: string[];
  riderTier?: string;
  stageLayout?: 'End Stage' | 'Center Stage' | 'In The Round' | 'Thrust Stage';
  memberId?: string;
  artistName?: string;
}

export type ConcertFilmProductionTier = 'multi_cam' | 'cinema_atmos' | 'imax_event';
export type ConcertFilmMarketingTier = 'grassroots' | 'national_cinema' | 'global_blitz';
export type ConcertFilmStyle = 'live_concert' | 'doc_hybrid' | 'acoustic_session';
export type ConcertFilmDirectorTier = 'in_house' | 'auteur' | 'oscar_doc';
export type ConcertFilmScreenFormat = 'standard' | 'imax_dolby_4dx';
export type ConcertFilmPremiereType = 'none' | 'red_carpet_premiere' | 'fan_event';
export type ConcertFilmPremiereCity = 'Los Angeles' | 'London' | 'Seoul';
export type ConcertFilmDealStructure = 'flat_upfront' | 'mg_plus_bonus';
export type ConcertFilmCinemaScore = 'A+' | 'A' | 'A-' | 'B+' | 'B';
export type ConcertFilmAwardBody = 'Grammy' | 'Emmy';
export type ConcertFilmDistributor =
  | 'AMC / Direct Exhibitor'
  | 'Trafalgar Event Cinema'
  | 'Universal Pictures Content'
  | 'Direct-to-Streamer';
export type ConcertFilmStreamer = 'Netflix' | 'Disney+' | 'Apple TV+' | 'Prime Video';
export type ConcertFilmReleaseRoute = 'Theatrical' | 'Streaming';
export type ConcertFilmPhase =
  | 'In Theaters'
  | 'Theatrical Complete'
  | 'PVOD Window'
  | 'Streaming Exclusive'
  | 'Theatrical + Streaming';

export interface ConcertFilmDailyBoxOffice {
  dayNumber: number;
  dateStr: string;
  domestic: number;
  international: number;
  total: number;
  artistNet: number;
  catalogSalesGain: number;
  catalogStreamsGain: number;
  screensActive?: number;
}

export interface ConcertFilmStreamingOffer {
  platform: ConcertFilmStreamer;
  dealType: 'Direct Exclusive' | 'Post-Theatrical SVOD Window';
  dealStructure?: ConcertFilmDealStructure;
  upfrontLicenseFee: number;
  performanceBonusCap: number;
  contractMonths: number;
  projectedViews: number;
  catalogBoostMultiplier: number;
  territoryScope: string;
  dealNote: string;
  negotiated?: boolean;
  biddingWarUsed?: boolean;
  walkedAway?: boolean;
}

export interface ConcertFilmStreamingRankWeek {
  week: number;
  globalRank: number;
  usRank: number;
  hoursWatched: number;
  newSubscribersEst: number;
}

export interface ConcertFilmStreamingDeal {
  platform: ConcertFilmStreamer;
  dealType: 'Direct Exclusive' | 'Post-Theatrical SVOD Window';
  dealStructure?: ConcertFilmDealStructure;
  upfrontLicenseFee: number;
  performanceBonusEarned: number;
  totalPayout: number;
  contractMonths: number;
  projectedViews: number;
  signedDate: { day: number; month: number; year: number };
  signedTotalDay: number;
  negotiated: boolean;
  weeklyRankings?: ConcertFilmStreamingRankWeek[];
  totalHoursWatched?: number;
  peakGlobalRank?: number;
  bonusEscalatorsHit?: number;
}

export interface ConcertFilmPvodWindow {
  active: boolean;
  daysTotal: number;
  daysElapsed: number;
  buyPrice: number;
  rentPrice: number;
  revenue: number;
  artistNet: number;
  purchases: number;
  rentals: number;
  wrapped: boolean;
  startedDay?: number;
}

export interface ConcertFilmAwardEntry {
  body: ConcertFilmAwardBody;
  category: string;
  submittedDay: number;
  submittedYear: number;
  status: 'Submitted' | 'Nominated' | 'Won' | 'Snubbed';
  nominationRevealDay?: number;
  ceremonyDay?: number;
}

export interface ConcertFilm {
  id: string;
  tourId: string;
  tourName: string;
  tourType: TourType;
  tourGross: number;
  tourAttendance: number;
  title: string;
  subtitle?: string;
  directorCredit?: string;
  directorTier?: ConcertFilmDirectorTier;
  directorFee?: number;
  filmStyle?: ConcertFilmStyle;
  screenFormat?: ConcertFilmScreenFormat;
  avgTicketPrice?: number;
  premiereType?: ConcertFilmPremiereType;
  premiereCity?: ConcertFilmPremiereCity;
  premierePhoto?: string | null;
  premiereTweetPosted?: boolean;
  trailerDropped?: boolean;
  trailerAdSpend?: number;
  trailerPresaleMult?: number;
  liveAlbumReleased?: boolean;
  liveAlbumTitle?: string;
  cinemaMerchLaunched?: boolean;
  cinemaMerchRevenue?: number;
  cinemaMerchUnitsSold?: number;
  runtimeMinutes: number;
  poster: string | null;
  productionTier: ConcertFilmProductionTier;
  marketingTier: ConcertFilmMarketingTier;
  productionBudget: number;
  masteringBudget: number;
  marketingBudget: number;
  totalBudgetPaid: number;
  distributorName: ConcertFilmDistributor;
  releaseRoute: ConcertFilmReleaseRoute;
  phase: ConcertFilmPhase;
  releaseDate: { day: number; month: number; year: number };
  releaseTotalDay: number;
  theatricalRunDays: number;
  daysInTheatersElapsed: number;
  exhibitorCutPct: number;
  distributorFeePct: number;
  openingWeekendDomestic: number;
  openingWeekendInternational: number;
  openingWeekendWorldwide: number;
  openingWeekendPosted?: boolean;
  domesticBoxOffice: number;
  internationalBoxOffice: number;
  worldwideBoxOffice: number;
  exhibitorCutTotal: number;
  distributorFeeTotal: number;
  artistTheatricalNet: number;
  streamingDeal?: ConcertFilmStreamingDeal;
  streamingBoostDaysLeft: number;
  catalogAlbumSalesBoosted: number;
  catalogStreamsBoosted: number;
  linkedAlbumTitles: string[];
  setlistSongIds: string[];
  milestonesTweeted: number[];
  theatricalWrapTweetPosted?: boolean;
  dailyBoxOfficeHistory: ConcertFilmDailyBoxOffice[];
  peakScreens: number;
  currentScreens?: number;
  encoreWeekendBooked?: boolean;
  encoreWeekendDay?: number;
  estimatedTicketsSold: number;
  rtCriticScore?: number;
  rtAudienceScore?: number;
  cinemaScore?: ConcertFilmCinemaScore;
  reviewsRevealed?: boolean;
  boxOfficeBadges?: string[];
  hitNo1DomesticWeekend?: boolean;
  pvodWindow?: ConcertFilmPvodWindow;
  awards?: ConcertFilmAwardEntry[];
  awardBoostDaysLeft?: number;
}

export interface MerchItem {
  id: string;
  name: string;
  type: 'Tee' | 'Hoodie' | 'Vinyl' | 'CD' | 'Poster' | 'Hat' | 'Accessory' | 'Cassingle' | 'Digital Card' | 'Outerwear' | 'Apparel';
  projectId: string | null; // Linked Song ID or Album Project Title
  price: number;
  costPerUnit: number;
  color: string;
  status: 'Active' | 'Archived';
  stock: number;
  totalStockPurchased: number;
  unitsSold: number;
  totalRevenue: number;
  productImage: string | null;
  releaseDate: { day: number; month: number; year: number };
  tweetPosted?: boolean;
  targetRegion?: 'Global' | 'USA' | 'UK';
  formatVariant?: string;
  editionNumbering?: number | boolean;
  totalNumberedCap?: number;
  flashSaleHoursLeft?: number;
  flashSaleTotalHours?: number;
  usaUnitsSold?: number;
  ukUnitsSold?: number;
  description?: string;
  category?: 'Music' | 'Apparel' | 'Accessories' | 'Limited Drops' | 'Bundles';
  fabricDetails?: string;
  vinylVariantColor?: string;
  isBundle?: boolean;
  bundleIncludesAlbum?: boolean;
  isVipLocked?: boolean;
  vipPassCode?: string;
  isTourExclusive?: boolean;
  backProductImage?: string | null;
  memberId?: string;
  memberCover?: boolean;
}

export interface SnapshotData {
  type: 'song' | 'album';
  title: string;
  artistName: string;
  dateStr: string;
  coverArt: string;
  
  // For song
  dailyStreams?: number;
  totalStreams?: number;
  percentChange?: number;
  
  // For album
  albumSongs?: {
    title: string;
    totalStreams: number;
    dailyStreams: number;
    percentChange: number;
  }[];
  albumTotalStreams?: number;
  albumDailyStreams?: number;
  albumPercentChange?: number;
  
  // Pre-save specific
  isPreSave?: boolean;
  totalPreSaves?: number;
  dailyPreSaves?: number;
  preSaveChange?: number;
  preSaveRank?: string;
}

export interface ChartCollageItem {
  title: string;
  streamsLabel: string;
  coverArt?: string | null;
}

export interface ChartCollageData {
  headerText: string;
  items: ChartCollageItem[];
}

export interface FemaleRapLeadDebutItem {
  artistName: string;
  songTitle: string;
  streams: number;
  streamsLabel: string;
  isPlayer: boolean;
  sourceTileIndex?: number;
  coverArt?: string | null;
}

export interface FemaleRapLeadDebutCardData {
  items: FemaleRapLeadDebutItem[];
}

export interface Tweet {
  id: string;
  authorHandle: string;
  authorName: string;
  authorAvatar: string | null;
  content: string;
  timestamp: string;
  likes: number;
  retweets: number;
  replies: number;
  views: number;
  isVerified: boolean;
  media?: string | string[] | null;
  headerMedia?: string | null;
  aspectRatio?: string;
  quotedTweet?: Tweet | null;
  snapshotData?: SnapshotData;
  isPlayerTweet?: boolean;
  postedDay?: number;
  peakBadge?: number | string | null;
  memberId?: string;
  festivalPoster?: FestivalPosterData;
  festivalArtistPic?: string | null;
  singleImageOnly?: boolean;
  chartCollage?: ChartCollageData;
  femaleRapDebutData?: FemaleRapLeadDebutCardData;
}

export function deduplicateTweets(tweets: Tweet[] | undefined | null): Tweet[] {
  if (!tweets || !Array.isArray(tweets)) return [];
  const seenIds = new Set<string>();
  const seenSignatures = new Set<string>();
  const uniqueList: Tweet[] = [];

  for (const tweet of tweets) {
    if (!tweet || typeof tweet !== 'object') continue;
    
    // 1. Strict ID uniqueness
    const tweetIdStr = tweet.id != null ? String(tweet.id) : '';
    if (tweetIdStr) {
      if (seenIds.has(tweetIdStr)) {
        continue;
      }
      seenIds.add(tweetIdStr);
    }

    // 2. Strict Author + Content signature uniqueness
    const rawAuthor = tweet.authorHandle ?? tweet.authorName ?? '';
    const author = String(rawAuthor).trim().toLowerCase();
    const rawContent = typeof tweet.content === 'string' ? tweet.content : String(tweet.content ?? '');
    const cleanContent = rawContent.trim().toLowerCase().replace(/[\r\n\t]+/g, ' ').replace(/\s+/g, ' ');
    
    if (cleanContent) {
      const isPlayer = !!(tweet.isPlayerTweet || tweetIdStr.startsWith('player-'));
      const daySuffix = isPlayer && tweet.postedDay !== undefined ? `::day${tweet.postedDay}` : '';
      const signature = `${author}::${cleanContent}${daySuffix}`;

      if (seenSignatures.has(signature)) {
        continue;
      }
      seenSignatures.add(signature);
    }

    uniqueList.push(tweet);
  }

  return uniqueList;
}

export interface PlaylistPlacement {
  playlistName: string;
  playlistCover: string;
  songId: string;
  position: number;
  addedDay: number;
}

export interface YouTubeVideo {
  id: string;
  songId: string;
  title: string;
  type: VideoType;
  views: number;
  likes: number;
  dislikes: number;
  commentsCount: number;
  thumbnail: string | null;
  uploadDate: { day: number; month: number; year: number };
  isVevo?: boolean;
  directorType?: DirectorType;
  directorName?: string;
  budgetTier?: VideoBudgetTier;
  budgetCost?: number;
  memberId?: string;
  debutViews?: number;
  streamsAtUpload?: number;
  dailyStreamsAtUpload?: number;
  uploadSongDaysOld?: number;
  wasSongAlreadyOut?: boolean;
  mvViewsAtUpload?: number;
}

export interface YouTubeReactionCommission {
  id: string;
  channelId: string;
  channelName: string;
  channelAvatar: string;
  channelSubs: string;
  videoTitle: string;
  songId?: string;
  videoId?: string;
  albumTitle?: string;
  targetType?: 'music_video' | 'album';
  thumbnail: string | null;
  cost: number;
  viewsGenerated: number;
  subscribersGained: number;
  verdict: string;
  quote: string;
  date: { day: number; month: number; year: number };
}

export type ShortCategory = 'Dance Challenge' | 'Chorus Lip-Sync' | 'Studio Teaser' | 'Tour Bloopers' | 'Acoustic Jam' | 'Meme / Trend';

export interface YouTubeShortComment {
  id: string;
  author: string;
  avatar?: string;
  text: string;
  likes: number;
  timeAgo: string;
  isArtistLiked?: boolean;
}

export interface YouTubeShort {
  id: string;
  title: string;
  category: ShortCategory;
  views: number;
  likes: number;
  commentsCount: number;
  thumbnail: string | null;
  backdropGradient?: string;
  uploadDate: { day: number; month: number; year: number };
  songId?: string;
  soundTitle: string;
  soundArtist: string;
  soundShortsCount: number;
  isViralSpike?: boolean;
  spotifyListenersFunnels?: number;
  subscriberGain?: number;
  isPlayerSound?: boolean;
  comments?: YouTubeShortComment[];
  memberId?: string;
}

export interface TikTokComment {
  id: string;
  author: string;
  handle: string;
  avatar?: string;
  text: string;
  likes: number;
  timeAgo: string;
  isLiked?: boolean;
  isCreatorLiked?: boolean;
}

export interface TikTokVideo {
  id: string;
  songId: string;
  caption: string;
  thumbnail: string | null;
  videoUrl?: string | null;
  views: number;
  likes: number;
  commentsCount?: number;
  comments?: TikTokComment[];
  isLiked?: boolean;
  isPinned?: boolean;
  location?: string;
  soundTitle?: string;
  soundArtist?: string;
  uploadDate: { day: number; month: number; year: number };
  memberId?: string;
}

export interface TikTokSound {
  songId: string;
  creations: number;
  views: number;
}

export interface RadioStation {
  id: string;
  name: string;
  tier: 'Independent' | 'Regional' | 'National' | 'Global';
  audienceReach: number;
  genreFocus: Genre[];
  minStreamsRequired: number;
  country?: string;
  format?: 'CHR/Pop' | 'Urban' | 'Country' | 'Alternative' | 'Rhythmic' | 'AC';
  description?: string;
}

export type RadioRotation = 'Power' | 'Heavy' | 'Medium' | 'Light' | 'Recurrent';

export interface DaypartBreakdown {
  morningDrive: number;   // 6 AM - 10 AM (Peak audience, 3.0x weight)
  midday: number;         // 10 AM - 3 PM (Workplace listening, 1.6x weight)
  afternoonDrive: number; // 3 PM - 7 PM (Commute rush, 2.8x weight)
  overnight: number;      // 7 PM - 6 AM (Night/Overnight, 0.5x weight)
}

export interface CorporateRadioDeal {
  id: string;
  dealType: 'On The Verge' | 'Pick of the Week' | 'Impact Week Blast';
  title: string;
  provider: 'iHeartMedia' | 'Audacy' | 'BDS / Mediabase';
  cost: number;
  songId: string;
  songTitle: string;
  daysLeft: number;
  totalDays: number;
  stationsCount: number;
  spinsBoostMultiplier: number;
  badge: string;
  description: string;
}

export interface MostAddedReportItem {
  songTitle: string;
  artistName: string;
  coverArt?: string | null;
  addsCount: number;
  format: string;
  isPlayer: boolean;
  totalSpinsWeekly?: number;
}

export interface WeeklyMostAddedReport {
  weekDay: number;
  weekDateStr: string;
  topAddedSongs: MostAddedReportItem[];
}

export interface ActiveAirplay {
  stationId: string;
  songId: string;
  totalSpins: number;
  rotation: RadioRotation;
  consecutiveDays: number;
  performanceScore: number;
  positiveScore?: number;
  negativeScore?: number;
  burnoutScore?: number;
  impactCampaignActive?: boolean;
  impactCampaignDaysLeft?: number;
  isExclusivePremiere?: boolean;
  exclusivePremiereDaysLeft?: number;
  dayparts?: DaypartBreakdown;
  hasBullet?: boolean;
  spinChangeWeekly?: number;
  audienceChangeWeekly?: number;
}

export interface Song {
  id: string;
  title: string;
  artistName?: string;
  isPlayerFeature?: boolean;
  primaryArtist?: string;
  featureReleaseFormat?: 'Single' | 'Album';
  featureAlbumTitle?: string;
  memberId?: string;
  duration: string;
  genre: Genre;
  coverArt: string | null;
  originalCoverArt?: string | null;
  status: 'Recorded' | 'Scheduled' | 'Released';
  releaseDate: { day: number; month: number; year: number } | null;
  streams: number;
  appleMusicStreams?: number;
  amazonMusicStreams?: number;
  youtubeMusicStreams?: number;
  soundCloudStreams?: number;
  itunesSales?: number;
  sales: number;
  usaSales?: number;
  ukSales?: number;
  radioSpins: number;
  releaseType?: ReleaseType;
  projectTitle?: string;
  dailyStreamGains: number[]; 
  dailyFilteredStreamGains?: number[];
  filteredStreams?: number;
  dailyAppleMusicStreamGains?: number[];
  dailyAmazonMusicStreamGains?: number[];
  dailyYoutubeMusicStreamGains?: number[];
  dailySoundCloudStreamGains?: number[];
  dailyItunesSalesGains?: number[];
  dailyBulkFilteredSales?: number[];
  bulkFilteredSalesCount?: number;
  dailySalesGains: number[]; 
  dailyUsaSalesGains?: number[];
  dailyUkSalesGains?: number[];
  dailyCanadaSalesGains?: number[];
  canadaSales?: number;
  dailyRadioSpins?: number[];
  monthlyListeners: number;
  preSaves?: number;
  dailyPreSaveGains?: number[];
  firstDayStreams?: number;
  albumFirstDayStreams?: number;
  firstDayAppleMusicStreams?: number;
  firstDayAmazonMusicStreams?: number;
  firstDayYoutubeMusicStreams?: number;
  firstDaySoundCloudStreams?: number;
  firstDaySales?: number;
  firstDayItunesSales?: number;
  firstDayUsaSales?: number;
  firstDayUkSales?: number;
  firstWeekStreams?: number;
  firstWeekAppleMusicStreams?: number;
  firstWeekAmazonMusicStreams?: number;
  firstWeekYoutubeMusicStreams?: number;
  firstWeekSoundCloudStreams?: number;
  firstWeekSales?: number;
  firstWeekItunesSales?: number;
  firstWeekUsaSales?: number;
  firstWeekUkSales?: number;
  wasSingle?: boolean;
  isLeadSingle?: boolean;
  postReleaseSingleDate?: { day: number; month: number; year: number } | null;
  isExplicit?: boolean;
  previewUrl?: string | null;
  audioUrl?: string | null;
  audioFileName?: string | null;
  isThemeSong?: boolean;
  associatedMovieTitle?: string;
  trackNumber?: number;
  marketability?: number;
  spotifyGlobalStreak?: number;
  spotifyGlobalDaysCharting?: number;
  quality?: number;
  originalReleaseDate?: { day: number; month: number; year: number } | null;
  grammySubmittedYear?: number;
  elvisHitDaysRemaining?: number;
  featuredArtists?: string[];
  studioTier?: StudioTier;
  lyricDepth?: LyricDepth;
  productionTier?: ProductionTier;
  recordingCost?: number;
  isCollabAlbum?: boolean;
  collabAlbumArtists?: string[];
  collabRoyaltySplit?: number;
  collabMasterSplit?: number;
  localizationCampaigns?: {
    region: string;
    type: 'translation' | 'pr_agency' | 'social_campaign';
    cost: number;
  }[];
  remixVersions?: SongRemixVersion[];
  peakGlobalSpotifyRank?: number;
  peakUsSpotifyRank?: number;
  peakUkSpotifyRank?: number;
  spotifyTop5Streak?: number;
  ukWeeklyNo1Weeks?: number;
  spotifyUkTop5Streak?: number;
  trajectoryArchetype?: HitTrajectoryArchetype;
  trajectoryStartDay?: number;
  viralSpikeDaysRemaining?: number;
  viralPostSpikeCatalogMultiplier?: number;
  syncPlacement?: SyncPlacement;
  isSleeperHit?: boolean;
  sleeperHitDaysRemaining?: number;
  sleeperHitOriginYear?: number;
  appleMusicMotionCover?: string | null;
  appleDigitalMaster?: boolean;
  peakGlobalAppleMusicRank?: number;
  peakUsAppleMusicRank?: number;
  appleMusicDebutRank?: number;
  appleMusicDebutDay?: number;
  appleMusicCityPeaks?: Record<string, number>;
  spatialAudioDolbyAtmos?: boolean;
  losslessTier?: 'Lossless' | 'Hi-Res Lossless';
  editorsNotes?: string;
  isMasterOwned?: boolean;
  masterOwnership?: number; // 0 to 1.0 (1.0 = 100%)
  boughtBackAt?: { day: number; month: number; year: number; price: number };
  soldToPrivateEquity?: boolean;
  privateEquitySalePrice?: number;
  privateEquityBuyer?: string;
  investorSharePercentage?: number; // 0 to 50% (percentage owned by outside investors)
  investorPayoutsTotal?: number;
  chrisBrownPenaltyApplied?: boolean;
  exclusivePlatform?: 'All' | 'Spotify' | 'Apple Music' | 'iTunes' | 'YouTube Music' | 'Amazon Music' | 'SoundCloud';
  isBonusTrack?: boolean;
  bonusTrackPlatform?: 'iTunes' | 'Apple Music' | 'Spotify' | 'Target' | 'Japanese Edition' | 'Deluxe';
  isEvergreen?: boolean;
  evergreenTier?: 'Diamond' | 'Multi-Platinum' | 'Platinum' | 'Gold';
  evergreenUnlockedDay?: number;
  evergreenDailyStreamFloor?: number;
  evergreenDailyPassiveRoyalties?: number;
  itunesPrice?: number;
  itunesOriginalPrice?: number;
  isItunesDiscounted?: boolean;
}

export type HitTrajectoryArchetype = 'Frontloaded' | 'SlowBurner' | 'ViralTikTokSpike' | 'Standard';

export type RemixVersionType = 'Acoustic' | 'Sped Up' | 'Slowed + Reverb' | 'Clean' | 'Club / Dance Remix' | 'Feature Remix' | 'Orchestral' | 'Live / Tour Cut';

export interface SongRemixVersion {
  id: string;
  versionType: RemixVersionType;
  title: string;
  featuredArtist?: string;
  releaseDate: { day: number; month: number; year: number };
  coverArt?: string | null;
  streams: number;
  sales: number;
  dailyStreamGains?: number[];
  dailySalesGains?: number[];
  viralMultiplier?: number;
  chrisBrownPenaltyApplied?: boolean;
}

export interface BillboardChartBreakdown {
  totalPoints: number;
  streamsPoints: number;
  radioPoints: number;
  salesPoints: number;
  
  // Metric counts
  weeklyStreams: number;
  paidAudioStreams: number;       // Paid / Subscription (Apple Music, Spotify Premium)
  adSupportedAudioStreams: number;// Free / Ad-Supported (Spotify Free, Amazon Free)
  programmedVideoStreams: number; // Video / Programmed (YouTube, SoundCloud)
  
  weeklyRadioImpressions: number; // Audience impressions e.g. 42.1M
  weeklyRadioSpins: number;
  
  weeklySales: number;           // Pure / digital sales
  itunesSales?: number;
  rawWeeklySales?: number;       // Pre-audit raw digital + physical purchases
  filteredBulkSales?: number;    // Copies filtered out under Luminate 1-copy-per-customer weekly cap
  luminateAuditApplied?: boolean;// Whether bulk filter disqualified duplicate purchases
  
  // Percent shares
  streamingPct: number;
  radioPct: number;
  salesPct: number;
  
  // Multi-versions roll-up info
  combinedVersionsCount?: number;
  combinedVersionsBonusStreams?: number;
  combinedVersionsBonusSales?: number;
  versionsList?: string[];
}

export interface Billboard200ChartBreakdown {
  totalUnits: number;
  pureAlbumSales: number;
  rawPureSales?: number;
  filteredBulkSales?: number;
  luminateAuditApplied?: boolean;
  teaUnits: number; // Track Equivalent Albums (10 track downloads = 1 album)
  seaUnits: number; // Streaming Equivalent Albums (1,250 paid / 3,750 ad streams = 1 album)
  weeklyStreams: number;
  paidAudioStreams?: number;
  adSupportedAudioStreams?: number;
  salesPct: number;
  seaPct: number;
  teaPct: number;
  trackCount?: number;
}

export interface CareerStats {
  streams: number;
  appleMusicStreams?: number;
  amazonMusicStreams?: number;
  youtubeMusicStreams?: number;
  soundCloudStreams?: number;
  itunesSales?: number;
  sales: number;
  money: number;
  followers: number;
  baseFollowers?: number;
  monthlyListeners: number;
  appleMusicMonthlyListeners?: number;
  amazonMusicMonthlyListeners?: number;
  soundCloudMonthlyListeners?: number;
  youtubeMusicMonthlyListeners?: number;
  youtubeSubscribers: number;
  tiktokFollowers: number;
  tiktokLikes: number;
  twitterFollowers: number;
  twitterFollowing: number;
  instagramFollowers: number;
  instagramFollowing: number;
  snapchatFollowers: number;
  snapchatDailyRevenue: number;
  soundCloudFollowers?: number;
  loyalty?: number;
  satisfaction?: number;
  prestige?: number;
}

export interface BillboardEntry {
  rank: number;
  lastWeek: number | null;
  peak: number;
  weeksOnChart: number;
  songId: string;
  title: string;
  artistName: string;
  coverArt: string | null;
  isPlayer: boolean;
  points: number;
  debutPosition: number;
  peakDate: string;
  breakdown?: BillboardChartBreakdown;
}

export interface Billboard200Entry {
  rank: number;
  lastWeek: number | null;
  peak: number;
  weeksOnChart: number;
  albumId: string;
  title: string;
  artistName: string;
  coverArt: string | null;
  isPlayer: boolean;
  activity: number;
  sales: number;
  label: string;
  breakdown?: Billboard200ChartBreakdown;
}

export interface BillboardHistory {
  weekDate: string;
  entries: BillboardEntry[];
}

export interface Billboard200History {
  weekDate: string;
  entries: Billboard200Entry[];
}

export interface ActiveBoost {
  id: string;
  multiplier: number;
  daysLeft: number;
  songId?: string; // Optional: if boost applies to specific song
  albumTitle?: string; // Optional: if boost applies to full album/project
  type?: 'Stream' | 'Merch'; // Default is Stream
  source?: string;
  targetCountry?: string; // Specific country this promotion/boost applies to (e.g. 'United States', 'United Kingdom', 'Germany', etc.)
  country?: string;
  isVevo?: boolean;
  residual?: boolean;
}

export interface GrammyNomination {
  id: string;
  year: number;
  category: string;
  workTitle: string;
  isWinner: boolean;
  coverArt: string | null;
  artistName?: string;
  memberId?: string;
  isPlayerNominated?: boolean;
  nomineesSnapshot?: Array<{
    title: string;
    artist: string;
    isPlayer: boolean;
    cover?: string | null;
    videoUrl?: string | null;
    audioUrl?: string | null;
    credits?: string;
    audioSongTitle?: string;
  }>;
}

export interface GrammySubmission {
  workId: string; // song ID or project title
  categoryId: string;
  year: number;
}

export interface InstagramComment {
  id: string;
  username: string;
  avatar: string;
  text: string;
  time: string;
  likes: number;
}

export interface InstagramPost {
  id: string;
  username: string;
  authorName?: string;
  avatar: string;
  image: string;
  likes: number;
  caption: string;
  time: string;
  isVerified: boolean;
  comments: InstagramComment[];
  postType?: 'Standard' | 'Teaser' | 'Reel';
  linkedProjectId?: string;
  teaserType?: 'Artwork' | 'Tracklist' | 'Tour';
  views?: number; // For Reels
  memberId?: string;
}

export interface InstagramStory {
  id: string;
  image: string;
  dayPosted: number;
  views: number;
  memberId?: string;
  authorName?: string;
}

export enum ThinkingLevel {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH'
}

export type GeminiModel = 'gemini-3.1-pro-preview' | 'gemini-3-flash-preview' | 'gemini-3.1-flash-lite-preview';

export interface GeminiConfig {
  model: GeminiModel;
  thinkingLevel?: ThinkingLevel;
}

export interface GeminiResponse {
  text: string;
  timestamp: number;
}

export interface ContractDetails {
  labelName?: string;
  advance: number;
  royaltyRate: number;
  masterOwnership: number;
  albumsRemaining: number;
  freePromo: boolean;
  guaranteedPlaylisting: boolean;
  awardLobbyingBoost?: number;
  radioSpinsBoost?: number;
  streamingMultiplier?: number;
  playlistBoost?: number;
  tiktokBoost?: number;
  promoDiscount?: number;
  globalStreamingBoost?: number;
  physicalSalesBoost?: number;
  fanbaseMultiplier?: number;
  musicVideoHypeBoost?: number;
  brandDealBoost?: number;
  tourRevenueBoost?: number;
  perksSummary?: string[];
  albumsDelivered?: number;
  totalAlbumsRequired?: number;
  renegotiationsCount?: number;
  lastRenegotiationDay?: number;
  tourUnderwriting?: boolean;
  budgetBoostActive?: boolean;
  masterReversionClause?: boolean;
  isFreeAgent?: boolean;
  unrecoupedBalance?: number;
  initialAdvanceDebt?: number;
  totalRecoupedAmount?: number;
  marketingGuaranteeBudget?: number;
  merchCutPercentage?: number; // 360 clause e.g. 0 to 0.15 (0 to 15%)
  touringCutPercentage?: number; // 360 clause e.g. 0 to 0.15 (0 to 15%)
  brandDealCutPercentage?: number; // 360 clause e.g. 0 to 0.15 (0 to 15%)
  hasSunsetClause?: boolean;
  lastAuditDay?: number;
  auditHistory?: LabelAuditResult[];
}

export interface LabelAuditResult {
  id: string;
  day: number;
  cost: number;
  findingType: 'clean' | 'underreported_streams' | 'withheld_royalties' | 'unauthorized_deductions';
  settlementAmount: number;
  debtForgiven: number;
  royaltyIncrease: number; // e.g. 0.03 = +3%
  narrative: string;
}

export interface PrivateEquityBuyoutOffer {
  id: string;
  buyerName: string;
  firmType: 'Private Equity Giant' | 'Sovereign Royalty Fund' | 'Institutional Music Group';
  headlinePitch: string;
  totalValuation: number;
  scope: 'Full Catalog' | 'Greatest Hits' | 'Album Masters';
  targetSongIds: string[];
  targetAlbumTitle?: string;
  conditions: string[];
  createdDay: number;
}

export interface CustomContractTerms {
  labelName: string;
  advance: number;
  royaltyRate: number; // 0.10 to 0.40
  albumsCommitted: number; // 1 to 5
  marketingBudget: number; // $100k to $3M
  merchCut: number; // 0% to 15%
  touringCut: number; // 0% to 15%
  brandDealCut: number; // 0% to 15%
  masterReversionYears: number; // 0 = perpetual, 3, 5, 7, 10
  sunsetClause: boolean; // walk away option
}

export interface RivalLabelOffer {
  id: string;
  labelName: string;
  parentCorp: string;
  logo?: string;
  advance: number;
  royaltyRate: number; // e.g. 0.25 to 0.35
  masterOwnership: number; // e.g. 50 or 100
  albumsCommitted: number;
  masterReversionYears?: number;
  perks: string[];
  catches: string[];
  signingPitch: string;
}

export type AgentTier = 'Novice' | 'Professional' | 'Elite';
export type AgentType = 'Standard' | 'Shark' | 'PR Maven' | 'Scout';
export type LegalTier = 'None' | 'Freelance' | 'Powerhouse';
export type AnalystTier = 'None' | 'Junior' | 'Senior';
export type OfficeTier = 'Home Office' | 'Boutique Agency' | 'Global Firm';

export interface BrandRelationship {
  brandName: string;
  completedDeals: number;
  loyalty: number; // 0-100
  level: number; // 1: Partner, 2: Ambassador, 3: Global Ambassador
  passiveIncome?: number;
}

export interface BrandDeal {
  id: string;
  brandName: string;
  type: 'Virtual Concert' | 'Luxury Ambassador' | 'Commercial Campaign' | 'Social Media Sponsor' | 'Fashion Collab';
  description: string;
  upfrontPayout: number;
  durationDays: number;
  daysLeft: number;
  status: 'Offered' | 'Active' | 'Completed' | 'Rejected';
  perks: string[];
  imageUrl: string;
  parentCompany?: string;
  negotiated?: boolean;
  engagementTarget?: number;
  performanceBonus?: number;
  postsRequired?: number;
  postsCompleted?: number;
  payoutPerPost?: number;
  followerBoostPerPost?: number;
  isCollab?: boolean;
  collabItemName?: string;
  collabPassiveIncome?: number;
  memberId?: string;
  memberName?: string;
  originalTerms?: {
    upfrontPayout: number;
    payoutPerPost: number;
    postsRequired: number;
  };
}

export interface CompletedFilm {
  id: string;
  movieTitle: string;
  role: string;
  type: 'Musical Comedy' | 'Dramatic Special' | 'Hollywood Blockbuster';
  upfrontFee: number;
  quality: number;
  rottenTomatoesScore: number;
  letterboxdScore: number;
  openingWeekendBoxOffice: number;
  totalBoxOffice: number;
  status: 'Blockbuster Hit' | 'Indie Cult Favorite' | 'Commercial Flop' | 'Critics Darling';
  releaseDate: { day: number; month: number; year: number };
  reviews: { critic: string; quote: string; score: number; source: 'Rotten Tomatoes' | 'Letterboxd' | 'Variety' }[];
  leadSongId?: string;
  themeSongStreamsGained?: number;
}

export interface GroupMemberProfile {
  id: string;
  name: string;
  stageName?: string;
  avatar: string | null;
  headerPic?: string | null;
  age: number;
  status: 'Active' | 'Hiatus' | 'Left';
  hiatusReason?: string;
  hiatusStatementImage?: string | null;
  departureReason?: string;
  departureStatementImage?: string | null;
  soloStansCount: number;
  soloFollowers: number;
  soloMonthlyListeners: number;
  soloMoney: number;
  soloStreams?: number;
  soloSingleSales?: number;
  soloAlbumSales?: number;
  role?: string;
  bio?: string;
  instagramFollowers?: number;
  instagramFollowing?: number;
  twitterFollowers?: number;
  twitterFollowing?: number;
  tiktokFollowers?: number;
  tiktokLikes?: number;
  youtubeSubscribers?: number;
  snapchatFollowers?: number;
  ukTop10Count?: number;
  stanAppealFactor?: number;
  specialty?: string;
  soloDebutYear?: number;
  contract?: ContractDetails;
  soloContract?: ContractDetails;
}

export type GroupType = 'Solo' | 'Girl Group' | 'Boy Group' | 'Group';

export interface AOTYUserReview {
  id: string;
  albumKey: string;
  authorHandle: string;
  faction: 'Stan' | 'Rival' | 'Critic Fan' | 'Player';
  score: number; // 0-100
  text: string;
  upvotes: number;
  downvotes: number;
  timestamp: string;
  replies?: { id: string; author: string; text: string; timestamp: string }[];
}

export interface ArtistProfile {
  _mediaMap?: Record<string, string>;
  __mediaMap?: Record<string, string>;
  name: string;
  age: number;
  gender: Gender;
  groupType?: GroupType;
  members?: string[];
  groupMembers?: GroupMemberProfile[];
  activeMemberPerspectiveId?: string | null;
  originCountry?: string;
  country?: string;
  recordLabel?: string;
  startYear: number;
  currentYear: number;
  currentMonth: number;
  currentDay: number;
  birthMonth?: number;
  birthDay?: number;
  mainGenre: Genre;
  profilePic: string | null;
  headerPic: string | null;
  storeBanner: string | null;
  storeTagline: string;
  stats: CareerStats;
  songs: Song[];
  albums?: string[];
  youtubeVideos: YouTubeVideo[];
  youtubeShorts?: YouTubeShort[];
  youtubeReactions?: YouTubeReactionCommission[];
  youtubeSoundUsage?: Record<string, number>;
  youtubeProfilePic?: string | null;
  youtubeHeaderPic?: string | null;
  youtubeBio?: string;
  tiktokVideos: TikTokVideo[];
  tiktokSounds: TikTokSound[];
  tiktokBio?: string;
  tiktokPinnedSongId?: string;
  tiktokLikedVideoIds?: string[];
  tiktokSavedSoundIds?: string[];
  aotyUserReviews?: AOTYUserReview[];
  aotyReviewVotes?: Record<string, 'up' | 'down'>;
  activeAirplay: ActiveAirplay[];
  radioStationRelationships?: Record<string, number>;
  lastRadioTourDay?: number;
  corporateRadioDeals?: CorporateRadioDeal[];
  weeklyMostAddedReport?: WeeklyMostAddedReport;
  dailyStreamGains: number[]; 
  dailyAppleMusicStreamGains: number[];
  dailyAmazonMusicStreamGains?: number[];
  dailyYoutubeMusicStreamGains?: number[];
  dailySoundCloudStreamGains?: number[];
  tweets: Tweet[];
  billboardHistory: BillboardHistory[];
  billboard200History: Billboard200History[];
  billboardAlternativeHistory?: BillboardHistory[];
  billboardAlternative200History?: Billboard200History[];
  billboardRapHistory?: BillboardHistory[];
  billboardRap200History?: Billboard200History[];
  billboardCountryHistory?: BillboardHistory[];
  billboardCountry200History?: Billboard200History[];
  billboardGlobalHistory?: BillboardHistory[];
  billboardGlobalExclUsHistory?: BillboardHistory[];
  ukSinglesHistory?: BillboardHistory[];
  ukAlbumsHistory?: Billboard200History[];
  circleDigitalHistory?: BillboardHistory[];
  circleAlbumHistory?: Billboard200History[];
  billboardKoreaHistory?: BillboardHistory[];
  canadianHot100History?: BillboardHistory[];
  canadianAlbumsHistory?: Billboard200History[];
  lastBillboardUpdateDay: number;
  playlistPlacements: PlaylistPlacement[];
  merch: MerchItem[];
  tours: Tour[];
  concertFilms?: ConcertFilm[];
  energy?: number;
  vocalHealth?: number;
  instagramBio?: string;
  instagramProfilePic?: string | null;
  instagramPosts?: InstagramPost[];
  instagramStories?: InstagramStory[];
  lastIgLiveDay?: number;
  monthlyListeners?: number;
  peakMonthlyListeners?: number;
  peakUkSpotifyRank?: number;
  peakDailyUkArtistRank?: number;
  peakDailyArtistRank?: number;
  ukTop10Count?: number;
  highestAppleMusicDebutRank?: number;
  highestAppleMusicDebutTitle?: string;
  lowestAppleMusicDebutRank?: number;
  lowestAppleMusicDebutTitle?: string;
  appleMusicChartedSongsCount?: number;
  highestAppleMusicAlbumDebutRank?: number;
  highestAppleMusicAlbumDebutTitle?: string;
  lowestAppleMusicAlbumDebutRank?: number;
  lowestAppleMusicAlbumDebutTitle?: string;
  appleMusicChartedAlbumsCount?: number;
  unlockedAppleMusicCities?: string[];
  appleMusicCityNo1History?: Record<string, { songTitle: string; day: number; year: number }>;
  achievedMilestones?: string[];
  morganWallenOfferReceived?: boolean;
  morganWallenInvitePending?: boolean;
  morganWallenOfferDeclined?: boolean;
  openedForMorganWallen?: boolean;
  morganWallenSupportDate?: { day: number; month: number; year: number };
  demiLovatoOfferReceived?: boolean;
  demiLovatoInvitePending?: boolean;
  demiLovatoOfferDeclined?: boolean;
  openedForDemiLovato?: boolean;
  demiLovatoSupportDate?: { day: number; month: number; year: number };
  activeBoosts?: ActiveBoost[];
  inHiatus?: boolean;
  hiatusDaysRemaining?: number;
  hiatusTotalDays?: number;
  hiatusType?: string;
  hiatusReason?: string;
  totalHiatusDaysTaken?: number;
  lastHiatusReturnDay?: number;
  evergreenCatalogDailyRoyalties?: number;
  taxLedgerYTD?: import('./src/utils/taxSystem').TaxIncomeLedger;
  unfiledTaxLedger?: import('./src/utils/taxSystem').TaxIncomeLedger | null;
  taxHistory?: import('./src/utils/taxSystem').TaxStatement[];
  pendingTaxStatement?: import('./src/utils/taxSystem').TaxStatement | null;
  lastTaxYearFiled?: number;
  challengeServer?: ChallengeServerInfo;
  grammyHistory?: GrammyNomination[];
  grammySubmissions?: GrammySubmission[];
  grammyAllNominationsByYear?: Record<number, GrammyNomination[]>;
  grammyCeremonyCompletedYear?: number;
  grammyNominationsRevealedYear?: number;
  grammySubmissionPendingTweet?: boolean;
  grammySubmissionsTweetedYear?: number;
  vmaHistory?: VmaNomination[];
  vmaSubmissions?: VmaSubmission[];
  vmaCeremonyCompletedYear?: number;
  vmaNominationsRevealedYear?: number;
  bbmaHistory?: BbmaNomination[];
  bbmaSubmissions?: BbmaSubmission[];
  bbmaCeremonyCompletedYear?: number;
  bbmaNominationsRevealedYear?: number;
  britHistory?: BritNomination[];
  britSubmissions?: BritSubmission[];
  britCeremonyCompletedYear?: number;
  britNominationsRevealedYear?: number;
  amaHistory?: AmaNomination[];
  amaSubmissions?: AmaSubmission[];
  amaCeremonyCompletedYear?: number;
  amaNominationsRevealedYear?: number;
  mamaHistory?: KoreanAwardNomination[];
  mamaSubmissions?: KoreanAwardSubmission[];
  mamaCeremonyCompletedYear?: number;
  mamaNominationsRevealedYear?: number;
  goldenDiscHistory?: KoreanAwardNomination[];
  goldenDiscSubmissions?: KoreanAwardSubmission[];
  goldenDiscCeremonyCompletedYear?: number;
  goldenDiscNominationsRevealedYear?: number;
  musicShowWins?: MusicShowWinRecord[];
  tripleCrowns?: string[];
  koreanPhysicalProjects?: Record<string, KoreanPhysicalConfig>;
  contract?: ContractDetails;
  brandDeals?: BrandDeal[];
  agentTier?: AgentTier;
  agentType?: AgentType;
  legalTier?: LegalTier;
  analystTier?: AnalystTier;
  officeTier?: OfficeTier;
  staffMorale?: number; // 0-100
  trendingBrandGenre?: string;
  brandRelationships?: Record<string, BrandRelationship>;
  fashionHistory?: FashionHistoryEntry[];
  festivalHistory?: FestivalPerformance[];
  bookedFestivals?: BookedFestival[];
  snapchatBio?: string;
  snapchatProfilePic?: string | null;
  snapchatStories?: SnapchatStory[];
  snapchatRevenueHistory?: SnapchatCreatorRevenue[];
  emails?: Email[];
  licensedSongs?: LicensedSong[];
  activeSyncDeals?: SyncPlacement[];
  heldOutElvis?: boolean;
  elvisRefusalYear?: number;
  activeFilmShoot?: FilmShoot;
  completedFilms?: CompletedFilm[];
  hollywoodHistory?: HollywoodNomination[];
  oscarsCeremonyCompletedYear?: number;
  globesCeremonyCompletedYear?: number;
  tonysCeremonyCompletedYear?: number;
  emmysCeremonyCompletedYear?: number;
  countryPopularity?: Record<string, CountryPopularity>;
  patreonData?: PatreonData;
  myspaceData?: MySpaceData;
  albumItunesPrices?: Record<string, { price: number; originalPrice?: number; isDiscounted?: boolean; updatedDay?: number }>;
  lastItunesChartRanks?: Record<string, number>;
  spotifyArtistPick?: {
    targetType: 'song' | 'album' | 'playlist' | 'tour';
    targetId: string;
    title: string;
    subtitle: string;
    comment: string;
    coverArt?: string | null;
  };
  spotifyPreSavedProjectTitles?: string[];
  appleMusicFavorite?: boolean;
  itunesPurchasedIds?: string[];
  salesGraphColors?: Record<string, string>;
  stationheadData?: StationheadData;
  mediaAppearances?: MediaAppearanceRecord[];
}

export interface PatreonTier {
  id: string;
  name: string;
  price: number;
  description: string;
  benefits: string[];
  subscribersCount: number;
}

export interface PatreonComment {
  id: string;
  author: string;
  avatar?: string;
  text: string;
  date: string;
  tierName?: string;
}

export interface PatreonPost {
  id: string;
  title: string;
  content: string;
  type: 'demo' | 'vinyl' | 'livestream' | 'update';
  minTierId: string;
  date: string;
  likes: number;
  commentsCount: number;
  songId?: string;
  songTitle?: string;
  vinylMerchId?: string;
  vinylMerchName?: string;
  comments?: PatreonComment[];
}

export interface PatreonData {
  isAccountCreated?: boolean;
  tagline: string;
  creatorHandle?: string;
  creatorCategory?: string;
  bankAccountName?: string;
  bannerImage?: string | null;
  tiers: PatreonTier[];
  posts: PatreonPost[];
  totalPayoutsCollected?: number;
  showEarningsPublicly?: boolean;
}

export type MySpaceSkin = 'classic_blue' | 'glitter_queen' | 'cyber_y2k' | 'punk_raw' | 'bling_gold' | 'bubblegum_pop' | 'emo_black';

export interface MySpaceFriend {
  id: string;
  name: string;
  role: 'Artist' | 'Producer' | 'Friend' | 'A&R Scout' | 'Tom (Founder)';
  avatar: string;
  relationshipStatus?: 'Besties' | 'Friendly' | 'Rivals' | 'Beefing' | 'Iconic Duo' | 'Mutual Hype';
  dramaNotes?: string;
  popularity?: number;
}

export interface MySpaceDramaEntry {
  id: string;
  date: string;
  headline: string;
  description: string;
  affectedArtist: string;
  type: 'beef' | 'rivalry' | 'scout_buzz' | 'nostalgia' | 'ally_boost';
  impactText: string;
  hypeDelta: number;
}

export interface MySpaceComment {
  id: string;
  author: string;
  authorAvatar: string;
  text: string;
  date: string;
  isTopFriend?: boolean;
  glitterColor?: string;
}

export interface MySpaceBlog {
  id: string;
  title: string;
  content: string;
  date: string;
  mood: string;
  music: string;
  views: number;
  commentsCount: number;
}

export interface MySpaceData {
  isInitialized?: boolean;
  profileSkin: MySpaceSkin;
  glitterHeadline: string;
  mood: string;
  statusText: string;
  profileSongId: string | null;
  profileSongTitle?: string;
  profileSongAutoPlay: boolean;
  top8: MySpaceFriend[];
  dramaHistory: MySpaceDramaEntry[];
  totalPlays: number;
  profileViews: number;
  friendsCount: number;
  undergroundHype: number;
  indieHypeRank: 'Bedroom Musician' | 'Local Scene Hero' | 'Viral Garage Sensation' | 'MySpace Royalty' | 'Signed Superstar';
  comments: MySpaceComment[];
  blogs: MySpaceBlog[];
  generalInfo: {
    soundsLike: string;
    influences: string;
    recordLabel: string;
    profileType: string;
    whoIdLikeToMeet: string;
  };
}

export type FestivalBillingTier = 'Tent Opener' | 'Mid-Card' | 'Sub-Headliner' | 'Headliner' | 'Festival Closer';

export type FestivalPosterPattern = 'desert' | 'royal' | 'neon' | 'botanical' | 'sunset' | 'brutalist';

export interface FestivalPosterData {
  festivalId: string;
  festivalName: string;
  editionYear: number;
  datesLabel: string;
  location: string;
  countryCode: string;
  theme: {
    bg: string;
    accent: string;
    text: string;
    muted: string;
    border: string;
    fontStyle: 'serif' | 'condensed' | 'grotesk';
    pattern: FestivalPosterPattern;
  };
  playerName: string;
  playerBilling: FestivalBillingTier;
  stageName: string;
  setTime: string;
  headliners: string[];
  subHeadliners: string[];
  midCard: string[];
  undercard: string[];
}

export interface FestivalEmailOffer {
  id: string;
  festivalId: string;
  festivalName: string;
  tagline: string;
  location: string;
  countryCode: string;
  countryFlag: string;
  month: number;
  day: number;
  year: number;
  datesLabel: string;
  tier: 'Indie' | 'Mid-Tier' | 'Major' | 'Legendary';
  billingTier: FestivalBillingTier;
  stageName: string;
  setTime: string;
  fee: number;
  capacity: number;
  maxSongs: number;
  genres: string[];
  posterData: FestivalPosterData;
  status: 'pending' | 'accepted' | 'declined' | 'completed';
  selectedSongIds?: string[];
  productionLevel?: 'Minimal' | 'Live Band' | 'Visuals & Dancers' | 'Stadium Pyro & Drones';
  productionCost?: number;
  surpriseGuest?: string;
}

export interface BookedFestival {
  id: string; // unique booking id
  offerId: string;
  festivalId?: string;
  name: string;
  location: string;
  countryCode?: string;
  countryFlag?: string;
  day: number;
  month: number;
  year: number;
  datesLabel?: string;
  setlist: string[];
  image: string;
  fee: number;
  capacity: number;
  tier: string;
  billingTier?: FestivalBillingTier;
  stageName?: string;
  setTime?: string;
  productionLevel?: string;
  surpriseGuest?: string;
  posterData?: FestivalPosterData;
  status: 'Booked' | 'Completed';
}

export interface FestivalPerformance {
  id: string;
  festivalId?: string;
  festivalName: string;
  location?: string;
  countryCode?: string;
  year: number;
  month: number;
  day?: number;
  setlist: string[]; // Song IDs
  attendance: number;
  revenue: number;
  merchRevenue?: number;
  prestigeGain: number;
  followerGain: number;
  streamBoostPct?: number;
  rating: number; // 0-100
  review?: string;
  surpriseGuest?: string;
  productionLevel?: string;
  youtubeVideoTitle?: string;
  posterData?: FestivalPosterData;
  billingTier?: FestivalBillingTier;
  headlinerStatus: 'Opening' | 'Supporting' | 'Headliner' | 'Festival Closer';
}

export interface FestivalOffer {
  id: string;
  name: string;
  location: string;
  description: string;
  month: number;
  days: [number, number];
  minFollowers: number;
  minPrestige: number;
  fee: number;
  prestigeBonus: number;
  followerBonus: number;
  image: string;
  capacity: number;
  tier: 'Low' | 'Mid' | 'High' | 'Legendary';
  maxSongs: number;
}

export interface FashionHistoryEntry {
  id: string;
  eventName: string;
  year: number;
  month: number;
  outfitImages: string[];
  cost: number;
  prestigeGain: number;
  followerGain: number;
  criticQuote?: string;
}

export interface VmaNomination {
  id: string;
  year: number;
  category: string;
  workTitle: string;
  isWinner: boolean;
  coverArt: string | null;
  artistName?: string;
  memberId?: string;
}

export interface VmaSubmission {
  workId: string;
  categoryId: string;
  year: number;
}

export interface BbmaNomination {
  id: string;
  year: number;
  category: string;
  workTitle: string;
  isWinner: boolean;
  coverArt: string | null;
  artistName?: string;
  memberId?: string;
}

export interface BbmaSubmission {
  workId: string;
  categoryId: string;
  year: number;
}

export interface BritNomination {
  id: string;
  year: number;
  category: string;
  workTitle: string;
  isWinner: boolean;
  coverArt: string | null;
  artistName?: string;
  memberId?: string;
}

export interface BritSubmission {
  workId: string;
  categoryId: string;
  year: number;
}

export interface AmaNomination {
  id: string;
  year: number;
  category: string;
  workTitle: string;
  isWinner: boolean;
  coverArt: string | null;
  artistName?: string;
  memberId?: string;
}

export interface AmaSubmission {
  workId: string;
  categoryId: string;
  year: number;
}

export interface Notification {
  id: string;
  title: string;
  message: string;
  type: 'Chart' | 'Award' | 'System';
  timestamp: number;
}

export interface SaveSlotData {
  id: number;
  isEmpty: boolean;
  artist?: ArtistProfile;
  lastPlayed?: string;
}

export interface RealArtist {
  name: string;
  photo: string;
  songs?: string[];
  albums?: string[];
}

export interface ChallengeServerInfo {
  code: string;
  role: 'host' | 'member';
  serverName?: string;
  joinedAt?: string;
}

export interface ChallengeAlbumStat {
  title: string;
  streams: number;
  releaseType: string;
  coverUrl?: string | null;
}

export interface ChallengeSongStat {
  title: string;
  streams: number;
  coverUrl?: string | null;
}

export interface ChallengeVideoStat {
  title: string;
  views: number;
  videoType: string;
  thumbnailUrl?: string | null;
}

export interface ChallengeHot100SongStat {
  title: string;
  weeks: number;
  peak: number;
  coverUrl?: string | null;
}

export interface ChallengePlayerSnapshot {
  uid: string;
  serverCode: string;
  artistName: string;
  genre: string;
  groupType: string;
  avatarUrl: string | null;
  netWorth: number;
  totalFollowers: number;
  totalAlbumSales: number;
  totalSingleSales: number;
  totalSpotifyStreams: number;
  hot100Entries?: number;
  topHot100Songs?: ChallengeHot100SongStat[];
  topAlbums: ChallengeAlbumStat[];
  topSongs: ChallengeSongStat[];
  topMusicVideo: ChallengeVideoStat | null;
  careerYear: number;
  careerMonth: number;
  careerDay: number;
  updatedAt: string;
}

export type AppState = 'SAVES' | 'MODE_SELECT' | 'CREATION' | 'CONTRACT' | 'HOME' | 'BBMAS';

export interface Email {
  id: string;
  sender: string;
  senderAvatar?: string;
  subject: string;
  content: string;
  dateStr: string;
  isRead: boolean;
  type: 'general' | 'licensing_offer' | 'elvis_demand' | 'acting_offer' | 'sync_offer' | 'award_performance_offer' | 'festival_offer';
  offer?: LicensingOffer;
  actingOffer?: FilmOffer;
  syncOffer?: SyncOffer;
  awardPerformanceOffer?: AwardPerformanceOffer;
  festivalOffer?: FestivalEmailOffer;
  timestamp: number;
  memberId?: string;
}

export interface AwardPerformanceOffer {
  id: string;
  awardShow: 'Grammys' | 'VMAs' | 'BBMAs' | 'MAMA' | 'Golden Disc' | 'BRITs' | 'AMAs';
  awardShowName: string;
  awardLogo: string;
  slot: 'Opening Act' | 'Medley Spotlight' | 'Headline Finale';
  status: 'pending' | 'accepted' | 'declined' | 'completed';
  selectedSongs?: string[];
  productionOption?: 'pyrotechnics' | 'dancers' | 'wire_rigs' | 'acoustic_orchestra';
  productionCost?: number;
  customThumbnail?: string;
  videoTitle?: string;
  dateStr: string;
  year?: number;
  nominationsCount?: number;
  nominatedWorks?: string[];
  nominatedCategories?: string[];
}

export interface KoreanAwardNomination {
  id: string;
  year: number;
  awardShow: 'MAMA' | 'Golden Disc';
  category: string;
  workTitle: string;
  isWinner: boolean;
  coverArt: string | null;
  artistName?: string;
}

export interface KoreanAwardSubmission {
  id: string;
  awardShow: 'MAMA' | 'Golden Disc';
  category: string;
  workTitle: string;
  year: number;
}

export interface MusicShowWinRecord {
  id: string;
  showName: 'M Countdown' | 'Music Bank' | 'Inkigayo';
  songTitle: string;
  dateStr: string;
  score: number;
  breakdown: {
    digitalScore: number;
    physicalScore: number;
    youtubeScore: number;
    broadcastScore: number;
    fanVoteScore: number;
  };
  weekStreak: number;
  isTripleCrown: boolean;
}

export interface KoreanPhysicalConfig {
  hasMemberDigipaks: boolean;
  hasPhotobookStandard: boolean;
  hasQrPlatformAlbum: boolean;
  selectedPobStores: ('Soundwave' | 'Withmuu' | 'Weverse Shop')[];
}

export interface FilmOffer {
  id: string;
  movieTitle: string;
  role: string;
  type: 'Musical Comedy' | 'Dramatic Special' | 'Hollywood Blockbuster';
  shootingDurationDays: number;
  upfrontFee: number;
  status: 'pending' | 'accepted' | 'declined';
  description: string;
}

export interface FilmShoot {
  id: string;
  movieTitle: string;
  role: string;
  type: 'Musical Comedy' | 'Dramatic Special' | 'Hollywood Blockbuster';
  daysRemaining: number;
  totalDays: number;
  upfrontFee: number;
  leadSongId?: string; // selected theme song ID
}

export interface HollywoodNomination {
  id: string;
  year: number;
  awardShow: 'Oscars' | 'Golden Globes' | 'Tony Awards' | 'Emmy Awards';
  category: string;
  workTitle: string;
  isWinner: boolean;
  coverArt: string | null;
  movieTitle: string;
}

export interface LicensingOffer {
  id: string;
  songId: string;
  songTitle: string;
  coveringArtist: string;
  coveringArtistGenre: string;
  coveringArtistPopularity: number; // 1 to 100 representing their size
  upfrontFee: number;
  royaltyRate: number; // percentage, e.g. 20 for 20%
  status: 'pending' | 'accepted' | 'declined';
  dailyStreamsAccumulated?: number;
  weeklyRoyaltiesPaid?: number;
  totalRoyaltiesEarned?: number;
}

export interface LicensedSong {
  id: string;
  songId: string;
  songTitle: string;
  coveringArtist: string;
  royaltyRate: number;
  status: 'active' | 'terminated';
  dailyStreams: number;
  totalEarned: number;
  upfrontFee: number;
  dateLicensedStr: string;
}

export type SyncMediaType = 'Blockbuster Movie Trailer' | 'Netflix Romance Series' | 'Summer Netflix Romance Series' | 'Video Game Soundtrack';

export interface SyncPlacement {
  id: string;
  songId: string;
  songTitle: string;
  mediaType: SyncMediaType;
  projectTitle: string; // e.g. "Dune: Part Three (Official Trailer)", "The Summer We Met (Netflix Romance)", "EA Sports FC 26 (Global Soundtrack)", "GTA VI: Radio Los Santos"
  studioOrPublisher: string; // "Warner Bros. Pictures", "Netflix Studios", "EA Sports", "Rockstar Games"
  studioLogo?: string;
  licensedDateStr?: string;
  dateLicensedStr?: string;
  upfrontFee: number;
  royaltyRate: number; // percentage
  audienceReach: string; // e.g. "120M Trailer Views"
  sleeperHitMultiplier: number;
  sleeperDaysRemaining: number;
  totalRoyaltyEarned: number;
  totalEarned?: number;
  dailyStreams: number;
  reEnteredChart?: boolean;
  chartReEntryPeak?: number;
  isSleeperHit?: boolean;
  sleeperStatus: 'Active Viral Run' | 'Global Sleeper Phenomenon' | 'Catalog Staple';
}

export interface SyncOffer {
  id: string;
  songId: string;
  songTitle: string;
  mediaType: SyncMediaType;
  projectTitle: string;
  studioOrPublisher: string;
  studioLogo?: string;
  description: string;
  upfrontFee: number;
  royaltyRate: number;
  audienceReach: string;
  status: 'pending' | 'accepted' | 'declined';
  viralPotential?: 'Colossal' | 'Astronomical' | 'Historic';
  sleeperHitExpectedPeak?: number; // projected global chart re-entry peak e.g. 12
}

export interface StationheadBroadcastRecord {
  id: string;
  title: string;
  mode: 'listening' | 'buying' | 'album';
  focusSongId: string;
  focusTitle: string;
  coverArt?: string | null;
  peakListeners: number;
  durationSec: number;
  sessionStreams: number;
  buyingPartySales: number;
  multiplierApplied: number;
  followersGained: number;
  dateStr: string;
  dayStamp: number;
}

export interface StationheadScheduledParty {
  id: string;
  title: string;
  hostHandle: string;
  hostName: string;
  mode: 'listening' | 'buying' | 'album';
  focusSongId: string;
  focusTitle: string;
  coverArt?: string | null;
  scheduledLabel: string;
  rsvpCount: number;
  isRsvped?: boolean;
  isOfficial?: boolean;
}

export interface StationheadData {
  handle?: string;
  bio?: string;
  connectedDsp?: 'Spotify' | 'Apple Music';
  stationFollowers?: number;
  totalBroadcasts?: number;
  allTimeListeners?: number;
  totalBuyingPartySales?: number;
  pastBroadcasts?: StationheadBroadcastRecord[];
  scheduledParties?: StationheadScheduledParty[];
  lastBuyingPartyDayBySong?: Record<string, number>;
  lastListeningBoostDayBySong?: Record<string, number>;
}

export interface MediaAppearanceRecord {
  id: string;
  showId: string;
  showName: string;
  segmentType: 'Sit Down' | 'Performance';
  songIds: string[];
  albumTitle?: string;
  videoId?: string;
  date?: { day: number; month: number; year: number };
}


