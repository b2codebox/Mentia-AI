// Microphone capture with end-of-turn detection, for live voice mode.

export type TurnState = 'listening' | 'done' | 'nothing';

export interface TurnLimits {
  /** Quiet this long after speech ends the turn. Short enough to feel live, long enough for a thinking pause. */
  silenceMs: number;
  /** Give up if nobody speaks. */
  noSpeechMs: number;
  maxMs: number;
}

export const TURN_LIMITS: TurnLimits = { silenceMs: 1300, noSpeechMs: 12000, maxMs: 120000 };

/**
 * Decides when a spoken turn is over from loudness samples (RMS, 0–1). The
 * threshold follows the quietest level heard, so a noisy room does not read as
 * endless speech. Pure, so it can be tested without a microphone.
 */
export function createTurnDetector(startedAt: number, limits: TurnLimits = TURN_LIMITS) {
  let floor = 0.01;
  let loudSamples = 0;
  let lastLoud = startedAt;
  return {
    push(rms: number, now: number): TurnState {
      floor = Math.min(floor, Math.max(rms, 0.002));
      if (rms > Math.max(0.02, floor * 3)) {
        loudSamples++;
        lastLoud = now;
      }
      // A few samples, so a single click or cough is not a turn.
      const spoke = loudSamples >= 3;
      if (spoke && (now - lastLoud >= limits.silenceMs || now - startedAt >= limits.maxMs)) return 'done';
      if (!spoke && now - startedAt >= limits.noSpeechMs) return 'nothing';
      return 'listening';
    },
  };
}

export interface Recording {
  /** End the turn now and deliver the audio. */
  finish: () => void;
  /** Throw the audio away and release the microphone. */
  cancel: () => void;
}

const MIME_TYPES = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg;codecs=opus'];

/**
 * Records one turn. `onAudio` gets null when nothing was said. The microphone is
 * released as soon as the turn ends.
 */
export function recordTurn(
  onAudio: (audio: Blob | null) => void,
  onError: (message: string) => void,
  /** Loudness (RMS, 0–1), several times a second, for the on-screen animation. */
  onLevel?: (rms: number) => void,
  /** Raw samples as they arrive, for live captions. */
  onSamples?: (samples: Float32Array, sampleRate: number) => void,
): Recording {
  let cancelled = false;
  let stop: (() => void) | null = null;
  let finishEarly = false;

  (async () => {
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      onError('This browser cannot record audio. Voice mode needs HTTPS or localhost.');
      return;
    }
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    } catch {
      if (!cancelled) onError('Microphone blocked. Allow microphone access for this site, then try again.');
      return;
    }
    const release = () => stream.getTracks().forEach((t) => t.stop());
    if (cancelled) {
      release();
      return;
    }

    const mimeType = MIME_TYPES.find((t) => MediaRecorder.isTypeSupported(t));
    const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
    const chunks: Blob[] = [];
    const ctx = new AudioContext();
    void ctx.resume();
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 1024;
    const source = ctx.createMediaStreamSource(stream);
    source.connect(analyser);
    if (onSamples) {
      // Deprecated in favour of AudioWorklet, but needs no separate module file.
      const tap = ctx.createScriptProcessor(8192, 1, 1);
      const silent = ctx.createGain();
      silent.gain.value = 0;
      tap.onaudioprocess = (e) => {
        if (!cancelled) onSamples(e.inputBuffer.getChannelData(0), ctx.sampleRate);
      };
      // It only runs when connected to an output; the gain keeps the mic off the speakers.
      source.connect(tap);
      tap.connect(silent);
      silent.connect(ctx.destination);
    }
    const samples = new Float32Array(analyser.fftSize);
    const detector = createTurnDetector(Date.now());
    let heard = true;

    const timer = window.setInterval(() => {
      analyser.getFloatTimeDomainData(samples);
      const rms = Math.sqrt(samples.reduce((sum, s) => sum + s * s, 0) / samples.length);
      onLevel?.(rms);
      const state = detector.push(rms, Date.now());
      if (state === 'listening') return;
      heard = state === 'done';
      stop?.();
    }, 100);

    stop = () => {
      stop = null;
      window.clearInterval(timer);
      if (recorder.state !== 'inactive') recorder.stop();
    };

    recorder.ondataavailable = (e) => {
      if (e.data.size) chunks.push(e.data);
    };
    recorder.onstop = () => {
      release();
      void ctx.close();
      if (!cancelled) onAudio(heard && chunks.length ? new Blob(chunks, { type: recorder.mimeType }) : null);
    };
    recorder.start();
    if (finishEarly) stop();
  })().catch(() => {
    if (!cancelled) onError('Could not start recording.');
  });

  return {
    finish: () => {
      if (stop) stop();
      else finishEarly = true;
    },
    cancel: () => {
      cancelled = true;
      stop?.();
    },
  };
}
