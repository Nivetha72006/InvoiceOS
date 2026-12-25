from app.database.queries import find_duplicate_invoices, get_historical_amounts_for_entity


def run_fraud_agent(payload: dict) -> dict:
    data = payload.get("extracted_json") or payload
    user_id = payload.get("user_id")
    file_hash = payload.get("file_hash")
    validation = payload.get("validation") or {}

    flags = []
    checks = []
    score = 0

    emp_name = data.get("employee_name")
    vendor_name = data.get("vendor_name")
    inv_no = data.get("invoice_number")
    emp_id = data.get("employee_id")
    period = data.get("month") or data.get("invoice_date")
    net_pay = data.get("net_pay")
    currency = data.get("currency") or "AED"
    working_days = data.get("working_days")
    total_hours = data.get("total_hours")
    overtime_hours = data.get("overtime_hours")

    primary_party = emp_name or vendor_name

    # 1. Duplicate Claim / File Hash / Invoice ID Screen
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
        dup = duplicates[0]
        flag_msg = f"Duplicate Claim: matches {dup['id']} ({dup['match_reason']})"
        flags.append(flag_msg)
        score += 45
        checks.append({
            "label": "Duplicate Claims & File Hash",
            "value": f"Match Found ({dup['id']})",
            "tone": "rose",
        })
    else:
        checks.append({
            "label": "Duplicate Claims & File Hash",
            "value": "None found",
            "tone": "emerald",
        })

    # 2. Impossible Hours / Working Days Screen
    time_anomalies = []
    if working_days is not None and float(working_days) > 31:
        time_anomalies.append(f"{working_days:g} working days exceeds calendar month")
        score += 40
    elif working_days is not None and float(working_days) > 27:
        time_anomalies.append(f"{working_days:g} working days unusually high")
        score += 20

    if total_hours is not None and working_days is not None and float(working_days) > 0:
        if float(total_hours) > float(working_days) * 16:
            time_anomalies.append(f"{total_hours:g} hrs across {working_days:g} days (>16h/day)")
            score += 35

    if overtime_hours is not None and float(overtime_hours) > 40:
        time_anomalies.append(f"Excessive overtime ({overtime_hours:g} hrs)")
        score += 25

    if time_anomalies:
        msg = "; ".join(time_anomalies)
        flags.append(f"Impossible Hours / Time Anomaly: {msg}")
        checks.append({"label": "Impossible Hours / Days", "value": msg, "tone": "rose"})
    else:
        checks.append({
            "label": "Impossible Hours / Days",
            "value": "Within physical limits" if (working_days is not None or total_hours is not None) else "Not applicable (invoice)",
            "tone": "emerald",
        })

    # 3. Arithmetic Tampering / Validation Mismatch Check
    val_issues = validation.get("issues") or []
    math_issues = [i for i in val_issues if "mismatch" in i.lower() or "differs" in i.lower()]
    if math_issues:
        flags.append("Arithmetic Tampering Risk: " + math_issues[0])
        score += 30
        checks.append({"label": "Line-Item / Total Integrity", "value": "Mismatch detected", "tone": "rose"})
    else:
        checks.append({"label": "Line-Item / Total Integrity", "value": "Verified", "tone": "emerald"})

    # 4. Traceable Identity / Ghost Entity Check
    if not inv_no and not emp_id:
        flags.append("Missing traceable Invoice Number or Employee ID")
        score += 15
        checks.append({"label": "Identity & Traceability Check", "value": "Missing ID reference", "tone": "amber"})
    else:
        checks.append({
            "label": "Identity & Traceability Check",
            "value": f"Verified ({inv_no or emp_id})",
            "tone": "emerald",
        })

    # 5. Historical Outlier Spike Check (SQLite)
    hist_amounts = get_historical_amounts_for_entity(user_id, primary_party) if user_id else []
    if len(hist_amounts) >= 2 and net_pay is not None:
        avg_hist = sum(hist_amounts) / len(hist_amounts)
        if avg_hist > 0 and float(net_pay) > avg_hist * 2.0:
            spike_msg = f"{currency} {net_pay:,.2f} is {net_pay / avg_hist:.1f}x historical avg ({currency} {avg_hist:,.2f})"
            flags.append(f"Historical Amount Outlier: {spike_msg}")
            score += 25
            checks.append({"label": "Historical Outlier Check", "value": spike_msg, "tone": "amber"})
        else:
            checks.append({"label": "Historical Outlier Check", "value": f"Consistent with {len(hist_amounts)} prior records", "tone": "emerald"})
    else:
        checks.append({"label": "Historical Outlier Check", "value": "Baseline established (first/early record)", "tone": "slate"})

    risk_score = min(100, max(0, score))
    risk = "LOW" if risk_score < 30 else "MEDIUM" if risk_score < 60 else "HIGH"
    confidence = 96 if not flags else 92

    return {
        "agent": "Fraud Detection Agent",
        "fraud_risk": risk,
        "risk_score": risk_score,
        "flags": flags,
        "checks": checks,
        "confidence": confidence,
    }