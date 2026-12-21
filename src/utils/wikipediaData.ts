import {
  ArtistProfile,
  Song,
  ReleaseType,
  GroupMemberProfile,
  Tour,
  ConcertFilm,
  FestivalPerformance,
  CompletedFilm,
  YouTubeVideo,
  SyncPlacement,
} from '../../types';
import { MONTHS } from '../../constants';
import {
  getArtistNamesList,
  matchPlayerSongEntry,
  matchPlayerAlbumEntry,
  cleanTitleForMatching,
  matchesGenreFilter,
} from './chartFilterUtils';

export interface WikiChartPeak {
  peak: number;
  weeks: number;
  debutDate: string;
  peakDate: string;
}

export interface WikiAlbumEntry {
  id: string;
  title: string;
  cleanTitle: string;
  releaseType: ReleaseType;
  category: 'studio' | 'ep' | 'mixtape' | 'live' | 'compilation' | 'collab';
  releaseDateStr: string;
  releaseYear: number;
  sortKey: number;
  label: string;
  formats: string;
  coverArt: string | null;
  songs: Song[];
  totalStreams: number;
  pureSales: number;
  firstWeekSales: number;
  firstWeekStreams: number;
  riaaCert: string | null;
  bpiCert: string | null;
  deluxeEditions: {
    title: string;
    releaseType: ReleaseType;
    releaseDateStr: string;
    extraTracksCount: number;
  }[];
  peaks: {
    us: WikiChartPeak | null;
    usGenre: WikiChartPeak | null;
    can: WikiChartPeak | null;
    uk: WikiChartPeak | null;
    kor: WikiChartPeak | null;
  };
  pitchforkScore: string | null;
  pitchforkBnm: boolean;
  isCollabAlbum: boolean;
  collabArtists: string[];
}

export interface WikiSingleEntry {
  id: string;
  title: string;
  artistCredit: string;
  year: number;
  releaseDateStr: string;
  sortKey: number;
  albumTitle: string | null;
  coverArt: string | null;
  featuredArtists: string[];
  streams: number;
  sales: number;
  riaaCert: string | null;
  bpiCert: string | null;
  peaks: {
    us: WikiChartPeak | null;
    usGenre: WikiChartPeak | null;
    can: WikiChartPeak | null;
    uk: WikiChartPeak | null;
    kor: WikiChartPeak | null;
    global: WikiChartPeak | null;
  };
  category: 'lead' | 'featured' | 'promotional' | 'other_charted';
}

export interface WikiGuestEntry {
  id: string;
  title: string;
  year: number;
  otherArtists: string;
  albumOrProject: string;
  note: string;
}

export interface WikiMusicVideoEntry {
  id: string;
  title: string;
  year: number;
  dateStr: string;
  sortKey: number;
  director: string;
  type: string;
  views: number;
  thumbnail: string | null;
  isVevo: boolean;
}

export interface WikiAwardEntry {
  id: string;
  year: number;
  awardShow: string;
  category: string;
  workTitle: string;
  result: 'Won' | 'Nominated';
}

export interface WikiCareerEra {
  id: string;
  yearRange: string;
  heading: string;
  paragraphs: string[];
}

export interface WikiReference {
  id: string;
  index: number;
  publication: string;
  title: string;
  date: string;
}

export interface WikiNote {
  letter: string;
  text: string;
}

export interface WikiSubjectOption {
  id: string; // 'main' or member.id
  name: string;
  roleLabel: string;
  photo: string | null;
  isGroup: boolean;
}

export interface WikipediaPageData {
  subjectId: string;
  isGroup: boolean;
  isMemberPage: boolean;
  subjectName: string;
  birthOrLegalName?: string;
  stageName?: string;
  age: number;
  origin: string;
  birthDateStr?: string;
  yearsActive: string;
  genres: string[];
  occupations: string[];
  instruments: string[];
  labels: string[];
  photo: string | null;
  memberStatus?: string;
  memberRole?: string;
  groupName: string;
  membersList: {
    id: string;
    name: string;
    role?: string;
    status: 'Active' | 'Hiatus' | 'Left';
  }[];
  summaryCounts: {
    studioAlbums: number;
    deluxeEditions: number;
    eps: number;
    mixtapes: number;
    liveAlbums: number;
    compilationAlbums: number;
    collabAlbums: number;
    leadSingles: number;
    featuredSingles: number;
    promoSingles: number;
    otherChartedSongs: number;
    musicVideos: number;
    concertFilms: number;
    totalStreams: number;
    totalSales: number;
    monthlyListeners: number;
    no1Hot100: number;
    top10Hot100: number;
    no1Bb200: number;
    no1UkSingles: number;
    no1UkAlbums: number;
    awardsWon: number;
    awardsNominated: number;
    grammysWon: number;
    riaaCertifiedCount: number;
    totalCertifiedUnits: number;
  };
  usGenreChartLabel: string;
  leadBioParagraphs: string[];
  earlyLifeParagraphs: string[];
  careerEras: WikiCareerEra[];
  artistryParagraphs: string[];
  discographyLeadParagraphs: string[];
  studioAlbums: WikiAlbumEntry[];
  eps: WikiAlbumEntry[];
  mixtapes: WikiAlbumEntry[];
  liveAlbums: WikiAlbumEntry[];
  compilationAlbums: WikiAlbumEntry[];
  collabAlbums: WikiAlbumEntry[];
  leadSingles: WikiSingleEntry[];
  featuredSingles: WikiSingleEntry[];
  promotionalSingles: WikiSingleEntry[];
  otherChartedSongs: WikiSingleEntry[];
  guestAppearances: WikiGuestEntry[];
  musicVideos: WikiMusicVideoEntry[];
  concertFilms: ConcertFilm[];
  tours: Tour[];
  festivals: FestivalPerformance[];
  films: CompletedFilm[];
  syncPlacements: SyncPlacement[];
  awards: WikiAwardEntry[];
  references: WikiReference[];
  notes: WikiNote[];
}

const formatDateObj = (d?: { day: number; month: number; year: number } | null): string => {
  if (!d || typeof d.year !== 'number') return 'Unknown';
  const mName = MONTHS[d.month] || 'January';
  return `${mName} ${d.day || 1}, ${d.year}`;
};

const dateSortKey = (d?: { day: number; month: number; year: number } | null, fallbackYear = 2024): number => {
  if (!d || typeof d.year !== 'number') return fallbackYear * 10000;
  return d.year * 10000 + (d.month || 0) * 100 + (d.day || 1);
};

export const formatCompactNumber = (num: number): string => {
  if (!num || num <= 0) return '0';
  if (num >= 1_000_000_000) return `${(num / 1_000_000_000).toFixed(2).replace(/\.00$/, '')} billion`;
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(2).replace(/\.00$/, '')} million`;
  return num.toLocaleString();
};

const formatRiaaCert = (units: number): string | null => {
  if (units >= 10_000_000) {
    const mult = Math.floor(units / 10_000_000);
    return mult > 1 ? `${mult}× Diamond` : 'Diamond';
  }
  if (units >= 1_000_000) {
    const mult = Math.floor(units / 1_000_000);
    return mult > 1 ? `${mult}× Platinum` : 'Platinum';
  }
  if (units >= 500_000) return 'Gold';
  return null;
};

const formatBpiCert = (units: number): string | null => {
  if (units >= 600_000) {
    const mult = Math.floor(units / 600_000);
    return mult > 1 ? `${mult}× Platinum` : 'Platinum';
  }
  if (units >= 400_000) return 'Gold';
  if (units >= 200_000) return 'Silver';
  return null;
};

const computeSongTerritoryUnits = (songs: Song[], isUk: boolean): number => {
  const totalStreams = songs.reduce((sum, s) => {
    const raw =
      (s.streams || 0) +
      (s.appleMusicStreams || 0) +
      (s.youtubeMusicStreams || 0) +
      (s.amazonMusicStreams || 0) +
      (s.soundCloudStreams || 0);
    return sum + raw * (isUk ? 0.14 : 0.27);
  }, 0);

  const totalSales = songs.reduce((sum, s) => {
    const sSales = isUk
      ? s.dailyUkSalesGains?.reduce((a, b) => a + b, 0) || Math.floor((s.sales || 0) * 0.14)
      : s.dailyUsaSalesGains?.reduce((a, b) => a + b, 0) || Math.floor((s.sales || 0) * 0.27);
    const sItunes = isUk
      ? Math.floor((s.itunesSales || 0) * 0.14)
      : Math.floor((s.itunesSales || 0) * 0.27);
    return sum + sSales + sItunes;
  }, 0);

  return totalSales + Math.floor(totalStreams / 1500);
};

const computePitchforkForProject = (songs: Song[], projectTitle: string, releaseType: ReleaseType): { score: string; isBnm: boolean } => {
  const trackCount = songs.length > 0 ? songs.length : 10;
  let cohesionBonus = 0;
  if (releaseType === ReleaseType.ALBUM || releaseType === ReleaseType.DELUXE || releaseType === ReleaseType.RE_UP) {
    if (trackCount >= 8 && trackCount <= 14) cohesionBonus = 1.3;
    else if (trackCount >= 15 && trackCount <= 18) cohesionBonus = 0.3;
    else if (trackCount >= 19 && trackCount <= 24) cohesionBonus = -1.4;
    else if (trackCount >= 25) cohesionBonus = -2.6;
    else cohesionBonus = -0.4;
  } else {
    if (trackCount >= 4 && trackCount <= 7) cohesionBonus = 0.8;
    else if (trackCount >= 8) cohesionBonus = -0.6;
    else cohesionBonus = 0.2;
  }

  let lyricScoreSum = 0;
  let prodScoreSum = 0;
  let studioScoreSum = 0;
  songs.forEach(ps => {
    if (ps.lyricDepth === 'Deep / Conceptual') lyricScoreSum += 1.5;
    else if (ps.lyricDepth === 'Standard Pop / Story') lyricScoreSum += 0.5;
    else if (ps.lyricDepth === 'Simple / Repetitive') lyricScoreSum -= 1.0;
    else lyricScoreSum += 0.3;

    if (ps.productionTier === 'Masterclass / Legendary Producer') prodScoreSum += 1.6;
    else if (ps.productionTier === 'Industry Pro / Polished') prodScoreSum += 0.6;
    else if (ps.productionTier === 'DIY / Rough Demo') prodScoreSum -= 1.0;
    else prodScoreSum += 0.3;

    if (ps.studioTier === 'Top Tier Studio ($5,000)') studioScoreSum += 0.5;
    else if (ps.studioTier === 'Indie Studio ($1,200)') studioScoreSum += 0.1;
    else if (ps.studioTier === 'Home Studio ($250)') studioScoreSum -= 0.4;
  });

  const denom = Math.max(1, songs.length);
  const seedVal = (projectTitle || 'project').split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const seedVariance = ((seedVal % 15) - 7) / 10;
  const raw = 5.2 + seedVariance + cohesionBonus + lyricScoreSum / denom + prodScoreSum / denom + studioScoreSum / denom;
  const clamped = Math.min(10.0, Math.max(1.5, raw));
  return {
    score: clamped.toFixed(1),
    isBnm: clamped >= 8.4,
  };
};

const getChartPeakMapForSongs = (
  history: any[] | undefined,
  songs: Song[],
  artistNamesList: string[]
): Map<string, WikiChartPeak> => {
  const map = new Map<string, WikiChartPeak>();
  (history || []).forEach(week => {
    if (!week || !Array.isArray(week.entries) || !week.weekDate) return;
    week.entries.forEach((entry: any) => {
      const matched = matchPlayerSongEntry(entry, songs, artistNamesList);
      if (!matched) return;
      const rank = Number(entry.rank) || 100;
      const existing = map.get(matched.id);
      if (!existing) {
        map.set(matched.id, {
          peak: rank,
          weeks: 1,
          debutDate: week.weekDate,
          peakDate: week.weekDate,
        });
      } else {
        existing.weeks += 1;
        if (rank < existing.peak) {
          existing.peak = rank;
          existing.peakDate = week.weekDate;
        }
      }
    });
  });
  return map;
};

const getChartPeakMapForAlbums = (
  history: any[] | undefined,
  albumsMeta: { title: string; cleanTitle: string; coverArt: string | null }[],
  artistNamesList: string[]
): Map<string, WikiChartPeak> => {
  const map = new Map<string, WikiChartPeak>();
  (history || []).forEach(week => {
    if (!week || !Array.isArray(week.entries) || !week.weekDate) return;
    week.entries.forEach((entry: any) => {
      const matched = matchPlayerAlbumEntry(entry, albumsMeta, artistNamesList);
      if (!matched) return;
      const rank = Number(entry.rank) || 200;
      const existing = map.get(matched.cleanTitle);
      if (!existing) {
        map.set(matched.cleanTitle, {
          peak: rank,
          weeks: 1,
          debutDate: week.weekDate,
          peakDate: week.weekDate,
        });
      } else {
        existing.weeks += 1;
        if (rank < existing.peak) {
          existing.peak = rank;
          existing.peakDate = week.weekDate;
        }
      }
    });
  });
  return map;
};

export const getWikipediaSubjectOptions = (rootArtist: ArtistProfile): WikiSubjectOption[] => {
  const isGroup = Boolean(rootArtist.groupMembers && rootArtist.groupMembers.length > 0) ||
    (rootArtist.groupType && rootArtist.groupType !== 'Solo');
  const options: WikiSubjectOption[] = [
    {
      id: 'main',
      name: rootArtist.name,
      roleLabel: isGroup ? (rootArtist.groupType || 'Group') : 'Solo Artist',
      photo: rootArtist.profilePic,
      isGroup,
    },
  ];
  if (Array.isArray(rootArtist.groupMembers)) {
    rootArtist.groupMembers.forEach(m => {
      if (!m || !m.name) return;
      options.push({
        id: m.id,
        name: m.name,
        roleLabel: m.role || 'Member',
        photo: m.avatar,
        isGroup: false,
      });
    });
  }
  return options;
};

const categorizeAlbumType = (rt: ReleaseType, isCollab?: boolean): WikiAlbumEntry['category'] => {
  if (rt === ReleaseType.EP) return 'ep';
  if (rt === ReleaseType.MIXTAPE) return 'mixtape';
  if (rt === ReleaseType.LIVE_ALBUM) return 'live';
  if (rt === ReleaseType.COMPILATION) return 'compilation';
  if (rt === ReleaseType.COLLAB_ALBUM || isCollab) return 'collab';
  return 'studio';
};

export const buildWikipediaPageData = (
  rootArtist: ArtistProfile,
  subjectId: string = 'main'
): WikipediaPageData => {
  const membersList: GroupMemberProfile[] = Array.isArray(rootArtist.groupMembers)
    ? rootArtist.groupMembers.filter(Boolean)
    : [];
  const hasGroup = membersList.length > 0 || (rootArtist.groupType && rootArtist.groupType !== 'Solo');
  const activeMember = subjectId !== 'main' ? membersList.find(m => m.id === subjectId) || null : null;
  const isMemberPage = Boolean(activeMember);
  const isGroup = !isMemberPage && Boolean(hasGroup);

  const memberIds = new Set(membersList.map(m => m.id).filter(Boolean));
  const memberNamesLower = new Set(membersList.map(m => m.name.toLowerCase().trim()));

  // Filter catalog cleanly per subject (matches HomeScreen effectiveArtist semantics)
  const allSongs = (rootArtist.songs || []).filter(Boolean);
  const subjectSongs = isMemberPage && activeMember
    ? allSongs.filter(
        s => s.memberId === activeMember.id || (s.artistName && s.artistName.toLowerCase().trim() === activeMember.name.toLowerCase().trim())
      )
    : hasGroup
    ? allSongs.filter(
        s =>
          !s.memberId &&
          (!s.artistName ||
            s.artistName.toLowerCase().trim() === rootArtist.name.toLowerCase().trim() ||
            !memberNamesLower.has(s.artistName.toLowerCase().trim()))
      )
    : allSongs;

  const releasedSongs = subjectSongs.filter(
    s =>
      s.status === 'Released' ||
      (s.releaseDate && typeof s.releaseDate.year === 'number' && s.streams > 0) ||
      s.streams > 0 ||
      s.sales > 0
  );

  const soloSongIds = new Set(
    allSongs
      .filter(s => s.memberId || (s.artistName && memberNamesLower.has(s.artistName.toLowerCase().trim())))
      .map(s => s.id)
  );
  const subjectSongIds = new Set(subjectSongs.map(s => s.id));
  const subjectSongTitlesLower = new Set(subjectSongs.map(s => s.title.toLowerCase().trim()));

  const subjectName = isMemberPage && activeMember ? activeMember.name : rootArtist.name;
  const artistNamesList = isMemberPage && activeMember
    ? [activeMember.name.toLowerCase().trim()]
    : getArtistNamesList(rootArtist);

  // Determine relevant Billboard genre chart label
  const genreStr = String(rootArtist.mainGenre || 'Pop');
  let usGenreChartLabel = 'US Genre';
  let genreHistoryKey: 'rap' | 'country' | 'alt' | null = null;
  if (matchesGenreFilter(genreStr, 'Rap')) {
    usGenreChartLabel = 'US R&B/HH';
    genreHistoryKey = 'rap';
  } else if (matchesGenreFilter(genreStr, 'Country')) {
    usGenreChartLabel = 'US Country';
    genreHistoryKey = 'country';
  } else if (matchesGenreFilter(genreStr, 'Alternative')) {
    usGenreChartLabel = 'US Alt';
    genreHistoryKey = 'alt';
  }

  // 1. Group Released Projects (Albums, EPs, Mixtapes, Live, Compilations, Collab, Deluxe/Re-Up)
  const projectMap = new Map<
    string,
    {
      title: string;
      cleanTitle: string;
      songs: Song[];
      deluxes: { title: string; releaseType: ReleaseType; releaseDateStr: string; extraTracksCount: number }[];
      primaryReleaseType: ReleaseType;
    }
  >();

  const projectReleaseTypes = new Set<ReleaseType>([
    ReleaseType.ALBUM,
    ReleaseType.EP,
    ReleaseType.MIXTAPE,
    ReleaseType.LIVE_ALBUM,
    ReleaseType.COMPILATION,
    ReleaseType.COLLAB_ALBUM,
    ReleaseType.DELUXE,
    ReleaseType.RE_UP,
  ]);

  releasedSongs.forEach(s => {
    const rt = s.releaseType || ReleaseType.SINGLE;
    if (!projectReleaseTypes.has(rt) && !s.projectTitle) return;
    // Album Singles also belong to their parent album tracklist if projectTitle matches an album!
    if (rt === ReleaseType.SINGLE && !s.projectTitle) return;
    if (rt === ReleaseType.ALBUM_SINGLE && !s.projectTitle) return;

    const rawTitle = (s.projectTitle || s.title || 'Untitled Project').trim();
    const clean = cleanTitleForMatching(rawTitle);
    if (!clean) return;

    const isDeluxeVariant =
      rt === ReleaseType.DELUXE ||
      rt === ReleaseType.RE_UP ||
      /\((?:deluxe|re-up|deluxe edition)\)/i.test(rawTitle);

    let bucket = projectMap.get(clean);
    if (!bucket) {
      bucket = {
        title: rawTitle.replace(/\s*\((?:deluxe|re-up|deluxe edition)\)/gi, '').trim() || rawTitle,
        cleanTitle: clean,
        songs: [],
        deluxes: [],
        primaryReleaseType:
          rt === ReleaseType.DELUXE || rt === ReleaseType.RE_UP ? ReleaseType.ALBUM : rt,
      };
      projectMap.set(clean, bucket);
    }

    if (rt !== ReleaseType.SINGLE && rt !== ReleaseType.ALBUM_SINGLE && !isDeluxeVariant) {
      if (
        bucket.primaryReleaseType === ReleaseType.SINGLE ||
        bucket.primaryReleaseType === ReleaseType.ALBUM_SINGLE
      ) {
        bucket.primaryReleaseType = rt;
      }
    }

    if (isDeluxeVariant) {
      const existingDel = bucket.deluxes.find(d => d.title.toLowerCase() === rawTitle.toLowerCase());
      if (!existingDel) {
        bucket.deluxes.push({
          title: rawTitle,
          releaseType: rt,
          releaseDateStr: formatDateObj(s.releaseDate),
          extraTracksCount: 1,
        });
      } else {
        existingDel.extraTracksCount += 1;
      }
    }

    if (!bucket.songs.some(existing => existing.id === s.id)) {
      bucket.songs.push(s);
    }
  });

  // Only keep real projects (exclude lone singles that had a stray projectTitle without any album/EP track unless it's explicitly in artist.albums)
  const validAlbumsSet = new Set((rootArtist.albums || []).map(a => cleanTitleForMatching(a)));
  const projectEntriesRaw = Array.from(projectMap.values()).filter(p => {
    const hasProjectTrack = p.songs.some(s => s.releaseType && projectReleaseTypes.has(s.releaseType));
    return hasProjectTrack || validAlbumsSet.has(p.cleanTitle);
  });

  const albumsMeta = projectEntriesRaw.map(p => ({
    title: p.title,
    cleanTitle: p.cleanTitle,
    coverArt: p.songs.find(s => s.coverArt || s.originalCoverArt)?.coverArt || p.songs[0]?.originalCoverArt || null,
  }));

  // Album chart peak maps
  const bb200Map = getChartPeakMapForAlbums(rootArtist.billboard200History, albumsMeta, artistNamesList);
  const canAlbumsMap = getChartPeakMapForAlbums(rootArtist.canadianAlbumsHistory, albumsMeta, artistNamesList);
  const ukAlbumsMap = getChartPeakMapForAlbums(rootArtist.ukAlbumsHistory, albumsMeta, artistNamesList);
  const korAlbumsMap = getChartPeakMapForAlbums(rootArtist.circleAlbumHistory, albumsMeta, artistNamesList);
  const genreAlbumsHistory =
    genreHistoryKey === 'rap'
      ? rootArtist.billboardRap200History
      : genreHistoryKey === 'country'
      ? rootArtist.billboardCountry200History
      : genreHistoryKey === 'alt'
      ? rootArtist.billboardAlternative200History
      : undefined;
  const genreAlbumsMap = getChartPeakMapForAlbums(genreAlbumsHistory, albumsMeta, artistNamesList);

  const allAlbumEntries: WikiAlbumEntry[] = projectEntriesRaw
    .map(p => {
      const sortedTracks = [...p.songs].sort((a, b) => (a.trackNumber || 999) - (b.trackNumber || 999));
      const baseSongs = sortedTracks.filter(
        s => s.releaseType !== ReleaseType.DELUXE && s.releaseType !== ReleaseType.RE_UP
      );
      const refSong = baseSongs[0] || sortedTracks[0];
      const relDate = refSong?.releaseDate || null;
      const relYear = relDate?.year || rootArtist.startYear;
      const totalStreams = sortedTracks.reduce(
        (sum, s) =>
          sum +
          (s.streams || 0) +
          (s.appleMusicStreams || 0) +
          (s.youtubeMusicStreams || 0) +
          (s.amazonMusicStreams || 0) +
          (s.soundCloudStreams || 0),
        0
      );
      const pureSales = sortedTracks.reduce((sum, s) => sum + (s.sales || 0) + (s.itunesSales || 0), 0);
      const firstWeekSales = sortedTracks.reduce(
        (sum, s) => sum + (s.firstWeekSales || 0) + (s.firstWeekItunesSales || 0),
        0
      );
      const firstWeekStreams = sortedTracks.reduce((sum, s) => sum + (s.firstWeekStreams || 0), 0);

      const usUnits = computeSongTerritoryUnits(sortedTracks, false);
      const ukUnits = computeSongTerritoryUnits(sortedTracks, true);

      const isCollab = Boolean(sortedTracks.some(s => s.isCollabAlbum)) || p.primaryReleaseType === ReleaseType.COLLAB_ALBUM;
      const collabSet = new Set<string>();
      sortedTracks.forEach(s => {
        (s.collabAlbumArtists || []).forEach(c => collabSet.add(c));
      });

      const pf = computePitchforkForProject(sortedTracks, p.title, p.primaryReleaseType);
      const activeLabels = new Set<string>();
      activeLabels.add(
        (isMemberPage && activeMember?.contract?.labelName) ||
          rootArtist.contract?.labelName ||
          rootArtist.recordLabel ||
          'Independent'
      );

      const hasPhysical = (rootArtist.merch || []).some(
        m => m.projectId && cleanTitleForMatching(m.projectId) === p.cleanTitle && (m.type === 'Vinyl' || m.type === 'CD')
      );
      const formatsList = ['Digital download', 'streaming'];
      if (hasPhysical || p.primaryReleaseType === ReleaseType.ALBUM) {
        formatsList.unshift('CD', 'LP');
      }

      return {
        id: `album-${p.cleanTitle}`,
        title: p.title,
        cleanTitle: p.cleanTitle,
        releaseType: p.primaryReleaseType,
        category: categorizeAlbumType(p.primaryReleaseType, isCollab),
        releaseDateStr: formatDateObj(relDate),
        releaseYear: relYear,
        sortKey: dateSortKey(relDate, relYear),
        label: Array.from(activeLabels).join(', '),
        formats: formatsList.join(', '),
        coverArt:
          refSong?.coverArt ||
          refSong?.originalCoverArt ||
          sortedTracks.find(s => s.coverArt)?.coverArt ||
          null,
        songs: sortedTracks,
        totalStreams,
        pureSales,
        firstWeekSales,
        firstWeekStreams,
        riaaCert: formatRiaaCert(usUnits),
        bpiCert: formatBpiCert(ukUnits),
        deluxeEditions: p.deluxes,
        peaks: {
          us: bb200Map.get(p.cleanTitle) || null,
          usGenre: genreAlbumsMap.get(p.cleanTitle) || null,
          can: canAlbumsMap.get(p.cleanTitle) || null,
          uk: ukAlbumsMap.get(p.cleanTitle) || null,
          kor: korAlbumsMap.get(p.cleanTitle) || null,
        },
        pitchforkScore: pf.score,
        pitchforkBnm: pf.isBnm,
        isCollabAlbum: isCollab,
        collabArtists: Array.from(collabSet),
      };
    })
    .sort((a, b) => a.sortKey - b.sortKey);

  // 2. Song Chart Peak Maps
  const hot100Map = getChartPeakMapForSongs(rootArtist.billboardHistory, releasedSongs, artistNamesList);
  const can100Map = getChartPeakMapForSongs(rootArtist.canadianHot100History, releasedSongs, artistNamesList);
  const uk100Map = getChartPeakMapForSongs(rootArtist.ukSinglesHistory, releasedSongs, artistNamesList);
  const global200Map = getChartPeakMapForSongs(rootArtist.billboardGlobalHistory, releasedSongs, artistNamesList);
  const korDigitalMap = getChartPeakMapForSongs(rootArtist.circleDigitalHistory, releasedSongs, artistNamesList);
  const korBbMap = getChartPeakMapForSongs(rootArtist.billboardKoreaHistory, releasedSongs, artistNamesList);
  const genreSongsHistory =
    genreHistoryKey === 'rap'
      ? rootArtist.billboardRapHistory
      : genreHistoryKey === 'country'
      ? rootArtist.billboardCountryHistory
      : genreHistoryKey === 'alt'
      ? rootArtist.billboardAlternativeHistory
      : undefined;
  const genreSongsMap = getChartPeakMapForSongs(genreSongsHistory, releasedSongs, artistNamesList);

  const albumTitleLookup = new Map<string, string>();
  allAlbumEntries.forEach(a => albumTitleLookup.set(a.cleanTitle, a.title));

  const buildSingleEntry = (s: Song, category: WikiSingleEntry['category']): WikiSingleEntry => {
    const relDate = s.originalReleaseDate || s.postReleaseSingleDate || s.releaseDate;
    const relYear = relDate?.year || rootArtist.startYear;
    const totalStreams =
      (s.streams || 0) +
      (s.appleMusicStreams || 0) +
      (s.youtubeMusicStreams || 0) +
      (s.amazonMusicStreams || 0) +
      (s.soundCloudStreams || 0);
    const totalSales = (s.sales || 0) + (s.itunesSales || 0);
    const usUnits = computeSongTerritoryUnits([s], false);
    const ukUnits = computeSongTerritoryUnits([s], true);
    const parentClean = s.projectTitle ? cleanTitleForMatching(s.projectTitle) : '';
    const parentAlbum = parentClean ? albumTitleLookup.get(parentClean) || null : null;

    const korPeak = korDigitalMap.get(s.id) || korBbMap.get(s.id) || null;
    const featStr =
      s.featuredArtists && s.featuredArtists.length > 0 ? ` (feat. ${s.featuredArtists.join(', ')})` : '';
    const artistCredit = s.isPlayerFeature
      ? `${s.primaryArtist || 'Artist'} featuring ${subjectName}`
      : `${subjectName}${featStr}`;

    return {
      id: s.id,
      title: s.title,
      artistCredit,
      year: relYear,
      releaseDateStr: formatDateObj(relDate),
      sortKey: dateSortKey(relDate, relYear),
      albumTitle: parentAlbum,
      coverArt: s.originalCoverArt || s.coverArt || null,
      featuredArtists: s.featuredArtists || [],
      streams: totalStreams,
      sales: totalSales,
      riaaCert: formatRiaaCert(usUnits),
      bpiCert: formatBpiCert(ukUnits),
      peaks: {
        us: hot100Map.get(s.id) || null,
        usGenre: genreSongsMap.get(s.id) || null,
        can: can100Map.get(s.id) || null,
        uk: uk100Map.get(s.id) || null,
        kor: korPeak,
        global: global200Map.get(s.id) || null,
      },
      category,
    };
  };

  const leadSingles: WikiSingleEntry[] = [];
  const featuredSingles: WikiSingleEntry[] = [];
  const promotionalSingles: WikiSingleEntry[] = [];
  const otherChartedSongs: WikiSingleEntry[] = [];
  const guestAppearances: WikiGuestEntry[] = [];

  releasedSongs.forEach(s => {
    const isSingleLike =
      s.releaseType === ReleaseType.SINGLE ||
      s.releaseType === ReleaseType.ALBUM_SINGLE ||
      Boolean(s.wasSingle);

    if (s.isPlayerFeature) {
      if (isSingleLike || s.featureReleaseFormat === 'Single') {
        featuredSingles.push(buildSingleEntry(s, 'featured'));
      } else {
        const relDate = s.originalReleaseDate || s.releaseDate;
        guestAppearances.push({
          id: `guest-${s.id}`,
          title: s.title,
          year: relDate?.year || rootArtist.startYear,
          otherArtists: s.primaryArtist || 'Various Artists',
          albumOrProject: s.featureAlbumTitle || s.projectTitle || 'Non-album appearance',
          note: 'Featured guest appearance',
        });
      }
      return;
    }

    if (isSingleLike) {
      leadSingles.push(buildSingleEntry(s, 'lead'));
      return;
    }

    if (s.isThemeSong || s.associatedMovieTitle || s.isBonusTrack) {
      const entry = buildSingleEntry(s, 'promotional');
      promotionalSingles.push(entry);
      if (s.associatedMovieTitle) {
        const relDate = s.releaseDate;
        guestAppearances.push({
          id: `soundtrack-${s.id}`,
          title: s.title,
          year: relDate?.year || rootArtist.startYear,
          otherArtists: s.featuredArtists?.join(', ') || '—',
          albumOrProject: s.associatedMovieTitle,
          note: 'Official soundtrack contribution',
        });
      }
      return;
    }

    const hasAnyChartPeak =
      hot100Map.has(s.id) ||
      genreSongsMap.has(s.id) ||
      can100Map.has(s.id) ||
      uk100Map.has(s.id) ||
      global200Map.has(s.id) ||
      korDigitalMap.has(s.id) ||
      korBbMap.has(s.id);

    if (hasAnyChartPeak) {
      otherChartedSongs.push(buildSingleEntry(s, 'other_charted'));
    }
  });

  leadSingles.sort((a, b) => a.sortKey - b.sortKey);
  featuredSingles.sort((a, b) => a.sortKey - b.sortKey);
  promotionalSingles.sort((a, b) => a.sortKey - b.sortKey);
  otherChartedSongs.sort((a, b) => a.sortKey - b.sortKey);
  guestAppearances.sort((a, b) => a.year - b.year);

  // Sync placements also count under Guest / Soundtrack & Sync credits
  const subjectSyncs = (rootArtist.activeSyncDeals || []).filter(sd => subjectSongIds.has(sd.songId));
  subjectSyncs.forEach(sd => {
    if (!guestAppearances.some(g => g.albumOrProject === sd.projectTitle && g.title === sd.songTitle)) {
      guestAppearances.push({
        id: `sync-${sd.id}`,
        title: sd.songTitle,
        year: rootArtist.currentYear,
        otherArtists: sd.studioOrPublisher,
        albumOrProject: sd.projectTitle,
        note: `${sd.mediaType} (${sd.sleeperStatus})`,
      });
    }
  });

  // 3. Music Videos
  const subjectVideos: YouTubeVideo[] = (rootArtist.youtubeVideos || []).filter(v => {
    if (!v) return false;
    if (isMemberPage && activeMember) {
      return v.memberId === activeMember.id || subjectSongIds.has(v.songId);
    }
    if (hasGroup) {
      if (v.memberId && memberIds.has(v.memberId)) return false;
      if (v.songId && soloSongIds.has(v.songId)) return false;
      return true;
    }
    return true;
  });

  const musicVideos: WikiMusicVideoEntry[] = subjectVideos
    .filter(
      v =>
        v.type === 'Official Music Video' ||
        v.type === 'Official Lyric Video' ||
        v.type === 'Official Visualizer' ||
        v.type === 'Performance Video' ||
        v.type === 'Choreography Version'
    )
    .map(v => {
      const linkedSong = subjectSongs.find(s => s.id === v.songId);
      const cleanTitle = linkedSong?.title || v.title.replace(/\s*\(Official.*?\)/gi, '').trim();
      const directorLabel =
        v.directorName ||
        (v.directorType === 'A-List'
          ? 'A-List Production Unit'
          : v.directorType === 'Indie'
          ? 'Independent Visuals'
          : `${subjectName} Creative`);
      return {
        id: v.id,
        title: cleanTitle,
        year: v.uploadDate?.year || rootArtist.currentYear,
        dateStr: formatDateObj(v.uploadDate),
        sortKey: dateSortKey(v.uploadDate, rootArtist.currentYear),
        director: directorLabel,
        type: v.type,
        views: v.views || 0,
        thumbnail: v.thumbnail || linkedSong?.coverArt || null,
        isVevo: Boolean(v.isVevo),
      };
    })
    .sort((a, b) => a.sortKey - b.sortKey);

  // 4. Tours, Festivals, Concert Films & Acting Films
  const subjectTours: Tour[] = (rootArtist.tours || []).filter(t => {
    if (!t) return false;
    if (isMemberPage && activeMember) {
      return (
        t.memberId === activeMember.id ||
        (t.artistName && t.artistName.toLowerCase().trim() === activeMember.name.toLowerCase().trim())
      );
    }
    if (hasGroup) {
      return !t.memberId;
    }
    return true;
  });

  const subjectConcertFilms: ConcertFilm[] = isMemberPage ? [] : rootArtist.concertFilms || [];
  const subjectFestivals: FestivalPerformance[] = isMemberPage ? [] : rootArtist.festivalHistory || [];
  const subjectFilms: CompletedFilm[] = isMemberPage
    ? (rootArtist.completedFilms || []).filter(f => f.leadSongId && subjectSongIds.has(f.leadSongId))
    : rootArtist.completedFilms || [];

  // 5. Consolidated Awards Ledger
  const awards: WikiAwardEntry[] = [];
  const matchesAwardSubject = (item: { memberId?: string; artistName?: string; workTitle?: string }): boolean => {
    if (isMemberPage && activeMember) {
      if (item.memberId && item.memberId === activeMember.id) return true;
      if (item.artistName && item.artistName.toLowerCase().trim() === activeMember.name.toLowerCase().trim()) return true;
      if (item.workTitle && subjectSongTitlesLower.has(item.workTitle.toLowerCase().trim())) return true;
      return false;
    }
    if (hasGroup) {
      if (item.memberId && memberIds.has(item.memberId)) return false;
      return true;
    }
    return true;
  };

  const pushAwards = (
    list: Array<{ id: string; year: number; category: string; workTitle: string; isWinner: boolean; memberId?: string; artistName?: string; isPlayerNominated?: boolean }> | undefined,
    showName: string,
    requirePlayerFlag = false
  ) => {
    (list || []).forEach(item => {
      if (!item) return;
      if (requirePlayerFlag && item.isPlayerNominated === false) return;
      if (!matchesAwardSubject(item)) return;
      awards.push({
        id: `${showName}-${item.id}`,
        year: item.year,
        awardShow: showName,
        category: item.category,
        workTitle: item.workTitle || subjectName,
        result: item.isWinner ? 'Won' : 'Nominated',
      });
    });
  };

  pushAwards(rootArtist.grammyHistory, 'Grammy Awards');
  pushAwards(rootArtist.vmaHistory, 'MTV Video Music Awards');
  pushAwards(rootArtist.bbmaHistory, 'Billboard Music Awards');
  pushAwards(rootArtist.britHistory, 'BRIT Awards');
  pushAwards(rootArtist.amaHistory, 'American Music Awards');
  pushAwards(rootArtist.mamaHistory, 'MAMA Awards');
  pushAwards(rootArtist.goldenDiscHistory, 'Golden Disc Awards');
  (rootArtist.hollywoodHistory || []).forEach(h => {
    if (!isMemberPage) {
      awards.push({
        id: `holly-${h.id}`,
        year: h.year,
        awardShow: h.awardShow,
        category: h.category,
        workTitle: h.workTitle || h.movieTitle,
        result: h.isWinner ? 'Won' : 'Nominated',
      });
    }
  });
  awards.sort((a, b) => a.year - b.year || a.awardShow.localeCompare(b.awardShow));

  // 6. Categorized Albums
  const studioAlbums = allAlbumEntries.filter(a => a.category === 'studio');
  const eps = allAlbumEntries.filter(a => a.category === 'ep');
  const mixtapes = allAlbumEntries.filter(a => a.category === 'mixtape');
  const liveAlbums = allAlbumEntries.filter(a => a.category === 'live');
  const compilationAlbums = allAlbumEntries.filter(a => a.category === 'compilation');
  const collabAlbums = allAlbumEntries.filter(a => a.category === 'collab');

  // 7. Totals & Summary Counts
  const totalStreams = isMemberPage && activeMember
    ? Math.max(
        activeMember.soloStreams || 0,
        releasedSongs.reduce(
          (sum, s) =>
            sum +
            (s.streams || 0) +
            (s.appleMusicStreams || 0) +
            (s.youtubeMusicStreams || 0) +
            (s.amazonMusicStreams || 0) +
            (s.soundCloudStreams || 0),
          0
        )
      )
    : releasedSongs.reduce(
        (sum, s) =>
          sum +
          (s.streams || 0) +
          (s.appleMusicStreams || 0) +
          (s.youtubeMusicStreams || 0) +
          (s.amazonMusicStreams || 0) +
          (s.soundCloudStreams || 0),
        0
      ) || rootArtist.stats.streams || 0;

  const totalSales =
    releasedSongs.reduce((sum, s) => sum + (s.sales || 0) + (s.itunesSales || 0), 0) ||
    (isMemberPage && activeMember
      ? (activeMember.soloSingleSales || 0) + (activeMember.soloAlbumSales || 0)
      : rootArtist.stats.sales || 0);

  const monthlyListeners = isMemberPage && activeMember
    ? activeMember.soloMonthlyListeners || 0
    : rootArtist.stats.monthlyListeners || rootArtist.monthlyListeners || 0;

  const allSingleRows = [...leadSingles, ...featuredSingles, ...promotionalSingles];
  const no1Hot100 = [...allSingleRows, ...otherChartedSongs].filter(s => s.peaks.us?.peak === 1).length;
  const top10Hot100 = [...allSingleRows, ...otherChartedSongs].filter(
    s => s.peaks.us && s.peaks.us.peak <= 10
  ).length;
  const no1Bb200 = allAlbumEntries.filter(a => a.peaks.us?.peak === 1).length;
  const no1UkSingles = [...allSingleRows, ...otherChartedSongs].filter(s => s.peaks.uk?.peak === 1).length;
  const no1UkAlbums = allAlbumEntries.filter(a => a.peaks.uk?.peak === 1).length;

  const awardsWon = awards.filter(a => a.result === 'Won').length;
  const grammysWon = awards.filter(a => a.awardShow === 'Grammy Awards' && a.result === 'Won').length;

  const riaaCertifiedItems = [
    ...allAlbumEntries.filter(a => Boolean(a.riaaCert)),
    ...leadSingles.filter(s => Boolean(s.riaaCert)),
    ...featuredSingles.filter(s => Boolean(s.riaaCert)),
  ];
  const totalCertifiedUnits =
    allAlbumEntries.reduce((sum, a) => sum + computeSongTerritoryUnits(a.songs, false), 0) +
    leadSingles
      .filter(s => !s.albumTitle)
      .reduce((sum, s) => {
        const song = releasedSongs.find(rs => rs.id === s.id);
        return sum + (song ? computeSongTerritoryUnits([song], false) : 0);
      }, 0);

  // 8. Genre & Label metadata
  const genresSet = new Set<string>();
  if (rootArtist.mainGenre) genresSet.add(rootArtist.mainGenre);
  releasedSongs.forEach(s => {
    if (s.genre) genresSet.add(s.genre);
  });

  const occupations = isGroup
    ? ['Musical group']
    : ['Singer', 'songwriter', 'recording artist'];
  if (subjectFilms.length > 0) occupations.push('actor');
  if (subjectTours.length > 0) occupations.push('performer');

  const labelsSet = new Set<string>();
  if (isMemberPage && activeMember?.soloContract?.labelName) labelsSet.add(activeMember.soloContract.labelName);
  if (rootArtist.contract?.labelName) labelsSet.add(rootArtist.contract.labelName);
  if (rootArtist.recordLabel) labelsSet.add(rootArtist.recordLabel);
  if (labelsSet.size === 0) labelsSet.add('Independent');

  const yearsActiveStart = isMemberPage && activeMember?.soloDebutYear
    ? activeMember.soloDebutYear
    : rootArtist.startYear;
  const yearsActive =
    yearsActiveStart >= rootArtist.currentYear
      ? `${yearsActiveStart}–present`
      : `${yearsActiveStart}–present`;

  const originCountry = rootArtist.originCountry || rootArtist.country || 'United States';
  const birthDateStr =
    !isGroup && rootArtist.birthMonth !== undefined && rootArtist.birthDay
      ? `${MONTHS[rootArtist.birthMonth] || 'January'} ${rootArtist.birthDay}, ${(isMemberPage && activeMember ? rootArtist.currentYear - activeMember.age : rootArtist.currentYear - rootArtist.age)}`
      : undefined;

  // 9. References & Explanatory Notes
  const references: WikiReference[] = [
    {
      id: 'ref-1',
      index: 1,
      publication: 'Billboard',
      title: `${subjectName} Chart History: Hot 100 & Billboard 200`,
      date: `Retrieved ${MONTHS[rootArtist.currentMonth] || 'January'} ${rootArtist.currentDay}, ${rootArtist.currentYear}`,
    },
    {
      id: 'ref-2',
      index: 2,
      publication: 'Recording Industry Association of America (RIAA)',
      title: `Gold & Platinum Database — ${subjectName}`,
      date: `${rootArtist.currentYear}`,
    },
    {
      id: 'ref-3',
      index: 3,
      publication: 'Official Charts Company',
      title: `${subjectName} | Full Official Chart History`,
      date: `${rootArtist.currentYear}`,
    },
  ];
  if (allAlbumEntries.length > 0) {
    references.push({
      id: 'ref-4',
      index: 4,
      publication: 'Pitchfork',
      title: `${subjectName}: ${allAlbumEntries[allAlbumEntries.length - 1].title} Album Review`,
      date: allAlbumEntries[allAlbumEntries.length - 1].releaseDateStr,
    });
  }
  if (awards.length > 0) {
    references.push({
      id: `ref-${references.length + 1}`,
      index: references.length + 1,
      publication: 'The Recording Academy & Industry Awards',
      title: `${subjectName} — Awards and Nominations Archive`,
      date: `${rootArtist.currentYear}`,
    });
  }
  if (subjectTours.length > 0) {
    references.push({
      id: `ref-${references.length + 1}`,
      index: references.length + 1,
      publication: 'Billboard Boxscore',
      title: `${subjectName} Touring Gross & Attendance Ledger`,
      date: `${rootArtist.currentYear}`,
    });
  }

  const notes: WikiNote[] = [
    {
      letter: 'a',
      text: '"—" denotes a recording that did not chart or was not released in that territory.',
    },
    {
      letter: 'b',
      text: 'United States pure sales and streaming-equivalent units follow RIAA certification rules (Gold: 500,000; Platinum: 1,000,000; Diamond: 10,000,000). United Kingdom certifications follow BPI thresholds (Silver: 200,000; Gold: 400,000; Platinum: 600,000).',
    },
  ];
  if (allAlbumEntries.some(a => a.deluxeEditions.length > 0)) {
    notes.push({
      letter: 'c',
      text: 'Chart peaks and cumulative units for studio albums combine standard and deluxe or re-up editions in accordance with Billboard 200 and Official Charts methodology.',
    });
  }

  // 10. Dynamic Wikipedia Bio Prose
  const leadParagraph1 = isGroup
    ? `${subjectName} is ${originCountry === 'United Kingdom' ? 'a British' : originCountry === 'Canada' ? 'a Canadian' : originCountry === 'South Korea' ? 'a South Korean' : 'an'} ${genreStr.toLowerCase()} ${(rootArtist.groupType || 'group').toLowerCase()} formed in ${rootArtist.startYear}. ${
        membersList.length > 0
          ? `The group consists of ${membersList.map(m => m.name).join(', ')}. `
          : ''
      }Signed to ${Array.from(labelsSet)[0]}, the group debuted in ${rootArtist.startYear} and has released ${studioAlbums.length} studio ${studioAlbums.length === 1 ? 'album' : 'albums'}, ${eps.length} extended ${eps.length === 1 ? 'play' : 'plays'}, and ${leadSingles.length} lead singles.`
    : isMemberPage && activeMember
    ? `${subjectName} (age ${activeMember.age}) is a recording artist and member of ${rootArtist.name}. ${
        activeMember.role ? `Serving as ${activeMember.role} within the group, ` : ''
      }${subjectName} launched solo releases ${activeMember.soloDebutYear ? `in ${activeMember.soloDebutYear}` : `alongside group activities`}, accumulating ${formatCompactNumber(totalStreams)} streams across solo material.`
    : `${subjectName} (age ${rootArtist.age}) is ${originCountry === 'United Kingdom' ? 'a British' : originCountry === 'Canada' ? 'a Canadian' : originCountry === 'South Korea' ? 'a South Korean' : 'an'} ${genreStr.toLowerCase()} singer, songwriter, and recording artist based in ${originCountry}. Active since ${rootArtist.startYear} under ${Array.from(labelsSet)[0]}, ${subjectName} has released ${studioAlbums.length} studio ${studioAlbums.length === 1 ? 'album' : 'albums'}, ${eps.length} ${eps.length === 1 ? 'EP' : 'EPs'}, and ${leadSingles.length} lead singles.`;

  const commercialClauses: string[] = [];
  if (totalStreams > 0) {
    commercialClauses.push(`over ${formatCompactNumber(totalStreams)} cumulative digital streams`);
  }
  if (monthlyListeners > 0) {
    commercialClauses.push(`${formatCompactNumber(monthlyListeners)} monthly Spotify listeners`);
  }
  if (no1Hot100 > 0) {
    commercialClauses.push(`${no1Hot100} Billboard Hot 100 number-one ${no1Hot100 === 1 ? 'single' : 'singles'}`);
  }
  if (no1Bb200 > 0) {
    commercialClauses.push(`${no1Bb200} Billboard 200 number-one ${no1Bb200 === 1 ? 'album' : 'albums'}`);
  }
  if (awardsWon > 0) {
    commercialClauses.push(
      `${awardsWon} major industry ${awardsWon === 1 ? 'award' : 'awards'}${
        grammysWon > 0 ? ` (including ${grammysWon} Grammy ${grammysWon === 1 ? 'Award' : 'Awards'})` : ''
      }`
    );
  }

  const leadParagraph2 =
    commercialClauses.length > 0
      ? `Across their career, ${subjectName} has achieved ${commercialClauses.join(', ')}.`
      : `${subjectName} is currently building their catalog and live fanbase while preparing upcoming studio projects.`;

  const earlyLifeParagraphs = isGroup
    ? [
        `${subjectName} was formed in ${rootArtist.startYear} in ${originCountry} as a ${(rootArtist.groupType || 'recording group').toLowerCase()} focused on ${genreStr} music. ${
          membersList.length > 0
            ? `The lineup brings together ${membersList
                .map(m => `${m.name}${m.role ? ` (${m.role})` : ''}`)
                .join(', ')}.`
            : ''
        }`,
      ]
    : [
        `${subjectName} grew up in ${originCountry}${birthDateStr ? ` (born ${birthDateStr})` : ''} and began writing and recording ${genreStr.toLowerCase()} material prior to entering the mainstream industry in ${yearsActiveStart}.`,
      ];

  // Build Chronological Career Eras
  const careerEras: WikiCareerEra[] = [];
  const startDecadeYear = yearsActiveStart;
  const firstAlbum = studioAlbums[0] || eps[0];
  const debutSingle = leadSingles[0];

  const beginningsParagraphs: string[] = [];
  beginningsParagraphs.push(
    `${subjectName} officially launched their recording career in ${yearsActiveStart}, signing with ${Array.from(labelsSet)[0]}.`
  );
  if (debutSingle) {
    const peakText = debutSingle.peaks.us
      ? `reaching number ${debutSingle.peaks.us.peak} on the US Billboard Hot 100`
      : debutSingle.peaks.uk
      ? `charting at number ${debutSingle.peaks.uk.peak} in the United Kingdom`
      : `accumulating ${formatCompactNumber(debutSingle.streams)} total streams`;
    beginningsParagraphs.push(
      `Their debut single, "${debutSingle.title}" (${debutSingle.releaseDateStr}), introduced their signature ${genreStr.toLowerCase()} sound, ${peakText}.`
    );
  }
  if (!firstAlbum && leadSingles.length > 1) {
    beginningsParagraphs.push(
      `Follow-up singles such as ${leadSingles
        .slice(1, 4)
        .map(s => `"${s.title}"`)
        .join(', ')} further expanded ${subjectName}'s digital audience.`
    );
  }
  careerEras.push({
    id: 'era-beginnings',
    yearRange: firstAlbum ? `${startDecadeYear}–${firstAlbum.releaseYear}` : `${startDecadeYear}`,
    heading: firstAlbum ? `Career beginnings and ${firstAlbum.title}` : 'Career beginnings',
    paragraphs: beginningsParagraphs,
  });

  // Add a dedicated era section for each studio album / EP / collaborative project
  allAlbumEntries.forEach((alb, idx) => {
    const eraParas: string[] = [];
    const peakPieces: string[] = [];
    if (alb.peaks.us) peakPieces.push(`number ${alb.peaks.us.peak} on the US Billboard 200`);
    if (alb.peaks.uk) peakPieces.push(`number ${alb.peaks.uk.peak} on the UK Albums Chart`);
    if (alb.peaks.can) peakPieces.push(`number ${alb.peaks.can.peak} in Canada`);
    if (alb.peaks.kor) peakPieces.push(`number ${alb.peaks.kor.peak} on South Korea's Circle Album Chart`);

    const certText = alb.riaaCert ? ` It was later certified ${alb.riaaCert} by the RIAA.` : '';
    const pfText = alb.pitchforkScore
      ? ` Pitchfork awarded the release a score of ${alb.pitchforkScore}/10${
          alb.pitchforkBnm ? ', designating it Best New Music' : ''
        }.`
      : '';

    eraParas.push(
      `On ${alb.releaseDateStr}, ${subjectName} released their ${
        alb.category === 'ep'
          ? 'extended play'
          : alb.category === 'mixtape'
          ? 'mixtape'
          : alb.category === 'live'
          ? 'live album'
          : alb.category === 'compilation'
          ? 'compilation album'
          : alb.category === 'collab'
          ? `collaborative album${alb.collabArtists.length ? ` with ${alb.collabArtists.join(', ')}` : ''}`
          : idx === 0
          ? 'debut studio album'
          : 'studio album'
      }, ${alb.title}, featuring ${alb.songs.length} tracks.${
        peakPieces.length > 0 ? ` The project peaked at ${peakPieces.join(' and ')}.` : ''
      }${
        alb.firstWeekSales > 0
          ? ` In its opening week, it moved ${alb.firstWeekSales.toLocaleString()} pure copies.`
          : ''
      }${certText}${pfText}`
    );

    const eraSingles = leadSingles.filter(s => s.albumTitle && cleanTitleForMatching(s.albumTitle) === alb.cleanTitle);
    if (eraSingles.length > 0) {
      eraParas.push(
        `The era was supported by ${eraSingles.length} official ${eraSingles.length === 1 ? 'single' : 'singles'}: ${eraSingles
          .map(s => {
            const p = s.peaks.us ? ` (US #${s.peaks.us.peak})` : s.peaks.uk ? ` (UK #${s.peaks.uk.peak})` : '';
            return `"${s.title}"${p}`;
          })
          .join(', ')}.`
      );
    }

    if (alb.deluxeEditions.length > 0) {
      eraParas.push(
        `An expanded edition, ${alb.deluxeEditions[0].title}, followed on ${alb.deluxeEditions[0].releaseDateStr}.`
      );
    }

    if (idx === 0 && beginningsParagraphs.length > 0) {
      // Fold first album smoothly into second era or keep distinct if substantial
      careerEras[0].paragraphs.push(...eraParas);
    } else {
      careerEras.push({
        id: `era-${alb.cleanTitle}`,
        yearRange: `${alb.releaseYear}`,
        heading: `${alb.title} era`,
        paragraphs: eraParas,
      });
    }
  });

  if (subjectTours.length > 0 || subjectFestivals.length > 0 || subjectFilms.length > 0) {
    const touringParas: string[] = [];
    if (subjectTours.length > 0) {
      const completedTours = subjectTours.filter(t => t.status === 'Completed' || (t.actualRevenue || 0) > 0);
      const totalGross = subjectTours.reduce((sum, t) => sum + (t.actualRevenue || t.projectedRevenue || 0), 0);
      touringParas.push(
        `${subjectName} has embarked on ${subjectTours.length} concert ${subjectTours.length === 1 ? 'tour' : 'tours'}${
          completedTours.length > 0 && totalGross > 0
            ? `, grossing approximately $${totalGross.toLocaleString()} across live dates`
            : ''
        }. Notable runs include ${subjectTours.map(t => t.name).join(', ')}.`
      );
    }
    if (subjectFestivals.length > 0) {
      touringParas.push(
        `On the festival circuit, ${subjectName} has appeared at ${subjectFestivals
          .map(f => `${f.festivalName} (${f.year})`)
          .join(', ')}.`
      );
    }
    if (subjectFilms.length > 0) {
      touringParas.push(
        `Beyond recording, ${subjectName} expanded into cinema with acting appearances in ${subjectFilms
          .map(f => `${f.movieTitle} (${f.releaseDate.year})`)
          .join(', ')}.`
      );
    }
    careerEras.push({
      id: 'era-touring-ventures',
      yearRange: `${rootArtist.startYear}–${rootArtist.currentYear}`,
      heading: 'Touring and other ventures',
      paragraphs: touringParas,
    });
  }

  // Artistry prose
  const prodTiers = new Set(releasedSongs.map(s => s.productionTier).filter(Boolean));
  const lyricTiers = new Set(releasedSongs.map(s => s.lyricDepth).filter(Boolean));
  const artistryParagraphs = [
    `${subjectName}'s music is rooted primarily in ${Array.from(genresSet).join(', ')}.${
      lyricTiers.has('Deep / Conceptual') || lyricTiers.has('Poetic')
        ? ' Critics have frequently noted their introspective, narrative-driven lyricism and conceptual album sequencing.'
        : ' Their songwriting blends hook-driven melodies with contemporary pop and radio-ready arrangements.'
    }${
      prodTiers.has('Masterclass / Legendary Producer') || prodTiers.has('Master')
        ? ' Sonically, their projects emphasize polished, studio-crafted production.'
        : ''
    }`,
  ];

  // Discography Lead Summary Paragraphs
  const discographyLeadParagraphs = [
    `The discography of ${
      isGroup ? `${originCountry === 'United Kingdom' ? 'British' : originCountry === 'South Korea' ? 'South Korean' : originCountry} ${genreStr.toLowerCase()} group ` : ''
    }${subjectName} consists of ${studioAlbums.length} studio ${studioAlbums.length === 1 ? 'album' : 'albums'}, ${eps.length} extended ${eps.length === 1 ? 'play' : 'plays'}, ${
      mixtapes.length > 0 ? `${mixtapes.length} ${mixtapes.length === 1 ? 'mixtape' : 'mixtapes'}, ` : ''
    }${leadSingles.length} singles as a lead artist, ${featuredSingles.length} featured singles, and ${musicVideos.length} music videos.`,
    `Across all platforms, ${subjectName} has accumulated ${formatCompactNumber(totalStreams)} digital streams and ${totalSales.toLocaleString()} pure unit sales.${
      riaaCertifiedItems.length > 0
        ? ` In the United States, ${subjectName} holds ${riaaCertifiedItems.length} RIAA-certified ${
            riaaCertifiedItems.length === 1 ? 'release' : 'releases'
          }.`
        : ''
    }`,
  ];

  return {
    subjectId,
    isGroup,
    isMemberPage,
    subjectName,
    birthOrLegalName: isMemberPage && activeMember?.stageName ? activeMember.name : undefined,
    stageName: isMemberPage ? activeMember?.stageName : undefined,
    age: isMemberPage && activeMember ? activeMember.age : rootArtist.age,
    origin: originCountry,
    birthDateStr,
    yearsActive,
    genres: Array.from(genresSet),
    occupations,
    instruments: ['Vocals'],
    labels: Array.from(labelsSet),
    photo: isMemberPage && activeMember ? activeMember.avatar : rootArtist.profilePic,
    memberStatus: isMemberPage && activeMember ? activeMember.status : undefined,
    memberRole: isMemberPage && activeMember ? activeMember.role : undefined,
    groupName: rootArtist.name,
    membersList: membersList.map(m => ({
      id: m.id,
      name: m.name,
      role: m.role,
      status: m.status,
    })),
    summaryCounts: {
      studioAlbums: studioAlbums.length,
      deluxeEditions: allAlbumEntries.reduce((sum, a) => sum + a.deluxeEditions.length, 0),
      eps: eps.length,
      mixtapes: mixtapes.length,
      liveAlbums: liveAlbums.length,
      compilationAlbums: compilationAlbums.length,
      collabAlbums: collabAlbums.length,
      leadSingles: leadSingles.length,
      featuredSingles: featuredSingles.length,
      promoSingles: promotionalSingles.length,
      otherChartedSongs: otherChartedSongs.length,
      musicVideos: musicVideos.length,
      concertFilms: subjectConcertFilms.length,
      totalStreams,
      totalSales,
      monthlyListeners,
      no1Hot100,
      top10Hot100,
      no1Bb200,
      no1UkSingles,
      no1UkAlbums,
      awardsWon,
      awardsNominated: awards.length,
      grammysWon,
      riaaCertifiedCount: riaaCertifiedItems.length,
      totalCertifiedUnits,
    },
    usGenreChartLabel,
    leadBioParagraphs: [leadParagraph1, leadParagraph2],
    earlyLifeParagraphs,
    careerEras,
    artistryParagraphs,
    discographyLeadParagraphs,
    studioAlbums,
    eps,
    mixtapes,
    liveAlbums,
    compilationAlbums,
    collabAlbums,
    leadSingles,
    featuredSingles,
    promotionalSingles,
    otherChartedSongs,
    guestAppearances,
    musicVideos,
    concertFilms: subjectConcertFilms,
    tours: subjectTours,
    festivals: subjectFestivals,
    films: subjectFilms,
    syncPlacements: subjectSyncs,
    awards,
    references,
    notes,
  };
};
