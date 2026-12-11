import { useMemo, useState } from 'react'
import { ArrowRight, GripVertical, RotateCw, X } from 'lucide-react'
import { usePreview } from './usePreview'
import SolarSimulation from './SolarSimulation'
import PhotoExplorer from './SolarPhotoExplorer'
import type {
  Direction,
  Result,
  SolarCircuit as Circuit,
  SolarDiagnosis,
  SolarEvidenceId,
  SolarPart,
  SolarPrinciple,
  SolarShade,
  SolarSlots,
  TrialProps,
} from './solarTypes'

const parts: Record<SolarPart, { name: string; detail: string }> = {
  frame: { name: 'Aluminum frame', detail: 'The rigid, weather-resistant frame supports the laminated panel.' },
  cells: { name: 'Photovoltaic cells', detail: 'Semiconductor cells absorb photons and separate charge carriers to produce DC electricity.' },
  junction: { name: 'Junction box', detail: 'The junction box collects cell strings and provides protected electrical connections.' },
  stand: { name: 'Mounting stand', detail: 'The mounting structure holds the panel at a useful angle to incoming sunlight.' },
}
const partIds: SolarPart[] = ['frame', 'cells', 'junction', 'stand']
const stations = ['Support frame', 'Cell surface', 'Output junction', 'Mounting base']

function SaveButton({ busy, disabled, label }: { busy: boolean; disabled?: boolean; label: string }) {
  return <button type="submit" className="primary" disabled={busy || disabled}>{busy ? 'Saving…' : label}<ArrowRight size={16} /></button>
}

export function SolarExplore({ session, busy, save }: TrialProps) {
  const [selected, setSelected] = useState<SolarPart>('cells')
  const [exploded, setExploded] = useState(true)
  const [tilt, setTilt] = useState(30)
  const prior = session.progress.latest['solar-explore']?.inputs
  const [principle, setPrinciple] = useState<SolarPrinciple | ''>(
    prior?.module === 'solar-explore' ? prior.principle : '',
  )
  return (
    <div className="solar-feature">
      <section className="panel">
        <div className="panel-label">Reference specimen / photovoltaic panel</div>
        <SolarSimulation
          title="3D · Solar panel cutaway"
          hint="Select the cell array, frame or junction box. Rotate and zoom to inspect the panel construction."
          selected={selected}
          irradiance={800}
          tilt={tilt}
          exploded={exploded}
          onSelect={setSelected}
          tools={<><button type="button" aria-pressed={exploded} onClick={() => setExploded(!exploded)}>{exploded ? 'Bring layers together' : 'Separate panel layers'}</button><button type="button" onClick={() => setTilt((angle) => (angle + 15) % 90)}>Tilt panel · {tilt}°</button></>}
        />
        <div className="segments" aria-label="Solar panel components">
          {partIds.map((part) => <button key={part} type="button" aria-pressed={selected === part} onClick={() => setSelected(part)}>{parts[part].name}</button>)}
        </div>
        <p className="part-detail" aria-live="polite">{parts[selected].detail}</p>
        <p className="small-note">A panel combines protected silicon cells, conductors, a junction box and a supporting frame.</p>
        <PhotoExplorer enabled={session.gemini} />
      </section>
      <form className="panel" onSubmit={(e) => { e.preventDefault(); if (principle) save({ module: 'solar-explore', principle }) }}>
        <fieldset>
          <legend>How does a solar cell make electricity?</legend>
          <div className="choices">
            {(['photovoltaic effect', 'photosynthesis', 'thermal radiation'] as const).map((value) => (
              <label key={value}><input name="solar-principle" type="radio" checked={principle === value} onChange={() => setPrinciple(value)} />{value[0].toUpperCase() + value.slice(1)}</label>
            ))}
          </div>
        </fieldset>
        <SaveButton busy={busy} disabled={!principle} label="Record observation" />
      </form>
    </div>
  )
}

const startingCircuit: Circuit = { module: 'solar-lab', irradiance: 800, angle: 0, shade: 'none', ohms: 3.6, links: [true, true] }

export function SolarLab({ session, busy, save }: TrialProps) {
  const prior = session.progress.latest['solar-lab']?.inputs
  const [circuit, setCircuit] = useState<Circuit>(prior?.module === 'solar-lab' ? prior : startingCircuit)
  const { data: preview, error, retry } = usePreview<Result>('solar/lab/preview', circuit)
  function toggleWire(index: number) {
    const links: Circuit['links'] = [...circuit.links]
    links[index] = !links[index]
    setCircuit({ ...circuit, links })
  }
  const power = parseFloat(preview?.readings.Power ?? '0')
  return (
    <form className="solar-feature panel" onSubmit={(e) => { e.preventDefault(); save(circuit) }}>
      <div className="flex items-center justify-between gap-3"><div className="panel-label">Photovoltaic electronics bench</div><span className="tag">DC output</span></div>
      <SolarSimulation title="3D · Solar electronics bench" hint="Tap either lead tag to open or reconnect the load circuit. The panel cells, sunlight, load and meter update with your settings." irradiance={circuit.irradiance} tilt={circuit.angle} shade={circuit.shade} power={power} links={circuit.links} onWire={toggleWire} />
      <div className="meter solar-meter" aria-live="polite">
        <dl className="readings">
          {(['Voltage', 'Current', 'Power'] as const).map((reading) => <div key={reading}><dt>{reading}</dt><dd>{preview?.readings[reading] ?? '—'}</dd></div>)}
        </dl>
        <p>{preview?.detail ?? (error ? 'Meter unavailable.' : 'Reading panel…')}</p>
      </div>
      {error && <p className="error" role="alert">{error} <button type="button" className="text-button" onClick={retry}>Retry meter</button></p>}
      <fieldset><legend>Set the light and panel</legend><div className="control-grid">
        <label>Irradiance <output>{circuit.irradiance} W/m²</output><input type="range" min="0" max="1000" step="100" value={circuit.irradiance} onChange={(e) => setCircuit({ ...circuit, irradiance: +e.target.value })} /></label>
        <label>Incidence angle <output>{circuit.angle}°</output><input type="range" min="0" max="80" step="10" value={circuit.angle} onChange={(e) => setCircuit({ ...circuit, angle: +e.target.value })} /></label>
        <label>Shading<select value={circuit.shade} onChange={(e) => setCircuit({ ...circuit, shade: e.target.value as SolarShade })}><option value="none">No shade</option><option value="partial">Partial shade</option><option value="full">Heavy shade</option></select></label>
        <label>Load resistance<select value={circuit.ohms} onChange={(e) => setCircuit({ ...circuit, ohms: +e.target.value as Circuit['ohms'] })}>{[3.6, 8, 12].map((ohms) => <option key={ohms} value={ohms}>{ohms} Ω</option>)}</select></label>
      </div></fieldset>
      <fieldset><legend>Connect the load loop</legend><div className="choices compact">{['Panel positive to load', 'Load return to panel'].map((label, i) => <label key={label}><input type="checkbox" checked={circuit.links[i]} onChange={() => toggleWire(i)} />{label}</label>)}</div></fieldset>
      <p className="small-note">Simplified 90 W panel model. A successful Lab trial supplies the What If? reference irradiance.</p>
      <SaveButton busy={busy} label="Save panel trial" />
    </form>
  )
}

export function SolarConstruct({ session, busy, save }: TrialProps) {
  const prior = session.progress.latest['solar-construct']?.inputs
  const [slots, setSlots] = useState<SolarSlots>(prior?.module === 'solar-construct' ? prior.slots : [null, null, null, null])
  const [tilt, setTilt] = useState<0 | 30 | 60>(prior?.module === 'solar-construct' ? prior.tilt : 0)
  const [held, setHeld] = useState<SolarPart | null>(null)
  const tested = session.progress.latest['solar-construct']
  const running = Boolean(tested?.inputs.module === 'solar-construct' && tested.result.passed && tested.inputs.tilt === tilt && tested.inputs.slots.every((part, i) => part === slots[i]))
  function place(part: SolarPart, index: number) {
    const updated = slots.map((current) => current === part ? null : current) as SolarSlots
    updated[index] = part
    setSlots(updated)
    setHeld(null)
  }
  return (
    <form className="solar-feature panel" onSubmit={(e) => { e.preventDefault(); save({ module: 'solar-construct', slots, tilt }) }}>
      <div className="panel-label">Virtual panel assembly bench</div>
      <h2>Four components. One working panel.</h2>
      <SolarSimulation title={running ? '3D · Assembled solar panel' : '3D · Solar assembly bench'} hint="Drag a component onto its station or tap a part, then a station. Orbit the model to inspect the panel and mounting stand." tilt={tilt} selected={held ?? undefined} onSelect={setHeld} />
      <p className="small-note">Arrange each component in order, then set the demonstration panel to its 30° reference tilt.</p>
      <div className="tray">{partIds.map((part) => <button key={part} type="button" draggable onDragStart={(e) => { e.dataTransfer.setData('text/plain', part); setHeld(part) }} aria-pressed={held === part} onClick={() => setHeld(part)}><GripVertical size={15} />{parts[part].name}</button>)}</div>
      <div className="assembly-stations">{stations.map((name, i) => <div key={name} className="station" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); const part = e.dataTransfer.getData('text/plain') as SolarPart; if (partIds.includes(part)) place(part, i) }}><button type="button" className="station-target" aria-label={`Place component in ${name}`} disabled={!held} onClick={() => held && place(held, i)}><small>0{i + 1} / {name}</small><b>{slots[i] ? parts[slots[i]!].name : 'Empty station'}</b></button>{slots[i] && <button className="remove-part" type="button" aria-label={`Clear ${name}`} onClick={() => setSlots((current) => current.map((part) => part === slots[i] ? null : part) as SolarSlots)}><X size={13} /></button>}</div>)}</div>
      <div className="align-control"><span>Panel tilt <strong>{tilt}°</strong></span><button className="secondary" type="button" onClick={() => setTilt((current) => current === 0 ? 30 : current === 30 ? 60 : 0)}><RotateCw size={15} />Adjust tilt</button></div>
      <SaveButton busy={busy} label={running ? 'Retest assembly' : 'Test assembly'} />
    </form>
  )
}

export function SolarWhatIf({ session, busy, save }: TrialProps) {
  const savedLab = session.progress.completed['solar-lab']
  const baseline = savedLab?.inputs.module === 'solar-lab' ? savedLab.inputs.irradiance : 600
  const prior = session.progress.latest['solar-what-if']?.inputs
  const [setting, setSetting] = useState(prior?.module === 'solar-what-if' ? prior.setting : baseline >= 1000 ? 900 : baseline + 200)
  const [direction, setDirection] = useState<Direction | ''>('')
  const inputs = useMemo(() => ({ model: 'solar' as const, setting }), [setting])
  const preview = usePreview<{ value: number; unit: string }>('solar/what-if/preview', inputs)
  function adjust(step: -1 | 1) { setSetting((value) => Math.min(1000, Math.max(0, value + step * 100))); setDirection('') }
  return (
    <form className="solar-feature panel" onSubmit={(e) => { e.preventDefault(); if (direction) save({ module: 'solar-what-if', model: 'solar', setting, prediction: direction, lab_run: savedLab?.id ?? null }) }}>
      <div className="panel-label">Solar output model</div><h2>Predict the effect of sunlight</h2>
      <SolarSimulation title="3D · Solar output simulator" hint="Change irradiance with the 3D controls. The 3D sun and panel meter reflect the model's predicted output." irradiance={setting} power={preview.data?.value ?? 0} tools={<><span>{preview.data ? `${preview.data.value.toFixed(1)} W` : 'Waiting for model…'}</span><button type="button" disabled={setting <= 0} onClick={() => adjust(-1)}>− 100 W/m²</button><button type="button" disabled={setting >= 1000} onClick={() => adjust(1)}>+ 100 W/m²</button></>} />
      {preview.error && <p className="error" role="alert">{preview.error} <button type="button" className="text-button" onClick={preview.retry}>Retry model</button></p>}
      <div className="reference-readout"><small>{savedLab ? 'REFERENCE FROM YOUR LAB' : 'REFERENCE TRIAL'}</small><strong>{baseline} W/m²</strong><p>Fixed panel angle and load; irradiance changes the cell current and electrical power.</p></div>
      <label className="range-control">Trial irradiance<output>{setting} W/m²</output><input type="range" min="0" max="1000" step="100" value={setting} onChange={(e) => { setSetting(+e.target.value); setDirection('') }} /></label>
      <fieldset><legend>Compared with the reference, will power…</legend><div className="choices compact">{(['rise', 'fall', 'same'] as const).map((value) => <label key={value}><input name="solar-prediction" type="radio" checked={direction === value} onChange={() => setDirection(value)} />{value === 'same' ? 'Stay the same' : value === 'rise' ? 'Rise' : 'Fall'}</label>)}</div></fieldset>
      <SaveButton busy={busy} disabled={!direction} label="Run prediction" />
    </form>
  )
}

export function SolarInvestigate({ session, busy, save }: TrialProps) {
  const prior = session.progress.latest['solar-investigate']?.inputs
  const initial = prior?.module === 'solar-investigate' ? prior : null
  const [cited, setCited] = useState<SolarEvidenceId[]>(initial?.evidence ?? [])
  const [cause, setCause] = useState<SolarDiagnosis['cause'] | ''>(initial?.cause ?? '')
  const [probed, setProbed] = useState<SolarEvidenceId[]>(initial?.evidence ?? [])
  const [isolated, setIsolated] = useState(false)
  const [active, setActive] = useState<SolarEvidenceId | null>(null)
  const [notice, setNotice] = useState('')
  const evidence = session.solar_evidence.find((item) => item.id === active)
  function probe(id: SolarEvidenceId) {
    const continuity = id === 'junction'
    if (continuity !== isolated) {
      setActive(null)
      setNotice(continuity ? 'Isolate panel power before testing connector continuity.' : 'Turn on the panel to take a live reading.')
      return
    }
    setActive(id)
    setNotice('')
    setProbed((previous) => previous.includes(id) ? previous : [...previous, id])
  }
  return (
    <form className="solar-feature panel" onSubmit={(e) => { e.preventDefault(); if (cause) save({ module: 'solar-investigate', cause, evidence: cited }) }}>
      <div className="flex items-center justify-between gap-3"><div className="panel-label">Incident file / S-01</div><span className="tag">Simulated evidence</span></div>
      <h2>The panel has stopped delivering power</h2>
      <div className="segments" aria-label="Solar diagnostic power mode">{[false, true].map((off) => <button type="button" key={String(off)} aria-pressed={isolated === off} onClick={() => { setIsolated(off); setActive(null); setNotice('') }}>{off ? 'Isolate panel' : 'Panel on'}</button>)}</div>
      <SolarSimulation title="3D · Solar diagnostic bench" hint="Tap a labelled point on the panel, output load or junction box to measure it. Isolate power before continuity checks." isolated={isolated} active={active} reading={evidence?.reading ?? ''} onProbe={probe} power={isolated ? 0 : 0} />
      <div className="probe-controls" aria-label="Test points">{session.solar_evidence.map((item) => <button className="secondary" type="button" key={item.id} onClick={() => probe(item.id)}>Probe {item.name.toLowerCase()}</button>)}</div>
      <p className="probe-status" role="status">{notice || (evidence ? `${evidence.name}: ${evidence.reading}. ${evidence.note}` : 'Choose a point on the bench to measure it.')}</p>
      <fieldset><legend>Cite the evidence for your diagnosis</legend><div className="evidence-list">{session.solar_evidence.map((item) => <label key={item.id}><input type="checkbox" disabled={!probed.includes(item.id)} checked={cited.includes(item.id)} onChange={(e) => setCited(e.target.checked ? [...cited, item.id] : cited.filter((id) => id !== item.id))} /><span><b>{item.name}</b><small>{item.note}</small></span><strong>{probed.includes(item.id) ? item.reading : 'Not measured'}</strong></label>)}</div></fieldset>
      <label className="field">Most likely root cause<select value={cause} onChange={(e) => setCause(e.target.value as SolarDiagnosis['cause'])}><option value="">Select a diagnosis</option><option value="loose-connection">Loose junction connection</option><option value="heavy-shading">Heavy shading</option><option value="damaged-cells">Damaged cells</option></select></label>
      <SaveButton busy={busy} disabled={!cause} label="Submit diagnosis" />
    </form>
  )
}
