<div align="center">

# InvoiceOS

**Enterprise Multi-Agent Automated Billing & Invoice Processing Platform**

[![CI](https://github.com/Nivetha72006/InvoiceOS/actions/workflows/ci.yml/badge.svg)](https://github.com/Nivetha72006/InvoiceOS/actions/workflows/ci.yml)
![Frontend](https://img.shields.io/badge/Frontend-React%2019%20%2B%20Vite-6366F1)
![Backend](https://img.shields.io/badge/Backend-FastAPI%20%2B%20SQLite-10B981)
![Auth](https://img.shields.io/badge/Auth-bcrypt%20%2B%20HS256%20JWT-8B5CF6)

Transform raw invoices, timesheets, spreadsheets, scanned images, and email payloads into validated, audit-ready tax invoices with automated fraud screening, human-in-the-loop manager sign-off, and multi-channel dispatch.

</div>

---

## Core Capabilities

- **Real Authentication & Custom Roles**: SQLite-backed user registration and sign-in with `bcrypt` password hashing, HS256 JWT tokens, and support for preset or custom (`Other`) role designations.
- **Strict Document Validation Gate**: Uploads are parsed and verified (`pypdf`, `pandas`/`openpyxl`, and `Windows.Media.Ocr` for images); non-invoice/non-timesheet files are automatically rejected with `HTTP 422` / `400`.
- **Per-User Isolated Workspace**: All processed invoices, analytics metrics, pipeline runs, activity logs, and dispatch receipts are isolated per authenticated account in SQLite.
- **Multi-Format Export**: Generate downloadable **PDF Tax Invoices** (`ReportLab`), **Excel/CSV GL Ledgers**, **RFC 2822 Email Drafts**, and **SAP / EDI 810 ERP JSON** payloads.
- **Approval-Gated Real Dispatch**: Backend enforces manager approval (`HTTP 403` guard) before allowing **Live SMTP Delivery** (with real file attachments), **Gmail / Outlook Compose Handover** (with delivery confirmation), **Client Portal Publishing**, or **ERP EDI 810 / Webhook Sync**.

---

## 9-Stage Agent Pipeline

| Stage | Component | Responsibility |
|---|---|---|
| **0** | **Upload Dropzone** | Multi-format ingestion (`.pdf`, `.xlsx`, `.xls`, `.csv`, `.png`, `.jpg`, `.eml`, `.txt`) |
| **1** | **Intake Agent** | Extracts entities, dates, hours, line items, currency, and client/employee emails |
| **2** | **Validation Agent** | Cross-checks entities, IDs, billing periods, subtotal/tax/total arithmetic, and duplicates |
| **3** | **Reasoning Agent** | Produces transparent audit explanations and computes an evidence-backed Trust Score |
| **4** | **Auto Resolve Agent** | Flags discrepancies and routes escalation items cleanly |
| **5** | **Fraud Detection Agent** | Screens file SHA-256 hashes, duplicate IDs, impossible working hours, and historical outliers |
| **6** | **Invoice Generator Agent** | Builds formatted PDF, CSV/Excel, Email Draft, and EDI 810 ERP JSON deliverables |
| **7** | **Approval Agent** | Persists human-in-the-loop approval/rejection sign-off and audit notes to SQLite |
| **8** | **Dispatch Center** | Transmits approved packages via SMTP, Webmail Handover, Client Portal, and ERP Webhook |

---

## Workspace Modules

- **Dashboard**: Live KPI cards, processed revenue chart, average trust score, per-user invoice table, and real SQLite-backed **Recent Activity** feed.
- **Analytics**: Real-time pipeline latency breakdown per stage, client billing ledger, and run/rejection history.
- **AI Assistant**: Workspace-grounded Q&A backed directly by the signed-in user's SQLite invoice and validation records.
- **Client Portal**: Self-service invoice tracker, format downloads, approval shortcuts, and live portal publish status.
- **Admin Settings**: Editable user profile & role designation, extracted client/employee directory, and validation rule overview.

---

## Tech Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 19, Vite 8, TailwindCSS v4, Lucide React, Recharts, Axios |
| **Backend** | Python 3.10+, FastAPI, Uvicorn, Pydantic, ReportLab |
| **Document Parsing** | `pypdf`, `pandas`, `openpyxl`, `Pillow`, Windows OCR (`Windows.Media.Ocr`) |
| **Security & Data** | SQLite (`backend/invoiceos.db`), `bcrypt`, `PyJWT` (HS256) |
| **CI/CD** | GitHub Actions ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)) |

---

## Project Structure

```text
InvoiceOS/
├── .github/workflows/
│   └── ci.yml                  # Frontend build & Python syntax CI
├── backend/
│   ├── app/
│   │   ├── agents/             # Intake, Validation, Reasoning, AutoResolve, Fraud, Invoice, Approval
│   │   ├── api/
│   │   │   ├── router.py       # Unified FastAPI router & /process pipeline
│   │   │   └── routes/         # Auth, Upload, Invoices CRUD, Dispatch, Analytics, Assistant
│   │   ├── database/           # SQLite schema & user-scoped queries
│   │   ├── services/           # Windows OCR service
│   │   └── main.py             # FastAPI app entrypoint & static mounts
│   ├── samples/                # Sample test documents (PDF, PNG, XLSX, EML, invalid TXT)
│   └── requirements.txt
├── public/
│   └── favicon.svg             # InvoiceOS brand icon
├── src/
│   ├── components/
│   │   ├── AuthPage.jsx        # Sign-In & Registration (including custom roles)
│   │   └── InvoiceOSLogo.jsx   # Vector brand emblem
│   ├── context/
│   │   └── AuthContext.jsx     # Session & JWT auth context
│   ├── api.js                  # Axios client with Bearer token interceptor
│   └── App.jsx                 # Main workspace shell & 9-stage pipeline UI
└── package.json
```

---

## Quick Start

### Prerequisites
- **Node.js** `18+` (with `npm`)
- **Python** `3.10+`

### 1. Clone & Start Backend
```bash
git clone https://github.com/Nivetha72006/InvoiceOS.git
cd InvoiceOS/backend
python -m pip install -r requirements.txt
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```
- Backend API: `http://127.0.0.1:8000`
- Interactive Swagger Docs: `http://127.0.0.1:8000/docs`

### 2. Start Frontend
In a separate terminal from the repository root (`InvoiceOS/`):
```bash
npm install
npm run dev
```
- Web App: `http://localhost:5173`

---

## Sample Test Documents (`backend/samples/`)

Ready-to-test sample files are included in `backend/samples/` covering every supported ingestion path:

| File | Format | Expected Outcome |
|---|---|---|
| `sample_tax_invoice.pdf` | PDF | Extracted & validated (`INV-2026-4108`, AED 19,425) |
| `sample_timesheet_payroll.pdf` | PDF | Extracted & validated (`INV-2026-4109`, AED 12,500) |
| `sample_scanned_invoice.png` | Image (PNG OCR) | Extracted via OCR (`INV-2026-4110`, USD 5,040) |
| `sample_payroll_timesheet.xlsx` | Excel (XLSX) | Extracted & validated (`INV-2026-4111`, AED 11,280) |
| `sample_invoice_email.eml` | Email (EML) | Extracted & validated (`INV-2026-4112`, AED 15,600) |
| `invalid_meeting_notes.txt` | Text | Rejected (`HTTP 422` non-invoice validation gate) |

---

## Cloud & Docker Deployment

### Option A: One-Click Deploy on Render
This repository includes [`render.yaml`](render.yaml) and [`Dockerfile`](Dockerfile) configured for a unified full-stack Web Service (FastAPI API + built React SPA + Tesseract OCR):

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/Nivetha72006/InvoiceOS)

### Option B: Production Docker Container
```bash
docker build -t invoiceos .
docker run -p 8000:8000 -e JWT_SECRET="replace-with-strong-secret" invoiceos
```
Then open `http://localhost:8000` (API docs at `http://localhost:8000/docs`).
