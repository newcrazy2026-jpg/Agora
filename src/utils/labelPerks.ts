import { ContractDetails } from '../../types';
import { 
  COLUMBIA_RECORDS_LOGO, 
  REPUBLIC_RECORDS_LOGO, 
  ATLANTIC_RECORDS_LOGO, 
  HYBE_GEFFEN_LOGO, 
  YG_ENTERTAINMENT_LOGO,
  CAPITOL_RECORDS_LOGO,
  RCA_RECORDS_LOGO,
  EPIC_RECORDS_LOGO,
  WMG_WARNER_MUSIC_LOGO
} from '../../constants';

export interface LabelPerkItem {
  title: string;
  description: string;
  tag: string;
}

export interface LabelCatchItem {
  title: string;
  description: string;
}

export interface RecordLabelDefinition {
  id: string;
  name: string;
  parentCorp: string;
  badge: string;
  badgeColor: string;
  logo?: string;
  tagline: string;
  description: string;
  accentBorder: string;
  accentBg: string;
  accentGlow: string;
  checkColor: string;
  advance: number;
  royaltyRate: number;
  masterOwnership: number;
  albumsRemaining: number;
  initialFollowers: number;
  initialTwitterFollowers: number;
  initialInstagramFollowers: number;
  perks: LabelPerkItem[];
  catches: LabelCatchItem[];
  contractDetails: ContractDetails;
}

export const RECORD_LABELS_DATA: RecordLabelDefinition[] = [
  {
    id: 'Independent',
    name: 'Independent / Self-Signed',
    parentCorp: 'Self-Distributed',
    badge: '100% Indie',
    badgeColor: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30',
    tagline: 'Total Artistic Freedom & 100% Master Ownership',
    description: 'Keep 100% master rights and full streaming revenue. Start with standard DIY budget ($10,000).',
    accentBorder: 'border-indigo-500/80',
    accentBg: 'bg-indigo-950/30 shadow-[0_0_25px_rgba(99,102,241,0.25)]',
    accentGlow: 'rgba(99,102,241,0.2)',
    checkColor: 'border-indigo-500 bg-indigo-500 text-white',
    advance: 10000,
    royaltyRate: 1.0,
    masterOwnership: 100,
    albumsRemaining: 0,
    initialFollowers: 100,
    initialTwitterFollowers: 50,
    initialInstagramFollowers: 100,
    perks: [
      {
        title: '100% Streaming & Sales Royalties',
        description: 'You keep every dollar generated from Spotify, Apple Music, vinyls, and digital downloads.',
        tag: '100% Revenue'
      },
      {
        title: '100% Master Recording Ownership',
        description: 'You own your catalog forever with complete creative autonomy over all track releases.',
        tag: 'Full Ownership'
      },
      {
        title: 'Zero Album Delivery Quotas',
        description: 'No forced album release deadlines or corporate label approval committees.',
        tag: 'Total Freedom'
      }
    ],
    catches: [
      {
        title: 'No Corporate Funding Advance',
        description: 'Start with only a modest $10,000 independent recording budget.'
      },
      {
        title: 'Pay All Marketing & Video Costs',
        description: 'Every music video, PR push, and playlist pitch comes directly out of your pocket.'
      }
    ],
    contractDetails: {
      labelName: 'Independent',
      advance: 10000,
      royaltyRate: 1.0,
      masterOwnership: 100,
      albumsRemaining: 0,
      freePromo: false,
      guaranteedPlaylisting: false,
      awardLobbyingBoost: 0,
      radioSpinsBoost: 0,
      streamingMultiplier: 1.0,
      playlistBoost: 0,
      tiktokBoost: 0,
      promoDiscount: 0,
      globalStreamingBoost: 0,
      physicalSalesBoost: 0,
      fanbaseMultiplier: 1.0,
      musicVideoHypeBoost: 0,
      brandDealBoost: 0,
      tourRevenueBoost: 0,
      perksSummary: ['100% Master Ownership', '100% Royalty Rate', 'Zero Album Quota']
    }
  },
  {
    id: 'Columbia Records',
    name: 'Columbia Records',
    parentCorp: 'Sony Music Entertainment',
    badge: 'Prestige & Awards',
    badgeColor: 'bg-cyan-400/20 text-cyan-300 border-cyan-400/30',
    logo: COLUMBIA_RECORDS_LOGO,
    tagline: 'Legacy Prestige, Grammy Lobbying & US Radio Dominance',
    description: 'The historic flagship of Sony Music (home of Adele, Beyoncé, Harry Styles). Unlocks massive award lobbying & heavy radio syndication.',
    accentBorder: 'border-cyan-400/80',
    accentBg: 'bg-gradient-to-br from-cyan-500/15 via-blue-500/10 to-zinc-950 shadow-[0_0_30px_rgba(6,182,212,0.3)]',
    accentGlow: 'rgba(6,182,212,0.25)',
    checkColor: 'border-cyan-400 bg-cyan-400 text-black',
    advance: 2500000,
    royaltyRate: 0.12,
    masterOwnership: 0,
    albumsRemaining: 4,
    initialFollowers: 15000,
    initialTwitterFollowers: 45000,
    initialInstagramFollowers: 80000,
    perks: [
      {
        title: '🏆 +35% Award & Grammy Lobbying Power',
        description: 'Elite Academy campaign push drastically boosts your Grammy, VMA & BBMA nomination and win probabilities.',
        tag: 'Prestige Campaign'
      },
      {
        title: '📻 +40% US Radio Airplay & Heavy Rotation',
        description: 'Guaranteed power syndication across national CHR/Pop & HAC radio networks and top chance for #1 Most Added.',
        tag: 'Radio Muscle'
      },
      {
        title: '💰 $2,500,000 Signing Advance',
        description: 'Immediate multi-million cash injection into your personal account upon signing.',
        tag: '$2.5M Cash'
      },
      {
        title: '🌟 Guaranteed Today\'s Top Hits Push',
        description: 'Debut singles receive institutional placement at the top of premier Spotify editorial playlists.',
        tag: 'Editorial Boost'
      }
    ],
    catches: [
      {
        title: '12% Streaming Royalty Rate',
        description: 'Columbia retains 88% of streaming revenues to recoup marketing and radio lobbying.'
      },
      {
        title: '4-Album Contract Commitment',
        description: 'Must deliver 4 commercially viable studio albums before entering renegotiation.'
      },
      {
        title: '0% Master Ownership',
        description: 'Masters owned by Sony Music Entertainment in perpetuity.'
      }
    ],
    contractDetails: {
      labelName: 'Columbia Records',
      advance: 2500000,
      royaltyRate: 0.12,
      masterOwnership: 0,
      albumsRemaining: 4,
      freePromo: true,
      guaranteedPlaylisting: true,
      awardLobbyingBoost: 0.35,
      radioSpinsBoost: 0.40,
      streamingMultiplier: 1.05,
      playlistBoost: 0.40,
      tiktokBoost: 0.10,
      promoDiscount: 0.20,
      globalStreamingBoost: 0.10,
      physicalSalesBoost: 0.15,
      fanbaseMultiplier: 1.20,
      musicVideoHypeBoost: 0.25,
      brandDealBoost: 0.20,
      tourRevenueBoost: 0.15,
      perksSummary: ['+35% Award Lobbying Score', '+40% Radio Spins & Heavy Rotation', '$2.5M Advance', '12% Royalty Rate']
    }
  },
  {
    id: 'Republic Records',
    name: 'Republic Records',
    parentCorp: 'Universal Music Group',
    badge: 'Streaming Giant',
    badgeColor: 'bg-purple-400/20 text-purple-300 border-purple-400/30',
    logo: REPUBLIC_RECORDS_LOGO,
    tagline: 'Billboard Chart Monsters & DSP Playlist Monopoly',
    description: 'The #1 streaming powerhouse (home of Taylor Swift, Drake, The Weeknd, Ariana Grande). Dominates daily streaming charts and playlist slots.',
    accentBorder: 'border-purple-400/80',
    accentBg: 'bg-gradient-to-br from-purple-500/15 via-pink-500/10 to-zinc-950 shadow-[0_0_30px_rgba(168,85,247,0.3)]',
    accentGlow: 'rgba(168,85,247,0.25)',
    checkColor: 'border-purple-400 bg-purple-400 text-white',
    advance: 3000000,
    royaltyRate: 0.10,
    masterOwnership: 0,
    albumsRemaining: 5,
    initialFollowers: 20000,
    initialTwitterFollowers: 55000,
    initialInstagramFollowers: 95000,
    perks: [
      {
        title: '🎧 +20% Daily Streaming Multiplier',
        description: 'Algorithmic prioritization boosts baseline daily streams across Spotify, Apple Music & Amazon Music by +20%.',
        tag: '+20% DSP Multiplier'
      },
      {
        title: '🎯 100% Free Playlist Pitching Dominance',
        description: 'Zero cost and guaranteed acceptance on Spotify\'s biggest playlists including Today\'s Top Hits & Pop Rising.',
        tag: 'Guaranteed Pitch'
      },
      {
        title: '📊 Billboard Charting Muscle',
        description: 'Enhanced algorithmic weight for Hot 100 & Billboard 200 debut peaks.',
        tag: 'Chart Priority'
      },
      {
        title: '💰 $3,000,000 Signing Advance',
        description: 'The largest upfront cash advance in the industry transferred to your balance.',
        tag: '$3.0M Mega-Advance'
      }
    ],
    catches: [
      {
        title: '10% Streaming Royalty Rate',
        description: 'Republic keeps 90% of streaming royalties to fund massive playlist and streaming campaigns.'
      },
      {
        title: '5-Album Commitment',
        description: 'Long-term 5-album exclusive recording contract.'
      },
      {
        title: '0% Master Ownership',
        description: 'Universal Music Group owns all audio masters in perpetuity.'
      }
    ],
    contractDetails: {
      labelName: 'Republic Records',
      advance: 3000000,
      royaltyRate: 0.10,
      masterOwnership: 0,
      albumsRemaining: 5,
      freePromo: true,
      guaranteedPlaylisting: true,
      awardLobbyingBoost: 0.15,
      radioSpinsBoost: 0.25,
      streamingMultiplier: 1.20,
      playlistBoost: 0.50,
      tiktokBoost: 0.20,
      promoDiscount: 0.15,
      globalStreamingBoost: 0.15,
      physicalSalesBoost: 0.20,
      fanbaseMultiplier: 1.30,
      musicVideoHypeBoost: 0.20,
      brandDealBoost: 0.25,
      tourRevenueBoost: 0.20,
      perksSummary: ['+20% Base Streaming Streams', '100% Free Playlist Pitches', '$3.0M Mega Advance', '10% Royalty Rate']
    }
  },
  {
    id: 'Atlantic Records',
    name: 'Atlantic Records',
    parentCorp: 'Warner Music Group',
    badge: 'Viral Machine',
    badgeColor: 'bg-red-400/20 text-red-300 border-red-400/30',
    logo: ATLANTIC_RECORDS_LOGO,
    tagline: 'Viral Social Amplification & Artist-Friendly Terms',
    description: 'The viral hitmakers of Warner Music (home of Bruno Mars, Cardi B, Charli XCX, Ed Sheeran). Drives massive TikTok sound virality with higher royalties.',
    accentBorder: 'border-red-400/80',
    accentBg: 'bg-gradient-to-br from-red-500/15 via-orange-500/10 to-zinc-950 shadow-[0_0_30px_rgba(239,68,68,0.3)]',
    accentGlow: 'rgba(239,68,68,0.25)',
    checkColor: 'border-red-400 bg-red-400 text-white',
    advance: 2000000,
    royaltyRate: 0.15,
    masterOwnership: 0,
    albumsRemaining: 3,
    initialFollowers: 12500,
    initialTwitterFollowers: 40000,
    initialInstagramFollowers: 70000,
    perks: [
      {
        title: '⚡ +50% TikTok & Shorts Viral Amplification',
        description: 'Internal viral creator network propels song sounds with +50% views, likes, and follower conversions.',
        tag: '+50% TikTok Virality'
      },
      {
        title: '🏷️ 40% Discount on Video & PR Campaigns',
        description: 'Subsidized production rates for A-List music videos, listening parties, and press tours.',
        tag: '40% Promo Discount'
      },
      {
        title: '💵 15% Higher Artist Royalty Rate',
        description: 'Industry-leading 15% streaming royalty rate allows faster career recoupment.',
        tag: '15% Royalties'
      },
      {
        title: '⚡ Short 3-Album Commitment',
        description: 'Only 3 studio albums required before eligibility for contract renewal and higher terms.',
        tag: 'Fast Recoupment'
      }
    ],
    catches: [
      {
        title: 'Moderate $2,000,000 Advance',
        description: 'Balanced cash advance in exchange for a higher 15% royalty share.'
      },
      {
        title: '0% Master Ownership',
        description: 'Warner Music Group retains copyright and distribution control.'
      }
    ],
    contractDetails: {
      labelName: 'Atlantic Records',
      advance: 2000000,
      royaltyRate: 0.15,
      masterOwnership: 0,
      albumsRemaining: 3,
      freePromo: true,
      guaranteedPlaylisting: true,
      awardLobbyingBoost: 0.10,
      radioSpinsBoost: 0.20,
      streamingMultiplier: 1.10,
      playlistBoost: 0.25,
      tiktokBoost: 0.50,
      promoDiscount: 0.40,
      globalStreamingBoost: 0.15,
      physicalSalesBoost: 0.15,
      fanbaseMultiplier: 1.25,
      musicVideoHypeBoost: 0.30,
      brandDealBoost: 0.20,
      tourRevenueBoost: 0.15,
      perksSummary: ['+50% TikTok & Viral Boost', '40% Video/Promo Discount', '15% High Royalty Rate', 'Only 3-Album Quota']
    }
  },
  {
    id: 'HYBE x Geffen Records',
    name: 'HYBE x Geffen Records',
    parentCorp: 'HYBE & Universal Music Group',
    badge: 'Global Fandom',
    badgeColor: 'bg-amber-400/20 text-amber-300 border-amber-400/30',
    logo: HYBE_GEFFEN_LOGO,
    tagline: 'Global Fandom Power, Stan Engine & International Reach',
    description: 'The groundbreaking cross-border powerhouse (BTS, KATSEYE, NewJeans, SEVENTEEN). Generates devoted stan armies, high catalog longevity & massive physical sales.',
    accentBorder: 'border-amber-400/80',
    accentBg: 'bg-gradient-to-br from-amber-500/15 via-purple-500/10 to-zinc-950 shadow-[0_0_30px_rgba(245,158,11,0.3)]',
    accentGlow: 'rgba(245,158,11,0.25)',
    checkColor: 'border-amber-400 bg-amber-400 text-black',
    advance: 2200000,
    royaltyRate: 0.12,
    masterOwnership: 0,
    albumsRemaining: 4,
    initialFollowers: 16000,
    initialTwitterFollowers: 60000,
    initialInstagramFollowers: 85000,
    perks: [
      {
        title: '🌐 2.5x Stan Army & Fandom Multiplier',
        description: 'Devoted stans run international streaming parties, boosting Twitter stan conversion and catalog longevity by +30%.',
        tag: '2.5x Stan Engine'
      },
      {
        title: '🌏 Cross-Continental Global Popularity',
        description: 'Starts with high baseline recognition across North America, the UK, South Korea, Japan, and Southeast Asia.',
        tag: 'Global Reach'
      },
      {
        title: '💿 +40% Physical Album & Merch Sales',
        description: 'Fandom collectibles and photocard culture generate +40% revenue on vinyls, CDs, and boxsets.',
        tag: '+40% Physicals'
      },
      {
        title: '💰 $2,200,000 Global Advance',
        description: 'Comprehensive debut development and international launch budget.',
        tag: '$2.2M Advance'
      }
    ],
    catches: [
      {
        title: '12% Streaming Royalty Rate',
        description: 'Standard major split to support global promotion and international logistics.'
      },
      {
        title: '4-Album Commitment',
        description: 'Requires delivering 4 global multi-market album projects.'
      },
      {
        title: '0% Master Ownership',
        description: 'Held in joint venture by HYBE America & Geffen Records.'
      }
    ],
    contractDetails: {
      labelName: 'HYBE x Geffen Records',
      advance: 2200000,
      royaltyRate: 0.12,
      masterOwnership: 0,
      albumsRemaining: 4,
      freePromo: true,
      guaranteedPlaylisting: true,
      awardLobbyingBoost: 0.15,
      radioSpinsBoost: 0.15,
      streamingMultiplier: 1.10,
      playlistBoost: 0.30,
      tiktokBoost: 0.35,
      promoDiscount: 0.20,
      globalStreamingBoost: 0.30,
      physicalSalesBoost: 0.40,
      fanbaseMultiplier: 1.50,
      musicVideoHypeBoost: 0.50,
      brandDealBoost: 0.35,
      tourRevenueBoost: 0.25,
      perksSummary: ['2.5x Stan Army & Fandom Retention', 'Cross-Continental Reach', '+40% Physical Sales', '$2.2M Advance']
    }
  },
  {
    id: 'YG Entertainment',
    name: 'YG Entertainment',
    parentCorp: 'YG Entertainment Inc.',
    badge: 'Visuals & Luxury',
    badgeColor: 'bg-emerald-400/20 text-emerald-300 border-emerald-400/30',
    logo: YG_ENTERTAINMENT_LOGO,
    tagline: 'Blockbuster MVs, Luxury Fashion Houses & Stadium Aura',
    description: 'The unmatched titans of charisma, cinematic visual productions and high fashion (BLACKPINK, BIGBANG, 2NE1, BABYMONSTER).',
    accentBorder: 'border-emerald-400/80',
    accentBg: 'bg-gradient-to-br from-emerald-500/15 via-teal-500/10 to-zinc-950 shadow-[0_0_30px_rgba(16,185,129,0.3)]',
    accentGlow: 'rgba(16,185,129,0.25)',
    checkColor: 'border-emerald-400 bg-emerald-400 text-black',
    advance: 2500000,
    royaltyRate: 0.11,
    masterOwnership: 0,
    albumsRemaining: 4,
    initialFollowers: 18000,
    initialTwitterFollowers: 50000,
    initialInstagramFollowers: 100000,
    perks: [
      {
        title: '🎬 +100% Blockbuster Music Video Views & Hype',
        description: 'Cinematic set pieces and hype machinery double first-day YouTube MV views and subscriber acquisition.',
        tag: '2x MV Views'
      },
      {
        title: '💎 +50% Luxury Brand Payouts & Tier 1 Campaigns',
        description: 'Top-tier fashion house synergy brings prestigious luxury ambassador deals with +50% higher upfront payouts.',
        tag: '+50% Brand Deals'
      },
      {
        title: '🎤 +30% Tour & Live Event Ticket Gross',
        description: 'Unmatched stadium production aura increases worldwide tour revenue and festival performance fees by +30%.',
        tag: '+30% Tour Revenue'
      },
      {
        title: '💰 $2,500,000 Visual Advance',
        description: 'Extravagant budget for world-class styling, choreography, and visual media.',
        tag: '$2.5M Advance'
      }
    ],
    catches: [
      {
        title: '11% Streaming Royalty Rate',
        description: 'Recoups high-end cinematic production costs and styling teams.'
      },
      {
        title: '4-Album Commitment',
        description: 'Contract requires 4 full album cycles with global visual promotions.'
      },
      {
        title: '0% Master Ownership',
        description: 'Visual and sound masters retained by YG Entertainment.'
      }
    ],
    contractDetails: {
      labelName: 'YG Entertainment',
      advance: 2500000,
      royaltyRate: 0.11,
      masterOwnership: 0,
      albumsRemaining: 4,
      freePromo: true,
      guaranteedPlaylisting: true,
      awardLobbyingBoost: 0.15,
      radioSpinsBoost: 0.15,
      streamingMultiplier: 1.10,
      playlistBoost: 0.25,
      tiktokBoost: 0.30,
      promoDiscount: 0.25,
      globalStreamingBoost: 0.20,
      physicalSalesBoost: 0.25,
      fanbaseMultiplier: 1.35,
      musicVideoHypeBoost: 1.00,
      brandDealBoost: 0.50,
      tourRevenueBoost: 0.30,
      perksSummary: ['+100% Music Video Views/Subs', '+50% Luxury Brand Deal Cash', '+30% Tour Revenue', '$2.5M Advance']
    }
  },
  {
    id: 'Capitol Records',
    name: 'Capitol Records',
    parentCorp: 'Universal Music Group',
    badge: 'Hollywood Icon',
    badgeColor: 'bg-blue-400/20 text-blue-300 border-blue-400/30',
    logo: CAPITOL_RECORDS_LOGO,
    tagline: 'Hollywood Icon, Pop Radio Power & Global Catalog Legacy',
    description: 'The iconic Capitol Tower powerhouse of Universal Music (home of Katy Perry, Halsey, Sam Smith, Paul McCartney). Renowned for massive US Top 40 radio campaigns, pop crossover hits, and global streaming presence.',
    accentBorder: 'border-blue-400/80',
    accentBg: 'bg-gradient-to-br from-blue-500/15 via-indigo-500/10 to-zinc-950 shadow-[0_0_30px_rgba(59,130,246,0.3)]',
    accentGlow: 'rgba(59,130,246,0.25)',
    checkColor: 'border-blue-400 bg-blue-500 text-white',
    advance: 2400000,
    royaltyRate: 0.13,
    masterOwnership: 0,
    albumsRemaining: 4,
    initialFollowers: 14000,
    initialTwitterFollowers: 42000,
    initialInstagramFollowers: 75000,
    perks: [
      {
        title: '📻 +35% US Pop & HAC Radio Impact',
        description: 'Institutional power on Top 40 radio stations, securing high spin conversions and #1 Most Added placement.',
        tag: 'Radio Impact'
      },
      {
        title: '🚀 +25% Cross-Format Single Promotion',
        description: 'Synergized playlist and streaming promotion propels crossover lead singles into mainstream global consciousness.',
        tag: 'Cross-Format'
      },
      {
        title: '💰 $2,400,000 Tower Signing Advance',
        description: 'Lucrative multi-million cash advance to invest into premier recording, production, and video budgets.',
        tag: '$2.4M Advance'
      },
      {
        title: '🌟 Guaranteed Priority Playlisting',
        description: 'Direct institutional pitching securing prime placement across top pop editorial playlists.',
        tag: 'Editorial Push'
      }
    ],
    catches: [
      {
        title: '13% Streaming Royalty Rate',
        description: 'Capitol retains 87% of streaming revenues to fund massive promotional radio and marketing campaigns.'
      },
      {
        title: '4-Album Contract Commitment',
        description: 'Requires delivering 4 commercially viable studio albums before entering renegotiation.'
      },
      {
        title: '0% Master Ownership',
        description: 'Masters owned by Universal Music Group in perpetuity.'
      }
    ],
    contractDetails: {
      labelName: 'Capitol Records',
      advance: 2400000,
      royaltyRate: 0.13,
      masterOwnership: 0,
      albumsRemaining: 4,
      freePromo: true,
      guaranteedPlaylisting: true,
      awardLobbyingBoost: 0.20,
      radioSpinsBoost: 0.35,
      streamingMultiplier: 1.15,
      playlistBoost: 0.35,
      tiktokBoost: 0.20,
      promoDiscount: 0.20,
      globalStreamingBoost: 0.15,
      physicalSalesBoost: 0.20,
      fanbaseMultiplier: 1.25,
      musicVideoHypeBoost: 0.25,
      brandDealBoost: 0.20,
      tourRevenueBoost: 0.20,
      perksSummary: ['+35% US Pop & HAC Radio Impact', 'Institutional Playlist Reach', '$2.4M Advance', '13% Royalty Rate']
    }
  },
  {
    id: 'RCA Records',
    name: 'RCA Records',
    parentCorp: 'Sony Music Entertainment',
    badge: 'A&R Hitmakers',
    badgeColor: 'bg-rose-400/20 text-rose-300 border-rose-400/30',
    logo: RCA_RECORDS_LOGO,
    tagline: 'A&R Hitmakers, R&B/Pop Crossover & Cultural Longevity',
    description: 'Sony Music\'s hitmaking trendsetter (home of SZA, Doja Cat, Miley Cyrus, P!nk). Renowned for cultivating culture-defining singles, viral R&B/Pop smashes, and exceptional catalog streaming longevity.',
    accentBorder: 'border-rose-400/80',
    accentBg: 'bg-gradient-to-br from-rose-500/15 via-red-500/10 to-zinc-950 shadow-[0_0_30px_rgba(244,63,94,0.3)]',
    accentGlow: 'rgba(244,63,94,0.25)',
    checkColor: 'border-rose-400 bg-rose-500 text-white',
    advance: 2600000,
    royaltyRate: 0.12,
    masterOwnership: 0,
    albumsRemaining: 4,
    initialFollowers: 16000,
    initialTwitterFollowers: 48000,
    initialInstagramFollowers: 85000,
    perks: [
      {
        title: '🔥 +40% Catalog Longevity & Streaming Retention',
        description: 'Enduring cultural resonance and playlist stickiness keep your singles charting on DSPs for months longer.',
        tag: 'Catalog Longevity'
      },
      {
        title: '🎧 +30% Apple Music & Urban/Pop Playlisting',
        description: 'Institutional weighting on Apple Music and top R&B/Pop editorial playlists drives high-engagement stream volume.',
        tag: 'DSP Weighting'
      },
      {
        title: '🏆 +25% Grammy & Culture Awards Campaign',
        description: 'Aggressive FYC lobbying across pop, R&B, and general field categories for the Grammys and VMAs.',
        tag: 'Award Push'
      },
      {
        title: '💰 $2,600,000 Major Signing Advance',
        description: 'Substantial upfront signing capital to recruit premier producers and A-list collaborators.',
        tag: '$2.6M Advance'
      }
    ],
    catches: [
      {
        title: '12% Streaming Royalty Rate',
        description: 'Standard major label split to recoup high-end artist development and DSP positioning.'
      },
      {
        title: '4-Album Contract Commitment',
        description: 'Requires delivering 4 full studio album releases before entering contract renegotiation.'
      },
      {
        title: '0% Master Ownership',
        description: 'All audio and video master recordings owned by Sony Music Entertainment.'
      }
    ],
    contractDetails: {
      labelName: 'RCA Records',
      advance: 2600000,
      royaltyRate: 0.12,
      masterOwnership: 0,
      albumsRemaining: 4,
      freePromo: true,
      guaranteedPlaylisting: true,
      awardLobbyingBoost: 0.25,
      radioSpinsBoost: 0.25,
      streamingMultiplier: 1.15,
      playlistBoost: 0.35,
      tiktokBoost: 0.25,
      promoDiscount: 0.20,
      globalStreamingBoost: 0.15,
      physicalSalesBoost: 0.15,
      fanbaseMultiplier: 1.30,
      musicVideoHypeBoost: 0.30,
      brandDealBoost: 0.25,
      tourRevenueBoost: 0.20,
      perksSummary: ['+40% Streaming Retention & Longevity', 'Priority Apple Music & DSP Placement', '$2.6M Advance', '12% Royalty Rate']
    }
  },
  {
    id: 'Epic Records',
    name: 'Epic Records',
    parentCorp: 'Sony Music Entertainment',
    badge: 'Hype & Hip-Hop Titan',
    badgeColor: 'bg-amber-400/20 text-amber-300 border-amber-400/30',
    logo: EPIC_RECORDS_LOGO,
    tagline: 'Hype Culture, Hip-Hop Supremacy & Blockbuster Collabs',
    description: 'Sony Music\'s urban and hip-hop giant (home of Travis Scott, Future, 21 Savage, Camila Cabello). Dominates first-week streaming drops, high-profile features, and high-energy stadium anthems.',
    accentBorder: 'border-amber-400/80',
    accentBg: 'bg-gradient-to-br from-amber-500/15 via-yellow-500/10 to-zinc-950 shadow-[0_0_30px_rgba(245,158,11,0.3)]',
    accentGlow: 'rgba(245,158,11,0.25)',
    checkColor: 'border-amber-400 bg-amber-400 text-black',
    advance: 2500000,
    royaltyRate: 0.14,
    masterOwnership: 0,
    albumsRemaining: 4,
    initialFollowers: 15000,
    initialTwitterFollowers: 50000,
    initialInstagramFollowers: 80000,
    perks: [
      {
        title: '🚀 +45% First-Week Streaming Surge',
        description: 'Explosive launch-day hype and playlist prioritization drive massive debut streaming numbers on Billboard charts.',
        tag: 'First-Week Surge'
      },
      {
        title: '🤝 +30% High-Profile Collab & Feature Synergy',
        description: 'Unlocks seamless feature opportunities and reduced rates with top hip-hop and pop hitmakers.',
        tag: 'A-List Collabs'
      },
      {
        title: '🎟️ +25% Tour & Festival Headline Hype',
        description: 'Elite booking relationships secure prime headline and mainstage slots at major global music festivals.',
        tag: 'Festival Muscle'
      },
      {
        title: '💰 $2,500,000 Signing Advance',
        description: 'Extravagant upfront cash injection into your balance upon signing.',
        tag: '$2.5M Advance'
      }
    ],
    catches: [
      {
        title: '14% Streaming Royalty Rate',
        description: 'Epic retains 86% of streaming revenue to cover blockbuster promotion and feature packaging.'
      },
      {
        title: '4-Album Commitment',
        description: 'Requires delivering 4 full studio album releases before entering contract renegotiation.'
      },
      {
        title: '0% Master Ownership',
        description: 'Master recordings owned by Sony Music Entertainment in perpetuity.'
      }
    ],
    contractDetails: {
      labelName: 'Epic Records',
      advance: 2500000,
      royaltyRate: 0.14,
      masterOwnership: 0,
      albumsRemaining: 4,
      freePromo: true,
      guaranteedPlaylisting: true,
      awardLobbyingBoost: 0.20,
      radioSpinsBoost: 0.25,
      streamingMultiplier: 1.15,
      playlistBoost: 0.40,
      tiktokBoost: 0.30,
      promoDiscount: 0.20,
      globalStreamingBoost: 0.20,
      physicalSalesBoost: 0.20,
      fanbaseMultiplier: 1.35,
      musicVideoHypeBoost: 0.40,
      brandDealBoost: 0.30,
      tourRevenueBoost: 0.25,
      perksSummary: ['+45% First-Week Streaming Surge', '+30% A-List Collab Synergy', '$2.5M Advance', '14% Royalty Rate']
    }
  },
  {
    id: 'WMG / Warner Music Group',
    name: 'WMG / Warner Music Group',
    parentCorp: 'Warner Music Group',
    badge: 'Global Major',
    badgeColor: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/30',
    logo: WMG_WARNER_MUSIC_LOGO,
    tagline: 'Global Mainstream Dominance, Innovative Sync & Direct-to-Fan Power',
    description: 'One of the "Big Three" global recording titans (home of Dua Lipa, Ed Sheeran, Bruno Mars, Coldplay, Madonna). World-class international distribution, premier sync licensing, and massive global marketing power.',
    accentBorder: 'border-cyan-500/80',
    accentBg: 'bg-gradient-to-br from-cyan-500/15 via-blue-500/10 to-zinc-950 shadow-[0_0_30px_rgba(6,182,212,0.3)]',
    accentGlow: 'rgba(6,182,212,0.25)',
    checkColor: 'border-cyan-500 bg-cyan-500 text-white',
    advance: 3000000,
    royaltyRate: 0.14,
    masterOwnership: 0,
    albumsRemaining: 4,
    initialFollowers: 20000,
    initialTwitterFollowers: 60000,
    initialInstagramFollowers: 100000,
    perks: [
      {
        title: '🎬 Global Sync & Hollywood Soundtrack Power',
        description: 'Elite global licensing department secures high-profile placements in movies, prestige TV, and AAA games with +45% higher payout rates.',
        tag: '+45% Hollywood Sync'
      },
      {
        title: '📻 Heavyweight International Radio & Club Syndication',
        description: 'Direct priority servicing across US Pop, Dance, Hot AC, and UK/European radio stations with +35% airplay spin acceleration.',
        tag: '+35% Radio & Club Airplay'
      },
      {
        title: '🌐 Global Streaming & Playlist Priority',
        description: 'First-look placement across international editorial playlists with a +30% boost to overseas streaming audience reach.',
        tag: '+30% Global Streams'
      },
      {
        title: '💿 Direct-to-Fan Merch & Vinyl Manufacturing',
        description: 'Priority vinyl pressing plant access and subsidized merchandise production with +25% higher physical sales volume.',
        tag: '+25% Physical Sales'
      }
    ],
    catches: [
      {
        title: 'Corporate 4-Album Quota',
        description: 'Requires delivery of 4 commercially viable studio albums prior to contract renegotiation.'
      },
      {
        title: '0% Master Ownership',
        description: 'Warner Music Group retains master copyright and catalog exploitation rights.'
      }
    ],
    contractDetails: {
      labelName: 'WMG / Warner Music Group',
      advance: 3000000,
      royaltyRate: 0.14,
      masterOwnership: 0,
      albumsRemaining: 4,
      freePromo: true,
      guaranteedPlaylisting: true,
      awardLobbyingBoost: 0.20,
      radioSpinsBoost: 0.35,
      streamingMultiplier: 1.25,
      playlistBoost: 0.35,
      tiktokBoost: 0.35,
      promoDiscount: 0.30,
      globalStreamingBoost: 0.30,
      physicalSalesBoost: 0.25,
      fanbaseMultiplier: 1.35,
      musicVideoHypeBoost: 0.35,
      brandDealBoost: 0.30,
      tourRevenueBoost: 0.20,
      perksSummary: ['+35% Radio & Club Syndication', '+45% Hollywood Sync Deals', '+30% Global Streaming Reach', '$3,000,000 Signing Advance']
    }
  }
];

export const getLabelDefinition = (labelName?: string): RecordLabelDefinition => {
  if (!labelName) return RECORD_LABELS_DATA[0];
  const normalized = labelName.toLowerCase();
  const found = RECORD_LABELS_DATA.find(l => 
    l.name.toLowerCase() === normalized || 
    l.id.toLowerCase() === normalized ||
    (normalized.includes('warner') && l.id.toLowerCase().includes('warner')) ||
    (normalized.includes('wmg') && l.id.toLowerCase().includes('wmg'))
  );
  return found || RECORD_LABELS_DATA[0];
};
