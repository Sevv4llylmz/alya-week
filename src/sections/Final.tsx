import { useEffect, useMemo, useRef, useState } from 'react'
import { useFit } from '../fit'
import { Check, Map as MapIcon, Mic, RotateCcw, Trophy, Volume2, X } from 'lucide-react'
import { FINAL_Q, FINAL_TALK, FT, SPELLS, WHICH, type QA, type Spell, type Talk } from '../content'
import { play, say, sfx } from '../audio'
import { right as won, wrong as missed } from '../game'
import { Bg, Choice, Header, img, shuffle, type Mark } from '../components/ui'
import { TicketBadge } from '../components/Fun'
import { AskTr, Pic } from './common'

type Shot = { kind: 'qa'; q: QA } | { kind: 'talk'; t: Talk } | { kind: 'spell'; s: Spell }
type Pose = 'dribble' | 'shoot' | 'yay' | 'miss' | 'stand' | 'layup'

/** four quarters; every quarter: its questions in a new order plus one "say it" or one spelling shot */
function makeShots(): Shot[][] {
  const spells = shuffle(SPELLS)
  return FINAL_Q.map((qs, k) => {
    const list: Shot[] = shuffle(qs).map((q) => ({ kind: 'qa', q }))
    const extra: Shot = k % 2 === 0 ? { kind: 'talk', t: FINAL_TALK[k] } : { kind: 'spell', s: spells[k] }
    list.splice(2, 0, extra)
    if (k === 3) list.push({ kind: 'spell', s: spells[0] })
    return list
  })
}

/**
 * The basketball final: Alya against Zoe. A right answer at the first try is a basket for Alya (+2);
 * a wrong answer is a miss and Zoe scores (+2). She still finds the right answer before the next shot.
 */
export function Final({ back, finish }: { back: () => void; finish: () => void }) {
  const root = useRef<HTMLDivElement>(null)
  useFit(root)
  const [shots, setShots] = useState(makeShots)
  const [started, setStarted] = useState(false)
  const [qi, setQi] = useState(0)
  const [si, setSi] = useState(0)
  const [alya, setAlya] = useState(0)
  const [zoe, setZoe] = useState(0)
  const [pose, setPose] = useState<Pose>('dribble')
  const [zoePose, setZoePose] = useState<'dribble' | 'shoot' | 'block' | 'sad'>('dribble')
  const [ball, setBall] = useState<'' | 'in' | 'out' | 'zoe'>('')
  const [first, setFirst] = useState(true)
  const [solved, setSolved] = useState(false)
  // Next shot appears when the answer has been heard to the end
  const [heard, setHeard] = useState(false)
  const [bad, setBad] = useState<string[]>([])
  const [talkPhase, setTalkPhase] = useState<'think' | 'model'>('think')
  const [banner, setBanner] = useState<string | null>(null)
  const [end, setEnd] = useState(false)
  const shot = shots[qi]?.[si]
  const total = shots.reduce((n, q) => n + q.length, 0)
  const doneCount = shots.slice(0, qi).reduce((n, q) => n + q.length, 0) + si

  const line = !started ? FT.start : shot?.kind === 'talk' ? FT.say : shot?.kind === 'spell' ? WHICH : shot ? shot.q.ask : FT.start
  const opts = useMemo(() => {
    if (!shot || shot.kind === 'talk') return []
    if (shot.kind === 'spell') return shuffle([shot.s.w, ...shot.s.bad])
    return shuffle([shot.q.answer.en, ...shot.q.wrong])
  }, [shot])
  const answer = !shot ? '' : shot.kind === 'spell' ? shot.s.w : shot.kind === 'qa' ? shot.q.answer.en : ''

  useEffect(() => {
    if (!started || !shot) return
    setFirst(true)
    setSolved(false)
    setHeard(false)
    setBad([])
    setTalkPhase('think')
    setPose('dribble')
    setZoePose('dribble')
    setBall('')
    if (shot.kind === 'spell') {
      return say({ voice: 'en', text: shot.s.w }, 900)
    }
    if (shot.kind === 'talk') {
      return say({ voice: 'en', text: shot.t.q.en }, 900)
    }
  }, [started, qi, si])

  function score(ok: boolean) {
    if (ok) {
      won({ cheer: false })
      setPose('shoot')
      setBall('in')
      setTimeout(() => (sfx('ding'), sfx('applause'), setAlya((a) => a + 2), setPose('yay'), setZoePose('sad')), 900)
    } else {
      missed()
      setPose('shoot')
      setBall('out')
      setTimeout(() => (sfx('aww'), setPose('miss'), setZoePose('shoot'), setBall('zoe')), 900)
      setTimeout(() => setZoe((z) => z + 2), 1500)
    }
  }
  function choose(o: string) {
    if (solved) return
    if (o === answer) {
      setSolved(true)
      // heard after the ball has flown; a quick "Next shot" does not cut it (the next question waits)
      void say({ voice: shot!.kind === 'qa' ? 'alya' : 'en', text: answer }, first ? 1300 : 200).done.then(() => setHeard(true))
      if (first) score(true)
      else sfx('good')
    } else {
      setBad((b) => [...b, o])
      if (first) {
        setFirst(false)
        score(false)
      } else sfx('bad')
    }
  }
  function next() {
    if (si + 1 < shots[qi].length) return setSi(si + 1)
    if (qi + 1 < shots.length) {
      setBanner(FT.q[qi + 1].en)
      sfx('whistle')
      setTimeout(() => setBanner(null), 1600)
      setQi(qi + 1)
      setSi(0)
      return
    }
    setEnd(true)
    finish()
  }
  const mark = (o: string): Mark => (solved ? (o === answer ? 'right' : 'dim') : bad.includes(o) ? 'wrong' : bad.length >= 2 && o === answer ? 'show' : 'idle')
  const coach = !started ? 'coach/whistle' : pose === 'yay' ? 'coach/clap' : pose === 'miss' ? 'coach/point' : 'coach/thumbs'
  const win = alya > zoe

  return (
    <div className="screen final-screen" ref={root}>
      <Bg name="basket-saha" />
      <Header line={line} back={back} n={5} title="Basketball Final · Basketbol Finali" pose={coach} />
      <div className="scoreboard" data-testid="score">
        <span className="sb-team a">
          ALYA <b>{alya}</b>
        </span>
        <span className="sb-mid">
          <span className="sb-q">Q{qi + 1}</span>
          <span className="sb-dots">
            {Array.from({ length: total }).map((_, k) => (
              <i key={k} className={k < doneCount ? 'd' : k === doneCount ? 'n' : ''} />
            ))}
          </span>
        </span>
        <span className="sb-team z">
          <b>{zoe}</b> ZOE
        </span>
        <TicketBadge />
      </div>
      <div className="court">
        <img className={'c-alya pose-' + pose} src={img('bask/' + pose)} alt="Alya" />
        <img className="c-hoop" src={img('gear/hoop')} alt="" />
        <img className={'c-zoe pose-' + zoePose} src={img('zoe/' + zoePose)} alt="Zoe" />
        {ball && <img key={ball + doneCount} className={'c-ball ball-' + ball} src={img('gear/ball')} alt="" />}
        {pose === 'yay' && <span className="plus-two">+2</span>}
      </div>
      <div className="panel final-q">
        {!started ? (
          <div className="final-start">
            <img src={img('bask/stand')} alt="" />
            <span className="vs">VS</span>
            <img src={img('zoe/dribble')} alt="" />
            <button
              className="btn btn-teal big-btn pulse"
              onClick={() => {
                sfx('whistle')
                setBanner(FT.q[0].en)
                setTimeout(() => setBanner(null), 1600)
                setStarted(true)
              }}
            >
              🏀 Start the match!
            </button>
          </div>
        ) : shot && shot.kind === 'talk' ? (
          <div className="final-talk">
            <Pic k={shot.t.pic} cls="fq-pic" />
            <div className="fq-side">
              <div className="talk-q">
                <button className="btn btn-sun round" aria-label="Listen again" onClick={() => play('en', shot.t.q.en)}>
                  <Volume2 size={26} />
                </button>
                <AskTr line={shot.t.q} />
              </div>
              {talkPhase === 'think' ? (
                <button className="btn btn-teal big-btn" onClick={() => (setTalkPhase('model'), play('alya', shot.t.model.en))}>
                  <Mic size={26} /> Söyledim
                </button>
              ) : (
                <>
                  <div className="talk-model ok">
                    <span>
                      <span className="q-text">{shot.t.model.en}</span>
                      <span className="cap-tr">{shot.t.model.tr}</span>
                    </span>
                  </div>
                  {!solved && (
                    <div className="talk-check">
                      <button className="btn btn-orange self-btn" onClick={() => (setSolved(true), setHeard(true), setFirst(false), score(false))}>
                        <X size={24} /> Söyleyemedim
                      </button>
                      <button className="btn btn-teal self-btn" onClick={() => (setSolved(true), setHeard(true), score(true))}>
                        <Check size={24} strokeWidth={3} /> Doğru söyledim
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        ) : shot ? (
          <div className="final-qa">
            {shot.kind === 'qa' ? (
              shot.q.pic ? (
                <Pic k={shot.q.pic} cls="fq-pic" icon={shot.q.icon} />
              ) : (
                <span className="emoji-card small">{shot.q.icon}</span>
              )
            ) : (
              <button className="btn btn-sun listen-big" aria-label="Listen" onClick={() => play('en', shot.s.w)}>
                <Volume2 size={36} />
              </button>
            )}
            <div className="fq-side">
              <div className="caption">
                {shot.kind === 'spell' ? (
                  <span className="q-text">
                    {WHICH.en} <small className="cap-tr">({shot.s.tr})</small>
                  </span>
                ) : (
                  <>
                    {shot.q.cap && shot.q.pic && <span className="situation">{shot.q.cap}</span>}
                    {shot.q.key === 'w-thu' ? <span className="q-text">{shot.q.cap}</span> : <AskTr line={shot.q.ask} />}
                  </>
                )}
              </div>
              <div className={'options words' + (shot.kind === 'spell' ? ' spell' : '')}>
                {opts.map((o) => (
                  <Choice key={o} mark={mark(o)} onClick={() => choose(o)}>
                    <span className="opt-text">{o}</span>
                    {mark(o) === 'right' && shot.kind === 'qa' && <span className="opt-tr">{shot.q.answer.tr}</span>}
                  </Choice>
                ))}
              </div>
            </div>
          </div>
        ) : null}
        {started && solved && heard && !end && (
          <button className="btn btn-teal big-btn pulse final-next" onClick={next}>
            {si + 1 < (shots[qi]?.length ?? 0) || qi + 1 < shots.length ? 'Next shot' : 'Final whistle'} 🏀
          </button>
        )}
      </div>
      {banner && <div className="q-banner">{banner}</div>}
      {end && (
        <EndCard
          win={win}
          alya={alya}
          zoe={zoe}
          onMap={back}
          again={() => {
            setShots(makeShots())
            setQi(0)
            setSi(0)
            setAlya(0)
            setZoe(0)
            setEnd(false)
            setStarted(false)
          }}
        />
      )}
    </div>
  )
}

function EndCard({ win, alya, zoe, onMap, again }: { win: boolean; alya: number; zoe: number; onMap: () => void; again: () => void }) {
  useEffect(() => {
    sfx('whistle')
    const t = setTimeout(() => sfx(win ? 'applause' : 'aww'), 600)
    const off = say({ voice: 'en', text: win ? FT.win.en : FT.lose.en }, 600)
    return () => (clearTimeout(t), off())
  }, [win])
  return (
    <div className="win-overlay" data-testid="win">
      {win && (
        <div className="confetti" aria-hidden>
          {Array.from({ length: 36 }).map((_, i) => (
            <i key={i} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i % 9) * 0.25}s`, background: ['#f7d77b', '#40c9c6', '#c8a2e0', '#f09bbb', '#3fae6a'][i % 5] }} />
          ))}
        </div>
      )}
      <div className="win-wrap">
        <img className="win-alya" src={img(win ? 'bask/yay' : 'bask/miss')} alt="" />
        <div className="panel win-card">
          {win && (
            <div className="win-stars">
              <img className="trophy" src={img('gear/trophy')} alt="" />
              <img className="medal" src={img('gear/medal')} alt="" />
            </div>
          )}
          <h1 className="title">{win ? 'Champion!' : 'Good game!'}</h1>
          <div className="tr big">{win ? 'Şampiyon sensin!' : 'Güzel maçtı! Bir daha oynayalım mı?'}</div>
          <div className="final-score">
            ALYA {alya} : {zoe} ZOE
          </div>
          <div className="end-btns">
            <button className="btn btn-cream big-btn" onClick={again}>
              <RotateCcw size={26} /> Play again
            </button>
            <button className="btn btn-teal big-btn pulse" onClick={onMap}>
              {win ? <Trophy size={26} /> : <MapIcon size={26} />} Map
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
