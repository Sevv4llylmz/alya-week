import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Eraser, Undo2 } from 'lucide-react'

type Pt = { x: number; y: number }
type Stroke = Pt[]
const INK = '#3d2a66'

/**
 * Writing board: one box per letter (the word length + 2, so the number of boxes does not give the answer away).
 * The child writes with a finger, a pen or the mouse. Nothing is read or judged by the computer:
 * the child compares her writing with the right word herself.
 */
export function Board({ word, locked, glow }: { word: string; locked: boolean; glow: boolean }) {
  const count = Math.min(12, word.length + 2)
  const [strokes, setStrokes] = useState<Stroke[][]>(() => Array.from({ length: count }, () => []))
  const order = useRef<number[]>([]) // which box got the last stroke (for undo)
  const wrap = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState(96)
  const [wrapRows, setWrap] = useState(false)

  useEffect(() => {
    setStrokes(Array.from({ length: count }, () => []))
    order.current = []
  }, [word, count])

  useLayoutEffect(() => {
    const el = wrap.current
    if (!el) return
    const fit = () => {
      const w = el.clientWidth
      const h = el.clientHeight
      // one row when the boxes stay big enough, otherwise two rows (phones)
      const one = Math.min(160, (w - (count - 1) * 8) / count, h - 20)
      const per = Math.ceil(count / 2)
      const two = Math.min(160, (w - (per - 1) * 8) / per, (h - 30) / 2)
      // whichever gives the bigger boxes (tablets upright: two rows of big boxes);
      // on narrow phones the boxes must never be wider than the screen
      const w1 = (w - (count - 1) * 8) / count
      const w2 = (w - (per - 1) * 8) / per
      const rows2 = two > one + 4 || w1 < 40
      const s = rows2 ? Math.min(160, w2, Math.max(40, (h - 30) / 2)) : Math.min(160, w1, Math.max(40, h - 20))
      setSize(Math.max(30, Math.floor(s)))
      setWrap(rows2)
    }
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(el)
    return () => ro.disconnect()
  }, [count])

  const setBox = (i: number, s: Stroke[]) => setStrokes((all) => all.map((x, k) => (k === i ? s : x)))
  const anyInk = strokes.some((s) => s.length)

  return (
    <div className={'board' + (glow ? ' glow' : '')} data-word={import.meta.env.DEV ? word : undefined}>
      <div className="board-boxes" ref={wrap}>
        <div className={'board-row' + (wrapRows ? ' two-rows' : '')} style={wrapRows ? { maxWidth: Math.ceil(count / 2) * (size + 8) + 40 } : undefined}>
          {strokes.map((s, i) => (
            <LetterBox
              key={i}
              size={size}
              strokes={s}
              mark={glow && s.length ? 'ok' : undefined}
              disabled={locked}
              onChange={(ns) => {
                if (ns.length > s.length) order.current.push(i)
                setBox(i, ns)
              }}
            />
          ))}
        </div>
      </div>
      {!locked && (
        <div className="board-tools">
          <button
            className="btn btn-cream"
            aria-label="Undo"
            disabled={!anyInk}
            onClick={() => {
              const i = order.current.pop()
              if (i !== undefined) setBox(i, strokes[i].slice(0, -1))
            }}
          >
            <Undo2 size={26} /> Geri al
          </button>
          <button className="btn btn-cream" aria-label="Clear" disabled={!anyInk} onClick={() => (setStrokes(strokes.map(() => [])), (order.current = []))}>
            <Eraser size={26} /> Temizle
          </button>
        </div>
      )}
    </div>
  )
}

/** one box with handwriting guide lines; strokes are kept in 0..1 coordinates */
function LetterBox({ size, strokes, mark, disabled, onChange }: { size: number; strokes: Stroke[]; mark?: string; disabled: boolean; onChange: (s: Stroke[]) => void }) {
  const cv = useRef<HTMLCanvasElement>(null)
  const drawing = useRef<Stroke | null>(null)
  // our own copy of the strokes: fast pen moves arrive before React re-renders, so the props can be one
  // step behind and would drop the previous stroke
  const mine = useRef(strokes)
  if (!drawing.current) mine.current = strokes

  useEffect(() => {
    const c = cv.current!
    const dpr = window.devicePixelRatio || 1
    c.width = size * dpr
    c.height = size * dpr
    const g = c.getContext('2d')!
    g.setTransform(dpr, 0, 0, dpr, 0, 0)
    g.clearRect(0, 0, size, size)
    // guide lines: top, dashed middle, base line
    g.strokeStyle = '#d8cdee'
    g.lineWidth = 1.5
    for (const [y, dash] of [[0.2, false], [0.5, true], [0.8, false]] as const) {
      g.setLineDash(dash ? [6, 6] : [])
      g.beginPath()
      g.moveTo(4, y * size)
      g.lineTo(size - 4, y * size)
      g.stroke()
    }
    g.setLineDash([])
    g.strokeStyle = INK
    g.lineCap = 'round'
    g.lineJoin = 'round'
    g.lineWidth = Math.max(4, size / 18)
    for (const s of strokes) {
      g.beginPath()
      s.forEach((p, k) => (k ? g.lineTo(p.x * size, p.y * size) : g.moveTo(p.x * size, p.y * size)))
      if (s.length === 1) g.lineTo(s[0].x * size + 0.1, s[0].y * size + 0.1)
      g.stroke()
    }
  }, [strokes, size])

  const pos = (e: React.PointerEvent) => {
    const r = cv.current!.getBoundingClientRect()
    return { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height }
  }
  return (
    <canvas
      ref={cv}
      className={'letter-box' + (mark ? ' mark-' + mark : '') + (disabled ? ' locked' : '')}
      style={{ width: size, height: size }}
      onPointerDown={(e) => {
        if (disabled) return
        try {
          e.currentTarget.setPointerCapture(e.pointerId)
        } catch {
          /* some pens do not allow capture; drawing still works */
        }
        drawing.current = [pos(e)]
        mine.current = [...mine.current, drawing.current]
        onChange(mine.current)
      }}
      onPointerMove={(e) => {
        if (!drawing.current) return
        drawing.current.push(pos(e))
        mine.current = [...mine.current.slice(0, -1), [...drawing.current]]
        onChange(mine.current)
      }}
      onPointerUp={() => (drawing.current = null)}
      onPointerCancel={() => (drawing.current = null)}
    />
  )
}
