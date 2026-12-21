
import React, { useState, useRef, useMemo, useEffect } from 'react';
import { Play, Pause, Volume2, VolumeX } from 'lucide-react';
import { ArtistProfile, Tweet, Song, ReleaseType, ChartCollageData, ChartCollageItem, FemaleRapLeadDebutCardData, deduplicateTweets } from '../types';
import { Icons, MONTHS, POP_BASE_AVATAR, CHART_DATA_AVATAR, POP_CRAVE_AVATAR, TOURING_DATA_AVATAR, US_RADIO_UPDATER_AVATAR, MEDIABASE_POP_AVATAR } from '../constants';
import { XPremiumHub } from './XPremiumHub';
import { TwitterSpaces } from './TwitterSpaces';
import { generateAIComments } from '../src/services/geminiService';
import { MerchMockup } from './merch/MerchMockup';
import { FestivalPoster } from './FestivalPoster';

interface TwitterAppProps {
  artist: ArtistProfile;
  onUpdateArtist: (updated: ArtistProfile) => void;
  onBack: () => void;
}

const formatNumber = (num: number | undefined) => {
  const val = num || 0;
  if (val >= 1000000000) return (val / 1000000000).toFixed(1).replace(/\.0$/, '') + 'B';
  if (val >= 1000000) return (val / 1000000).toFixed(1).replace(/\.0$/, '') + 'M';
  if (val >= 1000) return (val / 1000).toFixed(1) + 'K';
  return val.toLocaleString();
};

const isMediaLogo = (src: string, tweetId?: string, tweetContent?: string): boolean => {
  if (!src) return false;
  const s = src.toLowerCase();
  if (
    s.includes('offers.applemusic.apple') ||
    s.includes('wallpapercave') ||
    s.includes('koreaboo') ||
    s.includes('u1vihmqmlozs4icwrl7apwhae5') ||
    s.includes('hghbw0cxaaaqm-') ||
    s.includes('c2247963b08109884dbb50b331d935c1') ||
    s.includes('capitol-inverse') ||
    s.includes('lyr6c95vflypq0zmsy6wdahaha') ||
    s.includes('4a00dfe7b5da84a940649ba94ea40b21') ||
    s.includes('hagbmmsauaasa9k') ||
    s.includes('pressablecdn') ||
    s.includes('billboard-music-awards') ||
    s.includes('y30lnvfyiwpll0brzpoabahaha') ||
    s.includes('iheartmedia') ||
    s.includes('_hpgwa76vejthcdrxhmfuqaaaa') ||
    s.includes('8888bab48e09dcb893b9addc4bb13bfb') ||
    s.includes('mama-awards') ||
    s.includes('1358813_720') ||
    s.includes('totbarcelona') ||
    s.includes('event-logos') ||
    s.includes('wp-content/uploads') ||
    s.includes('logo') ||
    s.includes('svg')
  ) {
    return true;
  }
  if (tweetId && (tweetId.includes('booking') || tweetId.includes('talk-show') || tweetId.includes('pop-base-booking'))) {
    return true;
  }
  return false;
};

export const isVideoMedia = (src: string | null | undefined): boolean => {
  if (!src || typeof src !== 'string') return false;
  const s = src.toLowerCase().trim();
  if (s.startsWith('data:video/')) return true;
  if (s.startsWith('blob:') && (s.includes('video') || !s.includes('image'))) return true;
  if (s.startsWith('video:')) return true;
  if (s.startsWith('chart-video:')) return true;
  const clean = s.split('?')[0].split('#')[0];
  return clean.endsWith('.mp4') || clean.endsWith('.webm') || clean.endsWith('.mov') || clean.endsWith('.ogg') || clean.endsWith('.m4v');
};

const TweetVideoPlayer: React.FC<{
  src: string;
  className?: string;
  tweetContent?: string;
}> = ({ src, className = "w-full h-full object-cover", tweetContent }) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [isMuted, setIsMuted] = useState<boolean>(true);
  const [hasError, setHasError] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [duration, setDuration] = useState<number>(0);
  const [currentTime, setCurrentTime] = useState<number>(0);

  const togglePlay = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!videoRef.current) return;
    if (isPlaying) {
      videoRef.current.pause();
      setIsPlaying(false);
    } else {
      videoRef.current.play().then(() => setIsPlaying(true)).catch(() => {});
    }
  };

  const toggleMute = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!videoRef.current) return;
    const nextMuted = !isMuted;
    videoRef.current.muted = nextMuted;
    setIsMuted(nextMuted);
  };

  const handleTimeUpdate = () => {
    if (!videoRef.current) return;
    const cur = videoRef.current.currentTime;
    const dur = videoRef.current.duration || 0;
    setCurrentTime(cur);
    if (dur > 0) {
      setProgress((cur / dur) * 100);
      setDuration(dur);
    }
  };

  const handleSeek = (e: React.MouseEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (!videoRef.current || !duration) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const pos = (e.clientX - rect.left) / rect.width;
    videoRef.current.currentTime = Math.max(0, Math.min(duration, pos * duration));
  };

  const formatTime = (secs: number) => {
    if (isNaN(secs)) return '0:00';
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  if (hasError) {
    return (
      <div className="w-full aspect-[16/9] bg-zinc-950 flex flex-col items-center justify-center p-6 text-center border border-zinc-800 rounded-xl">
        <div className="w-12 h-12 rounded-full bg-red-500/10 border border-red-500/20 text-red-400 flex items-center justify-center mb-2">
          <Icons.Play size={20} className="ml-0.5" />
        </div>
        <p className="text-white text-xs font-bold uppercase tracking-wider mb-1">Chart Trajectory Video</p>
        <p className="text-zinc-400 text-[11px] max-w-xs mb-3">Video ready. Click to reload or view trajectory playback.</p>
        <button
          type="button"
          onClick={() => {
            setHasError(false);
            if (videoRef.current) {
              videoRef.current.load();
              videoRef.current.play().catch(() => {});
            }
          }}
          className="px-3 py-1.5 rounded-full bg-white text-black text-xs font-black hover:bg-zinc-200 transition-colors cursor-pointer"
        >
          Replay Video
        </button>
      </div>
    );
  }

  return (
    <div 
      className="relative w-full h-full min-h-[220px] max-h-[500px] bg-black group overflow-hidden select-none cursor-pointer flex items-center justify-center"
      onClick={togglePlay}
    >
      <video
        ref={videoRef}
        src={src}
        autoPlay
        loop
        muted={isMuted}
        playsInline
        preload="metadata"
        onTimeUpdate={handleTimeUpdate}
        onLoadedMetadata={() => {
          if (videoRef.current) {
            setDuration(videoRef.current.duration || 0);
          }
        }}
        onError={() => setHasError(true)}
        className={`${className} max-h-[500px] object-contain`}
      />

      {/* Play/Pause Center Indicator when paused */}
      {!isPlaying && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/35 backdrop-blur-[2px]">
          <div className="w-14 h-14 rounded-full bg-[#1d9bf0] text-white flex items-center justify-center shadow-2xl transform transition-transform group-hover:scale-110">
            <Play size={24} className="ml-1 fill-current" />
          </div>
        </div>
      )}

      {/* Video Badge / HD indicator top-left */}
      <div className="absolute top-2.5 left-2.5 bg-black/75 backdrop-blur-md px-2.5 py-1 rounded-md text-[10px] font-black uppercase tracking-wider text-white flex items-center gap-1.5 border border-white/10 pointer-events-none z-10 shadow-lg">
        <span className="w-2 h-2 rounded-full bg-[#00eb9c] animate-pulse" />
        Chart Video
      </div>

      {/* Bottom Controls Bar */}
      <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/90 via-black/50 to-transparent p-3 pt-6 flex flex-col gap-1.5 transition-opacity opacity-90 group-hover:opacity-100 z-10">
        {/* Scrubber track */}
        <div 
          className="w-full h-1.5 bg-white/20 hover:h-2.5 rounded-full overflow-hidden cursor-pointer transition-all"
          onClick={handleSeek}
        >
          <div 
            className="h-full bg-[#1d9bf0] rounded-full transition-[width] duration-75"
            style={{ width: `${progress}%` }}
          />
        </div>

        <div className="flex items-center justify-between text-white text-[11px] font-bold">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={togglePlay}
              className="p-1 hover:text-[#1d9bf0] transition-colors"
            >
              {isPlaying ? <Pause size={14} /> : <Play size={14} className="fill-current" />}
            </button>
            <span className="font-mono text-[10px] text-zinc-300">
              {formatTime(currentTime)} / {formatTime(duration)}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleMute}
              className="p-1.5 rounded-full bg-black/60 hover:bg-black/90 text-white transition-colors border border-white/10"
              title={isMuted ? 'Unmute' : 'Mute'}
            >
              {isMuted ? <VolumeX size={14} /> : <Volume2 size={14} />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

const TweetMediaItem: React.FC<{ 
  src: string; 
  artistName?: string; 
  tweetContent?: string; 
  tweetId?: string;
  className?: string; 
  isArtistPhoto?: boolean;
}> = ({ src, artistName, tweetContent, tweetId, className = 'w-full h-full object-cover', isArtistPhoto = false }) => {
  const { artistProfilePic, artistHeaderPic } = React.useContext(TweetContext);
  if (!src) return null;

  if (isVideoMedia(src)) {
    return <TweetVideoPlayer src={src} className={className} tweetContent={tweetContent} />;
  }

  if (src.startsWith('merch-data:')) {
    try {
      const itemData = JSON.parse(decodeURIComponent(src.replace('merch-data:', '')));
      return <MerchMockup item={itemData} artistName={itemData.artistName || artistName} projectName={itemData.projectName} className="w-full h-full" />;
    } catch {
      return <img src={src} className={className} alt="Merch Media" />;
    }
  }

  if (src.includes('2d512d451f3dc45c975b9aac44d63094') || src.includes('merch-cd') || (tweetContent && (tweetContent.toLowerCase().includes('cd') || tweetContent.toLowerCase().includes('compact disc')) && src.includes('pinimg'))) {
    const mockItem: any = {
      id: 'mock-cd',
      name: 'CD Single',
      type: 'CD',
      productImage: 'https://images.unsplash.com/photo-1603048588665-791ca8aea617?auto=format&fit=crop&q=80&w=800',
      stock: 100,
      price: 15
    };
    return <MerchMockup item={mockItem} artistName={artistName} projectName="BEAUTIFUL CHAOS" className="w-full h-full" />;
  }

  if (src.includes('c8bf6eedaa6686881008d5ae8940c661') || src.includes('merch-vinyl') || (tweetContent && (tweetContent.toLowerCase().includes('vinyl') || tweetContent.toLowerCase().includes('lp')) && src.includes('pinimg'))) {
    const mockItem: any = {
      id: 'mock-vinyl',
      name: 'Standard Vinyl',
      type: 'Vinyl',
      vinylVariantColor: '#34d399',
      productImage: 'https://images.unsplash.com/photo-1603048588665-791ca8aea617?auto=format&fit=crop&q=80&w=800',
      stock: 100,
      price: 35
    };
    return <MerchMockup item={mockItem} artistName={artistName} projectName="SIS" className="w-full h-full" />;
  }

  const isKnownArtistPic = isArtistPhoto || (Boolean(artistProfilePic) && src === artistProfilePic) || (Boolean(artistHeaderPic) && src === artistHeaderPic);

  if (!isKnownArtistPic && isMediaLogo(src, tweetId, tweetContent)) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-zinc-950 p-2.5 sm:p-3 overflow-hidden">
        <img 
          src={src} 
          className="max-w-full max-h-full object-contain" 
          alt="Media Logo" 
          referrerPolicy="no-referrer" 
          onError={(e) => { (e.currentTarget as HTMLElement).style.opacity = '0.7'; }} 
        />
      </div>
    );
  }

  return <img src={src} className={className} alt="Media" referrerPolicy="no-referrer" onError={(e) => { (e.currentTarget as HTMLElement).style.opacity = '0.7'; }} />;
};

const HeaderMedia: React.FC<{ src: string | null; className?: string }> = ({ src, className = "w-full h-full object-cover" }) => {
  if (!src) return <div className="w-full h-full bg-zinc-800" />;
  
  if (isVideoMedia(src)) {
    return (
      <video 
        src={src} 
        autoPlay 
        loop 
        muted 
        playsInline 
        className={className}
      />
    );
  }
  
  return <img src={src} className={className} alt="Header" referrerPolicy="no-referrer" onError={(e) => { (e.currentTarget as HTMLElement).style.opacity = '0.7'; }} />;
};

const getKnownAccountAvatar = (handle?: string, currentAvatar?: string | null): string | null => {
  const h = (handle || '').toLowerCase().replace('@', '').trim();
  if (h === 'popbase' || h === 'pop_base') return POP_BASE_AVATAR;
  if (h === 'chartdata' || h === 'chart_data') return CHART_DATA_AVATAR;
  if (h === 'popcrave' || h === 'pop_crave') return POP_CRAVE_AVATAR;
  if (h === 'touringdata' || h === 'touring_data') return TOURING_DATA_AVATAR;
  if (h === 'usradioupdater' || h === 'us_radio_updater') return US_RADIO_UPDATER_AVATAR;
  if (h === 'mediabasepop') return MEDIABASE_POP_AVATAR;
  return currentAvatar || null;
};

const TweetAvatar: React.FC<{ avatar: string | null; handle: string; size?: number }> = ({ avatar, handle, size = 16 }) => {
  if (avatar === 'talkofthecharts' || handle === 'talkofthecharts') {
    return (
      <svg viewBox="0 0 100 100" className="w-full h-full">
        <circle cx="50" cy="50" r="48" fill="#11111e" stroke="url(#totcGrad)" strokeWidth="3" />
        <defs>
          <linearGradient id="totcGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#f43f5e" />
            <stop offset="100%" stopColor="#3b82f6" />
          </linearGradient>
        </defs>
        <g fill="#f43f5e">
          <path d="M35 32 L45 45 L39 45 L39 68 L31 68 L31 45 L25 45 Z" />
        </g>
        <g fill="#3b82f6">
          <path d="M65 68 L55 55 L61 55 L61 32 L69 32 L69 55 L75 55 Z" />
        </g>
      </svg>
    );
  }

  const effectiveAvatar = getKnownAccountAvatar(handle, avatar);

  return effectiveAvatar ? (
    <img 
      src={effectiveAvatar} 
      className="w-full h-full object-cover rounded-full" 
      alt="Avatar" 
      referrerPolicy="no-referrer"
      loading="lazy"
    />
  ) : (
    <Icons.User size={size} />
  );
};

const renderTweetContent = (content: string) => {
  return content.split(/(@\w+|https?:\/\/[^\s]+|youtu\.be\/[^\s]+|youtube\.com\/[^\s]+|merch\.[^\s]+)/g).map((part, i) => {
    if (part.startsWith('@')) {
      return <span key={i} className="text-[#f91880] hover:underline cursor-pointer">{part}</span>;
    }
    if (/^(https?:\/\/|youtu\.be\/|youtube\.com\/|merch\.)/.test(part)) {
      return <span key={i} className="text-[#1d9bf0] hover:underline cursor-pointer font-medium">{part}</span>;
    }
    return part;
  });
};

const TweetContext = React.createContext<{
  resolveSecondPic?: (tweet: Tweet) => string | null;
  artistSongs?: Song[];
  artistProfilePic?: string;
  artistHeaderPic?: string;
}>({});

const TweetMediaFrame: React.FC<{ tweet: Tweet; isDetail?: boolean }> = ({ tweet, isDetail = false }) => {
  const { resolveSecondPic, artistProfilePic, artistHeaderPic } = React.useContext(TweetContext);
  const fallbackProfile = artistProfilePic || '';
  const fallbackHeader = artistHeaderPic || fallbackProfile || '';
  const secondPic = resolveSecondPic ? resolveSecondPic(tweet) : tweet.headerMedia;

  if (tweet.festivalPoster) {
    const artistPic = tweet.festivalArtistPic || fallbackProfile || fallbackHeader;
    const containerClass = `mt-3 overflow-hidden border border-zinc-800 rounded-2xl bg-zinc-950 shadow-md ${
      isDetail ? 'w-full' : 'w-full max-w-lg'
    }`;
    return (
      <div className={containerClass} onClick={(e) => e.stopPropagation()}>
        <div className="grid grid-cols-2 w-full aspect-[1.65/1] overflow-hidden">
          <div className="relative border-r border-zinc-800 bg-zinc-950 overflow-hidden">
            {artistPic ? (
              <TweetMediaItem
                src={artistPic}
                artistName={tweet.festivalPoster.playerName}
                tweetContent={tweet.content}
                tweetId={tweet.id}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-zinc-900 text-zinc-500 text-xs font-bold">
                {tweet.festivalPoster.playerName}
              </div>
            )}
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent p-2.5">
              <p className="text-[10px] font-black uppercase tracking-wider text-white truncate">
                {tweet.festivalPoster.playerName}
              </p>
              <p className="text-[9px] font-mono text-amber-300 truncate">
                {tweet.festivalPoster.playerBilling}
              </p>
            </div>
          </div>
          <div className="relative bg-zinc-950 overflow-hidden">
            <FestivalPoster poster={tweet.festivalPoster} compact expandable className="w-full h-full" />
          </div>
        </div>
      </div>
    );
  }

  const rawMedia = tweet.media;
  let mediaList: string[] = Array.isArray(rawMedia) 
    ? rawMedia.filter((m): m is string => Boolean(m)) 
    : (rawMedia ? [rawMedia] : []);

  // Ensure every tweet has 2 pictures if it doesn't have 2 already
  let leftPic = '';
  let rightPic = '';

  if (mediaList.length >= 2) {
    leftPic = mediaList[0];
    rightPic = mediaList[1];
  } else if (tweet.singleImageOnly && mediaList.length === 1) {
    leftPic = '';
    rightPic = '';
  } else if (mediaList.length === 1 && (tweet.headerMedia || secondPic)) {
    leftPic = mediaList[0];
    rightPic = secondPic || tweet.headerMedia || fallbackHeader || fallbackProfile;
  } else if (mediaList.length === 1) {
    leftPic = mediaList[0];
    rightPic = fallbackHeader || fallbackProfile;
  } else if (tweet.headerMedia || secondPic) {
    leftPic = fallbackProfile || secondPic || tweet.headerMedia || '';
    rightPic = secondPic || tweet.headerMedia || fallbackHeader;
  } else if (fallbackProfile || fallbackHeader) {
    leftPic = fallbackProfile;
    rightPic = fallbackHeader || fallbackProfile;
  }

  if (!leftPic && !rightPic && mediaList.length === 0) return null;

  const containerClass = `mt-2.5 overflow-hidden border border-zinc-800 rounded-2xl bg-zinc-950 shadow-md w-full`;

  // If we have 2 pics (left and right), display split 2-pane frame
  if (!tweet.singleImageOnly && leftPic && rightPic && mediaList.length <= 2) {
    return (
      <div className={containerClass}>
        <div className="grid grid-cols-2 w-full aspect-[2/1] overflow-hidden">
          <div className="relative w-full h-full border-r border-zinc-800 bg-zinc-950 overflow-hidden">
            <TweetMediaItem 
              src={leftPic} 
              artistName={tweet.authorName} 
              tweetContent={tweet.content}
              tweetId={tweet.id}
              className="w-full h-full object-cover" 
              isArtistPhoto={leftPic === fallbackProfile || leftPic === fallbackHeader}
            />
            {tweet.peakBadge && (
              <div className="absolute bottom-2 left-2 bg-black/85 backdrop-blur-md border border-white/20 text-white px-2 py-0.5 rounded flex items-center gap-1.5 shadow-xl">
                <span className="text-[#facc15] font-black text-xs">#{tweet.peakBadge}</span>
                <span className="text-[9px] font-black tracking-wider uppercase text-zinc-200">NEW PEAK</span>
              </div>
            )}
          </div>
          <div className="relative w-full h-full bg-zinc-950 overflow-hidden">
            <TweetMediaItem 
              src={rightPic} 
              artistName={tweet.authorName}
              tweetContent={tweet.content}
              tweetId={tweet.id}
              className="w-full h-full object-cover"
              isArtistPhoto={rightPic === fallbackProfile || rightPic === fallbackHeader || rightPic === tweet.headerMedia}
            />
          </div>
        </div>
      </div>
    );
  }

  // Case 3: Multiple media items in an array
  if (mediaList.length === 2) {
    return (
      <div className={containerClass}>
        <div className="grid grid-cols-2 gap-0.5 w-full aspect-[1.91/1] overflow-hidden bg-zinc-950">
          <div className="relative w-full h-full overflow-hidden bg-zinc-950 border-r border-zinc-800">
            <TweetMediaItem 
              src={mediaList[0]} 
              artistName={tweet.authorName} 
              tweetContent={tweet.content}
              tweetId={tweet.id}
            />
            {tweet.peakBadge && (
              <div className="absolute bottom-2 left-2 bg-black/85 backdrop-blur-md border border-white/20 text-white px-2 py-0.5 rounded flex items-center gap-1.5 shadow-xl">
                <span className="text-[#facc15] font-black text-xs">#{tweet.peakBadge}</span>
                <span className="text-[9px] font-black tracking-wider uppercase text-zinc-200">NEW PEAK</span>
              </div>
            )}
          </div>
          <div className="relative w-full h-full overflow-hidden bg-zinc-950">
            <TweetMediaItem 
              src={mediaList[1]} 
              artistName={tweet.authorName} 
              tweetContent={tweet.content}
              tweetId={tweet.id}
            />
          </div>
        </div>
      </div>
    );
  }

  if (mediaList.length === 3) {
    return (
      <div className={containerClass}>
        <div className="grid grid-cols-2 gap-0.5 w-full aspect-[1.91/1] overflow-hidden bg-zinc-950">
          <div className="relative w-full h-full overflow-hidden bg-zinc-950 border-r border-zinc-800">
            <TweetMediaItem 
              src={mediaList[0]} 
              artistName={tweet.authorName} 
              tweetContent={tweet.content}
              tweetId={tweet.id}
            />
          </div>
          <div className="grid grid-rows-2 gap-0.5 w-full h-full overflow-hidden">
            <div className="relative w-full h-full overflow-hidden bg-zinc-950 border-b border-zinc-800">
              <TweetMediaItem 
                src={mediaList[1]} 
                artistName={tweet.authorName} 
                tweetContent={tweet.content}
                tweetId={tweet.id}
              />
            </div>
            <div className="relative w-full h-full overflow-hidden bg-zinc-950">
              <TweetMediaItem 
                src={mediaList[2]} 
                artistName={tweet.authorName} 
                tweetContent={tweet.content}
                tweetId={tweet.id}
              />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (mediaList.length >= 4) {
    return (
      <div className={containerClass}>
        <div className="grid grid-cols-2 grid-rows-2 gap-0.5 w-full aspect-[1.91/1] overflow-hidden bg-zinc-950">
          {mediaList.slice(0, 4).map((m, i) => (
            <div key={i} className="relative w-full h-full overflow-hidden bg-zinc-950">
              <TweetMediaItem 
                src={m} 
                artistName={tweet.authorName} 
                tweetContent={tweet.content}
                tweetId={tweet.id}
              />
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Case 4: Single media item
  const singleSrc = mediaList[0];
  const customAspect = tweet.aspectRatio;

  return (
    <div className={containerClass}>
      <div 
        className={`relative w-full overflow-hidden bg-zinc-950 ${!customAspect ? 'aspect-square' : ''}`}
        style={customAspect ? { aspectRatio: customAspect } : {}}
      >
        <TweetMediaItem 
          src={singleSrc} 
          artistName={tweet.authorName} 
          tweetContent={tweet.content}
          tweetId={tweet.id}
          className="w-full h-full object-cover"
        />
        {tweet.peakBadge && (
          <div className="absolute bottom-2 left-2 bg-black/85 backdrop-blur-md border border-white/20 text-white px-2 py-0.5 rounded flex items-center gap-1.5 shadow-xl">
            <span className="text-[#facc15] font-black text-xs">#{tweet.peakBadge}</span>
            <span className="text-[9px] font-black tracking-wider uppercase text-zinc-200">NEW PEAK</span>
          </div>
        )}
      </div>
    </div>
  );
};

const formatCollageStreamNum = (num: number): string => {
  if (num >= 1000000000) return `${(num / 1000000000).toFixed(1).replace(/\.0$/, '')}B`;
  if (num >= 100000000) return `${Math.round(num / 1000000)}M`;
  if (num >= 1000000) return `${(num / 1000000).toFixed(1).replace(/\.0$/, '')}M`;
  if (num >= 1000) return `${Math.round(num / 1000)}K`;
  return num.toLocaleString();
};

const normalizeCompactStreamToken = (token: string): string => {
  const cleaned = token.trim().replace(/,/g, '');
  const m = cleaned.match(/^(\d+(?:\.\d+)?)([kmb]?)$/i);
  if (!m) return cleaned.toUpperCase();
  const num = parseFloat(m[1]);
  const suffix = m[2].toUpperCase();
  if (!suffix) return formatCollageStreamNum(num);
  if (suffix === 'M' && num >= 100) return `${Math.round(num)}M`;
  if (suffix === 'K') return `${Math.round(num)}K`;
  const trimmedNum = Number.isInteger(num) ? String(num) : num.toFixed(1).replace(/\.0$/, '');
  return `${trimmedNum}${suffix}`;
};

const findCoverForTitle = (title: string, artistSongs?: Song[], fallback?: string | null): string | null => {
  if (artistSongs && artistSongs.length > 0) {
    const cleanTarget = title.replace(/\s*\(deluxe\)/gi, '').trim().toLowerCase();
    const matchedSong = artistSongs.find((s) => s.title.trim().toLowerCase() === cleanTarget);
    if (matchedSong) {
      return matchedSong.originalCoverArt || matchedSong.coverArt || fallback || null;
    }
    const albumTracks = artistSongs.filter(
      (s) => s.projectTitle && s.projectTitle.replace(/\s*\(deluxe\)/gi, '').trim().toLowerCase() === cleanTarget
    );
    if (albumTracks.length > 0) {
      const preferredAlbumCover =
        albumTracks.find((s) => s.releaseType !== ReleaseType.SINGLE && s.releaseType !== ReleaseType.ALBUM_SINGLE && s.coverArt)?.coverArt ||
        albumTracks.find((s) => s.coverArt)?.coverArt ||
        albumTracks[0]?.originalCoverArt;
      if (preferredAlbumCover) return preferredAlbumCover;
    }
  }
  return fallback || null;
};

const resolveChartCollage = (
  tweet: Tweet,
  artistSongs?: Song[],
  artistProfilePic?: string
): ChartCollageData | null => {
  const fallbackCover =
    (typeof tweet.media === 'string' ? tweet.media : Array.isArray(tweet.media) ? tweet.media[0] : null) ||
    artistProfilePic ||
    null;

  if (tweet.chartCollage && Array.isArray(tweet.chartCollage.items) && tweet.chartCollage.items.length > 0) {
    return {
      headerText: tweet.chartCollage.headerText,
      items: tweet.chartCollage.items.slice(0, 9).map((it) => ({
        ...it,
        coverArt: it.coverArt || findCoverForTitle(it.title, artistSongs, fallbackCover),
      })),
    };
  }

  const idStr = String(tweet.id || '');
  const content = String(tweet.content || '');
  const contentLower = content.toLowerCase();

  const isBiggestDebutList =
    idStr.startsWith('cd-spotify-song-debut') ||
    idStr.startsWith('cd-spotify-album-debut') ||
    contentLower.includes('biggest debuts on spotify') ||
    contentLower.includes('biggest album debuts on spotify');

  const isMonthlyMostStreamed =
    idStr.startsWith('chartdata-top-songs') ||
    idStr.startsWith('chartdata-top-projects') ||
    contentLower.includes('most streamed songs') ||
    contentLower.includes('most streamed projects') ||
    contentLower.includes('most streamed albums');

  const isDailyTop5 =
    idStr.startsWith('cd-daily-chart-') ||
    content.startsWith('DAILY CHART:');

  if (!isBiggestDebutList && !isMonthlyMostStreamed && !isDailyTop5) return null;

  const lines = content
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return null;

  const rawHeader = lines[0].replace(/📊/g, '').trim();
  const items: ChartCollageItem[] = [];

  for (const line of lines.slice(1)) {
    if (isDailyTop5) {
      const mDaily = line.match(/^\d+\.\s*(.+?)\s*[—-]\s*([\d,]+)\s*\(\+?([\d,]+)\)/i);
      if (mDaily) {
        const title = mDaily[1].trim();
        const totalNum = parseInt(mDaily[2].replace(/,/g, ''), 10) || 0;
        const gainNum = parseInt(mDaily[3].replace(/,/g, ''), 10) || 0;
        items.push({
          title,
          streamsLabel: gainNum > 0 ? `+${formatCollageStreamNum(gainNum)}` : formatCollageStreamNum(totalNum),
          coverArt: findCoverForTitle(title, artistSongs, fallbackCover),
        });
        continue;
      }
    }

    const mList = line.match(/^#?\d+\.\s*['"“]?(.+?)['"”]?\s*[—-]\s*([\d.,]+[KMB]?)\s*$/i);
    if (mList) {
      const title = mList[1].replace(/^['"“]|['"”]$/g, '').trim();
      const streamsLabel = normalizeCompactStreamToken(mList[2]);
      items.push({
        title,
        streamsLabel,
        coverArt: findCoverForTitle(title, artistSongs, fallbackCover),
      });
    }
  }

  if (items.length === 0) return null;

  return {
    headerText: rawHeader,
    items: items.slice(0, 9),
  };
};

const ChartCollageCard: React.FC<{
  collage: ChartCollageData;
  artistProfilePic?: string;
}> = ({ collage, artistProfilePic }) => {
  const items = collage.items.slice(0, 9);
  const count = items.length;

  const gridClass =
    count === 1
      ? 'grid-cols-1'
      : count === 2 || count === 4
      ? 'grid-cols-2'
      : count === 5 || count === 7 || count === 8
      ? 'grid-cols-6'
      : 'grid-cols-3';

  const getTileClass = (idx: number): string => {
    if (count === 1) return 'aspect-[16/10]';
    if (count === 2) return 'aspect-square';
    if (count === 3) return 'aspect-[4/5]';
    if (count === 4) return 'aspect-[4/3]';
    if (count === 5) return idx < 3 ? 'col-span-2 h-[128px]' : 'col-span-3 h-[132px]';
    if (count === 7) return idx < 3 ? 'col-span-2 h-[116px]' : 'col-span-3 h-[118px]';
    if (count === 8) return idx < 6 ? 'col-span-2 h-[116px]' : 'col-span-3 h-[120px]';
    return 'aspect-square';
  };

  return (
    <div
      className="mt-2.5 overflow-hidden rounded-2xl border border-zinc-800 bg-black shadow-lg w-full"
      onClick={(e) => e.stopPropagation()}
    >
      <div className={`grid ${gridClass} gap-[1px] bg-zinc-900`}>
        {items.map((item, idx) => {
          const imgSrc = item.coverArt || artistProfilePic || '';
          const isSmallTile = count >= 5;
          const amountSizeClass =
            count <= 2
              ? 'text-[28px]'
              : item.streamsLabel.length >= 6
              ? 'text-[17px]'
              : isSmallTile
              ? 'text-[21px]'
              : 'text-[23px]';

          return (
            <div
              key={`${item.title}-${idx}`}
              className={`relative w-full overflow-hidden bg-zinc-950 ${getTileClass(idx)}`}
            >
              {imgSrc ? (
                <img
                  src={imgSrc}
                  alt={item.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover block"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-zinc-800 to-zinc-950 text-zinc-600">
                  <Icons.Music className="w-6 h-6" />
                </div>
              )}

              {/* Smooth bottom dark contrast scrim */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/40 to-black/10 pointer-events-none" />

              {/* Chart Data circular mark in top-left corner of first tile */}
              {idx === 0 && (
                <div className="absolute top-1.5 left-1.5 w-6 h-6 rounded-full bg-white text-black flex flex-col items-center justify-center shadow-md border border-black/15 pointer-events-none">
                  <span className="text-[5.5px] font-black leading-[0.9] tracking-tight lowercase">
                    chart
                  </span>
                  <span className="text-[5.5px] font-black leading-[0.9] tracking-tight lowercase">
                    data
                  </span>
                </div>
              )}

              {/* Bottom centered title + bold golden stream figure */}
              <div className="absolute inset-x-0 bottom-0 px-1.5 pb-2 pt-5 flex flex-col items-center justify-end text-center pointer-events-none">
                <p
                  className={`${
                    count <= 2 ? 'text-[12px]' : 'text-[9.5px]'
                  } font-semibold uppercase tracking-[0.03em] text-white leading-[1.1] line-clamp-2 drop-shadow-[0_1px_4px_rgba(0,0,0,0.95)] break-words`}
                >
                  {item.title}
                </p>
                <p
                  className={`${amountSizeClass} font-black uppercase tracking-[-0.02em] leading-[0.95] text-[#facc15] mt-0.5 tabular-nums drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)]`}
                  style={{ fontFamily: "'Anton', 'Archivo', 'Plus Jakarta Sans', sans-serif" }}
                >
                  {item.streamsLabel}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

const FEMALE_RAP_DEBUT_COLLAGE_URL = './assets/aistudio/5061CF71-28F9-4B64-B0A4-803C0F268B23_357c72de.jpg';
const FEMALE_RAP_TILE_POSITIONS = [
  '0% 0%',
  '50% 0%',
  '100% 0%',
  '0% 100%',
  '50% 100%',
  '100% 100%'
];

const FemaleRapLeadDebutCard: React.FC<{
  data: FemaleRapLeadDebutCardData;
  artistProfilePic?: string;
}> = ({ data, artistProfilePic }) => {
  const items = (data?.items || []).slice(0, 6);
  if (items.length === 0) return null;

  return (
    <div
      className="mt-2.5 overflow-hidden rounded-2xl border border-zinc-800 bg-black shadow-lg w-full"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="grid grid-cols-3 gap-0 w-full aspect-square">
        {items.map((item, idx) => {
          const isCropTile = !item.isPlayer && typeof item.sourceTileIndex === 'number' && item.sourceTileIndex >= 0 && item.sourceTileIndex <= 5;
          const imgSrc = item.coverArt || artistProfilePic || '';
          const showTopRightSpotify = idx === 2 && item.sourceTileIndex !== 2;

          return (
            <div
              key={`${item.artistName}-${item.songTitle}-${idx}`}
              className="relative w-full h-full aspect-[2/3] overflow-hidden bg-zinc-950"
              title={`${item.artistName} — ${item.songTitle} (${item.streamsLabel})`}
            >
              {isCropTile ? (
                <div
                  className="w-full h-full bg-no-repeat"
                  style={{
                    backgroundImage: `url("${FEMALE_RAP_DEBUT_COLLAGE_URL}")`,
                    backgroundSize: '300% 200%',
                    backgroundPosition: FEMALE_RAP_TILE_POSITIONS[item.sourceTileIndex!]
                  }}
                />
              ) : (
                <>
                  {imgSrc ? (
                    <img
                      src={imgSrc}
                      alt={item.songTitle}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover block"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-zinc-800 to-zinc-950 text-zinc-600">
                      <Icons.Music className="w-6 h-6" />
                    </div>
                  )}
                  <div className="absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-black/80 via-black/30 to-transparent pointer-events-none" />
                  <div className="absolute inset-x-0 bottom-[5%] px-1 flex items-center justify-center text-center pointer-events-none">
                    <span
                      className={`${
                        item.streamsLabel.length >= 6 ? 'text-[17px] sm:text-[20px]' : 'text-[20px] sm:text-[23px]'
                      } font-black tracking-[-0.02em] leading-none text-white tabular-nums drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]`}
                      style={{ fontFamily: "'Plus Jakarta Sans', 'Archivo', 'Montserrat', sans-serif" }}
                    >
                      {item.streamsLabel}
                    </span>
                  </div>
                </>
              )}

              {showTopRightSpotify && (
                <div className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-[#1DB954] flex items-center justify-center shadow-md pointer-events-none">
                  <svg viewBox="0 0 24 24" className="w-4 h-4 fill-black" aria-hidden="true">
                    <path d="M17.9 10.9C14.7 9 9.35 8.8 6.3 9.75c-.5.15-1-.15-1.15-.6-.15-.5.15-1 .6-1.15 3.55-1.05 9.4-.85 13.1 1.35.45.25.6.85.35 1.3-.25.35-.85.5-1.3.25zm-.1 2.8c-.25.35-.7.5-1.05.25-2.7-1.65-6.8-2.15-9.95-1.15-.4.1-.85-.1-.95-.5-.1-.4.1-.85.5-.95 3.65-1.1 8.15-.55 11.25 1.35.3.15.45.65.2 1zm-1.2 2.75c-.2.3-.55.4-.85.2-2.35-1.45-5.3-1.75-8.8-.95-.35.1-.65-.15-.75-.45-.1-.35.15-.65.45-.75 3.8-.85 7.1-.5 9.7 1.1.35.15.4.55.25.85z" />
                  </svg>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

const QuotedTweetBox: React.FC<{ tweet: Tweet; artistSongs?: Song[] }> = ({ tweet, artistSongs: propArtistSongs }) => {
  const { artistSongs: ctxSongs, artistProfilePic } = React.useContext(TweetContext);
  const resolvedSongs = propArtistSongs || ctxSongs;
  const collage = resolveChartCollage(tweet, resolvedSongs, artistProfilePic);

  return (
  <div className="mt-2 border border-zinc-800 rounded-2xl p-3 hover:bg-white/[0.03] transition-colors overflow-hidden">
    <div className="flex items-center gap-1 text-[13px] mb-1">
      <div className="w-5 h-5 rounded-full bg-zinc-800 overflow-hidden shrink-0">
        <TweetAvatar avatar={tweet.authorAvatar} handle={tweet.authorHandle} size={12} />
      </div>
      <span className="font-bold text-white truncate max-w-[120px]">{tweet.authorName}</span>
      {tweet.isVerified && <Icons.Verified />}
      <span className="text-zinc-500 truncate">@{tweet.authorHandle}</span>
    </div>
    <p className="text-white text-[14px] leading-snug whitespace-pre-wrap">
      {renderTweetContent(collage ? collage.headerText : tweet.content)}
    </p>
    
    {/* If quoted tweet has media/snapshots, display them beautifully */}
    {tweet.snapshotData ? (
      <div className="mt-2 text-xs opacity-90 scale-[0.9] origin-top-left">
        <SnapshotCard data={tweet.snapshotData} tweetId={tweet.id} tweetContent={tweet.content} artistSongs={resolvedSongs} />
      </div>
    ) : tweet.femaleRapDebutData ? (
      <FemaleRapLeadDebutCard data={tweet.femaleRapDebutData} artistProfilePic={artistProfilePic} />
    ) : collage ? (
      <ChartCollageCard collage={collage} artistProfilePic={artistProfilePic} />
    ) : (
      <TweetMediaFrame tweet={tweet} />
    )}
  </div>
  );
};

const PreSaveCard: React.FC<{ data: NonNullable<Tweet['snapshotData']> }> = ({ data }) => {
  const pct = data.preSaveChange || 0;
  const sign = pct >= 0 ? '+' : '';
  const changeColor = pct >= 0 ? 'text-white' : 'text-rose-200';

  return (
    <div className="mt-2.5 overflow-hidden rounded-3xl p-4 shadow-2xl w-full bg-[#ff0080] text-white font-sans relative">
      <div className="absolute top-4 right-4 text-[10px] font-black opacity-80 uppercase tracking-widest">{data.dateStr}</div>
      <div className="text-[9px] font-black opacity-60 uppercase tracking-[0.3em] mb-3">PRESAVE</div>
      
      <div className="flex gap-3.5 items-start mb-4">
        <div className="w-24 h-24 rounded-xl overflow-hidden shadow-xl border-2 border-white/10 shrink-0">
          <img src={data.coverArt} className="w-full h-full object-cover" alt="Album Cover" />
        </div>
        <div className="flex flex-col pt-0.5 min-w-0">
          <h2 className="text-xl font-black italic tracking-tighter leading-tight mb-1 uppercase line-clamp-2">{data.title}</h2>
          <p className="text-sm font-bold opacity-90 mb-2 truncate">{data.artistName}</p>
          <p className="text-[9px] font-black opacity-70 uppercase tracking-widest">Releases {data.dateStr}</p>
        </div>
      </div>
      
      <div className="grid grid-cols-2 gap-2.5 mb-2.5">
        <div className="bg-white/10 backdrop-blur-md rounded-2xl p-3 border border-white/10">
          <p className="text-[8px] font-black opacity-70 uppercase tracking-widest mb-1">TOTAL PRESAVES</p>
          <p className="text-xl font-black tracking-tighter italic">{(data.totalPreSaves || 0).toLocaleString()}</p>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div className="flex flex-col justify-center">
            <p className="text-[8px] font-black opacity-70 uppercase tracking-widest mb-0.5">DAILY</p>
            <p className="text-sm font-black italic">+{(data.dailyPreSaves || 0).toLocaleString()}</p>
          </div>
          <div className="flex flex-col justify-center">
            <p className="text-[8px] font-black opacity-70 uppercase tracking-widest mb-0.5">CHANGE</p>
            <p className={`text-[11px] font-black italic border border-white/20 bg-white/5 px-1.5 py-0.5 rounded-full w-fit ${changeColor}`}>
              {sign}{pct.toFixed(2)}%
            </p>
          </div>
        </div>
      </div>
      
      <div className="bg-white/10 backdrop-blur-md rounded-2xl p-3 border border-white/10 flex flex-col gap-0.5">
          <p className="text-[8px] font-black opacity-70 uppercase tracking-widest">CURRENT RANK</p>
          <p className="text-base font-black italic tracking-tighter uppercase">{data.preSaveRank || 'Active'}</p>
      </div>
    </div>
  );
};

const SnapshotCard: React.FC<{ 
  data: NonNullable<Tweet['snapshotData']>; 
  tweetId?: string;
  tweetContent?: string;
  artistSongs?: Song[] 
}> = ({ data, tweetId, tweetContent, artistSongs: propArtistSongs }) => {
  const { artistSongs: contextArtistSongs } = React.useContext(TweetContext);
  const artistSongs = propArtistSongs || contextArtistSongs;

  if (data.isPreSave) return <PreSaveCard data={data} />;

  // 1. Single Song Tweet: ALWAYS render the single song template (1 song only, red card layout)
  const isExplicitSingle = data.type === 'song' || 
    Boolean(tweetId?.startsWith('snapshot-single-')) || 
    (!tweetId?.startsWith('snapshot-album-') && data.type !== 'album') ||
    (Boolean(tweetContent && tweetContent.includes(' on Spotify:\n\n')) && !tweetId?.startsWith('snapshot-album-'));

  if (isExplicitSingle) {
    const singleSong = data.albumSongs?.[0];
    const pct = data.percentChange ?? singleSong?.percentChange ?? 0;
    const sign = pct >= 0 ? '+' : '';
    const title = data.title || singleSong?.title || 'Unknown Track';
    const dailyStreams = data.dailyStreams ?? singleSong?.dailyStreams ?? 0;
    const totalStreams = data.totalStreams ?? singleSong?.totalStreams ?? 0;
    return (
      <div className="mt-2.5 overflow-hidden rounded-2xl shadow-lg w-full flex flex-row bg-[#cc0000]">
        <div className="w-[38%] relative min-h-[140px] shrink-0">
          <img src={data.coverArt} className="absolute inset-0 w-full h-full object-cover" alt="Cover" />
        </div>
        <div className="w-[62%] p-3 flex flex-col justify-center text-white relative min-w-0">
          <div className="flex justify-between items-center mb-1 text-[9px] font-bold tracking-widest uppercase opacity-90 gap-1">
            <span>S O N G</span>
            <span className="truncate">{data.dateStr}</span>
          </div>
          <h2 className="text-base font-black leading-tight mb-0.5 line-clamp-2">{title}</h2>
          <p className="text-[11px] opacity-90 mb-2 truncate">{data.artistName}</p>
          
          <div className="flex items-center gap-1.5 mb-2 flex-wrap">
            <div className="bg-white text-[#cc0000] font-black text-sm px-1.5 py-0.5 rounded-sm">
              {dailyStreams.toLocaleString()}
            </div>
            <div className="text-[11px] font-bold">
              {sign}{pct.toFixed(2)}%
            </div>
          </div>
          
          <div className="text-xs font-bold mb-2">
            {totalStreams.toLocaleString()}
          </div>
          
          <div className="mt-auto flex justify-between items-end">
            <div className="flex items-center gap-1 font-bold text-[9px]">
              <div className="w-3.5 h-3.5 rounded-full bg-white flex items-center justify-center text-[#cc0000]">
                <Icons.Music className="w-2 h-2" />
              </div>
              SpotifySnapshot
            </div>
            <div className="text-base font-black leading-none">↗</div>
          </div>
        </div>
      </div>
    );
  }

  // 2. Album Tweet: Render blue album layout with full tracklist (including pre-singles)
  const cleanT = (str?: string) => (str || '').replace(' (Deluxe)', '').replace(' (Re-Up)', '').trim().toLowerCase();
  const canonicalAlbum = cleanT(data.title);

  // Dynamically resolve all album tracks including pre-singles for album posts
  const resolvedAlbumSongs = useMemo(() => {
    const existing = data.albumSongs ? [...data.albumSongs] : [];
    if (!artistSongs || !canonicalAlbum) return existing;

    const existingTitleSet = new Set(existing.map(s => cleanT(s.title)));

    // Find all tracks from artistSongs that belong to this album project
    const matchingTracks = artistSongs.filter(s => {
      if (s.status !== 'Released') return false;
      const sProj = cleanT(s.projectTitle);
      return sProj && sProj === canonicalAlbum;
    });

    matchingTracks.forEach(ps => {
      if (!existingTitleSet.has(cleanT(ps.title))) {
        const sToday = ps.dailyStreamGains?.[ps.dailyStreamGains.length - 1] || 0;
        const sYesterday = ps.dailyStreamGains && ps.dailyStreamGains.length > 1 ? ps.dailyStreamGains[ps.dailyStreamGains.length - 2] : 0;
        const sPct = sYesterday > 0 ? ((sToday - sYesterday) / sYesterday * 100) : 100;
        existing.push({
          title: ps.title,
          totalStreams: ps.streams || 0,
          dailyStreams: sToday,
          percentChange: sPct
        });
        existingTitleSet.add(cleanT(ps.title));
      }
    });

    // Sort by trackNumber if available, or preserve order
    const trackNumMap = new Map<string, number>();
    artistSongs.forEach(s => {
      if (s.trackNumber) trackNumMap.set(cleanT(s.title), s.trackNumber);
    });
    existing.sort((a, b) => {
      const numA = trackNumMap.get(cleanT(a.title)) ?? 999;
      const numB = trackNumMap.get(cleanT(b.title)) ?? 999;
      if (numA !== 999 && numB !== 999) return numA - numB;
      return 0;
    });

    return existing;
  }, [data.albumSongs, data.title, artistSongs, canonicalAlbum]);

  const totalAlbumStreams = resolvedAlbumSongs.reduce((sum, s) => sum + (s.totalStreams || 0), 0);
  const totalDailyStreams = resolvedAlbumSongs.reduce((sum, s) => sum + (s.dailyStreams || 0), 0);
  const pct = data.albumPercentChange || 0;
  const sign = pct >= 0 ? '+' : '';
  return (
    <div className="mt-2.5 overflow-hidden rounded-2xl shadow-lg w-full bg-[#0080a7] text-white">
      <div className="p-3 flex gap-3 items-center">
        <img src={data.coverArt} className="w-16 h-16 object-cover rounded-md shadow-xl shrink-0" alt="Album Cover" />
        <div className="min-w-0">
          <div className="text-[10px] font-medium opacity-90 mb-0.5">Album</div>
          <h2 className="text-base font-bold leading-tight mb-1 truncate">{data.title}</h2>
          <div className="flex items-center gap-1.5 opacity-90 text-[11px] min-w-0">
            <div className="w-4 h-4 rounded-full overflow-hidden bg-zinc-800 shrink-0">
              <img src={data.coverArt} className="w-full h-full object-cover" alt="Artist" />
            </div>
            <span className="truncate">{data.artistName} • {data.dateStr}</span>
          </div>
        </div>
      </div>
      
      <div className="bg-white text-black">
        <div className="grid grid-cols-[1.8fr_1fr_1fr_0.9fr] gap-1 px-2 py-1.5 bg-[#0080a7] text-white font-bold text-[9px] text-center">
          <div className="text-left pl-1">Song</div>
          <div>Total</div>
          <div>Daily</div>
          <div>Change</div>
        </div>
        
        <div className="flex flex-col">
          {resolvedAlbumSongs.map((song, i) => {
            const sPct = song.percentChange;
            const sSign = sPct >= 0 ? '+' : '';
            const isEven = i % 2 === 0;
            return (
              <div key={i} className={`grid grid-cols-[1.8fr_1fr_1fr_0.9fr] gap-1 px-2 py-1.5 text-[9px] text-center items-center font-medium ${isEven ? 'bg-white' : 'bg-[#e6f2f5]'}`}>
                <div className="text-left pl-1 font-bold truncate">{song.title}</div>
                <div className="truncate">{(song.totalStreams || 0).toLocaleString()}</div>
                <div className="truncate">+{(song.dailyStreams || 0).toLocaleString()}</div>
                <div className={sPct >= 0 ? 'text-green-600' : 'text-red-600'}>{sSign}{sPct.toFixed(1)}%</div>
              </div>
            );
          })}
        </div>
        
        <div className="grid grid-cols-[1.8fr_1fr_1fr_0.9fr] gap-1 px-2 py-1.5 bg-[#0080a7] text-white font-bold text-[9px] text-center items-center">
          <div className="text-left pl-1 truncate">@SnapshotSpotify</div>
          <div className="truncate">{(totalAlbumStreams || data.albumTotalStreams || 0).toLocaleString()}</div>
          <div className="truncate">+{(totalDailyStreams || data.albumDailyStreams || 0).toLocaleString()}</div>
          <div>{sign}{pct.toFixed(1)}%</div>
        </div>
      </div>
    </div>
  );
};

const ArtistVerifiedBadge: React.FC<{ color?: 'blue' | 'gold' | 'grey'; size?: number }> = ({ color = 'blue', size = 16 }) => {
  const fillColor = color === 'gold' ? '#e1b941' : color === 'grey' ? '#829aab' : '#1d9bf0';
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill={fillColor} className="inline-block shrink-0">
      <path d="M22.5 12.5c0-1.58-.88-2.95-2.18-3.65.13-.44.18-.9.18-1.35 0-2.48-2.02-4.5-4.5-4.5-.45 0-.91.05-1.35.18-.7-1.3-2.07-2.18-3.65-2.18s-2.95.88-3.65 2.18c-.44-.13-.9-.18-1.35-.18-2.48 0-4.5 2.02-4.5 4.5 0 .45.05.91.18 1.35-1.3.7-2.18 2.07-2.18 3.65s.88 2.95 2.18 3.65c-.13.44-.18.9-.18 1.35 0 2.48 2.02 4.5 4.5 4.5.45 0 .91-.05 1.35-.18.7 1.3 2.07 2.18 3.65 2.18s2.95-.88 3.65-2.18c.44.13.9.18 1.35.18 2.48 0 4.5-2.02 4.5-4.5 0-.45-.05-.91-.18-1.35 1.3-.7 2.18-2.07 2.18-3.65zm-12.65 5.08l-4.11-4.11 1.41-1.41 2.7 2.7 6.38-6.38 1.41 1.41-7.79 7.79z"/>
    </svg>
  );
};

const TweetItem: React.FC<{ 
  tweet: Tweet; 
  onQuote?: (tweet: Tweet) => void; 
  onSelect?: (tweet: Tweet) => void;
  onSelectAuthor?: (authorName: string, memberId?: string) => void;
  isPremiumSubscribed?: boolean; 
  badgeColor?: 'blue' | 'gold' | 'grey' 
}> = ({ tweet, onQuote, onSelect, onSelectAuthor, isPremiumSubscribed = true, badgeColor = 'blue' }) => {
  const [showMenu, setShowMenu] = useState(false);
  const isPlayer = !!tweet.isPlayerTweet;
  const { resolveSecondPic, artistSongs, artistProfilePic } = React.useContext(TweetContext);
  const secondPic = resolveSecondPic ? resolveSecondPic(tweet) : tweet.headerMedia;
  const chartCollage = resolveChartCollage(tweet, artistSongs, artistProfilePic);

  return (
    <div 
      onClick={() => onSelect?.(tweet)}
      className="border-b border-zinc-800 px-3.5 py-3 hover:bg-white/[0.02] transition-colors cursor-pointer flex gap-2.5 relative"
    >
      <div 
        className="w-9 h-9 rounded-full bg-zinc-800 shrink-0 overflow-hidden cursor-pointer hover:opacity-80 transition-opacity"
        onClick={(e) => {
          if (onSelectAuthor) {
            e.stopPropagation();
            onSelectAuthor(tweet.authorName, tweet.memberId);
          }
        }}
      >
        <TweetAvatar avatar={tweet.authorAvatar} handle={tweet.authorHandle} />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-1">
          <div className="flex items-center gap-1 text-[13px] min-w-0 flex-1 overflow-hidden">
            <span 
              className="font-bold text-white hover:underline truncate cursor-pointer"
              onClick={(e) => {
                if (onSelectAuthor) {
                  e.stopPropagation();
                  onSelectAuthor(tweet.authorName, tweet.memberId);
                }
              }}
            >
              {tweet.authorName}
            </span>
            {isPlayer ? (
              isPremiumSubscribed && <ArtistVerifiedBadge color={badgeColor} size={14} />
            ) : (
              tweet.isVerified && <Icons.Verified />
            )}
            <span className="text-zinc-500 truncate max-w-[90px]">@{tweet.authorHandle}</span>
            <span className="text-zinc-500 shrink-0">·</span>
            <span className="text-zinc-500 hover:underline shrink-0 text-[12px]">{tweet.timestamp}</span>
          </div>
          <div className="relative text-zinc-500 flex items-center shrink-0">
            <button 
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setShowMenu(!showMenu);
              }}
              className="p-1 hover:bg-zinc-800 hover:text-white rounded-full transition-colors flex items-center justify-center"
            >
              <Icons.MoreHorizontal size={16} />
            </button>
            {showMenu && (
              <>
                <div 
                  className="fixed inset-0 z-40 cursor-default" 
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowMenu(false);
                  }} 
                />
                <div className="absolute right-0 top-7 w-40 bg-black border border-zinc-800 rounded-xl shadow-2xl z-50 py-1 overflow-hidden animate-in fade-in slide-in-from-top-1 duration-150">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setShowMenu(false);
                      onQuote?.(tweet);
                    }}
                    className="w-full px-3 py-2 text-left text-xs font-black text-white hover:bg-zinc-900 transition-colors flex items-center gap-2"
                  >
                    <Icons.Retweet size={14} className="text-[#1d9bf0]" />
                    <span>Quote post</span>
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
        <p className="text-white text-[14px] mt-0.5 leading-snug whitespace-pre-wrap break-words">
           {renderTweetContent(chartCollage ? chartCollage.headerText : tweet.content)}
        </p>
        
        {tweet.quotedTweet && <QuotedTweetBox tweet={tweet.quotedTweet} />}

        {tweet.snapshotData ? (
          <SnapshotCard data={tweet.snapshotData} tweetId={tweet.id} tweetContent={tweet.content} />
        ) : tweet.femaleRapDebutData ? (
          <FemaleRapLeadDebutCard data={tweet.femaleRapDebutData} artistProfilePic={artistProfilePic} />
        ) : chartCollage ? (
          <ChartCollageCard collage={chartCollage} artistProfilePic={artistProfilePic} />
        ) : (
          <TweetMediaFrame tweet={tweet} />
        )}

        <div className="flex justify-between mt-2 text-zinc-500 w-full">
          <div className="flex items-center gap-1 group hover:text-blue-400 transition-colors">
            <div className="p-1.5 group-hover:bg-blue-400/10 rounded-full"><Icons.MessageCircle size={15} /></div>
            <span className="text-[11px]">{formatNumber(tweet.replies)}</span>
          </div>
          <div className="flex items-center gap-1 group hover:text-green-400 transition-colors" onClick={(e) => { e.stopPropagation(); onQuote?.(tweet); }}>
            <div className="p-1.5 group-hover:bg-green-400/10 rounded-full"><Icons.Retweet size={15} /></div>
            <span className="text-[11px]">{formatNumber(tweet.retweets)}</span>
          </div>
          <div className="flex items-center gap-1 group hover:text-pink-400 transition-colors">
            <div className="p-1.5 group-hover:bg-pink-400/10 rounded-full"><Icons.Heart size={15} /></div>
            <span className="text-[11px]">{formatNumber(tweet.likes)}</span>
          </div>
          <div className="flex items-center gap-1 group hover:text-blue-400 transition-colors">
            <div className="p-1.5 group-hover:bg-blue-400/10 rounded-full"><Icons.BarChart2 size={15} /></div>
            <span className="text-[11px]">{formatNumber(tweet.views)}</span>
          </div>
          <div className="flex items-center gap-0.5">
            <div className="p-1.5 hover:bg-blue-400/10 hover:text-blue-400 rounded-full transition-colors"><Icons.Bookmark size={15} /></div>
            <div className="p-1.5 hover:bg-blue-400/10 hover:text-blue-400 rounded-full transition-colors"><Icons.Share size={15} /></div>
          </div>
        </div>
      </div>
    </div>
  );
};

interface StanComment {
  id: string;
  name: string;
  handle: string;
  avatar: string;
  content: string;
  timestamp: string;
  likes: number;
  retweets: number;
  replies: number;
  views: number;
  isVerified: boolean;
}

const STAN_ACCOUNTS = [
  {
    name: 'Buffys',
    handle: 'buffys_stan',
    avatar: 'https://pbs.twimg.com/profile_images/1666990480935059457/XZM1G72W_400x400.jpg',
    followers: '420K Followers',
    isVerified: false,
  },
  {
    name: 'agora hills',
    handle: 'agorahills_fan',
    avatar: 'https://pbs.twimg.com/profile_images/2067944334180204544/L3-99nnL_400x400.jpg',
    followers: '25K Followers',
    isVerified: false,
  },
  {
    name: 'laycoded',
    handle: 'laycoded',
    avatar: 'https://pbs.twimg.com/profile_images/2028453475776929793/sRMIWVZl_400x400.jpg',
    followers: '45K Followers',
    isVerified: true,
  },
  {
    name: 'Laya',
    handle: 'laya_heart',
    avatar: 'https://pbs.twimg.com/profile_images/2064557170335911936/hOqEZbCH_400x400.jpg',
    followers: '12K Followers',
    isVerified: false,
  },
  {
    name: 'poppy',
    handle: 'poppystan',
    avatar: 'https://pbs.twimg.com/profile_images/2018284599017672704/COjV2iUN_400x400.jpg',
    followers: '98K Followers',
    isVerified: false,
  },
  {
    name: 'amara ꕤ',
    handle: 'amarastan',
    avatar: 'https://pbs.twimg.com/profile_images/2061288506199060481/gKYcd9vS_400x400.jpg',
    followers: '34K Followers',
    isVerified: false,
  },
  {
    name: 'dion ꕤ',
    handle: 'dionstan',
    avatar: 'https://pbs.twimg.com/profile_images/2068903289769357312/oY9_QZBx_400x400.jpg',
    followers: '19K Followers',
    isVerified: false,
  },
  {
    name: 'Mariah Carey',
    handle: 'MariahCarey_MWR',
    avatar: 'https://pbs.twimg.com/profile_images/2059261974832128000/Hnx4FJfV_400x400.jpg',
    followers: '2.5M Followers',
    isVerified: true,
  }
];


const getSeedNum = (str: string) => {
  const safeStr = String(str || '');
  let hash = 0;
  for (let i = 0; i < safeStr.length; i++) {
    hash = safeStr.charCodeAt(i) + ((hash << 5) - hash);
  }
  return Math.abs(hash);
};

const generateTweetComments = (tweet: Tweet): StanComment[] => {
  const contentLower = String(tweet?.content || '').toLowerCase();
  const seed = getSeedNum(String(tweet?.id || ''));
  
  let sentiment: 'love' | 'hate' | 'spicy' = 'love';
  
  const hasSpicy = [
    'spicy', 'tea', 'drama', 'leak', 'diss', 'beef', 'expose', 'exposing', 
    'shade', 'rumor', 'confront', 'truth', 'secret', 'gossip', 'fired', 
    'called out', 'call out', 'receipts', 'cancel', 'cancelled', 'cancelling',
    'exposed', 'scandal', 'lying', 'fake', 'hater', 'haters', 'clown', 'cheat',
    'cheating', 'shady', 'unmasked', 'bitch', 'clout', 'flop', 'robbed', 'viral'
  ].some(keyword => contentLower.includes(keyword)) || contentLower.includes("viral hit") || contentLower.includes("internet-breaking") || tweet.likes > tweet.views * 0.15;

  const hasFlop = contentLower.includes('flop') || contentLower.includes('penalized') || contentLower.includes('radio silence');
  const isCareerPeak = !!tweet.peakBadge || contentLower.includes('highest-charting') || contentLower.includes('surpassing') || (contentLower.includes('rises to a new peak') && !contentLower.includes('flop'));
  const isHighSuccess = tweet.likes > 2000 || contentLower.includes('milestone') || contentLower.includes('surpassed') || contentLower.includes('#1') || contentLower.includes('gold') || contentLower.includes('platinum') || isCareerPeak;

  if (hasSpicy) {
    sentiment = 'spicy';
  } else if (hasFlop) {
    sentiment = 'hate';
  } else if (isHighSuccess) {
    sentiment = 'love';
  } else {
    const roll = (seed % 100) / 100;
    if (roll < 0.65) {
      sentiment = 'love';
    } else {
      sentiment = 'hate';
    }
  }

  const shuffledStans = [...STAN_ACCOUNTS].sort((a, b) => {
    const sA = getSeedNum(a.name + tweet.id);
    const sB = getSeedNum(b.name + tweet.id);
    return sA - sB;
  });

  const commentCount = 4 + (seed % 3); // 4 to 6 comments
  const activeStans = shuffledStans.slice(0, commentCount);

  const commentsList = activeStans.map((stan, idx) => {
    const pools = {
      Buffys: {
        love: [
          "OMG WE LITERALLY WON! Stream the lead single right now!",
          "nobody is doing it like them right now. iconic.",
          "420K OF US ARE CELEBRATING RIGHT NOW! 👑",
          "deserved so much, the talent is undeniable!"
        ],
        hate: [
          "let's talk about the album sales instead... 💀",
          "oh that's not- we wanted stable numbers",
          "this flopped so hard help- pack it up guys",
          "not the radio silence from the timeline 💀💀💀"
        ],
        spicy: [
          "OMG THE TEA IS SCALCHING... Buffys is sat! 🍿",
          "oh the stans are about to go central-west, buffering...",
          "exposing other artists is my favorite hobby period!"
        ]
      },
      "agora hills": {
        love: [
          "the absolute queen bffr. agora hills did that! 💖",
          "The chart run is so beautiful to watch 🥹",
          "This is actually massive! PROUD OF YOU!",
          "the longevity is unmatched, stream day & night!"
        ],
        hate: [
          "agora hills could never flop but this is questionable",
          "the fall off needs to be studied under a microscope",
          "is this real or is it local stats 😭",
          "pack it up, we're in the trenches today stg"
        ],
        spicy: [
          "Wait, did they really just say that?! The girls are fighting!",
          "oh we are about to get real spicy on here",
          "agora hills stans are fully awake to witness this drama"
        ]
      },
      laycoded: {
        love: [
          "another day, another classic. laycoded always knew this would smash!",
          "Organic hit right here. No payola, just pure vibe!",
          "absolutely cleared the competition. soty is locked in.",
          "the blueprints of excellent music right here."
        ],
        hate: [
          "laycoded going private after this disaster",
          "who is listening to this? genuine question",
          "this is tragic bffr... delete this",
          "the budget was 2 dollars and a dream i fear 💀"
        ],
        spicy: [
          "NOT THE RECEIPTS! laycoded has never been more entertained 😭",
          "spilling the tea raw is crazy, laycoded feels fully fed",
          "well some of your faves are going down today!"
        ]
      },
      Laya: {
        love: [
          "this is so deserved, i'm literally crying stg 😭",
          "YESSSS and we're not dropping anytime soon!",
          "Already? OMG the power they hold!",
          "laya heart is full! we ate and left no crumbs!"
        ],
        hate: [
          "the playlisting fell off, we need to request on radio!",
          "radio silence is deafening... we lost",
          "is this supposed to be impressive? oh okay...",
          "i'm trying so hard to defend you but you're not helping 😭"
        ],
        spicy: [
          "oh my god they chose violence today and I am here for it!",
          "the drama is feeding my soul, keep going!",
          "Laya stans are grabbing the popcorn!"
        ]
      },
      poppy: {
        love: [
          "period! we are eating so good today.",
          "the numbers are insane wtf... we are so back!",
          "we are literally witnessing legend behavior tonight.",
          "poppy said she wanted a hit and she got a megahit! 😭❤️"
        ],
        hate: [
          "maybe social media is not for everybody... packs it up",
          "And they said they would flop... wait, they did flop today 💀",
          "this is tragic oh my god... local hit i guess",
          "let's delete and pretend this never happened"
        ],
        spicy: [
          "the internet is going to break, i am screening this right now!",
          "this shade is generational, poppy is logging off!",
          "the receipts are printing in high definition wtf!!!"
        ]
      },
      "amara ꕤ": {
        love: [
          "WE DID IT! ꕤ The growth is crazy, keep pushing!",
          "Stability on the charts, we love to see it! ꕤ",
          "A stream giant! ꕤ Deserved!",
          "so proud of them ꕤ keep up the amazing vibes!"
        ],
        hate: [
          "it's okay, we move! ꕤ (but silently crying)",
          "the stats are a bit worrying but we keep streaming ꕤ",
          "oh... this is not what we expected ꕤ",
          "let us focus on the next era instead ꕤ"
        ],
        spicy: [
          "drama is fully served. ꕤ my jaw dropped!",
          "she's ꕤ spilling ꕤ the ꕤ whole ꕤ tea!",
          "this shade is so fragrant ꕤ love the messiness!"
        ]
      },
      "dion ꕤ": {
        love: [
          "oh this is a certified smash already. No one can touch them!",
          "Exactly! Everyone go stream again right now.",
          "The numbers don't lie. Absolutely stellar!",
          "amara ꕤ is streaming, dion ꕤ is streaming, we are ALL streaming!"
        ],
        hate: [
          "not the charts sabotaging us... we moving anyways.",
          "stiffs on the timeline... wake up guys!",
          "we're in the trenches",
          "is this account hacked? 😭"
        ],
        spicy: [
          "they are speaking nothing but pure absolute facts. period!",
          "oh dion is eating this drama up, call them out again!",
          "unproblematic faves getting drug into drama is so funny"
        ]
      },
      "Mariah Carey": {
        love: [
          "a vocalist! the talent is actually insane 🦋",
          "giving main pop girl energy, we have no choice but to stream!",
          "absolutely gorgeous, Mariah Carey stans are fully sat!",
          "the vocals actually cleared, this is beautiful!"
        ],
        hate: [
          "she's sweet... i don't know her though 💀",
          "not a whistle note or hit in sight, pack it up",
          "cute local achievement, but the charts are in the trenches",
          "let's leave the singing to the vocalists next time i fear..."
        ],
        spicy: [
          "oh I don't know her but I know the drama is juicy today!",
          "not the tea spilling in high frequency butterfly style 🦋",
          "well someone had to tell the truth, we are listening!"
        ]
      }
    };

    let activeSentiment = sentiment;
    const individualRoll = (getSeedNum(stan.name + tweet.id + '_sentiment') % 100) / 100;
    
    // Stans can be hateful even on high-success posts (milestones, gold, #1, etc.)
    if (isHighSuccess) {
      if (individualRoll < 0.35) {
        activeSentiment = 'hate';
      } else {
        activeSentiment = 'love';
      }
    } else {
      if (sentiment === 'love' && individualRoll > 0.85) {
        activeSentiment = 'hate';
      } else if (sentiment === 'hate' && individualRoll > 0.85) {
        activeSentiment = 'love';
      }
    }

    const pool = pools[stan.name as keyof typeof pools]?.[activeSentiment] || pools[stan.name as keyof typeof pools]?.love;
    const textIdx = (seed + idx) % pool.length;
    let content = pool[textIdx];

    // Perfect context-matched hate replies to something good
    if (activeSentiment === 'hate' && isHighSuccess) {
      const positiveHates = [
        "pure payola bffr, the label bought the whole top 10 💀",
        "packaged with 15 different vinyl variants is crazy to brag about help-",
        "not the filtered streams being in the trenches though 😭",
        "funny because nobody in the real world is actually listening to this",
        "it is freefalling next week anyway, pack it up!",
        "local hit, let's talk about the global numbers instead i fear...",
        "forced viral hit, the budget was 1 million dollars in playola 💀",
        "is this supposed to be impressive? local stats honestly",
        "your label is working overtime, stream real talent instead"
      ];
      content = positiveHates[(seed + idx) % positiveHates.length];
    } else if (activeSentiment === 'love') {
      if (contentLower.includes('surpassed') || contentLower.includes('fastest song')) {
        const sleeperHitLoves = [
          "The way everyone called it a flop on day 1 and now it’s literally everywhere on TikTok 😭",
          "ORGANIC SLEEPER HIT! From day 1 doubts to 100M+ streams, you can't stop real talent!",
          "fastest song to reach this milestone!! organic smash of the year 💖",
          "the longevity and chart stability needs to be studied!",
          "they doubted and now we're breaking records everyday 😭👑"
        ];
        content = sleeperHitLoves[(seed + idx) % sleeperHitLoves.length];
      } else if (contentLower.includes('spotify daily charts in') || contentLower.includes('continents')) {
        const globalDominanceLoves = [
          "Global domination is actually insane, charting in 5+ countries simultaneously!! 🌍🔥",
          "International superstar behavior! We are taking over every continent!",
          "THE GLOBAL IMPACT!! Multilingual smash hit period 👑✨",
          "top 10 across multiple continents... iconic milestone!"
        ];
        content = globalDominanceLoves[(seed + idx) % globalDominanceLoves.length];
      } else if (contentLower.includes('consecutive days at #1')) {
        const streakLoves = [
          "Unstoppable run, literally the defined sound of the decade! 🔥",
          "LONGEST-RUNNING #1 SMASH! The chart stability is unmatched 👑",
          "blocking everyone effortlessly! a generational hit",
          "history in the making every single day, nobody is touching this record!"
        ];
        content = streakLoves[(seed + idx) % streakLoves.length];
      } else if (contentLower.includes('entire top')) {
        const sweepLoves = [
          "A TOTAL TAKEOVER! No skips on this project!! 💿🔥",
          "Locking out the entire Top of the chart is insane superstar behavior 👑",
          "the whole top belong to them!! iconic clean sweep",
          "we really streamed every single track to the top 😭💖"
        ];
        content = sweepLoves[(seed + idx) % sweepLoves.length];
      } else if (contentLower.includes('most listened to artist in the world') || contentLower.includes('monthly listeners on spotify')) {
        const listenerLoves = [
          "Top rank in the whole world... remember when they started? Tears in my eyes 🥹✨",
          "Global domination is so real, everyone is listening to them!",
          "Biggest artist in the world!! The growth has been historic 📈👑",
          "deserves every single listener and stream! pure organic talent"
        ];
        content = listenerLoves[(seed + idx) % listenerLoves.length];
      } else if (contentLower.includes('chart grand slam') || contentLower.includes('billboard 200') && contentLower.includes('artist 100')) {
        const slamLoves = [
          "DOMINATION ACROSS ALL BOARDS! Crown them right now 👑🔥",
          "simultaneous #1 on hot 100 and bb200 is legendary!!",
          "THE FOUR-CROWN ALL-KILL! We made history this week!",
          "undisputed music royalty, nobody else is doing it like this!"
        ];
        content = slamLoves[(seed + idx) % slamLoves.length];
      } else if (contentLower.includes('enters the top 20 on global spotify') || contentLower.includes('originally released as an album track')) {
        const bsideLoves = [
          "THE BEST TRACK ON THE ALBUM FINALLY GETTING ITS JUSTICE!! 😭✨",
          "tiktok found the real masterpiece! single treatment immediately!",
          "organic sleeper hit from the album! viral smash of the year",
          "we always knew this b-side was a hit from day one!"
        ];
        content = bsideLoves[(seed + idx) % bsideLoves.length];
      } else if (contentLower.includes('reaches #1 on us pop radio') || contentLower.includes('peak audience')) {
        const radioLoves = [
          "Radio finally caught up with the streams! Smashing everywhere on airwaves 📻🔥",
          "POP RADIO #1 CROWN! Number one on both streaming and radio!!",
          "The airplay dominance is unreal, every station has it on heavy rotation 👑",
          "multi-format smash hit, everyone in the world is listening!"
        ];
        content = radioLoves[(seed + idx) % radioLoves.length];
      } else if (contentLower.includes('touringdata') || contentLower.includes('sold-out shows')) {
        const tourLoves = [
          "Fighting for my life on Ticketmaster was so worth it!! Phenomenal performer 🎤✨",
          "Highest grossing tour!! Stadium status achieved!",
          "every single show sold out in seconds, true live superstar 🏟️🔥",
          "the greatest live show of this generation hands down!"
        ];
        content = tourLoves[(seed + idx) % tourLoves.length];
      }
    }

    const stanSeed = seed + idx * 17;
    
    // Scale comments so they never exceed the main post's stats (likes & views)
    const statFactor = 0.05 + (stanSeed % 25) / 100; // 5% to 30% of the main post's stats
    let likes = Math.floor(tweet.likes * statFactor);
    if (likes >= tweet.likes) {
      likes = Math.max(0, tweet.likes - 1);
    }
    if (tweet.likes <= 1) {
      likes = 0;
    }

    let views = Math.floor(tweet.views * (statFactor + 0.05));
    if (views >= tweet.views) {
      views = Math.max(0, tweet.views - 1);
    }
    if (tweet.views <= 1) {
      views = 0;
    }

    // Ensure views are greater than or equal to likes but capped by tweet views
    if (views < likes) {
      views = Math.min(tweet.views, likes + (stanSeed % 10));
    }
    if (views >= tweet.views) {
      views = Math.max(0, tweet.views - 1);
    }
    if (likes >= tweet.likes) {
      likes = Math.max(0, tweet.likes - 1);
    }
    if (likes > views) {
      likes = views;
    }

    const retweets = likes > 0 ? Math.max(0, Math.floor(likes * 0.1)) : 0;
    const replies = likes > 0 ? Math.max(0, Math.floor(likes * 0.05)) : 0;

    return {
      id: `comment-${tweet.id}-${stan.handle}-${idx}`,
      name: stan.name,
      handle: stan.handle,
      avatar: stan.avatar,
      content,
      timestamp: '2m',
      likes,
      retweets,
      replies,
      views,
      isVerified: stan.isVerified
    };
  });

  return commentsList;
};

const TweetDetailView: React.FC<{
  tweet: Tweet;
  onBack: () => void;
  onQuote?: (tweet: Tweet) => void;
  isPremiumSubscribed?: boolean;
  badgeColor?: 'blue' | 'gold' | 'grey';
  tweetComments: Record<string, StanComment[]>;
  setTweetComments: React.Dispatch<React.SetStateAction<Record<string, StanComment[]>>>;
  artist: ArtistProfile;
  activeAccount?: { name: string; handle: string; avatar: string | null };
}> = ({ tweet, onBack, onQuote, isPremiumSubscribed = true, badgeColor = 'blue', tweetComments, setTweetComments, artist, activeAccount }) => {
  const [replyInput, setReplyInput] = useState('');

  const comments = useMemo(() => {
    if (tweetComments[tweet.id]) return tweetComments[tweet.id];
    const generated = generateTweetComments(tweet);
    setTweetComments(prev => ({ ...prev, [tweet.id]: generated }));
    return generated;
  }, [tweet.id, tweetComments, setTweetComments, tweet]);

  useEffect(() => {
    const existingComments = tweetComments[tweet.id];
    if (existingComments && existingComments.some(c => (c as any).isAI)) {
      return;
    }

    let active = true;
    const fetchAI = async () => {
      try {
        const rawAi = await generateAIComments(
          tweet.content,
          tweet.authorName,
          { 
            likes: tweet.likes, 
            views: tweet.views, 
            isSuccess: tweet.likes > 2000
          },
          artist.name,
          artist.mainGenre
        );
        
        if (!active) return;
        if (rawAi && Array.isArray(rawAi) && rawAi.length > 0) {
          const formatted: StanComment[] = rawAi.map((rawComment: any, idx: number) => {
            const matchedStan = STAN_ACCOUNTS.find(
              s => s.name.toLowerCase() === rawComment.name.toLowerCase() || 
                   s.handle.toLowerCase() === rawComment.handle.toLowerCase()
            ) || STAN_ACCOUNTS[idx % STAN_ACCOUNTS.length];

            const stanSeed = getSeedNum(matchedStan.name + tweet.id) + idx * 23;
            const factorNum = (stanSeed % 30) + 5; // 5% to 35% of the main post
            let likes = Math.floor(tweet.likes * (factorNum / 100));
            if (likes >= tweet.likes) {
              likes = Math.max(0, tweet.likes - 1);
            }
            if (tweet.likes <= 1) {
              likes = 0;
            }

            let views = Math.floor(tweet.views * ((factorNum + 5 + (stanSeed % 10)) / 100));
            if (views >= tweet.views) {
              views = Math.max(0, tweet.views - 1);
            }
            if (tweet.views <= 1) {
              views = 0;
            }

            if (views < likes) {
              views = Math.min(tweet.views, likes + (stanSeed % 15));
            }
            if (views >= tweet.views) {
              views = Math.max(0, tweet.views - 1);
            }
            if (likes >= tweet.likes) {
              likes = Math.max(0, tweet.likes - 1);
            }
            if (likes > views) {
              likes = views;
            }

            const retweets = likes > 0 ? Math.max(0, Math.floor(likes * 0.1)) : 0;
            const replies = likes > 0 ? Math.max(0, Math.floor(likes * 0.05)) : 0;

            const com: any = {
              id: `comment-${tweet.id}-${matchedStan.handle}-${idx}-ai`,
              name: matchedStan.name,
              handle: matchedStan.handle,
              avatar: matchedStan.avatar,
              content: rawComment.content,
              timestamp: '2m',
              likes,
              retweets,
              replies,
              views,
              isVerified: matchedStan.isVerified,
              isAI: true
            };
            return com;
          });

          setTweetComments(prev => ({
            ...prev,
            [tweet.id]: formatted
          }));
        }
      } catch (err) {
        console.warn("AI dynamic comments generation failed/bypassed: ", err);
      }
    };

    fetchAI();

    return () => {
      active = false;
    };
  }, [tweet.id, artist.name, artist.mainGenre, tweet.content, tweet.authorName, tweet.likes, tweet.views, setTweetComments]);

  const handlePostReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyInput.trim()) return;

    const replyAuthorName = activeAccount?.name || artist.name;
    const replyAuthorHandle = activeAccount?.handle || artist.name.replace(/\s+/g, '').toLowerCase();
    const replyAuthorAvatar = activeAccount?.avatar || artist.profilePic || '';

    const newUserReply: StanComment = {
      id: `comment-user-${Date.now()}-${Math.random()}`,
      name: replyAuthorName,
      handle: replyAuthorHandle,
      avatar: replyAuthorAvatar,
      content: replyInput.trim(),
      timestamp: 'Just now',
      likes: 0,
      retweets: 0,
      replies: 0,
      views: 1,
      isVerified: isPremiumSubscribed
    };

    setTweetComments(prev => ({
      ...prev,
      [tweet.id]: [newUserReply, ...comments]
    }));
    setReplyInput('');
  };

  const isPlayer = !!tweet.isPlayerTweet;
  const { resolveSecondPic, artistSongs, artistProfilePic } = React.useContext(TweetContext);
  const secondPic = resolveSecondPic ? resolveSecondPic(tweet) : tweet.headerMedia;
  const detailCollage = resolveChartCollage(tweet, artistSongs, artistProfilePic);

  return (
    <div className="flex-1 overflow-y-auto custom-scroll flex flex-col bg-black">
      <div className="sticky top-0 z-20 backdrop-blur-md bg-black/80 flex items-center gap-4 px-3 py-2.5 border-b border-zinc-800 shrink-0">
        <button type="button" onClick={onBack} className="p-1.5 hover:bg-zinc-900 rounded-full transition-colors text-zinc-400 hover:text-white">
          <Icons.ArrowLeft />
        </button>
        <span className="text-lg font-bold text-white">Post</span>
      </div>

      <div className="p-3.5 border-b border-zinc-800">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-full bg-zinc-800 shrink-0 overflow-hidden">
            <TweetAvatar avatar={tweet.authorAvatar} handle={tweet.authorHandle} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1">
              <span className="font-extrabold text-white text-[15px] hover:underline cursor-pointer truncate">{tweet.authorName}</span>
              {isPlayer ? (
                isPremiumSubscribed && <ArtistVerifiedBadge color={badgeColor} size={15} />
              ) : (
                tweet.isVerified && <Icons.Verified />
              )}
            </div>
            <p className="text-zinc-500 text-[13px] truncate">@{tweet.authorHandle}</p>
          </div>
        </div>

        <div className="mt-3 text-white text-[17px] leading-snug font-normal whitespace-pre-wrap break-words">
          {renderTweetContent(detailCollage ? detailCollage.headerText : tweet.content)}
        </div>

        {tweet.quotedTweet && (
          <div className="mt-3">
            <QuotedTweetBox tweet={tweet.quotedTweet} />
          </div>
        )}

        {tweet.snapshotData ? (
          <div className="mt-3">
            <SnapshotCard data={tweet.snapshotData} tweetId={tweet.id} tweetContent={tweet.content} />
          </div>
        ) : tweet.femaleRapDebutData ? (
          <FemaleRapLeadDebutCard data={tweet.femaleRapDebutData} artistProfilePic={artistProfilePic} />
        ) : detailCollage ? (
          <ChartCollageCard collage={detailCollage} artistProfilePic={artistProfilePic} />
        ) : (
          <TweetMediaFrame tweet={tweet} isDetail={true} />
        )}

        <div className="mt-3 py-2.5 border-b border-zinc-800/60 text-[13px] text-zinc-500 font-medium">
          {tweet.timestamp} · <span className="text-white font-bold">{formatNumber(tweet.views)}</span> <span className="text-zinc-500">Views</span>
        </div>

        <div className="py-2.5 border-b border-zinc-800/60 flex flex-wrap gap-x-4 gap-y-1 text-[13px]">
          <div>
            <span className="font-extrabold text-white">{formatNumber(tweet.retweets)}</span> <span className="text-zinc-500">Retweets</span>
          </div>
          <div>
            <span className="font-extrabold text-white">{formatNumber(Math.floor(tweet.retweets * 0.4))}</span> <span className="text-zinc-500">Quotes</span>
          </div>
          <div>
            <span className="font-extrabold text-white">{formatNumber(tweet.likes)}</span> <span className="text-zinc-500">Likes</span>
          </div>
          <div>
            <span className="font-extrabold text-white">{formatNumber(Math.floor(tweet.likes * 0.12))}</span> <span className="text-zinc-500">Bookmarks</span>
          </div>
        </div>

        <div className="flex justify-around py-1 border-b border-zinc-800/60 text-zinc-500">
          <button type="button" className="p-2 hover:bg-blue-400/10 hover:text-blue-500 rounded-full transition-colors flex items-center justify-center">
            <Icons.MessageCircle size={19} />
          </button>
          <button type="button" onClick={() => onQuote?.(tweet)} className="p-2 hover:bg-green-400/10 hover:text-green-500 rounded-full transition-colors flex items-center justify-center">
            <Icons.Retweet size={19} />
          </button>
          <button type="button" className="p-2 hover:bg-pink-400/10 hover:text-pink-500 rounded-full transition-colors flex items-center justify-center">
            <Icons.Heart size={19} />
          </button>
          <button type="button" className="p-2 hover:bg-blue-400/10 hover:text-blue-500 rounded-full transition-colors flex items-center justify-center">
            <Icons.Bookmark size={19} />
          </button>
          <button type="button" className="p-2 hover:bg-blue-400/10 hover:text-blue-500 rounded-full transition-colors flex items-center justify-center">
            <Icons.Share size={19} />
          </button>
        </div>

        <form onSubmit={handlePostReply} className="flex gap-2.5 pt-3 items-start animate-fade-in">
          <div className="w-9 h-9 rounded-full bg-zinc-800 overflow-hidden shrink-0">
            {activeAccount?.avatar ? (
              <img src={activeAccount.avatar} className="w-full h-full object-cover" />
            ) : artist.profilePic ? (
              <img src={artist.profilePic} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-zinc-700 text-white font-black text-sm">{(activeAccount?.name || artist.name)[0]}</div>
            )}
          </div>
          <div className="flex-1 space-y-2 min-w-0">
            <input 
              type="text" 
              value={replyInput}
              onChange={e => setReplyInput(e.target.value)}
              placeholder="Post your reply" 
              className="w-full bg-transparent text-[15px] text-white outline-none placeholder:text-zinc-600 font-sans"
            />
            {replyInput.trim() && (
              <div className="flex justify-end">
                <button type="submit" className="bg-[#1d9bf0] hover:bg-[#1a8cd8] text-white px-4 py-1 rounded-full font-bold text-[12px] transition-colors shadow">
                  Reply
                </button>
              </div>
            )}
          </div>
        </form>
      </div>

      <div className="divide-y divide-zinc-800">
        {comments.map((comment) => (
          <div key={comment.id} className="px-3.5 py-3 hover:bg-white/[0.01] transition-colors flex gap-2.5">
            <div className="w-9 h-9 rounded-full bg-zinc-800 shrink-0 overflow-hidden">
              <img src={comment.avatar} className="w-full h-full object-cover" alt={comment.name} referrerPolicy="no-referrer" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1 text-[13px] min-w-0">
                <span className="font-bold text-white hover:underline truncate">{comment.name}</span>
                {comment.isVerified && <Icons.Verified />}
                <span className="text-zinc-500 text-[12px] truncate max-w-[90px]">@{comment.handle}</span>
                <span className="text-zinc-500 shrink-0">·</span>
                <span className="text-zinc-500 text-[12px] hover:underline shrink-0">{comment.timestamp}</span>
              </div>
              <p className="text-white text-[14px] mt-0.5 leading-snug whitespace-pre-wrap break-words">
                {comment.content}
              </p>

              <div className="flex justify-between mt-2 text-zinc-500 w-full pr-4">
                <div className="flex items-center gap-1 group hover:text-blue-400 cursor-pointer transition-colors">
                  <div className="p-1 group-hover:bg-blue-400/10 rounded-full"><Icons.MessageCircle size={14} /></div>
                  <span className="text-[11px]">{formatNumber(comment.replies)}</span>
                </div>
                <div className="flex items-center gap-1 group hover:text-green-400 cursor-pointer transition-colors">
                  <div className="p-1 group-hover:bg-green-400/10 rounded-full"><Icons.Retweet size={14} /></div>
                  <span className="text-[11px]">{formatNumber(comment.retweets)}</span>
                </div>
                <div className="flex items-center gap-1 group hover:text-pink-400 cursor-pointer transition-colors">
                  <div className="p-1 group-hover:bg-pink-400/10 rounded-full"><Icons.Heart size={14} /></div>
                  <span className="text-[11px]">{formatNumber(comment.likes)}</span>
                </div>
                <div className="flex items-center gap-1 group hover:text-blue-400 cursor-pointer transition-colors">
                  <div className="p-1 group-hover:bg-blue-400/10 rounded-full"><Icons.BarChart2 size={14} /></div>
                  <span className="text-[11px]">{formatNumber(comment.views)}</span>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

const TwitterApp: React.FC<TwitterAppProps> = ({ artist, onUpdateArtist, onBack }) => {
  const [activeTab, setActiveTab] = useState<'Home' | 'Profile' | 'Premium' | 'Spaces'>('Home');
  const [profileSubTab, setProfileSubTab] = useState<'Posts' | 'Replies' | 'Media' | 'Insights'>('Posts');
  const [tweetContent, setTweetContent] = useState('');
  const [quotingTweet, setQuotingTweet] = useState<Tweet | null>(null);
  const [selectedQuoteStyle, setSelectedQuoteStyle] = useState<'humble' | 'brag' | 'humorous' | null>(null);
  const [appNotification, setAppNotification] = useState<string | null>(null);
  const [isTweeting, setIsTweeting] = useState(false);
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [selectedTweet, setSelectedTweet] = useState<Tweet | null>(null);
  const [tweetComments, setTweetComments] = useState<Record<string, StanComment[]>>({});
  
  // Perspective and author states for group vs member feeds
  const [currentPerspectiveId, setCurrentPerspectiveId] = useState<string | null>(artist.activeMemberPerspectiveId || null);
  const [composerAuthorId, setComposerAuthorId] = useState<string | null>(artist.activeMemberPerspectiveId || null);
  const [showAccountSwitcher, setShowAccountSwitcher] = useState(false);
  const [showPosterPicker, setShowPosterPicker] = useState(false);

  const activePerspectiveMember = useMemo(() => {
    if (!currentPerspectiveId || !artist.groupMembers) return null;
    return artist.groupMembers.find(m => m.id === currentPerspectiveId) || null;
  }, [currentPerspectiveId, artist.groupMembers]);

  const activeAccount = useMemo(() => {
    if (activePerspectiveMember) {
      const memberAvatar = activePerspectiveMember.avatar || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=500";
      return {
        id: activePerspectiveMember.id,
        name: activePerspectiveMember.name,
        handle: activePerspectiveMember.name.replace(/\s+/g, '').toLowerCase(),
        avatar: memberAvatar,
        header: activePerspectiveMember.headerPic || memberAvatar,
        followers: activePerspectiveMember.twitterFollowers ?? Math.floor((activePerspectiveMember.soloFollowers || 5000) * 0.5),
        following: 0,
        isGroup: false,
      };
    }
    return {
      id: 'group',
      name: artist.name,
      handle: artist.name.replace(/\s+/g, '').toLowerCase(),
      avatar: artist.profilePic,
      header: artist.headerPic,
      followers: artist.stats.twitterFollowers || 1000,
      following: artist.stats.twitterFollowing || 0,
      isGroup: true,
    };
  }, [activePerspectiveMember, artist]);

  // X Premium / Twitter Blue state variables
  const [isPremiumSubscribed, setIsPremiumSubscribed] = useState<boolean>(() => {
    const saved = localStorage.getItem(`x_premium_active_${artist.name}`);
    return saved !== null ? saved === 'true' : true; // Default to true so they start verified
  });

  const [autoRenew, setAutoRenew] = useState<boolean>(() => {
    const saved = localStorage.getItem(`x_premium_autorenew_${artist.name}`);
    return saved !== null ? saved === 'true' : true;
  });

  const [badgeColor, setBadgeColor] = useState<'blue' | 'gold' | 'grey'>(() => {
    const saved = localStorage.getItem(`x_premium_badge_${artist.name}`);
    return (saved as any) || 'blue';
  });

  const [claimedAdRevenue, setClaimedAdRevenue] = useState<number>(() => {
    const saved = localStorage.getItem(`x_premium_claimed_${artist.name}`);
    return saved !== null ? parseFloat(saved) : 0;
  });

  const [editName, setEditName] = useState(activeAccount.name);
  const [editBio, setEditBio] = useState(`Recording Artist | ${artist.mainGenre} | Official Account 🎵`);
  const [editProfilePic, setEditProfilePic] = useState(activeAccount.avatar);
  const [editHeaderPic, setEditHeaderPic] = useState(activeAccount.header);

  useEffect(() => {
    setEditName(activeAccount.name);
    setEditProfilePic(activeAccount.avatar);
    setEditHeaderPic(activeAccount.header);
    setEditBio(activePerspectiveMember ? `Solo Artist • Member of ${artist.name} 🎵` : `Recording Artist | ${artist.mainGenre} | Official Account 🎵`);
  }, [activeAccount, activePerspectiveMember, artist.name, artist.mainGenre]);

  const profileEditRef = useRef<HTMLInputElement>(null);
  const headerEditRef = useRef<HTMLInputElement>(null);
  const composerMediaInputRef = useRef<HTMLInputElement>(null);
  const [attachProfileCard, setAttachProfileCard] = useState(true);
  const [composerUploadedMedia, setComposerUploadedMedia] = useState<string | null>(null);

  const showAppNotification = (msg: string) => {
    setAppNotification(msg);
    setTimeout(() => {
      setAppNotification(null);
    }, 4500);
  };

  const getTweetSoloMember = (t: Tweet) => {
    if (!t || !artist.groupMembers || artist.groupMembers.length === 0) return null;
    const tId = t.id != null ? String(t.id) : '';
    const contentLower = String(t.content || '').toLowerCase();
    const authorNameLower = String(t.authorName || '').toLowerCase();
    const authorHandleLower = String(t.authorHandle || '').toLowerCase();
    
    // 1. Direct memberId match
    if (t.memberId) {
      const match = artist.groupMembers.find(m => m && m.id === t.memberId);
      if (match) return match;
    }
    
    // 2. Author is a member
    const authorMatch = artist.groupMembers.find(m => {
      if (!m || !m.name) return false;
      const mLower = String(m.name).toLowerCase();
      return mLower === authorNameLower || mLower.replace(/\s+/g, '') === authorHandleLower;
    });
    if (authorMatch) return authorMatch;

    // 3. Check if tweet references a solo song by a member
    const allSongs = artist.songs || [];
    for (const member of artist.groupMembers) {
      if (!member || !member.name) continue;
      const memberNameLower = String(member.name).toLowerCase();
      const memberStageLower = member.stageName ? String(member.stageName).toLowerCase() : '';
      const memberSongs = allSongs.filter(s => s && (s.memberId === member.id || String(s.artistName || '').toLowerCase() === memberNameLower || (memberStageLower && String(s.artistName || '').toLowerCase() === memberStageLower)));
      for (const song of memberSongs) {
        const titleLower = String(song.title || '').toLowerCase();
        if (
          (tId && song.id && tId.includes(String(song.id))) ||
          (titleLower && (
            contentLower.includes(`“${titleLower}”`) ||
            contentLower.includes(`"${titleLower}"`) ||
            contentLower.includes(`'${titleLower}'`) ||
            contentLower.includes(`${titleLower} —`) ||
            contentLower.includes(`. ${titleLower}`)
          ))
        ) {
          return member;
        }
      }
      if ((memberNameLower && contentLower.includes(memberNameLower)) || (memberStageLower && contentLower.includes(memberStageLower))) {
        return member;
      }
    }

    return null;
  };

  const resolveTweetSecondPic = (tweet: Tweet): string | null => {
    if (tweet.headerMedia) {
      return tweet.headerMedia;
    }
    if (tweet.memberId && artist.groupMembers) {
      const m = artist.groupMembers.find(mem => mem.id === tweet.memberId);
      if (m?.avatar) return m.avatar;
    }
    const soloMember = getTweetSoloMember(tweet);
    if (soloMember?.avatar) {
      return soloMember.avatar;
    }
    if (activePerspectiveMember?.avatar) {
      return activePerspectiveMember.avatar;
    }
    return artist.profilePic;
  };

  const isPlayerTweet = (t: Tweet) => {
    const soloMember = getTweetSoloMember(t);

    if (activePerspectiveMember) {
      // In solo perspective: ONLY player tweets by this specific solo member
      if (soloMember) {
        return soloMember.id === activePerspectiveMember.id && Boolean(t.isPlayerTweet);
      }
      return Boolean(
        t.isPlayerTweet && (
          t.memberId === activePerspectiveMember.id ||
          t.authorName?.toLowerCase() === activePerspectiveMember.name.toLowerCase() ||
          t.authorHandle?.toLowerCase() === activePerspectiveMember.name.replace(/\s+/g, '').toLowerCase()
        )
      );
    }

    // In group perspective: solo member tweets NEVER belong on group profile
    if (soloMember) {
      return false;
    }

    // Must be group's own player tweet
    return Boolean(
      t.isPlayerTweet &&
      !t.memberId &&
      (t.authorName === artist.name || t.authorHandle === artist.name.replace(/\s+/g, '').toLowerCase())
    );
  };

  const formatTweetForSoloPerspective = (tweet: Tweet, member: NonNullable<ArtistProfile['groupMembers']>[number]): Tweet => {
    const defaultBanner = "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=1500&auto=format&fit=crop&q=80";
    const memberAvatar = member.avatar || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=500";
    const memberHeader = (member.headerPic && member.headerPic !== member.avatar) 
      ? member.headerPic 
      : ((artist.headerPic && artist.headerPic !== artist.profilePic) ? artist.headerPic : defaultBanner);
    const groupName = String(artist.name || '');
    const groupHandle = groupName.replace(/\s+/g, '').toLowerCase();
    const memberName = String(member.name || 'Member');
    const memberHandle = memberName.replace(/\s+/g, '').toLowerCase();

    const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const escapedGroupName = escapeRegex(groupName);

    // 1. Sanitize content if it refers to the artist with the group's name instead of the member's name
    let content = String(tweet.content || '');
    if (groupName && groupName.toLowerCase() !== memberName.toLowerCase()) {
      content = content.replace(new RegExp(`joins ${escapedGroupName} as the only act from the group`, 'gi'), `becomes the only act`);
      content = content.replace(new RegExp(`joins ${escapedGroupName} as`, 'gi'), `becomes the only act as`);
      content = content.replace(new RegExp(`the only act from ${escapedGroupName}`, 'gi'), `the only solo act`);
      content = content.replace(new RegExp(`from the group\\b`, 'gi'), `as a solo act`);
      content = content.replace(new RegExp(`from the group`, 'gi'), `as a solo act`);
      content = content.replace(new RegExp(`the group\\b`, 'gi'), `their solo career`);
      content = content.replace(new RegExp(`becomes the (\\w+) member of ${escapedGroupName} to officially release a solo single`, 'gi'), `officially releases their debut solo single`);
      content = content.replace(new RegExp(`member of ${escapedGroupName}`, 'gi'), `solo artist`);
      content = content.replace(new RegExp(`${escapedGroupName}['’]s`, 'gi'), `${memberName}’s`);
      content = content.replace(new RegExp(`by ${escapedGroupName}`, 'gi'), `by ${memberName}`);
      content = content.replace(new RegExp(`from ${escapedGroupName}`, 'gi'), `from ${memberName}`);
      content = content.replace(new RegExp(`of ${escapedGroupName}`, 'gi'), `of ${memberName}`);
      content = content.replace(new RegExp(`@${escapeRegex(groupHandle)}`, 'gi'), `@${memberHandle}`);
      content = content.replace(new RegExp(escapedGroupName, 'gi'), memberName);
    }

    // 2. The solo member twitter ONLY uses the solo member profile pic and header for all of their tweets!
    const isGroupPhoto = (url: string | null | undefined): boolean => {
      if (!url) return false;
      if (url === memberAvatar || url === memberHeader) return false;
      if (member.avatar && url === member.avatar) return false;
      if (member.headerPic && url === member.headerPic) return false;
      if (artist.profilePic && (url === artist.profilePic || url.includes(artist.profilePic.split('?')[0]))) return true;
      if (artist.headerPic && (url === artist.headerPic || url.includes(artist.headerPic.split('?')[0]))) return true;

      const groupPresets = [
        'photo-1514525253161',
        'photo-1470225620780',
        'photo-1493225457124',
        'photo-1501386761578',
        'photo-1511671782779',
        'photo-1508700115892',
        'photo-1459749411175'
      ];
      if (groupPresets.some(preset => url.includes(preset))) {
        return true;
      }
      if (artist.groupMembers && artist.groupMembers.some(m => m.id !== member.id && (url === m.avatar || url === m.headerPic))) {
        return true;
      }
      return false;
    };

    const tweetIdStr = tweet.id != null ? String(tweet.id) : '';
    const tweetContentStr = String(tweet.content || '');
    const isHeaderTweet = (
      (tweetIdStr && (
        tweetIdStr.startsWith('cd-spotify-song-debut') ||
        tweetIdStr.startsWith('cd-spotify-album-debut') ||
        tweetIdStr.startsWith('cd-spotify-day1') ||
        tweetIdStr.startsWith('cd-debut-') ||
        tweetIdStr.startsWith('cd-first-day-report') ||
        tweetIdStr.startsWith('cd-biggest-') ||
        tweetIdStr.startsWith('cd-genre-debut') ||
        tweetIdStr.startsWith('cd-country-no1') ||
        tweetIdStr.startsWith('cd-top5-streak') ||
        tweetIdStr.startsWith('cd-sync-sleeper') ||
        tweetIdStr.startsWith('cd-gainer') ||
        tweetIdStr.startsWith('cd-us-peak') ||
        tweetIdStr.startsWith('cd-uk-peak') ||
        tweetIdStr.startsWith('cd-uk-no1') ||
        tweetIdStr.startsWith('cd-uk-top10') ||
        tweetIdStr.startsWith('cd-top10-reenter') ||
        tweetIdStr.startsWith('cd-uk-top3-occupy') ||
        tweetIdStr.startsWith('cd-album-top50-all') ||
        tweetIdStr.startsWith('cd-uk-album-top40-all') ||
        tweetIdStr.startsWith('cd-us-top5-occupy') ||
        tweetIdStr.startsWith('popbase-debut')
      )) ||
      (tweetContentStr && (
        tweetContentStr.includes('biggest debuts on Spotify') ||
        tweetContentStr.includes('biggest album debuts on Spotify') ||
        tweetContentStr.includes('Daily Top Songs') ||
        tweetContentStr.includes('first-day streams') ||
        tweetContentStr.includes('first day streams') ||
        tweetContentStr.includes('first day on Spotify') ||
        tweetContentStr.includes('first full day of release on Spotify') ||
        tweetContentStr.includes('biggest streaming debut of all time') ||
        tweetContentStr.includes('biggest debut')
      ))
    );

    const isTalkShowLogo = tweetIdStr.includes('booking') || 
                           tweetIdStr.includes('pop-base-booking') || 
                           tweetIdStr.includes('talk-show') || 
                           (Boolean(tweet.headerMedia) && !isGroupPhoto(tweet.headerMedia) && tweet.headerMedia !== artist.headerPic && tweet.headerMedia !== artist.profilePic);
    
    let headerMedia = tweet.headerMedia;
    let media = tweet.media;

    if (isHeaderTweet) {
      headerMedia = memberHeader;
      media = memberAvatar;
    } else {
      headerMedia = isTalkShowLogo ? tweet.headerMedia : (tweet.headerMedia ? memberAvatar : undefined);
      if (Array.isArray(media)) {
        media = media.map((m, idx) => isGroupPhoto(m) ? memberAvatar : m);
      } else if (typeof media === 'string') {
        if (isGroupPhoto(media)) {
          media = memberAvatar;
          if (!isTalkShowLogo) {
            headerMedia = memberAvatar;
          }
        }
      }
    }

    let authorName = tweet.authorName;
    let authorHandle = tweet.authorHandle;
    let authorAvatar = tweet.authorAvatar;
    if (tweet.isPlayerTweet || tweet.authorName === groupName || tweet.authorHandle === groupHandle) {
      authorName = member.name;
      authorHandle = memberHandle;
      authorAvatar = memberAvatar;
    } else if (isGroupPhoto(authorAvatar)) {
      authorAvatar = memberAvatar;
    }

    let quotedTweet = tweet.quotedTweet;
    if (quotedTweet) {
      quotedTweet = formatTweetForSoloPerspective(quotedTweet, member);
    }

    let snapshotData = tweet.snapshotData;
    if (snapshotData && snapshotData.artistName === groupName) {
      snapshotData = {
        ...snapshotData,
        artistName: member.name
      };
    }

    return {
      ...tweet,
      content,
      authorName,
      authorHandle,
      authorAvatar,
      headerMedia,
      media,
      quotedTweet,
      snapshotData,
      memberId: member.id,
    };
  };

  const handleSelectAuthor = (authorName: string, memberId?: string) => {
    if (!artist.groupMembers || artist.groupMembers.length === 0) return;
    const matched = artist.groupMembers.find(m => m.id === memberId || m.name.toLowerCase() === authorName.toLowerCase());
    if (matched) {
      setCurrentPerspectiveId(matched.id);
      setComposerAuthorId(matched.id);
      setActiveTab('Profile');
      showAppNotification(`Switched to @${matched.name.replace(/\s+/g, '').toLowerCase()}'s personal Twitter feed.`);
    } else if (authorName.toLowerCase() === artist.name.toLowerCase()) {
      setCurrentPerspectiveId(null);
      setComposerAuthorId(null);
      setActiveTab('Profile');
      showAppNotification(`Switched to ${artist.name}'s Group Twitter feed.`);
    }
  };

  const handlePostTweet = () => {
    if (!tweetContent.trim() && !quotingTweet) return;
    if (tweetContent.length > 280) return;
    setIsTweeting(true);

    const followers = activeAccount.followers || 1000;
    
    // Custom boosts for quote tweets based on commentary style
    let extraViewsMultiplier = 1;
    let extraLikesMultiplier = 1;
    if (quotingTweet && selectedQuoteStyle) {
      if (selectedQuoteStyle === 'brag') {
        extraViewsMultiplier = 1.8;
        extraLikesMultiplier = 1.4;
      } else if (selectedQuoteStyle === 'humorous') {
        extraViewsMultiplier = 1.6;
        extraLikesMultiplier = 1.5;
      } else if (selectedQuoteStyle === 'humble') {
        extraViewsMultiplier = 1.2;
        extraLikesMultiplier = 1.7;
      }
    }

    // Apply Premium visibility multiplier OR negative non-verification penality
    let premiumVisibilityModifier = 1.0;
    if (isPremiumSubscribed) {
      // Premium members get a Priority Boost (1.25x views/likes)
      premiumVisibilityModifier = 1.25;
    } else {
      // Non-premium posts suffer severe reach suppression (70% penalization!)
      premiumVisibilityModifier = 0.3;
    }

    // Roll for performance tier: Hit, Decent, or Flop
    const roll = Math.random();
    let performanceTier: 'hit' | 'decent' | 'flop' = 'decent';
    let performanceMultiplier = 1.0;
    let performanceMsg = "";

    const contentLower = tweetContent.toLowerCase();
    const isSpicyOrTea = [
      'spicy', 'tea', 'drama', 'leak', 'diss', 'beef', 'expose', 'exposing', 
      'shade', 'rumor', 'confront', 'truth', 'secret', 'gossip', 'fired', 
      'called out', 'call out', 'receipts', 'cancel', 'cancelled', 'cancelling',
      'exposed', 'scandal', 'lying', 'fake', 'hater', 'haters', 'clown', 'cheat',
      'cheating', 'shady', 'unmasked', 'bitch', 'clout', 'flop', 'robbed'
    ].some(keyword => contentLower.includes(keyword)) || (selectedQuoteStyle && ['brag', 'humorous'].includes(selectedQuoteStyle));

    const hitChance = isSpicyOrTea ? 0.75 : 0.15;
    let isMassiveHit = false;

    if (roll < hitChance) {
      performanceTier = 'hit';
      // 20% chance of a hit tweet being a MASSIVE hit
      const isMassive = Math.random() < 0.20;
      if (isMassive) {
        isMassiveHit = true;
        performanceMultiplier = 25.0 + Math.random() * 35.0; // 25.0x to 60.0x internet breaking!
        performanceMsg = "🎉 VIRAL HIT! Your tweet went absolutely viral! Massive view spikes and praise!"; // Do not tell the player about spicy/tea directly, but keeping a similar excitement
      } else {
        performanceMultiplier = 4.5 + Math.random() * 5.5; // Huge 4.5x - 10.0x viral explosion!
        performanceMsg = "🎉 VIRAL HIT! Your tweet went absolutely viral! Massive view spikes and praise!";
      }
    } else if (roll < (isSpicyOrTea ? 0.95 : 0.70)) {
      performanceTier = 'decent';
      performanceMultiplier = 0.85 + Math.random() * 0.4; // 0.85x - 1.25x (decent)
      performanceMsg = "📊 DECENT: Your tweet received solid, healthy organic engagement.";
    } else {
      performanceTier = 'flop';
      performanceMultiplier = 0.03 + Math.random() * 0.12; // 3% to 15% (flop)
      performanceMsg = "💀 FLOPPED: This tweet flopped hard. Complete radio silence from the timeline.";
    }

    const calcLikes = Math.floor(followers * (0.015 + Math.random() * 0.02) * extraLikesMultiplier * premiumVisibilityModifier * performanceMultiplier) + Math.round(Math.random() * 8 + 3);
    const calcRetweets = Math.floor(followers * (0.003 + Math.random() * 0.004) * extraViewsMultiplier * premiumVisibilityModifier * performanceMultiplier) + Math.round(Math.random() * 4 + 1);
    const calcReplies = Math.floor(followers * (0.001 + Math.random() * 0.002) * premiumVisibilityModifier * performanceMultiplier) + Math.round(Math.random() * 3 + 1);
    const calcViews = isMassiveHit 
      ? Math.floor(followers * (15.0 + Math.random() * 30.0) * extraViewsMultiplier * premiumVisibilityModifier * performanceMultiplier) + Math.round(Math.random() * 5000 + 10000)
      : Math.min(followers * 35, Math.floor(followers * (0.4 + Math.random() * 0.6) * extraViewsMultiplier * premiumVisibilityModifier * performanceMultiplier) + Math.round(Math.random() * 40 + 80));

    let authorMember = artist.groupMembers?.find(m => m.id === (composerAuthorId || currentPerspectiveId));
    if (!authorMember && artist.groupMembers && artist.groupMembers.length > 0) {
      const contentLower = tweetContent.toLowerCase();
      const mentioned = artist.groupMembers.filter(m => 
        contentLower.includes(m.name.toLowerCase()) || 
        contentLower.includes(m.name.replace(/\s+/g, '').toLowerCase())
      );
      if (mentioned.length === 1) {
        authorMember = mentioned[0];
      }
    }

    const postAuthorName = authorMember ? authorMember.name : (activeAccount.name || artist.name);
    const postAuthorHandle = authorMember ? authorMember.name.replace(/\s+/g, '').toLowerCase() : (activeAccount.handle || artist.name.replace(/\s+/g, '').toLowerCase());
    const postAuthorAvatar = authorMember 
      ? (authorMember.avatar || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=500") 
      : (activeAccount.avatar || artist.profilePic);
    const postMemberId = authorMember ? authorMember.id : (activePerspectiveMember?.id || undefined);

    const resolvedPostHeader = (authorMember ? (authorMember.headerPic || artist.headerPic) : (artist.headerPic || activeAccount.header)) || "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=1500&auto=format&fit=crop&q=80";

    let postMedia: string | string[] | undefined = composerUploadedMedia || undefined;
    let postHeaderMedia: string | undefined = undefined;
    if (!composerUploadedMedia || attachProfileCard) {
      postMedia = postAuthorAvatar;
      postHeaderMedia = postAuthorAvatar;
    }

    const newTweet: Tweet = {
      id: Math.random().toString(36).substring(2, 11) + Date.now().toString(36),
      authorHandle: postAuthorHandle,
      authorName: postAuthorName,
      memberId: postMemberId,
      authorAvatar: postAuthorAvatar,
      content: tweetContent,
      timestamp: 'Just now',
      likes: calcLikes,
      retweets: calcRetweets,
      replies: calcReplies,
      views: calcViews,
      isVerified: isPremiumSubscribed,
      quotedTweet: quotingTweet,
      isPlayerTweet: true,
      media: postMedia,
      headerMedia: postHeaderMedia,
      postedDay: (artist.currentYear * 365) + (artist.currentMonth * 30) + artist.currentDay
    };

    setAttachProfileCard(true);
    setComposerUploadedMedia(null);

    setTimeout(() => {
      let updatedStats = { ...artist.stats };
      let updatedBoosts = [...(artist.activeBoosts || [])];
      let toastMsg = performanceMsg;

      // Follower gains on tweet
      const baseTwitterGain = Math.floor(Math.random() * 450) + 200;
      const baseTotalGain = Math.floor(Math.random() * 300) + 150;
      updatedStats.twitterFollowers = (updatedStats.twitterFollowers || 0) + baseTwitterGain;
      updatedStats.followers = (updatedStats.followers || 0) + baseTotalGain;

      if (performanceTier === 'hit') {
        const multiplierFactor = isMassiveHit ? 6.5 : 1.0;
        const twitterFolGain = Math.max(isMassiveHit ? 5000 : 250, Math.floor(followers * (0.03 + Math.random() * 0.04) * multiplierFactor));
        const folGain = Math.max(isMassiveHit ? 12000 : 500, Math.floor(artist.stats.followers * (0.01 + Math.random() * 0.02) * multiplierFactor));
        updatedStats.twitterFollowers += twitterFolGain;
        updatedStats.followers += folGain;
        if (isMassiveHit) {
          toastMsg += `\n🚀 INTERNET-BREAKING GAINS: Gained +${twitterFolGain.toLocaleString()} Twitter followers & +${folGain.toLocaleString()} total listeners in the massive buzz!`;
        } else {
          toastMsg += `\n🚀 VIRAL GAINS: Gained +${twitterFolGain.toLocaleString()} Twitter followers & +${folGain.toLocaleString()} total listeners in the buzz!`;
        }
      }

      if (quotingTweet && selectedQuoteStyle) {
        if (selectedQuoteStyle === 'humble') {
          const folGain = Math.max(1000, Math.floor(artist.stats.followers * 0.012));
          const twitFolGain = Math.max(200, Math.floor(artist.stats.twitterFollowers * 0.015));
          updatedStats.followers += folGain;
          updatedStats.twitterFollowers += twitFolGain;
          toastMsg = (toastMsg ? toastMsg + "\n" : "") + `✨ HUMBLE STAT BOOST: Gained +${folGain.toLocaleString()} main fans & +${twitFolGain.toLocaleString()} Twitter followers from keeping your head high but humble!`;
        } else if (selectedQuoteStyle === 'brag') {
          const twitFolGain = Math.max(500, Math.floor(artist.stats.twitterFollowers * 0.025));
          updatedStats.twitterFollowers += twitFolGain;
          toastMsg = (toastMsg ? toastMsg + "\n" : "") + `🔥 BRAG BUZZ: Gained +${twitFolGain.toLocaleString()} Twitter followers from keeping your confidence high!`;
        } else if (selectedQuoteStyle === 'humorous') {
          const cashGain = Math.max(5000, Math.floor(artist.stats.money * 0.02));
          updatedStats.money += cashGain;
          toastMsg = (toastMsg ? toastMsg + "\n" : "") + `🤪 MEME VIRAL: Gained +$${cashGain.toLocaleString()} cash from viral support!`;
        }
      }

      // Ensure no social post boosts exist in activeBoosts
      updatedBoosts = updatedBoosts.filter(b => 
        !b.id?.startsWith('quote-') && 
        !b.id?.startsWith('social-') &&
        !b.source?.includes('Quote') && 
        !b.source?.includes('Brag') && 
        !b.source?.includes('Humor') && 
        !b.source?.includes('Social')
      );

      if (authorMember) {
        const updatedMembers = (artist.groupMembers || []).map(m => {
          if (m.id === authorMember.id) {
            return {
              ...m,
              twitterFollowers: (m.twitterFollowers || Math.floor((m.soloFollowers || 5000) * 0.5)) + baseTwitterGain,
              soloFollowers: (m.soloFollowers || 5000) + baseTotalGain
            };
          }
          return m;
        });
        onUpdateArtist({
          ...artist,
          groupMembers: updatedMembers,
          activeBoosts: updatedBoosts,
          tweets: deduplicateTweets([newTweet, ...(artist.tweets || [])])
        });
      } else {
        onUpdateArtist({
          ...artist,
          stats: updatedStats,
          activeBoosts: updatedBoosts,
          tweets: deduplicateTweets([newTweet, ...(artist.tweets || [])])
        });
      }

      if (toastMsg) {
        showAppNotification(toastMsg);
      }

      setTweetContent('');
      setQuotingTweet(null);
      setSelectedQuoteStyle(null);
      setIsTweeting(false);
    }, 600);
  };

  const handleSaveProfile = () => {
    if (activePerspectiveMember) {
      const updatedMembers = (artist.groupMembers || []).map(m => {
        if (m.id === activePerspectiveMember.id) {
          return {
            ...m,
            name: editName,
            avatar: editProfilePic,
            headerPic: editHeaderPic
          };
        }
        return m;
      });
      onUpdateArtist({
        ...artist,
        groupMembers: updatedMembers
      });
    } else {
      onUpdateArtist({
        ...artist,
        name: editName,
        profilePic: editProfilePic,
        headerPic: editHeaderPic
      });
    }
    setIsEditingProfile(false);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>, type: 'profile' | 'header') => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        if (type === 'profile') setEditProfilePic(reader.result as string);
        else setEditHeaderPic(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const analyticsData = useMemo(() => {
    const playerTweetsCountVal = deduplicateTweets((artist.tweets || []).filter(isPlayerTweet));
    const totalEngagement = playerTweetsCountVal.reduce((acc, t) => acc + t.likes + t.retweets + t.replies, 0);
    const avgEngagement = playerTweetsCountVal.length > 0 ? Math.floor(totalEngagement / playerTweetsCountVal.length) : 0;
    const reach = (activeAccount.followers || 1000) * 2.5;
    
    return { totalEngagement, avgEngagement, reach, playerTweetsCount: playerTweetsCountVal.length };
  }, [artist.tweets, activeAccount.followers, isPlayerTweet]);

  const playerTweets = useMemo(() => {
    const raw = deduplicateTweets((artist.tweets || []).filter(isPlayerTweet));
    return activePerspectiveMember ? raw.map(t => formatTweetForSoloPerspective(t, activePerspectiveMember)) : raw;
  }, [artist.tweets, isPlayerTweet, activePerspectiveMember]);

  const playerReplies = useMemo(() => {
    const raw = deduplicateTweets((artist.tweets || []).filter(t => isPlayerTweet(t) && (t.quotedTweet != null || t.content.includes('@'))));
    return activePerspectiveMember ? raw.map(t => formatTweetForSoloPerspective(t, activePerspectiveMember)) : raw;
  }, [artist.tweets, isPlayerTweet, activePerspectiveMember]);

  const playerMedia = useMemo(() => {
    const raw = deduplicateTweets((artist.tweets || []).filter(t => isPlayerTweet(t) && (t.media != null || t.headerMedia != null)));
    return activePerspectiveMember ? raw.map(t => formatTweetForSoloPerspective(t, activePerspectiveMember)) : raw;
  }, [artist.tweets, isPlayerTweet, activePerspectiveMember]);
  
  const homeFeedTweets = useMemo(() => {
    const soloSongs = (artist.songs || []).filter(s => s.memberId || (s.artistName && s.artistName !== artist.name));

    const filtered = (artist.tweets || []).filter(tweet => {
      const soloMember = getTweetSoloMember(tweet);

      if (activePerspectiveMember) {
        // In Solo Member Perspective:
        // 1. If tweet belongs to another solo member -> do NOT show
        if (soloMember && soloMember.id !== activePerspectiveMember.id) {
          return false;
        }
        // 2. If it's another member's tweet or mentions other member -> do NOT show
        if (artist.groupMembers && artist.groupMembers.some(m => m.id !== activePerspectiveMember.id && (m.id === tweet.memberId || m.name.toLowerCase() === tweet.authorName?.toLowerCase()))) {
          return false;
        }
        // 3. If it's a group player tweet or group debut tweet -> do NOT show on solo member's feed
        if (tweet.isPlayerTweet && !tweet.memberId && (tweet.authorName === artist.name || tweet.authorHandle === artist.name.replace(/\s+/g, '').toLowerCase())) {
          return false;
        }
        if (!soloMember && !tweet.memberId && (tweet.content.toLowerCase().includes(artist.name.toLowerCase()) || tweet.authorName === artist.name)) {
          return false;
        }
        // 4. If it's this member's player tweet -> only show today's tweets on Home timeline (all appear on Profile)
        if (isPlayerTweet(tweet)) {
          const todayVal = (artist.currentYear * 365) + (artist.currentMonth * 30) + artist.currentDay;
          return tweet.postedDay === todayVal;
        }
        // 5. Otherwise, show tweets for this member (chart data, debuts, etc.) and general industry tweets
        return true;
      }

      // In Group Perspective:
      // NO solo member tweets should appear on the group's twitter at all!
      if (soloMember) {
        return false;
      }
      if (tweet.memberId && artist.groupMembers && artist.groupMembers.some(m => m.id === tweet.memberId)) {
        return false;
      }
      if (artist.groupMembers && artist.groupMembers.some(m => m.name.toLowerCase() === tweet.authorName?.toLowerCase() || m.name.replace(/\s+/g, '').toLowerCase() === tweet.authorHandle?.toLowerCase())) {
        return false;
      }
      if (artist.groupMembers && artist.groupMembers.some(m => tweet.content.toLowerCase().includes(m.name.toLowerCase()))) {
        return false;
      }
      if (soloSongs.some(s => {
        const titleLower = s.title.toLowerCase();
        const contentLower = tweet.content.toLowerCase();
        return tweet.id.includes(s.id) || 
               contentLower.includes(`“${titleLower}”`) || 
               contentLower.includes(`"${titleLower}"`) || 
               contentLower.includes(`'${titleLower}'`) ||
               contentLower.includes(`${titleLower} —`) ||
               contentLower.includes(`. ${titleLower}`);
      })) {
        return false;
      }

      // If it's the group's own player tweet, show on Home feed if posted today
      if (isPlayerTweet(tweet)) {
        const todayVal = (artist.currentYear * 365) + (artist.currentMonth * 30) + artist.currentDay;
        return tweet.postedDay === todayVal;
      }

      return true;
    });
    const result = deduplicateTweets(filtered);
    return activePerspectiveMember ? result.map(t => formatTweetForSoloPerspective(t, activePerspectiveMember)) : result;
  }, [artist.tweets, artist.currentYear, artist.currentMonth, artist.currentDay, isPlayerTweet, activePerspectiveMember, artist.groupMembers, artist.name, artist.songs]);

  return (
    <TweetContext.Provider value={{ artistSongs: artist.songs, artistProfilePic: artist.profilePic, artistHeaderPic: artist.headerPic }}>
      <div className="h-full w-full bg-black text-white flex justify-center font-sans overflow-hidden select-none relative">
      <div className="w-full max-w-[430px] h-full flex flex-col border-x border-[#2f3336] bg-black overflow-hidden relative">

      <main className="flex-1 flex flex-col min-h-0 overflow-hidden relative">
        {selectedTweet ? (
          <TweetDetailView 
            tweet={activePerspectiveMember ? formatTweetForSoloPerspective(selectedTweet, activePerspectiveMember) : selectedTweet}
            onBack={() => setSelectedTweet(null)}
            onQuote={(t) => { setQuotingTweet(t); setSelectedTweet(null); setActiveTab('Home'); }}
            isPremiumSubscribed={isPremiumSubscribed}
            badgeColor={badgeColor}
            tweetComments={tweetComments}
            setTweetComments={setTweetComments}
            artist={artist}
            activeAccount={activeAccount}
          />
        ) : (
          <>
            {activeTab === 'Home' && (
          <div className="flex flex-col h-full">
            <div className="sticky top-0 z-20 backdrop-blur-md bg-black/90 border-b border-zinc-800 shrink-0">
               <div className="flex items-center justify-between px-3 py-2">
                 <div className="flex items-center gap-2.5 min-w-0">
                   <button
                     type="button"
                     onClick={onBack}
                     className="p-1.5 hover:bg-zinc-900 rounded-full transition-colors text-zinc-400 hover:text-white shrink-0"
                     title="Back to Apps"
                   >
                     <Icons.ArrowLeft size={18} />
                   </button>
                   <button
                     type="button"
                     onClick={() => {
                       if (artist.groupMembers && artist.groupMembers.length > 0) {
                         setShowAccountSwitcher(!showAccountSwitcher);
                       } else {
                         setActiveTab('Profile');
                       }
                     }}
                     className="w-8 h-8 rounded-full bg-zinc-800 overflow-hidden shrink-0 border border-zinc-700"
                     title="Account / Switch Feed"
                   >
                     {activeAccount.avatar ? (
                       <img src={activeAccount.avatar} className="w-full h-full object-cover" />
                     ) : (
                       <div className="w-full h-full flex items-center justify-center bg-zinc-700 text-white font-black text-xs">{activeAccount.name[0]}</div>
                     )}
                   </button>
                 </div>
                 <div className="scale-75 flex items-center justify-center">
                   <Icons.Twitter />
                 </div>
                 <button
                   type="button"
                   onClick={() => setActiveTab('Premium')}
                   className="px-2.5 py-1 rounded-full border border-zinc-800 bg-zinc-950 hover:bg-zinc-900 text-[10px] font-black text-zinc-300 flex items-center gap-1 shrink-0"
                 >
                   <ArtistVerifiedBadge color={badgeColor} size={13} />
                   <span>{isPremiumSubscribed ? 'Pro' : 'Get X'}</span>
                 </button>
               </div>
               <div className="flex">
                  <button className="flex-1 py-2.5 text-center hover:bg-zinc-900 transition-colors border-b-2 border-[#1d9bf0] font-bold text-xs">For you</button>
                  <button className="flex-1 py-2.5 text-center hover:bg-zinc-900 transition-colors text-zinc-500 font-bold text-xs">Following</button>
               </div>
            </div>

            <div className="flex-1 overflow-y-auto custom-scroll">
              <div className="p-3 flex gap-2.5 border-b border-zinc-800">
                <div className="w-9 h-9 rounded-full bg-zinc-800 shrink-0 overflow-hidden">
                  {(() => {
                    const authorMem = artist.groupMembers?.find(m => m.id === (composerAuthorId || currentPerspectiveId));
                    const currentAvatar = authorMem ? (authorMem.avatar || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=500") : activeAccount.avatar;
                    return currentAvatar ? (
                      <img src={currentAvatar} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-zinc-700 text-white font-black text-xs">
                        {(authorMem ? authorMem.name : activeAccount.name)[0]}
                      </div>
                    );
                  })()}
                </div>
                <div className="flex-1 space-y-2 min-w-0">
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    <button type="button" className="flex items-center gap-1.5 px-3 py-1 bg-blue-500/10 hover:bg-blue-500/20 text-[#1d9bf0] rounded-full text-xs font-black transition-colors">
                      <span>Everyone</span>
                      <span className="text-[9px]">▼</span>
                    </button>

                    {artist.groupMembers && artist.groupMembers.length > 0 && (
                      <div className="relative">
                        <button
                          type="button"
                          onClick={() => setShowPosterPicker(!showPosterPicker)}
                          className="flex items-center gap-1.5 px-3 py-1 bg-zinc-800/90 hover:bg-zinc-700/90 border border-zinc-700/50 rounded-full text-xs font-bold text-white transition-colors"
                        >
                          <span className="text-zinc-400 text-[10px]">Posting as:</span>
                          <span className="text-white font-black truncate max-w-[130px]">
                            {(() => {
                              const authorMem = artist.groupMembers?.find(m => m.id === (composerAuthorId || currentPerspectiveId));
                              return authorMem ? authorMem.name : `${artist.name} (Group)`;
                            })()}
                          </span>
                          <span className="text-[9px] text-zinc-400">▼</span>
                        </button>
                        {showPosterPicker && (
                          <>
                            <div className="fixed inset-0 z-30 cursor-default" onClick={() => setShowPosterPicker(false)} />
                            <div className="absolute left-0 top-8 bg-zinc-900 border border-zinc-800 rounded-xl shadow-2xl z-40 p-1.5 min-w-[210px] space-y-1 animate-in fade-in duration-100">
                              <button
                                type="button"
                                onClick={() => {
                                  setComposerAuthorId(null);
                                  setShowPosterPicker(false);
                                }}
                                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-left text-xs transition-colors ${
                                  (composerAuthorId === null && currentPerspectiveId === null) || composerAuthorId === 'group' ? 'bg-[#1d9bf0]/20 text-[#1d9bf0] font-bold' : 'hover:bg-zinc-800 text-white'
                                }`}
                              >
                                <div className="w-5 h-5 rounded-full overflow-hidden shrink-0 bg-zinc-800">
                                  {artist.profilePic ? <img src={artist.profilePic} className="w-full h-full object-cover" /> : null}
                                </div>
                                <span className="truncate">{artist.name} (Group)</span>
                              </button>
                              {artist.groupMembers.map(m => (
                                <button
                                  key={m.id}
                                  type="button"
                                  onClick={() => {
                                    setComposerAuthorId(m.id);
                                    setShowPosterPicker(false);
                                  }}
                                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-left text-xs transition-colors ${
                                    (composerAuthorId || currentPerspectiveId) === m.id ? 'bg-[#1d9bf0]/20 text-[#1d9bf0] font-bold' : 'hover:bg-zinc-800 text-white'
                                  }`}
                                >
                                  <div className="w-5 h-5 rounded-full overflow-hidden shrink-0 bg-zinc-800">
                                    <img src={m.avatar || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=500"} className="w-full h-full object-cover" />
                                  </div>
                                  <span className="truncate">{m.name} (Solo)</span>
                                </button>
                              ))}
                            </div>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                  
                  <div className="space-y-2.5">
                    <textarea 
                      value={tweetContent}
                      onChange={e => setTweetContent(e.target.value)}
                      placeholder={quotingTweet ? "Add a comment..." : "What is happening?!"} 
                      className="w-full bg-transparent text-[16px] outline-none resize-none pt-1 placeholder:text-zinc-600 h-16 leading-relaxed font-sans"
                    />

                    {quotingTweet && (
                      <div className="space-y-3">
                        {/* Quote tweet personalized styling selector & stat rewards */}
                        <div className="bg-zinc-900/60 border border-zinc-800 rounded-2xl p-3.5 space-y-3 shadow-2xl">
                          <div className="text-[10px] font-black uppercase text-[#1d9bf0] tracking-[0.2em] flex items-center gap-2">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#1d9bf0] animate-pulse"></span>
                            <span>Choose Quote Tweet Commentary Type</span>
                          </div>
                          <div className="grid grid-cols-3 gap-2">
                            {[
                              {
                                id: 'humble',
                                icon: '🌟',
                                title: 'Humble',
                                boost: '+1.2% fans & +1.5% Twitter followers',
                                defaultText: {
                                  chartdata: "I'm so incredibly blessed and grateful for these numbers! Thank you all so much for listening and supporting. None of this is possible without you! 🙏📈❤️",
                                  PopBase: "Grateful beyond words for the love! The best fanbase on the planet, I cannot thank you enough for all the support! 😭🌸",
                                  generic: "This is so humbling. Thank you for always showing up for me! Much love to everyone! 🤍🙏"
                                }
                              },
                              {
                                id: 'brag',
                                icon: '🔥',
                                title: 'Brag',
                                boost: '+2.5% Twitter followers',
                                defaultText: {
                                  chartdata: "Undefeated. Standard procedure at this point, nobody is in my league right now and the metrics don't lie. 🥱🏆🔥",
                                  PopBase: "PopBase tweeting about greatness as usual. The crown fits perfectly. We don't do restocks! 👑🔥",
                                  generic: "Always at the very top. Do not compare me to any other artist, we are not the same! 🥱🏆🔥"
                                }
                              },
                              {
                                id: 'humorous',
                                icon: '🤪',
                                title: 'Humorous',
                                boost: '+2% current Cash',
                                defaultText: {
                                  chartdata: "Y'all please keep streaming my song so I can afford to buy treats for my cats and pay my high rent, I'm beg-tweetin'! 😭💀📈",
                                  PopBase: "Y'all sold out everything... Guess my cats are eating gourmet luxury caviar tonight! 🤪🐈💸",
                                  generic: "Stream the new record to fund my cats' lavish lifestyles, please and thank you 🤪🐈"
                                }
                              }
                            ].map((style) => {
                              const isSelected = selectedQuoteStyle === style.id;
                              return (
                                <button
                                  key={style.id}
                                  type="button"
                                  onClick={() => {
                                    setSelectedQuoteStyle(style.id as any);
                                    const authorKey = quotingTweet.authorHandle.toLowerCase();
                                    let contentDraft = "";
                                    if (authorKey.includes('chart')) {
                                      contentDraft = style.defaultText.chartdata;
                                    } else if (authorKey.includes('pop')) {
                                      contentDraft = style.defaultText.PopBase;
                                    } else {
                                      contentDraft = style.defaultText.generic;
                                    }
                                    setTweetContent(contentDraft);
                                  }}
                                  className={`flex flex-col items-center justify-between p-2.5 rounded-xl border text-center transition-all ${
                                    isSelected 
                                      ? 'bg-[#1d9bf0]/10 border-[#1d9bf0] text-white shadow-lg' 
                                      : 'bg-zinc-950/40 border-zinc-900 hover:border-zinc-800 text-zinc-400'
                                  }`}
                                >
                                  <div className="text-[12px] font-black flex items-center gap-1">
                                    <span>{style.icon}</span>
                                    <span>{style.title}</span>
                                  </div>
                                  <div className="text-[8px] text-emerald-400 font-extrabold mt-1.5 leading-tight uppercase tracking-wider">
                                    {style.boost}
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div className="relative group/q rounded-2xl overflow-hidden border border-zinc-800">
                          <QuotedTweetBox tweet={activePerspectiveMember ? formatTweetForSoloPerspective(quotingTweet, activePerspectiveMember) : quotingTweet} />
                          <button 
                            type="button"
                            onClick={() => {
                              setQuotingTweet(null);
                              setSelectedQuoteStyle(null);
                            }} 
                            className="absolute top-2.5 right-2.5 p-1.5 bg-black/75 hover:bg-zinc-900 text-white rounded-full transition-colors z-30 shadow-lg"
                          >
                            <Icons.Close size={14} />
                          </button>
                        </div>
                      </div>
                    )}
                    {attachProfileCard && (
                      <div className="relative mt-2 p-2.5 rounded-xl border border-zinc-800 bg-zinc-900/80 flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="flex items-center -space-x-2">
                            <div className="w-8 h-8 rounded-full overflow-hidden border border-zinc-700">
                              <img src={activeAccount.avatar || artist.profilePic || ''} className="w-full h-full object-cover" alt="Profile" />
                            </div>
                            <div className="w-12 h-8 rounded-lg overflow-hidden border border-zinc-700 bg-zinc-800">
                              <img src={activeAccount.header || artist.headerPic || "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=1500&auto=format&fit=crop&q=80"} className="w-full h-full object-cover" alt="Header" />
                            </div>
                          </div>
                          <div>
                            <p className="text-xs font-black text-white">Profile Pic & Header Card Attached</p>
                            <p className="text-[10px] text-zinc-400">Post will display side-by-side profile picture & header</p>
                          </div>
                        </div>
                        <button 
                          type="button" 
                          onClick={() => setAttachProfileCard(false)}
                          className="p-1 hover:bg-zinc-800 rounded-full text-zinc-400 hover:text-white transition-colors"
                        >
                          <Icons.Close size={14} />
                        </button>
                      </div>
                    )}

                    {composerUploadedMedia && (
                      <div className="relative mt-2 rounded-xl overflow-hidden border border-zinc-800 max-h-64 bg-black flex items-center justify-center">
                        {isVideoMedia(composerUploadedMedia) ? (
                          <video 
                            src={composerUploadedMedia} 
                            controls 
                            playsInline 
                            muted 
                            className="w-full max-h-64 object-contain" 
                          />
                        ) : (
                          <img src={composerUploadedMedia} className="w-full h-full object-cover" alt="Uploaded attachment" />
                        )}
                        <button 
                          type="button" 
                          onClick={() => setComposerUploadedMedia(null)}
                          className="absolute top-2 right-2 p-1 bg-black/75 hover:bg-zinc-900 rounded-full text-white transition-colors z-10"
                        >
                          <Icons.Close size={14} />
                        </button>
                      </div>
                    )}

                    <input 
                      type="file" 
                      ref={composerMediaInputRef} 
                      className="hidden" 
                      accept="image/*,video/*,video/mp4,video/webm" 
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          const reader = new FileReader();
                          reader.onload = () => {
                            setComposerUploadedMedia(reader.result as string);
                            setAttachProfileCard(false);
                          };
                          reader.readAsDataURL(file);
                        }
                        e.target.value = '';
                      }} 
                    />
                  </div>

                  <button className="flex items-center gap-1.5 text-xs text-[#1d9bf0] font-black hover:bg-blue-500/5 px-2 py-1 rounded-full transition-colors">
                    <span>🌎 Everyone can reply</span>
                  </button>

                  <div className="flex items-center justify-between border-t border-zinc-800 pt-2.5 gap-2">
                    <div className="flex items-center gap-1 text-[#1d9bf0] min-w-0 overflow-x-auto no-scrollbar">
                       <button
                         type="button"
                         title="Attach Profile & Header Card"
                         onClick={() => {
                           setAttachProfileCard(!attachProfileCard);
                           if (!attachProfileCard) setComposerUploadedMedia(null);
                         }}
                         className={`p-1.5 rounded-full cursor-pointer transition-colors flex items-center gap-1 text-xs font-bold shrink-0 ${attachProfileCard ? 'bg-[#1d9bf0]/20 text-[#1d9bf0] ring-1 ring-[#1d9bf0]' : 'hover:bg-blue-400/10'}`}
                       >
                         <Icons.Image size={16} />
                       </button>
                       <button
                         type="button"
                         title="Upload custom image"
                         onClick={() => composerMediaInputRef.current?.click()}
                         className="px-2 py-1 hover:bg-blue-400/10 rounded-full cursor-pointer transition-colors shrink-0"
                       >
                         <span className="text-[11px] font-black">Upload</span>
                       </button>
                       <div className="hover:bg-blue-400/10 cursor-pointer transition-colors leading-none font-black text-[10px] select-none flex items-center justify-center border border-[#1d9bf0]/30 rounded-md w-6 h-6 shrink-0">GIF</div>
                       <div className="hover:bg-blue-400/10 cursor-pointer transition-colors text-xs border border-[#1d9bf0]/30 rounded-md w-6 h-6 flex items-center justify-center opacity-60 shrink-0"><Icons.BarChart size={12} /></div>
                       <div className="hover:bg-blue-400/10 cursor-pointer transition-colors text-xs border border-[#1d9bf0]/30 rounded-md w-6 h-6 flex items-center justify-center shrink-0"><span className="text-[11px]">🙂</span></div>
                    </div>
                    
                    <div className="flex items-center gap-2 shrink-0">
                      {tweetContent.length > 0 && (() => {
                        const limit = 280;
                        const len = tweetContent.length;
                        const remaining = limit - len;
                        const percent = Math.min(100, (len / limit) * 100);
                        const radius = 9;
                        const circ = 2 * Math.PI * radius;
                        const offset = circ - (percent / 100) * circ;
                        const isOverLimit = len > limit;
                        const isClose = remaining <= 20;

                        return (
                          <div className="flex items-center gap-1.5">
                            {isClose && (
                              <span className={`text-[11px] font-bold font-mono ${isOverLimit ? 'text-red-500' : 'text-zinc-400'}`}>
                                {remaining}
                              </span>
                            )}
                            <svg className="w-5 h-5 -rotate-90">
                              <circle 
                                cx="10" 
                                cy="10" 
                                r={radius} 
                                className="stroke-zinc-800 fill-none" 
                                strokeWidth="2"
                              />
                              <circle 
                                cx="10" 
                                cy="10" 
                                r={radius} 
                                className={`fill-none transition-all duration-150 ${isOverLimit ? 'stroke-red-500' : isClose ? 'stroke-amber-500' : 'stroke-[#1d9bf0]'}`} 
                                strokeWidth="2"
                                strokeDasharray={circ}
                                strokeDashoffset={offset}
                              />
                            </svg>
                          </div>
                        );
                      })()}
                      
                      {tweetContent.length > 0 && <div className="w-[1px] h-5 bg-zinc-800" />}

                      <button 
                        onClick={handlePostTweet}
                        disabled={(!tweetContent.trim() && !quotingTweet) || tweetContent.length > 280 || isTweeting || (quotingTweet && !selectedQuoteStyle)}
                        className="bg-[#1d9bf0] hover:bg-[#1a8cd8] disabled:opacity-50 text-white px-4 py-1.5 rounded-full font-black text-xs transition-colors shadow-md shadow-blue-500/10"
                      >
                        {isTweeting ? 'Posting...' : 'Post'}
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Twitter Spaces Promotion Banner */}
              <div className="mx-3 my-3 p-3.5 rounded-2xl bg-gradient-to-r from-purple-900/50 via-indigo-900/40 to-black border border-purple-500/20 relative overflow-hidden group shadow-lg flex flex-col gap-3">
                <div className="absolute top-0 right-0 w-24 h-24 bg-purple-500/10 rounded-full blur-2xl pointer-events-none" />
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-10 h-10 bg-purple-500/10 border border-purple-500/20 rounded-xl flex items-center justify-center text-xl shrink-0">
                    🎙️
                  </div>
                  <div className="min-w-0">
                    <div className="text-[9px] font-black uppercase text-purple-400 tracking-widest flex items-center gap-1.5 leading-none">
                      <span className="w-1.5 h-1.5 bg-purple-500 rounded-full animate-pulse"></span>
                      <span>Audio Hub</span>
                    </div>
                    <h4 className="text-xs font-black text-white mt-0.5 leading-tight font-sans truncate">
                      Spaces: Host a Live Q&A Room
                    </h4>
                    <p className="text-[10px] text-zinc-400 leading-snug mt-0.5 line-clamp-2">
                      Tease lyrics, spill hot tea ☕ & answer live stan queries directly!
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('Spaces')}
                  className="w-full bg-purple-600 hover:bg-purple-500 text-white font-black py-2 px-3 rounded-xl text-xs transition-all active:scale-95 shadow-md shadow-purple-500/10 inline-flex items-center justify-center gap-1.5"
                >
                  <span>Host Space</span>
                  <span>🎙️</span>
                </button>
              </div>

              {homeFeedTweets.map(tweet => (
                  <TweetItem 
                    key={tweet.id} 
                    tweet={tweet} 
                    onQuote={(t) => { setQuotingTweet(t); setActiveTab('Home'); }} 
                    onSelect={(t) => setSelectedTweet(t)}
                    onSelectAuthor={handleSelectAuthor}
                    isPremiumSubscribed={isPremiumSubscribed}
                    badgeColor={badgeColor}
                  />
                ))}
            </div>
          </div>
        )}

        {activeTab === 'Profile' && (
          <div className="flex-1 overflow-y-auto custom-scroll flex flex-col">
             <div className="sticky top-0 z-20 backdrop-blur-md bg-black/80 flex items-center gap-3 px-3 py-2 border-b border-zinc-800 shrink-0">
                <button onClick={() => setActiveTab('Home')} className="p-1.5 hover:bg-zinc-900 rounded-full transition-colors"><Icons.ArrowLeft size={18} /></button>
                <div className="flex flex-col min-w-0">
                   <h2 className="text-base font-bold flex items-center gap-1.5 truncate">
                     <span className="truncate">{activeAccount.name}</span>
                     {activePerspectiveMember && <span className="text-[9px] bg-rose-500/20 text-rose-300 border border-rose-500/30 px-1.5 py-0.5 rounded-full font-bold uppercase tracking-wider shrink-0">Solo Feed</span>}
                   </h2>
                   <span className="text-[11px] text-zinc-500 font-medium">{analyticsData.playerTweetsCount} posts</span>
                </div>
             </div>

             <div className="h-32 bg-zinc-800 relative shrink-0">
                <HeaderMedia src={activeAccount.header} />
                <div className="absolute -bottom-10 left-3 w-20 h-20 rounded-full border-[3px] border-black bg-zinc-900 overflow-hidden shadow-2xl">
                   {activeAccount.avatar ? (
                     <img src={activeAccount.avatar} className="w-full h-full object-cover" />
                   ) : (
                     <div className="w-full h-full flex items-center justify-center font-black text-2xl text-zinc-300">
                       {activeAccount.name[0]}
                     </div>
                   )}
                </div>
             </div>

             <div className="pt-2.5 px-3 flex justify-end items-center gap-2 shrink-0">
                {artist.groupMembers && artist.groupMembers.length > 0 && (
                  <button 
                    onClick={() => setShowAccountSwitcher(!showAccountSwitcher)}
                    className="px-3 py-1 border border-zinc-600 rounded-full font-bold text-xs hover:bg-zinc-900 transition-colors flex items-center gap-1 text-zinc-300"
                  >
                    <span>Switch</span>
                    <span className="text-[9px]">▼</span>
                  </button>
                )}
                <button 
                  onClick={() => setIsEditingProfile(true)}
                  className="px-3.5 py-1 border border-zinc-500 rounded-full font-bold text-xs hover:bg-zinc-900 transition-colors"
                >
                  Edit profile
                </button>
             </div>

             <div className="mt-4 px-3 space-y-2 shrink-0">
                <div>
                   <h2 className="text-lg font-black flex items-center gap-1">{activeAccount.name} {isPremiumSubscribed && <ArtistVerifiedBadge color={badgeColor} size={16} />}</h2>
                   <p className="text-zinc-500 text-[13px]">@{activeAccount.handle}</p>
                </div>
                <p className="text-white text-[13px] leading-snug whitespace-pre-wrap">{editBio}</p>
                <div className="flex items-center gap-3 text-zinc-500 text-xs">
                   <div className="flex items-center gap-1"><Icons.Calendar size={14} /> Joined {MONTHS[artist.currentMonth]} {artist.currentYear}</div>
                </div>
                <div className="flex gap-4 text-xs">
                   <div className="flex gap-1 hover:underline cursor-pointer"><span className="font-bold text-white">{formatNumber(activeAccount.following)}</span> <span className="text-zinc-500">Following</span></div>
                   <div className="flex gap-1 hover:underline cursor-pointer"><span className="font-bold text-white">{formatNumber(activeAccount.followers)}</span> <span className="text-zinc-500">Followers</span></div>
                </div>
             </div>

             <div className="mt-3 border-b border-zinc-800 grid grid-cols-4 shrink-0">
                {['Posts', 'Replies', 'Media', 'Insights'].map((t) => (
                  <button 
                    key={t} 
                    onClick={() => setProfileSubTab(t as any)}
                    className={`py-3 text-center hover:bg-zinc-900 transition-colors text-xs font-bold relative ${profileSubTab === t ? 'text-white' : 'text-zinc-500'}`}
                  >
                    {t}
                    {profileSubTab === t && <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-10 h-1 bg-[#1d9bf0] rounded-full" />}
                  </button>
                ))}
             </div>

             {profileSubTab === 'Posts' && (
                <div className="divide-y divide-zinc-800">
                  {playerTweets.length > 0 ? (
                    playerTweets.map(tweet => (
                       <TweetItem 
                         onSelect={(t) => setSelectedTweet(t)}
                         key={tweet.id} 
                         tweet={tweet} 
                         onQuote={(t) => { setQuotingTweet(t); setActiveTab('Home'); }} 
                         onSelectAuthor={handleSelectAuthor}
                         isPremiumSubscribed={isPremiumSubscribed}
                         badgeColor={badgeColor}
                       />
                     ))
                  ) : (
                    <div className="p-8 text-center space-y-2 py-16">
                      <p className="text-lg font-black text-white">You haven't posted any tweets yet</p>
                      <p className="text-xs text-zinc-500 font-bold">When you write or quote tweet announcements, they will appear on your public profile timeline.</p>
                    </div>
                  )}
                </div>
             )}

             {profileSubTab === 'Replies' && (
                <div className="divide-y divide-zinc-800">
                  {playerReplies.length > 0 ? (
                    playerReplies.map(tweet => (
                       <TweetItem 
                         onSelect={(t) => setSelectedTweet(t)}
                         key={tweet.id} 
                         tweet={tweet} 
                         onQuote={(t) => { setQuotingTweet(t); setActiveTab('Home'); }} 
                         onSelectAuthor={handleSelectAuthor}
                         isPremiumSubscribed={isPremiumSubscribed}
                         badgeColor={badgeColor}
                       />
                     ))
                  ) : (
                    <div className="p-8 text-center space-y-2 py-16">
                      <p className="text-lg font-black text-white">No reply history yet</p>
                      <p className="text-xs text-zinc-500 font-bold">When you choose quote commentaries or reply to system notifications, they will be cataloged here.</p>
                    </div>
                  )}
                </div>
             )}

             {profileSubTab === 'Media' && (
                <div className="divide-y divide-zinc-800">
                  {playerMedia.length > 0 ? (
                    playerMedia.map(tweet => (
                       <TweetItem 
                         onSelect={(t) => setSelectedTweet(t)}
                         key={tweet.id} 
                         tweet={tweet} 
                         onQuote={(t) => { setQuotingTweet(t); setActiveTab('Home'); }} 
                         onSelectAuthor={handleSelectAuthor}
                         isPremiumSubscribed={isPremiumSubscribed}
                         badgeColor={badgeColor}
                       />
                     ))
                  ) : (
                    <div className="p-8 text-center space-y-2 py-16">
                      <p className="text-lg font-black text-white">No media items yet</p>
                      <p className="text-xs text-zinc-500 font-bold">Any promotional covers or media attached to your tweets will be listed here.</p>
                    </div>
                  )}
                </div>
             )}

             {profileSubTab === 'Insights' && (
                <div className="p-6 space-y-8 animate-in fade-in duration-500">
                   <div className="flex items-center justify-between">
                      <h3 className="text-xl font-black flex items-center gap-2">
                        <span className="text-[#1d9bf0] scale-125"><Icons.BarChart /></span>
                        Twitter for Artists
                      </h3>
                      <span className="text-[10px] font-black uppercase tracking-widest text-zinc-500 bg-zinc-900 px-3 py-1 rounded-full border border-zinc-800">Live Dashboard</span>
                   </div>

                   <div className="grid grid-cols-2 gap-4">
                      {[
                        { label: 'Follower Reach', value: formatNumber(analyticsData.reach), sub: 'Potential Impressions' },
                        { label: 'Total Engagement', value: formatNumber(analyticsData.totalEngagement), sub: 'Past 30 Days' },
                        { label: 'Engagement Rate', value: '4.2%', sub: 'Higher than average' },
                        { label: 'Average Per Post', value: formatNumber(analyticsData.avgEngagement), sub: 'Combined reactions' }
                      ].map((card, i) => (
                        <div key={i} className="p-5 bg-zinc-900/50 border border-zinc-800 rounded-2xl space-y-1">
                           <p className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">{card.label}</p>
                           <p className="text-3xl font-black text-white">{card.value}</p>
                           <p className="text-[10px] text-zinc-600 font-bold">{card.sub}</p>
                        </div>
                      ))}
                   </div>

                   <div className="space-y-4">
                      <h4 className="text-xs font-black uppercase tracking-[0.2em] text-zinc-500 ml-1">Follower Growth Curve</h4>
                      <div className="h-48 flex items-end gap-1.5 px-2 bg-zinc-900/20 rounded-2xl border border-zinc-800/50 p-4">
                         {Array.from({ length: 24 }).map((_, i) => (
                           <div key={i} className="flex-1 bg-[#1d9bf0]/20 hover:bg-[#1d9bf0] transition-colors rounded-t-sm" style={{ height: `${30 + Math.random() * 70}%` }} />
                         ))}
                      </div>
                   </div>

                   <div className="p-5 border border-zinc-800 bg-gradient-to-br from-indigo-500/10 to-transparent rounded-2xl">
                      <h4 className="text-sm font-black italic mb-2">PRO TIP:</h4>
                      <p className="text-xs text-zinc-400 leading-relaxed italic">"Quote Tweeting trending industry news about your genre can increase organic impressions by up to 35%."</p>
                    </div>
                 </div>
              )}
           </div>
         )}


        {activeTab === 'Premium' && (
          <XPremiumHub 
            artist={artist}
            onUpdateArtist={onUpdateArtist}
            playerTweets={playerTweets}
            isPremiumSubscribed={isPremiumSubscribed}
            setIsPremiumSubscribed={setIsPremiumSubscribed}
            badgeColor={badgeColor}
            setBadgeColor={setBadgeColor}
            autoRenew={autoRenew}
            setAutoRenew={setAutoRenew}
            claimedAdRevenue={claimedAdRevenue}
            setClaimedAdRevenue={setClaimedAdRevenue}
            showAppNotification={showAppNotification}
            setActiveTab={setActiveTab}
          />
        )}

        {activeTab === 'Spaces' && (
          <TwitterSpaces 
            artist={artist}
            onUpdateArtist={onUpdateArtist}
            badgeColor={badgeColor}
            isPremiumSubscribed={isPremiumSubscribed}
            onBack={() => setActiveTab('Home')}
            showAppNotification={showAppNotification}
          />
        )}
          </>
        )}

        {false && (
           <div className="flex-1 overflow-y-auto custom-scroll flex flex-col bg-black border-r border-[#2f3336]">
              <div className="sticky top-0 z-20 backdrop-blur-md bg-black/80 flex items-center gap-8 px-4 py-3 border-b border-[#2f3336] shrink-0">
                 <button onClick={() => setActiveTab('Home')} className="p-2 hover:bg-zinc-900 rounded-full transition-colors text-zinc-400 hover:text-white"><Icons.ArrowLeft /></button>
                 <div className="flex flex-col">
                    <h2 className="text-lg font-black tracking-tight text-white">X Premium Hub</h2>
                    <span className="text-xs text-zinc-500 font-bold">Manage Subscriptions & Ad Share Monetization</span>
                 </div>
              </div>

              <div className="p-4 space-y-6">
                 {/* Premium Banner */}
                 <div className="p-6 rounded-2xl bg-gradient-to-br from-zinc-950 via-zinc-900 to-indigo-950/40 border border-[#2f3336] space-y-3 relative overflow-hidden text-left">
                    <div className="absolute right-0 top-0 translate-x-12 -translate-y-12 w-64 h-64 bg-indigo-500/5 blur-3xl rounded-full" />
                    <div className="flex items-center justify-between">
                       <div className="flex items-center gap-2">
                          <ArtistVerifiedBadge color={badgeColor} size={22} />
                          <span className="text-lg font-black tracking-tight text-white">Premium Creator Status</span>
                       </div>
                       <span className={`text-[10px] uppercase font-black tracking-wider px-3 py-1 rounded-full border ${
                         isPremiumSubscribed ? 'bg-green-500/10 text-green-400 border-green-500/20' : 'bg-red-500/10 text-red-400 border-red-500/20 animate-pulse'
                       }`}>
                         {isPremiumSubscribed ? 'Active' : 'Unsubscribed'}
                       </span>
                    </div>
                    <p className="text-xs text-zinc-400 leading-relaxed max-w-sm">
                       Enhance your organic reach, monetize your post impressions, and unlock customizable creator symbols to showcase your authority.
                    </p>
                 </div>

                 {/* Main Billing and Auto-Renew */}
                 <div className="p-5 rounded-2xl bg-zinc-900/30 border border-[#2f3336] space-y-4 text-left">
                    <div className="flex items-center justify-between">
                       <div>
                          <h3 className="font-black text-sm text-white">Subscription Status</h3>
                          <p className="text-xs text-zinc-500 mt-1">Automatic monthly billing and state synchronization</p>
                       </div>
                       <div className="text-right text-white">
                          <span className="text-lg font-black">$11.00</span>
                          <span className="text-xs font-bold text-zinc-500 block">/ month</span>
                       </div>
                    </div>

                    <hr className="border-[#2f3336]" />

                    <div className="flex items-center justify-between py-1">
                       <div>
                          <span className="text-xs font-black text-zinc-400 block">Auto-Renew Subscriptions</span>
                          <span className="text-[10px] text-zinc-600 font-bold block">Charges monthly fee directly from your cash savings</span>
                       </div>
                       <button 
                         onClick={() => {
                           const nextVal = !autoRenew;
                           setAutoRenew(nextVal);
                           localStorage.setItem(`x_premium_autorenew_${artist.name}`, nextVal ? 'true' : 'false');
                           showAppNotification(`Auto-Renew is now ${nextVal ? 'Enabled' : 'Disabled'}.`);
                         }}
                         className={`w-11 h-6 rounded-full p-0.5 transition-colors duration-200 outline-none ${autoRenew ? 'bg-blue-500' : 'bg-zinc-700'}`}
                       >
                          <div className={`w-5 h-5 bg-white rounded-full transition-transform duration-200 ${autoRenew ? 'translate-x-[20px]' : ''}`} />
                       </button>
                    </div>

                    {/* Subscribe/Cancel Actions */}
                    <div className="pt-2">
                      {isPremiumSubscribed ? (
                        <button
                          onClick={() => {
                            setIsPremiumSubscribed(false);
                            localStorage.setItem(`x_premium_active_${artist.name}`, 'false');
                            showAppNotification("Verification Suspended. Re-subscribe to restore reach bonuses!");
                          }}
                          className="w-full bg-zinc-900 border border-red-500/30 hover:bg-red-500/10 text-red-400 font-bold py-2.5 rounded-full text-xs transition-colors hover:border-red-500/50"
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
                              showAppNotification("🎉 Premium Activated! Your badges and feed visibility boosts have been fully restored.");
                            } else {
                              showAppNotification("❌ INSUFFICIENT FUNDS: You need at least $11.00 cash to pay the monthly Premium fee!");
                            }
                          }}
                          className="w-full bg-blue-500 hover:bg-blue-600 text-white font-black py-2.5 rounded-full text-xs transition-all shadow-md active:scale-[98%]"
                        >
                          Pay $11.00 & Re-activate Subscription
                        </button>
                      )}
                    </div>
                 </div>

                 {/* Ad Revenue Share Section */}
                 <div className="p-5 rounded-2xl bg-zinc-900/30 border border-[#2f3336] space-y-4 text-left">
                    <div className="flex items-center gap-2">
                       <span className="text-xl text-emerald-400">💸</span>
                       <div>
                          <h3 className="font-black text-sm text-white">Ad Revenue Sharing</h3>
                          <p className="text-[10px] text-zinc-500">Receive in-game payouts of $0.35 CPM for organic impressions on your posts.</p>
                       </div>
                    </div>

                    {/* Revenue share math */}
                    {(() => {
                      const totalPlayerTweetViews = playerTweets.reduce((sum, t) => sum + (t.views || 0), 0);
                      const estimatedAdRevenueTotal = Math.floor(totalPlayerTweetViews * 0.00035 * 100) / 100;
                      const unclaimedAdRevenueShare = Math.max(0, estimatedAdRevenueTotal - claimedAdRevenue);

                      return (
                        <>
                          <div className="grid grid-cols-3 gap-2 bg-black/40 p-3 rounded-xl border border-zinc-800/30 text-center">
                             <div>
                                <p className="text-[9px] font-black tracking-wider uppercase text-zinc-500">Total Views</p>
                                <p className="font-bold text-sm text-white mt-1">{formatNumber(totalPlayerTweetViews)}</p>
                             </div>
                             <div>
                                <p className="text-[9px] font-black tracking-wider uppercase text-zinc-500">Ad CPM Share</p>
                                <p className="font-bold text-sm text-white mt-1">$0.35</p>
                             </div>
                             <div>
                                <p className="text-[9px] font-black tracking-wider uppercase text-zinc-500">Total Generated</p>
                                <p className="font-bold text-sm text-white mt-1">${estimatedAdRevenueTotal.toFixed(2)}</p>
                             </div>
                          </div>

                          <div className="flex items-center justify-between p-4 bg-emerald-950/20 border border-emerald-500/20 rounded-xl">
                             <div>
                                <span className="text-xs font-bold text-zinc-400 block text-left">Available Creator Payout</span>
                                <span className="text-2xl font-black text-emerald-400 mt-1 text-left block">${unclaimedAdRevenueShare.toFixed(2)}</span>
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
                               className="bg-emerald-500 hover:bg-emerald-600 disabled:opacity-40 disabled:cursor-not-allowed text-black font-black px-5 py-2.5 rounded-full text-xs transition-colors shadow-md active:scale-95"
                             >
                               Claim Payout
                             </button>
                          </div>
                        </>
                      );
                    })()}
                 </div>

                 {/* Badge Customization */}
                 <div className="p-5 rounded-2xl bg-zinc-900/30 border border-[#2f3336] space-y-5 text-left">
                    <div>
                       <h3 className="font-black text-sm text-white font-black">Customize Verification Badge</h3>
                       <p className="text-[10px] text-zinc-500 mt-1">Select your official brand identity mark (Unlocks with Premium subscription)</p>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { id: 'blue', label: 'Classic Blue', desc: 'Active Account', col: '#1d9bf0' },
                        { id: 'gold', label: 'X Gold+', desc: 'Unlocks at 150K followers', col: '#e1b941', reqFollowers: 150000 },
                        { id: 'grey', label: 'Industry Grey', desc: 'Organization mark', col: '#829aab' }
                      ].map((badgeOption) => {
                        const fCount = artist.stats.twitterFollowers || 0;
                        const locked = badgeOption.reqFollowers ? fCount < badgeOption.reqFollowers : false;

                        return (
                          <button
                            key={badgeOption.id}
                            disabled={locked || !isPremiumSubscribed}
                            onClick={() => {
                              setBadgeColor(badgeOption.id as any);
                              localStorage.setItem(`x_premium_badge_${artist.name}`, badgeOption.id);
                              showAppNotification(`Verification Badge swapped to ${badgeOption.label}!`);
                            }}
                            className={`p-3 rounded-xl border text-center flex flex-col items-center justify-center gap-1.5 transition-all text-xs ${
                              badgeColor === badgeOption.id && isPremiumSubscribed
                                ? 'border-blue-500 bg-blue-500/5'
                                : 'border-[#2f3336] bg-zinc-900/10 hover:bg-zinc-900/25'
                            } ${locked ? 'opacity-40 cursor-not-allowed' : ''}`}
                          >
                             <ArtistVerifiedBadge color={badgeOption.id as any} size={20} />
                             <span className="font-black text-white">{badgeOption.label}</span>
                             <span className="text-[8px] text-zinc-500 leading-none">{locked ? `Need ${formatNumber(badgeOption.reqFollowers)} followers` : badgeOption.desc}</span>
                          </button>
                        );
                      })}
                    </div>
                 </div>

                 {/* Verified Premium Perks list */}
                 <div className="p-5 rounded-2xl bg-[#15181c] border border-zinc-800 space-y-3 text-left">
                    <h3 className="font-black text-sm text-white">Premium Benefits Included</h3>
                    <ul className="text-xs text-zinc-400 space-y-2.5">
                       <li className="flex gap-2 items-center">
                          <span className="text-blue-400 font-bold">⚡</span>
                          <span><strong>Priority Search Boost:</strong> Boost organic impressions and likes on standard or quoted posts by 1.25x.</span>
                       </li>
                       <li className="flex gap-2 items-center text-zinc-400">
                          <span className="text-yellow-400 font-bold">🔥</span>
                          <span><strong>Longer Character Compose:</strong> Post up to 10,000 character length tweets directly from your text area.</span>
                       </li>
                       <li className="flex gap-2 items-center">
                          <span className="text-purple-400 font-bold">📊</span>
                          <span><strong>No Advertisement Burden:</strong> Zero ads rendering across user profiles and news stream timelines.</span>
                       </li>
                    </ul>
                 </div>
              </div>
           </div>
         )}
      </main>

      {/* Mobile Bottom Navigation Bar */}
      {!selectedTweet && (
        <nav className="shrink-0 border-t border-zinc-800 bg-black/95 backdrop-blur-md grid grid-cols-7 px-1 py-1.5 z-30">
          {[
            { id: 'Home', label: 'Home', icon: Icons.Home },
            { id: 'Spaces', label: 'Spaces', icon: Icons.Radio },
            { id: 'Explore', label: 'Explore', icon: Icons.Search },
            { id: 'Notifications', label: 'Alerts', icon: Icons.Notifications },
            { id: 'Messages', label: 'DMs', icon: Icons.Mail },
            { id: 'Premium', label: 'Premium', icon: () => <ArtistVerifiedBadge color={badgeColor} size={18} /> },
            { id: 'Profile', label: 'Profile', icon: Icons.User },
          ].map(item => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (item.id === 'Home' || item.id === 'Profile' || item.id === 'Premium' || item.id === 'Spaces') {
                    setActiveTab(item.id as any);
                    if (item.id === 'Home') setQuotingTweet(null);
                  } else {
                    showAppNotification(`The ${item.label} feature is coming soon! Browse Premium to unlock customized reach booster options.`);
                  }
                }}
                className={`flex flex-col items-center justify-center gap-0.5 py-1 rounded-xl transition-colors ${
                  isActive ? 'text-white font-black' : 'text-zinc-500 hover:text-zinc-300'
                }`}
              >
                <div className="scale-90 flex items-center justify-center">
                  {typeof item.icon === 'function' ? <item.icon /> : React.createElement(item.icon)}
                </div>
                <span className="text-[9px] tracking-tight leading-none">{item.label}</span>
              </button>
            );
          })}
        </nav>
      )}

      {/* Group / Solo Account Switcher Modal Sheet */}
      {showAccountSwitcher && artist.groupMembers && artist.groupMembers.length > 0 && (
        <div className="absolute inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-end justify-center p-3" onClick={() => setShowAccountSwitcher(false)}>
          <div className="w-full bg-zinc-950 border border-zinc-800 rounded-2xl shadow-2xl p-3 space-y-1.5 animate-in fade-in slide-in-from-bottom-2 duration-150" onClick={(e) => e.stopPropagation()}>
            <div className="px-2 py-1.5 text-[10px] font-black uppercase tracking-wider text-zinc-400 border-b border-zinc-800/80 flex items-center justify-between">
              <span>Switch Account Feed</span>
              <button onClick={() => { setActiveTab('Profile'); setShowAccountSwitcher(false); }} className="text-[#1d9bf0] text-[10px] hover:underline lowercase">view profile</button>
            </div>
            <button
              type="button"
              onClick={() => {
                setCurrentPerspectiveId(null);
                setComposerAuthorId(null);
                setShowAccountSwitcher(false);
                onUpdateArtist({ ...artist, activeMemberPerspectiveId: null });
              }}
              className={`w-full flex items-center gap-2.5 p-2 rounded-xl transition-colors text-left ${
                currentPerspectiveId === null ? 'bg-zinc-900 text-white font-bold' : 'hover:bg-zinc-900/60 text-zinc-300'
              }`}
            >
              <div className="w-8 h-8 rounded-full bg-zinc-800 overflow-hidden shrink-0">
                {artist.profilePic ? <img src={artist.profilePic} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center font-bold text-xs">{artist.name[0]}</div>}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-bold truncate">{artist.name} <span className="text-[10px] text-zinc-500 font-normal">(Group)</span></p>
                <p className="text-[11px] text-zinc-500 truncate">@{artist.name.replace(/\s+/g, '').toLowerCase()}</p>
              </div>
              {currentPerspectiveId === null && <span className="text-[#1d9bf0] font-black text-xs">✓</span>}
            </button>
            {artist.groupMembers.map(member => (
              <button
                key={member.id}
                type="button"
                onClick={() => {
                  setCurrentPerspectiveId(member.id);
                  setComposerAuthorId(member.id);
                  setShowAccountSwitcher(false);
                  onUpdateArtist({ ...artist, activeMemberPerspectiveId: member.id });
                }}
                className={`w-full flex items-center gap-2.5 p-2 rounded-xl transition-colors text-left ${
                  currentPerspectiveId === member.id ? 'bg-zinc-900 text-white font-bold' : 'hover:bg-zinc-900/60 text-zinc-300'
                }`}
              >
                <div className="w-8 h-8 rounded-full bg-zinc-800 overflow-hidden shrink-0">
                  <img src={member.avatar || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=500"} className="w-full h-full object-cover" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-bold truncate">{member.name} <span className="text-[10px] text-zinc-500 font-normal">(Solo)</span></p>
                  <p className="text-[11px] text-zinc-500 truncate">@{member.name.replace(/\s+/g, '').toLowerCase()}</p>
                </div>
                {currentPerspectiveId === member.id && <span className="text-[#1d9bf0] font-black text-xs">✓</span>}
              </button>
            ))}
          </div>
        </div>
      )}

      {isEditingProfile && (
        <div className="fixed inset-0 z-[100] bg-[#5b7083]/40 flex items-center justify-center backdrop-blur-[1px] p-3">
          <div className="bg-black w-full max-w-[400px] max-h-[88vh] rounded-2xl flex flex-col overflow-hidden shadow-2xl border border-zinc-800 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between px-3 h-12 bg-black/80 backdrop-blur-md shrink-0">
              <div className="flex items-center gap-3">
                <button onClick={() => setIsEditingProfile(false)} className="p-1.5 hover:bg-zinc-900 rounded-full transition-colors"><Icons.Exit size={18} /></button>
                <h2 className="text-base font-bold">Edit profile</h2>
              </div>
              <button onClick={handleSaveProfile} className="bg-white text-black px-3.5 py-1 rounded-full font-bold text-xs hover:bg-zinc-200 transition-colors">Save</button>
            </div>

            <div className="flex-1 overflow-y-auto custom-scroll">
               <div className="h-32 bg-zinc-800 relative group cursor-pointer" onClick={() => headerEditRef.current?.click()}>
                 <HeaderMedia src={editHeaderPic} />
                 <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <div className="p-2.5 bg-black/40 group-hover:bg-black/60 rounded-full text-white backdrop-blur-sm transition-colors shadow-lg"><Icons.Camera /></div>
                 </div>
                 <input type="file" ref={headerEditRef} className="hidden" accept="image/*,video/*" onChange={(e) => handleImageUpload(e, 'header')} />
               </div>

               <div className="relative h-12 px-3 z-20">
                  <label 
                    className="absolute -top-10 left-3 w-20 h-20 rounded-full border-[3px] border-black bg-zinc-900 overflow-hidden shadow-2xl group cursor-pointer z-30 block" 
                    onClick={(e) => e.stopPropagation()}
                  >
                     {editProfilePic ? (
                       <img src={editProfilePic} className="w-full h-full object-cover opacity-70 group-hover:opacity-50 transition-opacity" alt="Profile" />
                     ) : (
                       <div className="w-full h-full flex items-center justify-center bg-zinc-800 text-zinc-400"><Icons.User size={28} /></div>
                     )}
                     <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                        <div className="p-2 bg-black/50 group-hover:bg-black/70 rounded-full text-white backdrop-blur-sm transition-colors shadow-lg"><Icons.Camera /></div>
                     </div>
                     <input type="file" className="hidden" accept="image/*" onChange={(e) => { handleImageUpload(e, 'profile'); e.target.value = ''; }} />
                  </label>
               </div>

               <div className="p-3.5 space-y-4">
                  <div className="group border border-zinc-800 rounded-md focus-within:border-[#1d9bf0] focus-within:ring-1 focus-within:ring-[#1d9bf0] px-3 py-2 transition-all">
                     <label className="block text-[11px] font-medium text-zinc-500 group-focus-within:text-[#1d9bf0]">Name</label>
                     <input type="text" value={editName} onChange={e => setEditName(e.target.value)} className="w-full bg-transparent outline-none text-white text-sm mt-0.5" placeholder="Stage Name" />
                  </div>

                  <div className="group border border-zinc-800 rounded-md focus-within:border-[#1d9bf0] focus-within:ring-1 focus-within:ring-[#1d9bf0] px-3 py-2 transition-all">
                     <label className="block text-[11px] font-medium text-zinc-500 group-focus-within:text-[#1d9bf0]">Bio</label>
                     <textarea value={editBio} onChange={e => setEditBio(e.target.value)} className="w-full bg-transparent outline-none text-white text-sm mt-0.5 resize-none h-20" placeholder="Tell people about yourself" />
                  </div>
               </div>
            </div>
          </div>
        </div>
      )}
      {appNotification && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-[999] bg-[#1d9bf0] text-white px-4 py-3 rounded-2xl shadow-2xl flex items-center gap-2.5 animate-in fade-in slide-in-from-bottom-5 duration-350 w-[calc(100%-24px)] max-w-[390px] border border-white/20 select-all font-sans">
          <div className="bg-white/10 p-1 rounded-full shrink-0">
            <span className="text-base">📈</span>
          </div>
          <p className="text-xs font-black tracking-wide leading-normal">{appNotification}</p>
        </div>
      )}
      </div>
      </div>
    </TweetContext.Provider>
  );
};

export default TwitterApp;
