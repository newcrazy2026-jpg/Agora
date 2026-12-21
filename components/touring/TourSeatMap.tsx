import React, { useState, useMemo } from 'react';
import { TourVenue, TourType } from '../../types';

export interface SeatSection {
  id: string;
  name: string;
  tierName: string;
  category: 'VIP Packages' | 'Floor' | 'Lower Level' | 'Club Level' | 'Upper Level' | 'Accessible';
  capacity: number;
  color: string;
  svgPath?: string;
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  rotation?: number;
  shape?: 'rect' | 'arc' | 'circle' | 'polygon';
  points?: string;
}

interface TourSeatMapProps {
  venue: TourVenue | null;
  tourType: TourType;
  stageLayout: 'End Stage' | 'Center Stage' | 'In The Round' | 'Thrust Stage';
  customPrices: Record<string, number>;
  onSelectTier?: (tierName: string) => void;
  selectedTier?: string | null;
  salesPct?: number;
}

export const TIER_COLORS: Record<string, { fill: string; border: string; text: string; bg: string }> = {
  'VIP Packages': { fill: '#9333ea', border: '#a855f7', text: '#d8b4fe', bg: 'rgba(147,51,234,0.15)' },
  'Floor': { fill: '#06b6d4', border: '#22d3ee', text: '#67e8f9', bg: 'rgba(6,182,212,0.15)' },
  'Lower Level': { fill: '#10b981', border: '#34d399', text: '#6ee7b7', bg: 'rgba(16,185,129,0.15)' },
  'Club Level': { fill: '#f59e0b', border: '#fbbf24', text: '#fde68a', bg: 'rgba(245,158,11,0.15)' },
  'Upper Level': { fill: '#f43f5e', border: '#fb7185', text: '#fecdd3', bg: 'rgba(244,63,94,0.15)' },
  'Accessible': { fill: '#3b82f6', border: '#60a5fa', text: '#93c5fd', bg: 'rgba(59,130,246,0.15)' },
};

export const TourSeatMap: React.FC<TourSeatMapProps> = ({
  venue,
  tourType,
  stageLayout,
  customPrices,
  onSelectTier,
  selectedTier,
  salesPct = 85
}) => {
  const [zoom, setZoom] = useState(1);
  const [showLabels, setShowLabels] = useState(true);
  const [hoveredSection, setHoveredSection] = useState<SeatSection | null>(null);

  const capacity = venue?.capacity || 50000;
  const isStadium = tourType === TourType.STADIUM_TOUR || capacity > 35000;
  const isArena = tourType === TourType.ARENA_TOUR || (capacity > 8000 && capacity <= 35000);
  const isTheater = tourType === TourType.THEATER_TOUR || (capacity > 1000 && capacity <= 8000);

  // Generate sections based on venue type and stage layout
  const sections = useMemo(() => {
    const list: SeatSection[] = [];
    const floorCap = Math.floor(capacity * 0.22);
    const vipCap = Math.floor(capacity * 0.08);
    const lowerCap = Math.floor(capacity * 0.35);
    const clubCap = Math.floor(capacity * 0.15);
    const upperCap = Math.floor(capacity * 0.17);
    const accCap = Math.floor(capacity * 0.03);

    // Floor / Pit
    if (stageLayout === 'Center Stage' || stageLayout === 'In The Round') {
      list.push({
        id: 'fl-1',
        name: 'Floor North (GA Pit)',
        tierName: 'Floor',
        category: 'Floor',
        capacity: Math.floor(floorCap / 4),
        color: TIER_COLORS['Floor'].fill,
        shape: 'rect',
        x: 230,
        y: 190,
        width: 140,
        height: 45
      });
      list.push({
        id: 'fl-2',
        name: 'Floor South (GA Pit)',
        tierName: 'Floor',
        category: 'Floor',
        capacity: Math.floor(floorCap / 4),
        color: TIER_COLORS['Floor'].fill,
        shape: 'rect',
        x: 230,
        y: 365,
        width: 140,
        height: 45
      });
      list.push({
        id: 'fl-3',
        name: 'Floor West',
        tierName: 'Floor',
        category: 'Floor',
        capacity: Math.floor(floorCap / 4),
        color: TIER_COLORS['Floor'].fill,
        shape: 'rect',
        x: 170,
        y: 250,
        width: 45,
        height: 100
      });
      list.push({
        id: 'fl-4',
        name: 'Floor East',
        tierName: 'Floor',
        category: 'Floor',
        capacity: Math.floor(floorCap / 4),
        color: TIER_COLORS['Floor'].fill,
        shape: 'rect',
        x: 385,
        y: 250,
        width: 45,
        height: 100
      });
    } else if (stageLayout === 'Thrust Stage') {
      list.push({
        id: 'fl-a',
        name: 'Pit Left (Catwalk)',
        tierName: 'Floor',
        category: 'Floor',
        capacity: Math.floor(floorCap * 0.4),
        color: TIER_COLORS['Floor'].fill,
        shape: 'rect',
        x: 190,
        y: 215,
        width: 90,
        height: 120
      });
      list.push({
        id: 'fl-b',
        name: 'Pit Right (Catwalk)',
        tierName: 'Floor',
        category: 'Floor',
        capacity: Math.floor(floorCap * 0.4),
        color: TIER_COLORS['Floor'].fill,
        shape: 'rect',
        x: 320,
        y: 215,
        width: 90,
        height: 120
      });
      list.push({
        id: 'fl-c',
        name: 'Rear GA Floor',
        tierName: 'Floor',
        category: 'Floor',
        capacity: Math.floor(floorCap * 0.2),
        color: TIER_COLORS['Floor'].fill,
        shape: 'rect',
        x: 210,
        y: 345,
        width: 180,
        height: 55
      });
    } else {
      // Standard End Stage
      list.push({
        id: 'fl-1',
        name: 'Floor Pit A',
        tierName: 'Floor',
        category: 'Floor',
        capacity: Math.floor(floorCap * 0.45),
        color: TIER_COLORS['Floor'].fill,
        shape: 'rect',
        x: 210,
        y: 220,
        width: 85,
        height: 100
      });
      list.push({
        id: 'fl-2',
        name: 'Floor Pit B',
        tierName: 'Floor',
        category: 'Floor',
        capacity: Math.floor(floorCap * 0.45),
        color: TIER_COLORS['Floor'].fill,
        shape: 'rect',
        x: 305,
        y: 220,
        width: 85,
        height: 100
      });
      list.push({
        id: 'fl-3',
        name: 'Soundboard Floor C',
        tierName: 'Floor',
        category: 'Floor',
        capacity: Math.floor(floorCap * 0.1),
        color: TIER_COLORS['Floor'].fill,
        shape: 'rect',
        x: 210,
        y: 330,
        width: 180,
        height: 45
      });
    }

    // VIP Lounges / Risers
    list.push({
      id: 'vip-l',
      name: 'VIP Diamond Lounge (Left)',
      tierName: 'VIP Packages',
      category: 'VIP Packages',
      capacity: Math.floor(vipCap / 2),
      color: TIER_COLORS['VIP Packages'].fill,
      shape: 'rect',
      x: 140,
      y: 190,
      width: 40,
      height: 90
    });
    list.push({
      id: 'vip-r',
      name: 'VIP Diamond Lounge (Right)',
      tierName: 'VIP Packages',
      category: 'VIP Packages',
      capacity: Math.floor(vipCap / 2),
      color: TIER_COLORS['VIP Packages'].fill,
      shape: 'rect',
      x: 420,
      y: 190,
      width: 40,
      height: 90
    });

    // Lower Level 100s (Curving Stadium / Arena Bowl)
    const lowerSectionsCount = 10;
    const lowerStepCap = Math.floor(lowerCap / lowerSectionsCount);
    const angles = [-140, -110, -80, -50, -20, 20, 50, 80, 110, 140];
    angles.forEach((deg, i) => {
      const rad = (deg * Math.PI) / 180;
      const r = 210;
      const cx = 300 + Math.sin(rad) * r;
      const cy = 290 + Math.cos(rad) * r * 0.75;
      list.push({
        id: `sec-10${i + 1}`,
        name: `Section 10${i + 1}`,
        tierName: 'Lower Level',
        category: 'Lower Level',
        capacity: lowerStepCap,
        color: TIER_COLORS['Lower Level'].fill,
        shape: 'circle',
        x: cx,
        y: cy,
        width: 32,
        height: 32
      });
    });

    // Club Level 200s (Mid tier bowl)
    const clubSectionsCount = 8;
    const clubStepCap = Math.floor(clubCap / clubSectionsCount);
    const clubAngles = [-130, -95, -60, -25, 25, 60, 95, 130];
    clubAngles.forEach((deg, i) => {
      const rad = (deg * Math.PI) / 180;
      const r = 250;
      const cx = 300 + Math.sin(rad) * r;
      const cy = 290 + Math.cos(rad) * r * 0.78;
      list.push({
        id: `sec-20${i + 1}`,
        name: `Club 20${i + 1}`,
        tierName: 'Club Level',
        category: 'Club Level',
        capacity: clubStepCap,
        color: TIER_COLORS['Club Level'].fill,
        shape: 'circle',
        x: cx,
        y: cy,
        width: 26,
        height: 26
      });
    });

    // Upper Level 300s (Upper Deck)
    const upperSectionsCount = 10;
    const upperStepCap = Math.floor(upperCap / upperSectionsCount);
    const upperAngles = [-145, -115, -85, -55, -25, 25, 55, 85, 115, 145];
    upperAngles.forEach((deg, i) => {
      const rad = (deg * Math.PI) / 180;
      const r = 285;
      const cx = 300 + Math.sin(rad) * r;
      const cy = 290 + Math.cos(rad) * r * 0.82;
      list.push({
        id: `sec-30${i + 1}`,
        name: `Upper 30${i + 1}`,
        tierName: 'Upper Level',
        category: 'Upper Level',
        capacity: upperStepCap,
        color: TIER_COLORS['Upper Level'].fill,
        shape: 'circle',
        x: cx,
        y: cy,
        width: 22,
        height: 22
      });
    });

    // Accessible Seating Sections
    list.push({
      id: 'acc-1',
      name: 'Accessible Platform A',
      tierName: 'Accessible',
      category: 'Accessible',
      capacity: Math.floor(accCap / 2),
      color: TIER_COLORS['Accessible'].fill,
      shape: 'rect',
      x: 165,
      y: 330,
      width: 35,
      height: 25
    });
    list.push({
      id: 'acc-2',
      name: 'Accessible Platform B',
      tierName: 'Accessible',
      category: 'Accessible',
      capacity: Math.floor(accCap / 2),
      color: TIER_COLORS['Accessible'].fill,
      shape: 'rect',
      x: 400,
      y: 330,
      width: 35,
      height: 25
    });

    return list;
  }, [capacity, stageLayout]);

  const handleZoom = (delta: number) => {
    setZoom(prev => Math.min(1.8, Math.max(0.7, prev + delta)));
  };

  const getPrice = (tierName: string) => {
    return customPrices[tierName] || (tierName === 'VIP Packages' ? 899 : tierName === 'Floor' ? 499 : tierName === 'Lower Level' ? 299 : tierName === 'Club Level' ? 199 : tierName === 'Upper Level' ? 129 : 99);
  };

  return (
    <div className="relative w-full h-full flex flex-col bg-[#0b0e14] rounded-2xl border border-white/5 overflow-hidden shadow-2xl">
      {/* Top Map Toolbar */}
      <div className="px-3.5 py-2.5 border-b border-white/5 bg-[#0e121b]/90 flex flex-wrap items-center justify-between gap-2 text-xs z-10">
        <div className="flex flex-wrap items-center gap-1.5 min-w-0">
          <span className="px-2 py-0.5 rounded-full bg-cyan-500/15 border border-cyan-500/30 text-cyan-400 font-mono text-[9px] font-bold">
            {stageLayout}
          </span>
          <span className="text-zinc-400 text-[10px] font-medium truncate">
            {venue?.name || 'Selected Stadium'} ({capacity.toLocaleString()})
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setShowLabels(!showLabels)}
            className={`px-2 py-1 rounded-lg border text-[10px] font-medium transition-all ${
              showLabels ? 'bg-white/10 text-white border-white/20' : 'bg-transparent text-zinc-400 border-white/5 hover:text-white'
            }`}
          >
            Labels {showLabels ? 'ON' : 'OFF'}
          </button>
          <button
            onClick={() => handleZoom(0.15)}
            className="w-6 h-6 rounded-lg bg-zinc-900 border border-white/10 hover:bg-zinc-800 text-white flex items-center justify-center font-bold text-xs"
            title="Zoom In"
          >
            +
          </button>
          <button
            onClick={() => handleZoom(-0.15)}
            className="w-6 h-6 rounded-lg bg-zinc-900 border border-white/10 hover:bg-zinc-800 text-white flex items-center justify-center font-bold text-xs"
            title="Zoom Out"
          >
            −
          </button>
          <button
            onClick={() => setZoom(1)}
            className="px-2 py-1 rounded-lg bg-zinc-900 border border-white/10 hover:bg-zinc-800 text-zinc-400 hover:text-white text-[9px] font-mono"
            title="Reset Zoom"
          >
            Reset
          </button>
        </div>
      </div>

      {/* SVG Canvas Stage & Seat Map Container */}
      <div className="relative flex-1 w-full h-full flex items-center justify-center overflow-hidden p-3 select-none">
        <div 
          className="transition-transform duration-300 ease-out origin-center w-full flex justify-center"
          style={{ transform: `scale(${zoom})` }}
        >
          <svg
            viewBox="0 0 600 580"
            className="w-full max-w-[360px] h-auto aspect-[600/580] drop-shadow-[0_20px_50px_rgba(0,0,0,0.8)]"
          >
            <defs>
              {/* Radial gradient for stage lighting glow */}
              <radialGradient id="stageGlow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.45" />
                <stop offset="60%" stopColor="#0ea5e9" stopOpacity="0.15" />
                <stop offset="100%" stopColor="#0b0e14" stopOpacity="0" />
              </radialGradient>
              <radialGradient id="bowlBg" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#141925" stopOpacity="0.9" />
                <stop offset="100%" stopColor="#090b11" stopOpacity="0.95" />
              </radialGradient>
              <linearGradient id="stageSurface" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#1e293b" />
                <stop offset="100%" stopColor="#0f172a" />
              </linearGradient>
            </defs>

            {/* Stadium Outer Concrete Rim */}
            <ellipse cx="300" cy="290" rx="275" ry="240" fill="url(#bowlBg)" stroke="#1e293b" strokeWidth="3" />
            <ellipse cx="300" cy="290" rx="265" ry="230" fill="none" stroke="#334155" strokeWidth="1" strokeDasharray="4 4" opacity="0.4" />

            {/* Stage Glow Area */}
            <ellipse cx="300" cy={stageLayout === 'Center Stage' || stageLayout === 'In The Round' ? '300' : '170'} rx="160" ry="120" fill="url(#stageGlow)" />

            {/* --- Render Stage Based on Layout --- */}
            {stageLayout === 'Center Stage' && (
              <g className="transition-all duration-500">
                <circle cx="300" cy="300" r="45" fill="url(#stageSurface)" stroke="#38bdf8" strokeWidth="3" />
                <circle cx="300" cy="300" r="30" fill="#0f172a" stroke="#0ea5e9" strokeWidth="1" strokeDasharray="3 3" />
                <text x="300" y="304" fill="#38bdf8" textAnchor="middle" fontSize="11" fontWeight="bold" fontFamily="monospace">
                  STAGE 360°
                </text>
              </g>
            )}

            {stageLayout === 'In The Round' && (
              <g className="transition-all duration-500">
                <circle cx="300" cy="300" r="50" fill="url(#stageSurface)" stroke="#a855f7" strokeWidth="3" />
                <polygon points="280,260 320,260 335,300 320,340 280,340 265,300" fill="#1e1b4b" stroke="#c084fc" strokeWidth="1" />
                <text x="300" y="304" fill="#e9d5ff" textAnchor="middle" fontSize="10" fontWeight="bold" fontFamily="monospace">
                  ROUND RIG
                </text>
              </g>
            )}

            {stageLayout === 'Thrust Stage' && (
              <g className="transition-all duration-500">
                {/* Main Back Stage */}
                <rect x="220" y="115" width="160" height="50" rx="6" fill="url(#stageSurface)" stroke="#38bdf8" strokeWidth="2.5" />
                {/* Catwalk Runway */}
                <polygon points="285,165 315,165 315,260 330,270 300,300 270,270 285,260" fill="#0369a1" stroke="#38bdf8" strokeWidth="2" />
                <text x="300" y="145" fill="#f8fafc" textAnchor="middle" fontSize="11" fontWeight="bold" fontFamily="monospace">
                  MAIN STAGE
                </text>
                <text x="300" y="275" fill="#bae6fd" textAnchor="middle" fontSize="8" fontWeight="bold">
                  B-STAGE
                </text>
              </g>
            )}

            {stageLayout === 'End Stage' && (
              <g className="transition-all duration-500">
                {/* Massive End Stage */}
                <rect x="200" y="110" width="200" height="60" rx="8" fill="url(#stageSurface)" stroke="#38bdf8" strokeWidth="3" />
                {/* Sound towers */}
                <rect x="180" y="110" width="16" height="60" rx="3" fill="#0f172a" stroke="#64748b" strokeWidth="1.5" />
                <rect x="404" y="110" width="16" height="60" rx="3" fill="#0f172a" stroke="#64748b" strokeWidth="1.5" />
                {/* Catwalk stub */}
                <polygon points="285,170 315,170 310,200 290,200" fill="#0284c7" stroke="#38bdf8" strokeWidth="1.5" />
                <text x="300" y="145" fill="#ffffff" textAnchor="middle" fontSize="12" fontWeight="bold" letterSpacing="1" fontFamily="monospace">
                  ★ MAIN STAGE ★
                </text>
              </g>
            )}

            {/* --- Seating Sections --- */}
            {sections.map(section => {
              const isSelected = selectedTier === section.tierName;
              const isHovered = hoveredSection?.id === section.id;
              const price = getPrice(section.tierName);
              const tierInfo = TIER_COLORS[section.category] || TIER_COLORS['Floor'];

              if (section.shape === 'rect') {
                return (
                  <g
                    key={section.id}
                    className="cursor-pointer transition-all duration-200"
                    onMouseEnter={() => setHoveredSection(section)}
                    onMouseLeave={() => setHoveredSection(null)}
                    onClick={() => onSelectTier?.(section.tierName)}
                  >
                    <rect
                      x={section.x}
                      y={section.y}
                      width={section.width}
                      height={section.height}
                      rx="6"
                      fill={isHovered ? tierInfo.border : isSelected ? tierInfo.border : tierInfo.fill}
                      stroke={isSelected ? '#ffffff' : tierInfo.border}
                      strokeWidth={isSelected ? 3 : 1.5}
                      opacity={isSelected ? 1 : isHovered ? 0.95 : 0.8}
                    />
                    {showLabels && section.width && section.width > 40 && (
                      <text
                        x={(section.x || 0) + (section.width || 0) / 2}
                        y={(section.y || 0) + (section.height || 0) / 2 + 4}
                        textAnchor="middle"
                        fill="#ffffff"
                        fontSize="9"
                        fontWeight="bold"
                        className="pointer-events-none select-none font-mono"
                      >
                        ${price}
                      </text>
                    )}
                  </g>
                );
              }

              return (
                <g
                  key={section.id}
                  className="cursor-pointer transition-all duration-200"
                  onMouseEnter={() => setHoveredSection(section)}
                  onMouseLeave={() => setHoveredSection(null)}
                  onClick={() => onSelectTier?.(section.tierName)}
                >
                  <circle
                    cx={section.x}
                    cy={section.y}
                    r={(section.width || 24) / 2}
                    fill={isHovered ? tierInfo.border : isSelected ? tierInfo.border : tierInfo.fill}
                    stroke={isSelected ? '#ffffff' : tierInfo.border}
                    strokeWidth={isSelected ? 3 : 1.5}
                    opacity={isSelected ? 1 : isHovered ? 1 : 0.8}
                  />
                  {showLabels && (
                    <text
                      x={section.x}
                      y={(section.y || 0) + 3}
                      textAnchor="middle"
                      fill="#ffffff"
                      fontSize="8"
                      fontWeight="bold"
                      className="pointer-events-none select-none font-mono"
                    >
                      ${price}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>

        {/* Hover Tooltip Card */}
        {hoveredSection && (
          <div className="absolute top-3 left-3 right-3 pointer-events-none z-20 bg-black/90 backdrop-blur-md border border-white/20 p-2.5 rounded-xl shadow-2xl space-y-1 animate-in fade-in duration-150">
            <div className="flex items-center gap-2">
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: TIER_COLORS[hoveredSection.category]?.fill }}
              />
              <p className="text-[11px] font-black uppercase text-white font-mono truncate">{hoveredSection.name}</p>
            </div>
            <p className="text-[10px] text-zinc-300 font-medium">Category: {hoveredSection.tierName}</p>
            <div className="flex items-center justify-between gap-2 text-xs pt-1 border-t border-white/10">
              <div>
                <p className="text-[8px] text-zinc-400 uppercase font-mono">Price</p>
                <p className="text-emerald-400 font-bold font-mono text-[11px]">${getPrice(hoveredSection.tierName)}</p>
              </div>
              <div>
                <p className="text-[8px] text-zinc-400 uppercase font-mono">Seats</p>
                <p className="text-white font-bold font-mono text-[11px]">{hoveredSection.capacity.toLocaleString()}</p>
              </div>
              <div>
                <p className="text-[8px] text-zinc-400 uppercase font-mono">Yield</p>
                <p className="text-cyan-400 font-bold font-mono text-[11px]">
                  ${(hoveredSection.capacity * getPrice(hoveredSection.tierName)).toLocaleString()}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Map Legend Footer */}
      <div className="px-3.5 py-2 border-t border-white/5 bg-[#090b10] flex flex-wrap items-center justify-between gap-2 text-[9px] font-mono text-zinc-400">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="text-zinc-500 font-bold uppercase tracking-wider">STATUS:</span>
          <div className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            <span>Avail</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-blue-500" />
            <span>Low</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-amber-500" />
            <span>Fast</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-rose-500" />
            <span>Sold Out</span>
          </div>
        </div>

        <p className="text-zinc-500">Tap section to edit price</p>
      </div>
    </div>
  );
};

export default TourSeatMap;
