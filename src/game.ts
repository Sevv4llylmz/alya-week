/**
 * The "game feel" shared by every place: circus tickets for right answers (kept on this device),
 * a streak (3 right in a row = fireworks) and Alya's quick happy / sad reaction.
 * Every activity calls right() or wrong(); the little overlays listen.
 */
import { sayIfIdle, sfx } from './audio'
import { PRAISE } from './content'

type Ev = { kind: 'right' | 'wrong' | 'oops'; streak: number; tickets: number }
const KEY = 'week1:tickets'
let tickets = (() => {
  try {
    return Number(localStorage.getItem(KEY)) || 0
  } catch {
    return 0
  }
})()
let streak = 0
const subs = new Set<(e: Ev) => void>()
export const onGame = (f: (e: Ev) => void) => (subs.add(f), () => void subs.delete(f))
export const getTickets = () => tickets

export function right(opts: { quiet?: boolean; cheer?: boolean } = {}) {
  tickets++
  streak++
  try {
    localStorage.setItem(KEY, String(tickets))
  } catch {
    /* private mode */
  }
  if (!opts.quiet) sfx('good')
  // every third right answer in a row: fireworks and a cheer (after the answer's own sound)
  if (streak % 3 === 0 && opts.cheer !== false) setTimeout(() => (sfx('star'), sayIfIdle('en', PRAISE[(streak / 3) % PRAISE.length])), 1300)
  subs.forEach((f) => f({ kind: 'right', streak, tickets }))
}
/** she says herself that she got it wrong (writing): no buzzer, but it counts as a miss */
export function oops() {
  streak = 0
  subs.forEach((f) => f({ kind: 'oops', streak, tickets }))
}
export function wrong() {
  streak = 0
  sfx('bad')
  subs.forEach((f) => f({ kind: 'wrong', streak, tickets }))
}
