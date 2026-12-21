import React, { useRef, useState } from 'react';
import { ChevronRight, Disc3 } from 'lucide-react';
import { SaveSlotData, ArtistProfile } from '../types';
import { Icons } from '../constants';
import { downloadSaveFile, parseSaveFile } from '../src/utils/saveUtils';

interface SaveScreenProps {
  slots: SaveSlotData[];
  onSelectSlot: (slotId: number) => Promise<void> | void;
  onImportSlot: (slotId: number, profile: ArtistProfile) => Promise<{ success: boolean; error?: string; artistName?: string; storageWarning?: string }> | { success: boolean; error?: string; artistName?: string; storageWarning?: string } | void;
  onDeleteSlot: (slotId: number) => void;
  isLoadingSlots?: boolean;
  isHydratingStorage?: boolean;
  onContinueOffline?: () => void;
}

const SaveScreen: React.FC<SaveScreenProps> = ({
  slots,
  onSelectSlot,
  onImportSlot,
  onDeleteSlot,
  isLoadingSlots = false,
  isHydratingStorage = false,
  onContinueOffline,
}) => {
  const [slotToDelete, setSlotToDelete] = useState<SaveSlotData | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [toastType, setToastType] = useState<'info' | 'error'>('info');
  const [bannerError, setBannerError] = useState<string | null>(null);
  const [isImporting, setIsImporting] = useState<boolean>(false);
  const [openingSlotId, setOpeningSlotId] = useState<number | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = (msg: string, type: 'info' | 'error' = 'info', durationMs?: number) => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    setToastType(type);
    setToastMessage(msg);
    if (type === 'error') {
      setBannerError(msg);
    }
    const delay = durationMs ?? (type === 'error' ? 7500 : 4500);
    toastTimerRef.current = setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, delay);
  };

  const handleOpenSlot = async (slotId: number) => {
    if (openingSlotId !== null || isImporting) return;
    setBannerError(null);
    setOpeningSlotId(slotId);
    try {
      await onSelectSlot(slotId);
    } catch (err: any) {
      console.error('Open slot error:', err);
      showToast(err?.message || 'Unable to open this save slot. Please re-import the save file.', 'error');
    } finally {
      setOpeningSlotId(null);
    }
  };

  const handleExport = async (e: React.MouseEvent, profile: ArtistProfile, compress?: boolean) => {
    e.stopPropagation();
    try {
      showToast('Packaging save file...');
      const result = await downloadSaveFile(profile, { compress });
      if (result.success) {
        const soloSuffix = profile.challengeServer?.code
          ? ' (exported as a Solo save without server)'
          : '';
        if (result.copiedToClipboard) {
          showToast(`Save file "${result.filename}" copied to clipboard!${soloSuffix}`);
        } else {
          const typeLabel = result.isCompressed ? 'Compressed (.json.gz)' : 'JSON (.json)';
          showToast(`Saved ${typeLabel} file "${result.filename}" downloaded!${soloSuffix}`);
        }
      } else {
        showToast(`Error saving file: ${result.error || 'Unknown error'}`, 'error');
      }
    } catch (err: any) {
      showToast(`Error saving file: ${err?.message || 'Failed'}`, 'error');
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>, slotNum: number) => {
    const inputEl = e.target;
    const file = inputEl.files?.[0];

    if (!file || isImporting) {
      try {
        inputEl.value = '';
      } catch {}
      return;
    }

    const targetSlot = slots.find((s) => s.id === slotNum);
    if (targetSlot?.artist?.challengeServer?.code) {
      try {
        inputEl.value = '';
      } catch {}
      showToast('Importing save files is disabled in Challenge Mode.', 'error');
      return;
    }

    setBannerError(null);
    setIsImporting(true);
    try {
      showToast('Reading and restoring save file...', 'info', 120000);
      const profile = await parseSaveFile(file);
      const rawProfile = profile as any;
      const hasCareerData = Boolean(
        rawProfile &&
        (rawProfile.name ||
          rawProfile.artistName ||
          rawProfile.groupName ||
          rawProfile.stageName ||
          rawProfile.mainGenre ||
          rawProfile.stats ||
          rawProfile.artistStats ||
          Array.isArray(rawProfile.songs) ||
          Array.isArray(rawProfile.albums) ||
          Array.isArray(rawProfile.singles) ||
          Array.isArray(rawProfile.discography) ||
          Array.isArray(rawProfile.releases) ||
          Array.isArray(rawProfile.tours) ||
          Array.isArray(rawProfile.billboardHistory) ||
          Array.isArray(rawProfile.tweets) ||
          Array.isArray(rawProfile.youtubeVideos) ||
          Array.isArray(rawProfile.groupMembers) ||
          Array.isArray(rawProfile.members) ||
          typeof rawProfile.streams === 'number' ||
          typeof rawProfile.followers === 'number' ||
          typeof rawProfile.currentYear === 'number' ||
          typeof rawProfile.startYear === 'number' ||
          typeof rawProfile.recordLabel === 'string')
      );
      if (hasCareerData) {
        showToast(`Loading "${rawProfile.name || rawProfile.artistName || 'Artist'}" into Slot 0${slotNum + 1}...`, 'info', 120000);
        const importResult = await onImportSlot(slotNum, profile);
        if (importResult && typeof importResult === 'object' && importResult.success === false) {
          showToast(`Could not import save file: ${importResult.error || 'Invalid career data.'}`, 'error');
        } else {
          const displayName =
            (importResult && typeof importResult === 'object' ? importResult.artistName : undefined) ||
            profile.name ||
            (profile as any).artistName ||
            (profile as any).groupName ||
            (profile as any).stageName ||
            'Artist';
          if (importResult && typeof importResult === 'object' && importResult.storageWarning) {
            showToast(`Imported "${displayName}", ${importResult.storageWarning}`, 'error', 9000);
          } else {
            showToast(`Imported save file for "${displayName}" into Slot 0${slotNum + 1}!`);
          }
        }
      } else {
        showToast('Invalid save file format: missing artist career data.', 'error');
      }
    } catch (err: any) {
      console.error('Save import error:', err);
      showToast(`Error parsing save file: ${err?.message || 'Invalid file format'}`, 'error');
    } finally {
      setIsImporting(false);
      // Clear file input AFTER async reading completes so mobile Safari / Android WebViews do not invalidate the File handle mid-read
      try {
        inputEl.value = '';
      } catch {}
    }
  };

  const confirmDelete = () => {
    if (slotToDelete !== null) {
      onDeleteSlot(slotToDelete.id);
      showToast(`Slot 0${slotToDelete.id + 1} deleted.`);
      setSlotToDelete(null);
    }
  };

  const activeCount = slots.filter((s) => !s.isEmpty && s.artist).length;

  return (
    <div className="min-h-full w-full max-w-md mx-auto px-4 pt-8 pb-10 flex flex-col justify-between relative">

      {/* Mobile Brand Header */}
      <div className="flex flex-col items-center text-center pt-2 pb-6 space-y-2.5 animate-in fade-in slide-in-from-top-4 duration-500">
        <div className="w-12 h-12 rounded-2xl bg-indigo-500/15 border border-indigo-400/25 flex items-center justify-center text-indigo-400 shadow-lg shadow-indigo-950/50">
          <Disc3 className="w-6 h-6" />
        </div>
        <h1 className="text-4xl font-extrabold tracking-tight uppercase italic text-transparent bg-clip-text bg-gradient-to-r from-indigo-200 via-white to-purple-200">
          AGORA <span className="text-indigo-400">MUSIC</span>
        </h1>
        <p className="text-zinc-400 text-xs font-medium tracking-wide">
          Artist Career Simulator
        </p>
      </div>

      {/* Save Slots Stack */}
      <div className="flex-1 flex flex-col justify-center space-y-3 my-2">
        {bannerError && (
          <div className="px-4 py-3 rounded-2xl bg-red-950/75 border border-red-500/40 text-red-100 text-xs flex items-start justify-between gap-3">
            <span className="leading-snug">{bannerError}</span>
            <button
              type="button"
              onClick={() => setBannerError(null)}
              className="text-red-300 hover:text-white font-bold text-[11px] shrink-0 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}
        <div className="flex items-center justify-between px-1">
          <h2 className="text-xs font-semibold text-zinc-400">Career Save Slots</h2>
          <span className="text-xs text-zinc-500 tabular-nums">
            {isHydratingStorage ? 'Syncing saved data...' : `${activeCount} / ${slots.length} Active`}
          </span>
        </div>

        {isLoadingSlots ? (
          <div className="flex flex-col items-center justify-center py-14 space-y-4 bg-zinc-900/60 border border-white/10 rounded-3xl">
            <div className="w-9 h-9 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
            <p className="text-xs font-semibold text-zinc-400">Loading saved careers...</p>
            <button
              type="button"
              onClick={() => (onContinueOffline ? onContinueOffline() : handleOpenSlot(0))}
              className="min-h-[44px] px-5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-zinc-300 hover:text-white transition-colors cursor-pointer"
            >
              Continue Offline
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-3.5 animate-in fade-in slide-in-from-bottom-4 duration-500">
            {slots.map((slot) => (
              <div
                key={slot.id}
                className="bg-zinc-900/75 backdrop-blur-xl border border-white/10 rounded-3xl overflow-hidden shadow-xl transition-colors hover:border-indigo-500/35"
              >
                {(slot as any)._idbLoadFailed && !slot.artist ? (
                  <div>
                    <button
                      type="button"
                      disabled={openingSlotId !== null || isImporting}
                      onClick={() => handleOpenSlot(slot.id)}
                      className="w-full min-h-[92px] p-4 flex items-center gap-3.5 text-left active:bg-white/[0.04] transition-colors cursor-pointer disabled:opacity-75"
                    >
                      <div className="w-14 h-14 rounded-2xl border border-amber-500/40 bg-amber-500/10 flex items-center justify-center shrink-0 text-amber-400">
                        <Disc3 className="w-6 h-6" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-[11px] font-medium text-amber-400">
                          Slot 0{slot.id + 1}{slot.lastPlayed ? ` · ${slot.lastPlayed}` : ''}
                        </p>
                        <h3 className="text-base font-bold text-white truncate">
                          Save Couldn&apos;t Load
                        </h3>
                        <p className="text-xs text-amber-300/90 truncate">
                          {openingSlotId === slot.id ? 'Retrying full load...' : 'Tap to retry loading saved career'}
                        </p>
                      </div>
                      {openingSlotId === slot.id ? (
                        <div className="w-5 h-5 border-2 border-amber-400 border-t-transparent rounded-full animate-spin shrink-0" />
                      ) : (
                        <ChevronRight className="w-5 h-5 text-amber-400/70 shrink-0" />
                      )}
                    </button>
                    <div className="border-t border-white/5 px-3 py-2 bg-black/25 flex items-center gap-2">
                      <button
                        type="button"
                        disabled={openingSlotId !== null || isImporting}
                        onClick={() => handleOpenSlot(slot.id)}
                        className="flex-1 min-h-[44px] px-3 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 text-amber-200 hover:text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <span>Retry Load</span>
                      </button>
                      <input
                        id={`import-failed-slot-${slot.id}`}
                        type="file"
                        className="sr-only"
                        disabled={isImporting}
                        onChange={(e) => handleFileChange(e, slot.id)}
                      />
                      <label
                        htmlFor={`import-failed-slot-${slot.id}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (isImporting) e.preventDefault();
                        }}
                        className={`flex-1 min-h-[44px] px-3 rounded-xl bg-white/5 hover:bg-emerald-500/20 text-zinc-200 hover:text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer select-none ${isImporting ? 'opacity-50 pointer-events-none' : ''}`}
                        title="Import Save File (.json / .json.gz)"
                      >
                        <Icons.Upload size={14} />
                        <span>Import</span>
                      </label>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSlotToDelete(slot);
                        }}
                        className="min-h-[44px] min-w-[44px] px-3 rounded-xl bg-white/5 hover:bg-red-500/20 text-zinc-400 hover:text-red-400 flex items-center justify-center transition-colors cursor-pointer"
                        title="Delete Career"
                        aria-label={`Delete Slot 0${slot.id + 1}`}
                      >
                        <Icons.Trash size={15} />
                      </button>
                    </div>
                  </div>
                ) : slot.isEmpty || !slot.artist ? (
                  <div className="flex items-center">
                    <button
                      type="button"
                      disabled={openingSlotId !== null || isImporting}
                      onClick={() => handleOpenSlot(slot.id)}
                      className="flex-1 min-w-0 min-h-[88px] p-4 flex items-center gap-3.5 text-left active:bg-white/[0.04] transition-colors cursor-pointer disabled:opacity-60"
                    >
                      <div className="w-14 h-14 rounded-2xl border border-dashed border-zinc-700 bg-white/[0.02] flex items-center justify-center shrink-0 text-zinc-400">
                        <Icons.Plus size={20} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-[11px] font-medium text-zinc-500">
                          Slot 0{slot.id + 1}
                        </p>
                        <h3 className="text-base font-bold text-white truncate">
                          New Career
                        </h3>
                        <p className="text-xs text-zinc-400 truncate">
                          Tap to start an artist
                        </p>
                      </div>
                    </button>
                    <input
                      id={`import-empty-slot-${slot.id}`}
                      type="file"
                      className="sr-only"
                      disabled={isImporting}
                      onChange={(e) => handleFileChange(e, slot.id)}
                    />
                    <label
                      htmlFor={`import-empty-slot-${slot.id}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (isImporting) e.preventDefault();
                      }}
                      className={`min-h-[44px] px-3.5 mr-3.5 rounded-xl bg-white/5 hover:bg-emerald-500/15 border border-white/10 hover:border-emerald-500/30 text-zinc-300 hover:text-emerald-300 text-xs font-semibold flex items-center gap-1.5 shrink-0 transition-colors cursor-pointer select-none ${isImporting ? 'opacity-50 pointer-events-none' : ''}`}
                      title="Import Save File (.json / .json.gz)"
                    >
                      <Icons.Upload size={14} />
                      <span>Import</span>
                    </label>
                  </div>
                ) : (
                  <div>
                    <button
                      type="button"
                      disabled={openingSlotId !== null || isImporting}
                      onClick={() => handleOpenSlot(slot.id)}
                      className="w-full min-h-[92px] p-4 flex items-center gap-3.5 text-left active:bg-white/[0.04] transition-colors cursor-pointer disabled:opacity-75"
                    >
                      <div className="w-16 h-16 rounded-2xl bg-indigo-500/10 border border-white/10 flex items-center justify-center overflow-hidden shrink-0">
                        {slot.artist.profilePic ? (
                          <img
                            src={slot.artist.profilePic}
                            className="w-full h-full object-cover"
                            alt={slot.artist.name}
                            referrerPolicy="no-referrer"
                          />
                        ) : (
                          <Icons.User className="text-zinc-500" size={26} />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5 text-[11px] font-medium text-zinc-400">
                          <span>Slot 0{slot.id + 1}</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">Year {slot.artist.currentYear}</span>
                          {slot.artist.challengeServer?.code && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="px-1.5 py-0.5 rounded bg-indigo-500/20 border border-indigo-400/35 text-[9px] font-black font-mono text-indigo-300 tracking-wide">
                                #{slot.artist.challengeServer.code}
                              </span>
                            </>
                          )}
                        </div>
                        <h3 className="text-lg font-bold text-white truncate mt-0.5">
                          {slot.artist.name}
                        </h3>
                        <p className={`text-xs truncate mt-0.5 ${!isHydratingStorage && ((slot as any)._idbLoadFailed || (slot.artist as any)._isMinimalFallback) ? 'text-amber-400 font-medium' : 'text-zinc-400'}`}>
                          {openingSlotId === slot.id
                            ? 'Loading save...'
                            : (slot as any)._idbLoadFailed
                              ? 'Save Couldn\u2019t Finish Loading \u2014 Tap to Retry'
                              : (slot.artist as any)._isMinimalFallback
                                ? isHydratingStorage
                                  ? 'Restoring full career data...'
                                  : 'Preview Only — Re-import Save File to Restore Full Data'
                                : `${slot.artist.mainGenre} ${slot.artist.groupType && slot.artist.groupType !== 'Solo' ? slot.artist.groupType : 'Artist'}${slot.lastPlayed ? ` · ${slot.lastPlayed}` : ''}`}
                        </p>
                      </div>
                      {openingSlotId === slot.id ? (
                        <div className="w-5 h-5 border-2 border-indigo-400 border-t-transparent rounded-full animate-spin shrink-0" />
                      ) : (
                        <ChevronRight className="w-5 h-5 text-zinc-500 shrink-0" />
                      )}
                    </button>

                    <div className="border-t border-white/5 px-3 py-2 bg-black/25 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={(e) => handleExport(e, slot.artist!)}
                        className="flex-1 min-h-[44px] px-3 rounded-xl bg-white/5 hover:bg-indigo-500/20 text-zinc-200 hover:text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                        title="Save Career File (.json.gz / .json)"
                      >
                        <Icons.Download size={14} />
                        <span>Save File</span>
                      </button>
                      {slot.artist.challengeServer?.code ? (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            showToast('Importing save files is disabled in Challenge Mode.', 'error');
                          }}
                          className="flex-1 min-h-[44px] px-3 rounded-xl bg-white/[0.03] border border-white/5 text-zinc-500 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-not-allowed select-none"
                          title="Importing is disabled in Challenge Mode"
                        >
                          <Icons.Lock size={13} />
                          <span>No Import</span>
                        </button>
                      ) : (
                        <>
                          <input
                            id={`import-filled-slot-${slot.id}`}
                            type="file"
                            className="sr-only"
                            disabled={isImporting}
                            onChange={(e) => handleFileChange(e, slot.id)}
                          />
                          <label
                            htmlFor={`import-filled-slot-${slot.id}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              if (isImporting) e.preventDefault();
                            }}
                            className={`flex-1 min-h-[44px] px-3 rounded-xl bg-white/5 hover:bg-emerald-500/20 text-zinc-200 hover:text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer select-none ${isImporting ? 'opacity-50 pointer-events-none' : ''}`}
                            title="Import Save File (.json / .json.gz)"
                          >
                            <Icons.Upload size={14} />
                            <span>Import</span>
                          </label>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSlotToDelete(slot);
                        }}
                        className="min-h-[44px] min-w-[44px] px-3 rounded-xl bg-white/5 hover:bg-red-500/20 text-zinc-400 hover:text-red-400 flex items-center justify-center transition-colors cursor-pointer"
                        title="Delete Career"
                        aria-label={`Delete ${slot.artist.name}`}
                      >
                        <Icons.Trash size={15} />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <p className="text-center text-[11px] text-zinc-500 pt-4">
        Progress saves automatically on this device
      </p>

      {/* Mobile Bottom Sheet Delete Confirmation */}
      {slotToDelete && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200"
          onClick={() => setSlotToDelete(null)}
        >
          <div
            className="w-full max-w-md bg-zinc-900 border-t sm:border border-red-500/30 rounded-t-3xl sm:rounded-3xl p-6 pb-8 sm:pb-6 shadow-2xl space-y-5 relative overflow-hidden animate-in slide-in-from-bottom-4 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1 bg-zinc-700 rounded-full mx-auto sm:hidden" />

            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-red-500/10 border border-red-500/30 flex items-center justify-center shrink-0 text-red-400">
                <Icons.Trash size={22} />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-red-400">Delete Career Save</p>
                <h3 className="text-lg font-bold text-white truncate">
                  Slot 0{slotToDelete.id + 1}: {slotToDelete.artist?.name || 'Artist'}
                </h3>
              </div>
            </div>

            <p className="text-sm text-zinc-300 leading-relaxed">
              Are you sure you want to delete the career for{' '}
              <strong className="text-white font-semibold">"{slotToDelete.artist?.name}"</strong>?
              This permanently erases all songs, awards, charts, and progression.
            </p>

            <div className="flex items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => setSlotToDelete(null)}
                className="flex-1 min-h-[48px] px-4 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-200 text-sm font-semibold transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                className="flex-1 min-h-[48px] px-4 rounded-xl bg-red-600 hover:bg-red-500 text-white text-sm font-semibold shadow-lg shadow-red-600/25 transition-all active:scale-[0.98] cursor-pointer flex items-center justify-center gap-2"
              >
                <Icons.Trash size={15} />
                <span>Delete</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Notification Toast */}
      {toastMessage && (
        <div
          className={`fixed bottom-5 left-4 right-4 sm:left-1/2 sm:right-auto sm:-translate-x-1/2 sm:max-w-sm z-50 px-4 py-3.5 rounded-2xl text-white font-semibold text-xs shadow-2xl flex items-center gap-2.5 animate-in slide-in-from-bottom duration-300 border ${
            toastType === 'error'
              ? 'bg-red-600 border-red-400/40'
              : 'bg-indigo-600 border-indigo-400/40'
          }`}
        >
          <Icons.Check size={16} className="shrink-0" />
          <span className="leading-snug">{toastMessage}</span>
        </div>
      )}
    </div>
  );
};

export default React.memo(SaveScreen);
