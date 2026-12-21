
import React, { useState, useRef } from 'react';
import { Lock, Unlock, X } from 'lucide-react';
import { Gender, Genre, ArtistProfile, GroupType, CountryPopularity, ChallengeServerInfo } from '../types';
import { 
  Icons, 
  GENRES, 
  YEARS, 
  MONTHS, 
  CHART_DATA_AVATAR,
  COUNTRIES_OPTIONS
} from '../constants';
import { 
  RECORD_LABELS_DATA, 
  getLabelDefinition, 
  RecordLabelDefinition 
} from '../src/utils/labelPerks';
import { claimChallengeArtistName } from '../src/services/challengeService';
import { signInAnonymouslyForChallenge } from '../src/services/firebaseService';
import { isSupabaseConfigured, ensureSupabaseChallengeSession } from '../src/services/supabaseService';

interface ArtistCreationProps {
  onBack: () => void;
  onSave: (profile: ArtistProfile) => void;
  challengeServer?: ChallengeServerInfo | null;
  challengeUserUid?: string | null;
}

type RecordLabelOption = 'Independent' | 'HYBE x Geffen Records' | 'YG Entertainment' | 'Atlantic Records' | 'Republic Records' | 'Columbia Records' | 'Capitol Records' | 'RCA Records' | 'Epic Records' | 'WMG / Warner Music Group';

const ArtistCreation: React.FC<ArtistCreationProps> = ({ onBack, onSave, challengeServer, challengeUserUid }) => {
  const [groupType, setGroupType] = useState<GroupType>('Solo');
  const [members, setMembers] = useState<string[]>(['', '', '', '']);
  const [selectedLabel, setSelectedLabel] = useState<RecordLabelOption>('Independent');
  const [labelUnlocked, setLabelUnlocked] = useState(false);
  const [showLabelLockModal, setShowLabelLockModal] = useState(false);
  const [pendingLabelId, setPendingLabelId] = useState<RecordLabelOption | null>(null);
  const [labelCodeInput, setLabelCodeInput] = useState('');
  const [labelCodeError, setLabelCodeError] = useState('');
  const [originCountry, setOriginCountry] = useState<string>('United States');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [isCheckingName, setIsCheckingName] = useState(false);

  const [profile, setProfile] = useState<ArtistProfile>({
    name: '',
    age: 18,
    gender: Gender.MALE,
    groupType: 'Solo',
    members: [],
    originCountry: 'United States',
    country: 'United States',
    recordLabel: 'Independent',
    startYear: 2024,
    currentYear: 2024,
    currentMonth: 0,
    currentDay: 1,
    birthMonth: 0,
    birthDay: 1,
    mainGenre: Genre.POP,
    profilePic: null,
    headerPic: null,
    storeBanner: null,
    storeTagline: "Official Artist Merchandise Store",
    stats: {
      streams: 0,
      appleMusicStreams: 0,
      youtubeMusicStreams: 0,
      amazonMusicStreams: 0,
      soundCloudStreams: 0,
      sales: 0,
      money: 10000,
      followers: 100,
      monthlyListeners: 0,
      youtubeMusicMonthlyListeners: 0,
      amazonMusicMonthlyListeners: 0,
      soundCloudMonthlyListeners: 0,
      youtubeSubscribers: 0,
      tiktokFollowers: 0,
      tiktokLikes: 0,
      twitterFollowers: 50,
      twitterFollowing: 0,
      instagramFollowers: 100,
      instagramFollowing: 50,
      snapchatFollowers: 0,
      snapchatDailyRevenue: 0,
    },
    songs: [],
    youtubeVideos: [],
    tiktokVideos: [],
    tiktokSounds: [],
    activeAirplay: [],
    dailyStreamGains: [],
    dailyAppleMusicStreamGains: [],
    dailyYoutubeMusicStreamGains: [],
    dailyAmazonMusicStreamGains: [],
    dailySoundCloudStreamGains: [],
    tweets: [],
    billboardHistory: [],
    billboard200History: [],
    billboardGlobalHistory: [],
    ukSinglesHistory: [],
    ukAlbumsHistory: [],
    lastBillboardUpdateDay: 0,
    playlistPlacements: [],
    merch: [],
    tours: [],
    snapchatStories: [],
    snapchatRevenueHistory: []
  });

  const profileInputRef = useRef<HTMLInputElement>(null);
  const headerInputRef = useRef<HTMLInputElement>(null);

  const handleGroupTypeChange = (type: GroupType) => {
    setGroupType(type);
    if (type === 'Girl Group') {
      setProfile(prev => ({ ...prev, gender: Gender.FEMALE }));
      if (members.length < 2) setMembers(['', '', '', '']);
    } else if (type === 'Boy Group') {
      setProfile(prev => ({ ...prev, gender: Gender.MALE }));
      if (members.length < 2) setMembers(['', '', '', '']);
    } else if (type === 'Group') {
      if (members.length < 2) setMembers(['', '', '', '']);
    }
  };

  const handleMemberNameChange = (index: number, val: string) => {
    setMembers(prev => {
      const updated = [...prev];
      updated[index] = val;
      return updated;
    });
  };

  const handleAddMember = () => {
    if (members.length >= 12) return;
    setMembers(prev => [...prev, '']);
  };

  const handleRemoveMember = (index: number) => {
    if (members.length <= 2) {
      setValidationError("A group must have at least 2 members.");
      return;
    }
    setValidationError(null);
    setMembers(prev => prev.filter((_, i) => i !== index));
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>, type: 'profile' | 'header') => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setProfile(prev => ({
          ...prev,
          [type === 'profile' ? 'profilePic' : 'headerPic']: reader.result as string
        }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSave = async () => {
    const trimmedName = profile.name.trim();
    if (!trimmedName) {
      setValidationError(groupType === 'Solo' ? "Please enter an artist name." : "Please enter a group name.");
      return;
    }

    const filteredMembers = members.map(m => m.trim()).filter(Boolean);
    if (groupType !== 'Solo' && filteredMembers.length < 2) {
      setValidationError("Please enter at least 2 member names for your group.");
      return;
    }
    setValidationError(null);

    if (challengeServer?.code) {
      setIsCheckingName(true);
      try {
        const uid =
          challengeUserUid ||
          (isSupabaseConfigured
            ? (await ensureSupabaseChallengeSession()).uid
            : (await signInAnonymouslyForChallenge()).uid);
        await claimChallengeArtistName(challengeServer.code, uid, trimmedName);
      } catch (err: any) {
        const raw = err?.message || 'Could not verify artist name availability. Please try again.';
        let displayMsg = raw;
        if (raw.startsWith('{')) {
          try {
            const parsed = JSON.parse(raw);
            if (parsed?.error) displayMsg = String(parsed.error);
          } catch {}
        }
        setValidationError(displayMsg);
        setIsCheckingName(false);
        return;
      } finally {
        setIsCheckingName(false);
      }
    }

    const totalDays = (profile.startYear * 365) + (profile.birthMonth || 0) * 30 + (profile.birthDay || 1);
    const isMajorLabel = selectedLabel !== 'Independent';
    const activeLabelConfig = RECORD_LABELS_DATA.find(l => l.id === selectedLabel);

    const initialTweets = [...(profile.tweets || [])];

    // Initialize country popularity based on Country of Origin
    // Home country starts with a much bigger fan base and higher baseline popularity
    // Foreign/global countries start lower, requiring the player to work harder to get bigger globally
    const totalFollowers = activeLabelConfig ? activeLabelConfig.initialFollowers : (isMajorLabel ? 12500 : (profile.stats.followers || 100));
    const initialCountryPopularity: Record<string, CountryPopularity> = {};
    
    COUNTRIES_OPTIONS.forEach(c => {
      const isHome = c.name === originCountry || c.code === originCountry;
      const isCountryGenre = profile.mainGenre === Genre.COUNTRY;
      const isUsMarket = c.code === 'US' || c.code === 'USA' || c.name === 'United States';
      const isCanadaMarket = c.code === 'CA' || c.code === 'CAN' || c.name === 'Canada';

      if (isHome) {
        initialCountryPopularity[c.code] = {
          country: c.name,
          code: c.code,
          flag: c.flag,
          popularity: isCountryGenre && isUsMarket ? 85 : 72,
          fans: Math.max(500, Math.floor(totalFollowers * (isCountryGenre && isUsMarket ? 0.88 : 0.78)))
        };
      } else {
        let basePop = 18 + Math.floor(Math.random() * 8); // 18-25%
        let fanShare = 0.02 + Math.random() * 0.02;

        if (isCountryGenre) {
          if (isUsMarket) {
            basePop = 82 + Math.floor(Math.random() * 8); // 82-90% in USA! Country does best in the USA
            fanShare = 0.70;
          } else if (isCanadaMarket) {
            basePop = 42 + Math.floor(Math.random() * 8);
            fanShare = 0.12;
          } else {
            basePop = 8 + Math.floor(Math.random() * 5); // 8-13% overseas
            fanShare = 0.005;
          }
        }

        initialCountryPopularity[c.code] = {
          country: c.name,
          code: c.code,
          flag: c.flag,
          popularity: basePop,
          fans: Math.max(15, Math.floor(totalFollowers * fanShare))
        };
      }
    });

    if (isMajorLabel && activeLabelConfig?.logo) {
      const isHybeGeffen = selectedLabel === 'HYBE x Geffen Records';
      let tweetContent = '';
      if (isHybeGeffen) {
        const groupDescriptor = groupType === 'Girl Group' 
          ? 'new global girl group'
          : groupType === 'Boy Group'
            ? 'new global boy group'
            : groupType === 'Group'
              ? 'new global group'
              : 'new global artist';
        tweetContent = `${selectedLabel} announces they will debut a ${groupDescriptor}, "${profile.name.trim()}".`;
      } else {
        const descriptor = groupType === 'Girl Group'
          ? 'girl group'
          : groupType === 'Boy Group'
            ? 'boy group'
            : groupType === 'Group'
              ? 'group'
              : 'artist';
        tweetContent = `${selectedLabel} announces they have signed ${descriptor}, "${profile.name.trim()}".`;
      }

      initialTweets.unshift({
        id: `cd-debut-announcement-${Date.now()}`,
        authorHandle: 'chartdata',
        authorName: 'chart data',
        authorAvatar: CHART_DATA_AVATAR,
        content: tweetContent,
        timestamp: 'Just now',
        likes: Math.floor(Math.random() * 40000 + 125000),
        retweets: Math.floor(Math.random() * 8000 + 22000),
        replies: Math.floor(Math.random() * 1500 + 3800),
        views: Math.floor(Math.random() * 500000 + 3100000),
        isVerified: true,
        media: [
          profile.profilePic || "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=500",
          activeLabelConfig.logo
        ],
        postedDay: totalDays,
      });
    }

    const APPEAL_PRESETS = [1.32, 1.18, 0.94, 1.25, 0.88, 1.05, 1.12, 0.98];
    const ROLES = ['Leader / Main Vocalist', 'Lead Vocalist / Visual', 'Main Dancer / Sub-Vocalist', 'Main Rapper / Dancer', 'Lead Rapper / Vocalist', 'Vocalist / Center'];

    const createdGroupMembers = groupType === 'Solo' ? [] : filteredMembers.map((m, idx) => {
      const stanAppeal = (APPEAL_PRESETS[idx % APPEAL_PRESETS.length] || 1.0) + (Math.random() * 0.12 - 0.06);
      const baseStans = isMajorLabel ? Math.floor(800 * stanAppeal + Math.random() * 250) : Math.floor(45 * stanAppeal + Math.random() * 20);
      const baseFollowers = Math.floor(baseStans * 2.2 + Math.random() * 50);
      const igFollowers = isMajorLabel ? Math.floor(25000 * stanAppeal + Math.random() * 5000) : Math.floor(60 * stanAppeal + Math.random() * 25);
      const twFollowers = isMajorLabel ? Math.floor(14000 * stanAppeal + Math.random() * 3000) : Math.floor(30 * stanAppeal + Math.random() * 15);
      const ttFollowers = isMajorLabel ? Math.floor(18000 * stanAppeal + Math.random() * 4000) : Math.floor(40 * stanAppeal + Math.random() * 20);

      return {
        id: `member-${Date.now()}-${idx}`,
        name: m,
        stageName: m,
        avatar: null,
        headerPic: null,
        age: profile.age,
        status: 'Active' as const,
        soloStansCount: baseStans,
        soloFollowers: baseFollowers,
        soloMonthlyListeners: 0,
        soloMoney: Math.floor((activeLabelConfig?.advance || (profile.stats.money || 10000)) * 0.25 + (idx * 250)),
        soloStreams: 0,
        soloSingleSales: 0,
        soloAlbumSales: 0,
        role: ROLES[idx % ROLES.length] || 'Vocalist',
        stanAppealFactor: Number(stanAppeal.toFixed(3)),
        instagramFollowers: igFollowers,
        instagramFollowing: Math.floor(Math.random() * 20 + 30),
        twitterFollowers: twFollowers,
        twitterFollowing: Math.floor(Math.random() * 15 + 20),
        tiktokFollowers: ttFollowers,
        tiktokLikes: ttFollowers * 3,
        youtubeSubscribers: Math.floor(baseFollowers * 0.45)
      };
    });

    const finalProfile: ArtistProfile = {
      ...profile,
      name: profile.name.trim(),
      originCountry,
      country: originCountry,
      groupType,
      members: groupType === 'Solo' ? [] : filteredMembers,
      groupMembers: createdGroupMembers,
      activeMemberPerspectiveId: null,
      recordLabel: selectedLabel,
      contract: activeLabelConfig?.contractDetails,
      countryPopularity: initialCountryPopularity,
      stats: {
        ...profile.stats,
        money: activeLabelConfig ? activeLabelConfig.advance : (isMajorLabel ? 2000000 : profile.stats.money),
        followers: activeLabelConfig ? activeLabelConfig.initialFollowers : (isMajorLabel ? 12500 : profile.stats.followers),
        twitterFollowers: activeLabelConfig ? activeLabelConfig.initialTwitterFollowers : (isMajorLabel ? 35000 : profile.stats.twitterFollowers),
        instagramFollowers: activeLabelConfig ? activeLabelConfig.initialInstagramFollowers : (isMajorLabel ? 65000 : profile.stats.instagramFollowers),
      },
      tweets: initialTweets
    };

    onSave(finalProfile);
  };

  return (
    <div className="min-h-full w-full flex justify-center px-3 py-4 mesh-bg text-white">
      <div className="max-w-[430px] w-full glass-card rounded-3xl overflow-hidden flex flex-col shadow-2xl border border-white/10">
        {/* Mobile Top Bar */}
        <div className="px-4 py-3 border-b border-white/10 bg-black/40 flex items-center justify-between">
          <button
            type="button"
            onClick={onBack}
            className="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-[10px] font-black uppercase tracking-wider text-zinc-300 hover:text-white flex items-center gap-1.5"
          >
            <Icons.ArrowLeft size={13} /> Back
          </button>
          <span className="text-[11px] font-black uppercase tracking-widest text-indigo-300">Create Artist</span>
          <div className="w-14" />
        </div>

        <div className="relative border-b border-white/5">
          <div 
            className="aspect-[2.6/1] w-full bg-zinc-900 group cursor-pointer overflow-hidden relative"
            onClick={() => headerInputRef.current?.click()}
          >
            {profile.headerPic ? (
              <img src={profile.headerPic} className="w-full h-full object-cover img-scale" alt="Header" />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center text-zinc-600 bg-gradient-to-br from-zinc-800 to-zinc-900">
                <Icons.Camera />
                <span className="mt-1.5 text-[9px] font-bold uppercase tracking-widest">
                  {groupType === 'Solo' ? 'Header Banner' : 'Group Banner'}
                </span>
              </div>
            )}
            <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center backdrop-blur-[2px] pointer-events-none">
               <span className="text-white text-[11px] font-bold flex items-center gap-1.5 uppercase tracking-widest">
                 <Icons.Camera /> Change Banner
               </span>
            </div>
            <input type="file" ref={headerInputRef} className="hidden" accept="image/*" onChange={(e) => handleImageUpload(e, 'header')} />
          </div>

          <div className="absolute -bottom-10 left-4 z-20 group/pp">
            <div 
              className="w-20 h-20 rounded-2xl border-4 border-[#0a0a0a] bg-zinc-800 overflow-hidden shadow-2xl cursor-pointer relative"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                profileInputRef.current?.click();
              }}
            >
              {profile.profilePic ? (
                <img src={profile.profilePic} className="w-full h-full object-cover img-scale" alt="Profile" />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center text-zinc-600">
                  <Icons.Camera />
                  <span className="text-[8px] font-black uppercase tracking-wider mt-1 text-zinc-500">
                    {groupType === 'Solo' ? 'Photo' : 'Group Pic'}
                  </span>
                </div>
              )}
              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover/pp:opacity-100 transition-opacity flex items-center justify-center pointer-events-none">
                 <Icons.Camera />
              </div>
            </div>
            <input type="file" ref={profileInputRef} className="hidden" accept="image/*" onChange={(e) => handleImageUpload(e, 'profile')} />
          </div>
        </div>

        <div className="pt-14 pb-8 px-4 space-y-6">
          {validationError && (
            <div className="p-3 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs font-bold flex items-center justify-between gap-2">
              <span>{validationError}</span>
              <button
                type="button"
                onClick={() => setValidationError(null)}
                className="text-rose-200 hover:text-white text-xs font-black px-1.5"
              >
                ✕
              </button>
            </div>
          )}

          {/* Act Formation / Group Type Selector */}
          <div className="space-y-2.5">
            <label className="text-[10px] font-black text-zinc-400 uppercase tracking-[0.2em]">
              Act Formation
            </label>
            <div className="grid grid-cols-2 gap-2">
              {(['Solo', 'Girl Group', 'Boy Group', 'Group'] as GroupType[]).map((type) => {
                const isSelected = groupType === type;
                return (
                  <button
                    key={type}
                    type="button"
                    onClick={() => handleGroupTypeChange(type)}
                    className={`px-3.5 py-3 rounded-2xl border text-[11px] font-black uppercase tracking-wider transition-all flex items-center justify-between ${
                      isSelected
                        ? 'border-indigo-500 bg-indigo-500/20 text-white shadow-[0_0_15px_rgba(99,102,241,0.3)]'
                        : 'border-white/5 bg-white/5 text-zinc-400 hover:border-white/20 hover:text-white'
                    }`}
                  >
                    <span className="truncate">{type === 'Solo' ? 'Solo Artist' : type}</span>
                    {isSelected && (
                      <div className="w-2 h-2 rounded-full bg-indigo-400 shadow-[0_0_8px_rgba(99,102,241,1)] shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Group Members Section (if not Solo) */}
          {groupType !== 'Solo' && (
            <div className="p-4 rounded-2xl bg-zinc-950/60 border border-white/10 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="text-[11px] font-black uppercase tracking-wider text-indigo-400 truncate">
                    {groupType} Members
                  </h3>
                  <p className="text-[10px] text-zinc-400 font-medium mt-0.5">
                    Enter member names ({members.length} total)
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleAddMember}
                  disabled={members.length >= 12}
                  className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-[9px] font-black uppercase tracking-wider transition-all disabled:opacity-30 shrink-0"
                >
                  + Add
                </button>
              </div>

              <div className="grid grid-cols-1 gap-2">
                {members.map((member, index) => (
                  <div key={index} className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-[10px] font-black text-zinc-400 shrink-0">
                      {index + 1}
                    </div>
                    <input
                      type="text"
                      placeholder={`Member ${index + 1} Name...`}
                      value={member}
                      onChange={(e) => handleMemberNameChange(index, e.target.value)}
                      className="flex-1 h-10 px-3 rounded-xl glass-input text-xs font-bold placeholder:text-zinc-500 min-w-0"
                    />
                    {members.length > 2 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveMember(index)}
                        className="w-8 h-8 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 flex items-center justify-center text-xs font-black shrink-0 transition-all"
                        title="Remove member"
                      >
                        ✕
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Artist Details */}
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-[10px] font-black text-zinc-400 uppercase tracking-[0.2em]">
                {groupType === 'Solo' ? 'Stage Name' : 'Group Name'}
              </label>
              <input 
                type="text" 
                placeholder={groupType === 'Solo' ? "The Next Big Thing..." : "e.g. KATSEYE..."}
                value={profile.name}
                onChange={(e) => setProfile(prev => ({ ...prev, name: e.target.value }))}
                className="w-full h-12 px-4 rounded-2xl glass-input text-base font-bold placeholder:text-zinc-500"
              />
            </div>

            {/* Country of Origin */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label className="text-[10px] font-black text-zinc-400 uppercase tracking-[0.2em]">
                  Country of Origin
                </label>
                <span className="text-[8px] font-bold text-indigo-400 uppercase tracking-wider">
                  Home Market
                </span>
              </div>
              <div className="relative">
                <select
                  value={originCountry}
                  onChange={(e) => {
                    setOriginCountry(e.target.value);
                    setProfile(prev => ({ ...prev, originCountry: e.target.value, country: e.target.value }));
                  }}
                  className="w-full h-12 px-4 rounded-2xl glass-input text-xs font-bold appearance-none cursor-pointer flex items-center pr-9 text-white"
                >
                  {COUNTRIES_OPTIONS.map((c) => (
                    <option key={c.code} value={c.name} className="bg-zinc-900 text-white py-2">
                      {c.flag} {c.name} ({c.adjective})
                    </option>
                  ))}
                </select>
                <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-xs text-zinc-400">
                  ▼
                </div>
              </div>
              <p className="text-[10px] text-zinc-400 font-medium leading-relaxed px-0.5">
                Starts with a larger core fanbase in <span className="text-white font-bold">{originCountry}</span>.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-zinc-400 uppercase tracking-[0.2em]">
                  {groupType === 'Solo' ? 'Age' : 'Avg. Age'}
                </label>
                <input 
                  type="number" 
                  min="13" 
                  max="60" 
                  value={profile.age} 
                  onChange={(e) => setProfile(prev => ({ ...prev, age: parseInt(e.target.value) || 18 }))} 
                  className="w-full h-11 px-4 rounded-2xl glass-input text-sm font-bold" 
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-zinc-400 uppercase tracking-[0.2em]">
                  Debut Year
                </label>
                <select 
                  value={profile.startYear} 
                  onChange={(e) => setProfile(prev => ({ ...prev, startYear: parseInt(e.target.value), currentYear: parseInt(e.target.value) }))} 
                  className="w-full h-11 px-4 rounded-2xl glass-input text-sm font-bold appearance-none cursor-pointer"
                >
                  {YEARS.map(y => <option key={y} value={y} className="bg-white text-black">{y}</option>)}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-zinc-400 uppercase tracking-[0.2em]">
                  {groupType === 'Solo' ? 'Birth Month' : 'Anniv. Month'}
                </label>
                <select 
                  value={profile.birthMonth ?? 0} 
                  onChange={(e) => setProfile(prev => ({ ...prev, birthMonth: parseInt(e.target.value) }))} 
                  className="w-full h-11 px-4 rounded-2xl glass-input text-sm font-bold appearance-none cursor-pointer"
                >
                  {MONTHS.map((m, idx) => <option key={m} value={idx} className="bg-white text-black">{m}</option>)}
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-zinc-400 uppercase tracking-[0.2em]">
                  {groupType === 'Solo' ? 'Birth Day' : 'Anniv. Day'}
                </label>
                <select 
                  value={profile.birthDay ?? 1} 
                  onChange={(e) => setProfile(prev => ({ ...prev, birthDay: parseInt(e.target.value) }))} 
                  className="w-full h-11 px-4 rounded-2xl glass-input text-sm font-bold appearance-none cursor-pointer"
                >
                  {Array.from({ length: 31 }, (_, i) => i + 1).map(d => <option key={d} value={d} className="bg-white text-black">{d}</option>)}
                </select>
              </div>
            </div>

            {groupType === 'Solo' && (
              <div className="space-y-2">
                <label className="text-[10px] font-black text-zinc-400 uppercase tracking-[0.2em]">Gender</label>
                <div className="grid grid-cols-2 p-1 bg-white/5 rounded-2xl gap-1 border border-white/5">
                  {[Gender.MALE, Gender.FEMALE].map((g) => (
                    <button 
                      key={g} 
                      type="button"
                      onClick={() => setProfile(prev => ({ ...prev, gender: g }))} 
                      className={`py-2.5 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${
                        profile.gender === g ? 'bg-white text-black shadow-lg' : 'text-zinc-500 hover:text-white'
                      }`}
                    >
                      {g}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-2.5">
              <label className="text-[10px] font-black text-zinc-400 uppercase tracking-[0.2em]">Primary Genre</label>
              <div className="grid grid-cols-2 gap-2">
                {GENRES.map((g) => (
                  <button 
                    key={g} 
                    type="button"
                    onClick={() => setProfile(prev => ({ ...prev, mainGenre: g as Genre }))} 
                    className={`px-3.5 py-3 rounded-2xl border transition-all text-left group flex items-center justify-between ${
                      profile.mainGenre === g 
                        ? 'border-indigo-500 bg-indigo-500/10 text-white' 
                        : 'border-white/5 bg-white/5 text-zinc-400 hover:border-white/20 hover:text-white'
                    }`}
                  >
                    <span className="text-[11px] font-bold uppercase tracking-wider truncate">{g}</span>
                    {profile.mainGenre === g && <div className="w-1.5 h-1.5 rounded-full bg-indigo-500 shadow-[0_0_10px_rgba(99,102,241,1)] shrink-0" />}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Record Label Signing Section */}
          <div className="space-y-3 pt-2 border-t border-white/5">
            <div className="flex items-center justify-between gap-2">
              <label className="text-[10px] font-black text-zinc-400 uppercase tracking-[0.2em]">
                Record Label Deal
              </label>
              {labelUnlocked ? (
                <span className="inline-flex items-center gap-1 text-[8px] font-black uppercase tracking-widest text-emerald-400 bg-emerald-500/10 border border-emerald-500/25 px-2.5 py-0.5 rounded-full">
                  <Unlock size={10} /> Labels Unlocked
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setPendingLabelId(null);
                    setLabelCodeInput('');
                    setLabelCodeError('');
                    setShowLabelLockModal(true);
                  }}
                  className="inline-flex items-center gap-1 text-[8px] font-black uppercase tracking-widest text-amber-400 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 px-2.5 py-0.5 rounded-full cursor-pointer transition-colors"
                >
                  <Lock size={10} /> Unlock Labels
                </button>
              )}
            </div>
            
            <div className="grid grid-cols-1 gap-3">
              {RECORD_LABELS_DATA.map((label) => {
                const isSelected = selectedLabel === label.id;
                const isLocked = label.id !== 'Independent' && !labelUnlocked;
                return (
                  <div
                    key={label.id}
                    onClick={() => {
                      if (isLocked) {
                        setPendingLabelId(label.id as RecordLabelOption);
                        setLabelCodeInput('');
                        setLabelCodeError('');
                        setShowLabelLockModal(true);
                        return;
                      }
                      setSelectedLabel(label.id as RecordLabelOption);
                    }}
                    className={`p-4 rounded-2xl border cursor-pointer transition-all flex flex-col justify-between relative overflow-hidden group ${
                      isLocked
                        ? 'border-white/5 bg-white/[0.03] opacity-75 hover:opacity-100 hover:border-amber-500/30'
                        : isSelected
                        ? `${label.accentBorder} ${label.accentBg}`
                        : 'border-white/5 bg-white/5 hover:border-white/20 hover:bg-white/[0.07]'
                    }`}
                  >
                    {isLocked && (
                      <div className="absolute top-3 right-3 z-10 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-black/70 border border-amber-500/40 text-amber-300 text-[9px] font-black uppercase tracking-wider">
                        <Lock size={10} /> Locked
                      </div>
                    )}
                    <div className="space-y-2.5">
                      <div className="flex items-start gap-3">
                        {label.logo ? (
                          <img
                            src={label.logo}
                            alt={label.name}
                            className="w-10 h-10 rounded-xl object-cover border border-white/10 shrink-0 shadow-md bg-black/40"
                            referrerPolicy="no-referrer"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center shrink-0">
                            <Icons.Disc className="text-indigo-400" size={20} />
                          </div>
                        )}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <h4 className="text-xs font-black uppercase tracking-wide text-white truncate">
                              {label.name}
                            </h4>
                            <span className={`text-[8px] font-black uppercase px-2 py-0.5 rounded-full border shrink-0 ${label.badgeColor}`}>
                              {label.badge}
                            </span>
                          </div>
                          <p className="text-[9px] text-zinc-400 font-bold uppercase tracking-wider mt-0.5 truncate">
                            {label.parentCorp}
                          </p>
                        </div>
                        {!isLocked && (
                          <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 mt-0.5 transition-all ${
                            isSelected ? label.checkColor : 'border-zinc-600 group-hover:border-zinc-400'
                          }`}>
                            {isSelected && <span className="text-[10px] font-black">✓</span>}
                          </div>
                        )}
                      </div>

                      <p className="text-[11px] text-zinc-300 font-medium leading-snug line-clamp-2">
                        {label.tagline || label.description}
                      </p>

                      {/* Financial & Contract Snapshot */}
                      <div className="grid grid-cols-2 gap-1.5 py-1.5 px-2.5 rounded-xl bg-black/40 border border-white/5 text-[10px]">
                        <div>
                          <span className="text-zinc-500 text-[8px] uppercase font-black block tracking-wider">Advance</span>
                          <span className="font-extrabold text-emerald-400">${label.advance.toLocaleString()}</span>
                        </div>
                        <div>
                          <span className="text-zinc-500 text-[8px] uppercase font-black block tracking-wider">Royalty</span>
                          <span className="font-extrabold text-indigo-300">{Math.round(label.royaltyRate * 100)}% Split</span>
                        </div>
                        <div>
                          <span className="text-zinc-500 text-[8px] uppercase font-black block tracking-wider">Quota</span>
                          <span className="font-bold text-zinc-300">{label.albumsRemaining > 0 ? `${label.albumsRemaining} Albums` : '0 Quota'}</span>
                        </div>
                        <div>
                          <span className="text-zinc-500 text-[8px] uppercase font-black block tracking-wider">Masters</span>
                          <span className="font-bold text-zinc-300">{label.masterOwnership}% Owned</span>
                        </div>
                      </div>

                      {/* Top Perks Chips */}
                      <div className="flex flex-wrap gap-1 pt-0.5">
                        {label.perks.slice(0, 3).map((perk, idx) => (
                          <span 
                            key={idx} 
                            className="text-[8px] font-black uppercase px-2 py-0.5 rounded-md bg-white/5 border border-white/10 text-zinc-300 tracking-tight"
                          >
                            {perk.tag || perk.title}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Selected Label Detailed Perks & Trade-Offs Banner */}
            {(() => {
              const activeLabel = RECORD_LABELS_DATA.find(l => l.id === selectedLabel) || RECORD_LABELS_DATA[0];
              return (
                <div className={`p-4 rounded-2xl border transition-all ${activeLabel.accentBorder} bg-zinc-950/80 shadow-2xl space-y-4 mt-3`}>
                  <div className="flex flex-col gap-3 pb-3 border-b border-white/10">
                    <div className="flex items-center gap-2.5">
                      {activeLabel.logo ? (
                        <img src={activeLabel.logo} alt={activeLabel.name} className="w-9 h-9 rounded-xl object-cover border border-white/10 shrink-0" referrerPolicy="no-referrer" />
                      ) : (
                        <div className="w-9 h-9 rounded-xl bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center shrink-0">
                          <Icons.Disc className="text-indigo-400" size={18} />
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <h3 className="text-xs font-black uppercase tracking-wider text-white truncate">
                            {activeLabel.name}
                          </h3>
                          <span className={`text-[8px] font-black uppercase px-2 py-0.5 rounded-full border ${activeLabel.badgeColor}`}>
                            {activeLabel.badge}
                          </span>
                        </div>
                        <p className="text-[10px] text-zinc-400 font-medium mt-0.5 leading-snug">
                          {activeLabel.description}
                        </p>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div className="px-3 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[11px] font-black text-center">
                        ${activeLabel.advance.toLocaleString()} Advance
                      </div>
                      <div className="px-3 py-1.5 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 text-[11px] font-black text-center">
                        {Math.round(activeLabel.royaltyRate * 100)}% Split
                      </div>
                    </div>
                  </div>

                  {/* Perks Grid */}
                  <div className="space-y-2">
                    <span className="text-[9px] font-black uppercase tracking-[0.2em] text-indigo-400">
                      Strategic Perks & Multipliers
                    </span>
                    <div className="grid grid-cols-1 gap-2">
                      {activeLabel.perks.map((perk, idx) => (
                        <div key={idx} className="p-3 rounded-xl bg-white/[0.03] border border-white/5 space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <h5 className="text-[11px] font-bold text-white truncate">
                              {perk.title}
                            </h5>
                            <span className="text-[8px] font-black uppercase px-2 py-0.5 rounded-md bg-indigo-500/15 border border-indigo-500/30 text-indigo-300 shrink-0">
                              {perk.tag}
                            </span>
                          </div>
                          <p className="text-[10px] text-zinc-400 font-medium leading-relaxed">
                            {perk.description}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Catches / Trade-Offs */}
                  {activeLabel.catches && activeLabel.catches.length > 0 && (
                    <div className="space-y-2 pt-2 border-t border-white/5">
                      <span className="text-[9px] font-black uppercase tracking-[0.2em] text-rose-400">
                        Contract Catches & Obligations
                      </span>
                      <div className="grid grid-cols-1 gap-2">
                        {activeLabel.catches.map((catchItem, idx) => (
                          <div key={idx} className="p-3 rounded-xl bg-rose-500/[0.03] border border-rose-500/10 space-y-1">
                            <h5 className="text-[11px] font-bold text-rose-300 flex items-center gap-1.5">
                              ⚠️ {catchItem.title}
                            </h5>
                            <p className="text-[10px] text-zinc-400 font-medium leading-relaxed">
                              {catchItem.description}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })()}
          </div>

          <div className="pt-4 flex items-center gap-3 border-t border-white/5">
            <button 
              type="button"
              onClick={onBack} 
              className="px-5 h-12 rounded-2xl bg-white/5 hover:bg-white/10 text-[10px] font-black uppercase tracking-[0.2em] text-zinc-400 hover:text-white transition-all"
            >
              Cancel
            </button>
            <button 
              type="button"
              onClick={handleSave}
              disabled={isCheckingName}
              className="flex-1 h-12 rounded-2xl btn-primary text-white text-xs font-black uppercase tracking-[0.2em] shadow-xl cursor-pointer disabled:opacity-60"
            >
              {isCheckingName
                ? 'Checking Name...'
                : selectedLabel !== 'Independent'
                ? 'Sign & Debut'
                : 'Create Act'}
            </button>
          </div>
        </div>
      </div>

      {/* Record Label Unlock Code Modal */}
      {showLabelLockModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
          <div className="w-full max-w-[360px] rounded-3xl bg-zinc-950 border border-white/15 shadow-2xl p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
                  <Lock size={18} />
                </div>
                <div>
                  <h3 className="text-sm font-black uppercase tracking-wider text-white">
                    Starting Labels Locked
                  </h3>
                  <p className="text-[11px] text-zinc-400 mt-0.5">
                    Enter the access code to start signed to a record label.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowLabelLockModal(false)}
                className="w-8 h-8 rounded-full bg-white/5 hover:bg-white/10 flex items-center justify-center text-zinc-400 hover:text-white cursor-pointer shrink-0"
                aria-label="Close"
              >
                <X size={15} />
              </button>
            </div>

            <div className="space-y-2">
              <input
                type="text"
                value={labelCodeInput}
                onChange={(e) => {
                  setLabelCodeInput(e.target.value);
                  if (labelCodeError) setLabelCodeError('');
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    if (labelCodeInput.trim().toUpperCase() === 'COKERANTS') {
                      setLabelUnlocked(true);
                      if (pendingLabelId) setSelectedLabel(pendingLabelId);
                      setShowLabelLockModal(false);
                      setLabelCodeError('');
                    } else {
                      setLabelCodeError('Invalid code. Please try again.');
                    }
                  }
                }}
                placeholder="Enter unlock code"
                autoFocus
                className="w-full h-11 px-3.5 rounded-xl bg-white/5 border border-white/15 focus:border-amber-400 focus:outline-none text-sm font-bold tracking-widest uppercase text-white placeholder:text-zinc-500 placeholder:normal-case placeholder:tracking-normal"
              />
              {labelCodeError && (
                <p className="text-[11px] font-semibold text-red-400">{labelCodeError}</p>
              )}
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowLabelLockModal(false)}
                className="px-4 h-10 rounded-xl bg-white/5 hover:bg-white/10 text-[11px] font-bold uppercase tracking-wider text-zinc-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  if (labelCodeInput.trim().toUpperCase() === 'COKERANTS') {
                    setLabelUnlocked(true);
                    if (pendingLabelId) setSelectedLabel(pendingLabelId);
                    setShowLabelLockModal(false);
                    setLabelCodeError('');
                  } else {
                    setLabelCodeError('Invalid code. Please try again.');
                  }
                }}
                className="flex-1 h-10 rounded-xl bg-amber-500 hover:bg-amber-400 text-black text-[11px] font-black uppercase tracking-wider transition-colors cursor-pointer"
              >
                Unlock Labels
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ArtistCreation;

