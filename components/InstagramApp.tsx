import React, { useState, useMemo } from 'react';
import { ArtistProfile, InstagramPost, InstagramComment } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import {
  Grid,
  Bookmark,
  Heart,
  MessageCircle,
  Repeat2,
  Send,
  MoreHorizontal,
  ChevronLeft,
  UserPlus,
  Play,
  Plus,
  X,
  Camera,
  Image as ImageIcon,
  Check,
  Music2,
  Volume2,
  VolumeX,
  Pin,
  Layers,
  Sparkles
} from 'lucide-react';

interface InstagramAppProps {
  artist: ArtistProfile;
  onUpdateArtist: (updated: ArtistProfile) => void;
  onBack: () => void;
}

const formatNumber = (num: number) => {
  if (num === undefined || num === null) return '0';
  if (num >= 1000000000) return (num / 1000000000).toFixed(1).replace(/\.0$/, '') + 'B';
  if (num >= 1000000) return (num / 1000000).toFixed(1).replace(/\.0$/, '') + 'M';
  if (num >= 1000) return (num / 1000).toFixed(1).replace(/\.0$/, '') + 'K';
  return num.toLocaleString();
};

const isVideoMedia = (src: string | null | undefined): boolean => {
  if (!src || typeof src !== 'string') return false;
  const s = src.toLowerCase().trim();
  if (s.startsWith('data:video/')) return true;
  if (s.startsWith('blob:') && (s.includes('video') || !s.includes('image'))) return true;
  if (s.startsWith('video:')) return true;
  const clean = s.split('?')[0].split('#')[0];
  return clean.endsWith('.mp4') || clean.endsWith('.webm') || clean.endsWith('.mov') || clean.endsWith('.ogg') || clean.endsWith('.m4v');
};

export const VerifiedBadge: React.FC<{ className?: string; size?: number }> = ({ className = "w-3.5 h-3.5", size = 14 }) => (
  <svg 
    viewBox="0 0 24 24" 
    width={size} 
    height={size} 
    fill="#0095F6" 
    className={`inline-block shrink-0 ${className}`}
  >
    <path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10 10-4.5 10-10S17.5 2 12 2zm-1.9 14.7l-4.2-4.2 1.4-1.4 2.8 2.8 6.8-6.8 1.4 1.4-8.2 8.2z" />
  </svg>
);

export const InstagramApp: React.FC<InstagramAppProps> = ({ artist, onUpdateArtist, onBack }) => {
  // Navigation & view states
  const [profileTab, setProfileTab] = useState<'grid' | 'reels' | 'tagged'>('grid');
  const [selectedPostId, setSelectedPostId] = useState<string | null>(null);
  const [showCommentsModal, setShowCommentsModal] = useState<boolean>(false);
  const [commentsPostId, setCommentsPostId] = useState<string | null>(null);
  const [isFollowing, setIsFollowing] = useState<boolean>(true);
  const [isMuted, setIsMuted] = useState<boolean>(true);
  
  // Likes & interaction state
  const [likedPosts, setLikedPosts] = useState<Set<string>>(new Set());
  const [savedPosts, setSavedPosts] = useState<Set<string>>(new Set());
  const [commentInputText, setCommentInputText] = useState<string>('');
  
  // Creation modals
  const [isCreatingPost, setIsCreatingPost] = useState(false);
  const [isCreatingStory, setIsCreatingStory] = useState(false);
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [viewingStoryIndex, setViewingStoryIndex] = useState<number | null>(null);
  const [selectedHighlight, setSelectedHighlight] = useState<{ name: string; img: string } | null>(null);

  // New post form state
  const [newPostImage, setNewPostImage] = useState('');
  const [newPostCaption, setNewPostCaption] = useState('');
  const [newPostType, setNewPostType] = useState<'Standard' | 'Teaser' | 'Reel'>('Standard');
  const [newTeaserType, setNewTeaserType] = useState<'Artwork' | 'Tracklist' | 'Tour'>('Artwork');
  const [newLinkedProjectId, setNewLinkedProjectId] = useState<string>('');
  const [selectedBrandDealId, setSelectedBrandDealId] = useState<string>('');

  // Profile fields
  const username = useMemo(() => {
    return artist.name.toLowerCase().replace(/[^a-z0-9_]/g, '');
  }, [artist.name]);

  const instaBio = artist.instagramBio || `Artist\nmademoiselle ${artist.name.toLowerCase()}`;
  const instaProfilePic = artist.instagramProfilePic || artist.profilePic || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=500&auto=format&fit=crop&q=80';

  const [editBio, setEditBio] = useState(instaBio);
  const [editPic, setEditPic] = useState(instaProfilePic);

  // Seed default curated aesthetic posts if the artist has none yet
  const defaultAestheticPosts: InstagramPost[] = useMemo(() => {
    const pPic = instaProfilePic;
    const song1 = artist.songs[0]?.title || 'NEW ERA';
    const songCover = artist.songs[0]?.coverArt || pPic;

    return [
      {
        id: 'seed-post-1',
        username: username,
        authorName: artist.name,
        avatar: pPic,
        image: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=900&auto=format&fit=crop&q=80',
        likes: Math.max(1800000, Math.floor((artist.stats.followers || 5000000) * 0.3)),
        caption: 'NOT BAD\n\nA special short film made with my best friends...',
        time: 'January 27',
        isVerified: true,
        postType: 'Standard',
        views: 23900000,
        comments: [
          {
            id: 'c-1',
            username: 'siennaspiro',
            avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
            text: 'Gorgeous',
            time: '7w',
            likes: 18700
          },
          {
            id: 'c-2',
            username: 'jacquemus',
            avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
            text: 'À demain ❤️',
            time: '7w',
            likes: 12000
          },
          {
            id: 'c-3',
            username: 'sophia_laforteza',
            avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80',
            text: 'wow',
            time: '7w',
            likes: 9305
          },
          {
            id: 'c-4',
            username: 'meganskiendiel',
            avatar: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=150&auto=format&fit=crop&q=80',
            text: 'LOVEEEEE',
            time: '7w',
            likes: 5524
          }
        ]
      },
      {
        id: 'seed-post-2',
        username: username,
        authorName: artist.name,
        avatar: pPic,
        image: 'https://images.unsplash.com/photo-1529139574466-a303027c1d8b?w=900&auto=format&fit=crop&q=80',
        likes: Math.max(1400000, Math.floor((artist.stats.followers || 5000000) * 0.25)),
        caption: 'le bonheur',
        time: 'June 30',
        isVerified: true,
        postType: 'Standard',
        views: 830000,
        comments: [
          {
            id: 'c-5',
            username: 'billboard',
            avatar: 'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=150&auto=format&fit=crop&q=80',
            text: 'Visual masterpiece 🔥',
            time: '4w',
            likes: 14200
          }
        ]
      },
      {
        id: 'seed-post-3',
        username: username,
        authorName: artist.name,
        avatar: pPic,
        image: songCover,
        likes: Math.max(920000, Math.floor((artist.stats.followers || 5000000) * 0.18)),
        caption: `moments from the ${song1} visual diary ✨`,
        time: 'May 14',
        isVerified: true,
        postType: 'Standard',
        views: 1200000,
        comments: []
      },
      {
        id: 'seed-post-4',
        username: username,
        authorName: artist.name,
        avatar: pPic,
        image: 'https://images.unsplash.com/photo-1509631179647-0177331693ae?w=900&auto=format&fit=crop&q=80',
        likes: Math.max(760000, Math.floor((artist.stats.followers || 5000000) * 0.15)),
        caption: 'midnight grocery runs 🥤',
        time: 'April 2',
        isVerified: true,
        postType: 'Standard',
        views: 4500000,
        comments: []
      },
      {
        id: 'seed-post-5',
        username: username,
        authorName: artist.name,
        avatar: pPic,
        image: 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=900&auto=format&fit=crop&q=80',
        likes: Math.max(1100000, Math.floor((artist.stats.followers || 5000000) * 0.22)),
        caption: 'backstage at the tonight show 📺⚡',
        time: 'March 18',
        isVerified: true,
        postType: 'Reel',
        views: 18400000,
        comments: []
      },
      {
        id: 'seed-post-6',
        username: username,
        authorName: artist.name,
        avatar: pPic,
        image: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=900&auto=format&fit=crop&q=80',
        likes: Math.max(890000, Math.floor((artist.stats.followers || 5000000) * 0.17)),
        caption: 'fitting day with the family ✨',
        time: 'February 9',
        isVerified: true,
        postType: 'Standard',
        views: 940000,
        comments: []
      }
    ];
  }, [artist, username, instaProfilePic]);

  const allPosts: InstagramPost[] = useMemo(() => {
    const posts = artist.instagramPosts || [];
    if (artist.activeMemberPerspectiveId) {
      return posts.filter(
        (p) =>
          p.memberId === artist.activeMemberPerspectiveId ||
          (p.authorName === artist.name && !p.memberId)
      );
    }
    return posts;
  }, [artist.instagramPosts, artist.activeMemberPerspectiveId, artist.name]);

  const activePostForDetail = useMemo(() => {
    if (!selectedPostId) return null;
    return allPosts.find((p) => p.id === selectedPostId) || allPosts[0] || null;
  }, [selectedPostId, allPosts]);

  const activePostForComments = useMemo(() => {
    const id = commentsPostId || selectedPostId;
    if (!id) return allPosts[0] || null;
    return allPosts.find((p) => p.id === id) || allPosts[0] || null;
  }, [commentsPostId, selectedPostId, allPosts]);

  // Curated Story Highlights matching the screenshot (kr, deu, ch, usa, gha)
  const highlights = useMemo(() => [
    { name: 'k r', img: 'https://images.unsplash.com/photo-1579783902614-a3fb3927b675?w=200&auto=format&fit=crop&q=80' },
    { name: 'd e u', img: 'https://images.unsplash.com/photo-1578925518470-4def7a0f08bb?w=200&auto=format&fit=crop&q=80' },
    { name: 'c h', img: 'https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?w=200&auto=format&fit=crop&q=80' },
    { name: 'u s a', img: 'https://images.unsplash.com/photo-1582561424760-0321d75e81fa?w=200&auto=format&fit=crop&q=80' },
    { name: 'g h a', img: 'https://images.unsplash.com/photo-1579783901586-7880cb4cd974?w=200&auto=format&fit=crop&q=80' },
  ], []);

  const toggleLike = (postId: string) => {
    const newLiked = new Set(likedPosts);
    if (newLiked.has(postId)) newLiked.delete(postId);
    else newLiked.add(postId);
    setLikedPosts(newLiked);
  };

  const toggleSave = (postId: string) => {
    const newSaved = new Set(savedPosts);
    if (newSaved.has(postId)) newSaved.delete(postId);
    else newSaved.add(postId);
    setSavedPosts(newSaved);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>, callback: (url: string) => void) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        callback(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
    e.target.value = '';
  };

  const handleCreatePost = () => {
    if (!newPostImage) return;

    const newPost: InstagramPost = {
      id: `ig-post-${Date.now()}`,
      username: username,
      authorName: artist.name,
      memberId: artist.activeMemberPerspectiveId || undefined,
      avatar: instaProfilePic,
      image: newPostImage,
      likes: Math.floor((artist.stats.instagramFollowers || artist.stats.followers || 5000) * (0.08 + Math.random() * 0.15)),
      caption: newPostCaption || '✨',
      time: 'Just now',
      isVerified: true,
      comments: [],
      postType: newPostType,
      linkedProjectId: newLinkedProjectId || undefined,
      teaserType: newPostType === 'Teaser' ? newTeaserType : undefined,
      views: newPostType === 'Reel' ? Math.floor(Math.random() * 800000 + 100000) : undefined,
    };

    const updatedPosts = [newPost, ...(artist.instagramPosts || [])];
    const followerGain = Math.floor(Math.random() * 2500) + 1200;

    onUpdateArtist({
      ...artist,
      instagramPosts: updatedPosts,
      stats: {
        ...artist.stats,
        instagramFollowers: (artist.stats.instagramFollowers || 0) + followerGain,
        followers: (artist.stats.followers || 0) + followerGain,
      },
    });

    setIsCreatingPost(false);
    setNewPostImage('');
    setNewPostCaption('');
    setSelectedBrandDealId('');
    setNewPostType('Standard');
    setNewLinkedProjectId('');
  };

  const handleSaveProfile = () => {
    onUpdateArtist({
      ...artist,
      instagramBio: editBio,
      instagramProfilePic: editPic,
      profilePic: editPic || artist.profilePic,
    });
    setIsEditingProfile(false);
  };

  const handleAddComment = (textToAdd?: string) => {
    const text = textToAdd || commentInputText;
    if (!text.trim() || !activePostForComments) return;

    const newComment: InstagramComment = {
      id: `comm-${Date.now()}`,
      username: username,
      avatar: instaProfilePic,
      text: text.trim(),
      time: 'Just now',
      likes: 1,
    };

    const updatedComments = [...(activePostForComments.comments || []), newComment];
    const updatedPost = { ...activePostForComments, comments: updatedComments };

    const updatedPostsList = allPosts.map((p) => (p.id === activePostForComments.id ? updatedPost : p));

    onUpdateArtist({
      ...artist,
      instagramPosts: updatedPostsList,
    });

    setCommentInputText('');
  };

  const handleCreateStory = () => {
    if (!newPostImage) return;

    const totalDays = artist.currentYear * 365 + artist.currentMonth * 30 + artist.currentDay;
    const newStory = {
      id: `story-${Date.now()}`,
      authorName: artist.name,
      image: newPostImage,
      dayPosted: totalDays,
      views: 0,
    };

    onUpdateArtist({
      ...artist,
      instagramStories: [...(artist.instagramStories || []), newStory],
    });

    setIsCreatingStory(false);
    setNewPostImage('');
  };

  return (
    <div className="h-full w-full bg-black text-white flex flex-col font-sans overflow-hidden select-none relative max-w-[430px] mx-auto border-x border-zinc-900 shadow-2xl">
      
      {/* Top App Header / Back Bar */}
      <header className="flex items-center justify-between px-4 py-3 border-b border-white/10 shrink-0 bg-black z-30">
        <button 
          onClick={selectedPostId ? () => setSelectedPostId(null) : onBack}
          className="flex items-center text-white active:opacity-60 transition-opacity"
        >
          <ChevronLeft className="w-7 h-7 -ml-1 stroke-[2.2]" />
        </button>

        <div className="flex items-center gap-1.5 cursor-pointer">
          <span className="text-[17px] font-black tracking-tight text-white">{username}</span>
          <VerifiedBadge size={16} />
        </div>

        <div className="flex items-center gap-4">
          <button 
            onClick={() => setIsCreatingPost(true)}
            className="text-white hover:text-zinc-300 active:scale-95 transition-all"
            title="Create Post"
          >
            <Plus className="w-6 h-6 stroke-[2.2]" />
          </button>
          <button 
            onClick={() => setIsEditingProfile(true)}
            className="text-white hover:text-zinc-300 active:scale-95 transition-all"
          >
            <MoreHorizontal className="w-6 h-6" />
          </button>
        </div>
      </header>

      {/* Main Scrollable View */}
      <main className="flex-1 overflow-y-auto no-scrollbar pb-10">
        
        {/* POST DETAIL VIEW (Screenshots 3 & 5) */}
        {selectedPostId && activePostForDetail ? (
          <div className="flex flex-col bg-black min-h-full">
            {/* Post Subheader */}
            <div className="px-4 py-2 border-b border-white/5 flex items-center justify-between text-xs text-zinc-400">
              <div className="flex flex-col">
                <span className="font-bold text-sm text-white">Posts</span>
                <span className="text-[11px] text-zinc-400">{username}</span>
              </div>
              <button 
                onClick={() => setIsFollowing(!isFollowing)}
                className="text-[#0095F6] font-bold text-xs hover:text-blue-400"
              >
                {isFollowing ? 'Following' : 'Follow'}
              </button>
            </div>

            {/* Post Header */}
            <div className="flex items-center justify-between px-3.5 py-3">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full p-[1.5px] bg-gradient-to-tr from-amber-400 via-rose-500 to-purple-600">
                  <div className="w-full h-full rounded-full border border-black overflow-hidden bg-zinc-900">
                    <img 
                      src={activePostForDetail.avatar || instaProfilePic} 
                      className="w-full h-full object-cover" 
                      alt={username} 
                      referrerPolicy="no-referrer"
                    />
                  </div>
                </div>
                <div className="flex flex-col leading-tight">
                  <div className="flex items-center gap-1">
                    <span className="text-sm font-black text-white">{username}</span>
                    <VerifiedBadge size={13} />
                  </div>
                  <div className="flex items-center gap-1 text-[11px] text-zinc-300 mt-0.5">
                    <Music2 className="w-3 h-3 text-zinc-400 inline" />
                    <span className="truncate max-w-[220px]">
                      {artist.name} • {artist.songs[0]?.title || 'Original audio'}
                    </span>
                  </div>
                </div>
              </div>
              <button className="text-zinc-300 hover:text-white p-1">
                <MoreHorizontal className="w-5 h-5" />
              </button>
            </div>

            {/* Post Image with Badges */}
            <div 
              className="relative aspect-[4/5] sm:aspect-square bg-zinc-950 overflow-hidden w-full select-none cursor-pointer"
              onDoubleClick={() => toggleLike(activePostForDetail.id)}
            >
              {isVideoMedia(activePostForDetail.image) ? (
                <video 
                  src={activePostForDetail.image} 
                  className="w-full h-full object-cover" 
                  autoPlay 
                  loop 
                  muted={isMuted} 
                  playsInline 
                />
              ) : (
                <img 
                  src={activePostForDetail.image} 
                  className="w-full h-full object-cover" 
                  alt="Instagram post" 
                  referrerPolicy="no-referrer"
                />
              )}

              {/* Video length badge (Screenshot 5) */}
              <div className="absolute top-3.5 right-3.5 bg-black/60 backdrop-blur-md px-2 py-0.5 rounded-md text-[11px] font-bold text-white tracking-wide">
                2:08
              </div>

              {/* Mute speaker button in bottom right (Screenshot 3 & 5) */}
              <button 
                onClick={(e) => {
                  e.stopPropagation();
                  setIsMuted(!isMuted);
                }}
                className="absolute bottom-3.5 right-3.5 bg-black/60 backdrop-blur-md p-1.5 rounded-full text-white hover:bg-black/80 transition-colors shadow-lg"
              >
                {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>

              {/* Carousel dots at bottom center */}
              <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5">
                <div className="w-1.5 h-1.5 rounded-full bg-[#0095F6]" />
                <div className="w-1.5 h-1.5 rounded-full bg-white/40" />
                <div className="w-1.5 h-1.5 rounded-full bg-white/40" />
              </div>
            </div>

            {/* Actions Bar (Exactly like screenshots 3 & 5) */}
            <div className="flex items-center justify-between px-3.5 py-3 border-b border-white/5">
              <div className="flex items-center gap-5">
                {/* Heart / Like */}
                <button 
                  onClick={() => toggleLike(activePostForDetail.id)}
                  className="flex items-center gap-1.5 text-white active:scale-125 transition-transform"
                >
                  <Heart 
                    className={`w-6 h-6 stroke-[2] ${likedPosts.has(activePostForDetail.id) ? 'fill-[#FE2C55] text-[#FE2C55]' : 'text-white'}`} 
                  />
                  <span className="text-sm font-bold tracking-tight">
                    {formatNumber(activePostForDetail.likes + (likedPosts.has(activePostForDetail.id) ? 1 : 0))}
                  </span>
                </button>

                {/* Comment */}
                <button 
                  onClick={() => {
                    setCommentsPostId(activePostForDetail.id);
                    setShowCommentsModal(true);
                  }}
                  className="flex items-center gap-1.5 text-white hover:opacity-80 transition-opacity"
                >
                  <MessageCircle className="w-6 h-6 stroke-[2] -scale-x-100" />
                  <span className="text-sm font-bold tracking-tight">
                    {formatNumber(activePostForDetail.comments.length ? activePostForDetail.comments.length + 19400 : 19400)}
                  </span>
                </button>

                {/* Repost / Cycle */}
                <button className="flex items-center gap-1.5 text-white hover:opacity-80 transition-opacity">
                  <Repeat2 className="w-6 h-6 stroke-[2]" />
                  <span className="text-sm font-bold tracking-tight">
                    {formatNumber(Math.floor(activePostForDetail.likes * 0.06) || 74300)}
                  </span>
                </button>

                {/* Share / Paper Plane */}
                <button 
                  onClick={() => {
                    setCommentsPostId(activePostForDetail.id);
                    setShowCommentsModal(true);
                  }}
                  className="flex items-center gap-1.5 text-white hover:opacity-80 transition-opacity"
                >
                  <Send className="w-6 h-6 stroke-[2]" />
                  <span className="text-sm font-bold tracking-tight">
                    {formatNumber(Math.floor(activePostForDetail.likes * 0.03) || 58000)}
                  </span>
                </button>
              </div>

              {/* Bookmark */}
              <button 
                onClick={() => toggleSave(activePostForDetail.id)}
                className="text-white hover:opacity-80 transition-opacity"
              >
                <Bookmark 
                  className={`w-6 h-6 stroke-[2] ${savedPosts.has(activePostForDetail.id) ? 'fill-white text-white' : 'text-white'}`} 
                />
              </button>
            </div>

            {/* Social Proof Liked by Bar */}
            <div className="px-3.5 pt-2.5 flex items-center gap-2">
              <div className="flex -space-x-1.5 overflow-hidden">
                <img className="inline-block h-4 w-4 rounded-full ring-1 ring-black object-cover" src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=50&auto=format&fit=crop&q=80" alt="user" />
                <img className="inline-block h-4 w-4 rounded-full ring-1 ring-black object-cover" src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=50&auto=format&fit=crop&q=80" alt="user" />
                <img className="inline-block h-4 w-4 rounded-full ring-1 ring-black object-cover" src="https://images.unsplash.com/photo-1517841905240-472988babdf9?w=50&auto=format&fit=crop&q=80" alt="user" />
              </div>
              <p className="text-xs text-zinc-200">
                Liked by <span className="font-bold text-white">grammys</span> and <span className="font-bold text-white">others</span>
              </p>
            </div>

            {/* Caption & Top Comments */}
            <div className="px-3.5 py-2 space-y-1.5 text-sm">
              <p className="leading-snug">
                <span className="font-black text-white mr-2">{username}</span>
                <span className="text-zinc-100 whitespace-pre-wrap">{activePostForDetail.caption}</span>
              </p>

              {/* Top comments preview (matching screenshot 5) */}
              <div className="pt-2 space-y-1 text-[13px]">
                <div className="flex items-center justify-between">
                  <p>
                    <span className="font-bold text-white mr-2">sophia_laforteza</span>
                    <span className="text-zinc-200">wow</span>
                  </p>
                  <Heart className="w-3.5 h-3.5 text-zinc-500 hover:text-red-500 cursor-pointer" />
                </div>
                <div className="flex items-center justify-between">
                  <p>
                    <span className="font-bold text-white mr-2">meganskiendiel</span>
                    <span className="text-zinc-200">LOVEEEEE</span>
                  </p>
                  <Heart className="w-3.5 h-3.5 text-zinc-500 hover:text-red-500 cursor-pointer" />
                </div>
              </div>

              {/* View comments button */}
              <button 
                onClick={() => {
                  setCommentsPostId(activePostForDetail.id);
                  setShowCommentsModal(true);
                }}
                className="text-xs text-zinc-400 font-medium pt-1 block hover:text-zinc-300"
              >
                View all {activePostForDetail.comments.length ? activePostForDetail.comments.length + 19400 : 19400} comments
              </button>

              <p className="text-[11px] text-zinc-500 uppercase tracking-tight pt-1 font-medium">
                {activePostForDetail.time}
              </p>
            </div>
          </div>
        ) : (
          /* PROFILE VIEW (Screenshots 1 & 4) */
          <div className="flex flex-col bg-black">
            
            {/* Top Profile Header Info */}
            <div className="px-4 pt-4 pb-2">
              <div className="flex items-center justify-between gap-6">
                
                {/* Left Profile Avatar */}
                <div 
                  className="relative cursor-pointer group"
                  onClick={() => {
                    if (artist.instagramStories && artist.instagramStories.length > 0) {
                      setViewingStoryIndex(0);
                    } else {
                      setIsCreatingStory(true);
                    }
                  }}
                >
                  <div className={`w-[86px] h-[86px] rounded-full p-[2.5px] ${
                    artist.instagramStories && artist.instagramStories.length > 0 
                      ? 'bg-gradient-to-tr from-amber-400 via-rose-500 to-purple-600' 
                      : 'bg-zinc-800'
                  }`}>
                    <div className="w-full h-full rounded-full border-2 border-black overflow-hidden bg-zinc-900">
                      <img 
                        src={instaProfilePic} 
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform" 
                        alt="Profile" 
                        referrerPolicy="no-referrer"
                      />
                    </div>
                  </div>
                  {(!artist.instagramStories || artist.instagramStories.length === 0) && (
                    <div className="absolute bottom-0 right-0 bg-[#0095F6] rounded-full border-2 border-black p-0.5 text-white">
                      <Plus className="w-3.5 h-3.5 stroke-[3]" />
                    </div>
                  )}
                </div>

                {/* Right Stats Row: Posts | Followers | 0 Following */}
                <div className="flex-1 flex justify-around items-center text-center">
                  <div className="flex flex-col cursor-pointer">
                    <span className="font-bold text-[17px] text-white tracking-tight">
                      {allPosts.length}
                    </span>
                    <span className="text-[13px] text-zinc-200 font-normal">posts</span>
                  </div>

                  <div className="flex flex-col cursor-pointer">
                    <span className="font-bold text-[17px] text-white tracking-tight">
                      {formatNumber(artist.stats.instagramFollowers ?? artist.stats.followers ?? 0)}
                    </span>
                    <span className="text-[13px] text-zinc-200 font-normal">followers</span>
                  </div>

                  {/* Mandated: EXACTLY 0 FOLLOWING */}
                  <div className="flex flex-col cursor-pointer">
                    <span className="font-bold text-[17px] text-white tracking-tight">0</span>
                    <span className="text-[13px] text-zinc-200 font-normal">following</span>
                  </div>
                </div>
              </div>

              {/* Bio & Details Block */}
              <div className="mt-3.5 space-y-0.5">
                <p className="font-black text-sm text-white tracking-tight">{artist.name}</p>
                <p className="text-xs text-zinc-400 font-medium">Artist</p>
                <p className="text-sm text-zinc-200 whitespace-pre-wrap leading-tight mt-1 font-normal">
                  {instaBio}
                </p>
              </div>

              {/* Social Proof: Followed by billboard, caradelevingne and 20 others */}
              <div className="mt-3.5 flex items-center gap-2 cursor-pointer">
                <div className="flex -space-x-2 overflow-hidden shrink-0">
                  <div className="w-6 h-6 rounded-full bg-zinc-900 border-2 border-black overflow-hidden flex items-center justify-center text-[10px] font-black bg-white text-black">
                    b
                  </div>
                  <img className="inline-block h-6 w-6 rounded-full border-2 border-black object-cover" src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=50&auto=format&fit=crop&q=80" alt="cara" />
                  <img className="inline-block h-6 w-6 rounded-full border-2 border-black object-cover" src="https://images.unsplash.com/photo-1517841905240-472988babdf9?w=50&auto=format&fit=crop&q=80" alt="mutual" />
                </div>
                <p className="text-xs text-zinc-300 leading-tight">
                  Followed by <span className="font-bold text-white">billboard</span>, <span className="font-bold text-white">caradelevingne</span> and <span className="font-bold text-white">20 others</span>
                </p>
              </div>

              {/* Action Buttons (Follow | Message | +) */}
              <div className="mt-4 flex items-center gap-2">
                <button 
                  onClick={() => setIsFollowing(!isFollowing)}
                  className={`flex-1 h-9 rounded-lg font-bold text-sm transition-all flex items-center justify-center ${
                    isFollowing 
                      ? 'bg-[#0095F6] hover:bg-[#1877F2] text-white shadow-md' 
                      : 'bg-[#262626] hover:bg-[#333] text-white'
                  }`}
                >
                  {isFollowing ? 'Follow' : 'Following'}
                </button>

                <button 
                  onClick={() => {
                    setCommentsPostId(allPosts[0]?.id || null);
                    setShowCommentsModal(true);
                  }}
                  className="flex-1 h-9 bg-[#262626] hover:bg-[#333] text-white rounded-lg font-bold text-sm transition-colors flex items-center justify-center"
                >
                  Message
                </button>

                <button 
                  onClick={() => setIsEditingProfile(true)}
                  className="w-10 h-9 bg-[#262626] hover:bg-[#333] text-white rounded-lg flex items-center justify-center transition-colors shrink-0"
                  title="Edit Profile"
                >
                  <UserPlus className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Story Highlights (kr, deu, ch, usa, gha) */}
            <div className="mt-4 px-4 flex gap-4 overflow-x-auto no-scrollbar pb-3 border-b border-white/5">
              {highlights.map((item, idx) => (
                <div 
                  key={idx}
                  onClick={() => setSelectedHighlight(item)}
                  className="flex flex-col items-center gap-1.5 shrink-0 cursor-pointer group"
                >
                  <div className="w-[62px] h-[62px] rounded-full p-[2px] border border-zinc-700/80 group-hover:border-white transition-colors bg-black">
                    <div className="w-full h-full rounded-full overflow-hidden bg-zinc-900">
                      <img 
                        src={item.img} 
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300" 
                        alt={item.name} 
                      />
                    </div>
                  </div>
                  <span className="text-xs text-zinc-300 font-medium tracking-widest">{item.name}</span>
                </div>
              ))}
            </div>

            {/* Grid Tabs: Grid | Reels | Tagged */}
            <div className="flex items-center border-b border-white/10">
              <button 
                onClick={() => setProfileTab('grid')}
                className={`flex-1 py-3 flex justify-center relative transition-colors ${
                  profileTab === 'grid' ? 'text-white' : 'text-zinc-500 hover:text-zinc-300'
                }`}
              >
                <Grid className="w-6 h-6 stroke-[1.8]" />
                {profileTab === 'grid' && (
                  <div className="absolute bottom-0 left-0 right-0 h-[1.5px] bg-white" />
                )}
              </button>

              <button 
                onClick={() => setProfileTab('reels')}
                className={`flex-1 py-3 flex justify-center relative transition-colors ${
                  profileTab === 'reels' ? 'text-white' : 'text-zinc-500 hover:text-zinc-300'
                }`}
              >
                {/* Reels Icon */}
                <div className="w-6 h-6 border-2 border-current rounded-md flex items-center justify-center p-0.5">
                  <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                </div>
                {profileTab === 'reels' && (
                  <div className="absolute bottom-0 left-0 right-0 h-[1.5px] bg-white" />
                )}
              </button>

              <button 
                onClick={() => setProfileTab('tagged')}
                className={`flex-1 py-3 flex justify-center relative transition-colors ${
                  profileTab === 'tagged' ? 'text-white' : 'text-zinc-500 hover:text-zinc-300'
                }`}
              >
                <div className="w-6 h-6 border-2 border-current rounded-md flex flex-col items-center justify-center p-0.5">
                  <div className="w-2 h-2 rounded-full border border-current mb-0.5" />
                  <div className="w-3.5 h-1.5 rounded-t-full border border-current" />
                </div>
                {profileTab === 'tagged' && (
                  <div className="absolute bottom-0 left-0 right-0 h-[1.5px] bg-white" />
                )}
              </button>
            </div>

            {/* Grid Items Display */}
            {profileTab === 'grid' && (
              allPosts.length === 0 ? (
                <div className="py-20 text-center space-y-3 px-4">
                  <div className="w-14 h-14 rounded-full border-2 border-zinc-700 flex items-center justify-center mx-auto text-zinc-400">
                    <Camera className="w-7 h-7" />
                  </div>
                  <p className="text-base font-bold text-white">No Posts Yet</p>
                  <p className="text-xs text-zinc-500 max-w-xs mx-auto">
                    When you share photos or teasers, they will appear here on your profile.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-0.5 bg-black">
                  {allPosts.map((post, idx) => (
                    <div 
                      key={post.id}
                      onClick={() => setSelectedPostId(post.id)}
                      className="relative aspect-square bg-zinc-900 cursor-pointer overflow-hidden group select-none"
                    >
                      {isVideoMedia(post.image) ? (
                        <video 
                          src={post.image} 
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" 
                          muted 
                          playsInline 
                        />
                      ) : (
                        <img 
                          src={post.image} 
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" 
                          alt="Thumbnail" 
                          referrerPolicy="no-referrer"
                        />
                      )}

                      {/* Top right icon: Pin for 1st post, Layers/Carousel for others */}
                      {idx === 0 ? (
                        <div className="absolute top-2 right-2 text-white drop-shadow-md">
                          <Pin className="w-4 h-4 fill-white -rotate-45" />
                        </div>
                      ) : idx % 2 === 1 ? (
                        <div className="absolute top-2 right-2 text-white drop-shadow-md">
                          <Layers className="w-4 h-4 fill-white/80" />
                        </div>
                      ) : null}

                      {/* Hover Engagement Overlay */}
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3 text-white font-bold text-xs">
                        <div className="flex items-center gap-1">
                          <Heart className="w-4 h-4 fill-white" />
                          <span>{formatNumber(post.likes)}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <MessageCircle className="w-4 h-4 fill-white" />
                          <span>{formatNumber(post.comments.length || 24)}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )
            )}

            {/* Reels Tab Display (Screenshot 1) */}
            {profileTab === 'reels' && (
              allPosts.length === 0 ? (
                <div className="py-20 text-center space-y-3 px-4">
                  <div className="w-14 h-14 rounded-full border-2 border-zinc-700 flex items-center justify-center mx-auto text-zinc-400">
                    <Play className="w-7 h-7 ml-0.5" />
                  </div>
                  <p className="text-base font-bold text-white">No Reels Yet</p>
                  <p className="text-xs text-zinc-500 max-w-xs mx-auto">
                    Reels you create will appear here.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-0.5 bg-black">
                  {allPosts.map((post, idx) => (
                    <div 
                      key={post.id}
                      onClick={() => setSelectedPostId(post.id)}
                      className="relative aspect-[9/16] bg-zinc-900 cursor-pointer overflow-hidden group select-none"
                    >
                      {isVideoMedia(post.image) ? (
                        <video 
                          src={post.image} 
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" 
                          muted 
                          playsInline 
                        />
                      ) : (
                        <img 
                          src={post.image} 
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" 
                          alt="Reel Thumbnail" 
                          referrerPolicy="no-referrer"
                        />
                      )}
                      
                      {/* View count in bottom left */}
                      <div className="absolute bottom-2 left-2 flex items-center gap-1 text-white text-[12px] font-black drop-shadow-md">
                        <Play className="w-3.5 h-3.5 fill-white" />
                        <span>{formatNumber(post.views || (idx === 0 ? 23900000 : idx === 1 ? 830000 : 1400000))}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )
            )}

            {/* Tagged Tab */}
            {profileTab === 'tagged' && (
              <div className="py-20 text-center text-zinc-500 space-y-2">
                <div className="w-16 h-16 rounded-full border-2 border-zinc-700 mx-auto flex items-center justify-center text-zinc-400">
                  <UserPlus className="w-8 h-8" />
                </div>
                <p className="text-base font-bold text-white">Photos and videos of you</p>
                <p className="text-xs text-zinc-400 max-w-xs mx-auto">
                  When people tag you in photos and videos, they'll appear here.
                </p>
              </div>
            )}

          </div>
        )}
      </main>

      {/* COMMENTS MODAL DRAWER (Screenshot 2) */}
      <AnimatePresence>
        {showCommentsModal && activePostForComments && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[150] bg-black/70 backdrop-blur-xs flex flex-col justify-end max-w-[430px] mx-auto"
            onClick={() => setShowCommentsModal(false)}
          >
            <motion.div 
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 300 }}
              className="bg-[#121212] border-t border-zinc-800 rounded-t-[24px] max-h-[85vh] h-[650px] flex flex-col overflow-hidden text-white"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Drag Handle Bar */}
              <div className="w-10 h-1 bg-zinc-600 rounded-full mx-auto my-3 shrink-0" />

              {/* Header */}
              <div className="px-4 pb-3 border-b border-white/10 flex items-center justify-between shrink-0">
                <div className="w-6" />
                <h3 className="font-bold text-[15px] text-white">Comments</h3>
                <button className="text-zinc-400 hover:text-white">
                  <Send className="w-5 h-5 -rotate-12" />
                </button>
              </div>

              {/* Comments List */}
              <div className="flex-1 overflow-y-auto px-4 py-3 space-y-5 no-scrollbar">
                
                {/* Comment 1 (Sienna Spiro from Screenshot 2) */}
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 flex-1">
                      <div className="w-9 h-9 rounded-full p-[1.5px] bg-gradient-to-tr from-amber-400 via-rose-500 to-purple-600 shrink-0">
                        <img 
                          src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80" 
                          className="w-full h-full rounded-full object-cover border border-black" 
                          alt="siennaspiro" 
                        />
                      </div>
                      <div className="flex-1 space-y-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-bold text-[13px] text-white">siennaspiro</span>
                          <VerifiedBadge size={12} />
                          <span className="text-xs text-zinc-500 font-normal">7w</span>
                          <span className="text-xs text-rose-400 font-bold flex items-center gap-0.5">
                            ❤️ by author
                          </span>
                        </div>
                        <p className="text-[13px] text-zinc-100 font-normal">Gorgeous</p>
                        <div className="flex items-center gap-4 text-xs text-zinc-400 pt-0.5 font-bold">
                          <button className="hover:text-zinc-200">Reply</button>
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-col items-center gap-1 shrink-0 pt-1">
                      <Heart className="w-4 h-4 text-zinc-400 hover:text-rose-500 cursor-pointer" />
                      <span className="text-[11px] text-zinc-400 font-medium">18.7K</span>
                    </div>
                  </div>

                  {/* Author Nested Reply (Screenshot 2) */}
                  <div className="ml-12 pl-3 border-l border-zinc-800 space-y-2">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-2.5 flex-1">
                        <div className="w-7 h-7 rounded-full overflow-hidden bg-zinc-800 shrink-0">
                          <img src={instaProfilePic} className="w-full h-full object-cover" alt="author" />
                        </div>
                        <div className="flex-1 space-y-0.5">
                          <div className="flex items-center gap-1 flex-wrap">
                            <span className="font-bold text-xs text-white">{username}</span>
                            <VerifiedBadge size={11} />
                            <span className="text-[11px] text-zinc-500">7w</span>
                            <span className="text-[11px] text-zinc-400 font-semibold">• Author</span>
                          </div>
                          <p className="text-xs text-zinc-200">
                            <span className="text-[#0095F6] font-medium mr-1">@siennaspiro</span>
                            you miss lady
                          </p>
                          <button className="text-[11px] text-zinc-400 font-bold hover:text-zinc-200 pt-0.5">
                            Reply
                          </button>
                        </div>
                      </div>
                      <div className="flex flex-col items-center gap-0.5 shrink-0 pt-0.5">
                        <Heart className="w-3.5 h-3.5 text-zinc-500 hover:text-rose-500 cursor-pointer" />
                        <span className="text-[10px] text-zinc-500 font-medium">9,305</span>
                      </div>
                    </div>
                    <p className="text-xs text-zinc-500 font-bold cursor-pointer hover:text-zinc-300">
                      View 55 more replies
                    </p>
                  </div>
                </div>

                {/* Comment 2 (Jacquemus from Screenshot 2) */}
                <div className="space-y-3 pt-2">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 flex-1">
                      <div className="w-9 h-9 rounded-full p-[1.5px] bg-gradient-to-tr from-amber-400 via-rose-500 to-purple-600 shrink-0">
                        <div className="w-full h-full rounded-full bg-white text-black font-black text-[9px] flex items-center justify-center uppercase tracking-tighter border border-black">
                          jacquemus
                        </div>
                      </div>
                      <div className="flex-1 space-y-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-bold text-[13px] text-white">jacquemus</span>
                          <VerifiedBadge size={12} />
                          <span className="text-xs text-zinc-500 font-normal">7w</span>
                          <span className="text-xs text-rose-400 font-bold flex items-center gap-0.5">
                            ❤️ by author
                          </span>
                        </div>
                        <p className="text-[13px] text-zinc-100 font-normal">À demain ❤️</p>
                        <div className="flex items-center gap-4 text-xs text-zinc-400 pt-0.5 font-bold">
                          <button className="hover:text-zinc-200">Reply</button>
                          <button className="hover:text-zinc-200">See translation</button>
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-col items-center gap-1 shrink-0 pt-1">
                      <Heart className="w-4 h-4 text-zinc-400 hover:text-rose-500 cursor-pointer" />
                      <span className="text-[11px] text-zinc-400 font-medium">12K</span>
                    </div>
                  </div>

                  {/* Author Reply 2 */}
                  <div className="ml-12 pl-3 border-l border-zinc-800 space-y-2">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-2.5 flex-1">
                        <div className="w-7 h-7 rounded-full overflow-hidden bg-zinc-800 shrink-0">
                          <img src={instaProfilePic} className="w-full h-full object-cover" alt="author" />
                        </div>
                        <div className="flex-1 space-y-0.5">
                          <div className="flex items-center gap-1 flex-wrap">
                            <span className="font-bold text-xs text-white">{username}</span>
                            <VerifiedBadge size={11} />
                            <span className="text-[11px] text-zinc-500">7w</span>
                            <span className="text-[11px] text-zinc-400 font-semibold">• Author</span>
                          </div>
                          <p className="text-xs text-zinc-200">
                            <span className="text-[#0095F6] font-medium mr-1">@jacquemus</span>
                            trop hâte !!
                          </p>
                          <button className="text-[11px] text-zinc-400 font-bold hover:text-zinc-200 pt-0.5">
                            Reply
                          </button>
                        </div>
                      </div>
                      <div className="flex flex-col items-center gap-0.5 shrink-0 pt-0.5">
                        <Heart className="w-3.5 h-3.5 text-zinc-500 hover:text-rose-500 cursor-pointer" />
                        <span className="text-[10px] text-zinc-500 font-medium">5,524</span>
                      </div>
                    </div>
                    <p className="text-xs text-zinc-500 font-bold cursor-pointer hover:text-zinc-300">
                      View 37 more replies
                    </p>
                  </div>
                </div>

                {/* Additional user comments */}
                {activePostForComments.comments.map((comment) => (
                  <div key={comment.id} className="flex items-start justify-between gap-3 pt-2">
                    <div className="flex items-start gap-3 flex-1">
                      <div className="w-9 h-9 rounded-full overflow-hidden bg-zinc-800 shrink-0">
                        <img src={comment.avatar || instaProfilePic} className="w-full h-full object-cover" alt={comment.username} />
                      </div>
                      <div className="flex-1 space-y-1">
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-[13px] text-white">{comment.username}</span>
                          <span className="text-xs text-zinc-500 font-normal">{comment.time}</span>
                        </div>
                        <p className="text-[13px] text-zinc-100">{comment.text}</p>
                        <div className="flex items-center gap-4 text-xs text-zinc-400 font-bold">
                          <button>Reply</button>
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-col items-center gap-1 shrink-0 pt-1">
                      <Heart className="w-4 h-4 text-zinc-400 hover:text-rose-500 cursor-pointer" />
                      <span className="text-[11px] text-zinc-400 font-medium">{comment.likes || 1}</span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Bottom Quick Emoji Reactions Row (Screenshot 2) */}
              <div className="px-4 py-2 border-t border-white/10 bg-[#121212] flex justify-between items-center text-xl shrink-0">
                {['❤️', '😭', '🔥', '👑', '✨', '😍', '💗', '💛'].map((emoji) => (
                  <button 
                    key={emoji}
                    onClick={() => handleAddComment(emoji)}
                    className="hover:scale-125 active:scale-95 transition-transform p-1"
                  >
                    {emoji}
                  </button>
                ))}
              </div>

              {/* Comment Input Field (Screenshot 2) */}
              <div className="p-3 bg-black border-t border-white/10 flex items-center gap-3 shrink-0">
                <div className="w-8 h-8 rounded-full overflow-hidden bg-zinc-800 shrink-0">
                  <img src={instaProfilePic} className="w-full h-full object-cover" alt="me" />
                </div>
                <div className="flex-1 bg-zinc-900 rounded-full px-4 py-2 flex items-center justify-between border border-zinc-800">
                  <input 
                    type="text" 
                    value={commentInputText}
                    onChange={(e) => setCommentInputText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleAddComment();
                    }}
                    placeholder="Join the conversation..." 
                    className="bg-transparent text-sm text-white placeholder:text-zinc-500 outline-none w-full mr-2"
                  />
                  <span className="text-[10px] font-black bg-zinc-800 text-zinc-400 px-1.5 py-0.5 rounded uppercase border border-zinc-700 tracking-wider">
                    GIF
                  </span>
                </div>
                <button 
                  onClick={() => handleAddComment()}
                  disabled={!commentInputText.trim()}
                  className="text-[#0095F6] font-bold text-sm disabled:opacity-30 disabled:hover:text-[#0095F6] hover:text-blue-400 transition-colors shrink-0"
                >
                  Post
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* CREATE POST MODAL */}
      <AnimatePresence>
        {isCreatingPost && (
          <motion.div 
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 220 }}
            className="fixed inset-0 z-[200] bg-black flex flex-col max-w-[430px] mx-auto"
          >
            <header className="flex items-center justify-between px-4 py-3 border-b border-white/10 shrink-0 bg-black">
              <button onClick={() => setIsCreatingPost(false)} className="text-white">
                <X className="w-6 h-6" />
              </button>
              <span className="font-black text-base text-white">New Post</span>
              <button 
                onClick={handleCreatePost}
                disabled={!newPostImage}
                className="font-bold text-[#0095F6] text-sm disabled:opacity-30"
              >
                Share
              </button>
            </header>

            <div className="flex-1 overflow-y-auto p-4 space-y-6">
              <div className="flex gap-4 items-start">
                <div className="w-24 h-24 bg-zinc-900 rounded-xl overflow-hidden shrink-0 border border-zinc-800 relative">
                  {newPostImage ? (
                    isVideoMedia(newPostImage) ? (
                      <video src={newPostImage} className="w-full h-full object-cover" autoPlay loop muted playsInline />
                    ) : (
                      <img src={newPostImage} className="w-full h-full object-cover" alt="Preview" />
                    )
                  ) : (
                    <label className="w-full h-full flex flex-col items-center justify-center cursor-pointer hover:bg-zinc-800 transition-colors">
                      <ImageIcon className="w-8 h-8 text-zinc-600" />
                      <span className="text-[10px] text-zinc-500 mt-1 font-bold">Select Media</span>
                      <input 
                        type="file" 
                        className="hidden" 
                        accept="image/*,video/*,video/mp4,video/webm"
                        onChange={(e) => handleFileUpload(e, setNewPostImage)}
                      />
                    </label>
                  )}
                  {newPostImage && (
                    <button 
                      onClick={() => setNewPostImage('')}
                      className="absolute top-1 right-1 bg-black/70 rounded-full p-1 text-white"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <textarea 
                  placeholder="Write a caption..."
                  value={newPostCaption}
                  onChange={(e) => setNewPostCaption(e.target.value)}
                  className="flex-1 bg-transparent border-none outline-none resize-none text-sm text-white placeholder:text-zinc-600 h-24 pt-1"
                />
              </div>

              {/* Post Type Selector */}
              <div className="space-y-2">
                <label className="text-xs font-black text-zinc-400 uppercase tracking-widest">
                  Post Format
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(['Standard', 'Teaser', 'Reel'] as const).map((type) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setNewPostType(type)}
                      className={`py-2.5 rounded-xl text-xs font-black transition-all ${
                        newPostType === type 
                          ? 'bg-[#0095F6] text-white shadow-md' 
                          : 'bg-zinc-900 text-zinc-400 hover:bg-zinc-800'
                      }`}
                    >
                      {type}
                    </button>
                  ))}
                </div>
              </div>

              {/* Upload image button */}
              <label className="w-full bg-zinc-900 border border-zinc-800 rounded-xl p-3.5 flex items-center justify-between cursor-pointer hover:bg-zinc-800 transition-colors">
                <span className="text-sm text-zinc-300 font-medium">
                  {newPostImage ? (isVideoMedia(newPostImage) ? 'Video Attached' : 'Photo Attached') : 'Choose photo or video from device'}
                </span>
                <Camera className="w-5 h-5 text-zinc-400" />
                <input 
                  type="file" 
                  className="hidden" 
                  accept="image/*,video/*,video/mp4,video/webm"
                  onChange={(e) => handleFileUpload(e, setNewPostImage)}
                />
              </label>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* EDIT PROFILE MODAL */}
      <AnimatePresence>
        {isEditingProfile && (
          <motion.div 
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 220 }}
            className="fixed inset-0 z-[200] bg-black flex flex-col max-w-[430px] mx-auto"
          >
            <header className="flex items-center justify-between px-4 py-3 border-b border-white/10 shrink-0 bg-black">
              <button onClick={() => setIsEditingProfile(false)} className="text-white text-sm font-semibold">
                Cancel
              </button>
              <span className="font-black text-base text-white">Edit profile</span>
              <button onClick={handleSaveProfile} className="font-bold text-[#0095F6] text-sm">
                Done
              </button>
            </header>

            <div className="flex-1 overflow-y-auto p-5 space-y-6">
              <div className="flex flex-col items-center gap-3">
                <div className="w-24 h-24 rounded-full overflow-hidden bg-zinc-900 border border-zinc-800 relative">
                  <img src={editPic} className="w-full h-full object-cover" alt="Profile" />
                </div>
                <label className="text-sm font-bold text-[#0095F6] cursor-pointer hover:text-blue-400">
                  Change profile photo
                  <input 
                    type="file" 
                    className="hidden" 
                    accept="image/*"
                    onChange={(e) => handleFileUpload(e, setEditPic)}
                  />
                </label>
              </div>

              <div className="space-y-4 pt-2">
                <div className="border-b border-zinc-800 pb-2">
                  <label className="text-[11px] font-bold text-zinc-500 uppercase">Name</label>
                  <p className="text-sm font-semibold text-white mt-0.5">{artist.name}</p>
                </div>
                <div className="border-b border-zinc-800 pb-2">
                  <label className="text-[11px] font-bold text-zinc-500 uppercase">Username</label>
                  <p className="text-sm font-semibold text-white mt-0.5">{username}</p>
                </div>
                <div className="border-b border-zinc-800 pb-2">
                  <label className="text-[11px] font-bold text-zinc-500 uppercase">Bio</label>
                  <textarea 
                    value={editBio}
                    onChange={(e) => setEditBio(e.target.value)}
                    className="w-full bg-transparent text-sm text-white outline-none mt-1 resize-none h-20"
                  />
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* STORY VIEWER MODAL */}
      <AnimatePresence>
        {viewingStoryIndex !== null && artist.instagramStories && artist.instagramStories[viewingStoryIndex] && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="fixed inset-0 z-[250] bg-black flex flex-col max-w-[430px] mx-auto"
          >
            {/* Story progress bar */}
            <div className="absolute top-3 left-3 right-3 flex gap-1 z-20">
              {artist.instagramStories.map((_, idx) => (
                <div key={idx} className="h-0.5 flex-1 bg-white/30 rounded-full overflow-hidden">
                  <div className={`h-full bg-white ${idx <= viewingStoryIndex ? 'w-full' : 'w-0'}`} />
                </div>
              ))}
            </div>

            {/* Story Header */}
            <div className="absolute top-6 left-4 right-4 flex items-center justify-between z-20">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full overflow-hidden bg-zinc-800 border border-white/20">
                  <img src={instaProfilePic} className="w-full h-full object-cover" alt="story" />
                </div>
                <span className="font-bold text-xs text-white drop-shadow-md">{username}</span>
                <VerifiedBadge size={12} />
                <span className="text-xs text-white/70">12h</span>
              </div>
              <button onClick={() => setViewingStoryIndex(null)} className="text-white drop-shadow-md">
                <X className="w-6 h-6" />
              </button>
            </div>

            {/* Story Image */}
            <div 
              className="w-full h-full relative cursor-pointer"
              onClick={() => setViewingStoryIndex(null)}
            >
              <img 
                src={artist.instagramStories[viewingStoryIndex].image} 
                className="w-full h-full object-cover" 
                alt="Story" 
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* HIGHLIGHT VIEWER MODAL */}
      <AnimatePresence>
        {selectedHighlight && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[250] bg-black flex flex-col max-w-[430px] mx-auto"
          >
            <div className="absolute top-6 left-4 right-4 flex items-center justify-between z-20">
              <div className="flex items-center gap-2">
                <span className="font-black text-sm text-white drop-shadow-md tracking-widest uppercase">
                  {selectedHighlight.name}
                </span>
              </div>
              <button onClick={() => setSelectedHighlight(null)} className="text-white drop-shadow-md">
                <X className="w-6 h-6" />
              </button>
            </div>
            <div 
              className="w-full h-full relative cursor-pointer"
              onClick={() => setSelectedHighlight(null)}
            >
              <img 
                src={selectedHighlight.img} 
                className="w-full h-full object-cover" 
                alt={selectedHighlight.name} 
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* UPLOAD STORY MODAL */}
      <AnimatePresence>
        {isCreatingStory && (
          <motion.div 
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 220 }}
            className="fixed inset-0 z-[200] bg-black flex flex-col max-w-[430px] mx-auto"
          >
            <header className="flex items-center justify-between px-4 py-3 border-b border-white/10 shrink-0 bg-black">
              <button onClick={() => setIsCreatingStory(false)} className="text-white">
                <X className="w-6 h-6" />
              </button>
              <span className="font-black text-base text-white">Add to story</span>
              <button 
                onClick={handleCreateStory}
                disabled={!newPostImage}
                className="font-bold text-[#0095F6] text-sm disabled:opacity-30"
              >
                Share
              </button>
            </header>

            <div className="flex-1 p-5 flex flex-col items-center justify-center">
              <div className="aspect-[9/16] w-full max-w-[300px] bg-zinc-900 rounded-2xl overflow-hidden border border-zinc-800 relative">
                {newPostImage ? (
                  <img src={newPostImage} className="w-full h-full object-cover" alt="Story preview" />
                ) : (
                  <label className="w-full h-full flex flex-col items-center justify-center cursor-pointer hover:bg-zinc-800 transition-colors">
                    <Camera className="w-10 h-10 text-zinc-600 mb-2" />
                    <span className="text-xs text-zinc-400 font-bold">Select Story Image</span>
                    <input 
                      type="file" 
                      className="hidden" 
                      accept="image/*"
                      onChange={(e) => handleFileUpload(e, setNewPostImage)}
                    />
                  </label>
                )}
                {newPostImage && (
                  <button 
                    onClick={() => setNewPostImage('')}
                    className="absolute top-2 right-2 bg-black/60 rounded-full p-1.5 text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
};

export default InstagramApp;
