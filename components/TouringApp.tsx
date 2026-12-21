
import React, { useState, useMemo, useRef, useEffect } from 'react';
import { ArtistProfile, Tour, TourType, TourVenue, VenueSettings, TourShow, Tweet, Genre } from '../types';
import { Icons, TOUR_VENUES, POP_BASE_AVATAR, TOURING_DATA_AVATAR, MONTHS, CHART_DATA_AVATAR, MORGAN_WALLEN_TOUR_POSTER, DEMI_LOVATO_TOUR_POSTER } from '../constants';

interface TouringAppProps {
  artist: ArtistProfile;
  onUpdateArtist: (updated: ArtistProfile) => void;
  onBack: () => void;
}

const CITY_COORDS: Record<string, { x: number; y: number }> = {
  'Seattle, WA': { x: 12, y: 25 },
  'Austin, TX': { x: 18, y: 38 },
  'New York, NY': { x: 25, y: 30 },
  'London, UK': { x: 48, y: 22 },
  'Tokyo, JP': { x: 88, y: 32 },
  'Minneapolis, MN': { x: 20, y: 28 },
  'San Francisco, CA': { x: 10, y: 32 },
  'Amsterdam, NL': { x: 50, y: 22 },
  'Chicago, IL': { x: 22, y: 30 },
  'Paris, FR': { x: 49, y: 26 },
  'East Rutherford, NJ': { x: 25.5, y: 30.5 },
  'Inglewood, CA': { x: 12, y: 38 },
  'Nashville, TN': { x: 22, y: 35 },
  'Washington, DC': { x: 24, y: 32 },
  'Atlanta, GA': { x: 21, y: 38 },
  'Boston, MA': { x: 26, y: 28 },
  'Toronto, ON': { x: 23, y: 28 },
  'Pasadena, CA': { x: 10, y: 39 },
  'Munich, DE': { x: 52, y: 26 },
  'Melbourne, AU': { x: 82, y: 78 },
  'Los Angeles, CA': { x: 11.5, y: 38.5 },
  'Las Vegas, NV': { x: 14, y: 36 },
  'Dallas, TX': { x: 19, y: 39 },
  'Houston, TX': { x: 19.5, y: 41 },
  'Philadelphia, PA': { x: 24.8, y: 30.5 },
  'Berlin, DE': { x: 53, y: 24 },
  'Rome, IT': { x: 53, y: 30 },
  'Madrid, ES': { x: 47, y: 30 },
  'Rio de Janeiro, BR': { x: 33, y: 70 },
  'Seoul, KR': { x: 85, y: 32 },
  'Manchester, UK': { x: 47.5, y: 21 },
  'Dublin, IE': { x: 46, y: 21.5 },
  'Mexico City, MX': { x: 16, y: 46 },
  'Johannesburg, ZA': { x: 55, y: 78 },
  'Miami, FL': { x: 26, y: 44 },
  'Glasgow, UK': { x: 46.5, y: 19 },
  'San Diego, CA': { x: 11, y: 40 },
  'Asbury Park, NJ': { x: 25.4, y: 31 },
  'Anaheim, CA': { x: 11.8, y: 39 },
  'Sheffield, UK': { x: 47.8, y: 21.5 },
  'Tampa, FL': { x: 25, y: 42.5 },
  'Denver, CO': { x: 16.5, y: 32 },
  'St. Louis, MO': { x: 20.5, y: 33 },
  'Columbus, OH': { x: 22.8, y: 31.5 },
  'Vancouver, BC': { x: 11.5, y: 22 },
  'Brisbane, AU': { x: 84.5, y: 74 },
  'Oakland, CA': { x: 10, y: 32 },
  'Morrison, CO': { x: 16.3, y: 32 },
  'Berkeley, CA': { x: 10, y: 31.8 },
  'Brussels, BE': { x: 50.5, y: 23 },
  'Birmingham, UK': { x: 47.5, y: 22.5 },
  'Saitama, JP': { x: 88, y: 31.5 },
  'Stuttgart, DE': { x: 52.5, y: 26.5 },
  'Bronx, NY': { x: 25.2, y: 29.8 },
  'Harrison, NJ': { x: 25.1, y: 30.1 },
  'Santa Clara, CA': { x: 10, y: 32.5 },
  'Buenos Aires, AR': { x: 32.5, y: 72 },
  'Sapporo, JP': { x: 89, y: 28 },
  'Yokohama, JP': { x: 88, y: 32.5 },
  'Barcelona, ES': { x: 48, y: 32 },
  'Milan, IT': { x: 52, y: 29 },
  'Adelaide, AU': { x: 80, y: 78 },
  'Cambridge, UK': { x: 48.2, y: 22.2 }
};

const FAN_REACTIONS = [
  "I'm literally crying, the setlist is perfect! 😭",
  "THE PRODUCTION VALUE IS INSANE. #LiveExperience",
  "If you don't have tickets yet, what are you doing??",
  "The acoustics in this venue are unmatched.",
  "BEST NIGHT OF MY LIFE.",
  "I drove 6 hours for this and it was worth every second.",
  "The light show during the finale... wow.",
  "Sold out crowd but still feels so intimate.",
  "Can we talk about the vocals tonight?? 🎤✨",
  "Merch line is long but I'm getting that limited hoodie!"
];

const TOUR_INCIDENTS = [
  "Bus engine trouble in {city} - delayed 2 hours but the show must go on!",
  "Fan threw a phone on stage in {city} - artist handled it like a pro.",
  "Power surge during the encore in {city} - crowd finished the song a cappella!",
  "Local street food in {city} gave the drummer a stomach ache. Soldiering through.",
  "Spotted a celebrity in the VIP section in {city}!",
  "The {city} crowd set a new record for loudest sing-along this tour.",
  "Artist invited a fan on stage in {city} for a duet. Pure magic.",
  "Heavy rain in {city} but the outdoor crowd didn't care. Legendary energy.",
  "Lost a suitcase in {city} - artist performing in a local thrift store find tonight.",
  "Surprise guest appearance in {city}! The internet is melting down."
];

const TOUR_BUS_NAMES = ["The Silver Bullet", "Midnight Express", "Sonic Sanctuary", "Road Warrior", "Neon Dream", "The Groove Machine"];

const TOUR_CREW_OPTIONS = [
  { id: 'sound_engineer', name: 'Sound Engineer', salary: 3500, desc: 'Optimizes acoustic mix. +8% performance rating and reduces technical show incidents.', icon: 'Wrench' },
  { id: 'lighting_tech', name: 'Lighting Technician', salary: 3000, desc: 'Designs intense laser/pyro timings. +5% ticket sales and +5% attendance.', icon: 'Lightbulb' },
  { id: 'backup_dancers', name: 'Professional Dancers', salary: 8000, desc: 'Choreographs stunning stage routines. +10% attendance and +10% fan satisfaction.', icon: 'Sparkles' },
  { id: 'tour_manager', name: 'Tour Manager', salary: 6000, desc: 'Smooths travel logistics. -50% chance of random tour delays/incidents and +5% tour revenue.', icon: 'Briefcase' }
];

const TOUR_RIDER_OPTIONS = [
  { id: 'base_rider', name: 'Standard snacks & water', costPerVenue: 500, desc: 'Basic hospitality. No bonus effects.', icon: 'Coffee' },
  { id: 'organic_catering', name: 'Premium Organic Catering', costPerVenue: 5000, desc: 'A-grade nutritious food. Restores +15 vocal quality after every show.', icon: 'Apple' },
  { id: 'luxury_diva', name: 'Luxury Diva Rider', costPerVenue: 20000, desc: 'Silk couches, custom flowers, color-sorted candy. Restores +25 vocal quality and boosts performance rating by +10%.', icon: 'Sparkles' }
];

const TouringApp: React.FC<TouringAppProps> = ({ artist, onUpdateArtist, onBack }) => {
  const [view, setView] = useState<'Intro' | 'History' | 'Builder' | 'Console' | 'Supporting'>(
    (artist.morganWallenInvitePending || artist.demiLovatoInvitePending) ? 'Supporting' : (artist.tours?.length ? 'History' : 'Intro')
  );
  const [builderStep, setBuilderStep] = useState<'Logistics' | 'Production' | 'Setlist'>('Logistics');
  const [activeConsoleTour, setActiveConsoleTour] = useState<Tour | null>(null);
  const [expandedShowId, setExpandedShowId] = useState<string | null>(null);

  // Demi Lovato Supporting Act Evaluation
  // "ok so add demis tour It's Not That Deep Tour Start date April 13, 2026 End date May 25, 2026 No. of shows 19 here is its poster ... and this is a pop singer only who opens so demi ask pop singers only to open and she asks 3 months before tour starts ok only do this do nothing else"
  const isPopArtist = (artist.mainGenre as any) === Genre.POP ||
    (artist.mainGenre as any) === 'Pop' ||
    String(artist.mainGenre || '').toLowerCase().includes('pop') ||
    (artist.songs || []).some(s => (s.genre as any) === Genre.POP || String(s.genre || '').toLowerCase().includes('pop')) ||
    Boolean(artist.groupMembers && artist.groupMembers.some(m => (m.role || '').toLowerCase().includes('pop')));

  const isThreeMonthsBeforeDemiTour = useMemo(() => {
    return (artist.currentYear > 2026) ||
      (artist.currentYear === 2026 && (artist.currentMonth > 0 || (artist.currentMonth === 0 && artist.currentDay >= 13)));
  }, [artist.currentYear, artist.currentMonth, artist.currentDay]);

  // Morgan Wallen Supporting Act Evaluation
  // "he ask only country artist to open for him and you need at least 1 song and if you do the tour chart data post his touring poster and ur profile pic saying how ur opening for him and you only get asked to 1x and he ask after you released a song and its a full 10 months old."
  const isCountryArtist = (artist.mainGenre as any) === Genre.COUNTRY ||
    (artist.mainGenre as any) === 'Country' ||
    String(artist.mainGenre || '').toLowerCase().includes('country') ||
    (artist.songs || []).some(s => (s.genre as any) === Genre.COUNTRY || String(s.genre || '').toLowerCase().includes('country')) ||
    Boolean(artist.groupMembers && artist.groupMembers.some(m => (m.role || '').toLowerCase().includes('country')));

  const releasedTracks = useMemo(() => 
    (artist.songs || []).filter(s => s.status === 'Released'),
    [artist.songs]
  );

  const tenMonthSong = useMemo(() => {
    return releasedTracks.find(s => {
      if (!s.releaseDate) return false;
      const songDays = (s.releaseDate.year * 365) + (s.releaseDate.month * 30) + s.releaseDate.day;
      const currentDays = (artist.currentYear * 365) + (artist.currentMonth * 30) + artist.currentDay;
      return (currentDays - songDays) >= 300;
    });
  }, [releasedTracks, artist.currentYear, artist.currentMonth, artist.currentDay]);

  useEffect(() => {
    if (!artist.demiLovatoOfferReceived && isPopArtist && releasedTracks.length >= 1 && isThreeMonthsBeforeDemiTour) {
      onUpdateArtist({
        ...artist,
        demiLovatoOfferReceived: true,
        demiLovatoInvitePending: true
      });
      setView('Supporting');
    }
  }, [artist.demiLovatoOfferReceived, isPopArtist, releasedTracks.length, isThreeMonthsBeforeDemiTour]);

  useEffect(() => {
    if (!artist.morganWallenOfferReceived && isCountryArtist && releasedTracks.length >= 1 && tenMonthSong) {
      onUpdateArtist({
        ...artist,
        morganWallenOfferReceived: true,
        morganWallenInvitePending: true
      });
      setView('Supporting');
    }
  }, [artist.morganWallenOfferReceived, isCountryArtist, releasedTracks.length, tenMonthSong]);

  const handleAcceptDemiLovato = () => {
    const artistHandle = (artist.name || '').replace(/\s+/g, '');
    const newTweet: Tweet = {
      id: `chartdata-demi-open-${Date.now()}`,
      authorHandle: 'chartdata',
      authorName: 'chart data',
      authorAvatar: CHART_DATA_AVATAR,
      content: `.@${artistHandle} will officially join @ddlovato as direct support on her 'It's Not That Deep Tour'.\n\nThe 19-date arena run kicks off April 13, 2026 through May 25, 2026.`,
      timestamp: 'Just now',
      likes: 92400,
      retweets: 15800,
      replies: 3410,
      views: 2150000,
      isVerified: true,
      media: [
        DEMI_LOVATO_TOUR_POSTER,
        artist.profilePic
      ]
    };

    const demiTour: Tour = {
      id: `tour-demi-support-${Date.now()}`,
      name: "It's Not That Deep Tour (Opening for Demi Lovato)",
      type: TourType.ARENA_TOUR,
      venues: [],
      shows: [],
      nightsPerShow: 1,
      numShows: 19,
      status: 'Completed',
      totalCost: 0,
      projectedRevenue: 450000,
      actualRevenue: 450000,
      attendancePct: 100,
      startDate: { day: 13, month: 3, year: 2026 },
      endDate: { day: 25, month: 4, year: 2026 },
      poster: DEMI_LOVATO_TOUR_POSTER,
      setlistStrategy: 'The Hits'
    };

    const updatedBoosts = [
      ...(artist.activeBoosts || []),
      {
        id: `demi-support-boost-${Date.now()}`,
        multiplier: 1.30,
        daysLeft: 30,
        type: 'Pop' as any,
        label: "It's Not That Deep Tour Support"
      }
    ];

    onUpdateArtist({
      ...artist,
      demiLovatoInvitePending: false,
      openedForDemiLovato: true,
      stats: {
        ...artist.stats,
        money: artist.stats.money + 450000,
        followers: artist.stats.followers + 200000
      },
      tours: [demiTour, ...(artist.tours || [])],
      tweets: [newTweet, ...(artist.tweets || [])],
      activeBoosts: updatedBoosts
    });
  };

  const handleDeclineDemiLovato = () => {
    onUpdateArtist({
      ...artist,
      demiLovatoInvitePending: false,
      demiLovatoOfferDeclined: true
    });
  };

  const handleAcceptMorganWallen = () => {
    const artistHandle = (artist.name || '').replace(/\s+/g, '');
    const newTweet: Tweet = {
      id: `chartdata-mw-open-${Date.now()}`,
      authorHandle: 'chartdata',
      authorName: 'chart data',
      authorAvatar: CHART_DATA_AVATAR,
      content: `.@${artistHandle} will officially join @MorganWallen as the direct supporting act on his record-breaking 'One Night At A Time Tour'.\n\nShows kick off across major stadiums and arenas.`,
      timestamp: 'Just now',
      likes: 85200,
      retweets: 12400,
      replies: 2150,
      views: 1680000,
      isVerified: true,
      media: [
        MORGAN_WALLEN_TOUR_POSTER,
        artist.profilePic
      ]
    };

    const mwTour: Tour = {
      id: `tour-mw-support-${Date.now()}`,
      name: "One Night At A Time Tour (Opening for Morgan Wallen)",
      type: TourType.STADIUM_TOUR,
      venues: [],
      shows: [],
      nightsPerShow: 1,
      numShows: 24,
      status: 'Completed',
      totalCost: 0,
      projectedRevenue: 500000,
      actualRevenue: 500000,
      attendancePct: 100,
      startDate: { day: artist.currentDay, month: artist.currentMonth, year: artist.currentYear },
      poster: MORGAN_WALLEN_TOUR_POSTER,
      setlistStrategy: 'The Hits'
    };

    const updatedBoosts = [
      ...(artist.activeBoosts || []),
      {
        id: `mw-support-boost-${Date.now()}`,
        multiplier: 1.30,
        daysLeft: 30,
        type: 'Country' as any,
        label: 'One Night At A Time Tour Support'
      }
    ];

    onUpdateArtist({
      ...artist,
      morganWallenInvitePending: false,
      openedForMorganWallen: true,
      stats: {
        ...artist.stats,
        money: artist.stats.money + 500000,
        followers: artist.stats.followers + 250000
      },
      tours: [mwTour, ...(artist.tours || [])],
      tweets: [newTweet, ...(artist.tweets || [])],
      activeBoosts: updatedBoosts
    });
  };

  const handleDeclineMorganWallen = () => {
    onUpdateArtist({
      ...artist,
      morganWallenInvitePending: false,
      morganWallenOfferDeclined: true
    });
  };

  useEffect(() => {
    if (artist.tours && !activeConsoleTour) {
      const active = artist.tours.find(t => t.status === 'Active');
      if (active) setActiveConsoleTour(active);
    }
  }, [artist.tours, activeConsoleTour]);
  const [isPerforming, setIsPerforming] = useState(false);
  const [performanceShow, setPerformanceShow] = useState<TourShow | null>(null);
  const [performanceSongIdx, setPerformanceSongIdx] = useState(0);
  const [tourName, setTourName] = useState(`${artist.name}: THE LIVE ODYSSEY`);
  const [selectedCrew, setSelectedCrew] = useState<string[]>([]);
  const [selectedRider, setSelectedRider] = useState<string>('base_rider');
  const [selectedBus, setSelectedBus] = useState<string>('Standard Van');
  const [selectedBand, setSelectedBand] = useState<string>('Backing Tracks');
  const [selectedStageProduction, setSelectedStageProduction] = useState<string>('Basic Lighting');
  const [selectedType, setSelectedType] = useState<TourType>(TourType.BARS_CLUBS);
  const [selectedVenues, setSelectedVenues] = useState<TourVenue[]>([]);
  const [venueSettings, setVenueSettings] = useState<Record<string, VenueSettings>>({});
  const [selectedSongs, setSelectedSongs] = useState<string[]>([]);
  const [setlistStrategy, setSetlistStrategy] = useState<'The Hits' | 'Deep Cuts' | 'Viral Moments'>('The Hits');
  const [isBooking, setIsBooking] = useState(false);
  const [tourPoster, setTourPoster] = useState<string | null>(null);
  const [preSaleDuration, setPreSaleDuration] = useState(30);
  const [selectedHistoryTour, setSelectedHistoryTour] = useState<Tour | null>(null);
  const [tourIncidents, setTourIncidents] = useState<string[]>([]);
  const [busName] = useState(TOUR_BUS_NAMES[Math.floor(Math.random() * TOUR_BUS_NAMES.length)]);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const posterInputRef = useRef<HTMLInputElement>(null);

  const releasedSongs = useMemo(() => 
    (artist.songs || []).filter(s => s.status === 'Released').sort((a, b) => b.streams - a.streams),
    [artist.songs]
  );

  const hitsThreshold = Math.floor(releasedSongs.length * 0.2);
  const deepCutsThreshold = Math.floor(releasedSongs.length * 0.5);

  const setlistStats = useMemo(() => {
    const hits = selectedSongs.filter(id => {
      const idx = releasedSongs.findIndex(s => s.id === id);
      return idx !== -1 && idx <= hitsThreshold;
    }).length;

    const deepCuts = selectedSongs.filter(id => {
      const idx = releasedSongs.findIndex(s => s.id === id);
      return idx !== -1 && idx >= deepCutsThreshold;
    }).length;

    const others = selectedSongs.length - hits - deepCuts;

    return { hits, deepCuts, others };
  }, [selectedSongs, releasedSongs, hitsThreshold, deepCutsThreshold]);

  const formatCurrency = (num: number) => `$${(num || 0).toLocaleString()}`;

  const availableVenues = useMemo(() => TOUR_VENUES[selectedType], [selectedType]);

  const getNextDate = (date: { day: number; month: number; year: number }) => {
    const y = date?.year || 2026;
    const m = date?.month ?? 0;
    const day = (date?.day || 1) + 1;
    const d = new Date(y, m, day);
    return { day: isNaN(d.getDate()) ? 1 : d.getDate(), month: isNaN(d.getMonth()) ? 0 : d.getMonth(), year: isNaN(d.getFullYear()) ? 2026 : d.getFullYear() };
  };

  const getFutureDate = (date: { day: number; month: number; year: number }, days: number) => {
    const y = date?.year || 2026;
    const m = date?.month ?? 0;
    const day = (date?.day || 1) + days;
    const d = new Date(y, m, day);
    return { day: isNaN(d.getDate()) ? 1 : d.getDate(), month: isNaN(d.getMonth()) ? 0 : d.getMonth(), year: isNaN(d.getFullYear()) ? 2026 : d.getFullYear() };
  };

  const handleToggleVenue = (venue: TourVenue) => {
    if (selectedVenues.some(v => v.id === venue.id)) {
      setSelectedVenues(selectedVenues.filter(v => v.id !== venue.id));
      const newSettings = { ...venueSettings };
      delete newSettings[venue.id];
      setVenueSettings(newSettings);
    } else {
      setSelectedVenues([...selectedVenues, venue]);
      const defaultPrices: Record<string, number> = {};
      const basePrice = selectedType === TourType.STADIUM_TOUR ? 150 : selectedType === TourType.ARENA_TOUR ? 110 : 65;
      venue.tiers?.forEach((t, i) => {
        defaultPrices[t.name] = basePrice + (i * 45);
      });
      
      // Auto-schedule based on the last selected venue or current date + presale
      let nextStartDate = getFutureDate({ day: artist.currentDay, month: artist.currentMonth, year: artist.currentYear }, preSaleDuration);
      if (selectedVenues.length > 0) {
        const lastVenueId = selectedVenues[selectedVenues.length - 1].id;
        const lastSettings = venueSettings[lastVenueId];
        if (lastSettings) {
           nextStartDate = getFutureDate(lastSettings.startDate, lastSettings.nights + 2); // 2 days travel time
        }
      }

      setVenueSettings({
        ...venueSettings,
        [venue.id]: { 
          nights: 1, 
          prices: defaultPrices,
          startDate: nextStartDate
        }
      });
    }
  };

  const updateVenueNights = (id: string, nights: number) => {
    setVenueSettings({ ...venueSettings, [id]: { ...venueSettings[id], nights } });
  };

  const updateVenueDate = (id: string, field: 'day' | 'month' | 'year', value: number) => {
    setVenueSettings({ ...venueSettings, [id]: { ...venueSettings[id], startDate: { ...venueSettings[id].startDate, [field]: value } } });
  };

  const updateVenuePrice = (id: string, tierName: string, price: number) => {
    setVenueSettings({ ...venueSettings, [id]: { ...venueSettings[id], prices: { ...venueSettings[id].prices, [tierName]: price } } });
  };

  const totalCapacity = useMemo(() => {
    return selectedVenues.reduce((sum, v) => sum + (v.capacity * (venueSettings[v.id]?.nights || 1)), 0);
  }, [selectedVenues, venueSettings]);

  const tourBusCost = useMemo(() => {
    if (selectedBus === 'Deluxe Tour Coach') return 25000;
    if (selectedBus === 'Ultra-Luxury Suite Bus') return 80000;
    return 2000;
  }, [selectedBus]);

  const backingBandCost = useMemo(() => {
    if (selectedBand === 'Session Musicians') return 15000;
    if (selectedBand === 'Elite Touring Band') return 50000;
    if (selectedBand === 'Grammy-Nominated Band') return 150000;
    return 0;
  }, [selectedBand]);

  const stageProdCost = useMemo(() => {
    if (selectedStageProduction === 'Advanced Lasers & Pyro') return 50000;
    if (selectedStageProduction === 'High-Tech LED Stage') return 120000;
    if (selectedStageProduction === '3D Holograms & Flying Rig') return 300000;
    return 10000;
  }, [selectedStageProduction]);

  const riderCost = useMemo(() => {
    const riderItem = TOUR_RIDER_OPTIONS.find(r => r.id === selectedRider);
    return (riderItem?.costPerVenue || 0) * selectedVenues.length;
  }, [selectedRider, selectedVenues]);

  const totalCost = useMemo(() => {
    const baseVenueCost = selectedVenues.reduce((sum, v) => sum + (v.cost * (venueSettings[v.id]?.nights || 1)), 0);
    let venueLogisticsRate = 1200;
    if (selectedType === TourType.MINI_TOUR) venueLogisticsRate = 2200;
    else if (selectedType === TourType.THEATER_TOUR) venueLogisticsRate = 4000;
    else if (selectedType === TourType.ARENA_TOUR) venueLogisticsRate = 8000;
    else if (selectedType === TourType.STADIUM_TOUR) venueLogisticsRate = 16000;

    return baseVenueCost + (selectedVenues.length * venueLogisticsRate) + tourBusCost + backingBandCost + stageProdCost + riderCost;
  }, [selectedVenues, venueSettings, tourBusCost, backingBandCost, stageProdCost, riderCost, selectedType]);

  const projectedRevenue = useMemo(() => {
    let maxPrice = 0;
    selectedVenues.forEach(v => {
      const settings = venueSettings[v.id];
      if (settings && settings.prices) {
        Object.values(settings.prices).forEach(p => {
          if (p > maxPrice) maxPrice = p;
        });
      }
    });

    let limit = 10000;
    if (selectedType === TourType.BARS_CLUBS) limit = 350;
    else if (selectedType === TourType.MINI_TOUR) limit = 550;
    else if (selectedType === TourType.THEATER_TOUR) limit = 850;
    else if (selectedType === TourType.ARENA_TOUR) limit = 1500;
    else if (selectedType === TourType.STADIUM_TOUR) limit = 3000;

    let priceMultiplier = 1.0;
    if (maxPrice > 10000 || maxPrice > limit) {
      priceMultiplier = 0;
    } else if (maxPrice > 0) {
      const ratio = maxPrice / limit;
      priceMultiplier = Math.pow(Math.max(0, 1 - (ratio * 0.75)), 1.2);
    }

    let crewRevBonus = 1.0;
    if (selectedCrew.includes('lighting_tech')) crewRevBonus += 0.05;
    if (selectedCrew.includes('backup_dancers')) crewRevBonus += 0.10;
    if (selectedCrew.includes('tour_manager')) crewRevBonus += 0.05;

    return selectedVenues.reduce((sum, v) => {
      const settings = venueSettings[v.id];
      if (!settings) return sum;
      let venueRev = 0;
      v.tiers?.forEach(t => {
        venueRev += t.capacity * (settings.prices[t.name] || 50) * settings.nights;
      });
      return sum + Math.floor(venueRev * priceMultiplier * crewRevBonus);
    }, 0);
  }, [selectedVenues, venueSettings, selectedType, selectedCrew]);

  const handleLaunchTour = () => {
    if (artist.activeFilmShoot && artist.activeFilmShoot.daysRemaining > 0) {
      alert(`You are currently in the middle of shooting "${artist.activeFilmShoot.movieTitle}" in Hollywood! You cannot tour until the film wraps.`);
      return;
    }
    if (selectedVenues.length === 0) return;
    if (artist.stats.money < totalCost) {
      alert("Insufficient operational budget. Secure more funds via distribution or merch.");
      return;
    }

    // Overlap check
    const occupiedDates = new Set<string>();
    for (const vId of Object.keys(venueSettings)) {
      const s = venueSettings[vId];
      for (let i = 0; i < s.nights; i++) {
        const sYear = s.startDate?.year || 2026;
        const sMonth = s.startDate?.month ?? 0;
        const sDay = (s.startDate?.day || 1) + i;
        const d = new Date(sYear, sMonth, sDay);
        const dateStr = isNaN(d.getTime()) ? `Date-${i}` : d.toDateString();
        if (occupiedDates.has(dateStr)) {
          alert(`Schedule Conflict: Multiple shows on ${dateStr}. Logistics only support one venue per night.`);
          return;
        }
        occupiedDates.add(dateStr);
      }
    }

    setIsBooking(true);
    setTimeout(() => {
      // Touring Demand: Combined listener and follower drawing power
      // Mid-tier artists (500k - 5M monthly listeners) have strong ticket-buying listener power
      const effectiveTouringFans = (artist.stats.followers || 0) * 0.65 + (artist.stats.monthlyListeners || 0) * 0.35;
      const demandScore = (effectiveTouringFans / (totalCapacity + 1)) * 160;
      let attendancePct = Math.min(100, Math.floor(demandScore + 20 + Math.random() * 20));
      
      let maxPrice = 0;
      selectedVenues.forEach(v => {
        const settings = venueSettings[v.id];
        if (settings && settings.prices) {
          Object.values(settings.prices).forEach(p => {
            if (p > maxPrice) maxPrice = p;
          });
        }
      });

      let limit = 10000;
      if (selectedType === TourType.BARS_CLUBS) limit = 350;
      else if (selectedType === TourType.MINI_TOUR) limit = 550;
      else if (selectedType === TourType.THEATER_TOUR) limit = 850;
      else if (selectedType === TourType.ARENA_TOUR) limit = 1500;
      else if (selectedType === TourType.STADIUM_TOUR) limit = 3000;

      if (maxPrice > 10000 || maxPrice > limit) {
        attendancePct = 0;
      } else if (maxPrice > 0) {
        const ratio = maxPrice / limit;
        const priceMultiplier = Math.pow(Math.max(0, 1 - (ratio * 0.75)), 1.2);
        attendancePct = Math.floor(attendancePct * priceMultiplier);
      }
      
      let crewAttendanceBonus = 0;
      if (selectedCrew.includes('lighting_tech')) crewAttendanceBonus += 5;
      if (selectedCrew.includes('backup_dancers')) crewAttendanceBonus += 10;
      attendancePct = Math.min(100, attendancePct + crewAttendanceBonus);

      // Setlist Impact
      const totalSongs = selectedSongs.length || 1;
      const hitsRatio = setlistStats.hits / totalSongs;
      const deepCutsRatio = setlistStats.deepCuts / totalSongs;
      
      const satisfactionGain = Math.floor(hitsRatio * 20 + 5); // Hits keep casuals happy
      const loyaltyGain = Math.floor(deepCutsRatio * 30 + 5); // Deep cuts build loyalty

       const shows: TourShow[] = [];
      let prevCity: string | null = null;
      let prevShowDate: { day: number; month: number; year: number } | null = null;

      selectedVenues.forEach(venue => {
        const settings = venueSettings[venue.id];
        let currentDate = { ...settings.startDate };
        for (let i = 0; i < settings.nights; i++) {
          const showDate = { ...currentDate };
          
          let showRevenue = 0;
          venue.tiers?.forEach(t => {
            showRevenue += t.capacity * (settings.prices[t.name] || 50) * (attendancePct / 100);
          });

          // Calculate travel distance
          let distance = 0;
          if (prevCity) {
            const coordA = CITY_COORDS[prevCity];
            const coordB = CITY_COORDS[venue.city];
            if (coordA && coordB) {
              const dx = coordA.x - coordB.x;
              const dy = coordA.y - coordB.y;
              distance = Math.floor(Math.sqrt(dx * dx + dy * dy) * 110);
            } else {
              distance = 180;
            }
          } else {
            distance = 0; // First show has zero travel distance
          }

          // Calculate rest days
          let restDays = 0;
          if (prevShowDate && showDate) {
            const d1 = new Date(prevShowDate.year || 2026, prevShowDate.month ?? 0, prevShowDate.day || 1);
            const d2 = new Date(showDate.year || 2026, showDate.month ?? 0, showDate.day || 1);
            const diffTime = (d2.getTime() || 0) - (d1.getTime() || 0);
            restDays = Math.max(0, Math.ceil(diffTime / (1000 * 60 * 60 * 24)) - 1);
          }

          // Travel fatigue calculation
          let fatigueRating: 'None' | 'Mild' | 'High' | 'Severe' = 'None';
          if (distance > 600 && restDays === 0) fatigueRating = 'Severe';
          else if (distance > 300 && restDays === 0) fatigueRating = 'High';
          else if (distance > 120 && restDays === 0) fatigueRating = 'Mild';
          else if (distance > 600 && restDays === 1) fatigueRating = 'High';
          else if (distance > 300 && restDays === 1) fatigueRating = 'Mild';

          // Boxscore deductions
          const ticketGross = Math.floor(showRevenue);
          const attendanceVal = Math.floor(venue.capacity * (attendancePct / 100));
          const merchGross = Math.floor(attendanceVal * (5 + Math.random() * 5));
          const venueMerchCut = Math.floor(merchGross * 0.20);
          const promoterCut = Math.floor(ticketGross * 0.12);
          
          let productionCosts = Math.min(Math.floor(venue.capacity * 2.2), 2500);
          if (selectedType === TourType.MINI_TOUR) productionCosts = Math.min(Math.floor(venue.capacity * 2.5), 3500);
          else if (selectedType === TourType.THEATER_TOUR) productionCosts = Math.min(Math.floor(venue.capacity * 3.0), 6500);
          else if (selectedType === TourType.ARENA_TOUR) productionCosts = Math.min(Math.floor(venue.capacity * 3.5), 25000);
          else if (selectedType === TourType.STADIUM_TOUR) productionCosts = Math.min(Math.floor(venue.capacity * 4.0), 75000);

          const taxDeductions = Math.floor((ticketGross + merchGross) * 0.08);
          const netShowProfit = ticketGross + (merchGross - venueMerchCut) - promoterCut - productionCosts - taxDeductions;

          let finalPerformanceRating = Math.floor(70 + Math.random() * 30);
          if (selectedCrew.includes('sound_engineer')) finalPerformanceRating += 8;
          if (selectedRider === 'luxury_diva') finalPerformanceRating += 8;
          finalPerformanceRating = Math.min(100, finalPerformanceRating);

          let finalSatisfactionGain = satisfactionGain;
          let finalLoyaltyGain = loyaltyGain;
          if (selectedCrew.includes('backup_dancers')) {
            finalSatisfactionGain += 10;
            finalLoyaltyGain += 5;
          }

          shows.push({
            id: Math.random().toString(36).substring(2, 11) + Date.now().toString(36),
            venueId: venue.id,
            venueName: venue.name,
            city: venue.city,
            date: showDate,
            status: 'Upcoming' as const,
            revenue: Math.floor(netShowProfit), // Revenue is actual net profit added to bankroll
            attendance: attendanceVal,
            capacity: venue.capacity,
            isPreSaleActive: false,
            preSaleSoldOut: false,
            preSaleRevenue: 0,
            performanceRating: finalPerformanceRating,
            loyaltyGain: finalLoyaltyGain,
            satisfactionGain: finalSatisfactionGain,
            completedPressRuns: [],
            // Realism fields:
            merchGross,
            venueMerchCut,
            promoterCut,
            productionCosts,
            taxDeductions,
            ticketGross,
            travelDistance: distance,
            travelFatigueRating: fatigueRating,
            restDays
          });

          // Set trackers for next show
          prevCity = venue.city;
          prevShowDate = { ...showDate };

          // Increment date correctly for next night
          currentDate = getNextDate(currentDate);
        }
      });

      const newTour: Tour = {
        id: Math.random().toString(36).substring(2, 11) + Date.now().toString(36),
        name: tourName,
        type: selectedType,
        venues: selectedVenues,
        venueSettings: { ...venueSettings },
        shows,
        nightsPerShow: 1,
        numShows: shows.length,
        status: 'Active',
        totalCost,
        projectedRevenue,
        startDate: venueSettings[selectedVenues[0].id].startDate,
        poster: tourPoster,
        attendancePct,
        actualRevenue: 0, // Will be added day by day
        preSaleDuration,
        setlist: selectedSongs,
        tourBus: selectedBus,
        backingBand: selectedBand,
        stageProduction: selectedStageProduction,
        hiredCrew: selectedCrew,
        riderTier: selectedRider
      };

      const tweet: any = {
        id: `tour-${Date.now()}`,
        authorHandle: 'popbase',
        authorName: 'Pop Base',
        authorAvatar: POP_BASE_AVATAR,
        content: `TOUR ALERT: ${artist.name} has just launched “${tourName}”! 🎫🌏\n\nThe tour covers ${selectedVenues.length} cities worldwide. Tickets available now!`,
        timestamp: 'Just now',
        likes: Math.floor(artist.stats.followers / 10 + 20000),
        retweets: Math.floor(artist.stats.followers / 40 + 5000),
        views: artist.stats.followers * 10,
        isVerified: true,
        media: tourPoster || artist.profilePic,
        headerMedia: artist.headerPic || "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=1500&auto=format&fit=crop&q=80"
      };

      const touringDataTweet: any = {
        id: `tour-data-ann-${Date.now()}`,
        authorHandle: 'touringdata',
        authorName: 'Touring Data',
        authorAvatar: TOURING_DATA_AVATAR,
        content: `${artist.name} announces “${tourName}”. The tour is scheduled to play ${shows.length} shows, starting ${MONTHS[venueSettings[selectedVenues[0].id].startDate.month]} ${venueSettings[selectedVenues[0].id].startDate.day}.`,
        timestamp: 'Just now',
        likes: Math.floor(artist.stats.followers / 100 + 1200),
        retweets: Math.floor(artist.stats.followers / 500 + 300),
        views: artist.stats.followers * 2,
        isVerified: true,
        media: tourPoster || artist.profilePic,
        headerMedia: artist.headerPic || "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=1500&auto=format&fit=crop&q=80"
      };

      onUpdateArtist({
        ...artist,
        tours: [newTour, ...(artist.tours || [])],
        tweets: [touringDataTweet, tweet, ...(artist.tweets || [])],
        stats: {
          ...artist.stats,
          money: artist.stats.money - totalCost, // Only subtract cost, revenue comes later
          followers: artist.stats.followers + Math.floor(totalCapacity * (attendancePct / 100) * 0.08)
        }
      });

      setIsBooking(false);
      setActiveConsoleTour(newTour);
      setView('Console'); // Go to console after launch
      setSelectedVenues([]);
      setVenueSettings({});
      setSelectedCrew([]);
      setSelectedRider('base_rider');
    }, 2000);
  };

  const handleAddShowToActiveTour = (venue: TourVenue) => {
    if (!activeConsoleTour) return;
    
    const lastShow = activeConsoleTour.shows[activeConsoleTour.shows.length - 1];
    const newDate = getNextDate(lastShow.date);

    const attendancePct = activeConsoleTour.attendancePct || 80;
    let showRevenue = 0;
    venue.tiers?.forEach(t => {
      showRevenue += t.capacity * 50 * (attendancePct / 100);
    });

    const newShow: TourShow = {
      id: Math.random().toString(36).substring(2, 11) + Date.now().toString(36),
      venueId: venue.id,
      venueName: venue.name,
      city: venue.city,
      date: newDate,
      status: 'Upcoming' as const,
      revenue: Math.floor(showRevenue),
      attendance: Math.floor(venue.capacity * (attendancePct / 100)),
      capacity: venue.capacity,
      isPreSaleActive: false,
      preSaleSoldOut: false,
      preSaleRevenue: 0
    };

    const updatedTour = {
      ...activeConsoleTour,
      shows: [...activeConsoleTour.shows, newShow],
      numShows: activeConsoleTour.shows.length + 1,
      projectedRevenue: activeConsoleTour.projectedRevenue + showRevenue,
      totalCost: activeConsoleTour.totalCost + (venue.cost || 5000)
    };

    onUpdateArtist({
      ...artist,
      tours: artist.tours.map(t => t.id === updatedTour.id ? updatedTour : t),
      stats: {
        ...artist.stats,
        money: artist.stats.money - (venue.cost || 5000)
      }
    });
    setActiveConsoleTour(updatedTour);
  };

  const handlePressRun = (showId: string, type: 'radio' | 'meet') => {
    if (!activeConsoleTour) return;

    const cost = type === 'radio' ? 3000 : 8000;
    const multiplier = type === 'radio' ? 1.15 : 1.35;

    if (artist.stats.money < cost) {
      alert("Insufficient funds for this press run!");
      return;
    }

    // Update the specific show inside the active tour
    const updatedShows = activeConsoleTour.shows.map(s => {
      if (s.id === showId) {
        const completed = [...(s.completedPressRuns || []), type];
        const newAttendance = Math.min(s.capacity, Math.floor(s.attendance * multiplier));
        const newRevenue = Math.floor(s.revenue * multiplier);
        return {
          ...s,
          completedPressRuns: completed,
          attendance: newAttendance,
          revenue: newRevenue
        };
      }
      return s;
    });

    const updatedTour = {
      ...activeConsoleTour,
      shows: updatedShows
    };

    const pressTweet: any = {
      id: `press-run-${Date.now()}`,
      authorHandle: 'popbase',
      authorName: 'Pop Base',
      authorAvatar: POP_BASE_AVATAR,
      content: type === 'radio' 
        ? `📻 LOCAL RADIO ALERT: ${artist.name} just took over the morning show in ${activeConsoleTour.shows.find(s => s.id === showId)?.city}! Ticket demand is spiking! 📈🎫`
        : `⚡ POP-UP CHAOS: Hundreds of fans are lining up in ${activeConsoleTour.shows.find(s => s.id === showId)?.city} after ${artist.name} announced a surprise meet-and-greet! 😭💖`,
      timestamp: 'Just now',
      likes: Math.floor(artist.stats.followers / 200 + 1500),
      retweets: Math.floor(artist.stats.followers / 600 + 400),
      views: artist.stats.followers * 3,
      isVerified: true,
      media: activeConsoleTour.poster || artist.profilePic,
      headerMedia: artist.headerPic || "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=1500&auto=format&fit=crop&q=80"
    };

    onUpdateArtist({
      ...artist,
      energy: 100,
      tours: artist.tours.map(t => t.id === updatedTour.id ? updatedTour : t),
      tweets: [pressTweet, ...(artist.tweets || [])],
      stats: {
        ...artist.stats,
        money: artist.stats.money - cost
      }
    });

    setActiveConsoleTour(updatedTour);
  };

  const handleStartShow = (show: TourShow) => {
    setPerformanceShow(show);
    setIsPerforming(true);
    setPerformanceSongIdx(0);
    
    // Add a random incident for flavor
    if (Math.random() > 0.5) {
      const incident = TOUR_INCIDENTS[Math.floor(Math.random() * TOUR_INCIDENTS.length)].replace('{city}', show.city);
      setTourIncidents(prev => [incident, ...prev].slice(0, 5));
    }

    // Simulate show progress
    const tour = activeConsoleTour;
    if (!tour || !tour.setlist) return;
    
    const interval = setInterval(() => {
      setPerformanceSongIdx(prev => {
        if (prev >= (tour.setlist?.length || 0) - 1) {
          clearInterval(interval);
          setTimeout(() => {
            setIsPerforming(false);
            setPerformanceShow(null);

            // Calculate Crew salaries paid
            const crewSalaries = (tour.hiredCrew || []).reduce((sum, cId) => {
              const crewItem = TOUR_CREW_OPTIONS.find(c => c.id === cId);
              return sum + (crewItem?.salary || 0);
            }, 0);

            // Rider Vocal health effects
            let vocalGain = 0;
            if (tour.riderTier === 'organic_catering') {
              vocalGain = 10;
            } else if (tour.riderTier === 'luxury_diva') {
              vocalGain = 15;
            }

            // Normal show decay influenced by tour bus
            let decayMultiplier = 1.0;
            let recoveryBonus = 0;
            if (tour.tourBus === 'Deluxe Tour Coach') {
              decayMultiplier = 0.7;
              recoveryBonus = 15;
            } else if (tour.tourBus === 'Ultra-Luxury Suite Bus') {
              decayMultiplier = 0.4;
              recoveryBonus = 30;
            }

            // Travel fatigue and vocal wear calculation based on physical routing
            let fatigueVocalDecay = 0;
            let performancePenalty = 0;

            if (show.travelFatigueRating === 'Severe') {
              fatigueVocalDecay = 18;
              performancePenalty = 22;
            } else if (show.travelFatigueRating === 'High') {
              fatigueVocalDecay = 8;
              performancePenalty = 12;
            } else if (show.travelFatigueRating === 'Mild') {
              fatigueVocalDecay = 3;
              performancePenalty = 5;
            }

            const baseVocalDecay = Math.floor((10 + Math.random() * 10) * decayMultiplier) + fatigueVocalDecay;

            const netVocalChange = -baseVocalDecay + vocalGain + Math.floor(recoveryBonus * 0.3);

            const finalEnergy = 100;
            const finalVocalHealth = Math.max(0, Math.min(100, (artist.vocalHealth ?? 100) + netVocalChange));

            const finalPerformanceRating = Math.max(35, Math.min(100, (show.performanceRating || 80) - performancePenalty));

            // Mark show as completed and update artist stats
            const updatedShows = tour.shows.map(s => s.id === show.id ? { 
              ...s, 
              status: 'Completed' as const, 
              reportPosted: true,
              performanceRating: finalPerformanceRating,
              vocalHealthOnShow: finalVocalHealth,
              energyOnShow: finalEnergy
            } : s);

            const completedShows = updatedShows.filter(s => s.status === 'Completed');
            const avgAttendance = completedShows.length > 0 
              ? Math.floor(completedShows.reduce((acc, s) => acc + (s.attendance / s.capacity) * 100, 0) / completedShows.length)
              : 0;
            
            const isTourFinished = completedShows.length === updatedShows.length;

            const updatedTour = { 
              ...tour, 
              shows: updatedShows, 
              actualRevenue: (tour.actualRevenue || 0) + show.revenue,
              attendancePct: avgAttendance,
              status: isTourFinished ? 'Completed' as const : tour.status
            };

            const showTweet: any = {
              id: `tour-data-show-${Date.now()}`,
              authorHandle: 'touringdata',
              authorName: 'Touring Data',
              authorAvatar: TOURING_DATA_AVATAR,
              content: `${artist.name}, “${tour.name}”\n${show.venueName}, ${show.city}: ${formatCurrency(show.revenue)} (${(show.attendance || 0).toLocaleString()} / ${(show.capacity || 0).toLocaleString()})\n\nTotal Gross: ${formatCurrency(updatedTour.actualRevenue)} (${completedShows.length} shows)`,
              timestamp: 'Just now',
              likes: Math.floor(artist.stats.followers / 200 + 800),
              retweets: Math.floor(artist.stats.followers / 800 + 200),
              views: artist.stats.followers,
              isVerified: true,
              media: tour.poster || artist.profilePic,
              headerMedia: artist.headerPic || "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=1500&auto=format&fit=crop&q=80"
            };

            const newTweets = [showTweet];

            if (isTourFinished) {
              const finalTweet: any = {
                id: `tour-data-end-${Date.now()}`,
                authorHandle: 'touringdata',
                authorName: 'Touring Data',
                authorAvatar: TOURING_DATA_AVATAR,
                content: `${artist.name}’s “${tour.name}” has concluded. The tour grossed a total of ${formatCurrency(updatedTour.actualRevenue)} from ${updatedTour.shows.length} shows.`,
                timestamp: 'Just now',
                likes: Math.floor(artist.stats.followers / 50 + 5000),
                retweets: Math.floor(artist.stats.followers / 200 + 1500),
                views: artist.stats.followers * 5,
                isVerified: true,
                media: tour.poster || artist.profilePic,
                headerMedia: artist.headerPic || "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=1500&auto=format&fit=crop&q=80"
              };
              newTweets.unshift(finalTweet);
            }
            
            onUpdateArtist({
              ...artist,
              energy: finalEnergy,
              vocalHealth: finalVocalHealth,
              tours: artist.tours.map(t => t.id === tour.id ? updatedTour : t),
              tweets: [...newTweets, ...(artist.tweets || [])],
              stats: {
                ...artist.stats,
                money: artist.stats.money + show.revenue - crewSalaries,
                followers: artist.stats.followers + Math.floor(show.attendance * 0.05),
                loyalty: Math.min(100, (artist.stats.loyalty || 0) + (show.loyaltyGain || 0)),
                satisfaction: Math.min(100, (artist.stats.satisfaction || 0) + (show.satisfactionGain || 0))
              }
            });
            setActiveConsoleTour(updatedTour as Tour);
          }, 3000);
          return prev;
        }
        return prev + 1;
      });
    }, 2000);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setTourPoster(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  if (view === 'Intro') {
    return (
      <div className="h-full w-full bg-black flex justify-center overflow-hidden">
        <div className="h-full w-full max-w-[430px] mx-auto bg-[#050508] text-white flex flex-col overflow-hidden font-sans relative border-x border-white/10 shadow-2xl">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(197,160,89,0.08),transparent)] pointer-events-none" />

          {/* Luxury Mobile Header */}
          <header className="bg-black/60 border-b border-white/5 backdrop-blur-md px-4 py-3.5 flex items-center justify-between relative z-20 shadow-xl shrink-0">
            <div className="flex flex-col">
              <span className="text-[8px] text-[#C5A059] uppercase tracking-[0.25em] font-mono leading-none font-bold">VIP ENTERTAINMENT CONSOLE</span>
              <h1 className="text-xl font-black italic tracking-tighter text-white leading-none mt-1 flex items-baseline">
                ticket<span className="text-[#C5A059] border-b-2 border-[#C5A059] pb-0.5">boss</span>
              </h1>
            </div>
            <button className="text-zinc-400 hover:text-white p-2 bg-white/[0.02] hover:bg-white/[0.08] rounded-full transition-all border border-white/5 active:scale-95" onClick={onBack}>
              <Icons.ArrowLeft size={16} />
            </button>
          </header>

          {/* Background Equalizer */}
          <div className="absolute inset-0 z-0 opacity-[0.03] flex items-end justify-around pb-20 px-4 pointer-events-none">
            {Array.from({ length: 24 }).map((_, i) => (
              <div key={i} className="w-2 bg-[#C5A059] rounded-t-sm" style={{ height: `${Math.random() * 70 + 15}%`, opacity: Math.random() * 0.6 + 0.2 }} />
            ))}
          </div>

          <div className="flex-1 overflow-y-auto z-10 flex flex-col items-center pt-8 px-5 pb-12 custom-scroll">
            <span className="text-[9px] text-[#C5A059] font-mono tracking-[0.25em] uppercase mb-2.5 animate-pulse text-center">STAGE DESIGNS • ROUTING • LOGISTICS</span>
            <h2 className="text-3xl font-extrabold tracking-tight text-white text-center mb-3 leading-tight">Launch Your Live Dynasty</h2>
            <p className="text-center text-zinc-400 text-xs mb-7 leading-relaxed">
              Connect with millions of fans worldwide. Coordinate routing, design state-of-the-art stage layouts, and orchestrate unforgettable performances on global stages.
            </p>

            <button 
              onClick={() => {
                if (artist.activeFilmShoot && artist.activeFilmShoot.daysRemaining > 0) {
                  alert(`You are currently in the middle of shooting "${artist.activeFilmShoot.movieTitle}" in Hollywood! You cannot tour until the film wraps.`);
                } else {
                  setView('Builder');
                }
              }}
              className={`relative overflow-hidden group font-black uppercase tracking-[0.2em] text-[11px] py-4 px-9 rounded-full shadow-[0_12px_40px_rgba(212,175,55,0.25)] border transition-all duration-300 hover:scale-105 mb-8 ${
                artist.activeFilmShoot && artist.activeFilmShoot.daysRemaining > 0
                  ? 'bg-zinc-800 text-zinc-500 border-zinc-700/50 cursor-not-allowed shadow-none'
                  : 'bg-gradient-to-b from-[#D4AF37] to-[#AA7C11] text-black border-[#AA7C11]/30 hover:shadow-[0_15px_45px_rgba(212,175,55,0.4)]'
              }`}
            >
              <span className="relative z-10">
                {artist.activeFilmShoot && artist.activeFilmShoot.daysRemaining > 0
                  ? 'BLOCKED DURING FILM SHOOT'
                  : 'INITIATE EXPEDITION'}
              </span>
              <span className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300" />
            </button>

            {/* Artist Card */}
            <div className="w-full max-w-[320px] rounded-[2rem] overflow-hidden shadow-[0_30px_60px_rgba(0,0,0,0.6)] flex flex-col border border-white/5 bg-zinc-900/40 backdrop-blur-lg group">
              <div className="h-52 bg-gradient-to-b from-zinc-800 to-black relative flex items-end justify-center overflow-hidden">
                <div className="absolute inset-0 opacity-10 bg-[radial-gradient(ellipse_at_bottom,rgba(197,160,89,0.3)_0%,transparent_70%)]" />
                <div className="absolute bottom-0 w-full h-24 bg-gradient-to-t from-black to-transparent" />
                <div className="relative z-10 w-40 h-40 rounded-t-full p-1.5 bg-gradient-to-b from-[#C5A059] to-transparent shadow-xl transform group-hover:scale-[1.03] transition-transform duration-500">
                  <img src={artist.profilePic} alt={artist.name} className="w-full h-full object-cover rounded-t-full" />
                </div>
              </div>
              <div className="p-5 text-center flex flex-col items-center justify-center border-t border-white/5">
                <span className="text-[8px] text-[#C5A059] font-mono tracking-[0.3em] uppercase mb-1 font-bold">CURRENT HEADLINER</span>
                <h3 className="text-2xl font-black text-white uppercase tracking-tight mb-1.5 italic">{artist.name}</h3>
                <p className="text-zinc-400 text-[11px] tracking-wider uppercase font-medium leading-relaxed">Prepare for the next global tour phase.</p>
              </div>
            </div>
          </div>

          {/* Footer Banner */}
          <div className="bg-black border-t border-white/5 px-4 py-3 flex items-center justify-between gap-2 relative z-20 overflow-hidden shrink-0">
            <div className="relative z-10 flex items-center gap-2">
              <div className="w-1.5 h-1.5 rounded-full bg-[#C5A059] animate-pulse" />
              <p className="text-zinc-500 font-mono tracking-wider text-[8px] uppercase font-bold">MODULE</p>
            </div>
            <div className="relative z-10 text-center">
              <p className="text-white font-black text-[10px] tracking-[0.15em] uppercase leading-none">Mor Marketplace</p>
              <p className="text-[8px] text-zinc-500 font-mono tracking-wider mt-0.5 uppercase">Secondary Ticketing</p>
            </div>
            <div className="relative z-10 text-right">
              <p className="text-[#C5A059] font-black text-xs italic leading-none">STANDBY</p>
              <p className="text-zinc-500 font-mono text-[7px] uppercase tracking-wider mt-0.5 font-bold">Soon</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full w-full bg-black flex justify-center overflow-hidden">
      <div className="h-full w-full max-w-[430px] mx-auto bg-[#050508] text-white flex flex-col overflow-hidden font-sans relative border-x border-white/10 shadow-2xl">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(59,130,246,0.1),transparent)] pointer-events-none" />

        <header className="px-4 py-3 border-b border-white/5 bg-black/60 backdrop-blur-3xl z-40 shrink-0 shadow-2xl relative space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-3 min-w-0">
              <button 
                onClick={onBack} 
                className="p-2 bg-white/[0.03] hover:bg-white/[0.08] rounded-full transition-all border border-white/5 shadow-xl active:scale-95 group shrink-0"
              >
                <Icons.ArrowLeft size={16} className="text-zinc-400 group-hover:text-white transition-colors" />
              </button>
              <h1 className="text-sm font-black tracking-widest uppercase italic leading-none flex items-center gap-1.5 truncate">
                <span className="text-blue-500 drop-shadow-[0_0_15px_rgba(59,130,246,0.5)]">LIVE</span> 
                <span className="text-zinc-400 font-bold">OPS</span>
                <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse shrink-0" />
              </h1>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <div className="text-right">
                <p className="text-[7px] font-bold text-zinc-600 uppercase tracking-widest font-mono">Reach</p>
                <p className="text-xs font-black text-blue-400 italic">{artist.stats.followers > 5000000 ? 'TITAN' : artist.stats.followers > 1000000 ? 'STAR' : 'RISING'}</p>
              </div>
              <div className="h-5 w-[1px] bg-white/10" />
              <div className="text-right">
                <p className="text-[7px] font-bold text-zinc-600 uppercase tracking-widest font-mono">Budget</p>
                <p className="text-xs font-black text-emerald-400">{formatCurrency(artist.stats.money)}</p>
              </div>
            </div>
          </div>

          <div className="flex bg-zinc-950 p-1 rounded-xl border border-white/5 shadow-inner overflow-x-auto no-scrollbar gap-1">
            {['History', 'Builder', 'Console', 'Supporting Act'].map(tab => {
              const isCurrent = (tab === 'Supporting Act' && view === 'Supporting') || view === tab;
              return (
                <button 
                  key={tab}
                  onClick={() => {
                    if (tab === 'Supporting Act') {
                      setView('Supporting');
                    } else {
                      setView(tab as any);
                      if (tab === 'Builder') setBuilderStep('Logistics');
                    }
                  }}
                  className={`flex-1 shrink-0 px-3 py-1.5 rounded-lg text-[9px] font-bold uppercase tracking-wider transition-all duration-300 flex items-center justify-center gap-1 whitespace-nowrap ${
                    isCurrent 
                      ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/30' 
                      : 'text-zinc-500 hover:text-zinc-300 hover:bg-white/[0.02]'
                  }`}
                >
                  <span>{tab === 'Supporting Act' ? 'Support' : tab}</span>
                  {tab === 'Supporting Act' && (artist.morganWallenInvitePending || artist.demiLovatoInvitePending) && (
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
                  )}
                </button>
              );
            })}
          </div>
        </header>

      <div className="flex-1 overflow-hidden flex relative">
        {view === 'History' && (
          <div className="flex-1 overflow-y-auto custom-scroll p-4 space-y-6 z-10 w-full animate-in fade-in duration-500">
            <div className="flex flex-col gap-3 border-b border-white/5 pb-4">
              <div className="space-y-1">
                <p className="text-[9px] font-bold text-blue-500 uppercase tracking-[0.3em] italic font-mono">ARCHIVE • INTEL</p>
                <h2 className="text-2xl font-extrabold italic uppercase tracking-tighter leading-none text-white">Touring History</h2>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-white/[0.02] border border-white/5 space-y-0.5">
                  <p className="text-[8px] font-bold text-zinc-500 uppercase tracking-widest font-mono">Total Expeditions</p>
                  <p className="text-xl font-black text-white italic tabular-nums">{artist.tours?.length || 0}</p>
                </div>
                <div className="p-3 rounded-xl bg-white/[0.02] border border-white/5 space-y-0.5">
                  <p className="text-[8px] font-bold text-zinc-500 uppercase tracking-widest font-mono">Lifetime Yield</p>
                  <p className="text-xl font-black text-[#C5A059] italic tabular-nums truncate">{formatCurrency(artist.tours?.reduce((acc, t) => acc + (t.actualRevenue || 0), 0) || 0)}</p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4">
              {artist.tours?.map(tour => (
                <div key={tour.id} 
                  onClick={() => setSelectedHistoryTour(tour)}
                  className="group relative aspect-[4/3] rounded-2xl overflow-hidden border border-white/5 shadow-xl cursor-pointer transition-all duration-300 bg-zinc-950"
                >
                  <div className="absolute inset-0 bg-zinc-950">
                    {tour.poster ? (
                      <img src={tour.poster} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-blue-500/10 bg-gradient-to-br from-zinc-950 to-black">
                        <Icons.Globe size={48} />
                      </div>
                    )}
                  </div>
                  
                  <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent opacity-90" />
                  
                  <div className="absolute inset-0 p-4 flex flex-col justify-between">
                    <div className="flex justify-between items-start">
                      <span className={`px-2.5 py-0.5 rounded-full text-[8px] font-bold uppercase tracking-widest border ${tour.status === 'Active' ? 'bg-emerald-500 text-black border-emerald-400 animate-pulse' : 'bg-white/10 text-zinc-300 border-white/10'}`}>
                        {tour.status}
                      </span>
                      <div className="w-8 h-8 rounded-full bg-black/60 backdrop-blur-md border border-white/10 flex items-center justify-center text-white">
                        <Icons.Search size={13} />
                      </div>
                    </div>
                    
                    <div className="space-y-2">
                      <p className="text-[9px] font-bold text-blue-500 uppercase tracking-[0.25em] italic font-mono">{tour.type}</p>
                      <h3 className="text-xl font-extrabold italic uppercase tracking-tighter leading-none text-white truncate">{tour.name}</h3>
                      <div className="flex items-center gap-5 pt-2 border-t border-white/10">
                        <div className="space-y-0.5">
                          <p className="text-[7px] font-bold text-zinc-500 uppercase tracking-widest font-mono">Attendance</p>
                          <p className="text-sm font-black text-white italic tabular-nums">{tour.attendancePct}%</p>
                        </div>
                        <div className="space-y-0.5">
                          <p className="text-[7px] font-bold text-zinc-500 uppercase tracking-widest font-mono">Yield</p>
                          <p className="text-sm font-black text-emerald-400 italic tabular-nums">{formatCurrency(tour.actualRevenue || 0)}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            
            {(!artist.tours || artist.tours.length === 0) && (
              <div className="flex flex-col items-center justify-center text-center opacity-40 py-20 animate-pulse">
                <div className="w-20 h-20 bg-white/5 rounded-full flex items-center justify-center mb-4 border border-white/5 shadow-inner"><Icons.Globe size={28} className="text-zinc-400" /></div>
                <p className="text-base font-black uppercase tracking-[0.25em] italic text-zinc-500">No Logistics History</p>
                <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider mt-2">Initiate your first tour in the Builder tab</p>
              </div>
            )}
          </div>
        )}

        {view === 'Console' && (
          <div className="flex-1 overflow-y-auto custom-scroll p-4 z-10 w-full">
            {!activeConsoleTour ? (
              <div className="h-full flex flex-col items-center justify-center text-center py-20">
                <div className="w-24 h-24 bg-[#C5A059]/5 rounded-full flex items-center justify-center mb-5 border border-[#C5A059]/10 shadow-inner"><Icons.Globe size={32} className="text-[#C5A059]/30 animate-pulse" /></div>
                <p className="text-sm font-bold uppercase tracking-[0.3em] italic text-zinc-500 font-mono">No Active Mission</p>
                <button onClick={() => setView('History')} className="mt-5 px-6 py-2.5 bg-[#C5A059]/10 hover:bg-[#C5A059]/20 text-[#C5A059] rounded-lg text-[9px] font-bold uppercase tracking-widest border border-[#C5A059]/25 transition-all active:scale-95">Initialize from Archives</button>
              </div>
            ) : (
              <div className="space-y-6 animate-in fade-in slide-in-from-bottom-6 duration-700">
                {/* Cinematic Mobile Header */}
                <div className="relative group pb-5 border-b border-white/5 space-y-4">
                  <div className="flex items-center gap-4">
                    <div className="relative shrink-0">
                      <div className="w-20 h-20 rounded-2xl bg-[#0d0d14] overflow-hidden border border-white/10 shadow-xl">
                        {activeConsoleTour.poster ? (
                          <img src={activeConsoleTour.poster} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-[#C5A059]/20 bg-gradient-to-br from-zinc-950 to-black">
                            <Icons.Globe size={32} />
                          </div>
                        )}
                      </div>
                      <div className="absolute -bottom-1 -right-1 w-7 h-7 bg-[#C5A059] rounded-lg flex items-center justify-center shadow-lg border-2 border-[#050508]">
                        <Icons.Activity size={13} className="text-black" />
                      </div>
                    </div>

                    <div className="space-y-1.5 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="px-2 py-0.5 bg-[#C5A059]/10 border border-[#C5A059]/20 rounded-full text-[8px] font-bold text-[#C5A059] uppercase tracking-wider font-mono">
                          {activeConsoleTour.type}
                        </span>
                        {activeConsoleTour.status === 'Active' ? (
                          <span className="px-2 py-0.5 bg-[#C5A059] text-black text-[8px] font-black rounded-full uppercase tracking-tighter font-mono">
                            LIVE OPS
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 bg-white/5 text-zinc-400 text-[8px] font-bold rounded-full uppercase tracking-tighter border border-white/5 font-mono">
                            {activeConsoleTour.status}
                          </span>
                        )}
                      </div>
                      <h2 className="text-2xl font-black italic tracking-tight uppercase leading-tight text-white truncate">
                        {activeConsoleTour.name}
                      </h2>
                      <div className="flex flex-wrap gap-2 text-[9px] font-bold uppercase text-zinc-400 font-mono">
                        <span className="flex items-center gap-1"><Icons.Calendar size={11} className="text-[#C5A059]" /> {MONTHS[activeConsoleTour.startDate?.month || 0]} {activeConsoleTour.startDate?.day}, {activeConsoleTour.startDate?.year}</span>
                        <span>•</span>
                        <span>{activeConsoleTour.shows.length} STOPS</span>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <div className="p-2.5 rounded-xl bg-white/[0.02] border border-white/5 space-y-0.5">
                      <p className="text-[8px] font-bold text-zinc-500 uppercase tracking-wider font-mono">Gross</p>
                      <p className="text-sm font-black text-emerald-400 italic tabular-nums truncate">{formatCurrency(activeConsoleTour.actualRevenue || 0)}</p>
                    </div>
                    <div className="p-2.5 rounded-xl bg-white/[0.02] border border-white/5 space-y-0.5">
                      <p className="text-[8px] font-bold text-zinc-500 uppercase tracking-wider font-mono">Projected</p>
                      <p className="text-sm font-black text-[#C5A059] italic tabular-nums truncate">{formatCurrency(activeConsoleTour.projectedRevenue || 0)}</p>
                    </div>
                    <div className="p-2.5 rounded-xl bg-white/[0.02] border border-white/5 space-y-0.5">
                      <p className="text-[8px] font-bold text-zinc-500 uppercase tracking-wider font-mono">Fill Rate</p>
                      <p className="text-sm font-black text-blue-400 italic tabular-nums">{activeConsoleTour.attendancePct}%</p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-6">
                  {/* Main Itinerary */}
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full bg-[#C5A059] animate-ping" />
                        <h3 className="text-[10px] font-bold text-zinc-400 uppercase tracking-[0.2em] font-mono">Itinerary</h3>
                      </div>
                      <div className="flex items-center gap-2">
                        <p className="text-[9px] font-bold text-zinc-500 uppercase font-mono">
                          {activeConsoleTour.shows.filter(s => s.status === 'Completed').length}/{activeConsoleTour.shows.length}
                        </p>
                        <div className="w-24 h-1.5 bg-zinc-950 rounded-full overflow-hidden border border-white/5">
                          <div className="bg-gradient-to-r from-[#C5A059] to-[#d4b474] h-full transition-all duration-1000" style={{ width: `${(activeConsoleTour.shows.filter(s => s.status === 'Completed').length / activeConsoleTour.shows.length) * 100}%` }} />
                        </div>
                      </div>
                    </div>

                    <div className="space-y-3 max-h-[520px] overflow-y-auto pr-1 custom-scroll">
                      {activeConsoleTour.shows.map((show, idx) => {
                        const isToday = show.date.day === artist.currentDay && show.date.month === artist.currentMonth && show.date.year === artist.currentYear;
                        const canPerform = isToday && show.status !== 'Completed';

                        return (
                          <div key={show.id} className="space-y-2">
                            <div className={`p-4 rounded-2xl border transition-all duration-300 flex flex-col gap-3 group relative overflow-hidden bg-[#0d0d14]/60 ${show.status === 'Completed' ? 'border-white/5 bg-[#0d0d14]/80' : isToday ? 'border-[#C5A059] bg-[#C5A059]/5 ring-1 ring-[#C5A059]/20' : 'border-white/5'}`}>
                              <div className="flex items-center gap-3">
                                <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-black italic text-sm font-mono shrink-0 ${isToday ? 'bg-[#C5A059] text-black' : 'bg-zinc-950 text-zinc-600 border border-white/5'}`}>
                                  {idx + 1}
                                </div>
                                <div className="space-y-0.5 min-w-0 flex-1">
                                  <div className="flex items-center gap-2">
                                    <h4 className={`text-base font-bold uppercase italic tracking-tight truncate ${isToday ? 'text-[#C5A059]' : 'text-zinc-200'}`}>{show.city}</h4>
                                    {isToday && <span className="px-2 py-0.5 bg-[#C5A059] text-black text-[8px] font-black rounded animate-pulse font-mono shrink-0">TONIGHT</span>}
                                  </div>
                                  <div className="flex items-center gap-2.5 text-[10px] font-bold text-zinc-500 uppercase tracking-wider font-mono">
                                    <Icons.MapPin size={11} className="text-[#C5A059]/50" />
                                    <span>{show.venueName}</span>
                                    <span className="text-zinc-800">•</span>
                                    <span>{MONTHS[show.date.month]} {show.date.day}, {show.date.year}</span>
                                  </div>
                                </div>
                              </div>

                              {show.status !== 'Completed' && (
                                <div className="flex flex-wrap items-center gap-2 border-t border-white/5 pt-4 md:border-t-0 md:pt-0 md:px-6">
                                  <div className="flex flex-col gap-1">
                                    <span className="text-[8px] font-bold text-zinc-500 uppercase tracking-widest font-mono">Local Press Runs</span>
                                    <div className="flex flex-wrap items-center gap-2">
                                      {show.completedPressRuns?.includes('radio') ? (
                                        <span className="px-2 py-1 bg-blue-500/10 text-blue-400 text-[8px] font-bold rounded border border-blue-500/10 flex items-center gap-1 font-mono">
                                          📻 RADIO HIT (+15% demand) ✅
                                        </span>
                                      ) : (
                                        <button
                                          type="button"
                                          onClick={() => handlePressRun(show.id, 'radio')}
                                          className="px-2.5 py-1 bg-zinc-950 hover:bg-zinc-900 border border-white/10 hover:border-[#C5A059]/40 text-zinc-400 hover:text-white rounded text-[8px] font-bold uppercase tracking-wider transition-all flex items-center gap-1 font-mono"
                                          title="Cost: $3,000 | +15% Tickets & Revenue"
                                        >
                                          📻 RADIO STATION ($3K)
                                        </button>
                                      )}

                                      {show.completedPressRuns?.includes('meet') ? (
                                        <span className="px-2 py-1 bg-purple-500/10 text-purple-400 text-[8px] font-bold rounded border border-purple-500/10 flex items-center gap-1 font-mono">
                                          ⚡ POP-UP MEET (+35% demand) ✅
                                        </span>
                                      ) : (
                                        <button
                                          type="button"
                                          onClick={() => handlePressRun(show.id, 'meet')}
                                          className="px-2.5 py-1 bg-zinc-950 hover:bg-zinc-900 border border-white/10 hover:border-[#C5A059]/40 text-zinc-400 hover:text-white rounded text-[8px] font-bold uppercase tracking-wider transition-all flex items-center gap-1 font-mono"
                                          title="Cost: $8,000 | +35% Tickets & Revenue"
                                        >
                                          ⚡ POP-UP MEET ($8K)
                                        </button>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              )}

                              <div className="flex items-center justify-between md:justify-end gap-6">
                                {show.status === 'Completed' ? (
                                  <div className="flex items-center gap-4">
                                    <button
                                      type="button"
                                      onClick={() => setExpandedShowId(expandedShowId === show.id ? null : show.id)}
                                      className="px-3 py-1.5 bg-zinc-900 hover:bg-zinc-800 border border-white/10 rounded-lg text-[9px] font-bold uppercase tracking-wider text-[#C5A059] flex items-center gap-1 transition-all"
                                    >
                                      <Icons.FileText size={11} />
                                      {expandedShowId === show.id ? 'Hide Boxscore' : 'View Boxscore'}
                                    </button>
                                    <div className="text-right space-y-0.5">
                                      <p className="text-[8px] font-bold text-emerald-500 uppercase tracking-widest font-mono opacity-80">SETTLED PROFIT</p>
                                      <p className="text-2xl font-black text-emerald-400 italic tracking-tight tabular-nums">{formatCurrency(show.revenue)}</p>
                                    </div>
                                  </div>
                                ) : (
                                  <div className="flex flex-col items-end gap-2.5 w-full md:w-auto">
                                    {canPerform ? (
                                      <button 
                                        onClick={() => handleStartShow(show)}
                                        className="w-full md:w-auto px-6 py-2.5 bg-[#C5A059] hover:bg-[#d4b474] text-black rounded-lg text-[10px] font-bold uppercase tracking-wider shadow-[0_10px_20px_rgba(197,160,89,0.2)] active:scale-95 transition-all"
                                      >
                                        INITIATE SHOW
                                      </button>
                                    ) : (
                                      <div className={`px-4 py-1.5 rounded-md text-[9px] font-bold uppercase tracking-wider border transition-all font-mono ${isToday ? 'bg-[#C5A059]/20 text-[#C5A059] border-[#C5A059]/30' : 'bg-black/30 text-zinc-600 border-white/5'}`}>
                                        {isToday ? 'STAGING IN PROGRESS' : show.status}
                                      </div>
                                    )}
                                    
                                    {show.isPreSaleActive && !show.preSaleSoldOut && (
                                      <div className="flex flex-col items-end gap-1.5 w-full md:w-40">
                                        <div className="flex items-center justify-between w-full">
                                          <p className="text-[8px] font-bold text-zinc-500 uppercase tracking-wider font-mono">PRE-SALE</p>
                                          <p className="text-[9px] font-bold text-zinc-400 italic font-mono">{(show.ticketsSold || 0).toLocaleString()} / {(show.attendance || 0).toLocaleString()}</p>
                                        </div>
                                        <div className="w-full h-1 bg-zinc-950 rounded-full overflow-hidden border border-white/5">
                                          <div className="bg-[#C5A059] h-full transition-all duration-700 shadow-[0_0_10px_rgba(197,160,89,0.5)]" style={{ width: `${Math.min(100, ((show.ticketsSold || 0) / show.attendance) * 100)}%` }} />
                                        </div>
                                      </div>
                                    )}
                                    
                                    {show.preSaleSoldOut && (
                                      <div className="px-3 py-1 bg-emerald-500/15 text-emerald-400 rounded-md text-[8px] font-bold uppercase tracking-wider border border-emerald-500/20 flex items-center gap-2 font-mono">
                                        <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                        SOLD OUT
                                      </div>
                                    )}
                                  </div>
                                )}
                              </div>
                            </div>

                            {/* Collapsible Boxscore Report */}
                            {show.status === 'Completed' && expandedShowId === show.id && (
                              <div className="p-6 rounded-2xl border border-[#C5A059]/10 bg-[#07070b] space-y-6 animate-in fade-in slide-in-from-top-2 relative overflow-hidden">
                                <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-[#C5A059]/20 to-transparent" />
                                
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                  {/* Travel Routing Log */}
                                  <div className="space-y-3 bg-black/20 p-4 rounded-xl border border-white/5">
                                    <h5 className="text-[10px] font-bold text-[#C5A059] uppercase tracking-widest font-mono flex items-center gap-1.5">
                                      <Icons.Compass size={11} /> Physical Travel Logistics
                                    </h5>
                                    <div className="grid grid-cols-2 gap-4 pt-1 text-xs">
                                      <div>
                                        <p className="text-zinc-500 font-medium">Segment Distance</p>
                                        <p className="text-sm font-bold text-white font-mono">{show.travelDistance || 0} miles</p>
                                      </div>
                                      <div>
                                        <p className="text-zinc-500 font-medium">Pre-Show Rest</p>
                                        <p className="text-sm font-bold text-white font-mono">{show.restDays || 0} days</p>
                                      </div>
                                      <div>
                                        <p className="text-zinc-500 font-medium">Routing Fatigue</p>
                                        <p className={`text-sm font-bold font-mono ${
                                          show.travelFatigueRating === 'Severe' ? 'text-red-400 animate-pulse' :
                                          show.travelFatigueRating === 'High' ? 'text-orange-400' :
                                          show.travelFatigueRating === 'Mild' ? 'text-amber-300' : 'text-zinc-400'
                                        }`}>
                                          {show.travelFatigueRating || 'None'}
                                        </p>
                                      </div>
                                      <div>
                                        <p className="text-zinc-500 font-medium">Show Ratings</p>
                                        <p className="text-sm font-bold text-white font-mono">⭐ {show.performanceRating ?? 85}/100</p>
                                      </div>
                                    </div>

                                    {/* Artist physical state at completion */}
                                    <div className="border-t border-white/5 pt-3 mt-2 text-[11px]">
                                      <div>
                                        <p className="text-zinc-500">Post-Show Vocals</p>
                                        <div className="flex items-center gap-1.5 mt-0.5">
                                          <div className="h-1 flex-1 bg-white/5 rounded-full overflow-hidden">
                                            <div className="h-full bg-indigo-500" style={{ width: `${show.vocalHealthOnShow ?? 85}%` }} />
                                          </div>
                                          <span className="font-mono text-zinc-400">{show.vocalHealthOnShow ?? 85}%</span>
                                        </div>
                                      </div>
                                    </div>
                                  </div>

                                  {/* Boxscore Deductions Financial Ledger */}
                                  <div className="space-y-3 bg-black/20 p-4 rounded-xl border border-white/5">
                                    <h5 className="text-[10px] font-bold text-[#C5A059] uppercase tracking-widest font-mono flex items-center gap-1.5">
                                      <Icons.DollarSign size={11} /> Settled Boxscore Ledger
                                    </h5>
                                    <div className="space-y-1.5 text-xs pt-1">
                                      <div className="flex justify-between">
                                        <span className="text-zinc-400">Gross Ticket Receipts</span>
                                        <span className="font-mono text-emerald-400">+{formatCurrency(show.ticketGross || show.revenue * 1.3)}</span>
                                      </div>
                                      <div className="flex justify-between">
                                        <span className="text-zinc-400">Gross Merchandise Revenue</span>
                                        <span className="font-mono text-emerald-400">+{formatCurrency(show.merchGross || show.attendance * 6)}</span>
                                      </div>
                                      <div className="h-[1px] bg-white/5 my-2" />
                                      <div className="flex justify-between font-medium">
                                        <span className="text-zinc-500">Venue Merchandise Fee (20%)</span>
                                        <span className="font-mono text-red-400">-{formatCurrency(show.venueMerchCut || (show.merchGross || 0) * 0.20)}</span>
                                      </div>
                                      <div className="flex justify-between font-medium">
                                        <span className="text-zinc-500">Local Promoter Split (12%)</span>
                                        <span className="font-mono text-red-400">-{formatCurrency(show.promoterCut || (show.ticketGross || 0) * 0.12)}</span>
                                      </div>
                                      <div className="flex justify-between font-medium">
                                        <span className="text-zinc-500">Venue Production Costs</span>
                                        <span className="font-mono text-red-400">-{formatCurrency(show.productionCosts || 15000)}</span>
                                      </div>
                                      <div className="flex justify-between font-medium">
                                        <span className="text-zinc-500">Local Withholding Taxes (8%)</span>
                                        <span className="font-mono text-red-400">-{formatCurrency(show.taxDeductions || (show.revenue || 0) * 0.08)}</span>
                                      </div>
                                      <div className="h-[1px] bg-white/10 my-2" />
                                      <div className="flex justify-between font-bold text-sm">
                                        <span className="text-[#C5A059] uppercase">Settled Artist Profit</span>
                                        <span className="font-mono text-[#C5A059]">{formatCurrency(show.revenue)}</span>
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="xl:col-span-4 space-y-8">
                    {/* Setlist Card */}
                    <div className="p-6 rounded-2xl border border-white/5 space-y-6 shadow-xl bg-[#0d0d14]/60 relative overflow-hidden group">
                      <div className="absolute top-0 right-0 p-8 opacity-5 scale-[2.5] pointer-events-none group-hover:rotate-12 transition-all duration-1000 text-[#C5A059]"><Icons.Music /></div>
                      <div className="space-y-2 relative z-10">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-lg bg-[#C5A059]/15 flex items-center justify-center text-[#C5A059] border border-[#C5A059]/10">
                            <Icons.List size={16} />
                          </div>
                          <h3 className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest font-mono">Setlist Data</h3>
                        </div>
                        <p className="text-[9px] font-bold text-zinc-500 uppercase leading-relaxed font-mono">Sequence of sonic deployments for the current tour.</p>
                      </div>
                      <div className="space-y-2 relative z-10 max-h-56 overflow-y-auto pr-2 custom-scroll">
                        {activeConsoleTour.setlist?.map((songId, idx) => {
                          const song = artist.songs.find(s => s.id === songId);
                          return (
                            <div key={idx} className="flex items-center gap-4 p-3 rounded-xl bg-black/40 border border-white/5 hover:bg-white/[0.02] transition-all group/item">
                              <span className="text-[10px] font-bold text-[#C5A059]/50 w-5 font-mono">{String(idx + 1).padStart(2, '0')}</span>
                              <div className="flex-1 min-w-0">
                                <p className="text-xs font-bold uppercase italic truncate text-zinc-300 group-hover/item:text-white transition-colors">{song?.title || 'Classified Track'}</p>
                                <p className="text-[8px] font-bold text-zinc-500 uppercase tracking-widest font-mono">{song?.duration || '0:00'}</p>
                              </div>
                              <Icons.Play size={10} className="text-zinc-600 group-hover/item:text-[#C5A059] transition-colors" />
                            </div>
                          );
                        })}
                        {(!activeConsoleTour.setlist || activeConsoleTour.setlist.length === 0) && (
                          <div className="text-center py-8 space-y-3">
                            <Icons.AlertCircle size={24} className="mx-auto text-zinc-700" />
                            <p className="text-[9px] font-bold text-zinc-600 uppercase italic tracking-widest font-mono">No Audio Programmed</p>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Logistics Card */}
                    <div className="p-6 rounded-2xl border border-white/5 space-y-6 shadow-xl bg-[#0d0d14]/60 relative overflow-hidden group">
                      <div className="absolute top-0 right-0 p-8 opacity-5 scale-[2.5] pointer-events-none group-hover:-rotate-12 transition-all duration-1000 text-[#C5A059]"><Icons.Truck /></div>
                      <div className="space-y-2 relative z-10">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-lg bg-[#C5A059]/15 flex items-center justify-center text-[#C5A059] border border-[#C5A059]/10">
                            <Icons.Map size={16} />
                          </div>
                          <h3 className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest font-mono">Logistics Hub</h3>
                        </div>
                        <p className="text-[9px] font-bold text-zinc-500 uppercase leading-relaxed font-mono">Append additional nodes to the current itinerary. Deployment costs apply.</p>
                      </div>
                      <div className="space-y-2 relative z-10 font-mono max-h-[450px] overflow-y-auto pr-2 custom-scroll">
                        {TOUR_VENUES[activeConsoleTour.type].slice(0, 40).map(venue => (
                          <button
                            key={venue.id}
                            onClick={() => handleAddShowToActiveTour(venue)}
                            className="w-full p-4 rounded-xl bg-black/40 border border-white/5 hover:border-[#C5A059]/50 hover:bg-[#C5A059]/5 transition-all flex items-center justify-between text-left group/btn active:scale-95"
                          >
                            <div className="space-y-0.5">
                              <p className="text-lg font-extrabold uppercase italic group-hover/btn:text-[#C5A059] transition-colors text-white">{venue.city}</p>
                              <div className="flex items-center gap-2">
                                <p className="text-[8px] font-bold text-zinc-500 uppercase tracking-widest">{venue.name}</p>
                                <span className="text-zinc-800">•</span>
                                <p className="text-[8px] font-bold text-[#C5A059]/60 uppercase">{(venue.capacity || 0).toLocaleString()} CAP</p>
                              </div>
                            </div>
                            <div className="w-8 h-8 rounded-lg bg-[#C5A059]/10 flex items-center justify-center text-[#C5A059] opacity-0 group-hover/btn:opacity-100 transition-all duration-300 scale-75 group-hover/btn:scale-100 border border-[#C5A059]/20">
                              <Icons.Plus size={14} />
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Momentum Card */}
                    <div className="p-6 rounded-2xl border border-[#C5A059]/20 bg-[#C5A059]/[0.02] space-y-6 relative overflow-hidden group shadow-xl">
                       <div className="absolute top-0 right-0 p-8 opacity-5 scale-[2.5] pointer-events-none group-hover:rotate-12 transition-all duration-1000 text-[#C5A059]"><Icons.Activity /></div>
                       <div className="flex items-center justify-between relative z-10">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-lg bg-[#C5A059]/20 flex items-center justify-center text-[#C5A059] border border-[#C5A059]/30">
                              <Icons.Zap size={16} />
                            </div>
                            <h3 className="text-[10px] font-bold text-[#C5A059] uppercase tracking-widest font-mono">Fleet Momentum</h3>
                          </div>
                          <div className="flex items-center gap-2 px-3 py-1 bg-[#C5A059]/10 rounded-full border border-[#C5A059]/20">
                             <div className={`w-1.5 h-1.5 rounded-full ${activeConsoleTour.status === 'Active' ? 'bg-emerald-500 animate-pulse' : 'bg-zinc-600'}`} />
                             <span className="text-[8px] font-bold text-[#C5A059] uppercase tracking-tighter font-mono">
                               {activeConsoleTour.status === 'Active' ? `${busName} Active` : 'Operational Standby'}
                             </span>
                          </div>
                       </div>
                       
                       <div className="space-y-6 relative z-10 font-mono">
                          <div className="flex items-baseline gap-4">
                             <p className="text-7xl font-black italic tracking-tightest leading-none text-white">{activeConsoleTour.attendancePct}%</p>
                             <div className="space-y-0.5">
                                <p className="text-[10px] font-bold text-[#C5A059] uppercase tracking-wider">Avg. Capacity</p>
                                <p className="text-[8px] font-bold text-zinc-500 uppercase italic">Operational Efficiency</p>
                             </div>
                          </div>

                          <div className="space-y-3">
                             <div className="w-full bg-zinc-950 h-3 rounded-full overflow-hidden p-0.5 border border-white/5">
                                <div className="bg-gradient-to-r from-[#C5A059] to-[#d4b474] h-full rounded-full shadow-[0_0_20px_rgba(197,160,89,0.5)] transition-all duration-1000" style={{ width: `${activeConsoleTour.attendancePct}%` }} />
                             </div>
                             <div className="flex justify-between text-[8px] font-bold text-zinc-600 uppercase tracking-widest">
                                <span>0%</span>
                                <span>OPTIMAL RANGE (85%+)</span>
                                <span>100%</span>
                             </div>
                          </div>
                       </div>
                       
                       <div className="grid grid-cols-2 gap-6 pt-5 border-t border-white/5 relative z-10 font-mono">
                          <div className="space-y-0.5">
                             <p className="text-[8px] font-bold text-zinc-500 uppercase tracking-widest">Daily Burn</p>
                             <p className="text-xl font-black text-rose-400 italic">-$12.5K</p>
                          </div>
                          <div className="space-y-0.5 text-right">
                             <p className="text-[8px] font-bold text-zinc-500 uppercase tracking-widest">Crew Size</p>
                             <p className="text-xl font-black text-white italic">142 UNITS</p>
                          </div>
                       </div>
                    </div>

                    {/* Artist Vitals (Health & Fatigue) Card */}
                    <div className="p-6 rounded-2xl border border-white/5 space-y-6 shadow-xl bg-[#0d0d14]/60 relative overflow-hidden group">
                      <div className="absolute top-0 right-0 p-8 opacity-5 scale-[2.5] pointer-events-none group-hover:rotate-12 transition-all duration-1000 text-rose-500"><Icons.Heart /></div>
                      <div className="space-y-2 relative z-10">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-lg bg-rose-500/15 flex items-center justify-center text-rose-400 border border-rose-500/10">
                            <Icons.Activity size={16} />
                          </div>
                          <h3 className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest font-mono">Artist Vitals</h3>
                        </div>
                        <p className="text-[9px] font-bold text-zinc-500 uppercase leading-relaxed font-mono">Vocal condition directly affects performance risk and vocal resilience on tour.</p>
                      </div>

                      <div className="space-y-4 relative z-10 font-mono">
                        {/* Vocal Health */}
                        <div className="space-y-2">
                          <div className="flex justify-between items-center text-[10px] font-bold uppercase tracking-wider">
                            <span className="text-zinc-400">Vocal Cord Quality</span>
                            <span className={`${(artist.vocalHealth ?? 100) < 30 ? 'text-rose-400 animate-pulse font-black' : (artist.vocalHealth ?? 100) < 60 ? 'text-amber-400' : 'text-emerald-400'}`}>
                              {artist.vocalHealth ?? 100}%
                            </span>
                          </div>
                          <div className="w-full h-2 bg-zinc-950 rounded-full overflow-hidden border border-white/5 p-[1px]">
                            <div 
                              className={`h-full rounded-full transition-all duration-1000 ${
                                (artist.vocalHealth ?? 100) < 30 
                                  ? 'bg-gradient-to-r from-rose-500 to-red-600 shadow-[0_0_10px_rgba(239,68,68,0.5)]' 
                                  : (artist.vocalHealth ?? 100) < 60 
                                    ? 'bg-gradient-to-r from-amber-500 to-yellow-600' 
                                    : 'bg-gradient-to-r from-emerald-500 to-teal-600'
                              }`} 
                              style={{ width: `${artist.vocalHealth ?? 100}%` }} 
                            />
                          </div>
                          {(artist.vocalHealth ?? 100) < 30 && (
                            <p className="text-[8px] font-bold text-rose-400 uppercase tracking-tighter animate-pulse mt-1">⚠️ VOCAL STRAIN: Risk of sudden show refunds!</p>
                          )}
                        </div>
                      </div>

                      {/* Display Selected Assets & Modifiers */}
                      <div className="pt-4 border-t border-white/5 grid grid-cols-3 gap-2 text-center text-[8px] font-mono uppercase text-zinc-500">
                        <div className="p-2 rounded-lg bg-black/40 border border-white/5 space-y-0.5">
                          <span className="block font-bold text-[7px] text-zinc-600">TOUR BUS</span>
                           <span className="block font-black text-[#C5A059] truncate">{activeConsoleTour.tourBus || 'Standard Van'}</span>
                        </div>
                        <div className="p-2 rounded-lg bg-black/40 border border-white/5 space-y-0.5">
                          <span className="block font-bold text-[7px] text-zinc-600">LIVE BAND</span>
                           <span className="block font-black text-[#C5A059] truncate">{activeConsoleTour.backingBand || 'Backing Tracks'}</span>
                        </div>
                        <div className="p-2 rounded-lg bg-black/40 border border-white/5 space-y-0.5">
                          <span className="block font-bold text-[7px] text-zinc-600">PRODUCTION</span>
                           <span className="block font-black text-[#C5A059] truncate">{activeConsoleTour.stageProduction || 'Basic Lighting'}</span>
                        </div>
                      </div>
                    </div>

                    {/* Operations Log */}
                    <div className="p-6 rounded-2xl border border-white/5 space-y-6 shadow-xl bg-[#0d0d14]/60 relative overflow-hidden group font-mono">
                       <div className="absolute top-0 right-0 p-8 opacity-5 scale-[2.5] pointer-events-none group-hover:rotate-12 transition-all duration-1000 text-zinc-500"><Icons.Terminal /></div>
                       <div className="space-y-2 relative z-10">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-lg bg-zinc-800 flex items-center justify-center text-zinc-400 border border-white/10">
                              <Icons.Activity size={16} />
                            </div>
                            <h3 className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">{activeConsoleTour.status === 'Active' ? 'Live Operations Log' : 'Post-Tour Summary'}</h3>
                          </div>
                          <p className="text-[9px] font-bold text-zinc-500 uppercase leading-relaxed italic">
                            {activeConsoleTour.status === 'Active' ? 'Real-time telemetry and field reports from the road.' : 'Final telemetry and historical data from the concluded tour.'}
                          </p>
                       </div>
                       <div className="space-y-3 relative z-10">
                          {tourIncidents.length > 0 ? (
                            tourIncidents.map((incident, i) => (
                              <div key={i} className="flex gap-3 p-4 rounded-xl bg-black/40 border border-white/5 animate-in slide-in-from-left-4 duration-500 hover:bg-white/[0.02] transition-all">
                                 <span className="text-[#C5A059] font-bold text-[9px] shrink-0">[{new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}]</span>
                                 <p className="text-[10px] text-zinc-400 leading-relaxed italic font-bold">{incident}</p>
                              </div>
                            ))
                          ) : (
                            <div className="p-8 text-center space-y-4 opacity-30">
                               <div className="w-12 h-12 bg-white/5 rounded-full flex items-center justify-center mx-auto border border-white/5">
                                 <Icons.Activity className="animate-pulse text-[#C5A059]" size={24} />
                               </div>
                               <p className="text-[8px] font-bold uppercase tracking-wider">Awaiting Field Reports...</p>
                            </div>
                          )}
                       </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {view === 'Supporting' && (
          <div className="flex-1 overflow-y-auto custom-scroll p-4 space-y-6 z-10 w-full animate-in fade-in duration-500">
            <div className="flex flex-col gap-3 border-b border-white/5 pb-4">
              <div className="space-y-1">
                <p className="text-[9px] font-bold text-amber-500 uppercase tracking-[0.25em] italic font-mono">SUPPORTING ACT • PARTNERSHIPS</p>
                <h2 className="text-2xl font-extrabold italic uppercase tracking-tighter leading-none text-white">Opening & Tour Support</h2>
                <p className="text-[11px] text-zinc-400 mt-1">
                  Major superstar stadium and arena tours scout rising talent to open their shows.
                </p>
              </div>
              <div className="flex items-center justify-between">
                <p className="text-[8px] font-bold text-zinc-600 uppercase tracking-widest font-mono">OPPORTUNITY</p>
                <span className="px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-amber-500/10 text-amber-400 border border-amber-500/20">
                  Single Invitation (1x)
                </span>
              </div>
            </div>

            {/* Demi Lovato Feature Card: It's Not That Deep Tour */}
            <div className="glass-card rounded-2xl border border-white/10 bg-gradient-to-br from-zinc-950/80 via-zinc-900/40 to-black/90 p-4 shadow-2xl relative overflow-hidden">
              <div className="grid grid-cols-1 gap-4 items-start relative z-10">
                <div className="flex flex-col items-center gap-3">
                  <div className="relative w-full aspect-square max-w-[260px] rounded-2xl overflow-hidden border border-white/15 shadow-2xl group">
                    <img 
                      src={DEMI_LOVATO_TOUR_POSTER} 
                      alt="Demi Lovato - It's Not That Deep Tour" 
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                    <div className="absolute top-2.5 left-2.5 bg-black/85 backdrop-blur-md px-2.5 py-0.5 rounded-full border border-white/15 text-[8px] font-black uppercase tracking-widest text-pink-400">
                      OFFICIAL POSTER
                    </div>
                  </div>

                  <div className="w-full grid grid-cols-2 gap-2 text-center">
                    <div className="p-2.5 rounded-xl bg-white/[0.02] border border-white/5">
                      <p className="text-[8px] font-bold text-zinc-500 uppercase tracking-wider">HEADLINER</p>
                      <p className="text-xs font-black text-white uppercase mt-0.5">Demi Lovato</p>
                    </div>
                    <div className="p-2.5 rounded-xl bg-white/[0.02] border border-white/5">
                      <p className="text-[8px] font-bold text-zinc-500 uppercase tracking-wider">DATES</p>
                      <p className="text-xs font-black text-pink-400 uppercase mt-0.5">19 Arena Shows</p>
                    </div>
                  </div>
                </div>

                {/* Right Column: Offer Details & Actions */}
                <div className="space-y-4">
                      <div className="flex flex-wrap items-center gap-3">
                         {artist.openedForDemiLovato ? (
                           <span className="px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center gap-1.5">
                             <Icons.Check size={12} /> CONFIRMED DIRECT SUPPORT
                           </span>
                         ) : artist.demiLovatoInvitePending ? (
                           <span className="px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest bg-pink-500/20 text-pink-300 border border-pink-500/40 flex items-center gap-1.5 animate-pulse">
                             <Icons.Sparkles size={12} /> INVITATION ACTIVE
                           </span>
                         ) : artist.demiLovatoOfferDeclined ? (
                           <span className="px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest bg-zinc-800 text-zinc-400 border border-zinc-700">
                             INVITATION DECLINED
                           </span>
                         ) : (
                           <span className="px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest bg-pink-500/20 text-pink-400 border border-pink-500/30">
                             SCOUTING REQUIREMENTS
                           </span>
                         )}
                         <span className="text-xs text-zinc-500 font-mono font-bold">•</span>
                         <span className="text-xs font-bold text-zinc-400 uppercase tracking-wider">April 13, 2026 – May 25, 2026</span>
                      </div>

                      <div>
                         <h3 className="text-3xl sm:text-4xl font-black italic uppercase tracking-tight text-white">
                           It's Not That Deep Tour
                         </h3>
                         <p className="text-sm text-zinc-300 mt-2 leading-relaxed">
                           Demi Lovato’s powerhouse North American arena tour. Demi asks pop singers only to open for her, scouting prospective supporting acts 3 months before the tour begins on April 13, 2026.
                         </p>
                      </div>

                      {/* State 1: Already Opened For Demi Lovato */}
                      {artist.openedForDemiLovato && (
                        <div className="space-y-6 pt-2">
                           <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                              <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/5">
                                 <p className="text-[8px] font-bold text-zinc-500 uppercase tracking-widest">Support Guarantee</p>
                                 <p className="text-xl font-black text-emerald-400 mt-0.5">$450,000</p>
                              </div>
                              <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/5">
                                 <p className="text-[8px] font-bold text-zinc-500 uppercase tracking-widest">New Fans</p>
                                 <p className="text-xl font-black text-pink-400 mt-0.5">+200,000</p>
                              </div>
                              <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/5">
                                 <p className="text-[8px] font-bold text-zinc-500 uppercase tracking-widest">Pop Boost</p>
                                 <p className="text-xl font-black text-purple-400 mt-0.5">+30% Spins</p>
                              </div>
                              <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/5">
                                 <p className="text-[8px] font-bold text-zinc-500 uppercase tracking-widest">Announcement</p>
                                 <p className="text-xl font-black text-blue-400 mt-0.5">@chartdata</p>
                              </div>
                           </div>

                           {/* Chart Data Tweet Preview */}
                           <div className="p-6 rounded-2xl bg-black/60 border border-white/10 space-y-4">
                              <div className="flex items-center gap-3">
                                 <img src={CHART_DATA_AVATAR} className="w-10 h-10 rounded-full" alt="chart data" />
                                 <div>
                                    <div className="flex items-center gap-1.5">
                                       <span className="font-bold text-sm text-white">chart data</span>
                                       <Icons.Check size={14} className="text-blue-400 fill-blue-400" />
                                    </div>
                                    <span className="text-xs text-zinc-500 font-mono">@chartdata • Official Tour Report</span>
                                 </div>
                              </div>
                              <p className="text-sm text-zinc-200 whitespace-pre-line leading-relaxed">
                                {`.@${(artist.name || '').replace(/\s+/g, '')} will officially join @ddlovato as direct support on her 'It's Not That Deep Tour'.\n\nThe 19-date arena run kicks off April 13, 2026 through May 25, 2026.`}
                              </p>
                              <div className="grid grid-cols-2 gap-1 rounded-2xl overflow-hidden border border-white/10 aspect-[2/1] max-w-md">
                                 <div className="relative h-full w-full bg-black">
                                    <img src={DEMI_LOVATO_TOUR_POSTER} className="w-full h-full object-cover" alt="Demi Lovato Poster" />
                                 </div>
                                 <div className="relative h-full w-full bg-zinc-900">
                                    <img src={artist.profilePic} className="w-full h-full object-cover" alt={artist.name} />
                                 </div>
                              </div>
                           </div>
                        </div>
                      )}

                      {/* State 2: Invitation is Pending Choice */}
                      {artist.demiLovatoInvitePending && (
                        <div className="space-y-6 pt-2">
                           <div className="p-6 rounded-2xl bg-pink-500/10 border border-pink-500/30 space-y-4">
                              <div className="flex items-center gap-3">
                                 <div className="w-10 h-10 rounded-xl bg-pink-500/20 text-pink-300 flex items-center justify-center font-black text-lg">
                                   🎤
                                 </div>
                                 <div>
                                    <h4 className="text-base font-black text-pink-300 uppercase italic">
                                      Demi Lovato Has Invited You
                                    </h4>
                                    <p className="text-xs text-zinc-400">
                                      Direct Supporting Act Slot • 19 Arena Dates (April 13, 2026 – May 25, 2026)
                                    </p>
                                 </div>
                              </div>

                              <ul className="text-xs text-zinc-300 space-y-2 border-t border-white/10 pt-3">
                                 <li className="flex items-center gap-2">
                                   <Icons.Check size={14} className="text-pink-400 shrink-0" />
                                   <span><strong>$450,000 Guaranteed Payout</strong> deposited straight into your fleet budget.</span>
                                 </li>
                                 <li className="flex items-center gap-2">
                                   <Icons.Check size={14} className="text-pink-400 shrink-0" />
                                   <span><strong>+200,000 Pop Fans</strong> gained from packed arena audiences.</span>
                                 </li>
                                 <li className="flex items-center gap-2">
                                   <Icons.Check size={14} className="text-pink-400 shrink-0" />
                                   <span><strong>+30% Pop Radio Spins & Streaming Boost</strong> across all platforms for 30 days.</span>
                                 </li>
                                 <li className="flex items-center gap-2">
                                   <Icons.Check size={14} className="text-pink-400 shrink-0" />
                                   <span><strong>Official @chartdata Tweet</strong> posted with her tour poster and your profile picture.</span>
                                 </li>
                              </ul>

                              <p className="text-[10px] text-pink-400/80 font-bold uppercase tracking-wider italic">
                                Note: Demi Lovato scouts pop singers 3 months prior to tour launch. You only get asked 1x in your career.
                              </p>
                           </div>

                           <div className="flex flex-wrap gap-4 pt-2">
                              <button 
                                onClick={handleAcceptDemiLovato}
                                className="px-8 py-4 rounded-2xl bg-gradient-to-r from-pink-500 to-rose-500 hover:from-pink-400 hover:to-rose-400 text-white font-black text-xs uppercase tracking-widest shadow-xl shadow-pink-500/20 transition-all active:scale-95 flex items-center gap-2"
                              >
                                 <Icons.Check size={16} /> ACCEPT & OPEN FOR DEMI LOVATO
                              </button>
                              <button 
                                onClick={handleDeclineDemiLovato}
                                className="px-6 py-4 rounded-2xl bg-white/5 hover:bg-white/10 text-zinc-400 hover:text-white font-bold text-xs uppercase tracking-widest border border-white/10 transition-all"
                              >
                                 DECLINE INVITATION
                              </button>
                           </div>
                        </div>
                      )}

                      {/* State 3: Offer Declined */}
                      {artist.demiLovatoOfferDeclined && (
                        <div className="p-6 rounded-2xl bg-white/[0.02] border border-white/5 space-y-2">
                           <p className="text-xs font-bold text-zinc-400 uppercase tracking-widest">INVITATION CLOSED</p>
                           <p className="text-sm text-zinc-500">
                             You previously declined Demi Lovato’s offer. In line with arena tour logistics, this invitation is only presented once per career.
                           </p>
                        </div>
                      )}

                      {/* State 4: Criteria in progress / Not yet eligible */}
                      {!artist.openedForDemiLovato && !artist.demiLovatoInvitePending && !artist.demiLovatoOfferDeclined && (
                        <div className="space-y-4 pt-2">
                           <h4 className="text-xs font-black text-zinc-400 uppercase tracking-[0.2em]">
                             Industry Criteria to Unlock Invitation
                           </h4>

                           <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                              <div className={`p-4 rounded-2xl border ${isPopArtist ? 'bg-emerald-500/10 border-emerald-500/20' : 'bg-white/[0.02] border-white/5'}`}>
                                 <div className="flex items-center justify-between">
                                    <span className="text-[10px] font-black uppercase text-zinc-400">1. Genre Alignment</span>
                                    {isPopArtist ? (
                                      <span className="text-xs text-emerald-400 font-bold flex items-center gap-1"><Icons.Check size={12} /> Pop Singer</span>
                                    ) : (
                                      <span className="text-xs text-rose-400 font-bold">Pop Singer Only</span>
                                    )}
                                 </div>
                                 <p className="text-xs text-zinc-400 mt-1">Demi Lovato asks pop singers only to open for this tour.</p>
                              </div>

                              <div className={`p-4 rounded-2xl border ${releasedTracks.length >= 1 ? 'bg-emerald-500/10 border-emerald-500/20' : 'bg-white/[0.02] border-white/5'}`}>
                                 <div className="flex items-center justify-between">
                                    <span className="text-[10px] font-black uppercase text-zinc-400">2. Catalog Size</span>
                                    {releasedTracks.length >= 1 ? (
                                      <span className="text-xs text-emerald-400 font-bold flex items-center gap-1"><Icons.Check size={12} /> {releasedTracks.length} Song(s)</span>
                                    ) : (
                                      <span className="text-xs text-amber-400 font-bold">Need ≥ 1 song</span>
                                    )}
                                 </div>
                                 <p className="text-xs text-zinc-400 mt-1">Requires at least 1 released original song in your discography.</p>
                              </div>

                              <div className={`p-4 rounded-2xl border ${isThreeMonthsBeforeDemiTour ? 'bg-emerald-500/10 border-emerald-500/20' : 'bg-white/[0.02] border-white/5'}`}>
                                 <div className="flex items-center justify-between">
                                    <span className="text-[10px] font-black uppercase text-zinc-400">3. Tour Scouting</span>
                                    {isThreeMonthsBeforeDemiTour ? (
                                      <span className="text-xs text-emerald-400 font-bold flex items-center gap-1"><Icons.Check size={12} /> Window Active</span>
                                    ) : (
                                      <span className="text-xs text-amber-400 font-bold">Jan 13, 2026</span>
                                    )}
                                 </div>
                                 <p className="text-xs text-zinc-400 mt-1">Demi asks 3 months before tour starts (tour kicks off April 13, 2026).</p>
                              </div>
                           </div>
                        </div>
                      )}
                   </div>
                </div>
             </div>

            {/* Morgan Wallen Feature Card */}
            <div className="glass-card rounded-2xl border border-white/10 bg-gradient-to-br from-zinc-950/80 via-zinc-900/40 to-black/90 p-4 shadow-2xl relative overflow-hidden">
              <div className="grid grid-cols-1 gap-4 items-start relative z-10">
                <div className="flex flex-col items-center gap-3">
                  <div className="relative w-full aspect-square max-w-[260px] rounded-2xl overflow-hidden border border-white/15 shadow-2xl group">
                    <img 
                      src={MORGAN_WALLEN_TOUR_POSTER} 
                      alt="Morgan Wallen One Night At A Time Tour" 
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                    <div className="absolute top-2.5 left-2.5 bg-black/85 backdrop-blur-md px-2.5 py-0.5 rounded-full border border-white/15 text-[8px] font-black uppercase tracking-widest text-amber-300">
                      OFFICIAL POSTER
                    </div>
                  </div>

                  <div className="w-full grid grid-cols-2 gap-2 text-center">
                    <div className="p-2.5 rounded-xl bg-white/[0.02] border border-white/5">
                      <p className="text-[8px] font-bold text-zinc-500 uppercase tracking-wider">HEADLINER</p>
                      <p className="text-xs font-black text-white uppercase mt-0.5">Morgan Wallen</p>
                    </div>
                    <div className="p-2.5 rounded-xl bg-white/[0.02] border border-white/5">
                      <p className="text-[8px] font-bold text-zinc-500 uppercase tracking-wider">DATES</p>
                      <p className="text-xs font-black text-amber-400 uppercase mt-0.5">24 Stadium Shows</p>
                    </div>
                  </div>
                </div>

                {/* Right Column: Offer Details & Actions */}
                <div className="space-y-4">
                      <div className="flex flex-wrap items-center gap-3">
                         {artist.openedForMorganWallen ? (
                           <span className="px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center gap-1.5">
                             <Icons.Check size={12} /> CONFIRMED DIRECT SUPPORT
                           </span>
                         ) : artist.morganWallenInvitePending ? (
                           <span className="px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest bg-amber-500/20 text-amber-300 border border-amber-500/40 flex items-center gap-1.5 animate-pulse">
                             <Icons.Sparkles size={12} /> INVITATION ACTIVE
                           </span>
                         ) : artist.morganWallenOfferDeclined ? (
                           <span className="px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest bg-zinc-800 text-zinc-400 border border-zinc-700">
                             INVITATION DECLINED
                           </span>
                         ) : (
                           <span className="px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest bg-blue-500/20 text-blue-400 border border-blue-500/30">
                             SCOUTING REQUIREMENTS
                           </span>
                         )}
                         <span className="text-xs text-zinc-500 font-mono font-bold">•</span>
                         <span className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Stadium & Arena Tour</span>
                      </div>

                      <div>
                         <h3 className="text-3xl sm:text-4xl font-black italic uppercase tracking-tight text-white">
                           One Night At A Time Tour
                         </h3>
                         <p className="text-sm text-zinc-300 mt-2 leading-relaxed">
                           Morgan Wallen’s record-shattering global stadium tour. Morgan only asks authentic Country artists with catalog depth to open for him, offering direct exposure to millions of passionate live country fans.
                         </p>
                      </div>

                      {/* State 1: Already Opened For Morgan Wallen */}
                      {artist.openedForMorganWallen && (
                        <div className="space-y-6 pt-2">
                           <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                              <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/5">
                                 <p className="text-[8px] font-bold text-zinc-500 uppercase tracking-widest">Support Guarantee</p>
                                 <p className="text-xl font-black text-emerald-400 mt-0.5">$500,000</p>
                              </div>
                              <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/5">
                                 <p className="text-[8px] font-bold text-zinc-500 uppercase tracking-widest">New Fans</p>
                                 <p className="text-xl font-black text-blue-400 mt-0.5">+250,000</p>
                              </div>
                              <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/5">
                                 <p className="text-[8px] font-bold text-zinc-500 uppercase tracking-widest">Country Boost</p>
                                 <p className="text-xl font-black text-amber-400 mt-0.5">+30% Spins</p>
                              </div>
                              <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/5">
                                 <p className="text-[8px] font-bold text-zinc-500 uppercase tracking-widest">Announcement</p>
                                 <p className="text-xl font-black text-purple-400 mt-0.5">@chartdata</p>
                              </div>
                           </div>

                           {/* Chart Data Tweet Preview */}
                           <div className="p-6 rounded-2xl bg-black/60 border border-white/10 space-y-4">
                              <div className="flex items-center gap-3">
                                 <img src={CHART_DATA_AVATAR} className="w-10 h-10 rounded-full" alt="chart data" />
                                 <div>
                                    <div className="flex items-center gap-1.5">
                                       <span className="font-bold text-sm text-white">chart data</span>
                                       <Icons.Check size={14} className="text-blue-400 fill-blue-400" />
                                    </div>
                                    <span className="text-xs text-zinc-500 font-mono">@chartdata • Official Tour Report</span>
                                 </div>
                              </div>
                              <p className="text-sm text-zinc-200 whitespace-pre-line leading-relaxed">
                                {`.@${(artist.name || '').replace(/\s+/g, '')} will officially join @MorganWallen as the direct supporting act on his record-breaking 'One Night At A Time Tour'.\n\nShows kick off across major stadiums and arenas.`}
                              </p>
                              <div className="grid grid-cols-2 gap-1 rounded-2xl overflow-hidden border border-white/10 aspect-[2/1] max-w-md">
                                 <div className="relative h-full w-full bg-black">
                                    <img src={MORGAN_WALLEN_TOUR_POSTER} className="w-full h-full object-cover" alt="Morgan Wallen Poster" />
                                 </div>
                                 <div className="relative h-full w-full bg-zinc-900">
                                    <img src={artist.profilePic} className="w-full h-full object-cover" alt={artist.name} />
                                 </div>
                              </div>
                           </div>
                        </div>
                      )}

                      {/* State 2: Invitation is Pending Choice */}
                      {artist.morganWallenInvitePending && (
                        <div className="space-y-6 pt-2">
                           <div className="p-6 rounded-2xl bg-amber-500/10 border border-amber-500/30 space-y-4">
                              <div className="flex items-center gap-3">
                                 <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-300 flex items-center justify-center font-black text-lg">
                                   🤠
                                 </div>
                                 <div>
                                    <h4 className="text-base font-black text-amber-300 uppercase italic">
                                      Morgan Wallen Has Invited You
                                    </h4>
                                    <p className="text-xs text-zinc-400">
                                      Direct Supporting Act Slot • 24 Stadium Dates across the country
                                    </p>
                                 </div>
                              </div>

                              <ul className="text-xs text-zinc-300 space-y-2 border-t border-white/10 pt-3">
                                 <li className="flex items-center gap-2">
                                   <Icons.Check size={14} className="text-amber-400 shrink-0" />
                                   <span><strong>$500,000 Guaranteed Payout</strong> deposited straight into your fleet budget.</span>
                                 </li>
                                 <li className="flex items-center gap-2">
                                   <Icons.Check size={14} className="text-amber-400 shrink-0" />
                                   <span><strong>+250,000 Country Fans</strong> gained from 1,200,000+ stadium attendees.</span>
                                 </li>
                                 <li className="flex items-center gap-2">
                                   <Icons.Check size={14} className="text-amber-400 shrink-0" />
                                   <span><strong>+30% Country Radio Spins & Streaming Boost</strong> across all platforms for 30 days.</span>
                                 </li>
                                 <li className="flex items-center gap-2">
                                   <Icons.Check size={14} className="text-amber-400 shrink-0" />
                                   <span><strong>Official @chartdata Tweet</strong> posted with his tour poster and your profile picture.</span>
                                 </li>
                              </ul>

                              <p className="text-[10px] text-amber-400/80 font-bold uppercase tracking-wider italic">
                                Note: You only get asked 1x in your career. If declined, the slot is permanently passed.
                              </p>
                           </div>

                           <div className="flex flex-wrap gap-4 pt-2">
                              <button 
                                onClick={handleAcceptMorganWallen}
                                className="px-8 py-4 rounded-2xl bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-black font-black text-xs uppercase tracking-widest shadow-xl shadow-amber-500/20 transition-all active:scale-95 flex items-center gap-2"
                              >
                                 <Icons.Check size={16} /> ACCEPT & OPEN FOR MORGAN WALLEN
                              </button>
                              <button 
                                onClick={handleDeclineMorganWallen}
                                className="px-6 py-4 rounded-2xl bg-white/5 hover:bg-white/10 text-zinc-400 hover:text-white font-bold text-xs uppercase tracking-widest border border-white/10 transition-all"
                              >
                                 DECLINE INVITATION
                              </button>
                           </div>
                        </div>
                      )}

                      {/* State 3: Offer Declined */}
                      {artist.morganWallenOfferDeclined && (
                        <div className="p-6 rounded-2xl bg-white/[0.02] border border-white/5 space-y-2">
                           <p className="text-xs font-bold text-zinc-400 uppercase tracking-widest">INVITATION CLOSED</p>
                           <p className="text-sm text-zinc-500">
                             You previously declined Morgan Wallen’s offer. In line with stadium tour logistics, this invitation is only presented once per career.
                           </p>
                        </div>
                      )}

                      {/* State 4: Criteria in progress / Not yet eligible */}
                      {!artist.openedForMorganWallen && !artist.morganWallenInvitePending && !artist.morganWallenOfferDeclined && (
                        <div className="space-y-4 pt-2">
                           <h4 className="text-xs font-black text-zinc-400 uppercase tracking-[0.2em]">
                             Industry Criteria to Unlock Invitation
                           </h4>

                           <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              <div className={`p-4 rounded-2xl border ${isCountryArtist ? 'bg-emerald-500/10 border-emerald-500/20' : 'bg-white/[0.02] border-white/5'}`}>
                                 <div className="flex items-center justify-between">
                                    <span className="text-[10px] font-black uppercase text-zinc-400">1. Genre Alignment</span>
                                    {isCountryArtist ? (
                                      <span className="text-xs text-emerald-400 font-bold flex items-center gap-1"><Icons.Check size={12} /> Country Artist</span>
                                    ) : (
                                      <span className="text-xs text-rose-400 font-bold">Must be Country</span>
                                    )}
                                 </div>
                                 <p className="text-xs text-zinc-400 mt-1">Morgan Wallen exclusively asks Country artists to open for his tour.</p>
                              </div>

                              <div className={`p-4 rounded-2xl border ${releasedTracks.length >= 1 ? 'bg-emerald-500/10 border-emerald-500/20' : 'bg-white/[0.02] border-white/5'}`}>
                                 <div className="flex items-center justify-between">
                                    <span className="text-[10px] font-black uppercase text-zinc-400">2. Catalog Size</span>
                                    {releasedTracks.length >= 1 ? (
                                      <span className="text-xs text-emerald-400 font-bold flex items-center gap-1"><Icons.Check size={12} /> {releasedTracks.length} Released Song(s)</span>
                                    ) : (
                                      <span className="text-xs text-amber-400 font-bold">Need ≥ 1 song</span>
                                    )}
                                 </div>
                                 <p className="text-xs text-zinc-400 mt-1">Requires at least 1 released original song in your discography.</p>
                              </div>

                              <div className={`p-4 rounded-2xl border ${tenMonthSong ? 'bg-emerald-500/10 border-emerald-500/20' : 'bg-white/[0.02] border-white/5'} sm:col-span-2`}>
                                 <div className="flex items-center justify-between">
                                    <span className="text-[10px] font-black uppercase text-zinc-400">3. Song Maturity (10 Months Old)</span>
                                    {tenMonthSong ? (
                                      <span className="text-xs text-emerald-400 font-bold flex items-center gap-1">
                                        <Icons.Check size={12} /> "{tenMonthSong.title}" is 10+ months old!
                                      </span>
                                    ) : (
                                      <span className="text-xs text-amber-400 font-bold">Waiting for song to reach 10 months</span>
                                    )}
                                 </div>
                                 <p className="text-xs text-zinc-400 mt-1">
                                   Morgan Wallen asks you after you have released a song and it has matured for a full 10 months. You only get asked 1x.
                                 </p>
                              </div>
                           </div>
                        </div>
                      )}
                   </div>
                </div>
             </div>
          </div>
        )}
        {view === 'Builder' && (
          <div className="flex-1 flex flex-col overflow-y-auto custom-scroll p-4 space-y-6 bg-[#0a0a0f]/80 z-30 animate-in slide-in-from-right-10 duration-500">
            <div className="flex bg-black/60 p-1 rounded-xl border border-white/5 shadow-inner shrink-0">
              {['Logistics', 'Production', 'Setlist'].map(step => (
                <button 
                  key={step}
                  onClick={() => setBuilderStep(step as any)}
                  className={`flex-1 py-2.5 rounded-lg text-[9px] font-bold uppercase tracking-[0.15em] transition-all duration-300 ${
                    builderStep === step ? 'bg-[#C5A059] text-black font-black shadow-lg shadow-[#C5A059]/20' : 'text-zinc-500 hover:text-zinc-300'
                  }`}
                >
                  {step}
                </button>
              ))}
            </div>

               {builderStep === 'Logistics' && (
                 <div className="space-y-10 animate-in fade-in slide-in-from-left-4 duration-500">
                    <div className="space-y-3">
                       <label className="text-[9px] font-bold text-zinc-500 uppercase tracking-[0.35em] px-1 font-mono">Brand Identity</label>
                       <input 
                         type="text" 
                         value={tourName}
                         onChange={(e) => setTourName(e.target.value)}
                         className="w-full h-16 px-6 rounded-xl bg-black/40 border border-white/5 font-bold text-lg uppercase italic focus:border-[#C5A059] focus:shadow-[0_0_15px_rgba(197,160,89,0.15)] transition-all outline-none shadow-inner text-white placeholder-zinc-700"
                         placeholder="ENTER TOUR NAME..."
                       />
                    </div>

                    <div className="space-y-4">
                       <label className="text-[9px] font-bold text-zinc-500 uppercase tracking-[0.35em] px-1 font-mono">Operational Scale</label>
                       <div className="grid grid-cols-1 gap-2">
                         {[TourType.BARS_CLUBS, TourType.MINI_TOUR, TourType.THEATER_TOUR, TourType.ARENA_TOUR, TourType.STADIUM_TOUR].map(type => (
                           <button 
                             key={type}
                             onClick={() => { setSelectedType(type); setSelectedVenues([]); setVenueSettings({}); }}
                             className={`p-4 rounded-xl border text-left transition-all duration-300 relative overflow-hidden group ${
                               selectedType === type ? 'border-[#C5A059] bg-[#C5A059]/10 shadow-xl' : 'border-white/5 bg-white/[0.01] hover:bg-white/[0.03]'
                             }`}
                           >
                             <div className="relative z-10 flex justify-between items-center">
                               <p className={`font-extrabold uppercase italic text-md tracking-tight transition-colors ${selectedType === type ? 'text-[#C5A059]' : 'text-zinc-400 group-hover:text-white'}`}>{type}</p>
                               <div className={`w-2 h-2 rounded-full transition-all duration-300 ${selectedType === type ? 'bg-[#C5A059] shadow-[0_0_10px_rgba(197,160,89,1)]' : 'bg-zinc-800'}`} />
                             </div>
                           </button>
                         ))}
                       </div>
                    </div>

                   <div className="space-y-6">
                      <div className="flex items-center justify-between px-1">
                        <label className="text-[9px] font-bold text-zinc-500 uppercase tracking-[0.35em] font-mono">Itinerary Stops</label>
                        <span className="text-[9px] font-bold text-[#C5A059] uppercase tracking-wider font-mono bg-[#C5A059]/15 px-2.5 py-1 rounded-md">{selectedVenues.length} SELECTED</span>
                      </div>
                      <div className="space-y-4">
                        {selectedVenues.map(venue => (
                          <div key={venue.id} className="p-6 rounded-2xl bg-[#0d0d14]/90 border border-white/5 space-y-5 animate-in slide-in-from-left-4 duration-500 shadow-xl relative overflow-hidden">
                             <div className="absolute top-0 right-0 p-6 opacity-5 scale-[1.5] pointer-events-none text-[#C5A059]"><Icons.Globe /></div>
                             <div className="flex justify-between items-start relative z-10">
                                <div>
                                   <h4 className="text-lg font-extrabold italic uppercase tracking-tight text-white leading-none">{venue.name}</h4>
                                   <p className="text-[9px] font-bold text-zinc-500 uppercase tracking-widest mt-1">{venue.city}</p>
                                </div>
                                <button onClick={() => handleToggleVenue(venue)} className="p-2 bg-rose-500/10 text-rose-400 hover:text-rose-300 rounded-full hover:bg-rose-500/20 transition-all active:scale-95"><Icons.Exit size={14} /></button>
                             </div>

                             <div className="grid grid-cols-2 gap-4 relative z-10">
                                <div className="space-y-2">
                                   <p className="text-[8px] font-bold text-zinc-600 uppercase tracking-widest px-0.5 font-mono">Stay Duration</p>
                                   <div className="flex bg-black/60 p-0.5 rounded-lg border border-white/5">
                                      {[1, 2, 3].map(n => (
                                        <button 
                                          key={n} 
                                          onClick={() => updateVenueNights(venue.id, n)}
                                          className={`flex-1 py-1.5 rounded text-[9px] font-extrabold transition-all duration-300 ${venueSettings[venue.id]?.nights === n ? 'bg-[#C5A059] text-black shadow-lg font-black' : 'text-zinc-500 hover:text-zinc-300'}`}
                                        >
                                          {n}N
                                        </button>
                                      ))}
                                   </div>
                                </div>
                                <div className="space-y-2 text-right">
                                   <p className="text-[8px] font-bold text-zinc-600 uppercase tracking-widest px-0.5 font-mono">Lease Cost</p>
                                   <p className="text-lg font-black text-emerald-400 pt-1.5">{formatCurrency(venue.cost * (venueSettings[venue.id]?.nights || 1))}</p>
                                </div>
                             </div>

                             <div className="space-y-4 pt-4 border-t border-white/5 relative z-10">
                                <div className="space-y-2">
                                   <p className="text-[8px] font-bold text-zinc-600 uppercase tracking-widest px-0.5 font-mono">Commencement Schedule</p>
                                   <div className="grid grid-cols-3 gap-2">
                                      <select 
                                        value={venueSettings[venue.id]?.startDate.month} 
                                        onChange={e => updateVenueDate(venue.id, 'month', parseInt(e.target.value))}
                                        className="bg-black/80 border border-white/5 p-2 rounded-lg text-[10px] font-bold uppercase tracking-widest outline-none appearance-none cursor-pointer text-zinc-300 focus:border-[#C5A059] focus:text-white text-center"
                                      >
                                        {MONTHS.map((m, i) => <option key={m} value={i} className="bg-zinc-950">{m.slice(0,3)}</option>)}
                                      </select>
                                      <input 
                                        type="number" min="1" max="31" 
                                        value={venueSettings[venue.id]?.startDate.day} 
                                        onChange={e => updateVenueDate(venue.id, 'day', parseInt(e.target.value))}
                                        className="bg-black/80 border border-white/5 p-2 rounded-lg text-center font-bold text-xs outline-none text-white focus:border-[#C5A059]" 
                                      />
                                      <input 
                                        type="number" 
                                        value={venueSettings[venue.id]?.startDate.year} 
                                        onChange={e => updateVenueDate(venue.id, 'year', parseInt(e.target.value))}
                                        className="bg-black/80 border border-white/5 p-2 rounded-lg text-center font-bold text-xs outline-none text-white focus:border-[#C5A059]" 
                                      />
                                   </div>
                                </div>

                                <div className="space-y-2.5">
                                   <p className="text-[8px] font-bold text-zinc-600 uppercase tracking-widest px-0.5 font-mono">Tiered Pricing Strategy</p>
                                   <div className="space-y-1.5">
                                      {venue.tiers?.map(tier => (
                                        <div key={tier.name} className="flex items-center justify-between p-3 bg-black/60 rounded-xl border border-white/5">
                                           <div className="space-y-0.5">
                                             <p className="text-[10px] font-bold text-zinc-300 uppercase tracking-tight italic">{tier.name}</p>
                                             <p className="text-[8px] font-bold text-zinc-600 uppercase font-mono">{(tier.capacity || 0).toLocaleString()} SEATS</p>
                                           </div>
                                           <div className="flex items-center gap-2">
                                              <span className="text-[10px] font-bold text-emerald-500 font-mono">$</span>
                                              <input 
                                                 type="number" 
                                                 value={venueSettings[venue.id]?.prices[tier.name] || 0}
                                                 onChange={(e) => updateVenuePrice(venue.id, tier.name, parseInt(e.target.value) || 0)}
                                                 className="w-16 bg-transparent text-right font-bold text-sm outline-none text-white border-b border-white/10 focus:border-[#C5A059] transition-all"
                                              />
                                           </div>
                                        </div>
                                      ))}
                                   </div>
                                </div>
                             </div>
                          </div>
                        ))}
                        {selectedVenues.length === 0 && (
                          <div className="p-16 text-center border-2 border-dashed border-white/5 rounded-2xl flex flex-col items-center justify-center gap-4 opacity-30 bg-black/20">
                            <div className="w-12 h-12 rounded-full border border-white/10 flex items-center justify-center animate-bounce text-zinc-500"><Icons.ArrowLeft className="rotate-[270deg]" size={16} /></div>
                            <p className="text-[9px] font-bold uppercase tracking-[0.25em] italic text-zinc-500">Search and Pick Locations</p>
                          </div>
                        )}
                      </div>
                   </div>
                 </div>
               )}

               {builderStep === 'Production' && (
                 <div className="space-y-10 animate-in fade-in slide-in-from-left-4 duration-500">
                    <div className="space-y-3">
                       <label className="text-[9px] font-bold text-zinc-500 uppercase tracking-[0.35em] px-1 font-mono">Promotional Art</label>
                       <div 
                         onClick={() => posterInputRef.current?.click()}
                         className="w-full aspect-[21/9] rounded-xl bg-zinc-950 border border-white/5 hover:border-[#C5A059] transition-all cursor-pointer flex flex-col items-center justify-center overflow-hidden relative group shadow-inner"
                       >
                          {tourPoster ? (
                            <img src={tourPoster} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-[4s]" />
                          ) : (
                            <div className="text-center space-y-2 opacity-30 group-hover:opacity-100 transition-opacity">
                              <Icons.Upload size={20} className="mx-auto text-[#C5A059]" />
                              <p className="text-[9px] font-bold uppercase tracking-widest font-mono">Select Visual Asset</p>
                            </div>
                          )}
                          <input type="file" ref={posterInputRef} className="hidden" accept="image/*" onChange={handleImageUpload} />
                       </div>
                    </div>

                    <div className="space-y-4">
                       <label className="text-[9px] font-bold text-zinc-500 uppercase tracking-[0.35em] px-1 font-mono">Pre-Sale Strategy</label>
                       <div className="p-6 rounded-2xl bg-[#0d0d14]/90 border border-white/5 space-y-5 shadow-xl">
                         <div className="flex justify-between items-center">
                           <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest font-mono">Pre-Sale Duration</p>
                           <p className="text-xl font-black text-[#C5A059] italic">{preSaleDuration} DAYS</p>
                         </div>
                         <input 
                           type="range" 
                           min="30" 
                           max="180" 
                           step="10"
                           value={preSaleDuration}
                           onChange={(e) => {
                             const newDuration = parseInt(e.target.value);
                             setPreSaleDuration(newDuration);
                             // Update all existing venue start dates
                             const newSettings = { ...venueSettings };
                             let currentOffset = newDuration;
                             selectedVenues.forEach((v, i) => {
                               if (i === 0) {
                                 newSettings[v.id].startDate = getFutureDate({ day: artist.currentDay, month: artist.currentMonth, year: artist.currentYear }, currentOffset);
                               } else {
                                 const prevVenue = selectedVenues[i - 1];
                                 const prevSettings = newSettings[prevVenue.id];
                                 newSettings[v.id].startDate = getFutureDate(prevSettings.startDate, prevSettings.nights + 2);
                               }
                             });
                             setVenueSettings(newSettings);
                           }}
                           className="w-full h-1.5 bg-zinc-900 rounded-lg appearance-none cursor-pointer accent-[#C5A059]"
                         />
                         <p className="text-[9px] font-bold text-zinc-500 uppercase leading-relaxed font-mono">
                           Longer pre-sales build more hype and guarantee higher attendance, but delay your revenue stream. Minimum 30 days required.
                         </p>
                       </div>
                    </div>

                    {/* Tour Bus Section */}
                    <div className="space-y-4">
                       <label className="text-[9px] font-bold text-zinc-500 uppercase tracking-[0.35em] px-1 font-mono">Tour Bus Fleet</label>
                       <div className="grid grid-cols-1 gap-2.5">
                         {[
                           { id: 'Standard Van', label: 'STANDARD VAN', cost: 2000, desc: 'Base road transportation. Simple travel arrangements.', icon: <Icons.Activity size={14} className="text-zinc-400" /> },
                           { id: 'Deluxe Tour Coach', label: 'DELUXE TOUR COACH', cost: 25000, desc: 'Bunk beds & kitchen. Saves vocals and provides travel comfort (+15% vocal recovery).', icon: <Icons.Truck size={14} className="text-[#C5A059]" /> },
                           { id: 'Ultra-Luxury Suite Bus', label: 'ULTRA-LUXURY SUITE BUS', cost: 80000, desc: 'Master suite & studio space. High vocal protection (+30% vocal recovery).', icon: <Icons.Star size={14} className="text-amber-400" /> }
                         ].map(bus => (
                           <button
                             key={bus.id}
                             type="button"
                             onClick={() => setSelectedBus(bus.id)}
                             className={`p-4 rounded-xl border text-left transition-all duration-300 group ${
                               selectedBus === bus.id ? 'border-[#C5A059] bg-[#C5A059]/10 shadow-xl' : 'border-white/5 bg-white/[0.01] hover:bg-white/[0.03]'
                             }`}
                           >
                             <div className="flex items-center gap-4">
                               <div className={`w-10 h-10 rounded-lg flex items-center justify-center transition-all ${selectedBus === bus.id ? 'bg-[#C5A059]/20 text-white shadow-lg' : 'bg-zinc-950 text-zinc-600'}`}>
                                 {bus.icon}
                               </div>
                               <div className="flex-1 min-w-0">
                                 <div className="flex justify-between items-baseline">
                                   <p className={`font-extrabold uppercase italic text-sm tracking-tight transition-colors ${selectedBus === bus.id ? 'text-[#C5A059]' : 'text-zinc-400 group-hover:text-white'}`}>{bus.label}</p>
                                   <p className="text-xs font-black font-mono text-emerald-400">{formatCurrency(bus.cost)}</p>
                                 </div>
                                 <p className="text-[8px] font-bold text-zinc-600 uppercase tracking-wider mt-0.5 font-mono leading-relaxed">{bus.desc}</p>
                               </div>
                               <div className={`w-3.5 h-3.5 rounded-full border-2 transition-all ${selectedBus === bus.id ? 'bg-[#C5A059] border-[#C5A059]' : 'border-white/10'}`} />
                             </div>
                           </button>
                         ))}
                       </div>
                    </div>

                    {/* Backing Band Section */}
                    <div className="space-y-4">
                       <label className="text-[9px] font-bold text-zinc-500 uppercase tracking-[0.35em] px-1 font-mono">Backing Live Band</label>
                       <div className="grid grid-cols-1 gap-2.5">
                         {[
                           { id: 'Backing Tracks', label: 'BACKING TRACKS', cost: 0, desc: 'Perform using standard studio files. Standard vocal strain and performance.', icon: <Icons.VolumeX size={14} className="text-zinc-400" /> },
                           { id: 'Session Musicians', label: 'SESSION MUSICIANS', cost: 15000, desc: 'Professional session crew. +5% show rating, reduces vocal strain by 15%.', icon: <Icons.UserCheck size={14} className="text-[#C5A059]" /> },
                           { id: 'Elite Touring Band', label: 'ELITE TOURING BAND', cost: 50000, desc: 'A tight-knit, premium backing group. +15% show rating, reduces vocal strain by 30%.', icon: <Icons.Music size={14} className="text-[#C5A059]" /> },
                           { id: 'Grammy-Nominated Band', label: 'GRAMMY-NOMINATED BAND', cost: 150000, desc: 'Master instrumentalists. Unmatched power: +25% show rating, -50% vocal strain.', icon: <Icons.Award size={14} className="text-amber-400" /> }
                         ].map(band => (
                           <button
                             key={band.id}
                             type="button"
                             onClick={() => setSelectedBand(band.id)}
                             className={`p-4 rounded-xl border text-left transition-all duration-300 group ${
                               selectedBand === band.id ? 'border-[#C5A059] bg-[#C5A059]/10 shadow-xl' : 'border-white/5 bg-white/[0.01] hover:bg-white/[0.03]'
                             }`}
                           >
                             <div className="flex items-center gap-4">
                               <div className={`w-10 h-10 rounded-lg flex items-center justify-center transition-all ${selectedBand === band.id ? 'bg-[#C5A059]/20 text-white shadow-lg' : 'bg-zinc-950 text-zinc-600'}`}>
                                 {band.icon}
                               </div>
                               <div className="flex-1 min-w-0">
                                 <div className="flex justify-between items-baseline">
                                   <p className={`font-extrabold uppercase italic text-sm tracking-tight transition-colors ${selectedBand === band.id ? 'text-[#C5A059]' : 'text-zinc-400 group-hover:text-white'}`}>{band.label}</p>
                                   <p className="text-xs font-black font-mono text-emerald-400">{formatCurrency(band.cost)}</p>
                                 </div>
                                 <p className="text-[8px] font-bold text-zinc-600 uppercase tracking-wider mt-0.5 font-mono leading-relaxed">{band.desc}</p>
                               </div>
                               <div className={`w-3.5 h-3.5 rounded-full border-2 transition-all ${selectedBand === band.id ? 'bg-[#C5A059] border-[#C5A059]' : 'border-white/10'}`} />
                             </div>
                           </button>
                         ))}
                       </div>
                    </div>

                    {/* Stage Production Section */}
                    <div className="space-y-4">
                       <label className="text-[9px] font-bold text-zinc-500 uppercase tracking-[0.35em] px-1 font-mono">Stage Production Setup</label>
                       <div className="grid grid-cols-1 gap-2.5">
                         {[
                           { id: 'Basic Lighting', label: 'BASIC LIGHTING', cost: 10000, desc: 'Standard club/theater rigs. Base visibility & attendance.', icon: <Icons.Volume size={14} className="text-zinc-400" /> },
                           { id: 'Advanced Lasers & Pyro', label: 'ADVANCED LASERS & PYRO', cost: 50000, desc: 'Laser display arrays and stage fireballs. Boosts attendance/revenue (+10%).', icon: <Icons.Activity size={14} className="text-[#C5A059]" /> },
                           { id: 'High-Tech LED Stage', label: 'HIGH-TECH LED STAGE', cost: 120000, desc: 'Panoramic LED backdrops and custom visuals. Boosts attendance/revenue (+20%).', icon: <Icons.Layers size={14} className="text-[#C5A059]" /> },
                           { id: '3D Holograms & Flying Rig', label: '3D HOLOGRAMS & FLYING RIG', cost: 300000, desc: '3D holograms and aerial performance rigs. Exceptional demand (+35%).', icon: <Icons.Globe size={14} className="text-amber-400" /> }
                         ].map(prod => (
                           <button
                             key={prod.id}
                             type="button"
                             onClick={() => setSelectedStageProduction(prod.id)}
                             className={`p-4 rounded-xl border text-left transition-all duration-300 group ${
                               selectedStageProduction === prod.id ? 'border-[#C5A059] bg-[#C5A059]/10 shadow-xl' : 'border-white/5 bg-white/[0.01] hover:bg-white/[0.03]'
                             }`}
                           >
                             <div className="flex items-center gap-4">
                               <div className={`w-10 h-10 rounded-lg flex items-center justify-center transition-all ${selectedStageProduction === prod.id ? 'bg-[#C5A059]/20 text-white shadow-lg' : 'bg-zinc-950 text-zinc-600'}`}>
                                 {prod.icon}
                               </div>
                               <div className="flex-1 min-w-0">
                                 <div className="flex justify-between items-baseline">
                                   <p className={`font-extrabold uppercase italic text-sm tracking-tight transition-colors ${selectedStageProduction === prod.id ? 'text-[#C5A059]' : 'text-zinc-400 group-hover:text-white'}`}>{prod.label}</p>
                                   <p className="text-xs font-black font-mono text-emerald-400">{formatCurrency(prod.cost)}</p>
                                 </div>
                                 <p className="text-[8px] font-bold text-zinc-600 uppercase tracking-wider mt-0.5 font-mono leading-relaxed">{prod.desc}</p>
                               </div>
                               <div className={`w-3.5 h-3.5 rounded-full border-2 transition-all ${selectedStageProduction === prod.id ? 'bg-[#C5A059] border-[#C5A059]' : 'border-white/10'}`} />
                             </div>
                           </button>
                         ))}
                       </div>
                    </div>

                    {/* Tour Crew & Staffing Section */}
                    <div className="space-y-4">
                       <div className="flex justify-between items-baseline">
                          <label className="text-[9px] font-bold text-zinc-500 uppercase tracking-[0.35em] px-1 font-mono">Tour Crew & Staffing</label>
                          <span className="text-[8px] font-black font-mono text-[#C5A059]">OPTIONAL SPECIALISTS</span>
                       </div>
                       <p className="text-[9px] font-bold text-zinc-400 font-mono -mt-2 px-1 leading-relaxed">
                          Hire crew to optimize show performance and support artist physical and vocal health on the road. Weekly salary is deducted after each show.
                       </p>
                       <div className="grid grid-cols-1 gap-2.5">
                         {TOUR_CREW_OPTIONS.map(crew => {
                           const isHired = selectedCrew.includes(crew.id);
                           return (
                             <button
                               key={crew.id}
                               type="button"
                               onClick={() => {
                                 if (isHired) {
                                   setSelectedCrew(selectedCrew.filter(id => id !== crew.id));
                                 } else {
                                   setSelectedCrew([...selectedCrew, crew.id]);
                                 }
                               }}
                               className={`p-4 rounded-xl border text-left transition-all duration-300 group ${
                                 isHired ? 'border-[#C5A059] bg-[#C5A059]/10 shadow-xl' : 'border-white/5 bg-white/[0.01] hover:bg-white/[0.03]'
                               }`}
                             >
                               <div className="flex items-center gap-4">
                                 <div className={`w-10 h-10 rounded-lg flex items-center justify-center transition-all ${isHired ? 'bg-[#C5A059]/20 text-white shadow-lg' : 'bg-zinc-950 text-zinc-600'}`}>
                                   {crew.id === 'sound_engineer' && <Icons.Mic size={14} className={isHired ? "text-white" : "text-zinc-400"} />}
                                   {crew.id === 'lighting_tech' && <Icons.Layers size={14} className={isHired ? "text-white" : "text-zinc-400"} />}
                                   {crew.id === 'backup_dancers' && <Icons.UserCheck size={14} className={isHired ? "text-white" : "text-zinc-400"} />}
                                   {crew.id === 'tour_manager' && <Icons.Globe size={14} className={isHired ? "text-white" : "text-zinc-400"} />}
                                 </div>
                                 <div className="flex-1 min-w-0">
                                   <div className="flex justify-between items-baseline">
                                     <p className={`font-extrabold uppercase italic text-sm tracking-tight transition-colors ${isHired ? 'text-[#C5A059]' : 'text-zinc-400 group-hover:text-white'}`}>{crew.name}</p>
                                     <p className="text-xs font-black font-mono text-emerald-400">{formatCurrency(crew.salary)} / show</p>
                                   </div>
                                   <p className="text-[8px] font-bold text-zinc-600 uppercase tracking-wider mt-0.5 font-mono leading-relaxed">{crew.desc}</p>
                                 </div>
                                 <div className={`w-4 h-4 rounded border flex items-center justify-center transition-all ${isHired ? 'bg-[#C5A059] border-[#C5A059]' : 'border-white/10'}`}>
                                   {isHired && <Icons.Check size={10} className="text-black stroke-[3]" />}
                                 </div>
                                </div>
                             </button>
                           );
                         })}
                       </div>
                    </div>

                    {/* Hospitality Rider Demands Section */}
                    <div className="space-y-4">
                       <label className="text-[9px] font-bold text-zinc-500 uppercase tracking-[0.35em] px-1 font-mono">Hospitality Rider Demands</label>
                       <div className="grid grid-cols-1 gap-2.5">
                         {TOUR_RIDER_OPTIONS.map(rider => (
                           <button
                             key={rider.id}
                             type="button"
                             onClick={() => setSelectedRider(rider.id)}
                             className={`p-4 rounded-xl border text-left transition-all duration-300 group ${
                               selectedRider === rider.id ? 'border-[#C5A059] bg-[#C5A059]/10 shadow-xl' : 'border-white/5 bg-white/[0.01] hover:bg-white/[0.03]'
                             }`}
                           >
                             <div className="flex items-center gap-4">
                               <div className={`w-10 h-10 rounded-lg flex items-center justify-center transition-all ${selectedRider === rider.id ? 'bg-[#C5A059]/20 text-white shadow-lg' : 'bg-zinc-950 text-zinc-600'}`}>
                                 {rider.id === 'base_rider' && <Icons.Calendar size={14} className={selectedRider === rider.id ? "text-white" : "text-zinc-400"} />}
                                 {rider.id === 'organic_catering' && <Icons.Activity size={14} className={selectedRider === rider.id ? "text-white" : "text-zinc-400"} />}
                                 {rider.id === 'luxury_diva' && <Icons.Verified size={14} className={selectedRider === rider.id ? "text-white" : "text-zinc-400"} />}
                               </div>
                               <div className="flex-1 min-w-0">
                                 <div className="flex justify-between items-baseline">
                                   <p className={`font-extrabold uppercase italic text-sm tracking-tight transition-colors ${selectedRider === rider.id ? 'text-[#C5A059]' : 'text-zinc-400 group-hover:text-white'}`}>{rider.name}</p>
                                   <p className="text-xs font-black font-mono text-emerald-400">{formatCurrency(rider.costPerVenue)} / city</p>
                                 </div>
                                 <p className="text-[8px] font-bold text-zinc-600 uppercase tracking-wider mt-0.5 font-mono leading-relaxed">{rider.desc}</p>
                               </div>
                               <div className={`w-3.5 h-3.5 rounded-full border-2 transition-all ${selectedRider === rider.id ? 'bg-[#C5A059] border-[#C5A059]' : 'border-white/10'}`} />
                             </div>
                           </button>
                         ))}
                       </div>
                    </div>
                 </div>
               )}

               {builderStep === 'Setlist' && (
                 <div className="space-y-10 animate-in fade-in slide-in-from-left-4 duration-500">
                    <div className="space-y-4">
                       <label className="text-[9px] font-bold text-zinc-500 uppercase tracking-[0.35em] px-1 font-mono">Performance Strategy</label>
                       <div className="grid grid-cols-1 gap-2.5">
                         {[
                           { id: 'The Hits', label: 'THE HITS', desc: 'Focus on chart-toppers. High fan satisfaction and ticket demand.', icon: <Icons.Star size={14} className="text-[#C5A059]" /> },
                           { id: 'Deep Cuts', label: 'DEEP CUTS', desc: 'Niche favorites. Boosts merch sales and hardcore loyalty.', icon: <Icons.Heart size={14} className="text-[#C5A059]" /> },
                           { id: 'Viral Moments', label: 'VIRAL MOMENTS', desc: 'TikTok-focused sections. Chance for massive stream spikes.', icon: <Icons.Activity size={14} className="text-[#C5A059]" /> }
                         ].map(strategy => (
                           <button
                             key={strategy.id}
                             onClick={() => setSetlistStrategy(strategy.id as any)}
                             className={`p-4 rounded-xl border text-left transition-all duration-300 group ${
                               setlistStrategy === strategy.id ? 'border-[#C5A059] bg-[#C5A059]/10 shadow-xl' : 'border-white/5 bg-white/[0.01] hover:bg-white/[0.03]'
                             }`}
                           >
                             <div className="flex items-center gap-4">
                               <div className={`w-10 h-10 rounded-lg flex items-center justify-center transition-all ${setlistStrategy === strategy.id ? 'bg-[#C5A059]/20 text-white shadow-lg' : 'bg-zinc-950 text-zinc-600'}`}>
                                 {strategy.icon}
                               </div>
                               <div className="flex-1 min-w-0">
                                 <p className={`font-extrabold uppercase italic text-sm tracking-tight transition-colors ${setlistStrategy === strategy.id ? 'text-[#C5A059]' : 'text-zinc-400 group-hover:text-white'}`}>{strategy.label}</p>
                                 <p className="text-[8px] font-bold text-zinc-600 uppercase tracking-wider mt-0.5 truncate font-mono">{strategy.desc}</p>
                               </div>
                               <div className={`w-3.5 h-3.5 rounded-full border-2 transition-all ${setlistStrategy === strategy.id ? 'bg-[#C5A059] border-[#C5A059]' : 'border-white/10'}`} />
                             </div>
                           </button>
                         ))}
                       </div>
                    </div>

                    <div className="space-y-4">
                       <div className="flex items-center justify-between px-1">
                         <label className="text-[9px] font-bold text-zinc-500 uppercase tracking-[0.35em] font-mono">Setlist Composition</label>
                         <span className="text-[9px] font-bold text-[#C5A059] uppercase tracking-wider font-mono bg-[#C5A059]/15 px-2.5 py-1 rounded-md">{selectedSongs.length} SONGS</span>
                       </div>
                       
                       <div className="grid grid-cols-3 gap-2.5">
                         <div className="p-3.5 rounded-xl bg-emerald-500/5 border border-emerald-500/10 text-center">
                           <p className="text-[8px] font-bold text-emerald-500 uppercase tracking-widest mb-1 font-mono">The Hits</p>
                           <p className="text-lg font-black text-white italic">{setlistStats.hits}</p>
                         </div>
                         <div className="p-3.5 rounded-xl bg-purple-500/5 border border-purple-500/10 text-center">
                           <p className="text-[8px] font-bold text-purple-500 uppercase tracking-widest mb-1 font-mono">Deep Cuts</p>
                           <p className="text-lg font-black text-white italic">{setlistStats.deepCuts}</p>
                         </div>
                         <div className="p-3.5 rounded-xl bg-zinc-500/5 border border-zinc-500/10 text-center">
                           <p className="text-[8px] font-bold text-zinc-500 uppercase tracking-widest mb-1 font-mono">Others</p>
                           <p className="text-lg font-black text-white italic">{setlistStats.others}</p>
                         </div>
                       </div>

                       <div className="space-y-2 max-h-[360px] overflow-y-auto pr-2 custom-scroll">
                         {releasedSongs.map((song, idx) => {
                           const isSelected = selectedSongs.includes(song.id);
                           const isHit = idx <= hitsThreshold;
                           const isDeepCut = idx >= deepCutsThreshold;

                           return (
                             <button 
                               key={song.id}
                               onClick={() => {
                                 if (isSelected) setSelectedSongs(selectedSongs.filter(id => id !== song.id));
                                 else setSelectedSongs([...selectedSongs, song.id]);
                               }}
                               className={`w-full p-4 rounded-xl border transition-all duration-300 flex items-center justify-between group ${
                                 isSelected ? 'border-[#C5A059] bg-[#C5A059]/10' : 'border-white/5 bg-white/[0.01] hover:bg-white/[0.03]'
                               }`}
                             >
                               <div className="flex items-center gap-3 min-w-0">
                                 <div className="w-10 h-10 rounded overflow-hidden bg-zinc-950 shrink-0 border border-white/5">
                                   {song.coverArt ? <img src={song.coverArt} className="w-full h-full object-cover" /> : <Icons.Music className="w-full h-full p-2.5 opacity-20 text-[#C5A059]" />}
                                 </div>
                                 <div className="text-left min-w-0">
                                   <p className={`font-bold uppercase italic text-xs tracking-tight truncate w-40 transition-colors ${isSelected ? 'text-white' : 'text-zinc-300 group-hover:text-white'}`}>{song.title}</p>
                                   <div className="flex gap-1.5 mt-0.5">
                                     {isHit && <span className="text-[7px] font-bold text-emerald-500 uppercase tracking-wider bg-emerald-500/10 px-1 py-0.5 rounded font-mono">HIT</span>}
                                     {isDeepCut && <span className="text-[7px] font-bold text-purple-500 uppercase tracking-wider bg-purple-500/10 px-1 py-0.5 rounded font-mono">DEEP CUT</span>}
                                   </div>
                                 </div>
                               </div>
                               <div className={`w-4 h-4 rounded-full border flex items-center justify-center transition-all ${isSelected ? 'bg-[#C5A059] border-[#C5A059]' : 'border-white/10'}`}>
                                 {isSelected && <Icons.Check size={10} className="text-black stroke-[3]" />}
                               </div>
                             </button>
                           );
                         })}
                       </div>
                    </div>
                 </div>
               )}

               <div className="mt-auto pt-6 border-t border-white/5 space-y-6">
                  <div className="bg-[#C5A059]/5 p-6 rounded-xl border border-[#C5A059]/10 space-y-3 relative overflow-hidden">
                     <div className="absolute top-0 right-0 w-32 h-32 bg-[#C5A059]/10 blur-[60px]" />
                     <div className="flex justify-between items-center text-[9px] font-bold text-zinc-400 uppercase tracking-widest font-mono">
                        <span>Projected Gross yield</span>
                        <span className="text-[#C5A059] text-lg font-black tracking-tight italic">{formatCurrency(projectedRevenue)}</span>
                     </div>
                     <div className="flex justify-between items-center text-[9px] font-bold text-zinc-500 uppercase tracking-widest font-mono">
                        <span>Logistics Overhead</span>
                        <span className="text-rose-400 text-lg font-black tracking-tight italic">{formatCurrency(totalCost)}</span>
                     </div>
                  </div>

                  <button 
                    onClick={handleLaunchTour}
                    disabled={isBooking || selectedVenues.length === 0 || artist.stats.money < totalCost}
                    className="w-full h-14 bg-[#C5A059] text-black hover:bg-[#d4b474] disabled:bg-zinc-800 disabled:text-zinc-600 rounded-xl font-black uppercase tracking-[0.25em] text-[10px] shadow-[0_15px_40px_rgba(197,160,89,0.15)] transition-all flex items-center justify-center gap-2.5 group active:scale-95"
                  >
                    {isBooking ? (
                       <div className="w-5 h-5 border-2 border-zinc-900 border-t-transparent rounded-full animate-spin" />
                    ) : (
                       <>
                          <Icons.Globe size={15} /> LAUNCH GLOBAL TOUR
                       </>
                    )}
                  </button>
               </div>

               {/* Mobile Venue Picker & Coordinate Map inside Builder */}
               <div className="space-y-4 pt-4 border-t border-white/5">
                  <div className="flex items-center justify-between gap-2">
                     <div>
                        <h3 className="text-[9px] font-bold uppercase tracking-[0.25em] text-zinc-500 font-mono">VENUE DIRECTORY</h3>
                        <p className="text-[11px] font-extrabold text-[#C5A059] uppercase italic">{selectedType}</p>
                     </div>
                     <span className="text-[9px] font-mono text-zinc-400">{availableVenues.length} Venues</span>
                  </div>

                  {/* Compact Coordinate Map Preview */}
                  <div className="relative h-44 rounded-2xl overflow-hidden border border-white/5 bg-[#050508]">
                     <svg className="absolute inset-0 w-full h-full pointer-events-none">
                        <defs>
                           <pattern id="grid-large" width="40" height="40" patternUnits="userSpaceOnUse">
                              <path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgba(255,255,255,0.03)" strokeWidth="0.5" />
                           </pattern>
                           <filter id="neon-glow-2">
                              <feGaussianBlur stdDeviation="2.5" result="blur" />
                              <feComposite in="SourceGraphic" in2="blur" operator="over" />
                           </filter>
                        </defs>
                        <rect width="100%" height="100%" fill="url(#grid-large)" />
                        {selectedVenues.length > 1 && selectedVenues.map((v, i) => {
                           if (i === 0) return null;
                           const start = CITY_COORDS[selectedVenues[i-1].city] || { x: 50, y: 50 };
                           const end = CITY_COORDS[v.city] || { x: 50, y: 50 };
                           return (
                             <path 
                               key={v.id}
                               d={`M ${start.x}% ${start.y}% Q ${(start.x + end.x) / 2}% ${(start.y + end.y) / 2 - 15}% ${end.x}% ${end.y}%`}
                               fill="none"
                               stroke="rgba(197, 160, 89, 0.4)"
                               strokeWidth="2"
                               strokeDasharray="8, 8"
                               filter="url(#neon-glow-2)"
                               className="animate-[dash_40s_linear_infinite]"
                             />
                           );
                        })}
                     </svg>
                     {availableVenues.map(venue => {
                       const isSelected = selectedVenues.some(v => v.id === venue.id);
                       const coords = CITY_COORDS[venue.city] || { x: 50, y: 50 };
                       return (
                         <div 
                           key={venue.id}
                           className="absolute transition-all duration-700 -translate-x-1/2 -translate-y-1/2"
                           style={{ left: `${coords.x}%`, top: `${coords.y}%` }}
                         >
                            <div className={`w-2 h-2 rounded-full border transition-all duration-500 ${isSelected ? 'bg-[#C5A059] border-white scale-125 shadow-[0_0_12px_rgba(197,160,89,1)]' : 'bg-zinc-900 border-zinc-700 scale-100'}`} />
                            {isSelected && <div className="absolute inset-0 rounded-full bg-[#C5A059] animate-ping opacity-25 scale-150" />}
                         </div>
                       );
                     })}
                     <div className="absolute bottom-2.5 left-2.5 right-2.5 px-3 py-1.5 bg-[#0a0a0f]/90 backdrop-blur-md rounded-xl border border-white/5 flex items-center justify-between text-[10px] font-mono">
                        <span className="text-zinc-400">STOPS: <strong className="text-[#C5A059]">{selectedVenues.length}</strong></span>
                        <span className="text-zinc-400">MAX CAP: <strong className="text-white">{Math.floor(totalCapacity / 1000)}K</strong></span>
                     </div>
                  </div>

                  {/* Search Input */}
                  <div className="relative group">
                     <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-600"><Icons.Search size={13} /></div>
                     <input 
                       type="text" 
                       placeholder="SEARCH CITIES OR VENUES..." 
                       className="w-full h-10 bg-black/40 border border-white/5 rounded-lg pl-9 pr-3 text-[10px] font-bold uppercase tracking-wider outline-none focus:border-[#C5A059] transition-all text-white placeholder-zinc-700"
                     />
                  </div>

                  {/* Scrollable Venues Grid */}
                  <div className="max-h-72 overflow-y-auto custom-scroll space-y-2 pr-1">
                     {availableVenues.map(venue => {
                        const isSelected = selectedVenues.some(v => v.id === venue.id);
                        return (
                          <button 
                            key={venue.id}
                            onClick={() => handleToggleVenue(venue)}
                            className={`w-full p-3 rounded-xl border transition-all text-left flex items-center justify-between gap-2 group ${
                              isSelected ? 'border-[#C5A059] bg-[#C5A059]/10 shadow-lg' : 'border-white/5 bg-black/30 hover:bg-white/[0.02]'
                            }`}
                          >
                             <div className="min-w-0">
                                <h4 className={`font-extrabold text-xs uppercase italic truncate ${isSelected ? 'text-[#C5A059]' : 'text-zinc-200'}`}>{venue.name}</h4>
                                <p className="text-[8px] font-bold text-zinc-500 uppercase tracking-widest font-mono">{venue.city}</p>
                             </div>
                             <div className="text-right shrink-0">
                                <p className="text-[9px] font-extrabold text-zinc-400 italic">{(venue.capacity || 0).toLocaleString()} CAP</p>
                                <p className="text-[10px] font-bold text-emerald-400 font-mono">{formatCurrency(venue.cost)}</p>
                             </div>
                          </button>
                        );
                     })}
                  </div>
               </div>
          </div>
        )}
      </div>

      {isPerforming && performanceShow && (
        <div className="fixed inset-0 z-[100] bg-black flex flex-col items-center justify-center p-4 animate-in fade-in duration-700">
           <div className="w-full max-w-[400px] space-y-6 text-center relative z-20">
              <div className="space-y-2">
                <p className="text-[9px] font-black text-blue-500 uppercase tracking-[0.4em] italic animate-pulse">LIVE • {performanceShow.city}</p>
                <h2 className="text-3xl font-black italic uppercase tracking-tight leading-none text-white drop-shadow-[0_0_25px_rgba(59,130,246,0.5)] truncate">
                  {activeConsoleTour?.name}
                </h2>
              </div>

              <div className="glass-card p-6 rounded-3xl border border-white/10 space-y-6 shadow-[0_0_80px_rgba(0,0,0,0.8)] relative overflow-hidden">
                 <div className="absolute top-0 left-0 w-full h-1 bg-blue-500/20">
                    <div 
                      className="h-full bg-blue-500 shadow-[0_0_20px_rgba(59,130,246,1)] transition-all duration-1000" 
                      style={{ width: `${((performanceSongIdx + 1) / (activeConsoleTour?.setlist?.length || 1)) * 100}%` }} 
                    />
                 </div>

                 <div className="space-y-2">
                    <p className="text-[10px] font-black text-zinc-500 uppercase tracking-[0.3em]">Now Playing</p>
                    <h3 className="text-2xl font-black italic uppercase tracking-tight text-blue-400 animate-in zoom-in duration-500 truncate">
                      {artist.songs.find(s => s.id === activeConsoleTour?.setlist?.[performanceSongIdx])?.title || 'INTRO'}
                    </h3>
                 </div>

                 <div className="flex justify-center gap-8">
                    <div className="text-center space-y-0.5">
                       <p className="text-[8px] font-black text-zinc-600 uppercase tracking-widest">Attendance</p>
                       <p className="text-2xl font-black text-white italic tabular-nums">{(performanceShow?.attendance || 0).toLocaleString()}</p>
                    </div>
                    <div className="text-center space-y-0.5">
                       <p className="text-[8px] font-black text-zinc-600 uppercase tracking-widest">Hype</p>
                       <p className="text-2xl font-black text-[#C5A059] italic tabular-nums">{Math.floor(92 + Math.random() * 8)}%</p>
                    </div>
                 </div>

                 <div className="pt-4 border-t border-white/5">
                    <p className="text-sm font-medium italic text-zinc-400 animate-bounce">
                      "{FAN_REACTIONS[Math.floor(Math.random() * FAN_REACTIONS.length)]}"
                    </p>
                 </div>
              </div>

              <div className="flex justify-center gap-2 flex-wrap">
                 {activeConsoleTour?.setlist?.map((_, i) => (
                   <div key={i} className={`h-1.5 w-6 rounded-full transition-all duration-500 ${i <= performanceSongIdx ? 'bg-blue-500' : 'bg-white/10'}`} />
                 ))}
              </div>
           </div>
        </div>
      )}

      <style>{`
        @keyframes dash {
          to { stroke-dashoffset: -2000; }
        }
      `}</style>

      {selectedHistoryTour && (
        <div className="fixed inset-0 z-[150] bg-black/95 backdrop-blur-xl flex items-center justify-center p-3 animate-in fade-in duration-300">
           <div className="w-full max-w-[400px] glass-card rounded-3xl border border-white/10 overflow-hidden flex flex-col max-h-[88vh] shadow-2xl relative">
              <button 
                onClick={() => setSelectedHistoryTour(null)}
                className="absolute top-4 right-4 w-9 h-9 rounded-full bg-black/70 hover:bg-white/10 flex items-center justify-center text-white z-50 transition-all border border-white/10"
              >
                <Icons.X size={16} />
              </button>

              <div className="flex-1 overflow-y-auto custom-scroll p-4 space-y-5">
                 <div className="aspect-[4/3] rounded-2xl overflow-hidden border border-white/10 shadow-xl relative">
                    {selectedHistoryTour.poster ? (
                      <img src={selectedHistoryTour.poster} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-blue-500/10 bg-gradient-to-br from-zinc-900 to-black">
                        <Icons.Globe size={64} />
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent" />
                    <div className="absolute bottom-4 left-4 right-4 space-y-1">
                       <p className="text-[9px] font-black text-blue-500 uppercase tracking-[0.35em] italic">{selectedHistoryTour.type}</p>
                       <h2 className="text-2xl font-black italic uppercase tracking-tight leading-none text-white">{selectedHistoryTour.name}</h2>
                    </div>
                 </div>

                 <div className="space-y-4">
                    <div className="space-y-1">
                       <p className="text-[9px] font-black text-zinc-500 uppercase tracking-[0.35em]">Post-Tour Intelligence</p>
                       <p className="text-zinc-400 text-xs leading-relaxed">A comprehensive debrief of the {selectedHistoryTour.name} expedition.</p>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                       <div className="p-3.5 rounded-2xl bg-white/[0.02] border border-white/5 space-y-1">
                          <div className="flex items-center gap-1.5">
                             <Icons.Users size={12} className="text-blue-500/50" />
                             <p className="text-[8px] font-black text-zinc-600 uppercase tracking-widest">Attendance</p>
                          </div>
                          <p className="text-2xl font-black text-blue-400 italic tabular-nums">{selectedHistoryTour.attendancePct}%</p>
                       </div>
                       <div className="p-3.5 rounded-2xl bg-white/[0.02] border border-white/5 space-y-1">
                          <div className="flex items-center gap-1.5">
                             <Icons.DollarSign size={12} className="text-emerald-500/50" />
                             <p className="text-[8px] font-black text-zinc-600 uppercase tracking-widest">Gross Yield</p>
                          </div>
                          <p className="text-2xl font-black text-emerald-400 italic tabular-nums truncate">{formatCurrency(selectedHistoryTour.actualRevenue || 0)}</p>
                       </div>
                       <div className="p-3.5 rounded-2xl bg-white/[0.02] border border-white/5 space-y-1">
                          <div className="flex items-center gap-1.5">
                             <Icons.MapPin size={12} className="text-white/30" />
                             <p className="text-[8px] font-black text-zinc-600 uppercase tracking-widest">Global Stops</p>
                          </div>
                          <p className="text-2xl font-black text-white italic tabular-nums">{selectedHistoryTour.shows.length}</p>
                       </div>
                       <div className="p-3.5 rounded-2xl bg-white/[0.02] border border-white/5 space-y-1">
                          <div className="flex items-center gap-1.5">
                             <Icons.Zap size={12} className="text-purple-500/50" />
                             <p className="text-[8px] font-black text-zinc-600 uppercase tracking-widest">Loyalty</p>
                          </div>
                          <p className="text-2xl font-black text-purple-400 italic tabular-nums">+{Math.floor(selectedHistoryTour.shows.length * 1.5)}%</p>
                       </div>
                    </div>

                    <div className="space-y-2">
                       <h4 className="text-[9px] font-black text-zinc-500 uppercase tracking-widest">Key Performance Indicators</h4>
                       <div className="space-y-2">
                          <div className="flex items-center justify-between p-3 rounded-xl bg-white/[0.02] border border-white/5">
                             <div className="flex items-center gap-2">
                                <Icons.Star className="text-yellow-500" size={13} />
                                <p className="text-[10px] font-black uppercase italic">Most Hyped City</p>
                             </div>
                             <p className="text-[10px] font-black text-white uppercase">{selectedHistoryTour.shows.sort((a, b) => b.attendance - a.attendance)[0]?.city || 'N/A'}</p>
                          </div>
                          <div className="flex items-center justify-between p-3 rounded-xl bg-white/[0.02] border border-white/5">
                             <div className="flex items-center gap-2">
                                <Icons.Heart className="text-rose-500" size={13} />
                                <p className="text-[10px] font-black uppercase italic">Fan MVP</p>
                             </div>
                             <p className="text-[10px] font-black text-white uppercase truncate max-w-[140px]">@{artist.name.replace(/\s/g, '').toLowerCase()}_fan_{Math.floor(Math.random() * 999)}</p>
                          </div>
                          <div className="flex items-center justify-between p-3 rounded-xl bg-white/[0.02] border border-white/5">
                             <div className="flex items-center gap-2">
                                <Icons.Music className="text-blue-500" size={13} />
                                <p className="text-[10px] font-black uppercase italic">Best Performance</p>
                             </div>
                             <p className="text-[10px] font-black text-white uppercase truncate max-w-[140px]">{artist.songs.find(s => s.id === selectedHistoryTour.setlist?.[0])?.title || 'Unknown'}</p>
                          </div>
                       </div>
                    </div>

                    <div className="pt-2 flex gap-2.5">
                       <button 
                         onClick={() => {
                           setActiveConsoleTour(selectedHistoryTour);
                           setView('Console');
                           setSelectedHistoryTour(null);
                         }}
                         className="flex-1 py-3 bg-blue-600 hover:bg-blue-500 text-white rounded-2xl text-[9px] font-black uppercase tracking-wider shadow-xl shadow-blue-600/20 transition-all active:scale-95"
                       >
                          RE-ENTER CONSOLE
                       </button>
                       <button 
                         onClick={() => setSelectedHistoryTour(null)}
                         className="px-5 py-3 bg-white/5 hover:bg-white/10 text-zinc-400 rounded-2xl text-[9px] font-black uppercase tracking-wider border border-white/10 transition-all"
                       >
                          CLOSE
                       </button>
                    </div>
                 </div>
              </div>
           </div>
        </div>
      )}
    </div>
    </div>
  );
};

export default TouringApp;
