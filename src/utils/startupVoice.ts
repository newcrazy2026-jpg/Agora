const GREETING_SESSION_KEY = 'agora_hey_queen_played_v1';
let greetingStartedInMemory = false;

const PREFERRED_VOICE_NAMES = [
  'Samantha',
  'Victoria',
  'Karen',
  'Tessa',
  'Moira',
  'Aria',
  'Zira',
  'Jenny',
  'Allison',
  'Ava',
  'Susan',
  'Google US English',
  'Google UK English Female',
];

function hasAlreadyPlayed(): boolean {
  if (greetingStartedInMemory) return true;
  try {
    return sessionStorage.getItem(GREETING_SESSION_KEY) === '1';
  } catch {
    return false;
  }
}

function markAsPlayed(): void {
  greetingStartedInMemory = true;
  try {
    sessionStorage.setItem(GREETING_SESSION_KEY, '1');
  } catch {
    // Ignore storage errors (e.g. private browsing)
  }
}

function pickExpressiveVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
  if (!voices.length) return null;
  for (const preferred of PREFERRED_VOICE_NAMES) {
    const match = voices.find((v) => v.name.toLowerCase().includes(preferred.toLowerCase()));
    if (match) return match;
  }
  const enUs = voices.find((v) => /^en-US$/i.test(v.lang));
  if (enUs) return enUs;
  const anyEn = voices.find((v) => /^en/i.test(v.lang));
  if (anyEn) return anyEn;
  return voices[0] || null;
}

/**
 * Plays a one-time expressive built-in browser voice greeting ("HEY QUEEN!")
 * when the app opens (or on the user's very first tap/click/key if autoplay is blocked),
 * then cleanly shuts off for the rest of the session.
 */
export function initStartupVoiceGreeting(): () => void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window) || typeof SpeechSynthesisUtterance === 'undefined') {
    return () => {};
  }
  if (hasAlreadyPlayed()) {
    return () => {};
  }

  const synth = window.speechSynthesis;
  let disposed = false;
  let started = false;
  let listenersAttached = false;
  let checkTimer: number | null = null;
  let voicesListener: (() => void) | null = null;

  const cleanup = () => {
    if (checkTimer !== null) {
      window.clearTimeout(checkTimer);
      checkTimer = null;
    }
    if (listenersAttached) {
      window.removeEventListener('pointerdown', handleFirstInteraction, true);
      window.removeEventListener('touchstart', handleFirstInteraction, true);
      window.removeEventListener('click', handleFirstInteraction, true);
      window.removeEventListener('keydown', handleFirstInteraction, true);
      listenersAttached = false;
    }
    if (voicesListener && typeof synth.removeEventListener === 'function') {
      synth.removeEventListener('voiceschanged', voicesListener);
      voicesListener = null;
    }
  };

  const speakNow = (fromGesture: boolean) => {
    if (disposed || started || hasAlreadyPlayed()) {
      cleanup();
      return;
    }

    try {
      const voices = synth.getVoices ? synth.getVoices() : [];
      const utterance = new SpeechSynthesisUtterance('HEY QUEEN!');
      const chosen = pickExpressiveVoice(voices);
      if (chosen) {
        utterance.voice = chosen;
        utterance.lang = chosen.lang;
      } else {
        utterance.lang = 'en-US';
      }
      utterance.pitch = 1.38;
      utterance.rate = 1.06;
      utterance.volume = 1.0;

      utterance.onstart = () => {
        started = true;
        markAsPlayed();
        cleanup();
      };
      utterance.onend = () => {
        markAsPlayed();
        cleanup();
      };
      utterance.onerror = () => {
        if (fromGesture) {
          // Avoid looping if synthesis itself fails on this device
          markAsPlayed();
          cleanup();
        }
      };

      if (fromGesture) {
        // Guard immediately so pointerdown/touchstart/click from the same tap cannot double-trigger
        started = true;
        markAsPlayed();
        cleanup();
      }

      try {
        synth.cancel();
      } catch {}
      synth.speak(utterance);

      // If browser silently blocked autoplay without firing onstart, wait for first user gesture
      if (!fromGesture) {
        if (checkTimer !== null) window.clearTimeout(checkTimer);
        checkTimer = window.setTimeout(() => {
          if (!started && !disposed && !hasAlreadyPlayed()) {
            try {
              synth.cancel();
            } catch {}
            attachInteractionListeners();
          }
        }, 450);
      }
    } catch {
      if (fromGesture) {
        markAsPlayed();
        cleanup();
      } else {
        attachInteractionListeners();
      }
    }
  };

  const handleFirstInteraction = () => {
    if (disposed || started || hasAlreadyPlayed()) {
      cleanup();
      return;
    }
    speakNow(true);
  };

  const attachInteractionListeners = () => {
    if (disposed || started || listenersAttached || hasAlreadyPlayed()) return;
    listenersAttached = true;
    window.addEventListener('pointerdown', handleFirstInteraction, { capture: true, passive: true });
    window.addEventListener('touchstart', handleFirstInteraction, { capture: true, passive: true });
    window.addEventListener('click', handleFirstInteraction, { capture: true, passive: true });
    window.addEventListener('keydown', handleFirstInteraction, { capture: true, passive: true });
  };

  // Trigger immediately if voices are ready; otherwise attach interaction listener and wait briefly for voices
  const initialVoices = synth.getVoices ? synth.getVoices() : [];
  if (initialVoices.length > 0) {
    speakNow(false);
  } else {
    attachInteractionListeners();
    if (typeof synth.addEventListener === 'function') {
      voicesListener = () => {
        if (!started && !disposed && !hasAlreadyPlayed()) {
          speakNow(false);
        }
      };
      synth.addEventListener('voiceschanged', voicesListener);
    }
    checkTimer = window.setTimeout(() => {
      if (!started && !disposed && !hasAlreadyPlayed()) {
        speakNow(false);
      }
    }, 600);
  }

  return () => {
    disposed = true;
    cleanup();
  };
}
