import { useMemo, useState } from 'react'
import { Check, Dices } from 'lucide-react'
import { DICE, LT } from '../../content'
import { play, say, sfx } from '../../audio'
import { right, wrong } from '../../game'
import { Choice, Foot, shuffle, type Mark } from '../../components/ui'
import { Pic } from '../common'

/**
 * The lunchbox dice game from the book: roll, look at the face, say the right sentence.
 * Every food goes into the lunchbox; "no food" is just "Sorry, no food."
 */
export function Dice({ onDone, rolls = 6 }: { onDone: () => void; rolls?: number }) {
  const order = useMemo(() => shuffle(DICE).slice(0, rolls), [rolls])
  const [i, setI] = useState(0)
  const [phase, setPhase] = useState<'roll' | 'spin' | 'ask' | 'ok'>('roll')
  const [spin, setSpin] = useState(0)
  const [bad, setBad] = useState<string[]>([])
  const [box, setBox] = useState<string[]>([])
  const face = order[i]
  const opts = useMemo(() => shuffle([face.a.en, ...face.wrong]), [face])
  const finished = i === order.length - 1 && phase === 'ok'

  function roll() {
    sfx('pop')
    setPhase('spin')
    let n = 0
    const t = setInterval(() => {
      setSpin((s) => s + 1)
      if (++n >= 8) {
        clearInterval(t)
        setPhase('ask')
      }
    }, 90)
  }
  function choose(o: string) {
    if (phase !== 'ask') return
    if (o === face.a.en) {
      right()
      play('alya', face.a.en)
      setPhase('ok')
      if (face.pic) setBox((b) => [...b, face.pic])
      if (i === order.length - 1) say({ voice: 'alya', text: LT.full.en }, 300)
    } else {
      wrong()
      setBad((b) => [...b, o])
    }
  }
  const mark = (o: string): Mark => (phase === 'ok' ? (o === face.a.en ? 'right' : 'dim') : bad.includes(o) ? 'wrong' : bad.length >= 2 && o === face.a.en ? 'show' : 'idle')
  const shown = phase === 'spin' ? DICE[spin % DICE.length] : face
  return (
    <>
      <div className="body dice-body">
        <div className="dice-side">
          <div className={'die' + (phase === 'spin' ? ' spinning' : '') + (phase === 'roll' ? ' hidden-face' : '')}>
            {phase === 'roll' ? <span className="die-q">?</span> : shown.pic ? <Pic k={shown.pic} cls="die-pic" /> : <span className="die-none">✖</span>}
          </div>
          {phase === 'roll' && (
            <button className="btn btn-teal big-btn pulse" onClick={roll}>
              <Dices size={30} /> Roll!
            </button>
          )}
          <div className="lunchbox">
            <Pic k="lunch/open" cls="lunchbox-pic" />
            <div className="lunchbox-items">
              {box.map((p, k) => (
                <Pic key={k} k={p} cls="lb-item" />
              ))}
            </div>
          </div>
        </div>
        <div className="quiz-side">
          {(phase === 'ask' || phase === 'ok') && (
            <div className="options words">
              {opts.map((o) => (
                <Choice key={o} mark={mark(o)} onClick={() => choose(o)}>
                  <span className="opt-text">{o}</span>
                  {mark(o) === 'right' && <span className="opt-tr">{face.a.tr}</span>}
                  {mark(o) === 'right' && (
                    <span className="tick-mark">
                      <Check size={26} strokeWidth={4} />
                    </span>
                  )}
                </Choice>
              ))}
            </div>
          )}
          {finished && <div className="q-text done-line">{LT.full.en}</div>}
        </div>
      </div>
      <Foot
        left={
          <span className="dots">
            {order.map((x, k) => (
              <span key={x.id} className={'dot' + (k < i || (k === i && phase === 'ok') ? ' done' : k === i ? ' now' : '')} />
            ))}
          </span>
        }
        ready={phase === 'ok'}
        next={() => {
          if (i + 1 < order.length) {
            setI(i + 1)
            setBad([])
            setPhase('roll')
          } else onDone()
        }}
        nextLabel={i + 1 < order.length ? 'Roll again' : 'Next'}
      />
    </>
  )
}
