import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { MerchItem, ArtistProfile } from '../../types';
import { X, ShoppingBag, ShieldCheck, Flame, Clock, Sparkles, Check, Bell, Disc3, Layers, Truck, Award } from 'lucide-react';
import { MerchMockup } from './MerchMockup';
import { COLORWAY_PRESETS } from './MerchTemplates';

interface ProductDetailModalProps {
  item: MerchItem | null;
  onClose: () => void;
  onAddToCart: (item: MerchItem, quantity: number, size?: string, variant?: string) => void;
  artist: ArtistProfile;
  addNotification?: (title: string, message: string, type: string) => void;
}

export const ProductDetailModal: React.FC<ProductDetailModalProps> = ({
  item,
  onClose,
  onAddToCart,
  artist,
  addNotification
}) => {
  const [selectedSize, setSelectedSize] = useState<string>('L');
  const [selectedColor, setSelectedColor] = useState<string>(item?.color || '#18181b');
  const [quantity, setQuantity] = useState<number>(1);
  const [viewAngle, setViewAngle] = useState<'front' | 'back'>('front');
  const [waitlistEmail, setWaitlistEmail] = useState<string>('');
  const [isWaitlistSubmitted, setIsWaitlistSubmitted] = useState<boolean>(false);
  const [isAddedAnimation, setIsAddedAnimation] = useState<boolean>(false);

  if (!item) return null;

  const isApparel = item.type === 'Tee' || item.type === 'Hoodie' || item.type === 'Outerwear' || item.type === 'Apparel';
  const isVinyl = item.type === 'Vinyl';
  const isCD = item.type === 'CD';
  const isCassingle = item.type === 'Cassingle';
  const isMusic = isVinyl || isCD || isCassingle;
  const isBundle = item.isBundle || item.category === 'Bundles';
  const isSoldOut = item.stock <= 0;

  // Find linked song/album if present
  const linkedSong = item.projectId ? (artist.songs || []).find(s => s.id === item.projectId || s.projectTitle === item.projectId) : null;
  const albumSongs = linkedSong?.projectTitle 
    ? (artist.songs || []).filter(s => s.projectTitle === linkedSong.projectTitle)
    : [];

  const handleAdd = () => {
    if (isSoldOut) return;
    onAddToCart(
      { ...item, color: selectedColor },
      quantity,
      isApparel ? selectedSize : undefined,
      item.formatVariant
    );
    setIsAddedAnimation(true);
    setTimeout(() => {
      setIsAddedAnimation(false);
      onClose();
    }, 600);
  };

  const handleJoinWaitlist = (e: React.FormEvent) => {
    e.preventDefault();
    if (!waitlistEmail) return;
    setIsWaitlistSubmitted(true);
    if (addNotification) {
      addNotification('Waitlist Joined! 🔔', `We'll notify ${waitlistEmail} the instant "${item.name}" restocks!`, 'Success');
    }
  };

  const sizes = ['XS', 'S', 'M', 'L', 'XL', '2XL'];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 overflow-y-auto bg-black/85 backdrop-blur-md">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="relative w-full max-w-[430px] bg-neutral-950 border border-white/15 rounded-3xl shadow-2xl overflow-hidden text-white my-auto max-h-[92vh] flex flex-col"
      >
        {/* Header Close Bar */}
        <div className="absolute top-3 right-3 z-30 flex items-center gap-2">
          <button
            onClick={onClose}
            className="p-2 rounded-full bg-black/60 backdrop-blur-md text-white/70 hover:text-white hover:bg-white/20 border border-white/10 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto grid grid-cols-1 gap-0">
          
          {/* Visual Mockup & Multi-angle views */}
          <div className="p-4 pt-12 bg-gradient-to-b from-neutral-900/60 to-neutral-950 flex flex-col items-center justify-center border-b border-white/10 relative">
            
            {/* Badges / Urgency */}
            <div className="absolute top-3 left-3 flex flex-wrap gap-1.5 z-20 pr-12">
              {item.flashSaleHoursLeft && item.flashSaleHoursLeft > 0 && (
                <div className="flex items-center gap-1 bg-red-500 text-white text-[9px] font-black uppercase px-2 py-0.5 rounded-full shadow-lg border border-red-400">
                  <Flame className="w-2.5 h-2.5 animate-pulse" />
                  <span>Flash • {item.flashSaleHoursLeft}h</span>
                </div>
              )}
              {item.editionNumbering && (
                <div className="bg-amber-400 text-black text-[9px] font-mono font-black uppercase px-2 py-0.5 rounded-full shadow">
                  #{item.unitsSold + 1}/{item.totalNumberedCap || 3000}
                </div>
              )}
              {item.targetRegion === 'UK' && (
                <div className="bg-blue-600 text-white text-[9px] font-bold uppercase px-2 py-0.5 rounded-full">
                  🇬🇧 UK OCC
                </div>
              )}
              {item.targetRegion === 'USA' && (
                <div className="bg-red-600 text-white text-[9px] font-bold uppercase px-2 py-0.5 rounded-full">
                  🇺🇸 Billboard 200
                </div>
              )}
            </div>

            {/* Main Mockup */}
            <div className="w-full my-auto flex flex-col items-center">
              <MerchMockup
                item={{ ...item, color: selectedColor }}
                size="md"
                showBack={viewAngle === 'back'}
                className="w-full max-w-[240px] mx-auto shadow-2xl"
              />

              {/* View Angle Switcher (for apparel with back print) */}
              {isApparel && (
                <div className="flex gap-2 mt-3 bg-neutral-900/80 p-1 rounded-xl border border-white/10 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setViewAngle('front')}
                    className={`px-3 py-1 rounded-lg font-medium transition-colors ${
                      viewAngle === 'front' ? 'bg-amber-400 text-black font-bold' : 'text-white/60 hover:text-white'
                    }`}
                  >
                    Front View
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewAngle('back')}
                    className={`px-3 py-1 rounded-lg font-medium transition-colors ${
                      viewAngle === 'back' ? 'bg-amber-400 text-black font-bold' : 'text-white/60 hover:text-white'
                    }`}
                  >
                    Back Print
                  </button>
                </div>
              )}
            </div>

            {/* SoundScan / Luminate Chart Assurance Tag */}
            <div className="w-full mt-4 pt-3 border-t border-white/10 flex items-center justify-between gap-2 text-[10px] text-white/50">
              <div className="flex items-center gap-1 text-emerald-400 truncate">
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                <span className="font-medium truncate">SoundScan / Billboard Eligible</span>
              </div>
              <div className="flex items-center gap-1 font-mono shrink-0">
                <Truck className="w-3 h-3" />
                <span>Tracked</span>
              </div>
            </div>
          </div>

          {/* Product Details & Controls */}
          <div className="p-4 flex flex-col justify-between space-y-4">
            
            <div className="space-y-3.5">
              <div>
                <div className="flex items-center gap-1.5 text-[11px] text-amber-400 font-mono font-bold tracking-wider uppercase">
                  <span>{item.category || item.type}</span>
                  {item.formatVariant && <span>• {item.formatVariant}</span>}
                </div>
                <h2 className="text-xl font-black tracking-tight text-white mt-0.5 leading-snug">
                  {item.name}
                </h2>
                <div className="flex items-baseline gap-2.5 mt-1.5">
                  <span className="text-xl font-black font-mono text-amber-400">
                    ${item.price.toFixed(2)}
                  </span>
                  <span className="text-[11px] text-white/50">Tax included. Free US ship $75+.</span>
                </div>
              </div>

              {/* Stock Meter & Status */}
              <div className="p-3 rounded-xl bg-neutral-900 border border-white/10 space-y-2">
                <div className="flex justify-between text-xs font-medium">
                  <span className="text-white/70">Inventory Status</span>
                  {isSoldOut ? (
                    <span className="text-red-400 font-bold">SOLD OUT</span>
                  ) : item.stock < 50 ? (
                    <span className="text-amber-400 font-bold flex items-center gap-1">
                      <Flame className="w-3.5 h-3.5" /> High Demand: Only {item.stock} left in stock!
                    </span>
                  ) : (
                    <span className="text-emerald-400 font-bold">In Stock ({item.stock} Available)</span>
                  )}
                </div>
                {!isSoldOut && (
                  <div className="w-full h-1.5 bg-neutral-800 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-gradient-to-r from-emerald-500 to-amber-400 rounded-full"
                      style={{ width: `${Math.min(100, (item.stock / (item.totalStockPurchased || 100)) * 100)}%` }}
                    />
                  </div>
                )}
              </div>

              {/* Description */}
              <p className="text-xs text-white/70 leading-relaxed">
                {item.description || 'Official limited-run merchandise manufactured to premium archival standards.'}
              </p>

              {/* Apparel Size Selector */}
              {isApparel && !isSoldOut && (
                <div className="space-y-2">
                  <div className="flex justify-between items-center text-xs">
                    <label className="font-bold text-white/80">Select Size</label>
                    <span className="text-white/40 text-[11px]">Relaxed drop-shoulder fit</span>
                  </div>
                  <div className="grid grid-cols-6 gap-1.5">
                    {sizes.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setSelectedSize(s)}
                        className={`py-2 rounded-xl text-[11px] font-bold font-mono transition-all border ${
                          selectedSize === s
                            ? 'bg-amber-400 text-black border-amber-300 shadow-md scale-[1.02]'
                            : 'bg-neutral-900 text-white/70 border-white/10 hover:border-white/30'
                        }`}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Apparel / Custom Colorway Palette Switcher */}
              {isApparel && (
                <div className="space-y-2">
                  <label className="block text-xs font-bold text-white/80">Colorway</label>
                  <div className="flex flex-wrap gap-2">
                    {COLORWAY_PRESETS.slice(0, 5).map((c) => (
                      <button
                        key={c.name}
                        type="button"
                        onClick={() => setSelectedColor(c.hex)}
                        className={`w-7 h-7 rounded-full border-2 transition-transform ${
                          selectedColor === c.hex ? 'border-amber-400 scale-110 shadow-lg' : 'border-white/20 hover:scale-105'
                        }`}
                        style={{ backgroundColor: c.hex }}
                        title={c.name}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Fabric / Specs Box */}
              {item.fabricDetails && (
                <div className="p-3 rounded-xl bg-white/5 border border-white/10 text-xs space-y-1 text-white/80">
                  <div className="flex items-center gap-1.5 font-bold text-white text-[11px] uppercase tracking-wider">
                    <Layers className="w-3.5 h-3.5 text-amber-400" />
                    <span>Material & Specs</span>
                  </div>
                  <p className="text-[11px] text-white/60">{item.fabricDetails}</p>
                </div>
              )}

              {/* Digital Album Download Included Badge */}
              {(isBundle || item.bundleIncludesAlbum || isMusic) && (
                <div className="p-3 rounded-xl bg-gradient-to-r from-amber-500/10 to-orange-500/10 border border-amber-500/20 text-xs space-y-1">
                  <div className="flex items-center gap-1.5 text-amber-400 font-bold">
                    <Sparkles className="w-4 h-4" />
                    <span>Digital Lossless Master Album Included</span>
                  </div>
                  <p className="text-[11px] text-white/60">
                    High-res 24-bit/96kHz WAV + MP3 download delivered immediately upon checkout confirmation.
                  </p>
                </div>
              )}

              {/* Tracklist Preview for Music / Albums */}
              {albumSongs.length > 0 && (
                <div className="space-y-1.5 pt-2 border-t border-white/10">
                  <div className="flex items-center justify-between text-xs font-bold text-white/80">
                    <span className="flex items-center gap-1.5">
                      <Disc3 className="w-3.5 h-3.5 text-amber-400" />
                      <span>Album Tracklist ({albumSongs.length} Tracks)</span>
                    </span>
                    <span className="text-[10px] text-white/40 font-mono">180g Abbey Road Cut</span>
                  </div>
                  <div className="max-h-24 overflow-y-auto space-y-1 pr-1 text-[11px] text-white/60 divide-y divide-white/5">
                    {albumSongs.slice(0, 6).map((track, idx) => (
                      <div key={track.id} className="pt-1 flex justify-between">
                        <span className="truncate">{idx + 1}. {track.title}</span>
                        <span className="font-mono text-white/40">{Math.floor(track.streams / 1000000)}M plays</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Purchase CTA / Sold Out Waitlist */}
            <div className="pt-4 border-t border-white/10">
              {isSoldOut ? (
                <div className="space-y-3">
                  <div className="text-xs text-red-400 font-medium">
                    This item is sold out. Join the restock priority waitlist below:
                  </div>
                  {isWaitlistSubmitted ? (
                    <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-emerald-400 text-xs flex items-center gap-2">
                      <Check className="w-4 h-4" />
                      <span>You're on the list! We will email you before the public restock drop.</span>
                    </div>
                  ) : (
                    <form onSubmit={handleJoinWaitlist} className="flex gap-2">
                      <input
                        type="email"
                        required
                        placeholder="Enter email for restock notification"
                        value={waitlistEmail}
                        onChange={(e) => setWaitlistEmail(e.target.value)}
                        className="flex-1 bg-neutral-900 border border-white/15 rounded-xl px-3 py-2 text-xs text-white placeholder:text-white/30 focus:border-amber-400 focus:outline-none"
                      />
                      <button
                        type="submit"
                        className="px-4 py-2 bg-white hover:bg-neutral-200 text-black font-bold text-xs rounded-xl flex items-center gap-1.5 transition-colors"
                      >
                        <Bell className="w-3.5 h-3.5" />
                        <span>Notify Me</span>
                      </button>
                    </form>
                  )}
                </div>
              ) : (
                <div className="flex gap-3">
                  {/* Quantity Selector */}
                  <div className="flex items-center border border-white/15 rounded-xl bg-neutral-900 px-2 py-1">
                    <button
                      type="button"
                      onClick={() => setQuantity(Math.max(1, quantity - 1))}
                      className="px-2 py-1 text-white/60 hover:text-white text-sm"
                    >
                      -
                    </button>
                    <span className="px-3 text-xs font-mono font-bold text-white">{quantity}</span>
                    <button
                      type="button"
                      onClick={() => setQuantity(Math.min(item.stock, quantity + 1))}
                      className="px-2 py-1 text-white/60 hover:text-white text-sm"
                    >
                      +
                    </button>
                  </div>

                  {/* Add to Cart CTA */}
                  <button
                    type="button"
                    onClick={handleAdd}
                    className="flex-1 py-3.5 px-6 rounded-xl bg-amber-400 hover:bg-amber-300 text-black font-black uppercase tracking-wider text-xs shadow-xl shadow-amber-400/20 flex items-center justify-center gap-2 transition-all transform active:scale-95"
                  >
                    {isAddedAnimation ? (
                      <>
                        <Check className="w-4 h-4" />
                        <span>Added to Cart!</span>
                      </>
                    ) : (
                      <>
                        <ShoppingBag className="w-4 h-4" />
                        <span>Add to Cart • ${(item.price * quantity).toFixed(2)}</span>
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>

          </div>

        </div>
      </motion.div>
    </div>
  );
};
