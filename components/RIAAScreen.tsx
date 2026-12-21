
import React, { useState, useMemo } from 'react';
import { ArtistProfile, Song, ReleaseType } from '../types';
import { Icons, MONTHS } from '../constants';
import {
  getRIAASingleUnits,
  getRIAAAlbumUnits,
  getBPISingleUnits,
  getBPIAlbumUnits,
  getRIAACertTier,
  getBPICertTier,
} from '../src/utils/riaaUtils';

interface RIAAScreenProps {
  artist: ArtistProfile;
  onBack: () => void;
}

interface Certification {
  type: 'Silver' | 'Gold' | 'Platinum' | 'Multi-Platinum' | 'Diamond';
  multiplicity: number;
  date: string;
}

interface CertRowData {
  id: string;
  artist: string;
  title: string;
  certDate: string;
  label: string;
  format: 'SINGLE' | 'ALBUM' | 'EP';
  units: number;
  releaseDate: string;
  genre: string;
  certs: Certification[];
}

const CertSeal: React.FC<{ cert: Certification; body: 'RIAA' | 'BPI'; size?: 'sm' | 'lg' }> = ({ cert, body, size = 'sm' }) => {
  const isSilver = cert.type === 'Silver';
  const isPlatinum = cert.type === 'Platinum' || cert.type === 'Multi-Platinum';
  const isDiamond = cert.type === 'Diamond';
  
  const colorClass = isDiamond 
    ? 'bg-indigo-100 text-indigo-900 border-indigo-300' 
    : isPlatinum 
    ? 'bg-zinc-200 text-zinc-800 border-zinc-400' 
    : isSilver 
    ? 'bg-slate-200 text-slate-700 border-slate-400'
    : 'bg-yellow-400 text-amber-950 border-amber-500';
    
  const label = isDiamond ? 'DIAMOND' : isPlatinum ? 'PLATINUM' : isSilver ? 'SILVER' : 'GOLD';

  return (
    <div className={`flex flex-col items-center gap-1 ${size === 'lg' ? 'scale-110' : 'scale-90'}`}>
       <div className={`relative ${size === 'lg' ? 'w-24 h-24' : 'w-16 h-16'} rounded-full flex items-center justify-center border-4 shadow-md ${colorClass}`}>
          <div className="flex flex-col items-center leading-none text-center">
             <span className="text-[9px] font-black uppercase tracking-tighter">{body === 'RIAA' ? 'RIAA' : 'BRIT'}</span>
             <span className="text-[11px] font-black uppercase mt-0.5">{label}</span>
             {cert.multiplicity > 1 && <span className="text-[13px] font-black mt-0.5">{cert.multiplicity}X</span>}
          </div>
          <div className="absolute inset-1.5 rounded-full border border-black/10 pointer-events-none" />
          <div className="absolute inset-3 rounded-full border border-black/5 pointer-events-none" />
       </div>
    </div>
  );
};

const RIAAScreen: React.FC<RIAAScreenProps> = ({ artist, onBack }) => {
  const [certBody, setCertBody] = useState<'RIAA' | 'BPI'>('RIAA');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const calculateCerts = (
    units: number,
    releaseDateStr: string,
    body: 'RIAA' | 'BPI',
    format: 'SINGLE' | 'ALBUM' | 'EP'
  ): Certification[] => {
    const tier = body === 'RIAA' ? getRIAACertTier(units) : getBPICertTier(units, format);
    if (!tier) return [];
    return [{ type: tier.type, multiplicity: tier.multiplicity, date: releaseDateStr }];
  };

  const rows: CertRowData[] = useMemo(() => {
    const data: CertRowData[] = [];
    const releasedSongs = (artist.songs || []).filter(s => s.status === 'Released');
    const isUk = certBody === 'BPI';

    // 1. Group by Projects (Albums/EPs/Mixtapes/Deluxe/etc.)
    const projectGroups: Record<string, Song[]> = {};
    releasedSongs.forEach(s => {
      const isAlbumProject =
        s.releaseType === ReleaseType.EP ||
        s.releaseType === ReleaseType.ALBUM ||
        s.releaseType === ReleaseType.DELUXE ||
        s.releaseType === ReleaseType.RE_UP ||
        s.releaseType === ReleaseType.MIXTAPE ||
        s.releaseType === ReleaseType.LIVE_ALBUM ||
        s.releaseType === ReleaseType.COMPILATION ||
        s.releaseType === ReleaseType.COLLAB_ALBUM;
      if (isAlbumProject && s.projectTitle) {
        const key = s.projectTitle.replace(' (Deluxe)', '').replace(' (Re-Up)', '').trim();
        if (!projectGroups[key]) projectGroups[key] = [];
        projectGroups[key].push(s);
      }
    });

    Object.entries(projectGroups).forEach(([title, songs]) => {
      const units = isUk ? getBPIAlbumUnits(songs) : getRIAAAlbumUnits(songs);
      const relDateRaw = songs[0].releaseDate;
      const relDate = relDateRaw ? `${MONTHS[relDateRaw.month]} ${relDateRaw.day}, ${relDateRaw.year}` : 'N/A';
      const format: 'ALBUM' | 'EP' = songs[0].releaseType === ReleaseType.EP ? 'EP' : 'ALBUM';
      const certs = calculateCerts(units, relDate, certBody, format);

      if (certs.length > 0) {
        data.push({
          id: `project-${title}`,
          artist: artist.name,
          title,
          certDate: certs[0].date,
          label: isUk ? 'BPI / OFFICIAL UK' : 'RIAA (USA)',
          format,
          units,
          releaseDate: relDate,
          genre: (songs[0].genre || 'Pop').toUpperCase(),
          certs,
        });
      }
    });

    // 2. Singles (Real-world RIAA: 1 sale = 1 unit, 150 US streams = 1 unit; BPI: 100 UK streams = 1 unit)
    releasedSongs.forEach(s => {
      if (s.wasSingle || s.releaseType === ReleaseType.SINGLE) {
        const units = isUk ? getBPISingleUnits(s) : getRIAASingleUnits(s);
        const relDateRaw = s.originalReleaseDate || s.releaseDate;
        const relDate = relDateRaw ? `${MONTHS[relDateRaw.month]} ${relDateRaw.day}, ${relDateRaw.year}` : 'N/A';
        const certs = calculateCerts(units, relDate, certBody, 'SINGLE');

        if (certs.length > 0) {
          data.push({
            id: `single-${s.id}`,
            artist: artist.name,
            title: s.title,
            certDate: certs[0].date,
            label: isUk ? 'BPI / OFFICIAL UK' : 'RIAA (USA)',
            format: 'SINGLE',
            units,
            releaseDate: relDate,
            genre: (s.genre || 'Pop').toUpperCase(),
            certs,
          });
        }
      }
    });

    return data.sort((a, b) => b.units - a.units);
  }, [artist, certBody]);

  return (
    <div className="h-full w-full bg-zinc-200 flex justify-center overflow-hidden">
      <div className="h-full w-full max-w-[430px] mx-auto bg-white text-black border-x border-zinc-200 shadow-2xl flex flex-col overflow-hidden animate-in fade-in duration-500 font-sans relative">
        {/* Header */}
        <div className="px-4 py-3.5 border-b border-zinc-200 flex flex-col gap-3 shrink-0 bg-white">
           <div className="flex items-center gap-3">
              <button onClick={onBack} className="p-2 hover:bg-zinc-100 rounded-full transition-colors border border-zinc-200 shrink-0 cursor-pointer">
                 <Icons.ArrowLeft />
              </button>
              <div className="min-w-0 flex-1">
                <h1 className="text-lg font-black tracking-tightest truncate">
                  {certBody === 'RIAA' ? 'RIAA GOLD & ' : 'BRIT CERTIFIED '}
                  <span className="text-zinc-400">{certBody === 'RIAA' ? 'PLATINUM' : 'AWARDS'}</span>
                </h1>
                <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider leading-tight mt-0.5">
                  {certBody === 'RIAA' ? 'USA (Gold 500k • Plat 1M • Diamond 10M)' : 'UK (Silver 200k • Gold 400k • Plat 600k)'}
                </p>
              </div>
           </div>

           {/* Region Switcher */}
           <div className="grid grid-cols-2 gap-1.5 bg-zinc-100 p-1 rounded-xl border border-zinc-200">
              <button
                onClick={() => { setCertBody('RIAA'); setExpandedId(null); }}
                className={`py-2 rounded-lg text-[11px] font-black uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer ${certBody === 'RIAA' ? 'bg-black text-white shadow-sm' : 'text-zinc-600 hover:text-black'}`}
              >
                <span>🇺🇸</span> RIAA (USA)
              </button>
              <button
                onClick={() => { setCertBody('BPI'); setExpandedId(null); }}
                className={`py-2 rounded-lg text-[11px] font-black uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer ${certBody === 'BPI' ? 'bg-black text-white shadow-sm' : 'text-zinc-600 hover:text-black'}`}
              >
                <span>🇬🇧</span> BPI (UK)
              </button>
           </div>
        </div>

        {/* Main List */}
        <div className="flex-1 overflow-y-auto custom-scroll">
           <div className="px-4 py-4">
              <div className="flex flex-col divide-y divide-zinc-200">
                 {rows.length > 0 ? rows.map(row => (
                   <div key={row.id} className="flex flex-col py-4">
                      <div className="flex items-start gap-3">
                         <div className="flex flex-col items-center gap-1 shrink-0">
                            <CertSeal cert={row.certs[0]} body={certBody} />
                            <button className="flex items-center gap-1 text-[9px] font-black uppercase tracking-widest text-zinc-400 hover:text-indigo-500 transition-colors cursor-pointer">
                               SHARE <Icons.Share />
                            </button>
                         </div>

                         <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2">
                               <span className="text-[10px] font-black uppercase tracking-widest text-zinc-500 truncate">{row.artist}</span>
                               <span className="px-2 py-0.5 bg-zinc-100 border border-zinc-200 rounded text-[10px] font-black shrink-0">{row.format}</span>
                            </div>
                            <div className="text-base font-black text-black leading-tight mt-0.5 truncate">
                               {row.title}
                            </div>
                            <div className="text-[11px] font-medium text-zinc-600 mt-1">
                               Certified: <span className="font-bold text-zinc-800">{row.certDate}</span>
                            </div>
                            <div className="text-[10px] font-bold text-zinc-400 uppercase leading-snug mt-0.5 truncate">
                               {row.label}
                            </div>
                            <button 
                              onClick={() => setExpandedId(expandedId === row.id ? null : row.id)}
                              className="mt-2.5 flex items-center gap-1 text-[10px] font-black uppercase tracking-widest text-zinc-600 hover:text-black transition-colors cursor-pointer"
                            >
                              MORE DETAILS <span className={`transition-transform duration-300 ${expandedId === row.id ? 'rotate-180' : ''}`}>▼</span>
                            </button>
                         </div>
                      </div>

                      {expandedId === row.id && (
                        <div className="bg-[#424242] text-white p-4 rounded-xl animate-in slide-in-from-top-2 duration-300 shadow-inner mt-3">
                           <div className="grid grid-cols-2 gap-3 text-[11px]">
                              <div>
                                 <span className="block text-[9px] font-black uppercase tracking-widest text-zinc-400">Release Date</span>
                                 <span className="font-bold">{row.releaseDate.toUpperCase()}</span>
                              </div>
                              <div>
                                 <span className="block text-[9px] font-black uppercase tracking-widest text-zinc-400">Certified Units</span>
                                 <span className="font-bold">
                                   {row.units >= 1000000000 ? (row.units / 1000000000).toFixed(2) + ' Billion' : (row.units / 1000000).toFixed(2) + ' Million'}
                                 </span>
                              </div>
                              <div>
                                 <span className="block text-[9px] font-black uppercase tracking-widest text-zinc-400">Territory</span>
                                 <span className="font-bold">{certBody === 'RIAA' ? 'UNITED STATES 🇺🇸' : 'UNITED KINGDOM 🇬🇧'}</span>
                              </div>
                              <div>
                                 <span className="block text-[9px] font-black uppercase tracking-widest text-zinc-400">Genre</span>
                                 <span className="font-bold uppercase">{row.genre}</span>
                              </div>
                              <div>
                                 <span className="block text-[9px] font-black uppercase tracking-widest text-zinc-400">Category</span>
                                 <span className="text-zinc-300 font-bold">DIGITAL & PHYSICAL</span>
                              </div>
                              <div>
                                 <span className="block text-[9px] font-black uppercase tracking-widest text-zinc-400">Certification(s)</span>
                                 <div className="space-y-1">
                                    {row.certs.map((c, i) => (
                                      <span key={i} className="font-bold block">{c.multiplicity > 1 ? `${c.multiplicity}x ` : ''}{c.type} | {c.date}</span>
                                    ))}
                                 </div>
                              </div>
                           </div>
                        </div>
                      )}
                   </div>
                 )) : (
                   <div className="py-20 flex flex-col items-center justify-center text-center space-y-4 grayscale opacity-40 px-4">
                      <Icons.Award size={42} />
                      <div className="space-y-1">
                         <p className="text-sm font-black uppercase tracking-widest">No {certBody} Certifications Recorded</p>
                         <p className="text-xs font-medium">
                           {certBody === 'RIAA' 
                             ? 'Reach 500,000 US units (Singles: 150 streams = 1 unit · Albums: 1,500 streams or 10 track sales = 1 unit) for RIAA Gold.' 
                             : 'BPI UK thresholds — Singles: 200K Silver / 400K Gold / 600K Platinum · Albums: 60K Silver / 100K Gold / 300K Platinum.'}
                         </p>
                      </div>
                   </div>
                 )}
              </div>
           </div>
        </div>

        {/* Footer */}
        <div className="bg-zinc-100 py-3.5 px-4 border-t border-zinc-200 shrink-0">
           <div className="flex flex-col items-center gap-1.5 opacity-60 text-center">
              <span className="text-[9px] font-black uppercase tracking-[0.2em]">
                {certBody === 'RIAA' ? 'RECORDING INDUSTRY ASSOCIATION OF AMERICA®' : 'BRITISH PHONOGRAPHIC INDUSTRY (BPI)'}
              </span>
              <div className="flex gap-4 text-[8px] font-black uppercase tracking-widest">
                 <span>Certification Rules</span>
                 <span>Audit Standards</span>
                 <span>Terms</span>
              </div>
           </div>
        </div>
      </div>
    </div>
  );
};

export default RIAAScreen;

