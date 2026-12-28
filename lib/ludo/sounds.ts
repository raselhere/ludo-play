export type SoundName =
  | 'roll'
  | 'move'
  | 'enter'
  | 'capture'
  | 'home'
  | 'threeSixes'
  | 'noMoves'
  | 'finished'
  | 'win'
  | 'yourTurn'

import { safeLocalStorage } from '@/lib/safe-storage'

const STORAGE_KEY = 'ludo-sound-muted'
const listeners = new Set<() => void>()

let muted = typeof window !== 'undefined' && safeLocalStorage.get(STORAGE_KEY) === '1'
let audioContext: AudioContext | null = null

export function isSoundMuted() {
  return muted
}

export function subscribeSoundMuted(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function setSoundMuted(value: boolean) {
  if (muted === value) return
  muted = value
  safeLocalStorage.set(STORAGE_KEY, value ? '1' : '0')
  listeners.forEach((listener) => listener())
}

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') return null
  if (!audioContext) {
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Ctor) return null
    audioContext = new Ctor()
  }
  if (audioContext.state === 'suspended') void audioContext.resume().catch(() => {})
  return audioContext
}

/** Call from a user gesture so browsers allow audio later on, including for remote events. */
export function unlockAudio() {
  getContext()
}

interface ToneOptions {
  frequency: number
  endFrequency?: number
  start?: number
  duration?: number
  gain?: number
  type?: OscillatorType
}

function tone(
  ctx: AudioContext,
  { frequency, endFrequency, start = 0, duration = 0.15, gain = 0.12, type = 'sine' }: ToneOptions,
) {
  const t0 = ctx.currentTime + start
  const osc = ctx.createOscillator()
  const amp = ctx.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(frequency, t0)
  if (endFrequency) osc.frequency.exponentialRampToValueAtTime(Math.max(endFrequency, 1), t0 + duration)
  amp.gain.setValueAtTime(0.0001, t0)
  amp.gain.exponentialRampToValueAtTime(gain, t0 + 0.012)
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + duration)
  osc.connect(amp)
  amp.connect(ctx.destination)
  osc.start(t0)
  osc.stop(t0 + duration + 0.03)
}

function rattle(ctx: AudioContext, start: number, pitch: number, gain: number) {
  const t0 = ctx.currentTime + start
  const duration = 0.045
  const length = Math.max(1, Math.floor(ctx.sampleRate * duration))
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 2
  const source = ctx.createBufferSource()
  source.buffer = buffer
  const filter = ctx.createBiquadFilter()
  filter.type = 'bandpass'
  filter.frequency.value = pitch
  filter.Q.value = 1.2
  const amp = ctx.createGain()
  amp.gain.value = gain
  source.connect(filter)
  filter.connect(amp)
  amp.connect(ctx.destination)
  source.start(t0)
}

const SCORES: Record<SoundName, (ctx: AudioContext) => void> = {
  roll: (ctx) => {
    for (let i = 0; i < 7; i++) {
      rattle(ctx, i * 0.07, 1400 + Math.random() * 900, 0.22 - i * 0.018)
    }
    tone(ctx, { frequency: 180, endFrequency: 120, start: 0.5, duration: 0.12, gain: 0.08, type: 'triangle' })
  },
  move: (ctx) => tone(ctx, { frequency: 520, endFrequency: 700, duration: 0.09, gain: 0.1, type: 'triangle' }),
  enter: (ctx) => {
    tone(ctx, { frequency: 440, duration: 0.1, gain: 0.11, type: 'triangle' })
    tone(ctx, { frequency: 660, start: 0.09, duration: 0.14, gain: 0.11, type: 'triangle' })
  },
  capture: (ctx) => {
    tone(ctx, { frequency: 360, endFrequency: 90, duration: 0.28, gain: 0.16, type: 'sawtooth' })
    rattle(ctx, 0.02, 500, 0.32)
  },
  home: (ctx) => {
    ;[660, 880, 1100].forEach((f, i) =>
      tone(ctx, { frequency: f, start: i * 0.07, duration: 0.16, gain: 0.1 }),
    )
  },
  threeSixes: (ctx) => {
    tone(ctx, { frequency: 330, endFrequency: 220, duration: 0.2, gain: 0.12, type: 'triangle' })
    tone(ctx, { frequency: 220, endFrequency: 150, start: 0.18, duration: 0.28, gain: 0.12, type: 'triangle' })
  },
  noMoves: (ctx) => tone(ctx, { frequency: 240, endFrequency: 190, duration: 0.18, gain: 0.09, type: 'triangle' }),
  finished: (ctx) => {
    ;[523, 659, 784, 1046].forEach((f, i) =>
      tone(ctx, { frequency: f, start: i * 0.08, duration: 0.18, gain: 0.1, type: 'triangle' }),
    )
  },
  win: (ctx) => {
    const notes = [523, 659, 784, 1046, 1318]
    notes.forEach((f, i) =>
      tone(ctx, {
        frequency: f,
        start: i * 0.12,
        duration: i === notes.length - 1 ? 0.5 : 0.16,
        gain: 0.12,
        type: 'triangle',
      }),
    )
    tone(ctx, { frequency: 659, start: 0.6, duration: 0.5, gain: 0.07 })
    tone(ctx, { frequency: 1046, start: 0.6, duration: 0.5, gain: 0.07 })
  },
  yourTurn: (ctx) => {
    tone(ctx, { frequency: 587, duration: 0.12, gain: 0.1 })
    tone(ctx, { frequency: 880, start: 0.11, duration: 0.2, gain: 0.1 })
  },
}

export function playSound(name: SoundName) {
  if (muted) return
  const ctx = getContext()
  if (!ctx) return
  try {
    SCORES[name](ctx)
  } catch {
    /* sound is a nice-to-have — never let it break gameplay */
  }
}
