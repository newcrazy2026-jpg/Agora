import React, { useMemo, useState } from 'react';
import { ArtistProfile, BookedFestival, FestivalBillingTier, FestivalPerformance } from '../types';
import { Icons, MONTHS } from '../constants';
import {
  buildFestivalPosterData,
  evaluateArtistForFestival,
  REAL_FESTIVALS,
  RealFestivalDefinition,
} from '../src/utils/festivalData';
import { FestivalPoster } from './FestivalPoster';
import { ArrowLeft, Calendar, Check, Lock, MapPin, Mic2, Music, Sparkles, Star, Trophy, Users } from 'lucide-react';

interface FestivalsAppProps {
  artist: ArtistProfile;
  onUpdateArtist?: (updated: ArtistProfile) => void;
  onBack: () => void;
}

const BILLING_LADDER: FestivalBillingTier[] = [
  'Tent Opener',
  'Mid-Card',
  'Sub-Headliner',
  'Headliner',
  'Festival Closer',
];

const TIER_ORDER: Record<FestivalBillingTier, number> = {
  'Tent Opener': 1,
  'Mid-Card': 2,
  'Sub-Headliner': 3,
  'Headliner': 4,
  'Festival Closer': 5,
};

const formatCompact = (num: number) => {
  if (!num) return '0';
  if (num >= 1000000) return `${(num / 1000000).toFixed(1).replace(/\.0$/, '')}M`;
  if (num >= 1000) return `${(num / 1000).toFixed(1).replace(/\.0$/, '')}K`;
  return num.toLocaleString();
};

const daysUntilDate = (
  fromDay: number,
  fromMonth: number,
  fromYear: number,
  toDay: number,
  toMonth: number,
  toYear: number
) => {
  const fromTotal = fromYear * 365 + fromMonth * 30 + fromDay;
  const toTotal = toYear * 365 + toMonth * 30 + toDay;
  return toTotal - fromTotal;
};

export const FestivalsApp: React.FC<FestivalsAppProps> = ({ artist, onBack }) => {
  const [subView, setSubView] = useState<'overview' | 'directory' | 'booked' | 'archive'>('overview');
  const [tierFilter, setTierFilter] = useState<'All' | 'Indie' | 'Mid-Tier' | 'Major' | 'Legendary'>('All');
  const [regionFilter, setRegionFilter] = useState<'All' | 'US' | 'UK' | 'Global'>('All');
  const [inspectedFestival, setInspectedFestival] = useState<RealFestivalDefinition | null>(null);

  const bookedUpcoming = useMemo(() => {
    return (artist.bookedFestivals || [])
      .filter((b) => b.status === 'Booked')
      .map((b) => ({
        ...b,
        daysLeft: daysUntilDate(artist.currentDay, artist.currentMonth, artist.currentYear, b.day, b.month, b.year),
      }))
      .sort((a, b) => a.daysLeft - b.daysLeft);
  }, [artist.bookedFestivals, artist.currentDay, artist.currentMonth, artist.currentYear]);

  const festivalArchive = useMemo(() => {
    return [...(artist.festivalHistory || [])].sort((a, b) => {
      const aScore = a.year * 1000 + a.month * 40 + (a.day || 1);
      const bScore = b.year * 1000 + b.month * 40 + (b.day || 1);
      return bScore - aScore;
    });
  }, [artist.festivalHistory]);

  const pendingEmailCount = useMemo(() => {
    return (artist.emails || []).filter((e) => e.type === 'festival_offer' && e.festivalOffer?.status === 'pending').length;
  }, [artist.emails]);

  // Evaluate all 20 festivals against current artist fame & regional popularity
  const evaluatedFestivals = useMemo(() => {
    return REAL_FESTIVALS.map((fest) => {
      const evalRes = evaluateArtistForFestival(artist, fest);
      // Determine next calendar occurrence
      const sameYearDays = daysUntilDate(
        artist.currentDay,
        artist.currentMonth,
        artist.currentYear,
        fest.day,
        fest.month,
        artist.currentYear
      );
      const targetYear = sameYearDays >= 0 ? artist.currentYear : artist.currentYear + 1;
      const daysAway = sameYearDays >= 0
        ? sameYearDays
        : daysUntilDate(artist.currentDay, artist.currentMonth, artist.currentYear, fest.day, fest.month, artist.currentYear + 1);

      const isBooked = bookedUpcoming.some((b) => (b.festivalId === fest.id || b.name === fest.name) && b.year === targetYear);

      return {
        festival: fest,
        evaluation: evalRes,
        targetYear,
        daysAway,
        isBooked,
      };
    });
  }, [artist, bookedUpcoming]);

  const filteredDirectory = useMemo(() => {
    return evaluatedFestivals.filter(({ festival }) => {
      if (tierFilter !== 'All' && festival.tier !== tierFilter) return false;
      if (regionFilter === 'US' && festival.countryCode !== 'US') return false;
      if (regionFilter === 'UK' && festival.countryCode !== 'UK') return false;
      if (regionFilter === 'Global' && (festival.countryCode === 'US' || festival.countryCode === 'UK')) return false;
      return true;
    });
  }, [evaluatedFestivals, tierFilter, regionFilter]);

  // Spotlight festival: nearest booked festival, or nearest upcoming eligible festival, or next festival on calendar
  const spotlight = useMemo(() => {
    if (bookedUpcoming.length > 0) {
      const nextBooked = bookedUpcoming[0];
      const def = REAL_FESTIVALS.find((f) => f.id === nextBooked.festivalId || f.name === nextBooked.name) || REAL_FESTIVALS[0];
      const billing = nextBooked.billingTier || 'Mid-Card';
      const poster =
        nextBooked.posterData ||
        buildFestivalPosterData(
          artist,
          def,
          billing,
          nextBooked.stageName || def.stages[billing].stage,
          nextBooked.setTime || def.stages[billing].time,
          nextBooked.year
        );
      return {
        mode: 'booked' as const,
        booked: nextBooked,
        festival: def,
        poster,
        daysAway: Math.max(0, nextBooked.daysLeft),
        targetYear: nextBooked.year,
        evaluation: evaluateArtistForFestival(artist, def),
      };
    }

    const sortedByDate = [...evaluatedFestivals].sort((a, b) => a.daysAway - b.daysAway);
    const nextEligible = sortedByDate.find((x) => x.evaluation.eligible) || sortedByDate[0];
    const poster = buildFestivalPosterData(
      artist,
      nextEligible.festival,
      nextEligible.evaluation.billingTier,
      nextEligible.evaluation.stageName,
      nextEligible.evaluation.setTime,
      nextEligible.targetYear
    );

    return {
      mode: 'projected' as const,
      booked: null,
      festival: nextEligible.festival,
      poster,
      daysAway: nextEligible.daysAway,
      targetYear: nextEligible.targetYear,
      evaluation: nextEligible.evaluation,
    };
  }, [bookedUpcoming, evaluatedFestivals, artist]);

  // Career stats
  const careerStats = useMemo(() => {
    const totalPlayed = festivalArchive.length;
    const totalCrowd = festivalArchive.reduce((acc, p) => acc + (p.attendance || 0), 0);
    const totalRevenue = festivalArchive.reduce((acc, p) => acc + (p.revenue || 0), 0);
    let highestBilling: FestivalBillingTier | null = null;
    festivalArchive.forEach((p) => {
      const b: FestivalBillingTier =
        p.billingTier ||
        (p.headlinerStatus === 'Festival Closer'
          ? 'Festival Closer'
          : p.headlinerStatus === 'Headliner'
          ? 'Headliner'
          : p.headlinerStatus === 'Supporting'
          ? 'Sub-Headliner'
          : 'Tent Opener');
      if (!highestBilling || TIER_ORDER[b] > TIER_ORDER[highestBilling]) {
        highestBilling = b;
      }
    });
    return {
      totalPlayed,
      totalCrowd,
      totalRevenue,
      highestBilling: highestBilling || spotlight.evaluation.billingTier,
      hasPlayedAny: totalPlayed > 0,
    };
  }, [festivalArchive, spotlight]);

  const inspectedData = useMemo(() => {
    if (!inspectedFestival) return null;
    const entry = evaluatedFestivals.find((x) => x.festival.id === inspectedFestival.id);
    if (!entry) return null;
    const poster = buildFestivalPosterData(
      artist,
      entry.festival,
      entry.evaluation.billingTier,
      entry.evaluation.stageName,
      entry.evaluation.setTime,
      entry.targetYear
    );
    return { ...entry, poster };
  }, [inspectedFestival, evaluatedFestivals, artist]);

  return (
    <div className="h-full w-full bg-black flex justify-center overflow-hidden">
      <div className="h-full w-full max-w-[430px] mx-auto bg-[#09090c] text-zinc-100 border-x border-white/10 shadow-2xl flex flex-col overflow-hidden select-none relative">
        {/* Top Bar */}
        <header className="px-4 pt-3 pb-0 border-b border-white/[0.07] bg-[#0c0c10] flex flex-col gap-2.5 shrink-0">
          <div className="flex items-center justify-between gap-3">
            <span className="font-['Playfair_Display',serif] text-lg font-black tracking-tight text-white whitespace-nowrap truncate">
              Global Festivals
            </span>

            <button
              type="button"
              onClick={onBack}
              className="px-3 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-[11px] font-semibold text-white transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft size={13} />
              Back
            </button>
          </div>

          <nav className="flex items-center gap-5 overflow-x-auto no-scrollbar">
            {[
              { id: 'overview', label: 'Overview' },
              { id: 'directory', label: 'All 20 Festivals' },
              { id: 'booked', label: `Booked (${bookedUpcoming.length})` },
              { id: 'archive', label: `History (${festivalArchive.length})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSubView(tab.id as any)}
                className={`pb-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                  subView === tab.id
                    ? 'text-white border-amber-400'
                    : 'text-zinc-400 border-transparent hover:text-zinc-100'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </nav>
        </header>

        {/* Main Scrollable Content */}
        <main className="flex-1 overflow-y-auto custom-scroll px-4 py-4">
          <div className="space-y-5 pb-8">
            {/* Quiet Editorial Info Strip (Explains Email-Only Invites) */}
            <div className="flex flex-col gap-1.5 pb-3.5 border-b border-white/[0.06] text-[11px] text-zinc-400">
              <p className="leading-relaxed">
                Festival lineups are curated by independent promoters. Invitations arrive in your <span className="text-zinc-200 font-semibold">Email</span> inbox 2–8 weeks before each festival based on your fame and regional reach.
              </p>
              {pendingEmailCount > 0 && (
                <span className="font-mono text-amber-400 font-semibold tabular-nums">
                  {pendingEmailCount} pending invite{pendingEmailCount > 1 ? 's' : ''} waiting in Email
                </span>
              )}
            </div>

            {/* ===================== VIEW 1: OVERVIEW ===================== */}
            {subView === 'overview' && (
              <div className="space-y-5">
                {/* Split Hero Stacked for Mobile */}
                <div className="grid grid-cols-1 gap-4 items-stretch">
                  <div className="bg-[#111116] border border-white/[0.07] rounded-2xl p-4 flex flex-col justify-between gap-4">
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-amber-400 font-mono tracking-wide">
                        <span>{spotlight.mode === 'booked' ? 'Confirmed Booking' : 'Next Season Forecast'}</span>
                        <span aria-hidden="true">·</span>
                        <span>{spotlight.festival.countryFlag} {spotlight.festival.location}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{spotlight.daysAway === 0 ? 'Show Day' : `In ${spotlight.daysAway}d`}</span>
                      </div>

                      <h2 className="font-['Playfair_Display',serif] text-2xl font-black tracking-tight text-white leading-[1.1] text-balance">
                        {spotlight.festival.name} {spotlight.targetYear}
                      </h2>

                      <p className="text-xs text-zinc-300 leading-relaxed">
                        {spotlight.festival.description}
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-3 pt-4 border-t border-white/[0.07]">
                      <div>
                        <p className="text-[10px] text-zinc-500 font-medium">
                          {spotlight.mode === 'booked' ? 'Booked Slot' : 'Projected Slot'}
                        </p>
                        <p className="text-xs font-bold text-amber-300 mt-0.5">
                          {spotlight.poster.playerBilling}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] text-zinc-500 font-medium">Stage & Time</p>
                        <p className="text-xs font-semibold text-white mt-0.5 truncate" title={spotlight.poster.stageName}>
                          {spotlight.poster.stageName}
                        </p>
                        <p className="text-[11px] font-mono text-zinc-400 tabular-nums">{spotlight.poster.setTime}</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-zinc-500 font-medium">Daily Capacity</p>
                        <p className="text-xs font-mono font-semibold text-white mt-0.5 tabular-nums">
                          {spotlight.festival.capacity.toLocaleString()}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] text-zinc-500 font-medium">
                          {spotlight.mode === 'booked' ? 'Guaranteed Fee' : 'Est. Offer Fee'}
                        </p>
                        <p className="text-xs font-mono font-semibold text-emerald-400 mt-0.5 tabular-nums">
                          ${(spotlight.booked?.fee || spotlight.evaluation.fee).toLocaleString()}
                        </p>
                      </div>
                    </div>

                    {spotlight.mode === 'booked' && spotlight.booked ? (
                      <div className="pt-3 border-t border-white/[0.07] flex flex-col gap-3">
                        <div className="text-[11px] text-zinc-400">
                          <span className="text-zinc-200 font-semibold">{spotlight.booked.setlist.length} songs</span> locked
                          <span aria-hidden="true"> · </span>
                          <span>{spotlight.booked.productionLevel || 'Festival Standard Rig'}</span>
                          {spotlight.booked.surpriseGuest && (
                            <>
                              <span aria-hidden="true"> · </span>
                              <span className="text-amber-300">Guest: {spotlight.booked.surpriseGuest}</span>
                            </>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => setSubView('booked')}
                          className="w-full py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-zinc-950 text-xs font-bold transition-colors cursor-pointer"
                        >
                          Inspect Lineup & Setlist
                        </button>
                      </div>
                    ) : (
                      <div className="pt-3 border-t border-white/[0.07] flex flex-col gap-3">
                        <p className="text-[11px] text-zinc-400">
                          {spotlight.evaluation.eligible
                            ? `Eligible for an Email invite when ${spotlight.festival.name} opens booking.`
                            : spotlight.evaluation.reason}
                        </p>
                        <button
                          type="button"
                          onClick={() => setSubView('directory')}
                          className="w-full py-2.5 rounded-xl bg-white/[0.07] hover:bg-white/[0.14] text-white text-xs font-semibold transition-colors cursor-pointer"
                        >
                          Browse All 20 Festivals
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Interactive Lineup Poster */}
                  <div className="flex flex-col">
                    <FestivalPoster poster={spotlight.poster} expandable className="h-full" />
                  </div>
                </div>

                {/* 2x2 Career KPI Row */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-[#111116] border border-white/[0.07] rounded-xl p-3.5">
                    <p className="text-[11px] text-zinc-400">Festivals Played</p>
                    <p className="text-xl font-mono font-bold text-white mt-1 tabular-nums">{careerStats.totalPlayed}</p>
                    <p className="text-[10px] text-zinc-500 mt-0.5 tabular-nums">{bookedUpcoming.length} upcoming booked</p>
                  </div>
                  <div className="bg-[#111116] border border-white/[0.07] rounded-xl p-3.5">
                    <p className="text-[11px] text-zinc-400">Live Festival Crowd</p>
                    <p className="text-xl font-mono font-bold text-white mt-1 tabular-nums">{formatCompact(careerStats.totalCrowd)}</p>
                    <p className="text-[10px] text-zinc-500 mt-0.5">Total fans</p>
                  </div>
                  <div className="bg-[#111116] border border-white/[0.07] rounded-xl p-3.5">
                    <p className="text-[11px] text-zinc-400">Festival Earnings</p>
                    <p className="text-xl font-mono font-bold text-emerald-400 mt-1 tabular-nums">${formatCompact(careerStats.totalRevenue)}</p>
                    <p className="text-[10px] text-zinc-500 mt-0.5">Fees + merch</p>
                  </div>
                  <div className="bg-[#111116] border border-white/[0.07] rounded-xl p-3.5">
                    <p className="text-[11px] text-zinc-400 truncate">
                      {careerStats.hasPlayedAny ? 'Highest Billing' : 'Projected Tier'}
                    </p>
                    <p className="text-base font-bold text-amber-300 mt-1.5 truncate">{careerStats.highestBilling}</p>
                    <p className="text-[10px] text-zinc-500 mt-0.5">Prestige {artist.stats?.prestige || 10}/100</p>
                  </div>
                </div>

                {/* Fame-to-Lineup Billing Progression Ladder */}
                <section className="bg-[#111116] border border-white/[0.07] rounded-2xl p-4 space-y-3.5">
                  <div>
                    <h3 className="text-sm font-bold text-white">Lineup Billing Progression</h3>
                    <p className="text-[11px] text-zinc-400 mt-0.5">
                      Promoters assign your slot from followers, listeners, prestige, and demand.
                    </p>
                    <span className="text-[10px] font-mono text-zinc-400 tabular-nums block mt-1.5">
                      Followers: {formatCompact(artist.stats?.followers || 0)} · Prestige: {artist.stats?.prestige || 10}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-2">
                    {BILLING_LADDER.map((tier, idx) => {
                      const isCurrent = spotlight.evaluation.billingTier === tier;
                      const achieved = festivalArchive.some((p) => p.billingTier === tier);
                      return (
                        <div
                          key={tier}
                          className={`p-3 rounded-xl border transition-colors flex items-center justify-between gap-3 ${
                            isCurrent
                              ? 'bg-amber-400/10 border-amber-400/50'
                              : achieved
                              ? 'bg-white/[0.04] border-white/15'
                              : 'bg-black/25 border-white/[0.05]'
                          }`}
                        >
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-[10px] font-mono text-zinc-500">0{idx + 1}</span>
                              <p className={`text-xs font-bold ${isCurrent ? 'text-amber-300' : 'text-white'}`}>{tier}</p>
                            </div>
                            <p className="text-[10px] text-zinc-400 mt-0.5">
                              {tier === 'Tent Opener' && 'Afternoon tent · 4 tracks'}
                              {tier === 'Mid-Card' && 'Sunset slot · 6 tracks'}
                              {tier === 'Sub-Headliner' && 'Main pre-closer · 8 tracks'}
                              {tier === 'Headliner' && 'Top-line name · 12 tracks'}
                              {tier === 'Festival Closer' && 'Sunday legend · 14 tracks'}
                            </p>
                          </div>
                          {achieved ? (
                            <span className="text-[10px] text-emerald-400 font-semibold shrink-0">Played</span>
                          ) : isCurrent ? (
                            <span className="text-[10px] text-amber-300 font-semibold shrink-0">Current</span>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                </section>
              </div>
            )}

            {/* ===================== VIEW 2: ALL 20 FESTIVALS ===================== */}
            {subView === 'directory' && (
              <div className="space-y-4">
                {/* Filter Bar */}
                <div className="flex flex-col gap-2">
                  <div className="flex items-center gap-1 p-1 bg-[#111116] border border-white/[0.07] rounded-lg overflow-x-auto no-scrollbar">
                    {(['All', 'Indie', 'Mid-Tier', 'Major', 'Legendary'] as const).map((tier) => (
                      <button
                        key={tier}
                        type="button"
                        onClick={() => setTierFilter(tier)}
                        className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          tierFilter === tier ? 'bg-amber-400 text-zinc-950 font-bold' : 'text-zinc-400 hover:text-white'
                        }`}
                      >
                        {tier}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-4 gap-1 p-1 bg-[#111116] border border-white/[0.07] rounded-lg">
                    {(['All', 'US', 'UK', 'Global'] as const).map((reg) => (
                      <button
                        key={reg}
                        type="button"
                        onClick={() => setRegionFilter(reg)}
                        className={`py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                          regionFilter === reg ? 'bg-white/15 text-white font-semibold' : 'text-zinc-400 hover:text-white'
                        }`}
                      >
                        {reg}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 20 Festivals Grid */}
                <div className="grid grid-cols-1 gap-3">
                  {filteredDirectory.map(({ festival, evaluation, targetYear, daysAway, isBooked }) => (
                    <button
                      key={festival.id}
                      type="button"
                      onClick={() => setInspectedFestival(festival)}
                      className="text-left bg-[#111116] hover:bg-[#15151c] border border-white/[0.07] hover:border-white/20 rounded-2xl p-4 flex flex-col justify-between gap-3 transition-colors cursor-pointer"
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2 text-[11px] text-zinc-400">
                          <span className="truncate">
                            {festival.countryFlag} {festival.location}
                          </span>
                          <span className="font-mono text-zinc-500 shrink-0">{festival.tier}</span>
                        </div>

                        <div>
                          <h3 className="font-['Playfair_Display',serif] text-lg font-black text-white tracking-tight">
                            {festival.name}
                          </h3>
                          <p className="text-[11px] text-zinc-400 mt-0.5">
                            {MONTHS[festival.month]} · {festival.datesLabel(targetYear)}
                          </p>
                        </div>

                        <p className="text-[11px] text-zinc-400 line-clamp-2 leading-relaxed">
                          {festival.description}
                        </p>
                      </div>

                      <div className="pt-2.5 border-t border-white/[0.07] flex items-center justify-between gap-2 text-[11px]">
                        {isBooked ? (
                          <span className="font-semibold text-emerald-400 flex items-center gap-1">
                            <Check size={12} /> Booked ({daysAway}d)
                          </span>
                        ) : evaluation.eligible ? (
                          <span className="font-semibold text-amber-300">
                            {evaluation.billingTier}
                          </span>
                        ) : (
                          <span className="text-zinc-500 flex items-center gap-1">
                            <Lock size={11} /> Needs {festival.minFameScore} Fame ({evaluation.fameScore})
                          </span>
                        )}
                        <span className="font-mono text-zinc-400 tabular-nums">
                          {formatCompact(festival.capacity)} cap
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* ===================== VIEW 3: BOOKED LINEUPS ===================== */}
            {subView === 'booked' && (
              <div className="space-y-4">
                {bookedUpcoming.length === 0 ? (
                  <div className="bg-[#111116] border border-white/[0.07] rounded-2xl p-8 text-center space-y-2.5">
                    <Calendar size={28} className="mx-auto text-zinc-600" />
                    <h3 className="text-base font-bold text-white">No Upcoming Booked Festivals</h3>
                    <p className="text-xs text-zinc-400">
                      Festival offers cannot be requested here. When promoters invite you based on your fame, the offer and lineup poster will arrive in your Email inbox.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {bookedUpcoming.map((b) => {
                      const def = REAL_FESTIVALS.find((f) => f.id === b.festivalId || f.name === b.name) || REAL_FESTIVALS[0];
                      const billing = b.billingTier || 'Mid-Card';
                      const poster =
                        b.posterData ||
                        buildFestivalPosterData(
                          artist,
                          def,
                          billing,
                          b.stageName || def.stages[billing].stage,
                          b.setTime || def.stages[billing].time,
                          b.year
                        );
                      const setlistTitles = (artist.songs || [])
                        .filter((s) => b.setlist.includes(s.id))
                        .map((s) => s.title);

                      return (
                        <div
                          key={b.id}
                          className="bg-[#111116] border border-white/[0.07] rounded-2xl p-4 grid grid-cols-1 gap-4 items-stretch"
                        >
                          <div className="flex flex-col justify-between space-y-4">
                            <div className="space-y-1.5">
                              <div className="flex items-center gap-2 text-[11px] text-emerald-400 font-mono">
                                <span>Confirmed Performance</span>
                                <span aria-hidden="true">·</span>
                                <span className="tabular-nums">
                                  {b.daysLeft <= 0 ? 'Show Day' : `In ${b.daysLeft}d`}
                                </span>
                              </div>
                              <h3 className="font-['Playfair_Display',serif] text-2xl font-black text-white">
                                {b.name} {b.year}
                              </h3>
                              <p className="text-[11px] text-zinc-400">
                                {b.countryFlag || def.countryFlag} {b.location} · {b.datesLabel || `${MONTHS[b.month]} ${b.day}, ${b.year}`}
                              </p>
                            </div>

                            <div className="grid grid-cols-2 gap-3 py-3 border-y border-white/[0.07]">
                              <div>
                                <p className="text-[10px] text-zinc-500">Billing</p>
                                <p className="text-xs font-bold text-amber-300 mt-0.5">{billing}</p>
                              </div>
                              <div>
                                <p className="text-[10px] text-zinc-500">Stage & Set</p>
                                <p className="text-xs font-semibold text-white mt-0.5 truncate">{b.stageName || def.stages[billing].stage}</p>
                                <p className="text-[11px] font-mono text-zinc-400 tabular-nums">{b.setTime || def.stages[billing].time}</p>
                              </div>
                              <div>
                                <p className="text-[10px] text-zinc-500">Fee</p>
                                <p className="text-xs font-mono font-bold text-emerald-400 mt-0.5 tabular-nums">${b.fee.toLocaleString()}</p>
                              </div>
                              <div>
                                <p className="text-[10px] text-zinc-500">Production</p>
                                <p className="text-xs font-semibold text-white mt-0.5 truncate">{b.productionLevel || 'Festival Standard Rig'}</p>
                              </div>
                            </div>

                            <div className="space-y-1.5">
                              <p className="text-[11px] font-semibold text-zinc-300">
                                Locked Setlist ({setlistTitles.length} songs)
                                {b.surpriseGuest ? ` · Guest: ${b.surpriseGuest}` : ''}
                              </p>
                              <div className="flex flex-wrap gap-1.5 text-[11px] text-zinc-400">
                                {setlistTitles.length > 0 ? (
                                  setlistTitles.map((title, idx) => (
                                    <span key={`${b.id}-s-${idx}`} className="font-mono">
                                      {idx + 1}. {title}
                                      {idx < setlistTitles.length - 1 ? ' /' : ''}
                                    </span>
                                  ))
                                ) : (
                                  <span>Full catalog highlights</span>
                                )}
                              </div>
                            </div>
                          </div>

                          <div>
                            <FestivalPoster poster={poster} expandable className="h-full" />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* ===================== VIEW 4: PERFORMANCE ARCHIVE ===================== */}
            {subView === 'archive' && (
              <div className="space-y-4">
                {festivalArchive.length === 0 ? (
                  <div className="bg-[#111116] border border-white/[0.07] rounded-2xl p-8 text-center space-y-2.5">
                    <Trophy size={28} className="mx-auto text-zinc-600" />
                    <h3 className="text-base font-bold text-white">No Past Festival Performances Yet</h3>
                    <p className="text-xs text-zinc-400">
                      Accept a festival invite in your Email inbox and advance to the festival date to build your live festival legacy.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {festivalArchive.map((perf: FestivalPerformance) => (
                      <div
                        key={perf.id}
                        className="bg-[#111116] border border-white/[0.07] rounded-2xl p-4 grid grid-cols-1 gap-4 items-center"
                      >
                        <div className="space-y-3">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="text-[10px] font-mono text-amber-300 truncate">
                                {perf.billingTier || perf.headlinerStatus} · {MONTHS[perf.month]} {perf.year}
                                {perf.location ? ` · ${perf.location}` : ''}
                              </p>
                              <h3 className="font-['Playfair_Display',serif] text-xl font-black text-white mt-0.5 truncate">
                                {perf.festivalName}
                              </h3>
                            </div>
                            <div className="text-right shrink-0">
                              <p className="text-[10px] text-zinc-500">Score</p>
                              <p className="text-lg font-mono font-bold text-white tabular-nums">{perf.rating}/100</p>
                            </div>
                          </div>

                          {perf.review && (
                            <p className="text-xs text-zinc-300 leading-relaxed">{perf.review}</p>
                          )}

                          <div className="grid grid-cols-2 gap-3 pt-3 border-t border-white/[0.07] text-[11px]">
                            <div>
                              <p className="text-zinc-500">Attendance</p>
                              <p className="font-mono font-bold text-white mt-0.5 tabular-nums">{perf.attendance.toLocaleString()}</p>
                            </div>
                            <div>
                              <p className="text-zinc-500">Total Payout</p>
                              <p className="font-mono font-bold text-emerald-400 mt-0.5 tabular-nums">${perf.revenue.toLocaleString()}</p>
                            </div>
                            <div>
                              <p className="text-zinc-500">New Followers</p>
                              <p className="font-mono font-bold text-sky-400 mt-0.5 tabular-nums">+{perf.followerGain.toLocaleString()}</p>
                            </div>
                            <div>
                              <p className="text-zinc-500">Stream Surge</p>
                              <p className="font-mono font-bold text-amber-300 mt-0.5 tabular-nums">
                                +{perf.streamBoostPct || 25}% · +{perf.prestigeGain} Prestige
                              </p>
                            </div>
                          </div>
                        </div>

                        {perf.posterData && (
                          <div>
                            <FestivalPoster poster={perf.posterData} compact expandable className="aspect-[4/5] rounded-xl overflow-hidden" />
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </main>

        {/* Festival Inspector Modal (Read-Only Standing Forecast — No Offers Here) */}
        {inspectedData && (
          <div
            onClick={() => setInspectedFestival(null)}
            className="fixed inset-0 z-[150] bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 animate-in fade-in duration-150"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="bg-[#111116] border border-white/15 rounded-2xl max-w-[410px] w-full max-h-[90vh] overflow-y-auto custom-scroll p-4 flex flex-col gap-4"
            >
              <div className="flex flex-col justify-between space-y-3">
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[11px] font-mono text-zinc-400">
                    <span className="truncate">{inspectedData.festival.countryFlag} {inspectedData.festival.location} · {inspectedData.festival.tier}</span>
                    <button
                      type="button"
                      onClick={() => setInspectedFestival(null)}
                      className="text-zinc-400 hover:text-white cursor-pointer font-sans font-semibold shrink-0 ml-2"
                    >
                      Close
                    </button>
                  </div>

                  <h2 className="font-['Playfair_Display',serif] text-2xl font-black text-white">
                    {inspectedData.festival.name} {inspectedData.targetYear}
                  </h2>
                  <p className="text-[11px] font-mono text-amber-300">
                    {inspectedData.festival.datesLabel(inspectedData.targetYear)} · Cap {inspectedData.festival.capacity.toLocaleString()}
                  </p>
                  <p className="text-xs text-zinc-300 leading-relaxed">
                    {inspectedData.festival.description}
                  </p>
                </div>

                <div className="bg-black/35 border border-white/[0.07] rounded-xl p-3.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] text-zinc-400">Your Fame Standing</span>
                    <span className={`text-[11px] font-bold ${inspectedData.evaluation.eligible ? 'text-amber-300' : 'text-zinc-400'}`}>
                      {inspectedData.evaluation.eligible ? `Projected: ${inspectedData.evaluation.billingTier}` : 'Not Yet Eligible'}
                    </span>
                  </div>
                  <p className="text-[11px] text-zinc-300 leading-relaxed">
                    {inspectedData.evaluation.reason}
                  </p>
                  <p className="text-[10px] text-zinc-500">
                    {inspectedData.evaluation.nextTierTip}
                  </p>
                  <div className="grid grid-cols-3 gap-2 pt-2 border-t border-white/[0.06] text-[11px]">
                    <div>
                      <span className="text-zinc-500 block text-[10px]">Fame Index</span>
                      <span className="font-mono font-semibold text-white tabular-nums">{inspectedData.evaluation.fameScore}/100</span>
                    </div>
                    <div>
                      <span className="text-zinc-500 block text-[10px]">{inspectedData.festival.countryCode} Pop</span>
                      <span className="font-mono font-semibold text-white tabular-nums">{inspectedData.evaluation.regionalPopularity}%</span>
                    </div>
                    <div>
                      <span className="text-zinc-500 block text-[10px]">Est. Offer</span>
                      <span className="font-mono font-semibold text-emerald-400 tabular-nums">${inspectedData.evaluation.fee.toLocaleString()}</span>
                    </div>
                  </div>
                </div>

                <p className="text-[11px] text-zinc-500">
                  Offers are sent exclusively to your <span className="text-zinc-300 font-medium">Email</span> inbox when the booking window opens ({inspectedData.daysAway} days before showtime).
                </p>
              </div>

              <div>
                <FestivalPoster poster={inspectedData.poster} expandable={false} />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default FestivalsApp;
