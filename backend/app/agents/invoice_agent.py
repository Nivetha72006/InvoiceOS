import os
import re
import uuid
from datetime import datetime, timezone
from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas


def run_invoice_agent(payload: dict) -> dict:
    data = payload.get("extracted_json") or payload

    os.makedirs("generated_invoices", exist_ok=True)

    employee = data.get("employee_name") or data.get("vendor_name") or "Primary Resource"
    emp_id = data.get("employee_id") or data.get("invoice_number") or "N/A"
    client = data.get("client_name") or "Unspecified Client"
    client_code = data.get("client_code") or "N/A"
    month = data.get("month") or data.get("invoice_date") or datetime.now(timezone.utc).strftime("%B %Y")
    department = data.get("department") or data.get("job_title") or "Services"
    currency = data.get("currency") or "AED"

    working_days = data.get("working_days")
    overtime = data.get("overtime_hours")
    ot_amount = float(data.get("ot_amount") or 0)
    tax_amount = float(data.get("tax_amount") or 0)
    net_pay = float(data.get("net_pay") or 0)
    raw_line_items = data.get("line_items") or []

    # Determine real invoice ID
    if data.get("invoice_number"):
        safe_inv = re.sub(r"[^A-Za-z0-9\-_]", "", str(data["invoice_number"]))
        invoice_id = safe_inv or f"INV-{uuid.uuid4().hex[:6].upper()}"
    else:
        clean_id = re.sub(r"[^A-Za-z0-9]", "", str(emp_id))
        suffix = clean_id[-4:] if len(clean_id) >= 4 else uuid.uuid4().hex[:4].upper()
        invoice_id = f"INV-{datetime.now(timezone.utc).year}-{suffix}"

    # Build genuine line items from extracted document data (never fabricate 800/day if not present)
    line_items = []
    if raw_line_items:
        for idx, item in enumerate(raw_line_items, start=1):
            line_items.append({
                "item": idx,
                "description": item.get("description") or f"Service Item {idx}",
                "qty": item.get("quantity") or 1,
                "unit_rate": float(item.get("unit_rate") or 0),
                "amount": float(item.get("amount") or 0),
            })
    elif working_days is not None and float(working_days) > 0:
        wd = float(working_days)
        base_amt = max(0.0, net_pay - ot_amount - tax_amount)
        unit_rate = round(base_amt / wd, 2) if wd > 0 else base_amt
        line_items.append({
            "item": 1,
            "description": f"{department} ({month}) - {employee}",
            "qty": f"{wd:g} Days",
            "unit_rate": unit_rate,
            "amount": round(base_amt, 2),
        })
        if overtime and float(overtime) > 0:
            ot_h = float(overtime)
            ot_rate = round(ot_amount / ot_h, 2) if (ot_h > 0 and ot_amount > 0) else 0.0
            line_items.append({
                "item": 2,
                "description": f"Approved Overtime ({month}) - {employee}",
                "qty": f"{ot_h:g} Hrs",
                "unit_rate": ot_rate,
                "amount": round(ot_amount, 2),
            })
    else:
        line_items.append({
            "item": 1,
            "description": f"{department} ({month}) - {employee}",
            "qty": "1",
            "unit_rate": round(max(0.0, net_pay - tax_amount), 2),
            "amount": round(max(0.0, net_pay - tax_amount), 2),
        })

    if tax_amount > 0:
        line_items.append({
            "item": len(line_items) + 1,
            "description": "Tax / VAT",
            "qty": "-",
            "unit_rate": 0.0,
            "amount": round(tax_amount, 2),
        })

    file_path = f"generated_invoices/{invoice_id}.pdf"
    issue_date_str = data.get("invoice_date") or datetime.now(timezone.utc).strftime("%B %d, %Y")

    # Generate PDF file using reportlab with real extracted line items
    try:
        c = canvas.Canvas(file_path, pagesize=A4)
        c.setFont("Helvetica-Bold", 18)
        c.drawString(50, 800, "INVOICEOS TAX INVOICE")

        c.setFont("Helvetica", 10)
        c.drawString(50, 780, f"Invoice ID: {invoice_id} | Date: {issue_date_str}")

        c.setStrokeColorRGB(0.8, 0.8, 0.8)
        c.line(50, 770, 545, 770)

        c.setFont("Helvetica-Bold", 11)
        c.drawString(50, 750, "Billing & Party Details:")
        c.setFont("Helvetica", 10)
        c.drawString(50, 735, f"Client: {client} ({client_code})")
        c.drawString(50, 720, f"Resource / Vendor: {employee} ({emp_id})")
        c.drawString(50, 705, f"Department / Scope: {department} | Period: {month}")

        c.setFont("Helvetica-Bold", 10)
        c.drawString(50, 670, "Description")
        c.drawString(300, 670, "Qty")
        c.drawString(380, 670, f"Rate ({currency})")
        c.drawString(465, 670, f"Amount ({currency})")
        c.line(50, 665, 545, 665)

        y = 645
        c.setFont("Helvetica", 9)
        for li in line_items[:12]:
            c.drawString(50, y, str(li["description"])[:45])
            c.drawString(300, y, str(li["qty"]))
            c.drawString(380, y, f"{li['unit_rate']:,.2f}" if li["unit_rate"] else "-")
            c.drawString(465, y, f"{li['amount']:,.2f}")
            y -= 18

        c.line(50, y - 4, 545, y - 4)
        c.setFont("Helvetica-Bold", 12)
        c.drawString(320, y - 24, "Total Due:")
        c.drawString(445, y - 24, f"{currency} {net_pay:,.2f}")
        c.save()
    except Exception as e:
        print("PDF Gen Notice:", e)

    email_to = data.get("email") or ""
    email_draft = {
        "to": email_to,
        "subject": f"Invoice {invoice_id} - {month} - {client}",
        "body": (
            f"Dear Accounts Payable Team at {client},\n\n"
            f"Please find attached Invoice {invoice_id} for {month}.\n\n"
            f"Summary:\n"
            f"- Party / Resource: {employee} ({emp_id})\n"
            f"- Scope / Dept: {department}\n"
            f"- Total Amount Due: {currency} {net_pay:,.2f}\n\n"
            f"Best regards,\nInvoiceOS Operations"
        ),
    }

    erp_payload = {
        "DocumentHeader": {
            "DocumentType": "ACCREC_INV",
            "InvoiceNumber": invoice_id,
            "BusinessPartner": client_code,
            "CustomerName": client,
            "DocumentDate": issue_date_str,
            "Currency": currency,
            "TotalNetAmount": round(net_pay, 2),
        },
        "LineItems": [
            {
                "ItemNumber": li["item"],
                "Description": li["description"],
                "Quantity": li["qty"],
                "UnitPrice": li["unit_rate"],
                "NetAmount": li["amount"],
            }
            for li in line_items
        ],
    }

    return {
        "agent": "Invoice Generator Agent",
        "status": "generated",
        "invoice_id": invoice_id,
        "invoice_file": file_path,
        "amount": f"{net_pay:,.2f}",
        "net_pay": round(net_pay, 2),
        "currency": currency,
        "line_items": line_items,
        "selected_format": "PDF",
        "formats": {
            "pdf_file": file_path,
            "email_draft": email_draft,
            "erp_payload": erp_payload,
            "excel_rows": line_items,
        },
    }