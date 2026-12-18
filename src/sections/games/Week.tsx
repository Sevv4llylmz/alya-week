import { useMemo, useState } from 'react'
import { Play } from 'lucide-react'
import { ACTS, DAYS, POEM_END, POEM_TITLE, WT, poemLine, type Act } from '../../content'
import { play, say, sfx } from '../../audio'
import { right, wrong } from '../../game'
import { Foot, shuffle } from '../../components/ui'
import { Pic } from '../common'

/** tap the days in order, Monday first; at the end the days chant is heard */
export function DayOrder({ onDone }: { onDone: () => void }) {
  const chips = useMemo(() => shuffle(DAYS), [])
  const [done, setDone] = useState(0)
  const [shake, setShake] = useState<string | null>(null)
  const all = done === DAYS.length
  function tap(w: string) {
    if (all) return
    if (w === DAYS[done].w) {
      play('en', w)
      setDone(done + 1)
      if (done + 1 === DAYS.length) {
        right()
        say({ voice: 'en', text: WT.chant.en }, 300)
      } else sfx('pop')
    } else {
      wrong()
      setShake(w)
      setTimeout(() => setShake(null), 500)
    }
  }
  return (
    <>
      <div className="body dayorder">
        <div className="week-row">
          {DAYS.map((d, k) => (
            <span key={d.w} className={'week-slot' + (k < done ? ' filled' : k === done ? ' next' : '')}>
              {k < done ? d.w : k + 1}
            </span>
          ))}
        </div>
        <div className="day-chips">
          {chips.map((d) => {
            const used = DAYS.findIndex((x) => x.w === d.w) < done
            return (
              <button key={d.w} className={'card day-chip' + (used ? ' used' : '') + (shake === d.w ? ' is-wrong' : '')} disabled={used} onClick={() => tap(d.w)}>
                {d.w}
                <small>{d.tr}</small>
              </button>
            )
          })}
        </div>
      </div>
      <Foot left={<span className="all-progress">{all ? <span className="ok">Bravo! Bütün günler sırada!</span> : <>{done} / 7</>}</span>} ready={all} next={onDone} />
    </>
  )
}

/** "My perfect week": she chooses an activity for every day and the poem builds itself; then she reads it aloud */
export function Poem({ onDone }: { onDone: () => void }) {
  const choices = useMemo(() => DAYS.map(() => shuffle(ACTS).slice(0, 4)), [])
  const [lines, setLines] = useState<Act[]>([])
  const d = lines.length
  const all = d === DAYS.length
  const [read, setRead] = useState(false)
  async function readAll() {
    setRead(true)
    if (!(await play('alya', POEM_TITLE.en))) return
    for (let k = 0; k < lines.length; k++) if (!(await play('alya', poemLine(lines[k], DAYS[k].w).en))) return
    await play('alya', POEM_END.en)
  }
  return (
    <>
      <div className="body poem-body">
        <div className="poem-paper">
          <div className="poem-title">{POEM_TITLE.en}</div>
          {lines.map((a, k) => (
            <button key={k} className="poem-line" onClick={() => play('alya', poemLine(a, DAYS[k].w).en)}>
              On <b>{DAYS[k].w}s</b> I {a.w}.
            </button>
          ))}
          {!all && (
            <div className="poem-line next">
              On <b>{DAYS[d].w}s</b> I …
            </div>
          )}
          {all && <div className="poem-line end">{POEM_END.en}</div>}
        </div>
        <div className="poem-pick">
          {!all ? (
            <>
              <div className="q-text">
                {DAYS[d].w}? <small className="cap-tr">{DAYS[d].tr}</small>
              </div>
              <div className="act-grid">
                {choices[d].map((a) => (
                  <button
                    key={a.id}
                    className="card act-card"
                    onClick={() => {
                      sfx('pop')
                      play('alya', poemLine(a, DAYS[d].w).en)
                      setLines([...lines, a])
                      if (d + 1 === DAYS.length) right()
                    }}
                  >
                    <Pic k={a.pic} cls="act-pic" />
                    <span>{a.w}</span>
                  </button>
                ))}
              </div>
            </>
          ) : (
            <button className="btn btn-sun big-btn" onClick={readAll}>
              <Play size={28} /> {WT.read.en}
            </button>
          )}
        </div>
      </div>
      <Foot left={<span className="all-progress">{all ? <span className="ok">{read ? 'Harika şiir!' : 'Şimdi şiirini sesli oku!'}</span> : <>{d} / 7</>}</span>} ready={all} next={onDone} />
    </>
  )
}
