import { useEffect, useState, type ReactNode } from 'react'
import { ArrowRight, Map as MapIcon, Music, RotateCcw, Volume2, VolumeX } from 'lucide-react'
import { isMusicOn, onMusic, onPlaying, play, say, stop, toggleMusic, type keyOf } from '../audio'
import type { Line, Voice } from '../content'

export const img = (k: string) => `${import.meta.env.BASE_URL}assets/${k}.webp`
export const bgUrl = (b: string, portrait: boolean) => `${import.meta.env.BASE_URL}assets/bg/${b}-${portrait ? 'dikey' : 'yatay'}.webp`
export const shuffle = <T,>(a: T[]) => {
  const b = [...a]
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[b[i], b[j]] = [b[j], b[i]]
  }
  return b
}
export const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)]

export function usePortrait() {
  const q = () => window.innerHeight > window.innerWidth
  const [p, setP] = useState(q)
  useEffect(() => {
    const f = () => setP(q())
    window.addEventListener('resize', f)
    return () => window.removeEventListener('resize', f)
  }, [])
  return p
}
export function useSaved<T>(key: string, init: T) {
  const [v, setV] = useState<T>(() => {
    try {
      const s = localStorage.getItem('week1:' + key)
      return s ? (JSON.parse(s) as T) : init
    } catch {
      return init
    }
  })
  const set = (x: T) => {
    setV(x)
    try {
      localStorage.setItem('week1:' + key, JSON.stringify(x))
    } catch {
      /* private mode */
    }
  }
  return [v, set] as const
}
export function usePlaying() {
  const [k, setK] = useState<ReturnType<typeof keyOf> | null>(null)
  useEffect(() => onPlaying(setK), [])
  return k
}

/** full-screen background picture of a place, softened so cards stay readable */
export function Bg({ name, soft = true, also }: { name: string; soft?: boolean; also?: string }) {
  const portrait = usePortrait()
  // "also": an older picture underneath, seen only while the new one has not been drawn yet
  const url = `url(${bgUrl(name, portrait)})` + (also ? `, url(${bgUrl(also, portrait)})` : '')
  return (
    <div className={'bg bg-' + name} style={{ backgroundImage: url }}>
      {soft && <div className="bg-soft" />}
    </div>
  )
}

/**
 * Top band: map button, the teacher, the part title and her instruction (English + Turkish, both
 * spoken when it changes), and a listen-again button.
 */
export function Header({ line, back, n, title, pose = 'teacher/talk' }: { line: Line; back?: () => void; n?: number; title?: string; pose?: string }) {
  // the Turkish help is hidden until the pink TR button is pressed
  const [showTr, setShowTr] = useState(false)
  useEffect(() => {
    setShowTr(false)
    return say({ voice: 'en', text: line.en }, 0, true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [line.en])
  return (
    <header className="hdr">
      {back && (
        <button className="btn btn-cream round" aria-label="Map" onClick={back}>
          <MapIcon size={30} />
        </button>
      )}
      <img className="teacher" src={img(pose)} alt="Teacher" />
      <div className="panel bubble">
        {title && (
          <div className="bubble-title">
            {n !== undefined && <span className="num small">{n}</span>} {title}
          </div>
        )}
        <div className="en">{line.en}</div>
        {showTr && <div className="tr">{line.tr}</div>}
      </div>
      <div className="hdr-btns">
        <button
          className={'btn btn-pink tr-btn' + (showTr ? ' on' : '')}
          aria-label="Türkçe"
          title="Türkçe açıklama"
          onClick={() => {
            setShowTr(true)
            play('tr', line.tr)
          }}
        >
          TR
        </button>
        <div className="spk-row">
          <button className="btn btn-sun round spk" aria-label="Listen again" onClick={() => play('en', line.en)}>
            <Volume2 size={30} />
          </button>
          <span className="mini-row">
            <button className="btn btn-cream mute" aria-label="Stop the voice" title="Sesi durdur" onClick={() => stop()}>
              <VolumeX size={22} />
            </button>
            <MusicButton />
          </span>
        </div>
      </div>
    </header>
  )
}

/** the soft background tune: on / off (remembered) */
export function MusicButton() {
  const [on, setOn] = useState(isMusicOn())
  useEffect(() => onMusic(setOn), [])
  return (
    <button className={'btn btn-cream mute music' + (on ? '' : ' off')} aria-label="Music" title={on ? 'Müziği kapat' : 'Müziği aç'} onClick={toggleMusic}>
      <Music size={20} />
    </button>
  )
}

/** the steps of a place; every step can be opened directly */
export function Steps({ names, at, onPick }: { names: string[]; at: number; onPick?: (i: number) => void }) {
  return (
    <div className="steps">
      {names.map((s, i) => (
        <button key={s} className={'step' + (i < at ? ' done' : i === at ? ' now' : '')} onClick={() => onPick?.(i)} aria-label={`${i + 1}. ${s}`}>
          <span className="step-n">{i + 1}.</span>
          <span className="step-l"> {s}</span>
        </button>
      ))}
    </div>
  )
}

export function Speak({ voice = 'en', text, size = 28, className = '' }: { voice?: Voice; text: string; size?: number; className?: string }) {
  return (
    <button className={'btn btn-sun round ' + className} aria-label="Listen" onClick={(e) => (e.stopPropagation(), play(voice, text))}>
      <Volume2 size={size} />
    </button>
  )
}

/** bottom band: progress text on the left, the next button on the right */
export function Foot({ left, next, nextLabel = 'Next', ready = true, again }: { left?: ReactNode; next?: () => void; nextLabel?: string; ready?: boolean; again?: () => void }) {
  return (
    <footer className="foot">
      {left}
      <span className="grow" />
      {again && (
        <button className="btn btn-cream" onClick={again}>
          <RotateCcw size={24} /> Again
        </button>
      )}
      {next && (
        <button className={'btn btn-teal big-btn' + (ready ? ' pulse' : '')} disabled={!ready} onClick={next}>
          {nextLabel} <ArrowRight size={30} />
        </button>
      )}
    </footer>
  )
}

/** answer button states: idle / right (green) / wrong (red, shakes) / dim */
export type Mark = 'idle' | 'right' | 'wrong' | 'dim' | 'show'
export function Choice({ mark, onClick, children, className = '' }: { mark: Mark; onClick: () => void; children: ReactNode; className?: string }) {
  return (
    <button className={`card choice is-${mark} ${className}`} onClick={onClick} disabled={mark === 'right' || mark === 'dim'}>
      {children}
    </button>
  )
}
