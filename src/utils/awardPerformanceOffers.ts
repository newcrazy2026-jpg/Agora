import {
  ArtistProfile,
  AwardPerformanceOffer,
  Email,
  Song,
  Tweet,
} from '../../types';
import {
  AMA_LOGO,
  BBMA_LOGO,
  BRIT_LOGO,
  CHART_DATA_AVATAR,
  GOLDEN_DISC_LOGO,
  GRAMMY_LOGO,
  MAMA_LOGO,
  MONTHS,
  POP_BASE_AVATAR,
  VMA_LOGO,
} from '../../constants';

export type AwardShowKey = AwardPerformanceOffer['awardShow'];

export interface AwardShowMeta {
  key: AwardShowKey;
  awardShowName: string;
  shortName: string;
  sender: string;
  venue: string;
  viewers: string;
  logo: string;
  accentFrom: string;
  accentTo: string;
  hashtag: string;
}

export const AWARD_SHOW_METADATA: Record<AwardShowKey, AwardShowMeta> = {
  Grammys: {
    key: 'Grammys',
    awardShowName: 'Annual GRAMMY Awards',
    shortName: 'GRAMMYs',
    sender: 'The Recording Academy Live Production',
    venue: 'Crypto.com Arena · Los Angeles',
    viewers: '55M+ Global Viewers',
    logo: GRAMMY_LOGO,
    accentFrom: 'from-amber-500/20',
    accentTo: 'to-yellow-900/20',
    hashtag: 'GRAMMYs',
  },
  VMAs: {
    key: 'VMAs',
    awardShowName: 'MTV Video Music Awards',
    shortName: 'MTV VMAs',
    sender: 'MTV Live Telecast Committee',
    venue: 'UBS Arena · New York',
    viewers: '38M+ Global Viewers',
    logo: VMA_LOGO,
    accentFrom: 'from-fuchsia-500/20',
    accentTo: 'to-pink-900/20',
    hashtag: 'VMAs',
  },
  BBMAs: {
    key: 'BBMAs',
    awardShowName: 'Billboard Music Awards',
    shortName: 'BBMAs',
    sender: 'Dick Clark Productions & Billboard',
    venue: 'MGM Grand Garden · Las Vegas',
    viewers: '32M+ Global Viewers',
    logo: BBMA_LOGO,
    accentFrom: 'from-sky-500/20',
    accentTo: 'to-blue-900/20',
    hashtag: 'BBMAs',
  },
  AMAs: {
    key: 'AMAs',
    awardShowName: 'American Music Awards',
    shortName: 'AMAs',
    sender: 'AMAs Executive Broadcast Team',
    venue: 'Fontainebleau · Las Vegas',
    viewers: '34M+ Global Viewers',
    logo: AMA_LOGO,
    accentFrom: 'from-amber-400/20',
    accentTo: 'to-rose-900/20',
    hashtag: 'AMAs',
  },
  BRITs: {
    key: 'BRITs',
    awardShowName: 'BRIT Awards',
    shortName: 'BRITs',
    sender: 'British Phonographic Industry (BPI)',
    venue: 'The O2 Arena · London',
    viewers: '28M+ Global Viewers',
    logo: BRIT_LOGO,
    accentFrom: 'from-red-500/20',
    accentTo: 'to-indigo-900/20',
    hashtag: 'BRITs',
  },
  MAMA: {
    key: 'MAMA',
    awardShowName: 'Mnet Asian Music Awards (MAMA)',
    shortName: 'MAMA',
    sender: 'MAMA Executive Production Team (CJ ENM)',
    venue: 'Kyocera Dome · Osaka',
    viewers: '45M+ Global Viewers',
    logo: MAMA_LOGO,
    accentFrom: 'from-purple-500/20',
    accentTo: 'to-fuchsia-900/20',
    hashtag: 'MAMA',
  },
  'Golden Disc': {
    key: 'Golden Disc',
    awardShowName: 'Golden Disc Awards',
    shortName: 'Golden Disc',
    sender: 'Golden Disc Awards Committee',
    venue: 'Gocheok Sky Dome · Seoul',
    viewers: '30M+ Global Viewers',
    logo: GOLDEN_DISC_LOGO,
    accentFrom: 'from-yellow-500/20',
    accentTo: 'to-amber-900/20',
    hashtag: 'GoldenDiscAwards',
  },
};

export interface GenericNominationRecord {
  id: string;
  year: number;
  category: string;
  workTitle: string;
  isWinner?: boolean;
  coverArt?: string | null;
}

export function getNominationsForAwardShow(
  artist: ArtistProfile,
  show: AwardShowKey
): {
  activeYear: number | null;
  ceremonyCompleted: boolean;
  nominations: GenericNominationRecord[];
  allHistory: GenericNominationRecord[];
} {
  let history: GenericNominationRecord[] = [];
  let completedYear: number | undefined;

  switch (show) {
    case 'Grammys':
      history = artist.grammyHistory || [];
      completedYear = artist.grammyCeremonyCompletedYear;
      break;
    case 'VMAs':
      history = artist.vmaHistory || [];
      completedYear = artist.vmaCeremonyCompletedYear;
      break;
    case 'BBMAs':
      history = artist.bbmaHistory || [];
      completedYear = artist.bbmaCeremonyCompletedYear;
      break;
    case 'AMAs':
      history = artist.amaHistory || [];
      completedYear = artist.amaCeremonyCompletedYear;
      break;
    case 'BRITs':
      history = artist.britHistory || [];
      completedYear = artist.britCeremonyCompletedYear;
      break;
    case 'MAMA':
      history = artist.mamaHistory || [];
      completedYear = artist.mamaCeremonyCompletedYear;
      break;
    case 'Golden Disc':
      history = artist.goldenDiscHistory || [];
      completedYear = artist.goldenDiscCeremonyCompletedYear;
      break;
    default:
      history = [];
      completedYear = undefined;
      break;
  }

  if (!history || history.length === 0) {
    return {
      activeYear: null,
      ceremonyCompleted: false,
      nominations: [],
      allHistory: [],
    };
  }

  // Prefer the most recent year that has nominations
  const years = Array.from(new Set(history.map((h) => h.year))).sort((a, b) => b - a);
  // Look for currentYear or uncompleted year first
  const candidateYear =
    years.find((y) => y >= (artist.currentYear || 2026) && completedYear !== y) ||
    years.find((y) => completedYear !== y) ||
    years[0];

  const nomsForYear = history.filter((h) => h.year === candidateYear);
  const ceremonyCompleted = completedYear === candidateYear;

  return {
    activeYear: candidateYear ?? null,
    ceremonyCompleted,
    nominations: nomsForYear,
    allHistory: history,
  };
}

export function canArtistPerformAtAwardOffer(
  artist: ArtistProfile,
  offer: AwardPerformanceOffer
): { eligible: boolean; nominations: GenericNominationRecord[] } {
  const { allHistory } = getNominationsForAwardShow(artist, offer.awardShow);
  if (allHistory.length === 0) {
    return { eligible: false, nominations: [] };
  }
  if (offer.year) {
    const yearMatches = allHistory.filter((n) => n.year === offer.year);
    if (yearMatches.length > 0) {
      return { eligible: true, nominations: yearMatches };
    }
  }
  return { eligible: true, nominations: allHistory };
}

export function syncAwardPerformanceOffers(artist: ArtistProfile): {
  emails: Email[];
  changed: boolean;
} {
  const currentEmails = artist.emails || [];
  let changed = false;

  // 1. Remove any stale un-nominated pending award offers (e.g. legacy starter MAMA offer when artist has 0 noms)
  const filteredEmails = currentEmails.filter((email) => {
    if (email.type !== 'award_performance_offer' || !email.awardPerformanceOffer) {
      return true;
    }
    const offer = email.awardPerformanceOffer;
    if (offer.status === 'completed' || offer.status === 'declined') {
      return true;
    }
    const { eligible } = canArtistPerformAtAwardOffer(artist, offer);
    if (!eligible) {
      changed = true;
      return false;
    }
    return true;
  });

  // 2. For every award show where the artist has >= 1 active nomination, ensure an invite exists
  const updatedEmails = [...filteredEmails];
  const dateStr = `${MONTHS[artist.currentMonth || 0]} ${artist.currentDay || 1}, ${
    artist.currentYear || 2026
  }`;
  const followers = artist.stats?.followers || 0;

  (Object.keys(AWARD_SHOW_METADATA) as AwardShowKey[]).forEach((showKey) => {
    const meta = AWARD_SHOW_METADATA[showKey];
    const { activeYear, ceremonyCompleted, nominations } = getNominationsForAwardShow(
      artist,
      showKey
    );

    if (nominations.length < 1 || !activeYear || ceremonyCompleted) {
      return;
    }

    const alreadyExists = updatedEmails.some(
      (e) =>
        e.type === 'award_performance_offer' &&
        e.awardPerformanceOffer?.awardShow === showKey &&
        (e.awardPerformanceOffer?.year === activeYear || !e.awardPerformanceOffer?.year)
    );
    if (alreadyExists) return;

    const slot: AwardPerformanceOffer['slot'] =
      nominations.length >= 4 || followers >= 5000000
        ? 'Headline Finale'
        : nominations.length >= 2 || followers >= 1000000
        ? 'Medley Spotlight'
        : 'Opening Act';

    const nominatedCategories = Array.from(new Set(nominations.map((n) => n.category)));
    const nominatedWorks = Array.from(
      new Set(nominations.map((n) => n.workTitle).filter(Boolean))
    );

    const newOffer: AwardPerformanceOffer = {
      id: `award-offer-${showKey.toLowerCase().replace(/\s+/g, '-')}-${activeYear}`,
      awardShow: showKey,
      awardShowName: meta.awardShowName,
      awardLogo: meta.logo,
      slot,
      status: 'pending',
      dateStr,
      year: activeYear,
      nominationsCount: nominations.length,
      nominatedWorks,
      nominatedCategories,
    };

    const nomSummaryText = nominatedCategories
      .slice(0, 4)
      .map((cat) => `• ${cat}`)
      .join('\n');

    const inviteEmail: Email = {
      id: `email-award-perf-${showKey.toLowerCase().replace(/\s+/g, '-')}-${activeYear}`,
      sender: meta.sender,
      senderAvatar: '🏆',
      subject: `OFFICIAL PERFORMANCE INVITE: ${activeYear} ${meta.awardShowName}`,
      content: `Dear ${artist.name},\n\nCongratulations on earning ${nominations.length} official nomination${
        nominations.length === 1 ? '' : 's'
      } at the ${activeYear} ${meta.awardShowName}!\n\nRecognized Categories:\n${nomSummaryText}\n\nAs an official ${activeYear} nominee, we are thrilled to invite you to perform live on our global telecast (${meta.viewers}) from ${meta.venue}.\n\nOffered Slot: ${slot}\nSetlist Allowance: Pick 1 to 4 songs from your catalog.\n\nConfirm your 1–4 song setlist and stage production package below to lock your broadcast slot.`,
      dateStr,
      isRead: false,
      type: 'award_performance_offer',
      awardPerformanceOffer: newOffer,
      timestamp: Date.now(),
    };

    updatedEmails.unshift(inviteEmail);
    changed = true;
  });

  return { emails: updatedEmails, changed };
}

export function generateChartDataAwardPerformanceTweet(params: {
  artist: ArtistProfile;
  offer: AwardPerformanceOffer;
  chosenSongs: Song[];
}): Tweet {
  const { artist, offer, chosenSongs } = params;
  const meta = AWARD_SHOW_METADATA[offer.awardShow];
  const year = offer.year || artist.currentYear || 2026;
  const profilePic = artist.profilePic || POP_BASE_AVATAR;
  const awardLogo = offer.awardLogo || meta?.logo || '';

  const songTitlesList = chosenSongs.map((s) => `"${s.title}"`);
  const formattedSongs =
    songTitlesList.length === 1
      ? songTitlesList[0]
      : songTitlesList.length === 2
      ? `${songTitlesList[0]} and ${songTitlesList[1]}`
      : `${songTitlesList.slice(0, -1).join(', ')}, and ${
          songTitlesList[songTitlesList.length - 1]
        }`;

  const content =
    chosenSongs.length === 1
      ? `🚨 ${artist.name} is set to perform ${formattedSongs} at the ${year} ${offer.awardShowName}.`
      : `🚨 ${artist.name} is set to perform a ${chosenSongs.length}-song medley featuring ${formattedSongs} at the ${year} ${offer.awardShowName}.`;

  const followers = artist.stats?.twitterFollowers || artist.stats?.followers || 100000;
  const engagementBase = Math.max(18000, Math.floor(followers * 0.045));

  return {
    id: `chartdata-award-perf-${offer.awardShow.toLowerCase().replace(/\s+/g, '-')}-${year}-${Date.now()}`,
    authorHandle: 'chartdata',
    authorName: 'chart data',
    authorAvatar: CHART_DATA_AVATAR,
    content,
    timestamp: 'Just now',
    likes: engagementBase + Math.floor(Math.random() * 14000),
    retweets: Math.floor(engagementBase * 0.28) + Math.floor(Math.random() * 4500),
    replies: Math.floor(engagementBase * 0.06) + Math.floor(Math.random() * 900),
    views: engagementBase * 28,
    isVerified: true,
    media: [profilePic, awardLogo].filter(Boolean) as string[],
    headerMedia: awardLogo || profilePic,
  };
}
