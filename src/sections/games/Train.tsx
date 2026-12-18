import { useEffect, useMemo, useRef, useState } from 'react'
import { Pic } from '../common'
import { Volume2 } from 'lucide-react'
import { play, sfx } from '../../audio'
import { right, wrong } from '../../game'
import { Foot, shuffle } from '../../components/ui'

export interface TrainSentence {
  en: string
  tr: string
  pic: string
}
const BE = ['am', 'is', 'are', 'have', 'has']
/**
 * Sentence train: drag (or tap) the word cards into the wagons. When the sentence is right the train
 * whistles and drives away; a wrong order sends the wrong cards back.
 */
export function Train({ sentences, onDone, count = 6 }: { sentences: TrainSentence[]; onDone: () => void; count?: number }) {
  const list = useMemo(() => shuffle(sentences).slice(0, count), [sentences, count])
  const [i, setI] = useState(0)
  const s = list[i]
  const words = useMemo(() => s.en.split(' '), [s.en])
  const chips = useMemo(() => {
    let c = shuffle(words.map((w, k) => ({ id: k + w, w })))
    if (c.map((x) => x.w).join(' ') === s.en) c = [...c.slice(1), c[0]]
    return c
  }, [words, s.en])
  const [slots, setSlots] = useState<(string | null)[]>([])
  const [bad, setBad] = useState<number[]>([])
  const [gone, setGone] = useState(false)
  const solved = gone
  useEffect(() => {
    setSlots(words.map(() => null))
    setBad([])
    setGone(false)
  }, [words])

  const placed = slots.filter(Boolean) as string[]
  const free = chips.filter((c) => !placed.includes(c.id))
  function put(id: string, at?: number) {
    if (solved) return
    const k = at !== undefined && slots[at] === null ? at : slots.indexOf(null)
    if (k < 0) return
    sfx('pop')
    const next = slots.map((x, j) => (j === k ? id : x))
    setSlots(next)
    setBad([])
    if (next.every(Boolean)) check(next as string[])
  }
  function check(full: string[]) {
    const ws = full.map((id) => chips.find((c) => c.id === id)!.w)
    const wrongAt = ws.map((w, k) => (w === words[k] ? -1 : k)).filter((k) => k >= 0)
    if (!wrongAt.length) {
      right({ quiet: true })
      sfx('whistle')
      setTimeout(() => play('en', s.en), 300)
      setGone(true)
    } else {
      wrong()
      setBad(wrongAt)
      setTimeout(() => {
        setSlots((sl) => sl.map((x, k) => (wrongAt.includes(k) ? null : x)))
        setBad([])
      }, 900)
    }
  }
  // dragging a card: follow the finger; drop it on a wagon (or tap it to send it to the next wagon)
  const drag = useRef<{ id: string; x0: number; y0: number; el: HTMLElement; moved: boolean } | null>(null)
  const onDown = (e: React.PointerEvent<HTMLButtonElement>, id: string) => {
    const el = e.currentTarget
    try {
      el.setPointerCapture(e.pointerId)
    } catch {
      /* ignore */
    }
    drag.current = { id, x0: e.clientX, y0: e.clientY, el, moved: false }
  }
  const onMove = (e: React.PointerEvent) => {
    const d = drag.current
    if (!d) return
    const dx = e.clientX - d.x0, dy = e.clientY - d.y0
    if (Math.abs(dx) + Math.abs(dy) > 6) d.moved = true
    d.el.style.transform = `translate(${dx}px, ${dy}px) scale(1.08)`
    d.el.style.zIndex = '20'
  }
  const onUp = (e: React.PointerEvent) => {
    const d = drag.current
    drag.current = null
    if (!d) return
    d.el.style.transform = ''
    d.el.style.zIndex = ''
    if (!d.moved) return put(d.id)
    d.el.style.visibility = 'hidden'
    const under = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-wagon]') as HTMLElement | null
    d.el.style.visibility = ''
    if (under) put(d.id, Number(under.dataset.wagon))
  }
  const chipClass = (w: string) => 'word-chip' + (BE.includes(w) ? ' be be-' + w : '')
  return (
    <>
      <div className="body train-body">
        <div className="train-top">
          {s.pic && <Pic k={s.pic} cls="train-pic" />}
          <button className="btn btn-sun round" aria-label="Listen" onClick={() => play('en', s.en)} disabled={!solved}>
            <Volume2 size={28} />
          </button>
          {solved && <span className="cap-tr train-tr">{s.tr}</span>}
        </div>
        <div className="track">
          <div className={'train' + (gone ? ' go' : '')}>
            <span className="engine">
              <span className="chimney" />
              <span className="cab" />
              <span className="wheel w1" />
              <span className="wheel w2" />
            </span>
            {slots.map((id, k) => {
              const c = id ? chips.find((x) => x.id === id)! : null
              return (
                <span key={k} className={'wagon' + (bad.includes(k) ? ' bad' : '')} data-wagon={k} onClick={() => !solved && id && (sfx('pop'), setSlots(slots.map((x, j) => (j === k ? null : x))))}>
                  {c ? <span className={chipClass(c.w)}>{c.w}</span> : <span className="wagon-empty">{k + 1}</span>}
                  <span className="wheel w1" />
                  <span className="wheel w2" />
                </span>
              )
            })}
          </div>
          <div className="rails" />
        </div>
        <div className="chip-tray">
          {free.map((c) => (
            <button key={c.id} className={chipClass(c.w)} onPointerDown={(e) => onDown(e, c.id)} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} style={{ touchAction: 'none' }}>
              {c.w}
            </button>
          ))}
        </div>
      </div>
      <Foot
        left={
          <span className="dots">
            {list.map((x, k) => (
              <span key={x.en} className={'dot' + (k < i || (k === i && solved) ? ' done' : k === i ? ' now' : '')} />
            ))}
          </span>
        }
        ready={solved}
        next={() => (i + 1 < list.length ? setI(i + 1) : onDone())}
        nextLabel={i + 1 < list.length ? 'Next train' : 'Finish'}
      />
    </>
  )
}
