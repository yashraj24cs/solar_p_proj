import { Suspense, useEffect, useState, type ComponentType } from 'react'
import {
  SolarConstruct,
  SolarExplore,
  SolarInvestigate,
  SolarLab,
  SolarWhatIf,
} from './SolarActivities'
import SolarSimulation from './SolarSimulation'
import { message, post, solarHints } from './solarTypes'
import type { SolarActivity, SolarAttempt, SolarModule, SolarResult, SolarSession, TrialProps } from './solarTypes'
import './app.css'

const route: SolarModule[] = ['solar-explore', 'solar-lab', 'solar-construct', 'solar-what-if', 'solar-investigate']
const activities: Record<SolarModule, ComponentType<TrialProps>> = {
  'solar-explore': SolarExplore,
  'solar-lab': SolarLab,
  'solar-construct': SolarConstruct,
  'solar-what-if': SolarWhatIf,
  'solar-investigate': SolarInvestigate,
}
const labels: Record<SolarModule, string> = {
  'solar-explore': 'Explore',
  'solar-lab': 'Lab',
  'solar-construct': 'Construct',
  'solar-what-if': 'What If?',
  'solar-investigate': 'Investigate',
}
const overview = 'solar-overview'
type Page = SolarModule | typeof overview

function currentPage(): Page {
  const hash = window.location.hash.slice(1) as Page
  return hash === overview || route.includes(hash as SolarModule) ? hash : overview
}

function loadProgress() {
  const empty = { completed: {}, latest: {}, history: [], total: 0 }
  const stored = localStorage.getItem('solar-panel-progress')
  if (!stored) return empty
  try {
    return JSON.parse(stored) as SolarSession['progress']
  } catch (error) {
    console.warn('Ignoring unreadable solar progress.', error)
    localStorage.removeItem('solar-panel-progress')
    return empty
  }
}

function Plot({ result }: { result: SolarResult }) {
  const plot = result.plot
  if (!plot) return null
  const xs = plot.points.map(([x]) => x)
  const ys = plot.points.map(([, y]) => y)
  const minX = Math.min(...xs)
  const maxX = Math.max(...xs)
  const maxY = Math.max(...ys, 1)
  const coords = plot.points.map(([x, y]) => [20 + ((x - minX) / Math.max(maxX - minX, 1)) * 360, 150 - (y / maxY) * 125] as const)
  return <section className="solar-result"><h3>{result.headline}</h3><p>{result.detail}</p><dl>{Object.entries(result.readings).map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl><svg viewBox="0 0 400 180" role="img" aria-label={`${plot.y_label} by ${plot.x_label}`}><polyline points={coords.map(([x, y]) => `${x},${y}`).join(' ')} fill="none" stroke="#ffc86e" strokeWidth="3" />{coords.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="3" fill="#ffc86e" />)}</svg><small>{plot.x_label} → {plot.y_label}</small></section>
}

export default function App() {
  const [page, setPage] = useState<Page>(currentPage)
  const [session, setSession] = useState<SolarSession | null>(null)
  const [error, setError] = useState('')
  const [saveError, setSaveError] = useState('')
  const [busy, setBusy] = useState(false)
  const [hint, setHint] = useState('')
  useEffect(() => {
    const visit = () => { setPage(currentPage()); setHint('') }
    window.addEventListener('hashchange', visit)
    return () => window.removeEventListener('hashchange', visit)
  }, [])
  useEffect(() => {
    const controller = new AbortController()
    fetch('/api/solar/session', { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error(`Could not open the solar session (${response.status}).`)
        const data = await response.json() as Pick<SolarSession, 'solar_evidence' | 'gemini'>
        if (!controller.signal.aborted) setSession({ ...data, progress: loadProgress() })
      })
      .catch((cause: unknown) => { if (!controller.signal.aborted) setError(message(cause)) })
    return () => controller.abort()
  }, [])

  async function save(activity: SolarActivity) {
    if (!session || busy) return
    setBusy(true)
    setSaveError('')
    try {
      const savedLab = session.progress.completed['solar-lab']
      const reference = activity.module === 'solar-what-if' && savedLab?.inputs.module === 'solar-lab'
        ? savedLab.inputs.irradiance
        : 600
      const result = await post<SolarResult>('solar/attempts/evaluate', {
        activity,
        reference_irradiance: reference,
      })
      const attempt: SolarAttempt = {
        id: crypto.randomUUID(),
        inputs: activity,
        result,
        recorded_at: new Date().toISOString(),
      }
      const progress = {
        completed: result.passed ? { ...session.progress.completed, [activity.module]: attempt } : session.progress.completed,
        latest: { ...session.progress.latest, [activity.module]: attempt },
        history: [attempt, ...session.progress.history].slice(0, 12),
        total: session.progress.total + 1,
      }
      localStorage.setItem('solar-panel-progress', JSON.stringify(progress))
      setSession({ ...session, progress })
    } catch (cause) {
      setSaveError(message(cause))
    } finally {
      setBusy(false)
    }
  }

  const active = page === overview ? null : page
  const Activity = active ? activities[active] : null
  const completed = route.filter((id) => session?.progress.completed[id]).length
  const index = active ? route.indexOf(active) : -1
  const latest = active ? session?.progress.latest[active] : undefined
  return (
    <div className="solar-app">
      <aside className="solar-sidebar">
        <a className="solar-brand" href={`#${overview}`}>☀ SOLAR WORKBENCH</a>
        <p>Experiential learning / photovoltaic energy</p>
        <nav aria-label="Solar panel lesson">
          <a href={`#${overview}`} aria-current={page === overview ? 'page' : undefined}>Overview</a>
          {route.map((id, i) => <a key={id} href={`#${id}`} aria-current={page === id ? 'page' : undefined}><span>0{i + 1} · {labels[id]}</span>{session?.progress.completed[id] ? '✓' : ''}</a>)}
        </nav>
        <small>{completed} / 5 activities complete</small>
      </aside>
      <main className="solar-main">
        <header className="solar-topline"><span>Solar panel learning path</span><span>{session?.progress.total ?? 0} trials saved</span></header>
        {!session ? <section className="solar-panel"><h1>{error ? 'Unable to open the solar workbench' : 'Opening the solar workbench'}</h1><p role="status">{error || 'Loading your solar lesson…'}</p></section> : page === overview ? (
          <>
            <section className="solar-hero"><div><small>CONNECTED LESSON / SOLAR</small><h1>Turn sunlight into electricity</h1><p>Explore a photovoltaic panel through five connected activities: inspect its layers, test output, assemble it, predict power and diagnose a fault.</p><a className="solar-primary" href={`#${route.find((id) => !session.progress.completed[id]) ?? route[0]}`}>{completed ? 'Continue lesson' : 'Start with Explore'}</a></div><SolarSimulation title="3D · Photovoltaic panel" hint="Orbit the model to inspect cells, junction box, frame and adjustable stand." irradiance={800} tilt={30} /></section>
            <div className="solar-cards">{route.map((id, i) => <a href={`#${id}`} key={id}><small>0{i + 1}</small><b>{labels[id]}</b><span>{session.progress.completed[id] ? 'Completed' : 'Open activity'} →</span></a>)}</div>
            <section className="solar-panel"><h2>Notebook</h2>{session.progress.history.length ? session.progress.history.slice(0, 5).map((attempt) => <details key={attempt.id}><summary>{attempt.result.headline} · {labels[attempt.inputs.module]}</summary><p>{attempt.result.detail}</p></details>) : <p>Your saved trials and diagnoses appear here.</p>}</section>
          </>
        ) : active && Activity ? (
          <div className="solar-layout">
            <section className="solar-activity">
              <header><small>ACTIVITY 0{index + 1} / {labels[active]}</small><h1>{({
                'solar-explore': 'Look inside a solar panel',
                'solar-lab': 'Tune the panel output',
                'solar-construct': 'Assemble the solar panel',
                'solar-what-if': 'Predict the effect of sunlight',
                'solar-investigate': 'Diagnose the stopped panel',
              })[active]}</h1></header>
              <Suspense fallback={<div className="solar-panel">Loading solar activity…</div>}><Activity session={session} busy={busy} save={save} /></Suspense>
              {saveError && <p className="solar-error" role="alert">{saveError}</p>}
              {latest && <Plot result={latest.result} />}
              {session.progress.completed[active] && <a className="solar-primary" href={`#${route[index + 1] ?? overview}`}>{route[index + 1] ? `Continue to ${labels[route[index + 1]]}` : 'Return to overview'}</a>}
            </section>
            <aside className="solar-aside"><section className="solar-panel"><h2>Lesson progress</h2><ol>{route.map((id) => <li key={id}>{session.progress.completed[id] ? '✓' : '○'} <a href={`#${id}`}>{labels[id]}</a></li>)}</ol></section><section className="solar-panel"><h2>Learning guide</h2><p>{hint || 'Get a cue for the activity you are working on.'}</p><button className="solar-secondary" onClick={() => setHint(solarHints[active])}>Get a hint</button></section></aside>
          </div>
        ) : null}
        <footer className="solar-footer">SOLAR PANEL FEATURE · Photovoltaic learning path</footer>
      </main>
    </div>
  )
}
