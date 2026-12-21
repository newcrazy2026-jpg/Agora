import React, { useState, useRef, useMemo, useEffect, useLayoutEffect } from "react";
import {
  ArtistProfile,
  VideoType,
  YouTubeVideo,
  Tweet,
  deduplicateTweets,
  YouTubeShort,
  ShortCategory,
  YouTubeShortComment
} from "../types";
import { Icons, MONTHS, POP_BASE_AVATAR } from "../constants";
import {
  computeRealisticShortStats,
  computeYouTubeVideoViews,
  getSongUploadSnapshot,
  getVideoDeterministicHash,
} from "../src/utils/youtubeViewMath";
import { toRealCalendarDays } from "../src/utils/dateUtils";

export const YouTubeShortsLogo = ({
  className = "w-5 h-5",
  size = 20,
}: {
  className?: string;
  size?: number;
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    className={className}
  >
    <path
      d="M17.77 10.32l-1.2-.5-1.1-.46 1.07-.62a4.4 4.4 0 002.16-3.8 4.47 4.47 0 00-4.47-4.47 4.4 4.4 0 00-2.39.71L4.81 5.92A4.45 4.45 0 002.5 9.77c0 1.58.83 3.03 2.19 3.84l1.2.5 1.1.46-1.07.62a4.4 4.4 0 00-2.16 3.8 4.47 4.47 0 004.47 4.47c.88 0 1.71-.25 2.4-.71l7.03-4.74a4.45 4.45 0 002.31-3.85c0-1.58-.83-3.03-2.2-3.84z"
      fill="#FF0000"
    />
    <polygon points="10 14.5 15 11.5 10 8.5 10 14.5" fill="#FFFFFF" />
  </svg>
);

export const ThumbsUpIcon = ({
  className = "w-6 h-6",
  filled = false,
}: {
  className?: string;
  filled?: boolean;
}) => (
  <svg
    viewBox="0 0 24 24"
    width="24"
    height="24"
    fill={filled ? "currentColor" : "none"}
    stroke="currentColor"
    strokeWidth={filled ? "0" : "2"}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3zM7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3"></path>
  </svg>
);

export const ThumbsDownIcon = ({
  className = "w-6 h-6",
  filled = false,
}: {
  className?: string;
  filled?: boolean;
}) => (
  <svg
    viewBox="0 0 24 24"
    width="24"
    height="24"
    fill={filled ? "currentColor" : "none"}
    stroke="currentColor"
    strokeWidth={filled ? "0" : "2"}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <path d="M10 15v4a3 3 0 0 0 3 3l4-9V2H5.72a2 2 0 0 0-2 1.7l-1.38 9a2 2 0 0 0 2 2.3zm7-13h3a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-3"></path>
  </svg>
);

export interface ExternalTrendingSound {
  id: string;
  title: string;
  artist: string;
  count: number;
  gradient: string;
}

export const VevoLogo = ({
  className = "h-4",
  width,
  height,
}: {
  className?: string;
  width?: number | string;
  height?: number | string;
}) => (
  <svg
    viewBox="0 0 3000 536"
    width={width}
    height={height}
    fill="currentColor"
    className={`inline-block shrink-0 w-auto ${className}`}
  >
    <g transform="translate(820.39362,106.35973)">
      <path d="M 1654.8446,428.43735 C 1542.4656,422.63101 1486.2594,386.42737 1467.044,307.47095 C 1460.0844,278.87377 1459.0541,256.20502 1459.6631,145.06754 C 1459.9623,90.452536 1460.5503,55.353306 1461.2723,49.007176 C 1472.1443,-46.561144 1519.7202,-90.779924 1624.7926,-102.97475 C 1652.5732,-106.199 1681.7952,-106.64905 1835.8834,-106.22576 C 1967.7983,-105.86339 1990.0637,-105.58985 2004.3834,-104.15567 C 2052.6246,-99.324114 2086.7801,-89.424994 2112.125,-72.929464 C 2122.5522,-66.142984 2124.7686,-64.371664 2133.7404,-55.654914 C 2160.3824,-29.770244 2174.6687,7.1139259 2178.3459,59.507176 C 2179.6777,78.482036 2179.6777,244.53232 2178.3459,263.50718 C 2174.5821,317.13401 2160.217,353.3607 2132.0416,380.28007 C 2104.3184,406.76727 2065.4424,421.04756 2004.3834,427.17268 C 1989.9032,428.62526 1968.4813,428.85469 1829.3834,429.04696 C 1742.2084,429.16745 1663.6659,428.89313 1654.8446,428.43735 z M 1952.1112,293.16805 C 1989.7936,286.64865 2005.8798,269.63569 2012.4513,229.35181 C 2014.1733,218.79564 2014.9286,124.79534 2013.4211,108.65676 C 2010.0372,72.430866 1997.8569,51.069546 1973.9914,39.506596 C 1963.363,34.357046 1953.0812,31.346886 1940.061,29.572936 C 1934.908,28.870866 1893.7879,28.509186 1819.561,28.513076 C 1700.7339,28.519286 1697.8595,28.615066 1680.9242,33.132426 C 1672.3356,35.423396 1657.7399,42.663606 1651.9496,47.505416 C 1641.3014,56.409296 1633.4248,69.588276 1629.5358,85.007676 C 1625.1989,102.20319 1624.8834,107.56014 1624.8834,164.00718 C 1624.8834,224.20865 1625.4805,231.84005 1631.6493,250.48106 C 1640.9766,278.66641 1662.0082,291.93465 1701.3834,294.47427 C 1708.2584,294.91769 1765.4084,295.1644 1828.3834,295.02252 C 1927.9172,294.79827 1944.0896,294.55587 1952.1112,293.16805 z M -679.75512,161.47325 L -820.39362,-100.50364 L -732.40412,-100.24823 L -644.41452,-99.992824 L -542.2694,94.257176 C -486.08959,201.09468 -439.89756,288.4916 -439.62044,288.47256 C -439.34332,288.45352 -393.20139,201.04102 -337.08282,94.222556 L -235.04904,-99.992824 L -147.33282,-100.24828 C -99.088891,-100.38879 -59.640881,-100.16379 -59.670561,-99.748284 C -59.700241,-99.332784 -122.84509,18.457176 -199.99245,162.00718 L -340.26037,423.00718 L -439.68848,423.22867 L -539.11659,423.45015 L -679.75512,161.47325 z M 5.383409,161.50718 L 5.383409,-100.49282 L 291.88339,-100.49282 L 578.38339,-100.49282 L 578.38339,-39.995204 L 578.38339,20.502416 L 372.13339,20.754796 L 165.88341,21.007176 L 165.88341,63.007176 L 165.88341,105.00718 L 361.13339,105.25969 L 556.38339,105.5122 L 556.38339,159.50969 L 556.38339,213.50718 L 360.88339,213.50718 L 165.38341,213.50718 L 165.38341,255.50718 L 165.38341,297.50718 L 376.38339,297.50718 L 587.38339,297.50718 L 587.38339,360.50718 L 587.38339,423.50718 L 296.38339,423.50718 L 5.383409,423.50718 L 5.383409,161.50718 z M 800.38342,208.30588 C 736.85839,89.966866 673.56679,-27.926694 659.73549,-53.679804 L 634.58759,-100.50365 L 722.54929,-100.24823 L 810.51112,-99.992824 L 912.65802,94.246386 C 971.13492,205.44409 1015.1796,288.11101 1015.6812,287.6094 C 1016.1631,287.12749 1062.3104,199.71984 1118.2308,93.370186 L 1219.9041,-99.992824 L 1307.7529,-100.2483 C 1377.9196,-100.45236 1395.4995,-100.25109 1395.0943,-99.248304 C 1394.8153,-98.557794 1331.6093,19.232176 1254.6367,162.50718 L 1114.6863,423.00718 L 1015.2849,423.23745 L 915.88342,423.46772 L 800.38342,208.30588 z" />
    </g>
  </svg>
);

const OfficialArtistNoteIcon = ({ className = "w-3.5 h-3.5" }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={`inline-block shrink-0 ${className}`} aria-label="Official Artist Channel">
    <path d="M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z" />
  </svg>
);

const MoreVerticalIcon = ({ size = 20, className = "" }: { size?: number; className?: string }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" className={className}>
    <circle cx="12" cy="5" r="1.75" />
    <circle cx="12" cy="12" r="1.75" />
    <circle cx="12" cy="19" r="1.75" />
  </svg>
);

const PencilIcon = ({ size = 18, className = "" }: { size?: number; className?: string }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z" />
  </svg>
);

export const YT_TITLE_STEPS_WATCH = [
  "text-[18px] leading-snug",
  "text-[16px] leading-snug",
  "text-[15px] leading-snug",
  "text-[14px] leading-snug",
  "text-[13px] leading-snug",
  "text-[12px] leading-snug",
  "text-[11px] leading-tight",
];

export const YT_TITLE_STEPS_HEADER = [
  "text-[22px] leading-tight",
  "text-[19px] leading-tight",
  "text-[17px] leading-tight",
  "text-[15px] leading-tight",
  "text-[13px] leading-tight",
  "text-[12px] leading-tight",
];

export const YT_TITLE_STEPS_TOPBAR = [
  "text-[17px] leading-tight",
  "text-[15px] leading-tight",
  "text-[13px] leading-tight",
  "text-[12px] leading-tight",
  "text-[11px] leading-tight",
];

export const YT_TITLE_STEPS_16 = [
  "text-base leading-snug",
  "text-[14px] leading-snug",
  "text-[13px] leading-snug",
  "text-[12px] leading-tight",
  "text-[11px] leading-tight",
];

export const YT_TITLE_STEPS_14 = [
  "text-[14px] leading-snug",
  "text-[13px] leading-snug",
  "text-[12px] leading-snug",
  "text-[11px] leading-tight",
  "text-[10px] leading-tight",
];

export const YT_TITLE_STEPS_13 = [
  "text-[13px] leading-snug",
  "text-[12px] leading-snug",
  "text-[11px] leading-tight",
  "text-[10px] leading-tight",
  "text-[9px] leading-tight",
];

export const YT_TITLE_STEPS_12 = [
  "text-xs leading-snug",
  "text-[11px] leading-tight",
  "text-[10px] leading-tight",
  "text-[9px] leading-tight",
];

export const YT_TITLE_STEPS_SHORT_CAPTION = [
  "text-xs leading-relaxed",
  "text-[11px] leading-snug",
  "text-[10px] leading-tight",
  "text-[9px] leading-tight",
];

export const AutoFitYouTubeTitle: React.FC<{
  as?: "h1" | "h2" | "h3" | "h4" | "p" | "span";
  text?: string;
  children?: React.ReactNode;
  sizeSteps: string[];
  className?: string;
  maxLines?: number;
}> = ({
  as = "p",
  text,
  children,
  sizeSteps,
  className = "",
  maxLines,
}) => {
  const Tag = as;
  const elRef = useRef<HTMLElement | null>(null);
  const [stepIndex, setStepIndex] = useState(0);

  const measureKey = text ?? (typeof children === "string" ? children : "");
  const stepsKey = sizeSteps.join("|");

  useLayoutEffect(() => {
    setStepIndex(0);
  }, [measureKey, stepsKey]);

  useLayoutEffect(() => {
    const el = elRef.current;
    if (!el || el.clientWidth === 0) return;

    const overflowsWidth = el.scrollWidth > el.clientWidth + 2;
    const overflowsHeight = el.scrollHeight > el.clientHeight + 4;

    let exceedsMaxLines = false;
    if (maxLines && maxLines > 0) {
      const style = window.getComputedStyle(el);
      const fontSize = parseFloat(style.fontSize) || 14;
      const parsedLineHeight = parseFloat(style.lineHeight);
      const lineHeight = Number.isFinite(parsedLineHeight) ? parsedLineHeight : fontSize * 1.3;
      exceedsMaxLines = el.scrollHeight > lineHeight * maxLines + 4;
    }

    if ((overflowsWidth || overflowsHeight || exceedsMaxLines) && stepIndex < sizeSteps.length - 1) {
      setStepIndex((prev) => (prev < sizeSteps.length - 1 ? prev + 1 : prev));
    }
  }, [stepIndex, measureKey, stepsKey, sizeSteps.length, maxLines]);

  useEffect(() => {
    const el = elRef.current;
    const target = el?.parentElement || el;
    if (!target || typeof ResizeObserver === "undefined") return;

    let prevObservedWidth = el?.clientWidth || 0;
    const observer = new ResizeObserver(() => {
      const nextWidth = elRef.current?.clientWidth || 0;
      if (nextWidth > 0 && Math.abs(nextWidth - prevObservedWidth) > 2) {
        prevObservedWidth = nextWidth;
        setStepIndex(0);
      }
    });
    observer.observe(target);
    return () => observer.disconnect();
  }, []);

  const currentStepClass = sizeSteps[Math.min(stepIndex, sizeSteps.length - 1)] || "";

  return (
    <Tag
      ref={elRef as React.Ref<never>}
      className={`block min-w-0 max-w-full break-words [overflow-wrap:anywhere] ${currentStepClass} ${className}`}
    >
      {children ?? text}
    </Tag>
  );
};

export const TRENDING_EXTERNAL_SOUNDS: ExternalTrendingSound[] = [
  {
    id: "ext-1",
    title: "Espresso",
    artist: "Sabrina Carpenter",
    count: 4800000,
    gradient: "from-amber-600 via-yellow-700 to-amber-950",
  },
  {
    id: "ext-2",
    title: "BIRDS OF A FEATHER",
    artist: "Billie Eilish",
    count: 3400000,
    gradient: "from-sky-700 via-blue-900 to-slate-950",
  },
  {
    id: "ext-3",
    title: "Not Like Us",
    artist: "Kendrick Lamar",
    count: 5200000,
    gradient: "from-emerald-800 via-neutral-900 to-black",
  },
  {
    id: "ext-4",
    title: "Cruel Summer",
    artist: "Taylor Swift",
    count: 6100000,
    gradient: "from-pink-600 via-purple-900 to-black",
  },
  {
    id: "ext-5",
    title: "Good Luck, Babe!",
    artist: "Chappell Roan",
    count: 2700000,
    gradient: "from-rose-600 via-red-900 to-stone-950",
  },
  {
    id: "ext-6",
    title: "Apple",
    artist: "Charli xcx",
    count: 3900000,
    gradient: "from-lime-500 via-emerald-800 to-black",
  },
  {
    id: "ext-7",
    title: "MILLION DOLLAR BABY",
    artist: "Tommy Richman",
    count: 4200000,
    gradient: "from-orange-600 via-red-800 to-black",
  },
  {
    id: "ext-8",
    title: "Die With A Smile",
    artist: "Lady Gaga & Bruno Mars",
    count: 2800000,
    gradient: "from-red-700 via-indigo-900 to-black",
  },
  {
    id: "ext-9",
    title: "vampire",
    artist: "Olivia Rodrigo",
    count: 2400000,
    gradient: "from-violet-700 via-purple-950 to-black",
  },
  {
    id: "ext-10",
    title: "APT.",
    artist: "ROSÉ & Bruno Mars",
    count: 3600000,
    gradient: "from-pink-500 via-rose-800 to-neutral-950",
  },
];

interface YouTubeAppProps {
  artist: ArtistProfile;
  onUpdateArtist: (updated: ArtistProfile) => void;
  onBack: () => void;
}

const YouTubeApp: React.FC<YouTubeAppProps> = ({
  artist,
  onUpdateArtist,
  onBack,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<
    "Home" | "Videos" | "Shorts" | "Live" | "Releases" | "Playlists" | "Community"
  >("Home");
  const [filter, setFilter] = useState<"Latest" | "Popular" | "Oldest">(
    "Latest",
  );
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [channelSearchQuery, setChannelSearchQuery] = useState("");
  const [showAboutSheet, setShowAboutSheet] = useState(false);
  const [showCreateSheet, setShowCreateSheet] = useState(false);
  const [showChannelMenuSheet, setShowChannelMenuSheet] = useState(false);
  const [isManageMode, setIsManageMode] = useState(false);
  const [isSubscribedChannel, setIsSubscribedChannel] = useState(false);
  const [videoMenuTarget, setVideoMenuTarget] = useState<YouTubeVideo | null>(null);
  const [selectedReleaseSheet, setSelectedReleaseSheet] = useState<{
    id: string;
    title: string;
    type: string;
    year: number;
    coverArt: string | null;
    tracks: ArtistProfile["songs"];
  } | null>(null);
  const [communityDraft, setCommunityDraft] = useState("");
  const [customCommunityPosts, setCustomCommunityPosts] = useState<
    Array<{ id: string; text: string; time: string; likes: number; liked?: boolean }>
  >([]);
  const [likedCommunityIds, setLikedCommunityIds] = useState<Record<string, boolean>>({});
  const [channelToast, setChannelToast] = useState<string | null>(null);

  // Watch page interactive states
  const [watchLiked, setWatchLiked] = useState(false);
  const [watchDisliked, setWatchDisliked] = useState(false);
  const [showFullWatchDesc, setShowFullWatchDesc] = useState(false);
  const [showWatchCommentsSheet, setShowWatchCommentsSheet] = useState(false);
  const [watchCommentDraft, setWatchCommentDraft] = useState("");
  const [userWatchComments, setUserWatchComments] = useState<
    Array<{ user: string; text: string; likes: string; time: string; isOwner?: boolean }>
  >([]);

  const [showUploadModal, setShowUploadModal] = useState(false);
  const [selectedSongId, setSelectedSongId] = useState("");
  const [selectedVideoType, setSelectedVideoType] = useState<VideoType>(
    "Official Music Video",
  );
  const [selectedDirectorType, setSelectedDirectorType] = useState<
    "A-List" | "Indie" | "Standard"
  >("Standard");
  const [thumbnail, setThumbnail] = useState<string | null>(null);
  const [isVevoBranded, setIsVevoBranded] = useState(false);
  const [playingVideo, setPlayingVideo] = useState<YouTubeVideo | null>(null);
  const thumbnailInputRef = useRef<HTMLInputElement>(null);
  const channelScrollRef = useRef<HTMLDivElement>(null);

  // Shorts state
  const [activeShortFilter, setActiveShortFilter] = useState<string>("All");
  const [playingShort, setPlayingShort] = useState<YouTubeShort | null>(null);
  const [playingShortIndex, setPlayingShortIndex] = useState<number>(0);
  const [showCreateShortModal, setShowCreateShortModal] = useState(false);
  const [showShortComments, setShowShortComments] = useState(false);
  const [likedShorts, setLikedShorts] = useState<Record<string, boolean>>({});
  const [dislikedShorts, setDislikedShorts] = useState<Record<string, boolean>>({});
  const [isSubscribedShorts, setIsSubscribedShorts] = useState(false);
  const [newShortCommentText, setNewShortCommentText] = useState("");
  const [copiedToast, setCopiedToast] = useState(false);
  const [selectedSoundModal, setSelectedSoundModal] = useState<{
    soundTitle: string;
    soundArtist: string;
    count: number;
    songId?: string;
  } | null>(null);
  const [viralCelebration, setViralCelebration] = useState<{
    shortTitle: string;
    views: number;
    subs: number;
    soundTitle: string;
  } | null>(null);

  // Create Short form state
  const [shortSoundTab, setShortSoundTab] = useState<"my-songs" | "trending">("my-songs");
  const [shortSelectedSongId, setShortSelectedSongId] = useState<string>("");
  const [shortSelectedTrendingId, setShortSelectedTrendingId] = useState<string>("ext-1");
  const [shortCategory, setShortCategory] = useState<ShortCategory>("Dance Challenge");
  const [shortCaption, setShortCaption] = useState<string>("");
  const [shortThumbnail, setShortThumbnail] = useState<string | null>(null);
  const [shortProductionTier, setShortProductionTier] = useState<
    | "Casual / DIY ($0)"
    | "Selfie & Ring Light ($200)"
    | "Pro Studio / Choreography ($800)"
    | "Promoted Short Boost ($5,000)"
  >("Casual / DIY ($0)");
  const shortThumbnailInputRef = useRef<HTMLInputElement>(null);

  const [showCustomizeModal, setShowCustomizeModal] = useState(false);
  const [editBio, setEditBio] = useState("");
  const [editProfilePic, setEditProfilePic] = useState<string | null>(null);
  const [editHeaderPic, setEditHeaderPic] = useState<string | null>(null);
  const ytProfileInputRef = useRef<HTMLInputElement>(null);
  const ytHeaderInputRef = useRef<HTMLInputElement>(null);

  const showToastMessage = (msg: string) => {
    setChannelToast(msg);
    setTimeout(() => {
      setChannelToast((prev) => (prev === msg ? null : prev));
    }, 2400);
  };

  const openCustomizeModal = () => {
    setEditBio(
      artist.youtubeBio ||
        `Official YouTube Channel of ${artist.name}. Subscribe for the latest music videos, performances, and behind-the-scenes.`,
    );
    setEditProfilePic(artist.youtubeProfilePic || null);
    setEditHeaderPic(artist.youtubeHeaderPic || null);
    setShowCustomizeModal(true);
  };

  const handleYtImageUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    type: "profile" | "header",
  ) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        if (type === "profile") {
          setEditProfilePic(reader.result as string);
        } else {
          setEditHeaderPic(reader.result as string);
        }
      };
      reader.readAsDataURL(file);
    }
    e.target.value = '';
  };

  const handleSaveCustomization = () => {
    onUpdateArtist({
      ...artist,
      youtubeBio: editBio,
      youtubeProfilePic: editProfilePic,
      youtubeHeaderPic: editHeaderPic,
      profilePic: editProfilePic || artist.profilePic,
    });
    setShowCustomizeModal(false);
  };

  const getSoundUsageCount = (
    songId?: string,
    fallbackTitle?: string,
    fallbackCount?: number,
  ): number => {
    if (songId) {
      if (
        artist.youtubeSoundUsage &&
        typeof artist.youtubeSoundUsage[songId] === "number"
      ) {
        return artist.youtubeSoundUsage[songId];
      }
      const song = artist.songs?.find((s) => s.id === songId);
      const streams = song?.streams || 150000;
      const computed = Math.max(
        18500,
        Math.floor(streams / 12) +
          (song?.title ? song.title.length * 14000 : 35000),
      );
      return computed;
    }
    if (fallbackCount && fallbackCount > 0) return fallbackCount;
    const match = TRENDING_EXTERNAL_SOUNDS.find(
      (s) => s.title.toLowerCase() === (fallbackTitle || "").toLowerCase(),
    );
    return match ? match.count : 1200000;
  };

  const allShorts = useMemo<YouTubeShort[]>(() => {
    if (artist.youtubeShorts && artist.youtubeShorts.length > 0) {
      return artist.youtubeShorts;
    }

    const topSong =
      artist.songs && artist.songs.length > 0 ? artist.songs[0] : null;
    const secondSong =
      artist.songs && artist.songs.length > 1 ? artist.songs[1] : null;
    const extSound = TRENDING_EXTERNAL_SOUNDS[0];

    const starters: YouTubeShort[] = [];

    if (topSong) {
      starters.push({
        id: "short-starter-1",
        title: `Wait for the bridge choreography 🔥💃 Who is trying this? #${topSong.title.replace(/\s+/g, "")} #Shorts #DanceChallenge`,
        category: "Dance Challenge",
        views: 3850000,
        likes: 395000,
        commentsCount: 2840,
        thumbnail: topSong.coverArt || null,
        backdropGradient: "from-purple-900 via-rose-900 to-black",
        uploadDate: {
          day: Math.max(1, artist.currentDay - 3),
          month: artist.currentMonth,
          year: artist.currentYear,
        },
        songId: topSong.id,
        soundTitle: topSong.title,
        soundArtist: artist.name,
        soundShortsCount: getSoundUsageCount(topSong.id),
        isViralSpike: true,
        isPlayerSound: true,
        comments: [
          {
            id: "c1",
            author: "choreo_queen",
            text: "The choreography on that hook is already stuck in my head! 💃",
            likes: 1840,
            timeAgo: "2 days ago",
            isArtistLiked: true,
          },
          {
            id: "c2",
            author: "popupdates",
            text: "Over 500k creators made a Short to this sound this weekend alone 📈",
            likes: 920,
            timeAgo: "3 days ago",
          },
          {
            id: "c3",
            author: "musiclover_99",
            text: "The vocals in the background are sending me to another dimension",
            likes: 430,
            timeAgo: "3 days ago",
          },
        ],
      });
    }

    starters.push({
      id: "short-starter-2",
      title: `Can't get this song out of my head during tour rehearsal 😭✨ #Espresso #Shorts #ForFun`,
      category: "Chorus Lip-Sync",
      views: 1420000,
      likes: 184000,
      commentsCount: 1120,
      thumbnail: null,
      backdropGradient: extSound.gradient,
      uploadDate: {
        day: Math.max(1, artist.currentDay - 8),
        month: artist.currentMonth,
        year: artist.currentYear,
      },
      soundTitle: extSound.title,
      soundArtist: extSound.artist,
      soundShortsCount: extSound.count,
      isViralSpike: false,
      isPlayerSound: false,
      comments: [
        {
          id: "c4",
          author: "vibe_check",
          text: "Your energy is so contagious haha love seeing artists support other artists!",
          likes: 640,
          timeAgo: "1 week ago",
          isArtistLiked: true,
        },
        {
          id: "c5",
          author: "daily_stan",
          text: "The outfit!! We need a tour outfit breakdown next please",
          likes: 290,
          timeAgo: "1 week ago",
        },
      ],
    });

    if (secondSong) {
      starters.push({
        id: "short-starter-3",
        title: `3 AM vocal harmonies behind the microphone 🎙️👀 #Studio #Shorts #${secondSong.title.replace(/\s+/g, "")}`,
        category: "Studio Teaser",
        views: 790000,
        likes: 92000,
        commentsCount: 710,
        thumbnail: secondSong.coverArt || null,
        backdropGradient: "from-amber-900 via-neutral-900 to-black",
        uploadDate: {
          day: Math.max(1, artist.currentDay - 16),
          month: artist.currentMonth,
          year: artist.currentYear,
        },
        songId: secondSong.id,
        soundTitle: secondSong.title,
        soundArtist: artist.name,
        soundShortsCount: getSoundUsageCount(secondSong.id),
        isViralSpike: false,
        isPlayerSound: true,
        comments: [
          {
            id: "c6",
            author: "sound_engineer",
            text: "Those raw harmonies without autotune prove true vocal agility!",
            likes: 510,
            timeAgo: "2 weeks ago",
          },
        ],
      });
    }

    return starters;
  }, [
    artist.youtubeShorts,
    artist.songs,
    artist.currentDay,
    artist.currentMonth,
    artist.currentYear,
    artist.name,
  ]);

  const filteredShorts = useMemo(() => {
    if (activeShortFilter === "All") return allShorts;
    if (activeShortFilter === "Viral Spikes 🔥") {
      return allShorts.filter((s) => s.isViralSpike);
    }
    return allShorts.filter((s) => s.category === activeShortFilter);
  }, [allShorts, activeShortFilter]);

  const handleOpenShort = (short: YouTubeShort) => {
    const idx = filteredShorts.findIndex((s) => s.id === short.id);
    setPlayingShort(short);
    setPlayingShortIndex(idx >= 0 ? idx : 0);
    setShowShortComments(false);
  };

  useEffect(() => {
    if (!playingShort) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setPlayingShort(null);
        setShowShortComments(false);
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        if (filteredShorts.length === 0) return;
        const nextIdx = (playingShortIndex + 1) % filteredShorts.length;
        setPlayingShortIndex(nextIdx);
        setPlayingShort(filteredShorts[nextIdx]);
        setShowShortComments(false);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        if (filteredShorts.length === 0) return;
        const prevIdx =
          (playingShortIndex - 1 + filteredShorts.length) % filteredShorts.length;
        setPlayingShortIndex(prevIdx);
        setPlayingShort(filteredShorts[prevIdx]);
        setShowShortComments(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [playingShort, playingShortIndex, filteredShorts]);

  const handleToggleLike = (shortId: string) => {
    setLikedShorts((prev) => ({
      ...prev,
      [shortId]: !prev[shortId],
    }));
    if (dislikedShorts[shortId]) {
      setDislikedShorts((prev) => ({ ...prev, [shortId]: false }));
    }
  };

  const handleToggleDislike = (shortId: string) => {
    setDislikedShorts((prev) => ({
      ...prev,
      [shortId]: !prev[shortId],
    }));
    if (likedShorts[shortId]) {
      setLikedShorts((prev) => ({ ...prev, [shortId]: false }));
    }
  };

  const handleToggleSubscribe = () => {
    setIsSubscribedShorts((prev) => {
      const next = !prev;
      if (next) {
        onUpdateArtist({
          ...artist,
          stats: {
            ...artist.stats,
            youtubeSubscribers: (artist.stats.youtubeSubscribers || 0) + 1,
            followers: (artist.stats.followers || 0) + 1,
          },
        });
      }
      return next;
    });
  };

  const handleShareShort = (_short: YouTubeShort) => {
    setCopiedToast(true);
    setTimeout(() => setCopiedToast(false), 2400);
  };

  const handleAddShortComment = () => {
    if (!newShortCommentText.trim() || !playingShort) return;
    const newC: YouTubeShortComment = {
      id: `c-user-${Date.now()}`,
      author: artist.name,
      text: newShortCommentText.trim(),
      likes: 1,
      timeAgo: "Just now",
      isArtistLiked: true,
    };
    const updatedComments = [newC, ...(playingShort.comments || [])];
    const updatedShort: YouTubeShort = {
      ...playingShort,
      commentsCount: playingShort.commentsCount + 1,
      comments: updatedComments,
    };
    setPlayingShort(updatedShort);
    setNewShortCommentText("");

    const currentShortsList =
      artist.youtubeShorts && artist.youtubeShorts.length > 0
        ? artist.youtubeShorts
        : allShorts;
    const updatedAllShorts = currentShortsList.map((s) =>
      s.id === updatedShort.id ? updatedShort : s,
    );
    onUpdateArtist({
      ...artist,
      youtubeShorts: updatedAllShorts,
    });
  };

  const handleShortThumbnailUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setShortThumbnail(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleGenerateCaptionSuggestion = () => {
    let soundTitle = "";
    if (shortSoundTab === "my-songs") {
      const chosenSong =
        artist.songs?.find((s) => s.id === shortSelectedSongId) ||
        artist.songs?.[0];
      soundTitle = chosenSong?.title || "My Track";
    } else {
      const ext =
        TRENDING_EXTERNAL_SOUNDS.find((s) => s.id === shortSelectedTrendingId) ||
        TRENDING_EXTERNAL_SOUNDS[0];
      soundTitle = ext.title;
    }

    const suggestions: Record<ShortCategory, string[]> = {
      "Dance Challenge": [
        `Tried the official choreography for '${soundTitle}' 🔥💃 Who is learning this? #Shorts #DanceChallenge`,
        `When the beat drops on '${soundTitle}' and you can't stand still 🕺✨ #Shorts #Choreography`,
        `The bridge dance challenge for '${soundTitle}' goes crazy!! Tag me in yours #Shorts`,
      ],
      "Chorus Lip-Sync": [
        `Singing '${soundTitle}' in the car like my life depends on it 😭🎶 #Shorts #LipSync #Mood`,
        `This chorus of '${soundTitle}' has been stuck in my head for 48 hours straight ✨ #Shorts #Vibes`,
        `POV: You know every single vocal inflection in '${soundTitle}' 🎤 #Shorts #Relatable`,
      ],
      "Studio Teaser": [
        `3 AM raw vocal takes recording '${soundTitle}' 🎙️ Should we drop this? #Shorts #Studio #BehindTheScenes`,
        `Cooking up the harmony stacks for '${soundTitle}' with no autotune 🎹👀 #Shorts #NewMusic`,
        `The exact moment the melody for '${soundTitle}' was born in the booth ✨ #Shorts #StudioLife`,
      ],
      "Tour Bloopers": [
        `What REALLY happens backstage 2 minutes before going on stage 💀 #Shorts #TourBloopers #BehindTheScenes`,
        `When the mic pack unclips mid-chorus during soundcheck 😂 #Shorts #TourLife #LiveMusic`,
        `Tour bus chaos trying to learn TikTok trends between city stops 🚌💨 #Shorts #TourVlog`,
      ],
      "Acoustic Jam": [
        `Stripped back acoustic piano version of '${soundTitle}' 🎹 Just raw vocals & soul #Shorts #Acoustic`,
        `Late night acoustic chords on the dressing room couch 🎸✨ #Shorts #Unplugged`,
        `Raw acoustic vocals with zero reverb for '${soundTitle}' 🎙️ #Shorts #LiveSession`,
      ],
      "Meme / Trend": [
        `POV: When '${soundTitle}' comes on shuffle at 2 AM and the aux cord is yours 🚗💨 #Shorts #Trend`,
        `Nobody: ... Me listening to '${soundTitle}' on repeat for the 47th time today 💀 #Shorts #Viral`,
        `Using the algorithm to find anyone else whose brain runs entirely on '${soundTitle}' 📈 #Shorts #Relatable`,
      ],
    };

    const list = suggestions[shortCategory] || suggestions["Dance Challenge"];
    const picked = list[Math.floor(Math.random() * list.length)];
    setShortCaption(picked);
  };

  const handlePublishShort = () => {
    const cost =
      shortProductionTier === "Casual / DIY ($0)"
        ? 0
        : shortProductionTier === "Selfie & Ring Light ($200)"
          ? 200
          : shortProductionTier === "Pro Studio / Choreography ($800)"
            ? 800
            : 5000;

    if (artist.stats.money < cost) {
      alert("Insufficient funds to produce this YouTube Short.");
      return;
    }

    let soundTitle = "";
    let soundArtist = "";
    let soundCount = 1200000;
    let songId: string | undefined = undefined;
    let isPlayer = false;

    if (shortSoundTab === "my-songs") {
      const chosenSong =
        artist.songs?.find((s) => s.id === shortSelectedSongId) ||
        artist.songs?.[0];
      if (!chosenSong) {
        alert("Please select a song from your discography.");
        return;
      }
      soundTitle = chosenSong.title;
      soundArtist = artist.name;
      songId = chosenSong.id;
      soundCount = getSoundUsageCount(chosenSong.id);
      isPlayer = true;
    } else {
      const ext =
        TRENDING_EXTERNAL_SOUNDS.find((s) => s.id === shortSelectedTrendingId) ||
        TRENDING_EXTERNAL_SOUNDS[0];
      soundTitle = ext.title;
      soundArtist = ext.artist;
      soundCount = ext.count;
      isPlayer = false;
    }

    // Realistic viral odds — no guaranteed 1M-sub exploit
    let viralChance = 0.08;
    if (shortProductionTier === "Promoted Short Boost ($5,000)") {
      viralChance = 0.36;
    } else if (cost >= 800) {
      viralChance += 0.08;
    } else if (cost >= 200) {
      viralChance += 0.04;
    }
    if (
      shortCategory === "Dance Challenge" ||
      shortCategory === "Chorus Lip-Sync"
    ) {
      viralChance += 0.03;
    }
    if (artist.stats.followers > 40000) viralChance += 0.03;

    const isViral = Math.random() < Math.min(0.45, viralChance);

    const scaled = computeRealisticShortStats({
      isViral,
      currentSubs: artist.stats.youtubeSubscribers || 0,
      followers: artist.stats.followers || 0,
    });
    const views = scaled.views;
    const likes = scaled.likes;
    const commentsCount = scaled.commentsCount;
    const subGained = scaled.subGained;

    const updatedSoundUsage = { ...(artist.youtubeSoundUsage || {}) };
    if (songId) {
      const currentSoundUsage = getSoundUsageCount(songId);
      const soundUsageBump = isViral
        ? Math.floor(18000 + Math.random() * 75000)
        : Math.floor(450 + Math.random() * 2800);
      updatedSoundUsage[songId] = currentSoundUsage + soundUsageBump + 1;
    }

    const defaultComments: YouTubeShortComment[] = isViral
      ? [
          {
            id: `c-v1-${Date.now()}`,
            author: "stan_central",
            text: "THE ALGORITHM BROUGHT ME HERE AND I AM ASCENDING 😭🔥",
            likes: Math.floor(likes * 0.04),
            timeAgo: "1h ago",
            isArtistLiked: true,
          },
          {
            id: `c-v2-${Date.now()}`,
            author: "tiktoktrendz",
            text: "This sound is literally on 80% of my feed right now and I’m not even mad",
            likes: Math.floor(likes * 0.02),
            timeAgo: "2h ago",
          },
          {
            id: `c-v3-${Date.now()}`,
            author: "musiccritic_sam",
            text: "The hook is genuinely undeniable. Massive hit potential.",
            likes: Math.floor(likes * 0.01),
            timeAgo: "3h ago",
          },
        ]
      : [
          {
            id: `c-n1-${Date.now()}`,
            author: "loyal_fan",
            text: "Obsessed with this energy!! Need a full behind-the-scenes soon 💖",
            likes: Math.floor(likes * 0.03),
            timeAgo: "30m ago",
            isArtistLiked: true,
          },
          {
            id: `c-n2-${Date.now()}`,
            author: "vibe_collector",
            text: "Shorts algorithm finally giving quality music the attention it deserves",
            likes: Math.floor(likes * 0.015),
            timeAgo: "1h ago",
          },
        ];

    const gradients = [
      "from-rose-600 via-purple-900 to-black",
      "from-indigo-600 via-pink-700 to-zinc-950",
      "from-amber-600 via-red-900 to-neutral-950",
      "from-emerald-600 via-teal-900 to-black",
      "from-cyan-600 via-blue-900 to-slate-950",
      "from-fuchsia-600 via-violet-900 to-black",
    ];
    const pickedGradient =
      gradients[Math.floor(Math.random() * gradients.length)];

    const finalCaption =
      shortCaption.trim() ||
      `${shortCategory} to ${soundTitle}! 🎶 #Shorts #${shortCategory.replace(/\s+/g, "")}`;

    const newShort: YouTubeShort = {
      id: `short-${Date.now()}`,
      title: finalCaption,
      category: shortCategory,
      views,
      likes,
      commentsCount,
      thumbnail: shortThumbnail,
      backdropGradient: pickedGradient,
      uploadDate: {
        day: artist.currentDay,
        month: artist.currentMonth,
        year: artist.currentYear,
      },
      songId,
      soundTitle,
      soundArtist,
      soundShortsCount: songId
        ? updatedSoundUsage[songId]
        : soundCount + (isViral ? 12000 : 800),
      isViralSpike: isViral,
      isPlayerSound: isPlayer,
      comments: defaultComments,
    };

    const currentShortsList =
      artist.youtubeShorts && artist.youtubeShorts.length > 0
        ? artist.youtubeShorts
        : allShorts;
    const updatedShorts = [newShort, ...currentShortsList];

    let updatedTweets = [...(artist.tweets || [])];
    if (isViral) {
      updatedTweets.unshift({
        id: `tweet-short-viral-${Date.now()}`,
        authorHandle: "chartdata",
        authorName: "chart data",
        authorAvatar:
          "https://pbs.twimg.com/profile_images/1410651700680073220/q9HnE33c_400x400.jpg",
        content: `🔥 ${artist.name}'s new YouTube Short for '${soundTitle}' has caught the algorithm and surpassed ${(views / 1000000).toFixed(1)}M views on YouTube!`,
        timestamp: "Just now",
        likes: Math.floor(views * 0.003),
        retweets: Math.floor(views * 0.0006),
        replies: Math.floor(views * 0.0002),
        views: Math.floor(views * 0.4),
        isVerified: true,
      });
    }

    const updatedArtist: ArtistProfile = {
      ...artist,
      youtubeShorts: updatedShorts,
      youtubeSoundUsage: updatedSoundUsage,
      tweets: deduplicateTweets(updatedTweets),
      stats: {
        ...artist.stats,
        money: Math.max(0, artist.stats.money - cost),
        youtubeSubscribers: (artist.stats.youtubeSubscribers || 0) + subGained,
        followers: (artist.stats.followers || 0) + subGained,
      },
    };

    onUpdateArtist(updatedArtist);
    setShowCreateShortModal(false);
    setShortCaption("");
    setShortThumbnail(null);

    if (isViral) {
      setViralCelebration({
        shortTitle: finalCaption,
        views,
        subs: subGained,
        soundTitle,
      });
    }
  };

  const getRelativeDate = (uploadDate: {
    day: number;
    month: number;
    year: number;
  }) => {
    const curTotal = toRealCalendarDays({
      year: artist.currentYear,
      month: artist.currentMonth,
      day: artist.currentDay,
    });
    const upTotal = toRealCalendarDays(uploadDate);
    const diff = curTotal - upTotal;

    if (diff <= 0) return "just now";
    if (diff === 1) return "1 day ago";
    if (diff < 30) return `${diff} days ago`;

    const months = Math.floor(diff / 30);
    if (months === 1) return "1 month ago";
    if (months < 12) return `${months} months ago`;

    const years = Math.floor(diff / 365);
    if (years === 1) return "1 year ago";
    return `${years} years ago`;
  };

  const handleThumbnailUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setThumbnail(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleUpload = () => {
    const song = artist.songs.find((s) => s.id === selectedSongId);
    if (!song) return;

    const directorCosts = {
      "A-List": 500000,
      Indie: 50000,
      Standard: 10000,
    };

    const directorCost =
      selectedVideoType === "Official Music Video"
        ? directorCosts[selectedDirectorType]
        : 0;

    const totalCost = directorCost;

    if (artist.stats.money < totalCost) {
      alert(`Not enough cash! You need $${totalCost.toLocaleString()} to fund this video (${selectedDirectorType} Director: $${directorCost.toLocaleString()}).`);
      return;
    }

    // Check if an Official Music Video already exists for this song
    if (selectedVideoType === "Official Music Video") {
      const existingMV = (artist.youtubeVideos || []).find(
        (v) => v.songId === song.id && v.type === "Official Music Video",
      );
      if (existingMV) {
        return;
      }
    }

    const videoMemberId = song.memberId || artist.activeMemberPerspectiveId || undefined;
    const authorMember = (artist.groupMembers || []).find(m => m.id === videoMemberId || (song.artistName && m.name.toLowerCase() === song.artistName.toLowerCase()));
    const resolvedVideoMemberId = authorMember ? authorMember.id : videoMemberId;
    const videoArtistName = authorMember ? authorMember.name : (song.artistName || artist.name);
    const videoHeaderMedia = authorMember ? (authorMember.avatar || artist.profilePic) : artist.profilePic;

    let videoTitle = `${videoArtistName} - ${song.title} (${selectedVideoType})`;

    if (selectedVideoType === "MV Teaser") {
      const existingTeasers = (artist.youtubeVideos || []).filter(
        (v) => v.songId === song.id && v.type === "MV Teaser",
      );
      if (existingTeasers.length >= 3) {
        alert(
          "You have already uploaded the maximum of 3 teasers for this song!",
        );
        return;
      }
      const teaserNumber = existingTeasers.length + 1;
      videoTitle = `${videoArtistName} "${song.title}" Official MV Teaser ${teaserNumber}`;
    } else if (selectedVideoType === "Behind The Scenes") {
      const hasMV = (artist.youtubeVideos || []).some(
        (v) => v.songId === song.id && v.type === "Official Music Video",
      );
      if (!hasMV) {
        alert(
          "You can only release Behind The Scenes for songs that already have an Official Music Video!",
        );
        return;
      }
      const existingBTS = (artist.youtubeVideos || []).filter(
        (v) => v.songId === song.id && v.type === "Behind The Scenes",
      );
      if (existingBTS.length >= 2) {
        alert(
          "You have already uploaded the maximum of 2 BTS parts for this music video!",
        );
        return;
      }
      const btsPart = existingBTS.length + 1;
      videoTitle = `“${song.title}” Behind The Scenes Pt.${btsPart} | ${videoArtistName}`;
    } else if (selectedVideoType === "Choreography Version") {
      const hasMV = (artist.youtubeVideos || []).some(
        (v) => v.songId === song.id && v.type === "Official Music Video",
      );
      if (!hasMV) {
        alert(
          "You can only release a Choreography Version for songs that already have an Official Music Video!",
        );
        return;
      }
      const existingChoreo = (artist.youtubeVideos || []).some(
        (v) => v.songId === song.id && v.type === "Choreography Version",
      );
      if (existingChoreo) {
        alert(
          "You have already uploaded the Choreography Version for this music video!",
        );
        return;
      }
      videoTitle = `“${song.title}” MV (Choreography Ver.) | ${videoArtistName}`;
    } else if (selectedVideoType === "Performance Video") {
      const existingPerf = (artist.youtubeVideos || []).some(
        (v) => v.songId === song.id && v.type === "Performance Video",
      );
      if (existingPerf) {
        alert(
          "You have already uploaded a Performance Video for this single!",
        );
        return;
      }
      videoTitle = `“${song.title}” Performance Video | ${videoArtistName}`;
    }

    const existingMvForSong = (artist.youtubeVideos || []).find(
      (v) => v.songId === song.id && v.type === "Official Music Video",
    );
    const curDateSnapshot = {
      day: artist.currentDay,
      month: artist.currentMonth,
      year: artist.currentYear,
    };
    const existingMvLiveViews = existingMvForSong
      ? Math.max(
          existingMvForSong.views || 0,
          computeYouTubeVideoViews(
            existingMvForSong,
            artist,
            song,
            undefined,
            curDateSnapshot,
          ),
        )
      : 0;
    const uploadSnapshot = getSongUploadSnapshot(
      song,
      curDateSnapshot,
      existingMvLiveViews,
    );

    const newVideo: YouTubeVideo = {
      id: Math.random().toString(36).substring(2, 11) + Date.now().toString(36),
      songId: song.id,
      memberId: resolvedVideoMemberId,
      title: videoTitle,
      type: selectedVideoType,
      views: 0,
      likes: 0,
      dislikes: 0,
      commentsCount: 0,
      thumbnail: thumbnail,
      isVevo: isVevoBranded,
      debutViews: undefined,
      directorType:
        selectedVideoType === "Official Music Video"
          ? selectedDirectorType
          : undefined,
      uploadDate: curDateSnapshot,
      streamsAtUpload: uploadSnapshot.streamsAtUpload,
      dailyStreamsAtUpload: uploadSnapshot.dailyStreamsAtUpload,
      uploadSongDaysOld: uploadSnapshot.uploadSongDaysOld,
      wasSongAlreadyOut: uploadSnapshot.wasSongAlreadyOut,
      mvViewsAtUpload: existingMvForSong ? uploadSnapshot.mvViewsAtUpload : undefined,
    };

    // Add realistic, duration-matched boosts
    let updatedBoosts = [...(artist.activeBoosts || [])];
    if (selectedVideoType === "Official Music Video") {
      const mvBoostMultiplier =
        selectedDirectorType === "A-List"
          ? 1.35
          : selectedDirectorType === "Indie"
            ? 1.12
            : 1.08;

      updatedBoosts.push({
        id: `mv-boost-${newVideo.id}`,
        multiplier: mvBoostMultiplier,
        daysLeft: selectedDirectorType === "Indie" ? 14 : 5,
        songId: song.id,
      });
    } else if (selectedVideoType === "MV Teaser") {
      updatedBoosts.push({
        id: `teaser-boost-${newVideo.id}`,
        multiplier: 1.08,
        daysLeft: 3,
        songId: song.id,
      });
    } else if (selectedVideoType === "Behind The Scenes") {
      updatedBoosts.push({
        id: `bts-boost-${newVideo.id}`,
        multiplier: 1.04,
        daysLeft: 4,
        songId: song.id,
      });
    } else if (selectedVideoType === "Choreography Version") {
      updatedBoosts.push({
        id: `choreo-boost-${newVideo.id}`,
        multiplier: 1.10,
        daysLeft: 7,
        songId: song.id,
      });
    } else if (selectedVideoType === "Performance Video") {
      updatedBoosts.push({
        id: `perf-boost-${newVideo.id}`,
        multiplier: 1.10,
        daysLeft: 7,
        songId: song.id,
      });
    }

    // No flat instant subscriber dumps on upload; subs grow realistically from actual video views each day
    const bonusSubscribers = 0;

    const songSlug = (song.title || "video").toLowerCase().replace(/[^a-z0-9]/g, '');
    const videoMedia = thumbnail || song.coverArt || artist.profilePic;
    const baseLikes = Math.max(1500, Math.floor((artist.stats.followers || 10000) * 0.04 + 600));

    let uploadTweet: Tweet | null = null;

    if (selectedVideoType === "Behind The Scenes") {
      const btsPart = (artist.youtubeVideos.filter((v) => v.songId === song.id && v.type === "Behind The Scenes").length || 0) + 1;
      uploadTweet = {
        id: `yt-tweet-bts-${newVideo.id}-${Date.now()}`,
        authorHandle: 'PopBase',
        authorName: 'Pop Base',
        memberId: resolvedVideoMemberId,
        authorAvatar: POP_BASE_AVATAR,
        content: `${videoArtistName} shares an exclusive look behind the scenes of the "${song.title}" music video shoot. Part ${btsPart} is out now on YouTube!\n\nyoutu.be/bts_${songSlug}_pt${btsPart}`,
        timestamp: 'Just now',
        likes: baseLikes,
        retweets: Math.floor(baseLikes * 0.18),
        replies: Math.floor(baseLikes * 0.04),
        views: baseLikes * 16,
        isVerified: true,
        media: videoMedia,
        headerMedia: videoHeaderMedia,
        aspectRatio: '16/9'
      };
    } else if (selectedVideoType === "Official Music Video") {
      const mvLikes = Math.max(3000, Math.floor((artist.stats.followers || 10000) * 0.08 + 1500));
      uploadTweet = {
        id: `yt-tweet-mv-${newVideo.id}-${Date.now()}`,
        authorHandle: 'PopBase',
        authorName: 'Pop Base',
        memberId: resolvedVideoMemberId,
        authorAvatar: POP_BASE_AVATAR,
        content: `From the teasers to the full release, ${videoArtistName} did not miss a single beat with "${song.title}". Watch the official video now:\n\nyoutu.be/${songSlug}_mv`,
        timestamp: 'Just now',
        likes: mvLikes,
        retweets: Math.floor(mvLikes * 0.22),
        replies: Math.floor(mvLikes * 0.06),
        views: mvLikes * 20,
        isVerified: true,
        media: videoMedia,
        headerMedia: videoHeaderMedia,
        aspectRatio: '16/9'
      };
    } else if (selectedVideoType === "MV Teaser") {
      const teaserNum = (artist.youtubeVideos.filter((v) => v.songId === song.id && v.type === "MV Teaser").length || 0) + 1;
      uploadTweet = {
        id: `yt-tweet-teaser-${newVideo.id}-${Date.now()}`,
        authorHandle: 'PopBase',
        authorName: 'Pop Base',
        memberId: resolvedVideoMemberId,
        authorAvatar: POP_BASE_AVATAR,
        content: `${videoArtistName} drops the official teaser ${teaserNum} for "${song.title}". Watch now:\n\nyoutu.be/${songSlug}_teaser${teaserNum}`,
        timestamp: 'Just now',
        likes: Math.floor(baseLikes * 0.8),
        retweets: Math.floor(baseLikes * 0.15),
        replies: Math.floor(baseLikes * 0.03),
        views: baseLikes * 14,
        isVerified: true,
        media: videoMedia,
        headerMedia: videoHeaderMedia,
        aspectRatio: '16/9'
      };
    } else if (selectedVideoType === "Choreography Version") {
      const choreoLikes = Math.floor(baseLikes * 1.1);
      uploadTweet = {
        id: `yt-tweet-choreo-${newVideo.id}-${Date.now()}`,
        authorHandle: 'PopBase',
        authorName: 'Pop Base',
        memberId: resolvedVideoMemberId,
        authorAvatar: POP_BASE_AVATAR,
        content: `${videoArtistName} releases the official Choreography Version for "${song.title}"! Watch now:\n\nyoutu.be/${songSlug}_choreo`,
        timestamp: 'Just now',
        likes: choreoLikes,
        retweets: Math.floor(choreoLikes * 0.19),
        replies: Math.floor(choreoLikes * 0.05),
        views: choreoLikes * 18,
        isVerified: true,
        media: videoMedia,
        headerMedia: videoHeaderMedia,
        aspectRatio: '16/9'
      };
    } else if (selectedVideoType === "Performance Video") {
      const perfLikes = Math.floor(baseLikes * 0.95);
      uploadTweet = {
        id: `yt-tweet-perf-${newVideo.id}-${Date.now()}`,
        authorHandle: 'PopBase',
        authorName: 'Pop Base',
        memberId: resolvedVideoMemberId,
        authorAvatar: POP_BASE_AVATAR,
        content: `${videoArtistName} delivers a special Performance Video for "${song.title}". Watch now:\n\nyoutu.be/${songSlug}_perf`,
        timestamp: 'Just now',
        likes: perfLikes,
        retweets: Math.floor(perfLikes * 0.17),
        replies: Math.floor(perfLikes * 0.04),
        views: perfLikes * 15,
        isVerified: true,
        media: videoMedia,
        headerMedia: videoHeaderMedia,
        aspectRatio: '16/9'
      };
    }

    const updatedTweets = deduplicateTweets(uploadTweet 
      ? [uploadTweet, ...(artist.tweets || [])] 
      : (artist.tweets || []));

    onUpdateArtist({
      ...artist,
      stats: {
        ...artist.stats,
        money: artist.stats.money - totalCost,
        youtubeSubscribers:
          (artist.stats.youtubeSubscribers || 0) + bonusSubscribers,
        followers: artist.stats.followers,
      },
      youtubeVideos: [...artist.youtubeVideos, newVideo],
      activeBoosts: updatedBoosts,
      tweets: updatedTweets,
    });
    setShowUploadModal(false);
    setSelectedSongId("");
    setThumbnail(null);
    setIsVevoBranded(false);
    setSelectedDirectorType("Standard");
  };

  const getVideoStats = (video: YouTubeVideo) => {
    const song = artist.songs.find((s) => s.id === video.songId);
    const mv = (artist.youtubeVideos || []).find(
      (v) => v.songId === video.songId && v.type === "Official Music Video",
    );
    const curDate = {
      day: artist.currentDay,
      month: artist.currentMonth,
      year: artist.currentYear,
    };
    const curTotal = toRealCalendarDays(curDate);
    const upTotal = toRealCalendarDays(video.uploadDate);
    const daysSinceUpload = Math.max(0, curTotal - upTotal);

    const computedViews = computeYouTubeVideoViews(video, artist, song, mv, curDate);
    const views =
      daysSinceUpload <= 0
        ? Math.max(0, video.views || 0)
        : Math.max(
            computedViews,
            video.views || 0,
            video.type === "Official Music Video" && video.debutViews
              ? video.debutViews
              : 0,
          );

    const hash = Math.abs(getVideoDeterministicHash(video));

    if (video.type === "Live Performance" || video.type === "Interview") {
      const likes = Math.floor(views * 0.04);
      const dislikes = Math.floor(likes * (0.005 + (hash % 10) / 1000));
      const comments = Math.floor(views * 0.003);
      return { views, likes, dislikes, comments };
    }

    if (video.type === "MV Teaser") {
      const likes = Math.floor(views * (0.07 + (hash % 20) / 1000));
      const dislikes = Math.floor(likes * (0.003 + (hash % 10) / 2000));
      const comments = Math.floor(views * (0.012 + (hash % 15) / 2000));
      return { views, likes, dislikes, comments };
    }

    if (video.type === "Behind The Scenes") {
      const likes = Math.floor(views * 0.065);
      const dislikes = Math.floor(likes * 0.004);
      const comments = Math.floor(views * 0.009);
      return { views, likes, dislikes, comments };
    }

    if (video.type === "Choreography Version") {
      const likes = Math.floor(views * 0.078);
      const dislikes = Math.floor(likes * 0.004);
      const comments = Math.floor(views * 0.012);
      return { views, likes, dislikes, comments };
    }

    if (video.type === "Performance Video") {
      const likes = Math.floor(views * 0.068);
      const dislikes = Math.floor(likes * 0.005);
      const comments = Math.floor(views * 0.010);
      return { views, likes, dislikes, comments };
    }

    if (!song && views === 0) return { views: 0, likes: 0, dislikes: 0, comments: 0 };

    // Realistic like ratio (usually 3-10% of views for music)
    const engagementMultiplier =
      video.type === "Official Music Video" ? 1.3 : 1.0;
    const likeRatio =
      (0.05 + Math.sin(video.id.length) * 0.03) * engagementMultiplier;

    const likes = Math.floor(views * likeRatio);
    const dislikes = Math.floor(likes * (0.005 + (hash % 10) / 1000));
    const comments = Math.floor(views * 0.008 * engagementMultiplier);

    return { views, likes, dislikes, comments };
  };

  const formatNumber = (num: number) => {
    if (num === undefined || num === null) return "0";
    if (num >= 1000000000)
      return (num / 1000000000).toFixed(1).replace(/\.0$/, "") + "B";
    if (num >= 1000000)
      return (num / 1000000).toFixed(1).replace(/\.0$/, "") + "M";
    if (num >= 1000) return (num / 1000).toFixed(1).replace(/\.0$/, "") + "K";
    return num.toLocaleString();
  };

  const artistHandle = artist.name.replace(/[^a-zA-Z0-9._]/g, "").toLowerCase() || "artist";
  const channelAvatar = artist.youtubeProfilePic || artist.profilePic || null;
  const channelBanner = artist.youtubeHeaderPic || artist.headerPic || null;
  const channelBioText =
    artist.youtubeBio ||
    `Official YouTube Channel of ${artist.name}. Subscribe for the latest music videos, live performances, and behind-the-scenes.`;

  const sortedVideos = [...(artist.youtubeVideos || [])].sort((a, b) => {
    const dateA =
      a.uploadDate.year * 365 + a.uploadDate.month * 30 + a.uploadDate.day;
    const dateB =
      b.uploadDate.year * 365 + b.uploadDate.month * 30 + b.uploadDate.day;

    if (filter === "Popular") {
      return getVideoStats(b).views - getVideoStats(a).views;
    }
    if (filter === "Oldest") {
      return dateA - dateB;
    }
    return dateB - dateA;
  });

  const normalizedQuery = channelSearchQuery.trim().toLowerCase();

  const displayedVideos = useMemo(() => {
    if (!normalizedQuery) return sortedVideos;
    return sortedVideos.filter((v) =>
      v.title.toLowerCase().includes(normalizedQuery) ||
      v.type.toLowerCase().includes(normalizedQuery)
    );
  }, [sortedVideos, normalizedQuery]);

  const displayedShorts = useMemo(() => {
    if (!normalizedQuery) return filteredShorts;
    return filteredShorts.filter(
      (s) =>
        s.title.toLowerCase().includes(normalizedQuery) ||
        s.soundTitle.toLowerCase().includes(normalizedQuery) ||
        s.category.toLowerCase().includes(normalizedQuery)
    );
  }, [filteredShorts, normalizedQuery]);

  const liveVideos = useMemo(() => {
    return displayedVideos.filter(
      (v) => v.type === "Performance Video" || v.type === "Live Performance" || v.type === "Choreography Version"
    );
  }, [displayedVideos]);

  const channelReleases = useMemo(() => {
    const releasedSongs = (artist.songs || []).filter((s) => s.status === "Released");
    const albumGroups = new Map<
      string,
      {
        id: string;
        title: string;
        type: string;
        year: number;
        coverArt: string | null;
        tracks: typeof releasedSongs;
      }
    >();
    const singles: typeof releasedSongs = [];

    releasedSongs.forEach((song) => {
      const projTitle = song.projectTitle?.trim();
      if (projTitle && song.releaseType !== "Single") {
        const existing = albumGroups.get(projTitle);
        if (existing) {
          existing.tracks.push(song);
          if (!existing.coverArt && song.coverArt) existing.coverArt = song.coverArt;
        } else {
          albumGroups.set(projTitle, {
            id: `rel-alb-${projTitle}`,
            title: projTitle,
            type: song.releaseType === "EP" ? "EP" : "Album",
            year: song.releaseDate?.year || artist.currentYear,
            coverArt: song.coverArt || null,
            tracks: [song],
          });
        }
      } else {
        singles.push(song);
      }
    });

    const singleEntries = singles.map((s) => ({
      id: `rel-sng-${s.id}`,
      title: s.title,
      type: "Single",
      year: s.releaseDate?.year || artist.currentYear,
      coverArt: s.coverArt || null,
      tracks: [s],
    }));

    const combined = [...Array.from(albumGroups.values()), ...singleEntries].sort(
      (a, b) => b.year - a.year
    );

    if (!normalizedQuery) return combined;
    return combined.filter(
      (r) =>
        r.title.toLowerCase().includes(normalizedQuery) ||
        r.tracks.some((t) => t.title.toLowerCase().includes(normalizedQuery))
    );
  }, [artist.songs, artist.currentYear, normalizedQuery]);

  const channelPlaylists = useMemo(() => {
    const vids = artist.youtubeVideos || [];
    const mvs = vids.filter((v) => v.type === "Official Music Video");
    const visualizersAndLyrics = vids.filter(
      (v) =>
        v.type === "Official Lyric Video" ||
        v.type === "Official Visualizer" ||
        v.type === "Official Audio"
    );
    const extras = vids.filter(
      (v) =>
        v.type === "MV Teaser" ||
        v.type === "Behind The Scenes" ||
        v.type === "Choreography Version" ||
        v.type === "Performance Video"
    );

    const lists: Array<{
      id: string;
      title: string;
      subtitle: string;
      videos: YouTubeVideo[];
    }> = [];

    if (mvs.length > 0) {
      lists.push({
        id: "pl-mvs",
        title: "Official Music Videos",
        subtitle: `Playlist · Updated today`,
        videos: mvs,
      });
    }
    if (visualizersAndLyrics.length > 0) {
      lists.push({
        id: "pl-audio",
        title: "Lyrics, Visualizers & Audio",
        subtitle: `Playlist · ${artist.name}`,
        videos: visualizersAndLyrics,
      });
    }
    if (extras.length > 0) {
      lists.push({
        id: "pl-extras",
        title: "Performances, Teasers & BTS",
        subtitle: `Playlist · Exclusive`,
        videos: extras,
      });
    }

    return lists;
  }, [artist.youtubeVideos, artist.name]);

  const totalChannelViews = useMemo(() => {
    const vidViews = (artist.youtubeVideos || []).reduce(
      (sum, v) => sum + getVideoStats(v).views,
      0
    );
    const shortViews = allShorts.reduce((sum, s) => sum + (s.views || 0), 0);
    return vidViews + shortViews;
  }, [artist.youtubeVideos, allShorts]);

  const communityPosts = useMemo(() => {
    const generated: Array<{
      id: string;
      text: string;
      time: string;
      likes: number;
      comments: number;
      attachedVideo?: YouTubeVideo;
      isOwnerPost?: boolean;
    }> = customCommunityPosts.map((p) => ({
      id: p.id,
      text: p.text,
      time: p.time,
      likes: p.likes,
      comments: 14,
      isOwnerPost: true,
    }));

    const latestMV = sortedVideos.find((v) => v.type === "Official Music Video") || sortedVideos[0];
    if (latestMV) {
      const stats = getVideoStats(latestMV);
      generated.push({
        id: `comm-vid-${latestMV.id}`,
        text: `Thank you for watching "${latestMV.title}"! Keep streaming everywhere and let me know your favorite scene in the comments ❤️`,
        time: getRelativeDate(latestMV.uploadDate),
        likes: Math.max(1200, Math.floor(stats.likes * 0.45)),
        comments: Math.max(85, Math.floor(stats.comments * 0.25)),
        attachedVideo: latestMV,
      });
    }

    if (artist.stats.youtubeSubscribers >= 100000) {
      generated.push({
        id: "comm-subs-milestone",
        text: `We just crossed ${formatNumber(artist.stats.youtubeSubscribers)} subscribers on YouTube! So grateful for everyone riding with ${artist.name} since ${artist.startYear}. More visuals & live sessions on the way.`,
        time: "2 weeks ago",
        likes: Math.max(3200, Math.floor(artist.stats.youtubeSubscribers * 0.04)),
        comments: Math.max(240, Math.floor(artist.stats.youtubeSubscribers * 0.003)),
      });
    }

    return generated;
  }, [customCommunityPosts, sortedVideos, artist.stats.youtubeSubscribers, artist.name, artist.startYear]);

  const openVideoWatch = (video: YouTubeVideo) => {
    setWatchLiked(false);
    setWatchDisliked(false);
    setShowFullWatchDesc(false);
    setShowWatchCommentsSheet(false);
    setUserWatchComments([]);
    setPlayingVideo(video);
  };

  const handleDeleteVideo = (videoId: string) => {
    onUpdateArtist({
      ...artist,
      youtubeVideos: (artist.youtubeVideos || []).filter((v) => v.id !== videoId),
    });
    setVideoMenuTarget(null);
    if (playingVideo?.id === videoId) setPlayingVideo(null);
    showToastMessage("Video removed from channel");
  };

  const handlePublishCommunityPost = () => {
    const trimmed = communityDraft.trim();
    if (!trimmed) return;
    setCustomCommunityPosts((prev) => [
      {
        id: `comm-custom-${Date.now()}`,
        text: trimmed,
        time: "just now",
        likes: Math.max(120, Math.floor((artist.stats.youtubeSubscribers || 5000) * 0.015)),
      },
      ...prev,
    ]);
    setCommunityDraft("");
    showToastMessage("Post published to Community");
  };

  if (playingVideo) {
    const song = artist.songs.find((s) => s.id === playingVideo.songId);
    const { views, likes, comments } = getVideoStats(playingVideo);
    const displayLikes = likes + (watchLiked ? 1 : 0);
    const allWatchComments = [
      ...userWatchComments,
      {
        user: "musiclover99",
        text: "This is literally on repeat! The production and visuals are unreal.",
        likes: "2.4K",
        time: "2 hours ago",
      },
      {
        user: `${artistHandle}archive`,
        text: "Best era yet. The bridge hits completely different with headphones.",
        likes: "842",
        time: "5 hours ago",
      },
      {
        user: "vibecheckdaily",
        text: `Nobody is doing it like ${artist.name} right now 🔥`,
        likes: "1.1K",
        time: "12 hours ago",
      },
    ];

    return (
      <div className="h-full w-full bg-black flex justify-center overflow-hidden">
        <div className="h-full w-full max-w-[430px] mx-auto bg-[#0f0f0f] text-[#f1f1f1] flex flex-col overflow-hidden border-x border-white/10 shadow-2xl animate-in fade-in duration-300 relative">
          {/* Sticky 16:9 Mobile Video Player */}
          <div className="aspect-video w-full bg-black overflow-hidden relative group shrink-0">
            {playingVideo.thumbnail ? (
              <img
                src={playingVideo.thumbnail}
                referrerPolicy="no-referrer"
                alt={playingVideo.title}
                className="w-full h-full object-cover"
              />
            ) : song?.coverArt ? (
              <img
                src={song.coverArt}
                referrerPolicy="no-referrer"
                alt={playingVideo.title}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-zinc-900 text-white/30">
                <Icons.Play size={48} />
              </div>
            )}

            {/* Top Player Controls Overlay */}
            <div className="absolute inset-x-0 top-0 p-2.5 flex items-center justify-between bg-gradient-to-b from-black/75 to-transparent">
              <button
                onClick={() => setPlayingVideo(null)}
                aria-label="Minimize video"
                className="w-9 h-9 rounded-full bg-black/45 hover:bg-black/70 flex items-center justify-center text-white transition-colors"
              >
                <Icons.ChevronDown size={22} />
              </button>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => {
                    navigator.clipboard?.writeText(`https://youtu.be/${playingVideo.id}`).catch(() => {});
                    showToastMessage("Video link copied");
                  }}
                  aria-label="Share video"
                  className="w-9 h-9 rounded-full bg-black/45 hover:bg-black/70 flex items-center justify-center text-white transition-colors"
                >
                  <Icons.Share size={16} />
                </button>
              </div>
            </div>

            {/* Center Play Visual */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="w-14 h-14 bg-black/50 backdrop-blur-sm rounded-full flex items-center justify-center border border-white/15">
                <Icons.Play size={26} fill="white" className="ml-0.5 text-white" />
              </div>
            </div>

            {playingVideo.isVevo && (
              <div className="absolute bottom-3 left-3 z-20 pointer-events-none">
                <VevoLogo className="h-5 text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.95)]" />
              </div>
            )}

            {/* Timestamp & Red Scrubber Bar */}
            <div className="absolute bottom-2 right-2.5 bg-black/75 px-1.5 py-0.5 rounded text-[11px] font-medium tabular-nums">
              1:48 / {song?.duration || "3:14"}
            </div>
            <div className="absolute bottom-0 left-0 right-0 h-[3px] bg-white/25">
              <div className="h-full bg-[#ff0000] w-[58%] relative">
                <div className="absolute right-0 top-1/2 -translate-y-1/2 w-2.5 h-2.5 bg-[#ff0000] rounded-full" />
              </div>
            </div>
          </div>

          {/* Scrollable Watch Details */}
          <div className="flex-1 overflow-y-auto custom-scroll bg-[#0f0f0f]">
            <div className="px-4 pt-3.5 pb-4 space-y-3">
              {/* Video Title + Expand Description */}
              <div
                onClick={() => setShowFullWatchDesc((prev) => !prev)}
                className="cursor-pointer space-y-1"
              >
                <AutoFitYouTubeTitle
                  as="h1"
                  text={playingVideo.title}
                  sizeSteps={YT_TITLE_STEPS_WATCH}
                  maxLines={2}
                  className="font-bold tracking-tight text-white"
                />
                <div className="flex flex-wrap items-center gap-x-1.5 text-xs text-[#aaaaaa] tabular-nums">
                  <span>{formatNumber(views)} views</span>
                  <span>·</span>
                  <span>{getRelativeDate(playingVideo.uploadDate)}</span>
                  <span className="text-[#f1f1f1] font-medium ml-1">
                    {showFullWatchDesc ? "less" : "...more"}
                  </span>
                </div>
              </div>

              {showFullWatchDesc && (
                <div className="p-3 bg-[#212121] rounded-xl text-xs text-[#f1f1f1] space-y-2 leading-relaxed">
                  <div className="flex flex-wrap items-center gap-2 font-semibold">
                    <span className="tabular-nums">{views.toLocaleString()} views</span>
                    <span>·</span>
                    <span>{MONTHS[(playingVideo.uploadDate.month - 1) % 12]} {playingVideo.uploadDate.day}, {playingVideo.uploadDate.year}</span>
                  </div>
                  {playingVideo.directorType && (
                    <p className="text-[#aaaaaa]">
                      Production: {playingVideo.directorType} Director · {playingVideo.type}
                    </p>
                  )}
                  <p className="text-[#cccccc]">
                    Official release by {artist.name} ({artist.recordLabel || "Independent"}). Stream "{song?.title || playingVideo.title}" on all platforms.
                  </p>
                  <div className="flex flex-wrap gap-1.5 text-[#3ea6ff] font-medium">
                    <span>#{artistHandle}</span>
                    <span>#{artist.mainGenre.replace(/\s+/g, "")}</span>
                    <span>#MusicVideo</span>
                  </div>
                </div>
              )}

              {/* Channel Row */}
              <div className="flex items-center justify-between gap-2 pt-0.5">
                <div
                  onClick={() => setPlayingVideo(null)}
                  className="flex items-center gap-2.5 min-w-0 cursor-pointer"
                >
                  <div className="w-9 h-9 rounded-full bg-[#272727] shrink-0 overflow-hidden">
                    {channelAvatar ? (
                      <img
                        src={channelAvatar}
                        referrerPolicy="no-referrer"
                        alt={artist.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-sm font-bold text-white">
                        {artist.name[0]}
                      </div>
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1">
                      <span className="font-semibold text-[14px] text-white truncate">
                        {artist.name}
                      </span>
                      <OfficialArtistNoteIcon className="w-3.5 h-3.5 text-[#aaaaaa]" />
                    </div>
                    <p className="text-xs text-[#aaaaaa] tabular-nums">
                      {formatNumber(artist.stats.youtubeSubscribers)} subscribers
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setIsSubscribedChannel((prev) => !prev)}
                  className={`px-4 h-8 rounded-full text-xs font-semibold transition-colors shrink-0 ${
                    isSubscribedChannel
                      ? "bg-[#272727] text-white hover:bg-[#3f3f3f]"
                      : "bg-white text-[#0f0f0f] hover:bg-zinc-200"
                  }`}
                >
                  {isSubscribedChannel ? "Subscribed" : "Subscribe"}
                </button>
              </div>

              {/* Mobile YouTube Horizontal Action Pills */}
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pt-1">
                <div className="flex items-center bg-[#272727] rounded-full overflow-hidden shrink-0 h-9">
                  <button
                    onClick={() => {
                      setWatchLiked((prev) => !prev);
                      if (watchDisliked) setWatchDisliked(false);
                    }}
                    className={`px-3.5 h-full flex items-center gap-1.5 text-xs font-medium border-r border-white/10 transition-colors ${
                      watchLiked ? "text-white bg-white/10" : "text-[#f1f1f1] hover:bg-white/10"
                    }`}
                  >
                    <ThumbsUpIcon className="w-4 h-4" filled={watchLiked} />
                    <span className="tabular-nums">{formatNumber(displayLikes)}</span>
                  </button>
                  <button
                    onClick={() => {
                      setWatchDisliked((prev) => !prev);
                      if (watchLiked) setWatchLiked(false);
                    }}
                    aria-label="Dislike"
                    className={`px-3 h-full flex items-center justify-center transition-colors ${
                      watchDisliked ? "text-white bg-white/10" : "text-[#f1f1f1] hover:bg-white/10"
                    }`}
                  >
                    <ThumbsDownIcon className="w-4 h-4" filled={watchDisliked} />
                  </button>
                </div>

                <button
                  onClick={() => {
                    navigator.clipboard?.writeText(`https://youtu.be/${playingVideo.id}`).catch(() => {});
                    showToastMessage("Link copied to clipboard");
                  }}
                  className="h-9 px-3.5 bg-[#272727] hover:bg-[#3f3f3f] rounded-full text-xs font-medium flex items-center gap-1.5 shrink-0 transition-colors whitespace-nowrap"
                >
                  <Icons.Share size={15} /> Share
                </button>

                <button
                  onClick={() => showToastMessage("Saved to Offline Videos")}
                  className="h-9 px-3.5 bg-[#272727] hover:bg-[#3f3f3f] rounded-full text-xs font-medium flex items-center gap-1.5 shrink-0 transition-colors whitespace-nowrap"
                >
                  <Icons.Download size={15} /> Download
                </button>

                <button
                  onClick={() => setVideoMenuTarget(playingVideo)}
                  className="h-9 px-3.5 bg-[#272727] hover:bg-[#3f3f3f] rounded-full text-xs font-medium flex items-center gap-1.5 shrink-0 transition-colors whitespace-nowrap"
                >
                  <Icons.Bookmark size={14} /> Save
                </button>
              </div>

              {/* Compact Mobile Comments Preview Card */}
              <div
                onClick={() => setShowWatchCommentsSheet((prev) => !prev)}
                className="p-3 bg-[#212121] hover:bg-[#272727] rounded-xl cursor-pointer transition-colors space-y-2"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-white">Comments</span>
                    <span className="text-xs text-[#aaaaaa] tabular-nums">
                      {formatNumber(comments + userWatchComments.length)}
                    </span>
                  </div>
                  <Icons.ChevronDown
                    size={16}
                    className={`text-[#aaaaaa] transition-transform ${showWatchCommentsSheet ? "rotate-180" : ""}`}
                  />
                </div>
                {!showWatchCommentsSheet && (
                  <div className="flex items-center gap-2.5">
                    <div className="w-6 h-6 rounded-full bg-indigo-600 flex items-center justify-center text-[10px] font-bold text-white shrink-0">
                      M
                    </div>
                    <p className="text-xs text-[#f1f1f1] line-clamp-1">
                      {allWatchComments[0].text}
                    </p>
                  </div>
                )}
              </div>

              {showWatchCommentsSheet && (
                <div className="bg-[#181818] rounded-xl p-3 space-y-3 border border-white/10">
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-full bg-[#272727] overflow-hidden shrink-0 flex items-center justify-center text-xs font-bold">
                      {channelAvatar ? (
                        <img
                          src={channelAvatar}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        artist.name[0]
                      )}
                    </div>
                    <input
                      type="text"
                      value={watchCommentDraft}
                      onChange={(e) => setWatchCommentDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && watchCommentDraft.trim()) {
                          setUserWatchComments((prev) => [
                            {
                              user: artistHandle,
                              text: watchCommentDraft.trim(),
                              likes: "1",
                              time: "just now",
                              isOwner: true,
                            },
                            ...prev,
                          ]);
                          setWatchCommentDraft("");
                        }
                      }}
                      placeholder="Add a comment..."
                      className="flex-1 bg-transparent border-b border-white/15 focus:border-white py-1 text-xs text-white placeholder:text-[#888888] outline-none"
                    />
                    {watchCommentDraft.trim() && (
                      <button
                        onClick={() => {
                          setUserWatchComments((prev) => [
                            {
                              user: artistHandle,
                              text: watchCommentDraft.trim(),
                              likes: "1",
                              time: "just now",
                              isOwner: true,
                            },
                            ...prev,
                          ]);
                          setWatchCommentDraft("");
                        }}
                        className="text-xs font-semibold text-[#3ea6ff] px-2 py-1"
                      >
                        Post
                      </button>
                    )}
                  </div>
                  <div className="space-y-3 pt-1">
                    {allWatchComments.map((c, idx) => (
                      <div key={idx} className="flex gap-2.5">
                        <div className="w-7 h-7 rounded-full bg-[#272727] flex items-center justify-center text-[11px] font-bold shrink-0 uppercase">
                          {c.user[0]}
                        </div>
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <div className="flex items-center gap-1.5 text-[11px] text-[#aaaaaa]">
                            <span className={c.isOwner ? "bg-[#272727] text-white px-1.5 py-0.5 rounded-full font-medium" : ""}>
                              @{c.user}
                            </span>
                            <span>·</span>
                            <span>{c.time}</span>
                          </div>
                          <p className="text-xs text-[#f1f1f1] leading-snug">{c.text}</p>
                          <div className="flex items-center gap-3 pt-0.5 text-[11px] text-[#aaaaaa]">
                            <span className="flex items-center gap-1">
                              <ThumbsUpIcon className="w-3.5 h-3.5" /> {c.likes}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Up Next Feed */}
            <div className="pt-2 pb-8 space-y-4 border-t border-white/10">
              <div className="flex gap-2 px-4 pt-3 overflow-x-auto no-scrollbar">
                {["All", `From ${artist.name}`, "Music videos", "Related"].map((chip, idx) => (
                  <button
                    key={chip}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                      idx === 0
                        ? "bg-white text-[#0f0f0f]"
                        : "bg-[#272727] text-[#f1f1f1] hover:bg-[#3f3f3f]"
                    }`}
                  >
                    {chip}
                  </button>
                ))}
              </div>

              <div className="space-y-4">
                {sortedVideos
                  .filter((v) => v.id !== playingVideo.id)
                  .map((video) => {
                    const vSong = artist.songs.find((s) => s.id === video.songId);
                    const vStats = getVideoStats(video);
                    return (
                      <div
                        key={video.id}
                        onClick={() => openVideoWatch(video)}
                        className="cursor-pointer group"
                      >
                        <div className="relative aspect-video w-full bg-[#212121] overflow-hidden">
                          {video.thumbnail || vSong?.coverArt ? (
                            <img
                              src={video.thumbnail || vSong?.coverArt || ""}
                              referrerPolicy="no-referrer"
                              alt={video.title}
                              className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-white/20">
                              <Icons.Play size={32} />
                            </div>
                          )}
                          <div className="absolute bottom-2 right-2 bg-black/80 px-1.5 py-0.5 rounded text-[11px] font-medium text-white tabular-nums">
                            {vSong?.duration || "3:14"}
                          </div>
                          {video.isVevo && (
                            <div className="absolute bottom-2 left-2 z-10 pointer-events-none">
                              <VevoLogo className="h-3 text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]" />
                            </div>
                          )}
                        </div>
                        <div className="flex gap-3 px-4 pt-2.5 items-start">
                          <div className="w-9 h-9 rounded-full bg-[#272727] overflow-hidden shrink-0">
                            {channelAvatar ? (
                              <img
                                src={channelAvatar}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-xs font-bold">
                                {artist.name[0]}
                              </div>
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <AutoFitYouTubeTitle
                              as="h3"
                              text={video.title}
                              sizeSteps={YT_TITLE_STEPS_14}
                              className="font-medium text-[#f1f1f1] line-clamp-2"
                            />
                            <p className="text-xs text-[#aaaaaa] mt-0.5 tabular-nums truncate">
                              {artist.name} · {formatNumber(vStats.views)} views ·{" "}
                              {getRelativeDate(video.uploadDate)}
                            </p>
                          </div>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setVideoMenuTarget(video);
                            }}
                            aria-label="Video options"
                            className="p-1.5 text-[#aaaaaa] hover:text-white shrink-0"
                          >
                            <MoreVerticalIcon size={18} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          </div>

          {videoMenuTarget && (
            <div
              onClick={() => setVideoMenuTarget(null)}
              className="absolute inset-0 z-[95] bg-black/60 flex items-end justify-center"
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="w-full bg-[#212121] rounded-t-2xl p-3 pb-6 space-y-1 border-t border-white/10"
              >
                <div className="px-3 py-2 border-b border-white/10 mb-1">
                  <AutoFitYouTubeTitle
                    as="p"
                    text={videoMenuTarget.title}
                    sizeSteps={YT_TITLE_STEPS_12}
                    className="font-semibold text-white line-clamp-2"
                  />
                  <p className="text-[11px] text-[#aaaaaa] tabular-nums">
                    {formatNumber(getVideoStats(videoMenuTarget).views)} views · {videoMenuTarget.type}
                  </p>
                </div>
                <button
                  onClick={() => {
                    const target = videoMenuTarget;
                    setVideoMenuTarget(null);
                    openVideoWatch(target);
                  }}
                  className="w-full flex items-center gap-3.5 p-3 rounded-xl hover:bg-white/10 text-sm text-white"
                >
                  <Icons.Play size={18} /> Watch video
                </button>
                <button
                  onClick={() => {
                    navigator.clipboard?.writeText(`https://youtu.be/${videoMenuTarget.id}`).catch(() => {});
                    setVideoMenuTarget(null);
                    showToastMessage("Video link copied");
                  }}
                  className="w-full flex items-center gap-3.5 p-3 rounded-xl hover:bg-white/10 text-sm text-white"
                >
                  <Icons.Share size={18} /> Share video link
                </button>
                <button
                  onClick={() => handleDeleteVideo(videoMenuTarget.id)}
                  className="w-full flex items-center gap-3.5 p-3 rounded-xl hover:bg-red-500/15 text-sm text-red-400"
                >
                  <Icons.Close size={18} /> Delete from channel
                </button>
              </div>
            </div>
          )}

          {channelToast && (
            <div className="fixed bottom-16 left-1/2 -translate-x-1/2 z-[200] bg-[#212121] border border-white/15 text-white px-4 py-2 rounded-lg shadow-2xl text-xs font-medium flex items-center gap-2">
              <Icons.Check size={14} className="text-emerald-400 shrink-0" />
              <span>{channelToast}</span>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="h-full w-full bg-black flex justify-center overflow-hidden">
      <div className="h-full w-full max-w-[430px] mx-auto bg-[#0f0f0f] text-[#f1f1f1] flex flex-col overflow-hidden border-x border-white/10 shadow-2xl animate-in fade-in duration-300 relative">
        {/* AUTHENTIC MOBILE YOUTUBE CHANNEL TOP BAR */}
        <div className="h-12 px-2 flex items-center justify-between gap-2 bg-[#0f0f0f]/95 backdrop-blur-md shrink-0 z-40">
          {isSearchOpen ? (
            <div className="flex items-center gap-1.5 w-full">
              <button
                onClick={() => {
                  setIsSearchOpen(false);
                  setChannelSearchQuery("");
                }}
                aria-label="Close search"
                className="w-11 h-11 flex items-center justify-center rounded-full hover:bg-white/10 text-white shrink-0"
              >
                <Icons.ArrowLeft size={20} />
              </button>
              <div className="flex-1 flex items-center bg-[#272727] rounded-full px-3.5 h-9">
                <input
                  type="text"
                  autoFocus
                  value={channelSearchQuery}
                  onChange={(e) => setChannelSearchQuery(e.target.value)}
                  placeholder={`Search ${artist.name}`}
                  className="w-full bg-transparent text-sm text-white placeholder:text-[#aaaaaa] outline-none"
                />
                {channelSearchQuery && (
                  <button
                    onClick={() => setChannelSearchQuery("")}
                    aria-label="Clear search"
                    className="p-1 text-[#aaaaaa] hover:text-white"
                  >
                    <Icons.Close size={16} />
                  </button>
                )}
              </div>
            </div>
          ) : (
            <>
              <div className="flex items-center gap-1 min-w-0">
                <button
                  onClick={onBack}
                  aria-label="Back to Home"
                  className="w-11 h-11 flex items-center justify-center rounded-full hover:bg-white/10 transition-colors shrink-0"
                >
                  <Icons.ArrowLeft size={20} />
                </button>
                <AutoFitYouTubeTitle
                  as="span"
                  text={artist.name}
                  sizeSteps={YT_TITLE_STEPS_TOPBAR}
                  className="font-semibold tracking-tight text-white truncate"
                />
              </div>

              <div className="flex items-center shrink-0">
                <button
                  onClick={() => setIsSearchOpen(true)}
                  aria-label="Search channel"
                  className="w-11 h-11 flex items-center justify-center rounded-full hover:bg-white/10 transition-colors text-[#f1f1f1]"
                >
                  <Icons.Search size={20} />
                </button>
                <button
                  onClick={() => setShowChannelMenuSheet(true)}
                  aria-label="Channel options"
                  className="w-11 h-11 flex items-center justify-center rounded-full hover:bg-white/10 transition-colors text-[#f1f1f1]"
                >
                  <MoreVerticalIcon size={20} />
                </button>
              </div>
            </>
          )}
        </div>

        {/* MAIN SCROLLABLE CHANNEL BODY */}
        <div ref={channelScrollRef} className="flex-1 overflow-y-auto custom-scroll bg-[#0f0f0f]">
          {/* MOBILE YOUTUBE CHANNEL HEADER (NON-OVERLAPPING BANNER + IDENTITY ROW) */}
          <div className="px-4 pt-1">
            {/* 16:4 Rounded Mobile Banner */}
            <div
              onClick={openCustomizeModal}
              className="w-full aspect-[4/1] rounded-xl overflow-hidden bg-gradient-to-r from-[#272727] via-[#1f1f24] to-[#272727] relative cursor-pointer group"
            >
              {channelBanner ? (
                <img
                  src={channelBanner}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                  alt={`${artist.name} channel banner`}
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-gradient-to-tr from-[#18181b] via-[#27272a] to-[#3f1d28] text-white/30 text-xs font-medium">
                  Tap to add channel banner
                </div>
              )}
            </div>

            {/* Channel Avatar Left + Metadata Stacked Right */}
            <div className="pt-3.5 flex items-center gap-3.5">
              <button
                type="button"
                onClick={openCustomizeModal}
                className="w-[72px] h-[72px] rounded-full overflow-hidden shrink-0 bg-[#272727] ring-1 ring-white/10"
              >
                {channelAvatar ? (
                  <img
                    src={channelAvatar}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                    alt={artist.name}
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-2xl font-bold text-white/80">
                    {artist.name[0]}
                  </div>
                )}
              </button>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <AutoFitYouTubeTitle
                    as="h1"
                    text={artist.name}
                    sizeSteps={YT_TITLE_STEPS_HEADER}
                    className="font-bold tracking-tight text-white truncate"
                  />
                  <OfficialArtistNoteIcon className="w-4 h-4 text-[#aaaaaa]" />
                </div>
                <p className="text-xs font-medium text-[#f1f1f1] mt-0.5 truncate">
                  @{artistHandle}
                </p>
                <p className="text-xs text-[#aaaaaa] mt-0.5 tabular-nums truncate">
                  {formatNumber(artist.stats.youtubeSubscribers)} subscribers ·{" "}
                  {(artist.youtubeVideos || []).length + allShorts.length} videos
                </p>
              </div>
            </div>

            {/* Clickable 1-Line Bio + ...more & Links */}
            <button
              type="button"
              onClick={() => setShowAboutSheet(true)}
              className="w-full text-left mt-3 space-y-1 group"
            >
              <div className="flex items-baseline gap-1 text-xs text-[#aaaaaa] group-hover:text-[#f1f1f1] transition-colors">
                <span className="truncate">{channelBioText}</span>
                <span className="text-[#f1f1f1] font-semibold shrink-0">...more</span>
              </div>
              <div className="flex items-center gap-1 text-xs">
                <span className="text-[#3ea6ff] font-medium truncate">
                  music.youtube.com/{artistHandle}
                </span>
                <span className="text-[#aaaaaa] shrink-0">
                  and 1 more link
                </span>
              </div>
            </button>

            {/* Real Mobile YouTube Creator / Channel Pill Action Bar */}
            <div className="mt-3.5 flex items-center gap-2">
              <button
                onClick={() => setShowUploadModal(true)}
                className="flex-1 h-9 bg-white hover:bg-zinc-200 text-[#0f0f0f] rounded-full text-[13px] font-semibold flex items-center justify-center gap-1.5 transition-colors active:scale-[0.98] whitespace-nowrap"
              >
                <Icons.Plus size={16} /> Upload video
              </button>
              <button
                onClick={() => {
                  setIsManageMode((prev) => !prev);
                  setActiveSubTab("Videos");
                  showToastMessage(
                    !isManageMode ? "Manage videos mode enabled" : "Manage mode closed"
                  );
                }}
                className={`flex-1 h-9 rounded-full text-[13px] font-semibold flex items-center justify-center gap-1.5 transition-colors active:scale-[0.98] whitespace-nowrap ${
                  isManageMode
                    ? "bg-white/20 text-white ring-1 ring-white/30"
                    : "bg-[#272727] hover:bg-[#3f3f3f] text-white"
                }`}
              >
                Manage videos
              </button>
              <button
                onClick={() => setShowCreateShortModal(true)}
                aria-label="Create Short"
                title="Create Short"
                className="w-9 h-9 rounded-full bg-[#272727] hover:bg-[#3f3f3f] flex items-center justify-center shrink-0 transition-colors active:scale-95"
              >
                <YouTubeShortsLogo size={17} />
              </button>
              <button
                onClick={openCustomizeModal}
                aria-label="Edit channel"
                title="Edit channel"
                className="w-9 h-9 rounded-full bg-[#272727] hover:bg-[#3f3f3f] text-white flex items-center justify-center shrink-0 transition-colors active:scale-95"
              >
                <PencilIcon size={16} />
              </button>
            </div>
          </div>

          {/* STICKY CHANNEL SUB-TABS */}
          <div className="sticky top-0 z-30 bg-[#0f0f0f]/95 backdrop-blur-md border-b border-white/10 mt-3.5">
            <div className="flex gap-5 px-4 overflow-x-auto no-scrollbar">
              {(
                [
                  "Home",
                  "Videos",
                  "Shorts",
                  "Live",
                  "Releases",
                  "Playlists",
                  "Community",
                ] as const
              ).map((tab) => {
                const isActive = activeSubTab === tab;
                return (
                  <button
                    key={tab}
                    onClick={() => setActiveSubTab(tab)}
                    className={`py-3 text-[14px] font-medium transition-colors relative whitespace-nowrap shrink-0 ${
                      isActive ? "text-white" : "text-[#aaaaaa] hover:text-white"
                    }`}
                  >
                    {tab}
                    {isActive && (
                      <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-white rounded-t-full" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* CHANNEL TAB CONTENTS */}
          <div className="pb-6">
            {activeSubTab === "Home" ? (
              /* REAL MOBILE YOUTUBE ARTIST HOME TAB */
              <div className="space-y-6 pt-3">
                {/* Featured / For You Latest Video */}
                {displayedVideos.length > 0 ? (
                  <div className="space-y-2.5">
                    <div className="px-4 flex items-center justify-between">
                      <h2 className="text-[16px] font-bold text-white tracking-tight">
                        For You
                      </h2>
                      <span className="text-[11px] text-[#aaaaaa] font-medium">
                        Latest release
                      </span>
                    </div>
                    {(() => {
                      const feat = displayedVideos[0];
                      const featSong = artist.songs.find((s) => s.id === feat.songId);
                      const featStats = getVideoStats(feat);
                      return (
                        <div
                          onClick={() => openVideoWatch(feat)}
                          className="cursor-pointer group px-4 space-y-2.5"
                        >
                          <div className="relative w-full aspect-video rounded-xl overflow-hidden bg-[#212121]">
                            {feat.thumbnail || featSong?.coverArt ? (
                              <img
                                src={feat.thumbnail || featSong?.coverArt || ""}
                                referrerPolicy="no-referrer"
                                alt={feat.title}
                                className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-white/25">
                                <Icons.Play size={40} />
                              </div>
                            )}
                            <div className="absolute bottom-2 right-2 bg-black/80 px-1.5 py-0.5 rounded text-[11px] font-medium text-white tabular-nums">
                              {featSong?.duration || "3:14"}
                            </div>
                            {feat.isVevo && (
                              <div className="absolute bottom-2 left-2 z-10 pointer-events-none">
                                <VevoLogo className="h-3.5 text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]" />
                              </div>
                            )}
                          </div>
                          <div className="flex items-start gap-3">
                            <div className="w-9 h-9 rounded-full bg-[#272727] overflow-hidden shrink-0">
                              {channelAvatar ? (
                                <img
                                  src={channelAvatar}
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center text-xs font-bold">
                                  {artist.name[0]}
                                </div>
                              )}
                            </div>
                            <div className="flex-1 min-w-0">
                              <AutoFitYouTubeTitle
                                as="h3"
                                text={feat.title}
                                sizeSteps={YT_TITLE_STEPS_14}
                                className="font-medium text-[#f1f1f1] line-clamp-2"
                              />
                              <p className="text-xs text-[#aaaaaa] mt-0.5 tabular-nums truncate">
                                {formatNumber(featStats.views)} views ·{" "}
                                {getRelativeDate(feat.uploadDate)}
                              </p>
                            </div>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setVideoMenuTarget(feat);
                              }}
                              aria-label="Video options"
                              className="p-1.5 text-[#aaaaaa] hover:text-white shrink-0"
                            >
                              <MoreVerticalIcon size={18} />
                            </button>
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                ) : (
                  <div className="mx-4 p-6 rounded-xl bg-[#181818] text-center space-y-3">
                    <p className="text-sm font-semibold text-white">
                      Upload your first music video
                    </p>
                    <p className="text-xs text-[#aaaaaa]">
                      Share official music videos, teasers, and performances on your channel.
                    </p>
                    <button
                      onClick={() => setShowUploadModal(true)}
                      className="px-5 h-9 bg-white text-[#0f0f0f] rounded-full text-xs font-semibold hover:bg-zinc-200 transition-colors"
                    >
                      Upload video
                    </button>
                  </div>
                )}

                {/* Shorts Shelf */}
                <div className="space-y-3">
                  <div className="px-4 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <YouTubeShortsLogo size={20} />
                      <h2 className="text-[16px] font-bold text-white tracking-tight">
                        Shorts
                      </h2>
                    </div>
                    <button
                      onClick={() => setActiveSubTab("Shorts")}
                      className="text-xs font-medium text-[#f1f1f1] bg-[#272727] hover:bg-[#3f3f3f] px-3 py-1.5 rounded-full transition-colors flex items-center gap-1"
                    >
                      View all
                    </button>
                  </div>

                  <div className="flex gap-2.5 overflow-x-auto no-scrollbar px-4">
                    {displayedShorts.slice(0, 8).map((short) => (
                      <div
                        key={short.id}
                        onClick={() => handleOpenShort(short)}
                        className="group relative w-[134px] aspect-[9/16] rounded-xl overflow-hidden shrink-0 cursor-pointer bg-[#212121] select-none"
                      >
                        {short.thumbnail ? (
                          <img
                            src={short.thumbnail}
                            referrerPolicy="no-referrer"
                            alt={short.title}
                            className="absolute inset-0 w-full h-full object-cover"
                          />
                        ) : (
                          <div
                            className={`absolute inset-0 bg-gradient-to-b ${
                              short.backdropGradient || "from-zinc-800 to-black"
                            }`}
                          />
                        )}
                        <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/90 via-black/45 to-transparent pointer-events-none" />
                        <div className="absolute inset-x-2.5 bottom-2.5 space-y-1">
                          <AutoFitYouTubeTitle
                            as="p"
                            text={short.title}
                            sizeSteps={YT_TITLE_STEPS_12}
                            className="font-medium text-white line-clamp-2 drop-shadow"
                          />
                          <p className="text-[11px] font-medium text-[#e5e5e5] tabular-nums drop-shadow">
                            {formatNumber(short.views)} views
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Videos Shelf (Compact Horizontal Rows like Mobile YouTube) */}
                {displayedVideos.length > 0 && (
                  <div className="space-y-3">
                    <div className="px-4 flex items-center justify-between">
                      <h2 className="text-[16px] font-bold text-white tracking-tight">
                        Videos
                      </h2>
                      <button
                        onClick={() => openVideoWatch(displayedVideos[0])}
                        className="text-xs font-medium text-[#f1f1f1] bg-[#272727] hover:bg-[#3f3f3f] px-3 py-1.5 rounded-full transition-colors flex items-center gap-1"
                      >
                        <Icons.Play size={12} fill="currentColor" /> Play all
                      </button>
                    </div>
                    <div className="px-4 space-y-3">
                      {displayedVideos.slice(0, 6).map((video) => {
                        const song = artist.songs.find((s) => s.id === video.songId);
                        const { views } = getVideoStats(video);
                        return (
                          <div
                            key={video.id}
                            onClick={() => openVideoWatch(video)}
                            className="flex gap-3 items-start cursor-pointer group"
                          >
                            <div className="relative w-[152px] aspect-video rounded-lg overflow-hidden bg-[#212121] shrink-0">
                              {video.thumbnail || song?.coverArt ? (
                                <img
                                  src={video.thumbnail || song?.coverArt || ""}
                                  referrerPolicy="no-referrer"
                                  alt={video.title}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center text-white/25">
                                  <Icons.Play size={24} />
                                </div>
                              )}
                              <div className="absolute bottom-1 right-1 bg-black/80 px-1 py-0.5 rounded text-[10px] font-medium text-white tabular-nums">
                                {song?.duration || "3:14"}
                              </div>
                              {video.isVevo && (
                                <div className="absolute bottom-1 left-1 pointer-events-none">
                                  <VevoLogo className="h-2.5 text-white drop-shadow" />
                                </div>
                              )}
                            </div>
                            <div className="flex-1 min-w-0 pt-0.5">
                              <AutoFitYouTubeTitle
                                as="h3"
                                text={video.title}
                                sizeSteps={YT_TITLE_STEPS_13}
                                className="font-medium text-[#f1f1f1] line-clamp-2"
                              />
                              <p className="text-[11px] text-[#aaaaaa] mt-1 tabular-nums">
                                {formatNumber(views)} views · {getRelativeDate(video.uploadDate)}
                              </p>
                            </div>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setVideoMenuTarget(video);
                              }}
                              aria-label="Video options"
                              className="p-1 text-[#aaaaaa] hover:text-white shrink-0"
                            >
                              <MoreVerticalIcon size={16} />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Releases Shelf */}
                {channelReleases.length > 0 && (
                  <div className="space-y-3">
                    <div className="px-4 flex items-center justify-between">
                      <h2 className="text-[16px] font-bold text-white tracking-tight">
                        Releases
                      </h2>
                      <button
                        onClick={() => setActiveSubTab("Releases")}
                        className="text-xs font-medium text-[#f1f1f1] bg-[#272727] hover:bg-[#3f3f3f] px-3 py-1.5 rounded-full transition-colors"
                      >
                        View all
                      </button>
                    </div>
                    <div className="flex gap-3 overflow-x-auto no-scrollbar px-4">
                      {channelReleases.slice(0, 8).map((rel) => (
                        <div
                          key={rel.id}
                          onClick={() => setSelectedReleaseSheet(rel)}
                          className="w-[136px] shrink-0 cursor-pointer group space-y-1.5"
                        >
                          <div className="aspect-square w-full rounded-lg overflow-hidden bg-[#212121]">
                            {rel.coverArt ? (
                              <img
                                src={rel.coverArt}
                                referrerPolicy="no-referrer"
                                alt={rel.title}
                                className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-white/30">
                                <Icons.Disc size={32} />
                              </div>
                            )}
                          </div>
                          <div>
                            <AutoFitYouTubeTitle
                              as="p"
                              text={rel.title}
                              sizeSteps={YT_TITLE_STEPS_13}
                              className="font-medium text-[#f1f1f1] line-clamp-2"
                            />
                            <p className="text-[11px] text-[#aaaaaa] tabular-nums">
                              {rel.type} · {rel.year}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : activeSubTab === "Shorts" ? (
              /* REAL MOBILE YOUTUBE SHORTS 3-COLUMN GRID */
              <div className="space-y-3 pt-3">
                {/* Filter Chips */}
                <div className="flex gap-2 overflow-x-auto no-scrollbar px-4">
                  {[
                    "All",
                    "Dance Challenge",
                    "Chorus Lip-Sync",
                    "Studio Teaser",
                    "Tour Bloopers",
                    "Acoustic Jam",
                    "Meme / Trend",
                    "Viral Spikes 🔥",
                  ].map((cat) => (
                    <button
                      key={cat}
                      onClick={() => setActiveShortFilter(cat)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                        activeShortFilter === cat
                          ? "bg-white text-[#0f0f0f]"
                          : "bg-[#272727] text-[#f1f1f1] hover:bg-[#3f3f3f]"
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                {/* Compact Sound & Create Row */}
                <div className="mx-4 px-3.5 py-2.5 bg-[#1a1a1a] rounded-xl flex items-center justify-between gap-2">
                  <div className="min-w-0 flex items-center gap-2.5">
                    <YouTubeShortsLogo size={18} />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-white truncate">
                        {artist.songs?.[0]
                          ? `Top sound: "${artist.songs[0].title}"`
                          : "Post vertical 9:16 Shorts"}
                      </p>
                      <p className="text-[11px] text-[#aaaaaa] tabular-nums truncate">
                        {artist.songs?.[0]
                          ? `${formatNumber(getSoundUsageCount(artist.songs[0].id))} Shorts using sound`
                          : "Boost discovery & gain subscribers"}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => setShowCreateShortModal(true)}
                    className="px-3 h-8 bg-[#ff0000] hover:bg-red-700 text-white rounded-full text-xs font-semibold shrink-0 transition-colors"
                  >
                    + Create
                  </button>
                </div>

                {/* Edge-to-Edge 3-Column Shorts Grid */}
                {displayedShorts.length > 0 ? (
                  <div className="grid grid-cols-3 gap-[2px]">
                    {displayedShorts.map((short) => (
                      <div
                        key={short.id}
                        onClick={() => handleOpenShort(short)}
                        className="group relative aspect-[9/16] overflow-hidden cursor-pointer bg-[#212121] select-none"
                      >
                        {short.thumbnail ? (
                          <img
                            src={short.thumbnail}
                            referrerPolicy="no-referrer"
                            alt={short.title}
                            className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                        ) : (
                          <div
                            className={`absolute inset-0 bg-gradient-to-b ${
                              short.backdropGradient || "from-zinc-800 to-black"
                            }`}
                          />
                        )}
                        <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/85 via-black/35 to-transparent pointer-events-none" />
                        {short.isViralSpike && (
                          <span className="absolute top-1.5 right-1.5 text-[10px] font-bold px-1.5 py-0.5 rounded bg-black/70 text-amber-400">
                            🔥
                          </span>
                        )}
                        <div className="absolute bottom-1.5 left-1.5 right-1.5 flex items-center gap-1 text-[11px] font-semibold text-white tabular-nums drop-shadow">
                          <Icons.Play size={11} fill="white" className="shrink-0" />
                          <span className="truncate">{formatNumber(short.views)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="mx-4 py-14 text-center space-y-3 bg-[#181818] rounded-xl">
                    <YouTubeShortsLogo size={28} className="mx-auto" />
                    <p className="text-sm font-medium text-[#aaaaaa]">
                      No Shorts found for "{activeShortFilter}".
                    </p>
                    <button
                      onClick={() => setShowCreateShortModal(true)}
                      className="bg-white text-[#0f0f0f] px-4 h-9 rounded-full text-xs font-semibold hover:bg-zinc-200 transition-colors"
                    >
                      Create a Short
                    </button>
                  </div>
                )}
              </div>
            ) : activeSubTab === "Videos" ? (
              /* REAL MOBILE YOUTUBE VIDEOS TAB */
              <div className="px-4 pt-3 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex gap-2">
                    {(["Latest", "Popular", "Oldest"] as const).map((f) => (
                      <button
                        key={f}
                        onClick={() => setFilter(f)}
                        className={`px-3 py-1.5 rounded-lg text-[13px] font-medium transition-colors ${
                          filter === f
                            ? "bg-white text-[#0f0f0f]"
                            : "bg-[#272727] text-[#f1f1f1] hover:bg-[#3f3f3f]"
                        }`}
                      >
                        {f}
                      </button>
                    ))}
                  </div>
                  {isManageMode && (
                    <button
                      onClick={() => setIsManageMode(false)}
                      className="text-xs font-semibold text-[#3ea6ff]"
                    >
                      Done
                    </button>
                  )}
                </div>

                {displayedVideos.length > 0 ? (
                  <div className="space-y-3.5">
                    {displayedVideos.map((video) => {
                      const song = artist.songs.find((s) => s.id === video.songId);
                      const { views } = getVideoStats(video);
                      return (
                        <div
                          key={video.id}
                          onClick={() => openVideoWatch(video)}
                          className="flex gap-3 items-start cursor-pointer group"
                        >
                          <div className="relative w-[160px] aspect-video rounded-lg overflow-hidden bg-[#212121] shrink-0">
                            {video.thumbnail || song?.coverArt ? (
                              <img
                                src={video.thumbnail || song?.coverArt || ""}
                                referrerPolicy="no-referrer"
                                alt={video.title}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-white/25">
                                <Icons.Play size={26} />
                              </div>
                            )}
                            <div className="absolute bottom-1.5 right-1.5 bg-black/80 px-1 py-0.5 rounded text-[10px] font-medium text-white tabular-nums">
                              {song?.duration || "3:14"}
                            </div>
                            {video.isVevo && (
                              <div className="absolute bottom-1.5 left-1.5 pointer-events-none">
                                <VevoLogo className="h-2.5 text-white drop-shadow" />
                              </div>
                            )}
                          </div>
                          <div className="flex-1 min-w-0 pt-0.5">
                            <AutoFitYouTubeTitle
                              as="h3"
                              text={video.title}
                              sizeSteps={YT_TITLE_STEPS_13}
                              className="font-medium text-[#f1f1f1] line-clamp-2"
                            />
                            <p className="text-[11px] text-[#aaaaaa] mt-1 tabular-nums">
                              {formatNumber(views)} views · {getRelativeDate(video.uploadDate)}
                            </p>
                            {isManageMode && (
                              <p className="text-[11px] text-[#3ea6ff] mt-0.5 truncate">
                                {video.type}
                                {video.directorType ? ` · ${video.directorType}` : ""}
                              </p>
                            )}
                          </div>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setVideoMenuTarget(video);
                            }}
                            aria-label="Video options"
                            className="p-1 text-[#aaaaaa] hover:text-white shrink-0"
                          >
                            <MoreVerticalIcon size={17} />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="py-14 text-center space-y-3 bg-[#181818] rounded-xl">
                    <Icons.Play size={32} className="mx-auto text-[#aaaaaa]" />
                    <p className="text-sm font-medium text-[#aaaaaa]">
                      This channel doesn't have any videos yet.
                    </p>
                    <button
                      onClick={() => setShowUploadModal(true)}
                      className="px-5 h-9 bg-white text-[#0f0f0f] rounded-full text-xs font-semibold hover:bg-zinc-200 transition-colors"
                    >
                      Upload video
                    </button>
                  </div>
                )}
              </div>
            ) : activeSubTab === "Live" ? (
              /* LIVE & PERFORMANCE VIDEOS TAB */
              <div className="px-4 pt-4 space-y-4">
                {liveVideos.length > 0 ? (
                  <div className="space-y-3.5">
                    {liveVideos.map((video) => {
                      const song = artist.songs.find((s) => s.id === video.songId);
                      const { views } = getVideoStats(video);
                      return (
                        <div
                          key={video.id}
                          onClick={() => openVideoWatch(video)}
                          className="flex gap-3 items-start cursor-pointer group"
                        >
                          <div className="relative w-[160px] aspect-video rounded-lg overflow-hidden bg-[#212121] shrink-0">
                            {video.thumbnail || song?.coverArt ? (
                              <img
                                src={video.thumbnail || song?.coverArt || ""}
                                referrerPolicy="no-referrer"
                                alt={video.title}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-white/25">
                                <Icons.Radio size={26} />
                              </div>
                            )}
                            <div className="absolute bottom-1.5 right-1.5 bg-black/80 px-1 py-0.5 rounded text-[10px] font-medium text-white tabular-nums">
                              {song?.duration || "3:20"}
                            </div>
                          </div>
                          <div className="flex-1 min-w-0 pt-0.5">
                            <AutoFitYouTubeTitle
                              as="h3"
                              text={video.title}
                              sizeSteps={YT_TITLE_STEPS_13}
                              className="font-medium text-[#f1f1f1] line-clamp-2"
                            />
                            <p className="text-[11px] text-[#aaaaaa] mt-1 tabular-nums">
                              {formatNumber(views)} views · {getRelativeDate(video.uploadDate)}
                            </p>
                          </div>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setVideoMenuTarget(video);
                            }}
                            aria-label="Video options"
                            className="p-1 text-[#aaaaaa] hover:text-white shrink-0"
                          >
                            <MoreVerticalIcon size={17} />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="py-14 text-center space-y-3 bg-[#181818] rounded-xl px-4">
                    <Icons.Radio size={32} className="mx-auto text-[#aaaaaa]" />
                    <p className="text-sm font-semibold text-white">
                      No live stages or performance videos
                    </p>
                    <p className="text-xs text-[#aaaaaa]">
                      Film a Performance Video or Choreography Version for any released track.
                    </p>
                    <button
                      onClick={() => {
                        setSelectedVideoType("Performance Video");
                        setShowUploadModal(true);
                      }}
                      className="px-5 h-9 bg-white text-[#0f0f0f] rounded-full text-xs font-semibold hover:bg-zinc-200 transition-colors"
                    >
                      Upload performance
                    </button>
                  </div>
                )}
              </div>
            ) : activeSubTab === "Releases" ? (
              /* OFFICIAL ARTIST RELEASES TAB */
              <div className="px-4 pt-3">
                {channelReleases.length > 0 ? (
                  <div className="grid grid-cols-2 gap-3.5">
                    {channelReleases.map((rel) => (
                      <div
                        key={rel.id}
                        onClick={() => setSelectedReleaseSheet(rel)}
                        className="cursor-pointer group space-y-1.5"
                      >
                        <div className="aspect-square w-full rounded-lg overflow-hidden bg-[#212121]">
                          {rel.coverArt ? (
                            <img
                              src={rel.coverArt}
                              referrerPolicy="no-referrer"
                              alt={rel.title}
                              className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-white/30">
                              <Icons.Disc size={36} />
                            </div>
                          )}
                        </div>
                        <div>
                          <AutoFitYouTubeTitle
                            as="p"
                            text={rel.title}
                            sizeSteps={YT_TITLE_STEPS_13}
                            className="font-medium text-[#f1f1f1] line-clamp-2"
                          />
                          <p className="text-[11px] text-[#aaaaaa] tabular-nums">
                            {rel.type} · {rel.year} · {rel.tracks.length}{" "}
                            {rel.tracks.length === 1 ? "track" : "tracks"}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="py-14 text-center space-y-2 bg-[#181818] rounded-xl px-4">
                    <Icons.Disc size={32} className="mx-auto text-[#aaaaaa]" />
                    <p className="text-sm font-medium text-[#aaaaaa]">
                      No music releases yet.
                    </p>
                  </div>
                )}
              </div>
            ) : activeSubTab === "Playlists" ? (
              /* REAL MOBILE YOUTUBE PLAYLISTS TAB */
              <div className="px-4 pt-3 space-y-3.5">
                {channelPlaylists.length > 0 ? (
                  channelPlaylists.map((pl) => {
                    const thumbVideo = pl.videos[0];
                    const thumbSong = artist.songs.find((s) => s.id === thumbVideo?.songId);
                    return (
                      <div
                        key={pl.id}
                        onClick={() => thumbVideo && openVideoWatch(thumbVideo)}
                        className="flex gap-3 items-start cursor-pointer group"
                      >
                        <div className="relative w-[160px] aspect-video rounded-lg overflow-hidden bg-[#212121] shrink-0">
                          {thumbVideo?.thumbnail || thumbSong?.coverArt ? (
                            <img
                              src={thumbVideo?.thumbnail || thumbSong?.coverArt || ""}
                              referrerPolicy="no-referrer"
                              alt={pl.title}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-white/25">
                              <Icons.List size={26} />
                            </div>
                          )}
                          <div className="absolute inset-y-0 right-0 w-14 bg-black/75 backdrop-blur-sm flex flex-col items-center justify-center gap-0.5 text-white">
                            <span className="text-xs font-bold tabular-nums">{pl.videos.length}</span>
                            <Icons.List size={14} />
                          </div>
                        </div>
                        <div className="flex-1 min-w-0 pt-0.5">
                          <AutoFitYouTubeTitle
                            as="h3"
                            text={pl.title}
                            sizeSteps={YT_TITLE_STEPS_13}
                            className="font-medium text-[#f1f1f1] line-clamp-2"
                          />
                          <p className="text-[11px] text-[#aaaaaa] mt-1">{pl.subtitle}</p>
                          <p className="text-[11px] text-[#aaaaaa] font-medium mt-1">
                            View full playlist
                          </p>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="py-14 text-center space-y-2 bg-[#181818] rounded-xl px-4">
                    <Icons.List size={32} className="mx-auto text-[#aaaaaa]" />
                    <p className="text-sm font-medium text-[#aaaaaa]">
                      Playlists appear automatically as you upload videos.
                    </p>
                  </div>
                )}
              </div>
            ) : (
              /* COMMUNITY POSTS TAB */
              <div className="px-4 pt-3 space-y-4">
                {/* Post Composer */}
                <div className="bg-[#181818] rounded-xl p-3 space-y-2.5 border border-white/10">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-full bg-[#272727] overflow-hidden shrink-0">
                      {channelAvatar ? (
                        <img
                          src={channelAvatar}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-xs font-bold">
                          {artist.name[0]}
                        </div>
                      )}
                    </div>
                    <span className="text-xs font-semibold text-white">{artist.name}</span>
                  </div>
                  <textarea
                    value={communityDraft}
                    onChange={(e) => setCommunityDraft(e.target.value)}
                    placeholder="Share a channel update with your subscribers..."
                    className="w-full bg-transparent text-xs text-white placeholder:text-[#888888] outline-none resize-none h-14"
                  />
                  <div className="flex justify-end">
                    <button
                      onClick={handlePublishCommunityPost}
                      disabled={!communityDraft.trim()}
                      className="px-4 h-8 bg-[#3ea6ff] disabled:opacity-40 text-[#0f0f0f] rounded-full text-xs font-semibold transition-opacity"
                    >
                      Post
                    </button>
                  </div>
                </div>

                {/* Posts Feed */}
                {communityPosts.length > 0 ? (
                  <div className="space-y-3">
                    {communityPosts.map((post) => {
                      const isLiked = !!likedCommunityIds[post.id];
                      const displayLikes = post.likes + (isLiked ? 1 : 0);
                      const attachedSong = post.attachedVideo
                        ? artist.songs.find((s) => s.id === post.attachedVideo?.songId)
                        : null;
                      return (
                        <div
                          key={post.id}
                          className="bg-[#181818] rounded-xl p-3.5 space-y-3 border border-white/5"
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2.5">
                              <div className="w-8 h-8 rounded-full bg-[#272727] overflow-hidden shrink-0">
                                {channelAvatar ? (
                                  <img
                                    src={channelAvatar}
                                    referrerPolicy="no-referrer"
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  <div className="w-full h-full flex items-center justify-center text-xs font-bold">
                                    {artist.name[0]}
                                  </div>
                                )}
                              </div>
                              <div>
                                <div className="flex items-center gap-1">
                                  <span className="text-xs font-semibold text-white">
                                    {artist.name}
                                  </span>
                                  <OfficialArtistNoteIcon className="w-3 h-3 text-[#aaaaaa]" />
                                </div>
                                <span className="text-[11px] text-[#aaaaaa]">{post.time}</span>
                              </div>
                            </div>
                          </div>

                          <p className="text-[13px] text-[#f1f1f1] leading-relaxed">
                            {post.text}
                          </p>

                          {post.attachedVideo && (
                            <div
                              onClick={() => openVideoWatch(post.attachedVideo!)}
                              className="rounded-lg overflow-hidden bg-[#212121] cursor-pointer"
                            >
                              <div className="aspect-video w-full relative">
                                {post.attachedVideo.thumbnail || attachedSong?.coverArt ? (
                                  <img
                                    src={post.attachedVideo.thumbnail || attachedSong?.coverArt || ""}
                                    referrerPolicy="no-referrer"
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  <div className="w-full h-full flex items-center justify-center text-white/25">
                                    <Icons.Play size={32} />
                                  </div>
                                )}
                              </div>
                              <div className="p-2.5">
                                <AutoFitYouTubeTitle
                                  as="p"
                                  text={post.attachedVideo.title}
                                  sizeSteps={YT_TITLE_STEPS_12}
                                  className="font-medium text-white line-clamp-2"
                                />
                                <p className="text-[11px] text-[#aaaaaa] tabular-nums">
                                  {formatNumber(getVideoStats(post.attachedVideo).views)} views
                                </p>
                              </div>
                            </div>
                          )}

                          <div className="flex items-center gap-5 pt-0.5 text-xs text-[#aaaaaa]">
                            <button
                              onClick={() =>
                                setLikedCommunityIds((prev) => ({
                                  ...prev,
                                  [post.id]: !prev[post.id],
                                }))
                              }
                              className={`flex items-center gap-1.5 transition-colors ${
                                isLiked ? "text-white" : "hover:text-white"
                              }`}
                            >
                              <ThumbsUpIcon className="w-4 h-4" filled={isLiked} />
                              <span className="tabular-nums">{formatNumber(displayLikes)}</span>
                            </button>
                            <div className="flex items-center gap-1.5">
                              <Icons.MessageCircle size={15} />
                              <span className="tabular-nums">{formatNumber(post.comments)}</span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="py-12 text-center bg-[#181818] rounded-xl text-xs text-[#aaaaaa]">
                    Share updates, teasers, and milestones with subscribers above.
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* REAL MOBILE YOUTUBE BOTTOM NAVIGATION BAR */}
        <div className="h-[52px] shrink-0 bg-[#0f0f0f]/95 backdrop-blur-md border-t border-white/10 grid grid-cols-5 items-center px-1 z-40">
          <button
            onClick={() => {
              setActiveSubTab("Home");
              channelScrollRef.current?.scrollTo({ top: 0, behavior: "smooth" });
            }}
            className={`flex flex-col items-center justify-center gap-0.5 h-full transition-colors ${
              activeSubTab === "Home" ? "text-white" : "text-[#aaaaaa] hover:text-white"
            }`}
          >
            <Icons.Home size={19} />
            <span className="text-[10px] font-medium">Home</span>
          </button>

          <button
            onClick={() => {
              setActiveSubTab("Shorts");
              channelScrollRef.current?.scrollTo({ top: 0, behavior: "smooth" });
            }}
            className={`flex flex-col items-center justify-center gap-0.5 h-full transition-colors ${
              activeSubTab === "Shorts" ? "text-white" : "text-[#aaaaaa] hover:text-white"
            }`}
          >
            <YouTubeShortsLogo size={18} />
            <span className="text-[10px] font-medium">Shorts</span>
          </button>

          <button
            onClick={() => setShowCreateSheet(true)}
            aria-label="Create content"
            className="flex items-center justify-center h-full"
          >
            <div className="w-9 h-9 rounded-full bg-[#272727] hover:bg-[#3f3f3f] text-white flex items-center justify-center transition-colors">
              <Icons.Plus size={20} />
            </div>
          </button>

          <button
            onClick={() => {
              setActiveSubTab("Releases");
              channelScrollRef.current?.scrollTo({ top: 0, behavior: "smooth" });
            }}
            className={`flex flex-col items-center justify-center gap-0.5 h-full transition-colors ${
              activeSubTab === "Releases" ? "text-white" : "text-[#aaaaaa] hover:text-white"
            }`}
          >
            <Icons.Disc size={19} />
            <span className="text-[10px] font-medium">Releases</span>
          </button>

          <button
            onClick={() => setShowAboutSheet(true)}
            className="flex flex-col items-center justify-center gap-0.5 h-full text-[#aaaaaa] hover:text-white transition-colors"
          >
            <div className="w-5 h-5 rounded-full overflow-hidden bg-[#272727] ring-1 ring-white/25">
              {channelAvatar ? (
                <img
                  src={channelAvatar}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-[9px] font-bold text-white">
                  {artist.name[0]}
                </div>
              )}
            </div>
            <span className="text-[10px] font-medium">You</span>
          </button>
        </div>

        {/* CREATE ACTION BOTTOM SHEET */}
        {showCreateSheet && (
          <div
            onClick={() => setShowCreateSheet(false)}
            className="absolute inset-0 z-[90] bg-black/60 flex items-end justify-center"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full bg-[#212121] rounded-t-2xl p-4 pb-6 space-y-2 border-t border-white/10 animate-in slide-in-from-bottom duration-200"
            >
              <div className="flex items-center justify-between pb-2">
                <span className="text-base font-bold text-white">Create</span>
                <button
                  onClick={() => setShowCreateSheet(false)}
                  aria-label="Close"
                  className="p-1.5 text-[#aaaaaa] hover:text-white"
                >
                  <Icons.Close size={18} />
                </button>
              </div>
              <button
                onClick={() => {
                  setShowCreateSheet(false);
                  setShowCreateShortModal(true);
                }}
                className="w-full flex items-center gap-3.5 p-3 rounded-xl hover:bg-white/10 text-left transition-colors"
              >
                <div className="w-10 h-10 rounded-full bg-[#2f2f2f] flex items-center justify-center shrink-0">
                  <YouTubeShortsLogo size={20} />
                </div>
                <div>
                  <p className="text-sm font-medium text-white">Create a Short</p>
                  <p className="text-xs text-[#aaaaaa]">Post a 9:16 video with trending music</p>
                </div>
              </button>
              <button
                onClick={() => {
                  setShowCreateSheet(false);
                  setShowUploadModal(true);
                }}
                className="w-full flex items-center gap-3.5 p-3 rounded-xl hover:bg-white/10 text-left transition-colors"
              >
                <div className="w-10 h-10 rounded-full bg-[#2f2f2f] flex items-center justify-center text-white shrink-0">
                  <Icons.Upload size={18} />
                </div>
                <div>
                  <p className="text-sm font-medium text-white">Upload a video</p>
                  <p className="text-xs text-[#aaaaaa]">Music videos, teasers, lyrics & BTS</p>
                </div>
              </button>
              <button
                onClick={() => {
                  setShowCreateSheet(false);
                  setActiveSubTab("Community");
                }}
                className="w-full flex items-center gap-3.5 p-3 rounded-xl hover:bg-white/10 text-left transition-colors"
              >
                <div className="w-10 h-10 rounded-full bg-[#2f2f2f] flex items-center justify-center text-white shrink-0">
                  <PencilIcon size={17} />
                </div>
                <div>
                  <p className="text-sm font-medium text-white">Create a post</p>
                  <p className="text-xs text-[#aaaaaa]">Share an update in Community</p>
                </div>
              </button>
            </div>
          </div>
        )}

        {/* CHANNEL ABOUT / DESCRIPTION BOTTOM SHEET */}
        {showAboutSheet && (
          <div
            onClick={() => setShowAboutSheet(false)}
            className="absolute inset-0 z-[90] bg-black/65 flex items-end justify-center"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-h-[82%] overflow-y-auto bg-[#212121] rounded-t-2xl p-5 space-y-5 border-t border-white/10 custom-scroll"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-white">About</h2>
                <button
                  onClick={() => setShowAboutSheet(false)}
                  aria-label="Close about"
                  className="p-1.5 text-[#aaaaaa] hover:text-white"
                >
                  <Icons.Close size={20} />
                </button>
              </div>

              <div className="space-y-1.5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#aaaaaa]">
                  Description
                </h3>
                <p className="text-sm text-[#f1f1f1] leading-relaxed whitespace-pre-line">
                  {channelBioText}
                </p>
              </div>

              <div className="space-y-2.5 border-t border-white/10 pt-4">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#aaaaaa]">
                  Links
                </h3>
                <div className="flex items-center gap-3 text-xs">
                  <Icons.Music size={16} className="text-[#aaaaaa] shrink-0" />
                  <div>
                    <p className="font-medium text-white">YouTube Music</p>
                    <p className="text-[#3ea6ff]">music.youtube.com/{artistHandle}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 text-xs">
                  <Icons.Tag size={16} className="text-[#aaaaaa] shrink-0" />
                  <div>
                    <p className="font-medium text-white">Label</p>
                    <p className="text-[#aaaaaa]">{artist.recordLabel || "Independent"}</p>
                  </div>
                </div>
              </div>

              <div className="space-y-2.5 border-t border-white/10 pt-4 text-xs text-[#f1f1f1]">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#aaaaaa]">
                  More info
                </h3>
                <p className="flex items-center gap-3">
                  <Icons.Globe size={16} className="text-[#aaaaaa]" />
                  <span>youtube.com/@{artistHandle}</span>
                </p>
                <p className="flex items-center gap-3">
                  <Icons.Users size={16} className="text-[#aaaaaa]" />
                  <span className="tabular-nums">
                    {(artist.stats.youtubeSubscribers || 0).toLocaleString()} subscribers
                  </span>
                </p>
                <p className="flex items-center gap-3">
                  <Icons.PlaySquare size={16} className="text-[#aaaaaa]" />
                  <span className="tabular-nums">
                    {(artist.youtubeVideos || []).length + allShorts.length} videos
                  </span>
                </p>
                <p className="flex items-center gap-3">
                  <Icons.BarChart size={16} className="text-[#aaaaaa]" />
                  <span className="tabular-nums">
                    {totalChannelViews.toLocaleString()} total views
                  </span>
                </p>
                <p className="flex items-center gap-3">
                  <Icons.Calendar size={16} className="text-[#aaaaaa]" />
                  <span>Joined {artist.startYear}</span>
                </p>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  onClick={() => {
                    setShowAboutSheet(false);
                    openCustomizeModal();
                  }}
                  className="flex-1 h-10 bg-white text-[#0f0f0f] rounded-full text-xs font-semibold hover:bg-zinc-200 transition-colors"
                >
                  Customize channel
                </button>
                <button
                  onClick={() => {
                    navigator.clipboard?.writeText(`https://youtube.com/@${artistHandle}`).catch(() => {});
                    showToastMessage("Channel link copied");
                  }}
                  className="flex-1 h-10 bg-[#2f2f2f] text-white rounded-full text-xs font-semibold hover:bg-[#3f3f3f] transition-colors"
                >
                  Share channel
                </button>
              </div>
            </div>
          </div>
        )}

        {/* CHANNEL MORE MENU SHEET */}
        {showChannelMenuSheet && (
          <div
            onClick={() => setShowChannelMenuSheet(false)}
            className="absolute inset-0 z-[90] bg-black/60 flex items-end justify-center"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full bg-[#212121] rounded-t-2xl p-3 pb-6 space-y-1 border-t border-white/10"
            >
              <button
                onClick={() => {
                  setShowChannelMenuSheet(false);
                  navigator.clipboard?.writeText(`https://youtube.com/@${artistHandle}`).catch(() => {});
                  showToastMessage("Channel link copied");
                }}
                className="w-full flex items-center gap-3.5 p-3 rounded-xl hover:bg-white/10 text-sm text-white"
              >
                <Icons.Share size={18} /> Share channel
              </button>
              <button
                onClick={() => {
                  setShowChannelMenuSheet(false);
                  openCustomizeModal();
                }}
                className="w-full flex items-center gap-3.5 p-3 rounded-xl hover:bg-white/10 text-sm text-white"
              >
                <PencilIcon size={18} /> Customize channel
              </button>
              <button
                onClick={() => {
                  setShowChannelMenuSheet(false);
                  setShowAboutSheet(true);
                }}
                className="w-full flex items-center gap-3.5 p-3 rounded-xl hover:bg-white/10 text-sm text-white"
              >
                <Icons.BarChart size={18} /> Channel analytics & info
              </button>
            </div>
          </div>
        )}

        {/* VIDEO OPTIONS BOTTOM SHEET */}
        {videoMenuTarget && (
          <div
            onClick={() => setVideoMenuTarget(null)}
            className="absolute inset-0 z-[95] bg-black/60 flex items-end justify-center"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full bg-[#212121] rounded-t-2xl p-3 pb-6 space-y-1 border-t border-white/10"
            >
              <div className="px-3 py-2 border-b border-white/10 mb-1">
                <AutoFitYouTubeTitle
                  as="p"
                  text={videoMenuTarget.title}
                  sizeSteps={YT_TITLE_STEPS_12}
                  className="font-semibold text-white line-clamp-2"
                />
                <p className="text-[11px] text-[#aaaaaa] tabular-nums">
                  {formatNumber(getVideoStats(videoMenuTarget).views)} views · {videoMenuTarget.type}
                </p>
              </div>
              <button
                onClick={() => {
                  const target = videoMenuTarget;
                  setVideoMenuTarget(null);
                  openVideoWatch(target);
                }}
                className="w-full flex items-center gap-3.5 p-3 rounded-xl hover:bg-white/10 text-sm text-white"
              >
                <Icons.Play size={18} /> Watch video
              </button>
              <button
                onClick={() => {
                  navigator.clipboard?.writeText(`https://youtu.be/${videoMenuTarget.id}`).catch(() => {});
                  setVideoMenuTarget(null);
                  showToastMessage("Video link copied");
                }}
                className="w-full flex items-center gap-3.5 p-3 rounded-xl hover:bg-white/10 text-sm text-white"
              >
                <Icons.Share size={18} /> Share video link
              </button>
              <button
                onClick={() => handleDeleteVideo(videoMenuTarget.id)}
                className="w-full flex items-center gap-3.5 p-3 rounded-xl hover:bg-red-500/15 text-sm text-red-400"
              >
                <Icons.Close size={18} /> Delete from channel
              </button>
            </div>
          </div>
        )}

        {/* RELEASE TRACKLIST BOTTOM SHEET */}
        {selectedReleaseSheet && (
          <div
            onClick={() => setSelectedReleaseSheet(null)}
            className="absolute inset-0 z-[90] bg-black/65 flex items-end justify-center"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-h-[82%] overflow-y-auto bg-[#212121] rounded-t-2xl p-4 pb-6 space-y-4 border-t border-white/10 custom-scroll"
            >
              <div className="flex items-center gap-3">
                <div className="w-16 h-16 rounded-lg overflow-hidden bg-[#2f2f2f] shrink-0">
                  {selectedReleaseSheet.coverArt ? (
                    <img
                      src={selectedReleaseSheet.coverArt}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-white/30">
                      <Icons.Disc size={24} />
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <AutoFitYouTubeTitle
                    as="h3"
                    text={selectedReleaseSheet.title}
                    sizeSteps={YT_TITLE_STEPS_16}
                    className="font-bold text-white line-clamp-2"
                  />
                  <p className="text-xs text-[#aaaaaa] tabular-nums">
                    {artist.name} · {selectedReleaseSheet.type} · {selectedReleaseSheet.year}
                  </p>
                </div>
                <button
                  onClick={() => setSelectedReleaseSheet(null)}
                  className="p-1.5 text-[#aaaaaa] hover:text-white"
                >
                  <Icons.Close size={18} />
                </button>
              </div>

              <div className="space-y-2 border-t border-white/10 pt-3">
                {selectedReleaseSheet.tracks.map((track, idx) => {
                  const trackVid = (artist.youtubeVideos || []).find(
                    (v) => v.songId === track.id
                  );
                  return (
                    <div
                      key={track.id}
                      onClick={() => {
                        setSelectedReleaseSheet(null);
                        if (trackVid) {
                          openVideoWatch(trackVid);
                        } else {
                          setSelectedSongId(track.id);
                          setSelectedVideoType("Official Music Video");
                          setShowUploadModal(true);
                        }
                      }}
                      className="flex items-center justify-between gap-3 p-2.5 rounded-xl hover:bg-white/5 cursor-pointer transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="text-xs text-[#aaaaaa] w-4 text-center tabular-nums">
                          {idx + 1}
                        </span>
                        <div className="min-w-0">
                          <AutoFitYouTubeTitle
                            as="p"
                            text={track.title}
                            sizeSteps={YT_TITLE_STEPS_14}
                            className="font-medium text-white line-clamp-2"
                          />
                          <p className="text-[11px] text-[#aaaaaa] tabular-nums">
                            {trackVid
                              ? `${formatNumber(getVideoStats(trackVid).views)} views · ${trackVid.type}`
                              : `${formatNumber(track.streams || 0)} streams · Tap to upload video`}
                          </p>
                        </div>
                      </div>
                      <span className="text-xs font-medium text-[#aaaaaa] shrink-0">
                        {trackVid ? <Icons.Play size={16} /> : <Icons.Upload size={15} />}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {channelToast && (
          <div className="fixed bottom-16 left-1/2 -translate-x-1/2 z-[200] bg-[#212121] border border-white/15 text-white px-4 py-2 rounded-lg shadow-2xl text-xs font-medium flex items-center gap-2 max-w-[360px]">
            <Icons.Check size={14} className="text-emerald-400 shrink-0" />
            <span className="truncate">{channelToast}</span>
          </div>
        )}

      {showUploadModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-3">
          <div className="glass-card w-full max-w-[390px] max-h-[90vh] overflow-y-auto rounded-3xl p-5 space-y-5 border-white/10 animate-in zoom-in-95 custom-scroll">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-black uppercase tracking-widest">
                New Upload
              </h2>
              <button
                onClick={() => setShowUploadModal(false)}
                className="text-zinc-500 hover:text-white"
              >
                <Icons.Exit />
              </button>
            </div>

            <div className="space-y-4">
              {/* Video Type Selection */}
              <div className="space-y-2">
                <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">
                  Video Type
                </label>
                <div className="grid grid-cols-1 gap-2">
                  {[
                    { type: "Official Music Video" as VideoType, label: "Official Music Video", desc: "High-impact visual release" },
                    { type: "Choreography Version" as VideoType, label: "(Choreography Ver.)", desc: "MV dance choreography version" },
                    { type: "Performance Video" as VideoType, label: "Performance Video", desc: "Visual single performance stage" },
                    { type: "Official Lyric Video" as VideoType, label: "Official Lyric Video", desc: "Animated lyrics track" },
                    { type: "Official Audio" as VideoType, label: "Official Audio", desc: "Standard audio stream" },
                    { type: "Official Visualizer" as VideoType, label: "Official Visualizer", desc: "Looping aesthetic visuals" },
                    { type: "MV Teaser" as VideoType, label: "MV Teaser", desc: "Pre-release hype (Max 3)" },
                    { type: "Behind The Scenes" as VideoType, label: "Behind The Scenes", desc: "MV making-of (Max 2 Pts)" },
                  ].map(({ type: t, label: l, desc }) => {
                    let badge = "";
                    let isDisabled = false;

                    if (selectedSongId) {
                      if (t === "Official Music Video") {
                        const isAlreadyMV = (artist.youtubeVideos || []).some(
                          (v) => v.songId === selectedSongId && v.type === "Official Music Video"
                        );
                        if (isAlreadyMV) {
                          badge = "Already Uploaded";
                          isDisabled = true;
                        }
                      } else if (t === "Choreography Version") {
                        const hasMV = (artist.youtubeVideos || []).some(
                          (v) => v.songId === selectedSongId && v.type === "Official Music Video"
                        );
                        const isAlreadyChoreo = (artist.youtubeVideos || []).some(
                          (v) => v.songId === selectedSongId && v.type === "Choreography Version"
                        );
                        if (isAlreadyChoreo) {
                          badge = "Already Uploaded";
                          isDisabled = true;
                        } else if (!hasMV) {
                          badge = "Needs MV";
                          isDisabled = true;
                        }
                      } else if (t === "Performance Video") {
                        const isAlreadyPerf = (artist.youtubeVideos || []).some(
                          (v) => v.songId === selectedSongId && v.type === "Performance Video"
                        );
                        if (isAlreadyPerf) {
                          badge = "Already Uploaded";
                          isDisabled = true;
                        }
                      } else if (t === "MV Teaser") {
                        const count = (artist.youtubeVideos || []).filter(
                          (v) => v.songId === selectedSongId && v.type === "MV Teaser"
                        ).length;
                        if (count >= 3) {
                          badge = "3/3 Uploaded";
                          isDisabled = true;
                        } else {
                          badge = `Teaser ${count + 1}`;
                        }
                      } else if (t === "Behind The Scenes") {
                        const hasMV = (artist.youtubeVideos || []).some(
                          (v) => v.songId === selectedSongId && v.type === "Official Music Video"
                        );
                        if (!hasMV) {
                          badge = "Needs MV";
                          isDisabled = true;
                        } else {
                          const count = (artist.youtubeVideos || []).filter(
                            (v) => v.songId === selectedSongId && v.type === "Behind The Scenes"
                          ).length;
                          if (count >= 2) {
                            badge = "2/2 Uploaded";
                            isDisabled = true;
                          } else {
                            badge = `Pt. ${count + 1}`;
                          }
                        }
                      }
                    }

                    return (
                      <button
                        key={t}
                        onClick={() => !isDisabled && setSelectedVideoType(t)}
                        disabled={isDisabled}
                        className={`p-3 rounded-xl border text-xs font-bold text-left transition-all ${
                          selectedVideoType === t
                            ? "border-red-500 bg-red-500/10 text-red-400"
                            : isDisabled
                              ? "border-white/5 bg-zinc-800/40 text-zinc-600 cursor-not-allowed"
                              : "border-white/5 hover:border-white/20"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="truncate">{l}</span>
                          {badge && (
                            <span
                              className={`text-[8px] font-black uppercase px-1.5 py-0.5 rounded shrink-0 ${
                                isDisabled
                                  ? "bg-zinc-700 text-zinc-400"
                                  : "bg-red-500/20 text-red-300"
                              }`}
                            >
                              {badge}
                            </span>
                          )}
                        </div>
                        <p className="text-[10px] text-zinc-500 font-normal mt-0.5">{desc}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Song Selection */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">
                    {selectedVideoType === "MV Teaser"
                      ? "Select Track (Pre-Release / Unreleased)"
                      : selectedVideoType === "Behind The Scenes" || selectedVideoType === "Choreography Version"
                        ? "Select Song with Official MV"
                        : selectedVideoType === "Performance Video"
                          ? "Select Single / Released Track"
                          : "Select Released Song"}
                  </label>
                  {selectedVideoType === "MV Teaser" && (
                    <span className="text-[9px] font-bold text-amber-400 bg-amber-400/10 px-2 py-0.5 rounded-full">
                      Max 3 Teasers
                    </span>
                  )}
                  {selectedVideoType === "Behind The Scenes" && (
                    <span className="text-[9px] font-bold text-blue-400 bg-blue-400/10 px-2 py-0.5 rounded-full">
                      Max 2 Parts
                    </span>
                  )}
                  {selectedVideoType === "Choreography Version" && (
                    <span className="text-[9px] font-bold text-pink-400 bg-pink-400/10 px-2 py-0.5 rounded-full">
                      MV Dance Ver.
                    </span>
                  )}
                  {selectedVideoType === "Performance Video" && (
                    <span className="text-[9px] font-bold text-purple-400 bg-purple-400/10 px-2 py-0.5 rounded-full">
                      Single Stage
                    </span>
                  )}
                </div>

                <select
                  value={selectedSongId}
                  onChange={(e) => setSelectedSongId(e.target.value)}
                  className="w-full h-12 px-4 rounded-xl glass-input font-bold appearance-none cursor-pointer"
                >
                  <option value="" disabled className="text-black bg-white">
                    Choose a track...
                  </option>
                  {selectedVideoType === "MV Teaser" ? (
                    <>
                      {(artist.songs || []).filter((s) => s.status !== "Released").length > 0 ? (
                        (artist.songs || [])
                          .filter((s) => s.status !== "Released")
                          .map((s) => {
                            const teasersCount = (artist.youtubeVideos || []).filter(
                              (v) => v.songId === s.id && v.type === "MV Teaser"
                            ).length;
                            return (
                              <option key={s.id} value={s.id} className="text-black bg-white">
                                {s.title} ({s.status}) {teasersCount > 0 ? `[${teasersCount}/3 Teasers Posted]` : ""}
                              </option>
                            );
                          })
                      ) : (
                        (artist.songs || []).map((s) => (
                          <option key={s.id} value={s.id} className="text-black bg-white">
                            {s.title} ({s.status})
                          </option>
                        ))
                      )}
                    </>
                  ) : selectedVideoType === "Behind The Scenes" || selectedVideoType === "Choreography Version" ? (
                    <>
                      {(artist.songs || []).filter((s) =>
                        (artist.youtubeVideos || []).some((v) => v.songId === s.id && v.type === "Official Music Video")
                      ).length > 0 ? (
                        (artist.songs || [])
                          .filter((s) =>
                            (artist.youtubeVideos || []).some((v) => v.songId === s.id && v.type === "Official Music Video")
                          )
                          .map((s) => {
                            const count = selectedVideoType === "Behind The Scenes"
                              ? (artist.youtubeVideos || []).filter((v) => v.songId === s.id && v.type === "Behind The Scenes").length
                              : (artist.youtubeVideos || []).filter((v) => v.songId === s.id && v.type === "Choreography Version").length;
                            const tag = selectedVideoType === "Behind The Scenes"
                              ? (count > 0 ? `[${count}/2 Parts Posted]` : "")
                              : (count > 0 ? `[Choreo Uploaded]` : "");
                            return (
                              <option key={s.id} value={s.id} className="text-black bg-white">
                                {s.title} {tag}
                              </option>
                            );
                          })
                      ) : (
                        <option value="" disabled className="text-zinc-500 bg-white">
                          No songs with Official Music Videos found yet
                        </option>
                      )}
                    </>
                  ) : selectedVideoType === "Performance Video" ? (
                    <>
                      {(artist.songs || []).filter((s) => s.status === "Released").length > 0 ? (
                        (artist.songs || [])
                          .filter((s) => s.status === "Released")
                          .map((s) => {
                            const perfUploaded = (artist.youtubeVideos || []).some(
                              (v) => v.songId === s.id && v.type === "Performance Video"
                            );
                            const isSingle = s.releaseType === "Single" || (s as any).isSingle;
                            return (
                              <option key={s.id} value={s.id} className="text-black bg-white">
                                {s.title} {isSingle ? "[Single]" : ""} {perfUploaded ? "[Perf Video Uploaded]" : ""}
                              </option>
                            );
                          })
                      ) : (
                        <option value="" disabled className="text-zinc-500 bg-white">
                          No released songs found
                        </option>
                      )}
                    </>
                  ) : (
                    (artist.songs || [])
                      .filter((s) => s.status === "Released")
                      .map((s) => (
                        <option key={s.id} value={s.id} className="text-black bg-white">
                          {s.title}
                        </option>
                      ))
                  )}
                </select>
              </div>

              {/* Video Title Preview */}
              {selectedSongId && (
                <div className="p-3 bg-white/5 rounded-xl border border-white/10 space-y-1">
                  <p className="text-[10px] font-black uppercase tracking-widest text-zinc-500">
                    Video Title Preview
                  </p>
                  <AutoFitYouTubeTitle
                    as="p"
                    text={
                      selectedVideoType === "MV Teaser"
                        ? `${artist.name} "${(artist.songs || []).find((s) => s.id === selectedSongId)?.title || ""}" Official MV Teaser ${(artist.youtubeVideos || []).filter((v) => v.songId === selectedSongId && v.type === "MV Teaser").length + 1}`
                        : selectedVideoType === "Behind The Scenes"
                          ? `“${(artist.songs || []).find((s) => s.id === selectedSongId)?.title || ""}” Behind The Scenes Pt.${(artist.youtubeVideos || []).filter((v) => v.songId === selectedSongId && v.type === "Behind The Scenes").length + 1} | ${artist.name}`
                          : selectedVideoType === "Choreography Version"
                            ? `“${(artist.songs || []).find((s) => s.id === selectedSongId)?.title || ""}” MV (Choreography Ver.) | ${artist.name}`
                            : selectedVideoType === "Performance Video"
                              ? `“${(artist.songs || []).find((s) => s.id === selectedSongId)?.title || ""}” Performance Video | ${artist.name}`
                              : `${artist.name} - ${(artist.songs || []).find((s) => s.id === selectedSongId)?.title || ""} (${selectedVideoType})`
                    }
                    sizeSteps={YT_TITLE_STEPS_12}
                    maxLines={2}
                    className="font-bold text-zinc-200"
                  />
                </div>
              )}

              {selectedVideoType === "Official Music Video" && (
                <div className="space-y-2 animate-in slide-in-from-top-2 duration-300">
                  <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">
                    Production Director
                  </label>
                  <div className="grid grid-cols-1 gap-2">
                    {[
                      {
                        type: "A-List",
                        cost: "$500,000",
                        perk: "Guaranteed VMA Nom + High Views",
                      },
                      {
                        type: "Indie",
                        cost: "$50,000",
                        perk: "Cult Classic (Long-term growth)",
                      },
                      {
                        type: "Standard",
                        cost: "$10,000",
                        perk: "Basic Production",
                      },
                    ].map((d) => (
                      <button
                        key={d.type}
                        onClick={() => setSelectedDirectorType(d.type as any)}
                        className={`p-3 rounded-xl border text-xs font-bold text-left transition-all ${
                          selectedDirectorType === d.type
                            ? "border-purple-500 bg-purple-500/10 text-purple-400"
                            : "border-white/5 hover:border-white/20"
                        }`}
                      >
                        <div className="flex justify-between items-center">
                          <span>{d.type} Director</span>
                          <span className="text-zinc-400">{d.cost}</span>
                        </div>
                        <p className="text-[10px] text-zinc-500 mt-1 font-medium">
                          {d.perk}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div
                className="flex items-center justify-between p-4 bg-white/5 rounded-xl border border-white/10 group cursor-pointer hover:border-white/20 transition-all"
                onClick={() => setIsVevoBranded(!isVevoBranded)}
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <p className="text-[10px] font-black uppercase tracking-widest text-zinc-400">
                      VEVO Branding
                    </p>
                    <VevoLogo className="h-2.5 text-zinc-300" />
                  </div>
                  <p className="text-xs font-bold text-zinc-200">
                    Apply official VEVO watermark to video thumbnail & player
                  </p>
                </div>
                <div
                  className={`w-12 h-6 rounded-full transition-all relative ${isVevoBranded ? "bg-red-600" : "bg-zinc-700"}`}
                >
                  <div
                    className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${isVevoBranded ? "left-7" : "left-1"}`}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">
                  Video Thumbnail
                </label>
                <div
                  onClick={() => thumbnailInputRef.current?.click()}
                  className="w-full aspect-video bg-zinc-900 border-2 border-dashed border-white/10 rounded-xl flex flex-col items-center justify-center text-zinc-500 hover:text-white hover:border-red-500 cursor-pointer overflow-hidden transition-all relative"
                >
                  {thumbnail ? (
                    <>
                      <img
                        src={thumbnail}
                        className="w-full h-full object-cover"
                      />
                      {isVevoBranded && (
                        <div className="absolute bottom-2 left-2 z-20 pointer-events-none">
                          <VevoLogo className="h-4 text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]" />
                        </div>
                      )}
                    </>
                  ) : (
                    <>
                      <Icons.Camera />
                      <span className="mt-2 text-[10px] font-bold uppercase">
                        Upload Thumbnail
                      </span>
                      {isVevoBranded && (
                        <div className="absolute bottom-2 left-2 z-20 pointer-events-none opacity-80">
                          <VevoLogo className="h-3 text-white" />
                        </div>
                      )}
                    </>
                  )}
                </div>
                <input
                  type="file"
                  ref={thumbnailInputRef}
                  className="hidden"
                  accept="image/*"
                  onChange={handleThumbnailUpload}
                />
              </div>

              {/* Cost Summary Banner */}
              {(() => {
                const totCost = selectedVideoType === "Official Music Video"
                  ? (selectedDirectorType === "A-List" ? 500000 : selectedDirectorType === "Indie" ? 50000 : 10000)
                  : 0;
                const hasFunds = artist.stats.money >= totCost;

                return (
                  <div className={`p-4 rounded-xl border flex items-center justify-between ${
                    hasFunds ? 'bg-white/5 border-white/10' : 'bg-red-500/10 border-red-500/30'
                  }`}>
                    <div>
                      <span className="text-[10px] font-black uppercase tracking-wider text-zinc-400 block">
                        Total Production Cost
                      </span>
                      <span className="text-xs text-zinc-400">
                        {totCost > 0 ? `${selectedDirectorType} Director ($${totCost.toLocaleString()})` : 'Free Upload'}
                      </span>
                    </div>
                    <div className="text-right">
                      <span className={`text-base font-black ${hasFunds ? 'text-green-400' : 'text-red-400'}`}>
                        ${totCost.toLocaleString()}
                      </span>
                      <span className="text-[10px] text-zinc-500 block">
                        Balance: ${artist.stats.money.toLocaleString()}
                      </span>
                    </div>
                  </div>
                );
              })()}

              <button
                onClick={handleUpload}
                disabled={!selectedSongId}
                className="w-full py-4 bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white rounded-xl font-black uppercase tracking-[0.2em] transition-all"
              >
                Post Video
              </button>
            </div>
          </div>
        </div>
      )}

      {showCustomizeModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-3">
          <div className="glass-card w-full max-w-[390px] max-h-[90vh] overflow-y-auto rounded-3xl p-5 space-y-5 border-white/10 animate-in zoom-in-95 custom-scroll">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-black uppercase tracking-widest">
                Customize Channel
              </h2>
              <button
                onClick={() => setShowCustomizeModal(false)}
                className="text-zinc-500 hover:text-white"
              >
                <Icons.Exit />
              </button>
            </div>

            <div className="space-y-6">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">
                  Channel Banner
                </label>
                <div
                  onClick={() => ytHeaderInputRef.current?.click()}
                  className="w-full aspect-[4/1] bg-zinc-900 border-2 border-dashed border-white/10 rounded-xl flex flex-col items-center justify-center text-zinc-500 hover:text-white hover:border-blue-500 cursor-pointer overflow-hidden transition-all relative"
                >
                  {editHeaderPic || artist.headerPic ? (
                    <img
                      src={editHeaderPic || artist.headerPic || ""}
                      className="w-full h-full object-cover opacity-50"
                    />
                  ) : null}
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <Icons.Camera />
                    <span className="mt-2 text-[10px] font-bold uppercase">
                      Change Banner
                    </span>
                  </div>
                </div>
                <input
                  type="file"
                  ref={ytHeaderInputRef}
                  className="hidden"
                  accept="image/*"
                  onChange={(e) => handleYtImageUpload(e, "header")}
                />
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">
                  Profile Picture
                </label>
                <div className="flex items-center gap-4">
                  <div
                    onClick={() => ytProfileInputRef.current?.click()}
                    className="w-20 h-20 rounded-full bg-zinc-900 border-2 border-dashed border-white/10 flex flex-col items-center justify-center text-zinc-500 hover:text-white hover:border-blue-500 cursor-pointer overflow-hidden transition-all relative shrink-0"
                  >
                    {editProfilePic || artist.profilePic ? (
                      <img
                        src={editProfilePic || artist.profilePic || ""}
                        className="w-full h-full object-cover opacity-50"
                      />
                    ) : null}
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <Icons.Camera size={16} />
                    </div>
                  </div>
                  <div className="text-xs text-zinc-400">
                    Click to upload a custom profile picture just for YouTube.
                  </div>
                  <input
                    type="file"
                    ref={ytProfileInputRef}
                    className="hidden"
                    accept="image/*"
                    onChange={(e) => handleYtImageUpload(e, "profile")}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">
                  Channel Description (Bio)
                </label>
                <textarea
                  value={editBio}
                  onChange={(e) => setEditBio(e.target.value)}
                  className="w-full h-32 p-4 rounded-xl glass-input font-medium text-sm resize-none text-white"
                  placeholder="Tell viewers about your channel..."
                />
              </div>

              <button
                onClick={handleSaveCustomization}
                className="w-full py-4 bg-white hover:bg-zinc-200 text-black rounded-xl font-black uppercase tracking-[0.2em] transition-all"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* REALISTIC YOUTUBE SHORTS FULLSCREEN PLAYER MODAL        */}
      {/* ======================================================== */}
      {playingShort && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center bg-black/95 backdrop-blur-md p-2 select-none">
          {/* Ambient backlight glow */}
          <div
            className={`absolute w-[380px] h-[640px] rounded-full blur-[120px] opacity-25 pointer-events-none bg-gradient-to-b ${
              playingShort.backdropGradient || "from-red-600 via-purple-600 to-blue-600"
            }`}
          />

          {/* Main 9:16 Vertical Phone Container */}
          <div className="relative w-full max-w-[390px] aspect-[9/16] max-h-[94vh] rounded-[28px] overflow-hidden bg-black border border-white/15 shadow-[0_0_100px_rgba(0,0,0,0.9)] flex flex-col justify-between">
            {/* Visual Content (Thumbnail or Graphic) */}
            {playingShort.thumbnail ? (
              <img
                src={playingShort.thumbnail}
                alt={playingShort.title}
                className="absolute inset-0 w-full h-full object-cover"
              />
            ) : (
              <div
                className={`absolute inset-0 bg-gradient-to-b ${
                  playingShort.backdropGradient || "from-purple-900 via-neutral-900 to-black"
                } flex flex-col items-center justify-center`}
              >
                {/* Visualizer animation waves */}
                <div className="flex items-center gap-1.5 opacity-60">
                  <span className="w-1.5 h-12 bg-white rounded-full animate-bounce [animation-delay:-0.3s]" />
                  <span className="w-1.5 h-20 bg-white rounded-full animate-bounce [animation-delay:-0.15s]" />
                  <span className="w-1.5 h-14 bg-white rounded-full animate-bounce [animation-delay:-0.45s]" />
                  <span className="w-1.5 h-24 bg-white rounded-full animate-bounce [animation-delay:-0.2s]" />
                  <span className="w-1.5 h-16 bg-white rounded-full animate-bounce [animation-delay:-0.35s]" />
                </div>
                <p className="text-white/60 text-xs font-black uppercase tracking-widest mt-6">
                  {playingShort.category}
                </p>
              </div>
            )}

            {/* Vignette Gradients */}
            <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-black/85 via-black/40 to-transparent pointer-events-none z-10" />
            <div className="absolute inset-x-0 bottom-0 h-64 bg-gradient-to-t from-black via-black/80 to-transparent pointer-events-none z-10" />

            {/* Top Navigation Bar */}
            <div className="relative z-20 flex items-center justify-between p-4">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    setPlayingShort(null);
                    setShowShortComments(false);
                  }}
                  className="p-2 rounded-full bg-black/40 text-white backdrop-blur-md"
                >
                  <Icons.ArrowLeft size={18} />
                </button>
                <div className="flex items-center gap-1.5 bg-black/40 backdrop-blur-md px-3 py-1 rounded-full border border-white/10">
                  <YouTubeShortsLogo size={18} />
                  <span className="text-xs font-black text-white tracking-wide">
                    Shorts
                  </span>
                </div>
              </div>

              {/* Sound Ticker Pill at Top */}
              <button
                onClick={() =>
                  setSelectedSoundModal({
                    soundTitle: playingShort.soundTitle,
                    soundArtist: playingShort.soundArtist,
                    count: playingShort.soundShortsCount,
                    songId: playingShort.songId,
                  })
                }
                className="flex items-center gap-2 bg-black/50 hover:bg-black/80 backdrop-blur-md border border-white/15 rounded-full py-1.5 px-3 text-xs text-white max-w-[190px] shadow-lg transition-all active:scale-95"
              >
                <Icons.Music size={13} className="text-red-400 shrink-0" />
                <span className="truncate font-medium text-[11px]">
                  {playingShort.soundTitle} • {formatNumber(playingShort.soundShortsCount)}
                </span>
              </button>
            </div>

            {/* Right Action Rail (Authentic YouTube Shorts Buttons) */}
            <div className="absolute right-2.5 sm:right-3.5 bottom-16 sm:bottom-20 z-20 flex flex-col items-center gap-4 select-none">
              {/* Like Button */}
              <button
                onClick={() => handleToggleLike(playingShort.id)}
                className="flex flex-col items-center gap-1 group"
              >
                <div
                  className={`w-11 h-11 sm:w-12 sm:h-12 rounded-full flex items-center justify-center backdrop-blur-md border transition-all active:scale-90 shadow-lg ${
                    likedShorts[playingShort.id]
                      ? "bg-red-600 text-white border-red-500 shadow-red-950/60"
                      : "bg-black/50 hover:bg-black/70 text-white border-white/15"
                  }`}
                >
                  <ThumbsUpIcon
                    className="w-5 h-5 sm:w-6 sm:h-6"
                    filled={likedShorts[playingShort.id]}
                  />
                </div>
                <span className="text-[11px] font-bold text-white drop-shadow-md">
                  {formatNumber(
                    playingShort.likes + (likedShorts[playingShort.id] ? 1 : 0),
                  )}
                </span>
              </button>

              {/* Dislike Button */}
              <button
                onClick={() => handleToggleDislike(playingShort.id)}
                className="flex flex-col items-center gap-1 group"
              >
                <div
                  className={`w-11 h-11 sm:w-12 sm:h-12 rounded-full flex items-center justify-center backdrop-blur-md border transition-all active:scale-90 shadow-lg ${
                    dislikedShorts[playingShort.id]
                      ? "bg-zinc-800 text-red-400 border-red-500/50"
                      : "bg-black/50 hover:bg-black/70 text-white border-white/15"
                  }`}
                >
                  <ThumbsDownIcon
                    className="w-5 h-5 sm:w-6 sm:h-6"
                    filled={dislikedShorts[playingShort.id]}
                  />
                </div>
                <span className="text-[11px] font-bold text-white drop-shadow-md">
                  Dislike
                </span>
              </button>

              {/* Comments Button */}
              <button
                onClick={() => setShowShortComments(!showShortComments)}
                className="flex flex-col items-center gap-1 group"
              >
                <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-black/50 hover:bg-black/70 text-white backdrop-blur-md border border-white/15 flex items-center justify-center transition-all active:scale-90 shadow-lg">
                  <Icons.MessageCircle size={22} />
                </div>
                <span className="text-[11px] font-bold text-white drop-shadow-md">
                  {formatNumber(playingShort.commentsCount)}
                </span>
              </button>

              {/* Share Button */}
              <button
                onClick={() => handleShareShort(playingShort)}
                className="flex flex-col items-center gap-1 group"
              >
                <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-black/50 hover:bg-black/70 text-white backdrop-blur-md border border-white/15 flex items-center justify-center transition-all active:scale-90 shadow-lg">
                  <Icons.Share size={20} />
                </div>
                <span className="text-[11px] font-bold text-white drop-shadow-md">
                  Share
                </span>
              </button>

              {/* Spinning Sound Vinyl Disc */}
              <button
                onClick={() =>
                  setSelectedSoundModal({
                    soundTitle: playingShort.soundTitle,
                    soundArtist: playingShort.soundArtist,
                    count: playingShort.soundShortsCount,
                    songId: playingShort.songId,
                  })
                }
                title="View sound details & usage"
                className="relative mt-1 group"
              >
                <div className="w-10 h-10 rounded-full border-2 border-white/40 overflow-hidden shadow-xl animate-[spin_4s_linear_infinite] bg-zinc-900 flex items-center justify-center">
                  {playingShort.thumbnail ? (
                    <img
                      src={playingShort.thumbnail}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Icons.Music size={16} className="text-white" />
                  )}
                </div>
                <div className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-red-600 text-white flex items-center justify-center text-[9px] font-black border border-black">
                  ♫
                </div>
              </button>
            </div>

            {/* Bottom Content & Creator Info Overlay */}
            <div className="relative z-20 p-4 pb-3 flex flex-col gap-2.5 max-w-[78%]">
              {/* Creator Channel Tag & Subscribe */}
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-full overflow-hidden bg-zinc-800 border-2 border-white/20 shrink-0 shadow-md">
                  {artist.youtubeProfilePic || artist.profilePic ? (
                    <img
                      src={artist.youtubeProfilePic || artist.profilePic || ""}
                      className="w-full h-full object-cover"
                      alt={artist.name}
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-white">
                      <Icons.User size={16} />
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-1.5 truncate">
                  <span className="text-xs font-black text-white drop-shadow-md truncate">
                    @{artist.name.replace(/\s+/g, "").toLowerCase()}
                  </span>
                  <div className="text-blue-400">
                    <Icons.Verified size={14} />
                  </div>
                </div>
                <button
                  onClick={handleToggleSubscribe}
                  className={`px-3 py-1 rounded-full text-[11px] font-black transition-all active:scale-95 shrink-0 shadow-md ${
                    isSubscribedShorts
                      ? "bg-white/20 text-white backdrop-blur-md border border-white/20"
                      : "bg-white text-black hover:bg-zinc-200"
                  }`}
                >
                  {isSubscribedShorts ? "Subscribed" : "Subscribe"}
                </button>
              </div>

              {/* Caption & Title with Hashtags */}
              <AutoFitYouTubeTitle
                as="p"
                text={playingShort.title}
                sizeSteps={YT_TITLE_STEPS_SHORT_CAPTION}
                className="font-medium text-white line-clamp-3 drop-shadow-md"
              >
                {playingShort.title.split(" ").map((word, idx) =>
                  word.startsWith("#") ? (
                    <span key={idx} className="text-[#3ea6ff] font-bold mr-1">
                      {word}{" "}
                    </span>
                  ) : (
                    <span key={idx}>{word} </span>
                  ),
                )}
              </AutoFitYouTubeTitle>

              {/* Sound usage ticker marquee */}
              <div
                onClick={() =>
                  setSelectedSoundModal({
                    soundTitle: playingShort.soundTitle,
                    soundArtist: playingShort.soundArtist,
                    count: playingShort.soundShortsCount,
                    songId: playingShort.songId,
                  })
                }
                className="flex items-center gap-2 text-[11px] text-zinc-200 cursor-pointer hover:text-white bg-black/40 backdrop-blur-md px-2.5 py-1 rounded-full border border-white/10 w-fit max-w-full truncate"
              >
                <Icons.Music size={12} className="text-red-400 shrink-0" />
                <span className="truncate font-bold">
                  {playingShort.soundTitle} — {playingShort.soundArtist} •{" "}
                  {formatNumber(playingShort.soundShortsCount)} Shorts
                </span>
              </div>

              {/* Red Progress Bar */}
              <div className="w-full h-1 bg-white/25 rounded-full overflow-hidden mt-1">
                <div className="h-full bg-red-600 rounded-full animate-pulse w-4/5 shadow-[0_0_8px_rgba(255,0,0,0.8)]" />
              </div>
            </div>

            {/* Slide-Up Comments Drawer */}
            {showShortComments && (
              <div className="absolute inset-x-0 bottom-0 top-[30%] bg-[#121212]/95 backdrop-blur-2xl rounded-t-[28px] border-t border-white/15 p-4 flex flex-col z-30 shadow-2xl animate-in slide-in-from-bottom duration-300">
                {/* Header */}
                <div className="flex items-center justify-between pb-3 border-b border-white/10 shrink-0">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-black text-white">Comments</h3>
                    <span className="text-xs text-zinc-400 font-bold">
                      {formatNumber(playingShort.commentsCount)}
                    </span>
                  </div>
                  <button
                    onClick={() => setShowShortComments(false)}
                    className="p-1 rounded-full hover:bg-white/10 text-zinc-400 hover:text-white"
                  >
                    <Icons.Close size={18} />
                  </button>
                </div>

                {/* Comments List */}
                <div className="flex-1 overflow-y-auto py-3 space-y-4 no-scrollbar">
                  {(playingShort.comments || []).map((c) => (
                    <div key={c.id} className="flex gap-2.5 items-start text-xs">
                      <div className="w-7 h-7 rounded-full bg-zinc-800 border border-white/10 flex items-center justify-center shrink-0 text-[10px] font-bold text-white">
                        {c.author.charAt(0).toUpperCase()}
                      </div>
                      <div className="flex-1 space-y-1">
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-zinc-300">
                            @{c.author}
                          </span>
                          <span className="text-[10px] text-zinc-500">
                            {c.timeAgo}
                          </span>
                          {c.isArtistLiked && (
                            <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-red-500/20 text-red-400 font-bold flex items-center gap-0.5">
                              ❤️ Liked by creator
                            </span>
                          )}
                        </div>
                        <p className="text-zinc-200 leading-snug">{c.text}</p>
                        <div className="flex items-center gap-3 pt-0.5 text-zinc-400 text-[10px]">
                          <span className="flex items-center gap-1 cursor-pointer hover:text-white">
                            <ThumbsUpIcon className="w-3.5 h-3.5" />
                            {c.likes}
                          </span>
                          <span className="cursor-pointer hover:text-white">
                            Reply
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Add Comment Input Bar */}
                <div className="pt-2 border-t border-white/10 flex items-center gap-2 shrink-0">
                  <input
                    type="text"
                    value={newShortCommentText}
                    onChange={(e) => setNewShortCommentText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") handleAddShortComment();
                    }}
                    placeholder={`Comment as @${artist.name.toLowerCase()}...`}
                    className="flex-1 bg-white/5 border border-white/10 rounded-full px-4 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-red-500"
                  />
                  <button
                    onClick={handleAddShortComment}
                    disabled={!newShortCommentText.trim()}
                    className="bg-white disabled:opacity-40 text-black px-4 py-2 rounded-full text-xs font-black hover:bg-zinc-200 transition-colors shrink-0"
                  >
                    Post
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Desktop Up/Down Navigation Rail */}
          <div className="hidden flex-col gap-3 ml-6 z-[160] select-none">
            <button
              onClick={() => {
                if (filteredShorts.length === 0) return;
                const prevIdx =
                  (playingShortIndex - 1 + filteredShorts.length) %
                  filteredShorts.length;
                setPlayingShortIndex(prevIdx);
                setPlayingShort(filteredShorts[prevIdx]);
                setShowShortComments(false);
              }}
              title="Previous Short (Arrow Up)"
              className="w-12 h-12 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-white flex items-center justify-center transition-transform active:scale-95 shadow-xl"
            >
              <Icons.ChevronDown size={24} className="rotate-180" />
            </button>
            <button
              onClick={() => {
                if (filteredShorts.length === 0) return;
                const nextIdx = (playingShortIndex + 1) % filteredShorts.length;
                setPlayingShortIndex(nextIdx);
                setPlayingShort(filteredShorts[nextIdx]);
                setShowShortComments(false);
              }}
              title="Next Short (Arrow Down)"
              className="w-12 h-12 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-white flex items-center justify-center transition-transform active:scale-95 shadow-xl"
            >
              <Icons.ChevronDown size={24} />
            </button>
            <div className="text-[10px] text-zinc-500 text-center font-bold">
              ↑ / ↓ Keys
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* CREATE SHORT MODAL                                      */}
      {/* ======================================================== */}
      {showCreateShortModal && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/85 backdrop-blur-md p-3 select-none">
          <div className="glass-card w-full max-w-[395px] max-h-[92vh] overflow-y-auto rounded-3xl p-5 space-y-4 border-white/15 animate-in zoom-in-95 shadow-2xl custom-scroll">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-full bg-red-600/20 border border-red-500/30 flex items-center justify-center">
                  <YouTubeShortsLogo size={18} />
                </div>
                <div>
                  <h2 className="text-base font-black text-white">
                    Create YouTube Short
                  </h2>
                  <p className="text-[11px] text-zinc-400">
                    High-energy 9:16 short with viral spike potential
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowCreateShortModal(false)}
                className="p-2 hover:bg-white/10 rounded-full text-zinc-400 hover:text-white transition-colors"
              >
                <Icons.Close size={18} />
              </button>
            </div>

            {/* Audio Track Selector Tabs */}
            <div className="space-y-3">
              <label className="text-[11px] font-black uppercase tracking-widest text-zinc-400 flex items-center gap-1.5">
                <Icons.Music size={14} className="text-red-500" />
                Select Audio Track
              </label>

              <div className="grid grid-cols-2 gap-2 bg-white/5 p-1 rounded-2xl border border-white/10">
                <button
                  type="button"
                  onClick={() => setShortSoundTab("my-songs")}
                  className={`py-2 text-xs font-bold rounded-xl transition-all ${
                    shortSoundTab === "my-songs"
                      ? "bg-red-600 text-white shadow-md"
                      : "text-zinc-400 hover:text-white"
                  }`}
                >
                  My Discography
                </button>
                <button
                  type="button"
                  onClick={() => setShortSoundTab("trending")}
                  className={`py-2 text-xs font-bold rounded-xl transition-all ${
                    shortSoundTab === "trending"
                      ? "bg-red-600 text-white shadow-md"
                      : "text-zinc-400 hover:text-white"
                  }`}
                >
                  Trending Sounds (For Fun)
                </button>
              </div>

              {shortSoundTab === "my-songs" ? (
                <div className="space-y-2 max-h-48 overflow-y-auto custom-scroll pr-1">
                  {artist.songs && artist.songs.length > 0 ? (
                    artist.songs.map((s) => {
                      const soundCount = getSoundUsageCount(s.id);
                      const isSelected =
                        shortSelectedSongId === s.id ||
                        (!shortSelectedSongId && artist.songs[0].id === s.id);
                      return (
                        <div
                          key={s.id}
                          onClick={() => setShortSelectedSongId(s.id)}
                          className={`p-3 rounded-2xl border cursor-pointer flex items-center justify-between transition-all ${
                            isSelected
                              ? "bg-red-950/40 border-red-500 shadow-md"
                              : "bg-white/5 border-white/10 hover:bg-white/10"
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-10 h-10 rounded-xl overflow-hidden bg-zinc-800 shrink-0">
                              {s.coverArt ? (
                                <img
                                  src={s.coverArt}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center text-white/40">
                                  <Icons.Music size={16} />
                                </div>
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="text-xs font-black text-white truncate">
                                {s.title}
                              </p>
                              <p className="text-[11px] text-red-400 font-bold">
                                {formatNumber(soundCount)} Shorts made with this sound
                              </p>
                            </div>
                          </div>
                          {isSelected && (
                            <div className="w-5 h-5 rounded-full bg-red-600 text-white flex items-center justify-center shrink-0 text-xs font-black">
                              ✓
                            </div>
                          )}
                        </div>
                      );
                    })
                  ) : (
                    <p className="text-xs text-zinc-500 italic p-3 text-center">
                      No songs in discography yet.
                    </p>
                  )}
                </div>
              ) : (
                <div className="space-y-2 max-h-48 overflow-y-auto custom-scroll pr-1">
                  {TRENDING_EXTERNAL_SOUNDS.map((ext) => {
                    const isSelected = shortSelectedTrendingId === ext.id;
                    return (
                      <div
                        key={ext.id}
                        onClick={() => setShortSelectedTrendingId(ext.id)}
                        className={`p-3 rounded-2xl border cursor-pointer flex items-center justify-between transition-all ${
                          isSelected
                            ? "bg-red-950/40 border-red-500 shadow-md"
                            : "bg-white/5 border-white/10 hover:bg-white/10"
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={`w-10 h-10 rounded-xl bg-gradient-to-br ${ext.gradient} flex items-center justify-center shrink-0 text-white font-black text-xs shadow-md`}
                          >
                            ♫
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-black text-white truncate">
                              {ext.title}
                            </p>
                            <p className="text-[11px] text-zinc-400 font-medium">
                              {ext.artist} •{" "}
                              <span className="text-red-400 font-bold">
                                {formatNumber(ext.count)} Shorts
                              </span>
                            </p>
                          </div>
                        </div>
                        {isSelected && (
                          <div className="w-5 h-5 rounded-full bg-red-600 text-white flex items-center justify-center shrink-0 text-xs font-black">
                            ✓
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Category Selector */}
            <div className="space-y-2">
              <label className="text-[11px] font-black uppercase tracking-widest text-zinc-400">
                Short Video Type
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    "Dance Challenge",
                    "Chorus Lip-Sync",
                    "Studio Teaser",
                    "Tour Bloopers",
                    "Acoustic Jam",
                    "Meme / Trend",
                  ] as ShortCategory[]
                ).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setShortCategory(cat)}
                    className={`py-2.5 px-3 rounded-2xl text-xs font-bold border transition-all text-center ${
                      shortCategory === cat
                        ? "bg-white text-black border-white shadow-lg"
                        : "bg-white/5 border-white/10 text-zinc-300 hover:bg-white/10"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {/* Caption & Title */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-black uppercase tracking-widest text-zinc-400">
                  Caption & Hashtags
                </label>
                <button
                  type="button"
                  onClick={handleGenerateCaptionSuggestion}
                  className="text-[11px] font-bold text-red-400 hover:text-red-300 transition-colors flex items-center gap-1"
                >
                  ✨ Suggest Caption
                </button>
              </div>
              <textarea
                value={shortCaption}
                onChange={(e) => setShortCaption(e.target.value)}
                placeholder="Write a viral caption with #Shorts #DanceChallenge..."
                className="w-full h-20 p-3 rounded-2xl glass-input font-medium text-xs text-white resize-none"
              />
            </div>

            {/* Production Quality Tier */}
            <div className="space-y-2">
              <label className="text-[11px] font-black uppercase tracking-widest text-zinc-400">
                Production Budget
              </label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  {
                    name: "Casual / DIY ($0)",
                    sub: "Zero cost, raw phone video",
                  },
                  {
                    name: "Selfie & Ring Light ($200)",
                    sub: "+4% organic breakout odds",
                  },
                  {
                    name: "Pro Studio / Choreography ($800)",
                    sub: "+8% organic breakout odds",
                  },
                  {
                    name: "Promoted Short Boost ($5,000)",
                    sub: "Higher discovery reach (36% breakout)",
                  },
                ].map((tier) => (
                  <button
                    key={tier.name}
                    type="button"
                    onClick={() =>
                      setShortProductionTier(
                        tier.name as
                          | "Casual / DIY ($0)"
                          | "Selfie & Ring Light ($200)"
                          | "Pro Studio / Choreography ($800)"
                          | "Promoted Short Boost ($5,000)",
                      )
                    }
                    className={`p-2.5 rounded-2xl border text-left flex flex-col justify-between transition-all ${
                      shortProductionTier === tier.name
                        ? "bg-red-950/50 border-red-500 shadow-md text-white"
                        : "bg-white/5 border-white/10 text-zinc-400 hover:bg-white/10"
                    }`}
                  >
                    <span className="text-xs font-black leading-tight text-white">
                      {tier.name}
                    </span>
                    <span className="text-[10px] text-zinc-400 mt-1">
                      {tier.sub}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Custom Thumbnail (Optional) */}
            <div className="space-y-2">
              <label className="text-[11px] font-black uppercase tracking-widest text-zinc-400">
                Custom Thumbnail (Optional)
              </label>
              <div className="flex items-center gap-3">
                <div
                  onClick={() => shortThumbnailInputRef.current?.click()}
                  className="w-16 h-24 rounded-2xl border-2 border-dashed border-white/20 hover:border-red-500 flex flex-col items-center justify-center cursor-pointer overflow-hidden bg-white/5 transition-colors relative"
                >
                  {shortThumbnail ? (
                    <img
                      src={shortThumbnail}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Icons.Camera size={18} className="text-zinc-500" />
                  )}
                </div>
                <div className="text-xs text-zinc-400 space-y-1">
                  <p className="font-bold text-white">Vertical 9:16 Frame</p>
                  <p className="text-[11px]">
                    Leave blank to auto-generate from vibrant album visualizers.
                  </p>
                </div>
                <input
                  type="file"
                  ref={shortThumbnailInputRef}
                  className="hidden"
                  accept="image/*"
                  onChange={handleShortThumbnailUpload}
                />
              </div>
            </div>

            {/* Publish Button */}
            <div className="pt-2">
              <button
                onClick={handlePublishShort}
                className="w-full py-4 bg-red-600 hover:bg-red-700 text-white rounded-2xl font-black text-sm uppercase tracking-wider transition-all active:scale-95 shadow-xl shadow-red-950/60 flex items-center justify-center gap-2"
              >
                <YouTubeShortsLogo size={18} /> Publish to YouTube Shorts
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* SOUND INFO & USAGE MODAL                                */}
      {/* ======================================================== */}
      {selectedSoundModal && (
        <div className="fixed inset-0 z-[160] flex items-center justify-center bg-black/85 backdrop-blur-md p-3 select-none">
          <div className="glass-card w-full max-w-[390px] rounded-3xl p-5 space-y-4 border-white/15 animate-in zoom-in-95 shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div className="flex items-center gap-2">
                <YouTubeShortsLogo size={20} />
                <span className="text-xs font-black uppercase tracking-widest text-zinc-400">
                  Audio Details
                </span>
              </div>
              <button
                onClick={() => setSelectedSoundModal(null)}
                className="p-2 hover:bg-white/10 rounded-full text-zinc-400 hover:text-white"
              >
                <Icons.Close size={18} />
              </button>
            </div>

            <div className="flex flex-col items-center text-center space-y-3">
              <div className="w-24 h-24 rounded-full border-4 border-white/20 bg-zinc-900 shadow-2xl flex items-center justify-center overflow-hidden animate-[spin_8s_linear_infinite]">
                <Icons.Music size={36} className="text-red-400" />
              </div>

              <div>
                <h3 className="text-2xl font-black text-white">
                  {selectedSoundModal.soundTitle}
                </h3>
                <p className="text-sm font-bold text-zinc-400">
                  {selectedSoundModal.soundArtist}
                </p>
              </div>

              {/* Sound Usage Counter Highlight */}
              <div className="bg-red-950/40 border border-red-500/30 rounded-2xl px-6 py-3 shadow-lg">
                <span className="text-xs font-bold text-zinc-300 block">
                  Viral Audio Reach
                </span>
                <span className="text-xl sm:text-2xl font-black text-red-400">
                  {formatNumber(selectedSoundModal.count)} Shorts made with this sound
                </span>
              </div>

              <p className="text-xs text-zinc-400 leading-relaxed px-4">
                This sound acts as an organic flywheel on YouTube Shorts. Thousands of creators use it for choreographies, lip-syncs, and memes, driving massive reach and organic channel engagement!
              </p>
            </div>

            <div className="pt-2 flex flex-col gap-2">
              <button
                onClick={() => {
                  const s = selectedSoundModal;
                  setSelectedSoundModal(null);
                  if (s.songId) {
                    setShortSoundTab("my-songs");
                    setShortSelectedSongId(s.songId);
                  } else {
                    setShortSoundTab("trending");
                  }
                  setShowCreateShortModal(true);
                }}
                className="w-full py-3.5 bg-red-600 hover:bg-red-700 text-white rounded-2xl font-black text-xs uppercase tracking-wider transition-all active:scale-95 shadow-lg shadow-red-950/40 flex items-center justify-center gap-2"
              >
                <Icons.Plus size={16} /> Use this sound in a Short
              </button>
              <button
                onClick={() => setSelectedSoundModal(null)}
                className="w-full py-3 bg-white/5 hover:bg-white/10 text-zinc-300 rounded-2xl font-bold text-xs transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* VIRAL CELEBRATION MODAL                                  */}
      {/* ======================================================== */}
      {viralCelebration && (
        <div 
          className="fixed inset-0 z-[170] flex items-center justify-center bg-black/80 p-3 select-none"
          onPointerDown={(e) => {
            if (e.target === e.currentTarget) setViralCelebration(null);
          }}
          onClick={() => setViralCelebration(null)}
        >
          <div 
            className="w-full max-w-[390px] rounded-3xl p-5 space-y-4 border border-red-500/40 bg-zinc-950 text-center relative shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Instant Close X Button */}
            <button
              type="button"
              onPointerDown={() => setViralCelebration(null)}
              onClick={() => setViralCelebration(null)}
              className="absolute top-5 right-5 p-2 rounded-full bg-white/10 hover:bg-white/20 text-zinc-300 hover:text-white transition-colors cursor-pointer"
            >
              <Icons.Close size={18} />
            </button>

            <div className="w-20 h-20 rounded-full bg-gradient-to-tr from-red-600 to-amber-500 flex items-center justify-center mx-auto text-4xl shadow-xl shadow-red-950/60">
              🔥
            </div>

            <div className="space-y-2">
              <span className="text-xs font-black uppercase tracking-[0.25em] text-red-400">
                Algorithm Jackpot!
              </span>
              <h2 className="text-3xl font-black text-white leading-tight">
                VIRAL SHORTS SPIKE!
              </h2>
              <p className="text-xs text-zinc-300 font-medium">
                Your Short has caught the YouTube Shorts recommendation algorithm!
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="bg-white/5 p-4 rounded-2xl border border-white/10">
                <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest block">
                  Shorts Views
                </span>
                <span className="text-2xl font-black text-white">
                  {(viralCelebration.views / 1000000).toFixed(1)}M
                </span>
              </div>
              <div className="bg-white/5 p-4 rounded-2xl border border-white/10">
                <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest block">
                  YouTube Subs
                </span>
                <span className="text-2xl font-black text-red-400">
                  +{formatNumber(viralCelebration.subs)}
                </span>
              </div>
            </div>

            <div className="bg-red-950/40 border border-red-500/30 rounded-2xl p-4 text-left">
              <div className="flex items-center gap-2 text-red-400 font-black text-xs mb-1">
                <span>🔥</span> Channel Algorithmic Surge
              </div>
              <p className="text-[11px] text-zinc-300 leading-relaxed">
                Your Short has exploded across YouTube feeds, bringing <span className="text-white font-black">+{formatNumber(viralCelebration.subs)} new subscribers</span> to your channel!
              </p>
            </div>

            <button
              type="button"
              onPointerDown={() => setViralCelebration(null)}
              onClick={() => setViralCelebration(null)}
              className="w-full py-4 bg-white hover:bg-zinc-200 active:bg-zinc-300 text-black rounded-2xl font-black text-sm uppercase tracking-wider transition-all shadow-xl cursor-pointer"
            >
              Collect Rewards
            </button>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* COPIED LINK TOAST                                        */}
      {/* ======================================================== */}
      {copiedToast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[200] bg-zinc-900 border border-white/20 text-white px-4 py-2 rounded-full shadow-2xl text-xs font-bold flex items-center justify-center gap-2 max-w-[380px] w-[90%] animate-in fade-in slide-in-from-bottom-4">
          <Icons.Check size={16} className="text-emerald-400 shrink-0" />
          <span className="truncate">YouTube Shorts link copied to clipboard!</span>
        </div>
      )}
      </div>
    </div>
  );
};

export default YouTubeApp;
