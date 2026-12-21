import React, { useState } from 'react';
import { Film } from 'lucide-react';
import {
  ConcertFilmCinemaScore,
  ConcertFilmDealStructure,
  ConcertFilmStreamer,
  ConcertFilmStreamingOffer
} from '../../types';
import { Icons } from '../../constants';
import { formatFilmMoney } from './concertFilmUtils';

interface ConcertFilmPitchModalProps {
  filmTitle: string;
  tourName: string;
  poster: string | null;
  isPostTheatrical: boolean;
  worldwideBoxOffice?: number;
  cinemaScore?: ConcertFilmCinemaScore;
  rtCriticScore?: number;
  initialOffers: ConcertFilmStreamingOffer[];
  onSignDeal: (offer: ConcertFilmStreamingOffer) => void;
  onClose: () => void;
}

const PLATFORM_ACCENTS: Record<ConcertFilmStreamer, { color: string; subtitle: string }> = {
  Netflix: { color: 'text-red-400', subtitle: 'SVOD Worldwide · Global Top 10' },
  'Disney+': { color: 'text-sky-400', subtitle: 'Event Specials · Homepage Spotlight' },
  'Apple TV+': { color: 'text-zinc-100', subtitle: 'Atmos Cinema · Apple Music Tie-In' },
  'Prime Video': { color: 'text-cyan-400', subtitle: 'Global Store · Vinyl Merch Integration' }
};

const ConcertFilmPitchModal: React.FC<ConcertFilmPitchModalProps> = ({
  filmTitle,
  tourName,
  poster,
  isPostTheatrical,
  worldwideBoxOffice = 0,
  cinemaScore,
  rtCriticScore,
  initialOffers,
  onSignDeal,
  onClose
}) => {
  const [offers, setOffers] = useState<ConcertFilmStreamingOffer[]>(initialOffers);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [selectedStructureByPlatform, setSelectedStructureByPlatform] = useState<
    Record<ConcertFilmStreamer, ConcertFilmDealStructure>
  >(() => {
    const map: Record<ConcertFilmStreamer, ConcertFilmDealStructure> = {
      Netflix: 'mg_plus_bonus',
      'Disney+': 'flat_upfront',
      'Apple TV+': 'flat_upfront',
      'Prime Video': 'mg_plus_bonus'
    };
    initialOffers.forEach(o => {
      if (o.dealStructure) map[o.platform] = o.dealStructure;
    });
    return map;
  });

  const getAdjustedOffer = (offer: ConcertFilmStreamingOffer): ConcertFilmStreamingOffer => {
    const chosen = selectedStructureByPlatform[offer.platform] || offer.dealStructure || 'flat_upfront';
    const baseStruct = offer.dealStructure || 'flat_upfront';
    if (chosen === baseStruct) return offer;
    if (chosen === 'flat_upfront') {
      // Trade bonus upside for guaranteed higher upfront fee
      return {
        ...offer,
        dealStructure: 'flat_upfront',
        upfrontLicenseFee: Math.round(offer.upfrontLicenseFee + offer.performanceBonusCap * 0.62),
        performanceBonusCap: 0
      };
    }
    // Min Guarantee + Top 10 Global Escalators
    const mgFee = Math.round(offer.upfrontLicenseFee * 0.84);
    const bonusCap = Math.round(offer.upfrontLicenseFee * 0.44);
    return {
      ...offer,
      dealStructure: 'mg_plus_bonus',
      upfrontLicenseFee: mgFee,
      performanceBonusCap: bonusCap
    };
  };

  const handleCounterOffer = (platform: ConcertFilmStreamer, rival?: ConcertFilmStreamingOffer) => {
    setOffers(prev =>
      prev.map(o => {
        if (o.platform !== platform || o.negotiated || o.walkedAway) return o;

        const riskThreshold = rival ? 0.24 : 0.12;
        if (Math.random() < riskThreshold) {
          setStatusMessage(
            rival
              ? `${platform} balked at matching ${rival.platform} and pulled their bid off the table.`
              : `${platform} declined your counter-offer and walked away.`
          );
          return { ...o, negotiated: true, walkedAway: true };
        }

        const baseTarget = rival
          ? Math.max(o.upfrontLicenseFee, rival.upfrontLicenseFee)
          : o.upfrontLicenseFee;
        const bump = rival ? 1.14 + Math.random() * 0.14 : 1.09 + Math.random() * 0.11;
        const nextFee = Math.round(baseTarget * bump);

        setStatusMessage(
          rival
            ? `${platform} countered ${rival.platform}'s bid — raised upfront fee to ${formatFilmMoney(nextFee)}.`
            : `${platform} raised their license offer to ${formatFilmMoney(nextFee)}.`
        );
        return {
          ...o,
          upfrontLicenseFee: nextFee,
          negotiated: true,
          biddingWarUsed: Boolean(rival)
        };
      })
    );
  };

  const activeRivals = offers.filter(o => !o.walkedAway);

  return (
    <div className="fixed inset-0 z-[170] bg-black/92 backdrop-blur-md flex items-center justify-center p-3">
      <div className="w-full max-w-[420px] max-h-[90vh] bg-[#08090d] border border-white/10 rounded-2xl overflow-hidden flex flex-col shadow-2xl">
        {/* Header */}
        <div className="px-4 py-3.5 border-b border-white/[0.08] bg-[#0c0d14] flex items-center justify-between gap-2 shrink-0">
          <div className="min-w-0">
            <p className="text-[10px] font-mono uppercase tracking-[0.18em] text-[#D4A853]">
              {isPostTheatrical ? 'Window 2 · Post-Theatrical SVOD' : 'Direct Streaming Acquisition'}
            </p>
            <h3 className="font-serif text-lg font-semibold text-[#F4F4F0] truncate leading-tight">
              Licensing &amp; Bidding Room
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-11 h-11 rounded-full bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 flex items-center justify-center text-zinc-300 shrink-0"
            aria-label="Close pitch room"
          >
            <Icons.X size={16} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto custom-scroll p-4 space-y-4">
          {/* Brief Strip */}
          <div className="flex items-center gap-3.5 pb-4 border-b border-white/[0.08]">
            <div className="w-14 aspect-[2/3] rounded-lg overflow-hidden bg-zinc-900 border border-white/10 shrink-0">
              {poster ? (
                <img
                  src={poster}
                  alt={filmTitle}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-zinc-600">
                  <Film size={18} />
                </div>
              )}
            </div>
            <div className="min-w-0 flex-1 space-y-1">
              <h4 className="font-serif text-base font-semibold text-white truncate">{filmTitle}</h4>
              <p className="text-[11px] text-zinc-400 truncate">{tourName}</p>
              <div className="flex flex-wrap items-center gap-x-2 text-[11px] font-mono text-zinc-300 tabular-nums">
                {isPostTheatrical && worldwideBoxOffice > 0 && (
                  <span className="text-emerald-400 font-semibold">
                    {formatFilmMoney(worldwideBoxOffice)} WW Box Office
                  </span>
                )}
                {cinemaScore && (
                  <>
                    <span className="text-zinc-600">·</span>
                    <span className="text-[#D4A853]">CinemaScore {cinemaScore}</span>
                  </>
                )}
                {rtCriticScore != null && (
                  <>
                    <span className="text-zinc-600">·</span>
                    <span>{rtCriticScore}% RT</span>
                  </>
                )}
              </div>
            </div>
          </div>

          {statusMessage && (
            <div className="px-3.5 py-2.5 rounded-xl bg-[#D4A853]/10 border border-[#D4A853]/30 text-xs text-amber-100 leading-relaxed">
              {statusMessage}
            </div>
          )}

          {/* Buyer Offers */}
          <div className="space-y-3.5">
            {offers.map(rawOffer => {
              const adjusted = getAdjustedOffer(rawOffer);
              const accent = PLATFORM_ACCENTS[rawOffer.platform];
              const chosenStruct = selectedStructureByPlatform[rawOffer.platform] || 'flat_upfront';
              const bestRival = activeRivals
                .filter(r => r.platform !== rawOffer.platform)
                .sort((a, b) => b.upfrontLicenseFee - a.upfrontLicenseFee)[0];

              return (
                <div
                  key={rawOffer.platform}
                  className={`rounded-xl border p-3.5 space-y-3 transition-opacity ${
                    rawOffer.walkedAway
                      ? 'bg-black/50 border-white/5 opacity-50'
                      : 'bg-[#0c0d14] border-white/[0.08]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className={`text-base font-black tracking-tight ${accent.color}`}>
                        {rawOffer.platform}
                      </p>
                      <p className="text-[11px] text-zinc-400">
                        {accent.subtitle} · {rawOffer.territoryScope}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-[10px] font-mono uppercase text-zinc-500">
                        {chosenStruct === 'mg_plus_bonus' ? 'Min. Guarantee' : 'Flat License'}
                      </p>
                      <p className="text-lg font-black text-emerald-400 tabular-nums">
                        {formatFilmMoney(adjusted.upfrontLicenseFee)}
                      </p>
                    </div>
                  </div>

                  {/* Deal Structure Switch */}
                  {!rawOffer.walkedAway && (
                    <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-black/50 border border-white/[0.06]">
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedStructureByPlatform(prev => ({
                            ...prev,
                            [rawOffer.platform]: 'flat_upfront'
                          }))
                        }
                        className={`py-2 px-2 rounded-md text-[10px] font-semibold transition-colors whitespace-nowrap ${
                          chosenStruct === 'flat_upfront'
                            ? 'bg-white/15 text-white'
                            : 'text-zinc-400 hover:text-zinc-200'
                        }`}
                      >
                        Flat Upfront
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedStructureByPlatform(prev => ({
                            ...prev,
                            [rawOffer.platform]: 'mg_plus_bonus'
                          }))
                        }
                        className={`py-2 px-2 rounded-md text-[10px] font-semibold transition-colors whitespace-nowrap ${
                          chosenStruct === 'mg_plus_bonus'
                            ? 'bg-white/15 text-white'
                            : 'text-zinc-400 hover:text-zinc-200'
                        }`}
                      >
                        MG + Top 10 Bonus
                      </button>
                    </div>
                  )}

                  <p className="text-xs text-zinc-300 leading-relaxed">{rawOffer.dealNote}</p>

                  <div className="grid grid-cols-3 gap-2 pt-2 border-t border-white/[0.06] text-[11px] tabular-nums">
                    <div>
                      <p className="text-[9px] font-mono uppercase text-zinc-500">Top 10 Bonus</p>
                      <p className="font-semibold text-white">
                        {adjusted.performanceBonusCap > 0
                          ? `+${formatFilmMoney(adjusted.performanceBonusCap)}`
                          : 'Included'}
                      </p>
                    </div>
                    <div>
                      <p className="text-[9px] font-mono uppercase text-zinc-500">Catalog Boost</p>
                      <p className="font-semibold text-sky-400">
                        {rawOffer.catalogBoostMultiplier.toFixed(2)}x
                      </p>
                    </div>
                    <div>
                      <p className="text-[9px] font-mono uppercase text-zinc-500">License Term</p>
                      <p className="font-semibold text-zinc-200">{rawOffer.contractMonths} mo</p>
                    </div>
                  </div>

                  {rawOffer.walkedAway ? (
                    <div className="text-center py-2.5 text-xs font-semibold text-rose-400 border-t border-white/5">
                      Offer Withdrawn
                    </div>
                  ) : (
                    <div className="space-y-2 pt-1">
                      <div className="flex gap-2">
                        <button
                          type="button"
                          disabled={rawOffer.negotiated}
                          onClick={() => handleCounterOffer(rawOffer.platform)}
                          className={`flex-1 min-h-[44px] px-3 rounded-xl text-xs font-semibold border whitespace-nowrap transition-colors ${
                            rawOffer.negotiated
                              ? 'bg-zinc-900/60 border-white/5 text-zinc-500 cursor-not-allowed'
                              : 'bg-white/[0.04] hover:bg-white/[0.08] border-white/15 text-zinc-200'
                          }`}
                        >
                          {rawOffer.negotiated ? 'Final Offer' : 'Counter-Offer'}
                        </button>
                        <button
                          type="button"
                          onClick={() => onSignDeal(adjusted)}
                          className="flex-1 min-h-[44px] px-3 rounded-xl text-xs font-bold bg-[#D4A853] hover:bg-[#e1b866] text-black whitespace-nowrap transition-colors"
                        >
                          Sign Deal
                        </button>
                      </div>

                      {!rawOffer.negotiated && bestRival && (
                        <button
                          type="button"
                          onClick={() => handleCounterOffer(rawOffer.platform, bestRival)}
                          className="w-full min-h-[40px] px-3 rounded-lg bg-black/50 hover:bg-white/[0.05] border border-[#D4A853]/30 text-[11px] font-medium text-[#D4A853] transition-colors"
                        >
                          Leverage {bestRival.platform}&apos;s {formatFilmMoney(bestRival.upfrontLicenseFee)} Bid (Higher Risk)
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ConcertFilmPitchModal;
