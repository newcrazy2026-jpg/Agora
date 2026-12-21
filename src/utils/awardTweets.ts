import { ArtistProfile, Tweet, GrammySubmission } from '../../types';
import { 
  CHART_DATA_AVATAR, 
  GRAMMY_LOGO, 
  VMA_LOGO, 
  BBMA_LOGO, 
  BRIT_LOGO, 
  AMA_LOGO, 
  MAMA_LOGO, 
  GOLDEN_DISC_LOGO,
  POP_BASE_AVATAR,
  POP_CRAVE_AVATAR,
  GRAMMY_SUBMISSION_POSTER,
  GRAMMY_CATEGORIES
} from '../../constants';

export interface AwardNomOrWin {
  id?: string;
  category: string;
  workTitle: string;
  coverArt?: string | null;
  year?: number;
  isWinner?: boolean;
}

export interface AwardShowConfig {
  awardShow: string; // 'GRAMMYs' | 'VMAs' | 'BBMAs' | 'AMAs' | 'BRITs' | 'MAMA' | 'GoldenDiscAwards'
  awardShowName: string; // e.g. 'Annual GRAMMY Awards', 'American Music Awards', etc.
  hashtag: string; // e.g. 'GRAMMYs', 'VMAs', 'BBMAs', 'AMAs', 'BRITs', 'MAMA', 'GoldenDiscAwards'
  awardLogo: string;
}

export const AWARD_SHOW_CONFIGS: Record<string, AwardShowConfig> = {
  GRAMMYs: {
    awardShow: 'GRAMMYs',
    awardShowName: 'Annual GRAMMY Awards',
    hashtag: 'GRAMMYs',
    awardLogo: GRAMMY_LOGO,
  },
  VMAs: {
    awardShow: 'VMAs',
    awardShowName: 'MTV Video Music Awards',
    hashtag: 'VMAs',
    awardLogo: VMA_LOGO,
  },
  BBMAs: {
    awardShow: 'BBMAs',
    awardShowName: 'Billboard Music Awards',
    hashtag: 'BBMAs',
    awardLogo: BBMA_LOGO,
  },
  AMAs: {
    awardShow: 'AMAs',
    awardShowName: 'American Music Awards',
    hashtag: 'AMAs',
    awardLogo: AMA_LOGO,
  },
  BRITs: {
    awardShow: 'BRITs',
    awardShowName: 'BRIT Awards',
    hashtag: 'BRITs',
    awardLogo: BRIT_LOGO,
  },
  MAMA: {
    awardShow: 'MAMA',
    awardShowName: 'MAMA Awards',
    hashtag: 'MAMA',
    awardLogo: MAMA_LOGO,
  },
  GoldenDiscAwards: {
    awardShow: 'GoldenDiscAwards',
    awardShowName: 'Golden Disc Awards',
    hashtag: 'GoldenDiscAwards',
    awardLogo: GOLDEN_DISC_LOGO,
  },
};

/**
 * Resolves high quality album or song cover art for media display
 */
export function resolveWorkCover(artist: ArtistProfile, workTitle: string, explicitCover?: string | null): string {
  if (explicitCover) return explicitCover;
  if (!workTitle) return artist.profilePic || POP_BASE_AVATAR;

  const matchedSong = (artist.songs || []).find(
    s => s.title?.toLowerCase() === workTitle?.toLowerCase() ||
         (s.projectTitle && s.projectTitle?.toLowerCase() === workTitle?.toLowerCase())
  );

  if (matchedSong?.coverArt) return matchedSong.coverArt;
  if (matchedSong?.originalCoverArt) return matchedSong.originalCoverArt;

  return artist.profilePic || POP_BASE_AVATAR;
}

/**
 * Checks whether a given work/category represents an Album or a Song or purely an Artist honor
 */
export function isAlbumWork(category: string, workTitle?: string): boolean {
  const c = (category || '').toLowerCase();
  const w = (workTitle || '').toLowerCase();
  return c.includes('album') || c.includes('disc daesang') || c.includes('disc bonsang') || w.includes('album') || w.includes('ep') || w.includes('lp');
}

export function isSongWork(category: string, workTitle?: string): boolean {
  const c = (category || '').toLowerCase();
  if (isAlbumWork(category, workTitle)) return false;
  return c.includes('song') || c.includes('record') || c.includes('video') || c.includes('performance') || c.includes('single') || c.includes('digital') || Boolean(workTitle);
}

/**
 * Generates official @chartdata nomination tweets following the user's exact formats:
 * 
 * 1. First Career Nomination:
 *    .@[artist] earns their first career [Award Show] nomination with '[Song]' nominated for [Category].
 *    Media: song cover art + profile pic
 * 
 * 2. Specific Work Milestone:
 *    .@[artist]'s '[Album]' is now nominated for [X] awards at the upcoming [Award Show].
 *    Media: album cover art + profile pic
 * 
 * 3. Full Category Breakdown (done for all award shows):
 *    .@[artist]'s nominations at the [Year] #[Show]:
 *    Category ('[Work]')
 *    Category ('[Work]')
 *    Media: profile pic + award show logo
 */
export function generateAwardNominationsTweets(params: {
  artist: ArtistProfile;
  config: AwardShowConfig;
  year: number;
  newNoms: AwardNomOrWin[];
  priorHistory?: AwardNomOrWin[];
}): Tweet[] {
  const { artist, config, year, newNoms, priorHistory = [] } = params;
  if (!newNoms || newNoms.length === 0) return [];

  const artistHandle = artist.name.replace(/[^a-zA-Z0-9_]/g, '').toLowerCase() || 'artist';
  const profilePic = artist.profilePic || POP_BASE_AVATAR;
  const tweets: Tweet[] = [];
  const baseTimestamp = Date.now();

  // 1. First Career Nomination:
  // .@[artist] earns their first career [Award Show] nomination with '[Song]' nominated for [Category].
  // Media: song cover art + profile pic
  const hadPriorNoms = priorHistory.some(h => (h.year || 0) < year);
  if (!hadPriorNoms && newNoms.length > 0) {
    const firstNom = newNoms[0];
    const songCover = resolveWorkCover(artist, firstNom.workTitle, firstNom.coverArt);

    tweets.push({
      id: `chartdata-${config.awardShow.toLowerCase()}-first-nom-${year}-${baseTimestamp}-1`,
      authorHandle: 'chartdata',
      authorName: 'chart data',
      authorAvatar: CHART_DATA_AVATAR,
      content: `.@${artistHandle} earns their first career ${config.awardShowName} nomination with '${firstNom.workTitle}' nominated for ${firstNom.category}.`,
      timestamp: 'Just now',
      likes: Math.floor(Math.random() * 9000) + 18000,
      retweets: Math.floor(Math.random() * 3000) + 5200,
      replies: 820,
      views: (artist.stats.followers || 500000) * 4,
      isVerified: true,
      media: [songCover, profilePic],
    });
  }

  // 2. Specific Work Milestone:
  // .@[artist]'s '[Album]' is now nominated for [X] awards at the upcoming [Award Show].
  // Media: album/song cover art + profile pic
  const workCounts: Record<string, { count: number; cover?: string | null; isAlbum: boolean }> = {};
  newNoms.forEach(n => {
    if (!workCounts[n.workTitle]) {
      workCounts[n.workTitle] = { 
        count: 0, 
        cover: n.coverArt, 
        isAlbum: isAlbumWork(n.category, n.workTitle) 
      };
    }
    workCounts[n.workTitle].count += 1;
    if (n.coverArt && !workCounts[n.workTitle].cover) workCounts[n.workTitle].cover = n.coverArt;
  });

  const sortedWorks = Object.entries(workCounts).sort((a, b) => b[1].count - a[1].count);
  if (sortedWorks.length > 0 && sortedWorks[0][1].count >= 2) {
    const topWork = sortedWorks[0];
    const workCover = resolveWorkCover(artist, topWork[0], topWork[1].cover);

    tweets.push({
      id: `chartdata-${config.awardShow.toLowerCase()}-work-milestone-${year}-${baseTimestamp}-2`,
      authorHandle: 'chartdata',
      authorName: 'chart data',
      authorAvatar: CHART_DATA_AVATAR,
      content: `.@${artistHandle}'s '${topWork[0]}' is now nominated for ${topWork[1].count} awards at the upcoming ${config.awardShowName}.`,
      timestamp: 'Just now',
      likes: Math.floor(Math.random() * 8500) + 15000,
      retweets: Math.floor(Math.random() * 2800) + 4200,
      replies: 710,
      views: (artist.stats.followers || 500000) * 3,
      isVerified: true,
      media: [workCover, profilePic],
    });
  }

  // 3. Full Category Breakdown (for all award shows):
  // .@[artist]'s nominations at the [Year] #[Show]:
  // Category ('[Work]')
  // Category ('[Work]')
  // Media: profile pic + award show logo
  const breakdownList = newNoms.map(n => `${n.category} ('${n.workTitle}')`).join('\n');
  tweets.push({
    id: `chartdata-${config.awardShow.toLowerCase()}-noms-breakdown-${year}-${baseTimestamp}-3`,
    authorHandle: 'chartdata',
    authorName: 'chart data',
    authorAvatar: CHART_DATA_AVATAR,
    content: `.@${artistHandle}'s nominations at the ${year} #${config.hashtag}:\n\n${breakdownList}`,
    timestamp: 'Just now',
    likes: Math.floor(Math.random() * 12000) + 22000,
    retweets: Math.floor(Math.random() * 4000) + 7000,
    replies: 1100,
    views: (artist.stats.followers || 500000) * 5,
    isVerified: true,
    media: [profilePic, config.awardLogo],
  });

  return tweets;
}

/**
 * Generates official @chartdata ceremony win tweets following the user's exact formats:
 * 
 * - Album-Specific Win:
 *   .@[artist]'s '[Album]' wins Album of the Year at the [Year] [Award Show].
 *   Media: album cover art + profile pic
 * 
 * - Song-Specific Win:
 *   .@[artist]'s '[Song]' wins [Category] at tonight's [Award Show].
 *   Media: song cover art + profile pic
 * 
 * - Individual Award Winner:
 *   .@[artist] wins [Category] at the [Year] [Award Show].
 *   Media: profile pic + award show logo
 * 
 * - Winner Announcement Card (Screenshots 1 & 2):
 *   [Year] #[Show] [Category] Winner:
 *   '[Work]' by [Artist]
 *   Media: song/album cover art + profile pic
 * 
 * - VMA Moonperson / BRIT Statuette:
 *   .@[artist] wins Video of the Year for '[Song]' at the [Year] #VMAs.
 *   .@[artist] wins Mastercard Album of the Year for '[Album]' at the [Year] #BRITs.
 *   Media: song/album cover art + profile pic
 * 
 * - Daesang / Top Honor Win (MAMA / Golden Disc / Melon):
 *   .@[artist] wins the Daesang for [Category] at the [Year] [Award Show].
 *   Media: song/album cover art + profile pic
 * 
 * - First Win Ever:
 *   .@[artist] wins their first career [Award Show] award for [Category] ('[Song]').
 *   Media: song/album cover art + profile pic
 * 
 * - Clean Sweep:
 *   .@[artist] went [X] for [X] at the [Year] [Award Show], winning all categories they were nominated for tonight.
 *   Media: profile pic + award show logo
 * 
 * - Big 4 / General Field Sweep (Grammys):
 *   .@[artist] sweeps Album of the Year, Record of the Year, Song of the Year, and Best New Artist at the [Year] #GRAMMYs.
 *   Media: profile pic + award show logo
 * 
 * - Career Milestone (Screenshot 3):
 *   [Artist] is now a [X]x #[Show] winner.
 *   Media: profile pic + award show logo
 * 
 * - Cumulative Total:
 *   .@[artist] has now won a career total of [X] [Award Show] awards.
 *   Media: profile pic + award show logo
 * 
 * - Consecutive Year Wins:
 *   .@[artist] wins [Category] at the [Award Show] for a second consecutive year.
 *   Media: profile pic + award show logo
 */
export function generateAwardWinsTweets(params: {
  artist: ArtistProfile;
  config: AwardShowConfig;
  year: number;
  wins: AwardNomOrWin[];
  totalNomsThisYear: number;
  priorHistory?: AwardNomOrWin[];
}): Tweet[] {
  const { artist, config, year, wins, totalNomsThisYear, priorHistory = [] } = params;
  if (!wins || wins.length === 0) return [];

  const artistHandle = artist.name.replace(/[^a-zA-Z0-9_]/g, '').toLowerCase() || 'artist';
  const profilePic = artist.profilePic || POP_BASE_AVATAR;
  const tweets: Tweet[] = [];
  const baseTimestamp = Date.now();

  const priorWinsCount = priorHistory.filter(h => h.isWinner).length;
  const totalCareerWins = priorWinsCount + wins.length;

  // 1. Process each individual win
  wins.forEach((win, index) => {
    const isAlbum = isAlbumWork(win.category, win.workTitle);
    const isSong = isSongWork(win.category, win.workTitle);
    const workCover = resolveWorkCover(artist, win.workTitle, win.coverArt);

    // Winner Announcement Card (Screenshots 1 & 2 format):
    // 2026 #VMAs Best Pop Winner:
    // 'Abracadabra' by Lady Gaga
    tweets.push({
      id: `chartdata-${config.awardShow.toLowerCase()}-winner-card-${year}-${baseTimestamp}-${index}`,
      authorHandle: 'chartdata',
      authorName: 'chart data',
      authorAvatar: CHART_DATA_AVATAR,
      content: `${year} #${config.hashtag} ${win.category} Winner:\n'${win.workTitle}' by ${artist.name}`,
      timestamp: 'Just now',
      likes: Math.floor(Math.random() * 20000) + 38000,
      retweets: Math.floor(Math.random() * 8000) + 12500,
      replies: 1900,
      views: (artist.stats.followers || 500000) * 8,
      isVerified: true,
      media: [workCover, profilePic],
    });

    // Exact phrasing tweet for win type:
    if (isAlbum) {
      // Album-Specific Win:
      // .@[artist]'s '[Album]' wins Album of the Year at the [Year] [Award Show].
      const displayCategory = win.category.toLowerCase().includes('album') ? win.category : `${win.category}`;
      tweets.push({
        id: `chartdata-${config.awardShow.toLowerCase()}-album-win-${year}-${baseTimestamp}-${index}`,
        authorHandle: 'chartdata',
        authorName: 'chart data',
        authorAvatar: CHART_DATA_AVATAR,
        content: `.@${artistHandle}'s '${win.workTitle}' wins ${displayCategory} at the ${year} ${config.awardShowName}.`,
        timestamp: 'Just now',
        likes: Math.floor(Math.random() * 22000) + 40000,
        retweets: Math.floor(Math.random() * 9000) + 13000,
        replies: 2100,
        views: (artist.stats.followers || 500000) * 8,
        isVerified: true,
        media: [workCover, profilePic],
      });
    } else if (isSong) {
      // Song-Specific Win:
      // .@[artist]'s '[Song]' wins [Category] at tonight's [Award Show].
      tweets.push({
        id: `chartdata-${config.awardShow.toLowerCase()}-song-win-${year}-${baseTimestamp}-${index}`,
        authorHandle: 'chartdata',
        authorName: 'chart data',
        authorAvatar: CHART_DATA_AVATAR,
        content: `.@${artistHandle}'s '${win.workTitle}' wins ${win.category} at tonight's ${config.awardShowName}.`,
        timestamp: 'Just now',
        likes: Math.floor(Math.random() * 21000) + 36000,
        retweets: Math.floor(Math.random() * 8200) + 12000,
        replies: 1850,
        views: (artist.stats.followers || 500000) * 7,
        isVerified: true,
        media: [workCover, profilePic],
      });
    } else {
      // Individual Award Winner (non-song, non-album: e.g. Artist of the Year):
      // .@[artist] wins [Category] at the [Year] [Award Show].
      // Media: profile pic + award show logo
      tweets.push({
        id: `chartdata-${config.awardShow.toLowerCase()}-indiv-win-${year}-${baseTimestamp}-${index}`,
        authorHandle: 'chartdata',
        authorName: 'chart data',
        authorAvatar: CHART_DATA_AVATAR,
        content: `.@${artistHandle} wins ${win.category} at the ${year} ${config.awardShowName}.`,
        timestamp: 'Just now',
        likes: Math.floor(Math.random() * 24000) + 42000,
        retweets: Math.floor(Math.random() * 9500) + 14000,
        replies: 2300,
        views: (artist.stats.followers || 500000) * 9,
        isVerified: true,
        media: [profilePic, config.awardLogo],
      });
    }

    // VMA Moonperson:
    // .@[artist] wins Video of the Year for '[Song]' at the [Year] #VMAs.
    if (config.awardShow === 'VMAs' && win.category.toLowerCase().includes('video of the year')) {
      tweets.push({
        id: `chartdata-vma-voty-${year}-${baseTimestamp}-${index}`,
        authorHandle: 'chartdata',
        authorName: 'chart data',
        authorAvatar: CHART_DATA_AVATAR,
        content: `.@${artistHandle} wins Video of the Year for '${win.workTitle}' at the ${year} #VMAs.`,
        timestamp: 'Just now',
        likes: Math.floor(Math.random() * 26000) + 48000,
        retweets: Math.floor(Math.random() * 11000) + 16000,
        replies: 2900,
        views: (artist.stats.followers || 500000) * 10,
        isVerified: true,
        media: [workCover, profilePic],
      });
    }

    // BRIT Statuette:
    // .@[artist] wins Mastercard Album of the Year for '[Album]' at the ${year} #BRITs.
    if (config.awardShow === 'BRITs' && (win.category.toLowerCase().includes('mastercard') || win.category.toLowerCase().includes('album of the year'))) {
      tweets.push({
        id: `chartdata-brit-aoty-${year}-${baseTimestamp}-${index}`,
        authorHandle: 'chartdata',
        authorName: 'chart data',
        authorAvatar: CHART_DATA_AVATAR,
        content: `.@${artistHandle} wins Mastercard Album of the Year for '${win.workTitle}' at the ${year} #BRITs.`,
        timestamp: 'Just now',
        likes: Math.floor(Math.random() * 23000) + 39000,
        retweets: Math.floor(Math.random() * 8800) + 13500,
        replies: 2300,
        views: (artist.stats.followers || 500000) * 8,
        isVerified: true,
        media: [workCover, profilePic],
      });
    }

    // Daesang / Top Honor Win (MAMA / Golden Disc / Melon):
    // .@[artist] wins the Daesang for [Category] at the [Year] [Award Show].
    if ((config.awardShow === 'MAMA' || config.awardShow === 'GoldenDiscAwards') && win.category.toLowerCase().includes('daesang')) {
      tweets.push({
        id: `chartdata-daesang-${config.awardShow.toLowerCase()}-${year}-${baseTimestamp}-${index}`,
        authorHandle: 'chartdata',
        authorName: 'chart data',
        authorAvatar: CHART_DATA_AVATAR,
        content: `.@${artistHandle} wins the Daesang for ${win.category} at the ${year} ${config.awardShowName}.`,
        timestamp: 'Just now',
        likes: Math.floor(Math.random() * 28000) + 50000,
        retweets: Math.floor(Math.random() * 12000) + 18500,
        replies: 3500,
        views: (artist.stats.followers || 500000) * 11,
        isVerified: true,
        media: [workCover, profilePic],
      });
    }
  });

  // 2. First Win Ever:
  // .@[artist] wins their first career [Award Show] award for [Category] ('[Song]').
  // Media: song or album cover art with profile pic
  if (priorWinsCount === 0 && wins.length > 0) {
    const firstWin = wins[0];
    const firstWinCover = resolveWorkCover(artist, firstWin.workTitle, firstWin.coverArt);

    tweets.push({
      id: `chartdata-${config.awardShow.toLowerCase()}-first-win-${year}-${baseTimestamp}`,
      authorHandle: 'chartdata',
      authorName: 'chart data',
      authorAvatar: CHART_DATA_AVATAR,
      content: `.@${artistHandle} wins their first career ${config.awardShowName} award for ${firstWin.category} ('${firstWin.workTitle}').`,
      timestamp: 'Just now',
      likes: Math.floor(Math.random() * 32000) + 52000,
      retweets: Math.floor(Math.random() * 13000) + 17000,
      replies: 3400,
      views: (artist.stats.followers || 500000) * 10,
      isVerified: true,
      media: [firstWinCover, profilePic],
    });
  }

  // 3. Clean Sweep:
  // .@[artist] went [X] for [X] at the [Year] [Award Show], winning all categories they were nominated for tonight.
  // Media: profile pic + award show logo
  if (wins.length === totalNomsThisYear && totalNomsThisYear >= 2) {
    tweets.push({
      id: `chartdata-${config.awardShow.toLowerCase()}-clean-sweep-${year}-${baseTimestamp}`,
      authorHandle: 'chartdata',
      authorName: 'chart data',
      authorAvatar: CHART_DATA_AVATAR,
      content: `.@${artistHandle} went ${wins.length} for ${totalNomsThisYear} at the ${year} ${config.awardShowName}, winning all categories they were nominated for tonight.`,
      timestamp: 'Just now',
      likes: Math.floor(Math.random() * 36000) + 62000,
      retweets: Math.floor(Math.random() * 16000) + 21000,
      replies: 4200,
      views: (artist.stats.followers || 500000) * 12,
      isVerified: true,
      media: [profilePic, config.awardLogo],
    });
  }

  // 4. Big 4 / General Field Sweep (GRAMMYs):
  // .@[artist] sweeps Album of the Year, Record of the Year, Song of the Year, and Best New Artist at the [Year] #GRAMMYs.
  // Media: profile pic + award show logo
  if (config.awardShow === 'GRAMMYs') {
    const big4Matches = wins.filter(w => 
      w.category === 'Album of the Year' || 
      w.category === 'Record of the Year' || 
      w.category === 'Song of the Year' || 
      w.category === 'Best New Artist'
    );
    if (big4Matches.length >= 3) {
      tweets.push({
        id: `chartdata-grammys-big4-sweep-${year}-${baseTimestamp}`,
        authorHandle: 'chartdata',
        authorName: 'chart data',
        authorAvatar: CHART_DATA_AVATAR,
        content: `.@${artistHandle} sweeps Album of the Year, Record of the Year, Song of the Year, and Best New Artist at the ${year} #GRAMMYs.`,
        timestamp: 'Just now',
        likes: 88000,
        retweets: 34000,
        replies: 7200,
        views: (artist.stats.followers || 500000) * 16,
        isVerified: true,
        media: [profilePic, config.awardLogo],
      });
    }
  }

  // 5. Career Milestone (Screenshot 3 format):
  // [Artist] is now a [X]x #[Show] winner.
  // Media: profile pic + award show logo
  tweets.push({
    id: `chartdata-${config.awardShow.toLowerCase()}-milestone-${year}-${baseTimestamp}`,
    authorHandle: 'chartdata',
    authorName: 'chart data',
    authorAvatar: CHART_DATA_AVATAR,
    content: `${artist.name} is now a ${totalCareerWins}x #${config.hashtag} winner.`,
    timestamp: 'Just now',
    likes: Math.floor(Math.random() * 26000) + 42000,
    retweets: Math.floor(Math.random() * 9500) + 14500,
    replies: 2400,
    views: (artist.stats.followers || 500000) * 8,
    isVerified: true,
    media: [profilePic, config.awardLogo],
  });

  // Cumulative Total:
  // .@[artist] has now won a career total of [X] [Award Show] awards.
  // Media: profile pic + award show logo
  tweets.push({
    id: `chartdata-${config.awardShow.toLowerCase()}-total-career-${year}-${baseTimestamp}`,
    authorHandle: 'chartdata',
    authorName: 'chart data',
    authorAvatar: CHART_DATA_AVATAR,
    content: `.@${artistHandle} has now won a career total of ${totalCareerWins} ${config.awardShowName} awards.`,
    timestamp: 'Just now',
    likes: Math.floor(Math.random() * 19000) + 29000,
    retweets: Math.floor(Math.random() * 6500) + 9800,
    replies: 1650,
    views: (artist.stats.followers || 500000) * 6,
    isVerified: true,
    media: [profilePic, config.awardLogo],
  });

  // 6. Consecutive Year Wins:
  // .@[artist] wins [Category] at the [Award Show] for a second consecutive year.
  // Media: profile pic + award show logo
  const hadLastYearWin = priorHistory.some(h => (h.year === year - 1) && h.isWinner);
  if (hadLastYearWin && wins.length > 0) {
    const repeatCategory = wins[0].category;
    tweets.push({
      id: `chartdata-${config.awardShow.toLowerCase()}-consecutive-${year}-${baseTimestamp}`,
      authorHandle: 'chartdata',
      authorName: 'chart data',
      authorAvatar: CHART_DATA_AVATAR,
      content: `.@${artistHandle} wins ${repeatCategory} at the ${config.awardShowName} for a second consecutive year.`,
      timestamp: 'Just now',
      likes: Math.floor(Math.random() * 21000) + 33000,
      retweets: Math.floor(Math.random() * 7500) + 11500,
      replies: 1850,
      views: (artist.stats.followers || 500000) * 7,
      isVerified: true,
      media: [profilePic, config.awardLogo],
    });
  }

  return tweets;
}

/**
 * Generates official Pop Crave Grammy submission tweet posted the day after submitting:
 * Format:
 * [Artist Name]’s submissions for the [Year] #GRAMMYs:
 * 
 * • Category — ‘[Work]’
 * • Best New Artist
 */
export function generatePopCraveGrammySubmissionsTweet(params: {
  artist: ArtistProfile;
  targetGrammyYear: number;
  submissions: GrammySubmission[];
  totalDaysElapsed: number;
}): Tweet | null {
  const { artist, targetGrammyYear, submissions, totalDaysElapsed } = params;
  if (!submissions || submissions.length === 0) return null;

  // Filter only submissions for this target Grammy year
  const yearSubmissions = submissions.filter(s => s.year === targetGrammyYear);
  if (yearSubmissions.length === 0) return null;

  // Deduplicate by categoryId
  const uniqueSubmissionsMap = new Map<string, GrammySubmission>();
  yearSubmissions.forEach(s => {
    if (!uniqueSubmissionsMap.has(s.categoryId)) {
      uniqueSubmissionsMap.set(s.categoryId, s);
    }
  });
  const uniqueSubmissions = Array.from(uniqueSubmissionsMap.values());

  // Order categories to match GRAMMY_CATEGORIES official order
  const sortedSubmissions = uniqueSubmissions.sort((a, b) => {
    const idxA = GRAMMY_CATEGORIES.findIndex(c => c.id === a.categoryId);
    const idxB = GRAMMY_CATEGORIES.findIndex(c => c.id === b.categoryId);
    return (idxA >= 0 ? idxA : 999) - (idxB >= 0 ? idxB : 999);
  });

  const lines: string[] = [];
  const mediaList: string[] = [];
  if (artist.profilePic) {
    mediaList.push(artist.profilePic);
  }

  sortedSubmissions.forEach(sub => {
    const cat = GRAMMY_CATEGORIES.find(c => c.id === sub.categoryId);
    const catName = cat?.name || sub.categoryId;

    if (sub.categoryId === 'bna' || cat?.type === 'Artist') {
      // Best New Artist is submitting yourself (no project title)
      lines.push(`• ${catName}`);
    } else {
      let workTitle = sub.workId;
      if (cat?.type === 'Album') {
        workTitle = sub.workId;
        const albumSong = (artist.songs || []).find(s => s.projectTitle?.toLowerCase() === sub.workId.toLowerCase());
        if (albumSong?.coverArt && !mediaList.includes(albumSong.coverArt)) {
          mediaList.push(albumSong.coverArt);
        }
      } else {
        const song = (artist.songs || []).find(s => s.id === sub.workId || s.title?.toLowerCase() === sub.workId.toLowerCase());
        const video = (artist.youtubeVideos || []).find(v => v.id === sub.workId || v.songId === sub.workId);
        if (cat?.id === 'music_video' && video) {
          workTitle = video.title;
          if (video.thumbnail && !mediaList.includes(video.thumbnail)) {
            mediaList.push(video.thumbnail);
          }
        } else if (song) {
          workTitle = song.title;
          const cover = song.originalCoverArt || song.coverArt;
          if (cover && !mediaList.includes(cover)) {
            mediaList.push(cover);
          }
        }
      }

      lines.push(`• ${catName} — ‘${workTitle}’`);
    }
  });

  if (lines.length === 0) return null;

  const content = `${artist.name}’s submissions for the ${targetGrammyYear} #GRAMMYs:\n\n${lines.join('\n')}`;
  const likes = Math.floor(Math.random() * 25000) + 38000;
  const retweets = Math.floor(Math.random() * 8000) + 9500;
  const replies = Math.floor(Math.random() * 1200) + 1400;
  const views = (artist.stats?.followers || 500000) * 6;
  const profilePic = artist.profilePic || POP_BASE_AVATAR;

  return {
    id: `popcrave-grammy-submissions-${targetGrammyYear}-${totalDaysElapsed}`,
    authorHandle: 'PopCrave',
    authorName: 'Pop Crave',
    authorAvatar: POP_CRAVE_AVATAR,
    content,
    timestamp: 'Just now',
    likes,
    retweets,
    replies,
    views,
    isVerified: true,
    media: [profilePic, GRAMMY_SUBMISSION_POSTER],
  };
}
