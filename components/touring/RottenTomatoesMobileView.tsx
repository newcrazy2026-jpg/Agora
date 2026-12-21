import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Award,
  Bookmark,
  Check,
  ChevronRight,
  Film,
  Home,
  Plus,
  Search,
  Star,
  User,
  X
} from 'lucide-react';
import { ArtistProfile } from '../../types';
import { formatFilmMoney } from './concertFilmUtils';
import {
  MovieAudienceReview,
  PlayerMovieRecord,
  buildPlayerMovieCatalog,
  getPlayerMovieStorageKey
} from './movieDatabaseUtils';

interface RottenTomatoesMobileViewProps {
  artist: ArtistProfile;
  onGoToStudio?: () => void;
}

interface RtUserReviewInput {
  stars: number;
  headline: string;
  body: string;
  dateStr: string;
}

interface RtLocalState {
  wantToSee: string[];
  userReviews: Record<string, RtUserReviewInput>;
}

// Crisp authentic Rotten Tomatoes SVG emblems (no emojis)
const FreshTomatoSvg: React.FC<{ size?: number }> = ({ size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path
      d="M12 5.5C17 5.5 21 9.2 21 14C21 18.8 17 22 12 22C7 22 3 18.8 3 14C3 9.2 7 5.5 12 5.5Z"
      fill="#FA320A"
    />
    <ellipse cx="8.5" cy="11" rx="2.2" ry="1.3" transform="rotate(-25 8.5 11)" fill="#FF7B59" opacity="0.65" />
    <path
      d="M12 2.5C12.3 4.2 13.5 5 16.5 4.7C14.7 6 13.4 6.7 12.2 7.5C12.8 6.4 12 5.8 11.2 7.4C10.2 6.2 8.7 5.7 7.2 5C9.8 4.8 11.3 4.1 12 2.5Z"
      fill="#16A34A"
    />
  </svg>
);

const CertifiedFreshSvg: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true">
    <circle cx="14" cy="14" r="13" fill="#FACC15" stroke="#B45309" strokeWidth="1.2" />
    <circle cx="14" cy="14" r="10.2" fill="#FFFFFF" />
    <path
      d="M14 7.5C17.8 7.5 20.8 10.3 20.8 14C20.8 17.7 17.8 20.5 14 20.5C10.2 20.5 7.2 17.7 7.2 14C7.2 10.3 10.2 7.5 14 7.5Z"
      fill="#FA320A"
    />
    <path
      d="M14 5.4C14.3 6.8 15.2 7.4 17.2 7.1C15.9 8.1 15 8.6 14.1 9.2C14.5 8.4 14 7.9 13.4 9.1C12.7 8.2 11.6 7.8 10.6 7.3C12.4 7.2 13.4 6.6 14 5.4Z"
      fill="#16A34A"
    />
  </svg>
);

const RottenSplatSvg: React.FC<{ size?: number }> = ({ size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path
      d="M12 3L14.5 6.8L19.2 5.2L17.4 9.8L21.5 12.6L17 14.8L19 19.3L14.2 17.6L11.5 21.5L9.5 17.3L4.5 18.8L6.6 14.2L2.5 11.4L6.8 9.2L5.2 4.6L9.8 6.6L12 3Z"
      fill="#59A328"
    />
    <circle cx="12" cy="12.5" r="3.5" fill="#7AC943" opacity="0.55" />
  </svg>
);

const FreshPopcornSvg: React.FC<{ size?: number; verifiedHot?: boolean }> = ({ size = 18, verifiedHot }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    {verifiedHot && (
      <circle cx="12" cy="12" r="11.2" stroke="#FA320A" strokeWidth="1.2" strokeDasharray="2.5 1.8" opacity="0.45" />
    )}
    <circle cx="8.5" cy="6.8" r="2.6" fill="#FDE047" />
    <circle cx="12" cy="5.5" r="2.8" fill="#FEF08A" />
    <circle cx="15.5" cy="7" r="2.5" fill="#FACC15" />
    <path d="M6.2 9H17.8L16.3 20.5H7.7L6.2 9Z" fill="#FA320A" />
    <path d="M9.4 9H11.2L10.8 20.5H9.2L9.4 9Z" fill="#FFFFFF" />
    <path d="M13 9H14.8L14.3 20.5H12.7L13 9Z" fill="#FFFFFF" />
  </svg>
);

const SpilledPopcornSvg: React.FC<{ size?: number }> = ({ size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M5 10.5L15 6L18.5 15.5L8.5 20L5 10.5Z" fill="#65A30D" />
    <path d="M8.2 9L10.2 8.1L13.5 17.7L11.5 18.6L8.2 9Z" fill="#ECFCCB" />
    <circle cx="18.2" cy="18.2" r="2" fill="#BEF264" />
    <circle cx="14.5" cy="19.8" r="1.5" fill="#D9F99D" />
  </svg>
);

const TomatoScoreIcon: React.FC<{ state: PlayerMovieRecord['tomatoState']; size?: number }> = ({ state, size = 18 }) => {
  if (state === 'certified_fresh') return <CertifiedFreshSvg size={size} />;
  if (state === 'rotten') return <RottenSplatSvg size={size} />;
  if (state === 'pending') return <FreshTomatoSvg size={size} />;
  return <FreshTomatoSvg size={size} />;
};

const PopcornScoreIcon: React.FC<{ state: PlayerMovieRecord['popcornState']; size?: number }> = ({ state, size = 18 }) => {
  if (state === 'spilled') return <SpilledPopcornSvg size={size} />;
  return <FreshPopcornSvg size={size} verifiedHot={state === 'verified_hot'} />;
};

const RtPosterArt: React.FC<{ movie: PlayerMovieRecord; className?: string }> = ({ movie, className = '' }) => {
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
        background: `linear-gradient(155deg, ${movie.posterPalette.bgFrom}, ${movie.posterPalette.bgTo})`
      }}
    >
      <span className="text-[8px] font-extrabold uppercase tracking-[0.14em] text-[#FA320A]">
        {movie.releaseRoute}
      </span>
      <div>
        <p className="font-serif text-xs font-bold text-white leading-tight line-clamp-3">
          {movie.title}
        </p>
        <p className="text-[9px] text-zinc-300 mt-1">{movie.year}</p>
      </div>
    </div>
  );
};

const RottenTomatoesMobileView: React.FC<RottenTomatoesMobileViewProps> = ({
  artist,
  onGoToStudio
}) => {
  const movies = useMemo(() => buildPlayerMovieCatalog(artist), [artist]);
  const storageKey = getPlayerMovieStorageKey(artist.name, 'rt');

  const [localState, setLocalState] = useState<RtLocalState>(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          wantToSee: Array.isArray(parsed.wantToSee) ? parsed.wantToSee : [],
          userReviews: parsed.userReviews && typeof parsed.userReviews === 'object' ? parsed.userReviews : {}
        };
      }
    } catch {
      // ignore storage errors
    }
    return { wantToSee: [], userReviews: {} };
  });

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(localState));
    } catch {
      // ignore storage errors
    }
  }, [localState, storageKey]);

  const [tab, setTab] = useState<'home' | 'movies' | 'certified' | 'saved'>('home');
  const [selectedMovieId, setSelectedMovieId] = useState<string | null>(null);
  const [homeFilter, setHomeFilter] = useState<'all' | 'theaters' | 'streaming' | 'certified'>('all');
  const [movieSort, setMovieSort] = useState<'newest' | 'tomatometer' | 'popcorn' | 'boxoffice'>('newest');
  const [searchQuery, setSearchQuery] = useState('');
  const [reviewViewMode, setReviewViewMode] = useState<'critics' | 'audience'>('critics');
  const [expandedCriticIds, setExpandedCriticIds] = useState<Record<string, boolean>>({});
  const [showRateComposer, setShowRateComposer] = useState(false);
  const [draftStars, setDraftStars] = useState(5);
  const [draftReviewBody, setDraftReviewBody] = useState('');

  const selectedMovie = useMemo(
    () => movies.find(m => m.id === selectedMovieId) || null,
    [movies, selectedMovieId]
  );

  const toggleWantToSee = (movieId: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setLocalState(prev => {
      const exists = prev.wantToSee.includes(movieId);
      return {
        ...prev,
        wantToSee: exists
          ? prev.wantToSee.filter(id => id !== movieId)
          : [movieId, ...prev.wantToSee]
      };
    });
  };

  const openDetail = (movie: PlayerMovieRecord) => {
    const existingReview = localState.userReviews[movie.id];
    setDraftStars(existingReview?.stars || 5);
    setDraftReviewBody(existingReview?.body || '');
    setShowRateComposer(false);
    setReviewViewMode('critics');
    setSelectedMovieId(movie.id);
  };

  const submitUserReview = () => {
    if (!selectedMovie) return;
    const trimmed = draftReviewBody.trim();
    const headline =
      draftStars >= 4
        ? `Loved "${selectedMovie.title}"`
        : draftStars === 3
        ? `Mixed feelings on "${selectedMovie.title}"`
        : `Not my favorite`;
    setLocalState(prev => ({
      ...prev,
      userReviews: {
        ...prev.userReviews,
        [selectedMovie.id]: {
          stars: draftStars,
          headline,
          body: trimmed || `Rated ${draftStars}/5 stars on Rotten Tomatoes.`,
          dateStr: 'Just now'
        }
      }
    }));
    setShowRateComposer(false);
    setReviewViewMode('audience');
  };

  const theaterMovies = useMemo(
    () => movies.filter(m => m.releaseRoute === 'Theatrical'),
    [movies]
  );
  const streamingMovies = useMemo(
    () => movies.filter(m => Boolean(m.streamingPlatform) || m.releaseRoute === 'Streaming'),
    [movies]
  );
  const certifiedMovies = useMemo(
    () => movies.filter(m => m.tomatoState === 'certified_fresh'),
    [movies]
  );
  const boxOfficeMovies = useMemo(
    () =>
      [...movies]
        .filter(m => m.worldwideBoxOffice > 0)
        .sort((a, b) => b.worldwideBoxOffice - a.worldwideBoxOffice),
    [movies]
  );

  const sortedAllMovies = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = movies.filter(m => {
      if (!q) return true;
      return (
        m.title.toLowerCase().includes(q) ||
        m.director.toLowerCase().includes(q) ||
        m.genres.some(g => g.toLowerCase().includes(q))
      );
    });
    return [...filtered].sort((a, b) => {
      if (movieSort === 'tomatometer') return (b.tomatometer || 0) - (a.tomatometer || 0);
      if (movieSort === 'popcorn') return (b.popcornmeter || 0) - (a.popcornmeter || 0);
      if (movieSort === 'boxoffice') return b.worldwideBoxOffice - a.worldwideBoxOffice;
      return b.releaseSortKey - a.releaseSortKey;
    });
  }, [movies, searchQuery, movieSort]);

  const savedMovies = useMemo(
    () => movies.filter(m => localState.wantToSee.includes(m.id)),
    [movies, localState.wantToSee]
  );

  // Empty State
  if (movies.length === 0) {
    return (
      <div className="flex-1 flex flex-col bg-white text-[#2A2C32] overflow-hidden">
        <div className="px-4 py-3 bg-[#FA320A] text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FreshTomatoSvg size={22} />
            <span className="text-base font-black tracking-tight">Rotten Tomatoes</span>
          </div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-white/90">
            {artist.name}
          </span>
        </div>

        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-4 bg-[#F8F9FA]">
          <div className="w-16 h-16 rounded-2xl bg-white border border-zinc-200 shadow-sm flex items-center justify-center">
            <CertifiedFreshSvg size={38} />
          </div>
          <div className="space-y-1.5 max-w-[290px]">
            <h3 className="text-lg font-extrabold text-[#2A2C32] tracking-tight">
              No Tomatometer Scores Yet
            </h3>
            <p className="text-xs text-zinc-600 leading-relaxed">
              Release a concert film in the Studio or complete an acting film role to track your Tomatometer %, Popcornmeter, Critics Consensus, and verified reviews.
            </p>
          </div>
          {onGoToStudio && (
            <button
              type="button"
              onClick={onGoToStudio}
              className="min-h-[44px] px-5 rounded-lg bg-[#FA320A] hover:bg-[#e12b07] text-white text-xs font-extrabold uppercase tracking-wider shadow-sm"
            >
              Launch a Film
            </button>
          )}
        </div>
      </div>
    );
  }

  // ============================================================================
  // DETAIL VIEW: AUTHENTIC ROTTEN TOMATOES MOVIE PAGE
  // ============================================================================
  if (selectedMovie) {
    const isSaved = localState.wantToSee.includes(selectedMovie.id);
    const userSubmitted = localState.userReviews[selectedMovie.id];

    const mergedAudienceReviews: MovieAudienceReview[] = userSubmitted
      ? [
          {
            id: `user-${selectedMovie.id}`,
            username: `${artist.name} (Verified User)`,
            verifiedTicket: true,
            stars: userSubmitted.stars,
            imdbRating: userSubmitted.stars * 2,
            headline: userSubmitted.headline,
            body: userSubmitted.body,
            dateStr: userSubmitted.dateStr,
            helpfulYes: 1,
            helpfulTotal: 1
          },
          ...selectedMovie.audienceReviews
        ]
      : selectedMovie.audienceReviews;

    return (
      <div className="flex-1 flex flex-col bg-[#F4F5F7] text-[#2A2C32] overflow-hidden">
        {/* Iconic Red RT Top Bar */}
        <div className="px-3 py-2 bg-[#FA320A] text-white flex items-center justify-between gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setSelectedMovieId(null)}
            className="min-w-[40px] min-h-[40px] flex items-center gap-1.5 font-bold text-xs"
          >
            <ArrowLeft size={18} />
            <FreshTomatoSvg size={18} />
          </button>
          <p className="text-xs font-extrabold truncate flex-1">{selectedMovie.title}</p>
          <button
            type="button"
            onClick={e => toggleWantToSee(selectedMovie.id, e)}
            className="min-w-[40px] min-h-[40px] flex items-center justify-center"
            aria-label="Want to See"
          >
            <Bookmark
              size={18}
              className={isSaved ? 'fill-white text-white' : 'text-white/85'}
            />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto custom-scroll pb-8">
          {/* Dark Hero Banner + Overlapping Crisp White Card Header */}
          <div className="relative w-full h-36 bg-zinc-900 overflow-hidden">
            {selectedMovie.backdrop ? (
              <img
                src={selectedMovie.backdrop}
                alt={selectedMovie.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover opacity-75"
              />
            ) : (
              <div
                className="w-full h-full"
                style={{
                  background: `linear-gradient(135deg, ${selectedMovie.posterPalette.bgFrom}, #111827)`
                }}
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
            <div className="absolute bottom-2.5 right-3 text-[10px] font-bold uppercase tracking-wider text-white/90 bg-black/55 px-2 py-0.5 rounded">
              {selectedMovie.streamingPlatform
                ? `Streaming on ${selectedMovie.streamingPlatform}`
                : selectedMovie.phaseLabel}
            </div>
          </div>

          <div className="bg-white px-4 pb-4 border-b border-zinc-200">
            <div className="flex gap-3.5 items-end">
              <div className="w-[88px] aspect-[2/3] rounded-lg overflow-hidden border-2 border-white shadow-lg bg-zinc-900 shrink-0 -mt-12 relative z-10">
                <RtPosterArt movie={selectedMovie} />
              </div>
              <div className="flex-1 min-w-0 pt-2.5">
                <h1 className="text-lg font-black text-[#2A2C32] leading-tight">
                  {selectedMovie.title}
                </h1>
                <p className="text-xs text-zinc-600 mt-1 tabular-nums">
                  {selectedMovie.year} · {selectedMovie.genres.slice(0, 2).join('/')} ·{' '}
                  {selectedMovie.runtimeFormatted}
                </p>
                <p className="text-[11px] font-semibold text-zinc-500 mt-0.5">
                  Rated {selectedMovie.mpaaRating} · {selectedMovie.releaseDateLabel}
                </p>
              </div>
            </div>

            {/* Want to See + Rate Action Row */}
            <div className="grid grid-cols-2 gap-2.5 mt-4">
              <button
                type="button"
                onClick={e => toggleWantToSee(selectedMovie.id, e)}
                className={`min-h-[42px] rounded-lg border font-extrabold text-xs uppercase tracking-wide flex items-center justify-center gap-1.5 transition-colors ${
                  isSaved
                    ? 'bg-[#2A2C32] text-white border-[#2A2C32]'
                    : 'bg-white text-[#2A2C32] border-zinc-300 hover:bg-zinc-50'
                }`}
              >
                {isSaved ? <Check size={14} /> : <Plus size={14} />}
                <span>{isSaved ? 'Want to See' : 'Want to See'}</span>
              </button>

              <button
                type="button"
                onClick={() => setShowRateComposer(v => !v)}
                className={`min-h-[42px] rounded-lg border font-extrabold text-xs uppercase tracking-wide flex items-center justify-center gap-1.5 transition-colors ${
                  userSubmitted
                    ? 'bg-[#FA320A]/10 text-[#FA320A] border-[#FA320A]/40'
                    : 'bg-white text-[#1A73E8] border-zinc-300 hover:bg-zinc-50'
                }`}
              >
                <Star
                  size={14}
                  className={userSubmitted ? 'fill-[#FA320A] text-[#FA320A]' : 'text-[#1A73E8]'}
                />
                <span>{userSubmitted ? `Rated ${userSubmitted.stars}/5` : 'Rate / Review'}</span>
              </button>
            </div>

            {/* Inline Player Rate & Review Composer */}
            {showRateComposer && (
              <div className="mt-3 rounded-xl bg-[#F8F9FA] border border-zinc-200 p-3.5 space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-extrabold uppercase tracking-wider text-[#2A2C32]">
                    Your Audience Rating
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowRateComposer(false)}
                    className="text-zinc-400 hover:text-zinc-700"
                  >
                    <X size={15} />
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map(s => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setDraftStars(s)}
                      className="p-1.5 rounded hover:bg-zinc-200/70"
                    >
                      <Star
                        size={22}
                        className={
                          s <= draftStars
                            ? 'text-[#FA320A] fill-[#FA320A]'
                            : 'text-zinc-300'
                        }
                      />
                    </button>
                  ))}
                  <span className="ml-auto text-xs font-bold text-[#2A2C32] tabular-nums">
                    {draftStars}.0 / 5.0
                  </span>
                </div>

                <textarea
                  rows={2}
                  value={draftReviewBody}
                  onChange={e => setDraftReviewBody(e.target.value)}
                  placeholder={`Write your quick take on "${selectedMovie.title}"...`}
                  className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs text-[#2A2C32] placeholder-zinc-400 focus:outline-none focus:border-[#FA320A]"
                />

                <button
                  type="button"
                  onClick={submitUserReview}
                  className="w-full min-h-[38px] rounded-lg bg-[#FA320A] text-white text-xs font-extrabold uppercase tracking-wider"
                >
                  Post Audience Review
                </button>
              </div>
            )}
          </div>

          {/* ICONIC DUAL TOMATOMETER & POPCORNMETER SCORECARD */}
          <div className="mx-4 mt-4 rounded-xl bg-white border border-zinc-200 shadow-sm overflow-hidden">
            <div className="grid grid-cols-2 divide-x divide-zinc-200">
              {/* Tomatometer */}
              <div className="p-4 flex flex-col items-center text-center">
                <div className="flex items-center gap-2">
                  <TomatoScoreIcon state={selectedMovie.tomatoState} size={34} />
                  <span className="text-3xl font-black text-[#2A2C32] tracking-tight tabular-nums">
                    {selectedMovie.tomatometer != null ? `${selectedMovie.tomatometer}%` : '--'}
                  </span>
                </div>
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#2A2C32] mt-1.5">
                  Tomatometer
                </p>
                {selectedMovie.tomatoState === 'certified_fresh' && (
                  <span className="mt-1 text-[10px] font-extrabold uppercase tracking-wider text-[#B45309]">
                    Certified Fresh
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => setReviewViewMode('critics')}
                  className="text-[11px] font-semibold text-[#1A73E8] mt-1 tabular-nums"
                >
                  {selectedMovie.scoresPending
                    ? 'Reviews Tallying'
                    : `${selectedMovie.criticReviewCount} Reviews`}
                </button>
              </div>

              {/* Popcornmeter */}
              <div className="p-4 flex flex-col items-center text-center">
                <div className="flex items-center gap-2">
                  <PopcornScoreIcon state={selectedMovie.popcornState} size={34} />
                  <span className="text-3xl font-black text-[#2A2C32] tracking-tight tabular-nums">
                    {selectedMovie.popcornmeter != null ? `${selectedMovie.popcornmeter}%` : '--'}
                  </span>
                </div>
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#2A2C32] mt-1.5">
                  Popcornmeter
                </p>
                {selectedMovie.popcornState === 'verified_hot' && (
                  <span className="mt-1 text-[10px] font-extrabold uppercase tracking-wider text-[#FA320A]">
                    Verified Hot
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => setReviewViewMode('audience')}
                  className="text-[11px] font-semibold text-[#1A73E8] mt-1 tabular-nums"
                >
                  {selectedMovie.audienceRatingCountLabel}
                </button>
              </div>
            </div>

            {/* Critics Consensus & Audience Says */}
            <div className="border-t border-zinc-200 bg-[#F9FAFB] p-4 space-y-2.5">
              <div>
                <p className="text-[10px] font-black uppercase tracking-[0.14em] text-[#FA320A]">
                  Critics Consensus
                </p>
                <p className="text-xs text-[#2A2C32] leading-relaxed mt-1">
                  {selectedMovie.criticsConsensus}
                </p>
              </div>
              <div className="pt-2 border-t border-zinc-200/80">
                <p className="text-[10px] font-black uppercase tracking-[0.14em] text-zinc-600">
                  Audience Says
                </p>
                <p className="text-xs text-zinc-700 leading-relaxed mt-0.5">
                  {selectedMovie.audienceSays}
                </p>
              </div>
            </div>
          </div>

          {/* WHAT CRITICS / AUDIENCE ARE SAYING */}
          <div className="mt-4 bg-white border-y border-zinc-200 py-4 space-y-3">
            <div className="px-4 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="w-1 h-4 bg-[#FA320A] rounded-full" />
                <h2 className="text-sm font-black uppercase tracking-wide text-[#2A2C32]">
                  {reviewViewMode === 'critics' ? 'Critic Reviews' : 'Audience Reviews'}
                </h2>
              </div>

              <div className="flex rounded-lg bg-[#F3F4F6] p-0.5 border border-zinc-200">
                <button
                  type="button"
                  onClick={() => setReviewViewMode('critics')}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors ${
                    reviewViewMode === 'critics'
                      ? 'bg-white text-[#2A2C32] shadow-sm'
                      : 'text-zinc-500'
                  }`}
                >
                  Critics
                </button>
                <button
                  type="button"
                  onClick={() => setReviewViewMode('audience')}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors ${
                    reviewViewMode === 'audience'
                      ? 'bg-white text-[#2A2C32] shadow-sm'
                      : 'text-zinc-500'
                  }`}
                >
                  Audience
                </button>
              </div>
            </div>

            {selectedMovie.scoresPending ? (
              <div className="px-4 py-4 text-xs text-zinc-500">
                Official reviews will publish once opening night concludes.
              </div>
            ) : reviewViewMode === 'critics' ? (
              <div className="flex gap-3 overflow-x-auto custom-scroll px-4 pb-1">
                {selectedMovie.criticReviews.map(rev => {
                  const isExpanded = Boolean(expandedCriticIds[rev.id]);
                  return (
                    <div
                      key={rev.id}
                      className="w-[262px] shrink-0 rounded-xl border border-zinc-200 bg-white p-3.5 flex flex-col justify-between gap-3 shadow-xs"
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5">
                            {rev.isFresh ? <FreshTomatoSvg size={16} /> : <RottenSplatSvg size={16} />}
                            {rev.isTopCritic && (
                              <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#FA320A]">
                                Top Critic
                              </span>
                            )}
                          </div>
                          <span className="text-[11px] font-bold text-zinc-500 tabular-nums">
                            {rev.originalScore}
                          </span>
                        </div>
                        <p className={`text-xs text-[#2A2C32] leading-relaxed ${isExpanded ? '' : 'line-clamp-4'}`}>
                          &ldquo;{rev.quote}&rdquo;
                        </p>
                      </div>

                      <div className="pt-2 border-t border-zinc-100 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[#2A2C32] truncate">{rev.criticName}</p>
                          <p className="text-[11px] text-zinc-500 truncate">{rev.outlet}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedCriticIds(prev => ({ ...prev, [rev.id]: !prev[rev.id] }))
                          }
                          className="text-[11px] font-bold text-[#1A73E8] shrink-0"
                        >
                          {isExpanded ? 'Less' : 'Full Review'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="flex gap-3 overflow-x-auto custom-scroll px-4 pb-1">
                {mergedAudienceReviews.map(rev => (
                  <div
                    key={rev.id}
                    className="w-[262px] shrink-0 rounded-xl border border-zinc-200 bg-white p-3.5 flex flex-col justify-between gap-2.5 shadow-xs"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-0.5">
                          {[1, 2, 3, 4, 5].map(s => (
                            <Star
                              key={s}
                              size={12}
                              className={
                                s <= rev.stars
                                  ? 'text-[#FA320A] fill-[#FA320A]'
                                  : 'text-zinc-300'
                              }
                            />
                          ))}
                        </div>
                        {rev.verifiedTicket && (
                          <span className="text-[10px] font-bold text-emerald-700">
                            ✓ Verified Audience
                          </span>
                        )}
                      </div>
                      <p className="text-xs font-bold text-[#2A2C32] line-clamp-1">{rev.headline}</p>
                      <p className="text-xs text-zinc-600 leading-relaxed line-clamp-4">
                        {rev.body}
                      </p>
                    </div>
                    <div className="pt-2 border-t border-zinc-100 flex items-center justify-between text-[11px] text-zinc-500">
                      <span className="truncate font-medium">{rev.username}</span>
                      <span>{rev.dateStr}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* CAST & CREW */}
          <div className="mt-4 bg-white border-y border-zinc-200 py-4 space-y-3">
            <div className="px-4 flex items-center gap-2">
              <span className="w-1 h-4 bg-[#FA320A] rounded-full" />
              <h2 className="text-sm font-black uppercase tracking-wide text-[#2A2C32]">
                Cast &amp; Crew
              </h2>
            </div>

            <div className="flex gap-3 overflow-x-auto custom-scroll px-4 pb-1">
              {selectedMovie.cast.map(member => (
                <div key={member.id} className="w-[88px] shrink-0 text-center">
                  <div className="w-[74px] h-[74px] mx-auto rounded-full overflow-hidden bg-zinc-200 border border-zinc-300 flex items-center justify-center">
                    {member.avatar ? (
                      <img
                        src={member.avatar}
                        alt={member.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <User size={24} className="text-zinc-500" />
                    )}
                  </div>
                  <p className="text-xs font-bold text-[#2A2C32] truncate mt-1.5">{member.name}</p>
                  <p className="text-[10px] text-zinc-500 truncate">{member.billedAs}</p>
                </div>
              ))}
            </div>
          </div>

          {/* MOVIE INFO TABLE (Authentic Rotten Tomatoes Details Card) */}
          <div className="mt-4 bg-white border-y border-zinc-200 px-4 py-4 space-y-3">
            <div className="flex items-center gap-2">
              <span className="w-1 h-4 bg-[#FA320A] rounded-full" />
              <h2 className="text-sm font-black uppercase tracking-wide text-[#2A2C32]">
                Movie Info
              </h2>
            </div>

            <p className="text-xs text-zinc-700 leading-relaxed">{selectedMovie.synopsis}</p>

            <div className="divide-y divide-zinc-200 text-xs">
              <div className="py-2.5 flex justify-between gap-4">
                <span className="font-bold text-zinc-600 shrink-0">Rating</span>
                <span className="text-right text-[#2A2C32]">{selectedMovie.mpaaRating}</span>
              </div>
              <div className="py-2.5 flex justify-between gap-4">
                <span className="font-bold text-zinc-600 shrink-0">Genre</span>
                <span className="text-right text-[#2A2C32]">{selectedMovie.genres.join(', ')}</span>
              </div>
              <div className="py-2.5 flex justify-between gap-4">
                <span className="font-bold text-zinc-600 shrink-0">Original Language</span>
                <span className="text-right text-[#2A2C32]">English</span>
              </div>
              <div className="py-2.5 flex justify-between gap-4">
                <span className="font-bold text-zinc-600 shrink-0">Director</span>
                <span className="text-right font-semibold text-[#1A73E8]">{selectedMovie.director}</span>
              </div>
              <div className="py-2.5 flex justify-between gap-4">
                <span className="font-bold text-zinc-600 shrink-0">Distributor</span>
                <span className="text-right text-[#2A2C32]">{selectedMovie.distributor}</span>
              </div>
              <div className="py-2.5 flex justify-between gap-4">
                <span className="font-bold text-zinc-600 shrink-0">Release Date</span>
                <span className="text-right text-[#2A2C32]">{selectedMovie.releaseDateLabel}</span>
              </div>
              {selectedMovie.streamingPlatform && (
                <div className="py-2.5 flex justify-between gap-4">
                  <span className="font-bold text-zinc-600 shrink-0">Streaming</span>
                  <span className="text-right font-semibold text-[#2A2C32]">
                    {selectedMovie.streamingPlatform}
                  </span>
                </div>
              )}
              {selectedMovie.domesticBoxOffice > 0 && (
                <div className="py-2.5 flex justify-between gap-4">
                  <span className="font-bold text-zinc-600 shrink-0">Box Office (Gross USA)</span>
                  <span className="text-right font-bold text-[#2A2C32] tabular-nums">
                    {formatFilmMoney(selectedMovie.domesticBoxOffice)}
                  </span>
                </div>
              )}
              {selectedMovie.worldwideBoxOffice > 0 && (
                <div className="py-2.5 flex justify-between gap-4">
                  <span className="font-bold text-zinc-600 shrink-0">Box Office (Worldwide)</span>
                  <span className="text-right font-bold text-[#FA320A] tabular-nums">
                    {formatFilmMoney(selectedMovie.worldwideBoxOffice)}
                  </span>
                </div>
              )}
              <div className="py-2.5 flex justify-between gap-4">
                <span className="font-bold text-zinc-600 shrink-0">Runtime</span>
                <span className="text-right text-[#2A2C32] tabular-nums">
                  {selectedMovie.runtimeFormatted}
                </span>
              </div>
              <div className="py-2.5 flex justify-between gap-4">
                <span className="font-bold text-zinc-600 shrink-0">Sound Mix</span>
                <span className="text-right text-[#2A2C32]">{selectedMovie.soundMix}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ============================================================================
  // MAIN ROTTEN TOMATOES MOBILE APP SHELL (HOME / MOVIES / CERTIFIED / SAVED)
  // ============================================================================
  const spotlightMovie =
    [...movies].sort((a, b) => (b.tomatometer || 0) - (a.tomatometer || 0))[0] || movies[0];

  return (
    <div className="flex-1 flex flex-col bg-[#F4F5F7] text-[#2A2C32] overflow-hidden">
      {/* Authentic Signature Rotten Tomatoes Red Header Bar */}
      <div className="px-4 py-2.5 bg-[#FA320A] text-white flex items-center justify-between gap-3 shrink-0 shadow-sm">
        <div className="flex items-center gap-2 min-w-0">
          <FreshTomatoSvg size={22} />
          <div className="min-w-0">
            <span className="text-[15px] font-black tracking-tight leading-none block">
              Rotten Tomatoes
            </span>
            <span className="text-[10px] font-semibold text-white/85 truncate block">
              {artist.name} Catalog
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setTab('movies')}
          className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center shrink-0"
          aria-label="Search Movies"
        >
          <Search size={16} />
        </button>
      </div>

      {/* Main Content Scroll Area */}
      <div className="flex-1 overflow-y-auto custom-scroll pb-6">
        {tab === 'home' && (
          <div className="space-y-4">
            {/* Horizontal Category Quick Filters */}
            <div className="bg-white border-b border-zinc-200 px-4 py-2 flex gap-2 overflow-x-auto custom-scroll">
              {(
                [
                  { id: 'all', label: `All (${movies.length})` },
                  { id: 'theaters', label: `In Theaters (${theaterMovies.length})` },
                  { id: 'streaming', label: `At Home (${streamingMovies.length})` },
                  { id: 'certified', label: `Certified Fresh (${certifiedMovies.length})` }
                ] as const
              ).map(f => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setHomeFilter(f.id)}
                  className={`px-3 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap transition-colors ${
                    homeFilter === f.id
                      ? 'bg-[#2A2C32] text-white'
                      : 'bg-[#F3F4F6] text-zinc-700 hover:bg-zinc-200'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            {/* Editorial Spotlight Banner */}
            {spotlightMovie && homeFilter === 'all' && (
              <div className="px-4">
                <div
                  onClick={() => openDetail(spotlightMovie)}
                  className="rounded-xl overflow-hidden bg-white border border-zinc-200 shadow-sm cursor-pointer"
                >
                  <div className="relative h-36 bg-zinc-900">
                    {spotlightMovie.backdrop ? (
                      <img
                        src={spotlightMovie.backdrop}
                        alt={spotlightMovie.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover opacity-80"
                      />
                    ) : (
                      <div
                        className="w-full h-full"
                        style={{
                          background: `linear-gradient(135deg, ${spotlightMovie.posterPalette.bgFrom}, #111)`
                        }}
                      />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
                    <div className="absolute top-2.5 left-2.5 bg-[#FA320A] text-white text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded">
                      Tomatometer Spotlight
                    </div>
                    <div className="absolute bottom-2.5 left-3 right-3 text-white">
                      <h2 className="text-base font-black leading-tight line-clamp-1">
                        {spotlightMovie.title}
                      </h2>
                      <p className="text-[11px] text-white/80 line-clamp-1 mt-0.5">
                        {spotlightMovie.criticsConsensus}
                      </p>
                    </div>
                  </div>
                  <div className="px-3.5 py-2.5 flex items-center justify-between bg-white">
                    <div className="flex items-center gap-4 tabular-nums">
                      <span className="flex items-center gap-1.5 text-sm font-black text-[#2A2C32]">
                        <TomatoScoreIcon state={spotlightMovie.tomatoState} size={18} />
                        {spotlightMovie.tomatometer != null ? `${spotlightMovie.tomatometer}%` : 'TBD'}
                      </span>
                      <span className="flex items-center gap-1.5 text-sm font-black text-[#2A2C32]">
                        <PopcornScoreIcon state={spotlightMovie.popcornState} size={18} />
                        {spotlightMovie.popcornmeter != null ? `${spotlightMovie.popcornmeter}%` : 'TBD'}
                      </span>
                    </div>
                    <span className="text-[11px] font-bold text-[#1A73E8] flex items-center gap-0.5">
                      Reviews <ChevronRight size={13} />
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Filtered Carousel Section */}
            {(homeFilter === 'all' || homeFilter === 'theaters') && theaterMovies.length > 0 && (
              <div className="bg-white border-y border-zinc-200 py-4 space-y-3">
                <div className="px-4 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-1 h-4 bg-[#FA320A] rounded-full" />
                    <h3 className="text-sm font-black uppercase tracking-wide text-[#2A2C32]">
                      In Theaters
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setTab('movies')}
                    className="text-xs font-bold text-[#1A73E8]"
                  >
                    View All
                  </button>
                </div>

                <div className="flex gap-3 overflow-x-auto custom-scroll px-4 pb-1">
                  {theaterMovies.map(movie => (
                    <div
                      key={movie.id}
                      onClick={() => openDetail(movie)}
                      className="w-[124px] shrink-0 cursor-pointer group"
                    >
                      <div className="w-full aspect-[2/3] rounded-lg overflow-hidden bg-zinc-900 border border-zinc-200 shadow-sm relative">
                        <RtPosterArt movie={movie} />
                      </div>
                      <div className="flex items-center gap-2.5 mt-2 tabular-nums">
                        <span className="flex items-center gap-1 text-xs font-black text-[#2A2C32]">
                          <TomatoScoreIcon state={movie.tomatoState} size={14} />
                          {movie.tomatometer != null ? `${movie.tomatometer}%` : '--'}
                        </span>
                        <span className="flex items-center gap-1 text-xs font-bold text-zinc-700">
                          <PopcornScoreIcon state={movie.popcornState} size={14} />
                          {movie.popcornmeter != null ? `${movie.popcornmeter}%` : '--'}
                        </span>
                      </div>
                      <p className="text-xs font-bold text-[#2A2C32] line-clamp-2 leading-snug mt-1 group-hover:text-[#FA320A]">
                        {movie.title}
                      </p>
                      <p className="text-[10px] text-zinc-500 mt-0.5 truncate">
                        {movie.releaseDateLabel}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* At Home / Streaming Carousel */}
            {(homeFilter === 'all' || homeFilter === 'streaming') && streamingMovies.length > 0 && (
              <div className="bg-white border-y border-zinc-200 py-4 space-y-3">
                <div className="px-4 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-1 h-4 bg-[#FA320A] rounded-full" />
                    <h3 className="text-sm font-black uppercase tracking-wide text-[#2A2C32]">
                      At Home &amp; Streaming
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setTab('movies')}
                    className="text-xs font-bold text-[#1A73E8]"
                  >
                    View All
                  </button>
                </div>

                <div className="flex gap-3 overflow-x-auto custom-scroll px-4 pb-1">
                  {streamingMovies.map(movie => (
                    <div
                      key={movie.id}
                      onClick={() => openDetail(movie)}
                      className="w-[124px] shrink-0 cursor-pointer group"
                    >
                      <div className="w-full aspect-[2/3] rounded-lg overflow-hidden bg-zinc-900 border border-zinc-200 shadow-sm">
                        <RtPosterArt movie={movie} />
                      </div>
                      <div className="flex items-center gap-2.5 mt-2 tabular-nums">
                        <span className="flex items-center gap-1 text-xs font-black text-[#2A2C32]">
                          <TomatoScoreIcon state={movie.tomatoState} size={14} />
                          {movie.tomatometer != null ? `${movie.tomatometer}%` : '--'}
                        </span>
                        <span className="flex items-center gap-1 text-xs font-bold text-zinc-700">
                          <PopcornScoreIcon state={movie.popcornState} size={14} />
                          {movie.popcornmeter != null ? `${movie.popcornmeter}%` : '--'}
                        </span>
                      </div>
                      <p className="text-xs font-bold text-[#2A2C32] line-clamp-2 leading-snug mt-1">
                        {movie.title}
                      </p>
                      <p className="text-[10px] font-bold text-[#1A73E8] mt-0.5 truncate">
                        {movie.streamingPlatform || 'Digital Streaming'}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Certified Fresh Filtered Grid */}
            {homeFilter === 'certified' && (
              <div className="bg-white border-y border-zinc-200 p-4 space-y-3">
                <div className="flex items-center gap-2">
                  <CertifiedFreshSvg size={20} />
                  <h3 className="text-sm font-black uppercase tracking-wide text-[#2A2C32]">
                    Certified Fresh Releases ({certifiedMovies.length})
                  </h3>
                </div>
                {certifiedMovies.length === 0 ? (
                  <p className="text-xs text-zinc-500">
                    No Certified Fresh releases (75%+ Tomatometer) yet.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {certifiedMovies.map(m => (
                      <div
                        key={m.id}
                        onClick={() => openDetail(m)}
                        className="flex items-center gap-3 p-2.5 rounded-lg border border-zinc-200 cursor-pointer"
                      >
                        <div className="w-12 aspect-[2/3] rounded overflow-hidden shrink-0">
                          <RtPosterArt movie={m} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-extrabold text-[#2A2C32] truncate">{m.title}</p>
                          <div className="flex items-center gap-3 mt-1 tabular-nums">
                            <span className="flex items-center gap-1 text-xs font-black">
                              <CertifiedFreshSvg size={14} /> {m.tomatometer}%
                            </span>
                            <span className="flex items-center gap-1 text-xs font-bold text-zinc-700">
                              <PopcornScoreIcon state={m.popcornState} size={14} /> {m.popcornmeter}%
                            </span>
                          </div>
                        </div>
                        <ChevronRight size={16} className="text-zinc-400" />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Top Box Office Leaderboard (Authentic Rotten Tomatoes White Table) */}
            {boxOfficeMovies.length > 0 && (
              <div className="bg-white border-y border-zinc-200 py-4 space-y-2">
                <div className="px-4 flex items-center justify-between pb-1">
                  <div className="flex items-center gap-2">
                    <span className="w-1 h-4 bg-[#FA320A] rounded-full" />
                    <h3 className="text-sm font-black uppercase tracking-wide text-[#2A2C32]">
                      Top Box Office
                    </h3>
                  </div>
                  <span className="text-[11px] font-semibold text-zinc-500">{artist.name} Only</span>
                </div>

                <div className="divide-y divide-zinc-100">
                  {boxOfficeMovies.map((movie, idx) => (
                    <div
                      key={movie.id}
                      onClick={() => openDetail(movie)}
                      className="px-4 py-2.5 flex items-center gap-3 hover:bg-zinc-50 cursor-pointer"
                    >
                      <span className="w-4 text-xs font-black text-zinc-500 tabular-nums shrink-0">
                        {idx + 1}
                      </span>
                      <div className="w-8 aspect-[2/3] rounded overflow-hidden bg-zinc-900 shrink-0">
                        <RtPosterArt movie={movie} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-bold text-[#2A2C32] truncate">{movie.title}</p>
                        <div className="flex items-center gap-2 mt-0.5 tabular-nums">
                          <span className="flex items-center gap-1 text-[11px] font-bold text-[#2A2C32]">
                            <TomatoScoreIcon state={movie.tomatoState} size={13} />
                            {movie.tomatometer != null ? `${movie.tomatometer}%` : '--'}
                          </span>
                          <span className="flex items-center gap-1 text-[11px] font-semibold text-zinc-600">
                            <PopcornScoreIcon state={movie.popcornState} size={13} />
                            {movie.popcornmeter != null ? `${movie.popcornmeter}%` : '--'}
                          </span>
                        </div>
                      </div>
                      <div className="text-right shrink-0 tabular-nums">
                        <p className="text-xs font-extrabold text-[#2A2C32]">
                          {formatFilmMoney(movie.worldwideBoxOffice)}
                        </p>
                        <p className="text-[10px] text-zinc-500">Worldwide</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* MOVIES BROWSE / SEARCH TAB */}
        {tab === 'movies' && (
          <div className="p-4 space-y-3">
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  placeholder={`Search ${artist.name}'s movies...`}
                  className="w-full min-h-[40px] bg-white border border-zinc-300 rounded-lg pl-8 pr-8 text-xs text-[#2A2C32] placeholder-zinc-400 focus:outline-none focus:border-[#FA320A]"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>
              <select
                value={movieSort}
                onChange={e => setMovieSort(e.target.value as any)}
                className="bg-white border border-zinc-300 rounded-lg px-2.5 text-[11px] font-bold text-[#2A2C32]"
              >
                <option value="newest">Newest</option>
                <option value="tomatometer">Tomatometer</option>
                <option value="popcorn">Popcornmeter</option>
                <option value="boxoffice">Box Office</option>
              </select>
            </div>

            <div className="space-y-2.5">
              {sortedAllMovies.map(movie => {
                const isSaved = localState.wantToSee.includes(movie.id);
                return (
                  <div
                    key={movie.id}
                    onClick={() => openDetail(movie)}
                    className="rounded-xl bg-white border border-zinc-200 p-3 flex items-center gap-3 cursor-pointer shadow-xs"
                  >
                    <div className="w-12 aspect-[2/3] rounded overflow-hidden bg-zinc-900 shrink-0">
                      <RtPosterArt movie={movie} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-extrabold text-[#2A2C32] truncate">{movie.title}</p>
                      <p className="text-[11px] text-zinc-500 truncate mt-0.5">
                        {movie.year} · {movie.genres.slice(0, 2).join(', ')} · {movie.runtimeFormatted}
                      </p>
                      <div className="flex items-center gap-3 mt-1.5 tabular-nums">
                        <span className="flex items-center gap-1 text-xs font-black text-[#2A2C32]">
                          <TomatoScoreIcon state={movie.tomatoState} size={15} />
                          {movie.tomatometer != null ? `${movie.tomatometer}%` : 'TBD'}
                        </span>
                        <span className="flex items-center gap-1 text-xs font-bold text-zinc-700">
                          <PopcornScoreIcon state={movie.popcornState} size={15} />
                          {movie.popcornmeter != null ? `${movie.popcornmeter}%` : 'TBD'}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={e => toggleWantToSee(movie.id, e)}
                      className="p-2 shrink-0"
                      aria-label="Want to See"
                    >
                      <Bookmark
                        size={16}
                        className={isSaved ? 'fill-[#FA320A] text-[#FA320A]' : 'text-zinc-400'}
                      />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* CERTIFIED FRESH TAB */}
        {tab === 'certified' && (
          <div className="p-4 space-y-3">
            <div className="rounded-xl bg-white border border-zinc-200 p-4 flex items-center gap-3">
              <CertifiedFreshSvg size={36} />
              <div>
                <h2 className="text-sm font-black uppercase tracking-wide text-[#2A2C32]">
                  Certified Fresh Picks
                </h2>
                <p className="text-xs text-zinc-600 mt-0.5">
                  {artist.name} films earning 75%+ on the Tomatometer
                </p>
              </div>
            </div>

            {certifiedMovies.length === 0 ? (
              <div className="rounded-xl bg-white border border-zinc-200 p-6 text-center text-xs text-zinc-500">
                No Certified Fresh titles yet. Higher production tiers &amp; acclaimed directors boost Tomatometer scores.
              </div>
            ) : (
              <div className="space-y-3">
                {certifiedMovies.map(movie => (
                  <div
                    key={movie.id}
                    onClick={() => openDetail(movie)}
                    className="rounded-xl bg-white border border-zinc-200 p-3.5 space-y-2.5 cursor-pointer shadow-xs"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-14 aspect-[2/3] rounded overflow-hidden shrink-0">
                        <RtPosterArt movie={movie} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <span className="text-[10px] font-black uppercase tracking-wider text-[#B45309]">
                          Certified Fresh
                        </span>
                        <p className="text-sm font-extrabold text-[#2A2C32] truncate">{movie.title}</p>
                        <div className="flex items-center gap-3.5 mt-1 tabular-nums">
                          <span className="flex items-center gap-1 text-xs font-black">
                            <CertifiedFreshSvg size={15} /> {movie.tomatometer}%
                          </span>
                          <span className="flex items-center gap-1 text-xs font-bold text-zinc-700">
                            <PopcornScoreIcon state={movie.popcornState} size={15} /> {movie.popcornmeter}%
                          </span>
                        </div>
                      </div>
                    </div>
                    <p className="text-xs text-zinc-600 leading-relaxed bg-[#F8F9FA] rounded-lg p-2.5 border border-zinc-100">
                      {movie.criticsConsensus}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* SAVED ("WANT TO SEE") TAB */}
        {tab === 'saved' && (
          <div className="p-4 space-y-3">
            <div>
              <h2 className="text-base font-black text-[#2A2C32]">Want to See</h2>
              <p className="text-xs text-zinc-500 tabular-nums">
                {savedMovies.length} saved {savedMovies.length === 1 ? 'movie' : 'movies'}
              </p>
            </div>

            {savedMovies.length === 0 ? (
              <div className="rounded-xl bg-white border border-zinc-200 p-6 text-center space-y-2.5">
                <Bookmark size={24} className="mx-auto text-[#FA320A]" />
                <p className="text-sm font-bold text-[#2A2C32]">No saved movies yet</p>
                <p className="text-xs text-zinc-500 max-w-[260px] mx-auto">
                  Tap Want to See on any of your films to track Tomatometer scores and critic reviews here.
                </p>
                <button
                  type="button"
                  onClick={() => setTab('home')}
                  className="px-4 min-h-[38px] rounded-lg bg-[#FA320A] text-white text-xs font-bold"
                >
                  Browse Releases
                </button>
              </div>
            ) : (
              <div className="space-y-2.5">
                {savedMovies.map(movie => (
                  <div
                    key={movie.id}
                    onClick={() => openDetail(movie)}
                    className="rounded-xl bg-white border border-zinc-200 p-3 flex items-center gap-3 cursor-pointer"
                  >
                    <div className="w-12 aspect-[2/3] rounded overflow-hidden shrink-0">
                      <RtPosterArt movie={movie} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-extrabold text-[#2A2C32] truncate">{movie.title}</p>
                      <div className="flex items-center gap-3 mt-1 tabular-nums">
                        <span className="flex items-center gap-1 text-xs font-black">
                          <TomatoScoreIcon state={movie.tomatoState} size={14} /> {movie.tomatometer ?? '--'}%
                        </span>
                        <span className="flex items-center gap-1 text-xs font-bold text-zinc-700">
                          <PopcornScoreIcon state={movie.popcornState} size={14} /> {movie.popcornmeter ?? '--'}%
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={e => toggleWantToSee(movie.id, e)}
                      className="p-2 text-[#FA320A] shrink-0"
                    >
                      <Bookmark size={16} className="fill-[#FA320A]" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Authentic Rotten Tomatoes Crisp White Bottom Navigation Bar */}
      <nav className="grid grid-cols-4 bg-white border-t border-zinc-200 shrink-0">
        {(
          [
            { id: 'home', label: 'Home', Icon: Home },
            { id: 'movies', label: 'Movies', Icon: Film },
            { id: 'certified', label: 'Certified', Icon: Award },
            { id: 'saved', label: 'Want to See', Icon: Bookmark }
          ] as const
        ).map(item => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`min-h-[50px] flex flex-col items-center justify-center gap-0.5 transition-colors ${
                active ? 'text-[#FA320A]' : 'text-zinc-500 hover:text-[#2A2C32]'
              }`}
            >
              <item.Icon size={17} />
              <span className="text-[10px] font-bold">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};

export default RottenTomatoesMobileView;
