from fastapi import APIRouter, Depends

from app.api.routes.auth import get_current_user
from app.database.queries import get_user_analytics, list_invoices_for_user

router = APIRouter()


@router.post("/assistant")
def assistant(payload: dict, current_user: dict = Depends(get_current_user)):
    query = (payload.get("query") or "").strip()
    active_invoice_id = payload.get("invoice_id")
    q = query.lower()

    invoices = list_invoices_for_user(current_user["id"])
    stats = get_user_analytics(current_user["id"])

    if not invoices:
        return {
            "answer": (
                f"No processed invoices are stored yet for {current_user['email']}. "
                f"Upload a valid PDF, Excel/CSV, or scanned invoice/timesheet in the Agent Pipeline first."
            ),
            "grounded": True,
        }

    target = None
    if active_invoice_id:
        target = next((inv for inv in invoices if inv["id"].lower() == str(active_invoice_id).lower()), None)
    if target is None:
        # Check if query mentions a specific invoice ID
        for inv in invoices:
            if inv["id"].lower() in q:
                target = inv
                break
    if target is None:
        target = invoices[0]

    extracted = target.get("extracted_json") or {}
    validation = target.get("validation_json") or {}
    fraud = target.get("fraud_json") or {}
    reasoning = target.get("reasoning_json") or {}

    party = target.get("employee_name") or target.get("vendor_name") or "Primary Entity"
    client = target.get("client_name") or "Unspecified Client"
    currency = target.get("currency") or "AED"
    amount = float(target.get("net_pay") or 0)

    if any(w in q for w in ("fraud", "risk", "flag", "duplicate", "anomal")):
        flags = fraud.get("flags") or []
        flag_text = "; ".join(flags) if flags else "No fraud flags triggered."
        answer = (
            f"Fraud Analysis for {target['id']} ({party} / {client}):\n"
            f"- Risk Level: {fraud.get('fraud_risk', 'LOW')} (Score: {fraud.get('risk_score', 0)}/100)\n"
            f"- Findings: {flag_text}"
        )
    elif any(w in q for w in ("valid", "check", "error", "issue", "math")):
        issues = validation.get("issues") or []
        warnings = validation.get("warnings") or []
        answer = (
            f"Validation Results for {target['id']}:\n"
            f"- Status: {validation.get('status', 'unknown').upper()} (Confidence: {validation.get('confidence', 0)}%)\n"
            f"- Checks Passed: {validation.get('passed_count', 0)} of {validation.get('total_checks', 0)}\n"
            f"- Issues: {'; '.join(issues) if issues else 'None'}\n"
            f"- Warnings: {'; '.join(warnings) if warnings else 'None'}"
        )
    elif any(w in q for w in ("summary", "total", "revenue", "stats", "analytics", "count")):
        answer = (
            f"Account Summary for {current_user['name']} ({current_user['email']}):\n"
            f"- Stored Invoices: {stats['total_invoices']} ({stats['dispatched']} Dispatched, {stats['pending']} Pending)\n"
            f"- Total Verified Revenue: {stats['revenue']}\n"
            f"- Average Trust Score: {stats['ai_accuracy']}\n"
            f"- Active Fraud Alerts: {stats['fraud_alerts']}\n"
            f"- Rejected Non-Invoice Uploads: {stats['rejected_uploads']}\n"
            f"- Avg Pipeline Processing Time: {stats['processing_time']}"
        )
    elif any(w in q for w in ("dispatch", "mail", "email", "format", "status", "approv")):
        answer = (
            f"Dispatch & Approval Status for {target['id']}:\n"
            f"- Workflow Status: {target.get('status')}\n"
            f"- Approval Decision: {target.get('approval_decision')}\n"
            f"- Selected Format: {target.get('selected_format', 'PDF')}\n"
            f"- Recipient Email: {target.get('recipient_email') or 'Not specified yet'}"
        )
    else:
        answer = (
            f"Latest Invoice {target['id']} ({party} -> {client}):\n"
            f"- Period/Date: {target.get('period') or 'N/A'}\n"
            f"- Total Payable: {currency} {amount:,.2f}\n"
            f"- Reasoning Summary: {reasoning.get('summary') or 'Processed via multi-agent pipeline.'}\n"
            f"- Validation: {validation.get('status', 'N/A')} | Fraud Risk: {fraud.get('fraud_risk', 'LOW')} ({fraud.get('risk_score', 0)}/100)"
        )

    return {"answer": answer, "invoice_id": target["id"], "grounded": True}