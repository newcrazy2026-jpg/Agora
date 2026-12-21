import React from 'react';
import { ArtistProfile } from '../types';

interface BrandDealsAppProps {
  artist: ArtistProfile;
  onUpdateArtist: (artist: ArtistProfile) => void;
  onBack: () => void;
}

export function BrandDealsApp({ artist, onUpdateArtist, onBack }: BrandDealsAppProps) {
  return (
    <div className="h-full w-full flex flex-col bg-black text-white p-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-black">Talent Agency</h1>
        <button
          onClick={onBack}
          className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold uppercase tracking-wider"
        >
          Back
        </button>
      </div>
      <p className="text-zinc-400 text-sm">
        Brand Deals module placeholder. Replace this file with your full BrandDealsApp later if you have it.
      </p>
      <p className="text-zinc-500 text-xs mt-4">Artist: {artist?.name ?? 'Unknown'}</p>
    </div>
  );
}
