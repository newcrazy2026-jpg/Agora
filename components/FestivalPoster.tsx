import React, { useState } from 'react';
import { FestivalPosterData } from '../types';
import { Maximize2, X } from 'lucide-react';

interface FestivalPosterProps {
  poster: FestivalPosterData;
  compact?: boolean;
  expandable?: boolean;
  className?: string;
}

const PatternBackdrop: React.FC<{ pattern: FestivalPosterData['theme']['pattern']; accent: string }> = ({ pattern, accent }) => {
  if (pattern === 'desert') {
    return (
      <svg className="absolute inset-0 w-full h-full opacity-20 pointer-events-none" viewBox="0 0 400 500" preserveAspectRatio="none">
        <circle cx="200" cy="115" r="78" fill={accent} fillOpacity="0.35" />
        <path d="M0 390 Q110 340 200 375 T400 360 L400 500 L0 500 Z" fill={accent} fillOpacity="0.22" />
        <path d="M0 430 Q140 395 260 420 T400 410 L400 500 L0 500 Z" fill={accent} fillOpacity="0.35" />
      </svg>
    );
  }
  if (pattern === 'royal') {
    return (
      <svg className="absolute inset-0 w-full h-full opacity-15 pointer-events-none" viewBox="0 0 400 500" preserveAspectRatio="none">
        <rect x="14" y="14" width="372" height="472" fill="none" stroke={accent} strokeWidth="2" />
        <rect x="22" y="22" width="356" height="456" fill="none" stroke={accent} strokeWidth="0.75" strokeDasharray="4 4" />
        <circle cx="200" cy="80" r="110" fill="none" stroke={accent} strokeWidth="0.8" />
      </svg>
    );
  }
  if (pattern === 'neon') {
    return (
      <svg className="absolute inset-0 w-full h-full opacity-25 pointer-events-none" viewBox="0 0 400 500" preserveAspectRatio="none">
        <polygon points="0,0 160,0 70,500 0,500" fill={accent} fillOpacity="0.14" />
        <polygon points="280,0 400,0 400,320 190,500" fill={accent} fillOpacity="0.1" />
        <line x1="0" y1="95" x2="400" y2="95" stroke={accent} strokeWidth="1" strokeOpacity="0.4" />
      </svg>
    );
  }
  if (pattern === 'botanical') {
    return (
      <svg className="absolute inset-0 w-full h-full opacity-20 pointer-events-none" viewBox="0 0 400 500" preserveAspectRatio="none">
        <circle cx="340" cy="70" r="95" fill={accent} fillOpacity="0.2" />
        <path d="M-20 440 C90 360 220 460 420 350 L420 510 L-20 510 Z" fill={accent} fillOpacity="0.18" />
      </svg>
    );
  }
  if (pattern === 'sunset') {
    return (
      <svg className="absolute inset-0 w-full h-full opacity-25 pointer-events-none" viewBox="0 0 400 500" preserveAspectRatio="none">
        <circle cx="200" cy="145" r="90" fill={accent} fillOpacity="0.28" />
        <rect x="0" y="138" width="400" height="3" fill={accent} fillOpacity="0.2" />
        <rect x="0" y="152" width="400" height="5" fill={accent} fillOpacity="0.25" />
        <rect x="0" y="170" width="400" height="8" fill={accent} fillOpacity="0.3" />
      </svg>
    );
  }
  return (
    <svg className="absolute inset-0 w-full h-full opacity-15 pointer-events-none" viewBox="0 0 400 500" preserveAspectRatio="none">
      <line x1="24" y1="0" x2="24" y2="500" stroke={accent} strokeWidth="1" />
      <line x1="376" y1="0" x2="376" y2="500" stroke={accent} strokeWidth="1" />
      <line x1="0" y1="108" x2="400" y2="108" stroke={accent} strokeWidth="1.5" />
    </svg>
  );
};

export const FestivalPoster: React.FC<FestivalPosterProps> = ({
  poster,
  compact = false,
  expandable = true,
  className = '',
}) => {
  const [isZoomed, setIsZoomed] = useState(false);

  const fontClass =
    poster.theme.fontStyle === 'serif'
      ? "font-['Playfair_Display',serif]"
      : poster.theme.fontStyle === 'condensed'
      ? "font-['Oswald',sans-serif]"
      : "font-['Plus_Jakarta_Sans',sans-serif]";

  const isPlayer = (name: string) => name.trim().toLowerCase() === poster.playerName.trim().toLowerCase();

  const renderPosterBody = (isModal: boolean) => {
    const scaleCompact = compact && !isModal;
    return (
      <div
        style={{
          backgroundColor: poster.theme.bg,
          color: poster.theme.text,
          borderColor: poster.theme.border,
        }}
        className={`relative overflow-hidden border select-none flex flex-col justify-between ${
          isModal
            ? 'w-full max-w-[390px] rounded-2xl p-5 shadow-2xl min-h-[480px]'
            : scaleCompact
            ? 'w-full h-full p-3.5'
            : 'w-full rounded-2xl p-5 shadow-2xl min-h-[380px]'
        }`}
      >
        <PatternBackdrop pattern={poster.theme.pattern} accent={poster.theme.accent} />

        {/* Header */}
        <div className="relative z-10 text-center space-y-1 border-b pb-3" style={{ borderColor: `${poster.theme.accent}33` }}>
          <div className="flex items-center justify-between text-[9px] font-mono uppercase tracking-[0.18em]" style={{ color: poster.theme.muted }}>
            <span className="truncate">{poster.location}</span>
            <span className="shrink-0 font-bold" style={{ color: poster.theme.accent }}>{poster.editionYear}</span>
          </div>
          <h3
            className={`${fontClass} font-black uppercase tracking-tight leading-none ${
              scaleCompact ? 'text-lg pt-0.5' : isModal ? 'text-4xl pt-1' : 'text-3xl pt-1'
            }`}
            style={{ color: poster.theme.text }}
          >
            {poster.festivalName}
          </h3>
          <p className={`font-mono uppercase tracking-[0.2em] ${scaleCompact ? 'text-[8px]' : 'text-[10px]'}`} style={{ color: poster.theme.accent }}>
            {poster.datesLabel}
          </p>
        </div>

        {/* Lineup Tiers */}
        <div className={`relative z-10 flex-1 flex flex-col justify-center text-center ${scaleCompact ? 'gap-2 py-2' : 'gap-4 py-5'}`}>
          {/* Row 1: Headliners */}
          <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-0.5">
            {poster.headliners.map((act, idx) => {
              const highlighted = isPlayer(act);
              return (
                <React.Fragment key={`hl-${act}-${idx}`}>
                  <span
                    className={`${fontClass} uppercase font-black tracking-tight leading-tight ${
                      scaleCompact ? 'text-[13px]' : isModal ? 'text-2xl' : 'text-xl'
                    } ${highlighted ? 'px-2 py-0.5 rounded' : ''}`}
                    style={
                      highlighted
                        ? { backgroundColor: poster.theme.accent, color: '#09090b' }
                        : { color: poster.theme.text }
                    }
                  >
                    {act}
                  </span>
                  {idx < poster.headliners.length - 1 && (
                    <span className="opacity-45 text-xs" style={{ color: poster.theme.accent }}>•</span>
                  )}
                </React.Fragment>
              );
            })}
          </div>

          {/* Row 2: Sub-Headliners */}
          <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5">
            {poster.subHeadliners.slice(0, scaleCompact ? 4 : 5).map((act, idx) => {
              const highlighted = isPlayer(act);
              return (
                <React.Fragment key={`sub-${act}-${idx}`}>
                  <span
                    className={`${fontClass} uppercase font-bold tracking-tight ${
                      scaleCompact ? 'text-[10px]' : isModal ? 'text-base' : 'text-sm'
                    } ${highlighted ? 'px-1.5 py-0.5 rounded' : ''}`}
                    style={
                      highlighted
                        ? { backgroundColor: poster.theme.accent, color: '#09090b' }
                        : { color: poster.theme.text, opacity: 0.92 }
                    }
                  >
                    {act}
                  </span>
                  {idx < (scaleCompact ? Math.min(4, poster.subHeadliners.length) : poster.subHeadliners.length) - 1 && (
                    <span className="opacity-35 text-[10px]">·</span>
                  )}
                </React.Fragment>
              );
            })}
          </div>

          {/* Row 3: Mid-Card */}
          <div className="flex flex-wrap items-center justify-center gap-x-1.5 gap-y-0.5 px-1">
            {poster.midCard.slice(0, scaleCompact ? 5 : 7).map((act, idx) => {
              const highlighted = isPlayer(act);
              return (
                <React.Fragment key={`mid-${act}-${idx}`}>
                  <span
                    className={`uppercase font-semibold tracking-wide ${
                      scaleCompact ? 'text-[8px]' : isModal ? 'text-xs' : 'text-[11px]'
                    } ${highlighted ? 'px-1.5 py-0.5 rounded font-black' : ''}`}
                    style={
                      highlighted
                        ? { backgroundColor: poster.theme.accent, color: '#09090b' }
                        : { color: poster.theme.muted }
                    }
                  >
                    {act}
                  </span>
                  {idx < (scaleCompact ? Math.min(5, poster.midCard.length) : poster.midCard.length) - 1 && (
                    <span className="opacity-30 text-[9px]">/</span>
                  )}
                </React.Fragment>
              );
            })}
          </div>

          {/* Row 4: Undercard / Tent Opener */}
          <div className="flex flex-wrap items-center justify-center gap-x-1.5 gap-y-0.5 px-2">
            {poster.undercard.slice(0, scaleCompact ? 5 : 9).map((act, idx) => {
              const highlighted = isPlayer(act);
              return (
                <React.Fragment key={`under-${act}-${idx}`}>
                  <span
                    className={`uppercase tracking-wider ${
                      scaleCompact ? 'text-[7px]' : isModal ? 'text-[10px]' : 'text-[9px]'
                    } ${highlighted ? 'px-1.5 py-0.5 rounded font-black' : 'font-medium'}`}
                    style={
                      highlighted
                        ? { backgroundColor: poster.theme.accent, color: '#09090b' }
                        : { color: poster.theme.muted, opacity: 0.8 }
                    }
                  >
                    {act}
                  </span>
                  {idx < (scaleCompact ? Math.min(5, poster.undercard.length) : poster.undercard.length) - 1 && (
                    <span className="opacity-25 text-[8px]">·</span>
                  )}
                </React.Fragment>
              );
            })}
          </div>
        </div>

        {/* Footer Slot Callout */}
        <div
          className={`relative z-10 border-t pt-2.5 flex items-center justify-between gap-2 font-mono ${
            scaleCompact ? 'text-[7px]' : 'text-[10px]'
          }`}
          style={{ borderColor: `${poster.theme.accent}33`, color: poster.theme.muted }}
        >
          <span className="truncate font-bold" style={{ color: poster.theme.accent }}>
            {poster.playerBilling.toUpperCase()}
          </span>
          <span className="truncate text-right">
            {poster.stageName} · {poster.setTime}
          </span>
        </div>

        {expandable && !isModal && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setIsZoomed(true);
            }}
            aria-label="Expand festival poster"
            className="absolute top-2.5 right-2.5 z-20 p-1.5 rounded-lg bg-black/55 hover:bg-black/80 text-white/80 hover:text-white border border-white/15 transition-colors cursor-pointer"
          >
            <Maximize2 size={scaleCompact ? 11 : 13} />
          </button>
        )}
      </div>
    );
  };

  return (
    <>
      <div
        onClick={() => expandable && setIsZoomed(true)}
        className={`${expandable ? 'cursor-pointer' : ''} ${className}`}
      >
        {renderPosterBody(false)}
      </div>

      {isZoomed && (
        <div
          onClick={() => setIsZoomed(false)}
          className="fixed inset-0 z-[200] bg-black/85 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-150"
        >
          <div onClick={(e) => e.stopPropagation()} className="relative w-full max-w-[390px]">
            <button
              type="button"
              onClick={() => setIsZoomed(false)}
              aria-label="Close expanded poster"
              className="absolute -top-2.5 -right-2.5 z-30 w-8 h-8 rounded-full bg-zinc-900 border border-white/20 text-white flex items-center justify-center hover:bg-zinc-800 cursor-pointer shadow-xl"
            >
              <X size={15} />
            </button>
            {renderPosterBody(true)}
          </div>
        </div>
      )}
    </>
  );
};
