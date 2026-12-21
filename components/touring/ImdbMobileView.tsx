import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  Check,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Clapperboard,
  Film,
  Home,
  Plus,
  Search,
  Star,
  ThumbsUp,
  TrendingDown,
  TrendingUp,
  User,
  X
} from 'lucide-react';
import { ArtistProfile } from '../../types';
import { formatFilmMoney } from './concertFilmUtils';
import {
  PlayerMovieRecord,
  buildPlayerMovieCatalog,
  buildPlayerStarProfile,
  getPlayerMovieStorageKey
} from './movieDatabaseUtils';

interface ImdbMobileViewProps {
  artist: ArtistProfile;
  onGoToStudio?: () => void;
}

interface ImdbLocalState {
  watchlist: string[];
  userRatings: Record<string, number>;
  helpfulVotes: Record<string, boolean>;
}

const ImdbLogoBadge: React.FC<{ small?: boolean }> = ({ small }) => (
  <span
    className={`inline-flex items-center justify-center bg-[#F5C518] text-black font-black tracking-tighter leading-none select-none rounded-[4px] ${
      small ? 'px-1.5 py-0.5 text-[11px]' : 'px-2 py-1 text-sm'
    }`}
    style={{ fontFamily: 'Impact, "Arial Narrow", "Helvetica Condensed", sans-serif' }}
  >
    IMDb
  </span>
);

const PosterArt: React.FC<{
  movie: PlayerMovieRecord;
  className?: string;
}> = ({ movie, className = '' }) => {
  const [imgErr, setImgErr] = useState(false);

  if (movie.poster && !imgErr) {
    return (
      <img
        src={movie.poster}
        alt={movie.title}
        referrerPolicy="no-referrer"
        onError={() => setImgErr(true)}
        className={`w-full h-full object-cover ${className}`}
      />
    );
  }

  return (
    <div
      className={`w-full h-full flex flex-col justify-between p-2.5 text-left ${className}`}
      style={{
        background: `linear-gradient(160deg, ${movie.posterPalette.bgFrom} 0%, ${movie.posterPalette.bgTo} 100%)`
      }}
    >
      <span
        className="text-[8px] font-bold uppercase tracking-[0.16em]"
        style={{ color: movie.posterPalette.accent }}
      >
        {movie.sourceKind === 'concert_film' ? 'Concert Event' : movie.completedFilm?.type || 'Feature'}
      </span>
      <div>
        <p className="font-serif text-xs font-bold text-white leading-tight line-clamp-3">
          {movie.title}
        </p>
        <p className="text-[9px] text-zinc-400 mt-1 truncate">{movie.year}</p>
      </div>
    </div>
  );
};

const WatchlistRibbon: React.FC<{
  saved: boolean;
  onToggle: (e: React.MouseEvent) => void;
  size?: 'sm' | 'md';
}> = ({ saved, onToggle, size = 'sm' }) => {
  const dims = size === 'md' ? 'w-9 h-12' : 'w-7 h-9';
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={saved ? 'Remove from Watchlist' : 'Add to Watchlist'}
      className={`${dims} relative flex items-center justify-center transition-transform active:scale-95`}
    >
      <svg viewBox="0 0 24 34" className="w-full h-full drop-shadow-md">
        <path
          d="M0 0H24V34L12 26L0 34V0Z"
          fill={saved ? '#F5C518' : 'rgba(18, 18, 18, 0.86)'}
          stroke={saved ? '#F5C518' : 'rgba(255,255,255,0.28)'}
          strokeWidth="1.2"
        />
      </svg>
      <span className="absolute top-1.5 flex items-center justify-center">
        {saved ? (
          <Check size={size === 'md' ? 15 : 12} className="text-black stroke-[3]" />
        ) : (
          <Plus size={size === 'md' ? 15 : 12} className="text-white stroke-[2.5]" />
        )}
      </span>
    </button>
  );
};

const ImdbMobileView: React.FC<ImdbMobileViewProps> = ({ artist, onGoToStudio }) => {
  const movies = useMemo(() => buildPlayerMovieCatalog(artist), [artist]);
  const starProfile = useMemo(() => buildPlayerStarProfile(artist, movies), [artist, movies]);

  const storageKey = getPlayerMovieStorageKey(artist.name, 'imdb');
  const [localState, setLocalState] = useState<ImdbLocalState>(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          watchlist: Array.isArray(parsed.watchlist) ? parsed.watchlist : [],
          userRatings: parsed.userRatings && typeof parsed.userRatings === 'object' ? parsed.userRatings : {},
          helpfulVotes: parsed.helpfulVotes && typeof parsed.helpfulVotes === 'object' ? parsed.helpfulVotes : {}
        };
      }
    } catch {
      // ignore storage errors
    }
    return { watchlist: [], userRatings: {}, helpfulVotes: {} };
  });

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(localState));
    } catch {
      // ignore quota errors
    }
  }, [localState, storageKey]);

  const [tab, setTab] = useState<'home' | 'search' | 'credits' | 'watchlist'>('home');
  const [selectedMovieId, setSelectedMovieId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFilter, setSearchFilter] = useState<'all' | 'concert' | 'feature' | 'theatrical' | 'streaming'>('all');
  const [watchlistSort, setWatchlistSort] = useState<'recent' | 'imdb' | 'user' | 'boxoffice'>('recent');
  const [ratingTargetMovieId, setRatingTargetMovieId] = useState<string | null>(null);
  const [pendingStars, setPendingStars] = useState<number>(8);
  const [creditsSectionOpen, setCreditsSectionOpen] = useState<{ feature: boolean; concert: boolean }>({
    feature: true,
    concert: true
  });

  const selectedMovie = useMemo(
    () => movies.find(m => m.id === selectedMovieId) || null,
    [movies, selectedMovieId]
  );

  const ratingTargetMovie = useMemo(
    () => movies.find(m => m.id === ratingTargetMovieId) || null,
    [movies, ratingTargetMovieId]
  );

  const toggleWatchlist = (movieId: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setLocalState(prev => {
      const exists = prev.watchlist.includes(movieId);
      return {
        ...prev,
        watchlist: exists
          ? prev.watchlist.filter(id => id !== movieId)
          : [movieId, ...prev.watchlist]
      };
    });
  };

  const openRatingSheet = (movie: PlayerMovieRecord) => {
    const existing = localState.userRatings[movie.id];
    setPendingStars(existing || Math.round(movie.imdbScore || 8));
    setRatingTargetMovieId(movie.id);
  };

  const submitUserRating = () => {
    if (!ratingTargetMovie) return;
    setLocalState(prev => ({
      ...prev,
      userRatings: {
        ...prev.userRatings,
        [ratingTargetMovie.id]: pendingStars
      }
    }));
    setRatingTargetMovieId(null);
  };

  const removeUserRating = () => {
    if (!ratingTargetMovie) return;
    setLocalState(prev => {
      const next = { ...prev.userRatings };
      delete next[ratingTargetMovie.id];
      return { ...prev, userRatings: next };
    });
    setRatingTargetMovieId(null);
  };

  const toggleHelpful = (reviewId: string) => {
    setLocalState(prev => ({
      ...prev,
      helpfulVotes: {
        ...prev.helpfulVotes,
        [reviewId]: !prev.helpfulVotes[reviewId]
      }
    }));
  };

  const topRatedMovies = useMemo(
    () =>
      [...movies].sort((a, b) => (b.imdbScore || 0) - (a.imdbScore || 0)),
    [movies]
  );

  const boxOfficeMovies = useMemo(
    () =>
      [...movies]
        .filter(m => m.worldwideBoxOffice > 0 || m.releaseRoute === 'Theatrical')
        .sort((a, b) => b.worldwideBoxOffice - a.worldwideBoxOffice),
    [movies]
  );

  const filteredSearchMovies = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return movies.filter(m => {
      if (searchFilter === 'concert' && m.sourceKind !== 'concert_film') return false;
      if (searchFilter === 'feature' && m.sourceKind !== 'feature_film') return false;
      if (searchFilter === 'theatrical' && m.releaseRoute !== 'Theatrical') return false;
      if (searchFilter === 'streaming' && !m.streamingPlatform && m.releaseRoute !== 'Streaming') return false;
      if (!q) return true;
      return (
        m.title.toLowerCase().includes(q) ||
        m.director.toLowerCase().includes(q) ||
        m.genres.some(g => g.toLowerCase().includes(q)) ||
        (m.subtitle || '').toLowerCase().includes(q)
      );
    });
  }, [movies, searchQuery, searchFilter]);

  const watchlistMovies = useMemo(() => {
    const list = movies.filter(m => localState.watchlist.includes(m.id));
    return [...list].sort((a, b) => {
      if (watchlistSort === 'imdb') return (b.imdbScore || 0) - (a.imdbScore || 0);
      if (watchlistSort === 'user') return (localState.userRatings[b.id] || 0) - (localState.userRatings[a.id] || 0);
      if (watchlistSort === 'boxoffice') return b.worldwideBoxOffice - a.worldwideBoxOffice;
      return b.releaseSortKey - a.releaseSortKey;
    });
  }, [movies, localState.watchlist, localState.userRatings, watchlistSort]);

  // Empty State when player has no Concert Films or Feature Films yet
  if (movies.length === 0) {
    return (
      <div className="flex-1 flex flex-col bg-[#000000] text-white overflow-hidden">
        <div className="px-4 py-2.5 bg-[#121212] border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ImdbLogoBadge />
            <span className="text-xs font-semibold text-zinc-400">Mobile</span>
          </div>
          <span className="text-[11px] font-medium text-[#F5C518]">{artist.name}</span>
        </div>

        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-[#1A1A1A] border border-white/10 flex items-center justify-center">
            <ImdbLogoBadge />
          </div>
          <div className="space-y-1.5 max-w-[290px]">
            <h3 className="text-lg font-bold text-white tracking-tight">
              No IMDb Title Credits Yet
            </h3>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Release a concert film in the Studio or wrap a Hollywood acting role to generate your official IMDb title pages, ratings, and STARmeter filmography.
            </p>
          </div>
          {onGoToStudio && (
            <button
              type="button"
              onClick={onGoToStudio}
              className="min-h-[44px] px-5 rounded-md bg-[#F5C518] hover:bg-[#e4b610] text-black text-xs font-extrabold tracking-wide"
            >
              Produce a Concert Film
            </button>
          )}
        </div>
      </div>
    );
  }

  // ============================================================================
  // DETAIL VIEW: AUTHENTIC IMDb TITLE PAGE
  // ============================================================================
  if (selectedMovie) {
    const isSaved = localState.watchlist.includes(selectedMovie.id);
    const userRating = localState.userRatings[selectedMovie.id];
    const metascoreBg =
      selectedMovie.metascoreTier === 'green'
        ? 'bg-[#54A72A] text-white'
        : selectedMovie.metascoreTier === 'yellow'
        ? 'bg-[#FFCC33] text-black'
        : 'bg-[#FF0000] text-white';

    return (
      <div className="flex-1 flex flex-col bg-[#121212] text-white overflow-hidden relative">
        {/* Top Navigation Bar */}
        <div className="px-3 py-2 bg-[#1A1A1A] border-b border-white/10 flex items-center justify-between gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setSelectedMovieId(null)}
            className="min-w-[40px] min-h-[40px] flex items-center gap-1.5 text-zinc-200 hover:text-white rounded-lg px-1"
          >
            <ArrowLeft size={18} />
            <ImdbLogoBadge small />
          </button>
          <p className="text-xs font-bold text-white truncate flex-1">{selectedMovie.title}</p>
          <button
            type="button"
            onClick={e => toggleWatchlist(selectedMovie.id, e)}
            className="min-w-[40px] min-h-[40px] flex items-center justify-center text-zinc-200"
            aria-label="Toggle Watchlist"
          >
            <Bookmark
              size={18}
              className={isSaved ? 'text-[#F5C518] fill-[#F5C518]' : 'text-zinc-300'}
            />
          </button>
        </div>

        {/* Scrollable IMDb Title Page Content */}
        <div className="flex-1 overflow-y-auto custom-scroll pb-8 bg-[#121212]">
          {/* Title + Year/MPAA/Runtime Header */}
          <div className="px-4 pt-3.5 pb-2.5 bg-[#1A1A1A]">
            <h1 className="text-2xl font-normal tracking-tight text-white leading-snug">
              {selectedMovie.title}
            </h1>
            <p className="text-xs text-[#B3B3B3] mt-1 tabular-nums">
              {selectedMovie.year} · {selectedMovie.mpaaRating} · {selectedMovie.runtimeFormatted}
              {selectedMovie.streamingPlatform ? ` · ${selectedMovie.streamingPlatform}` : ''}
            </p>
          </div>

          {/* 16:9 Cinema Backdrop Hero with Bottom Gradient */}
          <div className="relative w-full aspect-[16/9] bg-black overflow-hidden">
            {selectedMovie.backdrop ? (
              <img
                src={selectedMovie.backdrop}
                alt={selectedMovie.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover opacity-80"
              />
            ) : (
              <div
                className="w-full h-full"
                style={{
                  background: `radial-gradient(circle at top right, ${selectedMovie.posterPalette.bgFrom}, #000000 75%)`
                }}
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-[#1A1A1A] via-black/25 to-transparent" />
            <div className="absolute bottom-3 right-3 bg-black/75 border border-white/15 px-2.5 py-1 rounded text-[10px] font-semibold text-zinc-200 flex items-center gap-1.5">
              <Clapperboard size={11} className="text-[#F5C518]" />
              <span>
                {selectedMovie.sourceKind === 'concert_film' ? 'Concert Feature' : selectedMovie.completedFilm?.type}
              </span>
            </div>
          </div>

          {/* Poster + Genres + Plot Split Section */}
          <div className="px-4 pt-3 pb-4 bg-[#1A1A1A] border-b border-white/10">
            <div className="flex gap-3.5 items-start">
              <div className="w-[100px] aspect-[2/3] rounded-[4px] overflow-hidden bg-zinc-900 border border-white/15 shrink-0 relative shadow-xl -mt-12">
                <PosterArt movie={selectedMovie} />
                <div className="absolute top-0 left-0">
                  <WatchlistRibbon
                    saved={isSaved}
                    onToggle={e => toggleWatchlist(selectedMovie.id, e)}
                  />
                </div>
              </div>

              <div className="flex-1 min-w-0 space-y-2.5">
                <div className="flex flex-wrap gap-1.5">
                  {selectedMovie.genres.map(g => (
                    <span
                      key={g}
                      className="px-2.5 py-0.5 rounded-[4px] border border-white/25 text-[11px] font-medium text-zinc-200"
                    >
                      {g}
                    </span>
                  ))}
                </div>
                <p className="text-[13px] text-[#EBEBEB] leading-relaxed">
                  {selectedMovie.logline}
                </p>
              </div>
            </div>

            {/* Signature IMDb Full-Width Yellow Watchlist CTA */}
            <button
              type="button"
              onClick={e => toggleWatchlist(selectedMovie.id, e)}
              className={`mt-4 w-full min-h-[44px] rounded-[5px] px-4 flex items-center justify-between font-bold text-sm transition-colors ${
                isSaved
                  ? 'bg-[#2C2C2C] text-white border border-white/15'
                  : 'bg-[#F5C518] hover:bg-[#e5b714] text-black'
              }`}
            >
              <span className="flex items-center gap-2">
                {isSaved ? <Check size={17} className="text-[#F5C518]" /> : <Plus size={17} />}
                <span>{isSaved ? 'In Watchlist' : 'Add to Watchlist'}</span>
              </span>
              <span className={`text-[11px] font-medium ${isSaved ? 'text-zinc-400' : 'text-black/75'}`}>
                {selectedMovie.releaseDateLabel}
              </span>
            </button>
          </div>

          {/* Iconic IMDb 3-Column Rating Bar */}
          <div className="grid grid-cols-3 bg-[#1A1A1A] border-b border-white/10 py-3 px-2 text-center">
            <div className="flex flex-col items-center justify-center px-1 border-r border-white/10">
              <div className="flex items-center gap-1">
                <Star size={17} className="text-[#F5C518] fill-[#F5C518]" />
                {selectedMovie.imdbScore != null ? (
                  <span className="text-base font-bold text-white tabular-nums">
                    {selectedMovie.imdbScore.toFixed(1)}
                    <span className="text-xs font-normal text-zinc-400">/10</span>
                  </span>
                ) : (
                  <span className="text-xs font-bold text-zinc-400">Pending</span>
                )}
              </div>
              <span className="text-[11px] text-zinc-400 mt-0.5 tabular-nums">
                {selectedMovie.imdbScore != null ? selectedMovie.imdbVotesCompact : 'Opening Night'}
              </span>
            </div>

            <button
              type="button"
              onClick={() => openRatingSheet(selectedMovie)}
              className="flex flex-col items-center justify-center px-1 border-r border-white/10 hover:bg-white/[0.04] rounded transition-colors"
            >
              <div className="flex items-center gap-1">
                <Star
                  size={17}
                  className={
                    userRating
                      ? 'text-[#5799EF] fill-[#5799EF]'
                      : 'text-[#5799EF]'
                  }
                />
                <span className="text-sm font-bold text-[#5799EF] tabular-nums">
                  {userRating ? `${userRating}/10` : 'Rate'}
                </span>
              </div>
              <span className="text-[11px] text-zinc-400 mt-0.5">
                {userRating ? 'Your Rating' : 'Rate this'}
              </span>
            </button>

            <div className="flex flex-col items-center justify-center px-1">
              {selectedMovie.metascore != null ? (
                <>
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`inline-flex items-center justify-center w-6 h-6 text-xs font-extrabold rounded-[2px] tabular-nums ${metascoreBg}`}
                    >
                      {selectedMovie.metascore}
                    </span>
                    <span className="text-xs font-semibold text-white">Metascore</span>
                  </div>
                  <div className="flex items-center gap-1 text-[11px] text-zinc-400 mt-0.5 tabular-nums">
                    <span>Rank #{selectedMovie.popularityRank}</span>
                    {selectedMovie.popularityDelta >= 0 ? (
                      <span className="text-emerald-400 flex items-center">
                        <TrendingUp size={10} />
                      </span>
                    ) : (
                      <span className="text-rose-400 flex items-center">
                        <TrendingDown size={10} />
                      </span>
                    )}
                  </div>
                </>
              ) : (
                <>
                  <span className="text-xs font-bold text-white tabular-nums">
                    #{selectedMovie.popularityRank}
                  </span>
                  <span className="text-[11px] text-zinc-400 mt-0.5">MOVIEmeter</span>
                </>
              )}
            </div>
          </div>

          {/* Signature IMDb Awards Highlight Strip */}
          {selectedMovie.awardsBadgeText && (
            <div className="mx-4 mt-4 rounded-lg bg-[#F5C518]/10 border border-[#F5C518]/40 px-3.5 py-2.5 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#F5C518]">
                  Awards &amp; Recognition
                </p>
                <p className="text-xs font-semibold text-white mt-0.5">
                  {selectedMovie.awardsBadgeText}
                </p>
              </div>
              <ChevronRight size={16} className="text-[#F5C518] shrink-0" />
            </div>
          )}

          {/* Director & Stars Quick Credits */}
          <div className="mt-4 bg-[#1A1A1A] border-y border-white/10 divide-y divide-white/10 px-4">
            <div className="py-3 flex items-baseline gap-3 text-xs">
              <span className="font-bold text-white w-16 shrink-0">Director</span>
              <span className="text-[#5799EF] font-medium">{selectedMovie.director}</span>
            </div>
            <div className="py-3 flex items-baseline gap-3 text-xs">
              <span className="font-bold text-white w-16 shrink-0">Stars</span>
              <span className="text-[#5799EF] font-medium">
                {selectedMovie.cast
                  .filter(c => c.role !== 'Director')
                  .map(c => c.name)
                  .join(' · ')}
              </span>
            </div>
          </div>

          {/* Top Billed Cast Horizontal Carousel */}
          <div className="mt-4 bg-[#1A1A1A] border-y border-white/10 py-4">
            <div className="px-4 flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <span className="w-1 h-4 rounded-full bg-[#F5C518]" />
                <h2 className="text-base font-bold text-white">Top Cast</h2>
              </div>
              <span className="text-xs text-[#5799EF] font-medium">
                {selectedMovie.cast.length} credits
              </span>
            </div>

            <div className="flex gap-3 overflow-x-auto custom-scroll px-4 pb-1">
              {selectedMovie.cast.map(member => (
                <div
                  key={member.id}
                  className="w-[106px] shrink-0 rounded-lg bg-[#242424] border border-white/5 overflow-hidden"
                >
                  <div className="w-full h-[112px] bg-zinc-800 flex items-center justify-center overflow-hidden">
                    {member.avatar ? (
                      <img
                        src={member.avatar}
                        alt={member.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <User size={28} className="text-zinc-500" />
                    )}
                  </div>
                  <div className="p-2">
                    <p className="text-xs font-bold text-white truncate">{member.name}</p>
                    <p className="text-[11px] text-zinc-400 truncate mt-0.5">{member.billedAs}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Storyline Section */}
          <div className="mt-4 bg-[#1A1A1A] border-y border-white/10 px-4 py-4 space-y-2">
            <div className="flex items-center gap-2">
              <span className="w-1 h-4 rounded-full bg-[#F5C518]" />
              <h2 className="text-base font-bold text-white">Storyline</h2>
            </div>
            <p className="text-xs text-zinc-300 leading-relaxed">{selectedMovie.synopsis}</p>
            <p className="text-[11px] text-zinc-400 pt-1">
              <span className="font-semibold text-zinc-200">Motion Picture Rating (MPAA):</span> Rated{' '}
              {selectedMovie.mpaaRating}
            </p>
          </div>

          {/* Box Office & Technical Details */}
          <div className="mt-4 bg-[#1A1A1A] border-y border-white/10 px-4 py-4 space-y-3">
            <div className="flex items-center gap-2">
              <span className="w-1 h-4 rounded-full bg-[#F5C518]" />
              <h2 className="text-base font-bold text-white">Box Office &amp; Details</h2>
            </div>

            <div className="divide-y divide-white/10 text-xs">
              {selectedMovie.budget > 0 && (
                <div className="py-2.5 flex justify-between gap-2">
                  <span className="text-zinc-400">Budget</span>
                  <span className="font-semibold text-white tabular-nums">
                    {formatFilmMoney(selectedMovie.budget)} (estimated)
                  </span>
                </div>
              )}
              {selectedMovie.openingWeekendDomestic > 0 && (
                <div className="py-2.5 flex justify-between gap-2">
                  <span className="text-zinc-400">Opening Weekend US &amp; Canada</span>
                  <span className="font-semibold text-white tabular-nums">
                    {formatFilmMoney(selectedMovie.openingWeekendDomestic)}
                  </span>
                </div>
              )}
              {selectedMovie.domesticBoxOffice > 0 && (
                <div className="py-2.5 flex justify-between gap-2">
                  <span className="text-zinc-400">Gross US &amp; Canada</span>
                  <span className="font-semibold text-white tabular-nums">
                    {formatFilmMoney(selectedMovie.domesticBoxOffice)}
                  </span>
                </div>
              )}
              <div className="py-2.5 flex justify-between gap-2">
                <span className="text-zinc-400">Gross Worldwide</span>
                <span className="font-bold text-[#F5C518] tabular-nums">
                  {selectedMovie.worldwideBoxOffice > 0
                    ? formatFilmMoney(selectedMovie.worldwideBoxOffice)
                    : 'Streaming Exclusive'}
                </span>
              </div>
              <div className="py-2.5 flex justify-between gap-2">
                <span className="text-zinc-400">Release Date</span>
                <span className="text-zinc-200">{selectedMovie.releaseDateLabel}</span>
              </div>
              <div className="py-2.5 flex justify-between gap-2">
                <span className="text-zinc-400">Distributor / Studio</span>
                <span className="text-[#5799EF] text-right">{selectedMovie.distributor}</span>
              </div>
              {selectedMovie.streamingPlatform && (
                <div className="py-2.5 flex justify-between gap-2">
                  <span className="text-zinc-400">Streaming Home</span>
                  <span className="text-zinc-200">{selectedMovie.streamingPlatform}</span>
                </div>
              )}
              <div className="py-2.5 flex justify-between gap-2">
                <span className="text-zinc-400">Sound Mix</span>
                <span className="text-zinc-200">{selectedMovie.soundMix}</span>
              </div>
              <div className="py-2.5 flex justify-between gap-2">
                <span className="text-zinc-400">Aspect Ratio</span>
                <span className="text-zinc-200 tabular-nums">{selectedMovie.aspectRatio}</span>
              </div>
            </div>
          </div>

          {/* Featured User Reviews */}
          <div className="mt-4 bg-[#1A1A1A] border-y border-white/10 px-4 py-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-1 h-4 rounded-full bg-[#F5C518]" />
                <h2 className="text-base font-bold text-white">User Reviews</h2>
              </div>
              <button
                type="button"
                onClick={() => openRatingSheet(selectedMovie)}
                className="text-xs font-semibold text-[#5799EF]"
              >
                + Rate title
              </button>
            </div>

            {selectedMovie.audienceReviews.length === 0 ? (
              <p className="text-xs text-zinc-400">
                User reviews open once opening night concludes.
              </p>
            ) : (
              <div className="space-y-3">
                {selectedMovie.audienceReviews.slice(0, 3).map((rev, idx) => {
                  const isHelpful = Boolean(localState.helpfulVotes[rev.id]);
                  const yesCount = rev.helpfulYes + (isHelpful ? 1 : 0);
                  const totalCount = rev.helpfulTotal + (isHelpful ? 1 : 0);
                  return (
                    <div
                      key={rev.id}
                      className="rounded-lg bg-[#242424] border border-white/10 p-3.5 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        {idx === 0 ? (
                          <span className="text-[10px] font-bold uppercase tracking-wider bg-[#F5C518] text-black px-1.5 py-0.5 rounded-[3px]">
                            Featured Review
                          </span>
                        ) : (
                          <span className="text-[11px] text-zinc-400">{rev.username}</span>
                        )}
                        <span className="flex items-center gap-1 text-xs font-bold text-white tabular-nums">
                          <Star size={12} className="text-[#F5C518] fill-[#F5C518]" />
                          {rev.imdbRating}/10
                        </span>
                      </div>
                      <p className="text-sm font-bold text-white leading-snug">{rev.headline}</p>
                      <p className="text-xs text-zinc-300 leading-relaxed">{rev.body}</p>
                      <div className="pt-1 flex items-center justify-between text-[11px] text-zinc-400">
                        <span>
                          {rev.username} · {rev.dateStr}
                        </span>
                        <button
                          type="button"
                          onClick={() => toggleHelpful(rev.id)}
                          className={`flex items-center gap-1 px-2 py-1 rounded border transition-colors tabular-nums ${
                            isHelpful
                              ? 'border-[#5799EF] text-[#5799EF] bg-[#5799EF]/10'
                              : 'border-white/15 text-zinc-300 hover:text-white'
                          }`}
                        >
                          <ThumbsUp size={11} />
                          <span>Helpful ({yesCount}/{totalCount})</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Interactive Rate This Title Sheet */}
        {ratingTargetMovie && (
          <div className="absolute inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end justify-center p-3">
            <div className="w-full rounded-2xl bg-[#1F1F1F] border border-white/15 p-4 space-y-4 shadow-2xl">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Star size={18} className="text-[#5799EF] fill-[#5799EF]" />
                  <p className="text-sm font-bold text-white truncate">Rate &ldquo;{ratingTargetMovie.title}&rdquo;</p>
                </div>
                <button
                  type="button"
                  onClick={() => setRatingTargetMovieId(null)}
                  className="p-1.5 text-zinc-400 hover:text-white"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="text-center py-2">
                <p className="text-3xl font-black text-[#5799EF] tabular-nums">{pendingStars}/10</p>
                <div className="grid grid-cols-10 gap-1 mt-3">
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(val => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setPendingStars(val)}
                      className="min-h-[38px] flex flex-col items-center justify-center rounded hover:bg-white/5"
                    >
                      <Star
                        size={18}
                        className={
                          val <= pendingStars
                            ? 'text-[#5799EF] fill-[#5799EF]'
                            : 'text-zinc-600'
                        }
                      />
                      <span className="text-[9px] text-zinc-400 mt-0.5 tabular-nums">{val}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex gap-2">
                {localState.userRatings[ratingTargetMovie.id] && (
                  <button
                    type="button"
                    onClick={removeUserRating}
                    className="min-h-[44px] px-4 rounded-md border border-white/15 text-xs font-bold text-zinc-300"
                  >
                    Remove
                  </button>
                )}
                <button
                  type="button"
                  onClick={submitUserRating}
                  className="flex-1 min-h-[44px] rounded-md bg-[#F5C518] text-black text-xs font-extrabold uppercase tracking-wider"
                >
                  Rate
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ============================================================================
  // MAIN IMDb MOBILE APP SHELL (HOME / SEARCH / CREDITS / WATCHLIST)
  // ============================================================================
  const featuredMovie = movies[0];
  const featureFilms = movies.filter(m => m.sourceKind === 'feature_film');
  const concertFilms = movies.filter(m => m.sourceKind === 'concert_film');

  return (
    <div className="flex-1 flex flex-col bg-[#000000] text-white overflow-hidden">
      {/* Authentic IMDb Sticky Top App Header */}
      <div className="px-4 py-2.5 bg-[#121212] border-b border-white/10 flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <ImdbLogoBadge />
          <span className="text-xs font-semibold text-zinc-300 truncate">
            {artist.name} Filmography
          </span>
        </div>
        <button
          type="button"
          onClick={() => setTab('watchlist')}
          className="flex items-center gap-1.5 text-xs font-semibold text-zinc-200 hover:text-[#F5C518] shrink-0"
        >
          <Bookmark size={14} className="text-[#F5C518]" />
          <span className="tabular-nums">{localState.watchlist.length}</span>
        </button>
      </div>

      {/* Scrollable Main App Body */}
      <div className="flex-1 overflow-y-auto custom-scroll pb-6">
        {tab === 'home' && (
          <div className="space-y-5 pb-4">
            {/* Hero Spotlight Carousel Card */}
            {featuredMovie && (
              <div
                onClick={() => setSelectedMovieId(featuredMovie.id)}
                className="relative bg-[#121212] border-b border-white/10 cursor-pointer group"
              >
                <div className="relative w-full aspect-[16/9] bg-zinc-950 overflow-hidden">
                  {featuredMovie.backdrop ? (
                    <img
                      src={featuredMovie.backdrop}
                      alt={featuredMovie.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300 opacity-85"
                    />
                  ) : (
                    <div
                      className="w-full h-full"
                      style={{
                        background: `linear-gradient(135deg, ${featuredMovie.posterPalette.bgFrom}, #050505)`
                      }}
                    />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black via-black/30 to-transparent" />
                </div>

                <div className="px-4 pb-4 -mt-12 relative flex items-end gap-3">
                  <div className="w-[84px] aspect-[2/3] rounded-[4px] overflow-hidden bg-zinc-900 border border-white/20 shrink-0 relative shadow-2xl">
                    <PosterArt movie={featuredMovie} />
                    <div className="absolute top-0 left-0">
                      <WatchlistRibbon
                        saved={localState.watchlist.includes(featuredMovie.id)}
                        onToggle={e => toggleWatchlist(featuredMovie.id, e)}
                      />
                    </div>
                  </div>
                  <div className="flex-1 min-w-0 pb-0.5">
                    <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider text-[#F5C518]">
                      <span>Latest Release</span>
                      {featuredMovie.imdbScore != null && (
                        <span className="flex items-center gap-0.5 text-white tabular-nums">
                          · <Star size={10} className="text-[#F5C518] fill-[#F5C518]" />{' '}
                          {featuredMovie.imdbScore.toFixed(1)}
                        </span>
                      )}
                    </div>
                    <h2 className="text-base font-bold text-white leading-tight mt-0.5 line-clamp-2">
                      {featuredMovie.title}
                    </h2>
                    <p className="text-[11px] text-zinc-400 truncate mt-0.5">
                      {featuredMovie.year} · {featuredMovie.genres.slice(0, 2).join(', ')} ·{' '}
                      {featuredMovie.runtimeFormatted}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Player STARmeter Strip */}
            <div className="px-4">
              <button
                type="button"
                onClick={() => setTab('credits')}
                className="w-full rounded-xl bg-[#1A1A1A] border border-white/10 p-3 flex items-center gap-3 text-left hover:border-[#F5C518]/40 transition-colors"
              >
                <div className="w-11 h-11 rounded-full overflow-hidden bg-zinc-800 border border-white/15 shrink-0 flex items-center justify-center">
                  {starProfile.avatar ? (
                    <img
                      src={starProfile.avatar}
                      alt={starProfile.artistName}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <User size={18} className="text-zinc-400" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <p className="text-xs font-bold text-white truncate">{starProfile.artistName}</p>
                    <span className="text-[10px] font-extrabold text-[#F5C518] tabular-nums">
                      STARmeter #{starProfile.starmeterRank}
                    </span>
                  </div>
                  <p className="text-[11px] text-zinc-400 truncate mt-0.5">
                    {starProfile.totalCredits} Credits ·{' '}
                    {starProfile.combinedBoxOffice > 0
                      ? `${formatFilmMoney(starProfile.combinedBoxOffice)} Global Gross`
                      : 'Streaming Releases'}
                  </p>
                </div>
                <ChevronRight size={16} className="text-zinc-500 shrink-0" />
              </button>
            </div>

            {/* Top Rated / Fan Favorites Horizontal Carousel */}
            <div className="bg-[#121212] border-y border-white/10 py-4 space-y-3">
              <div className="px-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-1 h-4 rounded-full bg-[#F5C518]" />
                  <h3 className="text-base font-bold text-white">Your Top Rated Titles</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setTab('search')}
                  className="text-xs font-semibold text-[#5799EF]"
                >
                  See all
                </button>
              </div>

              <div className="flex gap-3 overflow-x-auto custom-scroll px-4 pb-1">
                {topRatedMovies.map(movie => {
                  const isSaved = localState.watchlist.includes(movie.id);
                  const userScore = localState.userRatings[movie.id];
                  return (
                    <div
                      key={movie.id}
                      onClick={() => setSelectedMovieId(movie.id)}
                      className="w-[138px] shrink-0 rounded-lg bg-[#1F1F1F] border border-white/10 overflow-hidden flex flex-col cursor-pointer hover:border-white/25 transition-colors"
                    >
                      <div className="relative w-full aspect-[2/3] bg-zinc-900 overflow-hidden">
                        <PosterArt movie={movie} />
                        <div className="absolute top-0 left-0">
                          <WatchlistRibbon
                            saved={isSaved}
                            onToggle={e => toggleWatchlist(movie.id, e)}
                          />
                        </div>
                      </div>
                      <div className="p-2.5 flex-1 flex flex-col justify-between gap-2">
                        <div>
                          <div className="flex items-center justify-between gap-1 text-xs tabular-nums">
                            <span className="flex items-center gap-1 font-bold text-white">
                              <Star size={11} className="text-[#F5C518] fill-[#F5C518]" />
                              {movie.imdbScore != null ? movie.imdbScore.toFixed(1) : 'TBD'}
                            </span>
                            {userScore && (
                              <span className="flex items-center gap-0.5 text-[10px] font-bold text-[#5799EF]">
                                <Star size={10} className="fill-[#5799EF]" /> {userScore}
                              </span>
                            )}
                          </div>
                          <p className="text-xs font-semibold text-white leading-snug line-clamp-2 mt-1">
                            {movie.title}
                          </p>
                          <p className="text-[10px] text-zinc-400 mt-0.5 truncate">
                            {movie.year} · {movie.runtimeFormatted}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={e => toggleWatchlist(movie.id, e)}
                          className="w-full min-h-[30px] rounded-[4px] bg-[#2C2C2C] hover:bg-[#363636] text-[11px] font-bold text-[#5799EF] flex items-center justify-center gap-1"
                        >
                          {isSaved ? <Check size={12} /> : <Plus size={12} />}
                          <span>{isSaved ? 'Watchlisted' : 'Watchlist'}</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Top Box Office Section (Exact IMDb Mobile Box Office Chart Style) */}
            {boxOfficeMovies.length > 0 && (
              <div className="bg-[#121212] border-y border-white/10 py-4 space-y-2">
                <div className="px-4 flex items-center justify-between pb-1">
                  <div className="flex items-center gap-2">
                    <span className="w-1 h-4 rounded-full bg-[#F5C518]" />
                    <h3 className="text-base font-bold text-white">Top Box Office</h3>
                  </div>
                  <span className="text-[11px] text-zinc-400">{artist.name} Only</span>
                </div>

                <div className="divide-y divide-white/10">
                  {boxOfficeMovies.map((movie, idx) => {
                    const isSaved = localState.watchlist.includes(movie.id);
                    return (
                      <div
                        key={movie.id}
                        onClick={() => setSelectedMovieId(movie.id)}
                        className="px-4 py-3 flex items-center gap-3 hover:bg-white/[0.03] cursor-pointer"
                      >
                        <span className="w-5 text-sm font-bold text-white tabular-nums text-center shrink-0 border-r-2 border-[#F5C518] pr-1.5">
                          {idx + 1}
                        </span>
                        <button
                          type="button"
                          onClick={e => toggleWatchlist(movie.id, e)}
                          className="p-1.5 rounded hover:bg-white/10 shrink-0"
                          aria-label="Toggle Watchlist"
                        >
                          <Bookmark
                            size={16}
                            className={isSaved ? 'text-[#F5C518] fill-[#F5C518]' : 'text-zinc-400'}
                          />
                        </button>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-bold text-white truncate">{movie.title}</p>
                          <p className="text-[11px] text-zinc-400 tabular-nums mt-0.5 truncate">
                            {movie.openingWeekendWorldwide > 0
                              ? `Weekend ${formatFilmMoney(movie.openingWeekendWorldwide)} · Total ${formatFilmMoney(movie.worldwideBoxOffice)}`
                              : `Total ${formatFilmMoney(movie.worldwideBoxOffice)}`}
                          </p>
                        </div>
                        <ChevronRight size={16} className="text-zinc-500 shrink-0" />
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* SEARCH / BROWSE TAB */}
        {tab === 'search' && (
          <div className="p-4 space-y-4">
            <div className="relative">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder={`Search ${artist.name}'s titles, directors, genres...`}
                className="w-full min-h-[42px] bg-[#1F1F1F] border border-white/15 rounded-lg pl-9 pr-9 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-[#F5C518]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            <div className="flex gap-1.5 overflow-x-auto custom-scroll pb-1">
              {(
                [
                  { id: 'all', label: `All (${movies.length})` },
                  { id: 'concert', label: `Concert Films (${concertFilms.length})` },
                  { id: 'feature', label: `Feature & Acting (${featureFilms.length})` },
                  { id: 'theatrical', label: 'Theatrical' },
                  { id: 'streaming', label: 'Streaming' }
                ] as const
              ).map(f => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setSearchFilter(f.id)}
                  className={`px-3 py-1.5 rounded-[4px] text-[11px] font-bold whitespace-nowrap border transition-colors ${
                    searchFilter === f.id
                      ? 'bg-[#F5C518] text-black border-[#F5C518]'
                      : 'bg-[#1A1A1A] text-zinc-300 border-white/15'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="divide-y divide-white/10 rounded-xl bg-[#121212] border border-white/10 overflow-hidden">
              {filteredSearchMovies.length === 0 ? (
                <div className="p-8 text-center text-xs text-zinc-400">
                  No player films match your search filter.
                </div>
              ) : (
                filteredSearchMovies.map(movie => {
                  const isSaved = localState.watchlist.includes(movie.id);
                  return (
                    <div
                      key={movie.id}
                      onClick={() => setSelectedMovieId(movie.id)}
                      className="p-3 flex items-center gap-3 hover:bg-white/[0.03] cursor-pointer"
                    >
                      <div className="w-12 aspect-[2/3] rounded-[3px] overflow-hidden bg-zinc-900 shrink-0 relative">
                        <PosterArt movie={movie} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-bold text-white truncate">{movie.title}</p>
                        <p className="text-[11px] text-zinc-400 truncate mt-0.5">
                          {movie.year} · {movie.runtimeFormatted} · {movie.genres.slice(0, 2).join(', ')}
                        </p>
                        <div className="flex items-center gap-2.5 mt-1 text-[11px] tabular-nums">
                          <span className="flex items-center gap-1 font-bold text-white">
                            <Star size={11} className="text-[#F5C518] fill-[#F5C518]" />
                            {movie.imdbScore != null ? movie.imdbScore.toFixed(1) : 'TBD'}
                          </span>
                          {movie.worldwideBoxOffice > 0 && (
                            <span className="text-zinc-400">{formatFilmMoney(movie.worldwideBoxOffice)}</span>
                          )}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={e => toggleWatchlist(movie.id, e)}
                        className="p-2 shrink-0"
                        aria-label="Toggle Watchlist"
                      >
                        <Bookmark
                          size={16}
                          className={isSaved ? 'text-[#F5C518] fill-[#F5C518]' : 'text-zinc-500'}
                        />
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* CREDITS (ARTIST IMDb PERSON PAGE) TAB */}
        {tab === 'credits' && (
          <div className="pb-6 space-y-4">
            <div className="bg-[#1A1A1A] border-b border-white/10 p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-xl font-bold text-white">{starProfile.artistName}</h2>
                  <p className="text-xs text-zinc-400 mt-0.5">{starProfile.knownForRoles}</p>
                </div>
                <div className="text-right shrink-0">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                    STARmeter
                  </span>
                  <div className="flex items-center justify-end gap-1 text-sm font-black text-white tabular-nums">
                    <span>#{starProfile.starmeterRank}</span>
                    {starProfile.starmeterDelta >= 0 ? (
                      <TrendingUp size={13} className="text-emerald-400" />
                    ) : (
                      <TrendingDown size={13} className="text-rose-400" />
                    )}
                  </div>
                </div>
              </div>

              <div className="flex gap-3.5 items-start">
                <div className="w-[88px] aspect-[3/4] rounded-[4px] overflow-hidden bg-zinc-900 border border-white/15 shrink-0 flex items-center justify-center">
                  {starProfile.avatar ? (
                    <img
                      src={starProfile.avatar}
                      alt={starProfile.artistName}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <User size={28} className="text-zinc-500" />
                  )}
                </div>
                <div className="flex-1 min-w-0 space-y-2 text-xs">
                  <p className="text-zinc-300 leading-relaxed">
                    Official IMDb filmography for {starProfile.artistName}, covering theatrical concert specials, streaming releases, and feature film appearances.
                  </p>
                  <div className="grid grid-cols-2 gap-2 pt-1 tabular-nums">
                    <div className="rounded bg-[#242424] px-2.5 py-1.5">
                      <p className="text-[10px] text-zinc-400">Credits</p>
                      <p className="text-sm font-bold text-white">{starProfile.totalCredits}</p>
                    </div>
                    <div className="rounded bg-[#242424] px-2.5 py-1.5">
                      <p className="text-[10px] text-zinc-400">Box Office</p>
                      <p className="text-sm font-bold text-[#F5C518]">
                        {starProfile.combinedBoxOffice > 0
                          ? formatFilmMoney(starProfile.combinedBoxOffice)
                          : 'N/A'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Known For 4-up Grid */}
            <div className="bg-[#121212] border-y border-white/10 py-4 space-y-3">
              <div className="px-4 flex items-center gap-2">
                <span className="w-1 h-4 rounded-full bg-[#F5C518]" />
                <h3 className="text-base font-bold text-white">Known For</h3>
              </div>
              <div className="flex gap-3 overflow-x-auto custom-scroll px-4 pb-1">
                {topRatedMovies.slice(0, 4).map(movie => (
                  <div
                    key={movie.id}
                    onClick={() => setSelectedMovieId(movie.id)}
                    className="w-[116px] shrink-0 rounded-lg bg-[#1F1F1F] border border-white/10 overflow-hidden cursor-pointer"
                  >
                    <div className="w-full aspect-[2/3] bg-zinc-900">
                      <PosterArt movie={movie} />
                    </div>
                    <div className="p-2">
                      <p className="text-xs font-bold text-white line-clamp-1">{movie.title}</p>
                      <p className="text-[10px] text-zinc-400 truncate">
                        {movie.sourceKind === 'concert_film' ? 'Self' : movie.completedFilm?.role}
                      </p>
                      <p className="text-[10px] text-[#F5C518] font-bold mt-0.5 tabular-nums">
                        {movie.year} · ★ {movie.imdbScore?.toFixed(1) || 'TBD'}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Credits Sections (Accordion) */}
            <div className="bg-[#121212] border-y border-white/10 px-4 py-4 space-y-3">
              <div className="flex items-center gap-2">
                <span className="w-1 h-4 rounded-full bg-[#F5C518]" />
                <h3 className="text-base font-bold text-white">Credits</h3>
              </div>

              {featureFilms.length > 0 && (
                <div className="rounded-lg border border-white/10 bg-[#1A1A1A] overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setCreditsSectionOpen(s => ({ ...s, feature: !s.feature }))}
                    className="w-full px-3.5 py-2.5 flex items-center justify-between text-xs font-bold text-white"
                  >
                    <span>Actor / Feature Films ({featureFilms.length})</span>
                    {creditsSectionOpen.feature ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                  </button>
                  {creditsSectionOpen.feature && (
                    <div className="divide-y divide-white/10 border-t border-white/10">
                      {featureFilms.map(m => (
                        <div
                          key={m.id}
                          onClick={() => setSelectedMovieId(m.id)}
                          className="px-3.5 py-2.5 flex items-center justify-between gap-2 hover:bg-white/[0.03] cursor-pointer"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-white truncate">{m.title}</p>
                            <p className="text-[11px] text-zinc-400 truncate">
                              {m.completedFilm?.role} · {m.completedFilm?.type}
                            </p>
                          </div>
                          <div className="text-right shrink-0 tabular-nums">
                            <p className="text-xs font-bold text-[#F5C518]">★ {m.imdbScore?.toFixed(1)}</p>
                            <p className="text-[10px] text-zinc-400">{m.year}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {concertFilms.length > 0 && (
                <div className="rounded-lg border border-white/10 bg-[#1A1A1A] overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setCreditsSectionOpen(s => ({ ...s, concert: !s.concert }))}
                    className="w-full px-3.5 py-2.5 flex items-center justify-between text-xs font-bold text-white"
                  >
                    <span>Concert Films &amp; Specials ({concertFilms.length})</span>
                    {creditsSectionOpen.concert ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                  </button>
                  {creditsSectionOpen.concert && (
                    <div className="divide-y divide-white/10 border-t border-white/10">
                      {concertFilms.map(m => (
                        <div
                          key={m.id}
                          onClick={() => setSelectedMovieId(m.id)}
                          className="px-3.5 py-2.5 flex items-center justify-between gap-2 hover:bg-white/[0.03] cursor-pointer"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-white truncate">{m.title}</p>
                            <p className="text-[11px] text-zinc-400 truncate">
                              Self · {m.subtitle || m.distributor}
                            </p>
                          </div>
                          <div className="text-right shrink-0 tabular-nums">
                            <p className="text-xs font-bold text-[#F5C518]">
                              {m.imdbScore != null ? `★ ${m.imdbScore.toFixed(1)}` : 'Pending'}
                            </p>
                            <p className="text-[10px] text-zinc-400">{m.year}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* WATCHLIST TAB */}
        {tab === 'watchlist' && (
          <div className="p-4 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-white">Your Watchlist</h2>
                <p className="text-[11px] text-zinc-400 tabular-nums">
                  {watchlistMovies.length} saved {watchlistMovies.length === 1 ? 'title' : 'titles'}
                </p>
              </div>
              <select
                value={watchlistSort}
                onChange={e => setWatchlistSort(e.target.value as any)}
                className="bg-[#1F1F1F] border border-white/15 rounded px-2.5 py-1.5 text-[11px] font-semibold text-white"
              >
                <option value="recent">Release Date</option>
                <option value="imdb">IMDb Rating</option>
                <option value="user">Your Rating</option>
                <option value="boxoffice">Box Office</option>
              </select>
            </div>

            {watchlistMovies.length === 0 ? (
              <div className="rounded-xl bg-[#1A1A1A] border border-white/10 p-6 text-center space-y-2.5">
                <Bookmark size={24} className="mx-auto text-[#F5C518]" />
                <p className="text-sm font-bold text-white">Your Watchlist is empty</p>
                <p className="text-xs text-zinc-400 max-w-[260px] mx-auto">
                  Tap the + bookmark ribbon on any of your movies to track favorites and personal ratings here.
                </p>
                <button
                  type="button"
                  onClick={() => setTab('home')}
                  className="mt-1 px-4 min-h-[38px] rounded bg-[#F5C518] text-black text-xs font-bold"
                >
                  Browse Your Titles
                </button>
              </div>
            ) : (
              <div className="space-y-2.5">
                {watchlistMovies.map(movie => (
                  <div
                    key={movie.id}
                    onClick={() => setSelectedMovieId(movie.id)}
                    className="rounded-lg bg-[#1A1A1A] border border-white/10 p-3 flex items-center gap-3 cursor-pointer"
                  >
                    <div className="w-12 aspect-[2/3] rounded-[3px] overflow-hidden bg-zinc-900 shrink-0">
                      <PosterArt movie={movie} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-white truncate">{movie.title}</p>
                      <p className="text-[11px] text-zinc-400 mt-0.5 truncate">
                        {movie.year} · {movie.runtimeFormatted} · {movie.mpaaRating}
                      </p>
                      <div className="flex items-center gap-3 mt-1 text-[11px] tabular-nums">
                        <span className="flex items-center gap-1 font-bold text-white">
                          <Star size={11} className="text-[#F5C518] fill-[#F5C518]" />
                          {movie.imdbScore != null ? movie.imdbScore.toFixed(1) : 'TBD'}
                        </span>
                        {localState.userRatings[movie.id] && (
                          <span className="flex items-center gap-1 font-bold text-[#5799EF]">
                            <Star size={11} className="fill-[#5799EF]" />
                            You: {localState.userRatings[movie.id]}/10
                          </span>
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={e => toggleWatchlist(movie.id, e)}
                      className="p-2 text-[#F5C518] shrink-0"
                      aria-label="Remove from Watchlist"
                    >
                      <Bookmark size={16} className="fill-[#F5C518]" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Authentic IMDb Mobile Bottom Tab Bar */}
      <nav className="grid grid-cols-4 bg-[#121212] border-t border-white/10 shrink-0">
        {(
          [
            { id: 'home', label: 'Home', Icon: Home },
            { id: 'search', label: 'Search', Icon: Search },
            { id: 'credits', label: 'Credits', Icon: Film },
            { id: 'watchlist', label: 'Watchlist', Icon: Bookmark }
          ] as const
        ).map(item => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`min-h-[50px] flex flex-col items-center justify-center gap-0.5 transition-colors ${
                active ? 'text-[#F5C518]' : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <item.Icon size={17} />
              <span className="text-[10px] font-semibold">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};

export default ImdbMobileView;
