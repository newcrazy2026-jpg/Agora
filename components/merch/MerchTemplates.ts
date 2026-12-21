export interface MerchTemplatePreset {
  id: string;
  name: string;
  type: 'Vinyl' | 'CD' | 'Cassingle' | 'Tee' | 'Hoodie' | 'Outerwear' | 'Apparel' | 'Hat' | 'Poster' | 'Accessory' | 'Digital Card';
  category: 'Music' | 'Apparel' | 'Accessories' | 'Limited Drops' | 'Bundles';
  baseCost: number;
  retailPrice: number;
  description: string;
  image: string;
  backImage?: string;
  fabricDetails?: string;
  vinylVariantColor?: string;
  isUkExclusivePreset?: boolean;
  isNumberedDefault?: boolean;
  isFlashSaleDefault?: boolean;
  isBundle?: boolean;
  bundleIncludesAlbum?: boolean;
  isVipLocked?: boolean;
  isTourExclusive?: boolean;
}

export const COLORWAY_PRESETS = [
  { name: 'Pitch Black', hex: '#0a0a0a', textColor: '#ffffff' },
  { name: 'Vintage Bone', hex: '#e3dfd7', textColor: '#111111' },
  { name: 'Onyx Washed', hex: '#262626', textColor: '#ffffff' },
  { name: 'Sage Green', hex: '#637060', textColor: '#ffffff' },
  { name: 'Muted Clay', hex: '#9e624f', textColor: '#ffffff' },
  { name: 'Champagne Gold', hex: '#dfca9e', textColor: '#111111' },
  { name: 'Deep Forest', hex: '#1c2820', textColor: '#ffffff' },
  { name: 'Cobalt Blue', hex: '#1e3a8a', textColor: '#ffffff' },
  { name: 'Oxblood Red', hex: '#581c24', textColor: '#ffffff' },
  { name: 'Bubblegum Pink', hex: '#db2777', textColor: '#ffffff' }
];

export const MERCH_STORE_TEMPLATES: MerchTemplatePreset[] = [
  // 🎵 Collector Vinyl Variants
  {
    id: 'vinyl_gatefold_marble',
    name: 'D2C Exclusive Gatefold 2xLP (Smokey Marble Vinyl)',
    type: 'Vinyl',
    category: 'Music',
    baseCost: 18,
    retailPrice: 48,
    vinylVariantColor: '#b8a99a',
    description: 'Deluxe double 180g marble wax in high-gloss gatefold jacket with 24-page archival lyrics booklet.',
    image: 'https://images.unsplash.com/photo-1603048588665-791ca8aea617?auto=format&fit=crop&q=80&w=800'
  },
  {
    id: 'vinyl_signed_insert',
    name: '180g Heavyweight Vinyl LP (Hand-Signed Art Print Insert)',
    type: 'Vinyl',
    category: 'Music',
    baseCost: 20,
    retailPrice: 55,
    isNumberedDefault: true,
    description: 'Limited pressing with an authentic hand-signed 12" x 12" album lithograph insert.',
    image: 'https://images.unsplash.com/photo-1539375665275-f9dd415ef9ac?auto=format&fit=crop&q=80&w=800'
  },
  {
    id: 'vinyl_target_pink',
    name: 'Target / Retail Exclusive Opaque Bubblegum Pink Vinyl LP',
    type: 'Vinyl',
    category: 'Music',
    baseCost: 16,
    retailPrice: 42,
    vinylVariantColor: '#f472b6',
    description: 'Special retail colorway pressing featuring alternate back jacket artwork and fold-out hype poster.',
    image: 'https://images.unsplash.com/photo-1603048588665-791ca8aea617?auto=format&fit=crop&q=80&w=800'
  },
  {
    id: 'vinyl_picture_disc',
    name: 'Full-Bleed Collector’s Picture Disc Vinyl LP',
    type: 'Vinyl',
    category: 'Music',
    baseCost: 22,
    retailPrice: 50,
    description: 'Double-sided full-color direct vinyl lacquer pressing in heavyweight clear PVC collector envelope.',
    image: 'https://images.unsplash.com/photo-1539375665275-f9dd415ef9ac?auto=format&fit=crop&q=80&w=800'
  },
  {
    id: 'vinyl_zoetrope_anim',
    name: 'Zoetrope Animated Optical Motion Vinyl LP',
    type: 'Vinyl',
    category: 'Limited Drops',
    baseCost: 24,
    retailPrice: 65,
    isNumberedDefault: true,
    description: 'Hypnotic animated zoetrope vinyl artwork that comes alive under phone strobe or 30fps camera playback.',
    image: 'https://images.unsplash.com/photo-1539375665275-f9dd415ef9ac?auto=format&fit=crop&q=80&w=800'
  },

  // 📦 Deluxe Box Sets & Bundles (Billboard 200 activity)
  {
    id: 'box_set_deluxe_archive',
    name: 'Super Deluxe Numbered Box Set (Vinyl + CD + Tour Laminate + Book)',
    type: 'Accessory',
    category: 'Bundles',
    baseCost: 38,
    retailPrice: 125,
    isNumberedDefault: true,
    isBundle: true,
    bundleIncludesAlbum: true,
    description: 'Rigid foil-embossed slipcase box containing 2xLP Vinyl, Deluxe Digipak CD, 80-page hardcover studio photo book, VIP replica tour laminate, and art prints.',
    image: 'https://images.unsplash.com/photo-1544816153-0973055361b2?auto=format&fit=crop&q=80&w=800'
  },
  {
    id: 'bundle_tee_vinyl_digital',
    name: 'Era Capsule Bundle: Heavyweight Graphic Tee + Vinyl LP + Lossless Download',
    type: 'Apparel',
    category: 'Bundles',
    baseCost: 28,
    retailPrice: 75,
    isBundle: true,
    bundleIncludesAlbum: true,
    fabricDetails: '100% 280GSM heavy combed cotton tee + 180g vinyl + lossless WAV digital download.',
    description: 'Official Billboard 200 Chart Bundle. Includes custom era washed tee, 180g standard vinyl, and instant digital album delivery.',
    image: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&q=80&w=800'
  },

  // 🇬🇧 UK & US Chart Singles (Hot 100 & OCC #1 Battle Singles)
  {
    id: 'uk_cd_maxi_signed',
    name: '4-Track Maxi-CD Single (Hand-Signed Art Card)',
    type: 'CD',
    category: 'Music',
    baseCost: 3,
    retailPrice: 7, // £4.99
    isUkExclusivePreset: true,
    description: 'Lead single + BBC Live Lounge Acoustic + Instrumental + Unreleased Demo with hand-signed UK art print. 100% OCC compliant.',
    image: 'https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?auto=format&fit=crop&q=80&w=800'
  },
  {
    id: 'uk_vinyl_7_london_night',
    name: '7" "London Night" Oxblood Splatter Vinyl Single',
    type: 'Vinyl',
    category: 'Music',
    baseCost: 6,
    retailPrice: 16,
    isUkExclusivePreset: true,
    vinylVariantColor: '#7f1d1d',
    description: 'Heavyweight 45 RPM 7" single with unreleased B-side, master tape callouts, and embossed jacket.',
    image: 'https://images.unsplash.com/photo-1603048588665-791ca8aea617?auto=format&fit=crop&q=80&w=800'
  },
  {
    id: 'cassette_midweek_flash',
    name: '48-Hour Midweek Chart Battle Cassingle',
    type: 'Cassingle',
    category: 'Limited Drops',
    baseCost: 4,
    retailPrice: 12,
    isFlashSaleDefault: true,
    description: 'Neon tinted shell cassingle dropped exclusively for 48 hours to clinch peak chart positioning.',
    image: 'https://images.unsplash.com/photo-1544816153-0973055361b2?auto=format&fit=crop&q=80&w=800'
  },
  {
    id: 'cd_holographic_slipcase',
    name: 'Holographic Foil Slipcase CD Single',
    type: 'CD',
    category: 'Music',
    baseCost: 4,
    retailPrice: 14,
    description: 'Reflective silver rainbow foil slipcase featuring unreleased acoustic version and foldout lyric poster.',
    image: 'https://images.unsplash.com/photo-1535992165812-68d1861aa71e?auto=format&fit=crop&q=80&w=800'
  },

  // 👕 Apparel (Hoodies, Washed Tees, Zip-ups)
  {
    id: 'hoodie_480gsm_boxy',
    name: '480GSM Ultra-Heavy French Terry Boxy Hoodie',
    type: 'Hoodie',
    category: 'Apparel',
    baseCost: 32,
    retailPrice: 110,
    fabricDetails: '480GSM 100% organic French Terry cotton, double-layered hood without drawstrings, kangaroo pocket, pre-shrunk vintage wash.',
    description: 'High-density custom dyed luxury streetwear hoodie with blind debossed chest logo and signature era tour dates on back.',
    image: 'https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&q=80&w=800'
  },
  {
    id: 'tee_vintage_washed',
    name: '260GSM Vintage Washed Oversized Graphic Tee',
    type: 'Tee',
    category: 'Apparel',
    baseCost: 14,
    retailPrice: 50,
    fabricDetails: '260GSM single jersey cotton, enzyme stone washed for vintage drape, thick 1.25" rib collar, drop shoulder fit.',
    description: 'Distressed vintage aesthetic screenprinted with archival studio photography and lyrics graphic on reverse.',
    image: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&q=80&w=800'
  },
  {
    id: 'zipup_thermal_fleece',
    name: 'Heavy Waffle Thermal Lined Full-Zip Jacket',
    type: 'Outerwear',
    category: 'Apparel',
    baseCost: 42,
    retailPrice: 145,
    fabricDetails: 'Custom waffle knit thermal lining, two-way YKK matte metal zipper, custom metal tag.',
    description: 'Relaxed outerwear zip-up engineered for stadium tour comfort with discrete embroidered insignia.',
    image: 'https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&q=80&w=800'
  },
  {
    id: 'pants_relax_sweat',
    name: '400GSM Relaxed Cuffed Heavyweight Sweatpants',
    type: 'Apparel',
    category: 'Apparel',
    baseCost: 26,
    retailPrice: 90,
    fabricDetails: '400GSM loopback cotton, deep zippered side pockets, cotton round drawcords with metal aglets.',
    description: 'Tailored oversized sweatpants with tonal embroidery on left thigh and raw-edge leg cuffs.',
    image: 'https://images.unsplash.com/photo-1542332213-31f87348057f?auto=format&fit=crop&q=80&w=800'
  },

  // 🧢 Accessories & Art
  {
    id: 'hat_dad_curved',
    name: 'Washed Twill 6-Panel Dad Cap (Antique Brass Clasp)',
    type: 'Hat',
    category: 'Accessories',
    baseCost: 9,
    retailPrice: 38,
    fabricDetails: '100% Chino cotton twill, unstructured soft crown, custom engraved brass back clasp.',
    description: 'Low-profile dad cap with tonal 3D puff embroidery of the artist monogram.',
    image: 'https://images.unsplash.com/photo-1588850561407-ed78c282e89b?auto=format&fit=crop&q=80&w=800'
  },
  {
    id: 'poster_giclee_foil',
    name: 'Archival Giclée Fine Art Lithograph (Silver Foil Stamp)',
    type: 'Poster',
    category: 'Accessories',
    baseCost: 8,
    retailPrice: 35,
    isNumberedDefault: true,
    description: '18" x 24" heavyweight 300GSM Hahnemühle archival rag print with embossed studio seal and metallic foil stamping.',
    image: 'https://images.unsplash.com/photo-1583508915901-b5f84c1dcde1?auto=format&fit=crop&q=80&w=800'
  },
  {
    id: 'tote_heavy_canvas',
    name: '24oz Heavy Natural Duck Canvas Utility Tote',
    type: 'Accessory',
    category: 'Accessories',
    baseCost: 7,
    retailPrice: 32,
    fabricDetails: '24oz unbleached organic duck canvas, reinforced box-stitched webbing handles, interior zip key pocket.',
    description: 'Rugged record-collector tote bag sized perfectly to carry up to 20 vinyl records safely.',
    image: 'https://images.unsplash.com/photo-1544816153-0973055361b2?auto=format&fit=crop&q=80&w=800'
  },

  // 🔒 VIP Fan Club & Tour Exclusives
  {
    id: 'vip_signed_tour_jacket',
    name: 'VIP Vault: Hand-Embroidered Tour Crew Jacket (Numbered 1 of 300)',
    type: 'Outerwear',
    category: 'Limited Drops',
    baseCost: 70,
    retailPrice: 280,
    isVipLocked: true,
    isNumberedDefault: true,
    isTourExclusive: true,
    fabricDetails: 'Melton wool body, genuine grain leather sleeves, quilted satin interior lining.',
    description: 'Passcode locked VIP drop. The official tour-staff exclusive jacket with customized embroidery and individual serial plaque.',
    image: 'https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&q=80&w=800'
  }
];
