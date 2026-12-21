import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Lock, Key, Sparkles, X, Check, ShieldAlert } from 'lucide-react';
import { ArtistProfile } from '../../types';

interface VipVaultModalProps {
  isOpen: boolean;
  onClose: () => void;
  onUnlock: () => void;
  artist: ArtistProfile;
  addNotification?: (title: string, message: string, type: string) => void;
}

export const VipVaultModal: React.FC<VipVaultModalProps> = ({
  isOpen,
  onClose,
  onUnlock,
  artist,
  addNotification
}) => {
  const [passcode, setPasscode] = useState('');
  const [error, setError] = useState(false);

  if (!isOpen) return null;

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = passcode.trim().toUpperCase();
    
    // Accept "VIP", "VAULT", "FANCLUB", or "2025" or if the player has active Patreon members
    const isPatreonSupporter = (artist.patreonData?.tiers || []).some(t => (t.subscribersCount || 0) > 0);
    
    if (cleanCode === 'VIP' || cleanCode === 'VAULT' || cleanCode === 'FANCLUB' || cleanCode === '2025' || isPatreonSupporter) {
      onUnlock();
      if (addNotification) {
        addNotification('VIP Vault Unlocked! 🔑', 'You now have access to 1-of-500 tour exclusive drops and signed memorabilia.', 'Success');
      }
      onClose();
    } else {
      setError(true);
      setTimeout(() => setError(false), 2000);
    }
  };

  const handleQuickUnlockWithPatreon = () => {
    onUnlock();
    if (addNotification) {
      addNotification('VIP Access Verified! 🌟', 'Patreon Superfan credential recognized.', 'Success');
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/85 backdrop-blur-md">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="w-full max-w-[400px] bg-neutral-950 border border-amber-500/30 rounded-3xl p-5 text-white shadow-2xl text-center space-y-4 relative overflow-hidden"
      >
        <div className="absolute -top-10 -right-10 w-40 h-40 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
        
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 text-white/50 hover:text-white rounded-full hover:bg-white/10 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="w-16 h-16 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center mx-auto text-amber-400">
          <Lock className="w-8 h-8" />
        </div>

        <div className="space-y-2">
          <div className="text-[10px] font-mono font-black uppercase text-amber-400 tracking-widest">
            Restricted Fan Club Capsule
          </div>
          <h3 className="text-2xl font-black tracking-tight text-white">
            {artist.name} VIP Vault
          </h3>
          <p className="text-xs text-white/60">
            This collection contains 1-of-500 numbered tour staff jackets, signed lyric lithographs, and exclusive vinyl variants.
          </p>
        </div>

        <form onSubmit={handleUnlock} className="space-y-4">
          <div>
            <div className="relative">
              <Key className="w-4 h-4 text-white/40 absolute left-3 top-3" />
              <input
                type="text"
                placeholder="Enter VIP Passcode (e.g. VIP2025)"
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                className="w-full bg-neutral-900 border border-white/15 rounded-xl pl-9 pr-3 py-2.5 text-xs text-white placeholder:text-white/30 focus:border-amber-400 focus:outline-none text-center font-mono tracking-widest uppercase"
              />
            </div>
            {error && (
              <p className="text-[11px] text-red-400 mt-1.5 flex items-center justify-center gap-1">
                <ShieldAlert className="w-3.5 h-3.5" />
                <span>Invalid passcode. Try passcode: VIP or VAULT</span>
              </p>
            )}
          </div>

          <button
            type="submit"
            className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-black font-black uppercase tracking-wider text-xs shadow-lg shadow-amber-500/20 transition-all"
          >
            Unlock VIP Vault
          </button>
        </form>

        <div className="pt-4 border-t border-white/10 space-y-2">
          <span className="text-[11px] text-white/40 block">Are you an active Patreon Fan Club supporter?</span>
          <button
            type="button"
            onClick={handleQuickUnlockWithPatreon}
            className="w-full py-2.5 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span>Instant Superfan Pass (Free)</span>
          </button>
        </div>
      </motion.div>
    </div>
  );
};
