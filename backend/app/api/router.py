import time
from fastapi import APIRouter, Depends, HTTPException

from app.api.routes.upload import router as upload_router
from app.api.routes.intake import router as intake_router
from app.api.routes.validation import router as validation_router
from app.api.routes.reasoning import router as reasoning_router
from app.api.routes.autoresolve import router as autoresolve_router
from app.api.routes.fraud import router as fraud_router
from app.api.routes.invoice import router as invoice_router
from app.api.routes.approval import router as approval_router
from app.api.routes.analytics import router as analytics_router
from app.api.routes.assistant import router as assistant_router
from app.api.routes.auth import get_current_user, router as auth_router
from app.api.routes.dispatch import router as dispatch_router
from app.api.routes.invoices_crud import router as invoices_crud_router

from app.agents.intake_agent import run_intake_agent
from app.agents.validation_agent import run_validation_agent
from app.agents.reasoning_agent import run_reasoning_agent
from app.agents.autoresolve_agent import run_autoresolve_agent
from app.agents.fraud_agent import run_fraud_agent
from app.agents.invoice_agent import run_invoice_agent
from app.agents.approval_agent import run_approval_agent
from app.database.queries import record_user_activity, save_invoice_record, save_pipeline_run

router = APIRouter()

router.include_router(upload_router)
router.include_router(intake_router)
router.include_router(validation_router)
router.include_router(reasoning_router)
router.include_router(autoresolve_router)
router.include_router(fraud_router)
router.include_router(invoice_router)
router.include_router(approval_router)
router.include_router(analytics_router)
router.include_router(assistant_router)
router.include_router(auth_router)
router.include_router(dispatch_router)
router.include_router(invoices_crud_router)


@router.post("/process")
def process(payload: dict, current_user: dict = Depends(get_current_user)):
    timings = {}
    t_total_start = time.perf_counter()

    # 1. Intake Agent + Strict Document Validation Gate
    t0 = time.perf_counter()
    intake_result = run_intake_agent(payload)
    timings["Intake"] = round((time.perf_counter() - t0) * 1000, 2)

    if not intake_result.get("is_valid_document"):
        total_ms = round((time.perf_counter() - t_total_start) * 1000, 2)
        reason = intake_result.get("rejection_reason") or "Uploaded file is not a valid invoice or timesheet document."
        fname = payload.get("filename") or "document"
        save_pipeline_run(
            user_id=current_user["id"],
            filename=fname,
            file_hash=intake_result.get("file_hash"),
            is_valid=False,
            rejection_reason=reason,
            stage_timings=timings,
            total_ms=total_ms,
        )
        record_user_activity(current_user["id"], f"Rejected '{fname}': {reason}", "rose")
        raise HTTPException(
            status_code=422,
            detail={
                "message": reason,
                "document_type": intake_result.get("document_type"),
                "matched_keywords": intake_result.get("matched_keywords", []),
                "raw_preview": intake_result.get("raw_text", ""),
            },
        )

    extracted_json = intake_result.get("extracted_json") or {}
    file_hash = intake_result.get("file_hash")

    # 2. Validation Agent
    t0 = time.perf_counter()
    validation_result = run_validation_agent({
        "extracted_json": extracted_json,
        "user_id": current_user["id"],
        "file_hash": file_hash,
    })
    timings["Validation"] = round((time.perf_counter() - t0) * 1000, 2)

    # 3. Auto Resolve Agent
    t0 = time.perf_counter()
    autoresolve_result = run_autoresolve_agent({
        "extracted_json": extracted_json,
        "issues": validation_result.get("issues", []),
        "warnings": validation_result.get("warnings", []),
    })
    timings["AutoResolve"] = round((time.perf_counter() - t0) * 1000, 2)

    # 4. Fraud Detection Agent
    t0 = time.perf_counter()
    fraud_result = run_fraud_agent({
        "extracted_json": extracted_json,
        "user_id": current_user["id"],
        "file_hash": file_hash,
        "validation": validation_result,
    })
    timings["Fraud"] = round((time.perf_counter() - t0) * 1000, 2)

    # 5. Reasoning Agent
    t0 = time.perf_counter()
    reasoning_result = run_reasoning_agent({
        "extracted_json": extracted_json,
        "validation": validation_result,
        "fraud": fraud_result,
        "autoresolve": autoresolve_result,
    })
    timings["Reasoning"] = round((time.perf_counter() - t0) * 1000, 2)

    # 6. Invoice Generator Agent
    t0 = time.perf_counter()
    invoice_result = run_invoice_agent({"extracted_json": extracted_json})
    timings["Invoice"] = round((time.perf_counter() - t0) * 1000, 2)

    # 7. Approval Agent (AI recommendation + explicit human approval gate)
    t0 = time.perf_counter()
    approval_result = run_approval_agent({
        "trust_score": reasoning_result.get("trust_score", 0),
        "fraud_risk": fraud_result.get("fraud_risk", "LOW"),
        "has_issues": len(validation_result.get("issues", [])) > 0,
    })
    timings["Approval"] = round((time.perf_counter() - t0) * 1000, 2)

    total_ms = round((time.perf_counter() - t_total_start) * 1000, 2)

    workflow = {
        "intake": intake_result,
        "validation": validation_result,
        "reasoning": reasoning_result,
        "autoresolve": autoresolve_result,
        "fraud": fraud_result,
        "invoice": invoice_result,
        "approval": approval_result,
    }

    save_pipeline_run(
        user_id=current_user["id"],
        filename=payload.get("filename") or "",
        file_hash=file_hash,
        is_valid=True,
        rejection_reason=None,
        stage_timings=timings,
        total_ms=total_ms,
        trust_score=reasoning_result.get("trust_score", 0),
        fraud_risk=fraud_result.get("fraud_risk"),
    )

    saved = save_invoice_record(
        current_user["id"],
        workflow,
        {
            "filename": payload.get("filename"),
            "file_hash": file_hash,
            "status": "Processed",
            "processing_ms": total_ms,
        },
    )

    inv_id = saved.get("id") or invoice_result.get("invoice_id") or extracted_json.get("invoice_number") or "Invoice"
    party = extracted_json.get("employee_name") or extracted_json.get("vendor_name") or extracted_json.get("client_name") or "Document"
    curr = extracted_json.get("currency") or "AED"
    amt_val = float(extracted_json.get("net_pay") or 0)
    amt_str = f"{amt_val:,.0f}" if amt_val.is_integer() else f"{amt_val:,.2f}"
    record_user_activity(
        current_user["id"],
        f"Extracted & analyzed {inv_id} ({party}) — {curr} {amt_str}",
        "emerald",
    )

    return {
        "status": "completed",
        "total_ms": total_ms,
        "stage_timings": timings,
        "workflow": workflow,
    }