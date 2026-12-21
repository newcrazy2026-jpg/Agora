import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArtistProfile,
  ConcertFilm,
  ConcertFilmDirectorTier,
  ConcertFilmDistributor,
  ConcertFilmMarketingTier,
  ConcertFilmPremiereCity,
  ConcertFilmPremiereType,
  ConcertFilmProductionTier,
  ConcertFilmReleaseRoute,
  ConcertFilmScreenFormat,
  ConcertFilmStreamingOffer,
  ConcertFilmStyle,
  Tour,
  TourType,
  Tweet
} from '../../types';
import { Camera, Disc, Film, ShoppingBag } from 'lucide-react';
import { Icons } from '../../constants';
import {
  CONCERT_FILM_DIRECTORS,
  CONCERT_FILM_DISTRIBUTORS,
  CONCERT_FILM_MARKETING_TIERS,
  CONCERT_FILM_PREMIERE_OPTIONS,
  CONCERT_FILM_PRODUCTION_TIERS,
  CONCERT_FILM_SCREEN_FORMATS,
  CONCERT_FILM_STYLES,
  CONCERT_FILM_TRAILER_TIERS,
  PREMIERE_CITIES,
  buildConcertFilmAnnouncementTweet,
  buildConcertFilmStreamingTweet,
  buildFilmTrailerTweet,
  buildFilmTrailerYouTubeVideo,
  buildPremierePhotoTweet,
  createCinemaMerchItems,
  createLiveAlbumTracksFromFilm,
  estimateTheatricalBoxOffice,
  formatFilmMoney,
  generateFilmReviewsAndScore,
  generateStreamingOffers,
  getConcertFilmBudgets,
  getConcertFilmLinkedAlbums,
  getTourAttendanceTotal,
  getTourGrossTotal,
  isTourEligibleForFilm
} from './concertFilmUtils';
import ConcertFilmPitchModal from './ConcertFilmPitchModal';

interface ConcertFilmStudioAppProps {
  artist: ArtistProfile;
  preselectedTourId?: string | null;
  onUpdateArtist: (updated: ArtistProfile) => void;
  onFilmCreated: (filmId: string) => void;
}

const ConcertFilmStudioApp: React.FC<ConcertFilmStudioAppProps> = ({
  artist,
  preselectedTourId,
  onUpdateArtist,
  onFilmCreated
}) => {
  const existingFilms = artist.concertFilms || [];
  const filmedTourIds = useMemo(() => new Set(existingFilms.map(f => f.tourId)), [existingFilms]);

  const eligibleTours = useMemo(
    () => (artist.tours || []).filter(t => isTourEligibleForFilm(t) && !filmedTourIds.has(t.id)),
    [artist.tours, filmedTourIds]
  );

  const [selectedTourId, setSelectedTourId] = useState<string>(() => {
    if (preselectedTourId && eligibleTours.some(t => t.id === preselectedTourId)) {
      return preselectedTourId;
    }
    return eligibleTours[0]?.id || '';
  });

  useEffect(() => {
    if (preselectedTourId && eligibleTours.some(t => t.id === preselectedTourId)) {
      setSelectedTourId(preselectedTourId);
    } else if (!eligibleTours.some(t => t.id === selectedTourId)) {
      setSelectedTourId(eligibleTours[0]?.id || '');
    }
  }, [preselectedTourId, eligibleTours, selectedTourId]);

  const selectedTour: Tour | undefined = useMemo(
    () => eligibleTours.find(t => t.id === selectedTourId),
    [eligibleTours, selectedTourId]
  );

  const [filmTitle, setFilmTitle] = useState<string>('');
  const [subtitle, setSubtitle] = useState<string>('The Concert Film');
  const [filmStyle, setFilmStyle] = useState<ConcertFilmStyle>('live_concert');
  const [directorTier, setDirectorTier] = useState<ConcertFilmDirectorTier>('auteur');
  const [runtimeMinutes, setRuntimeMinutes] = useState<number>(112);
  const [customPoster, setCustomPoster] = useState<string | null>(null);

  const [premiereType, setPremiereType] = useState<ConcertFilmPremiereType>('red_carpet_premiere');
  const [premiereCity, setPremiereCity] = useState<ConcertFilmPremiereCity>('Los Angeles');
  const [premierePhoto, setPremierePhoto] = useState<string | null>(null);

  const [productionTier, setProductionTier] = useState<ConcertFilmProductionTier>('cinema_atmos');
  const [screenFormat, setScreenFormat] = useState<ConcertFilmScreenFormat>('standard');
  const [marketingTier, setMarketingTier] = useState<ConcertFilmMarketingTier>('national_cinema');
  const [trailerTierId, setTrailerTierId] = useState<'none' | 'organic_drop' | 'paid_blitz'>('organic_drop');

  const [releaseRoute, setReleaseRoute] = useState<ConcertFilmReleaseRoute>('Theatrical');
  const [distributor, setDistributor] = useState<ConcertFilmDistributor>('AMC / Direct Exhibitor');
  const [theatricalRunDays, setTheatricalRunDays] = useState<number>(35);

  // Optional player-controlled tie-ins (player does NOT have to release a live album)
  const [includeLiveAlbum, setIncludeLiveAlbum] = useState<boolean>(false);
  const [includeCinemaMerch, setIncludeCinemaMerch] = useState<boolean>(true);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [pendingPitchOffers, setPendingPitchOffers] = useState<ConcertFilmStreamingOffer[] | null>(null);

  const posterInputRef = useRef<HTMLInputElement | null>(null);
  const premiereInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!selectedTour) return;
    const cleanTourName = selectedTour.name.replace(/\s*\(Opening.*\)$/i, '').trim();
    setFilmTitle(`${artist.name}: ${cleanTourName}`);
    setCustomPoster(selectedTour.poster || null);
    setPremierePhoto(null);
    setErrorMsg(null);
  }, [selectedTour?.id, artist.name]);

  const activePoster = customPoster ?? selectedTour?.poster ?? null;

  const trailerConfig =
    CONCERT_FILM_TRAILER_TIERS.find(t => t.id === trailerTierId) || CONCERT_FILM_TRAILER_TIERS[1];
  const directorConfig =
    CONCERT_FILM_DIRECTORS.find(d => d.id === directorTier) || CONCERT_FILM_DIRECTORS[0];
  const screenFormatConfig =
    CONCERT_FILM_SCREEN_FORMATS.find(f => f.id === screenFormat) || CONCERT_FILM_SCREEN_FORMATS[0];

  const budgets = useMemo(() => {
    if (!selectedTour) {
      return {
        productionBudget: 0,
        directorFee: 0,
        masteringBudget: 0,
        marketingBudget: 0,
        premiereCost: 0,
        trailerAdSpend: 0,
        totalBudget: 0
      };
    }
    return getConcertFilmBudgets({
      tour: selectedTour,
      productionTier,
      marketingTier,
      releaseRoute,
      filmStyle,
      directorTier,
      screenFormat,
      premiereType,
      trailerTierId
    });
  }, [
    selectedTour,
    productionTier,
    marketingTier,
    releaseRoute,
    filmStyle,
    directorTier,
    screenFormat,
    premiereType,
    trailerTierId
  ]);

  const theatricalPreview = useMemo(() => {
    if (!selectedTour || releaseRoute !== 'Theatrical') return null;
    return estimateTheatricalBoxOffice({
      artist,
      tour: selectedTour,
      productionTier,
      marketingTier,
      distributor,
      theatricalRunDays,
      filmStyle,
      directorTier,
      screenFormat,
      premiereType,
      trailerPresaleMult: trailerConfig.presaleMult
    });
  }, [
    artist,
    selectedTour,
    productionTier,
    marketingTier,
    distributor,
    theatricalRunDays,
    releaseRoute,
    filmStyle,
    directorTier,
    screenFormat,
    premiereType,
    trailerConfig.presaleMult
  ]);

  const handleFileUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    target: 'poster' | 'premiere'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        if (target === 'poster') setCustomPoster(reader.result);
        else setPremierePhoto(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const totalDaysElapsed = artist.currentYear * 365 + artist.currentMonth * 30 + artist.currentDay;

  const finalizeFilmSideEffects = (film: ConcertFilm, tour: Tour) => {
    const addedTweets: Tweet[] = [];
    let nextSongs = artist.songs || [];
    let nextMerch = artist.merch || [];
    let nextYoutubeVideos = artist.youtubeVideos || [];

    if (trailerTierId !== 'none') {
      addedTweets.push(
        buildFilmTrailerTweet({ artist, film, totalDaysElapsed })
      );
      nextYoutubeVideos = [
        buildFilmTrailerYouTubeVideo({
          artist,
          film,
          paidBlitz: trailerTierId === 'paid_blitz'
        }),
        ...nextYoutubeVideos
      ];
    }

    if (premierePhoto) {
      addedTweets.push(
        buildPremierePhotoTweet({ artist, film, totalDaysElapsed })
      );
    }

    if (includeLiveAlbum) {
      const { liveAlbumTitle, newTracks } = createLiveAlbumTracksFromFilm({
        artist,
        tour,
        film
      });
      if (newTracks.length > 0) {
        nextSongs = [...nextSongs, ...newTracks];
        film.liveAlbumReleased = true;
        film.liveAlbumTitle = liveAlbumTitle;
      }
    }

    if (includeCinemaMerch && film.releaseRoute === 'Theatrical') {
      const cinemaItems = createCinemaMerchItems({ artist, film });
      nextMerch = [...cinemaItems, ...nextMerch];
      film.cinemaMerchLaunched = true;
      film.cinemaMerchRevenue = 0;
      film.cinemaMerchUnitsSold = 0;
    }

    return { addedTweets, nextSongs, nextMerch, nextYoutubeVideos };
  };

  const handleGreenlight = () => {
    if (!selectedTour) return;
    const cleanTitle = filmTitle.trim();
    if (!cleanTitle) {
      setErrorMsg('Enter a title for your concert film.');
      return;
    }
    if (artist.stats.money < budgets.totalBudget) {
      setErrorMsg(
        `Insufficient funds. Need ${formatFilmMoney(budgets.totalBudget)} for filming, director, mastering & rollout.`
      );
      return;
    }
    setErrorMsg(null);

    if (releaseRoute === 'Streaming') {
      const offers = generateStreamingOffers({
        artist,
        tour: selectedTour,
        productionTier,
        marketingTier,
        isPostTheatrical: false,
        filmStyle,
        directorTier
      });
      setPendingPitchOffers(offers);
      return;
    }

    const distCfg =
      CONCERT_FILM_DISTRIBUTORS.find(d => d.id === distributor) || CONCERT_FILM_DISTRIBUTORS[0];
    const linkedAlbums = getConcertFilmLinkedAlbums(artist, selectedTour);
    const filmId = `concert-film-${Date.now()}`;
    const peakScreens = theatricalPreview?.peakScreens || 2000;

    const newFilm: ConcertFilm = {
      id: filmId,
      tourId: selectedTour.id,
      tourName: selectedTour.name,
      tourType: selectedTour.type,
      tourGross: getTourGrossTotal(selectedTour),
      tourAttendance: getTourAttendanceTotal(selectedTour),
      title: cleanTitle,
      subtitle: subtitle.trim() || undefined,
      directorCredit: directorConfig.exampleCredit,
      directorTier,
      directorFee: budgets.directorFee,
      filmStyle,
      screenFormat,
      avgTicketPrice: screenFormatConfig.avgTicketPrice,
      premiereType,
      premiereCity: premiereType === 'red_carpet_premiere' ? premiereCity : undefined,
      premierePhoto: premierePhoto || null,
      premiereTweetPosted: Boolean(premierePhoto),
      trailerDropped: trailerTierId !== 'none',
      trailerAdSpend: budgets.trailerAdSpend,
      trailerPresaleMult: trailerConfig.presaleMult,
      liveAlbumReleased: false,
      cinemaMerchLaunched: false,
      runtimeMinutes,
      poster: activePoster,
      productionTier,
      marketingTier,
      productionBudget: budgets.productionBudget,
      masteringBudget: budgets.masteringBudget,
      marketingBudget: budgets.marketingBudget,
      totalBudgetPaid: budgets.totalBudget,
      distributorName: distributor,
      releaseRoute: 'Theatrical',
      phase: 'In Theaters',
      releaseDate: {
        day: artist.currentDay,
        month: artist.currentMonth,
        year: artist.currentYear
      },
      releaseTotalDay: totalDaysElapsed,
      theatricalRunDays,
      daysInTheatersElapsed: 0,
      exhibitorCutPct: distCfg.exhibitorCutPct,
      distributorFeePct: distCfg.distributorFeePct,
      openingWeekendDomestic: 0,
      openingWeekendInternational: 0,
      openingWeekendWorldwide: 0,
      openingWeekendPosted: false,
      domesticBoxOffice: 0,
      internationalBoxOffice: 0,
      worldwideBoxOffice: 0,
      exhibitorCutTotal: 0,
      distributorFeeTotal: 0,
      artistTheatricalNet: 0,
      streamingBoostDaysLeft: 0,
      catalogAlbumSalesBoosted: 0,
      catalogStreamsBoosted: 0,
      linkedAlbumTitles: linkedAlbums,
      setlistSongIds: selectedTour.setlist || [],
      milestonesTweeted: [],
      theatricalWrapTweetPosted: false,
      dailyBoxOfficeHistory: [],
      peakScreens,
      currentScreens: peakScreens,
      estimatedTicketsSold: 0,
      boxOfficeBadges: [],
      awards: []
    };

    const launchTweet = buildConcertFilmAnnouncementTweet({
      artist,
      film: newFilm,
      totalDaysElapsed
    });

    const { addedTweets, nextSongs, nextMerch, nextYoutubeVideos } = finalizeFilmSideEffects(
      newFilm,
      selectedTour
    );

    onUpdateArtist({
      ...artist,
      songs: nextSongs,
      merch: nextMerch,
      youtubeVideos: nextYoutubeVideos,
      concertFilms: [newFilm, ...existingFilms],
      tweets: [...addedTweets, launchTweet, ...(artist.tweets || [])],
      stats: {
        ...artist.stats,
        money: artist.stats.money - budgets.totalBudget,
        prestige: Math.min(100, (artist.stats.prestige || 20) + 3)
      }
    });
    onFilmCreated(filmId);
  };

  const handleSignDirectStreamer = (offer: ConcertFilmStreamingOffer) => {
    if (!selectedTour) return;
    if (artist.stats.money < budgets.totalBudget) {
      setErrorMsg(`Insufficient funds to cover production costs (${formatFilmMoney(budgets.totalBudget)}).`);
      setPendingPitchOffers(null);
      return;
    }

    const cleanTitle = filmTitle.trim() || `${artist.name}: ${selectedTour.name}`;
    const linkedAlbums = getConcertFilmLinkedAlbums(artist, selectedTour);
    const filmId = `concert-film-${Date.now()}`;
    const isMgBonus = offer.dealStructure === 'mg_plus_bonus';
    const initialBonus = isMgBonus
      ? 0
      : Math.round(offer.performanceBonusCap * (0.4 + Math.random() * 0.45));
    const totalPayout = offer.upfrontLicenseFee + initialBonus;

    const newFilm: ConcertFilm = {
      id: filmId,
      tourId: selectedTour.id,
      tourName: selectedTour.name,
      tourType: selectedTour.type,
      tourGross: getTourGrossTotal(selectedTour),
      tourAttendance: getTourAttendanceTotal(selectedTour),
      title: cleanTitle,
      subtitle: subtitle.trim() || undefined,
      directorCredit: directorConfig.exampleCredit,
      directorTier,
      directorFee: budgets.directorFee,
      filmStyle,
      screenFormat: 'standard',
      premiereType,
      premiereCity: premiereType === 'red_carpet_premiere' ? premiereCity : undefined,
      premierePhoto: premierePhoto || null,
      premiereTweetPosted: Boolean(premierePhoto),
      trailerDropped: trailerTierId !== 'none',
      trailerAdSpend: budgets.trailerAdSpend,
      trailerPresaleMult: trailerConfig.presaleMult,
      liveAlbumReleased: false,
      cinemaMerchLaunched: false,
      runtimeMinutes,
      poster: activePoster,
      productionTier,
      marketingTier,
      productionBudget: budgets.productionBudget,
      masteringBudget: budgets.masteringBudget,
      marketingBudget: budgets.marketingBudget,
      totalBudgetPaid: budgets.totalBudget,
      distributorName: 'Direct-to-Streamer',
      releaseRoute: 'Streaming',
      phase: 'Streaming Exclusive',
      releaseDate: {
        day: artist.currentDay,
        month: artist.currentMonth,
        year: artist.currentYear
      },
      releaseTotalDay: totalDaysElapsed,
      theatricalRunDays: 0,
      daysInTheatersElapsed: 0,
      exhibitorCutPct: 0,
      distributorFeePct: 0,
      openingWeekendDomestic: 0,
      openingWeekendInternational: 0,
      openingWeekendWorldwide: 0,
      domesticBoxOffice: 0,
      internationalBoxOffice: 0,
      worldwideBoxOffice: 0,
      exhibitorCutTotal: 0,
      distributorFeeTotal: 0,
      artistTheatricalNet: 0,
      streamingDeal: {
        platform: offer.platform,
        dealType: 'Direct Exclusive',
        dealStructure: offer.dealStructure || 'flat_upfront',
        upfrontLicenseFee: offer.upfrontLicenseFee,
        performanceBonusEarned: initialBonus,
        totalPayout,
        contractMonths: offer.contractMonths,
        projectedViews: offer.projectedViews,
        signedDate: {
          day: artist.currentDay,
          month: artist.currentMonth,
          year: artist.currentYear
        },
        signedTotalDay: totalDaysElapsed,
        negotiated: Boolean(offer.negotiated),
        weeklyRankings: [],
        totalHoursWatched: 0
      },
      streamingBoostDaysLeft: 21,
      catalogAlbumSalesBoosted: 0,
      catalogStreamsBoosted: 0,
      linkedAlbumTitles: linkedAlbums,
      setlistSongIds: selectedTour.setlist || [],
      milestonesTweeted: [],
      dailyBoxOfficeHistory: [],
      peakScreens: 0,
      estimatedTicketsSold: 0,
      boxOfficeBadges: [],
      awards: []
    };

    const reviews = generateFilmReviewsAndScore({ film: newFilm, artist });
    newFilm.rtCriticScore = reviews.rtCriticScore;
    newFilm.rtAudienceScore = reviews.rtAudienceScore;
    newFilm.cinemaScore = reviews.cinemaScore;
    newFilm.reviewsRevealed = true;

    const dealTweet = buildConcertFilmStreamingTweet({
      artist,
      film: newFilm,
      platform: offer.platform,
      totalPayout,
      isPostTheatrical: false,
      totalDaysElapsed
    });

    const { addedTweets, nextSongs, nextMerch, nextYoutubeVideos } = finalizeFilmSideEffects(
      newFilm,
      selectedTour
    );

    setPendingPitchOffers(null);
    onUpdateArtist({
      ...artist,
      songs: nextSongs,
      merch: nextMerch,
      youtubeVideos: nextYoutubeVideos,
      concertFilms: [newFilm, ...existingFilms],
      tweets: [...addedTweets, dealTweet, ...(artist.tweets || [])],
      stats: {
        ...artist.stats,
        money: artist.stats.money - budgets.totalBudget + totalPayout,
        prestige: Math.min(100, (artist.stats.prestige || 20) + 4)
      }
    });
    onFilmCreated(filmId);
  };

  if (eligibleTours.length === 0) {
    const completedArenaOrStadiumCount = (artist.tours || []).filter(isTourEligibleForFilm).length;
    return (
      <div className="p-4 space-y-4">
        <div className="rounded-2xl bg-[#0c0d14] border border-white/[0.08] p-6 text-center space-y-3">
          <div className="w-12 h-12 rounded-xl bg-white/[0.04] border border-white/10 flex items-center justify-center mx-auto text-[#D4A853]">
            <Film size={22} />
          </div>
          <div className="space-y-1">
            <h3 className="font-serif text-lg font-semibold text-white">
              {completedArenaOrStadiumCount > 0
                ? 'All Arena & Stadium Tours Filmed'
                : 'No Eligible Tours Ready Yet'}
            </h3>
            <p className="text-xs text-zinc-400 leading-relaxed max-w-[300px] mx-auto">
              {completedArenaOrStadiumCount > 0
                ? 'Every completed Arena and Stadium tour already has a concert film release. Wrap another run in World Tour to greenlight a new production.'
                : 'Complete an Arena Tour or Stadium Tour first. Once the final date wraps, return here to finance and release a concert movie.'}
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 space-y-6 pb-12">
      {/* 1. Tour Selection */}
      <section className="space-y-2.5">
        <p className="text-[10px] font-mono uppercase tracking-[0.18em] text-[#D4A853]">
          01. Select Completed Arena / Stadium Tour
        </p>
        <div className="space-y-2">
          {eligibleTours.map(tour => {
            const isSelected = tour.id === selectedTourId;
            return (
              <button
                key={tour.id}
                type="button"
                onClick={() => setSelectedTourId(tour.id)}
                className={`w-full text-left p-3 rounded-xl border transition-colors flex items-center gap-3 ${
                  isSelected
                    ? 'bg-[#D4A853]/10 border-[#D4A853]/60'
                    : 'bg-[#0c0d14] border-white/[0.08] hover:border-white/20'
                }`}
              >
                <div className="w-11 h-14 rounded-lg overflow-hidden bg-zinc-900 border border-white/10 shrink-0">
                  {tour.poster ? (
                    <img
                      src={tour.poster}
                      alt={tour.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-zinc-600">
                      <Icons.Globe size={16} />
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] font-mono uppercase text-[#D4A853]">{tour.type}</p>
                  <p className="font-serif text-base font-semibold text-white truncate">{tour.name}</p>
                  <p className="text-[11px] text-zinc-400 tabular-nums">
                    {formatFilmMoney(getTourGrossTotal(tour))} gross ·{' '}
                    {getTourAttendanceTotal(tour).toLocaleString()} fans
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {selectedTour && (
        <>
          {/* 2. Film Style, Title & Poster */}
          <section className="rounded-2xl bg-[#0c0d14] border border-white/[0.08] p-4 space-y-4">
            <p className="text-[10px] font-mono uppercase tracking-[0.18em] text-[#D4A853]">
              02. Film Identity, Style &amp; Poster
            </p>

            {/* Film Style Choice */}
            <div className="space-y-1.5">
              {CONCERT_FILM_STYLES.map(style => {
                const active = filmStyle === style.id;
                return (
                  <button
                    key={style.id}
                    type="button"
                    onClick={() => {
                      setFilmStyle(style.id);
                      setRuntimeMinutes(style.recommendedRuntime);
                    }}
                    className={`w-full text-left p-3 rounded-xl border transition-colors ${
                      active
                        ? 'bg-[#D4A853]/10 border-[#D4A853]/60'
                        : 'bg-black/40 border-white/[0.07] hover:border-white/20'
                    }`}
                  >
                    <p className="text-xs font-bold text-white">{style.name}</p>
                    <p className="text-[11px] text-zinc-400 mt-0.5">{style.subtitle}</p>
                  </button>
                );
              })}
            </div>

            <div className="flex gap-3.5 items-start pt-2 border-t border-white/[0.06]">
              <div className="space-y-2 shrink-0">
                <div className="w-24 aspect-[2/3] rounded-xl overflow-hidden bg-zinc-950 border border-white/15 relative">
                  {activePoster ? (
                    <img
                      src={activePoster}
                      alt="Concert film poster"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center text-zinc-600 p-2 text-center">
                      <Icons.Image size={20} />
                      <span className="text-[9px] font-mono uppercase mt-1">Poster</span>
                    </div>
                  )}
                </div>
                <input
                  ref={posterInputRef}
                  type="file"
                  accept="image/*"
                  onChange={e => handleFileUpload(e, 'poster')}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => posterInputRef.current?.click()}
                  className="w-24 min-h-[40px] px-2 py-1.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] border border-white/15 text-[10px] font-semibold text-zinc-200 whitespace-nowrap"
                >
                  Upload Poster
                </button>
                {selectedTour.poster && customPoster !== selectedTour.poster && (
                  <button
                    type="button"
                    onClick={() => setCustomPoster(selectedTour.poster || null)}
                    className="w-24 text-[10px] text-[#D4A853] hover:underline text-center block"
                  >
                    Use Tour Poster
                  </button>
                )}
              </div>

              <div className="flex-1 min-w-0 space-y-2.5">
                <div>
                  <label className="block text-[10px] font-mono uppercase text-zinc-500 mb-1">
                    Film Title
                  </label>
                  <input
                    type="text"
                    value={filmTitle}
                    onChange={e => setFilmTitle(e.target.value)}
                    placeholder="Artist: World Tour Film"
                    className="w-full bg-black border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-[#D4A853]"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-mono uppercase text-zinc-500 mb-1">
                    Cut / Tagline
                  </label>
                  <input
                    type="text"
                    value={subtitle}
                    onChange={e => setSubtitle(e.target.value)}
                    placeholder="The Concert Film"
                    className="w-full bg-black border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-[#D4A853]"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-mono uppercase text-zinc-500 mb-1">
                    Runtime (min)
                  </label>
                  <div className="flex gap-1.5">
                    {[84, 112, 142, 169].map(mins => (
                      <button
                        key={mins}
                        type="button"
                        onClick={() => setRuntimeMinutes(mins)}
                        className={`flex-1 py-1.5 rounded-lg text-[11px] font-mono border ${
                          runtimeMinutes === mins
                            ? 'bg-white/15 border-white/30 text-white font-bold'
                            : 'bg-black border-white/10 text-zinc-400'
                        }`}
                      >
                        {mins}m
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* 3. Director Hiring, Camera Package & Screen Format */}
          <section className="space-y-3">
            <p className="text-[10px] font-mono uppercase tracking-[0.18em] text-[#D4A853]">
              03. Director Hiring &amp; Cinema Package
            </p>

            {/* Director Tiers */}
            <div className="space-y-2">
              {CONCERT_FILM_DIRECTORS.map(dir => {
                const isStadium = selectedTour.type === TourType.STADIUM_TOUR;
                const fee = isStadium ? dir.stadiumFee : dir.arenaFee;
                const active = directorTier === dir.id;
                return (
                  <button
                    key={dir.id}
                    type="button"
                    onClick={() => setDirectorTier(dir.id)}
                    className={`w-full text-left p-3 rounded-xl border transition-colors ${
                      active
                        ? 'bg-[#D4A853]/10 border-[#D4A853]/60'
                        : 'bg-[#0c0d14] border-white/[0.08] hover:border-white/20'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-white">{dir.title}</span>
                      <span className="text-xs font-bold text-[#D4A853] tabular-nums shrink-0">
                        {formatFilmMoney(fee)}
                      </span>
                    </div>
                    <p className="text-[11px] text-zinc-400 mt-0.5">{dir.summary}</p>
                  </button>
                );
              })}
            </div>

            {/* Camera & Audio Tier */}
            <div className="space-y-2 pt-1">
              <p className="text-[10px] font-mono uppercase text-zinc-400">Camera &amp; Audio Spec</p>
              {CONCERT_FILM_PRODUCTION_TIERS.map(tier => {
                const isStadium = selectedTour.type === TourType.STADIUM_TOUR;
                const styleMult =
                  CONCERT_FILM_STYLES.find(s => s.id === filmStyle)?.productionCostMult || 1;
                const cost =
                  Math.round(
                    (isStadium ? tier.stadiumProductionCost : tier.arenaProductionCost) * styleMult
                  ) + (isStadium ? tier.stadiumMasteringCost : tier.arenaMasteringCost);
                const selected = productionTier === tier.id;
                return (
                  <button
                    key={tier.id}
                    type="button"
                    onClick={() => setProductionTier(tier.id)}
                    className={`w-full text-left p-3 rounded-xl border transition-colors ${
                      selected
                        ? 'bg-[#D4A853]/10 border-[#D4A853]/60'
                        : 'bg-[#0c0d14] border-white/[0.08] hover:border-white/20'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-white">{tier.name}</span>
                      <span className="text-xs font-bold text-[#D4A853] tabular-nums shrink-0">
                        {formatFilmMoney(cost)}
                      </span>
                    </div>
                    <p className="text-[11px] text-zinc-400 mt-0.5">
                      {tier.cameraSpec} · {tier.audioSpec}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 4. Premiere Event + Uploaded Event Photo */}
          <section className="rounded-2xl bg-[#0c0d14] border border-white/[0.08] p-4 space-y-3">
            <p className="text-[10px] font-mono uppercase tracking-[0.18em] text-[#D4A853]">
              04. World Premiere &amp; Opening Night Screening
            </p>
            <div className="space-y-2">
              {CONCERT_FILM_PREMIERE_OPTIONS.map(opt => {
                const isStadium = selectedTour.type === TourType.STADIUM_TOUR;
                const cost = isStadium ? opt.costStadium : opt.costArena;
                const active = premiereType === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setPremiereType(opt.id)}
                    className={`w-full text-left p-3 rounded-xl border transition-colors ${
                      active
                        ? 'bg-[#D4A853]/10 border-[#D4A853]/60'
                        : 'bg-black/40 border-white/[0.07] hover:border-white/20'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-white">{opt.name}</span>
                      <span className="text-xs font-bold text-[#D4A853] tabular-nums">
                        {cost === 0 ? 'Included' : formatFilmMoney(cost)}
                      </span>
                    </div>
                    <p className="text-[11px] text-zinc-400 mt-0.5">{opt.subtitle}</p>
                  </button>
                );
              })}
            </div>

            {premiereType === 'red_carpet_premiere' && (
              <div className="pt-2 border-t border-white/[0.08] space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-mono uppercase text-zinc-400">Host City</span>
                  <div className="flex gap-1.5">
                    {PREMIERE_CITIES.map(city => (
                      <button
                        key={city}
                        type="button"
                        onClick={() => setPremiereCity(city)}
                        className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border ${
                          premiereCity === city
                            ? 'bg-white/15 border-white/30 text-white'
                            : 'bg-black border-white/10 text-zinc-400'
                        }`}
                      >
                        {city}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="w-16 h-20 rounded-lg overflow-hidden bg-black border border-white/15 shrink-0 flex items-center justify-center">
                    {premierePhoto ? (
                      <img
                        src={premierePhoto}
                        alt="Premiere look"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <Camera size={18} className="text-zinc-600" />
                    )}
                  </div>
                  <div className="flex-1 space-y-1.5">
                    <input
                      ref={premiereInputRef}
                      type="file"
                      accept="image/*"
                      onChange={e => handleFileUpload(e, 'premiere')}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => premiereInputRef.current?.click()}
                      className="w-full min-h-[40px] px-3 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-xs font-semibold text-white"
                    >
                      {premierePhoto ? 'Replace Premiere Photo' : 'Upload Event Carpet Photo'}
                    </button>
                    <p className="text-[10px] text-zinc-400">
                      @chartdata posts your uploaded premiere picture when the movie launches.
                    </p>
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* 5. Release Route, Screen Format, Trailer & Optional Tie-Ins */}
          <section className="space-y-3">
            <p className="text-[10px] font-mono uppercase tracking-[0.18em] text-[#D4A853]">
              05. Distribution, Trailer &amp; Tie-Ins
            </p>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setReleaseRoute('Theatrical')}
                className={`min-h-[52px] p-3 rounded-xl border text-left transition-colors ${
                  releaseRoute === 'Theatrical'
                    ? 'bg-emerald-500/10 border-emerald-500/50'
                    : 'bg-[#0c0d14] border-white/[0.08]'
                }`}
              >
                <p className="text-xs font-bold text-white">Theaters First</p>
                <p className="text-[10px] text-zinc-400 mt-0.5">
                  Box office run + PVOD + SVOD deal
                </p>
              </button>

              <button
                type="button"
                onClick={() => setReleaseRoute('Streaming')}
                className={`min-h-[52px] p-3 rounded-xl border text-left transition-colors ${
                  releaseRoute === 'Streaming'
                    ? 'bg-sky-500/10 border-sky-500/50'
                    : 'bg-[#0c0d14] border-white/[0.08]'
                }`}
              >
                <p className="text-xs font-bold text-white">Pitch to Streamers</p>
                <p className="text-[10px] text-zinc-400 mt-0.5">
                  Direct Netflix / Disney+ deal
                </p>
              </button>
            </div>

            {releaseRoute === 'Theatrical' && (
              <div className="rounded-xl bg-[#0c0d14] border border-white/[0.08] p-3.5 space-y-3.5">
                {/* Screen Format: Standard vs IMAX / Dolby / 4DX */}
                <div className="space-y-1.5">
                  <p className="text-[10px] font-mono uppercase text-zinc-400">
                    Screen Format &amp; Ticket Pricing
                  </p>
                  {CONCERT_FILM_SCREEN_FORMATS.map(fmt => {
                    const isStadium = selectedTour.type === TourType.STADIUM_TOUR;
                    const dcpCost = isStadium ? fmt.dcpRemasterCostStadium : fmt.dcpRemasterCostArena;
                    const active = screenFormat === fmt.id;
                    return (
                      <button
                        key={fmt.id}
                        type="button"
                        onClick={() => setScreenFormat(fmt.id)}
                        className={`w-full text-left p-2.5 rounded-lg border transition-colors ${
                          active
                            ? 'bg-white/10 border-white/30'
                            : 'bg-black/50 border-white/5 hover:border-white/15'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-white">{fmt.name}</span>
                          <span className="text-[10px] font-mono text-[#D4A853] tabular-nums">
                            {dcpCost === 0 ? 'Standard DCP' : `+${formatFilmMoney(dcpCost)} DCP`}
                          </span>
                        </div>
                        <p className="text-[10px] text-zinc-400 mt-0.5">{fmt.subtitle}</p>
                      </button>
                    );
                  })}
                </div>

                {/* Distributor */}
                <div className="space-y-1.5">
                  <p className="text-[10px] font-mono uppercase text-zinc-400">Theatrical Distributor</p>
                  {CONCERT_FILM_DISTRIBUTORS.map(dist => {
                    const active = distributor === dist.id;
                    return (
                      <button
                        key={dist.id}
                        type="button"
                        onClick={() => setDistributor(dist.id)}
                        className={`w-full text-left p-2.5 rounded-lg border transition-colors ${
                          active
                            ? 'bg-white/10 border-white/30'
                            : 'bg-black/50 border-white/5 hover:border-white/15'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-white">{dist.id}</span>
                          <span className="text-[10px] font-mono text-zinc-400 tabular-nums shrink-0">
                            Fee {Math.round(dist.distributorFeePct * 100)}%
                          </span>
                        </div>
                        <p className="text-[10px] text-zinc-400 mt-0.5">{dist.notes}</p>
                      </button>
                    );
                  })}
                </div>

                {/* Theatrical Run Length */}
                <div>
                  <p className="text-[10px] font-mono uppercase text-zinc-400 mb-1.5">
                    Initial Theatrical Window
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { days: 28, label: '4 Weeks' },
                      { days: 35, label: '5 Weeks' },
                      { days: 42, label: '6 Weeks' }
                    ].map(opt => (
                      <button
                        key={opt.days}
                        type="button"
                        onClick={() => setTheatricalRunDays(opt.days)}
                        className={`min-h-[42px] rounded-lg border text-xs font-semibold ${
                          theatricalRunDays === opt.days
                            ? 'bg-white/15 border-white/30 text-white'
                            : 'bg-black border-white/10 text-zinc-400'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Trailer & First-Look Teasers */}
            <div className="space-y-1.5 pt-1">
              <p className="text-[10px] font-mono uppercase text-zinc-400">
                Trailer &amp; First-Look Teasers (Raises Pre-Sales)
              </p>
              {CONCERT_FILM_TRAILER_TIERS.map(trl => {
                const active = trailerTierId === trl.id;
                return (
                  <button
                    key={trl.id}
                    type="button"
                    onClick={() => setTrailerTierId(trl.id)}
                    className={`w-full text-left p-3 rounded-xl border transition-colors ${
                      active
                        ? 'bg-[#D4A853]/10 border-[#D4A853]/60'
                        : 'bg-[#0c0d14] border-white/[0.08] hover:border-white/20'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-white">{trl.name}</span>
                      <span className="text-xs font-bold text-[#D4A853] tabular-nums">
                        {trl.cost === 0 ? '$0' : formatFilmMoney(trl.cost)}
                      </span>
                    </div>
                    <p className="text-[11px] text-zinc-400 mt-0.5">{trl.subtitle}</p>
                  </button>
                );
              })}
            </div>

            {/* P&A Marketing */}
            <div className="space-y-1.5 pt-1">
              <p className="text-[10px] font-mono uppercase text-zinc-400">
                {releaseRoute === 'Theatrical'
                  ? 'Prints & Advertising (P&A) Campaign'
                  : 'Streaming Launch Campaign'}
              </p>
              {CONCERT_FILM_MARKETING_TIERS.map(mkt => {
                const isStadium = selectedTour.type === TourType.STADIUM_TOUR;
                const mktCost =
                  releaseRoute === 'Theatrical'
                    ? isStadium
                      ? mkt.theatricalCostStadium
                      : mkt.theatricalCostArena
                    : isStadium
                    ? mkt.streamingCostStadium
                    : mkt.streamingCostArena;
                const active = marketingTier === mkt.id;
                return (
                  <button
                    key={mkt.id}
                    type="button"
                    onClick={() => setMarketingTier(mkt.id)}
                    className={`w-full text-left p-3 rounded-xl border transition-colors ${
                      active
                        ? 'bg-[#D4A853]/10 border-[#D4A853]/60'
                        : 'bg-[#0c0d14] border-white/[0.08] hover:border-white/20'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-white">{mkt.name}</span>
                      <span className="text-xs font-bold text-[#D4A853] tabular-nums shrink-0">
                        {mktCost === 0 ? 'Included ($0)' : formatFilmMoney(mktCost)}
                      </span>
                    </div>
                    <p className="text-[11px] text-zinc-400 mt-0.5">
                      {releaseRoute === 'Theatrical' ? mkt.theatricalSummary : mkt.streamingSummary}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Optional Tie-Ins: Live Album (Optional) + Cinema Concession Merch */}
            <div className="rounded-xl bg-[#0c0d14] border border-white/[0.08] p-3.5 space-y-2.5">
              <p className="text-[10px] font-mono uppercase text-zinc-400">
                Optional Soundtrack &amp; Cinema Drops
              </p>

              <button
                type="button"
                onClick={() => setIncludeLiveAlbum(v => !v)}
                className="w-full min-h-[48px] flex items-center justify-between gap-3 text-left py-1.5"
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <Disc size={16} className="text-[#D4A853] shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-white">
                      Release Live Concert Album (Optional)
                    </p>
                    <p className="text-[11px] text-zinc-400">
                      Packages the setlist into a live album for Billboard 200 &amp; streams.
                    </p>
                  </div>
                </div>
                <span
                  className={`px-2.5 py-1 rounded-md text-[10px] font-mono font-bold shrink-0 border ${
                    includeLiveAlbum
                      ? 'bg-[#D4A853] text-black border-[#D4A853]'
                      : 'bg-black text-zinc-400 border-white/15'
                  }`}
                >
                  {includeLiveAlbum ? 'ON' : 'SKIP'}
                </span>
              </button>

              {releaseRoute === 'Theatrical' && (
                <button
                  type="button"
                  onClick={() => setIncludeCinemaMerch(v => !v)}
                  className="w-full min-h-[48px] flex items-center justify-between gap-3 text-left py-1.5 border-t border-white/[0.06] pt-2.5"
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <ShoppingBag size={16} className="text-emerald-400 shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-white">
                        Cinema Concession &amp; Merch Bundle
                      </p>
                      <p className="text-[11px] text-zinc-400">
                        Adds collector popcorn tins, souvenir cups &amp; foil posters to your Merch Store.
                      </p>
                    </div>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-md text-[10px] font-mono font-bold shrink-0 border ${
                      includeCinemaMerch
                        ? 'bg-emerald-500 text-black border-emerald-500'
                        : 'bg-black text-zinc-400 border-white/15'
                    }`}
                  >
                    {includeCinemaMerch ? 'ON' : 'SKIP'}
                  </span>
                </button>
              )}
            </div>
          </section>

          {/* 6. Invoice & Greenlight */}
          <section className="rounded-2xl bg-[#0c0d14] border border-white/[0.08] p-4 space-y-3">
            <p className="text-[10px] font-mono uppercase tracking-[0.18em] text-[#D4A853]">
              06. Production Invoice &amp; Box Office Forecast
            </p>
            <div className="space-y-1.5 text-xs tabular-nums">
              <div className="flex justify-between">
                <span className="text-zinc-400">Filming, Edit &amp; Director Fee</span>
                <span className="text-zinc-200">{formatFilmMoney(budgets.productionBudget)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-400">Mastering &amp; DCP Remastering</span>
                <span className="text-zinc-200">{formatFilmMoney(budgets.masteringBudget)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-400">P&amp;A, Premiere &amp; Trailer Ads</span>
                <span className="text-zinc-200">{formatFilmMoney(budgets.marketingBudget)}</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-white/10 font-bold">
                <span className="text-white">Total Upfront Budget</span>
                <span className="text-[#D4A853]">{formatFilmMoney(budgets.totalBudget)}</span>
              </div>
            </div>

            {theatricalPreview && (
              <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-white/10 text-[11px] tabular-nums">
                <div className="bg-black/40 rounded-lg p-2.5 border border-white/5">
                  <p className="text-[9px] font-mono uppercase text-zinc-500">Est. Opening Wknd</p>
                  <p className="font-bold text-white">
                    {formatFilmMoney(theatricalPreview.projectedOpeningWeekend)}
                  </p>
                </div>
                <div className="bg-black/40 rounded-lg p-2.5 border border-white/5">
                  <p className="text-[9px] font-mono uppercase text-zinc-500">Projected WW Total</p>
                  <p className="font-bold text-emerald-400">
                    {formatFilmMoney(theatricalPreview.projectedWorldwideLow)} –{' '}
                    {formatFilmMoney(theatricalPreview.projectedWorldwideHigh)}
                  </p>
                </div>
              </div>
            )}

            {errorMsg && (
              <p className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/25 rounded-lg px-3 py-2">
                {errorMsg}
              </p>
            )}

            <button
              type="button"
              onClick={handleGreenlight}
              className="w-full min-h-[48px] rounded-xl bg-[#D4A853] hover:bg-[#e1b866] text-black text-xs font-black uppercase tracking-wider transition-colors"
            >
              {releaseRoute === 'Theatrical'
                ? `Greenlight Theatrical Release (${formatFilmMoney(budgets.totalBudget)})`
                : `Pay ${formatFilmMoney(budgets.totalBudget)} & Open Streaming Pitch`}
            </button>
          </section>
        </>
      )}

      {pendingPitchOffers && selectedTour && (
        <ConcertFilmPitchModal
          filmTitle={filmTitle.trim() || `${artist.name}: ${selectedTour.name}`}
          tourName={selectedTour.name}
          poster={activePoster}
          isPostTheatrical={false}
          initialOffers={pendingPitchOffers}
          onSignDeal={handleSignDirectStreamer}
          onClose={() => setPendingPitchOffers(null)}
        />
      )}
    </div>
  );
};

export default ConcertFilmStudioApp;
