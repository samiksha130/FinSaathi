from __future__ import annotations

import json
import sqlite3
from contextlib import contextmanager
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, Iterator, List, Optional

from app.config import get_settings


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


class Database:
    """Lightweight SQLite persistence layer for FinSaathi demo storage.

    All SQL queries strictly use parameterized placeholders.
    """

    def __init__(self, db_path: str) -> None:
        self.db_path = db_path
        if db_path != ":memory:":
            Path(db_path).parent.mkdir(parents=True, exist_ok=True)

    @contextmanager
    def connect(self) -> Iterator[sqlite3.Connection]:
        conn = sqlite3.connect(self.db_path, check_same_thread=False)
        conn.row_factory = sqlite3.Row
        try:
            yield conn
            conn.commit()
        except Exception:
            conn.rollback()
            raise
        finally:
            conn.close()

    def init_schema(self) -> None:
        with self.connect() as conn:
            conn.executescript(
                """
                CREATE TABLE IF NOT EXISTS statements (
                    statement_id TEXT PRIMARY KEY,
                    filename TEXT NOT NULL,
                    uploaded_at TEXT NOT NULL,
                    issuer TEXT,
                    card_last4 TEXT,
                    reconciliation_status TEXT NOT NULL,
                    total_due TEXT,
                    payload_json TEXT NOT NULL
                );

                CREATE TABLE IF NOT EXISTS investigation_cases (
                    case_id TEXT PRIMARY KEY,
                    title TEXT NOT NULL,
                    created_at TEXT NOT NULL,
                    updated_at TEXT NOT NULL,
                    status TEXT NOT NULL,
                    analyst_note TEXT NOT NULL DEFAULT '',
                    assigned_analyst TEXT NOT NULL DEFAULT 'Human Review Queue (Demo)',
                    recipient_ref TEXT NOT NULL,
                    amount_inr TEXT NOT NULL,
                    risk_index INTEGER NOT NULL,
                    tier TEXT NOT NULL,
                    scam_category TEXT NOT NULL,
                    is_synthetic_demo INTEGER NOT NULL DEFAULT 1,
                    payload_json TEXT NOT NULL
                );

                CREATE TABLE IF NOT EXISTS synthetic_nodes (
                    node_id TEXT PRIMARY KEY,
                    label TEXT NOT NULL,
                    node_type TEXT NOT NULL,
                    bank_label TEXT,
                    flagged INTEGER NOT NULL DEFAULT 0,
                    synthetic_tag TEXT NOT NULL DEFAULT 'SYNTHETIC DEMO NODE'
                );

                CREATE TABLE IF NOT EXISTS synthetic_edges (
                    tx_id TEXT PRIMARY KEY,
                    source_id TEXT NOT NULL,
                    target_id TEXT NOT NULL,
                    amount_inr TEXT NOT NULL,
                    timestamp TEXT NOT NULL,
                    channel TEXT NOT NULL,
                    FOREIGN KEY (source_id) REFERENCES synthetic_nodes(node_id),
                    FOREIGN KEY (target_id) REFERENCES synthetic_nodes(node_id)
                );

                CREATE INDEX IF NOT EXISTS idx_edges_source ON synthetic_edges(source_id);
                CREATE INDEX IF NOT EXISTS idx_edges_target ON synthetic_edges(target_id);
                CREATE INDEX IF NOT EXISTS idx_cases_created ON investigation_cases(created_at DESC);
                CREATE INDEX IF NOT EXISTS idx_statements_uploaded ON statements(uploaded_at DESC);
                """
            )

    # --- Statements ---
    def save_statement(self, statement_dict: Dict[str, Any]) -> None:
        with self.connect() as conn:
            conn.execute(
                """
                INSERT OR REPLACE INTO statements (
                    statement_id, filename, uploaded_at, issuer, card_last4,
                    reconciliation_status, total_due, payload_json
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    statement_dict["statement_id"],
                    statement_dict["filename"],
                    statement_dict["uploaded_at"],
                    statement_dict.get("issuer"),
                    statement_dict.get("card_last4"),
                    statement_dict["reconciliation"]["status"],
                    statement_dict.get("total_due"),
                    json.dumps(statement_dict),
                ),
            )

    def list_statements(self) -> List[Dict[str, Any]]:
        with self.connect() as conn:
            rows = conn.execute(
                "SELECT payload_json FROM statements ORDER BY uploaded_at DESC"
            ).fetchall()
        return [json.loads(row["payload_json"]) for row in rows]

    def get_statement(self, statement_id: str) -> Optional[Dict[str, Any]]:
        with self.connect() as conn:
            row = conn.execute(
                "SELECT payload_json FROM statements WHERE statement_id = ?",
                (statement_id,),
            ).fetchone()
        return json.loads(row["payload_json"]) if row else None

    # --- Investigation Cases ---
    def save_case(self, case_dict: Dict[str, Any]) -> None:
        with self.connect() as conn:
            conn.execute(
                """
                INSERT OR REPLACE INTO investigation_cases (
                    case_id, title, created_at, updated_at, status, analyst_note,
                    assigned_analyst, recipient_ref, amount_inr, risk_index, tier,
                    scam_category, is_synthetic_demo, payload_json
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    case_dict["case_id"],
                    case_dict["title"],
                    case_dict["created_at"],
                    case_dict["updated_at"],
                    case_dict["status"],
                    case_dict.get("analyst_note", ""),
                    case_dict.get("assigned_analyst", "Human Review Queue (Demo)"),
                    case_dict["recipient_ref"],
                    case_dict["amount_inr"],
                    int(case_dict["risk_index"]),
                    case_dict["tier"],
                    case_dict["scam_category"],
                    1 if case_dict.get("is_synthetic_demo", True) else 0,
                    json.dumps(case_dict),
                ),
            )

    def list_cases(self) -> List[Dict[str, Any]]:
        with self.connect() as conn:
            rows = conn.execute(
                "SELECT payload_json FROM investigation_cases ORDER BY created_at DESC"
            ).fetchall()
        return [json.loads(row["payload_json"]) for row in rows]

    def get_case(self, case_id: str) -> Optional[Dict[str, Any]]:
        with self.connect() as conn:
            row = conn.execute(
                "SELECT payload_json FROM investigation_cases WHERE case_id = ?",
                (case_id,),
            ).fetchone()
        return json.loads(row["payload_json"]) if row else None

    def update_case_review(
        self,
        case_id: str,
        status: str,
        analyst_note: str,
        reviewer_decision: str = "PENDING",
    ) -> Optional[Dict[str, Any]]:
        existing = self.get_case(case_id)
        if not existing:
            return None
        updated_at = utc_now_iso()
        existing["status"] = status
        existing["reviewer_decision"] = reviewer_decision
        existing["analyst_note"] = analyst_note
        existing["updated_at"] = updated_at
        self.save_case(existing)
        return existing

    # --- Synthetic Graph ---
    def upsert_synthetic_node(
        self,
        node_id: str,
        label: str,
        node_type: str,
        bank_label: Optional[str],
        flagged: bool,
        synthetic_tag: str = "SYNTHETIC DEMO NODE",
    ) -> None:
        with self.connect() as conn:
            conn.execute(
                """
                INSERT OR REPLACE INTO synthetic_nodes (
                    node_id, label, node_type, bank_label, flagged, synthetic_tag
                ) VALUES (?, ?, ?, ?, ?, ?)
                """,
                (node_id, label, node_type, bank_label, 1 if flagged else 0, synthetic_tag),
            )

    def upsert_synthetic_edge(
        self,
        tx_id: str,
        source_id: str,
        target_id: str,
        amount_inr: str,
        timestamp: str,
        channel: str,
    ) -> None:
        with self.connect() as conn:
            conn.execute(
                """
                INSERT OR REPLACE INTO synthetic_edges (
                    tx_id, source_id, target_id, amount_inr, timestamp, channel
                ) VALUES (?, ?, ?, ?, ?, ?)
                """,
                (tx_id, source_id, target_id, amount_inr, timestamp, channel),
            )

    def get_all_synthetic_nodes(self) -> List[Dict[str, Any]]:
        with self.connect() as conn:
            rows = conn.execute("SELECT * FROM synthetic_nodes").fetchall()
        return [dict(row) for row in rows]

    def get_all_synthetic_edges(self) -> List[Dict[str, Any]]:
        with self.connect() as conn:
            rows = conn.execute("SELECT * FROM synthetic_edges ORDER BY timestamp DESC").fetchall()
        return [dict(row) for row in rows]

    def count_synthetic_nodes(self) -> int:
        with self.connect() as conn:
            row = conn.execute("SELECT COUNT(*) AS cnt FROM synthetic_nodes").fetchone()
        return int(row["cnt"]) if row else 0

    def count_cases(self) -> int:
        with self.connect() as conn:
            row = conn.execute("SELECT COUNT(*) AS cnt FROM investigation_cases").fetchone()
        return int(row["cnt"]) if row else 0


_db_instance: Optional[Database] = None


def get_db() -> Database:
    global _db_instance
    if _db_instance is None:
        settings = get_settings()
        _db_instance = Database(settings.sqlite_path)
    return _db_instance


def set_db(db: Database) -> None:
    """Allows tests to swap in an isolated SQLite database instance."""
    global _db_instance
    _db_instance = db


def init_db(db: Optional[Database] = None) -> Database:
    target = db or get_db()
    target.init_schema()
    return target
