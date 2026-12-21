import React from 'react';
import { ArtistProfile, Tweet } from '../types';

interface XPremiumHubProps {
  artist: ArtistProfile;
  onUpdateArtist: (updated: ArtistProfile) => void;
  playerTweets: Tweet[];
  isPremiumSubscribed: boolean;
  setIsPremiumSubscribed: (val: boolean) => void;
  badgeColor: 'blue' | 'gold' | 'grey';
  setBadgeColor: (val: 'blue' | 'gold' | 'grey') => void;
  autoRenew: boolean;
  setAutoRenew: (val: boolean) => void;
  claimedAdRevenue: number;
  setClaimedAdRevenue: (val: number) => void;
  showAppNotification: (msg: string) => void;
  setActiveTab: (tab: any) => void;
}

const formatNumber = (num: number | undefined) => {
  const val = num || 0;
  if (val >= 1000000000) return (val / 1000000000).toFixed(1).replace(/\.0$/, '') + 'B';
  if (val >= 1000000) return (val / 1000000).toFixed(1).replace(/\.0$/, '') + 'M';
  if (val >= 1000) return (val / 1000).toFixed(1) + 'K';
  return val.toLocaleString();
};

const ArtistVerifiedBadge: React.FC<{ color?: 'blue' | 'gold' | 'grey'; size?: number }> = ({ color = 'blue', size = 16 }) => {
  const fillColor = color === 'gold' ? '#e1b941' : color === 'grey' ? '#829aab' : '#1d9bf0';
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill={fillColor} className="inline-block shrink-0">
      <path d="M22.5 12.5c0-1.58-.88-2.95-2.18-3.65.13-.44.18-.9.18-1.35 0-2.48-2.02-4.5-4.5-4.5-.45 0-.91.05-1.35.18-.7-1.3-2.07-2.18-3.65-2.18s-2.95.88-3.65 2.18c-.44-.13-.9-.18-1.35-.18-2.48 0-4.5 2.02-4.5 4.5 0 .45.05.91.18 1.35-1.3.7-2.18 2.07-2.18 3.65s.88 2.95 2.18 3.65c-.13.44-.18.9-.18 1.35 0 2.48 2.02 4.5 4.5 4.5.45 0 .91-.05 1.35-.18.7 1.3 2.07 2.18 3.65 2.18s2.95-.88 3.65-2.18c.44.13.9.18 1.35.18 2.48 0 4.5-2.02 4.5-4.5 0-.45-.05-.91-.18-1.35 1.3-.7 2.18-2.07 2.18-3.65zm-12.65 5.08l-4.11-4.11 1.41-1.41 2.7 2.7 6.38-6.38 1.41 1.41-7.79 7.79z"/>
    </svg>
  );
};

export const XPremiumHub: React.FC<XPremiumHubProps> = ({
  artist,
  onUpdateArtist,
  playerTweets,
  isPremiumSubscribed,
  setIsPremiumSubscribed,
  badgeColor,
  setBadgeColor,
  autoRenew,
  setAutoRenew,
  claimedAdRevenue,
  setClaimedAdRevenue,
  showAppNotification,
  setActiveTab
}) => {
  return (
    <div className="flex-1 overflow-y-auto custom-scroll flex flex-col bg-black">
       {/* Sticky Header */}
       <div className="sticky top-0 z-20 backdrop-blur-md bg-black/85 flex items-center gap-3 px-3 py-3 border-b border-[#2f3336] shrink-0">
          <button 
            onClick={() => setActiveTab('Home')} 
            className="p-2 hover:bg-zinc-900 rounded-full transition-all text-zinc-400 hover:text-white active:scale-90 duration-150"
            aria-label="Back to Home"
          >
             <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="19" y1="12" x2="5" y2="12"></line><polyline points="12 19 5 12 12 5"></polyline></svg>
          </button>
          <div className="flex flex-col min-w-0">
             <h2 className="text-base font-black tracking-tight text-white flex items-center gap-1.5 font-sans truncate">
                X Premium Creator Hub
             </h2>
             <span className="text-[9px] text-zinc-500 font-extrabold tracking-wider uppercase truncate">Subscriptions & Ad Share</span>
          </div>
       </div>

       <div className="p-3.5 space-y-4">
          {/* Glowing Premium Hero Banner */}
          <div className="p-4 rounded-2xl bg-gradient-to-br from-zinc-950 via-zinc-900 to-indigo-950/40 border border-[#2f3336] shadow-[0_4px_30px_rgba(0,0,0,0.5)] relative overflow-hidden text-left">
             <div className="absolute right-0 top-0 translate-x-12 -translate-y-12 w-64 h-64 bg-indigo-500/5 blur-3xl rounded-full pointer-events-none" />
             <div className="absolute -left-12 -bottom-12 w-48 h-48 bg-blue-500/5 blur-3xl rounded-full pointer-events-none" />
             
             <div className="flex items-start justify-between relative z-10 gap-4">
                <div className="space-y-1">
                   <div className="flex items-center gap-2">
                      <ArtistVerifiedBadge color={badgeColor} size={24} />
                      <span className="text-lg font-black tracking-tight text-white font-sans">Premium Creator Status</span>
                   </div>
                   <p className="text-xs text-zinc-400 leading-relaxed max-w-sm pt-2">
                      Accelerate your organic reach and build authentic authority. Showcase customized verification badges and claim direct cash payouts on your content impression milestones.
                   </p>
                </div>
                <span className={`text-[9px] uppercase font-bold tracking-widest px-3 py-1.5 rounded-full border shrink-0 ${
                  isPremiumSubscribed 
                    ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20 shadow-[0_0_15px_rgba(16,185,129,0.06)]' 
                    : 'bg-red-500/10 text-red-400 border-red-500/20 shadow-[0_0_15px_rgba(239,68,68,0.06)] animate-pulse'
                }`}>
                   <span className="inline-block w-1.5 h-1.5 rounded-full mr-1.5 bg-current" />
                   {isPremiumSubscribed ? 'Active Status' : 'Suspended'}
                </span>
             </div>
          </div>

          {/* Main Billing and Auto-Renew */}
          <div className="p-5 rounded-2xl bg-[#09090b] border border-[#2f3336] space-y-5 text-left shadow-[inset_0_1px_1px_rgba(255,255,255,0.02)]">
             <div className="flex items-center justify-between gap-4">
                <div>
                   <h3 className="font-extrabold text-sm text-white font-sans">Verification Subscription</h3>
                   <p className="text-[11px] text-zinc-500 mt-1 max-w-xs leading-relaxed">Keeps your verified creator badge active and retains critical audience reach stats.</p>
                </div>
                <div className="text-right">
                   <span className="text-2xl font-black text-white font-mono">$11.00</span>
                   <span className="text-[10px] font-bold text-zinc-500 block uppercase tracking-wider mt-0.5">/ Month</span>
                </div>
             </div>

             <div className="h-[1px] bg-gradient-to-r from-zinc-800/10 via-zinc-805 to-zinc-800/10" />

             <div className="flex items-center justify-between py-1 bg-zinc-950/50 p-3 rounded-xl border border-zinc-900/40">
                <div className="space-y-0.5 text-left pr-2">
                   <span className="text-xs font-extrabold text-zinc-300 block">Auto-Renew Subscriptions</span>
                   <span className="text-[10px] text-zinc-500 font-medium block leading-normal">Deducts the subscription fee directly from your cash balance monthly</span>
                </div>
                <button 
                  onClick={() => {
                    const nextVal = !autoRenew;
                    setAutoRenew(nextVal);
                    localStorage.setItem(`x_premium_autorenew_${artist.name}`, nextVal ? 'true' : 'false');
                    showAppNotification(`Auto-Renew is now ${nextVal ? 'Enabled' : 'Disabled'}.`);
                  }}
                  className={`w-11 h-6 rounded-full p-0.5 transition-all duration-300 relative focus:outline-none shrink-0 ${
                    autoRenew ? 'bg-blue-500 shadow-[0_0_10px_rgba(59,130,246,0.5)]' : 'bg-zinc-700'
                  }`}
                >
                   <div className={`w-5 h-5 bg-white rounded-full shadow-md transition-transform duration-300 ${autoRenew ? 'translate-x-[20px]' : 'translate-x-[0px]'}`} />
                </button>
             </div>

             {/* Subscribe/Cancel Actions */}
             <div className="pt-1">
               {isPremiumSubscribed ? (
                 <button
                   onClick={() => {
                     setIsPremiumSubscribed(false);
                     localStorage.setItem(`x_premium_active_${artist.name}`, 'false');
                     showAppNotification("Verification Suspended. Re-subscribe to restore reach bonuses!");
                   }}
                   className="w-full bg-[#09090b] border border-red-500/20 hover:bg-red-500/5 hover:border-red-500/40 text-red-400 font-extrabold py-3 rounded-full text-xs transition-all active:scale-[99%] duration-150 cursor-pointer shadow-sm text-center block"
                 >
                   Deactivate Premium Subscription
                 </button>
               ) : (
                 <button
                   onClick={() => {
                     if (artist.stats.money >= 11) {
                       const updatedStats = { ...artist.stats, money: artist.stats.money - 11 };
                       onUpdateArtist({ ...artist, stats: updatedStats });
                       setIsPremiumSubscribed(true);
                       localStorage.setItem(`x_premium_active_${artist.name}`, 'true');
                       showAppNotification("🎉 Premium Activated! Your badges and feed visibility boosts have been restored.");
                     } else {
                       showAppNotification("❌ INSUFFICIENT FUNDS: You need at least $11.00 cash to pay the monthly Premium fee!");
                     }
                   }}
                   className="w-full bg-gradient-to-r from-blue-500 to-sky-400 hover:from-blue-600 hover:to-sky-500 text-white font-black py-3 rounded-full text-xs transition-all duration-300 shadow-[0_4px_15px_rgba(59,130,246,0.3)] active:scale-[98%] cursor-pointer text-center block uppercase tracking-wider"
                 >
                   Pay $11.00 & Re-activate Subscription
                 </button>
               )}
             </div>
          </div>

          {/* Ad Revenue Share Section */}
          <div className="p-5 rounded-2xl bg-[#09090b] border border-[#2f3336] space-y-4 text-left shadow-[inset_0_1px_1px_rgba(255,255,255,0.02)]">
             <div className="flex items-center gap-3">
                <div className="bg-emerald-500/10 text-emerald-400 p-2.5 rounded-xl border border-emerald-500/20 shrink-0">
                   <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="1" x2="12" y2="23"></line><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path></svg>
                </div>
                <div>
                   <h3 className="font-extrabold text-sm text-white font-sans">Ad Revenue Sharing</h3>
                   <p className="text-[10px] text-zinc-500 mt-0.5">Receive in-game payments of $0.35 CPM on all player-authored tweet impressions.</p>
                </div>
             </div>

             {/* Revenue share stats */}
             {(() => {
               const totalPlayerTweetViews = playerTweets.reduce((sum, t) => sum + (t.views || 0), 0);
               const estimatedAdRevenueTotal = Math.floor(totalPlayerTweetViews * 0.00035 * 100) / 100;
               const unclaimedAdRevenueShare = Math.max(0, estimatedAdRevenueTotal - claimedAdRevenue);

               return (
                 <>
                   <div className="grid grid-cols-3 gap-2 bg-black/60 p-3 rounded-xl border border-zinc-900 text-center">
                      <div className="space-y-1">
                         <p className="text-[8px] font-black tracking-wider uppercase text-zinc-500">Impressions</p>
                         <p className="font-mono font-black text-xs text-white">{formatNumber(totalPlayerTweetViews)}</p>
                      </div>
                      <div className="space-y-1 border-x border-[#2f3336]/40">
                         <p className="text-[8px] font-black tracking-wider uppercase text-zinc-500">CPM Rate</p>
                         <p className="font-mono font-black text-xs text-white">$0.35</p>
                      </div>
                      <div className="space-y-1">
                         <p className="text-[8px] font-black tracking-wider uppercase text-zinc-500">Total Yield</p>
                         <p className="font-sans font-black text-xs text-emerald-400">${estimatedAdRevenueTotal.toFixed(2)}</p>
                      </div>
                   </div>

                   <div className="flex flex-col items-stretch justify-between p-4 bg-emerald-500/[0.03] border border-emerald-500/20 rounded-xl gap-3">
                      <div className="space-y-1 text-left">
                         <div className="flex items-center gap-1.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                            <span className="text-[9px] font-extrabold text-emerald-400/90 uppercase tracking-widest block">Available Creator Payout</span>
                         </div>
                         <span className="text-2xl font-black text-emerald-400 font-mono tracking-tight block drop-shadow-[0_0_12px_rgba(16,185,129,0.25)]">
                            ${unclaimedAdRevenueShare.toFixed(2)}
                         </span>
                      </div>
                      <button
                        disabled={unclaimedAdRevenueShare <= 0 || !isPremiumSubscribed}
                        onClick={() => {
                          const gain = unclaimedAdRevenueShare;
                          const updatedStats = { ...artist.stats, money: artist.stats.money + gain };
                          onUpdateArtist({ ...artist, stats: updatedStats });
                          setClaimedAdRevenue(estimatedAdRevenueTotal);
                          localStorage.setItem(`x_premium_claimed_${artist.name}`, estimatedAdRevenueTotal.toString());
                          showAppNotification(`💸 Creator Revenue Claimed! $${gain.toFixed(2)} cash deposited into your balance.`);
                        }}
                        className="w-full bg-emerald-500 hover:bg-emerald-400 disabled:opacity-30 disabled:hover:bg-emerald-500 disabled:cursor-not-allowed text-black font-black px-5 py-3 rounded-full text-xs transition-all shadow-[0_4px_15px_rgba(16,185,129,0.25)] hover:shadow-[0_4px_22px_rgba(16,185,129,0.4)] active:scale-95 duration-150 cursor-pointer block text-center uppercase tracking-wider shrink-0"
                      >
                        Claim Payout
                      </button>
                   </div>
                </>
               );
             })()}
          </div>

          {/* Badge Customization */}
          <div className="p-4 rounded-2xl bg-[#09090b] border border-[#2f3336] space-y-3 text-left shadow-[inset_0_1px_1px_rgba(255,255,255,0.02)]">
             <div>
                <h3 className="font-extrabold text-sm text-white font-sans">Verify Identity Mark</h3>
                <p className="text-[10px] text-zinc-500 mt-1 uppercase font-bold tracking-wide">Customize your verified authority symbol</p>
             </div>

             <div className="grid grid-cols-1 gap-2">
               {[
                 { id: 'blue', label: 'Classic Blue', desc: 'Indie Creator mark' },
                 { id: 'gold', label: 'Gold Executive', desc: 'Unlocks at 150K Twitter followers', reqFollowers: 150000 },
                 { id: 'grey', label: 'Industry Gray', desc: 'Agency / Label official mark' }
               ].map((badgeOption) => {
                 const fCount = artist.stats.twitterFollowers || 0;
                 const locked = badgeOption.reqFollowers ? fCount < badgeOption.reqFollowers : false;
                 const isSelected = badgeColor === badgeOption.id;

                 return (
                   <button
                     key={badgeOption.id}
                     disabled={locked || !isPremiumSubscribed}
                     onClick={() => {
                       setBadgeColor(badgeOption.id as any);
                       localStorage.setItem(`x_premium_badge_${artist.name}`, badgeOption.id);
                       showAppNotification(`Verification Badge swapped to ${badgeOption.label}!`);
                     }}
                     className={`p-3.5 rounded-xl border text-center flex flex-col items-center justify-center gap-2 transition-all duration-300 relative outline-none select-none ${
                       isSelected && isPremiumSubscribed
                         ? 'border-blue-500 bg-blue-500/[0.04] shadow-[0_0_15px_rgba(59,130,246,0.15)]'
                         : 'border-[#2f3336] bg-zinc-950/30 hover:bg-[#151518] hover:border-zinc-800'
                     } ${locked ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer active:scale-95'}`}
                   >
                      {isSelected && isPremiumSubscribed && (
                        <div className="absolute top-2 right-2 w-2 h-2 rounded-full bg-blue-400 shadow-[0_0_8px_rgba(96,165,250,0.8)]" />
                      )}
                      
                      <div className="flex justify-center h-6 items-center">
                        {locked ? (
                          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-zinc-500"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>
                        ) : (
                          <ArtistVerifiedBadge color={badgeOption.id as any} size={22} />
                        )}
                      </div>
                      
                      <div className="space-y-0.5">
                         <span className="font-extrabold text-xs text-white block leading-tight">{badgeOption.label}</span>
                         <span className="text-[8px] text-zinc-500 font-bold block max-w-[130px] mx-auto leading-none mt-1">
                            {locked 
                              ? `Requires ${formatNumber(badgeOption.reqFollowers)} Followers` 
                              : badgeOption.desc
                            }
                         </span>
                      </div>
                   </button>
                 );
               })}
             </div>
          </div>

          {/* Exclusive perks */}
          <div className="p-5 rounded-2xl bg-[#09090b] border border-[#2f3336] space-y-4 text-left shadow-[inset_0_1px_1px_rgba(255,255,255,0.02)]">
             <h3 className="font-extrabold text-sm text-white font-sans">Active Verified Perks</h3>
             <div className="space-y-3.5">
                <div className="flex gap-3.5 items-start">
                   <div className="w-6 h-6 rounded-md bg-blue-500/10 text-blue-400 mt-0.5 shrink-0 flex items-center justify-center border border-blue-500/20">
                      <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon></svg>
                   </div>
                   <div className="space-y-0.5">
                      <span className="text-xs font-black text-white block">Priority Algorithmic Boost</span>
                      <span className="text-[10px] text-zinc-400 leading-normal block">Amplifies standard and quoted tweet organic visibility by <strong>1.25x</strong>, driving higher average engagement and cash-generating views.</span>
                   </div>
                </div>

                <div className="flex gap-3.5 items-start">
                   <div className="w-6 h-6 rounded-md bg-amber-500/10 text-amber-500 mt-0.5 shrink-0 flex items-center justify-center border border-amber-500/20">
                      <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path></svg>
                   </div>
                   <div className="space-y-0.5">
                      <span className="text-xs font-black text-white block">Extended Character Limit</span>
                      <span className="text-[10px] text-zinc-400 leading-normal block">Unlock up to <strong>10,000 characters</strong> per post. Fully support massive storytelling and high-fidelity project announcements.</span>
                   </div>
                </div>

                <div className="flex gap-3.5 items-start">
                   <div className="w-6 h-6 rounded-md bg-purple-500/10 text-purple-400 mt-0.5 shrink-0 flex items-center justify-center border border-purple-500/20">
                      <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><line x1="9" y1="9" x2="15" y2="9"></line><line x1="9" y1="13" x2="15" y2="13"></line><line x1="9" y1="17" x2="15" y2="17"></line></svg>
                   </div>
                   <div className="space-y-0.5">
                      <span className="text-xs font-black text-white block">Aesthetic Feed Experience</span>
                      <span className="text-[10px] text-zinc-400 leading-normal block">Wipes out generic, unrequested banner ads and promotions from your primary profile pages and timeline feeds.</span>
                   </div>
                </div>
             </div>
          </div>
       </div>
    </div>
  );
};
