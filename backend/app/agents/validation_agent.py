from app.database.queries import find_duplicate_invoices


def run_validation_agent(payload: dict) -> dict:
    data = payload.get("extracted_json") or payload
    user_id = payload.get("user_id")
    file_hash = payload.get("file_hash")

    issues = []
    warnings = []
    checks = []

    emp_name = data.get("employee_name")
    emp_id = data.get("employee_id")
    vendor_name = data.get("vendor_name")
    client_name = data.get("client_name")
    inv_no = data.get("invoice_number")
    period = data.get("month") or data.get("invoice_date")
    currency = data.get("currency") or "AED"
    net_pay = data.get("net_pay")
    subtotal = data.get("subtotal")
    tax_amount = data.get("tax_amount")
    ot_amount = data.get("ot_amount")
    working_days = data.get("working_days")
    total_hours = data.get("total_hours")
    overtime_hours = data.get("overtime_hours")
    line_items = data.get("line_items") or []

    # 1. Party / Entity check
    primary_party = emp_name or vendor_name
    if primary_party or client_name:
        detail_parts = []
        if primary_party:
            detail_parts.append(primary_party)
        if client_name:
            detail_parts.append(f"Client: {client_name}")
        checks.append({
            "key": "entity_check",
            "label": "Entity / Party Identification",
            "status": "Passed",
            "tone": "emerald",
            "detail": " | ".join(detail_parts),
        })
    else:
        msg = "Missing employee, vendor, and client identification."
        issues.append(msg)
        checks.append({
            "key": "entity_check",
            "label": "Entity / Party Identification",
            "status": "Failed",
            "tone": "rose",
            "detail": msg,
        })

    # 2. Reference ID check
    ref_id = inv_no or emp_id
    if ref_id:
        checks.append({
            "key": "reference_id",
            "label": "Invoice / Employee Reference ID",
            "status": "Passed",
            "tone": "emerald",
            "detail": f"Verified ID: {ref_id}",
        })
    else:
        msg = "No explicit Invoice Number or Employee ID found in document."
        warnings.append(msg)
        checks.append({
            "key": "reference_id",
            "label": "Invoice / Employee Reference ID",
            "status": "Warning",
            "tone": "amber",
            "detail": msg,
        })

    # 3. Billing Period / Date check
    if period:
        checks.append({
            "key": "period_check",
            "label": "Billing Period / Invoice Date",
            "status": "Passed",
            "tone": "emerald",
            "detail": str(period),
        })
    else:
        msg = "Invoice date or billing period was not explicitly found."
        warnings.append(msg)
        checks.append({
            "key": "period_check",
            "label": "Billing Period / Invoice Date",
            "status": "Warning",
            "tone": "amber",
            "detail": msg,
        })

    # 4. Financial Total / Hours Presence & Non-negativity
    if net_pay is not None and net_pay > 0:
        checks.append({
            "key": "amount_check",
            "label": "Payable Amount / Total Due",
            "status": "Passed",
            "tone": "emerald",
            "detail": f"{currency} {net_pay:,.2f}",
        })
    elif total_hours is not None and total_hours > 0:
        checks.append({
            "key": "amount_check",
            "label": "Billable Hours Verified",
            "status": "Passed",
            "tone": "emerald",
            "detail": f"{total_hours} hrs (no monetary total stated)",
        })
    else:
        msg = "Total payable amount is missing or zero."
        issues.append(msg)
        checks.append({
            "key": "amount_check",
            "label": "Payable Amount / Total Due",
            "status": "Failed",
            "tone": "rose",
            "detail": msg,
        })

    # 5. Arithmetic Reconciliation
    math_checked = False
    if line_items and net_pay is not None:
        items_sum = round(sum(float(i.get("amount") or 0) for i in line_items), 2)
        expected = round(items_sum + float(tax_amount or 0), 2)
        diff = round(abs(expected - float(net_pay)), 2)
        math_checked = True
        if diff <= 1.0:
            checks.append({
                "key": "math_reconcile",
                "label": "Arithmetic Reconciliation",
                "status": "Passed",
                "tone": "emerald",
                "detail": f"{len(line_items)} line items + tax = {currency} {expected:,.2f} (matches total)",
            })
        else:
            msg = f"Arithmetic mismatch: line items + tax ({currency} {expected:,.2f}) != total ({currency} {net_pay:,.2f}, diff {currency} {diff:,.2f})."
            issues.append(msg)
            checks.append({
                "key": "math_reconcile",
                "label": "Arithmetic Reconciliation",
                "status": "Failed",
                "tone": "rose",
                "detail": msg,
            })
    elif subtotal is not None and net_pay is not None:
        expected = round(float(subtotal) + float(tax_amount or 0) + float(ot_amount or 0), 2)
        diff = round(abs(expected - float(net_pay)), 2)
        math_checked = True
        if diff <= 1.0:
            checks.append({
                "key": "math_reconcile",
                "label": "Arithmetic Reconciliation",
                "status": "Passed",
                "tone": "emerald",
                "detail": f"Subtotal + adjustments = {currency} {expected:,.2f} (matches total)",
            })
        else:
            msg = f"Subtotal + tax/OT ({currency} {expected:,.2f}) differs from total ({currency} {net_pay:,.2f})."
            issues.append(msg)
            checks.append({
                "key": "math_reconcile",
                "label": "Arithmetic Reconciliation",
                "status": "Failed",
                "tone": "rose",
                "detail": msg,
            })

    if not math_checked:
        checks.append({
            "key": "math_reconcile",
            "label": "Arithmetic Reconciliation",
            "status": "Passed",
            "tone": "slate",
            "detail": f"Single declared total ({currency} {net_pay:,.2f})" if net_pay is not None else "Hours-only document",
        })

    # 6. Working Days & Overtime Policy Check (only when present in document)
    if working_days is not None or overtime_hours is not None:
        wd = float(working_days) if working_days is not None else 0.0
        ot = float(overtime_hours) if overtime_hours is not None else 0.0
        if wd > 31 or wd < 0:
            msg = f"Invalid working days ({wd}) outside calendar range 0-31."
            issues.append(msg)
            checks.append({"key": "time_policy", "label": "Working Days & OT Policy", "status": "Failed", "tone": "rose", "detail": msg})
        elif wd > 26:
            msg = f"Working days ({wd:g}) exceed standard 26-day monthly threshold."
            issues.append(msg)
            checks.append({"key": "time_policy", "label": "Working Days & OT Policy", "status": "Failed", "tone": "rose", "detail": msg})
        elif ot > 20:
            msg = f"Overtime hours ({ot:g} hrs) exceed 20-hour auto-approval limit."
            issues.append(msg)
            checks.append({"key": "time_policy", "label": "Working Days & OT Policy", "status": "Failed", "tone": "rose", "detail": msg})
        else:
            checks.append({
                "key": "time_policy",
                "label": "Working Days & OT Policy",
                "status": "Passed",
                "tone": "emerald",
                "detail": f"{wd:g} working days, {ot:g} hrs OT (within policy)",
            })

    # 7. Database Duplicate Check
    duplicates = []
    if user_id:
        duplicates = find_duplicate_invoices(
            user_id=user_id,
            invoice_id=inv_no,
            file_hash=file_hash,
            entity_name=primary_party,
            period=period,
            net_pay=net_pay,
        )

    if duplicates:
        first_dup = duplicates[0]
        msg = f"Duplicate detected: matches existing record {first_dup['id']} ({first_dup['match_reason']})."
        issues.append(msg)
        checks.append({
            "key": "duplicate_check",
            "label": "Duplicate Submission Check",
            "status": "Failed",
            "tone": "rose",
            "detail": msg,
        })
    else:
        checks.append({
            "key": "duplicate_check",
            "label": "Duplicate Submission Check",
            "status": "Passed",
            "tone": "emerald",
            "detail": "No duplicate invoice ID, file hash, or claim in account records",
        })

    passed_count = sum(1 for c in checks if c["status"] == "Passed")
    confidence = round((passed_count / len(checks)) * 100, 1) if checks else 0.0
    status = "passed" if not issues else "needs_review"

    return {
        "agent": "Validation Agent",
        "status": status,
        "checks": checks,
        "issues": issues,
        "warnings": warnings,
        "passed_count": passed_count,
        "total_checks": len(checks),
        "confidence": confidence,
    }