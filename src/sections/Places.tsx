import {
  ACTS,
  DAYS,
  FV,
  LOST_REMEMBER,
  LOST_TALK,
  LOST_WRITE,
  LUNCH_LEARN,
  LUNCH_REMEMBER,
  LUNCH_TALK,
  LUNCH_WRITE,
  LT,
  LoT,
  MARKET_LEARN,
  MARKET_PLAY,
  MARKET_REMEMBER,
  MARKET_TALK,
  MARKET_WRITE,
  MT,
  SHOP,
  STEP,
  STORY,
  STORY_PLAY,
  U_SENT,
  U_WORDS,
  U_PICS,
  VERB_ACTS,
  WEEK_PLAN,
  WEEK_REMEMBER,
  WEEK_TALK,
  WEEK_WRITE,
  WT,
  actById,
  onDays,
  type QA,
  type Talk,
  type WriteWord,
} from '../content'
import { Deck } from '../components/Deck'
import { Quiz, Solved, type Round } from '../components/Quiz'
import { TalkCards } from '../components/Talk'
import { shuffle } from '../components/ui'
import { Balloons } from './games/Balloons'
import { Dice } from './games/Dice'
import { Train } from './games/Train'
import { DayOrder, Poem } from './games/Week'
import { Write, wordItems } from './games/Write'
import { AskTr, Chain, Pic, lineCard, picCard, qaRound } from './common'
import type { StepDef } from './Section'

const remember = (qs: QA[]): StepDef => ({ name: 'Remember?', line: STEP.remember, render: (done) => <Quiz rounds={shuffle(qs).map((q) => qaRound(q))} onDone={done} /> })
const talk = (ts: Talk[]): StepDef => ({ name: 'Talk time', line: STEP.talk, render: (done) => <TalkCards items={ts} onDone={done} /> })
const write = (ws: WriteWord[], count = 6): StepDef => ({ name: 'Write', line: STEP.write, render: (done) => <Write items={wordItems(ws)} count={count} onDone={done} /> })

// ------------------------------------------------------------------ 1 market
const shopRound = (s: (typeof SHOP)[number]): Round => ({
  key: 'shop-' + s.id,
  ask: { voice: 'en', text: MT.shop.en },
  visual: (
    <span className="shop-list">
      <Pic k={'fv/' + s.id} cls="shop-pic" />
      <b>× {s.n}</b>
    </span>
  ),
  caption: <AskTr line={MT.shop} />,
  captionDone: <Solved tr={s.a.tr}>{s.a.en}</Solved>,
  options: [s.a.en, ...s.wrong].map((o) => ({ id: o, body: <span className="opt-text">{o}</span> })),
  answer: s.a.en,
  say: { voice: 'alya', text: s.a.en },
})
export const marketSteps: StepDef[] = [
  {
    name: 'Learn',
    line: STEP.learn,
    render: (done) => (
      <Chain
        onDone={done}
        parts={[
          { line: STEP.learn, render: (d) => <Deck cards={FV.map((f) => picCard(f.id, 'fv/' + f.id, f.w, f.tr))} onDone={d} /> },
          { line: STEP.learn, render: (d) => <Deck cards={MARKET_LEARN.map((m, k) => lineCard('ml' + k, m.pic, m.l, m.l.en.startsWith('Pears are') || m.l.en.startsWith('Corn is') ? 'alya' : 'en'))} onDone={d} /> },
        ]}
      />
    ),
  },
  {
    name: 'Market game',
    line: MT.play,
    render: (done) => (
      <Chain
        onDone={done}
        parts={[
          { line: MT.play, render: (d) => <Quiz rounds={[...shuffle(MARKET_PLAY.slice(0, 5)).slice(0, 4), ...shuffle(MARKET_PLAY.slice(5)).slice(0, 3)].map((q) => qaRound(q))} onDone={d} /> },
          { line: MT.shop, render: (d) => <Quiz rounds={shuffle(SHOP).slice(0, 3).map(shopRound)} onDone={d} /> },
        ]}
      />
    ),
  },
  remember(MARKET_REMEMBER),
  talk(MARKET_TALK),
  write(MARKET_WRITE),
]

// ------------------------------------------------------------------ 2 lunchbox
export const lunchSteps: StepDef[] = [
  { name: 'Learn', line: STEP.learn, render: (done) => <Deck cards={LUNCH_LEARN.map((m, k) => lineCard('lu' + k, m.pic, m.l, /^(Hi|Here|This|Sorry)/.test(m.l.en) ? 'alya' : 'en'))} onDone={done} /> },
  { name: 'Dice game', line: LT.play, render: (done) => <Dice onDone={done} /> },
  remember(LUNCH_REMEMBER),
  talk(LUNCH_TALK),
  write(LUNCH_WRITE),
]

// ------------------------------------------------------------------ 3 my week
const verbRound = (id: string): Round => {
  const a = actById(id)
  return {
    key: 'v-' + id,
    ask: { voice: 'en', text: a.w },
    visual: <Pic k={a.pic} />,
    caption: (
      <span className="q-text">
        <span className="blank">___</span> {a.rest}
      </span>
    ),
    captionDone: <Solved tr={a.tr}>{a.w}</Solved>,
    options: ['go', 'play', 'ride', 'watch'].map((v) => ({ id: v, body: <span className="opt-text">{v}</span> })),
    answer: a.verb,
    say: { voice: 'en', text: a.w },
  }
}
const planRound = (p: (typeof WEEK_PLAN)[number]): Round => {
  const a = actById(p.act)
  const ok = onDays(a, p.day)
  return {
    key: 'p-' + p.act,
    visual: (
      <span className="plan-card">
        <b className="day-tag">{p.day}</b>
        <Pic k={a.pic} cls="plan-pic" />
      </span>
    ),
    caption: <AskTr line={WT.plan} />,
    captionDone: <Solved tr={ok.tr}>{ok.en}</Solved>,
    options: [ok.en, `I ${a.w} on ${p.wrongDay}s.`, `I ${actById(p.wrongAct).w} on ${p.day}s.`].map((o) => ({ id: o, body: <span className="opt-text">{o}</span> })),
    answer: ok.en,
    say: { voice: 'alya', text: ok.en },
  }
}
export const weekSteps: StepDef[] = [
  {
    name: 'Learn',
    line: STEP.learn,
    render: (done) => (
      <Chain
        onDone={done}
        parts={[
          { line: WT.chant, render: (d) => <Deck cards={DAYS.map((x) => picCard(x.w, undefined, x.w, x.tr, { icon: '📅', sub: x.syl }))} onDone={d} /> },
          { line: STEP.learn, render: (d) => <Deck cards={ACTS.map((a) => picCard(a.id, a.pic, a.w, a.tr))} onDone={d} /> },
        ]}
      />
    ),
  },
  {
    name: 'Week game',
    line: WT.order,
    render: (done) => (
      <Chain
        onDone={done}
        parts={[
          { line: WT.order, render: (d) => <DayOrder onDone={d} /> },
          { line: WT.verb, render: (d) => <Quiz rounds={shuffle(VERB_ACTS).slice(0, 4).map(verbRound)} onDone={d} /> },
          { line: WT.plan, render: (d) => <Quiz rounds={shuffle(WEEK_PLAN).slice(0, 4).map(planRound)} onDone={d} /> },
        ]}
      />
    ),
  },
  remember(WEEK_REMEMBER),
  talk(WEEK_TALK),
  {
    name: 'My poem',
    line: WT.poem,
    render: (done) => (
      <Chain
        onDone={done}
        parts={[
          { line: WT.poem, render: (d) => <Poem onDone={d} /> },
          { line: STEP.write, render: (d) => <Write items={wordItems(WEEK_WRITE)} count={5} onDone={d} /> },
        ]}
      />
    ),
  },
]

// ------------------------------------------------------------------ 4 we're lost
export const lostSteps: StepDef[] = [
  { name: 'Story', line: STEP.learn, render: (done) => <Deck cards={STORY.map((s, k) => lineCard('st' + k, s.pic, s.l, 'alya'))} onDone={done} /> },
  { name: 'What do you say?', line: LoT.play, render: (done) => <Quiz rounds={shuffle(STORY_PLAY).slice(0, 8).map((q) => qaRound(q))} onDone={done} /> },
  remember(LOST_REMEMBER),
  talk(LOST_TALK),
  {
    name: 'u sound + Write',
    line: LoT.u,
    render: (done) => (
      <Chain
        onDone={done}
        parts={[
          { line: LoT.u, render: (d) => <Balloons words={U_WORDS} count={4} onDone={d} pic={(w) => (U_PICS.has(w) ? 'u/' + w : undefined)} /> },
          { line: LoT.train, render: (d) => <Train sentences={U_SENT} count={2} onDone={d} /> },
          { line: STEP.write, render: (d) => <Write items={wordItems(LOST_WRITE)} count={4} onDone={d} /> },
        ]}
      />
    ),
  },
]
