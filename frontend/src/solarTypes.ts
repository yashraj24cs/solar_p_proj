export type SolarModule =
  | 'solar-explore'
  | 'solar-lab'
  | 'solar-construct'
  | 'solar-what-if'
  | 'solar-investigate'
export type SolarPart = 'frame' | 'cells' | 'junction' | 'stand'
export type SolarSlots = [SolarPart | null, SolarPart | null, SolarPart | null, SolarPart | null]
export type SolarPrinciple = 'photovoltaic effect' | 'photosynthesis' | 'thermal radiation'
export type SolarShade = 'none' | 'partial' | 'full'
export type Direction = 'rise' | 'fall' | 'same'
export type SolarEvidenceId = 'irradiance' | 'open-voltage' | 'load-current' | 'junction'

export type SolarCircuit = {
  module: 'solar-lab'
  irradiance: number
  angle: number
  shade: SolarShade
  ohms: 3.6 | 8 | 12
  links: [boolean, boolean]
}
export type SolarAssembly = { module: 'solar-construct'; slots: SolarSlots; tilt: 0 | 30 | 60 }
export type SolarPrediction = {
  module: 'solar-what-if'
  model: 'solar'
  setting: number
  prediction: Direction
  lab_run: string | null
}
export type SolarDiagnosis = {
  module: 'solar-investigate'
  cause: 'loose-connection' | 'heavy-shading' | 'damaged-cells'
  evidence: SolarEvidenceId[]
}
export type SolarActivity =
  | { module: 'solar-explore'; principle: SolarPrinciple }
  | SolarCircuit
  | SolarAssembly
  | SolarPrediction
  | SolarDiagnosis

export interface SolarResult {
  passed: boolean
  headline: string
  detail: string
  readings: Record<string, string>
  plot?: {
    x_label: string
    y_label: string
    points: [number, number][]
    baseline: [number, number]
    trial: [number, number]
  } | null
}
export type Result = SolarResult
export interface SolarAttempt {
  id: string
  inputs: SolarActivity
  result: SolarResult
  recorded_at: string
}
export interface SolarEvidence {
  id: SolarEvidenceId
  name: string
  reading: string
  note: string
}
export interface SolarSession {
  progress: {
    completed: Partial<Record<SolarModule, SolarAttempt>>
    latest: Partial<Record<SolarModule, SolarAttempt>>
    history: SolarAttempt[]
    total: number
  }
  solar_evidence: SolarEvidence[]
  gemini: boolean
}
export interface TrialProps {
  session: SolarSession
  busy: boolean
  save: (activity: SolarActivity) => void
}

export const solarHints: Record<SolarModule, string> = {
  'solar-explore': 'Sunlight transfers energy to the semiconductor cell. Look for how the cell separates charges to create voltage.',
  'solar-lab': 'Power depends on irradiance, incidence angle, shading and the load. Compare voltage and current, not just sunlight.',
  'solar-construct': 'Fit the cells inside the frame, connect the junction box, attach the stand and set the panel to 30°.',
  'solar-what-if': 'At a fixed angle and load, panel current and power rise with irradiance. Compare your trial with the saved Lab conditions.',
  'solar-investigate': 'A healthy open-circuit voltage can coexist with zero load current. Probe the junction connection.',
}

export async function post<T>(path: string, value?: unknown, signal?: AbortSignal): Promise<T> {
  const binary = value instanceof Blob
  const response = await fetch(`/api/${path}`, {
    method: 'POST',
    credentials: 'same-origin',
    signal,
    headers: value === undefined ? {} : { 'Content-Type': binary ? value.type : 'application/json' },
    body: value === undefined ? undefined : binary ? value : JSON.stringify(value),
  })
  if (!response.ok) {
    const error = await response.json().catch(() => ({}))
    throw new Error(typeof error.detail === 'string' ? error.detail : `Solar request failed (${response.status}).`)
  }
  return response.json()
}

export function message(error: unknown) {
  return error instanceof Error ? error.message : 'Something interrupted the request. Please try again.'
}
