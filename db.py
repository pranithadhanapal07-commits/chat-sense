"""SQLite persistence and authentication helpers for ChatSense."""

from __future__ import annotations

import hashlib
import json
import re
import secrets
import sqlite3
from datetime import datetime, timedelta, timezone
from pathlib import Path

DB_PATH = Path(__file__).parent / "chatsense.db"

EMAIL_RE = re.compile(
    r"^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)+$"
)
MAX_OTP_ATTEMPTS = 5
MAX_LOGIN_ATTEMPTS = 5
LOCKOUT_MINUTES = 5
DUMMY_HASH = (
    "00000000000000000000000000000000$"
    "0000000000000000000000000000000000000000000000000000000000000000"
)


def get_conn() -> sqlite3.Connection:
    """Open a SQLite connection with timeout, row factory, and foreign keys enforced."""
    conn = sqlite3.connect(DB_PATH, timeout=10.0, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    return conn


def _is_valid_email(email: str) -> bool:
    if not email or len(email) > 254 or any(c.isspace() for c in email):
        return False
    if ".." in email:
        return False
    return bool(EMAIL_RE.match(email))


def _utc_now() -> datetime:
    return datetime.now(timezone.utc)


def _parse_utc(value: str | None) -> datetime | None:
    if not value or not isinstance(value, str):
        return None
    try:
        dt = datetime.fromisoformat(value)
    except ValueError:
        return None
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


def _hash_password(password: str, salt: str | None = None) -> str:
    if salt is None:
        salt = secrets.token_hex(16)
    digest = hashlib.pbkdf2_hmac(
        "sha256", password.encode("utf-8"), salt.encode("utf-8"), 100_000
    ).hex()
    return f"{salt}${digest}"


def _verify_password(password: str, stored_hash: str | None) -> bool:
    if not stored_hash or "$" not in stored_hash:
        return False
    salt, _ = stored_hash.split("$", 1)
    return secrets.compare_digest(_hash_password(password, salt), stored_hash)


def _ensure_column(conn: sqlite3.Connection, table: str, col: str, ddl: str) -> None:
    cols = {r["name"] for r in conn.execute(f"PRAGMA table_info({table})").fetchall()}
    if col not in cols:
        conn.execute(f"ALTER TABLE {table} ADD COLUMN {ddl}")


def init_db() -> None:
    """Initialize and safely migrate SQLite tables."""
    with get_conn() as conn:
        conn.execute("PRAGMA journal_mode = WAL")
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS users (
                email TEXT PRIMARY KEY,
                password_hash TEXT NOT NULL,
                reset_code TEXT,
                reset_expires TEXT,
                reset_attempts INTEGER NOT NULL DEFAULT 0,
                failed_login_attempts INTEGER NOT NULL DEFAULT 0,
                locked_until TEXT,
                created_at TEXT NOT NULL
            )
            """
        )
        _ensure_column(conn, "users", "reset_attempts", "reset_attempts INTEGER NOT NULL DEFAULT 0")
        _ensure_column(conn, "users", "failed_login_attempts", "failed_login_attempts INTEGER NOT NULL DEFAULT 0")
        _ensure_column(conn, "users", "locked_until", "locked_until TEXT")

        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS user_profiles (
                email TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                role_focus TEXT NOT NULL,
                group_type TEXT NOT NULL,
                interests_json TEXT NOT NULL,
                keywords_json TEXT NOT NULL,
                theme_mode TEXT NOT NULL,
                FOREIGN KEY (email) REFERENCES users(email) ON DELETE CASCADE
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS chat_sessions (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_email TEXT NOT NULL DEFAULT '',
                title TEXT NOT NULL,
                raw_transcript TEXT NOT NULL,
                analyzed_json TEXT NOT NULL,
                created_at TEXT NOT NULL
            )
            """
        )
        _ensure_column(conn, "chat_sessions", "user_email", "user_email TEXT NOT NULL DEFAULT ''")
        # Quarantine pre-auth orphaned rows so no unowned rows match ''
        conn.execute(
            "UPDATE chat_sessions SET user_email = '__legacy__' WHERE user_email = '' OR user_email IS NULL"
        )

        # Migrate checklist_state from global (item_key) to per-user & per-session composite PK
        chk_cols = [r["name"] for r in conn.execute("PRAGMA table_info(checklist_state)").fetchall()]
        if not chk_cols:
            conn.execute(
                """
                CREATE TABLE checklist_state (
                    user_email TEXT NOT NULL,
                    session_id INTEGER NOT NULL DEFAULT 0,
                    item_key TEXT NOT NULL,
                    is_done INTEGER NOT NULL,
                    PRIMARY KEY (user_email, session_id, item_key)
                )
                """
            )
        elif "user_email" not in chk_cols:
            conn.execute("ALTER TABLE checklist_state RENAME TO checklist_state_legacy")
            conn.execute(
                """
                CREATE TABLE checklist_state (
                    user_email TEXT NOT NULL,
                    session_id INTEGER NOT NULL DEFAULT 0,
                    item_key TEXT NOT NULL,
                    is_done INTEGER NOT NULL,
                    PRIMARY KEY (user_email, session_id, item_key)
                )
                """
            )
            conn.execute(
                """
                INSERT OR IGNORE INTO checklist_state (user_email, session_id, item_key, is_done)
                SELECT '__legacy__', 0, item_key, is_done FROM checklist_state_legacy
                """
            )
            conn.execute("DROP TABLE checklist_state_legacy")


# --- Authentication Functions ---

def register_user(email: str, password: str) -> tuple[bool, str]:
    clean_email = email.strip().lower()
    if not _is_valid_email(clean_email):
        return False, "Please enter a valid Email ID (e.g., name@domain.com)."
    if len(password) < 6:
        return False, "Password must be at least 6 characters long."

    now_str = _utc_now().isoformat()
    dup_msg = "Could not complete registration with this Email ID. Please Sign In or reset your password."
    with get_conn() as conn:
        existing = conn.execute(
            "SELECT email FROM users WHERE email = ?", (clean_email,)
        ).fetchone()
        if existing:
            return False, dup_msg

        try:
            conn.execute(
                """
                INSERT INTO users (email, password_hash, created_at)
                VALUES (?, ?, ?)
                """,
                (clean_email, _hash_password(password), now_str),
            )
        except sqlite3.IntegrityError:
            return False, dup_msg
    return True, "Account created! Please complete your basic details."


def authenticate_user(email: str, password: str) -> tuple[bool, str]:
    clean_email = email.strip().lower()
    if not _is_valid_email(clean_email) or not password:
        return False, "Please enter a valid Email ID and Password."

    now = _utc_now()
    with get_conn() as conn:
        row = conn.execute(
            "SELECT password_hash, failed_login_attempts, locked_until FROM users WHERE email = ?",
            (clean_email,),
        ).fetchone()
        if not row:
            # Equalize timing for unknown accounts
            _verify_password(password, DUMMY_HASH)
            return False, "Invalid Email ID or Password."

        locked_dt = _parse_utc(row["locked_until"])
        if locked_dt and now < locked_dt:
            return False, "Too many failed sign-in attempts. Please wait a few minutes and try again."

        if not _verify_password(password, row["password_hash"]):
            attempts = int(row["failed_login_attempts"] or 0) + 1
            if attempts >= MAX_LOGIN_ATTEMPTS:
                lock_until = (now + timedelta(minutes=LOCKOUT_MINUTES)).isoformat()
                conn.execute(
                    "UPDATE users SET failed_login_attempts = ?, locked_until = ? WHERE email = ?",
                    (attempts, lock_until, clean_email),
                )
                return False, "Too many failed sign-in attempts. Please wait a few minutes and try again."
            conn.execute(
                "UPDATE users SET failed_login_attempts = ? WHERE email = ?",
                (attempts, clean_email),
            )
            return False, "Invalid Email ID or Password."

        conn.execute(
            "UPDATE users SET failed_login_attempts = 0, locked_until = NULL WHERE email = ?",
            (clean_email,),
        )
    return True, "Signed in successfully."


def create_password_reset_code(email: str) -> tuple[bool, str, str]:
    clean_email = email.strip().lower()
    if not _is_valid_email(clean_email):
        return False, "Please enter a valid Email ID.", ""

    generic_msg = "If an account exists for this Email ID, recovery instructions have been generated."
    with get_conn() as conn:
        row = conn.execute(
            "SELECT email FROM users WHERE email = ?", (clean_email,)
        ).fetchone()
        if not row:
            return True, generic_msg, ""

        code = f"{secrets.randbelow(900000) + 100000}"
        expires = (_utc_now() + timedelta(minutes=15)).isoformat()
        conn.execute(
            """
            UPDATE users
            SET reset_code = ?, reset_expires = ?, reset_attempts = 0
            WHERE email = ?
            """,
            (_hash_password(code), expires, clean_email),
        )
    return True, generic_msg, code


def reset_password_with_code(
    email: str, code: str, new_password: str
) -> tuple[bool, str]:
    clean_email = email.strip().lower()
    if not _is_valid_email(clean_email):
        return False, "Please enter a valid Email ID."
    if len(new_password) < 6:
        return False, "New password must be at least 6 characters long."

    with get_conn() as conn:
        row = conn.execute(
            "SELECT reset_code, reset_expires, reset_attempts FROM users WHERE email = ?",
            (clean_email,),
        ).fetchone()
        if not row or not row["reset_code"]:
            return False, "Invalid or expired verification code."

        expires_dt = _parse_utc(row["reset_expires"])
        if expires_dt is None or _utc_now() > expires_dt:
            conn.execute(
                "UPDATE users SET reset_code = NULL, reset_expires = NULL, reset_attempts = 0 WHERE email = ?",
                (clean_email,),
            )
            return False, "Reset code expired. Please request a new code."

        attempts = int(row["reset_attempts"] or 0)
        if attempts >= MAX_OTP_ATTEMPTS:
            conn.execute(
                "UPDATE users SET reset_code = NULL, reset_expires = NULL, reset_attempts = 0 WHERE email = ?",
                (clean_email,),
            )
            return False, "Too many invalid attempts. Please request a new verification code."

        if not _verify_password(code.strip(), row["reset_code"]):
            next_attempts = attempts + 1
            if next_attempts >= MAX_OTP_ATTEMPTS:
                conn.execute(
                    "UPDATE users SET reset_code = NULL, reset_expires = NULL, reset_attempts = 0 WHERE email = ?",
                    (clean_email,),
                )
                return False, "Too many invalid attempts. Please request a new verification code."
            conn.execute(
                "UPDATE users SET reset_attempts = ? WHERE email = ?",
                (next_attempts, clean_email),
            )
            return False, "Invalid verification code."

        conn.execute(
            """
            UPDATE users
            SET password_hash = ?, reset_code = NULL, reset_expires = NULL,
                reset_attempts = 0, failed_login_attempts = 0, locked_until = NULL
            WHERE email = ?
            """,
            (_hash_password(new_password), clean_email),
        )
    return True, "Password updated successfully! You can now Sign In."


# --- Per-User Profile Functions ---

def save_user_profile(email: str, profile: dict, theme_mode: str = "Daylight Blue") -> None:
    clean_email = email.strip().lower()
    if not clean_email:
        return
    with get_conn() as conn:
        conn.execute(
            """
            INSERT INTO user_profiles (email, name, role_focus, group_type, interests_json, keywords_json, theme_mode)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(email) DO UPDATE SET
                name = excluded.name,
                role_focus = excluded.role_focus,
                group_type = excluded.group_type,
                interests_json = excluded.interests_json,
                keywords_json = excluded.keywords_json,
                theme_mode = excluded.theme_mode
            """,
            (
                clean_email,
                profile["name"],
                profile["role_focus"],
                profile["group_type"],
                json.dumps(profile.get("interests", [])),
                json.dumps(profile.get("keywords", [])),
                theme_mode,
            ),
        )


def load_user_profile(email: str):
    clean_email = email.strip().lower()
    if not clean_email:
        return None, "Daylight Blue"
    with get_conn() as conn:
        row = conn.execute(
            "SELECT * FROM user_profiles WHERE email = ?", (clean_email,)
        ).fetchone()
        if not row:
            return None, "Daylight Blue"
        profile = {
            "name": row["name"],
            "role_focus": row["role_focus"],
            "group_type": row["group_type"],
            "interests": json.loads(row["interests_json"]),
            "keywords": json.loads(row["keywords_json"]),
        }
        return profile, row["theme_mode"]


# --- Per-User Chat Sessions & Checklist Functions ---

def save_chat_session(title: str, raw_transcript: str, analyzed_feed: list, user_email: str = "") -> int:
    clean_email = user_email.strip().lower()
    if not clean_email:
        raise ValueError("user_email is required to save a chat session.")
    now_str = datetime.now().strftime("%d/%m/%Y %I:%M %p")
    with get_conn() as conn:
        cur = conn.execute(
            """
            INSERT INTO chat_sessions (user_email, title, raw_transcript, analyzed_json, created_at)
            VALUES (?, ?, ?, ?, ?)
            """,
            (clean_email, title, raw_transcript, json.dumps(analyzed_feed), now_str),
        )
        return int(cur.lastrowid)


def list_chat_sessions(user_email: str = "") -> list:
    clean_email = user_email.strip().lower()
    if not clean_email:
        return []
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT id, title, created_at FROM chat_sessions WHERE user_email = ? ORDER BY id DESC LIMIT 20",
            (clean_email,),
        ).fetchall()
        return [dict(r) for r in rows]


def load_chat_session(session_id: int, user_email: str = ""):
    clean_email = user_email.strip().lower()
    if not clean_email:
        return "", []
    with get_conn() as conn:
        row = conn.execute(
            "SELECT raw_transcript, analyzed_json FROM chat_sessions WHERE id = ? AND user_email = ?",
            (session_id, clean_email),
        ).fetchone()
        if not row:
            return "", []
        return row["raw_transcript"], json.loads(row["analyzed_json"])


def delete_chat_session(session_id: int, user_email: str = "") -> None:
    clean_email = user_email.strip().lower()
    if not clean_email:
        return
    with get_conn() as conn:
        conn.execute(
            "DELETE FROM chat_sessions WHERE id = ? AND user_email = ?",
            (session_id, clean_email),
        )
        conn.execute(
            "DELETE FROM checklist_state WHERE user_email = ? AND session_id = ?",
            (clean_email, int(session_id)),
        )


def set_task_done(item_key: str, is_done: bool, user_email: str = "", session_id: int = 0) -> None:
    clean_email = user_email.strip().lower()
    if not clean_email:
        return
    with get_conn() as conn:
        conn.execute(
            """
            INSERT INTO checklist_state (user_email, session_id, item_key, is_done)
            VALUES (?, ?, ?, ?)
            ON CONFLICT(user_email, session_id, item_key) DO UPDATE SET is_done = excluded.is_done
            """,
            (clean_email, int(session_id), item_key, 1 if is_done else 0),
        )


def get_task_done(item_key: str, user_email: str = "", session_id: int = 0) -> bool:
    clean_email = user_email.strip().lower()
    if not clean_email:
        return False
    with get_conn() as conn:
        row = conn.execute(
            "SELECT is_done FROM checklist_state WHERE user_email = ? AND session_id = ? AND item_key = ?",
            (clean_email, int(session_id), item_key),
        ).fetchone()
        return bool(row["is_done"]) if row else False
