import datetime
import json
import os
import re
import smtplib
import urllib.error
import urllib.request
import uuid
from email.message import EmailMessage

from fastapi import APIRouter, Depends, HTTPException
from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas

from app.api.routes.auth import get_current_user
from app.database.queries import (
    get_invoice_for_user,
    merge_invoice_dispatch,
    record_user_activity,
)

router = APIRouter()

EMAIL_PATTERN = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


def ensure_invoice_pdf(
    invoice_id: str,
    client_name: str,
    employee_name: str,
    net_pay: float,
    currency: str = "AED",
    working_days: float = 0,
    ot_hours: float = 0,
    ot_amount: float = 0,
):
    os.makedirs("generated_invoices", exist_ok=True)
    safe_id = re.sub(r"[^A-Za-z0-9\-_]", "", str(invoice_id or "INV-PENDING")) or "INV-PENDING"
    file_path = f"generated_invoices/{safe_id}.pdf"
    if os.path.exists(file_path):
        with open(file_path, "rb") as f:
            return f.read(), file_path

    c = canvas.Canvas(file_path, pagesize=A4)
    c.setFont("Helvetica-Bold", 18)
    c.drawString(50, 800, "INVOICEOS TAX INVOICE")
    c.setFont("Helvetica", 10)
    c.drawString(50, 780, f"Invoice ID: {safe_id}")
    c.line(50, 770, 545, 770)
    c.drawString(50, 745, f"Client: {client_name}")
    c.drawString(50, 730, f"Resource / Party: {employee_name}")
    c.drawString(50, 715, f"Working Days: {working_days:g} | Overtime Hours: {ot_hours:g} (OT: {currency} {ot_amount:,.2f})")
    c.setFont("Helvetica-Bold", 12)
    c.drawString(50, 685, f"Total Amount Due: {currency} {net_pay:,.2f}")
    c.save()
    with open(file_path, "rb") as f:
        return f.read(), file_path


def _require_approved_invoice(user_id: str, invoice_id: str) -> dict:
    inv = get_invoice_for_user(user_id, invoice_id)
    if not inv:
        raise HTTPException(
            status_code=404,
            detail=f"Invoice '{invoice_id}' was not found in your workspace database.",
        )
    if inv.get("approval_decision") != "approved" and inv.get("status") != "Dispatched":
        raise HTTPException(
            status_code=403,
            detail=f"Invoice '{invoice_id}' is not approved yet. Complete Manager Approval before dispatching.",
        )
    return inv


def _build_csv_bytes(invoice_id: str, client_name: str, currency: str, net_pay: float, line_items: list) -> bytes:
    csv_lines = [f"Item,Description,Quantity,Unit Rate ({currency}),Amount ({currency})"]
    if line_items:
        for idx, li in enumerate(line_items, start=1):
            desc = str(li.get("description") or f"Item {idx}").replace('"', '""')
            qty = li.get("qty") or li.get("quantity") or 1
            rate = float(li.get("unit_rate") or 0)
            amt = float(li.get("amount") or 0)
            csv_lines.append(f'{idx},"{desc}",{qty},{rate:.2f},{amt:.2f}')
    else:
        csv_lines.append(f'1,"Invoice {invoice_id} - {client_name}",1,{net_pay:.2f},{net_pay:.2f}')
    csv_lines.append(f"Total,,,,{net_pay:.2f}")
    return ("\n".join(csv_lines) + "\n").encode("utf-8")


def _build_erp_payload(inv: dict, payload: dict) -> dict:
    inv_json = inv.get("invoice_json") if isinstance(inv.get("invoice_json"), dict) else {}
    formats = inv_json.get("formats") if isinstance(inv_json.get("formats"), dict) else {}
    if isinstance(formats.get("erp_payload"), dict):
        return formats["erp_payload"]
    return {
        "DocumentHeader": {
            "Standard": "EDI-810 / SAP S/4HANA",
            "InvoiceNumber": inv.get("id") or payload.get("invoice_id"),
            "CustomerName": inv.get("client_name") or payload.get("client_name") or "Client",
            "CustomerCode": inv.get("client_code") or "N/A",
            "VendorOrResource": inv.get("employee_name") or inv.get("vendor_name") or payload.get("employee_name"),
            "Period": inv.get("period") or "",
            "Currency": inv.get("currency") or payload.get("currency") or "AED",
            "Subtotal": float(inv.get("subtotal") or 0),
            "TaxAmount": float(inv.get("tax_amount") or 0),
            "TotalNetAmount": float(inv.get("net_pay") or payload.get("net_pay") or 0),
            "ApprovalDecision": inv.get("approval_decision"),
        },
        "LineItems": inv_json.get("line_items") or payload.get("line_items") or [],
    }


def _open_smtp_and_login(smtp_host: str, smtp_port: int, smtp_user: str, smtp_pass: str):
    if smtp_port == 465:
        server = smtplib.SMTP_SSL(smtp_host, smtp_port, timeout=15)
    else:
        server = smtplib.SMTP(smtp_host, smtp_port, timeout=15)
        server.ehlo()
        server.starttls()
        server.ehlo()
    server.login(smtp_user, smtp_pass)
    return server


@router.post("/dispatch/smtp-test")
def test_smtp_connection(payload: dict, current_user: dict = Depends(get_current_user)):
    smtp_host = (payload.get("smtp_host") or os.environ.get("SMTP_HOST") or "").strip()
    smtp_port = int(payload.get("smtp_port") or os.environ.get("SMTP_PORT", 587))
    smtp_user = (payload.get("smtp_user") or os.environ.get("SMTP_USER") or "").strip()
    smtp_pass = payload.get("smtp_password") or os.environ.get("SMTP_PASSWORD") or ""

    if not smtp_host or not smtp_user or not smtp_pass:
        raise HTTPException(
            status_code=400,
            detail="SMTP Host, Sender Email/User, and App Password are required to test SMTP.",
        )

    try:
        server = _open_smtp_and_login(smtp_host, smtp_port, smtp_user, smtp_pass)
        server.quit()
        return {
            "status": "ok",
            "message": f"Authenticated cleanly with {smtp_host}:{smtp_port} as {smtp_user}.",
        }
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"SMTP connection failed: {str(e)}")


@router.post("/dispatch/email")
def dispatch_email(payload: dict, current_user: dict = Depends(get_current_user)):
    to_email = (payload.get("to_email") or "").strip()
    cc_email = (payload.get("cc_email") or "").strip()
    subject = payload.get("subject", "Invoice Dispatch")
    body = payload.get("body", "")
    invoice_id = (payload.get("invoice_id") or "").strip()
    selected_fmt = payload.get("selected_format") or "PDF"
    channel = (payload.get("dispatch_channel") or "auto").strip().lower()

    if not invoice_id:
        raise HTTPException(status_code=400, detail="invoice_id is required.")
    if not EMAIL_PATTERN.match(to_email):
        raise HTTPException(status_code=400, detail="A valid recipient email address (to_email) is required.")

    inv = _require_approved_invoice(current_user["id"], invoice_id)

    client_name = payload.get("client_name") or inv.get("client_name") or "Client"
    employee_name = payload.get("employee_name") or inv.get("employee_name") or inv.get("vendor_name") or "Resource"
    sender_email = (payload.get("sender_email") or current_user.get("email") or "billing@invoiceos.ai").strip()
    sender_name = (payload.get("sender_name") or current_user.get("name") or "InvoiceOS Billing").strip()
    currency = payload.get("currency") or inv.get("currency") or "AED"
    net_pay = float(payload.get("net_pay") if payload.get("net_pay") is not None else (inv.get("net_pay") or 0))
    working_days = float(payload.get("working_days") if payload.get("working_days") is not None else (inv.get("working_days") or 0))
    ot_hours = float(payload.get("overtime_hours") if payload.get("overtime_hours") is not None else (inv.get("overtime_hours") or 0))
    ot_amount = float(payload.get("ot_amount") if payload.get("ot_amount") is not None else (inv.get("ot_amount") or 0))
    inv_json = inv.get("invoice_json") if isinstance(inv.get("invoice_json"), dict) else {}
    line_items = payload.get("line_items") or inv_json.get("line_items") or []

    smtp_host = (payload.get("smtp_host") or os.environ.get("SMTP_HOST") or "").strip()
    smtp_port = int(payload.get("smtp_port") or os.environ.get("SMTP_PORT", 587))
    smtp_user = (payload.get("smtp_user") or os.environ.get("SMTP_USER") or "").strip()
    smtp_pass = payload.get("smtp_password") or os.environ.get("SMTP_PASSWORD") or ""

    has_smtp = bool(smtp_host and smtp_user and smtp_pass) and channel not in ("gmail", "outlook", "app")

    pdf_bytes, _ = ensure_invoice_pdf(
        invoice_id, client_name, employee_name, net_pay, currency, working_days, ot_hours, ot_amount
    )
    csv_bytes = _build_csv_bytes(invoice_id, client_name, currency, net_pay, line_items)
    erp_bytes = json.dumps(_build_erp_payload(inv, payload), indent=2).encode("utf-8")
    draft_bytes = f"Subject: {subject}\nTo: {to_email}\nCC: {cc_email}\n\n{body}\n".encode("utf-8")

    attached_files = []
    msg = EmailMessage()
    msg["Subject"] = subject
    from_addr = smtp_user if has_smtp else sender_email
    msg["From"] = f"{sender_name} <{from_addr}>"
    if has_smtp and sender_email and sender_email.lower() != smtp_user.lower():
        msg["Reply-To"] = sender_email
    msg["To"] = to_email
    if cc_email:
        msg["Cc"] = cc_email
    msg["Date"] = datetime.datetime.now(datetime.timezone.utc).strftime("%a, %d %b %Y %H:%M:%S %z")
    msg["Message-ID"] = f"<{invoice_id}.{int(datetime.datetime.now().timestamp())}@invoiceos.ai>"
    msg.set_content(body)

    if selected_fmt == "Excel":
        msg.add_attachment(csv_bytes, maintype="text", subtype="csv", filename=f"Timesheet_Ledger_{invoice_id}.csv")
        attached_files.append(f"Timesheet_Ledger_{invoice_id}.csv")
        msg.add_attachment(pdf_bytes, maintype="application", subtype="pdf", filename=f"{invoice_id}_TaxInvoice.pdf")
        attached_files.append(f"{invoice_id}_TaxInvoice.pdf")
    elif selected_fmt == "ERP Format":
        msg.add_attachment(erp_bytes, maintype="application", subtype="json", filename=f"{invoice_id}_ERP_Payload.json")
        attached_files.append(f"{invoice_id}_ERP_Payload.json")
        msg.add_attachment(pdf_bytes, maintype="application", subtype="pdf", filename=f"{invoice_id}_TaxInvoice.pdf")
        attached_files.append(f"{invoice_id}_TaxInvoice.pdf")
    elif selected_fmt == "Email Draft":
        msg.add_attachment(draft_bytes, maintype="text", subtype="plain", filename=f"{invoice_id}_EmailDraft.txt")
        attached_files.append(f"{invoice_id}_EmailDraft.txt")
        msg.add_attachment(pdf_bytes, maintype="application", subtype="pdf", filename=f"{invoice_id}_TaxInvoice.pdf")
        attached_files.append(f"{invoice_id}_TaxInvoice.pdf")
    else:
        msg.add_attachment(pdf_bytes, maintype="application", subtype="pdf", filename=f"{invoice_id}_TaxInvoice.pdf")
        attached_files.append(f"{invoice_id}_TaxInvoice.pdf")
        msg.add_attachment(csv_bytes, maintype="text", subtype="csv", filename=f"Timesheet_Ledger_{invoice_id}.csv")
        attached_files.append(f"Timesheet_Ledger_{invoice_id}.csv")

    now_iso = datetime.datetime.now(datetime.timezone.utc).isoformat()

    if has_smtp:
        try:
            server = _open_smtp_and_login(smtp_host, smtp_port, smtp_user, smtp_pass)
            recipients = [to_email]
            if cc_email:
                recipients.extend([e.strip() for e in cc_email.split(",") if e.strip()])
            server.send_message(msg, to_addrs=recipients)
            server.quit()
        except Exception as e:
            err_msg = str(e)
            merge_invoice_dispatch(
                current_user["id"],
                invoice_id,
                "email",
                {
                    "status": "failed",
                    "mode": "smtp",
                    "to": to_email,
                    "cc": cc_email,
                    "error": err_msg,
                    "timestamp": now_iso,
                },
                recipient_email=to_email,
                selected_format=selected_fmt,
            )
            record_user_activity(
                current_user["id"],
                f"SMTP delivery failed for {invoice_id} to {to_email}: {err_msg}",
                "rose",
            )
            raise HTTPException(status_code=502, detail=f"SMTP delivery failed: {err_msg}")

        email_receipt = {
            "status": "sent",
            "mode": "smtp",
            "to": to_email,
            "cc": cc_email,
            "message_id": msg["Message-ID"],
            "sent_via": f"live-smtp ({smtp_host}:{smtp_port})",
            "attachments": attached_files,
            "timestamp": now_iso,
        }
        dispatch_state = merge_invoice_dispatch(
            current_user["id"],
            invoice_id,
            "email",
            email_receipt,
            status="Dispatched",
            recipient_email=to_email,
            selected_format=selected_fmt,
        )
        record_user_activity(
            current_user["id"],
            f"Sent {invoice_id} via SMTP to {to_email} ({', '.join(attached_files)}).",
            "emerald",
        )
        return {
            "status": "sent",
            "delivery_mode": "smtp",
            "delivery_status": f"Transmitted to {to_email} via SMTP ({smtp_host}:{smtp_port})",
            "message_id": msg["Message-ID"],
            "invoice_id": invoice_id,
            "recipient": to_email,
            "cc": cc_email,
            "attachments": attached_files,
            "timestamp": now_iso,
            "dispatch": dispatch_state,
        }

    # Webmail / Mail Client Handover (Gmail / Outlook / Default Mail App)
    provider = channel if channel in ("gmail", "outlook", "app") else "gmail"
    email_receipt = {
        "status": "handover_pending",
        "mode": provider,
        "to": to_email,
        "cc": cc_email,
        "message_id": msg["Message-ID"],
        "sent_via": f"webmail-handover ({provider})",
        "attachments": attached_files,
        "timestamp": now_iso,
    }
    dispatch_state = merge_invoice_dispatch(
        current_user["id"],
        invoice_id,
        "email",
        email_receipt,
        recipient_email=to_email,
        selected_format=selected_fmt,
    )
    record_user_activity(
        current_user["id"],
        f"Opened {provider} draft & downloaded {selected_fmt} for {invoice_id} ({to_email}).",
        "sky",
    )
    return {
        "status": "handover_ready",
        "delivery_mode": "webmail-handover",
        "provider": provider,
        "delivery_status": f"Opened {provider} compose draft & prepared {selected_fmt} attachment. Click Send in {provider}, then confirm below.",
        "message_id": msg["Message-ID"],
        "invoice_id": invoice_id,
        "recipient": to_email,
        "cc": cc_email,
        "attachments": attached_files,
        "timestamp": now_iso,
        "dispatch": dispatch_state,
    }


@router.post("/dispatch/email/confirm")
def confirm_webmail_sent(payload: dict, current_user: dict = Depends(get_current_user)):
    invoice_id = (payload.get("invoice_id") or "").strip()
    to_email = (payload.get("to_email") or "").strip()
    provider = (payload.get("provider") or "webmail").strip()
    if not invoice_id:
        raise HTTPException(status_code=400, detail="invoice_id is required.")

    inv = _require_approved_invoice(current_user["id"], invoice_id)
    now_iso = datetime.datetime.now(datetime.timezone.utc).isoformat()
    existing_email = (inv.get("dispatch_json") or {}).get("email") if isinstance(inv.get("dispatch_json"), dict) else {}
    target_email = to_email or (existing_email or {}).get("to") or inv.get("recipient_email") or ""

    receipt = {
        **(existing_email or {}),
        "status": "sent",
        "mode": (existing_email or {}).get("mode") or provider,
        "to": target_email,
        "confirmed_at": now_iso,
        "timestamp": now_iso,
        "sent_via": f"confirmed-webmail ({provider})",
    }
    dispatch_state = merge_invoice_dispatch(
        current_user["id"],
        invoice_id,
        "email",
        receipt,
        status="Dispatched",
        recipient_email=target_email or None,
    )
    record_user_activity(
        current_user["id"],
        f"Confirmed {invoice_id} sent via {provider} to {target_email}.",
        "emerald",
    )
    return {
        "status": "sent",
        "delivery_mode": "confirmed-webmail",
        "invoice_id": invoice_id,
        "timestamp": now_iso,
        "dispatch": dispatch_state,
    }


@router.post("/dispatch/portal")
def dispatch_to_portal(payload: dict, current_user: dict = Depends(get_current_user)):
    invoice_id = (payload.get("invoice_id") or "").strip()
    if not invoice_id:
        raise HTTPException(status_code=400, detail="invoice_id is required.")

    inv = _require_approved_invoice(current_user["id"], invoice_id)
    now_iso = datetime.datetime.now(datetime.timezone.utc).isoformat()
    client_name = payload.get("client_name") or inv.get("client_name") or "Client"
    selected_fmt = payload.get("selected_format") or inv.get("selected_format") or "PDF"

    ensure_invoice_pdf(
        invoice_id,
        client_name,
        inv.get("employee_name") or inv.get("vendor_name") or "Resource",
        float(inv.get("net_pay") or 0),
        inv.get("currency") or "AED",
        float(inv.get("working_days") or 0),
        float(inv.get("overtime_hours") or 0),
        float(inv.get("ot_amount") or 0),
    )

    portal_receipt = {
        "published": True,
        "published_at": now_iso,
        "client_name": client_name,
        "format": selected_fmt,
        "pdf_url": f"/generated_invoices/{invoice_id}.pdf",
    }
    dispatch_state = merge_invoice_dispatch(
        current_user["id"],
        invoice_id,
        "portal",
        portal_receipt,
        status="Dispatched",
        selected_format=selected_fmt,
    )
    record_user_activity(
        current_user["id"],
        f"Published {invoice_id} to Client Portal for {client_name}.",
        "violet",
    )
    return {
        "status": "published",
        "invoice_id": invoice_id,
        "portal": portal_receipt,
        "dispatch": dispatch_state,
    }


@router.post("/dispatch/erp")
def dispatch_to_erp(payload: dict, current_user: dict = Depends(get_current_user)):
    invoice_id = (payload.get("invoice_id") or "").strip()
    webhook_url = (payload.get("erp_webhook_url") or "").strip()
    if not invoice_id:
        raise HTTPException(status_code=400, detail="invoice_id is required.")

    inv = _require_approved_invoice(current_user["id"], invoice_id)
    erp_payload = _build_erp_payload(inv, payload)

    os.makedirs("generated_invoices", exist_ok=True)
    safe_id = re.sub(r"[^A-Za-z0-9\-_]", "", invoice_id) or "INV"
    erp_file = f"generated_invoices/{safe_id}_ERP_Payload.json"
    with open(erp_file, "w", encoding="utf-8") as f:
        json.dump(erp_payload, f, indent=2)

    now_iso = datetime.datetime.now(datetime.timezone.utc).isoformat()
    ref_id = f"EDI-{safe_id}-{uuid.uuid4().hex[:6].upper()}"
    delivery_mode = "edi-file-staged"
    webhook_status = "Local EDI 810 JSON generated & staged"

    if webhook_url:
        if not webhook_url.startswith(("http://", "https://")):
            raise HTTPException(status_code=400, detail="ERP webhook URL must start with http:// or https://")
        req = urllib.request.Request(
            webhook_url,
            data=json.dumps(erp_payload).encode("utf-8"),
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        try:
            with urllib.request.urlopen(req, timeout=10) as resp:
                code = resp.getcode()
                delivery_mode = "erp-webhook"
                webhook_status = f"HTTP {code} OK • Posted to ERP endpoint"
        except urllib.error.HTTPError as e:
            record_user_activity(
                current_user["id"],
                f"ERP webhook push failed for {invoice_id}: HTTP {e.code}",
                "rose",
            )
            raise HTTPException(status_code=502, detail=f"ERP endpoint returned HTTP {e.code}: {e.reason}")
        except Exception as e:
            record_user_activity(
                current_user["id"],
                f"ERP webhook connection failed for {invoice_id}: {str(e)}",
                "rose",
            )
            raise HTTPException(status_code=502, detail=f"ERP endpoint unreachable: {str(e)}")

    erp_receipt = {
        "synced": True,
        "synced_at": now_iso,
        "reference_id": ref_id,
        "mode": delivery_mode,
        "webhook_status": webhook_status,
        "payload_url": f"/generated_invoices/{safe_id}_ERP_Payload.json",
    }
    dispatch_state = merge_invoice_dispatch(
        current_user["id"],
        invoice_id,
        "erp",
        erp_receipt,
        status="Dispatched",
    )
    record_user_activity(
        current_user["id"],
        f"ERP EDI 810 synced for {invoice_id} ({ref_id} — {webhook_status}).",
        "violet",
    )
    return {
        "status": "synced",
        "invoice_id": invoice_id,
        "erp": erp_receipt,
        "dispatch": dispatch_state,
    }
