"""Solar-panel learning models and FastAPI routes."""

from math import cos, radians
from typing import Annotated, Literal
from uuid import UUID

from fastapi import APIRouter
from pydantic import BaseModel, ConfigDict, Field, model_validator

SolarModule = Literal[
    "solar-explore",
    "solar-lab",
    "solar-construct",
    "solar-what-if",
    "solar-investigate",
]
SolarPart = Literal["frame", "cells", "junction", "stand"]
SolarEvidenceId = Literal["irradiance", "open-voltage", "load-current", "junction"]
Shade = Literal["none", "partial", "full"]
Direction = Literal["rise", "fall", "same"]


class SolarInput(BaseModel):
    model_config = ConfigDict(extra="forbid", allow_inf_nan=False)


class SolarObservation(SolarInput):
    module: Literal["solar-explore"]
    principle: Literal["photovoltaic effect", "photosynthesis", "thermal radiation"]


class SolarCircuit(SolarInput):
    module: Literal["solar-lab"]
    irradiance: int = Field(ge=0, le=1000, multiple_of=100)
    angle: int = Field(ge=0, le=80, multiple_of=10)
    shade: Shade
    ohms: Literal[3.6, 8, 12]
    links: tuple[bool, bool]


class SolarAssembly(SolarInput):
    module: Literal["solar-construct"]
    slots: tuple[SolarPart | None, SolarPart | None, SolarPart | None, SolarPart | None]
    tilt: Literal[0, 30, 60]

    @model_validator(mode="after")
    def distinct_parts(self):
        placed = [part for part in self.slots if part is not None]
        if len(placed) != len(set(placed)):
            raise ValueError("Each solar component can occupy only one station.")
        return self


class SolarModelSetting(SolarInput):
    model: Literal["solar"]
    setting: int = Field(ge=0, le=1000, multiple_of=100)


class SolarPrediction(SolarModelSetting):
    module: Literal["solar-what-if"]
    prediction: Direction
    lab_run: UUID | None = None


class SolarDiagnosis(SolarInput):
    module: Literal["solar-investigate"]
    cause: Literal["loose-connection", "heavy-shading", "damaged-cells"]
    evidence: list[SolarEvidenceId] = Field(max_length=4)


SolarActivity = Annotated[
    SolarObservation | SolarCircuit | SolarAssembly | SolarPrediction | SolarDiagnosis,
    Field(discriminator="module"),
]


class SolarSubmission(SolarInput):
    activity: SolarActivity
    reference_irradiance: int = Field(default=600, ge=0, le=1000, multiple_of=100)


class SolarResult(BaseModel):
    passed: bool
    headline: str
    detail: str
    readings: dict[str, str] = Field(default_factory=dict)
    plot: dict | None = None


SOLAR_EVIDENCE = [
    {"id": "irradiance", "name": "Sunlight irradiance", "reading": "800 W/m²", "note": "Measured at the panel surface."},
    {"id": "open-voltage", "name": "Open-circuit voltage", "reading": "18.0 V", "note": "Measured with the load disconnected."},
    {"id": "load-current", "name": "Load current", "reading": "0.00 A", "note": "Measured with the load connected."},
    {"id": "junction", "name": "Junction-box continuity", "reading": "Open", "note": "Power isolated; connector tested end to end."},
]

SOLAR_HINTS = {
    "solar-explore": "Sunlight transfers energy to the semiconductor cell. Look for how the cell separates charges to create voltage.",
    "solar-lab": "Power depends on irradiance, incidence angle, shading and the load. Compare voltage and current, not just sunlight.",
    "solar-construct": "Fit the cells inside the frame, connect the junction box, attach the stand and set the panel to 30°.",
    "solar-what-if": "At a fixed angle and load, panel current and power rise with irradiance. Compare your trial with the saved Lab conditions.",
    "solar-investigate": "A healthy open-circuit voltage can coexist with zero load current. Probe the junction connection.",
}


def solar_output(irradiance: float, angle: float = 0, shade: Shade = "none", ohms: float = 3.6) -> dict[str, float]:
    shade_factor = {"none": 1.0, "partial": 0.35, "full": 0.05}[shade]
    effective_irradiance = irradiance * max(0, cos(radians(angle))) * shade_factor
    current = min(5 * effective_irradiance / 1000, 18 / ohms)
    voltage = current * ohms
    return {"Voltage": voltage, "Current": current, "Power": voltage * current}


def solar_circuit_result(activity: SolarCircuit) -> SolarResult:
    readings = solar_output(activity.irradiance, activity.angle, activity.shade, activity.ohms)
    if not all(activity.links):
        readings = {"Voltage": 0, "Current": 0, "Power": 0}
        detail = "An open lead breaks the circuit, so the load receives no current."
    else:
        detail = f"Effective irradiance is reduced by the {activity.angle}° incidence angle and {activity.shade} shading."
    power = readings["Power"]
    return SolarResult(
        passed=40 <= power <= 90,
        headline="Useful output reached" if 40 <= power <= 90 else "Tune the panel conditions",
        detail=detail,
        readings={
            "Voltage": f"{readings['Voltage']:.2f} V",
            "Current": f"{readings['Current']:.2f} A",
            "Power": f"{power:.2f} W",
            "Irradiance": f"{activity.irradiance} W/m²",
        },
    )


def solar_prediction_result(activity: SolarPrediction, reference_irradiance: int) -> SolarResult:
    before = solar_output(reference_irradiance)["Power"]
    after = solar_output(activity.setting)["Power"]
    direction = "rise" if after > before else "fall" if after < before else "same"
    passed = activity.setting != reference_irradiance and activity.prediction == direction
    headline = "Prediction matches the model" if passed else "Compare your prediction with the readings"
    if activity.setting == reference_irradiance:
        headline = "Change the reference input to test a prediction"
    x_values = sorted({*range(0, 1001, 100), reference_irradiance, activity.setting})
    return SolarResult(
        passed=passed,
        headline=headline,
        detail="Simplified panel model: current scales with irradiance; power is voltage × current at a fixed load.",
        readings={"Reference": f"{before:.1f} W", "Trial": f"{after:.1f} W"},
        plot={
            "x_label": "Irradiance (W/m²)",
            "y_label": "Power (W)",
            "points": [(x, round(solar_output(x)["Power"], 3)) for x in x_values],
            "baseline": [reference_irradiance, round(before, 3)],
            "trial": [activity.setting, round(after, 3)],
        },
    )


def evaluate_solar(activity: SolarActivity, reference_irradiance: int = 600) -> SolarResult:
    if isinstance(activity, SolarObservation):
        passed = activity.principle == "photovoltaic effect"
        return SolarResult(
            passed=passed,
            headline="Photovoltaic effect identified" if passed else "Revisit the solar cell",
            detail=(
                "Photons release charge carriers in the semiconductor; the cell's electric field separates them."
                if passed
                else "Look for the process that converts light directly into electrical energy."
            ),
        )
    if isinstance(activity, SolarCircuit):
        return solar_circuit_result(activity)
    if isinstance(activity, SolarAssembly):
        if activity.slots != ("frame", "cells", "junction", "stand"):
            return SolarResult(
                passed=False,
                headline="Check the assembly stations",
                detail="Fit the frame, cell array, junction box and mounting stand in order.",
            )
        if activity.tilt != 30:
            return SolarResult(
                passed=False,
                headline="Adjust the panel tilt",
                detail="Set the demonstration panel to its 30° reference tilt.",
            )
        return SolarResult(passed=True, headline="Panel assembled", detail="The cells are supported, connected and tilted.")
    if isinstance(activity, SolarPrediction):
        return solar_prediction_result(activity, reference_irradiance)
    supported = activity.cause == "loose-connection" and {"load-current", "junction"}.issubset(activity.evidence)
    return SolarResult(
        passed=supported,
        headline="Open junction connection confirmed" if supported else "Support the diagnosis with measurements",
        detail=(
            "The panel has voltage but no load current; the isolated junction connection fails continuity."
            if supported
            else "A live panel voltage and zero load current point to the open junction connection."
        ),
    )


solar_router = APIRouter()


@solar_router.get("/session")
def solar_session():
    return {"solar_evidence": SOLAR_EVIDENCE, "gemini": False}


@solar_router.post("/lab/preview")
def preview_solar_lab(activity: SolarCircuit):
    return solar_circuit_result(activity)


@solar_router.post("/what-if/preview")
def preview_solar_model(activity: SolarModelSetting):
    return {"value": solar_output(activity.setting)["Power"], "unit": "W"}


@solar_router.post("/attempts/evaluate")
def submit_solar_attempt(submission: SolarSubmission):
    return evaluate_solar(submission.activity, submission.reference_irradiance)
