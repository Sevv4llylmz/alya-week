import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { Check, Volume2 } from 'lucide-react'
import { play, say } from '../audio'
import { right as won, wrong as missed } from '../game'
import { PRAISE, type Voice } from '../content'
import { Choice, Foot, pick, shuffle, type Mark } from './ui'

export interface Round {
  key: string
  /** what is asked (spoken when the round opens) */
  ask?: { voice: Voice; text: string }
  /** big picture or scene beside the answers */
  visual?: ReactNode
  /** the question text, e.g. "The lizard is ___ the bag." */
  caption?: ReactNode
  /** the same place after the right answer: the filled sentence and its Turkish (no extra box) */
  captionDone?: ReactNode
  /** tr: Turkish shown inside the option once it is the right answer */
  options: { id: string; body: ReactNode; tr?: string }[]
  answer: string
  /** heard after the right answer (sound only) */
  say?: { voice: Voice; text: string }
  layout?: 'pics' | 'words' | 'balls'
}

/** filled sentence + Turkish, for captionDone */
export const Solved = ({ children, tr }: { children: ReactNode; tr: string }) => (
  <>
    <span className="q-text">{children}</span>
    <span className="cap-tr">{tr}</span>
  </>
)

/**
 * One question at a time. Right: the chosen answer turns green at once and the sentence is heard,
 * Next is ready immediately. Wrong: red + shake; after two wrong answers the right one glows.
 */
export function Quiz({ rounds: given, onDone, doneLabel = 'Next' }: { rounds: Round[]; onDone: () => void; doneLabel?: string }) {
  // made once: a new shuffle on every repaint would swap the question under the child's finger
  const [rounds] = useState(given)
  const [i, setI] = useState(0)
  const [wrong, setWrong] = useState<string[]>([])
  const [right, setRight] = useState(false)
  // Next opens once the answer has been heard to the end (no answer cut off, no half sentence left over)
  const [heard, setHeard] = useState(false)
  const r = rounds[i]
  const opts = useMemo(() => shuffle(r.options), [r.key])
  useEffect(() => {
    setWrong([])
    setRight(false)
    setHeard(false)
    if (r.ask) {
      return say(r.ask)
    }
  }, [r.key])

  function choose(id: string) {
    if (right) return
    if (id === r.answer) {
      setRight(true)
      won()
      const key = r.key
      const p = r.say ? play(r.say.voice, r.say.text) : play('en', pick(PRAISE))
      void Promise.race([p, new Promise((res) => setTimeout(res, 6000))]).then(() => setHeard((h) => h || key === rounds[i].key))
    } else {
      missed()
      setWrong((w) => [...w, id])
    }
  }
  const markOf = (id: string): Mark => (right ? (id === r.answer ? 'right' : 'dim') : wrong.includes(id) ? 'wrong' : wrong.length >= 2 && id === r.answer ? 'show' : 'idle')
  return (
    <>
      <div className="body quiz">
        {r.visual && <div className="quiz-visual">{r.visual}</div>}
        <div className="quiz-side">
          {r.ask && (
            <button className="btn btn-sun ask-btn" onClick={() => play(r.ask!.voice, r.ask!.text)} aria-label="Listen again">
              <Volume2 size={34} />
            </button>
          )}
          {(r.caption || r.captionDone) && <div className="caption">{right && r.captionDone ? r.captionDone : r.caption}</div>}
          <div className={'options ' + (r.layout ?? 'words')}>
            {opts.map((o) => (
              <Choice key={o.id} mark={markOf(o.id)} onClick={() => choose(o.id)}>
                {o.body}
                {right && o.id === r.answer && o.tr && <span className="opt-tr">{o.tr}</span>}
                {markOf(o.id) === 'right' && (
                  <span className="tick-mark">
                    <Check size={26} strokeWidth={4} />
                  </span>
                )}
              </Choice>
            ))}
          </div>
        </div>
      </div>
      <Foot
        left={
          <span className="dots">
            {rounds.map((x, k) => (
              <span key={x.key} className={'dot' + (k < i || (k === i && right) ? ' done' : k === i ? ' now' : '')} />
            ))}
          </span>
        }
        ready={right && heard}
        next={() => (i + 1 < rounds.length ? setI(i + 1) : onDone())}
        nextLabel={i + 1 < rounds.length ? 'Next' : doneLabel}
      />
    </>
  )
}
