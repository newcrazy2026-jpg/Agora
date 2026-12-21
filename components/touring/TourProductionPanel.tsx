import React from 'react';
import { Icons } from '../../constants';

interface CrewOption {
  id: string;
  name: string;
  salary: number;
  desc: string;
  icon: string;
}

interface RiderOption {
  id: string;
  name: string;
  costPerVenue: number;
  desc: string;
  icon: string;
}

interface TourProductionPanelProps {
  stageLayout: 'End Stage' | 'Center Stage' | 'In The Round' | 'Thrust Stage';
  onChangeStageLayout: (layout: 'End Stage' | 'Center Stage' | 'In The Round' | 'Thrust Stage') => void;
  selectedStageProduction: string;
  onChangeStageProduction: (prod: string) => void;
  selectedBus: string;
  onChangeBus: (bus: string) => void;
  selectedRider: string;
  onChangeRider: (rider: string) => void;
  selectedCrew: string[];
  onToggleCrew: (crewId: string) => void;
  crewOptions: CrewOption[];
  riderOptions: RiderOption[];
}

const STAGE_LAYOUT_OPTIONS = [
  {
    id: 'End Stage' as const,
    name: 'End Stage',
    desc: 'Traditional massive front-facing stadium setup. Maximizes backdrop LED size and pyro intensity.',
    capacityBonus: 'Standard Floor',
    icon: '⬛'
  },
  {
    id: 'Thrust Stage' as const,
    name: 'Thrust Stage (Catwalk)',
    desc: 'Extended T-shaped runway thrusting into the GA Floor. Maximizes artist intimacy and acoustic coverage.',
    capacityBonus: '+10% Floor Immersion',
    icon: '┯'
  },
  {
    id: 'Center Stage' as const,
    name: 'Center Stage (360°)',
    desc: 'Central circular stage with 360-degree tiered bowl viewing. Unlocks maximum bowl seating capacity.',
    capacityBonus: '+15% Total Ticket Inventory',
    icon: '⚪'
  },
  {
    id: 'In The Round' as const,
    name: 'In The Round Rig',
    desc: 'Intimate revolving centerpiece with rotating audio arrays and hanging 4-sided LED cube.',
    capacityBonus: '+20% Fan Satisfaction',
    icon: '🔄'
  }
];

const STAGE_PRODUCTION_TIERS = [
  { id: 'Basic Lighting', name: 'Basic Lighting & Audio', cost: 10000, desc: 'Standard venue lighting and basic PA system.' },
  { id: 'Advanced Lasers & Pyro', name: 'Advanced Lasers & Flame Jets', cost: 50000, desc: 'High-voltage laser projectors and timed flame cannons.' },
  { id: 'High-Tech LED Stage', name: 'High-Tech Curved LED Screen', cost: 120000, desc: 'Ultra-bright 8K visual wall and automated lighting trusses.' },
  { id: '3D Holograms & Flying Rig', name: '3D Holograms & Aerial Wire Rig', cost: 300000, desc: 'Artist flies across the stadium bowl with interactive holographic avatars.' }
];

const BUS_TIERS = [
  { id: 'Standard Van', name: 'Standard Touring Van', cost: 2000, desc: 'Basic budget transport. High travel fatigue on long legs.' },
  { id: 'Deluxe Tour Coach', name: 'Deluxe Bunk Coach', cost: 25000, desc: 'Bunk beds, Wi-Fi, lounge. Reduces vocal fatigue by 30%.' },
  { id: 'Ultra-Luxury Suite Bus', name: 'Ultra-Luxury Star Suite Bus', cost: 80000, desc: 'Private master bedroom, vocal booth, hyperbaric oxygen rest. -60% fatigue.' }
];

export const TourProductionPanel: React.FC<TourProductionPanelProps> = ({
  stageLayout,
  onChangeStageLayout,
  selectedStageProduction,
  onChangeStageProduction,
  selectedBus,
  onChangeBus,
  selectedRider,
  onChangeRider,
  selectedCrew,
  onToggleCrew,
  crewOptions,
  riderOptions
}) => {
  return (
    <div className="w-full h-full flex flex-col bg-[#0b0e14] rounded-2xl border border-white/5 overflow-hidden shadow-2xl p-4 overflow-y-auto custom-scroll space-y-6">
      {/* 1. Stage Layouts Selection */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-xs font-black uppercase tracking-wider text-white flex items-center gap-1.5 font-mono">
              <span className="text-cyan-400">1.</span> Architectural Stage Layout
            </h3>
            <p className="text-[10px] text-zinc-400 font-mono">
              Dictates floor shape, acoustic flow, and section sightlines.
            </p>
          </div>
          <span className="px-2.5 py-0.5 rounded-full bg-cyan-500/15 border border-cyan-500/30 text-cyan-400 font-mono text-[10px] font-bold">
            {stageLayout}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          {STAGE_LAYOUT_OPTIONS.map(opt => {
            const isSelected = stageLayout === opt.id;
            return (
              <div
                key={opt.id}
                onClick={() => onChangeStageLayout(opt.id)}
                className={`p-3 rounded-xl border cursor-pointer transition-all duration-300 flex flex-col justify-between gap-2 ${
                  isSelected
                    ? 'bg-cyan-950/40 border-cyan-400 shadow-[0_0_20px_rgba(6,182,212,0.25)] ring-1 ring-cyan-400'
                    : 'bg-zinc-900/40 border-white/5 hover:bg-zinc-800/40 hover:border-white/20'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-lg">{opt.icon}</span>
                  <span
                    className={`text-[9px] font-mono font-bold uppercase px-1.5 py-0.5 rounded ${
                      isSelected ? 'bg-cyan-500 text-black' : 'bg-white/5 text-zinc-400'
                    }`}
                  >
                    {isSelected ? 'ACTIVE' : 'SELECT'}
                  </span>
                </div>

                <div>
                  <h4 className="text-xs font-bold text-white mb-0.5">{opt.name}</h4>
                  <p className="text-[10px] text-zinc-400 leading-snug line-clamp-2">{opt.desc}</p>
                </div>

                <div className="pt-1.5 border-t border-white/5 text-[9px] font-mono text-cyan-400 font-bold truncate">
                  {opt.capacityBonus}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 2. Visual & Pyro Stage Production */}
      <div className="space-y-3">
        <div>
          <h3 className="text-xs font-black uppercase tracking-wider text-white flex items-center gap-1.5 font-mono">
            <span className="text-cyan-400">2.</span> Stage Visuals, Lighting & Rigging
          </h3>
          <p className="text-[10px] text-zinc-400 font-mono">
            Higher production amplifies ticket demand and boosts reviews.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-2.5">
          {STAGE_PRODUCTION_TIERS.map(tier => {
            const isSelected = selectedStageProduction === tier.id;
            return (
              <div
                key={tier.id}
                onClick={() => onChangeStageProduction(tier.id)}
                className={`p-3 rounded-xl border cursor-pointer transition-all ${
                  isSelected
                    ? 'bg-purple-950/40 border-purple-400 shadow-[0_0_20px_rgba(168,85,247,0.25)]'
                    : 'bg-zinc-900/40 border-white/5 hover:bg-zinc-800/40 hover:border-white/20'
                }`}
              >
                <div className="flex justify-between items-center mb-1 gap-2">
                  <h4 className="text-xs font-bold text-white truncate">{tier.name}</h4>
                  <span className="text-xs font-mono font-bold text-emerald-400 shrink-0">${tier.cost.toLocaleString()}</span>
                </div>
                <p className="text-[10px] text-zinc-400">{tier.desc}</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* 3. Crew & Personnel */}
      <div className="space-y-3">
        <div>
          <h3 className="text-xs font-black uppercase tracking-wider text-white flex items-center gap-1.5 font-mono">
            <span className="text-cyan-400">3.</span> Tour Personnel & Technical Crew
          </h3>
          <p className="text-[10px] text-zinc-400 font-mono">
            Specialists ensure audio clarity and boost ticket sales.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-2.5">
          {crewOptions.map(crew => {
            const isHired = selectedCrew.includes(crew.id);
            return (
              <div
                key={crew.id}
                onClick={() => onToggleCrew(crew.id)}
                className={`p-3 rounded-xl border cursor-pointer transition-all ${
                  isHired
                    ? 'bg-emerald-950/40 border-emerald-400 shadow-[0_0_15px_rgba(16,185,129,0.2)]'
                    : 'bg-zinc-900/40 border-white/5 hover:bg-zinc-800/40 hover:border-white/20'
                }`}
              >
                <div className="flex justify-between items-center mb-1 gap-2">
                  <h4 className="text-xs font-bold text-white truncate">{crew.name}</h4>
                  <span
                    className={`text-[9px] font-mono px-2 py-0.5 rounded shrink-0 ${
                      isHired ? 'bg-emerald-500 text-black font-bold' : 'bg-white/5 text-zinc-400'
                    }`}
                  >
                    {isHired ? 'HIRED' : 'HIRE'}
                  </span>
                </div>
                <p className="text-[10px] font-mono text-emerald-400 mb-0.5">
                  Salary: ${crew.salary.toLocaleString()} / show
                </p>
                <p className="text-[10px] text-zinc-400">{crew.desc}</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* 4. Fleet & Hospitality Rider */}
      <div className="grid grid-cols-1 gap-5">
        {/* Tour Bus */}
        <div className="space-y-2.5">
          <h4 className="text-xs font-bold uppercase tracking-wider text-white font-mono flex items-center gap-2">
            <span>Tour Coach & Fleet</span>
          </h4>
          <div className="space-y-2">
            {BUS_TIERS.map(bus => {
              const isSelected = selectedBus === bus.id;
              return (
                <div
                  key={bus.id}
                  onClick={() => onChangeBus(bus.id)}
                  className={`p-3 rounded-xl border cursor-pointer transition-all flex items-center justify-between gap-2 ${
                    isSelected
                      ? 'bg-cyan-950/30 border-cyan-400'
                      : 'bg-zinc-900/30 border-white/5 hover:bg-zinc-800/40'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-white truncate">{bus.name}</p>
                    <p className="text-[10px] text-zinc-400">{bus.desc}</p>
                  </div>
                  <span className="text-xs font-mono font-bold text-emerald-400 shrink-0">${bus.cost.toLocaleString()}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Rider */}
        <div className="space-y-2.5">
          <h4 className="text-xs font-bold uppercase tracking-wider text-white font-mono flex items-center gap-2">
            <span>Hospitality & Dressing Room Rider</span>
          </h4>
          <div className="space-y-2">
            {riderOptions.map(rider => {
              const isSelected = selectedRider === rider.id;
              return (
                <div
                  key={rider.id}
                  onClick={() => onChangeRider(rider.id)}
                  className={`p-3 rounded-xl border cursor-pointer transition-all flex items-center justify-between gap-2 ${
                    isSelected
                      ? 'bg-amber-950/30 border-amber-400'
                      : 'bg-zinc-900/30 border-white/5 hover:bg-zinc-800/40'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-white truncate">{rider.name}</p>
                    <p className="text-[10px] text-zinc-400">{rider.desc}</p>
                  </div>
                  <span className="text-[11px] font-mono font-bold text-emerald-400 shrink-0">
                    ${rider.costPerVenue.toLocaleString()}/v
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

export default TourProductionPanel;
