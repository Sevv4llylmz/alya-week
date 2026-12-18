import { useEffect, useState } from 'react'
import { Ticket } from 'lucide-react'
import { getTickets, onGame } from '../game'
import { img } from './ui'

/** ticket counter: grows a little every time a ticket is won */
export function TicketBadge() {
  const [n, setN] = useState(getTickets())
  const [bump, setBump] = useState(0)
  useEffect(
    () =>
      onGame((e) => {
        setN(e.tickets)
        if (e.kind === 'right') setBump((b) => b + 1)
      }),
    [],
  )
  return (
    <span className="ticket-badge" key={bump} title="Biletlerin" data-testid="tickets">
      <Ticket size={22} /> {n}
    </span>
  )
}

/** Alya pops up in the corner for a moment (happy or sad), and a burst of fireworks for 3 in a row */
export function Reactions() {
  const [r, setR] = useState<{ k: number; mood: 'happy' | 'sad'; burst: boolean } | null>(null)
  useEffect(
    () =>
      onGame((e) => {
        if (e.kind === 'oops') return
        const k = Date.now()
        setR({ k, mood: e.kind === 'right' ? 'happy' : 'sad', burst: e.kind === 'right' && e.streak > 0 && e.streak % 3 === 0 })
        setTimeout(() => setR((x) => (x && x.k === k ? null : x)), 1500)
      }),
    [],
  )
  if (!r) return null
  return (
    <>
      <img key={'a' + r.k} className={'react-alya ' + r.mood} src={img('alya/' + (r.mood === 'happy' ? 'jump' : 'sad'))} alt="" />
      {r.burst && (
        <div key={'b' + r.k} className="streak" aria-hidden>
          {Array.from({ length: 18 }).map((_, i) => (
            <i key={i} style={{ ['--a' as string]: `${i * 20}deg`, background: ['#f7d77b', '#40c9c6', '#c8a2e0', '#f09bbb', '#e0484f'][i % 5] }} />
          ))}
          <span className="streak-text">3 in a row! ★</span>
        </div>
      )}
    </>
  )
}

/** gym show applause meter: fills with every right answer during the show */
export function ApplauseMeter({ goal }: { goal: number }) {
  const [n, setN] = useState(0)
  useEffect(() => onGame((e) => e.kind === 'right' && setN((x) => x + 1)), [])
  const p = Math.min(1, n / goal)
  return (
    <div className="applause" title="Alkış ölçeri" data-testid="applause">
      <span className="applause-label">Applause</span>
      <span className="applause-bar">
        <span style={{ width: p * 100 + '%' }} />
      </span>
    </div>
  )
}
