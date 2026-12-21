import React, { useState, useRef } from 'react';
import { ArtistProfile, GroupMemberProfile, Tweet } from '../types';
import { Icons, POP_BASE_AVATAR } from '../constants';

interface GroupMemberManagerProps {
  artist: ArtistProfile;
  onUpdateArtist: (updated: ArtistProfile) => void;
}

export const GroupMemberManager: React.FC<GroupMemberManagerProps> = ({ artist, onUpdateArtist }) => {
  const [selectedMember, setSelectedMember] = useState<GroupMemberProfile | null>(null);
  const [actionType, setActionType] = useState<'hiatus' | 'leaving' | null>(null);
  
  // Hiatus / Departure Form State
  const [memberSoloPic, setMemberSoloPic] = useState<string | null>(null);
  const [statementPic, setStatementPic] = useState<string | null>(null);
  const [statementText, setStatementText] = useState<string>('');
  const [customReason, setCustomReason] = useState<string>('');
  const [statementMode, setStatementMode] = useState<'upload' | 'text'>('text');

  const soloPicInputRef = useRef<HTMLInputElement>(null);
  const statementPicInputRef = useRef<HTMLInputElement>(null);
  const memberAvatarInputRef = useRef<HTMLInputElement>(null);

  const handleMemberAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>, memberId: string) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = reader.result as string;
        const updatedMembers = members.map(m => m.id === memberId ? { ...m, avatar: result } : m);
        onUpdateArtist({
          ...artist,
          groupMembers: updatedMembers
        });
        if (selectedMember && selectedMember.id === memberId) {
          setSelectedMember({ ...selectedMember, avatar: result });
        }
      };
      reader.readAsDataURL(file);
    }
    e.target.value = '';
  };

  // Initialize group members if not present
  const members: GroupMemberProfile[] = React.useMemo(() => {
    if (artist.groupMembers && artist.groupMembers.length > 0) {
      return artist.groupMembers;
    }
    if (artist.members && artist.members.length > 0) {
      const APPEAL_PRESETS = [1.32, 1.18, 0.94, 1.25, 0.88, 1.05, 1.12, 0.98];
      const ROLES = ['Leader / Main Vocalist', 'Lead Vocalist / Visual', 'Main Dancer / Sub-Vocalist', 'Main Rapper / Dancer', 'Lead Rapper / Vocalist', 'Vocalist / Center'];

      return artist.members.map((m, idx) => {
        const stanAppeal = (APPEAL_PRESETS[idx % APPEAL_PRESETS.length] || 1.0) + (Math.random() * 0.12 - 0.06);
        const baseStans = Math.max(50, Math.floor(((artist.stats.followers || 500) * 0.12) * stanAppeal + (idx * 35)));
        const baseFollowers = Math.floor(baseStans * 2.3);
        const igFollowers = Math.floor((artist.stats.instagramFollowers || 300) * 0.45 * stanAppeal + (idx * 40));
        const twFollowers = Math.floor((artist.stats.twitterFollowers || 200) * 0.4 * stanAppeal + (idx * 25));
        const ttFollowers = Math.floor((artist.stats.tiktokFollowers || 200) * 0.48 * stanAppeal + (idx * 30));

        return {
          id: `member-${idx}-${m.toLowerCase().replace(/\s+/g, '')}`,
          name: m,
          stageName: m,
          avatar: null,
          headerPic: null,
          age: artist.age,
          status: 'Active' as const,
          soloStansCount: baseStans,
          soloFollowers: baseFollowers,
          soloMonthlyListeners: 0,
          soloMoney: Math.floor((artist.stats.money || 20000) * 0.2 + (idx * 500)),
          soloStreams: 0,
          soloSingleSales: 0,
          soloAlbumSales: 0,
          role: ROLES[idx % ROLES.length] || 'Vocalist',
          stanAppealFactor: Number(stanAppeal.toFixed(3)),
          instagramFollowers: igFollowers,
          instagramFollowing: 40 + idx * 5,
          twitterFollowers: twFollowers,
          twitterFollowing: 25 + idx * 3,
          tiktokFollowers: ttFollowers,
          tiktokLikes: ttFollowers * 3,
          youtubeSubscribers: Math.floor(baseFollowers * 0.4)
        };
      });
    }
    return [];
  }, [artist.groupMembers, artist.members, artist.age, artist.stats]);

  const activePerspectiveMember = members.find(m => m.id === artist.activeMemberPerspectiveId);

  const handleSwitchToMember = (member: GroupMemberProfile) => {
    onUpdateArtist({
      ...artist,
      groupMembers: members,
      activeMemberPerspectiveId: member.id
    });
    setSelectedMember(null);
  };

  const handleSwitchToGroup = () => {
    onUpdateArtist({
      ...artist,
      groupMembers: members,
      activeMemberPerspectiveId: null
    });
    setSelectedMember(null);
  };

  const handleOpenActionModal = (member: GroupMemberProfile, type: 'hiatus' | 'leaving') => {
    setSelectedMember(member);
    setActionType(type);
    setMemberSoloPic(member.avatar || artist.profilePic || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=500");
    setStatementPic(null);
    if (type === 'hiatus') {
      setStatementText(`To all our incredible fans,\n\nAfter much thought and reflection, I have made the decision to take a temporary hiatus from ${artist.name} to focus on my personal health, mental well-being, and rest. Being part of this journey has meant the world to me, and I cannot thank you enough for the unconditional love and support you show us every single day.\n\nPlease continue supporting the group while I take this necessary time to recharge. I love you all endlessly.\n\n— ${member.name}`);
      setCustomReason('Mental health and well-being');
    } else {
      setStatementText(`To our dearest fans,\n\nThe past years in ${artist.name} have been the most magical years of my life. Together, we achieved dreams I never imagined possible.\n\nAfter much contemplation, I have decided to embark on a new chapter in my career and part ways with the group. The sisterhood and memories we forged will forever remain in my heart. Thank you for your unwavering love and kindness.\n\nWith all my love,\n${member.name}`);
      setCustomReason('Pursuing solo creative endeavors');
    }
  };

  const handleSoloPicUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setMemberSoloPic(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleStatementPicUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setStatementPic(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const generateStatementImageFromText = (text: string, title: string): string => {
    const canvas = document.createElement('canvas');
    canvas.width = 1000;
    canvas.height = 1000;
    const ctx = canvas.getContext('2d');
    if (!ctx) return '';

    // Sleek Apple Notes / Official PR Statement dark background
    ctx.fillStyle = '#0f1117';
    ctx.fillRect(0, 0, 1000, 1000);

    // Subtle border
    ctx.strokeStyle = '#27272a';
    ctx.lineWidth = 4;
    ctx.strokeRect(20, 20, 960, 960);

    // Header badge
    ctx.fillStyle = '#f43f5e';
    ctx.font = 'bold 24px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.fillText('OFFICIAL STATEMENT', 80, 100);

    // Date
    ctx.fillStyle = '#71717a';
    ctx.font = '500 20px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    const dateStr = `${artist.currentMonth + 1}/${artist.currentDay}/${artist.currentYear}`;
    ctx.fillText(dateStr, 80, 135);

    // Title / Subject
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 36px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.fillText(title, 80, 200);

    // Divider line
    ctx.strokeStyle = '#3f3f46';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(80, 230);
    ctx.lineTo(920, 230);
    ctx.stroke();

    // Body Text with automatic word wrapping
    ctx.fillStyle = '#e4e4e7';
    ctx.font = '24px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    
    const lines = text.split('\n');
    let y = 290;
    const maxWidth = 840;
    const lineHeight = 36;

    for (const paragraph of lines) {
      if (paragraph.trim() === '') {
        y += lineHeight * 0.8;
        continue;
      }
      const words = paragraph.split(' ');
      let currentLine = '';
      for (const word of words) {
        const testLine = currentLine + word + ' ';
        const metrics = ctx.measureText(testLine);
        if (metrics.width > maxWidth && currentLine !== '') {
          ctx.fillText(currentLine, 80, y);
          currentLine = word + ' ';
          y += lineHeight;
        } else {
          currentLine = testLine;
        }
      }
      ctx.fillText(currentLine, 80, y);
      y += lineHeight;
    }

    return canvas.toDataURL('image/png');
  };

  const handleConfirmAction = () => {
    if (!selectedMember || !actionType) return;

    const finalStatementImage = statementMode === 'upload' && statementPic
      ? statementPic
      : generateStatementImageFromText(
          statementText,
          actionType === 'hiatus' 
            ? `Statement from ${selectedMember.name} regarding temporary hiatus` 
            : `Official statement regarding ${selectedMember.name}'s departure from ${artist.name}`
        );

    const soloPhoto = memberSoloPic || selectedMember.avatar || artist.profilePic || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=500";

    const newStatus = actionType === 'hiatus' ? ('Hiatus' as const) : ('Left' as const);

    // Update members array
    const updatedMembers = members.map(m => {
      if (m.id === selectedMember.id) {
        return {
          ...m,
          status: newStatus,
          avatar: soloPhoto,
          hiatusReason: actionType === 'hiatus' ? customReason : m.hiatusReason,
          hiatusStatementImage: actionType === 'hiatus' ? finalStatementImage : m.hiatusStatementImage,
          departureReason: actionType === 'leaving' ? customReason : m.departureReason,
          departureStatementImage: actionType === 'leaving' ? finalStatementImage : m.departureStatementImage,
          // Stans boost due to media frenzy
          soloStansCount: m.soloStansCount + Math.floor(Math.random() * 35000 + 15000)
        };
      }
      return m;
    });

    // Generate Pop Base breaking tweet
    const popBaseContent = actionType === 'hiatus'
      ? `BREAKING: ${selectedMember.name} is taking a temporary hiatus from ${artist.name} to focus on personal well-being.\n\nA statement has been released.`
      : `BREAKING: ${selectedMember.name} has officially announced their departure from ${artist.name}.\n\nA statement has been released.`;

    const totalDays = (artist.currentYear * 365) + (artist.currentMonth * 30) + artist.currentDay;

    const popBaseTweet: Tweet = {
      id: `popbase-statement-${Date.now()}`,
      authorHandle: 'PopBase',
      authorName: 'Pop Base',
      authorAvatar: POP_BASE_AVATAR,
      content: popBaseContent,
      timestamp: 'Just now',
      likes: Math.floor(Math.random() * 65000 + 85000),
      retweets: Math.floor(Math.random() * 18000 + 24000),
      replies: Math.floor(Math.random() * 8000 + 9500),
      views: Math.floor(Math.random() * 1500000 + 2200000),
      isVerified: true,
      media: [soloPhoto, finalStatementImage],
      postedDay: totalDays,
    };

    onUpdateArtist({
      ...artist,
      groupMembers: updatedMembers,
      activeMemberPerspectiveId: artist.activeMemberPerspectiveId === selectedMember.id ? null : artist.activeMemberPerspectiveId,
      tweets: [popBaseTweet, ...(artist.tweets || [])]
    });

    setActionType(null);
    setSelectedMember(null);
  };

  if (members.length === 0) return null;

  return (
    <div id="group-member-container" className="w-full">
      {/* Top Perspective Switcher Banner with Dedicated Solo Mode Toggle */}
      <div className="bg-gradient-to-r from-zinc-900 via-indigo-950/50 to-zinc-900 border border-white/10 rounded-2xl px-3.5 py-2.5 flex flex-col items-stretch gap-2.5 shadow-xl">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          {/* Solo Mode Master Toggle */}
          <div className="flex items-center gap-2 bg-black/40 border border-white/10 p-1 px-2.5 rounded-xl shadow-inner shrink-0">
            <span className="text-[9px] font-black uppercase tracking-widest text-zinc-400">Solo:</span>
            <button
              onClick={() => {
                if (activePerspectiveMember) {
                  handleSwitchToGroup();
                } else if (members.length > 0) {
                  handleSwitchToMember(members[0]);
                }
              }}
              className={`relative inline-flex h-5 w-10 items-center rounded-full transition-colors focus:outline-none ${
                activePerspectiveMember ? 'bg-gradient-to-r from-rose-500 to-pink-500 shadow-[0_0_12px_rgba(244,63,94,0.5)]' : 'bg-zinc-800'
              }`}
              title={activePerspectiveMember ? "Disable Solo Mode (Return to Group)" : "Enable Solo Mode"}
            >
              <span
                className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-md transition-transform duration-200 ${
                  activePerspectiveMember ? 'translate-x-5' : 'translate-x-1'
                }`}
              />
            </button>
            <span className={`text-[9px] font-black uppercase tracking-wider ${activePerspectiveMember ? 'text-rose-400 font-extrabold' : 'text-zinc-500'}`}>
              {activePerspectiveMember ? 'ON' : 'OFF'}
            </span>
          </div>

          {activePerspectiveMember ? (
            <div className="flex items-center gap-1.5 flex-wrap min-w-0">
              <span className="text-[11px] font-black text-rose-300 flex items-center gap-1.5 bg-rose-500/15 border border-rose-500/30 px-2.5 py-1 rounded-full shadow-sm truncate max-w-[170px]">
                <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse shrink-0" />
                <span className="truncate">{activePerspectiveMember.name}</span>
              </span>
              <span className="text-[10px] text-zinc-300 font-bold px-2 py-0.5 rounded-full bg-zinc-800/80 border border-zinc-700">
                ⭐ {Math.round((activePerspectiveMember.soloStansCount || 0) / 1000)}k
              </span>
              <span className="text-[10px] text-emerald-400 font-bold px-2 py-0.5 rounded-full bg-emerald-950/30 border border-emerald-500/30">
                💰 ${(activePerspectiveMember.soloMoney ?? 0).toLocaleString()}
              </span>
            </div>
          ) : (
            <span className="text-[11px] font-black text-indigo-300 flex items-center gap-1.5 bg-indigo-500/15 border border-indigo-500/30 px-2.5 py-1 rounded-full truncate max-w-[230px]">
              <span className="w-2 h-2 rounded-full bg-indigo-400 shrink-0" />
              <span className="truncate">{artist.name} (Group)</span>
            </span>
          )}
        </div>

        {/* Member Selector Buttons */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
          {/* Main Group Button */}
          <button
            onClick={handleSwitchToGroup}
            className={`px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all flex items-center gap-1.5 border shrink-0 ${
              activePerspectiveMember === undefined
                ? 'bg-indigo-600 border-indigo-400 text-white shadow-[0_0_12px_rgba(99,102,241,0.4)]'
                : 'bg-white/5 border-white/10 text-zinc-400 hover:text-white hover:bg-white/10'
            }`}
          >
            <Icons.Users size={12} />
            <span>Group</span>
          </button>

          {/* Individual Member Buttons */}
          {members.map(member => {
            const isCurrent = activePerspectiveMember?.id === member.id;
            return (
              <div key={member.id} className="relative group/mem shrink-0">
                <button
                  onClick={() => setSelectedMember(member)}
                  className={`px-2.5 py-1.5 rounded-xl text-[11px] font-black tracking-wide transition-all flex items-center gap-1.5 border ${
                    isCurrent
                      ? 'bg-rose-600 border-rose-400 text-white shadow-[0_0_12px_rgba(244,63,94,0.4)]'
                      : member.status === 'Left'
                        ? 'bg-zinc-900 border-zinc-700 text-zinc-500 opacity-60 hover:opacity-100'
                        : member.status === 'Hiatus'
                          ? 'bg-amber-500/10 border-amber-500/30 text-amber-300 hover:bg-amber-500/20'
                          : 'bg-white/5 border-white/10 text-zinc-300 hover:text-white hover:bg-white/10'
                  }`}
                >
                  <div className="w-4 h-4 rounded-full overflow-hidden bg-zinc-800 shrink-0 border border-white/20">
                    {member.avatar ? (
                      <img src={member.avatar} className="w-full h-full object-cover" alt={member.name} />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-[8px] font-black text-indigo-300">
                        {member.name.charAt(0)}
                      </div>
                    )}
                  </div>
                  <span>{member.name}</span>
                  {isCurrent && (
                    <span className="text-[8px] px-1 rounded bg-white text-rose-700 uppercase font-black">Solo</span>
                  )}
                  {member.status === 'Hiatus' && (
                    <span className="text-[8px] px-1 rounded bg-amber-500/30 text-amber-200 uppercase font-black">Hiatus</span>
                  )}
                  {member.status === 'Left' && (
                    <span className="text-[8px] px-1 rounded bg-rose-500/30 text-rose-200 uppercase font-black">Left</span>
                  )}
                  <span className="text-[9px] font-mono text-zinc-400">
                    ({Math.round(member.soloStansCount / 1000)}k)
                  </span>
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Member Management & Action Drawer / Modal */}
      {selectedMember && !actionType && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-3">
          <div className="bg-zinc-950 border border-white/10 rounded-3xl p-5 max-w-[400px] w-full shadow-2xl space-y-4 animate-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto custom-scroll">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-3 min-w-0">
                <div 
                  onClick={() => memberAvatarInputRef.current?.click()}
                  className="w-14 h-14 rounded-2xl bg-zinc-800 border-2 border-dashed border-indigo-500/40 hover:border-indigo-400 overflow-hidden shadow-lg cursor-pointer relative group/avatar shrink-0 flex items-center justify-center"
                  title="Click to change member photo"
                >
                  {selectedMember.avatar ? (
                    <img src={selectedMember.avatar} className="w-full h-full object-cover" alt={selectedMember.name} />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-xl font-black text-indigo-400 bg-indigo-500/10">
                      {selectedMember.name.charAt(0)}
                    </div>
                  )}
                  <div className="absolute inset-0 bg-black/60 opacity-0 group-hover/avatar:opacity-100 flex items-center justify-center transition-opacity">
                    <Icons.Camera size={16} className="text-white" />
                  </div>
                  <input 
                    type="file" 
                    ref={memberAvatarInputRef} 
                    className="hidden" 
                    accept="image/*" 
                    onChange={(e) => handleMemberAvatarUpload(e, selectedMember.id)} 
                  />
                </div>
                <div className="min-w-0">
                  <h3 className="text-xl font-black text-white truncate">{selectedMember.name}</h3>
                  <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                    <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full border ${
                      selectedMember.status === 'Active'
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                        : selectedMember.status === 'Hiatus'
                          ? 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                          : 'bg-rose-500/20 text-rose-300 border-rose-500/30'
                    }`}>
                      {selectedMember.status}
                    </span>
                    <span className="text-[11px] text-zinc-400 font-bold truncate">{selectedMember.role || 'Member'}</span>
                  </div>
                </div>
              </div>
              <button onClick={() => setSelectedMember(null)} className="p-2 rounded-full hover:bg-white/10 text-zinc-400 hover:text-white shrink-0">
                <Icons.X size={18} />
              </button>
            </div>

            {/* Member Solo Stats Breakdown */}
            <div className="grid grid-cols-2 gap-2.5 bg-white/[0.02] border border-white/5 rounded-2xl p-3.5">
              <div>
                <p className="text-[9px] font-black text-zinc-500 uppercase tracking-widest">Solo Stan Base</p>
                <p className="text-lg font-black text-rose-400">✨ {(selectedMember.soloStansCount || 0).toLocaleString()}</p>
              </div>
              <div>
                <p className="text-[9px] font-black text-zinc-500 uppercase tracking-widest">Solo Followers</p>
                <p className="text-lg font-black text-indigo-400">{(selectedMember.soloFollowers || 0).toLocaleString()}</p>
              </div>
              <div>
                <p className="text-[9px] font-black text-zinc-500 uppercase tracking-widest">Instagram</p>
                <p className="text-sm font-black text-pink-400">📸 {(selectedMember.instagramFollowers ?? Math.floor((selectedMember.soloFollowers || 100) * 0.8)).toLocaleString()}</p>
              </div>
              <div>
                <p className="text-[9px] font-black text-zinc-500 uppercase tracking-widest">Twitter (X)</p>
                <p className="text-sm font-black text-sky-400">🐦 {(selectedMember.twitterFollowers ?? Math.floor((selectedMember.soloFollowers || 100) * 0.5)).toLocaleString()}</p>
              </div>
              <div>
                <p className="text-[9px] font-black text-zinc-500 uppercase tracking-widest">Solo Listeners</p>
                <p className="text-lg font-black text-emerald-400">{(selectedMember.soloMonthlyListeners || 0).toLocaleString()}/mo</p>
              </div>
              <div>
                <p className="text-[9px] font-black text-zinc-500 uppercase tracking-widest">Personal Net Worth</p>
                <p className="text-lg font-black text-amber-400">${(selectedMember.soloMoney || 0).toLocaleString()}</p>
              </div>
            </div>

            {/* Actions & Solo Mode Toggle */}
            <div className="space-y-3 pt-2">
              {activePerspectiveMember?.id === selectedMember.id ? (
                <button
                  onClick={handleSwitchToGroup}
                  className="w-full py-4 rounded-2xl bg-zinc-800 hover:bg-zinc-700 border border-white/20 text-white font-black text-sm uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg transition-all"
                >
                  <Icons.Users size={16} />
                  <span>Exit Solo Mode (Return to Group)</span>
                </button>
              ) : (
                <button
                  onClick={() => handleSwitchToMember(selectedMember)}
                  className="w-full py-4 rounded-2xl bg-gradient-to-r from-rose-600 via-pink-600 to-indigo-600 hover:from-rose-500 hover:to-indigo-500 text-white font-black text-sm uppercase tracking-wider flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(244,63,94,0.4)] hover:scale-[1.02] active:scale-[0.98] transition-all"
                >
                  <Icons.User size={16} />
                  <span>Activate Solo Mode for {selectedMember.name}</span>
                </button>
              )}

              <p className="text-[10px] text-zinc-500 text-center leading-relaxed">
                When active, group-shared metrics are hidden and replaced with {selectedMember.name}&apos;s individual statistics, solo followers, and unique release history across all platforms.
              </p>

              {selectedMember.status === 'Active' && (
                <div className="grid grid-cols-2 gap-3 pt-2">
                  <button
                    onClick={() => handleOpenActionModal(selectedMember, 'hiatus')}
                    className="py-3 rounded-2xl bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-amber-300 font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all"
                  >
                    <span>Put on Hiatus</span>
                  </button>
                  <button
                    onClick={() => handleOpenActionModal(selectedMember, 'leaving')}
                    className="py-3 rounded-2xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-300 font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all"
                  >
                    <span>Leave Group</span>
                  </button>
                </div>
              )}

              {selectedMember.status === 'Hiatus' && (
                <button
                  onClick={() => {
                    const updatedMembers = members.map(m => m.id === selectedMember.id ? { ...m, status: 'Active' as const } : m);
                    onUpdateArtist({
                      ...artist,
                      groupMembers: updatedMembers
                    });
                    setSelectedMember(null);
                  }}
                  className="w-full py-3 rounded-2xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-300 font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all"
                >
                  <Icons.Check size={16} />
                  <span>Return from Hiatus to Active Lineup</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Hiatus / Departure Statement & Pop Base Modal */}
      {selectedMember && actionType && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-3 overflow-y-auto custom-scroll">
          <div className="bg-zinc-950 border border-white/10 rounded-3xl p-5 max-w-[410px] w-full shadow-2xl space-y-4 my-4 animate-in zoom-in-95 duration-200 max-h-[92vh] overflow-y-auto custom-scroll">
            <div className="flex items-start justify-between border-b border-white/10 pb-3 gap-2">
              <div className="min-w-0">
                <span className={`text-[9px] font-black uppercase tracking-widest px-2.5 py-0.5 rounded-full inline-block ${
                  actionType === 'hiatus' ? 'bg-amber-500/20 text-amber-300' : 'bg-rose-500/20 text-rose-300'
                }`}>
                  {actionType === 'hiatus' ? 'Temporary Hiatus' : 'Official Departure'}
                </span>
                <h3 className="text-lg font-black text-white mt-1.5 leading-tight">
                  {actionType === 'hiatus' ? `Put ${selectedMember.name} on Hiatus` : `${selectedMember.name} Leaving ${artist.name}`}
                </h3>
              </div>
              <button onClick={() => setActionType(null)} className="p-1.5 rounded-full hover:bg-white/10 text-zinc-400 hover:text-white shrink-0">
                <Icons.X size={18} />
              </button>
            </div>

            {/* Announcement Media Step 1: Solo Picture */}
            <div className="space-y-2">
              <label className="text-[11px] font-black uppercase tracking-wider text-zinc-400 flex items-center justify-between gap-2">
                <span>1. Solo Picture of {selectedMember.name}</span>
                <span className="text-[9px] text-zinc-500">(Pop Base #1)</span>
              </label>

              <div className="flex items-center gap-3.5 p-3 rounded-2xl bg-white/[0.02] border border-white/5">
                <div 
                  onClick={() => soloPicInputRef.current?.click()}
                  className="w-16 h-16 rounded-2xl overflow-hidden bg-zinc-900 border-2 border-dashed border-white/20 hover:border-indigo-500 cursor-pointer shrink-0 relative group flex items-center justify-center"
                >
                  {memberSoloPic ? (
                    <img src={memberSoloPic} className="w-full h-full object-cover" alt="Solo Pic" />
                  ) : (
                    <Icons.Camera className="text-zinc-600 group-hover:text-white" size={20} />
                  )}
                  <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center text-[8px] font-black uppercase text-white tracking-widest">
                    Upload
                  </div>
                </div>

                <div className="space-y-1 min-w-0">
                  <p className="text-xs font-bold text-white">Attach Member Solo Photo</p>
                  <p className="text-[11px] text-zinc-400 leading-snug">Main cover of the Pop Base breaking tweet.</p>
                  <button
                    type="button"
                    onClick={() => soloPicInputRef.current?.click()}
                    className="mt-1 px-2.5 py-1 rounded-xl bg-white/5 hover:bg-white/10 text-[11px] font-bold text-indigo-300 border border-white/10"
                  >
                    Select New Photo
                  </button>
                  <input type="file" ref={soloPicInputRef} className="hidden" accept="image/*" onChange={handleSoloPicUpload} />
                </div>
              </div>
            </div>

            {/* Announcement Media Step 2: Statement Picture */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <label className="text-[11px] font-black uppercase tracking-wider text-zinc-400">
                  <span>2. Statement Letter</span>
                </label>
                <div className="flex items-center gap-1 bg-white/5 p-1 rounded-xl border border-white/10">
                  <button
                    type="button"
                    onClick={() => setStatementMode('text')}
                    className={`px-2.5 py-1 rounded-lg text-[10px] font-bold ${statementMode === 'text' ? 'bg-indigo-600 text-white' : 'text-zinc-400'}`}
                  >
                    Notes
                  </button>
                  <button
                    type="button"
                    onClick={() => setStatementMode('upload')}
                    className={`px-2.5 py-1 rounded-lg text-[10px] font-bold ${statementMode === 'upload' ? 'bg-indigo-600 text-white' : 'text-zinc-400'}`}
                  >
                    Upload
                  </button>
                </div>
              </div>

              {statementMode === 'upload' ? (
                <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/5 flex flex-col items-center justify-center text-center space-y-2">
                  <div 
                    onClick={() => statementPicInputRef.current?.click()}
                    className="w-full aspect-[4/3] rounded-2xl overflow-hidden bg-zinc-900 border-2 border-dashed border-white/20 hover:border-indigo-500 cursor-pointer relative group flex items-center justify-center"
                  >
                    {statementPic ? (
                      <img src={statementPic} className="w-full h-full object-cover" alt="Statement" />
                    ) : (
                      <div className="flex flex-col items-center text-zinc-500">
                        <Icons.Upload size={24} />
                        <span className="text-[11px] font-bold mt-1.5">Tap to upload statement photo</span>
                      </div>
                    )}
                  </div>
                  <input type="file" ref={statementPicInputRef} className="hidden" accept="image/*" onChange={handleStatementPicUpload} />
                </div>
              ) : (
                <div className="space-y-2">
                  <textarea
                    value={statementText}
                    onChange={(e) => setStatementText(e.target.value)}
                    rows={5}
                    placeholder="Type official statement..."
                    className="w-full bg-zinc-900 border border-white/10 rounded-2xl p-3 text-xs text-white font-sans focus:outline-none focus:border-indigo-500 resize-none leading-relaxed"
                  />
                  <p className="text-[9px] text-zinc-500 font-bold uppercase tracking-wider">
                    ✨ Rendered into a high-res Notes PR Statement Card.
                  </p>
                </div>
              )}
            </div>

            {/* Pop Base Tweet Preview Banner */}
            <div className="p-4 rounded-2xl bg-sky-950/30 border border-sky-500/20 space-y-2">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-full overflow-hidden bg-white shrink-0">
                  <img src={POP_BASE_AVATAR} className="w-full h-full object-cover" alt="Pop Base" />
                </div>
                <span className="text-xs font-black text-white">Pop Base (@PopBase)</span>
                <Icons.Verified />
                <span className="text-[10px] text-sky-400 font-bold ml-auto">Simulated Breaking Post</span>
              </div>
              <p className="text-xs text-zinc-300">
                {actionType === 'hiatus'
                  ? `BREAKING: ${selectedMember.name} is taking a temporary hiatus from ${artist.name} to focus on personal well-being. A statement has been released.`
                  : `BREAKING: ${selectedMember.name} has announced their departure from ${artist.name}. A statement has been released.`
                }
              </p>
            </div>

            {/* Actions */}
            <div className="flex gap-4 pt-2">
              <button
                type="button"
                onClick={() => setActionType(null)}
                className="flex-1 py-3.5 rounded-2xl bg-white/5 hover:bg-white/10 text-white font-bold text-sm"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmAction}
                className={`flex-1 py-3.5 rounded-2xl font-black text-sm uppercase tracking-wider text-white shadow-xl transition-all ${
                  actionType === 'hiatus'
                    ? 'bg-amber-600 hover:bg-amber-500 shadow-amber-600/30'
                    : 'bg-rose-600 hover:bg-rose-500 shadow-rose-600/30'
                }`}
              >
                Publish & Post on Pop Base
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
