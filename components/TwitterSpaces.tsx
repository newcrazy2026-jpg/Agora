import React, { useState, useEffect, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArtistProfile, Tweet } from '../types';
import { Icons } from '../constants';

interface TwitterSpacesProps {
  artist: ArtistProfile;
  onUpdateArtist: (updated: ArtistProfile) => void;
  badgeColor: 'blue' | 'gold' | 'grey';
  isPremiumSubscribed: boolean;
  onBack: () => void;
  showAppNotification: (text: string) => void;
}

interface FloatingEmoji {
  id: number;
  emoji: string;
  left: number;
}

interface LiveTweet {
  id: string;
  author: string;
  handle: string;
  avatar: string;
  content: string;
  timestamp: string;
}

const STATIC_AVATARS = [
  'https://pbs.twimg.com/profile_images/1666990480935059457/XZM1G72W_400x400.jpg',
  'https://pbs.twimg.com/profile_images/2067944334180204544/L3-99nnL_400x400.jpg',
  'https://pbs.twimg.com/profile_images/2028453475776929793/sRMIWVZl_400x400.jpg',
  'https://pbs.twimg.com/profile_images/2064557170335911936/hOqEZbCH_400x400.jpg',
  'https://pbs.twimg.com/profile_images/2018284599017672704/COjV2iUN_400x400.jpg',
  'https://pbs.twimg.com/profile_images/2061288506199060481/gKYcd9vS_400x400.jpg'
];

export const TwitterSpaces: React.FC<TwitterSpacesProps> = ({
  artist,
  onUpdateArtist,
  badgeColor,
  isPremiumSubscribed,
  onBack,
  showAppNotification
}) => {
  // Phase 1: 'setup', Phase 2: 'live', Phase 3: 'summary'
  const [phase, setPhase] = useState<'setup' | 'live' | 'summary'>('setup');
  
  // Setup Options
  const [spaceTitle, setSpaceTitle] = useState('Answering rumors & Teasing upcoming album track 🔥');
  const [guestSpeaker, setGuestSpeaker] = useState<'none' | 'mariah' | 'laycoded' | 'buffy'>('none');
  const [ticketPrice, setTicketPrice] = useState<number>(0); // 0 = Free, 5 = Premium Super Space ($5 to listen)
  
  // Live State
  const [secondsElapsed, setSecondsElapsed] = useState(0);
  const [listenersCount, setListenersCount] = useState(1200);
  const [peakListeners, setPeakListeners] = useState(1200);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [activeSpeechText, setActiveSpeechText] = useState('');
  const [floatingEmojis, setFloatingEmojis] = useState<FloatingEmoji[]>([]);
  const [tweets, setTweets] = useState<LiveTweet[]>([]);
  
  // Custom Speakers list
  const [speakers, setSpeakers] = useState<Array<{ name: string; handle: string; avatar: string; role: string; isMuted: boolean }>>([]);
  const [pendingRequests, setPendingRequests] = useState<Array<{ name: string; handle: string; avatar: string }>>([
    { name: 'laycoded', handle: 'laycoded', avatar: 'https://pbs.twimg.com/profile_images/2028453475776929793/sRMIWVZl_400x400.jpg' },
    { name: 'Buffys ꕤ', handle: 'buffys_stan', avatar: 'https://pbs.twimg.com/profile_images/1666990480935059457/XZM1G72W_400x400.jpg' },
    { name: 'Laya 🎀', handle: 'laya_heart', avatar: 'https://pbs.twimg.com/profile_images/2064557170335911936/hOqEZbCH_400x400.jpg' }
  ]);

  // Listener Avatars
  const listenerAvatars = useMemo(() => {
    return [
      { id: 1, avatar: 'https://pbs.twimg.com/profile_images/2067944334180204544/L3-99nnL_400x400.jpg', name: 'agora hills' },
      { id: 2, avatar: 'https://pbs.twimg.com/profile_images/2018284599017672704/COjV2iUN_400x400.jpg', name: 'poppy' },
      { id: 3, avatar: 'https://pbs.twimg.com/profile_images/2061288506199060481/gKYcd9vS_400x400.jpg', name: 'amara ꕤ' },
      { id: 4, avatar: 'https://pbs.twimg.com/profile_images/2068903289769357312/oY9_QZBx_400x400.jpg', name: 'dion' },
      { id: 5, avatar: 'https://pbs.twimg.com/profile_images/1118086791443230737/BRGz4AiW_400x400.jpg', name: 'popstans' },
      { id: 6, avatar: 'https://pbs.twimg.com/profile_images/2059261974832128000/Hnx4FJfV_400x400.jpg', name: 'lamb_legend' },
      { id: 7, avatar: 'https://i.pinimg.com/736x/56/06/c4/5606c4a3f9718e724a6d9cbd3bc82b48.jpg', name: 'pinkp' },
      { id: 8, avatar: 'https://i.pinimg.com/1200x/f5/51/2d/f5512d451f3dc45c975b9aac44d63094.jpg', name: 'sexyy_fan' }
    ];
  }, []);

  // Performance Rewards Trackers
  const [actionsPerformed, setActionsPerformed] = useState<string[]>([]);
  const [hypePoints, setHypePoints] = useState(0);

  const feedEndRef = useRef<HTMLDivElement>(null);

  // Auto Scroll the Chat Feed
  useEffect(() => {
    if (feedEndRef.current) {
      feedEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [tweets]);

  // Floating Emojis Ticker
  useEffect(() => {
    if (phase !== 'live') return;
    const interval = setInterval(() => {
      spawnFloatingEmoji();
    }, 1800);
    return () => clearInterval(interval);
  }, [phase]);

  // Listeners Counter Ticker + Time counter
  useEffect(() => {
    if (phase !== 'live') return;

    const timer = setInterval(() => {
      setSecondsElapsed((prev) => prev + 1);

      // Increment listeners count randomly based on speaker and guests
      const baseGrowth = guestSpeaker !== 'none' ? 450 : 150;
      const ranMult = Math.floor(Math.random() * baseGrowth) + 80;
      setListenersCount((prev) => {
        const next = prev + ranMult;
        if (next > peakListeners) setPeakListeners(next);
        return next;
      });

      // Periodic random reaction comments
      if (Math.random() > 0.6) {
        injectRandomReaction();
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [phase, guestSpeaker, peakListeners]);

  // Spawns floaties helper
  const spawnFloatingEmoji = (customEmoji?: string) => {
    const emojisList = ['👏', '🔥', '😭', '💀', '💯', '👑', '🦋', '❤️', '🙌', '👀'];
    const emoji = customEmoji || emojisList[Math.floor(Math.random() * emojisList.length)];
    const id = Date.now() + Math.random();
    const left = Math.floor(Math.random() * 80) + 10; // randomize placement horizontally
    setFloatingEmojis((prev) => [...prev, { id, emoji, left }]);
    setTimeout(() => {
      setFloatingEmojis((prev) => prev.filter((item) => item.id !== id));
    }, 3000); // clear after animation completes
  };

  // Inject a completely random reaction tweet
  const injectRandomReaction = () => {
    const defaultReactions = [
      "not the buffering... am I the only one experiencing this or? 😭",
      "Screaming! They are speaking so fast I can barely tweet",
      "Host crown fits perfectly 👑",
      "She really hopped on spaces to address the stans, she loves us",
      "GAGGED THEM EFFORTLESSLY",
      "Wait, are we getting snippet drops tonight or should I sleep?",
      "No backing tracks, no filters, just live vocals and spilled tea! 💅",
      "This space is currently holding the entire industry hostage 💀",
      "Chart positions are about to shake up tomorrow!"
    ];
    const authors = [
      { name: 'laycoded', handle: 'laycoded', avatar: 'https://pbs.twimg.com/profile_images/2028453475776929793/sRMIWVZl_400x400.jpg' },
      { name: 'agora hills', handle: 'agorahills_fan', avatar: 'https://pbs.twimg.com/profile_images/2067944334180204544/L3-99nnL_400x400.jpg' },
      { name: 'poppy', handle: 'poppystan', avatar: 'https://pbs.twimg.com/profile_images/2018284599017672704/COjV2iUN_400x400.jpg' },
      { name: 'Laya 🎀', handle: 'laya_heart', avatar: 'https://pbs.twimg.com/profile_images/2064557170335911936/hOqEZbCH_400x400.jpg' },
      { name: 'amara ꕤ', handle: 'amarastan', avatar: 'https://pbs.twimg.com/profile_images/2061288506199060481/gKYcd9vS_400x400.jpg' }
    ];

    const targetAuthor = authors[Math.floor(Math.random() * authors.length)];
    const text = defaultReactions[Math.floor(Math.random() * defaultReactions.length)];

    const newTweet: LiveTweet = {
      id: `live-tweet-${Date.now()}-${Math.random()}`,
      author: targetAuthor.name,
      handle: targetAuthor.handle,
      avatar: targetAuthor.avatar,
      content: text,
      timestamp: 'now'
    };

    setTweets((prev) => [...prev, newTweet]);
  };

  // Start Space Setup Handler
  const handleStartSpace = () => {
    // Populate Speaker list
    const speakerList = [
      { name: artist.name, handle: artist.name.replace(/\s+/g, '').toLowerCase(), avatar: artist.profilePic || 'https://pbs.twimg.com/profile_images/1666990480935059457/XZM1G72W_400x400.jpg', role: 'Host', isMuted: false }
    ];

    if (guestSpeaker === 'mariah') {
      speakerList.push({ name: 'Mariah Carey', handle: 'MariahCarey_MWR', avatar: 'https://pbs.twimg.com/profile_images/2059261974832128000/Hnx4FJfV_400x400.jpg', role: 'Special Guest', isMuted: false });
    } else if (guestSpeaker === 'laycoded') {
      speakerList.push({ name: 'laycoded', handle: 'laycoded', avatar: 'https://pbs.twimg.com/profile_images/2028453475776929793/sRMIWVZl_400x400.jpg', role: 'Speaker', isMuted: false });
    } else if (guestSpeaker === 'buffy') {
      speakerList.push({ name: 'Buffys ꕤ', handle: 'buffys_stan', avatar: 'https://pbs.twimg.com/profile_images/1666990480935059457/XZM1G72W_400x400.jpg', role: 'Speaker', isMuted: false });
    }

    setSpeakers(speakerList);
    setListenersCount(guestSpeaker === 'mariah' ? 12000 : 800);
    setPeakListeners(guestSpeaker === 'mariah' ? 12000 : 800);
    setPhase('live');
    setSecondsElapsed(0);
    setActionsPerformed([]);
    setHypePoints(0);

    // Initial warm-up greetings in feed
    setTweets([
      {
        id: 'init-1',
        author: 'chart data',
        handle: 'chartdata',
        avatar: 'https://pbs.twimg.com/profile_images/2059261974832128000/Hnx4FJfV_400x400.jpg',
        content: `🚨 RECORD LIVE STREAM: @${artist.name.replace(/\s+/g, '').toLowerCase()} has just launched a Live Twitter Space: "${spaceTitle}"! Tune in immediately!`,
        timestamp: 'now'
      }
    ]);
  };

  // Perform Speaking Action
  const handlePerformAction = (type: 'lyrics' | 'tea' | 'vocals' | 'bombshell') => {
    if (isSpeaking) return;
    setIsSpeaking(true);
    let speechText = '';
    let reactions: string[] = [];
    let stateRewardHype = 10;

    switch (type) {
      case 'lyrics':
        speechText = "🎤 'I built a fortress out of broken mirrors / and now you say you wanna look closer...' How's that for the bridge of track 5 guys?";
        reactions = [
          "THE PEN IS ABSOLUTE GENIUS OMG LURICS 🤯",
          "WHAT DID SHE JUST SAY?! fortress of mirrors?! SOTY IS SOTYING!",
          "Wait, this bridge is going to devastate me on Spotify, I can tell.",
          "genius! print the lyrics on a shirt right now",
          "sing it and take my money already!"
        ];
        stateRewardHype = 15;
        break;
      case 'tea':
        speechText = "☕ Let me be real: some of these rival campaigns are straight payola. We see the numbers, we see truth. We represent authentic music around here!";
        reactions = [
          "NOT YOU CALLING OUT THE BUDGET AND THE PAYOLA 💀",
          "OMGGGGG! The tea is dangerously hot! She didn't hold back single fact!",
          "The drama, I am currently shaking and screaming!",
          "PopBase is drafting a headline as we speak 😭",
          "Direct hit to the opposition! We stan transparent icon!"
        ];
        stateRewardHype = 25;
        break;
      case 'vocals':
        speechText = "🎵 ~*Whistle note simulation*~ Ahhhhhhhh! Singing acapella just to remind everyone in the back what a real vocalist sounds like!";
        reactions = [
          "HER VOCAL CORDS ARE MADE OF PLATINUM AND GOLD ⭐",
          "THE HIGHEST WHISTLE NOTE CLEARING THE CEILINGS! 😭😭",
          "Mariah Carey is smiling right now, that was pure angelic perfection",
          "Pitchfork review rating is going up by +1.5 points for this single acapella alone",
          "SHE IS EATING THE INDUSTRY WHO NEEDS AUTO-TUNE???"
        ];
        stateRewardHype = 20;
        break;
      case 'bombshell':
        speechText = "📣 OFFICIAL REVEAL: My brand new record drops this Friday at midnight! And yes, a mega surprise co-sign guest is featured!";
        reactions = [
          "THE WORLD IS STOPPING. FRIDAY AT MIDNIGHT 😭😭😭😭",
          "An actual internet-breaking bombshell dropped just now!",
          "This Friday?! I am clearing my schedule, canceling classes, preparing streams!",
          "CHARTS ARE SINKING FOR OTHER ARTISTS Friday is closed LOL",
          "LETS GOOO! Pre-saving as we speak!"
        ];
        stateRewardHype = 30;
        break;
    }

    setActiveSpeechText(speechText);
    setActionsPerformed((prev) => [...prev, type]);
    setHypePoints((prev) => prev + stateRewardHype);

    // Spawn many emojis
    let burstCount = 0;
    const interval = setInterval(() => {
      spawnFloatingEmoji();
      burstCount++;
      if (burstCount > 6) clearInterval(interval);
    }, 200);

    // Boost listeners significantly due to big announcement or action
    setListenersCount((prev) => prev + Math.floor(Math.random() * 2500) + 1500);

    // Delayed injection of reactions to resemble real chat typing
    setTimeout(() => {
      reactions.forEach((r, idx) => {
        setTimeout(() => {
          const authorIndex = idx % STATIC_AVATARS.length;
          const handles = ['laya_heart', 'agorahills_fan', 'laycoded', 'buffys_stan', 'poppystan', 'amarastan'];
          const names = ['Laya 🎀', 'agora hills', 'laycoded', 'Buffys ꕤ', 'poppy', 'amara ꕤ'];
          
          setTweets((prev) => [
            ...prev,
            {
              id: `reaction-${Date.now()}-${idx}`,
              author: names[authorIndex],
              handle: handles[authorIndex],
              avatar: STATIC_AVATARS[authorIndex],
              content: r,
              timestamp: 'now'
            }
          ]);
        }, idx * 400);
      });
      
      setIsSpeaking(false);
      setActiveSpeechText('');
    }, 4000);
  };

  // Answer Fan selected request
  const handleAnswerFanRequest = (fan: { name: string; handle: string; avatar: string }) => {
    if (isSpeaking) return;
    setIsSpeaking(true);
    
    // Choose a custom, hilarious question and answer
    const questions = [
      "Is the new track a ballad or high energy club anthem?",
      "How do you process the intense social media pressure from haters?",
      "Can we expect a world stadium tour accompanying this next drops?"
    ];
    const chosenQuestion = questions[Math.floor(Math.random() * questions.length)];
    
    setActiveSpeechText(`🎙️ Live Q&A with @${fan.handle}! Fan Question: "${chosenQuestion}" — My Answer: "We are bringing high-energy tracks and a spectacular world stadium tour very soon!"`);
    setActionsPerformed((prev) => [...prev, `question-${fan.handle}`]);
    setHypePoints((prev) => prev + 15);

    // Boost listeners
    setListenersCount((prev) => prev + Math.floor(Math.random() * 1500) + 800);

    // Spawn hearts emojis of loyalty
    let burstCount = 0;
    const interval = setInterval(() => {
      spawnFloatingEmoji('❤️');
      burstCount++;
      if (burstCount > 5) clearInterval(interval);
    }, 200);

    setTimeout(() => {
      setTweets((prev) => [
        ...prev,
        {
          id: `fan-reply-${Date.now()}`,
          author: fan.name,
          handle: fan.handle,
          avatar: fan.avatar,
          content: "OMG SHE ANSWERED ME DIRECTLY! MY SOUL LISTENING LIFE IS OFFIALLY COMPLETE!!! 😭😭😭😭❤️🏆",
          timestamp: 'now'
        },
        {
          id: `fan-reply-stans-${Date.now()}`,
          author: 'poppy',
          handle: 'poppystan',
          avatar: 'https://pbs.twimg.com/profile_images/2018284599017672704/COjV2iUN_400x400.jpg',
          content: "not laycoded getting exclusive interview space treatment, im so jealous but happy for you bestie!",
          timestamp: 'now'
        }
      ]);
      
      // Remove from pending
      setPendingRequests((prev) => prev.filter((r) => r.handle !== fan.handle));
      setIsSpeaking(false);
      setActiveSpeechText('');
    }, 4500);
  };

  // Promote a Fan request to Speaker Stage
  const handleApproveSpeaker = (fan: { name: string; handle: string; avatar: string }) => {
    if (speakers.some((s) => s.handle === fan.handle)) return;
    
    setSpeakers((prev) => [
      ...prev,
      { name: fan.name, handle: fan.handle, avatar: fan.avatar, role: 'Speaker', isMuted: false }
    ]);
    
    // Remove from pending list
    setPendingRequests((prev) => prev.filter((r) => r.handle !== fan.handle));
    
    // Alert notify stans
    showAppNotification(`${fan.name} is now on the Speaker Stage!`);

    // Stan reaction
    const fanQuotes = [
      "OMG HELLO CO-HOSTS! I cannot believe I am on the stage with royalty! 🎙️💅",
      "HI EVERYONE! Stream the lead single, please, we need the Spotify global top 10 position!",
      "STREAMS ARE UP! Thank you so much for bringing me up on stage!"
    ];
    
    setTimeout(() => {
      setTweets((prev) => [
        ...prev,
        {
          id: `speaker-join-${Date.now()}`,
          author: fan.name,
          handle: fan.handle,
          avatar: fan.avatar,
          content: fanQuotes[Math.floor(Math.random() * fanQuotes.length)],
          timestamp: 'now'
        }
      ]);
      spawnFloatingEmoji('👑');
    }, 1000);
  };

  // End Twitter Space & Calculate stats
  const handleEndSpace = () => {
    setPhase('summary');
  };

  // final actual commit of rewards to state
  const handlePublishRecap = () => {
    // Generate rewards based on Hype level and Peak listeners
    const calculatedFansGain = Math.floor(peakListeners * 0.12) + (hypePoints * 180);
    const calculatedFollowersGain = Math.floor(peakListeners * 0.18) + (hypePoints * 250);
    const audioTipsTipGain = ticketPrice > 0 ? Math.floor(peakListeners * (ticketPrice * 0.015)) : Math.floor(hypePoints * 6);

    const updatedStats = {
      ...artist.stats,
      followers: artist.stats.followers + calculatedFansGain,
      twitterFollowers: (artist.stats.twitterFollowers || 0) + calculatedFollowersGain,
      money: (artist.stats.money || 0) + audioTipsTipGain
    };

    // Insert a formal tweet on their timeline about this Space event
    const postDateStr = 'Just now';
    const recapTweet: Tweet = {
      id: `spaces-recap-${Date.now()}`,
      authorName: 'chart data',
      authorHandle: 'chartdata',
      authorAvatar: 'https://pbs.twimg.com/profile_images/2059261974832128000/Hnx4FJfV_400x400.jpg',
      content: `📊 @${artist.name.replace(/\s+/g, '').toLowerCase()}'s Twitter Space "${spaceTitle}" peaked at an impressive ${(peakListeners).toLocaleString()} concurrent listeners! Gaining outstanding viral hype worldwide! ✨🎙️`,
      timestamp: postDateStr,
      likes: Math.floor(peakListeners * 0.15) + 400,
      retweets: Math.floor(peakListeners * 0.03) + 80,
      replies: Math.floor(peakListeners * 0.01) + 20,
      views: peakListeners * 4,
      isVerified: true,
      postedDay: (artist.currentYear * 365) + (artist.currentMonth * 30) + artist.currentDay
    };

    const updatedTweets = [recapTweet, ...artist.tweets];

    onUpdateArtist({
      ...artist,
      stats: updatedStats,
      tweets: updatedTweets
    });

    showAppNotification(`Recap published! Gained +${calculatedFansGain.toLocaleString()} fans & +${calculatedFollowersGain.toLocaleString()} twitter followers!`);
    onBack();
  };

  // Calculate rating & stats for display before committing
  const calculatedFansGain = Math.floor(peakListeners * 0.12) + (hypePoints * 180);
  const calculatedFollowersGain = Math.floor(peakListeners * 0.18) + (hypePoints * 250);
  const audioTipsTipGain = ticketPrice > 0 ? Math.floor(peakListeners * (ticketPrice * 0.015)) : Math.floor(hypePoints * 6);

  const getHypeText = () => {
    if (hypePoints >= 70) return '🔥 WORLDWIDE TRENDING #1';
    if (hypePoints >= 40) return '📈 VIRAL TOP INDUSTRY TRAFFIC';
    if (hypePoints >= 20) return '✨ ACTIVE STAN DEBATE';
    return '💬 STANDARD SOCIAL CHAT';
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-zinc-950 overflow-hidden text-neutral-100">
      
      {/* HEADER BAR */}
      <div className="px-4 py-3 bg-black/60 backdrop-blur-md sticky top-0 z-30 border-b border-zinc-900 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button onClick={onBack} className="p-1.5 hover:bg-zinc-900 rounded-full transition-colors text-zinc-400 hover:text-white">
            <Icons.ArrowLeft size={20} />
          </button>
          <div>
            <h3 className="font-extrabold text-lg text-white flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-500 animate-pulse inline-block"></span>
              Twitter Spaces
            </h3>
            <p className="text-xs text-zinc-500">Live Audio Simulation Suite</p>
          </div>
        </div>

        {phase === 'live' && (
          <div className="flex items-center gap-2 bg-purple-950/40 border border-purple-500/30 px-3 py-1 rounded-full text-xs font-black tracking-wider text-purple-400">
            <span className="w-2 h-2 rounded-full bg-red-500 animate-ping"></span>
            <span>LIVE</span>
            <span className="text-white fill-none font-mono font-medium ml-2">
              {Math.floor(secondsElapsed / 60)}:{(secondsElapsed % 60).toString().padStart(2, '0')}
            </span>
          </div>
        )}
      </div>

      {/* PHASE 1: SETUP SCREEN */}
      {phase === 'setup' && (
        <div className="flex-1 overflow-y-auto p-3.5 space-y-4 custom-scroll">
          
          {/* Welcome Banner */}
          <div className="relative overflow-hidden bg-gradient-to-r from-purple-900 via-indigo-950 to-black p-4 rounded-2xl border border-purple-500/20 shadow-2xl space-y-3">
            <div className="absolute top-0 right-0 w-40 h-40 bg-purple-500/10 rounded-full blur-3xl" />

            <div className="text-[10px] font-black uppercase text-purple-400 tracking-[0.2em] flex items-center gap-2 flex-wrap">
              <span className="p-1 px-2 bg-purple-400/10 border border-purple-400/20 rounded font-mono">📡 HOST PANEL</span>
              <span>LIVE UTILITY</span>
            </div>

            <h1 className="text-lg font-black text-transparent bg-clip-text bg-gradient-to-r from-white via-neutral-100 to-purple-300 leading-tight">
              Host a Simulated Live Twitter Space 🎙️
            </h1>

            <p className="text-xs text-zinc-300 font-sans leading-relaxed">
              Launch a live chat with guest co-hosts or fan speakers. Drop teasers, spill drama receipts, showcase vocals, or celebrate a drop!
            </p>
          </div>

          {/* Form Fields container */}
          <div className="bg-zinc-900/40 border border-zinc-800 rounded-2xl p-4 space-y-4">
            
            {/* Title / Topic input */}
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest block">Topic of your live Space</label>
              <input
                type="text"
                value={spaceTitle}
                onChange={(e) => setSpaceTitle(e.target.value)}
                maxLength={80}
                className="w-full bg-zinc-950/80 border border-zinc-800 focus:border-purple-500 rounded-xl px-3.5 py-2.5 outline-none text-xs text-white focus:ring-1 focus:ring-purple-500/20 transition-all placeholder:text-zinc-600 block"
                placeholder="e.g. Teasing track 5 lyrics & addressing allegations..."
              />
              <div className="text-[10px] text-zinc-500 text-right">{spaceTitle.length}/80 characters</div>
            </div>

            {/* Topic presets */}
            <div className="space-y-2">
              <span className="text-[10px] font-extrabold text-zinc-500 uppercase tracking-widest block">Trending presets:</span>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { title: "Dropping exclusive lyrical snippets & track leaks 📝", label: "Lyric Snip" },
                  { title: "Addressing dating rumors & industry payola drama! ☕", label: "Address Drama" },
                  { title: "Vocals tutorial, acapella runs & whistlenotes! 🎤", label: "Vocal Show" },
                  { title: "Album Midnight Release Celebration Party! 🎉", label: "Album Party" }
                ].map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => setSpaceTitle(item.title)}
                    className="p-2 text-left bg-zinc-950 hover:bg-purple-950/20 border border-zinc-900 hover:border-purple-500/30 rounded-xl text-[11px] text-zinc-300 hover:text-white transition-all truncate"
                  >
                    {item.label}: <span className="text-zinc-500 block text-[9px] truncate mt-0.5">{item.title}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Option 2: Guest Speaker selection */}
            <div className="space-y-2.5 pt-2">
              <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest block">Invite a Special Guest Co-Host</label>
              <div className="grid grid-cols-1 gap-2">
                {[
                  { id: 'none', name: 'Host Solo (Focus on you)', desc: '1.0x listeners boost', icon: '👤' },
                  { id: 'mariah', name: 'Mariah Carey (Vocal Queen) 🦋', desc: '12.0x starter listeners boost!', icon: '💅' },
                  { id: 'laycoded', name: 'laycoded (Sassy Power Stan) 👑', desc: '+15 Hype boost bonus', icon: '✨' },
                  { id: 'buffy', name: 'Buffys ꕤ (Hype/Chaotic Hype)', desc: '+10 Hype points starter', icon: '🔥' }
                ].map((item) => {
                  const isSelected = guestSpeaker === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setGuestSpeaker(item.id as any)}
                      className={`p-3 rounded-2xl border text-left flex items-center gap-3 transition-all ${
                        isSelected 
                          ? 'border-purple-500 bg-purple-500/10 text-white shadow-lg shadow-purple-500/5' 
                          : 'border-zinc-800 bg-zinc-950/60 hover:border-zinc-700 text-zinc-300'
                      }`}
                    >
                      <div className="text-xl shrink-0">{item.icon}</div>
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-bold truncate leading-snug">{item.name}</div>
                        <div className="text-[10px] text-zinc-500 font-semibold leading-snug mt-0.5">{item.desc}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Ticket Option: ticketed spaces premium monetization */}
            <div className="space-y-2 pt-2 border-t border-zinc-800/80">
              <div className="flex flex-col gap-2.5">
                <div>
                  <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest block">Super Ticketed Space</label>
                  <p className="text-[10px] text-zinc-500">Charge stans cash tickets for premium tips.</p>
                </div>
                <div className="grid grid-cols-3 gap-1.5 bg-zinc-950 p-1 rounded-xl border border-zinc-800">
                  {[0, 2, 5].map((price) => (
                    <button
                      key={price}
                      type="button"
                      onClick={() => setTicketPrice(price)}
                      className={`py-1.5 text-xs font-black rounded-lg transition-colors ${
                        ticketPrice === price 
                          ? 'bg-purple-600 text-white' 
                          : 'text-zinc-500 hover:text-zinc-300'
                      }`}
                    >
                      {price === 0 ? 'Free' : `$${price}`}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Launch Action Button */}
            <button
              onClick={handleStartSpace}
              className="w-full bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-black py-3.5 rounded-2xl text-sm transition-all shadow-xl hover:shadow-purple-500/10 flex items-center justify-center gap-2 mt-2"
            >
              <Icons.Radio size={18} className="animate-pulse" />
              <span>🎙️ Go Live immediately</span>
            </button>
          </div>
        </div>
      )}

      {/* PHASE 2: ACTIVE LIVE SPACE PANEL */}
      {phase === 'live' && (
        <div className="flex-1 flex flex-col min-h-0 bg-neutral-950 relative overflow-hidden">
          
          {/* Ambient Glowing Background Layer */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[350px] h-[350px] bg-gradient-to-br from-indigo-500/10 to-purple-500/10 rounded-full blur-[80px] pointer-events-none z-0" />

          {/* Floating Emoji Reaction Display Container */}
          <div className="absolute inset-x-0 bottom-[320px] top-[140px] pointer-events-none overflow-hidden z-10">
            <AnimatePresence>
              {floatingEmojis.map((e) => (
                <motion.div
                  key={e.id}
                  initial={{ y: 220, opacity: 0, scale: 0.3 }}
                  animate={{ y: 0, opacity: [0, 1, 1, 0], scale: [0.3, 1.3, 1, 0.7] }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 2.8, ease: 'easeOut' }}
                  style={{ left: `${e.left}%` }}
                  className="absolute text-5xl select-none"
                >
                  {e.emoji}
                </motion.div>
              ))}
            </AnimatePresence>
          </div>

          {/* Core Broadcast Audio Visual Top section */}
          <div className="p-4 pt-5 space-y-4 z-10 shrink-0 border-b border-zinc-900/80 bg-zinc-950/40">
            
            {/* Title / Topic Card */}
            <div className="text-center space-y-1 mb-2">
              <div className="text-[11px] text-purple-400 font-extrabold uppercase tracking-[0.25em] flex items-center justify-center gap-1.5">
                <span className="w-1.5 h-1.5 bg-purple-500 rounded-full animate-ping"></span>
                <span>Broadcasting Live Space</span>
              </div>
              <h2 className="text-lg font-black text-white italic leading-tight px-6 select-text">
                "{spaceTitle}"
              </h2>
              <div className="text-sm font-black text-zinc-400 font-mono flex items-center justify-center gap-1.5 mt-1.5">
                <Icons.Users size={16} className="text-purple-400" />
                <span className="text-purple-300 font-bold">{(listenersCount).toLocaleString()}</span>
                <span className="text-[10px] text-zinc-500 uppercase tracking-widest font-normal">Active Listeners</span>
              </div>
            </div>

            {/* SPEAKERS GRID LAYOUT */}
            <div className="flex flex-wrap items-center justify-center gap-6 py-2">
              {speakers.map((spk) => {
                const isActiveSpeakerTalking = spk.role === 'Host' ? isSpeaking : (Math.random() > 0.6 && !isSpeaking);
                return (
                  <div key={spk.handle} className="text-center relative flex flex-col items-center select-none group">
                    
                    {/* Pulsing speech circle ring */}
                    <div className="relative">
                      <div className={`w-20 h-20 rounded-full bg-zinc-900 flex items-center justify-center overflow-hidden border-2 relative transition-all ${
                        isActiveSpeakerTalking 
                          ? 'border-purple-500 shadow-lg shadow-purple-500/20 scale-105' 
                          : 'border-zinc-800'
                      }`}>
                        {spk.avatar ? (
                          <img src={spk.avatar} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center bg-zinc-800 font-black text-white text-xl">
                            {spk.name[0]}
                          </div>
                        )}

                        {/* Mute Overlay or sound levels indicator */}
                        {isActiveSpeakerTalking && (
                          <div className="absolute bottom-1 right-1 bg-purple-600 border border-black p-1 rounded-full text-[10px] text-white">
                            🎙️
                          </div>
                        )}
                      </div>

                      {/* Role Label */}
                      <span className="absolute -top-1.5 left-1/2 -translate-x-1/2 px-2 py-0.5 bg-purple-950 border border-purple-500/30 text-[8px] font-black tracking-widest rounded-full text-purple-400 shadow uppercase">
                        {spk.role === 'Host' ? '👑 Host' : spk.role}
                      </span>
                    </div>

                    <div className="font-bold text-xs text-white flex items-center gap-1 mt-2.5 truncate max-w-[120px]">
                      {spk.name}
                      {spk.role === 'Host' && isPremiumSubscribed && (
                        <span className="text-purple-400">⚡</span>
                      )}
                    </div>
                    <span className="text-[10px] text-zinc-500">@{spk.handle}</span>

                    {/* Active waveform helper bar animation */}
                    {isActiveSpeakerTalking && (
                      <div className="flex items-center gap-0.5 h-3 mt-1.5">
                        {Array.from({ length: 5 }).map((_, waveIdx) => (
                          <div 
                            key={waveIdx} 
                            style={{ animationDelay: `${waveIdx * 0.15}s` }}
                            className="w-0.5 bg-purple-500 rounded-full h-full animate-[bounce_0.8s_infinite]" 
                          />
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Active speaking output quote text bubble */}
            {isSpeaking && (
              <div className="mx-auto max-w-[480px] bg-purple-950/30 border border-purple-500/20 rounded-2xl p-3 text-center my-1 select-text">
                <div className="text-[8px] font-black uppercase text-purple-400 tracking-widest mb-1">📢 Speaking Live</div>
                <p className="text-xs text-purple-100 font-medium italic select-text">
                  "{activeSpeechText}"
                </p>
              </div>
            )}
          </div>

          {/* LOWER BODY: STACKED FOR MOBILE (CHAT FEED + ACTION PANEL) */}
          <div className="flex-1 min-h-0 flex flex-col divide-y divide-zinc-900 z-10 bg-neutral-950/20 overflow-y-auto custom-scroll">
            
            {/* SECTION A: REALTIME STAN COMMENT TWEETS */}
            <div className="flex flex-col min-h-[220px] max-h-[260px] select-text">
              <div className="p-2.5 bg-zinc-950/40 border-b border-zinc-900 flex items-center justify-between sticky top-0 shrink-0">
                <span className="text-[10px] font-black uppercase text-zinc-400 tracking-wider">📡 Live Audience Feed</span>
                <span className="text-[9px] text-zinc-500 italic">Self-updating...</span>
              </div>

              {/* Chat items scrolling layout */}
              <div className="flex-1 overflow-y-auto p-3 space-y-2 custom-scroll">
                <AnimatePresence>
                  {tweets.map((t) => (
                    <motion.div
                      key={t.id}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      className="p-2.5 bg-zinc-900/20 border border-zinc-950/80 rounded-xl space-y-1 shadow-sm hover:bg-zinc-900/30 transition-all text-xs"
                    >
                      <div className="flex items-center gap-2">
                        <img src={t.avatar} className="w-5 h-5 rounded-full object-cover shrink-0" />
                        <span className="font-bold text-white leading-none truncate">{t.author}</span>
                        <span className="text-zinc-500 leading-none truncate">@{t.handle} • {t.timestamp}</span>
                      </div>
                      <p className="text-zinc-300 font-sans leading-relaxed select-text">
                        {t.content}
                      </p>
                    </motion.div>
                  ))}
                </AnimatePresence>
                <div ref={feedEndRef} />
              </div>
            </div>

            {/* SECTION B: ACTIONS & MODERATION */}
            <div className="flex flex-col divide-y divide-zinc-900">
              
              {/* Talking points selector triggers */}
              <div className="p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-black uppercase text-zinc-400 tracking-wider">🎙️ Broadcast Talking Points</span>
                  <span className="text-[10px] text-green-400 font-extrabold">{hypePoints} Hype Points</span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {[
                    { id: 'lyrics', label: 'Tease Lyric Snippet 📝', type: 'lyrics', disabled: actionsPerformed.includes('lyrics'), desc: 'Reveal bridge details' },
                    { id: 'tea', label: 'Spill Juicy Tea ☕', type: 'tea', disabled: actionsPerformed.includes('tea'), desc: 'Rival labels drama' },
                    { id: 'vocals', label: 'Live Acapella 🎤', type: 'vocals', disabled: actionsPerformed.includes('vocals'), desc: 'Vocal cords check' },
                    { id: 'bombshell', label: 'Bombshell Release 📣', type: 'bombshell', disabled: actionsPerformed.includes('bombshell'), desc: 'Announcement Friday' }
                  ].map((act) => (
                    <button
                      key={act.id}
                      type="button"
                      disabled={act.disabled || isSpeaking}
                      onClick={() => handlePerformAction(act.id as any)}
                      className={`p-3 rounded-2xl border text-left flex flex-col justify-between transition-all select-none ${
                        act.disabled 
                          ? 'bg-zinc-900/20 border-zinc-900 text-zinc-600 cursor-not-allowed opacity-50' 
                          : isSpeaking 
                          ? 'border-zinc-800 bg-zinc-950 text-zinc-500 cursor-not-allowed'
                          : 'border-purple-950 bg-purple-950/10 hover:bg-purple-950/30 hover:border-purple-500 font-semibold text-white'
                      }`}
                    >
                      <div className="text-xs font-bold leading-none">{act.label}</div>
                      <div className="text-[9px] text-zinc-500 font-normal mt-1 leading-tight">{act.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Moderation Stage Request Q & approve list */}
              <div className="p-4 space-y-3">
                <span className="text-[10px] font-black uppercase text-zinc-400 tracking-wider block">🙋 Fan Voice Requests ({pendingRequests.length})</span>
                
                {pendingRequests.length === 0 ? (
                  <p className="text-[10px] text-zinc-600 italic">No pending requests to speak in queue currently.</p>
                ) : (
                  <div className="space-y-2">
                    {pendingRequests.map((req) => (
                      <div key={req.handle} className="flex items-center justify-between p-2.5 bg-zinc-900/20 rounded-xl border border-zinc-900/60 text-xs">
                        <div className="flex items-center gap-2 min-w-0">
                          <img src={req.avatar} className="w-5 h-5 rounded-full object-cover shrink-0" />
                          <div className="truncate">
                            <span className="font-bold text-white block truncate leading-tight">{req.name}</span>
                            <span className="text-[9px] text-zinc-500 leading-none">@{req.handle} asking to speak</span>
                          </div>
                        </div>
                        <div className="flex gap-1.5 shrink-0">
                          <button
                            type="button"
                            disabled={isSpeaking}
                            onClick={() => handleAnswerFanRequest(req)}
                            className="bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-400 font-extrabold px-2.5 py-1 rounded-lg text-[9px] uppercase tracking-wider select-none transition-colors"
                          >
                            Answer Q
                          </button>
                          <button
                            type="button"
                            onClick={() => handleApproveSpeaker(req)}
                            className="bg-purple-600 hover:bg-purple-500 text-white font-extrabold px-2.5 py-1 rounded-lg text-[9px] uppercase tracking-wider select-none transition-all"
                          >
                            Approve
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* End / Wrap section */}
              <div className="p-4 pt-6 mt-auto">
                <button
                  type="button"
                  onClick={handleEndSpace}
                  className="w-full py-3 bg-red-950/20 border border-red-500/30 hover:bg-red-500 hover:text-white text-red-400 rounded-xl text-xs font-black tracking-wider uppercase select-none transition-all"
                >
                  🛑 Collapse & End Space Session
                </button>
              </div>

            </div>
          </div>
        </div>
      )}

      {/* PHASE 3: SUMMARY SCREEN */}
      {phase === 'summary' && (
        <div className="flex-1 overflow-y-auto p-4 space-y-6 custom-scroll select-text">
          
          <div className="bg-gradient-to-br from-purple-900 via-zinc-950 to-black p-6 rounded-3xl border border-purple-500/20 shadow-2xl space-y-5 text-center">
            
            <div className="w-12 h-12 bg-purple-600/10 border border-purple-500/20 rounded-2xl flex items-center justify-center text-3xl mx-auto mb-2 animate-bounce">
              🎙️
            </div>

            <h1 className="text-2xl font-black text-white italic">Space Session Completed!</h1>
            <p className="text-xs text-zinc-400 max-w-[360px] mx-auto">
              Your simulated broadcasting session generated tremendous organic fan interest on Twitter timeline!
            </p>

            {/* Stat Counters details list */}
            <div className="grid grid-cols-2 gap-3 max-w-[420px] mx-auto pt-2">
              <div className="p-3.5 bg-zinc-950/80 border border-zinc-900 rounded-2xl">
                <div className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest leading-none">Peak Listeners</div>
                <div className="text-xl font-black text-purple-400 mt-1 font-mono">{(peakListeners).toLocaleString()}</div>
              </div>
              <div className="p-3.5 bg-zinc-950/80 border border-zinc-900 rounded-2xl">
                <div className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest leading-none">Hype Level</div>
                <div className="text-xs font-black text-rose-400 mt-2 truncate tracking-tight">{getHypeText()}</div>
              </div>
            </div>

            {/* Awards section box */}
            <div className="bg-zinc-950/60 border border-zinc-900 rounded-2xl p-4 max-w-[420px] mx-auto space-y-3">
              <span className="text-[9px] font-extrabold text-[#1d9bf0] uppercase tracking-widest block">🎉 Earned Performance Bonus stats:</span>
              
              <div className="grid grid-cols-3 gap-2">
                <div className="text-center">
                  <span className="text-[8px] font-bold text-zinc-500 uppercase">Fans</span>
                  <p className="text-xs font-black text-emerald-400 mt-0.5 leading-none font-mono">+{calculatedFansGain.toLocaleString()}</p>
                </div>
                <div className="text-center border-x border-zinc-900">
                  <span className="text-[8px] font-bold text-zinc-500 uppercase">Followers</span>
                  <p className="text-xs font-black text-blue-400 mt-0.5 leading-none font-mono">+{calculatedFollowersGain.toLocaleString()}</p>
                </div>
                <div className="text-center">
                  <span className="text-[8px] font-bold text-zinc-500 uppercase">Cash Tips</span>
                  <p className="text-xs font-black text-amber-500 mt-0.5 leading-none font-mono">+${audioTipsTipGain}</p>
                </div>
              </div>
            </div>

            {/* Action Recaps publish to Timeline */}
            <button
              onClick={handlePublishRecap}
              className="w-full max-w-[420px] mx-auto bg-gradient-to-r from-[#1d9bf0] to-blue-600 hover:from-blue-500 text-white font-black py-3.5 rounded-2xl text-xs uppercase tracking-wider shadow-lg transition-all flex items-center justify-center gap-2"
            >
              <Icons.Twitter size={14} />
              <span>Share Space Recap Tweet & Claim stats</span>
            </button>
            
          </div>
          
        </div>
      )}

    </div>
  );
};
