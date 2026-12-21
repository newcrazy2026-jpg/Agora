import React, { useState, useRef, useEffect } from 'react';
import { Song } from '../types';
import { 
  Music, 
  Upload, 
  Play, 
  Pause, 
  Volume2, 
  VolumeX, 
  X, 
  Check, 
  Trash2, 
  AlertCircle, 
  Sparkles, 
  FileAudio,
  Radio
} from 'lucide-react';

interface SongAudioModalProps {
  isOpen: boolean;
  onClose: () => void;
  song: Song | null;
  onSaveAudio: (songId: string, audioUrl: string | null, fileName?: string | null) => void;
}

export const SongAudioModal: React.FC<SongAudioModalProps> = ({
  isOpen,
  onClose,
  song,
  onSaveAudio
}) => {
  const [selectedAudioUrl, setSelectedAudioUrl] = useState<string | null>(null);
  const [audioFileName, setAudioFileName] = useState<string | null>(null);
  const [urlInput, setUrlInput] = useState<string>('');
  const [isDragOver, setIsDragOver] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Playback test states
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(0);
  const [volume, setVolume] = useState<number>(0.85);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [isAudioLoading, setIsAudioLoading] = useState<boolean>(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Initialize modal state on open
  useEffect(() => {
    if (isOpen && song) {
      const initialAudio = song.audioUrl || song.previewUrl || null;
      setSelectedAudioUrl(initialAudio);
      setAudioFileName(song.audioFileName || (initialAudio ? 'Attached Audio File' : null));
      setUrlInput('');
      setErrorMessage(null);
      setSuccessMessage(null);
      setIsPlaying(false);
      setCurrentTime(0);
      setDuration(0);
    } else {
      // Stop playback if closed
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.src = '';
      }
      setIsPlaying(false);
    }
  }, [isOpen, song]);

  // Sync HTML5 audio instance
  useEffect(() => {
    if (!audioRef.current) {
      audioRef.current = new Audio();
    }
    const audio = audioRef.current;

    const handleTimeUpdate = () => {
      setCurrentTime(audio.currentTime);
    };

    const handleLoadedMetadata = () => {
      setDuration(audio.duration || 0);
      setIsAudioLoading(false);
    };

    const handleEnded = () => {
      setIsPlaying(false);
      setCurrentTime(0);
    };

    const handleError = () => {
      setIsAudioLoading(false);
      setIsPlaying(false);
    };

    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('loadedmetadata', handleLoadedMetadata);
    audio.addEventListener('ended', handleEnded);
    audio.addEventListener('error', handleError);

    return () => {
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
      audio.removeEventListener('ended', handleEnded);
      audio.removeEventListener('error', handleError);
      audio.pause();
    };
  }, []);

  // Update audio source when selectedAudioUrl changes
  useEffect(() => {
    if (audioRef.current && selectedAudioUrl) {
      setIsAudioLoading(true);
      audioRef.current.src = selectedAudioUrl;
      audioRef.current.load();
    } else if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.src = '';
      setIsPlaying(false);
      setCurrentTime(0);
      setDuration(0);
    }
  }, [selectedAudioUrl]);

  // Volume & Mute listener
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = isMuted ? 0 : volume;
    }
  }, [volume, isMuted]);

  if (!isOpen || !song) return null;

  const formatTime = (secs: number) => {
    if (isNaN(secs) || secs < 0) return '0:00';
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const handleTogglePlay = async () => {
    if (!audioRef.current || !selectedAudioUrl) return;

    try {
      if (isPlaying) {
        audioRef.current.pause();
        setIsPlaying(false);
      } else {
        await audioRef.current.play();
        setIsPlaying(true);
        setErrorMessage(null);
      }
    } catch (err: any) {
      setIsPlaying(false);
      setErrorMessage('Could not play audio. Make sure the file format is valid.');
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    setCurrentTime(val);
    if (audioRef.current) {
      audioRef.current.currentTime = val;
    }
  };

  const handleProcessFile = (file: File) => {
    setErrorMessage(null);
    setSuccessMessage(null);

    // Accept common audio types or extensions
    const isAudioType = file.type.startsWith('audio/') || /\.(mp3|wav|m4a|aac|ogg|flac|wma|aiff)$/i.test(file.name);
    if (!isAudioType) {
      setErrorMessage('Please upload a valid audio file (.mp3, .wav, .m4a, .aac, .ogg, or .flac).');
      return;
    }

    // Limit to reasonable max size to prevent memory explosion (e.g. 50MB)
    const maxBytes = 50 * 1024 * 1024;
    if (file.size > maxBytes) {
      setErrorMessage('Audio file exceeds 50MB. Please use a compressed .mp3 or .m4a file.');
      return;
    }

    setIsAudioLoading(true);

    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      setSelectedAudioUrl(result);
      setAudioFileName(file.name);
      setSuccessMessage(`Loaded "${file.name}" (${(file.size / (1024 * 1024)).toFixed(2)} MB)`);
      setIsAudioLoading(false);
    };

    reader.onerror = () => {
      setIsAudioLoading(false);
      setErrorMessage('Failed to read the audio file.');
    };

    reader.readAsDataURL(file);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleProcessFile(file);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      handleProcessFile(file);
    }
  };

  const handleApplyUrl = () => {
    if (!urlInput.trim()) return;
    setErrorMessage(null);
    setSuccessMessage(null);
    const url = urlInput.trim();
    setSelectedAudioUrl(url);
    setAudioFileName('Custom Stream URL');
    setSuccessMessage('Loaded audio stream URL');
  };

  const handleSave = () => {
    if (audioRef.current) {
      audioRef.current.pause();
    }
    setIsPlaying(false);
    onSaveAudio(song.id, selectedAudioUrl, audioFileName);
    onClose();
  };

  const handleRemoveAudio = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.src = '';
    }
    setIsPlaying(false);
    setSelectedAudioUrl(null);
    setAudioFileName(null);
    onSaveAudio(song.id, null, null);
    setSuccessMessage('Audio file removed.');
  };

  const hasAudioAttached = Boolean(selectedAudioUrl);

  return (
    <div 
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/85 backdrop-blur-xl animate-in fade-in duration-300"
      onClick={onClose}
    >
      <div 
        className="w-full max-w-lg rounded-3xl bg-[#101014] border border-white/10 shadow-[0_30px_90px_rgba(0,0,0,0.95)] p-6 sm:p-8 space-y-6 text-white relative animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Header */}
        <div className="flex items-start justify-between gap-4 border-b border-white/5 pb-5">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center text-indigo-400 shrink-0 shadow-[0_0_20px_rgba(99,102,241,0.25)]">
              <FileAudio size={24} />
            </div>
            <div>
              <h2 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
                Song Audio File
                <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-white/10 text-zinc-300 border border-white/10">
                  Discography
                </span>
              </h2>
              <p className="text-xs text-zinc-400 truncate max-w-[280px]">
                {song.title} {song.projectTitle ? `• ${song.projectTitle}` : ''}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-white/5 hover:bg-white/10 flex items-center justify-center text-zinc-400 hover:text-white transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Status & Feedback banner */}
        {errorMessage && (
          <div className="flex items-center gap-2.5 p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs font-semibold animate-in fade-in">
            <AlertCircle size={16} className="shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {successMessage && (
          <div className="flex items-center gap-2.5 p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-xs font-semibold animate-in fade-in">
            <Check size={16} className="shrink-0" />
            <span>{successMessage}</span>
          </div>
        )}

        {/* Current / Selected Audio Preview Box */}
        {hasAudioAttached ? (
          <div className="p-5 rounded-2xl bg-white/[0.03] border border-white/10 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl overflow-hidden bg-zinc-800 border border-white/10 shrink-0">
                  {song.coverArt || song.originalCoverArt ? (
                    <img src={song.coverArt || song.originalCoverArt!} alt={song.title} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-zinc-500"><Music size={18} /></div>
                  )}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-white truncate">{audioFileName || song.title}</span>
                    <span className="px-1.5 py-0.5 rounded text-[8px] font-black uppercase bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                      ✓ Ready
                    </span>
                  </div>
                  <p className="text-[10px] text-zinc-400 font-mono mt-0.5">
                    {formatTime(currentTime)} / {formatTime(duration || 0)}
                  </p>
                </div>
              </div>

              {/* Play / Pause button */}
              <button
                type="button"
                onClick={handleTogglePlay}
                disabled={isAudioLoading}
                className="w-11 h-11 rounded-full bg-indigo-600 hover:bg-indigo-500 text-white flex items-center justify-center shadow-lg shadow-indigo-600/30 transition-all hover:scale-105 active:scale-95 shrink-0"
              >
                {isPlaying ? <Pause size={18} className="fill-current" /> : <Play size={18} className="fill-current ml-0.5" />}
              </button>
            </div>

            {/* Scrubber Progress Bar */}
            <div className="space-y-1">
              <input
                type="range"
                min={0}
                max={duration || 100}
                step={0.1}
                value={currentTime}
                onChange={handleSeek}
                className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-indigo-500 hover:accent-indigo-400"
              />
              <div className="flex justify-between text-[9px] text-zinc-500 font-mono">
                <span>{formatTime(currentTime)}</span>
                <span>{formatTime(duration)}</span>
              </div>
            </div>

            {/* Volume Control */}
            <div className="flex items-center justify-between pt-1 border-t border-white/5">
              <button
                type="button"
                onClick={() => setIsMuted(!isMuted)}
                className="text-zinc-400 hover:text-white transition-colors"
              >
                {isMuted || volume === 0 ? <VolumeX size={15} /> : <Volume2 size={15} />}
              </button>
              <div className="flex items-center gap-2 flex-1 mx-3">
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={isMuted ? 0 : volume}
                  onChange={(e) => {
                    setVolume(parseFloat(e.target.value));
                    setIsMuted(false);
                  }}
                  className="w-full h-1 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-zinc-400"
                />
              </div>
              <button
                type="button"
                onClick={handleRemoveAudio}
                className="text-[10px] font-bold uppercase tracking-wider text-rose-400 hover:text-rose-300 flex items-center gap-1 transition-colors"
                title="Remove audio file"
              >
                <Trash2 size={12} /> Remove
              </button>
            </div>
          </div>
        ) : null}

        {/* Drag & Drop File Upload Area */}
        <div
          onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
          onDragLeave={() => setIsDragOver(false)}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`border-2 border-dashed rounded-3xl p-6 sm:p-8 flex flex-col items-center justify-center text-center cursor-pointer transition-all duration-300 ${
            isDragOver 
              ? 'border-indigo-500 bg-indigo-500/10' 
              : 'border-white/10 bg-white/[0.02] hover:border-indigo-500/50 hover:bg-white/[0.04]'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="audio/*,.mp3,.wav,.m4a,.aac,.ogg,.flac"
            onChange={handleFileChange}
            className="hidden"
          />

          <div className="w-14 h-14 rounded-2xl bg-white/5 flex items-center justify-center text-indigo-400 mb-3 border border-white/10 shadow-lg">
            <Upload size={24} />
          </div>

          <p className="text-sm font-bold text-white mb-1">
            {hasAudioAttached ? 'Click or drop to replace audio file' : 'Click or drag & drop audio file'}
          </p>
          <p className="text-[11px] text-zinc-400 font-medium max-w-xs">
            Supports MP3, WAV, M4A, AAC, OGG, FLAC up to 50MB. Plays instantly and syncs with Chart Video & Streaming.
          </p>
        </div>

        {/* Direct Audio URL alternative */}
        <div className="space-y-2">
          <label className="text-[10px] font-black uppercase tracking-widest text-zinc-400 px-1">
            Or Paste Direct Audio Stream URL
          </label>
          <div className="flex gap-2">
            <input
              type="url"
              placeholder="https://example.com/song.mp3 or preview URL..."
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') handleApplyUrl(); }}
              className="flex-1 h-12 px-4 rounded-xl bg-white/5 border border-white/10 text-xs text-white placeholder:text-zinc-600 focus:outline-none focus:border-indigo-500 transition-colors"
            />
            <button
              type="button"
              onClick={handleApplyUrl}
              className="px-4 h-12 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold uppercase tracking-wider text-white border border-white/10 transition-colors"
            >
              Load URL
            </button>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-end gap-3 pt-3 border-t border-white/5">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider text-zinc-400 hover:text-white hover:bg-white/5 transition-all"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={!selectedAudioUrl}
            className="px-6 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 disabled:cursor-not-allowed text-white shadow-lg shadow-indigo-600/30 hover:scale-105 active:scale-95 transition-all flex items-center gap-2"
          >
            <Check size={14} /> Save Audio
          </button>
        </div>
      </div>
    </div>
  );
};

export default SongAudioModal;
