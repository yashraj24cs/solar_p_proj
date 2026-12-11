import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

from backend.solar import SolarAssembly, SolarDiagnosis, evaluate_solar, solar_output, solar_router


@pytest.fixture
def client():
    app = FastAPI()
    app.include_router(solar_router, prefix="/api/solar")
    return TestClient(app)


def test_solar_panel_output_scales_with_light_and_angle():
    assert solar_output(1000)["Power"] == pytest.approx(90)
    assert solar_output(500)["Power"] == pytest.approx(22.5)
    assert solar_output(1000, angle=60)["Power"] == pytest.approx(22.5)


def test_lab_preview_reports_electrical_readings_and_open_circuit(client):
    activity = {
        "module": "solar-lab",
        "irradiance": 800,
        "angle": 0,
        "shade": "none",
        "ohms": 3.6,
        "links": [True, True],
    }
    response = client.post("/api/solar/lab/preview", json=activity)
    assert response.status_code == 200
    assert response.json()["readings"]["Power"] == "57.60 W"
    opened = client.post("/api/solar/lab/preview", json=activity | {"links": [True, False]})
    assert opened.json()["readings"]["Current"] == "0.00 A"
    assert not opened.json()["passed"]


def test_model_preview_and_prediction_use_supplied_reference(client):
    preview = client.post("/api/solar/what-if/preview", json={"model": "solar", "setting": 800})
    assert preview.json() == {"value": 57.6, "unit": "W"}
    prediction = client.post(
        "/api/solar/attempts/evaluate",
        json={
            "reference_irradiance": 800,
            "activity": {
                "module": "solar-what-if",
                "model": "solar",
                "setting": 1000,
                "prediction": "rise",
            },
        },
    )
    assert prediction.json()["passed"]
    assert prediction.json()["plot"]["baseline"] == [800, 57.6]


def test_assembly_and_diagnosis_grade_the_full_solar_path():
    built = evaluate_solar(
        SolarAssembly(
            module="solar-construct",
            slots=("frame", "cells", "junction", "stand"),
            tilt=30,
        )
    )
    assert built.passed
    bad_diagnosis = evaluate_solar(
        SolarDiagnosis(module="solar-investigate", cause="loose-connection", evidence=["junction"])
    )
    good_diagnosis = evaluate_solar(
        SolarDiagnosis(
            module="solar-investigate",
            cause="loose-connection",
            evidence=["load-current", "junction"],
        )
    )
    assert not bad_diagnosis.passed and good_diagnosis.passed


def test_invalid_solar_inputs_are_rejected(client):
    bad = client.post(
        "/api/solar/lab/preview",
        json={
            "module": "solar-lab",
            "irradiance": 1200,
            "angle": 0,
            "shade": "none",
            "ohms": 3.6,
            "links": [True, True],
        },
    )
    assert bad.status_code == 422
    duplicate = client.post(
        "/api/solar/attempts/evaluate",
        json={
            "activity": {
                "module": "solar-construct",
                "slots": ["cells", "cells", None, None],
                "tilt": 30,
            }
        },
    )
    assert duplicate.status_code == 422
