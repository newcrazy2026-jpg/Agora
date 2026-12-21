import React, { useMemo } from 'react';
import { Award, Film, Star, Trophy } from 'lucide-react';
import { ArtistProfile, ConcertFilm, ConcertFilmAwardBody } from '../../types';
import { formatFilmDate, formatFilmMoney } from './concertFilmUtils';

interface ConcertFilmAwardsViewProps {
  artist: ArtistProfile;
  onSelectFilm: (film: ConcertFilm) => void;
  onSubmitAward: (filmId: string, body: ConcertFilmAwardBody) => void;
  onGoToStudio: () => void;
}

const SUBMISSION_FEE = 35000;

const ConcertFilmAwardsView: React.FC<ConcertFilmAwardsViewProps> = ({
  artist,
  onSelectFilm,
  onSubmitAward,
  onGoToStudio
}) => {
  const films = artist.concertFilms || [];

  const summary = useMemo(() => {
    let wins = 0;
    let nominations = 0;
    let badges = 0;
    let pending = 0;
    films.forEach(f => {
      badges += f.boxOfficeBadges?.length || 0;
      (f.awards || []).forEach(a => {
        if (a.status === 'Won') {
          wins++;
          nominations++;
        } else if (a.status === 'Nominated') {
          nominations++;
        } else if (a.status === 'Submitted') {
          pending++;
        }
      });
    });
    return { wins, nominations, badges, pending };
  }, [films]);

  if (films.length === 0) {
    return (
      <div className="p-4">
        <div className="rounded-2xl bg-[#0c0d14] border border-white/[0.08] p-6 text-center space-y-3">
          <div className="w-12 h-12 rounded-xl bg-white/[0.04] border border-white/10 flex items-center justify-center mx-auto text-[#D4A853]">
            <Trophy size={22} />
          </div>
          <div className="space-y-1">
            <h3 className="font-serif text-lg font-semibold text-white">No Film Press or Awards Yet</h3>
            <p className="text-xs text-zinc-400 leading-relaxed max-w-[290px] mx-auto">
              Release a concert film to unlock Rotten Tomatoes reviews, CinemaScore grades, box office records, and Grammy &amp; Emmy campaigns.
            </p>
          </div>
          <button
            type="button"
            onClick={onGoToStudio}
            className="min-h-[44px] px-5 rounded-xl bg-[#D4A853] hover:bg-[#e1b866] text-black text-xs font-bold whitespace-nowrap"
          >
            Open Film Studio
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 space-y-5 pb-12">
      {/* Trophy Summary Header */}
      <div className="rounded-2xl bg-[#0c0d14] border border-white/[0.08] p-4 space-y-3">
        <div className="flex items-baseline justify-between gap-2">
          <div>
            <p className="text-[10px] font-mono uppercase tracking-[0.16em] text-[#D4A853]">
              Critical &amp; Industry Standing
            </p>
            <h2 className="font-serif text-xl font-semibold text-[#F4F4F0]">
              Press, Records &amp; Trophies
            </h2>
          </div>
          <span className="text-xs font-mono text-zinc-400 tabular-nums">
            {summary.pending > 0 ? `${summary.pending} Pending` : `${films.length} Released`}
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2 pt-3 border-t border-white/[0.08] tabular-nums">
          <div>
            <p className="text-[10px] font-mono uppercase text-zinc-500">Wins</p>
            <p className="text-lg font-black text-[#D4A853]">{summary.wins}</p>
          </div>
          <div>
            <p className="text-[10px] font-mono uppercase text-zinc-500">Nominations</p>
            <p className="text-lg font-black text-white">{summary.nominations}</p>
          </div>
          <div>
            <p className="text-[10px] font-mono uppercase text-zinc-500">Box Records</p>
            <p className="text-lg font-black text-emerald-400">{summary.badges}</p>
          </div>
        </div>
      </div>

      {/* Per-Film Reviews, Box Office Records & Award Submissions */}
      <div className="space-y-4">
        {films.map(film => {
          const grammyEntry = (film.awards || []).find(a => a.body === 'Grammy');
          const emmyEntry = (film.awards || []).find(a => a.body === 'Emmy');
          const canAfford = artist.stats.money >= SUBMISSION_FEE;

          return (
            <div
              key={film.id}
              className="rounded-2xl bg-[#0c0d14] border border-white/[0.08] p-4 space-y-3.5"
            >
              <div className="flex gap-3 items-start">
                <button
                  type="button"
                  onClick={() => onSelectFilm(film)}
                  className="w-16 aspect-[2/3] rounded-lg overflow-hidden bg-zinc-900 border border-white/10 shrink-0"
                >
                  {film.poster ? (
                    <img
                      src={film.poster}
                      alt={film.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-zinc-600">
                      <Film size={18} />
                    </div>
                  )}
                </button>

                <div className="flex-1 min-w-0 space-y-1">
                  <p className="text-[11px] font-mono text-zinc-400 truncate">
                    {formatFilmDate(film.releaseDate)} · {film.directorCredit || 'Tour Broadcast Unit'}
                  </p>
                  <h3 className="font-serif text-base font-semibold text-white truncate">
                    {film.title}
                  </h3>

                  {film.reviewsRevealed && film.rtCriticScore != null ? (
                    <div className="flex flex-wrap items-center gap-x-2.5 pt-1 text-xs font-mono tabular-nums">
                      <span className="text-rose-400 font-bold">
                        RT {film.rtCriticScore}% Critics
                      </span>
                      <span className="text-zinc-600">·</span>
                      <span className="text-emerald-400 font-bold">
                        {film.rtAudienceScore}% Audience
                      </span>
                      {film.cinemaScore && (
                        <>
                          <span className="text-zinc-600">·</span>
                          <span className="text-[#D4A853] font-black">
                            CinemaScore {film.cinemaScore}
                          </span>
                        </>
                      )}
                    </div>
                  ) : (
                    <p className="text-[11px] text-zinc-500 pt-0.5">
                      Critic &amp; CinemaScore polls publish after Opening Night.
                    </p>
                  )}
                </div>
              </div>

              {/* Box Office Milestones & Records */}
              {(film.boxOfficeBadges?.length || 0) > 0 && (
                <div className="pt-2.5 border-t border-white/[0.06] space-y-1.5">
                  <p className="text-[10px] font-mono uppercase tracking-wider text-zinc-500">
                    Box Office Records &amp; Milestones
                  </p>
                  <div className="space-y-1">
                    {film.boxOfficeBadges!.map(badge => (
                      <div
                        key={badge}
                        className="flex items-center gap-2 text-xs text-zinc-200"
                      >
                        <Star size={12} className="text-[#D4A853] shrink-0" />
                        <span>{badge}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Grammy & Emmy Submission Desk */}
              <div className="pt-2.5 border-t border-white/[0.06] space-y-2.5">
                <p className="text-[10px] font-mono uppercase tracking-wider text-zinc-500">
                  FYC Award Campaigns ({formatFilmMoney(SUBMISSION_FEE)} / submission)
                </p>

                <div className="grid grid-cols-1 gap-2">
                  {/* Grammy Best Music Film */}
                  <div className="flex items-center justify-between gap-2 py-2 px-3 rounded-xl bg-black/40 border border-white/[0.06]">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-white">Grammy Awards</p>
                      <p className="text-[11px] text-zinc-400 truncate">Best Music Film</p>
                    </div>
                    {grammyEntry ? (
                      <span
                        className={`text-xs font-mono font-bold shrink-0 ${
                          grammyEntry.status === 'Won'
                            ? 'text-[#D4A853]'
                            : grammyEntry.status === 'Nominated'
                            ? 'text-emerald-400'
                            : grammyEntry.status === 'Snubbed'
                            ? 'text-zinc-500'
                            : 'text-sky-400'
                        }`}
                      >
                        {grammyEntry.status === 'Won'
                          ? 'Winner'
                          : grammyEntry.status}
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => onSubmitAward(film.id, 'Grammy')}
                        className={`min-h-[40px] px-3 rounded-lg text-[11px] font-bold whitespace-nowrap shrink-0 transition-colors ${
                          canAfford
                            ? 'bg-white/10 hover:bg-white/15 text-white border border-white/15'
                            : 'bg-zinc-900 text-zinc-600 border border-white/5 cursor-not-allowed'
                        }`}
                      >
                        Submit ($35K)
                      </button>
                    )}
                  </div>

                  {/* Emmy Outstanding Variety Special */}
                  <div className="flex items-center justify-between gap-2 py-2 px-3 rounded-xl bg-black/40 border border-white/[0.06]">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-white">Emmy Awards</p>
                      <p className="text-[11px] text-zinc-400 truncate">
                        Outstanding Variety Special
                      </p>
                    </div>
                    {emmyEntry ? (
                      <span
                        className={`text-xs font-mono font-bold shrink-0 ${
                          emmyEntry.status === 'Won'
                            ? 'text-[#D4A853]'
                            : emmyEntry.status === 'Nominated'
                            ? 'text-emerald-400'
                            : emmyEntry.status === 'Snubbed'
                            ? 'text-zinc-500'
                            : 'text-sky-400'
                        }`}
                      >
                        {emmyEntry.status === 'Won' ? 'Winner' : emmyEntry.status}
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => onSubmitAward(film.id, 'Emmy')}
                        className={`min-h-[40px] px-3 rounded-lg text-[11px] font-bold whitespace-nowrap shrink-0 transition-colors ${
                          canAfford
                            ? 'bg-white/10 hover:bg-white/15 text-white border border-white/15'
                            : 'bg-zinc-900 text-zinc-600 border border-white/5 cursor-not-allowed'
                        }`}
                      >
                        Submit ($35K)
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default ConcertFilmAwardsView;
