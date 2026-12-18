import { useMemo, useState } from 'react'
import { Check, MessageSquareText, RotateCcw, Turtle, Volume2 } from 'lucide-react'
import { play, sfx } from '../../audio'
import { oops, right } from '../../game'
import type { Voice, WriteWord } from '../../content'
import { Foot, img, shuffle } from '../../components/ui'
import { Board } from '../../write/Board'

export interface WriteItem {
  /** the word she writes */
  w: string
  /** heard first: the word, or the whole sentence for a missing word */
  say: { voice: Voice; text: string }
  /** "Have we got any ___?" shown above the board */
  pre?: string
  post?: string
  tr?: string
  pic?: string
  /** the tricky letters in [brackets], shown orange in the answer */
  mark?: string
}
/** "swi[mm]ing" -> swi<b>mm</b>ing */
export const Marked = ({ w, mark }: { w: string; mark?: string }) =>
  !mark ? <>{w}</> : <>{mark.split(/(\[[^\]]*\])/).filter(Boolean).map((p, k) => (p.startsWith('[') ? <b key={k} className="trap">{p.slice(1, -1)}</b> : <span key={k}>{p}</span>))}</>
export const wordItems = (ws: WriteWord[]): WriteItem[] => ws.filter((x) => !x.w.includes(' ')).map((x) => ({ w: x.w, say: { voice: 'en', text: x.w }, tr: x.tr, mark: x.mark }))

/**
 * Hear the word (or the sentence), write it on the board, press Check: the right spelling appears and the
 * child decides herself whether she wrote it right. The computer does not judge her handwriting.
 */
export function Write({ items, onDone, count = 6 }: { items: WriteItem[]; onDone: () => void; count?: number }) {
  const order = useMemo(() => shuffle(items).slice(0, count), [items, count])
  const [i, setI] = useState(0)
  const [attempt, setAttempt] = useState(0)
  const [state, setState] = useState<'write' | 'check' | 'right'>('write')
  const [score, setScore] = useState<('ok' | 'again')[]>([])
  const it = order[i]
  const sentence = it.pre !== undefined
  const next = () => {
    setScore((s) => [...s, attempt === 0 ? 'ok' : 'again'])
    setState('write')
    setAttempt(0)
    if (i + 1 < order.length) {
      setI(i + 1)
      setTimeout(() => play(order[i + 1].say.voice, order[i + 1].say.text), 200)
    } else onDone()
  }
  return (
    <>
      <div className="body write-body">
        <div className="write-listen">
          <button className="btn btn-sun listen-big" aria-label="Listen" onClick={() => play(it.say.voice, it.say.text)}>
            <Volume2 size={40} />
          </button>
          <button className="btn btn-mint" aria-label="Listen slowly" onClick={() => play('slow', it.w)}>
            <Turtle size={30} />
          </button>
          {sentence && it.pic && <img className="write-pic" src={img(it.pic)} alt="" draggable={false} />}
          {sentence && (
            <span className="write-sentence">
              {it.pre} <span className={state === 'right' ? 'fill' : 'blank'}>{state === 'right' ? it.w : '_____'}</span> {it.post}
            </span>
          )}
          {!sentence && it.tr && (
            <button className="btn btn-lav" aria-label="Turkish" onClick={() => play('tr', it.tr!)}>
              <MessageSquareText size={26} /> {it.tr}
            </button>
          )}
        </div>
        <Board key={it.w + i + '-' + attempt} word={it.w} locked={state !== 'write'} glow={state === 'right'} />
        <div className="self-check">
          {state === 'write' ? (
            <button className="btn btn-teal big-btn" onClick={() => (setState('check'), play('en', it.w))}>
              <Check size={30} strokeWidth={3} /> Check
            </button>
          ) : (
            <>
              {state === 'check' && (
                <button className="btn btn-orange self-btn" onClick={() => (sfx('pop'), oops(), setAttempt(attempt + 1), setState('write'))}>
                  <RotateCcw size={26} /> Yanlış yazdım, tekrar yazacağım
                </button>
              )}
              <div className={'right-word' + (state === 'right' ? ' glow' : '')} data-testid="answer">
                <Marked w={it.w} mark={it.mark} />
              </div>
              {state === 'check' && (
                <button className="btn btn-teal self-btn" onClick={() => (right(), setState('right'), sentence && play(it.say.voice, it.say.text))}>
                  <Check size={26} strokeWidth={3} /> Doğru yazdım
                </button>
              )}
            </>
          )}
        </div>
      </div>
      <Foot
        left={
          <span className="dots">
            {order.map((x, k) => (
              <span key={x.w + k} className={'dot' + (k < i ? (score[k] === 'ok' ? ' done' : ' half') : k === i ? ' now' : '')} />
            ))}
          </span>
        }
        ready={state === 'right'}
        next={next}
        nextLabel={i + 1 < order.length ? 'Next word' : 'Finish'}
      />
    </>
  )
}
