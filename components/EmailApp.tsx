import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Search, Trash2 } from 'lucide-react';
import { ArtistProfile, BookedFestival, Email, FestivalEmailOffer, FilmOffer, FilmShoot, AwardPerformanceOffer, ActiveBoost, YouTubeVideo, Tweet, Song } from '../types';
import { Icons, MONTHS, POP_BASE_AVATAR, COLLAB_REAL_ARTISTS } from '../constants';
import { FestivalPoster } from './FestivalPoster';
import { createFestivalOfferEmail, generateChartDataFestivalTweet, getUpcomingQualifyingFestivals, PRODUCTION_TIERS } from '../src/utils/festivalData';
import { AWARD_SHOW_METADATA, canArtistPerformAtAwardOffer, generateChartDataAwardPerformanceTweet, syncAwardPerformanceOffers } from '../src/utils/awardPerformanceOffers';
import { isSameArtistName } from '../src/utils/aiChartEngine';

interface EmailAppProps {
  artist: ArtistProfile;
  onUpdateArtist: (updatedProfile: ArtistProfile) => void;
  onBack: () => void;
}

export const EmailApp: React.FC<EmailAppProps> = ({ artist, onUpdateArtist, onBack }) => {
  const [activeTab, setActiveTab] = useState<'inbox' | 'awards' | 'festivals' | 'acting'>('inbox');
  const [selectedEmailId, setSelectedEmailId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  // Festival Invite Booking State
  const [festSelectedSongIds, setFestSelectedSongIds] = useState<string[]>([]);
  const [festProductionLevel, setFestProductionLevel] = useState<'Minimal' | 'Live Band' | 'Visuals & Dancers' | 'Stadium Pyro & Drones'>('Minimal');
  const [festSurpriseGuest, setFestSurpriseGuest] = useState<string>('');
  const [festErrorMessage, setFestErrorMessage] = useState<string | null>(null);
  const [festConfirmedBanner, setFestConfirmedBanner] = useState<string | null>(null);

  // Award Performance Stage Production State
  const [perfSelectedSongIds, setPerfSelectedSongIds] = useState<string[]>([]);
  const [perfProductionOption, setPerfProductionOption] = useState<'pyrotechnics' | 'dancers' | 'wire_rigs' | 'acoustic_orchestra'>('pyrotechnics');
  const [perfCustomThumbnail, setPerfCustomThumbnail] = useState<string>('');
  const [perfCustomTitle, setPerfCustomTitle] = useState<string>('');
  const [perfErrorMessage, setPerfErrorMessage] = useState<string | null>(null);
  const [actingErrorMessage, setActingErrorMessage] = useState<string | null>(null);
  const [perfSuccessDetails, setPerfSuccessDetails] = useState<{
    awardShowName: string;
    slot: string;
    songs: string[];
    views: number;
    surgePct: number;
    thumbnail: string;
    videoTitle: string;
  } | null>(null);

  // Strip legacy removed email types (licensing, sync, covers, elvis buyouts) and keep Inbox clean
  const emailsList = useMemo(() => {
    const rawEmails = artist.emails || [];
    let currentEmails = rawEmails.filter(
      e => e.type !== 'licensing_offer' && e.type !== 'sync_offer' && e.type !== 'elvis_demand'
    );
    let seededAny = currentEmails.length !== rawEmails.length;

    if (currentEmails.length === 0) {
      seededAny = true;
      const welcomeEmail: Email = {
        id: 'welcome-email-inbox',
        sender: 'Artist Management',
        senderAvatar: '✉️',
        subject: 'Welcome to Your Inbox',
        content: `Hi ${artist.name},\n\nThis is your official artist inbox. Award show performance invitations, festival lineup offers, and acting scripts will arrive here as your career grows.\n\nCheck back regularly so you never miss an opportunity.\n\nBest,\nYour Management Team`,
        dateStr: `${MONTHS[artist.currentMonth]} ${artist.currentDay}, ${artist.currentYear}`,
        isRead: false,
        type: 'general',
        timestamp: Date.now()
      };
      currentEmails = [welcomeEmail];
    }

    // Sync official Award Show performance invites strictly for shows with >= 1 nomination
    const awardSync = syncAwardPerformanceOffers({
      ...artist,
      emails: currentEmails
    });
    if (awardSync.changed) {
      currentEmails = awardSync.emails;
      seededAny = true;
    }

    // Seed an upcoming qualifying festival invite if the player hasn't received any festival emails yet
    const hasAnyFestivalEmail = currentEmails.some(e => e.type === 'festival_offer');
    if (!hasAnyFestivalEmail) {
      const upcomingQualifying = getUpcomingQualifyingFestivals(
        artist,
        artist.currentDay,
        artist.currentMonth,
        artist.currentYear,
        90
      );
      if (upcomingQualifying.length > 0) {
        const festEmail = createFestivalOfferEmail(
          artist,
          upcomingQualifying[0].festival,
          upcomingQualifying[0].targetYear
        );
        currentEmails = [festEmail, ...currentEmails];
        seededAny = true;
      }
    }

    if (seededAny) {
      setTimeout(() => {
        onUpdateArtist({
          ...artist,
          emails: currentEmails
        });
      }, 0);
    }
    return currentEmails;
  }, [artist, onUpdateArtist]);

  // Filter emails
  const filteredEmails = useMemo(() => {
    return emailsList.filter(email => {
      const q = searchQuery.toLowerCase();
      const matchesSearch = !q ||
        email.subject.toLowerCase().includes(q) ||
        email.sender.toLowerCase().includes(q) ||
        email.content.toLowerCase().includes(q);

      if (!matchesSearch) return false;
      if (activeTab === 'awards') return email.type === 'award_performance_offer';
      if (activeTab === 'festivals') return email.type === 'festival_offer';
      if (activeTab === 'acting') return email.type === 'acting_offer';
      return true;
    }).sort((a, b) => b.timestamp - a.timestamp);
  }, [emailsList, activeTab, searchQuery]);

  const selectedEmail = useMemo(() => {
    return emailsList.find(e => e.id === selectedEmailId) || null;
  }, [emailsList, selectedEmailId]);

  const unreadCount = useMemo(() => {
    return emailsList.filter(e => !e.isRead).length;
  }, [emailsList]);

  const handleReadEmail = (id: string) => {
    setSelectedEmailId(id);
    setFestErrorMessage(null);
    setFestConfirmedBanner(null);
    setActingErrorMessage(null);
    const targetEmail = emailsList.find(e => e.id === id);
    if (targetEmail?.type === 'award_performance_offer') {
      const released = (artist.songs || []).filter(s => s.status === 'Released' || s.status === 'Recorded');
      if (released.length > 0) {
        const validExisting = perfSelectedSongIds.filter(pid => released.some(r => r.id === pid)).slice(0, 4);
        const initialSelection = validExisting.length > 0 ? validExisting : [released[0].id];
        setPerfSelectedSongIds(initialSelection);
        setPerfCustomThumbnail(released[0].coverArt || '');
        setPerfCustomTitle(`[LIVE] ${artist.name} - ${released[0].title} (${targetEmail.awardPerformanceOffer?.awardShowName || 'Award Show'} Performance)`);
      } else {
        setPerfSelectedSongIds([]);
      }
      setPerfErrorMessage(null);
    }
    if (targetEmail?.type === 'festival_offer' && targetEmail.festivalOffer) {
      const released = (artist.songs || [])
        .filter(s => s.status === 'Released')
        .sort((a, b) => (b.streams || 0) - (a.streams || 0));
      const maxS = targetEmail.festivalOffer.maxSongs || 4;
      setFestSelectedSongIds(released.slice(0, Math.min(maxS, 4)).map(s => s.id));
      setFestProductionLevel('Minimal');
      setFestSurpriseGuest('');
    }
    const updated = emailsList.map(e => e.id === id ? { ...e, isRead: true } : e);
    onUpdateArtist({
      ...artist,
      emails: updated
    });
  };

  const handleAcceptActingOffer = (emailId: string, offer: FilmOffer) => {
    setActingErrorMessage(null);
    if (artist.activeFilmShoot && artist.activeFilmShoot.daysRemaining > 0) {
      setActingErrorMessage("You are already shooting a film in Hollywood right now!");
      return;
    }

    const originalMoney = artist.stats.money;
    const newMoney = originalMoney + offer.upfrontFee;

    const activeFilmShoot: FilmShoot = {
      id: `shoot-${Date.now()}`,
      movieTitle: offer.movieTitle,
      role: offer.role,
      type: offer.type,
      daysRemaining: offer.shootingDurationDays,
      totalDays: offer.shootingDurationDays,
      upfrontFee: offer.upfrontFee
    };

    const updatedEmails = emailsList.map(e => {
      if (e.id === emailId && e.actingOffer) {
        return {
          ...e,
          actingOffer: {
            ...e.actingOffer,
            status: 'accepted' as const
          }
        };
      }
      return e;
    });

    onUpdateArtist({
      ...artist,
      stats: {
        ...artist.stats,
        money: newMoney
      },
      emails: updatedEmails,
      activeFilmShoot
    });
  };

  const handleDeclineActingOffer = (emailId: string) => {
    const updatedEmails = emailsList.map(e => {
      if (e.id === emailId && e.actingOffer) {
        return {
          ...e,
          actingOffer: {
            ...e.actingOffer,
            status: 'declined' as const
          }
        };
      }
      return e;
    });

    onUpdateArtist({
      ...artist,
      emails: updatedEmails
    });
  };

  const handleDeleteEmail = (id: string) => {
    const updated = emailsList.filter(e => e.id !== id);
    if (selectedEmailId === id) setSelectedEmailId(null);
    onUpdateArtist({
      ...artist,
      emails: updated
    });
  };

  const STAGE_PRODUCTION_TIERS = {
    pyrotechnics: {
      id: 'pyrotechnics' as const,
      name: 'Arena Pyrotechnics & Cryo Cannons',
      cost: 120000,
      surgePct: 50,
      desc: 'High-temperature stage flame jets, explosive intro drops, cascading spark waterfalls, and high-velocity CO2 cryo cannons.',
      estViews: '1,200,000 - 2,500,000 Views',
      icon: '🔥'
    },
    dancers: {
      id: 'dancers' as const,
      name: '40-Dancer Synchronized Ensemble',
      cost: 180000,
      surgePct: 60,
      desc: 'World-class 40-dancer choreography, custom designer LED wardrobe, rapid formation drill shifts, and center-stage solo dance break.',
      estViews: '2,000,000 - 3,800,000 Views',
      icon: '💃'
    },
    wire_rigs: {
      id: 'wire_rigs' as const,
      name: 'Acrobatic Flying Wire Rigs',
      cost: 250000,
      surgePct: 70,
      desc: 'High-altitude stadium ceiling cable suspension, zero-gravity arena entrance, mid-air vocal bridge, and dramatic aerial dismount.',
      estViews: '3,200,000 - 5,200,000 Views',
      icon: '🎪'
    },
    acoustic_orchestra: {
      id: 'acoustic_orchestra' as const,
      name: '60-Piece Live Philharmonic Orchestra',
      cost: 320000,
      surgePct: 80,
      desc: 'Grand Steinway concert piano, 60-piece live string and brass orchestra, stripped-down emotional vocal masterclass.',
      estViews: '4,500,000 - 7,000,000 Views',
      icon: '🎻'
    }
  };

  const PRESET_STAGE_THUMBNAILS = [
    { label: 'Pyrotechnic Fire Stage', url: 'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?auto=format&fit=crop&w=1000&q=80' },
    { label: 'Golden Arena Spotlight', url: 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=1000&q=80' },
    { label: 'Neon Choreography Dome', url: 'https://images.unsplash.com/photo-1501386761578-eac5c94b800a?auto=format&fit=crop&w=1000&q=80' },
    { label: 'Symphony Acoustic Stage', url: 'https://images.unsplash.com/photo-1465847899084-d164df4dedc6?auto=format&fit=crop&w=1000&q=80' },
    { label: 'MAMA Worldwide Stage', url: 'https://cdn01.justjared.com/wp-content/uploads/headlines/2022/11/mama-awards-performances-social.jpg' }
  ];

  const handleExecuteAwardPerformance = (emailId: string, offer: AwardPerformanceOffer) => {
    setPerfErrorMessage(null);
    const { eligible } = canArtistPerformAtAwardOffer(artist, offer);
    if (!eligible) {
      setPerfErrorMessage(`You must have at least 1 official nomination at ${offer.awardShowName} before you can perform.`);
      return;
    }

    const songMap = new Map<string, Song>((artist.songs || []).map(s => [s.id, s]));
    const chosenSongs = perfSelectedSongIds
      .map(id => songMap.get(id))
      .filter((s): s is Song => Boolean(s))
      .slice(0, 4);

    if (chosenSongs.length === 0 || chosenSongs.length > 4) {
      setPerfErrorMessage('Please select between 1 and 4 songs to perform.');
      return;
    }

    const tier = STAGE_PRODUCTION_TIERS[perfProductionOption];
    if ((artist.stats.money || 0) < tier.cost) {
      setPerfErrorMessage(`Insufficient budget! You need ${formatCurrency(tier.cost)} to invest in ${tier.name}, but your balance is ${formatCurrency(artist.stats.money || 0)}.`);
      return;
    }

    const videoTitle = perfCustomTitle.trim() || `[LIVE] ${artist.name} - ${chosenSongs.map(s => s.title).join(' / ')} (${offer.awardShowName} Performance)`;
    const videoThumbnail = perfCustomThumbnail.trim() || chosenSongs[0]?.coverArt || PRESET_STAGE_THUMBNAILS[0].url;

    // Slot & setlist impact on global broadcast viewership
    const slotMultiplier = offer.slot === 'Headline Finale' ? 1.45 : offer.slot === 'Medley Spotlight' ? 1.25 : 1.05;
    const setlistBonus = 1 + (chosenSongs.length - 1) * 0.08;
    const baseViews = Math.floor((tier.surgePct * 45000 + (artist.stats.followers || 50000) * 0.32 + Math.random() * 500000) * slotMultiplier * setlistBonus);

    const newVideo: YouTubeVideo = {
      id: `yt-live-award-${Date.now()}`,
      title: videoTitle,
      type: 'Live Performance',
      songId: chosenSongs[0]?.id || '',
      uploadDate: { day: artist.currentDay, month: artist.currentMonth, year: artist.currentYear },
      views: baseViews,
      likes: Math.floor(baseViews * 0.082),
      dislikes: Math.floor(baseViews * 0.002),
      commentsCount: Math.floor(baseViews * 0.015),
      thumbnail: videoThumbnail
    };

    const newBoost: ActiveBoost = {
      id: `boost-award-perf-${Date.now()}`,
      source: `${offer.awardShowName} Live Telecast Streaming Surge (+${tier.surgePct}%)`,
      multiplier: 1 + (tier.surgePct / 100),
      daysLeft: 14,
      type: 'Stream'
    };

    const chartDataTweet = generateChartDataAwardPerformanceTweet({
      artist,
      offer,
      chosenSongs
    });

    const liveTweet: Tweet = {
      id: `popbase-award-perf-${Date.now()}`,
      authorHandle: 'PopBase',
      authorName: 'Pop Base',
      authorAvatar: POP_BASE_AVATAR,
      content: `🚨 SHOW-STOPPER: ${artist.name} delivered a legendary ${chosenSongs.length}-song ${offer.slot} performance of "${chosenSongs.map(s => s.title).join(' / ')}" at the ${offer.awardShowName}! Production featured ${tier.name}. Catalog streams are surging +${tier.surgePct}% globally!`,
      timestamp: 'Just now',
      likes: Math.floor(Math.random() * 95000) + 90000,
      retweets: Math.floor(Math.random() * 28000) + 25000,
      replies: Math.floor(Math.random() * 4500) + 4000,
      views: Math.floor(Math.random() * 2500000) + 2000000,
      isVerified: true,
      media: videoThumbnail,
      isPlayerTweet: false
    };

    const updatedEmails = emailsList.map(e => {
      if (e.id === emailId && e.awardPerformanceOffer) {
        return {
          ...e,
          isRead: true,
          awardPerformanceOffer: {
            ...e.awardPerformanceOffer,
            status: 'completed' as const,
            selectedSongs: chosenSongs.map(s => s.title),
            productionOption: perfProductionOption,
            productionCost: tier.cost,
            customThumbnail: videoThumbnail,
            videoTitle
          }
        };
      }
      return e;
    });

    onUpdateArtist({
      ...artist,
      stats: {
        ...artist.stats,
        money: (artist.stats.money || 0) - tier.cost
      },
      youtubeVideos: [newVideo, ...(artist.youtubeVideos || [])],
      activeBoosts: [newBoost, ...(artist.activeBoosts || [])],
      tweets: [chartDataTweet, liveTweet, ...(artist.tweets || [])],
      emails: updatedEmails
    });

    setPerfSuccessDetails({
      awardShowName: offer.awardShowName,
      slot: offer.slot,
      songs: chosenSongs.map(s => s.title),
      views: baseViews,
      surgePct: tier.surgePct,
      thumbnail: videoThumbnail,
      videoTitle
    });
  };

  const handleDeclineAwardPerformance = (emailId: string) => {
    const updatedEmails = emailsList.map(e => {
      if (e.id === emailId && e.awardPerformanceOffer) {
        return {
          ...e,
          isRead: true,
          awardPerformanceOffer: {
            ...e.awardPerformanceOffer,
            status: 'declined' as const
          }
        };
      }
      return e;
    });

    onUpdateArtist({
      ...artist,
      emails: updatedEmails
    });
  };

  const handleAcceptFestivalOffer = (emailId: string, offer: FestivalEmailOffer) => {
    setFestErrorMessage(null);
    const chosenSongs = (artist.songs || []).filter(s => festSelectedSongIds.includes(s.id));
    if (chosenSongs.length === 0) {
      setFestErrorMessage('Select at least 1 released song for your festival setlist.');
      return;
    }

    const prodTier = PRODUCTION_TIERS[festProductionLevel];
    if ((artist.stats.money || 0) < prodTier.cost) {
      setFestErrorMessage(`Insufficient funds for ${prodTier.label} (${formatCurrency(prodTier.cost)} required).`);
      return;
    }

    const newBooked: BookedFestival = {
      id: `booked-${offer.festivalId}-${offer.year}-${Date.now()}`,
      offerId: offer.id,
      festivalId: offer.festivalId,
      name: offer.festivalName,
      location: offer.location,
      countryCode: offer.countryCode,
      countryFlag: offer.countryFlag,
      day: offer.day,
      month: offer.month,
      year: offer.year,
      datesLabel: offer.datesLabel,
      setlist: chosenSongs.map(s => s.id),
      image: artist.profilePic || '',
      fee: offer.fee,
      capacity: offer.capacity,
      tier: offer.tier,
      billingTier: offer.billingTier,
      stageName: offer.stageName,
      setTime: offer.setTime,
      productionLevel: festProductionLevel,
      surpriseGuest: festSurpriseGuest || undefined,
      posterData: offer.posterData,
      status: 'Booked'
    };

    const chartDataTweet = generateChartDataFestivalTweet(artist, offer);

    const updatedEmails = emailsList.map(e => {
      if (e.id === emailId && e.festivalOffer) {
        return {
          ...e,
          isRead: true,
          festivalOffer: {
            ...e.festivalOffer,
            status: 'accepted' as const,
            selectedSongIds: chosenSongs.map(s => s.id),
            productionLevel: festProductionLevel,
            productionCost: prodTier.cost,
            surpriseGuest: festSurpriseGuest || undefined
          }
        };
      }
      return e;
    });

    onUpdateArtist({
      ...artist,
      stats: {
        ...artist.stats,
        money: (artist.stats.money || 0) - prodTier.cost
      },
      bookedFestivals: [...(artist.bookedFestivals || []), newBooked],
      tweets: [chartDataTweet, ...(artist.tweets || [])],
      emails: updatedEmails
    });

    setFestConfirmedBanner(`Confirmed for ${offer.festivalName} ${offer.year}! Chart Data just posted your lineup announcement & poster.`);
  };

  const handleDeclineFestivalOffer = (emailId: string) => {
    const updatedEmails = emailsList.map(e => {
      if (e.id === emailId && e.festivalOffer) {
        return {
          ...e,
          isRead: true,
          festivalOffer: {
            ...e.festivalOffer,
            status: 'declined' as const
          }
        };
      }
      return e;
    });

    onUpdateArtist({
      ...artist,
      emails: updatedEmails
    });
  };

  const formatCurrency = (val: number) => {
    return '$' + Math.floor(val).toLocaleString();
  };

  const pendingAwardsCount = emailsList.filter(e => e.type === 'award_performance_offer' && e.awardPerformanceOffer?.status === 'pending').length;
  const pendingFestivalsCount = emailsList.filter(e => e.type === 'festival_offer' && e.festivalOffer?.status === 'pending').length;
  const pendingActingCount = emailsList.filter(e => e.type === 'acting_offer' && e.actingOffer?.status === 'pending').length;

  const getInitialsAvatarColor = (name: string) => {
    const colors = [
      'from-blue-500 to-indigo-600',
      'from-rose-500 to-pink-600',
      'from-amber-500 to-orange-600',
      'from-emerald-500 to-teal-600',
      'from-purple-500 to-violet-600',
      'from-sky-500 to-cyan-600',
    ];
    let hash = 0;
    for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
    return colors[Math.abs(hash) % colors.length];
  };

  const getSenderInitials = (sender: string) => {
    const cleaned = sender.replace(/[^a-zA-Z0-9\s]/g, '').trim();
    const parts = cleaned.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    return (parts[0]?.slice(0, 2) || 'M').toUpperCase();
  };

  return (
    <div className="h-full w-full bg-black text-white flex flex-col items-center font-sans overflow-hidden select-none">
      {/* Real Apple iPhone Mail Dark Mode Frame */}
      <div className="flex-1 w-full max-w-[430px] mx-auto bg-black border-x border-[#2c2c2e] flex flex-col overflow-hidden relative">
        {!selectedEmail ? (
          <>
            {/* Authentic iOS Mail Navigation Bar + Large Title */}
            <header className="bg-black px-4 pt-2 pb-2 shrink-0 z-10">
              <div className="flex items-center justify-between min-h-[36px]">
                <button
                  type="button"
                  onClick={onBack}
                  className="-ml-1.5 px-1 py-1 flex items-center gap-0.5 text-[#0a84ff] hover:opacity-80 active:opacity-60 transition cursor-pointer"
                >
                  <ChevronLeft className="w-6 h-6 stroke-[2.2]" />
                  <span className="text-[17px] font-normal tracking-tight">Mailboxes</span>
                </button>
                <span className="text-[13px] font-medium text-[#8e8e93]">
                  {unreadCount > 0 ? `${unreadCount} unread` : 'All caught up'}
                </span>
              </div>

              <h1 className="text-[34px] font-bold tracking-tight leading-tight text-white mt-0.5">
                {activeTab === 'inbox'
                  ? 'Inbox'
                  : activeTab === 'awards'
                  ? 'Awards'
                  : activeTab === 'festivals'
                  ? 'Festivals'
                  : 'Acting'}
              </h1>

              {/* Authentic iOS Search Bar */}
              <div className="relative mt-2.5">
                <Search className="w-4 h-4 text-[#8e8e93] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Search"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  className="w-full h-9 pl-9 pr-3 rounded-[10px] bg-[#1c1c1e] text-[15px] text-white placeholder:text-[#8e8e93] outline-none focus:ring-1 focus:ring-[#0a84ff]/70"
                />
              </div>

              {/* Clean iOS Mail Category Filter Pills */}
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar mt-2.5 pb-1">
                {([
                  { id: 'inbox', label: 'All Mail', count: unreadCount },
                  { id: 'awards', label: 'Awards', count: pendingAwardsCount },
                  { id: 'festivals', label: 'Festivals', count: pendingFestivalsCount },
                  { id: 'acting', label: 'Acting', count: pendingActingCount },
                ] as const).map(tab => {
                  const active = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => {
                        setActiveTab(tab.id);
                        setSelectedEmailId(null);
                      }}
                      className={`px-3 py-1 rounded-full text-[13px] font-medium shrink-0 flex items-center gap-1.5 transition cursor-pointer ${
                        active
                          ? 'bg-[#0a84ff] text-white'
                          : 'bg-[#1c1c1e] text-[#ebebf5]/75 hover:bg-[#2c2c2e]'
                      }`}
                    >
                      <span>{tab.label}</span>
                      {tab.count > 0 && (
                        <span
                          className={`text-[11px] font-semibold px-1.5 rounded-full ${
                            active ? 'bg-white/25 text-white' : 'bg-[#2c2c2e] text-[#ebebf5]/80'
                          }`}
                        >
                          {tab.count}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </header>

            {/* Authentic iOS Mail Message List */}
            <div className="flex-1 overflow-y-auto bg-black border-t border-[#38383a]/60">
              {filteredEmails.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center p-10 text-center">
                  <div className="w-12 h-12 rounded-2xl bg-[#1c1c1e] flex items-center justify-center mb-3 text-[#8e8e93]">
                    <Icons.Mail size={22} />
                  </div>
                  <p className="text-[17px] font-semibold text-white">No Mail</p>
                  <p className="text-[13px] text-[#8e8e93] mt-1 max-w-[260px] leading-snug">
                    {activeTab === 'awards'
                      ? 'Earn at least 1 award nomination to receive live performance invitations.'
                      : 'New invitations and messages will appear here automatically.'}
                  </p>
                </div>
              ) : (
                filteredEmails.map(email => {
                  const preview = email.content.replace(/\\n/g, ' ').replace(/\n+/g, ' ').trim();
                  return (
                    <button
                      key={email.id}
                      type="button"
                      onClick={() => handleReadEmail(email.id)}
                      className="w-full flex items-start pl-2.5 pr-3.5 py-3 text-left hover:bg-[#1c1c1e]/70 active:bg-[#2c2c2e]/70 transition cursor-pointer relative group"
                    >
                      {/* iOS Unread Blue Dot */}
                      <div className="w-4 pt-[7px] flex justify-center shrink-0">
                        {!email.isRead && (
                          <span className="w-2.5 h-2.5 rounded-full bg-[#0a84ff] block" />
                        )}
                      </div>

                      <div className="flex-1 min-w-0 pb-3 border-b border-[#38383a]/60 -mb-3">
                        <div className="flex items-center justify-between gap-2">
                          <h4 className="text-[16px] font-semibold text-white truncate tracking-tight">
                            {email.sender}
                          </h4>
                          <div className="flex items-center gap-0.5 shrink-0">
                            <span className="text-[13px] font-normal text-[#8e8e93]">
                              {email.dateStr}
                            </span>
                            <ChevronRight className="w-4 h-4 text-[#48484a]" />
                          </div>
                        </div>

                        <p className={`text-[14px] truncate mt-0.5 ${!email.isRead ? 'font-medium text-white' : 'font-normal text-[#ebebf5]/85'}`}>
                          {email.subject}
                        </p>

                        <p className="text-[14px] text-[#8e8e93] line-clamp-2 leading-[1.3] mt-0.5">
                          {preview}
                        </p>

                        {email.type === 'award_performance_offer' && (
                          <div className="mt-1.5">
                            <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-rose-500/15 text-rose-300">
                              {email.awardPerformanceOffer?.status === 'completed'
                                ? 'Performed Live'
                                : email.awardPerformanceOffer?.status === 'declined'
                                ? 'Declined'
                                : `Award Invite · ${email.awardPerformanceOffer?.slot || 'Offer'}`}
                            </span>
                          </div>
                        )}

                        {email.type === 'festival_offer' && email.festivalOffer && (
                          <div className="mt-1.5">
                            <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-300">
                              {email.festivalOffer.status === 'accepted'
                                ? 'Booked Lineup'
                                : email.festivalOffer.status === 'completed'
                                ? 'Performed Live'
                                : email.festivalOffer.status === 'declined'
                                ? 'Declined'
                                : `${email.festivalOffer.billingTier} · $${email.festivalOffer.fee.toLocaleString()}`}
                            </span>
                          </div>
                        )}

                        {email.type === 'acting_offer' && email.actingOffer && (
                          <div className="mt-1.5">
                            <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-sky-500/15 text-sky-300">
                              {email.actingOffer.status === 'accepted'
                                ? 'Contract Signed'
                                : email.actingOffer.status === 'declined'
                                ? 'Declined'
                                : `Casting Offer · $${email.actingOffer.upfrontFee.toLocaleString()}`}
                            </span>
                          </div>
                        )}
                      </div>
                    </button>
                  );
                })
              )}
            </div>

            {/* Authentic iOS Mail Bottom Toolbar */}
            <footer className="shrink-0 h-[50px] bg-[#1c1c1e]/90 backdrop-blur-2xl border-t border-[#38383a]/70 px-4 flex items-center justify-between">
              <div className="w-6" />
              <div className="text-center leading-tight">
                <p className="text-[11px] font-medium text-white">Updated Just Now</p>
                <p className="text-[10px] text-[#8e8e93]">
                  {unreadCount > 0 ? `${unreadCount} Unread` : `${emailsList.length} Messages`}
                </p>
              </div>
              <div className="w-6" />
            </footer>
          </>
        ) : (
          /* Authentic iOS Mail Detail View */
          <div className="flex-1 flex flex-col overflow-hidden bg-black">
            {/* Top iOS Detail Nav Bar */}
            <div className="sticky top-0 z-20 px-3 py-2.5 bg-black/90 backdrop-blur-2xl border-b border-[#38383a]/60 flex items-center justify-between shrink-0">
              <button
                type="button"
                onClick={() => setSelectedEmailId(null)}
                className="flex items-center gap-0.5 text-[17px] font-normal text-[#0a84ff] hover:opacity-80 cursor-pointer"
              >
                <ChevronLeft className="w-6 h-6 stroke-[2.2]" />
                <span>Inbox</span>
              </button>
              <button
                type="button"
                onClick={() => handleDeleteEmail(selectedEmail.id)}
                className="w-9 h-9 rounded-full flex items-center justify-center text-[#0a84ff] hover:bg-[#1c1c1e] hover:text-[#ff453a] transition cursor-pointer"
                title="Delete message"
              >
                <Trash2 className="w-5 h-5 stroke-[1.9]" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-4 space-y-5 bg-black">
              {/* Sender Row */}
              <div className="flex items-start justify-between gap-3 pb-3.5 border-b border-[#38383a]/60">
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-10 h-10 rounded-full bg-gradient-to-br ${getInitialsAvatarColor(selectedEmail.sender)} flex items-center justify-center text-[14px] font-semibold text-white shrink-0 shadow-sm`}
                  >
                    {selectedEmail.senderAvatar && selectedEmail.senderAvatar.length <= 2
                      ? selectedEmail.senderAvatar
                      : getSenderInitials(selectedEmail.sender)}
                  </div>
                  <div className="min-w-0">
                    <p className="text-[16px] font-semibold text-white truncate leading-tight">
                      {selectedEmail.sender}
                    </p>
                    <p className="text-[13px] text-[#8e8e93] truncate mt-0.5">
                      To: {artist.name}
                    </p>
                  </div>
                </div>
                <span className="text-[12px] text-[#8e8e93] shrink-0 pt-0.5">
                  {selectedEmail.dateStr}
                </span>
              </div>

              {/* Subject */}
              <h2 className="text-[21px] font-bold tracking-tight leading-snug text-white">
                {selectedEmail.subject}
              </h2>

              {/* Body Text */}
              <div className="text-[#ebebf5]/90 text-[15px] leading-relaxed whitespace-pre-wrap font-normal pb-4 border-b border-[#38383a]/60">
                {selectedEmail.content}
              </div>
                  {/* 3. Interactive Hollywood Acting Offers */}
                  {selectedEmail.type === 'acting_offer' && selectedEmail.actingOffer && (
                    <div className="bg-gradient-to-tr from-[#131b24] via-[#0b0c0f] to-[#131b24] rounded-2xl border border-blue-500/20 p-4 space-y-4">
                      <div className="flex items-center gap-2 text-blue-400 text-[11px] font-black uppercase tracking-widest font-mono">
                        <Icons.Award size={14} />
                        Hollywood Cast Selection
                      </div>

                      <div className="space-y-3">
                        <div className="flex items-center gap-3 bg-white/[0.02] border border-white/5 rounded-xl p-3">
                          <div className="w-10 h-10 bg-zinc-900 border border-white/5 rounded-lg flex items-center justify-center text-base shrink-0">
                            🎬
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-black text-white truncate">&ldquo;{selectedEmail.actingOffer.movieTitle}&rdquo;</p>
                            <p className="text-[10px] text-blue-400 font-bold uppercase">{selectedEmail.actingOffer.type}</p>
                          </div>
                        </div>

                        <div className="bg-white/[0.02] border border-white/5 rounded-xl p-3 space-y-1 text-xs">
                          <p className="text-zinc-300 font-bold uppercase text-[11px]">Role: <span className="text-white font-black">{selectedEmail.actingOffer.role}</span></p>
                          <p className="text-zinc-400 text-[11px] leading-relaxed">{selectedEmail.actingOffer.description}</p>
                        </div>

                        <div className="bg-black/40 border border-white/5 rounded-2xl p-4 space-y-3">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-zinc-400 uppercase font-mono">Casting Fee</span>
                            <span className="text-base font-black text-green-400 font-mono">{formatCurrency(selectedEmail.actingOffer.upfrontFee)}</span>
                          </div>
                          <div className="h-px bg-white/5" />
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-zinc-400 uppercase font-mono">Schedule</span>
                            <span className="text-base font-black text-amber-400 font-mono">{selectedEmail.actingOffer.shootingDurationDays} Days</span>
                          </div>
                          <p className="text-[9px] text-zinc-500 uppercase leading-relaxed font-mono pt-1 border-t border-white/5">
                            ⚠️ During shooting you cannot start a Tour, but can release music.
                          </p>

                          {actingErrorMessage && (
                            <div className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-[11px] font-bold">
                              {actingErrorMessage}
                            </div>
                          )}

                          <div className="pt-1">
                            {selectedEmail.actingOffer.status === 'pending' ? (
                              <div className="flex gap-2.5">
                                <button
                                  onClick={() => handleAcceptActingOffer(selectedEmail.id, selectedEmail.actingOffer!)}
                                  className="flex-1 h-10 bg-gradient-to-r from-blue-500 to-indigo-600 text-white font-black uppercase text-[11px] tracking-wider rounded-xl cursor-pointer"
                                >
                                  Accept Contract
                                </button>
                                <button
                                  onClick={() => handleDeclineActingOffer(selectedEmail.id)}
                                  className="px-4 h-10 bg-white/5 border border-white/10 text-zinc-400 hover:text-white font-black uppercase text-[11px] tracking-wider rounded-xl cursor-pointer"
                                >
                                  Decline
                                </button>
                              </div>
                            ) : selectedEmail.actingOffer.status === 'accepted' ? (
                              <div className="bg-blue-500/10 border border-blue-500/30 rounded-xl p-3 text-center">
                                <p className="text-blue-400 font-black uppercase text-xs flex items-center justify-center gap-1.5">
                                  <Icons.CheckCircle size={14} />
                                  Contract Signed &amp; Shooting!
                                </p>
                              </div>
                            ) : (
                              <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-3 text-center">
                                <p className="text-zinc-500 font-black uppercase text-xs">Offer Declined</p>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}



                  {/* 5. Award Show Live Performance Proposal */}
                  {selectedEmail.type === 'award_performance_offer' && selectedEmail.awardPerformanceOffer && (() => {
                    const offer = selectedEmail.awardPerformanceOffer;
                    const meta = AWARD_SHOW_METADATA[offer.awardShow];
                    const eligibility = canArtistPerformAtAwardOffer(artist, offer);
                    const catalogSongs = (artist.songs || []).filter(s => s.status === 'Released' || s.status === 'Recorded');
                    const songLookup = new Map<string, Song>(catalogSongs.map(s => [s.id, s]));
                    const selectedSetlistSongs = perfSelectedSongIds
                      .map(id => songLookup.get(id))
                      .filter((s): s is Song => Boolean(s))
                      .slice(0, 4);
                    const activeProdTier = STAGE_PRODUCTION_TIERS[perfProductionOption];
                    const stageThumbPreview =
                      perfCustomThumbnail ||
                      selectedSetlistSongs[0]?.coverArt ||
                      PRESET_STAGE_THUMBNAILS[0].url;
                    const slotLabels = ['Opener', 'Act II', 'Bridge', 'Finale'];

                    return (
                    <div className="space-y-4 animate-in fade-in duration-300">
                      {/* Hero */}
                      <div className={`bg-gradient-to-br ${meta?.accentFrom || 'from-rose-500/20'} via-[#14111a] ${meta?.accentTo || 'to-zinc-950'} p-4 rounded-2xl border border-white/10 space-y-3`}>
                        <div className="flex items-center gap-3">
                          <div className="flex items-center -space-x-2 shrink-0">
                            <div className="w-12 h-12 rounded-xl bg-zinc-900 border-2 border-white/15 overflow-hidden z-10">
                              <img src={artist.profilePic || POP_BASE_AVATAR} alt={artist.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                            </div>
                            <div className="w-12 h-12 rounded-xl bg-black border-2 border-amber-400/30 overflow-hidden flex items-center justify-center">
                              {offer.awardLogo ? (
                                <img src={offer.awardLogo} alt={offer.awardShowName} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                              ) : (
                                <span className="text-xl">🏆</span>
                              )}
                            </div>
                          </div>
                          <div className="min-w-0 flex-1">
                            <span className="text-[9px] font-bold text-amber-300 uppercase tracking-wider block">
                              {offer.year || artist.currentYear} Official Nominee Telecast
                            </span>
                            <h2 className="text-base font-black text-white leading-tight truncate">{offer.awardShowName}</h2>
                            <p className="text-[11px] text-zinc-300 truncate">
                              {meta?.venue || 'Main Ceremony'} • <span className="text-emerald-300">{meta?.viewers || '40M+ Viewers'}</span>
                            </p>
                          </div>
                        </div>

                        <div className="bg-black/50 border border-white/10 rounded-xl px-3.5 py-2.5 flex items-center justify-between">
                          <div>
                            <p className="text-[9px] font-bold text-zinc-400 uppercase">Broadcast Slot</p>
                            <p className="text-sm font-black text-amber-400">{offer.slot}</p>
                          </div>
                          <div className="text-right">
                            <p className="text-[10px] text-zinc-300 font-mono">1–4 Songs</p>
                            <p className="text-[10px] text-zinc-400">{eligibility.nominations.length} Official Nom{eligibility.nominations.length === 1 ? '' : 's'}</p>
                          </div>
                        </div>

                        <div className="pt-2 border-t border-white/10">
                          {eligibility.eligible ? (
                            <div className="space-y-1.5">
                              <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                                Verified Eligibility ({eligibility.nominations.length} Noms)
                              </p>
                              <div className="grid grid-cols-1 gap-1.5">
                                {eligibility.nominations.slice(0, 4).map((nom) => (
                                  <div key={nom.id} className="bg-black/45 border border-white/10 rounded-lg px-3 py-1.5 flex items-center justify-between gap-2">
                                    <div className="min-w-0">
                                      <p className="text-[10px] font-bold text-amber-300 truncate">{nom.category}</p>
                                      <p className="text-[10px] text-zinc-300 truncate">{nom.workTitle}</p>
                                    </div>
                                    <span className="text-[9px] font-mono text-zinc-400 shrink-0">{nom.year}</span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          ) : (
                            <div className="bg-rose-500/15 border border-rose-500/30 rounded-xl p-3 text-[11px] text-rose-200 font-semibold flex items-center gap-2">
                              <Icons.Lock size={14} className="text-rose-400 shrink-0" />
                              <span>You need at least 1 official nomination at the {offer.awardShowName} before performing.</span>
                            </div>
                          )}
                        </div>
                      </div>

                      {offer.status === 'pending' ? (
                        <div className="space-y-4">
                          {/* Live Stage Telecast Preview */}
                          <div className="rounded-2xl overflow-hidden border border-white/10 bg-[#0d0d12]">
                            <div className="relative h-36 bg-black overflow-hidden">
                              <img src={stageThumbPreview} alt="Broadcast Stage Preview" className="w-full h-full object-cover opacity-80" referrerPolicy="no-referrer" />
                              <div className="absolute inset-0 bg-gradient-to-t from-black via-black/35 to-transparent" />
                              <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5 bg-black/75 px-2 py-0.5 rounded-md border border-white/15">
                                {offer.awardLogo && <img src={offer.awardLogo} alt="" className="w-3.5 h-3.5 rounded object-cover" referrerPolicy="no-referrer" />}
                                <span className="text-[9px] font-bold uppercase text-white">Telecast Preview</span>
                              </div>
                              <div className="absolute bottom-2.5 left-3 right-3">
                                <p className="text-[9px] font-bold uppercase text-amber-300 truncate">{activeProdTier.icon} {activeProdTier.name}</p>
                                <p className="text-xs font-black text-white truncate">{artist.name} — {offer.awardShowName}</p>
                              </div>
                            </div>
                            <div className="p-3.5 space-y-2.5">
                              <div className="flex items-center justify-between">
                                <p className="text-[11px] font-black uppercase text-zinc-300">Running Order</p>
                                <span className="text-[11px] font-mono font-bold text-rose-400">{selectedSetlistSongs.length} / 4 Songs</span>
                              </div>
                              {selectedSetlistSongs.length === 0 ? (
                                <div className="p-3 rounded-xl border border-dashed border-white/10 text-[11px] text-zinc-500 text-center">
                                  Select 1 to 4 songs below.
                                </div>
                              ) : (
                                <div className="grid grid-cols-1 gap-1.5">
                                  {selectedSetlistSongs.map((s, idx) => (
                                    <div key={`slot-${s.id}`} className="flex items-center gap-2 bg-white/[0.04] border border-white/10 rounded-xl p-2">
                                      <span className="w-5 h-5 rounded-md bg-rose-500/20 text-rose-300 text-[10px] font-mono font-black flex items-center justify-center shrink-0">
                                        {idx + 1}
                                      </span>
                                      <div className="min-w-0 flex-1">
                                        <p className="text-xs font-bold text-white truncate">{s.title}</p>
                                        <p className="text-[9px] text-zinc-400">
                                          {selectedSetlistSongs.length === 1 ? 'Full Feature Set' : slotLabels[idx] || `Song ${idx + 1}`}
                                        </p>
                                      </div>
                                      <button
                                        type="button"
                                        onClick={() => setPerfSelectedSongIds(perfSelectedSongIds.filter(id => id !== s.id))}
                                        className="w-6 h-6 rounded text-zinc-400 hover:text-white flex items-center justify-center text-xs"
                                      >
                                        ✕
                                      </button>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>

                          {/* Step 1: Song Selection */}
                          <div className="bg-white/[0.02] border border-white/10 rounded-2xl p-4 space-y-3">
                            <div className="flex items-center justify-between">
                              <h3 className="text-xs font-black uppercase tracking-wider text-white">1. Pick Setlist (1–4)</h3>
                              <span className="text-[11px] font-mono font-bold text-rose-300">{perfSelectedSongIds.length} / 4</span>
                            </div>

                            {catalogSongs.length === 0 ? (
                              <div className="p-4 rounded-xl bg-black/40 text-center text-xs text-zinc-500">
                                Record at least 1 song in Studio first.
                              </div>
                            ) : (
                              <div className="grid grid-cols-1 gap-2 max-h-52 overflow-y-auto pr-1">
                                {catalogSongs.map(song => {
                                  const selectedIndex = perfSelectedSongIds.indexOf(song.id);
                                  const isSelected = selectedIndex !== -1;
                                  return (
                                    <button
                                      key={song.id}
                                      type="button"
                                      onClick={() => {
                                        if (isSelected) {
                                          setPerfSelectedSongIds(perfSelectedSongIds.filter(id => id !== song.id));
                                        } else if (perfSelectedSongIds.length >= 4) {
                                          setPerfSelectedSongIds([...perfSelectedSongIds.slice(1), song.id]);
                                        } else {
                                          setPerfSelectedSongIds([...perfSelectedSongIds, song.id]);
                                        }
                                      }}
                                      className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                                        isSelected ? 'bg-rose-500/15 border-rose-500/60' : 'bg-black/35 border-white/10'
                                      }`}
                                    >
                                      <div className="w-9 h-9 rounded-lg bg-zinc-800 flex items-center justify-center shrink-0 overflow-hidden text-xs">
                                        {song.coverArt ? <img src={song.coverArt} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" /> : <span>🎵</span>}
                                      </div>
                                      <div className="min-w-0 flex-1">
                                        <p className="text-xs font-black truncate text-white">{song.title}</p>
                                        <p className="text-[10px] text-zinc-400 truncate font-mono">{(song.streams || 0).toLocaleString()} streams</p>
                                      </div>
                                      <div className={`w-6 h-6 rounded-md border flex items-center justify-center shrink-0 text-[11px] font-mono font-black ${
                                        isSelected ? 'bg-rose-500 border-rose-500 text-white' : 'border-white/20 text-zinc-500'
                                      }`}>
                                        {isSelected ? selectedIndex + 1 : '+'}
                                      </div>
                                    </button>
                                  );
                                })}
                              </div>
                            )}
                          </div>

                          {/* Step 2: Stage Production */}
                          <div className="bg-white/[0.02] border border-white/10 rounded-2xl p-4 space-y-3">
                            <div className="flex items-center justify-between">
                              <h3 className="text-xs font-black uppercase tracking-wider text-white">2. Stage Production</h3>
                              <span className="text-[11px] font-mono font-black text-emerald-400">{formatCurrency(artist.stats.money || 0)}</span>
                            </div>

                            <div className="grid grid-cols-1 gap-2.5">
                              {Object.values(STAGE_PRODUCTION_TIERS).map(tier => {
                                const isSelected = perfProductionOption === tier.id;
                                const canAfford = (artist.stats.money || 0) >= tier.cost;
                                return (
                                  <button
                                    key={tier.id}
                                    type="button"
                                    onClick={() => setPerfProductionOption(tier.id)}
                                    className={`p-3 rounded-xl border text-left cursor-pointer transition-all ${
                                      isSelected ? 'bg-amber-500/12 border-amber-500/60' : 'bg-black/35 border-white/10'
                                    }`}
                                  >
                                    <div className="flex items-start justify-between gap-2">
                                      <div className="flex items-center gap-2 min-w-0">
                                        <span className="text-lg">{tier.icon}</span>
                                        <div className="min-w-0">
                                          <h4 className="text-xs font-black text-white truncate">{tier.name}</h4>
                                          <span className="text-[11px] font-mono font-bold text-amber-400">{formatCurrency(tier.cost)}</span>
                                        </div>
                                      </div>
                                      <span className="text-[10px] font-mono font-black text-emerald-300 shrink-0">+{tier.surgePct}%</span>
                                    </div>
                                    <p className="text-[10px] text-zinc-400 mt-1.5 leading-relaxed">{tier.desc}</p>
                                    {!canAfford && <div className="mt-1 text-[10px] font-bold text-rose-400">Insufficient funds</div>}
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                          {/* Step 3: Broadcast Title & Thumbnail */}
                          <div className="bg-white/[0.02] border border-white/10 rounded-2xl p-4 space-y-3">
                            <h3 className="text-xs font-black uppercase tracking-wider text-white">3. Broadcast Title &amp; Thumbnail</h3>
                            <input
                              type="text"
                              value={perfCustomTitle}
                              onChange={e => setPerfCustomTitle(e.target.value)}
                              placeholder={`[LIVE] ${artist.name} (${offer.awardShowName})`}
                              className="w-full h-9 px-3 rounded-xl bg-black/50 border border-white/10 text-xs text-white font-medium outline-none focus:border-rose-500/50"
                            />
                            <input
                              type="text"
                              value={perfCustomThumbnail}
                              onChange={e => setPerfCustomThumbnail(e.target.value)}
                              placeholder="Custom thumbnail URL (https://...)"
                              className="w-full h-9 px-3 rounded-xl bg-black/50 border border-white/10 text-xs text-white font-medium outline-none focus:border-rose-500/50"
                            />
                            <div className="flex flex-wrap gap-1.5">
                              {PRESET_STAGE_THUMBNAILS.map(preset => (
                                <button
                                  key={preset.label}
                                  type="button"
                                  onClick={() => setPerfCustomThumbnail(preset.url)}
                                  className={`px-2 py-1 rounded-lg text-[9px] font-bold border transition-all cursor-pointer ${
                                    perfCustomThumbnail === preset.url
                                      ? 'bg-rose-500/20 border-rose-500 text-rose-300'
                                      : 'bg-white/5 border-white/10 text-zinc-400 hover:text-white'
                                  }`}
                                >
                                  {preset.label}
                                </button>
                              ))}
                            </div>
                          </div>

                          {perfErrorMessage && (
                            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs font-bold flex items-center gap-2">
                              <span>⚠️</span>
                              <span>{perfErrorMessage}</span>
                            </div>
                          )}

                          {/* Execution Footer */}
                          <div className="bg-black/70 border border-white/10 rounded-2xl p-4 space-y-3">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-bold text-zinc-300">Budget: <strong className="text-amber-400 font-mono">{formatCurrency(activeProdTier.cost)}</strong></span>
                              <span className="text-[11px] text-zinc-400 font-mono">{selectedSetlistSongs.length} Song(s) · +{activeProdTier.surgePct}%</span>
                            </div>
                            <div className="flex items-center gap-2.5">
                              <button
                                type="button"
                                onClick={() => handleDeclineAwardPerformance(selectedEmail.id)}
                                className="px-4 h-10 rounded-xl bg-white/5 border border-white/10 text-zinc-400 hover:text-white text-xs font-black uppercase cursor-pointer"
                              >
                                Decline
                              </button>
                              <button
                                type="button"
                                disabled={!eligibility.eligible || selectedSetlistSongs.length === 0}
                                onClick={() => handleExecuteAwardPerformance(selectedEmail.id, offer)}
                                className="flex-1 h-10 rounded-xl bg-gradient-to-r from-rose-500 via-amber-500 to-rose-600 disabled:opacity-40 text-white font-black text-[11px] uppercase tracking-wider cursor-pointer"
                              >
                                Confirm &amp; Broadcast
                              </button>
                            </div>
                          </div>
                        </div>
                      ) : offer.status === 'completed' ? (
                        <div className="bg-gradient-to-br from-rose-950/35 via-[#111017] to-zinc-950 border border-rose-500/30 rounded-2xl p-4 space-y-3">
                          <div className="flex items-center gap-2.5 text-rose-400">
                            <Icons.CheckCircle size={20} />
                            <div>
                              <h3 className="text-sm font-black uppercase text-white">Performance Aired Live</h3>
                              <p className="text-[10px] text-zinc-400 font-mono">@chartdata posted • Surge active</p>
                            </div>
                          </div>
                          <div className="grid grid-cols-1 gap-2 font-mono">
                            <div className="bg-black/50 p-3 rounded-xl border border-white/5">
                              <p className="text-[9px] text-zinc-500 uppercase">Setlist ({offer.selectedSongs?.length || 1} Songs)</p>
                              <p className="text-xs font-black text-white mt-0.5">{offer.selectedSongs?.join(' · ') || 'Signature Medley'}</p>
                            </div>
                            <div className="bg-black/50 p-3 rounded-xl border border-white/5">
                              <p className="text-[9px] text-zinc-500 uppercase">Production</p>
                              <p className="text-xs font-black text-amber-400 mt-0.5 capitalize">{offer.productionOption?.replace('_', ' ') || 'Arena Production'}</p>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 text-center">
                          <p className="text-zinc-500 font-black uppercase text-xs">Award Performance Invitation Declined</p>
                        </div>
                      )}
                    </div>
                    );
                  })()}

                  {/* 6. Interactive Festival Lineup Invite */}
                  {selectedEmail.type === 'festival_offer' && selectedEmail.festivalOffer && (() => {
                    const fOffer = selectedEmail.festivalOffer;
                    const releasedCatalog = (artist.songs || [])
                      .filter(s => s.status === 'Released')
                      .sort((a, b) => (b.streams || 0) - (a.streams || 0));
                    const guestOptions = COLLAB_REAL_ARTISTS.filter(
                      a => !isSameArtistName(a.name, artist.name)
                    ).slice(0, 18);
                    const selectedProdCost = PRODUCTION_TIERS[festProductionLevel].cost;

                    return (
                      <div className="space-y-4 animate-in fade-in duration-300">
                        <div className="space-y-3">
                          <FestivalPoster poster={fOffer.posterData} expandable />

                          <div className="bg-[#111116] border border-white/10 rounded-2xl p-4 space-y-3">
                            <div className="flex items-center justify-between text-[11px] font-mono text-amber-300">
                              <span>{fOffer.countryFlag} {fOffer.location}</span>
                              <span>{fOffer.tier}</span>
                            </div>
                            <h2 className="font-['Playfair_Display',serif] text-2xl font-black text-white">
                              {fOffer.festivalName} {fOffer.year}
                            </h2>
                            <p className="text-[11px] font-mono text-zinc-400">{fOffer.datesLabel}</p>

                            <div className="grid grid-cols-2 gap-3 py-3 border-y border-white/10">
                              <div>
                                <p className="text-[9px] font-mono uppercase text-zinc-500">Billing</p>
                                <p className="text-sm font-black text-amber-300">{fOffer.billingTier}</p>
                              </div>
                              <div>
                                <p className="text-[9px] font-mono uppercase text-zinc-500">Fee</p>
                                <p className="text-sm font-mono font-black text-emerald-400">${fOffer.fee.toLocaleString()}</p>
                              </div>
                              <div>
                                <p className="text-[9px] font-mono uppercase text-zinc-500">Stage</p>
                                <p className="text-xs font-bold text-white">{fOffer.stageName}</p>
                                <p className="text-[10px] font-mono text-zinc-400">{fOffer.setTime}</p>
                              </div>
                              <div>
                                <p className="text-[9px] font-mono uppercase text-zinc-500">Crowd</p>
                                <p className="text-xs font-mono font-bold text-white">{fOffer.capacity.toLocaleString()}/day</p>
                                <p className="text-[10px] font-mono text-zinc-400">Up to {fOffer.maxSongs} songs</p>
                              </div>
                            </div>
                          </div>
                        </div>

                        {festConfirmedBanner && (
                          <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-bold">
                            {festConfirmedBanner}
                          </div>
                        )}

                        {fOffer.status === 'pending' ? (
                          <div className="space-y-4">
                            <div className="bg-white/[0.02] border border-white/5 rounded-2xl p-4 space-y-3">
                              <div className="flex items-center justify-between">
                                <h3 className="text-xs font-black uppercase tracking-wider text-white">
                                  1. Festival Setlist (1–{fOffer.maxSongs})
                                </h3>
                                <span className="text-[11px] font-mono font-bold text-amber-300">
                                  {festSelectedSongIds.length} / {fOffer.maxSongs}
                                </span>
                              </div>
                              {releasedCatalog.length === 0 ? (
                                <p className="text-xs text-rose-400 font-semibold">Release a single or album first!</p>
                              ) : (
                                <div className="grid grid-cols-1 gap-2 max-h-48 overflow-y-auto pr-1">
                                  {releasedCatalog.map(song => {
                                    const selected = festSelectedSongIds.includes(song.id);
                                    return (
                                      <button
                                        key={song.id}
                                        type="button"
                                        onClick={() => {
                                          if (selected) {
                                            setFestSelectedSongIds(festSelectedSongIds.filter(id => id !== song.id));
                                          } else if (festSelectedSongIds.length < fOffer.maxSongs) {
                                            setFestSelectedSongIds([...festSelectedSongIds, song.id]);
                                          } else {
                                            setFestSelectedSongIds([...festSelectedSongIds.slice(1), song.id]);
                                          }
                                        }}
                                        className={`flex items-center gap-2.5 p-2 rounded-xl border text-left transition-all cursor-pointer ${
                                          selected ? 'bg-amber-500/15 border-amber-400/60' : 'bg-black/35 border-white/5'
                                        }`}
                                      >
                                        <div className="w-8 h-8 rounded-lg bg-zinc-800 overflow-hidden shrink-0 flex items-center justify-center text-xs">
                                          {song.coverArt ? <img src={song.coverArt} alt={song.title} className="w-full h-full object-cover" referrerPolicy="no-referrer" /> : '🎵'}
                                        </div>
                                        <div className="min-w-0 flex-1">
                                          <p className="text-xs font-bold text-white truncate">{song.title}</p>
                                          <p className="text-[10px] font-mono text-zinc-400">{(song.streams || 0).toLocaleString()} streams</p>
                                        </div>
                                      </button>
                                    );
                                  })}
                                </div>
                              )}
                            </div>

                            <div className="bg-white/[0.02] border border-white/5 rounded-2xl p-4 space-y-3">
                              <h3 className="text-xs font-black uppercase tracking-wider text-white">2. Stage Production Tier</h3>
                              <div className="grid grid-cols-1 gap-2">
                                {Object.values(PRODUCTION_TIERS).map(tier => {
                                  const active = festProductionLevel === tier.id;
                                  const affordable = (artist.stats.money || 0) >= tier.cost;
                                  return (
                                    <button
                                      key={tier.id}
                                      type="button"
                                      onClick={() => setFestProductionLevel(tier.id)}
                                      className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                                        active ? 'bg-amber-500/10 border-amber-400/60' : 'bg-black/35 border-white/5'
                                      }`}
                                    >
                                      <div className="flex items-center justify-between gap-2">
                                        <span className="text-xs font-black text-white">{tier.label}</span>
                                        <span className="text-xs font-mono font-bold text-amber-300">
                                          {tier.cost === 0 ? 'Free' : formatCurrency(tier.cost)}
                                        </span>
                                      </div>
                                      <p className="text-[10px] text-zinc-400 mt-1">{tier.desc}</p>
                                      {!affordable && <p className="text-[10px] text-rose-400 font-bold mt-1">Insufficient balance</p>}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>

                            <div className="bg-white/[0.02] border border-white/5 rounded-2xl p-4 space-y-2.5">
                              <h3 className="text-xs font-black uppercase tracking-wider text-white">3. Surprise Guest (Optional)</h3>
                              <select
                                value={festSurpriseGuest}
                                onChange={e => setFestSurpriseGuest(e.target.value)}
                                className="w-full h-10 px-3 rounded-xl bg-black/60 border border-white/10 text-xs text-white font-medium outline-none focus:border-amber-400"
                              >
                                <option value="">No Surprise Guest (Solo Set)</option>
                                {guestOptions.map(g => (
                                  <option key={g.name} value={g.name}>
                                    {g.name} ({g.genre})
                                  </option>
                                ))}
                              </select>
                            </div>

                            {festErrorMessage && (
                              <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs font-bold">
                                {festErrorMessage}
                              </div>
                            )}

                            <div className="space-y-3 pt-3 border-t border-white/10">
                              <div className="text-xs text-zinc-400 flex items-center justify-between">
                                <span>Cost: <strong className="text-white font-mono">{selectedProdCost === 0 ? '$0' : formatCurrency(selectedProdCost)}</strong></span>
                                <span>Fee: <strong className="text-emerald-400 font-mono">+{formatCurrency(fOffer.fee)}</strong></span>
                              </div>
                              <div className="flex items-center gap-2.5">
                                <button
                                  type="button"
                                  onClick={() => handleDeclineFestivalOffer(selectedEmail.id)}
                                  className="px-4 h-10 rounded-xl bg-white/5 border border-white/10 text-zinc-300 text-xs font-black uppercase cursor-pointer"
                                >
                                  Pass
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleAcceptFestivalOffer(selectedEmail.id, fOffer)}
                                  className="flex-1 h-10 rounded-xl bg-amber-400 hover:bg-amber-300 text-zinc-950 font-black text-xs uppercase tracking-wider cursor-pointer"
                                >
                                  Accept &amp; Announce
                                </button>
                              </div>
                            </div>
                          </div>
                        ) : fOffer.status === 'accepted' || fOffer.status === 'completed' ? (
                          <div className="bg-emerald-500/10 border border-emerald-500/25 rounded-2xl p-4 space-y-1.5">
                            <p className="text-xs font-black text-emerald-300 uppercase">
                              {fOffer.status === 'completed' ? 'Festival Performance Completed' : 'Lineup Confirmed & Announced'}
                            </p>
                            <p className="text-[11px] text-zinc-300 leading-relaxed">
                              Locked in as <strong className="text-white">{fOffer.billingTier}</strong> on {fOffer.stageName} ({fOffer.datesLabel}).
                            </p>
                          </div>
                        ) : (
                          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 text-center">
                            <p className="text-zinc-500 font-black uppercase text-xs">Festival Invitation Passed</p>
                          </div>
                        )}
                      </div>
                    );
                  })()}

                  {/* Success Modal */}
                  {perfSuccessDetails && (
                    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-300">
                      <div className="bg-gradient-to-b from-[#180d1b] to-[#0a070c] border border-rose-500/30 rounded-3xl p-5 max-w-[400px] w-full space-y-4 shadow-2xl relative">
                        <div className="text-center space-y-1.5">
                          <div className="w-12 h-12 rounded-full bg-rose-500/20 border border-rose-500/40 text-rose-400 flex items-center justify-center text-2xl mx-auto mb-2">
                            🏆
                          </div>
                          <span className="text-[9px] font-mono font-bold tracking-widest text-rose-400 bg-rose-500/10 px-2.5 py-0.5 rounded-full uppercase border border-rose-500/20">
                            Telecast Broadcasted Worldwide
                          </span>
                          <h3 className="text-lg font-black text-white tracking-tight">Legendary Live Performance!</h3>
                          <p className="text-xs text-zinc-400 leading-relaxed">
                            Your <strong className="text-white">{perfSuccessDetails.slot}</strong> of <strong className="text-rose-300">&ldquo;{perfSuccessDetails.songs.join(' / ')}&rdquo;</strong> at the {perfSuccessDetails.awardShowName} captivated millions!
                          </p>
                        </div>

                        <div className="bg-black/60 rounded-2xl border border-white/10 overflow-hidden">
                          <div className="aspect-video w-full relative">
                            <img src={perfSuccessDetails.thumbnail} alt="Live Performance" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent flex items-end p-3">
                              <div className="min-w-0">
                                <p className="text-xs font-black text-white truncate">{perfSuccessDetails.videoTitle}</p>
                                <p className="text-[10px] text-zinc-400 font-mono">{perfSuccessDetails.views.toLocaleString()} views • Trending</p>
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2.5 font-mono text-center">
                          <div className="bg-white/[0.02] p-2.5 rounded-xl border border-white/5">
                            <span className="text-[9px] text-zinc-500 uppercase block">Streaming Surge</span>
                            <span className="text-base font-black text-emerald-400">+{perfSuccessDetails.surgePct}%</span>
                          </div>
                          <div className="bg-white/[0.02] p-2.5 rounded-xl border border-white/5">
                            <span className="text-[9px] text-zinc-500 uppercase block">YouTube Views</span>
                            <span className="text-base font-black text-cyan-400">{perfSuccessDetails.views.toLocaleString()}</span>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => setPerfSuccessDetails(null)}
                          className="w-full h-11 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-black text-xs uppercase tracking-wider transition-all cursor-pointer"
                        >
                          Return to Inbox
                        </button>
                      </div>
                    </div>
                  )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
