from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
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