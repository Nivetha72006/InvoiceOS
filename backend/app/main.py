import os

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from app.api.router import router

app = FastAPI(
    title="InvoiceOS Backend",
    version="1.0.0",
    description="Touchless Payroll AI Invoice Processing System",
)

# -------------------------------
# CORS
# -------------------------------
default_origins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:5174",
    "http://127.0.0.1:5174",
]
extra_origins = [
    o.strip() for o in os.environ.get("CORS_ORIGINS", "").split(",") if o.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=list(dict.fromkeys(default_origins + extra_origins)),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# -------------------------------
# Directories & Static Folders
# -------------------------------
os.makedirs("uploads", exist_ok=True)
os.makedirs("generated_invoices", exist_ok=True)

SAMPLES_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "../samples"))
DIST_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "../../dist"))
HAS_SPA = os.path.isfile(os.path.join(DIST_DIR, "index.html"))

app.mount(
    "/uploads",
    StaticFiles(directory="uploads"),
    name="uploads",
)

app.mount(
    "/generated_invoices",
    StaticFiles(directory="generated_invoices"),
    name="generated_invoices",
)

if HAS_SPA and os.path.isdir(os.path.join(DIST_DIR, "assets")):
    app.mount(
        "/assets",
        StaticFiles(directory=os.path.join(DIST_DIR, "assets")),
        name="spa_assets",
    )

# -------------------------------
# Register all API routes
# -------------------------------
app.include_router(router)


@app.get("/samples/{filename}")
def download_sample_file(filename: str):
    safe_name = os.path.basename(filename)
    file_path = os.path.join(SAMPLES_DIR, safe_name)
    if not os.path.isfile(file_path):
        raise HTTPException(status_code=404, detail="Sample file not found.")
    return FileResponse(path=file_path, filename=safe_name)


@app.get("/health")
def health():
    return {
        "status": "healthy",
        "application": "InvoiceOS",
        "spa_served": HAS_SPA,
    }


@app.get("/")
def home():
    if HAS_SPA:
        return FileResponse(os.path.join(DIST_DIR, "index.html"))
    return {
        "message": "InvoiceOS Backend Running 🚀",
        "status": "online",
    }


if HAS_SPA:
    _API_PREFIXES = (
        "auth/",
        "invoices",
        "process",
        "upload",
        "analytics",
        "activities",
        "assistant",
        "dispatch",
        "intake",
        "validation",
        "reasoning",
        "autoresolve",
        "fraud",
        "invoice",
        "approval",
        "samples/",
        "uploads/",
        "generated_invoices/",
        "assets/",
        "docs",
        "redoc",
        "openapi.json",
        "health",
    )

    @app.get("/{full_path:path}")
    def serve_spa(full_path: str):
        clean = full_path.lstrip("/")
        if any(clean == p or clean.startswith(p) for p in _API_PREFIXES):
            raise HTTPException(status_code=404, detail="Not found")
        candidate = os.path.abspath(os.path.join(DIST_DIR, clean))
        if candidate.startswith(DIST_DIR) and os.path.isfile(candidate):
            return FileResponse(candidate)
        return FileResponse(os.path.join(DIST_DIR, "index.html"))