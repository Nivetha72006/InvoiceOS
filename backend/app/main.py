from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
import os

# Import your API router
from app.api.router import router

app = FastAPI(
    title="InvoiceOS Backend",
    version="1.0.0",
    description="Touchless Payroll AI Invoice Processing System"
)

# -------------------------------
# CORS
# -------------------------------
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:5174",
        "http://127.0.0.1:5174",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# -------------------------------
# Create folders if missing
# -------------------------------
os.makedirs("uploads", exist_ok=True)
os.makedirs("generated_invoices", exist_ok=True)

SAMPLES_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "../samples"))

# -------------------------------
# Static folders
# -------------------------------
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

# -------------------------------
# Register all routes
# -------------------------------
app.include_router(router)


@app.get("/samples/{filename}")
def download_sample_file(filename: str):
    safe_name = os.path.basename(filename)
    file_path = os.path.join(SAMPLES_DIR, safe_name)
    if not os.path.isfile(file_path):
        raise HTTPException(status_code=404, detail="Sample file not found.")
    return FileResponse(path=file_path, filename=safe_name)


# -------------------------------
# Home
# -------------------------------
@app.get("/")
def home():
    return {
        "message": "InvoiceOS Backend Running 🚀",
        "status": "online"
    }

# -------------------------------
# Health Check
# -------------------------------
@app.get("/health")
def health():
    return {
        "status": "healthy",
        "application": "InvoiceOS"
    }