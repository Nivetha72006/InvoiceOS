# 🚀 InvoiceOS — Enterprise Multi-Agent Automated Billing Platform

**InvoiceOS** is a full-stack, automated multi-agent billing system designed for enterprises. It transforms unstructured timesheets and payroll submissions (PDF, Excel, scanned images, raw text) into validated, compliant tax invoices with real-time fraud screening, policy cross-checks, manager sign-offs, and multi-channel dispatch.

---

## 🌟 Key Architecture & 9-Agent Pipeline

1. **Stage 0: Upload Dropzone** — Multi-format document ingestion (PDF, XLSX, CSV, PNG, JPG, Text).
2. **Stage 1: Intake Agent** — OCR & structured entity extraction (Employee, Client, Working Days, Overtime, Net Pay).
3. **Stage 2: Validation Agent** — Cross-checks records against enterprise payroll policies and attendance calendars.
4. **Stage 3: Reasoning Agent** — Plain-language decision explanations and trust score calculation.
5. **Stage 4: Auto Resolve Agent** — Automatic discrepancy remediation and manager escalation triggers.
6. **Stage 5: Fraud Detection Agent** — Screens for duplicate claims, ghost employees, and impossible hours.
7. **Stage 6: Invoice Generator Agent** — Multi-format document conversion (**PDF Tax Invoice**, **Excel GL Ledger**, **Email Draft**, **SAP/NetSuite ERP JSON**).
8. **Stage 7: Approval Agent** — Human-in-the-loop policy sign-off and audit comments.
9. **Stage 8: Dispatch Center** — Direct multi-channel delivery via **Gmail Webmail**, **Outlook Web**, **SMTP Gateway**, and **ERP Webhooks**.

---

## 🛠️ Tech Stack

- **Frontend**: React 18, Vite, TailwindCSS, Lucide Icons, Recharts
- **Backend**: FastAPI, Python 3.11+, ReportLab (PDF Generation), Pandas, OpenPyXL, PDFPlumber, PyPDF2
- **Email Delivery**: RFC 2822 standard MIME message composer, SMTP TLS/SSL Gateway, 1-Click Gmail & Outlook web integrations

---

## ⚡ Quick Start

### 1. Prerequisites
- Node.js (v18+)
- Python (v3.10+)

### 2. Backend Setup
```bash
cd backend
python -m pip install -r requirements.txt
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```
API Documentation: `http://127.0.0.1:8000/docs`

### 3. Frontend Setup
```bash
npm install
npm run dev
```
Web App: `http://localhost:5173`

---

## 🔒 Security & Privacy
- Zero static fallbacks: dynamic extraction from active documents.
- Sensitive credentials stored only in authenticated user browser sessions.
