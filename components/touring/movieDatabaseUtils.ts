import { ArtistProfile, CompletedFilm, ConcertFilm } from '../../types';
import { formatFilmDate, formatFilmMoney } from './concertFilmUtils';

export interface MovieCastMember {
  id: string;
  name: string;
  role: string;
  billedAs: string;
  avatar: string | null;
}

export interface MovieCriticReview {
  id: string;
  criticName: string;
  outlet: string;
  isTopCritic: boolean;
  isFresh: boolean;
  originalScore: string;
  quote: string;
  dateStr: string;
}

export interface MovieAudienceReview {
  id: string;
  username: string;
  verifiedTicket: boolean;
  stars: number; // 1-5
  imdbRating: number; // 1-10
  headline: string;
  body: string;
  dateStr: string;
  helpfulYes: number;
  helpfulTotal: number;
}

export interface PlayerMovieRecord {
  id: string;
  sourceKind: 'concert_film' | 'feature_film';
  concertFilm?: ConcertFilm;
  completedFilm?: CompletedFilm;
  title: string;
  subtitle?: string;
  year: number;
  releaseDateLabel: string;
  releaseSortKey: number;
  poster: string | null;
  backdrop: string | null;
  posterPalette: {
    bgFrom: string;
    bgTo: string;
    accent: string;
  };
  runtimeMinutes: number;
  runtimeFormatted: string;
  mpaaRating: 'PG' | 'PG-13' | 'R' | 'TV-14' | 'TV-PG';
  genres: string[];
  logline: string;
  synopsis: string;
  director: string;
  writers: string[];
  distributor: string;
  productionCompanies: string[];
  releaseRoute: 'Theatrical' | 'Streaming';
  phaseLabel: string;
  streamingPlatform?: string;
  budget: number;
  openingWeekendDomestic: number;
  openingWeekendWorldwide: number;
  domesticBoxOffice: number;
  internationalBoxOffice: number;
  worldwideBoxOffice: number;
  cinemaScore?: string;
  soundMix: string;
  aspectRatio: string;
  scoresPending: boolean;
  // IMDb metrics
  imdbScore: number | null;
  imdbVotes: number;
  imdbVotesCompact: string;
  metascore: number | null;
  metascoreTier: 'green' | 'yellow' | 'red';
  popularityRank: number;
  popularityDelta: number;
  awardsBadgeText: string | null;
  // Rotten Tomatoes metrics
  tomatometer: number | null;
  tomatoState: 'certified_fresh' | 'fresh' | 'rotten' | 'pending';
  criticReviewCount: number;
  popcornmeter: number | null;
  popcornState: 'verified_hot' | 'fresh' | 'spilled' | 'pending';
  audienceRatingCountLabel: string;
  criticsConsensus: string;
  audienceSays: string;
  // Cast & Reviews
  cast: MovieCastMember[];
  criticReviews: MovieCriticReview[];
  audienceReviews: MovieAudienceReview[];
}

export interface PlayerStarProfile {
  artistName: string;
  avatar: string | null;
  starmeterRank: number;
  starmeterDelta: number;
  knownForRoles: string;
  totalCredits: number;
  combinedBoxOffice: number;
  avgTomatometer: number | null;
  certifiedFreshCount: number;
  awardsWonCount: number;
  awardsNomCount: number;
}

function hashSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function pickFrom<T>(arr: T[], seed: number, offset = 0): T {
  return arr[(seed + offset) % arr.length];
}

export function formatRuntimeHM(minutes: number): string {
  const m = Math.max(45, Math.round(minutes || 110));
  const hrs = Math.floor(m / 60);
  const rem = m % 60;
  return hrs > 0 ? `${hrs}h ${rem}m` : `${rem}m`;
}

export function formatCompactVotes(count: number): string {
  if (count >= 1_000_000) return `${(count / 1_000_000).toFixed(1)}M`;
  if (count >= 1_000) return `${Math.round(count / 1_000)}K`;
  return String(Math.max(120, Math.round(count)));
}

const POSTER_PALETTES = [
  { bgFrom: '#1f1638', bgTo: '#090910', accent: '#F5C518' },
  { bgFrom: '#3a0d16', bgTo: '#0b0709', accent: '#FA320A' },
  { bgFrom: '#0f2537', bgTo: '#06090f', accent: '#60A5FA' },
  { bgFrom: '#292114', bgTo: '#0a0907', accent: '#D4A853' },
  { bgFrom: '#122923', bgTo: '#070b0a', accent: '#34D399' }
];

const FEATURE_DIRECTORS = [
  'Greta Gerwig',
  'Denis Villeneuve',
  'Damien Chazelle',
  'Luca Guadagnino',
  'Celine Song',
  'Baz Luhrmann',
  'Jon M. Chu',
  'Emerald Fennell',
  'Ryan Coogler',
  'Sofia Coppola'
];

const FEATURE_STUDIOS = [
  'Universal Pictures',
  'Warner Bros. Pictures',
  'A24',
  'Paramount Pictures',
  'Sony Pictures Releasing',
  'Searchlight Pictures'
];

const CRITIC_OUTLETS: { criticName: string; outlet: string; isTopCritic: boolean }[] = [
  { criticName: 'Owen Gleiberman', outlet: 'Variety', isTopCritic: true },
  { criticName: 'David Rooney', outlet: 'The Hollywood Reporter', isTopCritic: true },
  { criticName: 'Rob Sheffield', outlet: 'Rolling Stone', isTopCritic: true },
  { criticName: 'Kate Erbland', outlet: 'IndieWire', isTopCritic: true },
  { criticName: 'Justin Chang', outlet: 'Los Angeles Times', isTopCritic: true },
  { criticName: 'Peter Bradshaw', outlet: 'The Guardian', isTopCritic: true },
  { criticName: 'Maura Johnston', outlet: 'Pitchfork', isTopCritic: false },
  { criticName: 'Pete Hammond', outlet: 'Deadline Hollywood', isTopCritic: true },
  { criticName: 'Leah Greenblatt', outlet: 'Entertainment Weekly', isTopCritic: true },
  { criticName: 'Hannah Ewens', outlet: 'NME', isTopCritic: false }
];

const AUDIENCE_USERNAMES = [
  'cinema_vault_99',
  'imax_frontrow',
  'vinylandtickets',
  'alex_filmclub',
  'midnight_premiere',
  'dolby_atmos_fan',
  'matinee_critic',
  'letterboxd_regular'
];

function buildPlayerCast(artist: ArtistProfile, billedRole: string, director: string, isConcert: boolean): MovieCastMember[] {
  const cast: MovieCastMember[] = [
    {
      id: `cast-player-${artist.name.toLowerCase().replace(/\W+/g, '-')}`,
      name: artist.name,
      role: billedRole,
      billedAs: billedRole,
      avatar: artist.profilePic || null
    }
  ];

  const isGroupContext =
    !artist.activeMemberPerspectiveId &&
    artist.groupType &&
    artist.groupType !== 'Solo' &&
    artist.groupMembers &&
    artist.groupMembers.length > 0;

  if (isConcert && isGroupContext && artist.groupMembers) {
    artist.groupMembers.forEach(member => {
      if (member.name.toLowerCase() !== artist.name.toLowerCase()) {
        cast.push({
          id: `cast-member-${member.id}`,
          name: member.stageName || member.name,
          role: 'Self',
          billedAs: member.role ? `Self (${member.role})` : 'Self',
          avatar: member.avatar || null
        });
      }
    });
  }

  cast.push({
    id: `crew-dir-${director.replace(/\W+/g, '').toLowerCase()}`,
    name: director,
    role: 'Director',
    billedAs: 'Director',
    avatar: null
  });

  return cast;
}

function buildCriticReviewsForMovie(params: {
  id: string;
  title: string;
  artistName: string;
  tomatometer: number;
  isConcert: boolean;
  dateStr: string;
  seed: number;
  existingReviews?: CompletedFilm['reviews'];
  formatTag?: string;
}): MovieCriticReview[] {
  const { id, title, artistName, tomatometer, isConcert, dateStr, seed, existingReviews, formatTag } = params;
  const reviews: MovieCriticReview[] = [];

  // Pull real stored reviews from CompletedFilm if present
  if (existingReviews && existingReviews.length > 0) {
    existingReviews
      .filter(r => r.source !== 'Letterboxd')
      .forEach((r, idx) => {
        const isFresh = tomatometer >= 60 ? r.score >= 6 || r.score >= 60 : r.score >= 70;
        const scoreStr = r.source === 'Variety' ? `${Math.min(10, Math.max(1, r.score))}/10` : `${r.score}%`;
        reviews.push({
          id: `${id}-stored-critic-${idx}`,
          criticName: r.source === 'Variety' ? 'Variety Staff' : 'Tomatometer Top Critic',
          outlet: r.source === 'Variety' ? 'Variety' : r.critic,
          isTopCritic: true,
          isFresh,
          originalScore: scoreStr,
          quote: r.quote,
          dateStr
        });
      });
  }

  const positiveQuotesConcert = [
    `${artistName} turns "${title}" into a visceral, arena-rattling theatrical event that rewards every decibel in ${formatTag || 'surround sound'}.`,
    `An electric, impeccably paced concert showcase—capturing the scale of the stadium without losing ${artistName}'s close-up intimacy.`,
    `Shot with kinetic precision and booming clarity, "${title}" sets a high bar for modern pop concert cinema.`,
    `More than a filmed setlist: "${title}" bottles the roar of tens of thousands of fans into nearly two hours of pure adrenaline.`
  ];

  const mixedQuotesConcert = [
    `Built primarily for the dedicated fanbase, "${title}" dazzles visually even when the backstage pacing dips between anthems.`,
    `${artistName} commands the stage effortlessly, though casual viewers may wish for deeper documentary context.`
  ];

  const positiveQuotesFeature = [
    `${artistName} delivers a magnetic screen turn in "${title}", anchoring every dramatic beat with unexpected restraint and charisma.`,
    `Richly photographed and emotionally sharp, "${title}" proves ${artistName} is a genuine force on the silver screen.`,
    `Vibrant, confident filmmaking elevated by ${artistName}'s star-making presence and an unforgettable soundtrack.`
  ];

  const mixedQuotesFeature = [
    `"${title}" coasts on ${artistName}'s undeniable screen appeal, even as the screenplay takes familiar detours.`,
    `An ambitious swing with glossy visuals and strong musicality, though its second act loses momentum.`
  ];

  const rottenQuotesFeature = [
    `Despite ${artistName}'s committed screen effort, "${title}" struggles beneath a muddled script and uneven tone.`,
    `Glossy production values cannot disguise a thin premise that leaves its lead performer stranded.`
  ];

  const targetCount = 6;
  const needed = Math.max(0, targetCount - reviews.length);

  for (let i = 0; i < needed; i++) {
    const outletEntry = CRITIC_OUTLETS[(seed + i * 3) % CRITIC_OUTLETS.length];
    const alreadyHasOutlet = reviews.some(r => r.outlet === outletEntry.outlet);
    const chosenOutlet = alreadyHasOutlet
      ? CRITIC_OUTLETS[(seed + i * 3 + 1) % CRITIC_OUTLETS.length]
      : outletEntry;

    // Match overall fresh ratio roughly to tomatometer
    const thresholdSlot = Math.round(((i + 0.5) / needed) * 100);
    const isFresh = tomatometer >= 60 ? thresholdSlot <= tomatometer + 10 : thresholdSlot <= tomatometer - 5;

    let quotePool: string[];
    if (isConcert) {
      quotePool = isFresh ? positiveQuotesConcert : mixedQuotesConcert;
    } else {
      quotePool = isFresh ? positiveQuotesFeature : tomatometer < 45 ? rottenQuotesFeature : mixedQuotesFeature;
    }
    const quote = quotePool[(seed + i) % quotePool.length];
    const grade = isFresh
      ? pickFrom(['4/5', 'A-', '4.5/5', '8.5/10', 'B+', '9/10'], seed, i)
      : pickFrom(['2/5', 'C+', '2.5/5', '4.5/10'], seed, i);

    reviews.push({
      id: `${id}-critic-${i}`,
      criticName: chosenOutlet.criticName,
      outlet: chosenOutlet.outlet,
      isTopCritic: chosenOutlet.isTopCritic,
      isFresh,
      originalScore: grade,
      quote,
      dateStr
    });
  }

  return reviews;
}

function buildAudienceReviewsForMovie(params: {
  id: string;
  title: string;
  artistName: string;
  popcornmeter: number;
  imdbScore: number;
  isConcert: boolean;
  dateStr: string;
  seed: number;
  existingReviews?: CompletedFilm['reviews'];
}): MovieAudienceReview[] {
  const { id, title, artistName, popcornmeter, imdbScore, isConcert, dateStr, seed, existingReviews } = params;
  const list: MovieAudienceReview[] = [];

  if (existingReviews) {
    const lb = existingReviews.find(r => r.source === 'Letterboxd');
    if (lb) {
      const stars = Math.max(1, Math.min(5, Math.round(lb.score || popcornmeter / 20)));
      list.push({
        id: `${id}-lb-aud`,
        username: 'letterboxd_verified',
        verifiedTicket: true,
        stars,
        imdbRating: Math.max(2, Math.min(10, Math.round(stars * 2))),
        headline: stars >= 4 ? `Absolute theatrical magic from ${artistName}` : `Worth watching for ${artistName}`,
        body: lb.quote,
        dateStr,
        helpfulYes: 410 + (seed % 320),
        helpfulTotal: 455 + (seed % 340)
      });
    }
  }

  const concertHeadlines = [
    `Felt like being front row at the stadium`,
    `Turned the theater into a full concert`,
    `Worth every penny in IMAX & Dolby`,
    `Unbelievable sound mix and cinematography`
  ];
  const concertBodies = [
    `Saw "${title}" opening weekend with a packed crowd and everyone stood up during the encore. ${artistName} sounded unreal in theater speakers.`,
    `The camera work and crowd transitions gave me chills the entire runtime. Already planning a second rewatch.`,
    `Whether you went to the tour live or missed tickets, "${title}" captures every pyro cue, choreography break, and vocal run cleanly.`
  ];

  const featureHeadlines = [
    `${artistName} completely owns the big screen`,
    `Best music-to-cinema crossover in years`,
    `Went in curious, left blown away`,
    `Great score, compelling lead performance`
  ];
  const featureBodies = [
    `Didn't expect "${title}" to hit this hard emotionally. ${artistName} holds every close-up naturally and the soundtrack ties it all together.`,
    `Pacing flies by and the theater audience actually applauded at the credits. Easily a standout release of the year.`,
    `Solid storytelling backed by genuinely memorable performances and crisp sound design.`
  ];

  const headlines = isConcert ? concertHeadlines : featureHeadlines;
  const bodies = isConcert ? concertBodies : featureBodies;

  for (let i = 0; i < 4; i++) {
    const baseStars = popcornmeter >= 88 ? (i === 3 ? 4 : 5) : popcornmeter >= 70 ? (i % 2 === 0 ? 5 : 4) : 3;
    const imdbRating = Math.max(3, Math.min(10, Math.round(imdbScore + (i === 0 ? 1 : i === 3 ? -1 : 0))));
    const yes = 85 + ((seed + i * 47) % 340);
    list.push({
      id: `${id}-aud-${i}`,
      username: AUDIENCE_USERNAMES[(seed + i) % AUDIENCE_USERNAMES.length],
      verifiedTicket: i < 3,
      stars: baseStars,
      imdbRating,
      headline: headlines[(seed + i) % headlines.length],
      body: bodies[(seed + i) % bodies.length],
      dateStr,
      helpfulYes: yes,
      helpfulTotal: yes + 12 + (seed % 28)
    });
  }

  return list;
}

export function buildPlayerMovieCatalog(artist: ArtistProfile): PlayerMovieRecord[] {
  const results: PlayerMovieRecord[] = [];

  // 1. Player Concert Films
  (artist.concertFilms || []).forEach(film => {
    const seed = hashSeed(`${film.id}-${film.title}`);
    const releaseYear = film.releaseDate?.year || artist.currentYear;
    const releaseSortKey =
      (film.releaseDate?.year || 2025) * 10000 +
      ((film.releaseDate?.month ?? 0) + 1) * 100 +
      (film.releaseDate?.day || 1);

    const scoresPending = film.releaseRoute === 'Theatrical' && film.reviewsRevealed === false && film.rtCriticScore == null;
    const rtCritic = film.rtCriticScore ?? (scoresPending ? null : 82);
    const rtAudience = film.rtAudienceScore ?? (scoresPending ? null : 92);

    const tomatoState: PlayerMovieRecord['tomatoState'] =
      rtCritic == null ? 'pending' : rtCritic >= 75 ? 'certified_fresh' : rtCritic >= 60 ? 'fresh' : 'rotten';
    const popcornState: PlayerMovieRecord['popcornState'] =
      rtAudience == null ? 'pending' : rtAudience >= 88 ? 'verified_hot' : rtAudience >= 60 ? 'fresh' : 'spilled';

    const imdbScore =
      rtCritic == null || rtAudience == null
        ? null
        : Number(Math.min(9.6, Math.max(5.1, (rtCritic * 0.42 + rtAudience * 0.58) / 10.6)).toFixed(1));
    const metascore =
      rtCritic == null ? null : Math.min(96, Math.max(44, Math.round(rtCritic * 0.88 + (seed % 7) - 3)));
    const metascoreTier: PlayerMovieRecord['metascoreTier'] =
      (metascore || 70) >= 61 ? 'green' : (metascore || 70) >= 40 ? 'yellow' : 'red';

    const rawVotes =
      (film.estimatedTicketsSold || 0) * 0.018 +
      (film.streamingDeal?.projectedViews || 0) * 0.004 +
      (artist.stats.followers || 100000) * 0.002;
    const imdbVotes = Math.max(2400, Math.round(rawVotes + (seed % 4500)));

    const wonAwards = (film.awards || []).filter(a => a.status === 'Won');
    const nomAwards = (film.awards || []).filter(a => a.status === 'Nominated');
    let awardsBadgeText: string | null = null;
    if (wonAwards.length > 0 && nomAwards.length > 0) {
      awardsBadgeText = `Won ${wonAwards.length} ${wonAwards[0].body} Award${wonAwards.length > 1 ? 's' : ''} · ${nomAwards.length} nomination${nomAwards.length > 1 ? 's' : ''}`;
    } else if (wonAwards.length > 0) {
      awardsBadgeText = `Won ${wonAwards.length} ${wonAwards[0].body} Award${wonAwards.length > 1 ? 's' : ''} (${wonAwards[0].category})`;
    } else if (nomAwards.length > 0) {
      awardsBadgeText = `Nominated for ${nomAwards.length} major award${nomAwards.length > 1 ? 's' : ''} (${nomAwards[0].body})`;
    } else if (film.hitNo1DomesticWeekend) {
      awardsBadgeText = '#1 Domestic Box Office Opening Weekend';
    }

    const styleName =
      film.filmStyle === 'doc_hybrid'
        ? ['Documentary', 'Music', 'Concert']
        : film.filmStyle === 'acoustic_session'
        ? ['Music', 'Documentary']
        : ['Music', 'Concert'];

    const director = film.directorCredit || 'Tour Broadcast Unit';
    const dateStr = formatFilmDate(film.releaseDate);
    const totalBox = film.worldwideBoxOffice || 0;
    const popRank = Math.max(
      1,
      Math.min(180, Math.round(65 - Math.min(45, totalBox / 3_500_000) - ((imdbScore || 7.5) - 7) * 8 + (seed % 9)))
    );

    const isImax = film.screenFormat === 'imax_dolby_4dx';
    const consensusText =
      rtCritic == null
        ? `Early audience reactions and trade reviews for "${film.title}" are tallying following its theatrical premiere.`
        : rtCritic >= 82
        ? `Anchored by ${artist.name}'s commanding stagecraft and lush ${isImax ? 'large-format' : 'multi-camera'} cinematography, "${titleCase(film.title)}" captures the electric euphoria of ${film.tourName} with dazzling polish.`
        : rtCritic >= 65
        ? `Delivering crowd-pleasing spectacle and powerhouse live vocals, "${film.title}" offers fans a vibrant front-row pass to ${artist.name}'s ${film.tourName}.`
        : `While devoted fans will savor ${artist.name}'s live arrangements, "${titleCase(film.title)}" rarely ventures beyond standard concert-film conventions.`;

    const audienceSays =
      rtAudience == null
        ? 'Opening night audience scores are currently verifying.'
        : `Verified concertgoers praise the booming sound mix, energetic crowd atmosphere, and ${artist.name}'s nonstop stage charisma${film.cinemaScore ? ` (${film.cinemaScore} CinemaScore)` : ''}.`;

    results.push({
      id: `cf-${film.id}`,
      sourceKind: 'concert_film',
      concertFilm: film,
      title: film.title,
      subtitle: film.subtitle || film.tourName,
      year: releaseYear,
      releaseDateLabel: dateStr,
      releaseSortKey,
      poster: film.poster || artist.profilePic || null,
      backdrop: film.premierePhoto || film.poster || artist.headerPic || artist.profilePic || null,
      posterPalette: POSTER_PALETTES[seed % POSTER_PALETTES.length],
      runtimeMinutes: film.runtimeMinutes || 114,
      runtimeFormatted: formatRuntimeHM(film.runtimeMinutes || 114),
      mpaaRating: 'PG-13',
      genres: styleName,
      logline: `${artist.name} brings the landmark ${film.tourName} (${film.tourType}) to ${
        film.releaseRoute === 'Theatrical'
          ? `${film.peakScreens.toLocaleString()} cinemas worldwide`
          : film.streamingDeal?.platform || 'global streaming'
      }.`,
      synopsis: `Filmed live across the monumental ${film.tourName}, ${artist.name} headlines an immersive ${film.runtimeMinutes}-minute theatrical and sonic experience featuring full-scale stage production, archival backstage moments, and career-defining performances of ${
        film.linkedAlbumTitles.length > 0 ? film.linkedAlbumTitles.slice(0, 2).join(' & ') : 'fan-favorite hits'
      }.`,
      director,
      writers: [artist.name, director],
      distributor: film.distributorName,
      productionCompanies: [
        `${artist.name} Touring Pictures`,
        film.distributorName
      ],
      releaseRoute: film.releaseRoute,
      phaseLabel: film.phase,
      streamingPlatform: film.streamingDeal?.platform,
      budget: film.totalBudgetPaid || film.productionBudget || 0,
      openingWeekendDomestic: film.openingWeekendDomestic || 0,
      openingWeekendWorldwide: film.openingWeekendWorldwide || 0,
      domesticBoxOffice: film.domesticBoxOffice || 0,
      internationalBoxOffice: film.internationalBoxOffice || 0,
      worldwideBoxOffice: film.worldwideBoxOffice || 0,
      cinemaScore: film.cinemaScore,
      soundMix: isImax ? '12-Channel IMAX / Dolby Atmos' : 'Dolby Atmos',
      aspectRatio: isImax ? '1.90 : 1 (IMAX)' : '2.39 : 1',
      scoresPending,
      imdbScore,
      imdbVotes,
      imdbVotesCompact: formatCompactVotes(imdbVotes),
      metascore,
      metascoreTier,
      popularityRank: popRank,
      popularityDelta: ((seed % 19) - 5),
      awardsBadgeText,
      tomatometer: rtCritic,
      tomatoState,
      criticReviewCount: rtCritic == null ? 0 : 28 + (seed % 34),
      popcornmeter: rtAudience,
      popcornState,
      audienceRatingCountLabel:
        rtAudience == null
          ? 'Pending Verification'
          : `${formatCompactVotes(Math.max(2500, Math.round(imdbVotes * 0.65)))}+ Verified Ratings`,
      criticsConsensus: consensusText,
      audienceSays,
      cast: buildPlayerCast(artist, 'Self', director, true),
      criticReviews:
        rtCritic == null
          ? []
          : buildCriticReviewsForMovie({
              id: film.id,
              title: film.title,
              artistName: artist.name,
              tomatometer: rtCritic,
              isConcert: true,
              dateStr,
              seed,
              formatTag: isImax ? 'IMAX / Dolby Atmos' : 'Dolby Atmos'
            }),
      audienceReviews:
        rtAudience == null || imdbScore == null
          ? []
          : buildAudienceReviewsForMovie({
              id: film.id,
              title: film.title,
              artistName: artist.name,
              popcornmeter: rtAudience,
              imdbScore,
              isConcert: true,
              dateStr,
              seed
            })
    });
  });

  // 2. Player Hollywood / Acting Films (`completedFilms`)
  (artist.completedFilms || []).forEach(film => {
    const seed = hashSeed(`${film.id}-${film.movieTitle}`);
    const releaseYear = film.releaseDate?.year || artist.currentYear;
    const releaseSortKey =
      (film.releaseDate?.year || 2025) * 10000 +
      ((film.releaseDate?.month ?? 0) + 1) * 100 +
      (film.releaseDate?.day || 1);

    const linkedSong = film.leadSongId
      ? (artist.songs || []).find(s => s.id === film.leadSongId)
      : undefined;

    const rtCritic = Math.max(5, Math.min(100, film.rottenTomatoesScore));
    const rtAudience = Math.max(
      15,
      Math.min(99, Math.round((film.letterboxdScore * 0.6 + rtCritic * 0.4) + ((seed % 9) - 3)))
    );

    const tomatoState: PlayerMovieRecord['tomatoState'] =
      rtCritic >= 75 ? 'certified_fresh' : rtCritic >= 60 ? 'fresh' : 'rotten';
    const popcornState: PlayerMovieRecord['popcornState'] =
      rtAudience >= 86 ? 'verified_hot' : rtAudience >= 60 ? 'fresh' : 'spilled';

    const imdbScore = Number(
      Math.min(9.5, Math.max(3.4, (rtCritic * 0.45 + film.letterboxdScore * 0.55) / 10.7)).toFixed(1)
    );
    const metascore = Math.min(96, Math.max(22, Math.round(rtCritic * 0.92 + ((seed % 9) - 4))));
    const metascoreTier: PlayerMovieRecord['metascoreTier'] =
      metascore >= 61 ? 'green' : metascore >= 40 ? 'yellow' : 'red';

    const imdbVotes = Math.max(
      6800,
      Math.round((film.totalBoxOffice || 10_000_000) / 1150 + (artist.stats.followers || 100000) * 0.003 + (seed % 9000))
    );

    const genres =
      film.type === 'Musical Comedy'
        ? ['Comedy', 'Musical', 'Romance']
        : film.type === 'Dramatic Special'
        ? ['Drama', 'Music']
        : ['Action', 'Adventure', 'Drama'];

    const mpaaRating: PlayerMovieRecord['mpaaRating'] =
      film.type === 'Dramatic Special' ? 'R' : 'PG-13';

    const runtimeMinutes =
      film.type === 'Hollywood Blockbuster'
        ? 128 + (seed % 24)
        : film.type === 'Dramatic Special'
        ? 112 + (seed % 18)
        : 102 + (seed % 16);

    const director = FEATURE_DIRECTORS[seed % FEATURE_DIRECTORS.length];
    const distributor = FEATURE_STUDIOS[(seed + 2) % FEATURE_STUDIOS.length];
    const domTotal = Math.round((film.totalBoxOffice || 0) * 0.46);
    const intlTotal = Math.max(0, (film.totalBoxOffice || 0) - domTotal);
    const dateStr = formatFilmDate(film.releaseDate);
    const estBudget =
      film.type === 'Hollywood Blockbuster'
        ? 95_000_000 + (seed % 45) * 1_000_000
        : film.type === 'Dramatic Special'
        ? 18_000_000 + (seed % 12) * 1_000_000
        : 34_000_000 + (seed % 18) * 1_000_000;

    const awardsBadgeText =
      film.status === 'Critics Darling'
        ? 'Critics Darling · Festival & Awards Contender'
        : film.status === 'Blockbuster Hit' && film.totalBoxOffice >= 200_000_000
        ? `Box Office Milestone (${formatFilmMoney(film.totalBoxOffice)} Worldwide)`
        : film.status === 'Indie Cult Favorite'
        ? 'Indie Cult Favorite Selection'
        : null;

    const consensusText =
      rtCritic >= 75
        ? `Led by a breakout screen turn from ${artist.name} as ${film.role}, "${film.movieTitle}" balances ${
            film.type === 'Hollywood Blockbuster' ? 'thrilling spectacle' : 'emotional depth'
          } with brisk, confident direction from ${director}.`
        : rtCritic >= 55
        ? `Though its script hits familiar beats, ${artist.name} brings enough star wattage to "${film.movieTitle}" to keep audiences thoroughly entertained.`
        : `Even with ${artist.name}'s unmistakable screen presence, "${film.movieTitle}" buckles under uneven pacing and an unfocused script.`;

    const audienceSays =
      rtAudience >= 75
        ? `Movie fans highlight ${artist.name}'s chemistry on screen${
            linkedSong ? `, standout original track "${linkedSong.title}",` : ''
          } and high replay value.`
        : `Audiences appreciate the production gloss and ${artist.name}'s performance, though reactions to the story remain split.`;

    const popRank = Math.max(
      1,
      Math.min(180, Math.round(70 - Math.min(48, film.totalBoxOffice / 4_000_000) - (imdbScore - 6.5) * 8 + (seed % 11)))
    );

    results.push({
      id: `hf-${film.id}`,
      sourceKind: 'feature_film',
      completedFilm: film,
      title: film.movieTitle,
      subtitle: `${film.type} · Starring as ${film.role}`,
      year: releaseYear,
      releaseDateLabel: dateStr,
      releaseSortKey,
      poster: linkedSong?.coverArt || artist.profilePic || null,
      backdrop: artist.headerPic || linkedSong?.coverArt || artist.profilePic || null,
      posterPalette: POSTER_PALETTES[(seed + 1) % POSTER_PALETTES.length],
      runtimeMinutes,
      runtimeFormatted: formatRuntimeHM(runtimeMinutes),
      mpaaRating,
      genres,
      logline: `${artist.name} stars as ${film.role} in director ${director}'s ${film.type.toLowerCase()} "${film.movieTitle}".`,
      synopsis: `In "${film.movieTitle}", ${artist.name} takes on the pivotal role of ${film.role} in a major ${film.type.toLowerCase()} released by ${distributor}.${
        linkedSong ? ` Featuring the original soundtrack centerpiece "${linkedSong.title}".` : ''
      }`,
      director,
      writers: [director, 'Studio Screenplay Team'],
      distributor,
      productionCompanies: [distributor],
      releaseRoute: 'Theatrical',
      phaseLabel: film.status,
      budget: estBudget,
      openingWeekendDomestic: Math.round((film.openingWeekendBoxOffice || 0) * 0.48),
      openingWeekendWorldwide: film.openingWeekendBoxOffice || 0,
      domesticBoxOffice: domTotal,
      internationalBoxOffice: intlTotal,
      worldwideBoxOffice: film.totalBoxOffice || 0,
      cinemaScore: rtAudience >= 90 ? 'A' : rtAudience >= 80 ? 'A-' : rtAudience >= 68 ? 'B+' : 'B-',
      soundMix: 'Dolby Atmos',
      aspectRatio: '2.39 : 1',
      scoresPending: false,
      imdbScore,
      imdbVotes,
      imdbVotesCompact: formatCompactVotes(imdbVotes),
      metascore,
      metascoreTier,
      popularityRank: popRank,
      popularityDelta: ((seed % 21) - 7),
      awardsBadgeText,
      tomatometer: rtCritic,
      tomatoState,
      criticReviewCount: 45 + (seed % 110),
      popcornmeter: rtAudience,
      popcornState,
      audienceRatingCountLabel: `${formatCompactVotes(Math.max(4000, Math.round(imdbVotes * 0.8)))}+ Verified Ratings`,
      criticsConsensus: consensusText,
      audienceSays,
      cast: buildPlayerCast(artist, film.role, director, false),
      criticReviews: buildCriticReviewsForMovie({
        id: film.id,
        title: film.movieTitle,
        artistName: artist.name,
        tomatometer: rtCritic,
        isConcert: false,
        dateStr,
        seed,
        existingReviews: film.reviews
      }),
      audienceReviews: buildAudienceReviewsForMovie({
        id: film.id,
        title: film.movieTitle,
        artistName: artist.name,
        popcornmeter: rtAudience,
        imdbScore,
        isConcert: false,
        dateStr,
        seed,
        existingReviews: film.reviews
      })
    });
  });

  // Sort newest first
  return results.sort((a, b) => b.releaseSortKey - a.releaseSortKey);
}

function titleCase(str: string): string {
  return str.trim();
}

export function buildPlayerStarProfile(artist: ArtistProfile, movies: PlayerMovieRecord[]): PlayerStarProfile {
  const combinedBoxOffice = movies.reduce((acc, m) => acc + (m.worldwideBoxOffice || 0), 0);
  const scoredTomato = movies.filter(m => m.tomatometer != null);
  const avgTomatometer =
    scoredTomato.length > 0
      ? Math.round(scoredTomato.reduce((acc, m) => acc + (m.tomatometer || 0), 0) / scoredTomato.length)
      : null;
  const certifiedFreshCount = movies.filter(m => m.tomatoState === 'certified_fresh').length;

  let awardsWonCount = 0;
  let awardsNomCount = 0;
  movies.forEach(m => {
    (m.concertFilm?.awards || []).forEach(a => {
      if (a.status === 'Won') awardsWonCount += 1;
      if (a.status === 'Nominated') awardsNomCount += 1;
    });
  });

  const fameFactor = Math.min(85, Math.round(Math.log10(Math.max(10000, artist.stats.followers || 10000)) * 9));
  const boxFactor = Math.min(40, Math.round(combinedBoxOffice / 15_000_000));
  const starmeterRank = Math.max(1, 145 - fameFactor - boxFactor - movies.length * 4);
  const deltaSeed = hashSeed(artist.name);

  const hasConcert = movies.some(m => m.sourceKind === 'concert_film');
  const hasFeature = movies.some(m => m.sourceKind === 'feature_film');
  const knownForRoles =
    hasConcert && hasFeature
      ? 'Actor · Recording Artist · Producer'
      : hasFeature
      ? 'Actor · Soundtrack Artist'
      : 'Recording Artist · Concert Performer · Executive Producer';

  return {
    artistName: artist.name,
    avatar: artist.profilePic || null,
    starmeterRank,
    starmeterDelta: ((deltaSeed % 14) - 2),
    knownForRoles,
    totalCredits: movies.length,
    combinedBoxOffice,
    avgTomatometer,
    certifiedFreshCount,
    awardsWonCount,
    awardsNomCount
  };
}

export function getPlayerMovieStorageKey(artistId: string, prefix: 'imdb' | 'rt'): string {
  return `music_sim_${prefix}_state_${artistId}`;
}
