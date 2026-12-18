/**
 * All voice clips are downloaded and decoded once, before the homework starts, and played with the
 * Web Audio API: no waiting for the network in the middle of a sentence, so nothing stutters.
 * One clip at a time: starting a new one stops the old one at once.
 */
import { segments, type Voice } from './content'

const base = import.meta.env.BASE_URL + 'audio/'
let ctx: AudioContext | null = null
const buffers = new Map<string, AudioBuffer>()
let current: AudioBufferSourceNode | null = null
let token = 0
const listeners = new Set<(k: string | null) => void>()
/** which clip is playing now (to light up its button) */
export function onPlaying(fn: (key: string | null) => void) {
  listeners.add(fn)
  return () => void listeners.delete(fn)
}
const emit = (k: string | null) => listeners.forEach((f) => f(k))
export const keyOf = (voice: Voice, text: string) => `${voice}|${text}`

/** Must be called from a tap (Start button): browsers only allow sound after the child touches the page. */
export async function loadAll(onProgress: (done: number, total: number) => void) {
  if (!ctx) {
    const nav = navigator as Navigator & { audioSession?: { type: string } }
    // iPhone: play even when the ring / silent switch is on silent
    if (nav.audioSession) nav.audioSession.type = 'playback'
    ctx = new AudioContext()
  }
  await ctx.resume()
  const manifest: Record<string, string> = await fetch(base + 'manifest.json', { cache: 'no-store' }).then((r) => r.json())
  const entries = Object.entries(manifest).filter(([k]) => !buffers.has(k))
  let done = Object.keys(manifest).length - entries.length
  const total = Object.keys(manifest).length
  onProgress(done, total)
  let next = 0
  const worker = async () => {
    while (next < entries.length) {
      const [k, file] = entries[next++]
      try {
        const data = await fetch(base + file).then((r) => r.arrayBuffer())
        buffers.set(k, trim(await ctx!.decodeAudioData(data)))
      } catch {
        /* a missing clip only means that button stays silent */
      }
      onProgress(++done, total)
    }
  }
  await Promise.all(Array.from({ length: 6 }, worker))
}

/** cut the silence the voice service leaves before and after the words, so nobody waits for nothing */
function trim(b: AudioBuffer): AudioBuffer {
  const ch = b.getChannelData(0)
  const lim = 0.012
  let a = 0
  while (a < ch.length && Math.abs(ch[a]) < lim) a++
  let z = ch.length - 1
  while (z > a && Math.abs(ch[z]) < lim) z--
  const pad = Math.round(b.sampleRate * 0.06)
  a = Math.max(0, a - pad)
  z = Math.min(ch.length, z + pad * 2)
  if (z - a < b.sampleRate * 0.2) return b
  const out = ctx!.createBuffer(b.numberOfChannels, z - a, b.sampleRate)
  for (let c = 0; c < b.numberOfChannels; c++) out.copyToChannel(b.getChannelData(c).subarray(a, z), c)
  return out
}

export function stop() {
  token++
  if (current) {
    current.onended = null
    try {
      current.stop()
    } catch {
      /* already stopped */
    }
    current = null
  }
  duck(false)
  emit(null)
}

/** Play one clip. Resolves true when it ended by itself, false when something else stopped it. */
export function play(voice: Voice, text: string): Promise<boolean> {
  // a Turkish line with English words in it: each part in its own voice, one after the other
  if (voice === 'tr' && text.includes('⁨')) return playParts(segments(text))
  stop()
  const k = keyOf(voice, text)
  const buf = buffers.get(k)
  if (!ctx || !buf) return Promise.resolve(true)
  if (ctx.state !== 'running') ctx.resume()
  const my = token
  return new Promise((res) => {
    const src = ctx!.createBufferSource()
    src.buffer = buf
    src.connect(ctx!.destination)
    src.onended = () => {
      if (my !== token) return res(false)
      current = null
      duck(false)
      emit(null)
      res(true)
    }
    current = src
    emit(k)
    duck(true)
    src.start()
  })
}

async function playParts(parts: { voice: Voice; text: string }[]) {
  for (const p of parts) if (!(await play(p.voice, p.text))) return false
  return true
}

/** English, then a short breath, then the Turkish. */
export async function playBoth(en: string, tr: string) {
  if (!(await play('en', en))) return false
  const my = token
  await new Promise((r) => setTimeout(r, 300))
  if (my !== token) return false
  return play('tr', tr)
}

// phones pause audio when the page is hidden; wake it up again on the next touch
if (typeof window !== 'undefined') window.addEventListener('pointerdown', () => ctx && ctx.state !== 'running' && ctx.resume())

/** little game sounds, made on the fly (no files) */
export function sfx(kind: 'good' | 'bad' | 'pop' | 'star' | 'whistle' | 'applause' | 'aww' | 'ding') {
  if (!ctx) return
  if (kind === 'applause') return applause()
  if (kind === 'aww' || kind === 'ding') {
    // aww: a soft little "oh..." of the crowd, two falling notes; ding: one bright bell for a score card
    const t = ctx.currentTime
    const parts: [number, number, number, number][] = kind === 'aww' ? [[523, 392, 0, 0.45], [440, 294, 0.42, 0.7]] : [[1320, 1320, 0, 0.5]]
    for (const [f1, f2, at, d] of parts) {
      const o = ctx.createOscillator()
      const g = ctx.createGain()
      o.type = kind === 'aww' ? 'triangle' : 'sine'
      o.frequency.setValueAtTime(f1, t + at)
      o.frequency.exponentialRampToValueAtTime(f2, t + at + d)
      g.gain.setValueAtTime(0.0001, t + at)
      g.gain.exponentialRampToValueAtTime(kind === 'aww' ? 0.1 : 0.12, t + at + 0.03)
      g.gain.exponentialRampToValueAtTime(0.0001, t + at + d)
      o.connect(g).connect(ctx.destination)
      o.start(t + at)
      o.stop(t + at + d + 0.05)
    }
    return
  }
  if (kind === 'whistle') {
    const t = ctx.currentTime
    for (const [f, at, d] of [[880, 0, 0.35], [988, 0.4, 0.6]] as const) {
      const o = ctx.createOscillator()
      const g = ctx.createGain()
      o.type = 'square'
      o.frequency.value = f
      g.gain.setValueAtTime(0.0001, t + at)
      g.gain.exponentialRampToValueAtTime(0.06, t + at + 0.04)
      g.gain.exponentialRampToValueAtTime(0.0001, t + at + d)
      o.connect(g).connect(ctx.destination)
      o.start(t + at)
      o.stop(t + at + d + 0.05)
    }
    return
  }
  const notes: Record<'good' | 'bad' | 'pop' | 'star', [number, number][]> = {
    good: [[660, 0], [880, 0.09]],
    bad: [[300, 0], [230, 0.12]],
    pop: [[520, 0]],
    star: [[660, 0], [880, 0.1], [1180, 0.2]],
  }
  const t0 = ctx.currentTime
  for (const [f, at] of notes[kind]) {
    const o = ctx.createOscillator()
    const g = ctx.createGain()
    o.type = kind === 'bad' ? 'triangle' : 'sine'
    o.frequency.value = f
    g.gain.setValueAtTime(0.0001, t0 + at)
    g.gain.exponentialRampToValueAtTime(0.18, t0 + at + 0.02)
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + at + 0.22)
    o.connect(g).connect(ctx.destination)
    o.start(t0 + at)
    o.stop(t0 + at + 0.25)
  }
}

/**
 * Applause: a little crowd. Every "hand" is a short crack of noise through its own resonance
 * (big hands sound low, small hands high), the people clap at their own speed and stop one by one.
 * Made once into a stereo buffer, then played like a recording.
 */
let applauseBuf: AudioBuffer | null = null
function makeApplause(c: AudioContext) {
  const sr = c.sampleRate
  const dur = 2.2
  const n = Math.floor(sr * dur)
  const out = c.createBuffer(2, n, sr)
  const L = out.getChannelData(0)
  const R = out.getChannelData(1)
  const people = 16
  for (let p = 0; p < people; p++) {
    const f0 = 900 + Math.random() * 1500
    const q = 1.4 + Math.random() * 1.2
    // biquad band-pass for this person's hands
    const w = (2 * Math.PI * f0) / sr
    const alpha = Math.sin(w) / (2 * q)
    const a0 = 1 + alpha
    const b0 = alpha / a0
    const b2 = -alpha / a0
    const a1 = (-2 * Math.cos(w)) / a0
    const a2 = (1 - alpha) / a0
    const pan = Math.random()
    const rate = 3.6 + Math.random() * 2.2
    const stopAt = 1.2 + Math.random() * 0.9
    let t = Math.random() * 0.25
    while (t < stopAt) {
      const start = Math.floor(t * sr)
      const len = Math.floor(sr * 0.045)
      const loud = (0.55 + Math.random() * 0.45) * Math.min(1, (stopAt - t) * 2.2)
      let x1 = 0, x2 = 0, y1 = 0, y2 = 0
      for (let i = 0; i < len && start + i < n; i++) {
        const tt = i / sr
        const env = Math.min(1, tt / 0.0008) * Math.exp(-tt / 0.0065)
        const x = (Math.random() * 2 - 1) * env
        const y = b0 * x + b2 * x2 - a1 * y1 - a2 * y2
        x2 = x1; x1 = x; y2 = y1; y1 = y
        const v = (y * 0.7 + x * 0.12) * loud
        L[start + i] += v * (1 - pan * 0.7)
        R[start + i] += v * (0.3 + pan * 0.7)
      }
      t += (1 / rate) * (0.85 + Math.random() * 0.3)
    }
  }
  let peak = 0
  for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]))
  const k = 0.5 / (peak || 1)
  for (let i = 0; i < n; i++) {
    L[i] *= k
    R[i] *= k
  }
  return out
}
function applause() {
  if (!ctx) return
  if (!applauseBuf) applauseBuf = makeApplause(ctx)
  const src = ctx.createBufferSource()
  src.buffer = applauseBuf
  const g = ctx.createGain()
  g.gain.value = 0.55
  src.connect(g).connect(ctx.destination)
  src.start()
}

/* ---------- soft background music: a music box tune, made on the fly, always far below the voices ---------- */
const MUSIC_VOL = 0.05
const MUSIC_DUCK = 0.016
let musicGain: GainNode | null = null
let musicOn = localStorage.getItem('day1:music') !== 'off'
let musicTimer: number | null = null
let nextTime = 0
let step = 0
const musicListeners = new Set<(on: boolean) => void>()
export const isMusicOn = () => musicOn
export function onMusic(fn: (on: boolean) => void) {
  musicListeners.add(fn)
  return () => void musicListeners.delete(fn)
}
function duck(down: boolean) {
  if (!ctx || !musicGain) return
  const t = ctx.currentTime
  musicGain.gain.cancelScheduledValues(t)
  musicGain.gain.setTargetAtTime(musicOn ? (down ? MUSIC_DUCK : MUSIC_VOL) : 0, t, down ? 0.05 : 0.6)
}
// eight bars, eight eighth-notes each (MIDI numbers, 0 = rest); C  Am  F  G  C  Am  F-G  C
const MELODY = [
  76, 79, 84, 79, 76, 79, 81, 79,
  76, 0, 72, 76, 81, 0, 79, 76,
  77, 81, 84, 81, 77, 0, 79, 81,
  79, 0, 74, 79, 83, 0, 81, 79,
  76, 79, 84, 86, 88, 0, 86, 84,
  81, 0, 76, 81, 84, 0, 83, 81,
  77, 81, 84, 81, 79, 83, 86, 83,
  84, 0, 79, 0, 76, 0, 72, 0,
]
const BASS: [number, number][] = [[48, 55], [45, 52], [41, 48], [43, 50], [48, 55], [45, 52], [41, 43], [48, 43]]
const EIGHTH = 60 / 92 / 2
const hz = (m: number) => 440 * Math.pow(2, (m - 69) / 12)
function bell(at: number, m: number, vol: number, len: number, type: OscillatorType = 'sine') {
  const c = ctx!
  for (const [mul, v] of [[1, 1], [2, 0.18], [3.01, 0.06]] as const) {
    const o = c.createOscillator()
    const g = c.createGain()
    o.type = type
    o.frequency.value = hz(m) * mul
    g.gain.setValueAtTime(0.0001, at)
    g.gain.exponentialRampToValueAtTime(vol * v, at + 0.006)
    g.gain.exponentialRampToValueAtTime(0.0001, at + len / mul)
    o.connect(g).connect(musicGain!)
    o.start(at)
    o.stop(at + len + 0.05)
  }
}
function schedule() {
  if (!ctx || !musicGain) return
  while (nextTime < ctx.currentTime + 0.4) {
    const bar = Math.floor(step / 8) % 8
    const i = step % 64
    const m = MELODY[i]
    if (m) bell(nextTime, m, 0.5, 1.1)
    if (step % 4 === 0) bell(nextTime, BASS[bar][(step % 8) / 4], 0.42, 1.6, 'triangle')
    nextTime += EIGHTH
    step++
  }
}
/** start the tune (after the Start tap); it keeps going quietly until the music button turns it off */
export function startMusic() {
  if (!ctx || musicGain) return
  musicGain = ctx.createGain()
  musicGain.gain.value = 0
  const lp = ctx.createBiquadFilter()
  lp.type = 'lowpass'
  lp.frequency.value = 2600
  musicGain.connect(lp).connect(ctx.destination)
  nextTime = ctx.currentTime + 0.3
  duck(!!current)
  musicTimer = window.setInterval(schedule, 120)
  schedule()
}
export function toggleMusic() {
  musicOn = !musicOn
  localStorage.setItem('day1:music', musicOn ? 'on' : 'off')
  duck(!!current)
  musicListeners.forEach((f) => f(musicOn))
}
// a hidden page goes quiet; the tune does not pile up notes while the tab sleeps
if (typeof document !== 'undefined')
  document.addEventListener('visibilitychange', () => {
    if (!ctx || !musicGain || musicTimer === null) return
    if (document.hidden) musicGain.gain.setTargetAtTime(0, ctx.currentTime, 0.1)
    else {
      nextTime = Math.max(nextTime, ctx.currentTime + 0.1)
      duck(!!current)
    }
  })
