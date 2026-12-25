import os
import sqlite3
from contextlib import contextmanager

DB_PATH = os.path.abspath(
    os.environ.get("DATABASE_PATH")
    or os.path.join(os.path.dirname(__file__), "../../invoiceos.db")
)
os.makedirs(os.path.dirname(DB_PATH), exist_ok=True)


def get_connection() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    return conn


@contextmanager
def db_session():
    conn = get_connection()
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def init_db():
    with db_session() as conn:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS users (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                email TEXT UNIQUE NOT NULL,
                password_hash TEXT NOT NULL,
                role TEXT NOT NULL DEFAULT 'Ops Administrator',
                company TEXT NOT NULL DEFAULT 'Organization',
                avatar_bg TEXT NOT NULL DEFAULT 'from-violet-600 to-indigo-600',
                initials TEXT NOT NULL,
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS uploads (
                file_id TEXT PRIMARY KEY,
                user_id TEXT,
                filename TEXT NOT NULL,
                file_path TEXT NOT NULL,
                sha256 TEXT NOT NULL,
                size_bytes INTEGER DEFAULT 0,
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS invoices (
                id TEXT NOT NULL,
                user_id TEXT NOT NULL,
                filename TEXT,
                file_hash TEXT,
                document_type TEXT,
                employee_name TEXT,
                employee_id TEXT,
                vendor_name TEXT,
                client_name TEXT,
                client_code TEXT,
                period TEXT,
                working_days REAL DEFAULT 0,
                overtime_hours REAL DEFAULT 0,
                ot_amount REAL DEFAULT 0,
                subtotal REAL DEFAULT 0,
                tax_amount REAL DEFAULT 0,
                net_pay REAL DEFAULT 0,
                currency TEXT DEFAULT 'AED',
                status TEXT DEFAULT 'Processed',
                approval_decision TEXT DEFAULT 'pending',
                recipient_email TEXT,
                selected_format TEXT DEFAULT 'PDF',
                extracted_json TEXT,
                validation_json TEXT,
                reasoning_json TEXT,
                autoresolve_json TEXT,
                fraud_json TEXT,
                invoice_json TEXT,
                approval_json TEXT,
                dispatch_json TEXT,
                processing_ms REAL DEFAULT 0,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL,
                PRIMARY KEY (id, user_id)
            );

            CREATE TABLE IF NOT EXISTS pipeline_runs (
                run_id TEXT PRIMARY KEY,
                user_id TEXT,
                filename TEXT,
                file_hash TEXT,
                is_valid INTEGER NOT NULL DEFAULT 1,
                rejection_reason TEXT,
                stage_timings_json TEXT,
                total_ms REAL DEFAULT 0,
                trust_score REAL DEFAULT 0,
                fraud_risk TEXT,
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS user_activities (
                id TEXT PRIMARY KEY,
                user_id TEXT NOT NULL,
                text TEXT NOT NULL,
                tone TEXT NOT NULL DEFAULT 'emerald',
                created_at TEXT NOT NULL
            );
            """
        )
        cols = {r["name"] for r in conn.execute("PRAGMA table_info(invoices)").fetchall()}
        if "dispatch_json" not in cols:
            conn.execute("ALTER TABLE invoices ADD COLUMN dispatch_json TEXT")


def get_db():
    init_db()
    return {"connected": True, "type": "sqlite", "path": DB_PATH}


init_db()