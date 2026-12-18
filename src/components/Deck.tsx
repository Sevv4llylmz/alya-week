import { useEffect, useState, type ReactNode } from 'react'
import { ArrowLeft, ArrowRight, RotateCcw, Volume2 } from 'lucide-react'
import { play, playBoth, say } from '../audio'
import type { Voice } from '../content'
import { Foot } from './ui'

export interface FlipCard {
  key: string
  front: ReactNode
  /** no back: an info card that does not turn (English and Turkish on one face) */
  back?: ReactNode
  /** spoken when the front shows */
  say: { voice: Voice; text: string }[]
  /** spoken when the card turns to the back (Turkish) */
  sayBack?: { voice: Voice; text: string }[]
}
async function sayAll(list: { voice: Voice; text: string }[]) {
  for (const s of list) if (!(await play(s.voice, s.text))) return
}

/**
 * Flash cards one by one: the front speaks English, a tap turns it and speaks Turkish.
 * Arrows, listen and counter sit right under the card; Next is active once every card was seen.
 */
export function Deck({ cards, onDone, wide = false }: { cards: FlipCard[]; onDone: () => void; wide?: boolean }) {
  const [i, setI] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const [seen, setSeen] = useState<Set<number>>(new Set([0]))
  const c = cards[i]
  useEffect(() => {
    setFlipped(false)
    setSeen((s) => new Set(s).add(i))
    // the first card waits for the instruction; later cards come from a tap and speak at once
    if (i === 0) return say(c.say)
    const t = setTimeout(() => sayAll(c.say), 120)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i])
  const info = !c.back
  const flip = () => {
    if (info) return void sayAll(c.say)
    const f = !flipped
    setFlipped(f)
    sayAll(f ? c.sayBack! : c.say)
  }
  const all = seen.size >= cards.length
  return (
    <>
      <div className="body deck-body">
        <div className="flip-box">
          {info ? (
            <button className={'flip info' + (wide ? ' wide' : '')} onClick={flip} data-testid="flash">
              <span className="face front">{c.front}</span>
            </button>
          ) : (
            <button className={'flip' + (flipped ? ' is-flipped' : '') + (wide ? ' wide' : '')} onClick={flip} data-testid="flash">
              <span className="face front">
                {c.front}
                <span className="hint">
                  <RotateCcw size={18} /> <span className="hint-t">Türkçesi için dokun</span>
                </span>
              </span>
              <span className="face back">
                {c.back}
                <span className="hint">
                  <RotateCcw size={18} /> <span className="hint-t">İngilizcesi için dokun</span>
                </span>
              </span>
            </button>
          )}
        </div>
        <div className="card-nav">
          <button className="btn btn-cream round" aria-label="Previous card" disabled={i === 0} onClick={() => setI(i - 1)}>
            <ArrowLeft size={30} />
          </button>
          <button className="btn btn-sun nav-listen" aria-label="Listen" onClick={() => sayAll(flipped && c.sayBack ? c.sayBack : c.say)}>
            <Volume2 size={28} />
          </button>
          <span className="counter">
            {i + 1} / {cards.length}
          </span>
          <button className="btn btn-cream round" aria-label="Next card" disabled={i === cards.length - 1} onClick={() => setI(i + 1)}>
            <ArrowRight size={30} />
          </button>
        </div>
      </div>
      <Foot left={<span className="all-progress">{all ? <span className="ok">Hepsine baktın!</span> : <>Hepsine bak: {seen.size} / {cards.length}</>}</span>} ready={all} next={onDone} />
    </>
  )
}
export { playBoth }
