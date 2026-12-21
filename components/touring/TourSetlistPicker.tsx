import React, { useState, useMemo } from 'react';
import { Song, ArtistProfile } from '../../types';
import { Icons } from '../../constants';

interface TourSetlistPickerProps {
  artist: ArtistProfile;
  selectedSongIds: string[];
  onChangeSetlist: (ids: string[]) => void;
  strategy: 'The Hits' | 'Deep Cuts' | 'Viral Moments';
  onChangeStrategy: (strat: 'The Hits' | 'Deep Cuts' | 'Viral Moments') => void;
}

export const TourSetlistPicker: React.FC<TourSetlistPickerProps> = ({
  artist,
  selectedSongIds,
  onChangeSetlist,
  strategy,
  onChangeStrategy
}) => {
  const [search, setSearch] = useState('');

  const releasedSongs = useMemo(() => {
    return (artist.songs || [])
      .filter(s => s.status === 'Released')
      .sort((a, b) => (b.streams || 0) - (a.streams || 0));
  }, [artist.songs]);

  const hitsThreshold = Math.max(1, Math.floor(releasedSongs.length * 0.25));
  const deepCutsThreshold = Math.floor(releasedSongs.length * 0.55);

  const setlistStats = useMemo(() => {
    const hits = selectedSongIds.filter(id => {
      const idx = releasedSongs.findIndex(s => s.id === id);
      return idx !== -1 && idx < hitsThreshold;
    }).length;

    const deepCuts = selectedSongIds.filter(id => {
      const idx = releasedSongs.findIndex(s => s.id === id);
      return idx !== -1 && idx >= deepCutsThreshold;
    }).length;

    const others = Math.max(0, selectedSongIds.length - hits - deepCuts);
    return { hits, deepCuts, others };
  }, [selectedSongIds, releasedSongs, hitsThreshold, deepCutsThreshold]);

  const toggleSong = (songId: string) => {
    if (selectedSongIds.includes(songId)) {
      onChangeSetlist(selectedSongIds.filter(id => id !== songId));
    } else {
      onChangeSetlist([...selectedSongIds, songId]);
    }
  };

  const moveSong = (index: number, direction: 'up' | 'down') => {
    const newIdx = direction === 'up' ? index - 1 : index + 1;
    if (newIdx < 0 || newIdx >= selectedSongIds.length) return;
    const copy = [...selectedSongIds];
    const temp = copy[index];
    copy[index] = copy[newIdx];
    copy[newIdx] = temp;
    onChangeSetlist(copy);
  };

  const filteredCatalog = useMemo(() => {
    if (!search.trim()) return releasedSongs;
    const q = search.toLowerCase();
    return releasedSongs.filter(s => s.title.toLowerCase().includes(q));
  }, [releasedSongs, search]);

  return (
    <div className="w-full h-full flex flex-col bg-[#0b0e14] rounded-2xl border border-white/5 overflow-hidden shadow-2xl">
      {/* Header */}
      <div className="px-4 py-3 border-b border-white/5 bg-[#0e121b]/90 flex flex-col gap-2.5">
        <div>
          <h3 className="text-xs font-black uppercase tracking-wider text-white flex items-center justify-between gap-2">
            <span>Official Concert Setlist</span>
            <span className="px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-400 border border-cyan-500/30 text-[9px] font-mono font-bold shrink-0">
              {selectedSongIds.length} Selected
            </span>
          </h3>
          <p className="text-[10px] text-zinc-400 font-mono">
            Pick and sequence tracks for your tour stops.
          </p>
        </div>

        {/* Strategy Selector */}
        <div className="flex flex-wrap items-center gap-1.5">
          {(['The Hits', 'Deep Cuts', 'Viral Moments'] as const).map(s => (
            <button
              key={s}
              onClick={() => onChangeStrategy(s)}
              className={`px-2.5 py-1 rounded-lg text-[10px] font-medium border transition-all ${
                strategy === s
                  ? 'bg-cyan-500 text-black border-cyan-400 font-bold shadow-[0_0_15px_rgba(6,182,212,0.4)]'
                  : 'bg-zinc-900/60 text-zinc-400 border-white/10 hover:text-white'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {/* Setlist Balance Analytics */}
      <div className="px-4 py-2 bg-[#080a10] border-b border-white/5 flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono">
        <div className="flex items-center gap-3">
          <div>
            <span className="text-zinc-500">Hits: </span>
            <span className="text-cyan-400 font-bold">{setlistStats.hits}</span>
          </div>
          <div>
            <span className="text-zinc-500">Deep: </span>
            <span className="text-purple-400 font-bold">{setlistStats.deepCuts}</span>
          </div>
          <div>
            <span className="text-zinc-500">Mid: </span>
            <span className="text-zinc-300 font-bold">{setlistStats.others}</span>
          </div>
        </div>

        <div className="text-[10px] text-zinc-400">
          Est:{' '}
          <span className="text-white font-bold">{Math.round(selectedSongIds.length * 3.4)} min</span>
        </div>
      </div>

      {/* Main Single-Column Mobile Stack */}
      <div className="flex-1 overflow-y-auto divide-y divide-white/5 custom-scroll">
        {/* Top: Active Setlist Order */}
        <div className="p-4 flex flex-col">
          <div className="flex items-center justify-between pb-2.5 border-b border-white/5 mb-2.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-white font-mono">
              Running Order ({selectedSongIds.length})
            </span>
            {selectedSongIds.length > 0 && (
              <button
                onClick={() => onChangeSetlist([])}
                className="text-[10px] text-zinc-500 hover:text-rose-400 font-mono transition-colors"
              >
                Clear All
              </button>
            )}
          </div>

          <div className="space-y-2 max-h-60 overflow-y-auto pr-1 custom-scroll">
            {selectedSongIds.length === 0 ? (
              <div className="flex flex-col items-center justify-center text-center p-5 text-zinc-500 space-y-1.5">
                <Icons.Music size={24} className="opacity-30" />
                <p className="text-[11px] font-mono">No songs added yet.</p>
                <p className="text-[10px] text-zinc-600">Select songs from your catalog below.</p>
              </div>
            ) : (
              selectedSongIds.map((id, index) => {
                const song = releasedSongs.find(s => s.id === id);
                if (!song) return null;
                const isHit = releasedSongs.findIndex(s => s.id === id) < hitsThreshold;

                return (
                  <div
                    key={id}
                    className="px-3 py-2 rounded-xl bg-zinc-900/60 border border-white/5 flex items-center justify-between gap-2 hover:bg-zinc-800/60 transition-all group"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-5 h-5 rounded-md bg-black/60 border border-white/10 flex items-center justify-center font-mono text-[10px] text-cyan-400 font-bold shrink-0">
                        {index + 1}
                      </span>
                      <img
                        src={song.coverArt || artist.profilePic}
                        alt={song.title}
                        className="w-8 h-8 rounded-lg object-cover border border-white/10 shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-white truncate flex items-center gap-1.5">
                          <span className="truncate">{song.title}</span>
                          {isHit && (
                            <span className="px-1 py-0.2 rounded bg-amber-500/20 text-amber-300 text-[8px] font-mono uppercase shrink-0">
                              Hit
                            </span>
                          )}
                        </p>
                        <p className="text-[9px] text-zinc-400 font-mono truncate">
                          {(song.streams || 0).toLocaleString()} streams
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        onClick={() => moveSong(index, 'up')}
                        disabled={index === 0}
                        className="w-6 h-6 rounded bg-zinc-950 hover:bg-zinc-800 text-zinc-400 hover:text-white disabled:opacity-20 flex items-center justify-center text-[10px]"
                        title="Move Up"
                      >
                        ▲
                      </button>
                      <button
                        onClick={() => moveSong(index, 'down')}
                        disabled={index === selectedSongIds.length - 1}
                        className="w-6 h-6 rounded bg-zinc-950 hover:bg-zinc-800 text-zinc-400 hover:text-white disabled:opacity-20 flex items-center justify-center text-[10px]"
                        title="Move Down"
                      >
                        ▼
                      </button>
                      <button
                        onClick={() => toggleSong(id)}
                        className="w-6 h-6 rounded bg-zinc-950 hover:bg-rose-900/40 text-zinc-400 hover:text-rose-400 flex items-center justify-center text-[10px]"
                        title="Remove"
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Bottom: Released Catalog Picker */}
        <div className="p-4 flex flex-col">
          <div className="flex flex-col gap-2 pb-2.5 border-b border-white/5 mb-2.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-white font-mono">
              Released Catalog ({releasedSongs.length})
            </span>
            <input
              type="text"
              placeholder="Search catalog..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="px-3 py-1.5 rounded-lg bg-zinc-950 border border-white/10 text-xs text-white placeholder:text-zinc-600 focus:outline-none focus:border-cyan-500 w-full font-mono"
            />
          </div>

          <div className="space-y-2 max-h-72 overflow-y-auto pr-1 custom-scroll">
            {filteredCatalog.length === 0 ? (
              <div className="flex flex-col items-center justify-center text-center p-5 text-zinc-500">
                <p className="text-xs font-mono">No released songs match your search.</p>
              </div>
            ) : (
              filteredCatalog.map(song => {
                const isSelected = selectedSongIds.includes(song.id);
                return (
                  <div
                    key={song.id}
                    onClick={() => toggleSong(song.id)}
                    className={`px-3 py-2 rounded-xl border flex items-center justify-between gap-2 cursor-pointer transition-all ${
                      isSelected
                        ? 'bg-cyan-950/30 border-cyan-500/40 shadow-sm'
                        : 'bg-zinc-900/40 border-white/5 hover:bg-zinc-800/40 hover:border-white/10'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <img
                        src={song.coverArt || artist.profilePic}
                        alt={song.title}
                        className="w-8 h-8 rounded-lg object-cover border border-white/10 shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-white truncate">{song.title}</p>
                        <p className="text-[9px] text-zinc-400 font-mono truncate">
                          {(song.streams || 0).toLocaleString()} streams
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold transition-all shrink-0 ${
                        isSelected
                          ? 'bg-cyan-500 text-black shadow-[0_0_10px_rgba(6,182,212,0.5)]'
                          : 'bg-zinc-950 text-zinc-300 border border-white/10 hover:text-white'
                      }`}
                    >
                      {isSelected ? '✓ Added' : '+ Add'}
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default TourSetlistPicker;
