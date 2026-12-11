# Solar panel feature

This repository contains **only the BLACKBOX solar-panel learning feature**: its five activities, 3D model, deterministic API models, tests, and a solar-only demo. It does not include the motor lesson or the original BLACKBOX application.

## What is included

- **Explore:** interactive 3D panel cutaway, selectable frame/cells/junction box/stand, exploded layers, tilt controls, and optional photo/camera analysis.
- **Lab:** live model for irradiance, incidence angle, partial/full shade, load, open leads, voltage, current and power.
- **Construct:** drag-and-place assembly of four panel parts with a tilt/alignment check.
- **What If?:** irradiance prediction with reference comparison and a power curve.
- **Investigate:** probe-based evidence collection and a scored junction-connection diagnosis.

## Run the solar-only demo

Requirements: Python 3.11–3.14, [uv](https://docs.astral.sh/uv/), and Node.js 22.12+ with npm.

From the repository root, install the API dependencies and run the backend:

```sh
uv sync --dev
uv run uvicorn backend.main:app --host 127.0.0.1 --port 8000
```

In a second terminal:

```sh
npm --prefix frontend install
npm --prefix frontend run dev
```

Open the Vite URL (usually `http://127.0.0.1:5173`). The demo stores saved progress in browser local storage. No API key is required; optional image analysis is disabled until a host application supplies a server-side Gemini endpoint.

Verify the feature:

```sh
uv run pytest -q
npm --prefix frontend run build
```

## Integrate into an existing application

1. Copy `frontend/src/SolarActivities.tsx`, `SolarSimulation.tsx`, `SolarPhotoExplorer.tsx`, `solarTypes.ts`, `usePreview.ts`, `solar.css`, and `simulation/` into the host frontend. Add the CSS import and install the peer packages listed below.
2. Register the five `solar-*` module IDs in the host's route/navigation and progress types. Export the five activity components from `SolarActivities.tsx`; each accepts `session`, `busy`, and `save` props typed in `solarTypes.ts`.
3. Mount `backend.solar.solar_router` under `/api/solar`. The preview/model endpoints are stateless. Call `evaluate_solar(activity, reference_irradiance)` from the host's existing attempt handler to persist results in its own learner notebook.
4. Include the `solar_evidence` list returned by `GET /api/solar/session` in the session object. Resolve `lab_run` against the current learner's successful `solar-lab` record before accepting it as a prediction baseline.
5. Image analysis is optional. `SolarPhotoExplorer` posts the selected image to `/api/solar/image`; implement that route in the host using its existing Gemini configuration, or leave `gemini: false`.

The feature uses only these frontend peer dependencies:

```sh
npm install react react-dom @react-three/fiber three lucide-react
```

## Model assumptions

The panel is an idealized 90 W source: short-circuit current scales from 5 A at 1,000 W/m², maximum voltage is 18 V, and effective irradiance uses cosine incidence and shade factors. The demo omits temperature, bypass-diode behavior, cell mismatch and detailed I–V curves. The model is teaching-oriented, not engineering design software.
