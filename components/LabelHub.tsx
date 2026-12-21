import React, { useState, useMemo } from 'react';
import { 
  ArtistProfile, 
  Song, 
  Tweet, 
  RivalLabelOffer, 
  LabelAuditResult,
  CustomContractTerms 
} from '../types';
import { RECORD_LABELS_DATA, getLabelDefinition } from '../src/utils/labelPerks';
import { 
  calculateSongMasterPrice, 
  calculateAlbumMasterPrice, 
  calculateCatalogMasterPrice,
  calculatePrivateEquityBuyoutValuation,
  calculateSongFractionalShareValue
} from '../src/utils/mastersValuation';
import { POP_BASE_AVATAR, CHART_DATA_AVATAR } from '../constants';
import {
  FileText,
  DollarSign,
  Scale,
  Landmark,
  Disc3,
  Flame,
  Award,
  ShieldCheck,
  ShieldAlert,
  Sliders,
  TrendingUp,
  Briefcase,
  Search,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Sparkles,
  ChevronDown,
  ChevronUp,
  Percent,
  Layers,
  ArrowUpRight,
  Clock,
  RefreshCw,
  Coins,
  Building2,
  HelpCircle,
  Check
} from 'lucide-react';

interface LabelHubProps {
  artist: ArtistProfile;
  onUpdateArtist: (updated: ArtistProfile) => void;
  onBack: () => void;
}

type TabType = 'deal' | 'recoupment' | 'builder' | 'wallstreet' | 'masters' | 'bidding';

export const LabelHub: React.FC<LabelHubProps> = ({ artist, onUpdateArtist, onBack }) => {
  const [activeTab, setActiveTab] = useState<TabType>('deal');
  const [selectedAlbumFilter, setSelectedAlbumFilter] = useState<string>('all');
  const [masterOwnershipFilter, setMasterOwnershipFilter] = useState<'all' | 'unowned' | 'owned'>('all');
  const [expandedAlbums, setExpandedAlbums] = useState<Record<string, boolean>>({});
  const [notification, setNotification] = useState<{ message: string; type: 'success' | 'info' | 'error' } | null>(null);

  // Active label info
  const labelDef = useMemo(() => {
    return getLabelDefinition(artist.contract?.labelName || 'Independent');
  }, [artist.contract?.labelName]);

  const isIndependent = !artist.contract || artist.contract.labelName === 'Independent';

  // Songs & Master stats
  const allSongs = useMemo(() => artist.songs || [], [artist.songs]);
  const releasedSongs = useMemo(() => allSongs.filter(s => s.status === 'Released'), [allSongs]);

  const ownedSongsCount = useMemo(() => {
    if (isIndependent || (artist.contract?.masterOwnership && artist.contract.masterOwnership >= 100)) {
      return allSongs.length;
    }
    return allSongs.filter(s => s.isMasterOwned).length;
  }, [allSongs, isIndependent, artist.contract?.masterOwnership]);

  const catalogMasterStats = useMemo(() => {
    return calculateCatalogMasterPrice(allSongs, artist);
  }, [allSongs, artist]);

  // Group songs into albums/projects for the Masters tab
  const projectGroups = useMemo(() => {
    const groups: Record<string, Song[]> = {};
    allSongs.forEach(song => {
      const key = song.projectTitle && song.projectTitle.trim() !== '' ? song.projectTitle : 'Singles & Standalone Releases';
      if (!groups[key]) groups[key] = [];
      groups[key].push(song);
    });
    return groups;
  }, [allSongs]);

  // Commercial leverage points
  const billboardHot100No1s = useMemo(() => {
    const list: string[] = [];
    (artist.billboardHistory || []).forEach(b => {
      b.entries?.forEach(e => {
        if (e.isPlayer && e.peak === 1 && !list.includes(e.title)) {
          list.push(e.title);
        }
      });
    });
    return list;
  }, [artist.billboardHistory]);

  const billboard200No1s = useMemo(() => {
    const list: string[] = [];
    (artist.billboard200History || []).forEach(b => {
      b.entries?.forEach(e => {
        if (e.isPlayer && e.peak === 1 && !list.includes(e.title)) {
          list.push(e.title);
        }
      });
    });
    return list;
  }, [artist.billboard200History]);

  const grammyWins = useMemo(() => {
    return (artist.grammyHistory || []).filter(g => g.isWinner);
  }, [artist.grammyHistory]);

  const hasBillboardNo1 = billboardHot100No1s.length > 0 || billboard200No1s.length > 0;
  const hasGrammyWin = grammyWins.length > 0;
  const hasSuperstarReach = (artist.stats.monthlyListeners || 0) >= 20000000 || (artist.stats.followers || 0) >= 5000000;
  
  // Total leverage score
  const leverageScore = (billboardHot100No1s.length * 35) + 
                        (billboard200No1s.length * 30) + 
                        (grammyWins.length * 40) + 
                        (hasSuperstarReach ? 25 : 0);

  // Contract quota stats
  const albumsRemaining = artist.contract?.albumsRemaining ?? 0;
  const albumsDelivered = artist.contract?.albumsDelivered ?? 0;
  const totalContractAlbums = albumsDelivered + Math.max(0, albumsRemaining);
  const isContractFulfilled = !isIndependent && albumsRemaining <= 0;

  // Recoupment ledger stats
  const initialAdvanceDebt = artist.contract?.initialAdvanceDebt ?? artist.contract?.advance ?? (isIndependent ? 0 : 2500000);
  const unrecoupedBalance = artist.contract?.unrecoupedBalance ?? (isIndependent ? 0 : initialAdvanceDebt);
  const totalRecoupedAmount = artist.contract?.totalRecoupedAmount ?? Math.max(0, initialAdvanceDebt - unrecoupedBalance);
  const recoupmentProgressPct = initialAdvanceDebt > 0 
    ? Math.min(100, Math.round(((initialAdvanceDebt - unrecoupedBalance) / initialAdvanceDebt) * 100)) 
    : 100;
  const isRecouped = isIndependent || unrecoupedBalance <= 0;

  // Catalog gross revenue generated by songs
  const catalogGrossEstimates = useMemo(() => {
    const totalStreams = allSongs.reduce((sum, s) => sum + (s.streams || 0) + (s.appleMusicStreams || 0), 0);
    const grossStreaming = totalStreams * 0.004;
    const totalSales = allSongs.reduce((sum, s) => sum + (s.sales || 0), 0);
    const grossSales = totalSales * 1.29;
    const totalGross = Math.round(grossStreaming + grossSales);
    const overheadFee = Math.round(totalGross * 0.25); // 25% distribution & manufacturing overhead
    const netRoyaltyPool = totalGross - overheadFee;
    return {
      totalGross,
      overheadFee,
      netRoyaltyPool
    };
  }, [allSongs]);

  const showToast = (msg: string, type: 'success' | 'info' | 'error' = 'success') => {
    setNotification({ message: msg, type });
    setTimeout(() => setNotification(null), 4500);
  };

  // ----------------------------------------------------
  // 1. RECOUPMENT & AUDIT TERMINAL
  // ----------------------------------------------------
  const [isAuditing, setIsAuditing] = useState<boolean>(false);
  const [auditResultModal, setAuditResultModal] = useState<LabelAuditResult | null>(null);

  const handleHireForensicAuditors = () => {
    const AUDIT_COST = 45000;
    if (artist.stats.money < AUDIT_COST) {
      showToast(`Insufficient funds. You need $${AUDIT_COST.toLocaleString()} to retain top forensic music accountants.`, 'error');
      return;
    }

    if (isIndependent) {
      showToast('You are fully independent and own 100% of your royalties. No label audit required.', 'info');
      return;
    }

    setIsAuditing(true);

    setTimeout(() => {
      setIsAuditing(false);
      const rand = Math.random();
      let auditResult: LabelAuditResult;

      if (rand < 0.48) {
        // Underreported streams discovered! (Major lawsuit win)
        const settlement = Math.floor(Math.random() * 1200000 + 600000);
        const debtForgiven = Math.min(unrecoupedBalance, Math.floor(Math.random() * 800000 + 400000));
        const royaltyBump = 0.03; // +3% permanent royalty bump

        auditResult = {
          id: `audit-${Date.now()}`,
          day: artist.currentDay,
          cost: AUDIT_COST,
          findingType: 'underreported_streams',
          settlementAmount: settlement,
          debtForgiven,
          royaltyIncrease: royaltyBump,
          narrative: `Forensic accountants subpoenaed international mechanical registers and uncovered 280,000,000 global streams hidden by ${labelDef.name}. Faced with fraud litigation, the label agreed to a $${settlement.toLocaleString()} cash settlement, wiped $${debtForgiven.toLocaleString()} in recoupment debt, and granted a +3% royalty increase!`
        };

        const tweet: Tweet = {
          id: `tweet-audit-${Date.now()}`,
          authorHandle: 'PopBase',
          authorName: 'Pop Base',
          authorAvatar: POP_BASE_AVATAR,
          content: `BREAKING: ${artist.name} has settled a blockbuster accounting lawsuit against ${labelDef.name} after forensic auditors discovered millions in concealed streaming royalties. The label has agreed to a multi-million payout and enhanced contract terms.`,
          timestamp: 'Just now',
          likes: Math.floor(Math.random() * 25000) + 15000,
          retweets: Math.floor(Math.random() * 8000) + 4000,
          replies: 1200,
          views: Math.floor(Math.random() * 600000) + 300000,
          isVerified: true,
          media: labelDef.logo || artist.profilePic,
          headerMedia: artist.profilePic
        };

        const updatedContract = {
          ...artist.contract!,
          royaltyRate: Math.min(0.40, (artist.contract?.royaltyRate || 0.15) + royaltyBump),
          unrecoupedBalance: Math.max(0, unrecoupedBalance - debtForgiven),
          lastAuditDay: artist.currentDay,
          auditHistory: [auditResult, ...(artist.contract?.auditHistory || [])]
        };

        onUpdateArtist({
          ...artist,
          stats: {
            ...artist.stats,
            money: artist.stats.money - AUDIT_COST + settlement
          },
          contract: updatedContract,
          tweets: [tweet, ...(artist.tweets || [])]
        });

      } else if (rand < 0.78) {
        // Unauthorized overhead deductions detected
        const refund = Math.floor(Math.random() * 450000 + 200000);
        const debtForgiven = Math.min(unrecoupedBalance, Math.floor(Math.random() * 300000 + 150000));

        auditResult = {
          id: `audit-${Date.now()}`,
          day: artist.currentDay,
          cost: AUDIT_COST,
          findingType: 'unauthorized_deductions',
          settlementAmount: refund,
          debtForgiven,
          royaltyIncrease: 0,
          narrative: `Auditors discovered ${labelDef.name} was charging artificial 15% 'digital packaging breakage' fees not authorized by your contract. The label has refunded $${refund.toLocaleString()} and credited $${debtForgiven.toLocaleString()} toward recoupment debt.`
        };

        const updatedContract = {
          ...artist.contract!,
          unrecoupedBalance: Math.max(0, unrecoupedBalance - debtForgiven),
          lastAuditDay: artist.currentDay,
          auditHistory: [auditResult, ...(artist.contract?.auditHistory || [])]
        };

        onUpdateArtist({
          ...artist,
          stats: {
            ...artist.stats,
            money: artist.stats.money - AUDIT_COST + refund
          },
          contract: updatedContract
        });

      } else {
        // Clean ledger
        auditResult = {
          id: `audit-${Date.now()}`,
          day: artist.currentDay,
          cost: AUDIT_COST,
          findingType: 'clean',
          settlementAmount: 0,
          debtForgiven: 0,
          royaltyIncrease: 0,
          narrative: `After reviewing quarterly streaming reports and manufacturing logs, forensic auditors verified that ${labelDef.name}'s accounting statements are 99.8% accurate and compliant with your agreement.`
        };

        const updatedContract = {
          ...artist.contract!,
          lastAuditDay: artist.currentDay,
          auditHistory: [auditResult, ...(artist.contract?.auditHistory || [])]
        };

        onUpdateArtist({
          ...artist,
          stats: {
            ...artist.stats,
            money: artist.stats.money - AUDIT_COST
          },
          contract: updatedContract
        });
      }

      setAuditResultModal(auditResult);
      showToast(auditResult.narrative, auditResult.settlementAmount > 0 ? 'success' : 'info');
    }, 1200);
  };

  // ----------------------------------------------------
  // 2. CUSTOM DEAL TERM BUILDER (CLAUSE-BY-CLAUSE)
  // ----------------------------------------------------
  const [builderAdvance, setBuilderAdvance] = useState<number>(artist.contract?.advance || 4000000);
  const [builderRoyalty, setBuilderRoyalty] = useState<number>(artist.contract?.royaltyRate || 0.22);
  const [builderAlbums, setBuilderAlbums] = useState<number>(artist.contract?.albumsRemaining || 3);
  const [builderMarketingBudget, setBuilderMarketingBudget] = useState<number>(artist.contract?.marketingGuaranteeBudget || 1000000);
  const [builderMerchCut, setBuilderMerchCut] = useState<number>(artist.contract?.merchCutPercentage || 0.05);
  const [builderTouringCut, setBuilderTouringCut] = useState<number>(artist.contract?.touringCutPercentage || 0.05);
  const [builderBrandDealCut, setBuilderBrandDealCut] = useState<number>(artist.contract?.brandDealCutPercentage || 0.05);
  const [builderSunsetClause, setBuilderSunsetClause] = useState<boolean>(artist.contract?.hasSunsetClause || false);
  const [builderTargetLabel, setBuilderTargetLabel] = useState<string>(artist.contract?.labelName || 'Republic Records');
  const [builderCounterOffer, setBuilderCounterOffer] = useState<{
    message: string;
    proposedAdvance: number;
    proposedRoyalty: number;
    proposedTouringCut: number;
  } | null>(null);

  // Live A&R Deal Feasibility Meter
  const dealFeasibilityScore = useMemo(() => {
    let score = 52;
    // Leverage points
    score += Math.min(28, billboardHot100No1s.length * 14);
    score += Math.min(22, billboard200No1s.length * 11);
    score += Math.min(32, grammyWins.length * 16);
    if (hasSuperstarReach) score += 18;

    // Advance scale penalty
    const advM = builderAdvance / 1000000;
    if (advM > 2) score -= (advM - 2) * 2.8;
    if (advM > 10) score -= (advM - 10) * 3.5;
    if (advM > 18) score -= (advM - 18) * 5.0;

    // Royalty rate impact (base 18%)
    const royPct = Math.round(builderRoyalty * 100);
    if (royPct > 18) score -= (royPct - 18) * 2.6;
    else if (royPct < 15) score += (15 - royPct) * 2.2;

    // 360-Deal concessions (labels LOVE taking cuts of live tours & merch!)
    score += (builderMerchCut * 100) * 1.4;
    score += (builderTouringCut * 100) * 1.8;
    score += (builderBrandDealCut * 100) * 1.4;

    // Marketing guarantee budget
    const mktM = builderMarketingBudget / 1000000;
    score -= mktM * 5.5;

    // Album commitments
    if (builderAlbums === 1) score -= 16;
    else if (builderAlbums === 2) score -= 8;
    else if (builderAlbums >= 4) score += (builderAlbums - 3) * 7;

    // Sunset clause penalty
    if (builderSunsetClause) score -= 12;

    return Math.max(8, Math.min(96, Math.round(score)));
  }, [
    billboardHot100No1s.length, 
    billboard200No1s.length, 
    grammyWins.length, 
    hasSuperstarReach,
    builderAdvance,
    builderRoyalty,
    builderMerchCut,
    builderTouringCut,
    builderBrandDealCut,
    builderMarketingBudget,
    builderAlbums,
    builderSunsetClause
  ]);

  const handleSubmitCustomContract = () => {
    if (dealFeasibilityScore >= 55) {
      // Approved!
      const targetDef = getLabelDefinition(builderTargetLabel);
      const isNewSign = artist.contract?.labelName !== builderTargetLabel;

      const updatedContract = {
        labelName: builderTargetLabel,
        advance: builderAdvance,
        royaltyRate: builderRoyalty,
        masterOwnership: 50,
        albumsRemaining: builderAlbums,
        albumsDelivered: 0,
        totalAlbumsRequired: builderAlbums,
        freePromo: true,
        guaranteedPlaylisting: true,
        marketingGuaranteeBudget: builderMarketingBudget,
        merchCutPercentage: builderMerchCut,
        touringCutPercentage: builderTouringCut,
        brandDealCutPercentage: builderBrandDealCut,
        hasSunsetClause: builderSunsetClause,
        unrecoupedBalance: builderAdvance, // Advance becomes unrecouped debt
        initialAdvanceDebt: builderAdvance,
        totalRecoupedAmount: 0,
        renegotiationsCount: (artist.contract?.renegotiationsCount || 0) + 1,
        lastRenegotiationDay: artist.currentDay
      };

      const celebrationTweet: Tweet = {
        id: `tweet-deal-signed-${Date.now()}`,
        authorHandle: 'chartdata',
        authorName: 'chart data',
        authorAvatar: CHART_DATA_AVATAR,
        content: `MEGA DEAL: ${artist.name} has concluded landmark contract negotiations, executing a custom recording pact with ${targetDef.name} valued at $${(builderAdvance / 1000000).toFixed(1)}M with a ${Math.round(builderRoyalty * 100)}% royalty split and $${(builderMarketingBudget / 1000000).toFixed(1)}M in guaranteed marketing support.`,
        timestamp: 'Just now',
        likes: Math.floor(Math.random() * 30000) + 18000,
        retweets: Math.floor(Math.random() * 9000) + 3500,
        replies: 1100,
        views: Math.floor(Math.random() * 800000) + 350000,
        isVerified: true,
        media: targetDef.logo || artist.profilePic,
        headerMedia: artist.profilePic
      };

      onUpdateArtist({
        ...artist,
        stats: {
          ...artist.stats,
          money: artist.stats.money + builderAdvance // Upfront cash advance
        },
        contract: updatedContract,
        tweets: [celebrationTweet, ...(artist.tweets || [])]
      });

      setBuilderCounterOffer(null);
      showToast(`Deal Approved! Signed with ${targetDef.name} for a $${builderAdvance.toLocaleString()} cash advance.`, 'success');
      setActiveTab('deal');

    } else if (dealFeasibilityScore >= 35) {
      // Counter-offer
      const proposedAdv = Math.max(1000000, Math.round((builderAdvance * 0.75) / 500000) * 500000);
      const proposedRoy = Math.max(0.14, builderRoyalty - 0.04);
      const proposedTourCut = Math.min(0.15, builderTouringCut + 0.05);

      setBuilderCounterOffer({
        message: `${builderTargetLabel}'s executive committee finds your terms aggressive, but wants to keep you on the roster. They have proposed this counter-compromise:`,
        proposedAdvance: proposedAdv,
        proposedRoyalty: proposedRoy,
        proposedTouringCut: proposedTourCut
      });

      showToast('Label issued a counter-offer compromise. Review the proposed terms below.', 'info');

    } else {
      // Rejected
      setBuilderCounterOffer(null);
      showToast(`Proposal Rejected by ${builderTargetLabel} A&R: "Demands are too steep. Offer 360 concessions or build higher streaming leverage first."`, 'error');
    }
  };

  const handleAcceptCounterOffer = () => {
    if (!builderCounterOffer) return;
    setBuilderAdvance(builderCounterOffer.proposedAdvance);
    setBuilderRoyalty(builderCounterOffer.proposedRoyalty);
    setBuilderTouringCut(builderCounterOffer.proposedTouringCut);
    setBuilderCounterOffer(null);
    showToast('Counter-terms adopted. Click Submit Proposal to finalize execution.', 'success');
  };

  // ----------------------------------------------------
  // 3. WALL STREET & PRIVATE EQUITY BUYOUTS
  // ----------------------------------------------------
  const [selectedBuyoutScope, setSelectedBuyoutScope] = useState<'Full Catalog' | 'Greatest Hits'>('Full Catalog');
  const [selectedPEBuyer, setSelectedPEBuyer] = useState<'Hipgnosis' | 'Shamrock' | 'Blackstone' | 'Scooter Braun'>('Hipgnosis');
  const [confirmBuyoutModal, setConfirmBuyoutModal] = useState<boolean>(false);
  const [selectedFractionalSongId, setSelectedFractionalSongId] = useState<string>(releasedSongs[0]?.id || '');
  const [fractionalSharePct, setFractionalSharePct] = useState<number>(15);

  const peValuation = useMemo(() => {
    return calculatePrivateEquityBuyoutValuation(artist, selectedBuyoutScope);
  }, [artist, selectedBuyoutScope]);

  const selectedFractionalSong = useMemo(() => {
    return allSongs.find(s => s.id === selectedFractionalSongId);
  }, [allSongs, selectedFractionalSongId]);

  const fractionalCashProceeds = useMemo(() => {
    if (!selectedFractionalSong) return 0;
    return calculateSongFractionalShareValue(selectedFractionalSong, artist, fractionalSharePct);
  }, [selectedFractionalSong, artist, fractionalSharePct]);

  const handleExecutePrivateEquityBuyout = () => {
    if (peValuation.qualifyingSongIds.length === 0 || peValuation.valuation <= 0) {
      showToast('No eligible songs available for private equity buyout.', 'info');
      return;
    }

    const firmNames: Record<string, string> = {
      Hipgnosis: 'Hipgnosis Songs Fund (Merck Mercuriadis)',
      Shamrock: 'Shamrock Capital Advisors',
      Blackstone: 'Blackstone / Primary Wave Music IP Fund',
      'Scooter Braun': 'Scooter Braun / Ithaca Holdings'
    };

    const buyerDisplayName = firmNames[selectedPEBuyer] || selectedPEBuyer;
    const qualifyingSet = new Set(peValuation.qualifyingSongIds);

    const updatedSongs = (artist.songs || []).map(s => {
      if (qualifyingSet.has(s.id)) {
        return {
          ...s,
          soldToPrivateEquity: true,
          privateEquityBuyer: buyerDisplayName,
          privateEquitySalePrice: Math.floor(peValuation.valuation / qualifyingSet.size)
        };
      }
      return s;
    });

    const celebrationTweet: Tweet = {
      id: `tweet-wallstreet-buyout-${Date.now()}`,
      authorHandle: 'chartdata',
      authorName: 'chart data',
      authorAvatar: CHART_DATA_AVATAR,
      content: `WALL STREET BLOCKBUSTER: ${artist.name} has officially sold their ${selectedBuyoutScope.toLowerCase()} master catalog to ${buyerDisplayName} for a staggering $${(peValuation.valuation / 1000000).toFixed(1)} MILLION in instant cash proceeds.`,
      timestamp: 'Just now',
      likes: Math.floor(Math.random() * 55000) + 35000,
      retweets: Math.floor(Math.random() * 18000) + 8000,
      replies: 2800,
      views: Math.floor(Math.random() * 1500000) + 800000,
      isVerified: true,
      media: artist.profilePic,
      headerMedia: artist.headerPic || "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=1500&auto=format&fit=crop&q=80"
    };

    onUpdateArtist({
      ...artist,
      stats: {
        ...artist.stats,
        money: artist.stats.money + peValuation.valuation
      },
      songs: updatedSongs,
      tweets: [celebrationTweet, ...(artist.tweets || [])]
    });

    setConfirmBuyoutModal(false);
    showToast(`Generational Wealth Acquired: Received $${peValuation.valuation.toLocaleString()} cash from ${buyerDisplayName}!`, 'success');
  };

  const handleSellFractionalShare = () => {
    if (!selectedFractionalSong) return;
    if (selectedFractionalSong.soldToPrivateEquity) {
      showToast('This track has already been sold 100% to Wall Street Private Equity.', 'error');
      return;
    }

    const currentInvestorShare = selectedFractionalSong.investorSharePercentage || 0;
    if (currentInvestorShare + fractionalSharePct > 45) {
      showToast(`Cannot sell more than 45% total equity to institutional investors. Currently sold: ${currentInvestorShare}%.`, 'error');
      return;
    }

    const cash = fractionalCashProceeds;

    const updatedSongs = (artist.songs || []).map(s => {
      if (s.id === selectedFractionalSong.id) {
        return {
          ...s,
          investorSharePercentage: currentInvestorShare + fractionalSharePct
        };
      }
      return s;
    });

    onUpdateArtist({
      ...artist,
      stats: {
        ...artist.stats,
        money: artist.stats.money + cash
      },
      songs: updatedSongs
    });

    showToast(`Fractional Sale Executed: Sold ${fractionalSharePct}% share of "${selectedFractionalSong.title}" for $${cash.toLocaleString()} liquid cash!`, 'success');
  };

  // ----------------------------------------------------
  // 4. MASTERS BUYBACK HANDLERS
  // ----------------------------------------------------
  const handleBuySongMaster = (song: Song) => {
    const price = calculateSongMasterPrice(song, artist);
    if (artist.stats.money < price) {
      showToast(`Insufficient funds. You need $${price.toLocaleString()} to purchase this master recording.`, 'error');
      return;
    }

    const updatedSongs = (artist.songs || []).map(s => {
      if (s.id === song.id) {
        return {
          ...s,
          isMasterOwned: true,
          masterOwnership: 1.0,
          boughtBackAt: {
            day: artist.currentDay,
            month: artist.currentMonth,
            year: artist.currentYear,
            price
          }
        };
      }
      return s;
    });

    const celebrationTweet: Tweet = {
      id: `tweet-master-buyback-${song.id}-${Date.now()}`,
      authorHandle: 'chartdata',
      authorName: 'chart data',
      authorAvatar: POP_BASE_AVATAR,
      content: `${artist.name} has officially purchased and reclaimed 100% master recording rights to "${song.title}". The track now yields 100% streaming royalties directly to the artist.`,
      timestamp: 'Just now',
      likes: Math.floor(Math.random() * 8000) + 4000,
      retweets: Math.floor(Math.random() * 2000) + 900,
      replies: 450,
      views: Math.floor(Math.random() * 200000) + 80000,
      isVerified: true,
      media: song.originalCoverArt || song.coverArt,
      headerMedia: artist.profilePic
    };

    onUpdateArtist({
      ...artist,
      stats: {
        ...artist.stats,
        money: artist.stats.money - price
      },
      songs: updatedSongs,
      tweets: [celebrationTweet, ...(artist.tweets || [])]
    });

    showToast(`Master recording for "${song.title}" acquired! You now earn 100% streaming royalties on this track.`, 'success');
  };

  const handleBuyAlbumMasters = (albumTitle: string) => {
    const valuation = calculateAlbumMasterPrice(albumTitle, allSongs, artist);
    if (valuation.allOwned) {
      showToast(`You already own all masters for "${albumTitle}".`, 'info');
      return;
    }

    const price = valuation.discountedPrice;
    if (artist.stats.money < price) {
      showToast(`Insufficient funds. You need $${price.toLocaleString()} to buy back "${albumTitle}".`, 'error');
      return;
    }

    const unownedIds = new Set(valuation.unownedSongs.map(s => s.id));
    const updatedSongs = (artist.songs || []).map(s => {
      if (unownedIds.has(s.id)) {
        return {
          ...s,
          isMasterOwned: true,
          masterOwnership: 1.0,
          boughtBackAt: {
            day: artist.currentDay,
            month: artist.currentMonth,
            year: artist.currentYear,
            price: Math.floor(price / valuation.unownedSongs.length)
          }
        };
      }
      return s;
    });

    const celebrationTweet: Tweet = {
      id: `tweet-album-buyback-${Date.now()}`,
      authorHandle: 'PopBase',
      authorName: 'Pop Base',
      authorAvatar: POP_BASE_AVATAR,
      content: `EXCLUSIVE: ${artist.name} has officially bought back the master recordings to their album '${albumTitle}' in a landmark deal. ${artist.name} now owns 100% of all ${valuation.totalSongs} album tracks.`,
      timestamp: 'Just now',
      likes: Math.floor(Math.random() * 15000) + 9000,
      retweets: Math.floor(Math.random() * 4500) + 2000,
      replies: 980,
      views: Math.floor(Math.random() * 450000) + 180000,
      isVerified: true,
      media: valuation.unownedSongs[0]?.coverArt || artist.headerPic || artist.profilePic,
      headerMedia: artist.profilePic
    };

    onUpdateArtist({
      ...artist,
      stats: {
        ...artist.stats,
        money: artist.stats.money - price
      },
      songs: updatedSongs,
      tweets: [celebrationTweet, ...(artist.tweets || [])]
    });

    showToast(`Purchased full masters for "${albumTitle}" (${valuation.unownedSongs.length} tracks)! 100% royalties active.`, 'success');
  };

  const handleBuyCatalogMasters = () => {
    if (catalogMasterStats.allOwned) {
      showToast(`You already own 100% of your entire music catalog!`, 'info');
      return;
    }

    const price = catalogMasterStats.catalogBuyoutPrice;
    if (artist.stats.money < price) {
      showToast(`Insufficient funds. You need $${price.toLocaleString()} for the complete catalog buyout.`, 'error');
      return;
    }

    const updatedSongs = (artist.songs || []).map(s => ({
      ...s,
      isMasterOwned: true,
      masterOwnership: 1.0,
      boughtBackAt: s.boughtBackAt || {
        day: artist.currentDay,
        month: artist.currentMonth,
        year: artist.currentYear,
        price: Math.floor(price / Math.max(1, catalogMasterStats.totalUnownedCount))
      }
    }));

    const celebrationTweet: Tweet = {
      id: `tweet-catalog-buyback-${Date.now()}`,
      authorHandle: 'chartdata',
      authorName: 'chart data',
      authorAvatar: POP_BASE_AVATAR,
      content: `INDUSTRY HISTORY: ${artist.name} has completed a historic $${(price / 1000000).toFixed(1)}M catalog acquisition, buying back 100% of their master recordings. ${artist.name} now fully owns their entire discography and collects 100% of all global royalties.`,
      timestamp: 'Just now',
      likes: Math.floor(Math.random() * 35000) + 25000,
      retweets: Math.floor(Math.random() * 12000) + 7000,
      replies: 2400,
      views: Math.floor(Math.random() * 1200000) + 500000,
      isVerified: true,
      media: artist.profilePic,
      headerMedia: artist.headerPic || "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=1500&auto=format&fit=crop&q=80"
    };

    onUpdateArtist({
      ...artist,
      stats: {
        ...artist.stats,
        money: artist.stats.money - price
      },
      songs: updatedSongs,
      contract: artist.contract ? {
        ...artist.contract,
        masterOwnership: 100
      } : undefined,
      tweets: [celebrationTweet, ...(artist.tweets || [])]
    });

    showToast(`HISTORIC MILESTONE: You now own 100% of your entire music catalog!`, 'success');
  };

  // ----------------------------------------------------
  // 5. POST-CONTRACT BIDDING WAR OFFERS
  // ----------------------------------------------------
  const rivalOffers: RivalLabelOffer[] = useMemo(() => {
    return [
      {
        id: 'republic_superstar',
        labelName: 'Republic Records',
        parentCorp: 'Universal Music Group',
        logo: 'https://images.seeklogo.com/logo-png/43/1/republic-records-logo-png_seeklogo-431805.png',
        advance: 14000000,
        royaltyRate: 0.32,
        masterOwnership: 50,
        albumsCommitted: 2,
        masterReversionYears: 5,
        perks: [
          '$14,000,000 Direct Signing Advance',
          '32% Streaming Royalty Split',
          'Spotify #1 Playlisting Priority Guarantee',
          '5-Year Master Reversion Clause'
        ],
        catches: [
          '2-Album delivery commitment',
          '10% 360 Cut on Touring & Merch'
        ],
        signingPitch: 'We built Taylor Swift, Drake, and The Weeknd into global streaming titans.'
      },
      {
        id: 'columbia_superstar',
        labelName: 'Columbia Records',
        parentCorp: 'Sony Music Entertainment',
        logo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/d/d4/Columbia_Records_logo.svg/1024px-Columbia_Records_logo.svg.png',
        advance: 16500000,
        royaltyRate: 0.28,
        masterOwnership: 50,
        albumsCommitted: 3,
        masterReversionYears: 5,
        perks: [
          '$16,500,000 Mega Advance',
          '28% Streaming Royalties',
          'Priority Grammy Awards & Hollywood Film Score Lobbying',
          'Worldwide Stadium Tour Sponsorship'
        ],
        catches: [
          '3-Album commitment',
          'Label single approval rights'
        ],
        signingPitch: 'From Beyoncé to Adele and Harry Styles, Columbia represents the apex of music royalty.'
      },
      {
        id: 'atlantic_superstar',
        labelName: 'Atlantic Records',
        parentCorp: 'Warner Music Group',
        logo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/d/d4/Atlantic_Records_logo.svg/1200px-Atlantic_Records_logo.svg.png',
        advance: 12000000,
        royaltyRate: 0.35,
        masterOwnership: 60,
        albumsCommitted: 2,
        perks: [
          '$12,000,000 Direct Cash Advance',
          '35% Royalty Split',
          'Viral Social Engine & TikTok Dominance',
          '60% Immediate Co-Master Ownership'
        ],
        catches: [
          '2-Album commitment',
          'Aggressive remix rollout mandates'
        ],
        signingPitch: 'We turn momentum into cultural juggernauts and chart-topping smashes.'
      },
      {
        id: 'wmg_global_powerhouse',
        labelName: 'WMG / Warner Music Group',
        parentCorp: 'Warner Music Group',
        logo: 'https://routenote.com/blog/wp-content/uploads/2025/02/Warner-Music-Group.jpeg',
        advance: 14000000,
        royaltyRate: 0.32,
        masterOwnership: 50,
        albumsCommitted: 2,
        perks: [
          '$14,000,000 Direct Major Advance',
          '32% Royalty Split',
          'Global Mainstream Dominance & European Synergy',
          'Priority Hollywood Sync & Brand Acceleration'
        ],
        catches: [
          '2-Album commitment',
          'Strict international promo schedules'
        ],
        signingPitch: 'Home of Dua Lipa, Bruno Mars, Coldplay, and Ed Sheeran. We build enduring global music icons.'
      },
      {
        id: 'pure_distribution',
        labelName: 'Virgin Music Group / AWAL',
        parentCorp: 'Artist-First Global Distribution',
        advance: 3500000,
        royaltyRate: 0.85,
        masterOwnership: 100,
        albumsCommitted: 1,
        perks: [
          '85% Streaming Royalties directly to you',
          '100% Master Recording Ownership from Day 1',
          'Complete Creative Autonomy',
          '$3,500,000 Distribution Advance'
        ],
        catches: [
          'Artist funds own music videos and external marketing',
          '1-Album distribution delivery'
        ],
        signingPitch: 'Major global distribution infrastructure while keeping 85% of your revenues and your masters.'
      }
    ];
  }, []);

  const handleSignRivalOffer = (offer: RivalLabelOffer) => {
    const newContract = {
      labelName: offer.labelName,
      advance: offer.advance,
      royaltyRate: offer.royaltyRate,
      masterOwnership: offer.masterOwnership,
      albumsRemaining: offer.albumsCommitted,
      albumsDelivered: 0,
      totalAlbumsRequired: offer.albumsCommitted,
      freePromo: true,
      guaranteedPlaylisting: true,
      unrecoupedBalance: offer.advance,
      initialAdvanceDebt: offer.advance,
      totalRecoupedAmount: 0,
      marketingGuaranteeBudget: 1500000,
      merchCutPercentage: 0.05,
      touringCutPercentage: 0.05,
      brandDealCutPercentage: 0.05
    };

    const signingTweet: Tweet = {
      id: `tweet-rival-signed-${Date.now()}`,
      authorHandle: 'chartdata',
      authorName: 'chart data',
      authorAvatar: POP_BASE_AVATAR,
      content: `BREAKING: ${artist.name} has concluded the highest-stakes bidding war of the year, officially signing with ${offer.labelName} in a blockbuster deal valued at $${(offer.advance / 1000000).toFixed(1)}M.`,
      timestamp: 'Just now',
      likes: Math.floor(Math.random() * 25000) + 12000,
      retweets: Math.floor(Math.random() * 8000) + 3000,
      replies: 1200,
      views: Math.floor(Math.random() * 750000) + 250000,
      isVerified: true,
      media: offer.logo || artist.profilePic,
      headerMedia: artist.profilePic
    };

    onUpdateArtist({
      ...artist,
      stats: {
        ...artist.stats,
        money: artist.stats.money + offer.advance
      },
      contract: newContract,
      tweets: [signingTweet, ...(artist.tweets || [])]
    });

    showToast(`Signed with ${offer.labelName}! Received $${offer.advance.toLocaleString()} advance.`, 'success');
    setActiveTab('deal');
  };

  return (
    <div className="h-full w-full bg-black flex justify-center overflow-hidden">
      <div className="h-full w-full max-w-[430px] mx-auto flex flex-col bg-[#060709] text-zinc-100 border-x border-white/10 shadow-2xl overflow-hidden font-sans relative">
        {/* Toast Notification */}
        {notification && (
          <div className="fixed top-4 inset-x-0 z-50 flex justify-center px-3 pointer-events-none animate-in slide-in-from-top duration-300">
            <div className={`w-full max-w-[400px] px-4 py-2.5 rounded-2xl shadow-2xl border flex items-center gap-2.5 backdrop-blur-xl pointer-events-auto ${
              notification.type === 'error' 
                ? 'bg-rose-950/90 border-rose-500/40 text-rose-200' 
                : notification.type === 'info'
                ? 'bg-indigo-950/90 border-indigo-500/40 text-indigo-200'
                : 'bg-emerald-950/90 border-emerald-500/40 text-emerald-200'
            }`}>
              <span className="text-base shrink-0">{notification.type === 'error' ? '⚠️' : '✨'}</span>
              <span className="text-[11px] font-black tracking-wide leading-snug">{notification.message}</span>
            </div>
          </div>
        )}

        {/* Top Header */}
        <header className="px-4 py-3 bg-zinc-950/80 border-b border-white/5 flex flex-col gap-3 shrink-0 backdrop-blur-md">
          <div className="flex items-center gap-3">
            <button
              onClick={onBack}
              className="w-9 h-9 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 flex items-center justify-center transition-all cursor-pointer text-zinc-400 hover:text-white shrink-0"
            >
              ←
            </button>
            <div className="flex items-center gap-2.5 min-w-0 flex-1">
              {labelDef.logo ? (
                <img 
                  src={labelDef.logo} 
                  alt={labelDef.name} 
                  className="w-10 h-10 rounded-xl object-contain bg-black/60 p-1 border border-white/10 shadow-lg shrink-0"
                />
              ) : (
                <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-lg font-black text-amber-400 shrink-0">
                  🏛️
                </div>
              )}
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <h1 className="text-sm font-black uppercase tracking-tight text-white truncate">{labelDef.name}</h1>
                  <span className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-widest border shrink-0 ${
                    isIndependent 
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30' 
                      : isContractFulfilled 
                      ? 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                      : isRecouped
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                      : 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30'
                  }`}>
                    {isIndependent ? '100% Indie' : isContractFulfilled ? 'Free Agent' : isRecouped ? '100% Recouped' : 'Unrecouped'}
                  </span>
                </div>
                <p className="text-[11px] text-zinc-400 font-medium truncate mt-0.5">
                  <span className="text-zinc-200 font-bold">{labelDef.parentCorp}</span> • <span className="text-emerald-400 font-bold">${artist.stats.money.toLocaleString()}</span>
                </p>
              </div>
            </div>
          </div>

          {/* Tab Navigation */}
          <div className="flex items-center gap-1.5 bg-black/60 p-1 rounded-xl border border-white/10 backdrop-blur-md overflow-x-auto no-scrollbar">
            <button
              onClick={() => setActiveTab('deal')}
              className={`px-3 py-1.5 rounded-lg text-[11px] font-black uppercase tracking-wider transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                activeTab === 'deal' ? 'bg-amber-500 text-black shadow-lg shadow-amber-500/30 font-extrabold' : 'text-zinc-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              Suite
            </button>
            <button
              onClick={() => setActiveTab('recoupment')}
              className={`px-3 py-1.5 rounded-lg text-[11px] font-black uppercase tracking-wider transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                activeTab === 'recoupment' ? 'bg-amber-500 text-black shadow-lg shadow-amber-500/30 font-extrabold' : 'text-zinc-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <DollarSign className="w-3.5 h-3.5" />
              Recoupment
              {!isRecouped && (
                <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse" />
              )}
            </button>
            <button
              onClick={() => setActiveTab('builder')}
              className={`px-3 py-1.5 rounded-lg text-[11px] font-black uppercase tracking-wider transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                activeTab === 'builder' ? 'bg-amber-500 text-black shadow-lg shadow-amber-500/30 font-extrabold' : 'text-zinc-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <Scale className="w-3.5 h-3.5" />
              Architect
            </button>
            <button
              onClick={() => setActiveTab('wallstreet')}
              className={`px-3 py-1.5 rounded-lg text-[11px] font-black uppercase tracking-wider transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                activeTab === 'wallstreet' ? 'bg-amber-500 text-black shadow-lg shadow-amber-500/30 font-extrabold' : 'text-zinc-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <Landmark className="w-3.5 h-3.5" />
              Wall St
            </button>
            <button
              onClick={() => setActiveTab('masters')}
              className={`px-3 py-1.5 rounded-lg text-[11px] font-black uppercase tracking-wider transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                activeTab === 'masters' ? 'bg-amber-500 text-black shadow-lg shadow-amber-500/30 font-extrabold' : 'text-zinc-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <Disc3 className="w-3.5 h-3.5" />
              Masters
              {catalogMasterStats.totalUnownedCount > 0 && (
                <span className="ml-0.5 px-1.5 py-0.2 bg-amber-500/30 text-amber-300 text-[9px] font-black rounded-full">
                  {catalogMasterStats.totalUnownedCount}
                </span>
              )}
            </button>
            <button
              onClick={() => setActiveTab('bidding')}
              className={`px-3 py-1.5 rounded-lg text-[11px] font-black uppercase tracking-wider transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                activeTab === 'bidding' ? 'bg-amber-500 text-black shadow-lg shadow-amber-500/30 font-extrabold' : 'text-zinc-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <Award className="w-3.5 h-3.5" />
              Bidding
            </button>
          </div>
        </header>

        {/* Main Content Area */}
        <div className="flex-1 overflow-y-auto custom-scroll p-4">
          
          {/* ==================================================== */}
          {/* TAB 1: DEAL SUITE OVERVIEW */}
          {/* ==================================================== */}
          {activeTab === 'deal' && (
            <div className="space-y-4">
              {/* Quick Metrics Cards */}
              <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl p-5 border border-white/10 bg-zinc-950/60 backdrop-blur-md">
                <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400 flex items-center gap-1.5">
                  <Percent className="w-3 h-3 text-amber-400" />
                  Streaming Royalty Rate
                </span>
                <div className="text-2xl font-black text-white mt-1">
                  {Math.round((artist.contract?.royaltyRate ?? 1.0) * 100)}%
                </div>
                <p className="text-[11px] text-zinc-500 mt-1">
                  {isIndependent ? '100% direct catalog payout' : `Label retains ${100 - Math.round((artist.contract?.royaltyRate ?? 0.12) * 100)}% distribution fee`}
                </p>
              </div>

              <div className="rounded-2xl p-5 border border-white/10 bg-zinc-950/60 backdrop-blur-md">
                <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400 flex items-center gap-1.5">
                  <DollarSign className="w-3 h-3 text-rose-400" />
                  Unrecouped Debt Balance
                </span>
                <div className={`text-2xl font-black mt-1 ${isRecouped ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {isRecouped ? '$0 (Fully Recouped)' : `$${unrecoupedBalance.toLocaleString()}`}
                </div>
                <div className="w-full bg-zinc-800 h-1.5 rounded-full overflow-hidden mt-2">
                  <div 
                    className="bg-emerald-500 h-full transition-all"
                    style={{ width: `${recoupmentProgressPct}%` }}
                  />
                </div>
                <p className="text-[10px] text-zinc-500 mt-1">
                  {isRecouped ? 'Royalties flow 100% to your cash' : `${recoupmentProgressPct}% of advance repaid via streaming`}
                </p>
              </div>

              <div className="rounded-2xl p-5 border border-white/10 bg-zinc-950/60 backdrop-blur-md">
                <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400 flex items-center gap-1.5">
                  <Disc3 className="w-3 h-3 text-indigo-400" />
                  Album Quota Delivery
                </span>
                <div className="text-2xl font-black text-indigo-400 mt-1">
                  {isIndependent ? 'Zero Quota' : `${albumsRemaining} Remaining`}
                </div>
                <div className="w-full bg-zinc-800 h-1.5 rounded-full overflow-hidden mt-2">
                  <div 
                    className="bg-indigo-500 h-full transition-all"
                    style={{ width: `${totalContractAlbums > 0 ? (albumsDelivered / totalContractAlbums) * 100 : 100}%` }}
                  />
                </div>
                <p className="text-[10px] text-zinc-500 mt-1">
                  {isIndependent ? 'Independent artist freedom' : `${albumsDelivered} of ${totalContractAlbums} committed delivered`}
                </p>
              </div>

              <div className="rounded-2xl p-5 border border-white/10 bg-zinc-950/60 backdrop-blur-md">
                <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400 flex items-center gap-1.5">
                  <Briefcase className="w-3 h-3 text-amber-400" />
                  360-Deal Label Deductions
                </span>
                <div className="text-sm font-black text-zinc-200 mt-2 space-y-1">
                  <div className="flex justify-between">
                    <span className="text-zinc-500 font-normal">Merch Cut:</span>
                    <span className="text-amber-400">{Math.round((artist.contract?.merchCutPercentage || 0) * 100)}%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-zinc-500 font-normal">Touring Cut:</span>
                    <span className="text-amber-400">{Math.round((artist.contract?.touringCutPercentage || 0) * 100)}%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-zinc-500 font-normal">Brand Deals:</span>
                    <span className="text-amber-400">{Math.round((artist.contract?.brandDealCutPercentage || 0) * 100)}%</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Label Features & Perks */}
            <div className="grid grid-cols-1 gap-4">
              {/* Perks */}
              <div className="rounded-2xl p-4 border border-white/10 bg-zinc-950/60 backdrop-blur-md space-y-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold text-xs">
                    ✓
                  </div>
                  <h3 className="text-xs font-black uppercase tracking-wider text-white">Active Contract Perks & Guarantees</h3>
                </div>
                <div className="space-y-2.5">
                  {labelDef.perks.map((perk, idx) => (
                    <div key={idx} className="p-3 rounded-xl bg-black/40 border border-white/5 flex items-start gap-2.5">
                      <span className="text-emerald-400 font-bold text-xs">✦</span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-[11px] font-bold text-white uppercase">{perk.title}</span>
                          <span className="text-[9px] px-1.5 py-0.5 bg-emerald-500/10 text-emerald-300 rounded border border-emerald-500/20">
                            {perk.tag}
                          </span>
                        </div>
                        <p className="text-[11px] text-zinc-400 mt-0.5">{perk.description}</p>
                      </div>
                    </div>
                  ))}
                  {artist.contract?.marketingGuaranteeBudget && artist.contract.marketingGuaranteeBudget > 0 && (
                    <div className="p-3 rounded-xl bg-emerald-950/30 border border-emerald-500/30 flex items-start gap-2.5">
                      <span className="text-emerald-400 font-bold text-xs">✦</span>
                      <div>
                        <span className="text-[11px] font-bold text-white uppercase">Guaranteed Marketing Budget (${(artist.contract.marketingGuaranteeBudget / 1000000).toFixed(1)}M)</span>
                        <p className="text-[11px] text-zinc-400 mt-0.5">Written guarantee funding high-budget music videos and Spotify Marquee campaigns.</p>
                      </div>
                    </div>
                  )}
                  {artist.contract?.hasSunsetClause && (
                    <div className="p-3 rounded-xl bg-indigo-950/30 border border-indigo-500/30 flex items-start gap-2.5">
                      <span className="text-indigo-400 font-bold text-xs">✦</span>
                      <div>
                        <span className="text-[11px] font-bold text-white uppercase">Walk-Away Sunset Clause Active</span>
                        <p className="text-[11px] text-zinc-400 mt-0.5">Permits the artist to exit contract into immediate free agency if marketing thresholds are missed.</p>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Catches & Restrictions */}
              <div className="rounded-2xl p-4 border border-white/10 bg-zinc-950/60 backdrop-blur-md space-y-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-rose-500/20 text-rose-400 flex items-center justify-center font-bold text-xs">
                    ✕
                  </div>
                  <h3 className="text-xs font-black uppercase tracking-wider text-white">Contractual Obligations & Catches</h3>
                </div>
                <div className="space-y-2.5">
                  {labelDef.catches.map((catchItem, idx) => (
                    <div key={idx} className="p-3 rounded-xl bg-black/40 border border-white/5 flex items-start gap-2.5">
                      <span className="text-rose-400 font-bold text-xs">✕</span>
                      <div>
                        <span className="text-[11px] font-bold text-white uppercase">{catchItem.title}</span>
                        <p className="text-[11px] text-zinc-400 mt-0.5">{catchItem.description}</p>
                      </div>
                    </div>
                  ))}
                  {!isIndependent && (
                    <div className="p-3 rounded-xl bg-black/40 border border-white/5 flex items-start gap-2.5">
                      <span className="text-rose-400 font-bold text-xs">✕</span>
                      <div>
                        <span className="text-[11px] font-bold text-white uppercase">Unrecouped Debt Withholding</span>
                        <p className="text-[11px] text-zinc-400 mt-0.5">
                          Until your ${unrecoupedBalance.toLocaleString()} balance reaches $0, unowned song streaming royalties are diverted to recoup the advance debt.
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Quick Action Navigation Bar */}
            <div className="rounded-2xl p-4 border border-amber-500/20 bg-gradient-to-r from-amber-950/30 via-zinc-950 to-indigo-950/30 flex flex-col gap-3">
              <div>
                <h4 className="text-xs font-black uppercase tracking-wider text-white">High-Stakes Contract Hub</h4>
                <p className="text-[11px] text-zinc-400 mt-1">
                  Audit your label for withheld streaming income, engineer custom deal terms, or sell catalog masters to Wall Street.
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => setActiveTab('recoupment')}
                  className="px-3 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer border border-white/10"
                >
                  📊 Recoupment
                </button>
                <button
                  onClick={() => setActiveTab('builder')}
                  className="px-3 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer shadow-lg shadow-amber-500/20"
                >
                  ⚖️ Deal Architect
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ==================================================== */}
        {/* TAB 2: RECOUPMENT & FINANCIAL STATEMENT LEDGER */}
        {/* ==================================================== */}
        {activeTab === 'recoupment' && (
          <div className="space-y-4">
            {/* Recoupment Ledger Statement Hero */}
            <div className="rounded-2xl p-4 border border-white/10 bg-zinc-950/80 backdrop-blur-xl relative overflow-hidden shadow-2xl space-y-4">
              <div className="flex flex-col gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[9px] font-black uppercase tracking-widest">
                      Quarterly Statement
                    </span>
                    <span className="text-[11px] text-zinc-400 font-bold truncate">
                      {artist.name} / {labelDef.name}
                    </span>
                  </div>
                  <h2 className="text-lg font-black tracking-tight text-white uppercase italic mt-2">
                    Recoupment Ledger & Balance
                  </h2>
                  <p className="text-[11px] text-zinc-300 leading-relaxed mt-1">
                    Under industry standard recording contracts, advances and marketing expenses are charged against your artist royalties until fully recouped.
                  </p>
                </div>

                <div className="bg-black/60 p-4 rounded-xl border border-white/10 flex flex-col items-center text-center">
                  <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400">Current Recoupment Status</span>
                  <div className={`text-xl font-black mt-1 ${isRecouped ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {isRecouped ? '100% RECOUPED' : `$${unrecoupedBalance.toLocaleString()} Debt`}
                  </div>
                  <p className="text-[10px] text-zinc-500 mt-1">
                    {isRecouped ? 'Direct streaming cashflow active' : `$${(initialAdvanceDebt - unrecoupedBalance).toLocaleString()} recouped of $${initialAdvanceDebt.toLocaleString()}`}
                  </p>
                  <div className="w-full bg-zinc-800 h-2 rounded-full overflow-hidden mt-3">
                    <div 
                      className="bg-emerald-500 h-full transition-all duration-500"
                      style={{ width: `${recoupmentProgressPct}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Detailed Financial Ledger Table */}
              <div className="rounded-xl border border-white/10 bg-black/40 overflow-hidden">
                <div className="px-4 py-3 border-b border-white/10 bg-white/[0.02] flex justify-between items-center">
                  <span className="text-[10px] font-black uppercase tracking-wider text-zinc-300">Line Item</span>
                  <span className="text-[10px] font-black uppercase tracking-wider text-zinc-300">Impact</span>
                </div>
                <div className="divide-y divide-white/5 text-xs">
                  <div className="px-4 py-3 flex justify-between items-start gap-2">
                    <div className="min-w-0">
                      <span className="font-bold text-white block">Original Advance & Production Debt</span>
                      <p className="text-[10px] text-zinc-500">Signing advance & studio costs</p>
                    </div>
                    <span className="font-mono font-bold text-rose-400 shrink-0">-${initialAdvanceDebt.toLocaleString()}</span>
                  </div>

                  <div className="px-4 py-3 flex justify-between items-start gap-2">
                    <div className="min-w-0">
                      <span className="font-bold text-white block">Gross Catalog Revenue</span>
                      <p className="text-[10px] text-zinc-500">Global streaming & digital sales</p>
                    </div>
                    <span className="font-mono font-bold text-emerald-400 shrink-0">+${catalogGrossEstimates.totalGross.toLocaleString()}</span>
                  </div>

                  <div className="px-4 py-3 flex justify-between items-start gap-2">
                    <div className="min-w-0">
                      <span className="font-bold text-white block">Label Overhead & Distribution (25%)</span>
                      <p className="text-[10px] text-zinc-500">Server hosting, pressings, ingestion</p>
                    </div>
                    <span className="font-mono font-bold text-zinc-400 shrink-0">-${catalogGrossEstimates.overheadFee.toLocaleString()}</span>
                  </div>

                  <div className="px-4 py-3 flex justify-between items-start gap-2">
                    <div className="min-w-0">
                      <span className="font-bold text-white block">Royalty Application ({Math.round((artist.contract?.royaltyRate || 0.15) * 100)}%)</span>
                      <p className="text-[10px] text-zinc-500">Applied toward advance debt</p>
                    </div>
                    <span className="font-mono font-bold text-emerald-400 shrink-0">+${totalRecoupedAmount.toLocaleString()}</span>
                  </div>

                  <div className="px-4 py-3.5 flex justify-between items-center bg-white/[0.03] font-bold">
                    <span className="text-white uppercase tracking-wider text-[11px]">Net Unrecouped Balance</span>
                    <span className={`font-mono text-xs ${isRecouped ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {isRecouped ? '$0.00' : `$${unrecoupedBalance.toLocaleString()}`}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Forensic Accounting Audit Terminal */}
            <div className="rounded-2xl p-4 border border-indigo-500/30 bg-gradient-to-br from-indigo-950/40 via-zinc-950 to-black relative overflow-hidden shadow-2xl space-y-4">
              <div className="flex flex-col gap-4">
                <div className="space-y-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-2.5 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 text-[9px] font-black uppercase tracking-widest">
                      Entertainment Litigation
                    </span>
                    <span className="text-[11px] text-zinc-400 font-bold">
                      Audit Right Exercisable
                    </span>
                  </div>
                  <h3 className="text-base font-black tracking-tight text-white uppercase italic">
                    Audit Your Label: Hire Forensic Accountants
                  </h3>
                  <p className="text-[11px] text-zinc-300 leading-relaxed">
                    Retain premier forensic music accountants and litigators to audit {labelDef.name}'s books for hidden international DSP streams or unauthorized overhead fees.
                  </p>
                  <p className="text-[10px] text-indigo-300/80 font-medium">
                    Audits can uncover withheld revenue, wipe out debt, and force permanent royalty bumps!
                  </p>
                </div>

                <div className="bg-black/60 p-4 rounded-xl border border-white/10 flex flex-col items-center text-center">
                  <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400">Forensic Investigation Fee</span>
                  <div className="text-xl font-black text-white mt-1">
                    $45,000
                  </div>
                  <p className="text-[10px] text-zinc-500 mt-0.5">
                    Retainer fee for audit team & music litigators
                  </p>

                  <button
                    onClick={handleHireForensicAuditors}
                    disabled={isAuditing || artist.stats.money < 45000 || isIndependent}
                    className={`w-full mt-3 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer shadow-lg flex items-center justify-center gap-2 ${
                      isAuditing
                        ? 'bg-zinc-800 text-zinc-400 cursor-wait'
                        : artist.stats.money >= 45000 && !isIndependent
                        ? 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-indigo-600/30'
                        : 'bg-zinc-800 text-zinc-500 cursor-not-allowed border border-white/5'
                    }`}
                  >
                    {isAuditing ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        Subpoenaing Books...
                      </>
                    ) : (
                      <>
                        <Search className="w-4 h-4" />
                        Launch Forensic Audit ($45k)
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Audit History Log */}
              {artist.contract?.auditHistory && artist.contract.auditHistory.length > 0 && (
                <div>
                  <h4 className="text-[11px] font-black uppercase tracking-wider text-zinc-400 mb-2.5">
                    Past Forensic Audit Findings ({artist.contract.auditHistory.length})
                  </h4>
                  <div className="space-y-3">
                    {artist.contract.auditHistory.map(audit => (
                      <div key={audit.id} className="p-4 rounded-xl bg-black/40 border border-white/10 flex items-start gap-3">
                        <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                          audit.findingType === 'underreported_streams' 
                            ? 'bg-emerald-500/20 text-emerald-400' 
                            : audit.findingType === 'unauthorized_deductions'
                            ? 'bg-amber-500/20 text-amber-400'
                            : 'bg-zinc-800 text-zinc-400'
                        }`}>
                          {audit.findingType === 'clean' ? '✓' : '⚖️'}
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-white uppercase">
                              Day {audit.day}: {audit.findingType === 'underreported_streams' ? 'Withheld Streams Discovered' : audit.findingType === 'unauthorized_deductions' ? 'Unauthorized Fees Refunded' : 'Full Compliance Verified'}
                            </span>
                            {audit.settlementAmount > 0 && (
                              <span className="text-xs font-black text-emerald-400">
                                +${audit.settlementAmount.toLocaleString()} Settlement
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-zinc-400 mt-1 leading-relaxed">
                            {audit.narrative}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ==================================================== */}
        {/* TAB 3: DEAL ARCHITECT (CUSTOM CONTRACT BUILDER) */}
        {/* ==================================================== */}
        {activeTab === 'builder' && (
          <div className="space-y-4">
            <div className="rounded-2xl p-4 border border-amber-500/30 bg-zinc-950/80 backdrop-blur-xl shadow-2xl relative overflow-hidden space-y-4">
              <div className="flex flex-col gap-4">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[9px] font-black uppercase tracking-widest">
                      Deal Architect
                    </span>
                    <span className="text-[11px] text-zinc-400 font-bold">
                      Clause-by-Clause Contract Builder
                    </span>
                  </div>
                  <h2 className="text-lg font-black tracking-tight text-white uppercase italic mt-2">
                    Interactive High-Stakes Negotiations
                  </h2>
                  <p className="text-[11px] text-zinc-300 leading-relaxed mt-1">
                    Build your ideal contract term-by-term. Trade advances for royalties, concede 360 cuts, demand marketing guarantees, and add sunset clauses.
                  </p>
                </div>

                {/* A&R Deal Feasibility Meter */}
                <div className="bg-black/60 p-4 rounded-xl border border-white/10 flex flex-col items-center text-center">
                  <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400">A&R Executive Board Feasibility</span>
                  <div className={`text-2xl font-black mt-1 ${
                    dealFeasibilityScore >= 60 
                      ? 'text-emerald-400' 
                      : dealFeasibilityScore >= 40 
                      ? 'text-amber-400' 
                      : 'text-rose-400'
                  }`}>
                    {dealFeasibilityScore}%
                  </div>
                  <div className="w-full bg-zinc-800 h-2 rounded-full overflow-hidden mt-2">
                    <div 
                      className={`h-full transition-all duration-300 ${
                        dealFeasibilityScore >= 60 ? 'bg-emerald-500' : dealFeasibilityScore >= 40 ? 'bg-amber-500' : 'bg-rose-500'
                      }`}
                      style={{ width: `${dealFeasibilityScore}%` }}
                    />
                  </div>
                  <p className="text-[10px] font-bold mt-2 uppercase tracking-wide text-zinc-400">
                    {dealFeasibilityScore >= 60 ? 'High Acceptance Likelihood' : dealFeasibilityScore >= 40 ? 'Counter-Offer Expected' : 'Demands Too Aggressive'}
                  </p>
                </div>
              </div>

              {/* Counter-offer proposal banner if active */}
              {builderCounterOffer && (
                <div className="p-4 rounded-xl border border-amber-500/40 bg-amber-950/30 flex flex-col gap-3">
                  <div className="space-y-1">
                    <span className="text-xs font-black uppercase text-amber-300 flex items-center gap-1.5">
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                      Executive Committee Compromise
                    </span>
                    <p className="text-[11px] text-zinc-300">{builderCounterOffer.message}</p>
                    <div className="text-[11px] font-bold text-white flex flex-wrap gap-x-3 gap-y-1 mt-2">
                      <span>Advance: <span className="text-amber-400">${builderCounterOffer.proposedAdvance.toLocaleString()}</span></span>
                      <span>Royalty: <span className="text-amber-400">{Math.round(builderCounterOffer.proposedRoyalty * 100)}%</span></span>
                      <span>Tour Cut: <span className="text-amber-400">{Math.round(builderCounterOffer.proposedTouringCut * 100)}%</span></span>
                    </div>
                  </div>
                  <button
                    onClick={handleAcceptCounterOffer}
                    className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black text-xs font-black uppercase tracking-wider cursor-pointer shadow-lg shadow-amber-500/30"
                  >
                    Accept Counter Terms
                  </button>
                </div>
              )}

              {/* Clause Sliders Grid */}
              <div className="grid grid-cols-1 gap-4">
                {/* Clause 1: Advance vs Royalty */}
                <div className="p-4 rounded-xl bg-black/40 border border-white/10 space-y-4">
                  <div>
                    <h4 className="text-xs font-black uppercase tracking-wider text-white">1. Advance vs. Royalty Slider</h4>
                    <p className="text-[10px] text-zinc-500">Balance upfront cash against long-term streaming split</p>
                  </div>

                  {/* Advance Slider */}
                  <div className="space-y-1.5">
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-zinc-400">Cash Advance:</span>
                      <span className="font-mono font-black text-emerald-400 text-xs">
                        ${(builderAdvance / 1000000).toFixed(1)}M (${builderAdvance.toLocaleString()})
                      </span>
                    </div>
                    <input 
                      type="range" 
                      min={500000} 
                      max={25000000} 
                      step={500000}
                      value={builderAdvance}
                      onChange={(e) => setBuilderAdvance(Number(e.target.value))}
                      className="w-full accent-amber-500 cursor-pointer"
                    />
                    <div className="flex justify-between text-[10px] text-zinc-600">
                      <span>$500k (Indie)</span>
                      <span>$10M (Major)</span>
                      <span>$25M (Superstar)</span>
                    </div>
                  </div>

                  {/* Royalty Slider */}
                  <div className="space-y-1.5">
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-zinc-400">Royalty Rate:</span>
                      <span className="font-mono font-black text-amber-400 text-xs">
                        {Math.round(builderRoyalty * 100)}% Split
                      </span>
                    </div>
                    <input 
                      type="range" 
                      min={0.10} 
                      max={0.40} 
                      step={0.01}
                      value={builderRoyalty}
                      onChange={(e) => setBuilderRoyalty(Number(e.target.value))}
                      className="w-full accent-amber-500 cursor-pointer"
                    />
                    <div className="flex justify-between text-[10px] text-zinc-600">
                      <span>10% (Label)</span>
                      <span>22% (Std)</span>
                      <span>40% (Artist)</span>
                    </div>
                  </div>
                </div>

                {/* Clause 2: 360-Deal Concessions */}
                <div className="p-4 rounded-xl bg-black/40 border border-white/10 space-y-3">
                  <div>
                    <h4 className="text-xs font-black uppercase tracking-wider text-white">2. 360-Deal Participation Clauses</h4>
                    <p className="text-[10px] text-zinc-500">Conceding cuts unlocks larger advances</p>
                  </div>

                  <div className="space-y-2.5 text-xs">
                    <div className="flex flex-col gap-2 p-3 rounded-xl bg-white/[0.02] border border-white/5">
                      <span className="text-zinc-300 font-medium text-[11px]">Merchandise Sales Cut:</span>
                      <div className="grid grid-cols-4 gap-1.5">
                        {[0, 0.05, 0.10, 0.15].map(pct => (
                          <button
                            key={pct}
                            onClick={() => setBuilderMerchCut(pct)}
                            className={`py-1.5 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                              builderMerchCut === pct ? 'bg-amber-500 text-black font-extrabold' : 'bg-white/5 text-zinc-400 hover:text-white'
                            }`}
                          >
                            {Math.round(pct * 100)}%
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex flex-col gap-2 p-3 rounded-xl bg-white/[0.02] border border-white/5">
                      <span className="text-zinc-300 font-medium text-[11px]">Touring & Live Boxoffice Cut:</span>
                      <div className="grid grid-cols-4 gap-1.5">
                        {[0, 0.05, 0.10, 0.15].map(pct => (
                          <button
                            key={pct}
                            onClick={() => setBuilderTouringCut(pct)}
                            className={`py-1.5 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                              builderTouringCut === pct ? 'bg-amber-500 text-black font-extrabold' : 'bg-white/5 text-zinc-400 hover:text-white'
                            }`}
                          >
                            {Math.round(pct * 100)}%
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex flex-col gap-2 p-3 rounded-xl bg-white/[0.02] border border-white/5">
                      <span className="text-zinc-300 font-medium text-[11px]">Brand Deals & Endorsements:</span>
                      <div className="grid grid-cols-4 gap-1.5">
                        {[0, 0.05, 0.10, 0.15].map(pct => (
                          <button
                            key={pct}
                            onClick={() => setBuilderBrandDealCut(pct)}
                            className={`py-1.5 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                              builderBrandDealCut === pct ? 'bg-amber-500 text-black font-extrabold' : 'bg-white/5 text-zinc-400 hover:text-white'
                            }`}
                          >
                            {Math.round(pct * 100)}%
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Clause 3: Marketing Budget Guarantee */}
                <div className="p-4 rounded-xl bg-black/40 border border-white/10 space-y-3">
                  <div>
                    <h4 className="text-xs font-black uppercase tracking-wider text-white">3. Marketing Budget Guarantee</h4>
                    <p className="text-[10px] text-zinc-500">Binds the label to invest guaranteed promo capital</p>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    {[0, 500000, 1000000, 1500000, 2000000, 3000000].map(budget => (
                      <button
                        key={budget}
                        onClick={() => setBuilderMarketingBudget(budget)}
                        className={`p-2.5 rounded-xl text-center transition-all cursor-pointer border ${
                          builderMarketingBudget === budget 
                            ? 'bg-amber-500/20 border-amber-500 text-amber-300 font-black' 
                            : 'bg-white/[0.02] border-white/5 text-zinc-400 hover:text-white'
                        }`}
                      >
                        <div className="text-xs font-bold">
                          {budget === 0 ? 'Standard' : `$${(budget / 1000000).toFixed(1)}M`}
                        </div>
                        <div className="text-[9px] text-zinc-500 mt-0.5">
                          {budget === 0 ? 'Discretionary' : 'Guaranteed'}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Clause 4: Walk-Away & Sunset Clause */}
                <div className="p-4 rounded-xl bg-black/40 border border-white/10 space-y-3">
                  <div>
                    <h4 className="text-xs font-black uppercase tracking-wider text-white">4. Album Commitment & Sunset Clause</h4>
                    <p className="text-[10px] text-zinc-500">Define release quota and free agency walk-away rights</p>
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs text-zinc-300">Albums Committed:</span>
                      <div className="flex items-center gap-1">
                        {[1, 2, 3, 4, 5].map(cnt => (
                          <button
                            key={cnt}
                            onClick={() => setBuilderAlbums(cnt)}
                            className={`w-8 h-8 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                              builderAlbums === cnt ? 'bg-amber-500 text-black font-extrabold' : 'bg-white/5 text-zinc-400 hover:text-white'
                            }`}
                          >
                            {cnt}
                          </button>
                        ))}
                      </div>
                    </div>

                    <label className="p-3 rounded-xl bg-white/[0.02] border border-white/5 flex items-center justify-between gap-3 cursor-pointer hover:bg-white/[0.04] transition-all">
                      <div>
                        <span className="text-xs font-bold text-white block">Walk-Away Sunset Clause</span>
                        <span className="text-[10px] text-zinc-400">Allows early free agency if label under-promotes</span>
                      </div>
                      <input 
                        type="checkbox" 
                        checked={builderSunsetClause}
                        onChange={(e) => setBuilderSunsetClause(e.target.checked)}
                        className="w-4 h-4 accent-amber-500 cursor-pointer shrink-0"
                      />
                    </label>
                  </div>
                </div>
              </div>

              {/* Action Bar */}
              <div className="pt-4 border-t border-white/10 flex flex-col gap-3">
                <div className="flex flex-col gap-1.5">
                  <span className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider">Submitting To:</span>
                  <select
                    value={builderTargetLabel}
                    onChange={(e) => setBuilderTargetLabel(e.target.value)}
                    className="w-full bg-black/60 text-white text-xs font-bold px-3 py-2.5 rounded-xl border border-white/10 focus:outline-none focus:border-amber-500 cursor-pointer"
                  >
                    {RECORD_LABELS_DATA.map(l => (
                      <option key={l.name} value={l.name}>{l.name} ({l.parentCorp})</option>
                    ))}
                  </select>
                </div>

                <button
                  onClick={handleSubmitCustomContract}
                  className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-black text-xs font-black uppercase tracking-wider transition-all cursor-pointer shadow-xl shadow-amber-500/20 flex items-center justify-center gap-2"
                >
                  <Briefcase className="w-4 h-4" />
                  Submit Contract Proposal
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ==================================================== */}
        {/* TAB 4: WALL STREET & PRIVATE EQUITY BUYOUTS */}
        {/* ==================================================== */}
        {activeTab === 'wallstreet' && (
          <div className="space-y-4">
            {/* Private Equity Mega Buyout Hero */}
            <div className="rounded-2xl p-4 border border-emerald-500/30 bg-gradient-to-br from-emerald-950/40 via-zinc-950 to-black relative overflow-hidden shadow-2xl space-y-4">
              <div className="flex flex-col gap-4">
                <div className="space-y-2">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[9px] font-black uppercase tracking-widest">
                      Wall Street Liquidity
                    </span>
                    <span className="text-[11px] text-zinc-400 font-bold">
                      Mega-Fund Injections
                    </span>
                  </div>
                  <h2 className="text-lg font-black tracking-tight text-white uppercase italic">
                    Sell Masters to Private Equity
                  </h2>
                  <p className="text-[11px] text-zinc-300 leading-relaxed">
                    Institutional investment titans extend direct cash buyout offers for your master recordings.
                  </p>
                  <p className="text-[10px] text-amber-400/90 font-medium">
                    ⚠️ Trade-off: Receive instant cash, but funds collect 100% of future royalties on sold tracks.
                  </p>
                </div>

                <div className="bg-black/60 p-4 rounded-xl border border-white/10 flex flex-col items-center text-center">
                  <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400">Institutional Firm Valuation</span>
                  <div className="text-2xl font-black text-emerald-400 mt-1">
                    ${(peValuation.valuation / 1000000).toFixed(1)}M
                  </div>
                  <p className="text-[10px] text-zinc-500 mt-0.5">
                    {peValuation.multiple}x Annual Streaming Run-Rate Multiple
                  </p>

                  <button
                    onClick={() => setConfirmBuyoutModal(true)}
                    disabled={peValuation.valuation <= 0 || peValuation.qualifyingSongIds.length === 0}
                    className={`w-full mt-3 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer shadow-lg ${
                      peValuation.valuation > 0
                        ? 'bg-emerald-500 hover:bg-emerald-400 text-black shadow-emerald-500/30'
                        : 'bg-zinc-800 text-zinc-500 cursor-not-allowed'
                    }`}
                  >
                    Execute Buyout (${(peValuation.valuation / 1000000).toFixed(1)}M)
                  </button>
                </div>
              </div>

              {/* Firm Selector & Scope */}
              <div className="pt-4 border-t border-white/10 grid grid-cols-1 gap-4">
                <div>
                  <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block mb-2">
                    Select Suitor Investment Fund:
                  </span>
                  <div className="grid grid-cols-2 gap-2 text-xs font-bold">
                    {(['Hipgnosis', 'Shamrock', 'Blackstone', 'Scooter Braun'] as const).map(buyer => (
                      <button
                        key={buyer}
                        onClick={() => setSelectedPEBuyer(buyer)}
                        className={`p-2.5 rounded-xl text-left border transition-all cursor-pointer ${
                          selectedPEBuyer === buyer 
                            ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300' 
                            : 'bg-white/[0.02] border-white/5 text-zinc-400 hover:text-white'
                        }`}
                      >
                        <span className="block font-black text-white text-xs truncate">{buyer}</span>
                        <span className="text-[10px] text-zinc-500 block truncate">
                          {buyer === 'Hipgnosis' ? 'Songs Fund' : buyer === 'Shamrock' ? 'Capital Advisors' : buyer === 'Blackstone' ? 'Primary Wave Fund' : 'Ithaca Holdings'}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block mb-2">
                    Catalog Scope:
                  </span>
                  <div className="grid grid-cols-2 gap-2 text-xs font-bold">
                    <button
                      onClick={() => setSelectedBuyoutScope('Full Catalog')}
                      className={`p-2.5 rounded-xl text-left border transition-all cursor-pointer ${
                        selectedBuyoutScope === 'Full Catalog'
                          ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300'
                          : 'bg-white/[0.02] border-white/5 text-zinc-400 hover:text-white'
                      }`}
                    >
                      <span className="block font-black text-white text-xs">Full Catalog</span>
                      <span className="text-[10px] text-zinc-500">All {allSongs.length} Tracks</span>
                    </button>
                    <button
                      onClick={() => setSelectedBuyoutScope('Greatest Hits')}
                      className={`p-2.5 rounded-xl text-left border transition-all cursor-pointer ${
                        selectedBuyoutScope === 'Greatest Hits'
                          ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300'
                          : 'bg-white/[0.02] border-white/5 text-zinc-400 hover:text-white'
                      }`}
                    >
                      <span className="block font-black text-white text-xs">Greatest Hits</span>
                      <span className="text-[10px] text-zinc-500">Top 35% Smashes</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Catalog Fractionalization / Investor Shares Terminal */}
            <div className="rounded-2xl p-4 border border-white/10 bg-zinc-950/80 backdrop-blur-xl shadow-2xl space-y-4">
              <div className="flex flex-col gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[9px] font-black uppercase tracking-widest">
                      Tour Financing
                    </span>
                    <span className="text-[11px] text-zinc-400 font-bold">
                      Song Equity Fractionalization
                    </span>
                  </div>
                  <h3 className="text-base font-black tracking-tight text-white uppercase italic mt-1">
                    Sell 10% - 25% Shares of Hit Songs
                  </h3>
                  <p className="text-[11px] text-zinc-300 leading-relaxed">
                    Sell a fractional 10-25% equity stake in an individual smash hit for instant cash without losing majority control.
                  </p>
                </div>

                <div className="bg-black/60 p-4 rounded-xl border border-white/10 flex flex-col items-center text-center">
                  <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400">Immediate Liquid Proceeds</span>
                  <div className="text-xl font-black text-amber-400 mt-1">
                    ${fractionalCashProceeds.toLocaleString()}
                  </div>
                  <p className="text-[10px] text-zinc-500 mt-0.5">
                    Direct cash with 0% bank debt
                  </p>
                  <button
                    onClick={handleSellFractionalShare}
                    disabled={!selectedFractionalSong || selectedFractionalSong.soldToPrivateEquity}
                    className={`w-full mt-3 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer shadow-lg ${
                      selectedFractionalSong && !selectedFractionalSong.soldToPrivateEquity
                        ? 'bg-amber-500 hover:bg-amber-400 text-black shadow-amber-500/30'
                        : 'bg-zinc-800 text-zinc-500 cursor-not-allowed'
                    }`}
                  >
                    Sell {fractionalSharePct}% Share
                  </button>
                </div>
              </div>

              {/* Fractional Controls */}
              <div className="pt-4 border-t border-white/10 grid grid-cols-1 gap-3">
                <div>
                  <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block mb-1.5">
                    Choose Hit Song to Fractionalize:
                  </label>
                  <select
                    value={selectedFractionalSongId}
                    onChange={(e) => setSelectedFractionalSongId(e.target.value)}
                    className="w-full bg-black/60 text-white text-xs font-bold px-3 py-2.5 rounded-xl border border-white/10 focus:outline-none focus:border-amber-500 cursor-pointer"
                  >
                    {releasedSongs.map(s => (
                      <option key={s.id} value={s.id}>
                        {s.title} ({((s.streams || 0) + (s.appleMusicStreams || 0)).toLocaleString()} Streams) {s.soldToPrivateEquity ? '• [SOLD TO PE]' : s.investorSharePercentage ? `• [${s.investorSharePercentage}% Sold]` : ''}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block mb-1.5">
                    Equity Stake to Sell:
                  </label>
                  <div className="grid grid-cols-4 gap-1.5">
                    {[10, 15, 20, 25].map(pct => (
                      <button
                        key={pct}
                        onClick={() => setFractionalSharePct(pct)}
                        className={`py-2 rounded-xl text-[11px] font-bold transition-all cursor-pointer border ${
                          fractionalSharePct === pct
                            ? 'bg-amber-500 text-black border-amber-500 font-extrabold'
                            : 'bg-white/[0.02] border-white/5 text-zinc-400 hover:text-white'
                        }`}
                      >
                        {pct}%
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Private Equity Confirmation Modal */}
            {confirmBuyoutModal && (
              <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
                <div className="max-w-[390px] w-full rounded-2xl border border-emerald-500/40 bg-zinc-950 p-5 space-y-4 shadow-2xl">
                  <div className="flex items-center gap-2.5 text-emerald-400">
                    <Landmark className="w-5 h-5" />
                    <h3 className="text-sm font-black uppercase tracking-wider text-white">Confirm Wall Street Buyout</h3>
                  </div>
                  <p className="text-xs text-zinc-300 leading-relaxed">
                    You are about to execute a legal transfer of your master rights to <span className="text-white font-bold">{selectedPEBuyer}</span> in exchange for <span className="text-emerald-400 font-bold">${peValuation.valuation.toLocaleString()} in liquid cash</span>.
                  </p>
                  <div className="p-3 rounded-xl bg-black/40 border border-white/5 text-[11px] text-zinc-400 space-y-1">
                    <div>• Scope: <span className="text-white font-semibold">{selectedBuyoutScope}</span></div>
                    <div>• Tracks Affected: <span className="text-white font-semibold">{peValuation.qualifyingSongIds.length} Songs</span></div>
                    <div>• Future Royalties: <span className="text-rose-400 font-semibold">100% Owned by Private Equity</span></div>
                  </div>
                  <div className="flex items-center justify-end gap-2 pt-1">
                    <button
                      onClick={() => setConfirmBuyoutModal(false)}
                      className="px-4 py-2 rounded-xl text-xs font-bold text-zinc-400 hover:text-white cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleExecutePrivateEquityBuyout}
                      className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black text-xs font-black uppercase tracking-wider cursor-pointer shadow-lg shadow-emerald-500/30"
                    >
                      Execute Deal
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ==================================================== */}
        {/* TAB 5: MASTERS BUYBACK */}
        {/* ==================================================== */}
        {activeTab === 'masters' && (
          <div className="space-y-4">
            {/* Catalog Master Buyout Hero Banner */}
            <div className="rounded-2xl p-4 border border-amber-500/30 bg-gradient-to-br from-amber-950/40 via-zinc-950 to-black relative overflow-hidden shadow-2xl space-y-4">
              <div className="relative z-10 flex flex-col gap-4">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[9px] font-black uppercase tracking-widest">
                      Copyright Sovereignty
                    </span>
                    <span className="text-[11px] text-zinc-400 font-bold">
                      {ownedSongsCount} of {allSongs.length} Tracks Owned
                    </span>
                  </div>
                  <h2 className="text-lg font-black tracking-tight text-white uppercase italic">
                    Buy Back Your Master Recordings
                  </h2>
                  <p className="text-[11px] text-zinc-300 leading-relaxed">
                    Buying back your masters permanently unlocks <span className="text-emerald-400 font-bold">100% of all streaming & sales revenue</span> on those tracks directly to you.
                  </p>
                </div>

                {/* Catalog Buyout Action */}
                <div className="bg-black/60 p-4 rounded-xl border border-white/10 flex flex-col items-center text-center">
                  <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400">Complete Catalog Buyout</span>
                  <div className="text-xl font-black text-amber-400 mt-1">
                    {catalogMasterStats.allOwned 
                      ? '100% OWNED' 
                      : `$${catalogMasterStats.catalogBuyoutPrice.toLocaleString()}`}
                  </div>
                  <p className="text-[10px] text-zinc-500 mt-0.5">
                    {catalogMasterStats.allOwned 
                      ? 'You hold all master rights' 
                      : `25% bundle discount applied (Max $50M)`}
                  </p>

                  {!catalogMasterStats.allOwned && (
                    <button
                      onClick={handleBuyCatalogMasters}
                      disabled={artist.stats.money < catalogMasterStats.catalogBuyoutPrice}
                      className={`w-full mt-3 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer shadow-lg ${
                        artist.stats.money >= catalogMasterStats.catalogBuyoutPrice
                          ? 'bg-amber-500 hover:bg-amber-400 text-black shadow-amber-500/30'
                          : 'bg-zinc-800 text-zinc-500 cursor-not-allowed border border-white/5'
                      }`}
                    >
                      {artist.stats.money >= catalogMasterStats.catalogBuyoutPrice
                        ? `Buy Entire Catalog ($${(catalogMasterStats.catalogBuyoutPrice / 1000000).toFixed(1)}M)`
                        : `Need $${(catalogMasterStats.catalogBuyoutPrice - artist.stats.money).toLocaleString()} More`}
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Filter Controls */}
            <div className="flex flex-col gap-2">
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                <button
                  onClick={() => setMasterOwnershipFilter('all')}
                  className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all cursor-pointer whitespace-nowrap ${
                    masterOwnershipFilter === 'all' ? 'bg-white/15 text-white' : 'bg-white/5 text-zinc-400 hover:text-white'
                  }`}
                >
                  All ({allSongs.length})
                </button>
                <button
                  onClick={() => setMasterOwnershipFilter('unowned')}
                  className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all cursor-pointer whitespace-nowrap ${
                    masterOwnershipFilter === 'unowned' ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30' : 'bg-white/5 text-zinc-400 hover:text-white'
                  }`}
                >
                  Unowned ({catalogMasterStats.totalUnownedCount})
                </button>
                <button
                  onClick={() => setMasterOwnershipFilter('owned')}
                  className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all cursor-pointer whitespace-nowrap ${
                    masterOwnershipFilter === 'owned' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' : 'bg-white/5 text-zinc-400 hover:text-white'
                  }`}
                >
                  Owned ({ownedSongsCount})
                </button>
              </div>
            </div>

            {/* Albums / Projects List */}
            <div className="space-y-4">
              {Object.entries(projectGroups).map(([projectTitle, songs]) => {
                const isExpanded = expandedAlbums[projectTitle] ?? true;
                const albumValuation = calculateAlbumMasterPrice(projectTitle, songs, artist);
                const isProjectOwned = albumValuation.allOwned || isIndependent;

                const visibleSongs = songs.filter(s => {
                  const isOwned = s.isMasterOwned || isIndependent || (artist.contract?.masterOwnership && artist.contract.masterOwnership >= 100);
                  if (masterOwnershipFilter === 'unowned') return !isOwned;
                  if (masterOwnershipFilter === 'owned') return isOwned;
                  return true;
                });

                if (visibleSongs.length === 0) return null;

                const projectCover = songs[0]?.originalCoverArt || songs[0]?.coverArt;

                return (
                  <div key={projectTitle} className="rounded-2xl border border-white/10 bg-zinc-950/60 backdrop-blur-md overflow-hidden">
                    {/* Album Header Bar */}
                    <div className="p-3.5 bg-white/[0.02] border-b border-white/5 flex flex-col gap-3">
                      <div className="flex items-center gap-3">
                        {projectCover ? (
                          <img 
                            src={projectCover} 
                            alt={projectTitle} 
                            className="w-12 h-12 rounded-xl object-cover shadow-lg border border-white/10 shrink-0"
                          />
                        ) : (
                          <div className="w-12 h-12 rounded-xl bg-zinc-800 flex items-center justify-center text-xl shrink-0">
                            💿
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <h3 className="text-sm font-black uppercase text-white truncate">{projectTitle}</h3>
                            <span className={`px-1.5 py-0.5 rounded text-[9px] font-black uppercase tracking-wider shrink-0 ${
                              isProjectOwned 
                                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                                : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                            }`}>
                              {isProjectOwned ? '100% Owned' : `${albumValuation.unownedSongs.length} Unowned`}
                            </span>
                          </div>
                          <p className="text-[11px] text-zinc-400 mt-0.5">
                            {songs.length} Tracks • Bundle: <span className="text-amber-400 font-bold">${albumValuation.discountedPrice.toLocaleString()}</span>
                          </p>
                        </div>
                        <button
                          onClick={() => setExpandedAlbums(prev => ({ ...prev, [projectTitle]: !isExpanded }))}
                          className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-400 hover:text-white cursor-pointer shrink-0"
                        >
                          {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                        </button>
                      </div>

                      {!isProjectOwned && (
                        <button
                          onClick={() => handleBuyAlbumMasters(projectTitle)}
                          disabled={artist.stats.money < albumValuation.discountedPrice}
                          className={`w-full py-2 rounded-xl text-[11px] font-black uppercase tracking-wider transition-all cursor-pointer ${
                            artist.stats.money >= albumValuation.discountedPrice
                              ? 'bg-amber-500 hover:bg-amber-400 text-black shadow-lg shadow-amber-500/20'
                              : 'bg-zinc-800 text-zinc-500 cursor-not-allowed'
                          }`}
                        >
                          Buy Album Masters (${(albumValuation.discountedPrice / 1000).toFixed(0)}k)
                        </button>
                      )}
                    </div>

                    {/* Tracks List */}
                    {isExpanded && (
                      <div className="divide-y divide-white/5">
                        {visibleSongs.map(song => {
                          const isOwned = song.isMasterOwned || isIndependent || (artist.contract?.masterOwnership && artist.contract.masterOwnership >= 100);
                          const songPrice = calculateSongMasterPrice(song, artist);
                          const isPE = song.soldToPrivateEquity;

                          return (
                            <div key={song.id} className="p-3 flex items-center justify-between gap-2.5 hover:bg-white/[0.01] transition-all">
                              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                {song.coverArt && (
                                  <img 
                                    src={song.coverArt} 
                                    alt={song.title} 
                                    className="w-9 h-9 rounded-lg object-cover border border-white/10 shrink-0"
                                  />
                                )}
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <span className="text-xs font-bold text-white truncate">{song.title}</span>
                                    {isPE ? (
                                      <span className="text-[8px] px-1.5 py-0.5 bg-emerald-500/20 text-emerald-300 rounded border border-emerald-500/30">
                                        PE Owned
                                      </span>
                                    ) : song.investorSharePercentage ? (
                                      <span className="text-[8px] px-1.5 py-0.5 bg-amber-500/20 text-amber-300 rounded border border-amber-500/30">
                                        {song.investorSharePercentage}% Inv
                                      </span>
                                    ) : null}
                                  </div>
                                  <p className="text-[10px] text-zinc-500 mt-0.5 truncate">
                                    {((song.streams || 0) + (song.appleMusicStreams || 0)).toLocaleString()} Streams • {isOwned ? '100% Royalties' : `${Math.round((artist.contract?.royaltyRate || 0.12) * 100)}% Split`}
                                  </p>
                                </div>
                              </div>

                              <div className="shrink-0">
                                {isOwned ? (
                                  <span className="text-[10px] font-black text-emerald-400 flex items-center gap-1">
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    Owned
                                  </span>
                                ) : (
                                  <button
                                    onClick={() => handleBuySongMaster(song)}
                                    disabled={artist.stats.money < songPrice}
                                    className={`px-2.5 py-1.5 rounded-lg text-[10px] font-bold transition-all cursor-pointer ${
                                      artist.stats.money >= songPrice
                                        ? 'bg-amber-500 hover:bg-amber-400 text-black'
                                        : 'bg-zinc-800 text-zinc-500 cursor-not-allowed'
                                    }`}
                                  >
                                    Buy (${(songPrice / 1000).toFixed(0)}k)
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ==================================================== */}
        {/* TAB 6: BIDDING WARS (RIVAL OFFERS) */}
        {/* ==================================================== */}
        {activeTab === 'bidding' && (
          <div className="space-y-4">
            <div className="rounded-2xl p-4 border border-white/10 bg-zinc-950/80 backdrop-blur-xl shadow-2xl space-y-4">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[9px] font-black uppercase tracking-widest">
                    Free Agency Market
                  </span>
                  <span className="text-[11px] text-zinc-400 font-bold">
                    {isContractFulfilled ? 'Full Free Agent' : 'Rival Offers Active'}
                  </span>
                </div>
                <h2 className="text-lg font-black tracking-tight text-white uppercase italic">
                  Label Bidding Wars
                </h2>
                <p className="text-[11px] text-zinc-300 leading-relaxed">
                  Major conglomerates compete aggressively for high-performing artists with multi-million dollar advance packages.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4">
                {rivalOffers.map(offer => (
                  <div key={offer.id} className="p-4 rounded-xl border border-white/10 bg-black/40 space-y-3 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5 min-w-0">
                          {offer.logo ? (
                            <img src={offer.logo} alt={offer.labelName} className="w-9 h-9 object-contain rounded-lg bg-white/5 p-1 shrink-0" />
                          ) : (
                            <div className="w-9 h-9 rounded-lg bg-zinc-800 flex items-center justify-center font-bold shrink-0">🏢</div>
                          )}
                          <div className="min-w-0">
                            <h3 className="text-sm font-black text-white truncate">{offer.labelName}</h3>
                            <span className="text-[10px] text-zinc-500 block truncate">{offer.parentCorp}</span>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <span className="text-base font-black text-emerald-400">${(offer.advance / 1000000).toFixed(1)}M</span>
                          <span className="text-[9px] text-zinc-500 block">Advance</span>
                        </div>
                      </div>

                      <p className="text-[11px] text-zinc-400 italic mt-2.5 bg-white/[0.02] p-2.5 rounded-xl border border-white/5">
                        "{offer.signingPitch}"
                      </p>

                      <div className="mt-3 space-y-1.5 text-xs">
                        <div className="text-zinc-300 font-bold text-[11px]">Key Terms:</div>
                        <div className="space-y-1 text-zinc-400 text-[11px]">
                          <div>• Royalty Split: <span className="text-amber-300 font-bold">{Math.round(offer.royaltyRate * 100)}%</span></div>
                          <div>• Albums Committed: <span className="text-white font-bold">{offer.albumsCommitted} Albums</span></div>
                          {offer.perks.map((p, i) => (
                            <div key={i} className="text-emerald-400/90">✓ {p}</div>
                          ))}
                        </div>
                      </div>
                    </div>

                    <button
                      onClick={() => handleSignRivalOffer(offer)}
                      className="w-full mt-2 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black text-xs font-black uppercase tracking-wider transition-all cursor-pointer shadow-lg shadow-amber-500/20"
                    >
                      Sign Deal (${(offer.advance / 1000000).toFixed(1)}M)
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
    </div>
  );
};
