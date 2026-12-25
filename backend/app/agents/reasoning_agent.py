def run_reasoning_agent(payload: dict) -> dict:
    data = payload.get("extracted_json") or {}
    validation = payload.get("validation") or {}
    fraud = payload.get("fraud") or {}
    autoresolve = payload.get("autoresolve") or {}

    issues = list(validation.get("issues") or [])
    warnings = list(validation.get("warnings") or [])
    checks = validation.get("checks") or []
    fraud_flags = list(fraud.get("flags") or [])
    fraud_risk = fraud.get("fraud_risk", "LOW")
    risk_score = int(fraud.get("risk_score", 0))
    val_conf = float(validation.get("confidence", 100))

    entity = data.get("employee_name") or data.get("vendor_name") or "Entity"
    client = data.get("client_name") or "Client"
    inv_id = data.get("invoice_number") or data.get("employee_id") or "Document"
    period = data.get("month") or data.get("invoice_date") or "Current Period"
    currency = data.get("currency") or "AED"
    net_pay = data.get("net_pay")
    amt_str = f"{currency} {net_pay:,.2f}" if net_pay is not None else "Amount unspecified"

    passed_reasons = [f"{c['label']}: {c['detail']}" for c in checks if c.get("status") == "Passed"]
    hold_reasons = issues + fraud_flags + warnings

    # Compute genuine trust score from validation confidence and inverse fraud score
    trust_score = max(10, min(99, round(val_conf * 0.6 + (100 - risk_score) * 0.4)))

    if issues or fraud_risk == "HIGH":
        decision = "Needs Human Review"
        combined = issues + fraud_flags
        explanation = f"{inv_id} ({entity} -> {client}, {amt_str}) requires human review due to: {'; '.join(combined)}."
    elif warnings or fraud_risk == "MEDIUM":
        decision = "Proceed with Caution"
        explanation = f"{inv_id} ({entity} -> {client}, {amt_str}) passed core checks with minor warnings: {'; '.join(warnings + fraud_flags)}."
    else:
        decision = "Safe to Proceed"
        explanation = (
            f"{inv_id} for {entity} (Client: {client}, Period: {period}, Total: {amt_str}) "
            f"passed all {len(passed_reasons)} validation checks with {fraud_risk} fraud risk ({risk_score}/100)."
        )

    resolved_count = len(autoresolve.get("resolved") or [])
    if resolved_count:
        explanation += f" Auto-Resolve normalized {resolved_count} non-critical field(s)."

    return {
        "agent": "Reasoning Agent",
        "decision": decision,
        "summary": explanation,
        "explanation": explanation,
        "approved_reasons": passed_reasons,
        "risk_reasons": hold_reasons,
        "trust_score": trust_score,
        "confidence": trust_score,
    }