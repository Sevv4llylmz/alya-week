import { useLayoutEffect, useState, type ReactNode } from 'react'
import type { Line, QA, Voice } from '../content'
import type { FlipCard } from '../components/Deck'
import { type Round } from '../components/Quiz'
import { useStepLine } from './Section'
import { img } from '../components/ui'
import { play } from '../audio'

/** a long question with its own pink TR button: the Turkish appears under it and is read aloud */
export function AskTr({ line }: { line: Line }) {
  const [open, setOpen] = useState(false)
  return (
    <span className="q-text ask-tr">
      <span>
        {line.en}{' '}
        <button
          className="tr-mini"
          aria-label="Türkçesi"
          onClick={(e) => {
            e.stopPropagation()
            setOpen(true)
            play('tr', line.tr)
          }}
        >
          TR
        </button>
      </span>
      {open && <small>{line.tr}</small>}
    </span>
  )
}

/** a picture from public/assets; if it is missing (not drawn yet) the emoji stands in */
export function Pic({ k, cls = 'big-pic', icon }: { k?: string; cls?: string; icon?: string }) {
  // remember WHICH picture failed: React may reuse this component for the next picture
  const [bad, setBad] = useState<string | null>(null)
  if (!k || bad === k) return icon ? <span className={cls + ' emoji-pic'}>{icon}</span> : null
  return <img className={cls} src={img(k)} alt="" draggable={false} onError={() => setBad(k)} />
}

/** a quiz round from a question with three answers; the answer is heard in Alya's voice */
export const qaRound = (q: QA, extra: Partial<Round> = {}): Round => {
  const listen = q.key === 'w-thu'
  return {
    key: q.key,
    ask: { voice: 'en', text: q.ask.en },
    visual: q.pic ? (
      <Pic k={q.pic} icon={q.icon} />
    ) : (
      <span className="emoji-card">
        <span>{q.icon}</span>
        {!listen && q.cap && <b>{q.cap}</b>}
      </span>
    ),
    caption: listen ? (
      <span className="q-text">{q.cap}</span>
    ) : (
      <>
        {q.cap && q.pic && <span className="situation">{q.cap}</span>}
        <AskTr line={q.ask} />
      </>
    ),
    // the question stays on screen (question + answer together); the Turkish appears in the green answer
    options: [q.answer.en, ...q.wrong].map((o) => ({ id: o, body: <span className="opt-text">{o}</span>, tr: o === q.answer.en ? q.answer.tr : undefined })),
    answer: q.answer.en,
    say: { voice: 'alya', text: q.answer.en },
    layout: 'words',
    ...extra,
  }
}

/** a flash card: picture and English on the front, Turkish on the back */
export const picCard = (key: string, pic: string | undefined, en: string, tr: string, opts: { voice?: Voice; icon?: string; big?: boolean; sub?: string } = {}): FlipCard => ({
  key,
  front: (
    <>
      <Pic k={pic} cls="card-pic" icon={opts.icon} />
      <span className={opts.big === false ? 'card-sentence' : 'big-word'}>{en}</span>
      {opts.sub && <span className="syll">{opts.sub}</span>}
    </>
  ),
  back: <span className={opts.big === false ? 'card-sentence tr-s' : 'big-tr'}>{tr}</span>,
  say: [{ voice: opts.voice ?? 'en', text: en }],
  sayBack: [{ voice: 'tr', text: tr }],
})
/** a sentence card */
export const lineCard = (key: string, pic: string | undefined, l: Line, voice: Voice = 'en', icon?: string) => picCard(key, pic, l.en, l.tr, { voice, icon, big: false })

/**
 * Several small games in one step. A part with its own instruction puts it in the teacher's bubble
 * at the top (the one place for instructions, with its TR button and speaker); nothing is repeated
 * above the game.
 */
export function Chain({ parts, onDone }: { parts: { line?: Line; render: (done: () => void) => ReactNode }[]; onDone: () => void }) {
  const [k, setK] = useState(0)
  const setLine = useStepLine()
  const part = parts[k]
  useLayoutEffect(() => {
    if (k > 0 && part.line) setLine(part.line)
  }, [k, part.line, setLine])
  return (
    <div className="chain" key={k}>
      {part.render(() => (k + 1 < parts.length ? setK(k + 1) : onDone()))}
    </div>
  )
}
