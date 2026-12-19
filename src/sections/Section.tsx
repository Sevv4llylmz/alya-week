import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { useFit } from '../fit'
import { Map as MapIcon, Star, Ticket } from 'lucide-react'
import { SECTIONS, T, type Line, type SectionId } from '../content'
import { Bg, Header, Steps, img, useSaved } from '../components/ui'
import { say, sfx, stop } from '../audio'
import { Reactions, TicketBadge } from '../components/Fun'
import { getTickets } from '../game'

/** a part of a step may change the teacher's instruction at the top */
const LineCtx = createContext<(l: Line) => void>(() => {})
export const useStepLine = () => useContext(LineCtx)

export interface StepDef {
  name: string
  line: Line
  render: (done: () => void) => ReactNode
}

/** a place on the map: background, teacher on top, step bar, then the steps one after another */
export function Section({ id, steps, back, finish }: { id: SectionId; steps: StepDef[]; back: () => void; finish: () => void }) {
  const meta = SECTIONS.find((s) => s.id === id)!
  const [saved, setSaved] = useSaved<number>('step-' + id, 0)
  const [at, setAt] = useState(Math.min(saved, steps.length - 1))
  const [won, setWon] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  useFit(root)
  const step = steps[at]
  const [partLine, setPartLine] = useState<{ at: number; line: Line } | null>(null)
  const line = partLine && partLine.at === at ? partLine.line : step.line
  const setLine = useCallback((l: Line) => setPartLine({ at, line: l }), [at])
  // a tap on the step bar stops the sound; going on by itself lets the last answer finish
  const go = (k: number, tapped = true) => {
    if (tapped) stop()
    setAt(k)
    setSaved(k)
  }
  return (
    <div className="screen" ref={root}>
      <Bg name={meta.bg} />
      <Header line={line} back={back} n={meta.n} title={`${meta.en} · ${meta.tr}`} />
      <div className="steps-row">
        <Steps names={steps.map((s) => s.name)} at={at} onPick={go} />
        <TicketBadge />
      </div>
      <Reactions />
      <LineCtx.Provider value={setLine}>
      <div className="step-area" key={at}>
        {step.render(() => {
          if (at + 1 < steps.length) go(at + 1, false)
          else {
            setSaved(0)
            setWon(true)
            finish() // the star is given now, whichever button she uses to leave
          }
        })}
      </div>
      </LineCtx.Provider>
      {won && <WinCard title={`${meta.en} · ${meta.tr}`} onMap={back} />}
    </div>
  )
}

/** the big "You did it!" card at the end of a place, like in the other games */
function WinCard({ title, onMap }: { title: string; onMap: () => void }) {
  const line = T.sectionDone
  useEffect(() => {
    sfx('star')
    sfx('applause')
    return say({ voice: 'en', text: line.en }, 400)
  }, [line.en])
  return (
    <div className="win-overlay" data-testid="win">
      <div className="confetti" aria-hidden>
        {Array.from({ length: 36 }).map((_, i) => (
          <i key={i} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i % 9) * 0.25}s`, background: ['#f7d77b', '#40c9c6', '#c8a2e0', '#f09bbb', '#3fae6a'][i % 5] }} />
        ))}
      </div>
      <div className="win-wrap">
        <img className="win-alya" src={img('bask/yay')} alt="" />
        <div className="panel win-card">
          <div className="win-stars">
            <Star size={54} fill="#f7d77b" color="#e0a72e" />
            <Star size={78} fill="#f7d77b" color="#e0a72e" />
            <Star size={54} fill="#f7d77b" color="#e0a72e" />
          </div>
          <h1 className="title">You did it!</h1>
          <div className="tr big">Başardın!</div>
          <div className="win-place">{title}</div>
          <div className="win-tickets"><Ticket size={24} /> {getTickets()}</div>
          <button className="btn btn-teal big-btn pulse" onClick={onMap}>
            <MapIcon size={28} /> Map
          </button>
        </div>
      </div>
    </div>
  )
}
