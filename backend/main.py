from pathlib import Path

from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles

from .solar import solar_router

app = FastAPI(title="Solar panel lesson", version="1.0.0")
app.include_router(solar_router, prefix="/api/solar")


@app.get("/api/health")
def health():
    return {"status": "ok"}

dist = Path(__file__).resolve().parent.parent / "frontend" / "dist"
if dist.is_dir():
    app.mount("/", StaticFiles(directory=dist, html=True), name="solar-lesson")
