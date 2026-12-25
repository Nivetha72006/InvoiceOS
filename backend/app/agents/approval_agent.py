def run_approval_agent(payload: dict) -> dict:
    trust_score = float(payload.get("trust_score", 0))
    fraud_risk = payload.get("fraud_risk", "LOW")
    has_issues = bool(payload.get("has_issues", False))

    if not has_issues and trust_score >= 85 and fraud_risk == "LOW":
        recommended = "Recommend Approval"
        route = "Ready for Manager Sign-Off"
    elif trust_score >= 65 and fraud_risk != "HIGH":
        recommended = "Manager Review Required"
        route = "Manager Approval Queue"
    else:
        recommended = "Finance Hold Recommended"
        route = "Finance Escalation Queue"

    # Always require explicit human sign-off before Dispatch unlocks
    return {
        "agent": "Approval Agent",
        "decision": "pending",
        "ai_recommendation": recommended,
        "route": route,
        "status": "awaiting_signoff",
    }