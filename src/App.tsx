import { useEffect, useState } from 'react'
import { ArrowRight, Star } from 'lucide-react'
import { SECTIONS, T, type SectionId } from './content'
import { loadAll, sfx, startMusic, stop } from './audio'
import { Bg, Header, img, usePortrait, useSaved, bgUrl } from './components/ui'
import { Section, type StepDef } from './sections/Section'
import { lostSteps, lunchSteps, marketSteps, weekSteps } from './sections/Places'
import { Final } from './sections/Final'

type Screen = 'start' | 'map' | SectionId
const STEPS: Record<Exclude<SectionId, 'final'>, StepDef[]> = { market: marketSteps, lunch: lunchSteps, week: weekSteps, lost: lostSteps }

/** round clearings painted in the map, in % of the picture (landscape / portrait), one per place */
// (the old town map for now: its lowest clearing is cut off on a 3:4 tablet, so it is not used)
const SPOTS: { l: [number, number]; p: [number, number] }[] = [
  { l: [38.6, 34.5], p: [68, 77.8] },
  { l: [61.9, 35], p: [25, 62.2] },
  { l: [85.5, 35], p: [65.4, 47.8] },
  { l: [20.9, 85], p: [33.5, 35] },
  { l: [49.3, 83.5], p: [58, 24.2] },
  { l: [79, 84.5], p: [33, 14.4] },
]

export default function App() {
  const [screen, setScreen] = useState<Screen>('start')
  const [stars, setStars] = useSaved<SectionId[]>('stars', [])
  const [won, setWon] = useState<SectionId | null>(null)
  const go = (s: Screen) => {
    stop()
    setScreen(s)
  }
  return (
    <div className="app">
      {screen === 'start' && <Start onReady={() => go('map')} />}
      {screen === 'map' && <MapScreen stars={stars} go={go} won={won} clearWon={() => setWon(null)} />}
      {screen === 'final' && (
        <Final
          back={() => go('map')}
          finish={() => {
            if (!stars.includes('final')) setStars([...stars, 'final'])
          }}
        />
      )}
      {screen !== 'start' && screen !== 'map' && screen !== 'final' && (
        <Section
          key={screen}
          id={screen}
          steps={STEPS[screen]}
          back={() => go('map')}
          finish={() => {
            if (!stars.includes(screen)) setStars([...stars, screen])
            setWon(screen)
          }}
        />
      )}
    </div>
  )
}

function Start({ onReady }: { onReady: () => void }) {
  const [p, setP] = useState<number | null>(null)
  return (
    <div className="screen start-screen">
      <Bg name="harita" />
      <div className="start-wrap">
        <img className="hero" src={img('bask/stand')} alt="Alya" />
        <div className="panel start-card">
          <h1 className="title">Alya’s Big Week</h1>
          <div className="tr big">Alya’nın Büyük Haftası</div>
          <div className="steps-mini">
            {SECTIONS.map((s) => (
              <span key={s.id}>
                {s.icon} {s.en}
              </span>
            ))}
          </div>
          {p === null ? (
            <button
              className="btn btn-teal huge"
              onClick={async () => {
                setP(0)
                await loadAll((d, t) => setP(Math.round((d / t) * 100)))
                startMusic()
                onReady()
              }}
            >
              Start! <ArrowRight size={34} />
            </button>
          ) : (
            <div className="loading">
              <div className="bar">
                <span style={{ width: p + '%' }} />
              </div>
              <div className="tr">Sesler hazırlanıyor… {p}%</div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

/** the town map: the picture is shown whole (no cropping), the places are buttons on the painted clearings */
function MapScreen({ stars, go, won, clearWon }: { stars: SectionId[]; go: (s: Screen) => void; won: SectionId | null; clearWon: () => void }) {
  const portrait = usePortrait()
  // Alya stands at the last place she visited and walks to the next one before it opens
  const [at, setAt] = useSaved<number>('alya-at', 0)
  const [walking, setWalking] = useState(false)
  const pos = (k: number) => (portrait ? SPOTS[k].p : SPOTS[k].l)
  const [ax, ay] = pos(at)
  const enter = (k: number) => {
    if (walking) return
    const s = SECTIONS[k]
    clearWon()
    if (k === at) return go(s.id)
    setWalking(true)
    setAt(k)
    sfx('pop')
    setTimeout(() => go(s.id), 950)
  }
  useEffect(() => {
    if (won) sfx('star')
  }, [won])
  return (
    <div className="screen map-screen">
      {/* one picture for the whole screen; the places sit right on its painted clearings */}
      <div className="map-cover" style={{ ['--map' as string]: `url(${bgUrl('harita', portrait)})` }}>
        <div className={'map-box ' + (portrait ? 'p' : 'l')}>
          <img src={bgUrl('harita', portrait)} alt="" draggable={false} />
          {SPOTS.slice(0, SECTIONS.length).map((sp, k) => {
            const s = SECTIONS[k]
            const [x, y] = portrait ? sp.p : sp.l
            return (
              <button
                key={k}
                className={'spot' + (s ? '' : ' locked') + (s && stars.includes(s.id) ? ' has-star' : '') + (s && won === s.id ? ' just-won' : '')}
                style={{ left: x + '%', top: y + '%' }}
                onClick={() => enter(k)}
                aria-label={s ? s.en : 'Soon'}
              >
                <span className="spot-num">{s.n}</span>
                <span className="spot-label">
                  {s ? s.en : 'Soon'}
                  <small>{s ? s.tr : 'Yakında'}</small>
                </span>
                {s && stars.includes(s.id) && (
                  <span className="spot-star">
                    <Star size={26} fill="#f7d77b" color="#e0a72e" />
                  </span>
                )}
              </button>
            )
          })}
          <img className={'map-alya' + (walking ? ' walking' : '')} src={img(walking ? 'bask/dribble' : 'bask/stand')} alt="Alya" style={{ left: ax + '%', top: ay + '%' }} />
        </div>
      </div>
      <Header line={T.map} pose={won ? 'teacher/clap' : 'teacher/talk'} />
    </div>
  )
}
