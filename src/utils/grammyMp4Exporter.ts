import { ArrayBufferTarget, Muxer } from 'mp4-muxer';
import { computeBufferLoudnessGain } from './chartAudioUtils';

export interface ExportNomineeAudioSpec {
  isPlayer: boolean;
  audioBuffer: AudioBuffer | null;
  startOffsetSec: number;
  durationSec?: number;
  hasDirectAudio?: boolean;
}

export interface ExportSegmentSpec {
  bundleIdx: number;
  durationSec: number;
  includeWinner: boolean;
  introEndSec: number;
  nomineeSpanSec: number;
  winnerBurstDurationSec: number;
  playerBuffer: AudioBuffer | null;
  presenterVoEnabled?: boolean;
  presenterVoBuffer?: AudioBuffer | null;
  nominees: ExportNomineeAudioSpec[];
}

function getSegmentTimelineSpecs(seg: ExportSegmentSpec) {
  let cursor = seg.introEndSec;
  const windows = seg.nominees.map((nom) => {
    const durationSec = nom.durationSec ?? seg.nomineeSpanSec;
    const startSec = cursor;
    const endSec = cursor + durationSec;
    cursor = endSec;
    return { nom, startSec, endSec, durationSec };
  });
  return {
    windows,
    nomineesEndOffsetSec: cursor,
  };
}

export interface WebCodecsMp4Config {
  videoCodec: string;
  audioCodec: string;
  sampleRate: number;
  width: number;
  height: number;
  bitrate: number;
}

function getBitrateForResolution(w: number, h: number): number {
  const pixels = w * h;
  if (pixels >= 3840 * 2160) return 20_000_000;
  if (pixels >= 2560 * 1440) return 12_000_000;
  if (pixels >= 1920 * 1080) return 8_000_000;
  return 4_000_000;
}

/**
 * Checks if WebCodecs VideoEncoder (H.264 Baseline/Main/High up to Level 5.2 for 4K) + AudioEncoder (AAC-LC)
 * are supported by the current browser for crisp 4K MP4 output.
 */
export async function detectWebCodecsMp4Config(
  width: number,
  height: number
): Promise<WebCodecsMp4Config | null> {
  if (
    typeof VideoEncoder === 'undefined' ||
    typeof AudioEncoder === 'undefined' ||
    typeof VideoFrame === 'undefined' ||
    typeof AudioData === 'undefined' ||
    typeof OfflineAudioContext === 'undefined'
  ) {
    return null;
  }

  const isVertical = height > width;
  const resolutionTiers: Array<[number, number]> =
    Math.max(width, height) >= 3840
      ? isVertical
        ? [
            [2160, 3840],
            [1440, 2560],
            [1080, 1920],
            [720, 1280],
          ]
        : [
            [3840, 2160],
            [2560, 1440],
            [1920, 1080],
            [1280, 720],
          ]
      : [[width, height]];

  // Level 5.1 / 5.2 profiles first for 4K (3840x2160 / 2160x3840), then 4.2 / 4.0 / 3.1 fallbacks
  const videoCandidates = [
    'avc1.640033',
    'avc1.640034',
    'avc1.4d0033',
    'avc1.4d0034',
    'avc1.420033',
    'avc1.42E033',
    'avc1.420034',
    'avc1.64002a',
    'avc1.4d002a',
    'avc1.640028',
    'avc1.4d0028',
    'avc1.420028',
    'avc1.42001f',
    'avc1.42E01F',
    'avc1.420020',
  ];

  let videoCodec: string | null = null;
  let chosenW = width;
  let chosenH = height;
  let chosenBitrate = getBitrateForResolution(width, height);

  outer: for (const [tw, th] of resolutionTiers) {
    const br = getBitrateForResolution(tw, th);
    for (const codec of videoCandidates) {
      try {
        const support = await VideoEncoder.isConfigSupported({
          codec,
          width: tw,
          height: th,
          bitrate: br,
          framerate: 30,
          avc: { format: 'avc' },
        });
        if (support.supported) {
          videoCodec = codec;
          chosenW = tw;
          chosenH = th;
          chosenBitrate = br;
          break outer;
        }
      } catch {
        // Try next profile
      }
    }
  }
  if (!videoCodec) return null;

  let audioCodec: string | null = null;
  let chosenSampleRate = 48000;
  for (const sr of [48000, 44100]) {
    try {
      const support = await AudioEncoder.isConfigSupported({
        codec: 'mp4a.40.2',
        sampleRate: sr,
        numberOfChannels: 2,
        bitrate: 192_000,
      });
      if (support.supported) {
        audioCodec = 'mp4a.40.2';
        chosenSampleRate = sr;
        break;
      }
    } catch {
      // Try next sample rate
    }
  }
  if (!audioCodec) return null;

  return {
    videoCodec,
    audioCodec,
    sampleRate: chosenSampleRate,
    width: chosenW,
    height: chosenH,
    bitrate: chosenBitrate,
  };
}

function scheduleSynthPadRange(
  ctx: OfflineAudioContext,
  dest: AudioNode,
  startSec: number,
  endSec: number
) {
  const chords = [
    [261.63, 329.63, 392.0, 493.88],
    [220.0, 261.63, 329.63, 392.0],
    [174.61, 220.0, 261.63, 329.63],
    [196.0, 246.94, 293.66, 349.23],
  ];

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(800, startSec);
  filter.connect(dest);

  let step = 0;
  for (let t = startSec; t < endSec; t += 0.9) {
    const chord = chords[step % chords.length];
    const sliceEnd = Math.min(endSec, t + 0.92);
    chord.forEach((freq) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0005, t);
      gain.gain.linearRampToValueAtTime(0.035, Math.min(sliceEnd, t + 0.1));
      gain.gain.exponentialRampToValueAtTime(0.0001, Math.max(t + 0.12, sliceEnd));
      osc.connect(gain);
      gain.connect(filter);
      osc.start(t);
      osc.stop(sliceEnd + 0.02);
    });
    step++;
  }
}

function scheduleOfflineApplause(
  ctx: OfflineAudioContext,
  dest: AudioNode,
  startSec: number,
  durationSec: number,
  peakGain: number
) {
  const sr = ctx.sampleRate;
  const frameCount = Math.max(1, Math.floor(sr * durationSec));
  const noiseBuf = ctx.createBuffer(1, frameCount, sr);
  const data = noiseBuf.getChannelData(0);

  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  for (let i = 0; i < frameCount; i++) {
    const white = Math.random() * 2 - 1;
    b0 = 0.997 * b0 + white * 0.029;
    b1 = 0.985 * b1 + white * 0.032;
    b2 = 0.95 * b2 + white * 0.048;
    const clapRipple = 0.72 + 0.28 * Math.sin(i / (sr * 0.045));
    data[i] = (b0 + b1 + b2 + white * 0.08) * 1.6 * clapRipple;
  }

  const src = ctx.createBufferSource();
  src.buffer = noiseBuf;

  const bandpass = ctx.createBiquadFilter();
  bandpass.type = 'bandpass';
  bandpass.frequency.setValueAtTime(1150, startSec);
  bandpass.Q.setValueAtTime(0.65, startSec);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.001, startSec);
  gain.gain.linearRampToValueAtTime(peakGain, startSec + durationSec * 0.28);
  gain.gain.exponentialRampToValueAtTime(0.001, startSec + durationSec);

  src.connect(bandpass);
  bandpass.connect(gain);
  gain.connect(dest);
  src.start(startSec);
  src.stop(startSec + durationSec + 0.05);
}

function scheduleOfflineHeartbeatDrumroll(
  ctx: OfflineAudioContext,
  dest: AudioNode,
  startSec: number,
  durationSec: number = 1.1
) {
  const beats = [
    { offset: 0.04, fStart: 88, fEnd: 36, peak: 0.42, len: 0.22 },
    { offset: 0.24, fStart: 108, fEnd: 40, peak: 0.56, len: 0.26 },
    { offset: Math.max(0.48, durationSec * 0.52), fStart: 92, fEnd: 36, peak: 0.48, len: 0.22 },
    { offset: Math.max(0.68, durationSec * 0.72), fStart: 118, fEnd: 42, peak: 0.66, len: 0.3 },
  ];

  beats.forEach((b) => {
    const t0 = startSec + b.offset;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(b.fStart, t0);
    osc.frequency.exponentialRampToValueAtTime(b.fEnd, t0 + b.len * 0.75);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(240, t0);

    gain.gain.setValueAtTime(0.001, t0);
    gain.gain.linearRampToValueAtTime(b.peak, t0 + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + b.len);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    osc.start(t0);
    osc.stop(t0 + b.len + 0.04);
  });

  const sr = ctx.sampleRate;
  const rollLen = Math.max(1, Math.floor(sr * (durationSec + 0.25)));
  const rollBuf = ctx.createBuffer(1, rollLen, sr);
  const rollData = rollBuf.getChannelData(0);
  for (let i = 0; i < rollLen; i++) {
    const progress = i / rollLen;
    const rollPulse = 0.55 + 0.45 * Math.sin((i / sr) * Math.PI * 38);
    rollData[i] = (Math.random() * 2 - 1) * rollPulse * Math.min(1, 0.25 + progress * 0.95);
  }

  const rollSrc = ctx.createBufferSource();
  rollSrc.buffer = rollBuf;

  const rollFilter = ctx.createBiquadFilter();
  rollFilter.type = 'bandpass';
  rollFilter.frequency.setValueAtTime(220, startSec);
  rollFilter.frequency.exponentialRampToValueAtTime(1400, startSec + durationSec);
  rollFilter.Q.setValueAtTime(1.1, startSec);

  const rollGain = ctx.createGain();
  rollGain.gain.setValueAtTime(0.008, startSec);
  rollGain.gain.exponentialRampToValueAtTime(0.24, startSec + durationSec * 0.95);
  rollGain.gain.exponentialRampToValueAtTime(0.001, startSec + durationSec + 0.24);

  rollSrc.connect(rollFilter);
  rollFilter.connect(rollGain);
  rollGain.connect(dest);
  rollSrc.start(startSec);
  rollSrc.stop(startSec + durationSec + 0.26);
}

function scheduleOfflinePresenterChime(
  ctx: OfflineAudioContext,
  dest: AudioNode,
  startSec: number
) {
  const notes = [
    { freq: 523.25, delay: 0.0, dur: 0.65, peak: 0.075 },
    { freq: 659.25, delay: 0.11, dur: 0.72, peak: 0.085 },
    { freq: 783.99, delay: 0.22, dur: 0.95, peak: 0.095 },
    { freq: 1046.5, delay: 0.34, dur: 1.15, peak: 0.075 },
  ];
  notes.forEach((n) => {
    const t0 = startSec + n.delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(n.freq, t0);
    gain.gain.setValueAtTime(0.0005, t0);
    gain.gain.linearRampToValueAtTime(n.peak, t0 + 0.035);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + n.dur);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(t0);
    osc.stop(t0 + n.dur + 0.04);
  });
}

function buildOfflineEqualPowerCurve(
  fadeIn: boolean,
  targetGain: number,
  steps: number = 32
): Float32Array {
  const curve = new Float32Array(steps);
  for (let i = 0; i < steps; i++) {
    const p = i / (steps - 1);
    const amp = fadeIn ? Math.sin(p * Math.PI * 0.5) : Math.cos(p * Math.PI * 0.5);
    curve[i] = Math.max(0.0001, amp * targetGain);
  }
  return curve;
}

function scheduleAudioBufferSlice(
  ctx: OfflineAudioContext,
  dest: AudioNode,
  buffer: AudioBuffer | null,
  whenSec: number,
  durationSec: number,
  startOffsetSec: number = 0,
  fadeInSec: number = 0.04,
  fadeOutSec: number = 0.04
) {
  if (!buffer || durationSec <= 0.02) {
    scheduleSynthPadRange(ctx, dest, whenSec, whenSec + durationSec);
    return;
  }

  const targetGain = computeBufferLoudnessGain(buffer);
  const fIn = Math.min(durationSec * 0.45, Math.max(0.02, fadeInSec));
  const fOut = Math.min(durationSec * 0.45, Math.max(0.02, fadeOutSec));

  const sliceGain = ctx.createGain();
  sliceGain.gain.setValueAtTime(0.0001, whenSec);

  try {
    sliceGain.gain.setValueCurveAtTime(
      buildOfflineEqualPowerCurve(true, targetGain, 24),
      whenSec,
      fIn
    );
    const holdEnd = Math.max(whenSec + fIn, whenSec + durationSec - fOut);
    sliceGain.gain.setValueAtTime(targetGain, holdEnd);
    sliceGain.gain.setValueCurveAtTime(
      buildOfflineEqualPowerCurve(false, targetGain, 24),
      holdEnd,
      fOut
    );
  } catch {
    sliceGain.gain.linearRampToValueAtTime(targetGain, whenSec + fIn);
    sliceGain.gain.setValueAtTime(targetGain, Math.max(whenSec + fIn, whenSec + durationSec - fOut));
    sliceGain.gain.linearRampToValueAtTime(0.0001, whenSec + durationSec);
  }

  sliceGain.connect(dest);

  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.loop = true;
  const safeOffset = buffer.duration > 0 ? startOffsetSec % buffer.duration : 0;
  src.connect(sliceGain);
  src.start(whenSec, safeOffset);
  src.stop(whenSec + durationSec + 0.03);
}

async function renderOfflineGrammyMix(
  segments: ExportSegmentSpec[],
  totalDurationSec: number,
  sampleRate: number,
  audioMode: 'player' | 'medley'
): Promise<AudioBuffer> {
  const totalSamples = Math.max(sampleRate, Math.ceil(totalDurationSec * sampleRate));
  const offCtx = new OfflineAudioContext(2, totalSamples, sampleRate);

  const master = offCtx.createGain();
  master.gain.setValueAtTime(0.92, 0);
  master.gain.setValueAtTime(0.92, Math.max(0, totalDurationSec - 0.08));
  master.gain.linearRampToValueAtTime(0.001, totalDurationSec);
  master.connect(offCtx.destination);

  const MEDLEY_XFADE = 0.35;
  let segStart = 0;

  for (const seg of segments) {
    const segEnd = segStart + seg.durationSec;
    const timeline = getSegmentTimelineSpecs(seg);
    const nomineesEnd = segStart + timeline.nomineesEndOffsetSec;

    const musicGain = offCtx.createGain();
    musicGain.gain.setValueAtTime(0.15, segStart);
    musicGain.gain.linearRampToValueAtTime(1.0, segStart + 0.5);
    musicGain.connect(master);

    if (seg.presenterVoEnabled) {
      scheduleOfflinePresenterChime(offCtx, master, segStart + 0.12);
      if (seg.presenterVoBuffer) {
        const voDur = Math.min(Math.max(0.5, seg.introEndSec - 0.25), seg.presenterVoBuffer.duration);
        const voStart = segStart + 0.22;
        const voSrc = offCtx.createBufferSource();
        voSrc.buffer = seg.presenterVoBuffer;
        const voGain = offCtx.createGain();
        voGain.gain.setValueAtTime(Math.min(1.6, computeBufferLoudnessGain(seg.presenterVoBuffer)), voStart);
        voSrc.connect(voGain);
        voGain.connect(master);
        voSrc.start(voStart);
        voSrc.stop(voStart + voDur + 0.02);

        // Duck music smoothly under spoken Presenter VO
        musicGain.gain.setValueAtTime(0.42, voStart);
        musicGain.gain.setValueAtTime(0.42, voStart + voDur);
        musicGain.gain.linearRampToValueAtTime(1.0, Math.min(segEnd, voStart + voDur + 0.35));
      }
    }

    if (audioMode === 'player') {
      const hasVideoOverride = timeline.windows.some((w) => w.nom.hasDirectAudio && w.nom.audioBuffer);
      if (!hasVideoOverride) {
        scheduleAudioBufferSlice(offCtx, musicGain, seg.playerBuffer, segStart, seg.durationSec, 0, 0.25, 0.15);
      } else {
        // Play bed track cleanly everywhere except video nominee cards with direct audio, crossfading 0.35s smoothly
        let bedCursor = segStart;
        for (const w of timeline.windows) {
          const wStart = segStart + w.startSec;
          const wEnd = segStart + w.endSec;
          if (w.nom.hasDirectAudio && w.nom.audioBuffer) {
            const bedEnd = Math.min(segEnd, wStart + MEDLEY_XFADE * 0.5);
            if (bedEnd > bedCursor + 0.04) {
              scheduleAudioBufferSlice(
                offCtx,
                musicGain,
                seg.playerBuffer,
                bedCursor,
                bedEnd - bedCursor,
                0,
                bedCursor === segStart ? 0.25 : MEDLEY_XFADE,
                MEDLEY_XFADE
              );
            }
            const clipStart = Math.max(segStart, wStart - MEDLEY_XFADE * 0.5);
            const clipEnd = Math.min(segEnd, wEnd + MEDLEY_XFADE * 0.5);
            scheduleAudioBufferSlice(
              offCtx,
              musicGain,
              w.nom.audioBuffer,
              clipStart,
              clipEnd - clipStart,
              w.nom.startOffsetSec,
              MEDLEY_XFADE,
              MEDLEY_XFADE
            );
            bedCursor = Math.max(segStart, wEnd - MEDLEY_XFADE * 0.5);
          }
        }
        if (segEnd > bedCursor + 0.04) {
          scheduleAudioBufferSlice(
            offCtx,
            musicGain,
            seg.playerBuffer,
            bedCursor,
            segEnd - bedCursor,
            0,
            MEDLEY_XFADE,
            0.15
          );
        }
      }
    } else {
      // Intro plays player's song, crossfading 0.35s into nominee #0
      const introHasNext = timeline.windows.length > 0;
      const introDur = seg.introEndSec + (introHasNext ? MEDLEY_XFADE * 0.5 : 0);
      scheduleAudioBufferSlice(
        offCtx,
        musicGain,
        seg.playerBuffer,
        segStart,
        introDur,
        0,
        0.25,
        introHasNext ? MEDLEY_XFADE : 0.15
      );

      // Each nominee plays with true 0.35s overlapping equal-power crossfades & RMS/peak loudness normalization
      timeline.windows.forEach((w) => {
        const nomStart = Math.max(segStart, segStart + w.startSec - MEDLEY_XFADE * 0.5);
        const nomEnd = Math.min(segEnd, segStart + w.endSec + MEDLEY_XFADE * 0.5);
        const buf = w.nom.audioBuffer || seg.playerBuffer;
        scheduleAudioBufferSlice(
          offCtx,
          musicGain,
          buf,
          nomStart,
          Math.max(0.1, nomEnd - nomStart),
          w.nom.isPlayer ? 0 : w.nom.startOffsetSec,
          MEDLEY_XFADE,
          MEDLEY_XFADE
        );
      });

      // Tail plays player's song, crossfading 0.35s from final nominee
      const tailStart = Math.max(segStart, nomineesEnd - MEDLEY_XFADE * 0.5);
      const tailDur = Math.max(0, segEnd - tailStart);
      if (tailDur > 0.04) {
        scheduleAudioBufferSlice(
          offCtx,
          musicGain,
          seg.playerBuffer,
          tailStart,
          tailDur,
          0,
          MEDLEY_XFADE,
          0.15
        );
      }
    }

    // Applause & song level swell when player nominee enters
    timeline.windows.forEach((w) => {
      if (!w.nom.isPlayer) return;
      const nomStart = segStart + w.startSec;
      const nomEnd = segStart + w.endSec;
      scheduleOfflineApplause(offCtx, master, nomStart, 2.2, 0.22);
      musicGain.gain.setValueAtTime(1.0, nomStart);
      musicGain.gain.linearRampToValueAtTime(1.22, nomStart + 0.25);
      musicGain.gain.setValueAtTime(1.22, nomEnd);
      musicGain.gain.linearRampToValueAtTime(0.95, Math.min(segEnd, nomEnd + 0.25));
    });

    // Winner Cut SFX timeline (Anticipation -> Heartbeat Tension Dim -> Golden Burst Roar)
    if (seg.includeWinner) {
      const wb = seg.winnerBurstDurationSec;
      const act1Start = nomineesEnd;
      const act2Start = nomineesEnd + 0.28 * wb;
      const act3Start = nomineesEnd + 0.48 * wb;

      // Act 1
      scheduleOfflineApplause(offCtx, master, act1Start, 1.35, 0.16);
      musicGain.gain.setValueAtTime(1.0, act1Start);
      musicGain.gain.linearRampToValueAtTime(0.7, act1Start + 0.2);

      // Act 2: 1s tension dim + heartbeat drumroll
      musicGain.gain.setValueAtTime(0.7, act2Start);
      musicGain.gain.linearRampToValueAtTime(0.28, act2Start + 0.18);
      scheduleOfflineHeartbeatDrumroll(offCtx, master, act2Start, Math.max(0.9, act3Start - act2Start + 0.05));

      // Act 3: Golden Winner Prism Roar
      musicGain.gain.setValueAtTime(0.28, act3Start);
      musicGain.gain.linearRampToValueAtTime(1.25, act3Start + 0.22);
      scheduleOfflineApplause(offCtx, master, act3Start, Math.min(3.4, segEnd - act3Start + 0.2), 0.34);
    }

    segStart = segEnd;
  }

  return await offCtx.startRendering();
}

/**
 * Exports a 100% standards-compliant progressive H.264 + AAC-LC .mp4 (fastStart: 'in-memory')
 * designed for Twitter / X mobile apps, DMs, iOS, Android, and desktop web uploaders.
 */
export async function exportGrammyMp4WithWebCodecs(params: {
  sourceCanvas: HTMLCanvasElement;
  config: WebCodecsMp4Config;
  segments: ExportSegmentSpec[];
  audioMode: 'player' | 'medley';
  prepareFrameAt?: (bundleIdx: number, localTimeSec: number) => Promise<void>;
  renderFrameAt: (bundleIdx: number, localTimeSec: number, includeWinner: boolean, beatEnergy: number) => void;
  onProgress?: (pct: number) => void;
}): Promise<Blob> {
  const { sourceCanvas, config, segments, audioMode, prepareFrameAt, renderFrameAt, onProgress } = params;
  const { width, height, sampleRate, videoCodec, audioCodec, bitrate } = config;
  const fps = 30;
  const frameDurationUs = Math.round(1_000_000 / fps);
  const totalDurationSec = segments.reduce((acc, s) => acc + s.durationSec, 0);
  const totalFrames = Math.max(1, Math.ceil(totalDurationSec * fps));

  // Scratch canvas only when fallback scaling is required
  const needsScale = sourceCanvas.width !== width || sourceCanvas.height !== height;
  const encodeCanvas = needsScale ? document.createElement('canvas') : sourceCanvas;
  if (needsScale) {
    encodeCanvas.width = width;
    encodeCanvas.height = height;
  }
  const encodeCtx = needsScale ? encodeCanvas.getContext('2d') : null;
  if (encodeCtx) {
    encodeCtx.imageSmoothingEnabled = true;
    encodeCtx.imageSmoothingQuality = 'high';
  }

  onProgress?.(5);
  const renderedAudio = await renderOfflineGrammyMix(segments, totalDurationSec, sampleRate, audioMode);
  onProgress?.(15);

  const muxer = new Muxer({
    target: new ArrayBufferTarget(),
    video: {
      codec: 'avc',
      width,
      height,
      frameRate: fps,
    },
    audio: {
      codec: 'aac',
      numberOfChannels: 2,
      sampleRate,
    },
    fastStart: 'in-memory',
    firstTimestampBehavior: 'offset',
  });

  let encoderFailure: any = null;

  const videoEncoder = new VideoEncoder({
    output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
    error: (e) => {
      encoderFailure = e;
    },
  });

  const audioEncoder = new AudioEncoder({
    output: (chunk, meta) => muxer.addAudioChunk(chunk, meta),
    error: (e) => {
      encoderFailure = e;
    },
  });

  videoEncoder.configure({
    codec: videoCodec,
    width,
    height,
    bitrate: bitrate || getBitrateForResolution(width, height),
    framerate: fps,
    avc: { format: 'avc' },
  });

  audioEncoder.configure({
    codec: audioCodec,
    numberOfChannels: 2,
    sampleRate,
    bitrate: 192_000,
  });

  // Encode stereo PCM audio in 1024-sample AAC frames
  const left = renderedAudio.getChannelData(0);
  const right = renderedAudio.getChannelData(1);
  const totalAudioSamples = Math.min(renderedAudio.length, Math.ceil(totalDurationSec * sampleRate));
  const chunkSize = 1024;

  for (let offset = 0; offset < totalAudioSamples; offset += chunkSize) {
    if (encoderFailure) throw encoderFailure;
    const nFrames = Math.min(chunkSize, totalAudioSamples - offset);
    const planar = new Float32Array(nFrames * 2);
    planar.set(left.subarray(offset, offset + nFrames), 0);
    planar.set(right.subarray(offset, offset + nFrames), nFrames);

    const audioData = new AudioData({
      format: 'f32-planar',
      sampleRate,
      numberOfFrames: nFrames,
      numberOfChannels: 2,
      timestamp: Math.round((offset / sampleRate) * 1_000_000),
      data: planar,
    });
    audioEncoder.encode(audioData);
    audioData.close();

    if (audioEncoder.encodeQueueSize > 24) {
      await new Promise((r) => setTimeout(r, 0));
    }
  }

  onProgress?.(25);

  // Compute segment lookup helper & RMS energy helper for beat-synced rim glow
  const getEnergyAtTime = (tSec: number): number => {
    const centerSample = Math.floor(tSec * sampleRate);
    const win = 512;
    const start = Math.max(0, centerSample - win);
    const end = Math.min(left.length, centerSample + win);
    if (end <= start) return 0;
    let sumSq = 0;
    for (let i = start; i < end; i += 4) {
      const s = (left[i] + right[i]) * 0.5;
      sumSq += s * s;
    }
    const rms = Math.sqrt(sumSq / Math.max(1, (end - start) / 4));
    return Math.min(1, rms * 2.4);
  };

  for (let frameIdx = 0; frameIdx < totalFrames; frameIdx++) {
    if (encoderFailure) throw encoderFailure;
    const globalT = Math.min(totalDurationSec, frameIdx / fps);

    // Map globalT -> (segment, localTime)
    let accum = 0;
    let activeSeg = segments[segments.length - 1];
    let localT = 0;
    for (const seg of segments) {
      if (globalT < accum + seg.durationSec || seg === segments[segments.length - 1]) {
        activeSeg = seg;
        localT = Math.min(seg.durationSec, Math.max(0, globalT - accum));
        break;
      }
      accum += seg.durationSec;
    }

    const energy = getEnergyAtTime(globalT);
    if (prepareFrameAt) {
      await prepareFrameAt(activeSeg.bundleIdx, localT);
    }
    renderFrameAt(activeSeg.bundleIdx, localT, activeSeg.includeWinner, energy);

    if (needsScale && encodeCtx) {
      encodeCtx.clearRect(0, 0, width, height);
      encodeCtx.drawImage(sourceCanvas, 0, 0, width, height);
    }

    const vf = new VideoFrame(encodeCanvas, {
      timestamp: frameIdx * frameDurationUs,
      duration: frameDurationUs,
    });
    videoEncoder.encode(vf, { keyFrame: frameIdx % fps === 0 });
    vf.close();

    // Yield periodically to keep encodeQueueSize bounded & UI progress smooth
    if (videoEncoder.encodeQueueSize > 8 || frameIdx % 10 === 0) {
      while (videoEncoder.encodeQueueSize > 8) {
        await new Promise((r) => setTimeout(r, 4));
      }
      if (frameIdx % 10 === 0) {
        const pct = 25 + Math.round((frameIdx / totalFrames) * 70);
        onProgress?.(Math.min(95, pct));
        await new Promise((r) => setTimeout(r, 0));
      }
    }
  }

  onProgress?.(96);
  await videoEncoder.flush();
  await audioEncoder.flush();
  if (encoderFailure) throw encoderFailure;

  videoEncoder.close();
  audioEncoder.close();
  muxer.finalize();

  onProgress?.(100);
  return new Blob([muxer.target.buffer], { type: 'video/mp4' });
}
