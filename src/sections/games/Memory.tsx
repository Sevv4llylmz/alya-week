import { useMemo, useRef, useState } from 'react'
import { play, sfx } from '../../audio'
import { right } from '../../game'
import { Foot, img, shuffle } from '../../components/ui'

export interface MemoryItem {
  id: string
  pic: string
  word: string
}
/** Curtain memory: 12 small curtains hide 6 pictures and their 6 words. Open two, find the pairs. */
export function Memory({ items, onDone }: { items: MemoryItem[]; onDone: () => void }) {
  const cards = useMemo(() => {
    const six = shuffle(items).slice(0, 6)
    return shuffle(six.flatMap((m) => [{ key: m.id + '-p', f: m.id, m, pic: true }, { key: m.id + '-w', f: m.id, m, pic: false }]))
  }, [items])
  const [open, setOpen] = useState<string[]>([])
  const [found, setFound] = useState<string[]>([])
  const lock = useRef(false)
  const all = found.length === 6

  function flip(c: (typeof cards)[number]) {
    if (lock.current || open.includes(c.key) || found.includes(c.f)) return
    sfx('pop')
    const now = [...open, c.key]
    setOpen(now)
    if (now.length < 2) return
    lock.current = true
    const [a, b] = now.map((k) => cards.find((x) => x.key === k)!)
    if (a.f === b.f) {
      setTimeout(() => {
        const f2 = [...found, a.f]
        setFound(f2)
        setOpen([])
        lock.current = false
        right({ quiet: true })
        play('en', a.m.word)
        if (f2.length === 6) setTimeout(() => sfx('applause'), 700)
      }, 350)
    } else
      setTimeout(() => {
        setOpen([])
        lock.current = false
      }, 1100)
  }
  return (
    <>
      <div className="body memory-body">
        <div className="memory-grid">
          {cards.map((c) => {
            const up = open.includes(c.key) || found.includes(c.f)
            return (
              <button key={c.key} className={'curtain-card' + (up ? ' up' : '') + (found.includes(c.f) ? ' found' : '')} onClick={() => flip(c)} data-f={c.f} aria-label={up ? c.m.word : 'closed curtain'}>
                <span className="cc-inside">{c.pic ? <img src={img(c.m.pic)} alt="" draggable={false} /> : <span className="cc-word">{c.m.word}</span>}</span>
                <span className="cc-curtain left" />
                <span className="cc-curtain right" />
              </button>
            )
          })}
        </div>
      </div>
      <Foot left={<span className="all-progress">{all ? <span className="ok">Bravo! Hepsini buldun!</span> : <>Eşler: {found.length} / 6</>}</span>} ready={all} next={onDone} />
    </>
  )
}
