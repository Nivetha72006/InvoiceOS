from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from typing import Optional

from app.api.routes.auth import get_current_user
from app.database.queries import (
    clear_invoices_for_user,
    delete_invoice_for_user,
    list_invoices_for_user,
    record_user_activity,
    update_invoice_record,
)

router = APIRouter(prefix="/invoices", tags=["Invoices"])


class InvoicePatchRequest(BaseModel):
    status: Optional[str] = None
    approval_decision: Optional[str] = None
    recipient_email: Optional[str] = None
    selected_format: Optional[str] = None
    approval_json: Optional[dict] = None


@router.get("")
def list_invoices(current_user: dict = Depends(get_current_user)):
    return {"invoices": list_invoices_for_user(current_user["id"])}


@router.patch("/{invoice_id}")
def patch_invoice(invoice_id: str, payload: InvoicePatchRequest, current_user: dict = Depends(get_current_user)):
    updates = {k: v for k, v in payload.model_dump().items() if v is not None}
    ok = update_invoice_record(current_user["id"], invoice_id, updates)
    if not ok:
        raise HTTPException(status_code=404, detail=f"Invoice '{invoice_id}' not found for your account.")
    if payload.approval_decision in ("approved", "rejected"):
        actor = current_user.get("name") or current_user["email"]
        tone = "emerald" if payload.approval_decision == "approved" else "rose"
        record_user_activity(
            current_user["id"],
            f"Invoice {invoice_id} {payload.approval_decision} by {actor}.",
            tone,
        )
    return {"status": "updated", "invoice_id": invoice_id}


@router.delete("/{invoice_id}")
def delete_invoice(invoice_id: str, current_user: dict = Depends(get_current_user)):
    ok = delete_invoice_for_user(current_user["id"], invoice_id)
    if not ok:
        raise HTTPException(status_code=404, detail=f"Invoice '{invoice_id}' not found.")
    record_user_activity(
        current_user["id"],
        f"Invoice {invoice_id} removed from database records.",
        "rose",
    )
    return {"status": "deleted", "invoice_id": invoice_id}


@router.delete("")
def clear_invoices(current_user: dict = Depends(get_current_user)):
    count = clear_invoices_for_user(current_user["id"])
    record_user_activity(
        current_user["id"],
        f"Cleared {count} stored invoice record(s) for {current_user['email']}.",
        "amber",
    )
    return {"status": "cleared", "deleted_count": count}
