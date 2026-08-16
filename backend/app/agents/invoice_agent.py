import os
import uuid
from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import A4


def run_invoice_agent(payload: dict):
    data = payload.get("extracted_json", payload)

    os.makedirs("generated_invoices", exist_ok=True)

    employee = data.get("employee_name", "Arjun Mehta")
    emp_id = data.get("employee_id", "EMP-2291")
    client = data.get("client_name", "Nova Retail Pvt Ltd")
    client_code = data.get("client_code", "CL-EMP2")
    month = data.get("month", "August 2026")
    department = data.get("department", "POS Migration")
    working_days = data.get("working_days", 21)
    overtime = data.get("overtime_hours", 5.5)
    ot_amount = data.get("ot_amount", 330)
    net_pay = data.get("net_pay", 17130)

    clean_id = emp_id.replace("-", "").replace(" ", "")
    invoice_id = f"INV-2026-{clean_id[-4:] if len(clean_id) >= 4 else '2291'}"
    file_path = f"generated_invoices/{invoice_id}.pdf"

    # Generate PDF file using reportlab
    try:
        c = canvas.Canvas(file_path, pagesize=A4)
        c.setFont("Helvetica-Bold", 18)
        c.drawString(50, 800, "INVOICEOS ENTERPRISE INVOICE")
        
        c.setFont("Helvetica", 10)
        c.drawString(50, 780, f"Invoice ID: {invoice_id} | Date: August 15, 2026 | Due Date: September 15, 2026")
        
        c.setStrokeColorRGB(0.8, 0.8, 0.8)
        c.line(50, 770, 545, 770)

        c.setFont("Helvetica-Bold", 12)
        c.drawString(50, 750, "Billed To:")
        c.setFont("Helvetica", 10)
        c.drawString(50, 735, f"Client: {client} ({client_code})")
        c.drawString(50, 720, f"Employee: {employee} ({emp_id})")
        c.drawString(50, 705, f"Project/Dept: {department} | Period: {month}")

        c.setFont("Helvetica-Bold", 11)
        c.drawString(50, 670, "Description")
        c.drawString(320, 670, "Qty / Units")
        c.drawString(450, 670, "Amount (AED)")
        c.line(50, 665, 545, 665)

        c.setFont("Helvetica", 10)
        base_calc = working_days * 800
        c.drawString(50, 645, f"Standard Consulting Services ({month})")
        c.drawString(320, 645, f"{working_days} Days")
        c.drawString(450, 645, f"{base_calc:,.2f}")

        c.drawString(50, 625, "Approved Overtime Compensation (1.5x)")
        c.drawString(320, 625, f"{overtime} Hours")
        c.drawString(450, 625, f"{ot_amount:,.2f}")

        c.line(50, 610, 545, 610)
        c.setFont("Helvetica-Bold", 12)
        c.drawString(320, 590, "Total Due:")
        c.drawString(450, 590, f"AED {net_pay:,.2f}")

        c.setFont("Helvetica-Oblique", 9)
        c.drawString(50, 540, "Thank you for your business. Remit payment to Standard Chartered Bank UAE, IBAN: AE070331234567890123456")
        c.save()
    except Exception as e:
        print("PDF Gen Notice:", e)

    email_draft = {
        "to": f"billing@{client.lower().replace(' ', '').replace('pvt', '').replace('ltd', '')[:10]}.com",
        "cc": "finance@invoiceos.ai, priya.nair@invoiceos.ai",
        "subject": f"Invoice {invoice_id} - {month} Timesheet & Billing - {client}",
        "body": (
            f"Dear Accounts Payable Team at {client},\n\n"
            f"Please find attached Invoice {invoice_id} for the billing period {month}.\n\n"
            f"Summary Breakdown:\n"
            f"- Resource: {employee} ({emp_id})\n"
            f"- Project / Role: {department}\n"
            f"- Standard Working Days: {working_days} Days\n"
            f"- Approved Overtime: {overtime} Hours (AED {ot_amount:,.2f})\n"
            f"- Total Net Amount Payable: AED {net_pay:,.2f}\n\n"
            f"Payment is due within 30 days. Please reply with remittance confirmation.\n\n"
            f"Best regards,\n"
            f"InvoiceOS Finance & Operations Team\n"
            f"finance@invoiceos.ai"
        )
    }

    erp_payload = {
        "DocumentHeader": {
            "DocumentType": "ACCREC_INV",
            "InvoiceNumber": invoice_id,
            "CompanyCode": "AE01",
            "BusinessPartner": client_code,
            "CustomerName": client,
            "PostingDate": "2026-08-15",
            "DocumentDate": "2026-08-15",
            "Currency": "AED",
            "TotalGrossAmount": net_pay,
            "TotalNetAmount": net_pay,
            "PaymentTerms": "NET30"
        },
        "LineItems": [
            {
                "ItemNumber": 1,
                "GLAccount": "4100-CONSULTING-REV",
                "CostCenter": "CC-POS-MIG",
                "Description": f"{month} Standard Consulting Services - {employee}",
                "Quantity": working_days,
                "UnitOfMeasure": "DAY",
                "UnitPrice": 800.00,
                "NetAmount": working_days * 800,
                "TaxCode": "VAT_ZERO"
            },
            {
                "ItemNumber": 2,
                "GLAccount": "4110-OVERTIME-REV",
                "CostCenter": "CC-POS-MIG",
                "Description": f"{month} Approved Overtime (1.5x) - {employee}",
                "Quantity": overtime,
                "UnitOfMeasure": "HR",
                "UnitPrice": 60.00,
                "NetAmount": ot_amount,
                "TaxCode": "VAT_ZERO"
            }
        ]
    }

    excel_rows = [
        {"Item": 1, "GL Account": "4100-CONSULTING", "Cost Center": "CC-POS-MIG", "Description": f"{month} Standard Consulting - {employee}", "Qty": f"{working_days} Days", "Rate": "AED 800.00", "Amount": f"AED {working_days*800:,.2f}"},
        {"Item": 2, "GL Account": "4110-OVERTIME", "Cost Center": "CC-POS-MIG", "Description": f"{month} Approved Overtime - {employee}", "Qty": f"{overtime} Hrs", "Rate": "AED 60.00", "Amount": f"AED {ot_amount:,.2f}"},
    ]

    return {
        "agent": "Invoice Generator Agent",
        "status": "generated",
        "invoice_id": invoice_id,
        "invoice_file": file_path,
        "amount": f"{net_pay:,.2f}" if isinstance(net_pay, (int, float)) else str(net_pay),
        "currency": "AED",
        "formats": {
            "pdf_file": file_path,
            "email_draft": email_draft,
            "erp_payload": erp_payload,
            "excel_rows": excel_rows
        }
    }