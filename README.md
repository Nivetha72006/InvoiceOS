# InvoiceOS — Enterprise Multi-Agent Automated Billing Platform

**InvoiceOS** is a full-stack automated billing and invoice processing platform. It accepts invoices and timesheets (PDF, Excel/CSV, scanned images via OCR, and `.eml`/`.txt` email payloads), validates document authenticity (`HTTP 422` rejection for non-invoice files), runs multi-agent verification and fraud screening, enforces manager approval, and supports real multi-channel dispatch (Live SMTP with attachments, Webmail compose handover, persistent Client Portal publishing, and EDI 810 / ERP Webhook sync).

---

## Key Architecture & 9-Stage Pipeline

1. **Stage 0: Document Intake Upload** — Multi-format upload (`.pdf`, `.xlsx`, `.xls`, `.csv`, `.png`, `.jpg`, `.eml`, `.txt`). Non-invoice files are rejected (`HTTP 422` / `400`).
2. **Stage 1: Intake Agent** — Real extraction using `pypdf`, `pandas`/`openpyxl`, and Windows OCR (`Windows.Media.Ocr`). Sample test documents are stored in `backend/samples/`.
3. **Stage 2: Validation Agent** — Entity, ID, period, subtotal/tax/total, and duplicate validation.
4. **Stage 3: Reasoning Agent** — Transparent billing analysis and trust score calculation.
5. **Stage 4: Auto Resolve Agent** — Discrepancy surfacing and escalation routing.
6. **Stage 5: Fraud Detection Agent** — Duplicate claims, file SHA-256 hash checks, impossible working hours, and historical anomaly screening.
7. **Stage 6: Invoice Generator Agent** — Generates downloadable **PDF Tax Invoice** (`ReportLab`), **Excel/CSV GL Ledger**, **Email Draft**, and **SAP/EDI 810 ERP JSON**.
8. **Stage 7: Approval Agent** — Human-in-the-loop sign-off persisted to SQLite (gates dispatch).
9. **Stage 8: Dispatch Center** — Approval-gated delivery via **SMTP Gateway (with attachments)**, **Gmail / Outlook Webmail Handover**, **Client Portal Publishing**, and **ERP EDI 810 / Webhook Sync**.

---

## Tech Stack

- **Frontend**: React, Vite, TailwindCSS, Lucide Icons, Recharts, Axios
- **Backend**: FastAPI, Python 3.10+, SQLite, `bcrypt`, `PyJWT` (HS256), `ReportLab`, `pypdf`, `pandas`, `openpyxl`, `Windows.Media.Ocr`
- **CI**: GitHub Actions workflow (`.github/workflows/ci.yml`)

---

## Quick Start

### 1. Prerequisites
- Node.js (v18+)
- Python (v3.10+)

### 2. Backend Setup
```bash
cd backend
python -m pip install -r requirements.txt
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```
API Docs: `http://127.0.0.1:8000/docs`

### 3. Frontend Setup
```bash
npm install
npm run dev
```
Web App: `http://localhost:5173`

---

## Contributors

| Contributor | GitHub Profile |
|---|---|
| **NIVETHA R** | [@Nivetha72006](https://github.com/Nivetha72006) |
| **ROSHAN S** | [@RoshanSekar1106](https://github.com/RoshanSekar1106) |
| **Sathya Prakash S** | [@sathyaprakash00](https://github.com/sathyaprakash00) |
| **Shalini** | [@shalini2006official](https://github.com/shalini2006official) |

---

## Security & Persistence
- Real SQLite + `bcrypt` password hashing + HS256 JWT authentication.
- Per-user workspace isolation across invoices, analytics, pipeline runs, activity audit logs, and dispatch receipts.
- Local secrets (`.env`, `.jwt_secret`, `*.db`) and uploaded/generated runtime files are gitignored.
