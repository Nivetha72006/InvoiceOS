import hashlib
import os
import re
from typing import Any, Optional

import pandas as pd

try:
    import pypdf
except ImportError:
    pypdf = None

from app.services.ocr_service import extract_text_from_image


INVOICE_KEYWORDS = [
    "invoice", "tax invoice", "invoice no", "invoice number", "invoice #", "inv-", "inv #",
    "bill to", "billed to", "ship to", "subtotal", "sub total", "total due", "amount due",
    "balance due", "grand total", "total amount", "due date", "payment terms", "remit to",
    "unit price", "quantity", "qty", "vat", "gst", "tax", "iban", "swift",
]

TIMESHEET_KEYWORDS = [
    "timesheet", "time sheet", "payroll", "pay period", "billing period", "billing cycle",
    "working days", "work days", "days worked", "hours worked", "total hours", "overtime",
    "ot hours", "ot amount", "net pay", "gross pay", "employee id", "emp id", "employee name",
    "salary", "regular hours",
]

SPREADSHEET_DOMAIN_COLS = [
    "invoice", "inv", "emp", "employee", "worker", "consultant", "client", "customer",
    "vendor", "supplier", "amount", "total", "net pay", "gross", "salary", "hours",
    "working days", "work days", "days", "overtime", "ot", "rate", "unit price",
    "qty", "quantity", "tax", "vat", "gst", "pay period", "billing",
]

CURRENCY_PATTERNS = [
    (r"\bAED\b", "AED"),
    (r"\bUSD\b|\$", "USD"),
    (r"\bEUR\b|€", "EUR"),
    (r"\bGBP\b|£", "GBP"),
    (r"\bINR\b|₹|Rs\.?", "INR"),
    (r"\bSAR\b", "SAR"),
]


def compute_sha256(file_path: str) -> str:
    h = hashlib.sha256()
    with open(file_path, "rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()


def resolve_file_path(file_path: str) -> Optional[str]:
    if not file_path:
        return None
    candidates = [
        file_path,
        os.path.abspath(file_path),
        os.path.join(os.getcwd(), file_path),
        os.path.join(os.path.dirname(__file__), "../../../uploads", os.path.basename(file_path)),
        os.path.join(os.path.dirname(__file__), "../../uploads", os.path.basename(file_path)),
        os.path.join("uploads", os.path.basename(file_path)),
    ]
    for c in candidates:
        if os.path.isfile(c):
            return os.path.abspath(c)
    return None


def detect_document_type(filename: str) -> str:
    name = (filename or "").lower()
    if name.endswith(".pdf"):
        return "PDF"
    if name.endswith((".xlsx", ".xls", ".csv")):
        return "Spreadsheet"
    if name.endswith((".png", ".jpg", ".jpeg", ".webp", ".bmp", ".tif", ".tiff")):
        return "Image / Scanned"
    if name.endswith((".eml", ".msg", ".txt")):
        return "Email / Text"
    return "Unsupported"


def _detect_currency(text: str) -> str:
    for pattern, code in CURRENCY_PATTERNS:
        if re.search(pattern, text, re.IGNORECASE if code != "USD" else 0):
            return code
    return "AED"


def _parse_number(raw: Any) -> Optional[float]:
    if raw is None:
        return None
    if isinstance(raw, (int, float)):
        if pd.isna(raw):
            return None
        return float(raw)
    cleaned = re.sub(r"[^0-9.\-]", "", str(raw).replace(",", ""))
    if not cleaned or cleaned in (".", "-", "-."):
        return None
    try:
        return float(cleaned)
    except ValueError:
        return None


def _clean_text_val(val: Optional[str]) -> Optional[str]:
    if not val:
        return None
    s = re.sub(r"\s+", " ", val).strip(" :-\t\r\n|")
    if not s or s.lower() in ("nan", "none", "null", "n/a", "-"):
        return None
    return s


def _build_rejection(filename: str, document_type: str, reason: str, raw_preview: str = "", matched_keywords: Optional[list] = None) -> dict:
    return {
        "agent": "Intake Agent",
        "status": "rejected",
        "is_valid_document": False,
        "rejection_reason": reason,
        "document_type": document_type,
        "confidence": 0,
        "filename": filename,
        "matched_keywords": matched_keywords or [],
        "extracted_json": None,
        "raw_text": raw_preview or f"[INTAKE REJECTED] {filename}\nReason: {reason}",
    }


def _find_col_val(df_row, possible_cols):
    for col in possible_cols:
        for actual_col in df_row.index:
            if col.lower() == str(actual_col).strip().lower():
                val = df_row[actual_col]
                if pd.notna(val) and str(val).strip() != "":
                    return val
    for col in possible_cols:
        for actual_col in df_row.index:
            if col.lower() in str(actual_col).lower():
                val = df_row[actual_col]
                if pd.notna(val) and str(val).strip() != "":
                    return val
    return None


def _extract_entities_from_text(full_text: str, filename: str, document_type: str) -> dict:
    lower_text = full_text.lower()
    matched_inv = [kw for kw in INVOICE_KEYWORDS if kw in lower_text]
    matched_ts = [kw for kw in TIMESHEET_KEYWORDS if kw in lower_text]
    all_matched = list(dict.fromkeys(matched_inv + matched_ts))

    is_timesheet = len(matched_ts) > len(matched_inv)
    category = "Timesheet / Payroll" if is_timesheet else "Tax / Vendor Invoice"

    # Extract structured fields strictly from text
    inv_no_m = re.search(
        r"(?:Invoice\s*(?:No\.?|Number|#)|Tax\s*Invoice\s*#|Inv\s*(?:No\.?|#))\s*[:\-#]?\s*([A-Za-z0-9][A-Za-z0-9\-_/]{1,30})",
        full_text,
        re.IGNORECASE,
    )
    if not inv_no_m:
        inv_no_m = re.search(r"\b(INV[-_]\d{2,6}(?:[-_]\d{1,6})?)\b", full_text, re.IGNORECASE)

    emp_name_m = re.search(
        r"(?:Employee[ \t]*Name|Full[ \t]*Name|Consultant[ \t]*Name|Worker[ \t]*Name|Staff[ \t]*Name|Employee)[ \t]*[:\-][ \t]*([A-Za-z][A-Za-z \t.'-]{1,60})",
        full_text,
        re.IGNORECASE,
    )
    emp_id_m = re.search(
        r"(?:Employee[ \t]*ID|Emp[ \t]*ID|Staff[ \t]*ID|Worker[ \t]*ID)[ \t]*[:\-#]?[ \t]*([A-Za-z0-9][A-Za-z0-9\-_]{1,20})",
        full_text,
        re.IGNORECASE,
    )
    if not emp_id_m:
        emp_id_m = re.search(r"\b(EMP[-_]?\d{3,8})\b", full_text, re.IGNORECASE)

    vendor_m = re.search(
        r"(?:Vendor(?:[ \t]*Name)?|Supplier(?:[ \t]*Name)?|From|Issued[ \t]*By|Billed[ \t]*By)[ \t]*[:\-][ \t]*([^\n\r]{2,80})",
        full_text,
        re.IGNORECASE,
    )
    client_m = re.search(
        r"(?:Client(?:[ \t]*Name)?|Billed[ \t]*To|Bill[ \t]*To|Customer(?:[ \t]*Name)?|Company(?:[ \t]*Name)?|Organization)[ \t]*[:\-][ \t]*([^\n\r]{2,80})",
        full_text,
        re.IGNORECASE,
    )
    client_code_m = re.search(
        r"(?:Client[ \t]*Code|Customer[ \t]*ID|Account[ \t]*(?:Code|ID))[ \t]*[:\-]?[ \t]*([A-Za-z0-9\-_]{2,20})",
        full_text,
        re.IGNORECASE,
    )
    date_m = re.search(
        r"(?:Invoice[ \t]*Date|Issue[ \t]*Date|Date)[ \t]*[:\-][ \t]*([A-Za-z0-9,/\- \t]{4,30})",
        full_text,
        re.IGNORECASE,
    )
    due_date_m = re.search(
        r"(?:Due[ \t]*Date|Payment[ \t]*Due)[ \t]*[:\-][ \t]*([A-Za-z0-9,/\- \t]{4,30})",
        full_text,
        re.IGNORECASE,
    )
    period_m = re.search(
        r"(?:Pay\s*Period|Billing\s*Period|Billing\s*Cycle|Month|Period)\s*[:\-]\s*([^\n\r]{3,40})",
        full_text,
        re.IGNORECASE,
    )
    if not period_m:
        period_m = re.search(
            r"\b(January|February|March|April|May|June|July|August|September|October|November|December)\s+(\d{4})\b",
            full_text,
            re.IGNORECASE,
        )

    dept_m = re.search(
        r"(?:Project|Department|Dept|Role|Job\s*Title|Designation|Service)\s*[:\-]\s*([^\n\r]{2,70})",
        full_text,
        re.IGNORECASE,
    )

    days_m = re.search(
        r"(?:Working\s*Days|Work\s*Days|Days\s*Worked|Days\s*Accounted)\s*[:\-]?\s*(\d+(?:\.\d+)?)",
        full_text,
        re.IGNORECASE,
    )
    dates_in_doc = re.findall(r"\b\d{4}-\d{2}-\d{2}\b", full_text)

    total_hours_m = re.search(
        r"(?:Grand\s*Total\s*Hours|Total\s*(?:Billed\s*)?Hours|Hours\s*Worked)\s*[:\-]?\s*([0-9]+(?:\.[0-9]+)?)",
        full_text,
        re.IGNORECASE,
    )
    ot_hours_m = re.search(
        r"(?:Overtime\s*Hours|OT\s*Hours|Approved\s*Overtime|Overtime)\s*[:\-]?\s*([0-9]+(?:\.[0-9]+)?)\s*(?:hrs?|hours?)?",
        full_text,
        re.IGNORECASE,
    )
    ot_amount_m = re.search(
        r"(?:Overtime\s*(?:Amount|Compensation|Pay)|OT\s*(?:Amount|Pay))\s*[:\-]?\s*(?:AED|USD|EUR|GBP|INR|SAR|\$|€|£|₹)?\s*([0-9,]+(?:\.[0-9]{1,2})?)",
        full_text,
        re.IGNORECASE,
    )
    subtotal_m = re.search(
        r"(?:Sub\s*-?\s*total|Base\s*(?:Amount|Pay))\s*[:\-]?\s*(?:AED|USD|EUR|GBP|INR|SAR|\$|€|£|₹)?\s*([0-9,]+(?:\.[0-9]{1,2})?)",
        full_text,
        re.IGNORECASE,
    )
    tax_m = re.search(
        r"(?:VAT|GST|Sales\s*Tax|Tax(?:\s*Amount)?)\s*(?:\([^)]*\))?\s*[:\-]?\s*(?:AED|USD|EUR|GBP|INR|SAR|\$|€|£|₹)?\s*([0-9,]+(?:\.[0-9]{1,2})?)",
        full_text,
        re.IGNORECASE,
    )
    total_pay_m = re.search(
        r"(?:Total\s*Net\s*Payable|Net\s*Payable|Net\s*Pay|Total\s*Amount\s*Due|Amount\s*Due|Total\s*Due|Balance\s*Due|Grand\s*Total|Invoice\s*Total|Total\s*Amount)\s*[:\-]?\s*(?:AED|USD|EUR|GBP|INR|SAR|\$|€|£|₹)?\s*([0-9,]+(?:\.[0-9]{1,2})?)",
        full_text,
        re.IGNORECASE,
    )

    emails_found = re.findall(r"\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b", full_text)
    client_email_m = re.search(
        r"(?:Client[ \t]*Email|Billing[ \t]*Email|Accounts[ \t]*Email|To|Email)[ \t]*[:\-][^\n\r]*?\b([A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,})\b",
        full_text,
        re.IGNORECASE,
    )
    party_email_m = re.search(
        r"(?:Employee[ \t]*Email|Staff[ \t]*Email|Worker[ \t]*Email|Personal[ \t]*Email)[ \t]*[:\-][^\n\r]*?\b([A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,})\b",
        full_text,
        re.IGNORECASE,
    )
    extracted_client_email = client_email_m.group(1) if client_email_m else (emails_found[0] if emails_found else None)
    extracted_party_email = party_email_m.group(1) if party_email_m else (
        next((e for e in emails_found if e.lower() != (extracted_client_email or "").lower()), None)
    )

    # Extract line items if tabular rows exist (Desc  Qty  Rate  Amount)
    line_items = []
    for line in full_text.splitlines():
        row_m = re.match(
            r"^\s*(?:\d+\s+)?([A-Za-z][A-Za-z0-9\s,&/().\-]{3,55}?)\s+(\d+(?:\.\d+)?)\s*(?:days?|hrs?|hours?|units?|pcs?)?\s+(?:AED|USD|EUR|INR|\$)?\s*([0-9,]+(?:\.\d{1,2})?)\s+(?:AED|USD|EUR|INR|\$)?\s*([0-9,]+(?:\.\d{1,2})?)\s*$",
            line.strip(),
            re.IGNORECASE,
        )
        if row_m:
            qty = _parse_number(row_m.group(2))
            rate = _parse_number(row_m.group(3))
            amt = _parse_number(row_m.group(4))
            if qty is not None and rate is not None and amt is not None:
                line_items.append({
                    "description": _clean_text_val(row_m.group(1)),
                    "quantity": qty,
                    "unit_rate": rate,
                    "amount": amt,
                })

    invoice_number = _clean_text_val(inv_no_m.group(1)) if inv_no_m else None
    employee_name = _clean_text_val(emp_name_m.group(1)) if emp_name_m else None
    employee_id = _clean_text_val(emp_id_m.group(1)) if emp_id_m else None
    vendor_name = _clean_text_val(vendor_m.group(1)) if vendor_m else None
    client_name = _clean_text_val(client_m.group(1)) if client_m else None
    client_code = _clean_text_val(client_code_m.group(1)) if client_code_m else None
    invoice_date = _clean_text_val(date_m.group(1)) if date_m else None
    due_date = _clean_text_val(due_date_m.group(1)) if due_date_m else None
    department = _clean_text_val(dept_m.group(1)) if dept_m else None

    if period_m:
        if len(period_m.groups()) == 2:
            period = f"{period_m.group(1).capitalize()} {period_m.group(2)}"
        else:
            period = _clean_text_val(period_m.group(1))
    else:
        period = invoice_date

    working_days = _parse_number(days_m.group(1)) if days_m else (float(len(set(dates_in_doc))) if len(set(dates_in_doc)) >= 5 else None)
    total_hours = _parse_number(total_hours_m.group(1)) if total_hours_m else None
    overtime_hours = _parse_number(ot_hours_m.group(1)) if ot_hours_m else None
    ot_amount = _parse_number(ot_amount_m.group(1)) if ot_amount_m else None
    subtotal = _parse_number(subtotal_m.group(1)) if subtotal_m else None
    tax_amount = _parse_number(tax_m.group(1)) if tax_m else None
    net_pay = _parse_number(total_pay_m.group(1)) if total_pay_m else None
    currency = _detect_currency(full_text)

    if net_pay is None and line_items:
        net_pay = round(sum(item["amount"] for item in line_items) + (tax_amount or 0.0), 2)

    # Validity gate: must have >= 2 domain keywords, at least 1 quantitative billing/hours value, and >= 1 party/ID
    has_quant = any(v is not None and v > 0 for v in (net_pay, subtotal, total_hours, working_days)) or len(line_items) > 0
    has_identity = any(v is not None for v in (invoice_number, employee_name, employee_id, client_name, vendor_name))

    if len(all_matched) < 2 or not has_quant or not has_identity:
        missing_parts = []
        if len(all_matched) < 2:
            missing_parts.append("invoice/timesheet terminology")
        if not has_quant:
            missing_parts.append("billing totals, line items, or worked hours/days")
        if not has_identity:
            missing_parts.append("invoice number, vendor/client, or employee identifiers")
        reason = (
            f"Invalid Document: '{filename}' is not a valid invoice or timesheet. "
            f"Missing {', '.join(missing_parts)}."
        )
        return _build_rejection(filename, document_type, reason, full_text[:800], all_matched)

    # Real confidence calculation based on extracted fields
    core_fields = [
        invoice_number or employee_id,
        client_name or vendor_name or employee_name,
        period or invoice_date,
        net_pay or subtotal or total_hours,
        currency,
        emails_found[0] if emails_found else None,
        department or (line_items[0]["description"] if line_items else None),
    ]
    found_score = sum(1 for f in core_fields if f is not None)
    confidence = min(99, max(62, int(round(55 + (found_score / len(core_fields)) * 44))))

    extracted = {
        "source_file": filename,
        "document_category": category,
        "invoice_number": invoice_number,
        "invoice_date": invoice_date,
        "due_date": due_date,
        "employee_name": employee_name,
        "employee_id": employee_id,
        "vendor_name": vendor_name,
        "client_name": client_name,
        "client_code": client_code,
        "client_email": extracted_client_email,
        "email": extracted_party_email,
        "all_emails": emails_found,
        "job_title": department,
        "department": department,
        "month": period,
        "working_days": working_days,
        "total_hours": total_hours,
        "overtime_hours": overtime_hours,
        "ot_amount": ot_amount,
        "subtotal": subtotal,
        "tax_amount": tax_amount,
        "net_pay": net_pay,
        "currency": currency,
        "line_items": line_items,
        "matched_keywords": all_matched,
        "status": "Extracted Successfully",
    }

    raw_lines = [
        f"[INTAKE ENGINE] Real Document Extraction ({document_type})",
        f"Source File: {filename} | Category: {category}",
        f"Matched Domain Signals ({len(all_matched)}): {', '.join(all_matched[:8])}",
        "--------------------------------------------------",
    ]
    if invoice_number:
        raw_lines.append(f">> Invoice Number: {invoice_number}")
    if employee_name or employee_id:
        raw_lines.append(f">> Employee: {employee_name or 'N/A'} [{employee_id or 'N/A'}]")
    if vendor_name:
        raw_lines.append(f">> Vendor / Supplier: {vendor_name}")
    if client_name:
        raw_lines.append(f">> Client / Billed To: {client_name} [{client_code or 'No Code'}]")
    if period:
        raw_lines.append(f">> Period / Date: {period}")
    if working_days is not None or total_hours is not None:
        raw_lines.append(f">> Time Worked: {working_days if working_days is not None else '-'} days | {total_hours if total_hours is not None else '-'} hrs | OT: {overtime_hours if overtime_hours is not None else 0} hrs")
    if net_pay is not None:
        raw_lines.append(f">> Total / Net Amount: {currency} {net_pay:,.2f}")
    raw_lines.extend([
        "--------------------------------------------------",
        "[EXTRACTED DOCUMENT TEXT]:",
        full_text[:1500].strip(),
    ])

    return {
        "agent": "Intake Agent",
        "status": "completed",
        "is_valid_document": True,
        "document_type": document_type,
        "document_category": category,
        "confidence": confidence,
        "filename": filename,
        "extracted_json": extracted,
        "raw_text": "\n".join(raw_lines),
    }


def _extract_from_spreadsheet(file_path: str, filename: str) -> dict:
    try:
        if filename.lower().endswith(".csv"):
            sheets_data = {"Sheet1": pd.read_csv(file_path)}
        else:
            excel_file = pd.ExcelFile(file_path)
            sheets_data = {s: pd.read_excel(file_path, sheet_name=s) for s in excel_file.sheet_names}
    except Exception as e:
        return _build_rejection(filename, "Spreadsheet", f"Failed to parse spreadsheet: {e}")

    non_empty = {name: df for name, df in sheets_data.items() if df is not None and not df.empty}
    if not non_empty:
        return _build_rejection(filename, "Spreadsheet", "Spreadsheet is empty and contains no rows.")

    # Inspect all column headers across sheets for domain validity
    all_cols = []
    for df in non_empty.values():
        all_cols.extend([str(c).strip().lower() for c in df.columns])

    matched_cols = [
        c for c in all_cols
        if any(tok in c for tok in SPREADSHEET_DOMAIN_COLS)
    ]

    # Check if spreadsheet is key-value format (2 columns like Field | Value)
    first_df = next(iter(non_empty.values()))
    is_kv_sheet = len(first_df.columns) == 2 and len(first_df) >= 3
    kv_text = ""
    if is_kv_sheet:
        kv_lines = [f"{row.iloc[0]}: {row.iloc[1]}" for _, row in first_df.iterrows() if pd.notna(row.iloc[0]) and pd.notna(row.iloc[1])]
        kv_text = "\n".join(kv_lines)
        kv_res = _extract_entities_from_text(kv_text, filename, "Spreadsheet")
        if kv_res.get("is_valid_document"):
            return kv_res

    if len(set(matched_cols)) < 2:
        return _build_rejection(
            filename,
            "Spreadsheet",
            f"Invalid Spreadsheet: '{filename}' does not contain recognizable invoice, billing, or timesheet columns (found columns: {', '.join(all_cols[:8])}).",
            f"Columns found: {', '.join(all_cols)}",
            matched_cols,
        )

    # Locate employee/invoice/payroll/customer sheets
    emp_df = None
    payroll_df = None
    customer_df = None
    for s_name, s_df in non_empty.items():
        sl = s_name.lower()
        if "employee" in sl:
            emp_df = s_df
        elif "payroll" in sl or "timesheet" in sl or "invoice" in sl or "item" in sl:
            payroll_df = s_df
        elif "customer" in sl or "client" in sl:
            customer_df = s_df

    primary_df = emp_df if emp_df is not None else (payroll_df if payroll_df is not None else first_df)
    primary_row = primary_df.iloc[0]

    emp_name = _clean_text_val(str(_find_col_val(primary_row, ["full name", "employee name", "emp name", "consultant name", "worker name", "employee", "name"]) or ""))
    emp_id = _clean_text_val(str(_find_col_val(primary_row, ["emp id", "employee id", "staff id", "worker id"]) or ""))
    inv_no = _clean_text_val(str(_find_col_val(primary_row, ["invoice id", "invoice number", "invoice no", "inv id", "invoice #"]) or ""))
    email = _clean_text_val(str(_find_col_val(primary_row, ["email", "e-mail", "work email", "employee email"]) or ""))
    client_email = _clean_text_val(str(_find_col_val(primary_row, ["client email", "billing email", "customer email", "to email"]) or ""))
    vendor_name = _clean_text_val(str(_find_col_val(primary_row, ["vendor", "vendor name", "supplier", "supplier name"]) or ""))
    client_name = _clean_text_val(str(_find_col_val(primary_row, ["client name", "client", "company name", "company", "customer name", "customer", "bill to"]) or ""))
    client_code = _clean_text_val(str(_find_col_val(primary_row, ["client code", "client id", "customer id", "account code", "account"]) or ""))
    job_title = _clean_text_val(str(_find_col_val(primary_row, ["job title", "role", "designation", "position"]) or ""))
    department = _clean_text_val(str(_find_col_val(primary_row, ["department", "dept", "division", "project"]) or ""))

    if customer_df is not None and client_code:
        for c_col in customer_df.columns:
            if "code" in str(c_col).lower() or "id" in str(c_col).lower():
                cust_match = customer_df[customer_df[c_col].astype(str) == str(client_code)]
                if not cust_match.empty:
                    cn = _find_col_val(cust_match.iloc[0], ["client name", "customer name", "name"])
                    if cn:
                        client_name = _clean_text_val(str(cn))
                    ce = _find_col_val(cust_match.iloc[0], ["client email", "billing email", "email", "contact email"])
                    if ce and not client_email:
                        client_email = _clean_text_val(str(ce))
                break

    pay_row = None
    if payroll_df is not None and not payroll_df.empty:
        if emp_id:
            for c in payroll_df.columns:
                if "emp" in str(c).lower() and "id" in str(c).lower():
                    matches = payroll_df[payroll_df[c].astype(str) == str(emp_id)]
                    if not matches.empty:
                        pay_row = matches.iloc[0]
                    break
        if pay_row is None:
            pay_row = payroll_df.iloc[0]

    target_row = pay_row if pay_row is not None else primary_row

    working_days = _parse_number(_find_col_val(target_row, ["working days", "work days", "days worked", "days"]))
    total_hours = _parse_number(_find_col_val(target_row, ["total hours", "hours worked", "hours"]))
    ot_hours = _parse_number(_find_col_val(target_row, ["ot hours", "overtime hours", "overtime", "ot"]))
    ot_amount = _parse_number(_find_col_val(target_row, ["ot amount", "overtime amount", "ot pay"]))
    subtotal = _parse_number(_find_col_val(target_row, ["subtotal", "base pay", "basic pay"]))
    tax_amount = _parse_number(_find_col_val(target_row, ["tax", "vat", "gst", "tax amount"]))
    net_pay = _parse_number(_find_col_val(target_row, ["net pay", "total pay", "net payable", "total amount", "amount due", "salary", "total", "amount"]))
    month = _clean_text_val(str(_find_col_val(target_row, ["pay period", "billing period", "month", "period", "invoice date", "date"]) or ""))
    currency = _clean_text_val(str(_find_col_val(target_row, ["currency", "curr"]) or "")) or "AED"

    # Extract multi-row line items if spreadsheet has line item columns
    line_items = []
    item_df = payroll_df if payroll_df is not None else primary_df
    if any("desc" in str(c).lower() or "item" in str(c).lower() or "service" in str(c).lower() for c in item_df.columns):
        for _, r in item_df.iterrows():
            desc = _find_col_val(r, ["description", "line description", "item", "service"])
            qty = _parse_number(_find_col_val(r, ["quantity", "qty", "hours", "days"]))
            rate = _parse_number(_find_col_val(r, ["unit price", "unit rate", "rate", "price"]))
            amt = _parse_number(_find_col_val(r, ["amount", "line total", "total", "net pay"]))
            if desc and amt is not None:
                line_items.append({
                    "description": _clean_text_val(str(desc)),
                    "quantity": qty if qty is not None else 1.0,
                    "unit_rate": rate if rate is not None else amt,
                    "amount": amt,
                })

    if net_pay is None and line_items:
        net_pay = round(sum(i["amount"] for i in line_items) + (tax_amount or 0.0), 2)

    has_quant = any(v is not None and v > 0 for v in (net_pay, subtotal, total_hours, working_days)) or len(line_items) > 0
    has_identity = any(v is not None for v in (inv_no, emp_id, emp_name, vendor_name, client_name))
    if not has_quant or not has_identity:
        return _build_rejection(
            filename,
            "Spreadsheet",
            f"Invalid Spreadsheet: '{filename}' lacks valid invoice/timesheet figures (amount/hours) or party identifiers.",
            f"Matched columns: {', '.join(matched_cols)}",
            matched_cols,
        )

    is_ts = any(v is not None for v in (emp_name, emp_id, working_days))
    category = "Timesheet / Payroll" if is_ts else "Tax / Vendor Invoice"

    core_fields = [inv_no or emp_id, client_name or vendor_name or emp_name, month, net_pay or total_hours, currency, email, department or job_title]
    found_score = sum(1 for f in core_fields if f is not None)
    confidence = min(99, max(65, int(round(58 + (found_score / len(core_fields)) * 41))))

    raw_lines = [
        f"[INTAKE SCAN] Real Spreadsheet Extraction ({filename})",
        f"Sheets: {', '.join(non_empty.keys())} | Category: {category}",
        "--------------------------------------------------",
    ]
    if emp_name or emp_id:
        raw_lines.append(f">> Employee: {emp_name or 'N/A'} [{emp_id or 'N/A'}]")
    if inv_no:
        raw_lines.append(f">> Invoice ID: {inv_no}")
    if client_name or vendor_name:
        raw_lines.append(f">> Client / Vendor: {client_name or vendor_name} [{client_code or 'No Code'}]")
    if month:
        raw_lines.append(f">> Period: {month}")
    if working_days is not None or ot_hours is not None:
        raw_lines.append(f">> Days/Hours: {working_days if working_days is not None else '-'} days | OT: {ot_hours if ot_hours is not None else 0} hrs")
    if net_pay is not None:
        raw_lines.append(f">> Net / Total Amount: {currency} {net_pay:,.2f}")
    raw_lines.append("--------------------------------------------------")
    raw_lines.append("FIRST ROW VALUES:")
    for k, v in primary_row.to_dict().items():
        if pd.notna(v):
            raw_lines.append(f"  {k}: {v}")

    return {
        "agent": "Intake Agent",
        "status": "completed",
        "is_valid_document": True,
        "document_type": "Spreadsheet",
        "document_category": category,
        "confidence": confidence,
        "filename": filename,
        "extracted_json": {
            "source_file": filename,
            "document_category": category,
            "invoice_number": inv_no,
            "invoice_date": month,
            "employee_name": emp_name,
            "employee_id": emp_id,
            "vendor_name": vendor_name,
            "client_name": client_name,
            "client_code": client_code,
            "client_email": client_email if (client_email and "@" in client_email) else (email if (email and "@" in email) else None),
            "email": email if (email and "@" in email) else None,
            "job_title": job_title or department,
            "department": department or job_title,
            "month": month,
            "working_days": working_days,
            "total_hours": total_hours,
            "overtime_hours": ot_hours,
            "ot_amount": ot_amount,
            "subtotal": subtotal,
            "tax_amount": tax_amount,
            "net_pay": net_pay,
            "currency": currency,
            "line_items": line_items,
            "matched_keywords": list(set(matched_cols)),
            "status": "Extracted Successfully",
        },
        "raw_text": "\n".join(raw_lines),
    }


def _extract_from_pdf(file_path: str, filename: str) -> dict:
    if pypdf is None:
        return _build_rejection(filename, "PDF", "PDF parser (pypdf) is not available on the server.")

    try:
        reader = pypdf.PdfReader(file_path)
        pages_text = [p.extract_text() or "" for p in reader.pages]
        full_text = "\n".join(pages_text).strip()
    except Exception as e:
        return _build_rejection(filename, "PDF", f"Could not read PDF file: {e}")

    if len(full_text) < 20:
        return _build_rejection(
            filename,
            "PDF",
            f"PDF '{filename}' contains no extractable text (empty, corrupted, or scanned image PDF without embedded text).",
        )

    return _extract_entities_from_text(full_text, filename, "PDF")


def _extract_from_image(file_path: str, filename: str) -> dict:
    ocr_text = extract_text_from_image(file_path)
    if not ocr_text or len(ocr_text.strip()) < 15:
        return _build_rejection(
            filename,
            "Image / Scanned",
            f"Image '{filename}' did not yield readable invoice or timesheet text via OCR.",
        )
    return _extract_entities_from_text(ocr_text, filename, "Image / Scanned")


def _extract_from_text_file(file_path: str, filename: str) -> dict:
    try:
        with open(file_path, "r", encoding="utf-8", errors="replace") as f:
            content = f.read().strip()
    except Exception as e:
        return _build_rejection(filename, "Email / Text", f"Failed to read text document: {e}")

    if len(content) < 20:
        return _build_rejection(filename, "Email / Text", f"Document '{filename}' is empty or too short to be an invoice or timesheet.")

    return _extract_entities_from_text(content, filename, "Email / Text")


def run_intake_agent(payload: dict) -> dict:
    filename = payload.get("filename", "")
    file_path = payload.get("file_path", "")

    real_path = resolve_file_path(file_path)
    document_type = detect_document_type(filename)

    if not real_path or not os.path.exists(real_path):
        return _build_rejection(
            filename or "unknown",
            document_type,
            "No uploaded file was found on the server. Please upload a valid PDF, Excel/CSV, Image, or Text invoice/timesheet.",
        )

    if document_type == "PDF":
        res = _extract_from_pdf(real_path, filename)
    elif document_type == "Spreadsheet":
        res = _extract_from_spreadsheet(real_path, filename)
    elif document_type == "Image / Scanned":
        res = _extract_from_image(real_path, filename)
    elif document_type == "Email / Text":
        res = _extract_from_text_file(real_path, filename)
    else:
        return _build_rejection(
            filename,
            document_type,
            f"Unsupported file format for '{filename}'. Please upload a PDF, Excel/CSV, Image, or Text/EML invoice or timesheet.",
        )

    if res.get("is_valid_document"):
        res["file_hash"] = compute_sha256(real_path)
    return res