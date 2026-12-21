import React, { useState, useRef, useEffect } from 'react';
import { Upload, Image as ImageIcon, Camera, X, Check, Sparkles, AlertCircle } from 'lucide-react';
import { compressImageFile } from '../src/utils/imageUtils';

interface ChangeCoverModalProps {
  isOpen: boolean;
  onClose: () => void;
  projectTitle: string;
  currentCover: string | null;
  isScheduled?: boolean;
  releaseType?: string;
  onSave: (newCoverUrl: string) => void;
}

export const ChangeCoverModal: React.FC<ChangeCoverModalProps> = ({
  isOpen,
  onClose,
  projectTitle,
  currentCover,
  isScheduled = false,
  releaseType = 'Album / EP',
  onSave,
}) => {
  const [selectedImage, setSelectedImage] = useState<string | null>(currentCover);
  const [urlInput, setUrlInput] = useState<string>('');
  const [isDragOver, setIsDragOver] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setSelectedImage(currentCover);
      setUrlInput('');
      setErrorMessage(null);
    }
  }, [isOpen, currentCover]);

  if (!isOpen) return null;

  const handleFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      setErrorMessage('Please choose a valid image file (PNG, JPG, WEBP).');
      return;
    }
    setErrorMessage(null);
    compressImageFile(file, 600, 0.82)
      .then(res => {
        if (res) {
          setSelectedImage(res);
        } else {
          setErrorMessage('Failed to process image file.');
        }
      })
      .catch(() => {
        setErrorMessage('Failed to read image file.');
      });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFile(file);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      handleFile(file);
    }
  };

  const handleApplyUrl = () => {
    if (!urlInput.trim()) return;
    setErrorMessage(null);
    setSelectedImage(urlInput.trim());
  };

  const handleSave = () => {
    if (!selectedImage) {
      setErrorMessage('Please upload or select an artwork first.');
      return;
    }
    onSave(selectedImage);
    onClose();
  };

  return (
    <div 
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/85 backdrop-blur-xl animate-in fade-in duration-300"
      onClick={onClose}
    >
      <div 
        className="w-full max-w-lg rounded-3xl bg-[#101014] border border-white/10 shadow-[0_30px_90px_rgba(0,0,0,0.95)] p-6 sm:p-8 space-y-6 text-white relative animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-white/5 pb-5">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-black uppercase tracking-widest text-indigo-400 bg-indigo-500/10 px-2.5 py-0.5 rounded-full border border-indigo-500/20">
                {releaseType}
              </span>
              {isScheduled && (
                <span className="text-[10px] font-black uppercase tracking-widest text-amber-400 bg-amber-500/10 px-2.5 py-0.5 rounded-full border border-amber-500/20 flex items-center gap-1">
                  <Sparkles size={10} /> Scheduled Pre-Release
                </span>
              )}
            </div>
            <h3 className="text-xl sm:text-2xl font-black tracking-tight text-white line-clamp-1">
              Change Artwork
            </h3>
            <p className="text-xs text-zinc-400 font-medium line-clamp-1">
              {projectTitle}
            </p>
          </div>

          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 flex items-center justify-center text-zinc-400 hover:text-white transition-all shrink-0 cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {errorMessage && (
          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs flex items-center gap-2 font-medium">
            <AlertCircle size={15} className="shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Artwork Preview & Drag/Drop Area */}
        <div className="space-y-4">
          <div 
            onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
            onDragLeave={() => setIsDragOver(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`group relative aspect-square max-w-[280px] mx-auto rounded-2xl overflow-hidden border-2 transition-all cursor-pointer flex flex-col items-center justify-center ${
              isDragOver 
                ? 'border-indigo-500 bg-indigo-500/10 scale-105' 
                : 'border-white/10 hover:border-indigo-500/60 bg-white/[0.02]'
            }`}
          >
            {selectedImage ? (
              <>
                <img 
                  src={selectedImage} 
                  alt="Artwork Preview" 
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" 
                />
                <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center text-white gap-2 p-4 text-center">
                  <Camera size={28} className="text-indigo-400" />
                  <span className="text-xs font-black uppercase tracking-wider">Click or Drag to Replace Artwork</span>
                  <span className="text-[10px] text-zinc-400">PNG, JPG, or WEBP</span>
                </div>
              </>
            ) : (
              <div className="flex flex-col items-center justify-center p-6 text-center gap-3">
                <div className="w-14 h-14 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
                  <Upload size={24} />
                </div>
                <div>
                  <p className="text-xs font-black uppercase tracking-wider text-white">Upload New Cover Art</p>
                  <p className="text-[10px] text-zinc-500 font-medium mt-1">Drag and drop file here, or click to browse</p>
                </div>
              </div>
            )}
            <input 
              type="file" 
              ref={fileInputRef} 
              className="hidden" 
              accept="image/*" 
              onChange={handleFileChange} 
            />
          </div>

          <div className="flex items-center justify-center">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-black uppercase tracking-wider text-indigo-300 hover:text-white transition-all flex items-center gap-2 cursor-pointer"
            >
              <Upload size={14} /> Browse Local File
            </button>
          </div>
        </div>

        {/* Alternative: Image URL */}
        <div className="space-y-2 pt-2 border-t border-white/5">
          <label className="text-[9px] font-black uppercase tracking-widest text-zinc-400 px-1">
            Or Paste Artwork Image URL
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="https://images.unsplash.com/..."
              className="flex-1 h-11 px-4 rounded-xl bg-white/[0.03] border border-white/10 text-xs text-white placeholder:text-zinc-600 outline-none focus:border-indigo-500 transition-all font-mono"
            />
            <button
              type="button"
              onClick={handleApplyUrl}
              className="px-4 h-11 rounded-xl bg-indigo-600/20 hover:bg-indigo-600/30 border border-indigo-500/30 text-xs font-black uppercase tracking-wider text-indigo-300 hover:text-white transition-all shrink-0 cursor-pointer"
            >
              Load URL
            </button>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-end gap-3 pt-4 border-t border-white/5">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-3 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-black uppercase tracking-wider text-zinc-400 hover:text-white transition-all cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={!selectedImage}
            className="px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-black uppercase tracking-widest shadow-[0_0_20px_rgba(99,102,241,0.4)] disabled:opacity-40 transition-all flex items-center gap-2 cursor-pointer"
          >
            <Check size={14} /> Save New Artwork
          </button>
        </div>
      </div>
    </div>
  );
};

export default ChangeCoverModal;
