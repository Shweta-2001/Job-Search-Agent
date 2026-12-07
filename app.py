"""AI Job Search Agent — web server + launcher.

Run everything with ONE command:

    python app.py

This serves the API (POST /api/search) and the React UI from one address.
On first run (or after the frontend source changes) it installs the npm
dependencies and builds the React app automatically (requires Node.js).
"""
import os
import shutil
import subprocess
import sys
import threading
import webbrowser
from pathlib import Path

from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

from agent import run_job_search

ROOT = Path(__file__).resolve().parent
FRONTEND = ROOT / "frontend"
DIST = FRONTEND / "dist"

HOST = os.environ.get("HOST", "127.0.0.1")
PORT = int(os.environ.get("PORT", "8000"))

# ── API ───────────────────────────────────────────────────────────────────────

app = FastAPI(title="AI Job Search Agent")


class SearchRequest(BaseModel):
    groq_api_key: str = ""
    tavily_api_key: str = ""
    role_type: str = ""
    experience: str = ""
    location: str = ""
    skills: str = ""


@app.post("/api/search")
def search(req: SearchRequest):
    # Plain `def` => FastAPI runs it in a worker thread, so the slow
    # agent call never blocks the server.
    answer, sources = run_job_search(
        groq_api_key=req.groq_api_key,
        tavily_api_key=req.tavily_api_key,
        role_type=req.role_type,
        experience=req.experience,
        location=req.location,
        skills_input=req.skills,
    )
    return {"answer": answer, "sources": sources}


# ── Frontend (built React app) ────────────────────────────────────────────────

_mounted = False


def mount_frontend() -> bool:
    """Serve frontend/dist at '/'. Must run after the API routes are defined."""
    global _mounted
    if _mounted:
        return True
    if not (DIST / "index.html").exists():
        return False
    app.mount("/", StaticFiles(directory=DIST, html=True), name="frontend")
    _mounted = True
    return True


def _frontend_is_stale() -> bool:
    index = DIST / "index.html"
    if not index.exists():
        return True
    built_at = index.stat().st_mtime
    sources = [FRONTEND / "index.html", FRONTEND / "package.json", FRONTEND / "vite.config.js"]
    sources += [p for p in (FRONTEND / "src").rglob("*") if p.is_file()]
    return any(p.exists() and p.stat().st_mtime > built_at for p in sources)


def ensure_frontend_built() -> None:
    if not _frontend_is_stale():
        return
    npm = shutil.which("npm")
    if not npm:
        if (DIST / "index.html").exists():
            print("⚠️  npm not found; serving the previously built UI.")
            return
        sys.exit(
            "❌ Node.js/npm is required to build the React UI.\n"
            "   Install it from https://nodejs.org and run `python app.py` again."
        )
    try:
        if not (FRONTEND / "node_modules").exists():
            print("📦 Installing frontend dependencies (first run only)...")
            subprocess.run([npm, "install", "--no-audit", "--no-fund"], cwd=FRONTEND, check=True)
        print("🔨 Building the React UI...")
        subprocess.run([npm, "run", "build"], cwd=FRONTEND, check=True)
    except subprocess.CalledProcessError:
        sys.exit("❌ Frontend build failed. See the npm output above.")


# `uvicorn app:app` also works if the UI is already built.
mount_frontend()

# ── Entry Point ───────────────────────────────────────────────────────────────

if __name__ == "__main__":
    import uvicorn

    ensure_frontend_built()
    mount_frontend()

    url = f"http://{HOST}:{PORT}"
    print(f"\n🚀 AI Job Search Agent running at {url}\n")
    if os.environ.get("NO_BROWSER") != "1":
        threading.Timer(1.5, lambda: webbrowser.open(url)).start()
    uvicorn.run(app, host=HOST, port=PORT)
