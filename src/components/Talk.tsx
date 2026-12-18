import { useEffect, useState } from 'react'
import { Check, Mic, RotateCcw, Volume2 } from 'lucide-react'
import { play } from '../audio'
import { oops, right } from '../game'
import { TALK_UI, type Talk } from '../content'
import { AskTr, Pic } from '../sections/common'
import { Foot } from './ui'

/**
 * Talk time: no answers to choose. The teacher asks, Alya answers out loud by herself, then she hears
 * Alya's model answer and decides: "I said it like that" or "I'll say it again".
 * "Ask" cards turn it round: Alya makes the question for the teacher.
 */
export function TalkCards({ items, onDone, doneLabel = 'Next' }: { items: Talk[]; onDone: () => void; doneLabel?: string }) {
  const [i, setI] = useState(0)
  const [phase, setPhase] = useState<'think' | 'model' | 'ok'>('think')
  const t = items[i]
  useEffect(() => {
    setPhase('think')
    const id = setTimeout(() => play('en', t.q.en), 200)
    return () => clearTimeout(id)
  }, [t.key, t.q.en])
  return (
    <>
      <div className={'body talk' + (t.ask ? ' is-ask' : '')}>
        <div className="talk-pic">
          <Pic k={t.pic} />
        </div>
        <div className="talk-side">
          {t.ask && <div className="ask-badge">🙋 {TALK_UI.ask.en}</div>}
          <div className="talk-q">
            <button className="btn btn-sun round" aria-label="Listen again" onClick={() => play('en', t.q.en)}>
              <Volume2 size={28} />
            </button>
            <AskTr line={t.q} />
          </div>
          {phase === 'think' ? (
            <>
              <div className="talk-hint">
                <Mic size={26} /> {t.ask ? 'Soruyu sen kur ve öğretmenine sor!' : 'Önce kendi cevabını sesli söyle!'}
              </div>
              <button className="btn btn-teal big-btn" onClick={() => (setPhase('model'), play('alya', t.model.en))}>
                <Mic size={28} /> {TALK_UI.said}
              </button>
            </>
          ) : (
            <>
              <button className={'talk-model' + (phase === 'ok' ? ' ok' : '')} onClick={() => play('alya', t.model.en)}>
                <img src={`${import.meta.env.BASE_URL}assets/alya/wave.webp`} alt="" />
                <span>
                  <span className="q-text">{t.model.en}</span>
                  <span className="cap-tr">{t.model.tr}</span>
                </span>
                <Volume2 size={24} />
              </button>
              {phase === 'model' && (
                <div className="talk-check">
                  <button className="btn btn-orange self-btn" onClick={() => (oops(), play('alya', t.model.en))}>
                    <RotateCcw size={24} /> Bir daha söyleyeceğim
                  </button>
                  <button className="btn btn-teal self-btn" onClick={() => (right(), setPhase('ok'))}>
                    <Check size={24} strokeWidth={3} /> Ben de böyle söyledim
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
      <Foot
        left={
          <span className="dots">
            {items.map((x, k) => (
              <span key={x.key} className={'dot' + (k < i || (k === i && phase === 'ok') ? ' done' : k === i ? ' now' : '')} />
            ))}
          </span>
        }
        ready={phase === 'ok'}
        next={() => (i + 1 < items.length ? setI(i + 1) : onDone())}
        nextLabel={i + 1 < items.length ? 'Next' : doneLabel}
      />
    </>
  )
}
