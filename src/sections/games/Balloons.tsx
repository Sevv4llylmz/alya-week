import { useEffect, useMemo, useState } from 'react'
import { Turtle, Volume2 } from 'lucide-react'
import type { Word } from '../../content'
import { play, sfx } from '../../audio'
import { right, wrong } from '../../game'
import { Foot, img, shuffle } from '../../components/ui'

const COLORS = ['#f6b8d0', '#9fe3e1', '#f7d77b', '#d6c2f1', '#a8e0bd', '#ffc387']
const ABC = 'abcdefghijklmnopqrstuvwxyz'

/** Letter balloons: hear the word, pop its letters in the right order. Wrong letters only wobble. */
export function Balloons({ words, onDone, count = 6, pic }: { words: Word[]; onDone: () => void; count?: number; pic?: (w: string) => string | undefined }) {
  const order = useMemo(() => shuffle(words.filter((x) => !x.w.includes(' '))).slice(0, count), [words, count])
  const [i, setI] = useState(0)
  const w = order[i].w
  // the letters of the word and two extra letters, scattered over the sky
  const balloons = useMemo(() => {
    const extra = shuffle(ABC.split('').filter((c) => !w.toLowerCase().includes(c))).slice(0, 2)
    const all = shuffle([...w.split(''), ...extra].map((ch, k) => ({ id: k + ch, ch })))
    const cols = Math.ceil(all.length / 2)
    return all.map((b, k) => ({
      ...b,
      color: COLORS[k % COLORS.length],
      x: ((k % cols) + 0.5) * (100 / cols) + (Math.floor(k / cols) ? 100 / cols / 4 : -100 / cols / 4),
      y: Math.floor(k / cols) ? 62 : 22,
      delay: (k % 5) * 0.37,
    }))
  }, [w])
  const [popped, setPopped] = useState<string[]>([])
  const [shake, setShake] = useState<string | null>(null)
  const done = popped.length === w.length
  useEffect(() => {
    setPopped([])
    const t = setTimeout(() => play('en', w), 300)
    return () => clearTimeout(t)
  }, [w])

  function tap(b: { id: string; ch: string }) {
    if (done || popped.includes(b.id)) return
    if (b.ch === w[popped.length]) {
      sfx('pop')
      const next = [...popped, b.id]
      setPopped(next)
      if (next.length === w.length) {
        right({ quiet: true })
        setTimeout(() => play('en', w), 250)
      }
    } else {
      wrong()
      setShake(b.id)
      setTimeout(() => setShake(null), 450)
    }
  }
  return (
    <>
      <div className="body balloon-body">
        <div className="write-listen">
          <button className="btn btn-sun listen-big" aria-label="Listen" onClick={() => play('en', w)}>
            <Volume2 size={40} />
          </button>
          <button className="btn btn-mint" aria-label="Listen slowly" onClick={() => play('slow', w)}>
            <Turtle size={30} />
          </button>
          {pic?.(w) && <img key={w} className="balloon-pic" src={img(pic(w)!)} alt="" draggable={false} />}
        </div>
        <div className={'slots' + (done ? ' glow' : '')} data-testid="slots">
          {w.split('').map((ch, k) => (
            <span key={k} className={'slot' + (k < popped.length ? ' filled' : '')}>
              {k < popped.length ? ch : ''}
            </span>
          ))}
        </div>
        <div className="sky">
          {balloons.map((b) =>
            popped.includes(b.id) ? (
              <span key={b.id} className="pop-puff" style={{ left: b.x + '%', top: b.y + '%' }} />
            ) : (
              <button
                key={b.id}
                className={'balloon' + (shake === b.id ? ' wobble' : '')}
                style={{ left: b.x + '%', top: b.y + '%', ['--c' as string]: b.color, animationDelay: b.delay + 's' }}
                onClick={() => tap(b)}
                aria-label={'letter ' + b.ch}
                data-ch={b.ch}
              >
                <span className="balloon-letter">{b.ch}</span>
              </button>
            ),
          )}
        </div>
      </div>
      <Foot
        left={
          <span className="dots">
            {order.map((x, k) => (
              <span key={x.w} className={'dot' + (k < i || (k === i && done) ? ' done' : k === i ? ' now' : '')} />
            ))}
          </span>
        }
        ready={done}
        next={() => (i + 1 < order.length ? setI(i + 1) : onDone())}
        nextLabel={i + 1 < order.length ? 'Next word' : 'Finish'}
      />
    </>
  )
}
