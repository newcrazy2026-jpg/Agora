import React from 'react';
import { MerchItem } from '../../types';

interface MerchMockupProps {
  item: MerchItem;
  artistName?: string;
  projectName?: string;
  size?: 'sm' | 'md' | 'lg' | 'hero';
  showBack?: boolean;
  className?: string;
}

export const MerchMockup: React.FC<MerchMockupProps> = ({
  item,
  artistName = '',
  projectName = '',
  size = 'md',
  showBack = false,
  className = ''
}) => {
  const isVinyl = item.type === 'Vinyl';
  const isCD = item.type === 'CD';
  const isCassingle = item.type === 'Cassingle';
  const isApparel = item.type === 'Tee' || item.type === 'Hoodie' || item.type === 'Outerwear' || item.type === 'Apparel';
  const isHat = item.type === 'Hat';
  const isPoster = item.type === 'Poster';
  const isBundle = item.isBundle || item.category === 'Bundles';

  const sizeClasses = {
    sm: 'w-24 h-24 text-xs',
    md: 'w-full h-full min-h-[160px]',
    lg: 'w-full aspect-square max-h-[380px]',
    hero: 'w-full aspect-square max-h-[460px]'
  }[size];

  const primaryImage = (showBack && item.backProductImage) ? item.backProductImage : (item.productImage || 'https://images.unsplash.com/photo-1603048588665-791ca8aea617?auto=format&fit=crop&q=80&w=800');
  const waxColor = item.vinylVariantColor || item.color || '#34d399';
  const displayArtist = (artistName || (item as any).artistName || 'KATSEYE').toUpperCase();
  const displayTitle = (projectName || (item as any).projectName || item.name || 'EXCLUSIVE RELEASE').toUpperCase();

  return (
    <div className={`relative flex flex-col items-center justify-between select-none overflow-hidden rounded-none sm:rounded-xl bg-[#202225] p-3 sm:p-4 text-white ${sizeClasses} ${className}`}>
      
      {/* 💿 CD JEWEL CASE MOCKUP (Matching Katseye Gabriela CD Single style) */}
      {isCD && (
        <div className="relative w-full h-full flex flex-col justify-between bg-[#26282c] rounded-lg p-2.5 sm:p-3 overflow-hidden shadow-inner">
          {/* Top Header: Title on Left, Artist on Right */}
          <div className="flex justify-between items-start w-full z-20 mb-2 px-1">
            <span className="text-[#ef4444] font-black text-[10px] sm:text-xs tracking-tight uppercase leading-none truncate max-w-[55%]">
              {displayTitle}
            </span>
            <span className="text-[#ef4444] font-black text-[10px] sm:text-xs tracking-wider uppercase leading-none truncate max-w-[40%] text-right">
              {displayArtist}
            </span>
          </div>

          {/* Center Display: Jewel Case + Sliding CD Disc */}
          <div className="relative flex-1 w-full flex items-center justify-center py-1">
            {/* CD Disc sliding out to the right */}
            <div 
              className="absolute right-1 sm:right-3 w-[58%] aspect-square rounded-full shadow-2xl flex items-center justify-center border border-white/20 transition-transform duration-500 hover:translate-x-3 z-10"
              style={{
                background: `radial-gradient(circle, #18181b 0%, #09090b 50%, #000000 100%)`,
                boxShadow: `0 8px 24px rgba(0,0,0,0.9), inset 0 0 10px rgba(255,255,255,0.15)`
              }}
            >
              {/* CD Disc Grooves and Holographic Laser Sheen */}
              <div className="absolute inset-2 rounded-full border border-white/10 opacity-60 pointer-events-none" />
              <div className="absolute inset-4 rounded-full border border-white/5 opacity-40 pointer-events-none" />
              <div className="absolute inset-7 rounded-full border border-white/10 opacity-30 pointer-events-none" />
              
              {/* Holographic light sheen reflection */}
              <div className="absolute inset-0 rounded-full bg-gradient-to-tr from-transparent via-red-500/20 to-transparent opacity-50 mix-blend-screen pointer-events-none transform -rotate-45" />

              {/* Disc Face Graphic / Title */}
              <div className="absolute top-2.5 text-center w-full px-2">
                <span className="text-[7px] sm:text-[8px] font-black text-[#ef4444] tracking-wider uppercase truncate block">
                  {displayTitle}
                </span>
              </div>

              {/* Center Spindle Hole / Clear Acrylic Ring */}
              <div className="w-[30%] aspect-square rounded-full bg-[#26282c]/90 border-2 border-white/40 shadow-inner flex items-center justify-center">
                <div className="w-[45%] aspect-square rounded-full bg-black border border-white/60 shadow-inner" />
              </div>

              <div className="absolute bottom-2 text-center w-full px-2">
                <span className="text-[6px] font-bold text-white/50 tracking-widest uppercase truncate block">
                  DIGITAL AUDIO
                </span>
              </div>
            </div>

            {/* Jewel Case Frame on the left */}
            <div className="relative z-20 w-[58%] aspect-square rounded-md overflow-hidden shadow-2xl border-2 border-white/30 bg-neutral-900 flex items-center justify-center mr-auto">
              {/* Inlay Artwork */}
              <img 
                src={primaryImage} 
                alt={item.name} 
                className="w-full h-full object-cover"
              />
              {/* Clear jewel case acrylic spine */}
              <div className="absolute top-0 bottom-0 left-0 w-2 sm:w-2.5 bg-white/20 backdrop-blur-sm border-r border-white/30" />
              {/* Plastic gloss reflection across case */}
              <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/25 to-transparent pointer-events-none" />
              {/* CD audio badge */}
              <div className="absolute bottom-1 right-1 bg-black/80 px-1 py-0.5 rounded text-[6px] font-mono text-white/90">
                COMPACT DISC
              </div>
            </div>
          </div>

          <div className="w-full text-center mt-1">
            <span className="text-[9px] font-mono tracking-widest text-zinc-400 uppercase">
              OFFICIAL CD SINGLE
            </span>
          </div>
        </div>
      )}

      {/* 🎵 VINYL MOCKUP (Matching Katseye SIS Soft Is Strong Standard Vinyl style) */}
      {isVinyl && (
        <div className="relative w-full h-full flex flex-col justify-between bg-[#12131e] rounded-lg p-2.5 sm:p-3 overflow-hidden shadow-inner">
          {/* Top Header: Title on Left, Subtitle on Right */}
          <div className="flex justify-between items-start w-full z-20 mb-1 px-1">
            <span className="text-[#a7f3d0] font-black text-[11px] sm:text-xs tracking-wider uppercase leading-none truncate max-w-[45%]">
              {displayTitle.split(' ')[0] || 'VINYL'}
            </span>
            <span className="text-[#a7f3d0] font-black text-[10px] sm:text-xs tracking-wider uppercase leading-none truncate max-w-[50%] text-right">
              {displayTitle.split(' ').slice(1).join(' ') || item.name || 'STANDARD LP'}
            </span>
          </div>

          {/* Center Display: Gatefold Sleeve + Colored Vinyl Record */}
          <div className="relative flex-1 w-full flex items-center justify-center py-1">
            {/* Vinyl Record sliding out to the right */}
            <div 
              className="absolute right-1 sm:right-3 w-[62%] aspect-square rounded-full shadow-2xl flex items-center justify-center border border-white/20 transition-transform duration-500 hover:translate-x-3 z-10"
              style={{
                background: `radial-gradient(circle, #050505 0%, ${waxColor} 45%, #050505 85%, #000000 100%)`,
                boxShadow: `0 10px 30px rgba(0,0,0,0.9), inset 0 0 15px rgba(255,255,255,0.2)`
              }}
            >
              {/* Concentric Grooves */}
              <div className="absolute inset-2 rounded-full border border-white/15 opacity-50 pointer-events-none" />
              <div className="absolute inset-4 rounded-full border border-white/10 opacity-60 pointer-events-none" />
              <div className="absolute inset-7 rounded-full border border-white/15 opacity-40 pointer-events-none" />
              <div className="absolute inset-11 rounded-full border border-white/10 opacity-50 pointer-events-none" />
              
              {/* Holographic light sheen reflection */}
              <div className="absolute inset-0 rounded-full bg-gradient-to-tr from-transparent via-white/15 to-transparent opacity-60 mix-blend-overlay pointer-events-none transform -rotate-45" />

              {/* Center Vinyl Label */}
              <div className="w-[34%] aspect-square rounded-full bg-white text-black overflow-hidden relative shadow-inner flex flex-col items-center justify-center p-1 text-center border border-zinc-400">
                <span className="text-[6px] font-black uppercase tracking-tight truncate w-full">
                  {displayArtist}
                </span>
                <span className="text-[5px] font-bold text-zinc-700 uppercase truncate w-full">
                  {item.name.substring(0, 15)}
                </span>
                <div className="w-1.5 h-1.5 rounded-full bg-black mt-0.5" />
              </div>
            </div>

            {/* Gatefold Jacket on the left */}
            <div className="relative z-20 w-[60%] aspect-square rounded-lg overflow-hidden shadow-2xl border border-white/20 bg-neutral-950 flex flex-col justify-between mr-auto transform -rotate-1">
              <img 
                src={primaryImage} 
                alt={item.name} 
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-black/40 via-transparent to-black/20 pointer-events-none" />
              <div className="absolute top-0 bottom-0 left-0 w-2 bg-neutral-800/90 border-r border-white/15" />
              
              {/* Hype Sticker */}
              <div className="absolute top-1.5 right-1.5 z-20 bg-amber-400 text-black text-[8px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded shadow-md border border-amber-300">
                {item.formatVariant || '180G WAX'}
              </div>
            </div>
          </div>

          {/* Bottom Artist Centered Serif Typography */}
          <div className="w-full text-center mt-1 z-20">
            <span className="text-[#a7f3d0] font-serif font-black text-xs sm:text-sm tracking-widest uppercase">
              {displayArtist}
            </span>
          </div>
        </div>
      )}

      {/* 👕 APPAREL / HOODIE / TEE */}
      {isApparel && (
        <div className="relative w-full h-full flex flex-col justify-between bg-[#18181b] rounded-lg p-3 overflow-hidden shadow-inner">
          <div className="flex justify-between items-center w-full z-20 mb-1">
            <span className="text-zinc-300 font-bold text-[10px] uppercase truncate">{displayTitle}</span>
            <span className="text-amber-400 font-mono text-[9px] font-black uppercase">OFFICIAL APPAREL</span>
          </div>
          <div className="relative flex-1 w-full flex items-center justify-center">
            <div 
              className="relative w-3/4 aspect-square rounded-2xl overflow-hidden shadow-2xl border border-white/10 flex flex-col items-center justify-center p-3"
              style={{ backgroundColor: item.color || '#18181b' }}
            >
              <div className="relative w-3/5 aspect-square rounded-lg overflow-hidden border border-white/15 shadow-md">
                <img src={primaryImage} alt="Graphic" className="w-full h-full object-cover" />
              </div>
            </div>
          </div>
          <div className="w-full text-center mt-1">
            <span className="text-[10px] font-bold text-zinc-300 uppercase">{displayArtist}</span>
          </div>
        </div>
      )}

      {/* 📦 OTHER / BUNDLE / CASSINGLE */}
      {!isVinyl && !isCD && !isApparel && (
        <div className="relative w-full h-full flex flex-col justify-between bg-[#18181b] rounded-lg p-3 overflow-hidden shadow-inner">
          <div className="flex justify-between items-center w-full z-20 mb-1">
            <span className="text-zinc-300 font-bold text-[10px] uppercase truncate">{displayTitle}</span>
            <span className="text-amber-400 font-mono text-[9px] font-black uppercase">{item.type}</span>
          </div>
          <div className="relative flex-1 w-full flex items-center justify-center">
            <div className="relative w-3/4 aspect-square rounded-xl overflow-hidden shadow-2xl border border-white/15 bg-neutral-900 flex items-center justify-center">
              <img src={primaryImage} alt={item.name} className="w-full h-full object-cover" />
            </div>
          </div>
          <div className="w-full text-center mt-1">
            <span className="text-[10px] font-bold text-zinc-300 uppercase">{displayArtist}</span>
          </div>
        </div>
      )}

      {/* Scarcity Status Pin */}
      {item.stock === 0 && (
        <div className="absolute inset-0 z-40 bg-black/80 backdrop-blur-[2px] flex flex-col items-center justify-center text-center p-3">
          <span className="bg-red-600 text-white text-xs font-black uppercase px-3 py-1 rounded-full shadow-lg border border-red-400 tracking-wider animate-pulse">
            SOLD OUT
          </span>
        </div>
      )}
    </div>
  );
};

