import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Film,
  Image as ImageIcon,
  Layers,
  Mic,
  MicOff,
  Monitor,
  Music,
  Pause,
  Play,
  RotateCcw,
  Share2,
  Sliders,
  Smartphone,
  Sparkles,
  Trophy,
  Upload,
  Video,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { ArtistProfile } from '../types';
import { GRAMMY_LOGO } from '../constants';
import {
  ChartAudioEngine,
  fetchAudioPreview,
  fetchItunesArtwork,
} from '../src/utils/chartAudioUtils';
import {
  CategoryReelBundle,
  getCategoryCreditLines,
  NomineeDisplayItem,
} from '../src/utils/grammyVideoHelpers';
import {
  detectWebCodecsMp4Config,
  exportGrammyMp4WithWebCodecs,
  ExportSegmentSpec,
} from '../src/utils/grammyMp4Exporter';
import {
  ensureWarmVideoElement,
  getCachedImageSafe,
  getCachedVideoElement,
  getCachedVideoFrameCanvas,
  getCachedVideoPoster,
  getLastVideoTime,
  globalAudioUrlMap,
  globalResolvedCoverMap,
  loadCachedImageSafe,
  pauseAllCachedVideos,
  prewarmGrammyVideoUrls,
  setCachedVideoFrameCanvas,
  setLastVideoTime,
} from '../src/utils/grammyMediaCache';
import {
  decodeAnimatedGif,
  getAnimatedGifFrameAtTime,
  isGifSourceUrl,
  isVideoSourceUrl,
} from '../src/utils/grammyAnimatedMedia';

export type GrammyAudioMode = 'player' | 'medley';
export type GrammyAspectRatio = '16:9' | '9:16';

interface GrammyNomineeVideoPlayerProps {
  artist: ArtistProfile;
  editionLabel: string;
  categories: CategoryReelBundle[];
  activeCategoryIndex: number;
  onSelectCategoryIndex?: (idx: number) => void;
  initialWinnerRevealMode?: boolean;
  onPostVideoTweet?: (payload: {
    videoDataUrl: string;
    nom: CategoryReelBundle['nom'];
    isWinnerMode: boolean;
    isFullNight: boolean;
    aspectRatio: GrammyAspectRatio;
  }) => void;
}

const INTRO_END_SEC = 4.0;
const NOMINEE_SPAN_SEC = 2.0;
const VIDEO_NOMINEE_SPAN_SEC = 3.6;
const OUTRO_DURATION_SEC = 2.2;
const WINNER_BURST_DURATION_SEC = 5.4;

function getNomineeSpanSec(nom?: NomineeDisplayItem): number {
  return nom?.videoUrl ? VIDEO_NOMINEE_SPAN_SEC : NOMINEE_SPAN_SEC;
}

function getNomineeWindows(nominees: NomineeDisplayItem[]) {
  const safeList = nominees.length > 0 ? nominees : [];
  let cursor = INTRO_END_SEC;
  const windows = safeList.map((nom, idx) => {
    const spanSec = getNomineeSpanSec(nom);
    const startSec = cursor;
    const endSec = cursor + spanSec;
    cursor = endSec;
    return { idx, nom, startSec, endSec, spanSec };
  });
  return {
    windows,
    nomineesEndSec: safeList.length > 0 ? cursor : INTRO_END_SEC + NOMINEE_SPAN_SEC,
  };
}

function getNomineeWindowAtTime(nominees: NomineeDisplayItem[], localT: number) {
  const { windows, nomineesEndSec } = getNomineeWindows(nominees);
  if (windows.length === 0 || localT < INTRO_END_SEC || localT >= nomineesEndSec) {
    return null;
  }
  for (let i = 0; i < windows.length; i++) {
    const w = windows[i];
    if (localT < w.endSec || i === windows.length - 1) {
      const localFrac = Math.min(1, Math.max(0, (localT - w.startSec) / Math.max(0.1, w.spanSec)));
      return { ...w, localFrac, nomineesEndSec };
    }
  }
  return null;
}

function getSegmentDuration(nominees: NomineeDisplayItem[], includeWinner: boolean): number {
  const { nomineesEndSec } = getNomineeWindows(nominees);
  const tail = includeWinner ? WINNER_BURST_DURATION_SEC : OUTRO_DURATION_SEC;
  return nomineesEndSec + tail;
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number = 3
): string[] {
  const words = (text || '').split(/\s+/).filter(Boolean);
  if (words.length === 0) return [''];
  const lines: string[] = [];
  let current = words[0];

  for (let i = 1; i < words.length; i++) {
    const test = `${current} ${words[i]}`;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      lines.push(current);
      current = words[i];
      if (lines.length === maxLines - 1) {
        const rest = [current, ...words.slice(i + 1)].join(' ');
        let trimmed = rest;
        while (trimmed.length > 3 && ctx.measureText(trimmed + '…').width > maxWidth) {
          trimmed = trimmed.slice(0, -1);
        }
        lines.push(trimmed === rest ? rest : `${trimmed.trim()}…`);
        return lines;
      }
    }
  }
  lines.push(current);
  return lines;
}

function drawPolygonPath(ctx: CanvasRenderingContext2D, pts: [number, number][]) {
  if (pts.length === 0) return;
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) {
    ctx.lineTo(pts[i][0], pts[i][1]);
  }
  ctx.closePath();
}

function drawGoldGramophoneIcon(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number = 1,
  beatEnergy: number = 0
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  if (beatEnergy > 0.05) {
    ctx.shadowColor = `rgba(255, 214, 145, ${0.35 + beatEnergy * 0.55})`;
    ctx.shadowBlur = 10 + beatEnergy * 14;
  }

  const goldGrad = ctx.createLinearGradient(-28, -40, 28, 36);
  goldGrad.addColorStop(0, beatEnergy > 0.35 ? '#fff3d6' : '#fae2b8');
  goldGrad.addColorStop(0.45, '#c9935b');
  goldGrad.addColorStop(1, '#7a4d24');

  // Base pedestal
  ctx.fillStyle = goldGrad;
  ctx.beginPath();
  ctx.moveTo(-26, 28);
  ctx.lineTo(26, 28);
  ctx.lineTo(22, 16);
  ctx.lineTo(-22, 16);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#e7bd89';
  ctx.fillRect(-18, 12, 36, 4);

  // Turntable & stand
  ctx.fillStyle = goldGrad;
  ctx.fillRect(-15, 6, 30, 6);
  ctx.fillRect(6, -10, 6, 16);

  // Horn neck
  ctx.beginPath();
  ctx.moveTo(9, -6);
  ctx.quadraticCurveTo(18, -22, 4, -26);
  ctx.lineTo(-2, -16);
  ctx.quadraticCurveTo(8, -14, 5, -6);
  ctx.closePath();
  ctx.fill();

  // Iconic flared gramophone bell
  const hornGrad = ctx.createLinearGradient(-28, -42, 14, -12);
  hornGrad.addColorStop(0, '#ffe8c8');
  hornGrad.addColorStop(0.5, '#cf9458');
  hornGrad.addColorStop(1, '#5d3414');
  ctx.fillStyle = hornGrad;
  ctx.beginPath();
  ctx.moveTo(-2, -20);
  ctx.quadraticCurveTo(-20, -34, -26, -38);
  ctx.quadraticCurveTo(-30, -24, -20, -10);
  ctx.quadraticCurveTo(-12, -12, -2, -16);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = `rgba(255, 232, 198, ${0.7 + beatEnergy * 0.3})`;
  ctx.lineWidth = 1.2 + beatEnergy * 1.1;
  ctx.stroke();

  ctx.restore();
}

function drawFacetedCopperPod(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  openFactor: number,
  timeSec: number,
  alpha: number = 1,
  beatEnergy: number = 0
) {
  ctx.save();
  ctx.globalAlpha = alpha;

  const shadowGrad = ctx.createRadialGradient(
    cx,
    cy + radius * 1.05,
    10,
    cx,
    cy + radius * 1.05,
    radius * 1.25
  );
  shadowGrad.addColorStop(0, 'rgba(0,0,0,0.88)');
  shadowGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = shadowGrad;
  ctx.fillRect(cx - radius * 1.4, cy + radius * 0.65, radius * 2.8, radius * 0.9);

  if (openFactor > 0.04 || beatEnergy > 0.1) {
    const glowBoost = openFactor + beatEnergy * 0.35;
    const coreGlow = ctx.createRadialGradient(
      cx,
      cy - radius * 0.1,
      8,
      cx,
      cy - radius * 0.1,
      radius * (0.65 + glowBoost * 0.65)
    );
    coreGlow.addColorStop(0, `rgba(255, 234, 180, ${Math.min(1, 0.95 * glowBoost)})`);
    coreGlow.addColorStop(0.35, `rgba(218, 134, 72, ${Math.min(0.85, 0.65 * glowBoost)})`);
    coreGlow.addColorStop(1, 'rgba(90, 10, 70, 0)');
    ctx.fillStyle = coreGlow;
    ctx.beginPath();
    ctx.arc(cx, cy - radius * 0.1, radius * 1.45, 0, Math.PI * 2);
    ctx.fill();
  }

  const petalAngles = [-1.15, -0.78, -0.4, 0.0, 0.4, 0.78, 1.15];

  if (openFactor > 0.12) {
    ctx.save();
    ctx.globalAlpha = alpha * Math.min(1, openFactor * 1.3);
    [-0.45, 0.45].forEach((offset, idx) => {
      const cupX = cx + offset * radius * 0.65;
      const cupY = cy - radius * 0.35;
      const cupGrad = ctx.createLinearGradient(cupX - 35, cupY - 40, cupX + 35, cupY + 40);
      cupGrad.addColorStop(0, '#c88d65');
      cupGrad.addColorStop(0.5, '#472312');
      cupGrad.addColorStop(1, '#1a0a05');
      ctx.fillStyle = cupGrad;
      ctx.beginPath();
      ctx.ellipse(cupX, cupY, radius * 0.24, radius * 0.34, idx === 0 ? -0.3 : 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(244, 198, 148, 0.5)';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    });
    ctx.restore();
  }

  petalAngles.forEach((baseAngle, i) => {
    const spread = baseAngle * (1 + openFactor * 0.75);
    const petalTilt = spread + Math.sin(timeSec * 0.8 + i) * 0.015;
    const isOuter = Math.abs(baseAngle) > 0.7;
    const basePullX = Math.sin(petalTilt) * radius * (0.25 + openFactor * 0.55);
    const tipPullX = Math.sin(petalTilt) * radius * (0.42 + openFactor * 1.05);
    const tipY = cy - radius * (isOuter ? 0.78 : 1.02) + openFactor * Math.abs(baseAngle) * 32;
    const baseY = cy + radius * 0.72;
    const midY = cy + radius * 0.05;
    const halfW = radius * (isOuter ? 0.34 : 0.42);

    const baseL: [number, number] = [cx + basePullX - halfW * 0.65, baseY - Math.abs(baseAngle) * 28];
    const baseR: [number, number] = [cx + basePullX + halfW * 0.65, baseY - Math.abs(baseAngle) * 28];
    const midL: [number, number] = [cx + tipPullX * 0.68 - halfW, midY];
    const midR: [number, number] = [cx + tipPullX * 0.68 + halfW, midY];
    const midC: [number, number] = [cx + tipPullX * 0.72, midY - 18];
    const tip: [number, number] = [cx + tipPullX, tipY];

    const f1Grad = ctx.createLinearGradient(midL[0], tip[1], midC[0], midL[1]);
    f1Grad.addColorStop(0, i % 2 === 0 ? '#f4c99c' : '#9f613b');
    f1Grad.addColorStop(0.55, '#b6754b');
    f1Grad.addColorStop(1, '#522916');
    drawPolygonPath(ctx, [tip, midL, midC]);
    ctx.fillStyle = f1Grad;
    ctx.fill();

    const f2Grad = ctx.createLinearGradient(midC[0], tip[1], midR[0], midR[1]);
    f2Grad.addColorStop(0, i % 2 === 0 ? '#6b361c' : '#ecc093');
    f2Grad.addColorStop(0.6, '#c78556');
    f2Grad.addColorStop(1, '#3a1a0c');
    drawPolygonPath(ctx, [tip, midC, midR]);
    ctx.fillStyle = f2Grad;
    ctx.fill();

    const f3Grad = ctx.createLinearGradient(midL[0], midL[1], baseL[0], baseL[1]);
    f3Grad.addColorStop(0, '#9b5c37');
    f3Grad.addColorStop(1, '#2a1209');
    drawPolygonPath(ctx, [midL, baseL, midC]);
    ctx.fillStyle = f3Grad;
    ctx.fill();

    const f4Grad = ctx.createLinearGradient(midC[0], midC[1], baseR[0], baseR[1]);
    f4Grad.addColorStop(0, '#c88355');
    f4Grad.addColorStop(1, '#1e0b05');
    drawPolygonPath(ctx, [midC, baseL, baseR]);
    ctx.fillStyle = f4Grad;
    ctx.fill();

    drawPolygonPath(ctx, [midC, baseR, midR]);
    ctx.fillStyle = '#5c2e18';
    ctx.fill();

    ctx.strokeStyle = `rgba(248, 219, 186, ${0.65 + beatEnergy * 0.35})`;
    ctx.lineWidth = 1.4 + beatEnergy * 0.9;
    [
      [tip, midL],
      [tip, midR],
      [tip, midC],
      [midL, midC],
      [midC, midR],
      [midL, baseL],
      [midC, baseL],
      [midC, baseR],
      [midR, baseR],
      [baseL, baseR],
    ].forEach(([p1, p2]) => {
      ctx.beginPath();
      ctx.moveTo(p1[0], p1[1]);
      ctx.lineTo(p2[0], p2[1]);
      ctx.stroke();
    });
  });

  ctx.restore();
}

export const GrammyNomineeVideoPlayer: React.FC<GrammyNomineeVideoPlayerProps> = ({
  artist,
  editionLabel,
  categories,
  activeCategoryIndex,
  onSelectCategoryIndex,
  initialWinnerRevealMode = false,
  onPostVideoTweet,
}) => {
  const [downloadTargetIdx, setDownloadTargetIdx] = useState<number>(activeCategoryIndex);
  const [audioMode, setAudioMode] = useState<GrammyAudioMode>('medley');
  const [aspectRatio, setAspectRatio] = useState<GrammyAspectRatio>('16:9');
  const [winnerRevealMode, setWinnerRevealMode] = useState<boolean>(initialWinnerRevealMode);

  // Per-category customization state (custom credits, photo/GIF/video prism override, reaction cam, presenter VO)
  const [customCreditsByCat, setCustomCreditsByCat] = useState<Record<string, string>>({});
  const [customVisualByCat, setCustomVisualByCat] = useState<Record<string, string>>({});
  const [customVisualKindByCat, setCustomVisualKindByCat] = useState<Record<string, 'image' | 'gif' | 'video'>>({});
  const [useCustomVideoAudioByCat, setUseCustomVideoAudioByCat] = useState<Record<string, boolean>>({});
  const [reactionVisualUrl, setReactionVisualUrl] = useState<string | null>(null);
  const [reactionVisualKind, setReactionVisualKind] = useState<'image' | 'gif' | 'video'>('image');

  const [presenterVoEnabled, setPresenterVoEnabled] = useState<boolean>(true);
  const [presenterName, setPresenterName] = useState<string>('The Recording Academy');
  const [speechVoices, setSpeechVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoiceUri, setSelectedVoiceUri] = useState<string>('');
  const [customVoAudioUrl, setCustomVoAudioUrl] = useState<string | null>(null);
  const [customVoAudioName, setCustomVoAudioName] = useState<string>('');
  const [showStudioPanel, setShowStudioPanel] = useState<boolean>(false);

  const selectedBundle = categories[downloadTargetIdx] || categories[activeCategoryIndex] || categories[0];

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioEngineRef = useRef<ChartAudioEngine | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const customFileInputRef = useRef<HTMLInputElement | null>(null);
  const reactionFileInputRef = useRef<HTMLInputElement | null>(null);
  const voAudioFileInputRef = useRef<HTMLInputElement | null>(null);
  const createdObjectUrlsRef = useRef<Set<string>>(new Set());

  // Recording / Playback clock refs
  const isPreparingExportRef = useRef<boolean>(false);
  const isRecordingRef = useRef<boolean>(false);
  const isRecordingClockActiveRef = useRef<boolean>(false);
  const recordingQueueRef = useRef<number[]>([]);
  const recordingQueuePosRef = useRef<number>(0);
  const recordingIncludeWinnerRef = useRef<boolean>(false);
  const currentRenderCatIdxRef = useRef<number>(downloadTargetIdx);

  const timeRef = useRef<number>(0);
  const lastTsRef = useRef<number | null>(null);
  const activeAudioNomIdxRef = useRef<number>(-1);
  const applaudedNomKeyRef = useRef<string>('');
  const winnerAnticipationTriggeredRef = useRef<boolean>(false);
  const winnerHeartbeatTriggeredRef = useRef<boolean>(false);
  const winnerConfettiTriggeredRef = useRef<boolean>(false);
  const presenterIntroTriggeredRef = useRef<boolean>(false);
  const presenterWinnerPreTriggeredRef = useRef<boolean>(false);
  const presenterWinnerAnnounceTriggeredRef = useRef<boolean>(false);
  const speechDuckTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const renderFrameRef = useRef<
    ((
      bundleIdx: number,
      t: number,
      includeWinner: boolean,
      overrideBeatEnergy?: number,
      skipAudioSync?: boolean
    ) => void) | null
  >(null);

  // Track active video DOM host & lightweight per-instance playback refs (media/buffers persist in grammyMediaCache)
  const videoHostRef = useRef<HTMLDivElement | null>(null);
  const activeBundleVideoUrlsRef = useRef<Set<string>>(new Set());
  const videoPlayPendingRef = useRef<Set<string>>(new Set());
  const lastUiTimeUpdateRef = useRef<number>(0);
  const isWebCodecsExportingRef = useRef<boolean>(false);
  const exportVideoFramesRef = useRef<{
    url: string;
    duration: number;
    frames: Array<{ time: number; bitmap: ImageBitmap }>;
  } | null>(null);
  const exportReactionFramesRef = useRef<{
    url: string;
    duration: number;
    frames: Array<{ time: number; bitmap: ImageBitmap }>;
  } | null>(null);
  const activeExportVideoTimeRef = useRef<number>(0);
  const activeExportReactionTimeRef = useRef<number>(0);
  const activeVideoKeyRef = useRef<string | null>(null);
  const activeReactionPlayingRef = useRef<boolean>(false);
  const activeAudioUrlRef = useRef<string | null>(null);

  const clearExportVideoFrames = () => {
    const cur = exportVideoFramesRef.current;
    if (cur) {
      cur.frames.forEach((f) => {
        try {
          f.bitmap.close();
        } catch {}
      });
      exportVideoFramesRef.current = null;
    }
  };

  const clearExportReactionFrames = () => {
    const cur = exportReactionFramesRef.current;
    if (cur) {
      cur.frames.forEach((f) => {
        try {
          f.bitmap.close();
        } catch {}
      });
      exportReactionFramesRef.current = null;
    }
  };

  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [isPreparingExport, setIsPreparingExport] = useState<boolean>(false);
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [recordingProgress, setRecordingProgress] = useState<number>(0);
  const [recordingLabel, setRecordingLabel] = useState<string>('');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const isPlayingRef = useRef<boolean>(isPlaying);
  const isMutedRef = useRef<boolean>(isMuted);
  const audioModeRef = useRef<GrammyAudioMode>(audioMode);
  const winnerRevealModeRef = useRef<boolean>(winnerRevealMode);
  const presenterVoEnabledRef = useRef<boolean>(presenterVoEnabled);
  const presenterNameRef = useRef<string>(presenterName);
  const selectedVoiceUriRef = useRef<string>(selectedVoiceUri);
  const customVoAudioUrlRef = useRef<string | null>(customVoAudioUrl);
  const useCustomVideoAudioByCatRef = useRef<Record<string, boolean>>(useCustomVideoAudioByCat);
  const reactionVisualUrlRef = useRef<string | null>(reactionVisualUrl);
  const reactionVisualKindRef = useRef<'image' | 'gif' | 'video'>(reactionVisualKind);

  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  useEffect(() => {
    isMutedRef.current = isMuted;
  }, [isMuted]);

  useEffect(() => {
    audioModeRef.current = audioMode;
  }, [audioMode]);

  useEffect(() => {
    winnerRevealModeRef.current = winnerRevealMode;
  }, [winnerRevealMode]);

  useEffect(() => {
    presenterVoEnabledRef.current = presenterVoEnabled;
  }, [presenterVoEnabled]);

  useEffect(() => {
    presenterNameRef.current = presenterName;
  }, [presenterName]);

  useEffect(() => {
    selectedVoiceUriRef.current = selectedVoiceUri;
  }, [selectedVoiceUri]);

  useEffect(() => {
    customVoAudioUrlRef.current = customVoAudioUrl;
  }, [customVoAudioUrl]);

  useEffect(() => {
    useCustomVideoAudioByCatRef.current = useCustomVideoAudioByCat;
  }, [useCustomVideoAudioByCat]);

  useEffect(() => {
    reactionVisualUrlRef.current = reactionVisualUrl;
  }, [reactionVisualUrl]);

  useEffect(() => {
    reactionVisualKindRef.current = reactionVisualKind;
  }, [reactionVisualKind]);

  // Populate Web SpeechSynthesis voices for optional Presenter Voice-Over
  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const loadVoices = () => {
      try {
        const list = window.speechSynthesis.getVoices() || [];
        if (list.length > 0) {
          setSpeechVoices(list);
        }
      } catch {}
    };
    loadVoices();
    window.speechSynthesis.addEventListener?.('voiceschanged', loadVoices);
    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', loadVoices);
    };
  }, []);

  const cancelPresenterSpeech = () => {
    if (speechDuckTimerRef.current) {
      clearTimeout(speechDuckTimerRef.current);
      speechDuckTimerRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {}
    }
    audioEngineRef.current?.stopVoiceOver();
  };

  const speakPresenterLine = (text: string, duckFactor: number = 0.42) => {
    if (
      isRecordingRef.current ||
      isPreparingExportRef.current ||
      isMutedRef.current ||
      !presenterVoEnabledRef.current ||
      !isPlayingRef.current
    ) {
      return;
    }
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

    try {
      window.speechSynthesis.cancel();
      const engine = audioEngineRef.current;
      if (engine) {
        engine.setSongVolumeFactor(duckFactor, 0.14);
      }

      const utter = new SpeechSynthesisUtterance(text);
      utter.rate = 0.96;
      utter.pitch = 1.0;
      utter.volume = 0.95;

      const voices = window.speechSynthesis.getVoices();
      const chosen =
        (selectedVoiceUriRef.current && voices.find((v) => v.voiceURI === selectedVoiceUriRef.current)) ||
        voices.find((v) => v.lang.startsWith('en') && /natural|google|samantha|daniel|aria|guy/i.test(v.name)) ||
        voices.find((v) => v.lang.startsWith('en')) ||
        voices[0];
      if (chosen) utter.voice = chosen;

      const restoreMix = () => {
        if (speechDuckTimerRef.current) {
          clearTimeout(speechDuckTimerRef.current);
          speechDuckTimerRef.current = null;
        }
        if (audioEngineRef.current && !winnerHeartbeatTriggeredRef.current) {
          audioEngineRef.current.setSongVolumeFactor(1.0, 0.35);
        }
      };

      utter.onend = restoreMix;
      utter.onerror = restoreMix;
      speechDuckTimerRef.current = setTimeout(restoreMix, 3600);
      window.speechSynthesis.speak(utter);
    } catch {}
  };

  // True 4K UHD backing resolution (3840x2160 16:9 / 2160x3840 9:16)
  const canvasW = aspectRatio === '9:16' ? 2160 : 3840;
  const canvasH = aspectRatio === '9:16' ? 3840 : 2160;

  useEffect(() => {
    if (isRecordingRef.current || isPreparingExportRef.current) return;
    setDownloadTargetIdx(activeCategoryIndex);
    currentRenderCatIdxRef.current = activeCategoryIndex;
  }, [activeCategoryIndex]);

  useEffect(() => {
    if (isRecordingRef.current || isPreparingExportRef.current) return;
    setWinnerRevealMode(initialWinnerRevealMode || Boolean(selectedBundle?.nom.isWinner));
  }, [initialWinnerRevealMode, selectedBundle?.nom.id, selectedBundle?.nom.isWinner]);

  // Apply live customization overrides (credits & image/GIF/video URL) onto the active bundles
  const effectiveBundles = useMemo(() => {
    return categories.map((bundle) => {
      const catId = bundle.nom.id;
      const customCred = customCreditsByCat[catId];
      const customVis = customVisualByCat[catId];
      const customKind = customVisualKindByCat[catId] || (isVideoSourceUrl(customVis) ? 'video' : 'image');
      const useVidAudio = Boolean(useCustomVideoAudioByCat[catId]);

      const updatedNominees = bundle.nominees.map((n) => {
        if (!n.isPlayer) return n;
        const cr = getCategoryCreditLines({
          category: bundle.nom.category,
          artistName: artist.name,
          featuredArtists: n.featuredArtists,
          recordLabel: artist.recordLabel,
          isPlayer: true,
          customCredits: customCred,
        });
        if (customVis && customKind === 'video') {
          return {
            ...n,
            videoUrl: customVis,
            cover: null,
            audioUrl: useVidAudio ? customVis : n.audioUrl,
            creditsLine1: cr.line1,
            creditsLine2: cr.line2,
          };
        }
        return {
          ...n,
          cover: customVis || n.cover,
          creditsLine1: cr.line1,
          creditsLine2: cr.line2,
        };
      });

      return {
        ...bundle,
        nominees: updatedNominees,
      };
    });
  }, [
    categories,
    customCreditsByCat,
    customVisualByCat,
    customVisualKindByCat,
    useCustomVideoAudioByCat,
    artist.name,
    artist.recordLabel,
  ]);

  const activeEffectiveBundle =
    effectiveBundles[downloadTargetIdx] || effectiveBundles[activeCategoryIndex] || effectiveBundles[0];

  const activeIncludeWinner = winnerRevealMode && Boolean(activeEffectiveBundle?.nom.isWinner);
  const activeTotalDuration = getSegmentDuration(
    activeEffectiveBundle?.nominees || [],
    activeIncludeWinner
  );

  // Helper to resolve the intro/outro/bed track URL for any bundle (supports AI-only categories too)
  const getBundleIntroAudioUrl = (bundle: CategoryReelBundle | undefined): string | null => {
    if (!bundle) return null;
    const pSong = bundle.resolvedPlayerSong;
    if (pSong) {
      const u = globalAudioUrlMap.get(`player::${pSong.id}`) || pSong.audioUrl || pSong.previewUrl;
      if (u) return u;
    }
    const bed = globalAudioUrlMap.get(`catbed::${bundle.nom.id}`);
    if (bed) return bed;
    const withAudio = bundle.nominees.find((n) => n.audioUrl);
    if (withAudio?.audioUrl) return withAudio.audioUrl;
    const first = bundle.nominees[0];
    if (first) {
      const mKey = `medley::${first.artist}::${first.audioSongTitle}`.toLowerCase();
      return globalAudioUrlMap.get(mKey) || null;
    }
    return null;
  };

  // Preload CORS-safe images, animated GIFs, Blob-backed nominee MP4/WebM videos + full-res posters, and iTunes 600px artwork
  const ensureBundleAssetsLoaded = async (bundle: CategoryReelBundle) => {
    const basePromises: Promise<any>[] = [];
    if (GRAMMY_LOGO) basePromises.push(loadCachedImageSafe(GRAMMY_LOGO));
    if (artist.profilePic) basePromises.push(loadCachedImageSafe(artist.profilePic));

    const reactUrl = reactionVisualUrlRef.current;
    const reactKind = reactionVisualKindRef.current;
    if (reactUrl) {
      if (reactKind === 'video' || isVideoSourceUrl(reactUrl)) {
        basePromises.push(ensureWarmVideoElement(reactUrl, videoHostRef.current));
      } else if (reactKind === 'gif' || isGifSourceUrl(reactUrl)) {
        basePromises.push(loadCachedImageSafe(reactUrl));
        basePromises.push(decodeAnimatedGif(reactUrl));
      } else {
        basePromises.push(loadCachedImageSafe(reactUrl));
      }
    }

    // Prioritize first nominee video+cover, then load remaining nominees in parallel
    const videoUrls = bundle.nominees.map((n) => n.videoUrl).filter((u): u is string => Boolean(u));
    if (videoUrls.length > 0) {
      prewarmGrammyVideoUrls(videoUrls, { priority: true, concurrency: 4 });
    }

    const loadNomineeAsset = async (nom: NomineeDisplayItem) => {
      const tasks: Promise<any>[] = [];
      if (nom.videoUrl) {
        tasks.push(ensureWarmVideoElement(nom.videoUrl, videoHostRef.current));
      }
      const key = `${nom.artist}::${nom.title}`.toLowerCase();
      const rawUrl = nom.cover;
      if (rawUrl) {
        tasks.push(
          loadCachedImageSafe(rawUrl).then((ok) => {
            if (ok) globalResolvedCoverMap.set(key, rawUrl);
          })
        );
        if (
          isGifSourceUrl(rawUrl) ||
          (nom.isPlayer && customVisualKindByCat[bundle.nom.id] === 'gif' && customVisualByCat[bundle.nom.id] === rawUrl)
        ) {
          tasks.push(decodeAnimatedGif(rawUrl));
        }
      } else if (!nom.videoUrl && !globalResolvedCoverMap.has(key)) {
        tasks.push(
          fetchItunesArtwork(
            nom.isAlbumNom ? nom.title : nom.audioSongTitle || nom.title,
            nom.artist,
            Boolean(nom.isAlbumNom)
          ).then(async (itunesUrl) => {
            if (itunesUrl) {
              const ok2 = await loadCachedImageSafe(itunesUrl);
              if (ok2) globalResolvedCoverMap.set(key, itunesUrl);
            }
          })
        );
      }
      await Promise.all(tasks);
    };

    // Start nominee #0 first so the very first card is ready before the 4s intro ends
    const [firstNom, ...restNoms] = bundle.nominees;
    await Promise.all([
      ...basePromises,
      firstNom ? loadNomineeAsset(firstNom) : Promise.resolve(),
      ...restNoms.map(loadNomineeAsset),
    ]);
  };

  // Preload audio URLs & AudioBuffers for a bundle, notifying immediately once the intro track is ready
  const ensureBundleAudioLoaded = async (
    bundle: CategoryReelBundle,
    mode: GrammyAudioMode,
    onIntroReady?: (bedUrl: string | null) => void
  ) => {
    if (!audioEngineRef.current) audioEngineRef.current = new ChartAudioEngine();
    const engine = audioEngineRef.current;

    const voUrl = customVoAudioUrlRef.current;
    const voPromise = voUrl ? engine.loadAudioBuffer(voUrl) : Promise.resolve(null);

    const pSong = bundle.resolvedPlayerSong;
    let introNotified = false;
    const notifyIntro = (url: string | null) => {
      if (introNotified) return;
      introNotified = true;
      onIntroReady?.(url);
    };

    const loadPlayerIntro = async () => {
      if (!pSong) return;
      const pKey = `player::${pSong.id}`;
      let pUrl = globalAudioUrlMap.get(pKey) || pSong.audioUrl || pSong.previewUrl || null;
      if (!pUrl) {
        pUrl = await fetchAudioPreview(pSong.title, pSong.artistName || artist.name, {
          primaryArtist: pSong.primaryArtist || artist.name,
          featuredArtists: pSong.featuredArtists,
          projectTitle: pSong.projectTitle,
          genre: pSong.genre,
          songId: pSong.id,
          existingPreviewUrl: pSong.audioUrl || pSong.previewUrl,
          catalogSongs: artist.songs,
          coverArt: pSong.originalCoverArt || pSong.coverArt,
        }).catch(() => null);
      }
      globalAudioUrlMap.set(pKey, pUrl);
      if (pUrl) {
        await engine.loadAudioBuffer(pUrl);
      }
      notifyIntro(pUrl);
    };

    const preferredNom = !pSong ? bundle.nominees.find((n) => n.audioUrl) || bundle.nominees[0] : null;
    const shouldPreloadAllNominees = mode === 'medley' || !pSong;

    const loadNomAudio = async (nom: NomineeDisplayItem) => {
      if (nom.isPlayer) {
        if (nom.audioUrl) {
          await engine.loadAudioBuffer(nom.audioUrl);
        }
        return;
      }
      const mKey = `medley::${nom.artist}::${nom.audioSongTitle}`.toLowerCase();
      const isPreferredBed = preferredNom && nom === preferredNom;

      if (nom.audioUrl) {
        globalAudioUrlMap.set(mKey, nom.audioUrl);
        await engine.loadAudioBuffer(nom.audioUrl);
        if (isPreferredBed) {
          globalAudioUrlMap.set(`catbed::${bundle.nom.id}`, nom.audioUrl);
          notifyIntro(nom.audioUrl);
        }
        return;
      }

      if (!shouldPreloadAllNominees && !isPreferredBed) return;

      let mUrl = globalAudioUrlMap.has(mKey) ? globalAudioUrlMap.get(mKey) || null : undefined;
      if (mUrl === undefined) {
        mUrl = await fetchAudioPreview(nom.audioSongTitle, nom.artist, {
          primaryArtist: nom.artist,
          projectTitle: nom.isAlbumNom ? nom.title : undefined,
        }).catch(() => null);
        globalAudioUrlMap.set(mKey, mUrl);
      }
      if (mUrl) {
        await engine.loadAudioBuffer(mUrl);
      }
      if (isPreferredBed) {
        if (mUrl) globalAudioUrlMap.set(`catbed::${bundle.nom.id}`, mUrl);
        notifyIntro(mUrl || null);
      }
    };

    await Promise.all([voPromise, loadPlayerIntro(), ...bundle.nominees.map(loadNomAudio)]);
    if (!introNotified) {
      notifyIntro(getBundleIntroAudioUrl(bundle));
    }
  };

  // Preload assets & audio whenever active category or audio mode changes (non-blocking instant start!)
  useEffect(() => {
    if (!activeEffectiveBundle || isRecordingRef.current || isPreparingExportRef.current) return;
    let cancelled = false;

    currentRenderCatIdxRef.current = downloadTargetIdx;
    timeRef.current = 0;
    lastTsRef.current = null;
    activeAudioNomIdxRef.current = -1;
    activeVideoKeyRef.current = null;
    activeReactionPlayingRef.current = false;
    activeAudioUrlRef.current = null;
    applaudedNomKeyRef.current = '';
    winnerAnticipationTriggeredRef.current = false;
    winnerHeartbeatTriggeredRef.current = false;
    winnerConfettiTriggeredRef.current = false;
    presenterIntroTriggeredRef.current = false;
    presenterWinnerPreTriggeredRef.current = false;
    presenterWinnerAnnounceTriggeredRef.current = false;
    cancelPresenterSpeech();

    activeBundleVideoUrlsRef.current = new Set([
      ...activeEffectiveBundle.nominees.map((n) => n.videoUrl).filter((u): u is string => Boolean(u)),
      ...(reactionVisualUrl && reactionVisualKind === 'video' ? [reactionVisualUrl] : []),
    ]);

    pauseAllCachedVideos();
    activeBundleVideoUrlsRef.current.forEach((url) => {
      const v = getCachedVideoElement(url);
      if (v) {
        try {
          if (v.readyState >= 1 && Math.abs(v.currentTime) > 0.08) {
            v.currentTime = 0;
          }
        } catch {}
      }
    });

    lastUiTimeUpdateRef.current = 0;
    setCurrentTime(0);
    setStatusMessage(null);

    if (!audioEngineRef.current) audioEngineRef.current = new ChartAudioEngine();
    const engine = audioEngineRef.current;
    engine.setMuted(isMuted);

    // If intro track is already cached in memory, play right away at frame 0!
    const immediateIntroUrl = getBundleIntroAudioUrl(activeEffectiveBundle);
    if (immediateIntroUrl && engine.getDecodedBuffer(immediateIntroUrl) && isPlayingRef.current) {
      activeAudioUrlRef.current = immediateIntroUrl;
      engine.setSongVolumeFactor(0.15, 0.05);
      engine.setSongVolumeFactor(1.0, 0.55);
      engine.playSong(immediateIntroUrl, 0, { normalizeLoudness: true });
    }

    // Prioritize active bundle videos first, then warm remaining categories quietly in background
    const otherVideoUrls: string[] = [];
    effectiveBundles.forEach((b, idx) => {
      if (idx === downloadTargetIdx) return;
      b.nominees.forEach((n) => {
        if (n.videoUrl) otherVideoUrls.push(n.videoUrl);
      });
    });

    ensureBundleAssetsLoaded(activeEffectiveBundle).then(() => {
      if (!cancelled && otherVideoUrls.length > 0) {
        prewarmGrammyVideoUrls(otherVideoUrls, { priority: false, concurrency: 2 });
      }
    });

    ensureBundleAudioLoaded(activeEffectiveBundle, audioMode, (bedUrl) => {
      if (cancelled || isRecordingRef.current || isPreparingExportRef.current || !isPlayingRef.current) return;
      if (bedUrl && bedUrl === activeAudioUrlRef.current) return;
      engine.setMuted(isMuted);
      engine.setSongVolumeFactor(0.15, 0.05);
      engine.setSongVolumeFactor(1.0, 0.55);
      activeAudioUrlRef.current = bedUrl;
      if (bedUrl) {
        engine.playSong(bedUrl, 0, { normalizeLoudness: true });
      } else {
        engine.stopRealAudio();
        engine.startSynth(0.28);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [
    activeEffectiveBundle?.nom.id,
    downloadTargetIdx,
    audioMode,
    winnerRevealMode,
    customVisualByCat,
    useCustomVideoAudioByCat,
    reactionVisualUrl,
    reactionVisualKind,
  ]);

  // Mute & Play/Pause sync
  useEffect(() => {
    if (!audioEngineRef.current) audioEngineRef.current = new ChartAudioEngine();
    const engine = audioEngineRef.current;
    engine.setVolume(0.75);
    engine.setMuted(isMuted);

    if (isMuted) {
      cancelPresenterSpeech();
    }

    if (isRecordingRef.current || isPreparingExportRef.current) return;

    if (!isPlaying) {
      cancelPresenterSpeech();
      engine.pause();
      pauseAllCachedVideos();
    } else if (activeEffectiveBundle) {
      const pUrl = getBundleIntroAudioUrl(activeEffectiveBundle);
      activeAudioUrlRef.current = pUrl;
      if (pUrl) {
        engine.playSong(pUrl, 0, { normalizeLoudness: true });
      } else {
        engine.startSynth(0.28);
      }
    }
  }, [isPlaying, isMuted]);

  useEffect(() => {
    if (!presenterVoEnabled) {
      cancelPresenterSpeech();
    }
  }, [presenterVoEnabled]);

  useEffect(() => {
    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      cancelPresenterSpeech();
      if (audioEngineRef.current) audioEngineRef.current.cleanup();
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        try {
          mediaRecorderRef.current.stop();
        } catch {}
      }
      // Pause active videos cleanly without destroying shared session caches
      pauseAllCachedVideos();
      videoPlayPendingRef.current.clear();
      clearExportVideoFrames();
      clearExportReactionFrames();
      createdObjectUrlsRef.current.forEach((u) => {
        try {
          URL.revokeObjectURL(u);
        } catch {}
      });
      createdObjectUrlsRef.current.clear();
      isRecordingRef.current = false;
      isPreparingExportRef.current = false;
      isRecordingClockActiveRef.current = false;
    };
  }, []);

  // Main Animation & Audio Trigger Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || effectiveBundles.length === 0) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    type CanvasVisualSource = HTMLImageElement | HTMLVideoElement | HTMLCanvasElement | ImageBitmap;

    const getVisualDimensions = (
      src: CanvasVisualSource | null | undefined
    ): { w: number; h: number } | null => {
      if (!src) return null;
      if (src instanceof HTMLImageElement) {
        return src.complete && src.naturalWidth > 0
          ? { w: src.naturalWidth, h: src.naturalHeight }
          : null;
      }
      if (src instanceof HTMLVideoElement) {
        return src.readyState >= 2 && src.videoWidth > 0 && src.videoHeight > 0
          ? { w: src.videoWidth, h: src.videoHeight }
          : null;
      }
      if (src instanceof HTMLCanvasElement) {
        return src.width > 0 && src.height > 0 ? { w: src.width, h: src.height } : null;
      }
      return src.width > 0 && src.height > 0 ? { w: src.width, h: src.height } : null;
    };

    const getLogicalDims = () => {
      const isVertical = canvas.height > canvas.width;
      return { W: isVertical ? 1080 : 1280, H: isVertical ? 1920 : 720, isVertical };
    };

    const resolveVideoVisual = (
      vidUrl: string,
      exportStore: { url: string; duration: number; frames: Array<{ time: number; bitmap: ImageBitmap }> } | null,
      exportTime: number
    ): CanvasVisualSource | null => {
      if (isRecordingRef.current && exportStore && exportStore.url === vidUrl && exportStore.frames.length > 0) {
        const frames = exportStore.frames;
        let lo = 0;
        let hi = frames.length - 1;
        while (lo < hi) {
          const mid = (lo + hi) >> 1;
          if (frames[mid].time < exportTime) lo = mid + 1;
          else hi = mid;
        }
        if (lo > 0 && Math.abs(frames[lo - 1].time - exportTime) <= Math.abs(frames[lo].time - exportTime)) {
          return frames[lo - 1].bitmap;
        }
        return frames[lo].bitmap;
      }

      const vid = getCachedVideoElement(vidUrl);
      if (vid && vid.readyState >= 2 && !vid.seeking && vid.videoWidth > 0 && vid.videoHeight > 0) {
        try {
          let cacheCanvas = getCachedVideoFrameCanvas(vidUrl);
          if (!cacheCanvas) {
            cacheCanvas = document.createElement('canvas');
            setCachedVideoFrameCanvas(vidUrl, cacheCanvas);
          }
          const targetW = Math.max(2, Math.round(vid.videoWidth));
          const targetH = Math.max(2, Math.round(vid.videoHeight));
          const dimChanged = cacheCanvas.width !== targetW || cacheCanvas.height !== targetH;
          if (dimChanged) {
            cacheCanvas.width = targetW;
            cacheCanvas.height = targetH;
          }
          const lastCopiedTime = getLastVideoTime(vidUrl);
          if (dimChanged || lastCopiedTime === undefined || Math.abs(vid.currentTime - lastCopiedTime) > 0.004) {
            const cctx = cacheCanvas.getContext('2d');
            if (cctx) {
              cctx.imageSmoothingEnabled = true;
              cctx.imageSmoothingQuality = 'high';
              cctx.drawImage(vid, 0, 0, targetW, targetH);
              setLastVideoTime(vidUrl, vid.currentTime);
            }
          }
          if (cacheCanvas.width > 0 && cacheCanvas.height > 0) {
            return cacheCanvas;
          }
        } catch {}
        return vid;
      }
      const lastFrame = getCachedVideoFrameCanvas(vidUrl);
      if (lastFrame && lastFrame.width > 0) return lastFrame;
      const poster = getCachedVideoPoster(vidUrl);
      if (poster && poster.width > 0) return poster;
      return null;
    };

    const getImgForNominee = (nom: NomineeDisplayItem, animTimeSec: number = 0): CanvasVisualSource | null => {
      if (nom.videoUrl) {
        const vidSrc = resolveVideoVisual(
          nom.videoUrl,
          exportVideoFramesRef.current,
          activeExportVideoTimeRef.current
        );
        if (vidSrc) return vidSrc;
      }
      if (nom.cover) {
        const gifFrame = getAnimatedGifFrameAtTime(nom.cover, animTimeSec);
        if (gifFrame) return gifFrame;
        const direct = getCachedImageSafe(nom.cover);
        if (direct && direct.complete && direct.naturalWidth > 0) return direct;
      }
      const key = `${nom.artist}::${nom.title}`.toLowerCase();
      const mapped = globalResolvedCoverMap.get(key);
      if (mapped) {
        const gifFrame = getAnimatedGifFrameAtTime(mapped, animTimeSec);
        if (gifFrame) return gifFrame;
        const mImg = getCachedImageSafe(mapped);
        if (mImg && mImg.complete && mImg.naturalWidth > 0) return mImg;
      }
      return null;
    };

    const drawMagentaStageBackdrop = (W: number, H: number, beatEnergy: number) => {
      const stageGrad = ctx.createRadialGradient(
        W * 0.48,
        H * 0.28,
        40,
        W * 0.48,
        H * 0.44,
        Math.max(W, H) * 0.78
      );
      stageGrad.addColorStop(0, beatEnergy > 0.35 ? '#7c1268' : '#6c0d5a');
      stageGrad.addColorStop(0.45, '#46043a');
      stageGrad.addColorStop(0.82, '#140110');
      stageGrad.addColorStop(1, '#020103');
      ctx.fillStyle = stageGrad;
      ctx.fillRect(0, 0, W, H);

      const floorGrad = ctx.createLinearGradient(0, H * 0.72, 0, H);
      floorGrad.addColorStop(0, 'rgba(0,0,0,0)');
      floorGrad.addColorStop(0.45, 'rgba(3,1,4,0.74)');
      floorGrad.addColorStop(1, '#010102');
      ctx.fillStyle = floorGrad;
      ctx.fillRect(0, H * 0.72, W, H * 0.28);
    };

    const drawImageCoverFit = (
      img: CanvasVisualSource | null | undefined,
      dx: number,
      dy: number,
      dw: number,
      dh: number,
      zoom: number = 1,
      fallbackTitle: string = ''
    ) => {
      const dims = getVisualDimensions(img);
      if (img && dims) {
        const imgAspect = dims.w / dims.h;
        const boxAspect = dw / dh;
        let renderW = dw;
        let renderH = dh;
        if (imgAspect > boxAspect) {
          renderH = dh * zoom;
          renderW = renderH * imgAspect;
        } else {
          renderW = dw * zoom;
          renderH = renderW / imgAspect;
        }
        const rx = dx + (dw - renderW) / 2;
        const ry = dy + (dh - renderH) / 2;
        ctx.drawImage(img, rx, ry, renderW, renderH);
      } else {
        const fbGrad = ctx.createLinearGradient(dx, dy, dx + dw, dy + dh);
        fbGrad.addColorStop(0, '#331a15');
        fbGrad.addColorStop(0.5, '#12080a');
        fbGrad.addColorStop(1, '#3b1f16');
        ctx.fillStyle = fbGrad;
        ctx.fillRect(dx, dy, dw, dh);

        ctx.fillStyle = 'rgba(232, 189, 138, 0.25)';
        ctx.font = '300 96px "Helvetica Neue", Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const monogram = (fallbackTitle || '♪')
          .split(/\s+/)
          .slice(0, 2)
          .map((w) => w[0]?.toUpperCase() || '')
          .join('');
        ctx.fillText(monogram || '♪', dx + dw / 2, dy + dh / 2);
      }
    };

    /**
     * Draws faceted 3D metallic copper/bronze shard sweeps when transitioning between nominees
     * (animate scale 1.0 -> 2.6 zoom out + folding geometric triangle shards on entry!)
     */
    const drawPrismShardTransition = (
      W: number,
      H: number,
      progress: number, // 0..1
      entering: boolean
    ) => {
      const p = entering ? 1 - progress : progress;
      ctx.save();
      const shards: Array<{ pts: [number, number][]; color1: string; color2: string }> = [
        {
          pts: [
            [0, 0],
            [W * (0.55 * p), 0],
            [W * (0.28 * p), H * 0.55],
            [0, H * (0.8 * p)],
          ],
          color1: '#d99a6c',
          color2: '#512310',
        },
        {
          pts: [
            [W, 0],
            [W - W * (0.52 * p), 0],
            [W - W * (0.22 * p), H * 0.62],
            [W, H * (0.75 * p)],
          ],
          color1: '#f0c496',
          color2: '#6b3218',
        },
        {
          pts: [
            [0, H],
            [W * (0.48 * p), H],
            [W * (0.25 * p), H - H * (0.48 * p)],
          ],
          color1: '#a8643c',
          color2: '#2d1108',
        },
        {
          pts: [
            [W, H],
            [W - W * (0.5 * p), H],
            [W - W * (0.25 * p), H - H * (0.45 * p)],
          ],
          color1: '#c88356',
          color2: '#3e180c',
        },
      ];

      shards.forEach((sh) => {
        ctx.save();
        ctx.globalAlpha = Math.min(0.92, p * 1.15);
        drawPolygonPath(ctx, sh.pts);
        const g = ctx.createLinearGradient(0, 0, W, H);
        g.addColorStop(0, sh.color1);
        g.addColorStop(1, sh.color2);
        ctx.fillStyle = g;
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 224, 192, 0.85)';
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.restore();
      });
      ctx.restore();
    };

    const drawPrismNomineeFrame = (
      bundle: CategoryReelBundle,
      nominee: NomineeDisplayItem,
      localFrac: number,
      t: number,
      beatEnergy: number,
      isWinnerSpotlight: boolean = false,
      spanSec: number = NOMINEE_SPAN_SEC
    ) => {
      const { W, H, isVertical } = getLogicalDims();
      const img = getImgForNominee(nominee, t);

      // Keep 3D shard transition crisp (~0.32s in/out) even on extended 3.6s video cards
      const transFrac = Math.min(0.16, 0.34 / Math.max(2, spanSec));
      const exitStartFrac = 1 - transFrac;

      // True 3D zoom-out / zoom-in prism motion
      let frameScale = 1.0;
      if (localFrac < transFrac) {
        const ef = localFrac / transFrac;
        frameScale = 0.88 + 0.12 * (1 - Math.pow(1 - ef, 3));
      } else if (!isWinnerSpotlight && localFrac > exitStartFrac) {
        const xf = (localFrac - exitStartFrac) / transFrac;
        frameScale = 1.0 + Math.pow(xf, 2) * 1.55;
      }

      const zoom = 1.02 + localFrac * 0.08;
      const drift = (localFrac - 0.5) * (isVertical ? 12 : 16);

      // Diamond aperture coordinates adapted cleanly for 16:9 vs 9:16
      const pTop: [number, number] = isVertical
        ? [W * 0.48 + drift, H * 0.14]
        : [310 + drift, -20];
      const pLeft: [number, number] = isVertical
        ? [36 + drift * 0.3, H * 0.45]
        : [20 + drift * 0.4, 290];
      const pBottomLeft: [number, number] = isVertical
        ? [W * 0.42 + drift * 0.4, H * 0.82]
        : [345 + drift * 0.6, H + 20];
      const pBottomRight: [number, number] = isVertical
        ? [W * 0.86 + drift * 0.4, H * 0.78]
        : [995 + drift * 0.6, H + 20];
      const pTopRight: [number, number] = isVertical
        ? [W - 32 + drift * 0.3, H * 0.24]
        : [1195 + drift * 0.4, -20];

      const centerAperture: [number, number][] = [
        pTop,
        pLeft,
        pBottomLeft,
        pBottomRight,
        pTopRight,
      ];

      ctx.fillStyle = '#38092c';
      ctx.fillRect(0, 0, W, H);

      ctx.save();
      if (frameScale !== 1.0) {
        ctx.translate(W / 2, H / 2);
        ctx.scale(frameScale, frameScale);
        ctx.translate(-W / 2, -H / 2);
      }

      // Richer outer kaleidoscope reflected copper/bronze side panels
      const outerPanels: Array<{ poly: [number, number][]; flipX: boolean; tint: string; specularAngle: number }> = [
        { poly: [[0, 0], pTop, pLeft, [0, H * 0.4]], flipX: true, tint: 'rgba(135, 62, 40, 0.42)', specularAngle: 0.4 },
        { poly: [[0, H * 0.4], pLeft, pBottomLeft, [0, H]], flipX: true, tint: 'rgba(110, 48, 30, 0.5)', specularAngle: -0.3 },
        { poly: [pTopRight, [W, 0], [W, H], pBottomRight], flipX: true, tint: 'rgba(128, 56, 36, 0.48)', specularAngle: 0.6 },
        ...(isVertical
          ? [
              { poly: [[0, 0], [W, 0], pTopRight, pTop] as [number, number][], flipX: false, tint: 'rgba(92, 32, 56, 0.55)', specularAngle: 0.2 },
              { poly: [[0, H], pBottomLeft, pBottomRight, [W, H]] as [number, number][], flipX: false, tint: 'rgba(24, 6, 18, 0.72)', specularAngle: -0.2 },
            ]
          : []),
      ];

      outerPanels.forEach((panel) => {
        ctx.save();
        drawPolygonPath(ctx, panel.poly);
        ctx.clip();
        ctx.save();
        if (panel.flipX) {
          ctx.translate(W, 0);
          ctx.scale(-1, 1);
        }
        ctx.globalAlpha = 0.56;
        drawImageCoverFit(img, 0, 0, W, H, zoom * 1.18, nominee.title);
        ctx.restore();
        ctx.fillStyle = panel.tint;
        ctx.fillRect(0, 0, W, H);

        // Diagonal metallic scan reflection inside copper mirror shard
        const scanShift = ((t * 140) % (W * 1.6)) - W * 0.3;
        const scanGrad = ctx.createLinearGradient(scanShift, 0, scanShift + 260, H);
        scanGrad.addColorStop(0, 'rgba(255,215,175,0)');
        scanGrad.addColorStop(0.5, `rgba(255,215,175,${0.12 + beatEnergy * 0.14})`);
        scanGrad.addColorStop(1, 'rgba(255,215,175,0)');
        ctx.fillStyle = scanGrad;
        ctx.fillRect(0, 0, W, H);
        ctx.restore();
      });

      // Main center diamond aperture
      ctx.save();
      drawPolygonPath(ctx, centerAperture);
      ctx.clip();
      drawImageCoverFit(img, 0, 0, W, H, zoom, nominee.title);

      // Legibility dark bottom gradient
      const legStart = isVertical ? H * 0.58 : H * 0.52;
      const legGrad = ctx.createLinearGradient(0, legStart, 0, H);
      legGrad.addColorStop(0, 'rgba(0,0,0,0)');
      legGrad.addColorStop(0.45, 'rgba(0,0,0,0.48)');
      legGrad.addColorStop(1, 'rgba(0,0,0,0.88)');
      ctx.fillStyle = legGrad;
      ctx.fillRect(0, legStart, W, H - legStart);
      ctx.restore();

      // 3D Beveled Metallic Copper Rim with Beat-Synced Pulse
      const bevelPairs: [[number, number], [number, number]][] = [
        [pTop, pLeft],
        [pLeft, pBottomLeft],
        [pTopRight, pBottomRight],
        ...(isVertical ? ([[pTop, pTopRight], [pBottomLeft, pBottomRight]] as [[number, number], [number, number]][]) : []),
      ];

      bevelPairs.forEach(([a, b]) => {
        ctx.save();
        ctx.strokeStyle = '#381709';
        ctx.lineWidth = isVertical ? 26 : 22;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(a[0], a[1]);
        ctx.lineTo(b[0], b[1]);
        ctx.stroke();

        const bevelGrad = ctx.createLinearGradient(a[0], a[1], b[0], b[1]);
        bevelGrad.addColorStop(0, beatEnergy > 0.35 ? '#ffd6a6' : '#d29368');
        bevelGrad.addColorStop(0.5, '#864a2b');
        bevelGrad.addColorStop(1, beatEnergy > 0.35 ? '#ffe3be' : '#ebb88e');
        ctx.strokeStyle = bevelGrad;
        ctx.lineWidth = isVertical ? 13 : 11;
        ctx.beginPath();
        ctx.moveTo(a[0], a[1]);
        ctx.lineTo(b[0], b[1]);
        ctx.stroke();

        ctx.strokeStyle = `rgba(255, 228, 198, ${0.68 + beatEnergy * 0.32})`;
        ctx.lineWidth = 1.8 + beatEnergy * 1.4;
        ctx.beginPath();
        ctx.moveTo(a[0], a[1]);
        ctx.lineTo(b[0], b[1]);
        ctx.stroke();
        ctx.restore();
      });

      ctx.restore(); // end frameScale transform

      // Lower-Third Broadcast Typography + Gramophone Trophy (outside frameScale so text stays razor sharp)
      const textReveal = Math.max(0, Math.min(1, (localFrac - transFrac * 0.85) / Math.max(0.1, transFrac * 1.25)));
      const exitFade = !isWinnerSpotlight && localFrac > exitStartFrac ? Math.max(0, (1 - localFrac) / Math.max(0.05, transFrac * 0.78)) : 1;
      const lowerAlpha = textReveal * exitFade;

      if (lowerAlpha > 0.01) {
        ctx.save();
        ctx.globalAlpha = lowerAlpha;

        const gramX = isVertical ? 140 : 340;
        const gramY = isVertical ? H - 305 : 576;
        drawGoldGramophoneIcon(ctx, gramX, gramY, isVertical ? 1.25 : 1.04, beatEnergy);

        const textX = isVertical ? 215 : 402;
        const maxTextW = isVertical ? W - 270 : 620;
        const slideY = (1 - textReveal) * 14;

        ctx.textAlign = 'left';
        ctx.textBaseline = 'alphabetic';
        ctx.shadowColor = 'rgba(0,0,0,0.88)';
        ctx.shadowBlur = 8;

        ctx.fillStyle = '#ffffff';
        ctx.font = `300 ${isVertical ? 54 : 44}px "Helvetica Neue", Helvetica, Arial, sans-serif`;
        const titleLines = wrapLines(ctx, nominee.title.toUpperCase(), maxTextW, 2);
        const lineH = isVertical ? 58 : 46;
        const titleBaseY = (isVertical ? H - 325 : 560) - (titleLines.length - 1) * lineH + slideY;
        titleLines.forEach((line, li) => {
          ctx.fillText(line, textX, titleBaseY + li * lineH);
        });

        const artistY = titleBaseY + (titleLines.length - 1) * lineH + (isVertical ? 44 : 34);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
        ctx.font = `300 ${isVertical ? 32 : 25}px "Helvetica Neue", Helvetica, Arial, sans-serif`;
        ctx.fillText(nominee.artist, textX, artistY, maxTextW);

        ctx.fillStyle = 'rgba(255, 255, 255, 0.86)';
        ctx.font = `300 ${isVertical ? 22 : 17}px "Helvetica Neue", Helvetica, Arial, sans-serif`;
        ctx.fillText(nominee.creditsLine1, textX, artistY + (isVertical ? 34 : 26), maxTextW);
        ctx.fillText(nominee.creditsLine2, textX, artistY + (isVertical ? 62 : 48), maxTextW);

        if (isWinnerSpotlight) {
          ctx.fillStyle = '#f4d18e';
          ctx.font = `700 ${isVertical ? 24 : 18}px "Helvetica Neue", Arial, sans-serif`;
          ctx.fillText(`★  ${bundle.nom.category.toUpperCase()} WINNER  ★`, textX, titleBaseY - (isVertical ? 62 : 46));
        }

        ctx.restore();
      }

      // 3D Metallic Shard Sweep during entry & exit transitions
      if (localFrac < transFrac) {
        drawPrismShardTransition(W, H, localFrac / transFrac, true);
      } else if (!isWinnerSpotlight && localFrac > exitStartFrac) {
        drawPrismShardTransition(W, H, (localFrac - exitStartFrac) / transFrac, false);
      }
    };

    const drawPresenterIntroCard = (
      bundle: CategoryReelBundle,
      W: number,
      H: number,
      isVertical: boolean,
      t: number,
      beatEnergy: number
    ) => {
      if (!presenterVoEnabledRef.current || t >= 2.75) return;
      const inAlpha = Math.max(0, Math.min(1, (t - 0.12) / 0.35));
      const outAlpha = t > 2.25 ? Math.max(0, 1 - (t - 2.25) / 0.5) : 1;
      const alpha = inAlpha * outAlpha;
      if (alpha <= 0.01) return;

      const cardW = isVertical ? W - 110 : 540;
      const cardH = isVertical ? 140 : 104;
      const cx = isVertical ? 55 : 92;
      const cy = isVertical ? 84 : 44;

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.shadowColor = 'rgba(0,0,0,0.65)';
      ctx.shadowBlur = 22;

      ctx.beginPath();
      ctx.roundRect(cx, cy, cardW, cardH, 16);
      ctx.fillStyle = 'rgba(18, 4, 16, 0.78)';
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = 'rgba(232, 182, 140, 0.55)';
      ctx.stroke();

      // Animated Presenter Waveform Bars
      const barBaseX = cx + 22;
      const barCenterY = cy + cardH / 2;
      for (let b = 0; b < 5; b++) {
        const wave = 0.35 + 0.65 * Math.abs(Math.sin(t * 7.5 + b * 1.15));
        const bh = (isVertical ? 40 : 32) * wave + beatEnergy * 10;
        const bx = barBaseX + b * (isVertical ? 10 : 8);
        ctx.fillStyle = b % 2 === 0 ? '#f4c99c' : '#e09b68';
        ctx.beginPath();
        ctx.roundRect(bx, barCenterY - bh / 2, isVertical ? 5.5 : 4.5, bh, 3);
        ctx.fill();
      }

      const textStartX = barBaseX + (isVertical ? 66 : 56);
      const maxTxtW = cardW - (textStartX - cx) - 22;
      const presLabel = (presenterNameRef.current || 'The Recording Academy').trim().toUpperCase();

      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = '#f3d999';
      ctx.font = `700 ${isVertical ? 17 : 12.5}px "Helvetica Neue", Arial, sans-serif`;
      ctx.fillText(`PRESENTED BY ${presLabel}`, textStartX, cy + (isVertical ? 46 : 36), maxTxtW);

      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      ctx.font = `300 ${isVertical ? 26 : 19}px "Helvetica Neue", Helvetica, Arial, sans-serif`;
      ctx.fillText(
        `Presenting the nominees for ${bundle.nom.category}...`,
        textStartX,
        cy + (isVertical ? 88 : 68),
        maxTxtW
      );

      ctx.restore();
    };

    const drawArtistReactionCam = (
      W: number,
      H: number,
      t: number,
      camState: 'anticipation' | 'heartbeat' | 'won',
      fadeAlpha: number,
      reactionLocalT: number = 0
    ) => {
      const isVertical = H > W;
      const boxW = isVertical ? 280 : 256;
      const boxH = isVertical ? 210 : 182;
      const padX = isVertical ? 44 : 40;
      const padY = isVertical ? 110 : 34;
      const rx = W - boxW - padX;
      const ry = padY;
      const radius = 16;

      // Subtle camera reaction pulse
      const reactionScale =
        camState === 'won'
          ? 1.06 + Math.abs(Math.sin(t * 7)) * 0.05
          : camState === 'heartbeat'
          ? 1.03 + Math.max(0, Math.sin(t * 14)) * 0.03
          : 1.02 + Math.sin(t * 2.5) * 0.015;

      let camVisual: CanvasVisualSource | null = null;
      const customReactUrl = reactionVisualUrlRef.current;
      const customReactKind = reactionVisualKindRef.current;
      if (customReactUrl) {
        if (customReactKind === 'video' || isVideoSourceUrl(customReactUrl)) {
          camVisual = resolveVideoVisual(
            customReactUrl,
            exportReactionFramesRef.current,
            activeExportReactionTimeRef.current
          );
        } else {
          const gifBm = getAnimatedGifFrameAtTime(customReactUrl, reactionLocalT);
          if (gifBm) {
            camVisual = gifBm;
          } else {
            const img = getCachedImageSafe(customReactUrl);
            if (img && img.complete && img.naturalWidth > 0) camVisual = img;
          }
        }
      }
      if (!camVisual && artist.profilePic) {
        const profileImg = getCachedImageSafe(artist.profilePic);
        if (profileImg && profileImg.complete && profileImg.naturalWidth > 0) {
          camVisual = profileImg;
        }
      }

      ctx.save();
      ctx.globalAlpha = fadeAlpha;

      // Outer broadcast shadow + gold/red tension halo
      ctx.shadowColor =
        camState === 'won'
          ? 'rgba(248, 206, 120, 0.65)'
          : camState === 'heartbeat'
          ? 'rgba(235, 110, 75, 0.55)'
          : 'rgba(0, 0, 0, 0.78)';
      ctx.shadowBlur = camState === 'won' ? 28 : 20;

      // Rounded rect helper
      ctx.beginPath();
      ctx.roundRect(rx, ry, boxW, boxH, radius);
      ctx.fillStyle = '#12050d';
      ctx.fill();
      ctx.shadowBlur = 0;

      // Clip interior & draw Artist Reaction photo/GIF/video
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(rx, ry, boxW, boxH, radius);
      ctx.clip();

      drawImageCoverFit(camVisual, rx, ry, boxW, boxH, reactionScale, artist.name);

      // Subtle dark glass vignette at bottom & top of PiP cam for sharp badges
      const topScrim = ctx.createLinearGradient(0, ry, 0, ry + 48);
      topScrim.addColorStop(0, 'rgba(0,0,0,0.72)');
      topScrim.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = topScrim;
      ctx.fillRect(rx, ry, boxW, 48);

      const botScrim = ctx.createLinearGradient(0, ry + boxH - 54, 0, ry + boxH);
      botScrim.addColorStop(0, 'rgba(0,0,0,0)');
      botScrim.addColorStop(1, 'rgba(0,0,0,0.88)');
      ctx.fillStyle = botScrim;
      ctx.fillRect(rx, ry + boxH - 54, boxW, 54);

      if (camState === 'won') {
        // Warm celebratory golden edge sheen inside cam
        ctx.fillStyle = 'rgba(255, 224, 150, 0.14)';
        ctx.fillRect(rx, ry, boxW, boxH);
      }
      ctx.restore();

      // Metallic Broadcast Bevel Border
      ctx.beginPath();
      ctx.roundRect(rx, ry, boxW, boxH, radius);
      ctx.lineWidth = camState === 'won' ? 3.5 : 2.5;
      ctx.strokeStyle =
        camState === 'won'
          ? '#ffd98a'
          : camState === 'heartbeat'
          ? '#ff9d76'
          : 'rgba(232, 182, 140, 0.85)';
      ctx.stroke();

      // Top-left LIVE CAM pill badge inside PiP
      ctx.fillStyle = camState === 'won' ? 'rgba(218, 158, 56, 0.94)' : 'rgba(18, 6, 12, 0.84)';
      ctx.beginPath();
      ctx.roundRect(rx + 10, ry + 10, camState === 'won' ? 124 : 92, 22, 6);
      ctx.fill();

      // Blinking / bright live status dot
      const dotPulse = camState === 'won' ? 1 : 0.45 + 0.55 * Math.abs(Math.sin(t * 7));
      ctx.fillStyle = camState === 'won' ? '#120802' : `rgba(239, 68, 68, ${dotPulse})`;
      ctx.beginPath();
      ctx.arc(rx + 21, ry + 21, 3.6, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = camState === 'won' ? '#120802' : '#ffffff';
      ctx.font = '800 10px "Helvetica Neue", Arial, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(camState === 'won' ? 'WINNER REACTION' : 'LIVE CAM', rx + 30, ry + 21.5);

      // Bottom artist name + state tag
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 13px "Helvetica Neue", Arial, sans-serif';
      ctx.fillText(artist.name.toUpperCase(), rx + 12, ry + boxH - 22, boxW - 24);

      ctx.fillStyle = camState === 'won' ? '#ffe099' : camState === 'heartbeat' ? '#ffb799' : 'rgba(255,255,255,0.72)';
      ctx.font = '600 9.5px "Helvetica Neue", Arial, sans-serif';
      ctx.fillText(
        camState === 'won'
          ? '★ CELEBRATING WIN'
          : camState === 'heartbeat'
          ? 'HOLDING BREATH...'
          : 'AUDIENCE REACTION CAM',
        rx + 12,
        ry + boxH - 9
      );

      ctx.restore();
    };

    const drawWinnerRevealOverlay = (
      bundle: CategoryReelBundle,
      winnerFrac: number,
      t: number,
      beatEnergy: number,
      reactionLocalT: number
    ) => {
      const { W, H, isVertical } = getLogicalDims();
      const playerItem = bundle.nominees.find((n) => n.isPlayer) || bundle.nominees[0];
      const presUpper = (presenterNameRef.current || 'The Recording Academy').trim().toUpperCase();

      // Act 1 (0.00 -> 0.28): "AND THE GRAMMY GOES TO..." + Live Artist Reaction Cam
      if (winnerFrac < 0.28) {
        drawMagentaStageBackdrop(W, H, beatEnergy);
        const burst = winnerFrac / 0.28;
        drawFacetedCopperPod(
          ctx,
          W * 0.5,
          H * 0.46,
          (isVertical ? 260 : 210) * (1 + burst * 0.28),
          0.6 + burst * 0.32,
          t,
          1 - burst * 0.15,
          beatEnergy
        );

        ctx.save();
        ctx.textAlign = 'center';
        if (presenterVoEnabledRef.current) {
          ctx.fillStyle = 'rgba(232, 182, 140, 0.85)';
          ctx.font = `700 ${isVertical ? 18 : 14}px "Helvetica Neue", Arial, sans-serif`;
          ctx.fillText(
            `ANNOUNCER  ·  ${presUpper}`,
            W / 2,
            (isVertical ? H * 0.74 : H - 82) - (isVertical ? 48 : 38)
          );
        }
        ctx.fillStyle = '#f8e2b4';
        ctx.font = `300 ${isVertical ? 48 : 38}px "Helvetica Neue", Arial, sans-serif`;
        ctx.fillText('AND THE GRAMMY GOES TO...', W / 2, isVertical ? H * 0.74 : H - 82);
        ctx.restore();

        drawArtistReactionCam(W, H, t, 'anticipation', Math.min(1, burst * 3), reactionLocalT);
      }
      // Act 2 (0.28 -> 0.48, ~1.08s): 1-Second Tension Dim + Rhythmic Orchestral Heartbeat Pulse
      else if (winnerFrac < 0.48) {
        const hbFrac = (winnerFrac - 0.28) / 0.2; // 0..1 over ~1.08s
        // Dual heartbeat lub-dub pulse envelope inside 0..1
        const pulse1 = Math.max(0, 1 - Math.abs(hbFrac - 0.22) * 8);
        const pulse2 = Math.max(0, 1 - Math.abs(hbFrac - 0.68) * 7.5);
        const hbSpike = Math.max(pulse1, pulse2);

        drawMagentaStageBackdrop(W, H, beatEnergy * 0.4);
        drawFacetedCopperPod(
          ctx,
          W * 0.5,
          H * 0.46,
          (isVertical ? 275 : 225) * (1 + hbSpike * 0.07),
          0.88 - hbFrac * 0.12 + hbSpike * 0.1,
          t,
          0.88,
          beatEnergy + hbSpike * 0.6
        );

        // Tension Dim overlay + subtle radial spotlight hold
        const dimAlpha = 0.66 - hbSpike * 0.16;
        const dimGrad = ctx.createRadialGradient(W * 0.5, H * 0.46, 40, W * 0.5, H * 0.46, Math.max(W, H) * 0.72);
        dimGrad.addColorStop(0, `rgba(6, 1, 8, ${dimAlpha * 0.48})`);
        dimGrad.addColorStop(1, `rgba(2, 0, 4, ${Math.min(0.92, dimAlpha + 0.18)})`);
        ctx.fillStyle = dimGrad;
        ctx.fillRect(0, 0, W, H);

        // Rhythmic heartbeat shockwave rings around the copper pod
        [pulse1, pulse2].forEach((p, idx) => {
          if (p <= 0.02) return;
          const ringProgress = idx === 0 ? Math.max(0, (hbFrac - 0.05) * 2.4) : Math.max(0, (hbFrac - 0.5) * 2.4);
          const ringR = (isVertical ? 140 : 115) + ringProgress * (isVertical ? 260 : 220);
          ctx.save();
          ctx.strokeStyle = `rgba(255, 206, 148, ${p * 0.75})`;
          ctx.lineWidth = 3 + p * 3;
          ctx.beginPath();
          ctx.arc(W * 0.5, H * 0.46, ringR, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        });

        ctx.save();
        ctx.textAlign = 'center';
        if (presenterVoEnabledRef.current) {
          ctx.fillStyle = 'rgba(232, 182, 140, 0.75)';
          ctx.font = `700 ${isVertical ? 18 : 14}px "Helvetica Neue", Arial, sans-serif`;
          ctx.fillText(
            `ANNOUNCER  ·  ${presUpper}`,
            W / 2,
            (isVertical ? H * 0.74 : H - 82) - (isVertical ? 48 : 38)
          );
        }
        ctx.fillStyle = `rgba(248, 226, 180, ${0.55 + hbSpike * 0.45})`;
        ctx.font = `300 ${isVertical ? 48 : 38}px "Helvetica Neue", Arial, sans-serif`;
        ctx.fillText('AND THE GRAMMY GOES TO...', W / 2, isVertical ? H * 0.74 : H - 82);
        ctx.restore();

        drawArtistReactionCam(W, H, t, 'heartbeat', 1, reactionLocalT);
      }
      // Act 3 (0.48 -> 1.00): Golden Flash Burst -> Winning Card Inside Prism + Confetti + Celebratory Reaction Cam!
      else {
        const winLocal = (winnerFrac - 0.48) / 0.52;
        drawPrismNomineeFrame(
          bundle,
          playerItem,
          0.2 + winLocal * 0.6,
          t,
          beatEnergy,
          true,
          getNomineeSpanSec(playerItem)
        );

        // Golden confetti burst
        ctx.save();
        for (let c = 0; c < 65; c++) {
          const cx = ((c * 173.1 + Math.sin(t * 2 + c) * 40) % W + W) % W;
          const speed = 160 + (c % 5) * 45;
          const cy = ((c * 91.7 + winLocal * speed * 3.5) % (H + 40)) - 20;
          const cw = 7 + (c % 4) * 3;
          const ch = 12 + (c % 3) * 4;
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(t * 3.2 + c);
          ctx.fillStyle = c % 3 === 0 ? '#fff0c4' : c % 2 === 0 ? '#e6b86a' : '#c88356';
          ctx.globalAlpha = 0.88;
          ctx.fillRect(-cw / 2, -ch / 2, cw, ch);
          ctx.restore();
        }
        ctx.restore();

        // Warm golden flash fading out immediately at burst impact (winLocal 0..0.14)
        if (winLocal < 0.16) {
          ctx.save();
          ctx.fillStyle = `rgba(255, 232, 178, ${(1 - winLocal / 0.16) * 0.75})`;
          ctx.fillRect(0, 0, W, H);
          ctx.restore();
        }

        // Keep celebratory Winner Reaction Cam pinned in upper corner
        drawArtistReactionCam(W, H, t, 'won', 1, reactionLocalT);
      }
    };

    const renderFrame = (
      bundleIdx: number,
      t: number,
      includeWinner: boolean,
      overrideBeatEnergy?: number,
      skipAudioSync: boolean = false
    ) => {
      const bundle = effectiveBundles[bundleIdx] || effectiveBundles[0];
      if (!bundle) return;

      const { W, H, isVertical } = getLogicalDims();
      const renderScale = canvas.width / W;
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.scale(renderScale, renderScale);

      const nominees = bundle.nominees;
      const { nomineesEndSec } = getNomineeWindows(nominees);
      const activeWin = getNomineeWindowAtTime(nominees, t);
      const catWords = (bundle.nom.category || '').toUpperCase().split(/\s+/).filter(Boolean);
      const beatEnergy =
        typeof overrideBeatEnergy === 'number'
          ? overrideBeatEnergy
          : audioEngineRef.current
          ? audioEngineRef.current.getAudioEnergy()
          : 0;

      // Sync live <video> playback & dynamic audio changes (Medley 0.35s crossfades, Loudness norm, Presenter VO, Applause, Heartbeat)
      if (!skipAudioSync && (isPlayingRef.current || (isRecordingRef.current && isRecordingClockActiveRef.current))) {
        const engine = audioEngineRef.current;

        // Live video card playback synchronization (Prism + Winner Act 3 Prism + LIVE CAM video)
        const triggerPlaySafe = (vidEl: HTMLVideoElement, url: string) => {
          if (!vidEl.paused || videoPlayPendingRef.current.has(url)) return;
          videoPlayPendingRef.current.add(url);
          const p = vidEl.play();
          if (p && typeof p.then === 'function') {
            p.then(() => {
              videoPlayPendingRef.current.delete(url);
            }).catch(() => {
              videoPlayPendingRef.current.delete(url);
            });
          } else {
            videoPlayPendingRef.current.delete(url);
          }
        };

        const playerNomForWinner = includeWinner ? bundle.nominees.find((n) => n.isPlayer) : null;
        const winFracNow = includeWinner && t >= nomineesEndSec ? (t - nomineesEndSec) / WINNER_BURST_DURATION_SEC : 0;
        const activePrismVidUrl = activeWin
          ? activeWin.nom?.videoUrl || null
          : includeWinner && t >= nomineesEndSec && winFracNow >= 0.46
          ? playerNomForWinner?.videoUrl || null
          : null;
        const vKey = activePrismVidUrl
          ? activeWin
            ? `${bundle.nom.id}-${activeWin.idx}`
            : `${bundle.nom.id}-winner`
          : null;

        const reactionVidUrl =
          includeWinner && t >= nomineesEndSec && reactionVisualUrlRef.current && reactionVisualKindRef.current === 'video'
            ? reactionVisualUrlRef.current
            : null;

        if (activeVideoKeyRef.current !== vKey) {
          activeBundleVideoUrlsRef.current.forEach((u) => {
            if (u !== activePrismVidUrl && u !== reactionVidUrl) {
              const v = getCachedVideoElement(u);
              if (!v) return;
              try {
                if (!v.paused) v.pause();
                videoPlayPendingRef.current.delete(u);
                if (v.paused && v.readyState >= 1 && v.currentTime > 0.12) {
                  v.currentTime = 0;
                  setLastVideoTime(u, 0);
                }
              } catch {}
            }
          });
          activeVideoKeyRef.current = vKey;
          if (activePrismVidUrl) {
            const vidEl = getCachedVideoElement(activePrismVidUrl);
            if (vidEl) {
              try {
                if (vidEl.readyState >= 1 && vidEl.currentTime > 0.16) {
                  vidEl.currentTime = 0;
                  setLastVideoTime(activePrismVidUrl, 0);
                }
                triggerPlaySafe(vidEl, activePrismVidUrl);
              } catch {}
            }
          }
        } else if (activePrismVidUrl) {
          const vidEl = getCachedVideoElement(activePrismVidUrl);
          if (vidEl && vidEl.paused && (!activeWin || t < activeWin.endSec - 0.12)) {
            triggerPlaySafe(vidEl, activePrismVidUrl);
          }
        }

        // Sync Winner Reaction Cam <video>
        if (reactionVidUrl) {
          const rVidEl = getCachedVideoElement(reactionVidUrl);
          if (rVidEl) {
            if (!activeReactionPlayingRef.current) {
              activeReactionPlayingRef.current = true;
              try {
                if (rVidEl.readyState >= 1 && rVidEl.currentTime > 0.16) {
                  rVidEl.currentTime = 0;
                  setLastVideoTime(reactionVidUrl, 0);
                }
                triggerPlaySafe(rVidEl, reactionVidUrl);
              } catch {}
            } else if (rVidEl.paused) {
              triggerPlaySafe(rVidEl, reactionVidUrl);
            }
          }
        } else if (activeReactionPlayingRef.current) {
          activeReactionPlayingRef.current = false;
          const rUrl = reactionVisualUrlRef.current;
          if (rUrl) {
            const rVidEl = getCachedVideoElement(rUrl);
            if (rVidEl) {
              try {
                if (!rVidEl.paused) rVidEl.pause();
                if (rVidEl.paused && rVidEl.readyState >= 1 && rVidEl.currentTime > 0.12) {
                  rVidEl.currentTime = 0;
                  setLastVideoTime(rUrl, 0);
                }
              } catch {}
            }
          }
        }

        if (engine) {
          // Presenter Voice-Over & Broadcast Chime Intro Trigger
          if (t < INTRO_END_SEC && presenterVoEnabledRef.current && !presenterIntroTriggeredRef.current) {
            presenterIntroTriggeredRef.current = true;
            engine.playPresenterChime();
            const customVoBuf = customVoAudioUrlRef.current
              ? engine.getDecodedBuffer(customVoAudioUrlRef.current)
              : null;
            if (customVoBuf) {
              engine.setSongVolumeFactor(0.42, 0.15);
              engine.playVoiceOverBuffer(customVoBuf);
              setTimeout(() => {
                if (!winnerHeartbeatTriggeredRef.current) {
                  audioEngineRef.current?.setSongVolumeFactor(1.0, 0.35);
                }
              }, Math.min(3400, Math.round((customVoBuf.duration || 2.4) * 1000)));
            } else if (!isRecordingRef.current) {
              speakPresenterLine(`Presenting the nominees for ${bundle.nom.category}.`, 0.44);
            }
          }

          if (activeWin) {
            const nomIdx = activeWin.idx;
            const currentNom = activeWin.nom;

            // Applause cheer when player's nomination enters the prism
            const appKey = `${bundle.nom.id}-${nomIdx}`;
            if (currentNom?.isPlayer && applaudedNomKeyRef.current !== appKey) {
              applaudedNomKeyRef.current = appKey;
              engine.playApplauseSwell(2.2, 0.2);
              engine.setSongVolumeFactor(1.22, 0.25);
            } else if (!currentNom?.isPlayer && applaudedNomKeyRef.current.startsWith(bundle.nom.id)) {
              engine.setSongVolumeFactor(0.95, 0.25);
            }

            // Switch audio clip per nominee with smooth 0.35s crossfade + loudness normalization
            if (activeAudioNomIdxRef.current !== nomIdx) {
              activeAudioNomIdxRef.current = nomIdx;
              const pSong = bundle.resolvedPlayerSong;
              const useDirectPlayerClipAudio = Boolean(
                currentNom.isPlayer &&
                  useCustomVideoAudioByCatRef.current[bundle.nom.id] &&
                  currentNom.audioUrl
              );
              const targetUrl =
                audioModeRef.current === 'medley' || currentNom.audioUrl
                  ? currentNom.isPlayer
                    ? useDirectPlayerClipAudio
                      ? currentNom.audioUrl!
                      : pSong
                      ? globalAudioUrlMap.get(`player::${pSong.id}`) || pSong.audioUrl || pSong.previewUrl || null
                      : getBundleIntroAudioUrl(bundle)
                    : currentNom.audioUrl ||
                      globalAudioUrlMap.get(`medley::${currentNom.artist}::${currentNom.audioSongTitle}`.toLowerCase()) ||
                      null
                  : getBundleIntroAudioUrl(bundle);

              if (targetUrl && targetUrl !== activeAudioUrlRef.current) {
                activeAudioUrlRef.current = targetUrl;
                const startOffset =
                  currentNom.isPlayer || currentNom.audioUrl || audioModeRef.current === 'player' ? 0 : 4;
                engine.playSong(targetUrl, startOffset, {
                  crossfadeSec: 0.35,
                  normalizeLoudness: true,
                });
              }
            }
          } else if (!includeWinner && t >= nomineesEndSec && activeAudioNomIdxRef.current !== -2) {
            activeAudioNomIdxRef.current = -2;
            const outroUrl = getBundleIntroAudioUrl(bundle);
            if (outroUrl && outroUrl !== activeAudioUrlRef.current) {
              activeAudioUrlRef.current = outroUrl;
              engine.playSong(outroUrl, 0, {
                crossfadeSec: 0.35,
                normalizeLoudness: true,
              });
            }
          } else if (includeWinner && t >= nomineesEndSec) {
            const winFrac = Math.min(1, (t - nomineesEndSec) / WINNER_BURST_DURATION_SEC);
            const playerItem = bundle.nominees.find((n) => n.isPlayer) || bundle.nominees[0];

            // Act 1: Brief arena anticipation cheer as Reaction Cam pops in
            if (winFrac < 0.28 && !winnerAnticipationTriggeredRef.current) {
              winnerAnticipationTriggeredRef.current = true;
              engine.playApplauseSwell(1.35, 0.16);
              engine.setSongVolumeFactor(0.68, 0.2);
              if (presenterVoEnabledRef.current && !presenterWinnerPreTriggeredRef.current && !isRecordingRef.current) {
                presenterWinnerPreTriggeredRef.current = true;
                speakPresenterLine('And the Grammy goes to...', 0.38);
              }
            }
            // Act 2: 1-second tension dim + low orchestral heartbeat drumroll right before envelope opens!
            else if (winFrac >= 0.28 && winFrac < 0.48 && !winnerHeartbeatTriggeredRef.current) {
              winnerHeartbeatTriggeredRef.current = true;
              engine.setSongVolumeFactor(0.28, 0.18);
              engine.playHeartbeatDrumroll(1.1);
            }
            // Act 3: Golden Winner Prism burst + arena roar + player's winning track!
            else if (winFrac >= 0.48 && !winnerConfettiTriggeredRef.current) {
              winnerConfettiTriggeredRef.current = true;
              engine.playApplauseSwell(3.6, 0.34);
              engine.setSongVolumeFactor(1.28, 0.22);
              const useDirectPlayerClipAudio = Boolean(
                playerItem?.isPlayer &&
                  useCustomVideoAudioByCatRef.current[bundle.nom.id] &&
                  playerItem.audioUrl
              );
              const pSong = bundle.resolvedPlayerSong;
              const pUrl = useDirectPlayerClipAudio
                ? playerItem.audioUrl!
                : pSong
                ? globalAudioUrlMap.get(`player::${pSong.id}`) || pSong.audioUrl || pSong.previewUrl
                : null;
              if (pUrl && pUrl !== activeAudioUrlRef.current) {
                activeAudioUrlRef.current = pUrl;
                engine.playSong(pUrl, 0, {
                  crossfadeSec: 0.35,
                  normalizeLoudness: true,
                });
              }
              if (presenterVoEnabledRef.current && !presenterWinnerAnnounceTriggeredRef.current && !isRecordingRef.current && playerItem) {
                presenterWinnerAnnounceTriggeredRef.current = true;
                speakPresenterLine(`${playerItem.artist}, for ${playerItem.title}!`, 0.55);
              }
            }
          }
        }
      }

      // Phase 1: Opening Faceted Copper Pod Bloom + Presenter Intro Card + Thin Uppercase Category Typography
      if (t < INTRO_END_SEC) {
        drawMagentaStageBackdrop(W, H, beatEnergy);

        const shiftProg = Math.max(0, Math.min(1, (t - 0.55) / 1.9));
        const easeShift = 1 - Math.pow(1 - shiftProg, 3);
        const podCx = isVertical ? W * 0.5 : W * 0.5 + easeShift * (W * 0.25);
        const podCy = isVertical ? H * 0.42 - easeShift * (H * 0.08) : H * 0.46;
        const podRadius = (isVertical ? 235 : 185) + easeShift * 55;
        const bloomOpen = Math.max(0, Math.min(1, (t - 0.6) / 2.2));
        const zoomInProg = Math.max(0, Math.min(1, (t - (INTRO_END_SEC - 0.42)) / 0.42));

        ctx.save();
        if (zoomInProg > 0) {
          const z = 1 + zoomInProg * 1.5;
          ctx.translate(W / 2, H / 2);
          ctx.scale(z, z);
          ctx.translate(-W / 2, -H / 2);
        }
        drawFacetedCopperPod(ctx, podCx, podCy, podRadius, bloomOpen, t, 1 - zoomInProg * 0.3, beatEnergy);
        ctx.restore();

        // Category Title appears right away as the pod shifts open (t=0.45s -> 0.95s) and stays crisp until t=3.58s
        const textAlpha = Math.max(0, Math.min(1, (t - 0.45) / 0.5)) * (1 - zoomInProg);
        if (textAlpha > 0.01) {
          ctx.save();
          ctx.globalAlpha = textAlpha;
          ctx.textAlign = 'left';
          ctx.textBaseline = 'alphabetic';

          const stackedLines: string[] = [];
          if (catWords.length <= 3) {
            stackedLines.push(...catWords);
          } else {
            let line = '';
            for (const w of catWords) {
              const cand = line ? `${line} ${w}` : w;
              if (cand.length <= 13) line = cand;
              else {
                if (line) stackedLines.push(line);
                line = w;
              }
            }
            if (line) stackedLines.push(line);
          }

          const lineCount = Math.min(3, stackedLines.length);
          const fontSize = isVertical ? (lineCount >= 3 ? 76 : 88) : lineCount >= 3 ? 62 : 70;
          const baseStartY = (isVertical ? H - 360 : H - 64) - (lineCount - 1) * (fontSize + 6);
          const leftMargin = isVertical ? 96 : 115;

          // Subtle broadcast edition & nominees header above category title so "what it's for" is unmistakable
          ctx.fillStyle = 'rgba(248, 214, 174, 0.72)';
          ctx.font = `400 ${isVertical ? 20 : 15}px "Helvetica Neue", Helvetica, Arial, sans-serif`;
          ctx.fillText(
            `THE ${editionLabel.toUpperCase()} ANNUAL GRAMMY AWARDS  ·  NOMINEES`,
            leftMargin,
            baseStartY - (isVertical ? 82 : 64)
          );

          ctx.font = `300 ${fontSize}px "Helvetica Neue", Helvetica, Arial, sans-serif`;

          stackedLines.slice(0, 3).forEach((lineStr, li) => {
            const ly = baseStartY + li * (fontSize + 6);
            let cursorX = leftMargin;
            for (let ci = 0; ci < lineStr.length; ci++) {
              const ch = lineStr[ci];
              ctx.fillStyle = li === 0 && ci === 1 ? 'rgba(255, 255, 255, 0.42)' : 'rgba(255, 255, 255, 0.96)';
              ctx.fillText(ch, cursorX, ly);
              cursorX += ctx.measureText(ch).width + 3;
            }
          });
          ctx.restore();
        }

        drawPresenterIntroCard(bundle, W, H, isVertical, t, beatEnergy);
      }

      // Phase 2: Sequential Mirror-Prism Nominee Cards
      else if (activeWin) {
        drawPrismNomineeFrame(bundle, activeWin.nom, activeWin.localFrac, t, beatEnergy, false, activeWin.spanSec);
      }

      // Phase 3: Either Winner Reveal Burst OR Closing Faceted Pod
      else if (includeWinner) {
        const reactionLocalT = Math.max(0, t - nomineesEndSec);
        const winFrac = Math.min(1, reactionLocalT / WINNER_BURST_DURATION_SEC);
        drawWinnerRevealOverlay(bundle, winFrac, t, beatEnergy, reactionLocalT);
      } else {
        const outFrac = Math.min(1, (t - nomineesEndSec) / OUTRO_DURATION_SEC);
        drawMagentaStageBackdrop(W, H, beatEnergy);
        const closeFactor = Math.max(0.08, 0.48 * (1 - Math.min(1, outFrac * 1.4)));
        drawFacetedCopperPod(
          ctx,
          W * 0.5,
          H * 0.48,
          isVertical ? 250 : 200,
          closeFactor,
          t,
          Math.min(1, outFrac * 3),
          beatEnergy
        );

        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, (outFrac - 0.18) * 2.5));
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.font = `300 ${isVertical ? 30 : 22}px "Helvetica Neue", Helvetica, Arial, sans-serif`;
        ctx.fillText(`THE ${editionLabel.toUpperCase()} ANNUAL GRAMMY AWARDS`, W / 2, isVertical ? H - 160 : H - 52);
        ctx.restore();
      }

      ctx.restore(); // end 4K logical scale transform
    };

    renderFrameRef.current = renderFrame;

    const advanceTimeline = (dt: number) => {
      if (isPreparingExportRef.current) {
        // Hold crisp t=0 opening frame while assets & audio buffer
        timeRef.current = 0;
        return;
      }

      if (isRecordingRef.current) {
        if (!isRecordingClockActiveRef.current) {
          // Hold frame t=0 until MediaRecorder has warmed up and captured keyframe #0
          timeRef.current = 0;
          return;
        }

        const q = recordingQueueRef.current;
        const pos = recordingQueuePosRef.current;
        const segBundleIdx = q[pos] ?? currentRenderCatIdxRef.current;
        const segBundle = effectiveBundles[segBundleIdx];
        const segIncludeWinner = recordingIncludeWinnerRef.current && Boolean(segBundle?.nom.isWinner);
        const segDuration = getSegmentDuration(segBundle?.nominees || [], segIncludeWinner);

        // Cap recording dt per frame to <= 1/30s so any frame hitch never skips past the intro screen!
        timeRef.current += Math.min(0.035, dt);

        // Calculate global progress across entire queued recording
        let totalDurAll = 0;
        let elapsedBefore = 0;
        q.forEach((bIdx, qi) => {
          const b = effectiveBundles[bIdx];
          const d = getSegmentDuration(b?.nominees || [], recordingIncludeWinnerRef.current && Boolean(b?.nom.isWinner));
          totalDurAll += d;
          if (qi < pos) elapsedBefore += d;
        });
        const totalElapsed = Math.min(totalDurAll, elapsedBefore + Math.min(timeRef.current, segDuration));
        setRecordingProgress(Math.min(99, Math.round((totalElapsed / Math.max(1, totalDurAll)) * 100)));

        if (timeRef.current >= segDuration) {
          if (pos + 1 < q.length) {
            // Advance seamlessly to next category in stitched Full Night Highlights!
            recordingQueuePosRef.current = pos + 1;
            const nextBundleIdx = q[pos + 1];
            currentRenderCatIdxRef.current = nextBundleIdx;
            timeRef.current = 0;
            activeAudioNomIdxRef.current = -1;
            applaudedNomKeyRef.current = '';
            winnerAnticipationTriggeredRef.current = false;
            winnerHeartbeatTriggeredRef.current = false;
            winnerConfettiTriggeredRef.current = false;
            presenterIntroTriggeredRef.current = false;
            presenterWinnerPreTriggeredRef.current = false;
            presenterWinnerAnnounceTriggeredRef.current = false;
            setCurrentTime(0);

            const nextBundle = effectiveBundles[nextBundleIdx];
            if (nextBundle && audioEngineRef.current) {
              const pSong = nextBundle.resolvedPlayerSong;
              const pUrl = pSong ? globalAudioUrlMap.get(`player::${pSong.id}`) || pSong.audioUrl || pSong.previewUrl : null;
              audioEngineRef.current.setSongVolumeFactor(1.0, 0.35);
              if (pUrl) audioEngineRef.current.playSong(pUrl, 0, { normalizeLoudness: true });
            }
          } else {
            // Render exact final frame, hold 450ms + requestData() so the ENTIRE video is guaranteed captured!
            timeRef.current = segDuration;
            isRecordingRef.current = false;
            isRecordingClockActiveRef.current = false;
            setIsPlaying(false);
            setRecordingProgress(99);
            renderFrame(segBundleIdx, segDuration, segIncludeWinner);
            setTimeout(() => {
              const rec = mediaRecorderRef.current;
              if (rec && rec.state === 'recording') {
                try {
                  rec.requestData();
                } catch {}
                setTimeout(() => {
                  if (rec.state !== 'inactive') {
                    rec.stop();
                  }
                }, 140);
              }
            }, 450);
          }
        }
      } else if (isPlayingRef.current) {
        const segBundle = effectiveBundles[currentRenderCatIdxRef.current];
        const segDur = getSegmentDuration(
          segBundle?.nominees || [],
          winnerRevealModeRef.current && Boolean(segBundle?.nom.isWinner)
        );
        timeRef.current += dt;
        if (timeRef.current >= segDur) {
          timeRef.current = 0;
          lastUiTimeUpdateRef.current = 0;
          activeAudioNomIdxRef.current = -1;
          activeVideoKeyRef.current = null;
          activeReactionPlayingRef.current = false;
          activeAudioUrlRef.current = null;
          applaudedNomKeyRef.current = '';
          winnerAnticipationTriggeredRef.current = false;
          winnerHeartbeatTriggeredRef.current = false;
          winnerConfettiTriggeredRef.current = false;
          presenterIntroTriggeredRef.current = false;
          presenterWinnerPreTriggeredRef.current = false;
          presenterWinnerAnnounceTriggeredRef.current = false;
        }
        if (timeRef.current === 0 || Math.abs(timeRef.current - lastUiTimeUpdateRef.current) >= 0.1) {
          lastUiTimeUpdateRef.current = timeRef.current;
          setCurrentTime(timeRef.current);
        }
      }
    };

    const tick = (now: number) => {
      if (isWebCodecsExportingRef.current) {
        lastTsRef.current = now;
        animFrameRef.current = requestAnimationFrame(tick);
        return;
      }

      if (lastTsRef.current === null) lastTsRef.current = now;
      const dt = Math.min(0.05, Math.max(0, (now - lastTsRef.current) / 1000));
      lastTsRef.current = now;

      advanceTimeline(dt);

      const renderIdx = isRecordingRef.current
        ? recordingQueueRef.current[recordingQueuePosRef.current] ?? currentRenderCatIdxRef.current
        : currentRenderCatIdxRef.current;
      const includeWin = isRecordingRef.current
        ? recordingIncludeWinnerRef.current && Boolean(effectiveBundles[renderIdx]?.nom.isWinner)
        : winnerRevealModeRef.current && Boolean(effectiveBundles[renderIdx]?.nom.isWinner);

      renderFrame(renderIdx, timeRef.current, includeWin);
      animFrameRef.current = requestAnimationFrame(tick);
    };

    animFrameRef.current = requestAnimationFrame(tick);
    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [effectiveBundles, editionLabel, aspectRatio]);

  const handleTogglePlay = async () => {
    if (isRecording) return;
    if (!audioEngineRef.current) audioEngineRef.current = new ChartAudioEngine();
    await audioEngineRef.current.resume();
    if (timeRef.current >= activeTotalDuration) {
      timeRef.current = 0;
      setCurrentTime(0);
    }
    lastTsRef.current = null;
    setIsPlaying((prev) => !prev);
  };

  const handleReplay = async () => {
    if (isRecording) return;
    if (!audioEngineRef.current) audioEngineRef.current = new ChartAudioEngine();
    await audioEngineRef.current.resume();
    cancelPresenterSpeech();
    timeRef.current = 0;
    lastTsRef.current = null;
    activeAudioNomIdxRef.current = -1;
    activeVideoKeyRef.current = null;
    activeReactionPlayingRef.current = false;
    activeAudioUrlRef.current = null;
    applaudedNomKeyRef.current = '';
    winnerAnticipationTriggeredRef.current = false;
    winnerHeartbeatTriggeredRef.current = false;
    winnerConfettiTriggeredRef.current = false;
    presenterIntroTriggeredRef.current = false;
    presenterWinnerPreTriggeredRef.current = false;
    presenterWinnerAnnounceTriggeredRef.current = false;
    pauseAllCachedVideos();
    activeBundleVideoUrlsRef.current.forEach((url) => {
      const v = getCachedVideoElement(url);
      if (v) {
        try {
          if (v.readyState >= 1 && Math.abs(v.currentTime) > 0.08) {
            v.currentTime = 0;
          }
        } catch {}
      }
    });
    lastUiTimeUpdateRef.current = 0;
    setCurrentTime(0);
    setIsPlaying(true);

    const pUrl = getBundleIntroAudioUrl(activeEffectiveBundle);
    activeAudioUrlRef.current = pUrl;
    if (pUrl) {
      audioEngineRef.current.playSong(pUrl, 0, { normalizeLoudness: true });
    }
  };

  /**
   * Unified guaranteed-complete recording pipeline for:
   * - Single category video download
   * - Winner Reveal Video download
   * - Full Night Highlights (all categories stitched)
   * - Direct Post to X (Twitter)
   */
  const startFullRecording = async (opts: {
    mode: 'single' | 'winner' | 'full_night';
    postToX?: boolean;
  }) => {
    const canvas = canvasRef.current;
    if (!canvas || effectiveBundles.length === 0 || isRecording || isPreparingExport) return;

    const queue =
      opts.mode === 'full_night'
        ? effectiveBundles.map((_, idx) => idx)
        : [downloadTargetIdx];
    const includeWinner = opts.mode === 'winner' || opts.mode === 'full_night';

    const firstBundle = effectiveBundles[queue[0]];
    const firstIncludeWin = includeWinner && Boolean(firstBundle?.nom.isWinner);

    const deliverFinishedVideo = (blob: Blob, ext: string) => {
      if (opts.postToX && onPostVideoTweet && firstBundle) {
        const reader = new FileReader();
        reader.onloadend = () => {
          onPostVideoTweet({
            videoDataUrl: reader.result as string,
            nom: firstBundle.nom,
            isWinnerMode: includeWinner,
            isFullNight: opts.mode === 'full_night',
            aspectRatio,
          });
          setStatusMessage('Posted full Grammy video to X (Twitter) with @PopBase & fan reactions!');
        };
        reader.readAsDataURL(blob);
      } else {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        const safeArtist = artist.name.replace(/[^a-zA-Z0-9_-]/g, '_');
        const safeCat = (firstBundle?.nom.category || 'Category').replace(/[^a-zA-Z0-9_-]/g, '_');
        const ratioTag = aspectRatio === '9:16' ? 'Vertical_4K' : '4K';
        a.download =
          opts.mode === 'full_night'
            ? `${safeArtist}_Full_GRAMMY_Night_${ratioTag}.${ext}`
            : opts.mode === 'winner'
            ? `${safeArtist}_${safeCat}_WINNER_GRAMMYs_${ratioTag}.${ext}`
            : `${safeArtist}_${safeCat}_GRAMMYs_${ratioTag}.${ext}`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 60000);
        setStatusMessage(
          `Downloaded 4K ${ext.toUpperCase()} (${opts.mode === 'full_night' ? 'Full Night Highlights' : firstBundle?.nom.category}) ready for Twitter / X!`
        );
      }
    };

    try {
      // Lock timeline at exact t=0 while buffering covers & audio so frame 0 (category intro) is never skipped
      cancelPresenterSpeech();
      isPreparingExportRef.current = true;
      isRecordingClockActiveRef.current = false;
      timeRef.current = 0;
      lastTsRef.current = null;
      currentRenderCatIdxRef.current = queue[0];
      setCurrentTime(0);

      if (audioEngineRef.current) {
        audioEngineRef.current.pause();
      }

      setIsPreparingExport(true);
      setStatusMessage(
        opts.mode === 'full_night'
          ? 'Preparing all categories & 4K tracks for MP4 export...'
          : 'Preparing 4K visuals & audio for MP4 export...'
      );

      if (!audioEngineRef.current) audioEngineRef.current = new ChartAudioEngine();
      const engine = audioEngineRef.current;
      await engine.resume();
      engine.setMuted(isMuted);

      // Step 1: Preload all needed category bundles in bounded parallel batches (4 at a time)
      const prepPool = [...queue];
      const prepWorkers = Array.from({ length: Math.min(4, prepPool.length) }, async () => {
        while (prepPool.length > 0) {
          const bIdx = prepPool.shift();
          if (bIdx === undefined) break;
          const b = effectiveBundles[bIdx];
          if (b) {
            await Promise.all([
              ensureBundleAssetsLoaded(b),
              ensureBundleAudioLoaded(b, audioMode),
            ]);
          }
        }
      });
      await Promise.all(prepWorkers);

      // Step 2 (Primary): Progressive 4K H.264 + AAC-LC MP4 via WebCodecs + mp4-muxer
      const exportW = canvas.width > canvas.height ? 3840 : 2160;
      const exportH = canvas.width > canvas.height ? 2160 : 3840;
      const webCodecsCfg = await detectWebCodecsMp4Config(exportW, exportH);

      if (webCodecsCfg) {
        try {
          isPreparingExportRef.current = false;
          isRecordingClockActiveRef.current = false;
          isRecordingRef.current = true;
          setIsPreparingExport(false);
          setIsRecording(true);
          setIsPlaying(false);
          setCurrentTime(0);
          setRecordingProgress(2);
          setRecordingLabel(
            opts.mode === 'full_night'
              ? `Encoding 4K MP4 Full Night (${queue.length} Categories)`
              : opts.mode === 'winner'
              ? `Encoding 4K MP4 Winner Video: ${activeEffectiveBundle.nom.category}`
              : `Encoding 4K MP4 Video: ${activeEffectiveBundle.nom.category}`
          );
          setStatusMessage(null);

          const customVoBuf = customVoAudioUrlRef.current
            ? engine.getDecodedBuffer(customVoAudioUrlRef.current)
            : null;

          const segments: ExportSegmentSpec[] = queue.map((bIdx) => {
            const b = effectiveBundles[bIdx];
            const incWin = includeWinner && Boolean(b?.nom.isWinner);
            const bedUrl = getBundleIntroAudioUrl(b);
            const playerBuffer = engine.getDecodedBuffer(bedUrl);
            const usePlayerVidAudio = Boolean(b && useCustomVideoAudioByCatRef.current[b.nom.id]);

            return {
              bundleIdx: bIdx,
              durationSec: getSegmentDuration(b?.nominees || [], incWin),
              includeWinner: incWin,
              introEndSec: INTRO_END_SEC,
              nomineeSpanSec: NOMINEE_SPAN_SEC,
              winnerBurstDurationSec: WINNER_BURST_DURATION_SEC,
              playerBuffer,
              presenterVoEnabled: presenterVoEnabledRef.current,
              presenterVoBuffer: customVoBuf,
              nominees: (b?.nominees || []).map((nom) => {
                if (nom.isPlayer) {
                  const directBuf = usePlayerVidAudio && nom.audioUrl ? engine.getDecodedBuffer(nom.audioUrl) : null;
                  return {
                    isPlayer: true,
                    audioBuffer: directBuf || playerBuffer,
                    startOffsetSec: 0,
                    durationSec: getNomineeSpanSec(nom),
                    hasDirectAudio: Boolean(directBuf),
                  };
                }
                const mUrl =
                  nom.audioUrl ||
                  globalAudioUrlMap.get(
                    `medley::${nom.artist}::${nom.audioSongTitle}`.toLowerCase()
                  ) ||
                  null;
                return {
                  isPlayer: false,
                  audioBuffer: engine.getDecodedBuffer(mUrl),
                  startOffsetSec: nom.audioUrl ? 0 : 4,
                  durationSec: getNomineeSpanSec(nom),
                  hasDirectAudio: Boolean(nom.audioUrl),
                };
              }),
            };
          });

          const extractVideoFramesSequentially = async (
            url: string,
            vidEl: HTMLVideoElement,
            spanSec: number
          ): Promise<Array<{ time: number; bitmap: ImageBitmap }>> => {
            const vidDur =
              vidEl.duration && isFinite(vidEl.duration) && vidEl.duration > 0
                ? vidEl.duration
                : spanSec;
            const captureLimit = Math.min(spanSec + 0.06, Math.max(0.2, vidDur - 0.03));

            const prevLoop = vidEl.loop;
            const prevRate = vidEl.playbackRate;
            const frames: Array<{ time: number; bitmap: ImageBitmap }> = [];

            // Capture at full native resolution (up to 3840px) for razor-sharp 4K output
            const capW = Math.max(2, Math.round(vidEl.videoWidth || 1080));
            const capH = Math.max(2, Math.round(vidEl.videoHeight || 1920));
            const scratch = document.createElement('canvas');
            scratch.width = capW;
            scratch.height = capH;
            const sctx = scratch.getContext('2d');

            const captureCurrentFrameBitmap = async (): Promise<ImageBitmap | null> => {
              try {
                return await createImageBitmap(vidEl);
              } catch {
                if (!sctx) return null;
                try {
                  sctx.drawImage(vidEl, 0, 0, capW, capH);
                  return await createImageBitmap(scratch);
                } catch {
                  return null;
                }
              }
            };

            try {
              vidEl.pause();
              vidEl.loop = false;
              if (Math.abs(vidEl.currentTime) > 0.03) {
                await new Promise<void>((res) => {
                  let done = false;
                  const fin = () => {
                    if (done) return;
                    done = true;
                    clearTimeout(tmo);
                    res();
                  };
                  const tmo = setTimeout(fin, 500);
                  vidEl.addEventListener('seeked', fin, { once: true });
                  try {
                    vidEl.currentTime = 0;
                  } catch {
                    fin();
                  }
                });
                await new Promise<void>((r) => requestAnimationFrame(() => r()));
              }

              // Capture frame 0 cleanly before starting 2x accelerated playback extraction
              if (vidEl.readyState >= 2) {
                const bm0 = await captureCurrentFrameBitmap();
                if (bm0) frames.push({ time: 0, bitmap: bm0 });
              }

              vidEl.playbackRate = 2.0;
              await vidEl.play().catch(() => {});

              await new Promise<void>((resolve) => {
                let finished = false;
                let busy = false;
                let rvfcId: number | null = null;
                let rafId: number | null = null;
                const anyVid = vidEl as any;

                const finishAll = () => {
                  if (finished) return;
                  finished = true;
                  clearTimeout(hardTimeout);
                  if (rvfcId !== null && typeof anyVid.cancelVideoFrameCallback === 'function') {
                    try {
                      anyVid.cancelVideoFrameCallback(rvfcId);
                    } catch {}
                  }
                  if (rafId !== null) cancelAnimationFrame(rafId);
                  resolve();
                };

                const hardTimeout = setTimeout(finishAll, Math.max(4000, captureLimit * 1800));
                vidEl.addEventListener('ended', finishAll, { once: true });

                const sampleAt = async (mediaT: number) => {
                  if (finished) return;
                  if (mediaT >= captureLimit || vidEl.ended) {
                    finishAll();
                    return;
                  }
                  const lastT = frames.length > 0 ? frames[frames.length - 1].time : -1;
                  if (!busy && vidEl.readyState >= 2 && (lastT < 0 || mediaT - lastT >= 0.025)) {
                    busy = true;
                    const bm = await captureCurrentFrameBitmap();
                    if (bm) {
                      if (!finished) {
                        frames.push({ time: mediaT, bitmap: bm });
                      } else {
                        bm.close();
                      }
                    }
                    busy = false;
                  }
                  scheduleNext();
                };

                const scheduleNext = () => {
                  if (finished) return;
                  if (typeof anyVid.requestVideoFrameCallback === 'function') {
                    rvfcId = anyVid.requestVideoFrameCallback((_now: number, meta: { mediaTime?: number }) => {
                      sampleAt(typeof meta?.mediaTime === 'number' ? meta.mediaTime : vidEl.currentTime);
                    });
                  } else {
                    rafId = requestAnimationFrame(() => sampleAt(vidEl.currentTime));
                  }
                };

                scheduleNext();
              });
            } finally {
              try {
                vidEl.pause();
                vidEl.playbackRate = prevRate || 1.0;
                vidEl.loop = prevLoop;
                vidEl.currentTime = 0;
              } catch {}
            }

            return frames;
          };

          const prepareSingleVideoTarget = async (
            url: string | null,
            offsetInSegment: number,
            maxSpanSec: number,
            framesRef: React.MutableRefObject<{
              url: string;
              duration: number;
              frames: Array<{ time: number; bitmap: ImageBitmap }>;
            } | null>,
            clearFn: () => void,
            activeTimeRef: React.MutableRefObject<number>
          ) => {
            if (!url) {
              if (framesRef.current) clearFn();
              return;
            }
            const vidEl = getCachedVideoElement(url);
            if (!vidEl || vidEl.readyState < 1) return;

            const vidDur =
              vidEl.duration && isFinite(vidEl.duration) && vidEl.duration > 0
                ? vidEl.duration
                : 11.69;

            if (framesRef.current?.url !== url) {
              clearFn();
              const frames = await extractVideoFramesSequentially(url, vidEl, maxSpanSec);
              if (frames.length >= 3) {
                framesRef.current = {
                  url,
                  duration: Math.min(vidDur, Math.max(0.2, frames[frames.length - 1].time + 0.034)),
                  frames,
                };
              }
            }

            if (framesRef.current?.url === url && framesRef.current.frames.length > 0) {
              const effDur = framesRef.current.duration;
              activeTimeRef.current = Math.max(0, offsetInSegment) % Math.max(0.1, effDur);
              return;
            }

            // Fallback seek if sequential extraction yielded < 3 frames
            try {
              if (!vidEl.paused) vidEl.pause();
            } catch {}
            const targetTime = Math.min(Math.max(0, vidDur - 0.04), Math.max(0, offsetInSegment) % vidDur);
            if (Math.abs(vidEl.currentTime - targetTime) < 0.015 && vidEl.readyState >= 2) {
              return;
            }
            await new Promise<void>((resolve) => {
              let done = false;
              const finish = () => {
                if (done) return;
                done = true;
                clearTimeout(timeout);
                resolve();
              };
              const timeout = setTimeout(finish, 700);
              vidEl.addEventListener('seeked', finish, { once: true });
              try {
                vidEl.currentTime = targetTime;
              } catch {
                finish();
              }
            });
          };

          const prepareFrameAt = async (bIdx: number, localT: number) => {
            const b = effectiveBundles[bIdx];
            if (!b) return;
            const { nomineesEndSec } = getNomineeWindows(b.nominees);
            const win = getNomineeWindowAtTime(b.nominees, localT);
            const incWinForSeg = includeWinner && Boolean(b.nom.isWinner);
            const inWinnerBurst = incWinForSeg && localT >= nomineesEndSec;
            const winFrac = inWinnerBurst
              ? Math.min(1, (localT - nomineesEndSec) / WINNER_BURST_DURATION_SEC)
              : 0;
            const playerWinNom = inWinnerBurst ? b.nominees.find((n) => n.isPlayer) : null;

            const prismVideoUrl = win?.nom?.videoUrl
              ? win.nom.videoUrl
              : inWinnerBurst && winFrac >= 0.48 && playerWinNom?.videoUrl
              ? playerWinNom.videoUrl
              : null;
            const prismOffset = win
              ? localT - win.startSec
              : Math.max(0, localT - (nomineesEndSec + WINNER_BURST_DURATION_SEC * 0.48));
            const prismSpan = win ? win.spanSec : WINNER_BURST_DURATION_SEC * 0.55;

            await prepareSingleVideoTarget(
              prismVideoUrl,
              prismOffset,
              prismSpan,
              exportVideoFramesRef,
              clearExportVideoFrames,
              activeExportVideoTimeRef
            );

            const reactVidUrl =
              inWinnerBurst &&
              reactionVisualUrlRef.current &&
              (reactionVisualKindRef.current === 'video' || isVideoSourceUrl(reactionVisualUrlRef.current))
                ? reactionVisualUrlRef.current
                : null;

            await prepareSingleVideoTarget(
              reactVidUrl,
              Math.max(0, localT - nomineesEndSec),
              WINNER_BURST_DURATION_SEC,
              exportReactionFramesRef,
              clearExportReactionFrames,
              activeExportReactionTimeRef
            );
          };

          let mp4Blob: Blob;
          isWebCodecsExportingRef.current = true;
          try {
            mp4Blob = await exportGrammyMp4WithWebCodecs({
              sourceCanvas: canvas,
              config: webCodecsCfg,
              segments,
              audioMode,
              prepareFrameAt,
              renderFrameAt: (bIdx, localT, incWin, beatEnergy) => {
                renderFrameRef.current?.(bIdx, localT, incWin, beatEnergy, true);
              },
              onProgress: (pct) => setRecordingProgress(pct),
            });
          } finally {
            isWebCodecsExportingRef.current = false;
            clearExportVideoFrames();
            clearExportReactionFrames();
          }

          // Restore preview back to frame 0 of target category cleanly
          isRecordingRef.current = false;
          isRecordingClockActiveRef.current = false;
          isPreparingExportRef.current = false;
          currentRenderCatIdxRef.current = queue[0];
          timeRef.current = 0;
          lastUiTimeUpdateRef.current = 0;
          lastTsRef.current = null;
          renderFrameRef.current?.(queue[0], 0, firstIncludeWin, 0, true);
          setIsRecording(false);
          setRecordingProgress(100);

          deliverFinishedVideo(mp4Blob, 'mp4');
          return;
        } catch (webCodecsErr) {
          isWebCodecsExportingRef.current = false;
          clearExportVideoFrames();
          clearExportReactionFrames();
          console.warn('WebCodecs MP4 export fell back to MediaRecorder:', webCodecsErr);
          isRecordingRef.current = false;
          isPreparingExportRef.current = true;
          setIsRecording(false);
          setIsPreparingExport(true);
        }
      }

      // Step 2b (Fallback when WebCodecs H.264/AAC is unsupported): MP4-prioritized MediaRecorder
      recordingQueueRef.current = queue;
      recordingQueuePosRef.current = 0;
      recordingIncludeWinnerRef.current = includeWinner;
      currentRenderCatIdxRef.current = queue[0];
      timeRef.current = 0;
      lastTsRef.current = null;
      activeAudioNomIdxRef.current = -1;
      activeVideoKeyRef.current = null;
      activeReactionPlayingRef.current = false;
      applaudedNomKeyRef.current = '';
      winnerAnticipationTriggeredRef.current = false;
      winnerHeartbeatTriggeredRef.current = false;
      winnerConfettiTriggeredRef.current = false;
      presenterIntroTriggeredRef.current = false;
      presenterWinnerPreTriggeredRef.current = false;
      presenterWinnerAnnounceTriggeredRef.current = false;

      isPreparingExportRef.current = false;
      isRecordingClockActiveRef.current = false;
      isRecordingRef.current = true;

      setIsPreparingExport(false);
      setIsRecording(true);
      setIsPlaying(true);
      setCurrentTime(0);
      setRecordingProgress(0);
      setRecordingLabel(
        opts.mode === 'full_night'
          ? `Recording Full Night (${queue.length} Categories)`
          : opts.mode === 'winner'
          ? `Recording Winner Video: ${activeEffectiveBundle.nom.category}`
          : `Recording 1 Category: ${activeEffectiveBundle.nom.category}`
      );
      setStatusMessage(null);

      // Wait 2 animation frames so React UI overlay commits and canvas shows exact t=0 intro frame
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));

      timeRef.current = 0;
      lastTsRef.current = null;
      renderFrameRef.current?.(queue[0], 0, firstIncludeWin);

      // Kick off audio at exact start
      const firstUrl = getBundleIntroAudioUrl(firstBundle);
      engine.setSongVolumeFactor(0.15, 0.02);
      engine.setSongVolumeFactor(1.0, 0.45);
      if (firstUrl) {
        await engine.playSong(firstUrl, 0, { normalizeLoudness: true });
      } else {
        engine.stopRealAudio();
        engine.startSynth(0.28);
      }

      // Repaint exact t=0 right after audio playSong returns so frame 0 is guaranteed on canvas
      timeRef.current = 0;
      lastTsRef.current = null;
      renderFrameRef.current?.(queue[0], 0, firstIncludeWin);

      // Step 3: Start MediaRecorder combining Canvas video + Web Audio stream (MP4/H.264 first)
      const videoStream = canvas.captureStream(30);
      const audioStream = engine.getMediaStream();
      const combinedStream = new MediaStream([
        ...videoStream.getVideoTracks(),
        ...audioStream.getAudioTracks(),
      ]);

      let mimeType = '';
      const preferredTypes = [
        'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
        'video/mp4;codecs=avc1.42001F,mp4a.40.2',
        'video/mp4;codecs=avc1,mp4a.40.2',
        'video/mp4;codecs=h264,aac',
        'video/mp4',
        'video/webm;codecs=h264,opus',
        'video/webm;codecs=vp9,opus',
        'video/webm;codecs=vp8,opus',
        'video/webm',
      ];
      for (const t of preferredTypes) {
        if (typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported?.(t)) {
          mimeType = t;
          break;
        }
      }
      const recorderOptions: MediaRecorderOptions = {
        audioBitsPerSecond: 192000,
        videoBitsPerSecond: 20000000,
      };
      if (mimeType) recorderOptions.mimeType = mimeType;

      const mediaRecorder = new MediaRecorder(combinedStream, recorderOptions);
      const chunks: Blob[] = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunks.push(e.data);
      };

      mediaRecorder.onstop = () => {
        const resolvedMime = mediaRecorder.mimeType || mimeType || 'video/mp4';
        const ext = resolvedMime.includes('mp4') ? 'mp4' : 'webm';
        const blob = new Blob(chunks, { type: resolvedMime });

        deliverFinishedVideo(blob, ext);

        isRecordingRef.current = false;
        isRecordingClockActiveRef.current = false;
        isPreparingExportRef.current = false;
        setIsRecording(false);
        setRecordingProgress(100);
        mediaRecorderRef.current = null;
      };

      mediaRecorderRef.current = mediaRecorder;
      mediaRecorder.start(100);

      // Hold ~120ms on frame t=0 (and repaint it so captureStream emits keyframe #0) before advancing time
      setTimeout(() => {
        if (!isRecordingRef.current) return;
        timeRef.current = 0;
        lastTsRef.current = performance.now();
        isRecordingClockActiveRef.current = true;
      }, 120);
    } catch (err) {
      console.error('Grammy video recording failed:', err);
      isPreparingExportRef.current = false;
      isRecordingRef.current = false;
      isRecordingClockActiveRef.current = false;
      setIsPreparingExport(false);
      setIsRecording(false);
      mediaRecorderRef.current = null;
      setStatusMessage('Unable to export video in this browser.');
    }
  };

  const registerCreatedObjectUrl = (url: string) => {
    createdObjectUrlsRef.current.add(url);
    return url;
  };

  const handleCustomMediaUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeEffectiveBundle) return;
    const catId = activeEffectiveBundle.nom.id;
    const lowerName = file.name.toLowerCase();
    const isVid =
      file.type.startsWith('video/') || /\.(mp4|webm|mov|m4v|ogg)$/i.test(lowerName);
    const isGif = file.type === 'image/gif' || /\.gif$/i.test(lowerName);
    const kind: 'image' | 'gif' | 'video' = isVid ? 'video' : isGif ? 'gif' : 'image';

    const objectUrl = registerCreatedObjectUrl(URL.createObjectURL(file));
    if (kind === 'video') {
      ensureWarmVideoElement(objectUrl, videoHostRef.current);
    } else if (kind === 'gif') {
      loadCachedImageSafe(objectUrl);
      decodeAnimatedGif(objectUrl);
    } else {
      loadCachedImageSafe(objectUrl);
    }

    setCustomVisualKindByCat((prev) => ({
      ...prev,
      [catId]: kind,
    }));
    setCustomVisualByCat((prev) => ({
      ...prev,
      [catId]: objectUrl,
    }));
    e.target.value = '';
  };

  const handleReactionMediaUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const lowerName = file.name.toLowerCase();
    const isVid =
      file.type.startsWith('video/') || /\.(mp4|webm|mov|m4v|ogg)$/i.test(lowerName);
    const isGif = file.type === 'image/gif' || /\.gif$/i.test(lowerName);
    const kind: 'image' | 'gif' | 'video' = isVid ? 'video' : isGif ? 'gif' : 'image';

    const objectUrl = registerCreatedObjectUrl(URL.createObjectURL(file));
    if (kind === 'video') {
      ensureWarmVideoElement(objectUrl, videoHostRef.current);
    } else if (kind === 'gif') {
      loadCachedImageSafe(objectUrl);
      decodeAnimatedGif(objectUrl);
    } else {
      loadCachedImageSafe(objectUrl);
    }

    setReactionVisualKind(kind);
    setReactionVisualUrl(objectUrl);
    e.target.value = '';
  };

  const handleCustomVoAudioUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const objectUrl = registerCreatedObjectUrl(URL.createObjectURL(file));
    if (!audioEngineRef.current) audioEngineRef.current = new ChartAudioEngine();
    await audioEngineRef.current.loadAudioBuffer(objectUrl);
    setCustomVoAudioUrl(objectUrl);
    setCustomVoAudioName(file.name);
    setPresenterVoEnabled(true);
    e.target.value = '';
  };

  if (!activeEffectiveBundle) return null;

  return (
    <div className="w-full max-w-full mx-auto space-y-3">
      {/* Main Broadcast Canvas Stage (16:9 or 9:16) */}
      <div
        className={`relative mx-auto rounded-2xl overflow-hidden border border-[#c88b61]/50 bg-[#09020a] shadow-[0_25px_90px_rgba(108,13,90,0.45)] ${
          aspectRatio === '9:16' ? 'max-w-[290px]' : 'w-full'
        }`}
      >
        {/* Unoccluded near-zero-alpha video host above canvas so Chromium never occlusion-throttles decoding */}
        <div
          ref={videoHostRef}
          aria-hidden="true"
          className="absolute top-0 left-0 w-12 h-12 opacity-[0.004] pointer-events-none overflow-hidden z-[15] flex flex-wrap"
        />
        <canvas
          ref={canvasRef}
          width={canvasW}
          height={canvasH}
          className={`relative z-10 w-full h-auto block bg-[#09020a] ${
            aspectRatio === '9:16' ? 'aspect-[9/16]' : 'aspect-video'
          }`}
        />

        {(isPreparingExport || isRecording) && (
          <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2 bg-black/90 backdrop-blur-md border border-[#c88b61]/60 rounded-xl px-3 py-2 z-20">
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse shrink-0" />
              <span className="text-[11px] font-bold text-[#f3d999] truncate">
                {isPreparingExport
                  ? 'Buffering audio & artwork...'
                  : `${recordingLabel} (${recordingProgress}%)`}
              </span>
            </div>
            {isRecording && (
              <div className="w-20 h-1.5 bg-white/10 rounded-full overflow-hidden shrink-0">
                <div
                  className="h-full bg-[#c88b61] transition-all duration-150"
                  style={{ width: `${recordingProgress}%` }}
                />
              </div>
            )}
          </div>
        )}
      </div>

      {/* Primary Control Bar */}
      <div className="bg-white/[0.04] backdrop-blur-xl border border-[#c88b61]/30 rounded-2xl p-3 space-y-3">
        <div className="flex flex-col justify-between gap-2.5">
          {/* Playback + Track Indicator */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleTogglePlay}
              disabled={isRecording || isPreparingExport}
              className="w-9 h-9 rounded-full bg-[#c88b61] text-black flex items-center justify-center hover:scale-105 transition-transform cursor-pointer shrink-0 disabled:opacity-40"
              aria-label={isPlaying ? 'Pause Video' : 'Play Video'}
            >
              {isPlaying ? <Pause size={15} /> : <Play size={15} className="ml-0.5" />}
            </button>

            <button
              type="button"
              onClick={handleReplay}
              disabled={isRecording || isPreparingExport}
              className="w-9 h-9 rounded-full bg-white/10 text-white hover:bg-white/20 flex items-center justify-center transition-colors disabled:opacity-40 cursor-pointer shrink-0"
              aria-label="Replay Video"
            >
              <RotateCcw size={14} />
            </button>

            <button
              type="button"
              onClick={() => setIsMuted((m) => !m)}
              className="w-9 h-9 rounded-full bg-white/10 text-white hover:bg-white/20 flex items-center justify-center transition-colors cursor-pointer shrink-0"
              aria-label={isMuted ? 'Unmute Audio' : 'Mute Audio'}
            >
              {isMuted ? <VolumeX size={15} /> : <Volume2 size={15} />}
            </button>

            <div className="pl-1 min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <Music size={12} className="text-[#e8b68c] shrink-0" />
                <p className="text-[11px] font-black text-white truncate">
                  {audioMode === 'medley'
                    ? 'Nominee Medley (All 6 Songs)'
                    : activeEffectiveBundle.resolvedPlayerSong
                    ? `${activeEffectiveBundle.resolvedPlayerSong.title} — ${artist.name}`
                    : activeEffectiveBundle.nominees.find((n) => n.audioUrl)
                    ? `${activeEffectiveBundle.nominees.find((n) => n.audioUrl)!.title} — ${activeEffectiveBundle.nominees.find((n) => n.audioUrl)!.artist}`
                    : `${activeEffectiveBundle.nominees[0]?.title || 'Academy Nominees'}`}
                </p>
              </div>
              <p className="text-[9px] font-mono text-zinc-400 tabular-nums truncate">
                {activeEffectiveBundle.isPlayerNominated
                  ? audioMode === 'medley'
                    ? `Your Song: ${activeEffectiveBundle.playerSongReason}`
                    : activeEffectiveBundle.playerSongReason
                  : activeEffectiveBundle.playerSongReason}{' '}
                · {currentTime.toFixed(1)}s / {activeTotalDuration.toFixed(1)}s
              </p>
            </div>
          </div>

          {/* Toggles: Audio Mode, Aspect Ratio, Winner Reveal, Customize */}
          <div className="flex flex-wrap items-center gap-1.5">
            {/* Player Song vs Nominee Medley Toggle */}
            <div className="flex items-center bg-black/50 border border-white/15 rounded-xl p-0.5">
              <button
                type="button"
                disabled={isRecording}
                onClick={() => setAudioMode('player')}
                className={`px-2 py-1 rounded-lg text-[9px] font-black uppercase tracking-wider transition-all cursor-pointer ${
                  audioMode === 'player' ? 'bg-[#c88b61] text-black' : 'text-zinc-400 hover:text-white'
                }`}
              >
                {activeEffectiveBundle.isPlayerNominated ? 'My Song' : 'Lead Track'}
              </button>
              <button
                type="button"
                disabled={isRecording}
                onClick={() => setAudioMode('medley')}
                className={`px-2 py-1 rounded-lg text-[9px] font-black uppercase tracking-wider transition-all cursor-pointer ${
                  audioMode === 'medley' ? 'bg-[#c88b61] text-black' : 'text-zinc-400 hover:text-white'
                }`}
              >
                Medley
              </button>
            </div>

            {/* 16:9 vs 9:16 Aspect Ratio Toggle */}
            <div className="flex items-center bg-black/50 border border-white/15 rounded-xl p-0.5">
              <button
                type="button"
                disabled={isRecording}
                onClick={() => setAspectRatio('16:9')}
                className={`px-2 py-1 rounded-lg text-[9px] font-black uppercase flex items-center gap-1 cursor-pointer ${
                  aspectRatio === '16:9' ? 'bg-white text-black' : 'text-zinc-400 hover:text-white'
                }`}
              >
                <Monitor size={10} /> 16:9
              </button>
              <button
                type="button"
                disabled={isRecording}
                onClick={() => setAspectRatio('9:16')}
                className={`px-2 py-1 rounded-lg text-[9px] font-black uppercase flex items-center gap-1 cursor-pointer ${
                  aspectRatio === '9:16' ? 'bg-white text-black' : 'text-zinc-400 hover:text-white'
                }`}
              >
                <Smartphone size={10} /> 9:16
              </button>
            </div>

            {/* Winner Reveal Edition Toggle (unlocked when category is won) */}
            {activeEffectiveBundle.nom.isWinner && (
              <button
                type="button"
                disabled={isRecording}
                onClick={() => setWinnerRevealMode((w) => !w)}
                className={`px-2.5 py-1.5 rounded-xl border text-[9px] font-black uppercase tracking-wider flex items-center gap-1 cursor-pointer transition-all ${
                  winnerRevealMode
                    ? 'bg-amber-400/20 border-amber-400 text-amber-300'
                    : 'bg-black/40 border-white/15 text-zinc-400 hover:text-white'
                }`}
              >
                <Trophy size={11} /> Winner Cut
              </button>
            )}

            {/* Presenter Voice-Over & Intro Card Toggle */}
            <button
              type="button"
              disabled={isRecording}
              onClick={() => setPresenterVoEnabled((v) => !v)}
              className={`px-2.5 py-1.5 rounded-xl border text-[9px] font-black uppercase tracking-wider flex items-center gap-1 cursor-pointer transition-all ${
                presenterVoEnabled
                  ? 'bg-purple-500/20 border-purple-400/70 text-purple-200'
                  : 'bg-black/40 border-white/15 text-zinc-400 hover:text-white'
              }`}
              title="Toggle Broadcast Presenter Intro Card & Voice-Over"
            >
              {presenterVoEnabled ? <Mic size={11} /> : <MicOff size={11} />} VO
            </button>

            {/* Studio Credits & Visual Customizer Toggle */}
            <button
              type="button"
              disabled={isRecording}
              onClick={() => setShowStudioPanel((s) => !s)}
              className={`px-2.5 py-1.5 rounded-xl border text-[9px] font-black uppercase tracking-wider flex items-center gap-1 cursor-pointer transition-all ${
                showStudioPanel
                  ? 'bg-[#c88b61]/25 border-[#c88b61] text-[#f3d999]'
                  : 'bg-black/40 border-white/15 text-zinc-300 hover:text-white'
              }`}
            >
              <Sliders size={11} /> Credits &amp; Art
            </button>
          </div>
        </div>

        {/* Collapsible Custom Studio Credits, Video/GIF Uploader, LIVE CAM Media & Presenter VO Config */}
        {showStudioPanel && (
          <div className="bg-black/45 border border-white/10 rounded-xl p-3 space-y-3 animate-in fade-in duration-200">
            <div className="grid grid-cols-1 gap-3">
              {/* Custom Credits */}
              <div className="space-y-1.5">
                <label className="text-[9px] font-mono font-bold uppercase tracking-wider text-[#e8b68c] block">
                  Custom Producer / Songwriter / Director Credits
                </label>
                <input
                  type="text"
                  value={customCreditsByCat[activeEffectiveBundle.nom.id] || ''}
                  onChange={(e) =>
                    setCustomCreditsByCat((prev) => ({
                      ...prev,
                      [activeEffectiveBundle.nom.id]: e.target.value,
                    }))
                  }
                  placeholder="e.g. Produced by Max Martin | Directed by Dave Meyers"
                  className="w-full h-8 px-2.5 rounded-lg bg-zinc-950 border border-white/15 text-xs text-white outline-none focus:border-[#c88b61]"
                />
                <p className="text-[9px] text-zinc-400">
                  Use <code className="text-zinc-300">|</code> to split line 1 &amp; line 2 inside the lower-third.
                </p>
              </div>

              {/* Prism Frame Media (Photo / GIF / MV Video Clip) */}
              <div className="space-y-1.5">
                <label className="text-[9px] font-mono font-bold uppercase tracking-wider text-[#e8b68c] flex items-center gap-1.5">
                  <Video size={11} /> Prism Frame Visual (Photo, GIF, or Clip)
                </label>
                <div className="flex flex-wrap items-center gap-1.5">
                  {activeEffectiveBundle.visualOptions.map((opt) => {
                    const isSel =
                      (customVisualByCat[activeEffectiveBundle.nom.id] ||
                        activeEffectiveBundle.defaultPlayerVisual) === opt.url;
                    return (
                      <button
                        key={opt.url}
                        type="button"
                        onClick={() => {
                          const catId = activeEffectiveBundle.nom.id;
                          setCustomVisualKindByCat((prev) => ({ ...prev, [catId]: 'image' }));
                          setCustomVisualByCat((prev) => ({ ...prev, [catId]: opt.url }));
                        }}
                        className={`px-2 py-1 rounded-lg text-[9px] font-bold border cursor-pointer ${
                          isSel
                            ? 'bg-[#c88b61]/25 border-[#c88b61] text-[#f3d999]'
                            : 'bg-zinc-950 border-white/10 text-zinc-400 hover:text-white'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => customFileInputRef.current?.click()}
                    className="px-2 py-1 rounded-lg text-[9px] font-bold border border-[#c88b61]/50 bg-[#c88b61]/15 text-[#f3d999] hover:bg-[#c88b61]/25 flex items-center gap-1 cursor-pointer"
                  >
                    <Upload size={10} /> Upload Clip / GIF / Photo
                  </button>
                  {customVisualByCat[activeEffectiveBundle.nom.id] && (
                    <button
                      type="button"
                      onClick={() => {
                        const catId = activeEffectiveBundle.nom.id;
                        setCustomVisualByCat((prev) => {
                          const next = { ...prev };
                          delete next[catId];
                          return next;
                        });
                        setCustomVisualKindByCat((prev) => {
                          const next = { ...prev };
                          delete next[catId];
                          return next;
                        });
                        setUseCustomVideoAudioByCat((prev) => {
                          const next = { ...prev };
                          delete next[catId];
                          return next;
                        });
                      }}
                      className="px-2 py-1 rounded-lg text-[9px] font-bold border border-white/10 bg-zinc-900 text-zinc-400 hover:text-white flex items-center gap-1 cursor-pointer"
                    >
                      <X size={10} /> Reset
                    </button>
                  )}
                  <input
                    ref={customFileInputRef}
                    type="file"
                    accept="image/*,video/mp4,video/webm,video/quicktime"
                    className="hidden"
                    onChange={handleCustomMediaUpload}
                  />
                </div>
                {customVisualKindByCat[activeEffectiveBundle.nom.id] === 'video' && (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <span className="text-[9px] text-emerald-300 font-semibold flex items-center gap-1">
                      <CheckCircle2 size={10} /> Custom Video Active
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const catId = activeEffectiveBundle.nom.id;
                        setUseCustomVideoAudioByCat((prev) => ({
                          ...prev,
                          [catId]: !prev[catId],
                        }));
                      }}
                      className={`px-2 py-0.5 rounded-md text-[9px] font-bold border cursor-pointer ${
                        useCustomVideoAudioByCat[activeEffectiveBundle.nom.id]
                          ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                          : 'bg-zinc-950 border-white/15 text-zinc-400 hover:text-white'
                      }`}
                    >
                      {useCustomVideoAudioByCat[activeEffectiveBundle.nom.id]
                        ? 'Clip Audio: ON'
                        : 'Use Video Clip Audio'}
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div className="pt-2.5 border-t border-white/10 grid grid-cols-1 gap-3">
              {/* Winner LIVE CAM Reaction Upload */}
              <div className="space-y-1.5">
                <label className="text-[9px] font-mono font-bold uppercase tracking-wider text-[#e8b68c] flex items-center gap-1.5">
                  <ImageIcon size={11} /> Winner LIVE CAM Reaction (Video, GIF, or Photo)
                </label>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => reactionFileInputRef.current?.click()}
                    className="px-2 py-1 rounded-lg text-[9px] font-bold border border-white/15 bg-zinc-900 text-zinc-200 hover:border-[#c88b61] flex items-center gap-1 cursor-pointer"
                  >
                    <Upload size={10} />{' '}
                    {reactionVisualUrl
                      ? `Replace LIVE CAM (${reactionVisualKind.toUpperCase()})`
                      : 'Upload Reaction Video / GIF'}
                  </button>
                  {reactionVisualUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        setReactionVisualUrl(null);
                        setReactionVisualKind('image');
                      }}
                      className="px-2 py-1 rounded-lg text-[9px] font-bold border border-white/10 bg-zinc-950 text-zinc-400 hover:text-white flex items-center gap-1 cursor-pointer"
                    >
                      <X size={10} /> Use Profile Pic
                    </button>
                  )}
                  <input
                    ref={reactionFileInputRef}
                    type="file"
                    accept="image/*,video/mp4,video/webm,video/quicktime"
                    className="hidden"
                    onChange={handleReactionMediaUpload}
                  />
                </div>
                <p className="text-[9px] text-zinc-400">
                  Plays inside the corner <span className="text-zinc-200">LIVE CAM</span> PiP box in preview &amp; export.
                </p>
              </div>

              {/* Presenter Voice-Over Configuration */}
              <div className="space-y-1.5">
                <label className="text-[9px] font-mono font-bold uppercase tracking-wider text-purple-300 flex items-center gap-1.5">
                  <Mic size={11} /> Broadcast Presenter Intro &amp; Announcer VO
                </label>
                <div className="flex flex-wrap items-center gap-1.5">
                  <input
                    type="text"
                    value={presenterName}
                    onChange={(e) => setPresenterName(e.target.value)}
                    placeholder="Presenter Name"
                    className="w-full h-8 px-2.5 rounded-lg bg-zinc-950 border border-white/15 text-xs text-white outline-none focus:border-purple-400"
                  />
                  {['The Recording Academy', 'Trevor Noah', 'Taylor Swift', 'Beyoncé'].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setPresenterName(preset)}
                      className={`px-2 py-1 rounded-md text-[9px] font-bold border cursor-pointer ${
                        presenterName === preset
                          ? 'bg-purple-500/20 border-purple-400 text-purple-200'
                          : 'bg-zinc-950 border-white/10 text-zinc-400 hover:text-white'
                      }`}
                    >
                      {preset === 'The Recording Academy' ? 'Academy' : preset}
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {speechVoices.length > 0 && (
                    <select
                      value={selectedVoiceUri}
                      onChange={(e) => setSelectedVoiceUri(e.target.value)}
                      className="h-8 px-2 rounded-lg bg-zinc-950 border border-white/15 text-[10px] text-zinc-200 outline-none max-w-[180px] truncate"
                    >
                      <option value="">Auto Announcer Voice</option>
                      {speechVoices
                        .filter((v) => v.lang.startsWith('en'))
                        .slice(0, 20)
                        .map((v) => (
                          <option key={v.voiceURI} value={v.voiceURI}>
                            {v.name}
                          </option>
                        ))}
                    </select>
                  )}
                  <button
                    type="button"
                    onClick={() => voAudioFileInputRef.current?.click()}
                    className="px-2 py-1 rounded-lg text-[9px] font-bold border border-white/15 bg-zinc-900 text-zinc-200 hover:border-purple-400 flex items-center gap-1 cursor-pointer"
                  >
                    <Upload size={10} />{' '}
                    {customVoAudioName ? `VO: ${customVoAudioName}` : 'Upload Custom VO'}
                  </button>
                  {customVoAudioUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        setCustomVoAudioUrl(null);
                        setCustomVoAudioName('');
                      }}
                      className="px-2 py-1 rounded-lg text-[9px] font-bold border border-white/10 bg-zinc-950 text-zinc-400 hover:text-white cursor-pointer"
                    >
                      <X size={10} />
                    </button>
                  )}
                  <input
                    ref={voAudioFileInputRef}
                    type="file"
                    accept="audio/*,.mp3,.wav,.m4a,.ogg"
                    className="hidden"
                    onChange={handleCustomVoAudioUpload}
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Download & Share Actions Row */}
        <div className="pt-2.5 border-t border-white/10 flex flex-col gap-2.5">
          {/* Category Picker (Select 1 Category First) */}
          {effectiveBundles.length > 1 && (
            <div className="flex items-center gap-2 bg-black/50 border border-white/15 rounded-xl px-3 py-1.5">
              <Film size={13} className="text-[#e8b68c] shrink-0" />
              <select
                value={downloadTargetIdx}
                disabled={isRecording || isPreparingExport}
                onChange={(e) => {
                  const nextIdx = Number(e.target.value);
                  setDownloadTargetIdx(nextIdx);
                  if (onSelectCategoryIndex) onSelectCategoryIndex(nextIdx);
                }}
                className="bg-transparent text-xs font-bold text-white outline-none cursor-pointer w-full truncate"
              >
                {effectiveBundles.map((c, idx) => (
                  <option key={c.nom.id} value={idx} className="bg-zinc-950 text-white">
                    {c.nom.isWinner ? `🏆 ${c.nom.category}` : c.nom.category}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Export Buttons: 1 Category Video, Winner Video (if won), Full Night Highlights, Post to X */}
          <div className="grid grid-cols-1 gap-2">
            <button
              type="button"
              onClick={() => startFullRecording({ mode: 'single' })}
              disabled={isRecording || isPreparingExport}
              className="w-full px-3 py-2.5 rounded-xl bg-gradient-to-r from-[#c88b61] via-[#ecc199] to-[#c88b61] text-black font-black text-[10px] uppercase tracking-wider flex items-center justify-center gap-1.5 hover:brightness-110 active:scale-95 transition-all disabled:opacity-50 cursor-pointer"
            >
              <Download size={13} />
              <span>Download 1 Category Video</span>
            </button>

            {activeEffectiveBundle.nom.isWinner && (
              <button
                type="button"
                onClick={() => startFullRecording({ mode: 'winner' })}
                disabled={isRecording || isPreparingExport}
                className="w-full px-3 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-300 text-black font-black text-[10px] uppercase tracking-wider flex items-center justify-center gap-1.5 hover:brightness-110 active:scale-95 transition-all disabled:opacity-50 cursor-pointer"
              >
                <Sparkles size={13} />
                <span>Download Winner Video</span>
              </button>
            )}

            {effectiveBundles.length > 1 && effectiveBundles.length <= 12 && (
              <button
                type="button"
                onClick={() => startFullRecording({ mode: 'full_night' })}
                disabled={isRecording || isPreparingExport}
                className="w-full px-3 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white font-black text-[10px] uppercase tracking-wider flex items-center justify-center gap-1.5 active:scale-95 transition-all disabled:opacity-50 cursor-pointer"
              >
                <Layers size={13} />
                <span>Full Night Highlights ({effectiveBundles.length})</span>
              </button>
            )}

            {onPostVideoTweet && (
              <button
                type="button"
                onClick={() =>
                  startFullRecording({
                    mode: activeEffectiveBundle.nom.isWinner && winnerRevealMode ? 'winner' : 'single',
                    postToX: true,
                  })
                }
                disabled={isRecording || isPreparingExport}
                className="w-full px-3 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-white font-black text-[10px] uppercase tracking-wider flex items-center justify-center gap-1.5 active:scale-95 transition-all disabled:opacity-50 cursor-pointer"
              >
                <Share2 size={13} />
                <span>Post Reel to X</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {statusMessage && (
        <div className="flex items-center justify-center gap-2 text-[11px] font-bold text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 rounded-xl py-2 px-3 text-center">
          <CheckCircle2 size={14} className="shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}
    </div>
  );
};
