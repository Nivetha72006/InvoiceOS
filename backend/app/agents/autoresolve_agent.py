import re


def run_autoresolve_agent(payload: dict) -> dict:
    data = payload.get("extracted_json") or {}
    issues = list(payload.get("issues") or [])
    warnings = list(payload.get("warnings") or [])

    resolved = []
    unresolved = []

    # Deterministic field normalization only when unambiguously derivable from extracted data
    if not data.get("client_code") and data.get("client_name"):
        clean = re.sub(r"[^A-Za-z0-9]", "", str(data["client_name"]).upper())[:4] or "CLNT"
        derived_code = f"CL-{clean}"
        data["client_code"] = derived_code
        resolved.append({
            "issue": "Missing client_code",
            "resolution": f"Derived standardized client code '{derived_code}' from client '{data['client_name']}'",
        })

    if not data.get("subtotal") and data.get("line_items"):
        calc_sub = round(sum(float(i.get("amount") or 0) for i in data["line_items"]), 2)
        data["subtotal"] = calc_sub
        resolved.append({
            "issue": "Subtotal not explicitly stated",
            "resolution": f"Computed subtotal ({data.get('currency', 'AED')} {calc_sub:,.2f}) from extracted line items",
        })

    # Inspect actual validation issues & warnings — never fake-fix math errors or duplicates
    for issue in issues + warnings:
        if "No explicit Invoice Number" in issue and data.get("employee_id"):
            ref = f"INV-{re.sub(r'[^A-Za-z0-9]', '', str(data['employee_id']))[:6].upper()}"
            data["invoice_number"] = ref
            resolved.append({
                "issue": issue,
                "resolution": f"Generated deterministic reference '{ref}' from Employee ID '{data['employee_id']}'",
            })
        else:
            unresolved.append(issue)

    status = "clean" if not unresolved else "needs_attention"
    confidence = 96 if not unresolved else max(60, 92 - len(unresolved) * 10)

    return {
        "agent": "Auto Resolve Agent",
        "status": status,
        "resolved": resolved,
        "unresolved": unresolved,
        "resolved_count": len(resolved),
        "confidence": confidence,
    }