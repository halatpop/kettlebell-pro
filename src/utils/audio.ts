import { SoundMode } from '../data/exercises';

interface BeepOptions {
  freq?: number;
  duration?: number;
  gain?: number;
  delay?: number;
  type?: OscillatorType;
}

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!audioCtx) {
    audioCtx = new Ctor();
  }
  return audioCtx;
}

/**
 * Must be called inside a direct user gesture (tap/click) so iOS Safari unlocks Web Audio.
 */
export function unlockAudio(): void {
  try {
    const ctx = getAudioContext();
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
  } catch {
    // Ignore audio context errors
  }
}

export function playBeep({
  freq = 880,
  duration = 0.12,
  gain = 0.5,
  delay = 0,
  type = 'sine',
}: BeepOptions = {}): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.connect(g);
    g.connect(ctx.destination);
    osc.frequency.value = freq;

    const startTime = ctx.currentTime + delay;
    g.gain.setValueAtTime(0.0001, startTime);
    g.gain.linearRampToValueAtTime(gain, startTime + 0.01);
    g.gain.linearRampToValueAtTime(0.0001, startTime + duration);

    osc.start(startTime);
    osc.stop(startTime + duration + 0.05);
  } catch {
    // Ignore audio errors
  }
}

export function vibrate(pattern: number | number[]): void {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(pattern);
    }
  } catch {
    // Ignore vibration errors
  }
}

export function speakJapanese(text: string, mode: SoundMode): void {
  if (mode !== 'voice') return;
  try {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'ja-JP';
    utterance.rate = 1.08;
    utterance.pitch = 1.0;
    utterance.volume = 0.95;
    window.speechSynthesis.speak(utterance);
  } catch {
    // Ignore speech synthesis failures
  }
}

export function stopSpeech(): void {
  try {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  } catch {
    // Ignore
  }
}

export function playWarning(mode: SoundMode): void {
  if (mode === 'mute') return;
  playBeep({ freq: 1046, duration: 0.09, gain: 0.35 });
}

export function playCountdownTick(mode: SoundMode, isFinal = false): void {
  if (mode === 'mute') return;
  playBeep({
    freq: isFinal ? 1318 : 880,
    duration: isFinal ? 0.16 : 0.08,
    gain: isFinal ? 0.55 : 0.38,
  });
}

export function playWorkEnd(mode: SoundMode, nextExerciseJp?: string, isSetRest?: boolean): void {
  vibrate([40, 60, 40]);
  if (mode === 'mute') return;
  playBeep({ freq: 1318, duration: 0.12, gain: 0.6, delay: 0 });
  playBeep({ freq: 1318, duration: 0.12, gain: 0.6, delay: 0.17 });
  if (mode === 'voice') {
    const restText = isSetRest ? 'セット休憩です。' : '休憩。';
    const nextText = nextExerciseJp ? `次は、${nextExerciseJp}` : '';
    setTimeout(() => speakJapanese(`${restText}${nextText}`, mode), 280);
  }
}

export function playRestEnd(mode: SoundMode, currentExerciseJp?: string): void {
  vibrate([80]);
  if (mode === 'mute') return;
  playBeep({ freq: 880, duration: 0.1, gain: 0.5, delay: 0 });
  playBeep({ freq: 1318, duration: 0.2, gain: 0.72, delay: 0.13 });
  if (mode === 'voice' && currentExerciseJp) {
    setTimeout(() => speakJapanese(`スタート、${currentExerciseJp}`, mode), 240);
  }
}

export function playComplete(mode: SoundMode): void {
  vibrate([100, 60, 100, 60, 200]);
  if (mode === 'mute') return;
  const notes: BeepOptions[] = [
    { freq: 784, duration: 0.12, gain: 0.58, delay: 0.0 },
    { freq: 784, duration: 0.12, gain: 0.58, delay: 0.14 },
    { freq: 784, duration: 0.12, gain: 0.58, delay: 0.28 },
    { freq: 1047, duration: 0.35, gain: 0.68, delay: 0.42 },
    { freq: 784, duration: 0.12, gain: 0.55, delay: 0.42 },
    { freq: 880, duration: 0.18, gain: 0.52, delay: 0.82 },
    { freq: 988, duration: 0.18, gain: 0.52, delay: 1.04 },
    { freq: 1047, duration: 0.12, gain: 0.62, delay: 1.26 },
    { freq: 1175, duration: 0.12, gain: 0.62, delay: 1.40 },
    { freq: 1319, duration: 0.5, gain: 0.72, delay: 1.54 },
    { freq: 1047, duration: 0.5, gain: 0.66, delay: 1.54 },
    { freq: 784, duration: 0.5, gain: 0.6, delay: 1.54 },
  ];
  notes.forEach((n) => playBeep(n));
  if (mode === 'voice') {
    setTimeout(() => speakJapanese('トレーニング完了です。お疲れさまでした。', mode), 1800);
  }
}
