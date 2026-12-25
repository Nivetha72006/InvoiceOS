import json
import uuid
from datetime import datetime, timezone
from typing import Optional

from app.database.connection import db_session, init_db


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


# -------------------------
# Users
# -------------------------

def get_user_by_email(email: str) -> Optional[dict]:
    init_db()
    with db_session() as conn:
        row = conn.execute(
            "SELECT * FROM users WHERE LOWER(email) = LOWER(?)",
            (email.strip(),),
        ).fetchone()
        return dict(row) if row else None


def get_user_by_id(user_id: str) -> Optional[dict]:
    init_db()
    with db_session() as conn:
        row = conn.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
        return dict(row) if row else None


def create_user(
    *,
    name: str,
    email: str,
    password_hash: str,
    role: str,
    company: str,
    initials: str,
    avatar_bg: str = "from-violet-600 to-indigo-600",
) -> dict:
    init_db()
    user_id = f"usr-{uuid.uuid4().hex[:12]}"
    created_at = _now_iso()
    clean_email = email.strip().lower()
    with db_session() as conn:
        conn.execute(
            """
            INSERT INTO users (id, name, email, password_hash, role, company, avatar_bg, initials, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (user_id, name.strip(), clean_email, password_hash, role, company.strip(), avatar_bg, initials, created_at),
        )
    return {
        "id": user_id,
        "name": name.strip(),
        "email": clean_email,
        "role": role,
        "company": company.strip(),
        "avatarBg": avatar_bg,
        "initials": initials,
        "created_at": created_at,
    }


def update_user_profile(user_id: str, updates: dict) -> Optional[dict]:
    init_db()
    allowed = {"name", "company", "role", "initials"}
    fields = {k: v for k, v in updates.items() if k in allowed and v is not None}
    if not fields:
        return get_user_by_id(user_id)

    set_clause = ", ".join(f"{k} = ?" for k in fields)
    values = list(fields.values()) + [user_id]
    with db_session() as conn:
        conn.execute(f"UPDATE users SET {set_clause} WHERE id = ?", values)
    return get_user_by_id(user_id)


# -------------------------
# Uploads
# -------------------------

def save_upload_record(
    *,
    file_id: str,
    user_id: Optional[str],
    filename: str,
    file_path: str,
    sha256: str,
    size_bytes: int,
) -> dict:
    init_db()
    created_at = _now_iso()
    with db_session() as conn:
        conn.execute(
            """
            INSERT OR REPLACE INTO uploads (file_id, user_id, filename, file_path, sha256, size_bytes, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (file_id, user_id, filename, file_path, sha256, size_bytes, created_at),
        )
    return {
        "file_id": file_id,
        "user_id": user_id,
        "filename": filename,
        "file_path": file_path,
        "sha256": sha256,
        "size_bytes": size_bytes,
        "created_at": created_at,
    }


# -------------------------
# Invoices & Duplicate Checks
# -------------------------

def find_duplicate_invoices(
    *,
    user_id: str,
    invoice_id: Optional[str] = None,
    file_hash: Optional[str] = None,
    entity_name: Optional[str] = None,
    period: Optional[str] = None,
    net_pay: Optional[float] = None,
) -> list[dict]:
    init_db()
    matches = []
    seen_ids = set()
    with db_session() as conn:
        if invoice_id:
            rows = conn.execute(
                "SELECT id, filename, file_hash, employee_name, vendor_name, client_name, period, net_pay, status, created_at FROM invoices WHERE user_id = ? AND LOWER(id) = LOWER(?)",
                (user_id, invoice_id),
            ).fetchall()
            for r in rows:
                d = dict(r)
                d["match_reason"] = "Matching Invoice ID"
                if d["id"] not in seen_ids:
                    seen_ids.add(d["id"])
                    matches.append(d)

        if file_hash:
            rows = conn.execute(
                "SELECT id, filename, file_hash, employee_name, vendor_name, client_name, period, net_pay, status, created_at FROM invoices WHERE user_id = ? AND file_hash = ?",
                (user_id, file_hash),
            ).fetchall()
            for r in rows:
                d = dict(r)
                d["match_reason"] = "Identical File Hash (SHA-256)"
                if d["id"] not in seen_ids:
                    seen_ids.add(d["id"])
                    matches.append(d)

        if entity_name and period and net_pay is not None:
            rows = conn.execute(
                """
                SELECT id, filename, file_hash, employee_name, vendor_name, client_name, period, net_pay, status, created_at
                FROM invoices
                WHERE user_id = ?
                  AND (LOWER(employee_name) = LOWER(?) OR LOWER(vendor_name) = LOWER(?))
                  AND LOWER(period) = LOWER(?)
                  AND ABS(COALESCE(net_pay, 0) - ?) < 0.01
                """,
                (user_id, entity_name, entity_name, period, float(net_pay)),
            ).fetchall()
            for r in rows:
                d = dict(r)
                d["match_reason"] = "Duplicate Entity, Period & Amount"
                if d["id"] not in seen_ids:
                    seen_ids.add(d["id"])
                    matches.append(d)

    return matches


def get_historical_amounts_for_entity(user_id: str, entity_name: Optional[str]) -> list[float]:
    if not entity_name:
        return []
    init_db()
    with db_session() as conn:
        rows = conn.execute(
            """
            SELECT net_pay FROM invoices
            WHERE user_id = ?
              AND (LOWER(employee_name) = LOWER(?) OR LOWER(vendor_name) = LOWER(?) OR LOWER(client_name) = LOWER(?))
              AND net_pay IS NOT NULL
            ORDER BY created_at DESC LIMIT 20
            """,
            (user_id, entity_name, entity_name, entity_name),
        ).fetchall()
        return [float(r["net_pay"]) for r in rows if r["net_pay"] is not None]


def save_invoice_record(user_id: str, workflow: dict, meta: dict) -> dict:
    init_db()
    intake = workflow.get("intake", {})
    extracted = intake.get("extracted_json", {})
    invoice = workflow.get("invoice", {})
    approval = workflow.get("approval", {})
    validation = workflow.get("validation", {})
    reasoning = workflow.get("reasoning", {})
    autoresolve = workflow.get("autoresolve", {})
    fraud = workflow.get("fraud", {})

    inv_id = invoice.get("invoice_id") or extracted.get("invoice_number") or f"INV-{uuid.uuid4().hex[:6].upper()}"
    now = _now_iso()

    with db_session() as conn:
        existing = conn.execute(
            "SELECT created_at FROM invoices WHERE id = ? AND user_id = ?",
            (inv_id, user_id),
        ).fetchone()
        created_at = existing["created_at"] if existing else now

        conn.execute(
            """
            INSERT OR REPLACE INTO invoices (
                id, user_id, filename, file_hash, document_type,
                employee_name, employee_id, vendor_name, client_name, client_code,
                period, working_days, overtime_hours, ot_amount, subtotal, tax_amount, net_pay, currency,
                status, approval_decision, recipient_email, selected_format,
                extracted_json, validation_json, reasoning_json, autoresolve_json,
                fraud_json, invoice_json, approval_json, processing_ms, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                inv_id,
                user_id,
                meta.get("filename") or intake.get("filename"),
                meta.get("file_hash"),
                intake.get("document_type"),
                extracted.get("employee_name"),
                extracted.get("employee_id"),
                extracted.get("vendor_name"),
                extracted.get("client_name"),
                extracted.get("client_code"),
                extracted.get("month") or extracted.get("invoice_date"),
                extracted.get("working_days") or 0,
                extracted.get("overtime_hours") or 0,
                extracted.get("ot_amount") or 0,
                extracted.get("subtotal") or 0,
                extracted.get("tax_amount") or 0,
                extracted.get("net_pay") or 0,
                extracted.get("currency") or "AED",
                meta.get("status") or "Processed",
                approval.get("decision") or "pending",
                meta.get("recipient_email") or extracted.get("client_email") or extracted.get("email"),
                invoice.get("selected_format") or "PDF",
                json.dumps(extracted),
                json.dumps(validation),
                json.dumps(reasoning),
                json.dumps(autoresolve),
                json.dumps(fraud),
                json.dumps(invoice),
                json.dumps(approval),
                meta.get("processing_ms") or 0,
                created_at,
                now,
            ),
        )
    return {"id": inv_id, "user_id": user_id, "created_at": created_at, "updated_at": now}


_JSON_COLS = (
    "extracted_json",
    "validation_json",
    "reasoning_json",
    "autoresolve_json",
    "fraud_json",
    "invoice_json",
    "approval_json",
    "dispatch_json",
)


def _deserialize_invoice_row(row) -> dict:
    d = dict(row)
    for col in _JSON_COLS:
        if d.get(col):
            try:
                d[col] = json.loads(d[col])
            except Exception:
                pass
    return d


def list_invoices_for_user(user_id: str) -> list[dict]:
    init_db()
    with db_session() as conn:
        rows = conn.execute(
            "SELECT * FROM invoices WHERE user_id = ? ORDER BY updated_at DESC",
            (user_id,),
        ).fetchall()
    return [_deserialize_invoice_row(r) for r in rows]


def get_invoice_for_user(user_id: str, invoice_id: str) -> Optional[dict]:
    init_db()
    with db_session() as conn:
        row = conn.execute(
            "SELECT * FROM invoices WHERE user_id = ? AND id = ?",
            (user_id, invoice_id),
        ).fetchone()
    return _deserialize_invoice_row(row) if row else None


def update_invoice_record(user_id: str, invoice_id: str, updates: dict) -> bool:
    init_db()
    allowed = {"status", "approval_decision", "recipient_email", "selected_format", "approval_json", "dispatch_json"}
    fields = {}
    for k, v in updates.items():
        if k in allowed:
            fields[k] = json.dumps(v) if k in ("approval_json", "dispatch_json") and isinstance(v, dict) else v
    if not fields:
        return False
    fields["updated_at"] = _now_iso()
    set_clause = ", ".join(f"{k} = ?" for k in fields)
    values = list(fields.values()) + [invoice_id, user_id]
    with db_session() as conn:
        cur = conn.execute(f"UPDATE invoices SET {set_clause} WHERE id = ? AND user_id = ?", values)
        return cur.rowcount > 0


def merge_invoice_dispatch(
    user_id: str,
    invoice_id: str,
    section: str,
    section_data: dict,
    *,
    status: Optional[str] = None,
    recipient_email: Optional[str] = None,
    selected_format: Optional[str] = None,
) -> Optional[dict]:
    inv = get_invoice_for_user(user_id, invoice_id)
    if not inv:
        return None
    dispatch_data = inv.get("dispatch_json") if isinstance(inv.get("dispatch_json"), dict) else {}
    dispatch_data[section] = section_data
    updates = {"dispatch_json": dispatch_data}
    if status is not None:
        updates["status"] = status
    if recipient_email is not None:
        updates["recipient_email"] = recipient_email
    if selected_format is not None:
        updates["selected_format"] = selected_format
    update_invoice_record(user_id, invoice_id, updates)
    return dispatch_data


def delete_invoice_for_user(user_id: str, invoice_id: str) -> bool:
    init_db()
    with db_session() as conn:
        cur = conn.execute("DELETE FROM invoices WHERE id = ? AND user_id = ?", (invoice_id, user_id))
        return cur.rowcount > 0


def clear_invoices_for_user(user_id: str) -> int:
    init_db()
    with db_session() as conn:
        cur = conn.execute("DELETE FROM invoices WHERE user_id = ?", (user_id,))
        return cur.rowcount


# -------------------------
# Pipeline Runs & Analytics
# -------------------------

def save_pipeline_run(
    *,
    user_id: Optional[str],
    filename: str,
    file_hash: Optional[str],
    is_valid: bool,
    rejection_reason: Optional[str],
    stage_timings: dict,
    total_ms: float,
    trust_score: float = 0,
    fraud_risk: Optional[str] = None,
) -> str:
    init_db()
    run_id = f"run-{uuid.uuid4().hex[:10]}"
    created_at = _now_iso()
    with db_session() as conn:
        conn.execute(
            """
            INSERT INTO pipeline_runs (
                run_id, user_id, filename, file_hash, is_valid, rejection_reason,
                stage_timings_json, total_ms, trust_score, fraud_risk, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                run_id,
                user_id,
                filename,
                file_hash,
                1 if is_valid else 0,
                rejection_reason,
                json.dumps(stage_timings or {}),
                total_ms,
                trust_score,
                fraud_risk,
                created_at,
            ),
        )
    return run_id


def get_user_analytics(user_id: Optional[str]) -> dict:
    init_db()
    with db_session() as conn:
        if user_id:
            inv_rows = conn.execute("SELECT * FROM invoices WHERE user_id = ? ORDER BY created_at ASC", (user_id,)).fetchall()
            run_rows = conn.execute("SELECT * FROM pipeline_runs WHERE user_id = ? ORDER BY created_at DESC LIMIT 50", (user_id,)).fetchall()
        else:
            inv_rows = conn.execute("SELECT * FROM invoices ORDER BY created_at ASC").fetchall()
            run_rows = conn.execute("SELECT * FROM pipeline_runs ORDER BY created_at DESC LIMIT 50").fetchall()

    invoices = [dict(r) for r in inv_rows]
    runs = [dict(r) for r in run_rows]

    today_prefix = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    today_count = sum(1 for inv in invoices if str(inv.get("created_at", "")).startswith(today_prefix))
    pending_count = sum(1 for inv in invoices if inv.get("status") != "Dispatched")
    dispatched_count = sum(1 for inv in invoices if inv.get("status") == "Dispatched")
    total_revenue = sum(float(inv.get("net_pay") or 0) for inv in invoices)

    # Currency summary (use dominant currency or AED)
    currencies = [inv.get("currency") or "AED" for inv in invoices if inv.get("currency")]
    primary_currency = max(set(currencies), key=currencies.count) if currencies else "AED"

    # Fraud alerts count from real stored fraud_json
    fraud_alerts = 0
    trust_scores = []
    client_map = {}

    for inv in invoices:
        try:
            f_data = json.loads(inv["fraud_json"]) if inv.get("fraud_json") else {}
        except Exception:
            f_data = {}
        try:
            r_data = json.loads(inv["reasoning_json"]) if inv.get("reasoning_json") else {}
        except Exception:
            r_data = {}
        try:
            v_data = json.loads(inv["validation_json"]) if inv.get("validation_json") else {}
        except Exception:
            v_data = {}

        if f_data.get("fraud_risk") in ("MEDIUM", "HIGH") or len(f_data.get("flags", [])) > 0:
            fraud_alerts += 1
        if r_data.get("trust_score") is not None:
            trust_scores.append(float(r_data["trust_score"]))

        c_name = inv.get("client_name") or "Unspecified Client"
        if c_name not in client_map:
            client_map[c_name] = {
                "client": c_name,
                "invoices": 0,
                "revenue": 0.0,
                "currency": inv.get("currency") or primary_currency,
                "confidences": [],
                "status": "Active",
            }
        client_map[c_name]["invoices"] += 1
        client_map[c_name]["revenue"] += float(inv.get("net_pay") or 0)
        if v_data.get("confidence") is not None:
            client_map[c_name]["confidences"].append(float(v_data["confidence"]))

    client_stats = []
    for c in client_map.values():
        avg_conf = round(sum(c["confidences"]) / len(c["confidences"]), 1) if c["confidences"] else 0.0
        client_stats.append({
            "client": c["client"],
            "invoices": c["invoices"],
            "revenue": round(c["revenue"], 2),
            "currency": c["currency"],
            "accuracy": f"{avg_conf}%",
            "status": c["status"],
        })

    # Real timing metrics from pipeline_runs
    valid_runs = [r for r in runs if r.get("is_valid") == 1]
    rejected_runs = [r for r in runs if r.get("is_valid") == 0]
    avg_ms = round(sum(float(r.get("total_ms") or 0) for r in valid_runs) / len(valid_runs), 1) if valid_runs else 0.0

    # Average per-stage latency from real runs
    stage_sums = {}
    stage_counts = {}
    for r in valid_runs:
        try:
            timings = json.loads(r.get("stage_timings_json") or "{}")
            for st, ms in timings.items():
                stage_sums[st] = stage_sums.get(st, 0.0) + float(ms)
                stage_counts[st] = stage_counts.get(st, 0) + 1
        except Exception:
            pass

    agent_latencies = [
        {"stage": st, "ms": round(stage_sums[st] / stage_counts[st], 1), "seconds": round((stage_sums[st] / stage_counts[st]) / 1000.0, 3)}
        for st in ["Intake", "Validation", "Reasoning", "AutoResolve", "Fraud", "Invoice", "Approval"]
        if st in stage_sums
    ]

    avg_trust = round(sum(trust_scores) / len(trust_scores), 1) if trust_scores else 0.0

    # Real recent history trend (per invoice run, no fabricated past months)
    recent_trend = []
    for inv in invoices[-10:]:
        try:
            f_data = json.loads(inv["fraud_json"]) if inv.get("fraud_json") else {}
        except Exception:
            f_data = {}
        recent_trend.append({
            "label": inv["id"],
            "revenue": round(float(inv.get("net_pay") or 0), 2),
            "fraud_score": int(f_data.get("risk_score") or 0),
            "period": inv.get("period") or "",
        })

    return {
        "total_invoices": len(invoices),
        "today_invoices": today_count,
        "pending": pending_count,
        "dispatched": dispatched_count,
        "total_revenue": round(total_revenue, 2),
        "currency": primary_currency,
        "revenue": f"{primary_currency} {total_revenue:,.2f}",
        "ai_accuracy": f"{avg_trust}%" if trust_scores else "0%",
        "avg_trust_score": avg_trust,
        "fraud_alerts": fraud_alerts,
        "rejected_uploads": len(rejected_runs),
        "processing_ms": avg_ms,
        "processing_time": f"{round(avg_ms / 1000.0, 2)}s" if avg_ms else "0s",
        "agent_latencies": agent_latencies,
        "client_stats": client_stats,
        "recent_trend": recent_trend,
        "recent_activities": list_user_activities(user_id, limit=20) if user_id else [],
        "recent_runs": [
            {
                "run_id": r["run_id"],
                "filename": r["filename"],
                "is_valid": bool(r["is_valid"]),
                "rejection_reason": r["rejection_reason"],
                "total_ms": r["total_ms"],
                "trust_score": r["trust_score"],
                "fraud_risk": r["fraud_risk"],
                "created_at": r["created_at"],
            }
            for r in runs[:15]
        ],
    }


# -------------------------
# User Activity Audit Trail
# -------------------------

def record_user_activity(user_id: Optional[str], text: str, tone: str = "emerald") -> Optional[dict]:
    if not user_id or not text:
        return None
    init_db()
    act_id = f"act-{uuid.uuid4().hex[:12]}"
    created_at = _now_iso()
    clean_text = str(text).strip()
    with db_session() as conn:
        conn.execute(
            """
            INSERT INTO user_activities (id, user_id, text, tone, created_at)
            VALUES (?, ?, ?, ?, ?)
            """,
            (act_id, user_id, clean_text, tone or "emerald", created_at),
        )
    return {
        "id": act_id,
        "user_id": user_id,
        "text": clean_text,
        "tone": tone or "emerald",
        "created_at": created_at,
    }


def list_user_activities(user_id: str, limit: int = 20) -> list[dict]:
    if not user_id:
        return []
    init_db()
    with db_session() as conn:
        rows = conn.execute(
            """
            SELECT id, text, tone, created_at
            FROM user_activities
            WHERE user_id = ?
            ORDER BY created_at DESC
            LIMIT ?
            """,
            (user_id, int(limit)),
        ).fetchall()
    return [dict(r) for r in rows]


def clear_user_activities(user_id: str) -> int:
    if not user_id:
        return 0
    init_db()
    with db_session() as conn:
        cur = conn.execute("DELETE FROM user_activities WHERE user_id = ?", (user_id,))
        return cur.rowcount