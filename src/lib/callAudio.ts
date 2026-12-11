// Microphone in and agent speech out, for a live call.

import { levelOf, type LevelSource } from './voiceGlow';

export interface CallAudio {
  /** Queue a piece of the agent's speech. */
  play: (samples: Float32Array, sampleRate: number) => void;
  /** Drop everything still queued: the person started talking. */
  silence: () => void;
  stopMic: () => void;
  close: () => void;
  /** Loudness of the agent's speech as it plays (RMS, 0–1), for the glow. */
  voiceLevel: LevelSource;
}

interface CallAudioHandlers {
  onSamples: (samples: Float32Array, sampleRate: number) => void;
  /** Loudness of the microphone (RMS, 0–1), for the on-screen animation. */
  onLevel: (rms: number) => void;
  onPlaying: (playing: boolean) => void;
}

/** Rejects with a readable message if the microphone cannot be used. */
export async function openCallAudio({ onSamples, onLevel, onPlaying }: CallAudioHandlers): Promise<CallAudio> {
  if (!navigator.mediaDevices?.getUserMedia) throw new Error('This browser cannot record audio. Voice mode needs HTTPS or localhost.');
  let stream: MediaStream;
  try {
    // Echo cancellation stops the agent from hearing itself and interrupting.
    stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
  } catch {
    throw new Error('Microphone blocked. Allow microphone access for this site, then try again.');
  }

  const ctx = new AudioContext();
  void ctx.resume();
  const source = ctx.createMediaStreamSource(stream);
  // Deprecated in favour of AudioWorklet, but needs no separate module file.
  const tap = ctx.createScriptProcessor(4096, 1, 1);
  const mute = ctx.createGain();
  mute.gain.value = 0;
  tap.onaudioprocess = (e) => {
    const samples = e.inputBuffer.getChannelData(0);
    onLevel(Math.sqrt(samples.reduce((sum, s) => sum + s * s, 0) / samples.length));
    onSamples(samples, ctx.sampleRate);
  };
  // It only runs when connected to an output; the gain keeps the mic off the speakers.
  source.connect(tap);
  tap.connect(mute);
  mute.connect(ctx.destination);

  // The agent's speech passes through an analyser on its way out, so the glow can follow it.
  const speech = ctx.createAnalyser();
  speech.fftSize = 1024;
  speech.connect(ctx.destination);

  const queued = new Set<AudioBufferSourceNode>();
  let playUntil = 0;
  let closed = false;

  const silence = () => {
    queued.forEach((node) => {
      node.onended = null;
      node.stop();
    });
    queued.clear();
    playUntil = 0;
    onPlaying(false);
  };

  const stopMic = () => {
    tap.onaudioprocess = null;
    source.disconnect();
    stream.getTracks().forEach((t) => t.stop());
    onLevel(0);
  };

  return {
    play(samples, sampleRate) {
      if (closed || !samples.length) return;
      const buffer = ctx.createBuffer(1, samples.length, sampleRate);
      buffer.getChannelData(0).set(samples);
      const node = ctx.createBufferSource();
      node.buffer = buffer;
      node.connect(speech);
      // Chunks are scheduled end to end so there are no gaps or overlaps.
      playUntil = Math.max(playUntil, ctx.currentTime);
      node.start(playUntil);
      playUntil += buffer.duration;
      queued.add(node);
      node.onended = () => {
        queued.delete(node);
        if (!queued.size) onPlaying(false);
      };
      onPlaying(true);
    },
    silence,
    stopMic,
    voiceLevel: levelOf(speech),
    close() {
      if (closed) return;
      closed = true;
      silence();
      stopMic();
      void ctx.close();
    },
  };
}
