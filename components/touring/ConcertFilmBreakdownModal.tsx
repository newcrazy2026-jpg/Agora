import React, { useRef, useState } from 'react';
import { Camera, Disc, Film, ShoppingBag, Star, Tv } from 'lucide-react';
import { ConcertFilm, ConcertFilmPremiereCity } from '../../types';
import { Icons } from '../../constants';
import { formatFilmDate, formatFilmMoney, PREMIERE_CITIES } from './concertFilmUtils';

interface ConcertFilmBreakdownModalProps {
  film: ConcertFilm;
  artistCash: number;
  onClose: () => void;
  onOpenStreamingPitch?: (film: ConcertFilm) => void;
  onLaunchPvod?: (film: ConcertFilm) => void;
  onBookEncoreWeekend?: (film: ConcertFilm) => void;
  onUploadPremierePhoto?: (film: ConcertFilm, photoDataUrl: string, city: ConcertFilmPremiereCity) => void;
  onPostPremiereTweet?: (film: ConcertFilm) => void;
  onReleaseLiveAlbum?: (film: ConcertFilm) => void;
  onLaunchCinemaMerch?: (film: ConcertFilm) => void;
}

const ConcertFilmBreakdownModal: React.FC<ConcertFilmBreakdownModalProps> = ({
  film,
  artistCash,
  onClose,
  onOpenStreamingPitch,
  onLaunchPvod,
  onBookEncoreWeekend,
  onUploadPremierePhoto,
  onPostPremiereTweet,
  onReleaseLiveAlbum,
  onLaunchCinemaMerch
}) => {
  const [ledgerTab, setLedgerTab] = useState<'waterfall' | 'daily' | 'streaming'>('waterfall');
  const [premiereCity, setPremiereCity] = useState<ConcertFilmPremiereCity>(
    film.premiereCity || 'Los Angeles'
  );
  const premiereInputRef = useRef<HTMLInputElement | null>(null);

  const streamingTotal = film.streamingDeal?.totalPayout || 0;
  const pvodNet = film.pvodWindow?.artistNet || 0;
  const cinemaMerchRev = film.cinemaMerchRevenue || 0;
  const totalGrossToArtist = (film.artistTheatricalNet || 0) + pvodNet + streamingTotal + cinemaMerchRev;
  const totalBudgetsPaid = film.totalBudgetPaid || 0;
  const netProfit = totalGrossToArtist - totalBudgetsPaid;
  const roiPct = totalBudgetsPaid > 0 ? Math.round((netProfit / totalBudgetsPaid) * 100) : 0;

  const domSharePct =
    film.worldwideBoxOffice > 0
      ? Math.round((film.domesticBoxOffice / film.worldwideBoxOffice) * 100)
      : 0;
  const intlSharePct = film.worldwideBoxOffice > 0 ? 100 - domSharePct : 0;

  const canSignPostTheatrical =
    film.releaseRoute === 'Theatrical' &&
    (film.phase === 'Theatrical Complete' || film.phase === 'PVOD Window') &&
    !film.streamingDeal;

  const canStartPvod =
    film.releaseRoute === 'Theatrical' &&
    film.phase === 'Theatrical Complete' &&
    !film.pvodWindow &&
    !film.streamingDeal;

  const encoreCost = film.tourType === 'Stadium Tour' ? 650000 : 350000;
  const canBookEncore =
    film.phase === 'In Theaters' &&
    !film.encoreWeekendBooked &&
    film.daysInTheatersElapsed >= 7 &&
    film.daysInTheatersElapsed < film.theatricalRunDays - 2;

  const handlePremiereFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !onUploadPremierePhoto) return;
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        onUploadPremierePhoto(film, reader.result, premiereCity);
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="fixed inset-0 z-[160] bg-black/92 backdrop-blur-md flex items-center justify-center p-3">
      <div className="w-full max-w-[420px] max-h-[90vh] bg-[#08090d] border border-white/10 rounded-2xl overflow-hidden flex flex-col shadow-2xl">
        {/* Top Bar */}
        <div className="px-4 py-3.5 border-b border-white/[0.08] bg-[#0c0d14] flex items-center justify-between gap-2 shrink-0">
          <div className="min-w-0">
            <p className="text-[10px] font-mono uppercase tracking-[0.18em] text-[#D4A853]">
              Film Trade &amp; Box Office Ledger
            </p>
            <h3 className="font-serif text-base font-semibold text-[#F4F4F0] truncate">
              {film.title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-11 h-11 rounded-full bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 flex items-center justify-center text-zinc-300 shrink-0"
            aria-label="Close breakdown"
          >
            <Icons.X size={16} />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto custom-scroll p-4 space-y-5">
          {/* Header Hero Card */}
          <div className="flex gap-3.5 items-start">
            <div className="w-24 aspect-[2/3] rounded-xl overflow-hidden bg-zinc-900 border border-white/10 shrink-0 shadow-lg">
              {film.poster ? (
                <img
                  src={film.poster}
                  alt={film.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center text-zinc-600 p-2 text-center bg-gradient-to-b from-zinc-900 to-black">
                  <Film size={22} />
                  <span className="text-[9px] font-mono uppercase mt-1 text-zinc-500">Poster</span>
                </div>
              )}
            </div>

            <div className="flex-1 min-w-0 space-y-2">
              <div>
                <p className="text-[10px] font-mono uppercase tracking-wider text-[#D4A853]">
                  {film.phase}
                  {film.screenFormat === 'imax_dolby_4dx' ? ' · IMAX / Dolby' : ''}
                </p>
                <h2 className="font-serif text-xl font-semibold text-white leading-tight mt-0.5">
                  {film.title}
                </h2>
                <p className="text-xs text-zinc-400 truncate mt-0.5">
                  {film.tourName} · {film.runtimeMinutes}m
                </p>
                <p className="text-[11px] text-zinc-500 truncate">
                  Directed by {film.directorCredit || 'Tour Broadcast Unit'} · Opened{' '}
                  {formatFilmDate(film.releaseDate)}
                </p>
              </div>

              {/* Critics & CinemaScore */}
              {film.reviewsRevealed && film.rtCriticScore != null ? (
                <div className="flex flex-wrap items-center gap-x-2.5 pt-1 border-t border-white/[0.06] text-[11px] font-mono tabular-nums">
                  <span className="text-rose-400 font-bold">RT {film.rtCriticScore}%</span>
                  <span className="text-zinc-600">·</span>
                  <span className="text-emerald-400 font-bold">Audience {film.rtAudienceScore}%</span>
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
                <p className="text-[11px] text-zinc-500 pt-1 border-t border-white/[0.06]">
                  CinemaScore &amp; RT scores drop after Day 1.
                </p>
              )}
            </div>
          </div>

          {/* Box Office Milestones & Badges */}
          {(film.boxOfficeBadges?.length || 0) > 0 && (
            <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-amber-200 pb-1">
              {film.boxOfficeBadges!.map(b => (
                <span key={b} className="inline-flex items-center gap-1.5">
                  <Star size={11} className="text-[#D4A853]" />
                  <span>{b}</span>
                </span>
              ))}
            </div>
          )}

          {/* Net Profit Headline Banner */}
          <div className="rounded-xl bg-[#0c0d14] border border-white/[0.08] p-4 space-y-3">
            <div className="flex items-baseline justify-between gap-2">
              <div>
                <p className="text-[10px] font-mono uppercase tracking-wider text-zinc-400">
                  Final Artist Net Profit
                </p>
                <p
                  className={`text-2xl font-black tabular-nums tracking-tight ${
                    netProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {netProfit >= 0 ? '+' : ''}
                  {formatFilmMoney(netProfit)}
                </p>
              </div>
              <div className="text-right">
                <p className="text-[10px] font-mono uppercase tracking-wider text-zinc-400">ROI</p>
                <p
                  className={`text-base font-bold tabular-nums ${
                    roiPct >= 0 ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {roiPct >= 0 ? '+' : ''}
                  {roiPct}%
                </p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 pt-2.5 border-t border-white/[0.08] text-xs tabular-nums">
              <div>
                <p className="text-[9px] text-zinc-500 uppercase font-mono">Box Office</p>
                <p className="font-bold text-white">
                  {film.worldwideBoxOffice > 0 ? formatFilmMoney(film.worldwideBoxOffice) : '—'}
                </p>
              </div>
              <div>
                <p className="text-[9px] text-zinc-500 uppercase font-mono">PVOD + SVOD</p>
                <p className="font-bold text-sky-400">
                  {streamingTotal + pvodNet > 0
                    ? formatFilmMoney(streamingTotal + pvodNet)
                    : 'Pending'}
                </p>
              </div>
              <div>
                <p className="text-[9px] text-zinc-500 uppercase font-mono">Budgets Paid</p>
                <p className="font-bold text-zinc-300">-{formatFilmMoney(totalBudgetsPaid)}</p>
              </div>
            </div>
          </div>

          {/* World Premiere Photo & @chartdata Post */}
          {onUploadPremierePhoto && (
            <div className="rounded-xl bg-[#0c0d14] border border-white/[0.08] p-3.5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-[10px] font-mono uppercase tracking-wider text-[#D4A853]">
                    World Premiere Carpet
                  </p>
                  <p className="text-xs text-zinc-300">
                    Upload your photo from the movie premiere for @chartdata to post.
                  </p>
                </div>
                <select
                  value={premiereCity}
                  onChange={e => setPremiereCity(e.target.value as any)}
                  className="bg-black border border-white/10 rounded-lg px-2 py-1.5 text-[11px] text-zinc-200 focus:outline-none"
                >
                  {PREMIERE_CITIES.map(c => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-3">
                <div className="w-16 h-20 rounded-lg overflow-hidden bg-zinc-950 border border-white/10 shrink-0 flex items-center justify-center">
                  {film.premierePhoto ? (
                    <img
                      src={film.premierePhoto}
                      alt="World Premiere"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Camera size={18} className="text-zinc-600" />
                  )}
                </div>

                <div className="flex-1 space-y-2">
                  <input
                    ref={premiereInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handlePremiereFileChange}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => premiereInputRef.current?.click()}
                    className="w-full min-h-[40px] px-3 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] border border-white/15 text-xs font-semibold text-white"
                  >
                    {film.premierePhoto ? 'Change Premiere Photo' : 'Upload Premiere Photo'}
                  </button>
                  {film.premierePhoto && onPostPremiereTweet && (
                    <button
                      type="button"
                      disabled={film.premiereTweetPosted}
                      onClick={() => onPostPremiereTweet(film)}
                      className={`w-full min-h-[40px] px-3 rounded-lg text-xs font-bold transition-colors ${
                        film.premiereTweetPosted
                          ? 'bg-zinc-900 text-zinc-500 border border-white/5 cursor-default'
                          : 'bg-[#D4A853] hover:bg-[#e1b866] text-black'
                      }`}
                    >
                      {film.premiereTweetPosted
                        ? 'Posted by @chartdata'
                        : 'Post Event Photo via @chartdata'}
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Window Actions: PVOD / Streaming Pitch / Encore Weekend / Optional Live Album & Cinema Merch */}
          {(canSignPostTheatrical ||
            canStartPvod ||
            canBookEncore ||
            (!film.liveAlbumReleased && onReleaseLiveAlbum) ||
            (!film.cinemaMerchLaunched && film.releaseRoute === 'Theatrical' && onLaunchCinemaMerch)) && (
            <div className="rounded-xl bg-[#0c0d14] border border-white/[0.08] p-3.5 space-y-2.5">
              <p className="text-[10px] font-mono uppercase tracking-wider text-zinc-400">
                Distribution &amp; Campaign Moves
              </p>

              {canStartPvod && onLaunchPvod && (
                <button
                  type="button"
                  onClick={() => onLaunchPvod(film)}
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/35 text-xs font-bold text-sky-200 flex items-center justify-between gap-2"
                >
                  <span className="flex items-center gap-2">
                    <Tv size={14} />
                    <span>Open 30-Day PVOD Rental Window ($19.99 / $5.99)</span>
                  </span>
                </button>
              )}

              {canSignPostTheatrical && onOpenStreamingPitch && (
                <button
                  type="button"
                  onClick={() => onOpenStreamingPitch(film)}
                  className="w-full min-h-[46px] px-3.5 rounded-xl bg-[#D4A853] hover:bg-[#e1b866] text-black text-xs font-bold"
                >
                  Pitch Streaming SVOD Deal (Netflix / Disney+)
                </button>
              )}

              {canBookEncore && onBookEncoreWeekend && (
                <button
                  type="button"
                  disabled={artistCash < encoreCost}
                  onClick={() => onBookEncoreWeekend(film)}
                  className={`w-full min-h-[44px] px-3.5 rounded-xl border text-xs font-semibold transition-colors ${
                    artistCash >= encoreCost
                      ? 'bg-emerald-500/15 hover:bg-emerald-500/25 border-emerald-500/35 text-emerald-200'
                      : 'bg-zinc-900 border-white/5 text-zinc-500 cursor-not-allowed'
                  }`}
                >
                  Book Encore Sing-Along Weekend ({formatFilmMoney(encoreCost)})
                </button>
              )}

              <div className="grid grid-cols-2 gap-2">
                {!film.liveAlbumReleased && onReleaseLiveAlbum && (
                  <button
                    type="button"
                    onClick={() => onReleaseLiveAlbum(film)}
                    className="min-h-[44px] px-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-[11px] font-semibold text-zinc-200 flex items-center justify-center gap-1.5"
                  >
                    <Disc size={13} />
                    <span>Drop Live Album</span>
                  </button>
                )}

                {!film.cinemaMerchLaunched &&
                  film.releaseRoute === 'Theatrical' &&
                  onLaunchCinemaMerch && (
                    <button
                      type="button"
                      onClick={() => onLaunchCinemaMerch(film)}
                      className="min-h-[44px] px-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-[11px] font-semibold text-zinc-200 flex items-center justify-center gap-1.5"
                    >
                      <ShoppingBag size={13} />
                      <span>Cinema Merch Drop</span>
                    </button>
                  )}
              </div>
            </div>
          )}

          {/* Sub-Ledger Tabs */}
          <div className="flex bg-black p-1 rounded-xl border border-white/10 gap-1">
            <button
              type="button"
              onClick={() => setLedgerTab('waterfall')}
              className={`flex-1 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                ledgerTab === 'waterfall' ? 'bg-white/15 text-white' : 'text-zinc-400 hover:text-white'
              }`}
            >
              Earnings
            </button>
            <button
              type="button"
              onClick={() => setLedgerTab('daily')}
              className={`flex-1 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                ledgerTab === 'daily' ? 'bg-white/15 text-white' : 'text-zinc-400 hover:text-white'
              }`}
            >
              Daily ({film.dailyBoxOfficeHistory.length}d)
            </button>
            <button
              type="button"
              onClick={() => setLedgerTab('streaming')}
              className={`flex-1 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                ledgerTab === 'streaming' ? 'bg-white/15 text-white' : 'text-zinc-400 hover:text-white'
              }`}
            >
              Top 10
            </button>
          </div>

          {ledgerTab === 'waterfall' && (
            <div className="space-y-4">
              {/* Theatrical Waterfall */}
              {film.releaseRoute === 'Theatrical' && (
                <div className="rounded-xl bg-[#0c0d14] border border-white/[0.08] p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h4 className="text-[10px] font-mono uppercase tracking-wider text-zinc-400">
                      Theatrical Box Office Waterfall
                    </h4>
                    <span className="text-[11px] text-zinc-400 tabular-nums">
                      Day {film.daysInTheatersElapsed}/{film.theatricalRunDays}
                    </span>
                  </div>

                  {film.worldwideBoxOffice > 0 && (
                    <div className="space-y-1">
                      <div className="h-2 w-full rounded-full overflow-hidden bg-zinc-900 flex">
                        <div className="bg-emerald-500 h-full" style={{ width: `${domSharePct}%` }} />
                        <div className="bg-sky-500 h-full" style={{ width: `${intlSharePct}%` }} />
                      </div>
                      <div className="flex justify-between text-[10px] font-mono text-zinc-400 tabular-nums">
                        <span>Domestic {domSharePct}%</span>
                        <span>International {intlSharePct}%</span>
                      </div>
                    </div>
                  )}

                  <div className="space-y-1.5 text-xs pt-1 tabular-nums">
                    <div className="flex justify-between">
                      <span className="text-zinc-400">Domestic Gross</span>
                      <span className="font-semibold text-white">
                        {formatFilmMoney(film.domesticBoxOffice)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-zinc-400">International Gross</span>
                      <span className="font-semibold text-white">
                        {formatFilmMoney(film.internationalBoxOffice)}
                      </span>
                    </div>
                    <div className="flex justify-between pt-1 border-t border-white/5">
                      <span className="text-zinc-200 font-semibold">Total Worldwide Box Office</span>
                      <span className="font-bold text-white">
                        {formatFilmMoney(film.worldwideBoxOffice)}
                      </span>
                    </div>
                    <div className="flex justify-between text-zinc-400">
                      <span>Opening Weekend (3-Day)</span>
                      <span>{formatFilmMoney(film.openingWeekendWorldwide)}</span>
                    </div>
                    <div className="flex justify-between text-zinc-400">
                      <span>Active / Peak Screens</span>
                      <span>
                        {(film.currentScreens || film.peakScreens).toLocaleString()} /{' '}
                        {film.peakScreens.toLocaleString()}
                      </span>
                    </div>
                    <div className="flex justify-between text-zinc-400">
                      <span>Est. Tickets Sold ({film.avgTicketPrice ? `$${film.avgTicketPrice.toFixed(2)}` : '$16.50'})</span>
                      <span>{film.estimatedTicketsSold.toLocaleString()}</span>
                    </div>

                    <div className="border-t border-white/10 my-1.5" />

                    <div className="flex justify-between">
                      <span className="text-zinc-400">
                        Theater Exhibitor Cut ({Math.round(film.exhibitorCutPct * 100)}%)
                      </span>
                      <span className="text-rose-400">
                        -{formatFilmMoney(film.exhibitorCutTotal)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-zinc-400">
                        {film.distributorName} Fee ({Math.round(film.distributorFeePct * 100)}%)
                      </span>
                      <span className="text-rose-400">
                        -{formatFilmMoney(film.distributorFeeTotal)}
                      </span>
                    </div>
                    <div className="flex justify-between pt-1 border-t border-white/10">
                      <span className="font-bold text-emerald-400">Artist Theatrical Net</span>
                      <span className="font-bold text-emerald-400">
                        +{formatFilmMoney(film.artistTheatricalNet)}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* PVOD Digital Window */}
              {film.pvodWindow && (
                <div className="rounded-xl bg-[#0c0d14] border border-white/[0.08] p-3.5 space-y-2 text-xs tabular-nums">
                  <div className="flex justify-between items-center">
                    <h4 className="text-[10px] font-mono uppercase tracking-wider text-zinc-400">
                      PVOD Digital Rental &amp; Purchase Window
                    </h4>
                    <span className="text-[10px] font-mono text-sky-400">
                      Day {film.pvodWindow.daysElapsed}/{film.pvodWindow.daysTotal}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-zinc-400">Digital Purchases ($19.99)</span>
                    <span className="text-zinc-200">{film.pvodWindow.purchases.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-zinc-400">Digital Rentals ($5.99)</span>
                    <span className="text-zinc-200">{film.pvodWindow.rentals.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between pt-1 border-t border-white/10">
                    <span className="font-bold text-sky-400">Artist PVOD Net (72%)</span>
                    <span className="font-bold text-sky-400">
                      +{formatFilmMoney(film.pvodWindow.artistNet)}
                    </span>
                  </div>
                </div>
              )}

              {/* Streaming Deal */}
              <div className="rounded-xl bg-[#0c0d14] border border-white/[0.08] p-3.5 space-y-2 text-xs tabular-nums">
                <h4 className="text-[10px] font-mono uppercase tracking-wider text-zinc-400">
                  Streaming License Agreement
                </h4>
                {film.streamingDeal ? (
                  <div className="space-y-1.5">
                    <div className="flex justify-between">
                      <span className="text-zinc-400">Platform</span>
                      <span className="font-bold text-white">{film.streamingDeal.platform}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-zinc-400">Contract Structure</span>
                      <span className="text-zinc-200">
                        {film.streamingDeal.dealStructure === 'mg_plus_bonus'
                          ? 'Min. Guarantee + Top 10 Bonus'
                          : 'Flat Upfront License'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-zinc-400">License Fee</span>
                      <span className="text-sky-400">
                        +{formatFilmMoney(film.streamingDeal.upfrontLicenseFee)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-zinc-400">Performance Escalators Earned</span>
                      <span className="text-sky-400">
                        +{formatFilmMoney(film.streamingDeal.performanceBonusEarned)}
                      </span>
                    </div>
                    <div className="flex justify-between pt-1 border-t border-white/10">
                      <span className="font-bold text-sky-400">Total Streaming Payout</span>
                      <span className="font-bold text-sky-400">
                        +{formatFilmMoney(film.streamingDeal.totalPayout)}
                      </span>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-zinc-400">
                    {film.phase === 'In Theaters'
                      ? 'Streaming offers unlock once theatrical screenings conclude.'
                      : 'No SVOD license signed yet.'}
                  </p>
                )}
              </div>

              {/* Costs Paid */}
              <div className="rounded-xl bg-[#0c0d14] border border-white/[0.08] p-3.5 space-y-2 text-xs tabular-nums">
                <h4 className="text-[10px] font-mono uppercase tracking-wider text-zinc-400">
                  Production &amp; Release Costs Paid
                </h4>
                <div className="flex justify-between">
                  <span className="text-zinc-400">Camera Package, Director &amp; Edit</span>
                  <span className="text-zinc-200">-{formatFilmMoney(film.productionBudget)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-400">Mastering &amp; DCP Remastering</span>
                  <span className="text-zinc-200">-{formatFilmMoney(film.masteringBudget)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-400">P&amp;A, Premiere &amp; Trailer Spend</span>
                  <span className="text-zinc-200">-{formatFilmMoney(film.marketingBudget)}</span>
                </div>
                <div className="flex justify-between pt-1 border-t border-white/10">
                  <span className="font-bold text-white">Total Budgets Invested</span>
                  <span className="font-bold text-rose-400">-{formatFilmMoney(totalBudgetsPaid)}</span>
                </div>
              </div>

              {/* Catalog & Cinema Merch */}
              <div className="rounded-xl bg-[#0c0d14] border border-white/[0.08] p-3.5 space-y-2.5 text-xs tabular-nums">
                <h4 className="text-[10px] font-mono uppercase tracking-wider text-zinc-400">
                  Back-Catalog, Live Album &amp; Cinema Merch
                </h4>
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="bg-black/40 border border-white/5 rounded-lg p-2.5">
                    <p className="text-[9px] font-mono uppercase text-zinc-500">Catalog Albums Sold</p>
                    <p className="text-base font-black text-emerald-400">
                      +{(film.catalogAlbumSalesBoosted || 0).toLocaleString()}
                    </p>
                  </div>
                  <div className="bg-black/40 border border-white/5 rounded-lg p-2.5">
                    <p className="text-[9px] font-mono uppercase text-zinc-500">Catalog Streams</p>
                    <p className="text-base font-black text-sky-400">
                      +{(film.catalogStreamsBoosted || 0).toLocaleString()}
                    </p>
                  </div>
                </div>
                {film.cinemaMerchLaunched && (
                  <div className="flex justify-between text-zinc-300 pt-1">
                    <span>Cinema Concession Merch ({(film.cinemaMerchUnitsSold || 0).toLocaleString()} sold)</span>
                    <span className="text-emerald-400 font-semibold">
                      +{formatFilmMoney(film.cinemaMerchRevenue || 0)}
                    </span>
                  </div>
                )}
                {film.liveAlbumReleased && (
                  <p className="text-[11px] text-zinc-400">
                    Live Album Released: <span className="text-zinc-200">{film.liveAlbumTitle}</span>
                  </p>
                )}
                {film.linkedAlbumTitles.length > 0 && (
                  <p className="text-[11px] text-zinc-400">
                    Boosted albums: <span className="text-zinc-200">{film.linkedAlbumTitles.join(', ')}</span>
                  </p>
                )}
              </div>
            </div>
          )}

          {ledgerTab === 'daily' && (
            <div className="rounded-xl bg-[#0c0d14] border border-white/[0.08] overflow-hidden">
              {film.dailyBoxOfficeHistory.length === 0 ? (
                <p className="p-4 text-xs text-zinc-400 text-center">
                  Advance a day to begin logging daily box office and catalog activity.
                </p>
              ) : (
                <div className="divide-y divide-white/5 max-h-[340px] overflow-y-auto custom-scroll">
                  <div className="grid grid-cols-4 px-3 py-2 text-[10px] font-mono uppercase text-zinc-500 bg-black/50">
                    <span>Day</span>
                    <span className="text-right">Box Office</span>
                    <span className="text-right">Artist Net</span>
                    <span className="text-right">Screens</span>
                  </div>
                  {[...film.dailyBoxOfficeHistory].reverse().map(entry => (
                    <div
                      key={entry.dayNumber}
                      className="grid grid-cols-4 px-3 py-2 text-[11px] items-center tabular-nums"
                    >
                      <div className="min-w-0">
                        <span className="font-semibold text-white">D{entry.dayNumber}</span>
                        <p className="text-[9px] text-zinc-500 truncate">{entry.dateStr}</p>
                      </div>
                      <span className="text-right text-zinc-200">
                        {entry.total > 0 ? formatFilmMoney(entry.total) : '—'}
                      </span>
                      <span className="text-right text-emerald-400 font-semibold">
                        {entry.artistNet > 0 ? `+${formatFilmMoney(entry.artistNet)}` : '—'}
                      </span>
                      <span className="text-right text-zinc-400">
                        {entry.screensActive ? entry.screensActive.toLocaleString() : '—'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {ledgerTab === 'streaming' && (
            <div className="rounded-xl bg-[#0c0d14] border border-white/[0.08] p-3.5 space-y-3">
              {!film.streamingDeal ? (
                <p className="text-xs text-zinc-400 text-center py-4">
                  Sign a Netflix, Disney+, Apple TV+, or Prime Video deal to track weekly Global Top 10 rankings and hours watched.
                </p>
              ) : (
                <>
                  <div className="flex items-baseline justify-between">
                    <div>
                      <p className="text-[10px] font-mono uppercase text-zinc-400">
                        {film.streamingDeal.platform} Global Performance
                      </p>
                      <p className="text-base font-bold text-white tabular-nums">
                        {film.streamingDeal.peakGlobalRank
                          ? `#${film.streamingDeal.peakGlobalRank} Peak Global`
                          : 'Tracking Week 1'}
                      </p>
                    </div>
                    <div className="text-right tabular-nums">
                      <p className="text-[10px] font-mono uppercase text-zinc-500">Hours Watched</p>
                      <p className="text-sm font-bold text-sky-400">
                        {(film.streamingDeal.totalHoursWatched || 0).toLocaleString()}h
                      </p>
                    </div>
                  </div>

                  {(film.streamingDeal.weeklyRankings?.length || 0) === 0 ? (
                    <p className="text-xs text-zinc-500">
                      First weekly chart publishes 7 days after streaming premiere.
                    </p>
                  ) : (
                    <div className="divide-y divide-white/5 border-t border-white/10 pt-2">
                      {film.streamingDeal.weeklyRankings!.map(wk => (
                        <div
                          key={wk.week}
                          className="py-2 flex items-center justify-between text-xs tabular-nums"
                        >
                          <div>
                            <p className="font-semibold text-white">
                              Week {wk.week} · #{wk.globalRank} Global / #{wk.usRank} US
                            </p>
                            <p className="text-[11px] text-zinc-400">
                              +{wk.newSubscribersEst.toLocaleString()} est. subscriber sign-ups
                            </p>
                          </div>
                          <span className="font-mono text-sky-400 font-semibold">
                            {(wk.hoursWatched / 1_000_000).toFixed(1)}M hrs
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ConcertFilmBreakdownModal;
