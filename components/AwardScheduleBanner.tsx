import React from 'react';

export interface AwardScheduleStep {
  label: string;
  date: string;
  active: boolean;
  desc?: string;
}

interface AwardScheduleBannerProps {
  title?: string;
  themeColor?: 'amber' | 'pink' | 'blue' | 'purple' | 'red' | 'emerald';
  steps: AwardScheduleStep[];
  currentMonth: number;
  currentDay: number;
  className?: string;
  dark?: boolean;
}

export const AwardScheduleBanner: React.FC<AwardScheduleBannerProps> = ({
  title = 'Season Schedule & Milestones',
  themeColor = 'amber',
  steps,
  className = '',
  dark = true,
}) => {
  const colorMap = {
    amber: {
      activeBorder: 'border-amber-500/50',
      activeBg: dark ? 'bg-amber-500/10' : 'bg-amber-50',
      activeText: 'text-amber-500',
      activeDot: 'bg-amber-500',
      activeShadow: 'shadow-[0_0_20px_rgba(245,158,11,0.15)]',
      badge: 'bg-amber-500/20 text-amber-300 border-amber-500/30',
    },
    pink: {
      activeBorder: 'border-pink-500/50',
      activeBg: dark ? 'bg-pink-500/10' : 'bg-pink-50',
      activeText: 'text-pink-500',
      activeDot: 'bg-pink-500',
      activeShadow: 'shadow-[0_0_20px_rgba(236,72,153,0.15)]',
      badge: 'bg-pink-500/20 text-pink-300 border-pink-500/30',
    },
    blue: {
      activeBorder: 'border-blue-500/50',
      activeBg: dark ? 'bg-blue-500/10' : 'bg-blue-50',
      activeText: 'text-blue-500',
      activeDot: 'bg-blue-500',
      activeShadow: 'shadow-[0_0_20px_rgba(59,130,246,0.15)]',
      badge: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
    },
    purple: {
      activeBorder: 'border-purple-500/50',
      activeBg: dark ? 'bg-purple-500/10' : 'bg-purple-50',
      activeText: 'text-purple-400',
      activeDot: 'bg-purple-400',
      activeShadow: 'shadow-[0_0_20px_rgba(168,85,247,0.15)]',
      badge: 'bg-purple-500/20 text-purple-300 border-purple-500/30',
    },
    red: {
      activeBorder: 'border-red-500/50',
      activeBg: dark ? 'bg-red-500/10' : 'bg-red-50',
      activeText: 'text-red-500',
      activeDot: 'bg-red-500',
      activeShadow: 'shadow-[0_0_20px_rgba(239,68,68,0.15)]',
      badge: 'bg-red-500/20 text-red-300 border-red-500/30',
    },
    emerald: {
      activeBorder: 'border-emerald-500/50',
      activeBg: dark ? 'bg-emerald-500/10' : 'bg-emerald-50',
      activeText: 'text-emerald-400',
      activeDot: 'bg-emerald-400',
      activeShadow: 'shadow-[0_0_20px_rgba(16,185,129,0.15)]',
      badge: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
    },
  };

  const scheme = colorMap[themeColor] || colorMap.amber;

  return (
    <div className={`w-full rounded-2xl p-4 border ${dark ? 'bg-white/[0.02] border-white/10' : 'bg-zinc-50 border-zinc-200'} ${className}`}>
      <div className="flex items-center justify-between gap-2 mb-3">
        <h4 className={`text-[10px] font-black uppercase tracking-[0.18em] truncate ${dark ? 'text-zinc-300' : 'text-zinc-700'}`}>
          {title}
        </h4>
        <span className={`text-[8px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full border shrink-0 ${scheme.badge}`}>
          Timeline
        </span>
      </div>

      <div className="grid grid-cols-1 gap-2.5">
        {steps.map((step, idx) => (
          <div
            key={idx}
            className={`p-3.5 rounded-xl border transition-all duration-300 relative overflow-hidden flex flex-col justify-between ${
              step.active
                ? `${scheme.activeBorder} ${scheme.activeBg} ${scheme.activeShadow}`
                : dark
                ? 'bg-black/30 border-white/5 opacity-60'
                : 'bg-white border-zinc-200 opacity-60'
            }`}
          >
            {step.active && (
              <div className={`absolute top-0 left-0 w-full h-1 ${scheme.activeDot}`} />
            )}
            
            <div className="flex items-center justify-between mb-1.5">
              <span
                className={`text-[9px] font-black uppercase tracking-[0.18em] ${
                  step.active ? scheme.activeText : dark ? 'text-zinc-500' : 'text-zinc-400'
                }`}
              >
                {step.label}
              </span>
              {step.active && (
                <div className="flex items-center gap-1">
                  <span className={`w-1.5 h-1.5 rounded-full ${scheme.activeDot} animate-pulse`} />
                  <span className={`text-[8px] font-black uppercase tracking-widest ${scheme.activeText}`}>
                    ACTIVE
                  </span>
                </div>
              )}
            </div>

            <p className={`text-base font-black tracking-tight mb-1 ${dark ? 'text-white' : 'text-zinc-900'}`}>
              {step.date}
            </p>

            {step.desc && (
              <p className={`text-[11px] italic leading-relaxed ${dark ? 'text-zinc-400' : 'text-zinc-500'}`}>
                {step.desc}
              </p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
