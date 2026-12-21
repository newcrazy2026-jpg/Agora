import React, { useState, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArtistProfile, MerchItem, ReleaseType, Song } from '../types';
import { 
  ShoppingBag, 
  Sparkles, 
  ArrowLeft, 
  Filter, 
  Plus, 
  Package, 
  TrendingUp, 
  Flame, 
  Lock, 
  Unlock, 
  Truck, 
  ShieldCheck, 
  Award, 
  Disc, 
  Upload, 
  RefreshCw, 
  Layers, 
  ChevronRight,
  Radio,
  CheckCircle2,
  DollarSign
} from 'lucide-react';
import { MerchMockup } from './merch/MerchMockup';
import { CartDrawer, CartLineItem } from './merch/CartDrawer';
import { ProductDetailModal } from './merch/ProductDetailModal';
import { VipVaultModal } from './merch/VipVaultModal';
import { MERCH_STORE_TEMPLATES, COLORWAY_PRESETS, MerchTemplatePreset } from './merch/MerchTemplates';
import { POP_BASE_AVATAR } from '../constants';

interface MerchStoreAppProps {
  artist: ArtistProfile;
  onUpdateArtist: (updated: ArtistProfile) => void;
  onBack: () => void;
  addNotification?: (title: string, message: string, type: string) => void;
}

export const MerchStoreApp: React.FC<MerchStoreAppProps> = ({
  artist,
  onUpdateArtist,
  onBack,
  addNotification
}) => {
  const [activeTab, setActiveTab] = useState<'Shop' | 'Studio' | 'Inventory'>('Shop');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  
  // Modals and Drawer State
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [cart, setCart] = useState<CartLineItem[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<MerchItem | null>(null);
  const [isVipModalOpen, setIsVipModalOpen] = useState(false);
  const [isVipUnlocked, setIsVipUnlocked] = useState(false);

  // Studio Creation State
  const [selectedTemplate, setSelectedTemplate] = useState<MerchTemplatePreset>(MERCH_STORE_TEMPLATES[0]);
  const [customName, setCustomName] = useState<string>('');
  const [customRetailPrice, setCustomRetailPrice] = useState<number>(48);
  const [selectedColor, setSelectedColor] = useState(COLORWAY_PRESETS[0]);
  const [initialStockOrder, setInitialStockOrder] = useState<number>(500);
  const [linkedProjectId, setLinkedProjectId] = useState<string>('');
  const [targetRegion, setTargetRegion] = useState<'Global' | 'USA' | 'UK'>('Global');
  const [isFlashSale, setIsFlashSale] = useState<boolean>(false);
  const [isNumbered, setIsNumbered] = useState<boolean>(false);
  const [isVipLockedItem, setIsVipLockedItem] = useState<boolean>(false);
  const [designGraphic, setDesignGraphic] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  const designInputRef = useRef<HTMLInputElement>(null);
  const bannerInputRef = useRef<HTMLInputElement>(null);

  // Derive unique album projects
  const uniqueAlbumProjects = useMemo(() => {
    const map = new Map<string, Song[]>();
    (artist.songs || []).forEach(s => {
      if (s.projectTitle) {
        if (!map.has(s.projectTitle)) map.set(s.projectTitle, []);
        map.get(s.projectTitle)?.push(s);
      }
    });
    return Array.from(map.entries()).map(([title, songs]) => ({
      title,
      songs,
      isAlbum: songs.some(s => 
        s.releaseType === ReleaseType.ALBUM || 
        s.releaseType === ReleaseType.EP || 
        s.releaseType === ReleaseType.DELUXE || 
        s.releaseType === ReleaseType.RE_UP || 
        s.releaseType === ReleaseType.MIXTAPE || 
        s.releaseType === ReleaseType.LIVE_ALBUM || 
        s.releaseType === ReleaseType.COMPILATION || 
        s.releaseType === ReleaseType.COLLAB_ALBUM
      )
    }));
  }, [artist.songs]);

  // Derive latest album or song for default hero era
  const currentProject = useMemo(() => {
    const albums = (artist.songs || []).filter(s => 
      s.releaseType === ReleaseType.ALBUM || 
      s.releaseType === ReleaseType.EP || 
      s.releaseType === ReleaseType.DELUXE
    );
    if (albums.length > 0) {
      return albums[albums.length - 1];
    }
    return artist.songs && artist.songs.length > 0 ? artist.songs[artist.songs.length - 1] : null;
  }, [artist.songs]);

  // Merge default templates with user artist.merch if empty so storefront is immediately populated
  const displayItems = useMemo(() => {
    let items = [...(artist.merch || [])];
    
    // If player hasn't created merch yet, seed store with authentic initial era drops
    if (items.length === 0 && currentProject) {
      const defaultSeedItems: MerchItem[] = MERCH_STORE_TEMPLATES.slice(0, 8).map((tpl, idx) => ({
        id: `seed-merch-${idx}-${Date.now()}`,
        name: `${currentProject.projectTitle || currentProject.title} — ${tpl.name}`,
        type: tpl.type,
        category: tpl.category,
        projectId: currentProject.projectTitle || currentProject.id,
        price: tpl.retailPrice,
        costPerUnit: tpl.baseCost,
        color: tpl.vinylVariantColor || '#18181b',
        status: 'Active',
        stock: 350 + (idx * 150),
        totalStockPurchased: 500 + (idx * 200),
        unitsSold: 120 + (idx * 65),
        totalRevenue: (120 + (idx * 65)) * tpl.retailPrice,
        productImage: currentProject.coverArt || tpl.image,
        backProductImage: tpl.backImage || null,
        releaseDate: { day: artist.currentDay, month: artist.currentMonth, year: artist.currentYear },
        targetRegion: tpl.isUkExclusivePreset ? 'UK' : 'Global',
        formatVariant: tpl.name.includes('Vinyl') ? 'Collector Edition' : tpl.name.includes('CD') ? 'Maxi-Single' : 'Tour Exclusive',
        editionNumbering: tpl.isNumberedDefault || false,
        totalNumberedCap: tpl.isNumberedDefault ? 3000 : undefined,
        flashSaleHoursLeft: tpl.isFlashSaleDefault ? 48 : undefined,
        description: tpl.description,
        fabricDetails: tpl.fabricDetails,
        vinylVariantColor: tpl.vinylVariantColor,
        isBundle: tpl.isBundle,
        bundleIncludesAlbum: tpl.bundleIncludesAlbum,
        isVipLocked: tpl.isVipLocked
      }));
      return defaultSeedItems;
    }

    return items;
  }, [artist.merch, currentProject, artist.currentDay, artist.currentMonth, artist.currentYear]);

  // Filter items by category
  const filteredItems = useMemo(() => {
    return displayItems.filter(item => {
      if (selectedCategory === 'All') return true;
      if (selectedCategory === 'Music') return item.type === 'Vinyl' || item.type === 'CD' || item.type === 'Cassingle';
      if (selectedCategory === 'Apparel') return item.type === 'Tee' || item.type === 'Hoodie' || item.type === 'Outerwear' || item.type === 'Apparel';
      if (selectedCategory === 'Accessories') return item.type === 'Hat' || item.type === 'Poster' || item.type === 'Accessory';
      if (selectedCategory === 'Limited Drops') return item.isVipLocked || (item.flashSaleHoursLeft && item.flashSaleHoursLeft > 0) || item.editionNumbering;
      if (selectedCategory === 'Bundles') return item.isBundle || item.category === 'Bundles';
      return true;
    });
  }, [displayItems, selectedCategory]);

  // Cart operations
  const handleAddToCart = (item: MerchItem, quantity: number, size?: string, variant?: string) => {
    setCart(prev => {
      const existingIdx = prev.findIndex(l => l.item.id === item.id && l.selectedSize === size);
      if (existingIdx > -1) {
        const next = [...prev];
        next[existingIdx].quantity += quantity;
        return next;
      }
      return [...prev, {
        cartId: `${item.id}-${size || 'std'}-${Date.now()}`,
        item,
        quantity,
        selectedSize: size,
        selectedVariant: variant
      }];
    });
    setIsCartOpen(true);
  };

  const handleUpdateQuantity = (cartId: string, delta: number) => {
    setCart(prev => prev.map(l => {
      if (l.cartId === cartId) {
        const newQ = l.quantity + delta;
        return newQ > 0 ? { ...l, quantity: newQ } : null;
      }
      return l;
    }).filter(Boolean) as CartLineItem[]);
  };

  const handleRemoveCartItem = (cartId: string) => {
    setCart(prev => prev.filter(l => l.cartId !== cartId));
  };

  const handleClearCart = () => {
    setCart([]);
  };

  // Image Upload helper
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>, type: 'design' | 'banner') => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        if (type === 'design') setDesignGraphic(reader.result as string);
        else if (type === 'banner') {
          onUpdateArtist({ ...artist, storeBanner: reader.result as string });
        }
      };
      reader.readAsDataURL(file);
    }
  };

  // Create Product in Studio
  const handleCreateProduct = () => {
    const totalCost = initialStockOrder * selectedTemplate.baseCost;
    if ((artist.stats.money || 0) < totalCost) {
      if (addNotification) {
        addNotification('Insufficient Capital', `You need $${totalCost.toLocaleString()} in your treasury to manufacture this drop.`, 'Error');
      }
      return;
    }

    setIsCreating(true);
    setTimeout(() => {
      const selectedSong = (artist.songs || []).find(s => s.id === linkedProjectId);
      const selectedProjectTitle = (artist.songs || []).find(s => s.projectTitle === linkedProjectId)?.projectTitle;

      let defaultName = selectedTemplate.name;
      if (selectedSong) {
        defaultName = `${selectedSong.title} — ${selectedTemplate.name}`;
      } else if (selectedProjectTitle) {
        defaultName = `${selectedProjectTitle} — ${selectedTemplate.name}`;
      }

      const newItemName = customName.trim() || defaultName;
      const targetCoverArt = designGraphic || selectedSong?.originalCoverArt || selectedSong?.coverArt || (selectedProjectTitle ? (artist.songs || []).find(s => s.projectTitle === selectedProjectTitle)?.coverArt : null) || currentProject?.coverArt || selectedTemplate.image;

      const newItem: MerchItem = {
        id: `merch-${Date.now()}`,
        name: newItemName,
        type: selectedTemplate.type,
        category: selectedTemplate.category,
        projectId: linkedProjectId || null,
        price: customRetailPrice,
        costPerUnit: selectedTemplate.baseCost,
        color: selectedTemplate.vinylVariantColor || selectedColor.hex,
        status: 'Active',
        stock: initialStockOrder,
        totalStockPurchased: initialStockOrder,
        unitsSold: 0,
        totalRevenue: 0,
        productImage: targetCoverArt,
        backProductImage: selectedTemplate.backImage || null,
        releaseDate: { day: artist.currentDay, month: artist.currentMonth, year: artist.currentYear },
        targetRegion,
        formatVariant: selectedTemplate.name.includes('Vinyl') ? 'Collector Wax' : selectedTemplate.name.includes('CD') ? 'CD Single' : 'Era Drop',
        editionNumbering: isNumbered,
        totalNumberedCap: isNumbered ? initialStockOrder : undefined,
        flashSaleHoursLeft: isFlashSale ? 48 : undefined,
        description: selectedTemplate.description,
        fabricDetails: selectedTemplate.fabricDetails,
        vinylVariantColor: selectedTemplate.vinylVariantColor,
        isBundle: selectedTemplate.isBundle,
        bundleIncludesAlbum: selectedTemplate.bundleIncludesAlbum,
        isVipLocked: isVipLockedItem
      };

      const updatedMerch = [newItem, ...(artist.merch || [])];
      
      const pbLikes = Math.floor((artist.stats?.followers || 50000) / 40 + 10000);
      const merchProjectName = selectedSong ? selectedSong.title : (selectedProjectTitle || currentProject?.title || newItem.name);

      const merchDataUrl = `merch-data:${encodeURIComponent(JSON.stringify({
        name: newItem.name,
        type: newItem.type,
        productImage: newItem.productImage || artist.profilePic,
        color: newItem.color || newItem.vinylVariantColor,
        vinylVariantColor: newItem.vinylVariantColor || (newItem.type === 'Vinyl' ? '#34d399' : undefined),
        formatVariant: newItem.formatVariant || (newItem.type === 'CD' ? 'CD Single' : newItem.type === 'Vinyl' ? 'Standard Vinyl' : newItem.type),
        artistName: artist.name,
        projectName: merchProjectName
      }))}`;

      const merchDropTweet = {
        id: `popbase-newdrop-${newItem.id}-${Date.now()}`,
        authorHandle: 'PopBase',
        authorName: 'Pop Base',
        authorAvatar: POP_BASE_AVATAR,
        content: `JUST IN: ${artist.name} has officially dropped brand new limited edition ${newItem.type} merchandise for “${newItem.name}”! 🛍️✨\n\nOrder now before it sells out. merch.${artist.name.toLowerCase().replace(/\s+/g, '')}.com 🔗`,
        timestamp: 'Just now',
        likes: pbLikes,
        retweets: Math.floor(pbLikes / 6),
        replies: Math.floor(pbLikes / 20),
        views: pbLikes * 22,
        isVerified: true,
        media: [artist.profilePic || '', merchDataUrl].filter(Boolean)
      };

      const updatedArtist: ArtistProfile = {
        ...artist,
        merch: updatedMerch,
        tweets: [merchDropTweet, ...(artist.tweets || [])],
        stats: {
          ...artist.stats,
          money: (artist.stats.money || 0) - totalCost
        }
      };

      onUpdateArtist(updatedArtist);
      setIsCreating(false);
      setActiveTab('Shop');

      if (addNotification) {
        addNotification(
          'Drop Launched! 🚀',
          `"${newItem.name}" is now live in your official webstore with ${initialStockOrder.toLocaleString()} units.`,
          'Success'
        );
      }
    }, 800);
  };

  // Restock handler in Inventory Tab
  const handleRestock = (itemId: string, qty: number) => {
    const item = (artist.merch || []).find(m => m.id === itemId);
    if (!item) return;

    const cost = qty * item.costPerUnit;
    if ((artist.stats.money || 0) < cost) {
      if (addNotification) {
        addNotification('Insufficient Treasury Funds', `Restocking ${qty.toLocaleString()} units costs $${cost.toLocaleString()}.`, 'Error');
      }
      return;
    }

    const updatedMerch = (artist.merch || []).map(m => {
      if (m.id === itemId) {
        return {
          ...m,
          stock: m.stock + qty,
          totalStockPurchased: m.totalStockPurchased + qty
        };
      }
      return m;
    });

    onUpdateArtist({
      ...artist,
      merch: updatedMerch,
      stats: {
        ...artist.stats,
        money: (artist.stats.money || 0) - cost
      }
    });

    if (addNotification) {
      addNotification('Inventory Replenished! 📦', `Added +${qty.toLocaleString()} units to "${item.name}".`, 'Success');
    }
  };

  const categories = ['All', 'Music', 'Apparel', 'Accessories', 'Limited Drops', 'Bundles'];

  return (
    <div className="h-full w-full bg-[#050507] text-white flex flex-col overflow-hidden font-sans select-none">
      <div className="flex-1 w-full max-w-[430px] mx-auto bg-neutral-950 border-x border-white/10 shadow-2xl flex flex-col overflow-hidden">
      
      {/* 🚀 TOP NAVIGATION HEADER */}
      <header className="px-3.5 py-2.5 border-b border-white/10 bg-neutral-950/90 backdrop-blur-xl z-40 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            onClick={onBack}
            className="flex items-center gap-1 text-white/70 hover:text-white transition-colors text-[11px] font-bold uppercase tracking-wider bg-white/5 hover:bg-white/10 px-2.5 py-1.5 rounded-xl border border-white/10 shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back</span>
          </button>

          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-[9px] font-mono font-black uppercase text-amber-400 tracking-widest truncate">
                D2C WEBSTORE
              </span>
              <span className="bg-emerald-500/10 text-emerald-400 text-[9px] font-bold px-1.5 py-0.5 rounded border border-emerald-500/20 shrink-0">
                Verified
              </span>
            </div>
            <h1 className="text-sm font-black tracking-tight text-white leading-tight truncate mt-0.5">
              {artist.name} <span className="text-white/40 font-light">Official Store</span>
            </h1>
          </div>
        </div>

        {/* Right Action: Treasury & Cart Button */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="flex flex-col items-end text-right">
            <span className="text-[9px] text-white/40 font-mono uppercase leading-none">Treasury</span>
            <span className="text-xs font-black font-mono text-emerald-400 mt-0.5">
              ${(artist.stats.money || 0).toLocaleString()}
            </span>
          </div>

          <button
            onClick={() => setIsCartOpen(true)}
            className="relative flex items-center gap-1.5 px-2.5 py-2 rounded-xl bg-white text-black hover:bg-neutral-200 transition-colors font-bold text-xs shadow-lg"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>Bag</span>
            {cart.length > 0 && (
              <span className="w-4 h-4 rounded-full bg-amber-500 text-black font-mono font-black text-[9px] flex items-center justify-center">
                {cart.reduce((a, b) => a + b.quantity, 0)}
              </span>
            )}
          </button>
        </div>
      </header>

      {/* Mobile Tab Bar */}
      <div className="grid grid-cols-3 gap-1 border-b border-white/10 bg-neutral-900/90 px-3 py-2 text-[11px] font-black uppercase tracking-wider shrink-0">
        {(['Shop', 'Studio', 'Inventory'] as const).map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`py-1.5 px-2 rounded-lg transition-all truncate ${
              activeTab === tab ? 'bg-amber-400 text-black shadow-sm' : 'text-white/60 hover:text-white'
            }`}
          >
            {tab === 'Shop' && 'Storefront'}
            {tab === 'Studio' && 'Creator Studio'}
            {tab === 'Inventory' && 'Supply Chain'}
          </button>
        ))}
      </div>

      {/* 📦 MAIN CONTENT CONTAINER */}
      <div className="flex-1 overflow-y-auto">
        
        {/* ======================= 🛍️ TAB 1: STOREFRONT ======================= */}
        {activeTab === 'Shop' && (
          <div className="space-y-5 pb-16">
            
            {/* 1. DYNAMIC ERA-THEMED HERO BANNER */}
            <div className="relative w-full min-h-[240px] bg-neutral-900 flex flex-col justify-between overflow-hidden border-b border-white/10">
              {/* Background Cover / Artwork */}
              <div className="absolute inset-0 z-0">
                <img
                  src={artist.storeBanner || currentProject?.coverArt || 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&q=80&w=1600'}
                  alt="Era Banner"
                  className="w-full h-full object-cover opacity-35 filter brightness-75 scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-neutral-950 via-neutral-950/75 to-neutral-950/45" />
              </div>

              {/* Top Banner Ticker / Marquee */}
              <div className="relative z-10 w-full bg-amber-400/90 text-black py-1.5 px-3 overflow-hidden border-b border-amber-300 font-mono text-[10px] font-black uppercase tracking-wider flex items-center">
                <div className="flex whitespace-nowrap animate-marquee gap-6 items-center">
                  <span>⚡ WORLDWIDE EXPRESS SHIPPING AVAILABLE</span>
                  <span>•</span>
                  <span>🔥 ALL PHYSICAL PURCHASES COUNT TOWARDS BILLBOARD 200 & OCC CHARTS</span>
                  <span>•</span>
                  <span>📦 FREE DOMESTIC SHIPPING ON ORDERS OVER $75</span>
                  <span>•</span>
                  <span>LIMITED SIGNED VINYL EDITIONS LIVE NOW</span>
                </div>
              </div>

              {/* Hero Main Copy & Branding */}
              <div className="relative z-10 px-4 py-5 flex flex-col items-center text-center gap-4 w-full">
                <div className="space-y-2.5 w-full">
                  <div className="inline-flex items-center gap-1.5 bg-white/10 backdrop-blur-md px-2.5 py-1 rounded-full border border-white/20 text-amber-400 text-[10px] font-mono font-bold uppercase tracking-wider max-w-full">
                    <Sparkles className="w-3 h-3 shrink-0" />
                    <span className="truncate">ERA: {currentProject?.projectTitle || currentProject?.title || 'EXCLUSIVE DROP'}</span>
                  </div>

                  <h2 className="text-2xl font-black uppercase tracking-tight text-white leading-tight">
                    THE OFFICIAL STORE <br />
                    <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-400 via-amber-200 to-white">
                      OF {artist.name}
                    </span>
                  </h2>

                  <p className="text-[11px] text-white/70 leading-relaxed">
                    Collector vinyl wax pressings, heavyweight apparel, limited box sets, and chart-battle singles from {artist.name}’s archive.
                  </p>

                  <div className="flex flex-wrap gap-2 pt-1 justify-center">
                    <button
                      onClick={() => {
                        const el = document.getElementById('merch-grid');
                        el?.scrollIntoView({ behavior: 'smooth' });
                      }}
                      className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-black font-black uppercase tracking-wider text-[11px] shadow-xl transition-all"
                    >
                      Shop Collection
                    </button>
                    <button
                      onClick={() => bannerInputRef.current?.click()}
                      className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-[11px] uppercase tracking-wider border border-white/15 backdrop-blur-md transition-colors"
                    >
                      Custom Banner
                    </button>
                    <input
                      type="file"
                      ref={bannerInputRef}
                      className="hidden"
                      accept="image/*"
                      onChange={(e) => handleImageUpload(e, 'banner')}
                    />
                  </div>
                </div>

                {/* Hero Featured Vinyl Preview Box */}
                {displayItems.length > 0 && (
                  <div 
                    onClick={() => setSelectedProduct(displayItems[0])}
                    className="cursor-pointer group relative bg-neutral-900/85 backdrop-blur-xl border border-white/15 rounded-2xl p-3.5 shadow-2xl flex items-center gap-3.5 hover:border-amber-400/50 transition-all w-full text-left"
                  >
                    <div className="absolute -top-2.5 right-3 bg-amber-400 text-black text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full shadow">
                      FEATURED DROP
                    </div>
                    <div className="w-20 h-20 shrink-0 rounded-xl overflow-hidden bg-neutral-950 border border-white/10">
                      <MerchMockup item={displayItems[0]} size="sm" className="!w-full !h-full !p-1.5 group-hover:scale-105 transition-transform duration-500" />
                    </div>
                    <div className="min-w-0 flex-1 space-y-1">
                      <span className="text-[9px] font-mono uppercase text-white/50 block">{displayItems[0].category || displayItems[0].type}</span>
                      <h4 className="font-bold text-xs text-white line-clamp-2">{displayItems[0].name}</h4>
                      <p className="text-amber-400 font-mono font-bold text-sm">${displayItems[0].price.toFixed(2)}</p>
                    </div>
                  </div>
                )}
              </div>

              {/* Bottom stats ribbon */}
              <div className="relative z-10 w-full bg-neutral-950/85 border-t border-white/10 py-2.5 px-3.5 flex flex-col gap-1 text-[11px] text-white/60">
                <div className="flex items-center gap-1.5">
                  <Award className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span className="truncate">100% Luminate / SoundScan Chart Eligible</span>
                </div>
                <div className="flex items-center justify-between font-mono text-[10px]">
                  <span>{displayItems.length} Products Active</span>
                  <span className="text-emerald-400">
                    {displayItems.reduce((sum, item) => sum + item.unitsSold, 0).toLocaleString()} Units Shipped
                  </span>
                </div>
              </div>
            </div>

            {/* 2. CAPSULE & CATEGORY FILTER BAR */}
            <div id="merch-grid" className="px-3.5 pt-2 space-y-4">
              <div className="flex flex-col items-stretch gap-2.5 border-b border-white/10 pb-3.5">
                
                <div className="flex items-center gap-1.5 overflow-x-auto w-full pb-1 scrollbar-none">
                  <Filter className="w-3.5 h-3.5 text-white/40 shrink-0 mr-0.5" />
                  {categories.map((cat) => (
                    <button
                      key={cat}
                      onClick={() => setSelectedCategory(cat)}
                      className={`px-3 py-1.5 rounded-xl text-[11px] font-bold uppercase tracking-wider whitespace-nowrap transition-all ${
                        selectedCategory === cat
                          ? 'bg-amber-400 text-black shadow-md font-black'
                          : 'bg-neutral-900 hover:bg-neutral-800 text-white/70 border border-white/10'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                {/* VIP Vault Quick Unlock Button */}
                <button
                  onClick={() => {
                    if (isVipUnlocked) {
                      setSelectedCategory('Limited Drops');
                    } else {
                      setIsVipModalOpen(true);
                    }
                  }}
                  className={`flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl text-[11px] font-black uppercase tracking-wider transition-all border w-full ${
                    isVipUnlocked
                      ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                      : 'bg-neutral-900 hover:bg-amber-400 hover:text-black text-amber-400 border-amber-500/30'
                  }`}
                >
                  {isVipUnlocked ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                  <span>{isVipUnlocked ? 'VIP Vault Unlocked' : 'VIP Fan Club Vault'}</span>
                </button>
              </div>

              {/* 3. PRODUCT CATALOG GRID */}
              <div className="grid grid-cols-2 gap-3">
                {filteredItems.map((item) => {
                  const isLocked = item.isVipLocked && !isVipUnlocked;

                  return (
                    <motion.div
                      key={item.id}
                      layout
                      onClick={() => {
                        if (isLocked) {
                          setIsVipModalOpen(true);
                        } else {
                          setSelectedProduct(item);
                        }
                      }}
                      className="group cursor-pointer bg-neutral-900/60 hover:bg-neutral-900 border border-white/10 hover:border-amber-400/40 rounded-2xl overflow-hidden transition-all duration-300 flex flex-col justify-between p-2.5 shadow-lg relative"
                    >
                      {/* Top Badges */}
                      <div className="absolute top-2.5 left-2.5 z-20 flex flex-col gap-1 pointer-events-none">
                        {item.flashSaleHoursLeft && item.flashSaleHoursLeft > 0 && (
                          <span className="bg-red-500 text-white text-[8px] font-black uppercase px-1.5 py-0.5 rounded shadow-lg flex items-center gap-0.5 animate-pulse">
                            <Flame className="w-2.5 h-2.5" /> {item.flashSaleHoursLeft}H
                          </span>
                        )}
                        {item.editionNumbering && (
                          <span className="bg-amber-400 text-black text-[8px] font-mono font-black uppercase px-1.5 py-0.5 rounded shadow">
                            #{item.unitsSold + 1}
                          </span>
                        )}
                        {item.targetRegion === 'UK' && (
                          <span className="bg-blue-600 text-white text-[8px] font-bold uppercase px-1.5 py-0.5 rounded shadow">
                            🇬🇧 OCC
                          </span>
                        )}
                      </div>

                      {/* Mockup Card */}
                      <div className="w-full relative">
                        <MerchMockup
                          item={item}
                          size="md"
                          className="w-full !min-h-[120px] aspect-square group-hover:scale-105 transition-transform duration-500"
                        />

                        {isLocked && (
                          <div className="absolute inset-0 bg-black/80 backdrop-blur-sm rounded-2xl flex flex-col items-center justify-center text-center p-2.5 z-30">
                            <Lock className="w-6 h-6 text-amber-400 mb-1.5" />
                            <span className="text-[10px] font-bold uppercase text-white">VIP Vault</span>
                            <span className="text-[9px] text-white/50 mt-0.5">Tap to unlock</span>
                          </div>
                        )}
                      </div>

                      {/* Details & Price */}
                      <div className="mt-2.5 space-y-1.5">
                        <div className="flex items-center justify-between text-[10px] text-white/50 gap-1">
                          <span className="uppercase font-mono tracking-wider truncate">{item.category || item.type}</span>
                          <span className="text-emerald-400 font-mono font-bold shrink-0">
                            {item.stock > 0 ? `${item.stock}` : 'Out'}
                          </span>
                        </div>

                        <h3 className="font-bold text-xs text-white line-clamp-2 leading-snug min-h-[2rem] group-hover:text-amber-300 transition-colors">
                          {item.name}
                        </h3>

                        <div className="pt-1.5 border-t border-white/10 flex items-center justify-between gap-1">
                          <span className="text-sm font-black font-mono text-amber-400">
                            ${item.price.toFixed(2)}
                          </span>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              if (isLocked) {
                                setIsVipModalOpen(true);
                              } else {
                                handleAddToCart(item, 1, item.type.includes('Tee') || item.type.includes('Hoodie') ? 'L' : undefined);
                              }
                            }}
                            disabled={item.stock <= 0}
                            className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-amber-400 hover:text-black text-white text-[11px] font-bold transition-colors disabled:opacity-30 disabled:pointer-events-none"
                          >
                            {item.stock > 0 ? '+ Add' : 'Wait'}
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* ======================= 🎨 TAB 2: CREATOR STUDIO ======================= */}
        {activeTab === 'Studio' && (
          <div className="px-3.5 py-5 space-y-5 pb-16">
            <div className="border-b border-white/10 pb-4">
              <div className="inline-flex items-center gap-1.5 text-amber-400 text-[10px] font-mono font-bold uppercase tracking-widest mb-1">
                <Sparkles className="w-3 h-3" />
                <span>MANUFACTURING SUITE</span>
              </div>
              <h2 className="text-xl font-black tracking-tight text-white">
                Launch New Merchandise Drop
              </h2>
              <p className="text-[11px] text-white/60 mt-1">
                Design custom vinyl colorways, cassette singles, box sets, and tour hoodies. Configure chart eligibility and margins.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-5">
              
              {/* Templates Selection & Configuration */}
              <div className="space-y-4">
                <div>
                  <label className="block text-[11px] font-bold uppercase text-white/80 mb-2">
                    1. Select Product Archetype Preset
                  </label>
                  <div className="space-y-1.5 max-h-[260px] overflow-y-auto pr-1">
                    {MERCH_STORE_TEMPLATES.map((tpl) => (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() => {
                          setSelectedTemplate(tpl);
                          setCustomRetailPrice(tpl.retailPrice);
                          setCustomName(tpl.name);
                          setIsFlashSale(tpl.isFlashSaleDefault || false);
                          setIsNumbered(tpl.isNumberedDefault || false);
                          setTargetRegion(tpl.isUkExclusivePreset ? 'UK' : 'Global');
                        }}
                        className={`w-full p-2.5 rounded-xl border text-left flex items-center justify-between transition-all ${
                          selectedTemplate.id === tpl.id
                            ? 'bg-amber-400 text-black border-amber-300 font-bold shadow-lg'
                            : 'bg-neutral-900/80 hover:bg-neutral-900 border-white/10 text-white/80'
                        }`}
                      >
                        <div className="min-w-0 pr-2">
                          <div className="text-xs font-bold truncate">{tpl.name}</div>
                          <div className="text-[10px] opacity-70 mt-0.5">{tpl.category} • Cost: ${tpl.baseCost}</div>
                        </div>
                        <span className="font-mono text-xs font-black shrink-0">${tpl.retailPrice}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Merch Item Custom Name */}
                <div className="space-y-1.5">
                  <label className="block text-[11px] font-bold uppercase text-white/80">
                    2. Merch Item Name
                  </label>
                  <input
                    type="text"
                    value={customName}
                    onChange={(e) => setCustomName(e.target.value)}
                    placeholder={
                      (() => {
                        const selSong = (artist.songs || []).find(s => s.id === linkedProjectId);
                        if (selSong) return `${selSong.title} — ${selectedTemplate.name}`;
                        if (linkedProjectId) return `${linkedProjectId} — ${selectedTemplate.name}`;
                        return selectedTemplate.name;
                      })()
                    }
                    className="w-full bg-neutral-900 border border-white/15 rounded-xl px-3 py-2 text-xs text-white placeholder:text-white/40 focus:border-amber-400 focus:outline-none font-medium"
                  />
                  <p className="text-[10px] text-white/50">Custom title or leave blank for default.</p>
                </div>

                {/* Link to Song / Album Project */}
                <div className="space-y-1.5">
                  <label className="block text-[11px] font-bold uppercase text-white/80">
                    3. Link to Music Project (Chart Attribution)
                  </label>
                  <select
                    value={linkedProjectId}
                    onChange={(e) => {
                      const newId = e.target.value;
                      setLinkedProjectId(newId);
                      const s = (artist.songs || []).find(song => song.id === newId);
                      if (s) {
                        setCustomName(`${s.title} — ${selectedTemplate.name}`);
                      } else if (newId) {
                        setCustomName(`${newId} — ${selectedTemplate.name}`);
                      } else {
                        setCustomName(selectedTemplate.name);
                      }
                    }}
                    className="w-full bg-neutral-900 border border-white/15 rounded-xl px-3 py-2 text-xs text-white focus:border-amber-400 focus:outline-none"
                  >
                    <option value="">General Merch (No Direct Song Tied)</option>
                    
                    {uniqueAlbumProjects.filter(p => p.isAlbum).length > 0 && (
                      <optgroup label="Albums & Projects">
                        {uniqueAlbumProjects.filter(p => p.isAlbum).map(p => (
                          <option key={`proj-${p.title}`} value={p.title}>
                            💿 [Album] {p.title}
                          </option>
                        ))}
                      </optgroup>
                    )}

                    <optgroup label="Singles & Pre-Singles">
                      {(artist.songs || []).map((s) => {
                        const isPreSingle = s.projectTitle && s.wasSingle;
                        const isAlbumTrack = s.projectTitle && !s.wasSingle;
                        let tag = '🎵 [Single]';
                        if (isPreSingle) tag = '✨ [Pre-Single]';
                        else if (isAlbumTrack) tag = '🎶 [Track]';

                        const context = s.projectTitle ? ` (from ${s.projectTitle})` : '';
                        return (
                          <option key={s.id} value={s.id}>
                            {tag} {s.title}{context}
                          </option>
                        );
                      })}
                    </optgroup>
                  </select>
                </div>

                {/* Target Region for Chart Mechanics */}
                <div className="space-y-1.5">
                  <label className="block text-[11px] font-bold uppercase text-white/80">
                    4. Target Region & Chart Eligibility
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(['Global', 'USA', 'UK'] as const).map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => setTargetRegion(r)}
                        className={`py-2 px-1 rounded-xl text-[11px] font-bold transition-all border truncate ${
                          targetRegion === r
                            ? 'bg-amber-400 text-black border-amber-300 shadow'
                            : 'bg-neutral-900 text-white/70 border-white/10 hover:border-white/30'
                        }`}
                      >
                        {r === 'Global' && '🌍 Global'}
                        {r === 'USA' && '🇺🇸 USA 100'}
                        {r === 'UK' && '🇬🇧 UK OCC'}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Scarcity Toggles */}
                <div className="space-y-1.5 pt-2 border-t border-white/10">
                  <label className="block text-[11px] font-bold uppercase text-white/80 mb-1">
                    5. Scarcity & VIP Mechanics
                  </label>
                  <div className="space-y-1.5 text-xs">
                    <label className="flex items-center gap-2.5 p-2.5 rounded-xl bg-neutral-900 border border-white/10 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={isFlashSale}
                        onChange={(e) => setIsFlashSale(e.target.checked)}
                        className="rounded bg-neutral-950 border-white/20 text-amber-400 focus:ring-0"
                      />
                      <span>⚡ 48-Hour Midweek Flash Drop Timer</span>
                    </label>

                    <label className="flex items-center gap-2.5 p-2.5 rounded-xl bg-neutral-900 border border-white/10 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={isNumbered}
                        onChange={(e) => setIsNumbered(e.target.checked)}
                        className="rounded bg-neutral-950 border-white/20 text-amber-400 focus:ring-0"
                      />
                      <span>🎖️ Numbered Collector Foil Stamping</span>
                    </label>

                    <label className="flex items-center gap-2.5 p-2.5 rounded-xl bg-neutral-900 border border-white/10 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={isVipLockedItem}
                        onChange={(e) => setIsVipLockedItem(e.target.checked)}
                        className="rounded bg-neutral-950 border-white/20 text-amber-400 focus:ring-0"
                      />
                      <span>🔒 VIP Fan Club Password Vault Locked</span>
                    </label>
                  </div>
                </div>
              </div>

              {/* Live Mockup Preview & Manufacturing Order */}
              <div className="space-y-4">
                
                <div className="bg-neutral-900/60 border border-white/15 rounded-2xl p-4 space-y-4">
                  <div className="flex justify-between items-center gap-2">
                    <span className="text-[11px] font-mono font-bold text-amber-400 uppercase">Drop Preview</span>
                    <button
                      onClick={() => designInputRef.current?.click()}
                      className="px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-[11px] font-semibold flex items-center gap-1.5 transition-colors"
                    >
                      <Upload className="w-3 h-3" />
                      <span>Custom Art</span>
                    </button>
                    <input
                      type="file"
                      ref={designInputRef}
                      className="hidden"
                      accept="image/*"
                      onChange={(e) => handleImageUpload(e, 'design')}
                    />
                  </div>

                  <div className="flex items-center justify-center p-3 bg-neutral-950 rounded-2xl border border-white/10">
                    <MerchMockup
                      item={{
                        id: 'preview',
                        name: customName || selectedTemplate.name,
                        type: selectedTemplate.type,
                        projectId: linkedProjectId || null,
                        price: customRetailPrice,
                        costPerUnit: selectedTemplate.baseCost,
                        color: selectedTemplate.vinylVariantColor || selectedColor.hex,
                        status: 'Active',
                        stock: initialStockOrder,
                        totalStockPurchased: initialStockOrder,
                        unitsSold: 0,
                        totalRevenue: 0,
                        productImage: designGraphic || currentProject?.coverArt || selectedTemplate.image,
                        releaseDate: { day: 1, month: 1, year: 2026 },
                        editionNumbering: isNumbered,
                        flashSaleHoursLeft: isFlashSale ? 48 : undefined,
                        targetRegion,
                        vinylVariantColor: selectedTemplate.vinylVariantColor
                      }}
                      size="md"
                    />
                  </div>

                  {/* Pricing and Manufacturing Economics Calculator */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="block text-[11px] font-bold text-white/80">Retail Price ($)</label>
                      <input
                        type="number"
                        min="1"
                        value={customRetailPrice}
                        onChange={(e) => setCustomRetailPrice(Math.max(1, parseInt(e.target.value) || 1))}
                        className="w-full bg-neutral-950 border border-white/15 rounded-xl px-3 py-2 text-white text-xs font-mono font-bold focus:border-amber-400 focus:outline-none"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="block text-[11px] font-bold text-white/80">Batch Units</label>
                      <select
                        value={initialStockOrder}
                        onChange={(e) => setInitialStockOrder(parseInt(e.target.value))}
                        className="w-full bg-neutral-950 border border-white/15 rounded-xl px-2.5 py-2 text-white text-xs font-mono font-bold focus:border-amber-400 focus:outline-none"
                      >
                        {[100, 250, 500, 1000, 2500, 5000, 10000, 25000, 50000, 75000, 100000].map((qty) => (
                          <option key={qty} value={qty}>
                            {qty >= 1000 ? `${qty.toLocaleString()} (${qty / 1000}k)` : `${qty} Units`}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Financial Overview Card */}
                  <div className="p-3 rounded-2xl bg-neutral-950 border border-white/10 grid grid-cols-3 gap-2 text-center">
                    <div>
                      <span className="text-[9px] text-white/50 block">Prod. Cost</span>
                      <span className="text-xs font-mono font-bold text-white">
                        ${(initialStockOrder * selectedTemplate.baseCost).toLocaleString()}
                      </span>
                    </div>
                    <div>
                      <span className="text-[9px] text-white/50 block">Gross Rev</span>
                      <span className="text-xs font-mono font-bold text-emerald-400">
                        ${(initialStockOrder * customRetailPrice).toLocaleString()}
                      </span>
                    </div>
                    <div>
                      <span className="text-[9px] text-white/50 block">Margin</span>
                      <span className="text-xs font-mono font-bold text-amber-400">
                        {Math.round(((customRetailPrice - selectedTemplate.baseCost) / customRetailPrice) * 100)}%
                      </span>
                    </div>
                  </div>

                  {/* Launch Button */}
                  <button
                    type="button"
                    onClick={handleCreateProduct}
                    disabled={isCreating || (artist.stats.money || 0) < (initialStockOrder * selectedTemplate.baseCost)}
                    className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-black font-black uppercase tracking-wider text-xs shadow-xl shadow-amber-400/20 flex items-center justify-center gap-2 transition-all disabled:opacity-40"
                  >
                    {isCreating ? (
                      <span>Manufacturing Drop...</span>
                    ) : (
                      <>
                        <Package className="w-4 h-4" />
                        <span>Launch Drop (${(initialStockOrder * selectedTemplate.baseCost).toLocaleString()})</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

            </div>
          </div>
        )}

        {/* ======================= 📊 TAB 3: INVENTORY & SUPPLY CHAIN ======================= */}
        {activeTab === 'Inventory' && (
          <div className="px-3.5 py-5 space-y-5 pb-16">
            <div className="flex flex-col items-stretch gap-3 border-b border-white/10 pb-4">
              <div>
                <div className="inline-flex items-center gap-1.5 text-amber-400 text-[10px] font-mono font-bold uppercase tracking-widest mb-1">
                  <Package className="w-3 h-3" />
                  <span>SUPPLY CHAIN & FULFILLMENT</span>
                </div>
                <h2 className="text-xl font-black tracking-tight text-white">
                  Inventory & Logistics Archive
                </h2>
                <p className="text-[11px] text-white/60 mt-1">
                  Manage active SKUs, restock sold-out editions, and review geographic sales breakdown.
                </p>
              </div>

              <div className="flex items-center justify-between bg-neutral-900 p-3.5 rounded-2xl border border-white/10">
                <span className="text-[10px] text-white/50 uppercase font-mono">Total Store Revenue</span>
                <span className="text-lg font-mono font-black text-emerald-400">
                  ${(artist.merch || []).reduce((sum, item) => sum + (item.totalRevenue || 0), 0).toLocaleString()}
                </span>
              </div>
            </div>

            {/* Inventory Table List */}
            <div className="space-y-3.5">
              {(artist.merch || []).length === 0 ? (
                <div className="text-center py-14 px-4 bg-neutral-900/40 rounded-3xl border border-dashed border-white/15 space-y-3">
                  <Package className="w-10 h-10 text-white/20 mx-auto" />
                  <p className="text-xs text-white/60">No custom merchandise items have been created yet.</p>
                  <button
                    onClick={() => setActiveTab('Studio')}
                    className="px-4 py-2 rounded-xl bg-amber-400 text-black font-bold text-xs uppercase"
                  >
                    Open Creator Studio
                  </button>
                </div>
              ) : (
                (artist.merch || []).map((item) => (
                  <div
                    key={item.id}
                    className="bg-neutral-900 border border-white/10 rounded-2xl p-4 flex flex-col gap-3.5"
                  >
                    <div className="flex items-center gap-3 w-full">
                      <div className="w-16 h-16 shrink-0 rounded-xl overflow-hidden bg-neutral-950 border border-white/10 flex items-center justify-center">
                        <MerchMockup item={item} size="sm" className="!w-full !h-full !p-1.5" />
                      </div>
                      <div className="space-y-0.5 min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] font-mono font-bold text-amber-400">{item.type}</span>
                          {item.targetRegion && (
                            <span className="text-[9px] px-1.5 py-0.5 rounded bg-white/5 border border-white/10 text-white/70">
                              {item.targetRegion}
                            </span>
                          )}
                        </div>
                        <h4 className="text-sm font-bold text-white line-clamp-1">{item.name}</h4>
                        <span className="text-[11px] text-white/50 font-mono">${item.price.toFixed(2)} retail</span>
                      </div>
                    </div>

                    {/* Stats Metrics */}
                    <div className="grid grid-cols-2 gap-3 text-center w-full border-y border-white/10 py-3">
                      <div>
                        <span className="text-[9px] text-white/40 block uppercase">Stock Left</span>
                        <span className={`text-sm font-mono font-black ${item.stock < 50 ? 'text-red-400 animate-pulse' : 'text-white'}`}>
                          {item.stock.toLocaleString()}
                        </span>
                      </div>
                      <div>
                        <span className="text-[9px] text-white/40 block uppercase">Units Sold</span>
                        <span className="text-sm font-mono font-black text-emerald-400">
                          {item.unitsSold.toLocaleString()}
                        </span>
                      </div>
                      <div>
                        <span className="text-[9px] text-white/40 block uppercase">US Pure Sales</span>
                        <span className="text-sm font-mono font-black text-blue-400">
                          {(item.usaUnitsSold || 0).toLocaleString()}
                        </span>
                      </div>
                      <div>
                        <span className="text-[9px] text-white/40 block uppercase">Total Revenue</span>
                        <span className="text-sm font-mono font-black text-white">
                          ${(item.totalRevenue || 0).toLocaleString()}
                        </span>
                      </div>
                    </div>

                    {/* Restock Actions */}
                    <div className="flex flex-col gap-1.5 w-full">
                      <span className="text-[10px] text-white/40 uppercase font-mono">Restock Units:</span>
                      <div className="flex flex-wrap gap-1.5">
                        {[250, 500, 1000, 5000, 10000, 25000, 50000, 75000, 100000].map((qty) => (
                          <button
                            key={qty}
                            onClick={() => handleRestock(item.id, qty)}
                            disabled={(artist.stats.money || 0) < (qty * item.costPerUnit)}
                            className="px-2 py-1 rounded-lg bg-white/10 hover:bg-amber-400 hover:text-black text-white text-[11px] font-mono font-bold transition-colors disabled:opacity-30"
                          >
                            +{qty >= 1000 ? `${qty / 1000}k` : qty}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

      </div>

      {/* 🛍️ STICKY SLIDE-OUT CART DRAWER */}
      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        cart={cart}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveCartItem}
        onClearCart={handleClearCart}
        artist={artist}
        onUpdateArtist={onUpdateArtist}
        addNotification={addNotification}
      />

      {/* 🔍 PRODUCT DETAIL MODAL (PDP) */}
      <ProductDetailModal
        item={selectedProduct}
        onClose={() => setSelectedProduct(null)}
        onAddToCart={handleAddToCart}
        artist={artist}
        addNotification={addNotification}
      />

      {/* 🔑 VIP VAULT MODAL */}
      <VipVaultModal
        isOpen={isVipModalOpen}
        onClose={() => setIsVipModalOpen(false)}
        onUnlock={() => {
          setIsVipUnlocked(true);
          setSelectedCategory('Limited Drops');
        }}
        artist={artist}
        addNotification={addNotification}
      />

      </div>
    </div>
  );
};

export default MerchStoreApp;
