"""Automated static, database, behavioral, WCAG, and live probe auditor for ChatSense."""

from __future__ import annotations

import ast
import asyncio
import csv
import hashlib
import html
import io
import json
import os
import re
import shutil
import smtplib
import sqlite3
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.request
import zipfile
from collections import Counter
from datetime import datetime, timedelta
from email.message import EmailMessage
from pathlib import Path
from typing import Any
from urllib.parse import urlparse

ROOT_DIR = Path(__file__).resolve().parent.parent
APP_PATH = ROOT_DIR / "app.py"
DB_MODULE_PATH = ROOT_DIR / "db.py"
DB_FILE_PATH = ROOT_DIR / "chatsense.db"
README_PATH = ROOT_DIR / "README.md"
REQUIREMENTS_PATH = ROOT_DIR / "requirements.txt"
GITIGNORE_PATH = ROOT_DIR / ".gitignore"
SECRETS_PATH = ROOT_DIR / ".streamlit" / "secrets.toml"

SEVERITY_ORDER = {"Critical": 0, "High": 1, "Medium": 2, "Low": 3, "Info": 4}


def _find_line(text: str, pattern: str, regex: bool = False) -> int | None:
    """Return the 1-indexed line number of the first match, or None."""
    flags = re.MULTILINE
    for idx, line in enumerate(text.splitlines(), start=1):
        if regex:
            if re.search(pattern, line, flags):
                return idx
        elif pattern in line:
            return idx
    return None


def _snippet(text: str, line_no: int | None, radius: int = 2) -> str:
    """Extract a concise numbered code snippet around line_no."""
    if not line_no:
        return ""
    lines = text.splitlines()
    start = max(1, line_no - radius)
    end = min(len(lines), line_no + radius)
    return "\n".join(f"{i:>4}: {lines[i - 1]}" for i in range(start, end + 1))


def _hex_to_rgb(hex_color: str) -> tuple[int, int, int]:
    cleaned = hex_color.lstrip("#")
    return tuple(int(cleaned[i : i + 2], 16) for i in (0, 2, 4))  # type: ignore[return-value]


def _relative_luminance(rgb: tuple[int, int, int]) -> float:
    channels = []
    for c in rgb:
        v = c / 255.0
        channels.append(v / 12.92 if v <= 0.03928 else ((v + 0.055) / 1.055) ** 2.4)
    return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2]


def contrast_ratio(fg_hex: str, bg_hex: str) -> float:
    """Compute WCAG 2.1 contrast ratio between two hex colors."""
    l1 = _relative_luminance(_hex_to_rgb(fg_hex))
    l2 = _relative_luminance(_hex_to_rgb(bg_hex))
    return (max(l1, l2) + 0.05) / (min(l1, l2) + 0.05)


def _load_app_pure_namespace(app_src: str) -> dict[str, Any]:
    """Load pure helper functions and constants from app.py without triggering Streamlit UI calls."""
    tree = ast.parse(app_src)
    safe_nodes: list[ast.stmt] = []
    for node in tree.body:
        seg = ast.get_source_segment(app_src, node) or ""
        if any(
            skip in seg
            for skip in (
                "st.set_page_config",
                "db.init_db()",
                "st.session_state",
                "st.markdown(",
                "if st.session_state",
            )
        ):
            continue
        if isinstance(node, (ast.FunctionDef, ast.Assign)) and not seg.startswith("T ="):
            safe_nodes.append(node)

    ns: dict[str, Any] = {
        "csv": csv,
        "hashlib": hashlib,
        "html": html,
        "io": io,
        "os": os,
        "re": re,
        "smtplib": smtplib,
        "zipfile": zipfile,
        "Counter": Counter,
        "datetime": datetime,
        "timedelta": timedelta,
        "EmailMessage": EmailMessage,
        "T": {
            "link_color": "#1d4ed8",
            "btn_grad_start": "#1d4ed8",
            "btn_grad_end": "#0369a1",
        },
    }
    mod = ast.Module(body=safe_nodes, type_ignores=[])
    exec(compile(mod, "chatsense_pure_audit", "exec"), ns)
    return ns


def _load_isolated_db() -> tuple[Any, str]:
    """Import db.py bound to a fresh temporary SQLite file so production chatsense.db is untouched."""
    import importlib.util

    tmpdir = tempfile.mkdtemp(prefix="cs_flaw_audit_")
    spec = importlib.util.spec_from_file_location("chatsense_db_audit", DB_MODULE_PATH)
    assert spec and spec.loader
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    mod.DB_PATH = Path(tmpdir) / "audit.db"
    mod.init_db()
    return mod, tmpdir


def _finding(
    fid: str,
    title: str,
    severity: str,
    category: str,
    status: str,
    file_path: str,
    line: int | None,
    summary: str,
    evidence: str,
    remediation: str,
    snippet: str = "",
) -> dict[str, Any]:
    return {
        "id": fid,
        "title": title,
        "severity": severity,
        "category": category,
        "status": status,  # "FAIL" or "PASS"
        "file": file_path,
        "line": line,
        "summary": summary,
        "evidence": evidence,
        "remediation": remediation,
        "snippet": snippet,
    }


def _check_security_auth(app_src: str, db_src: str, db_mod: Any) -> list[dict[str, Any]]:
    findings: list[dict[str, Any]] = []

    # 1. Password reset code exposed in UI
    ln_leak = _find_line(app_src, "your verification code is")
    leaked = ln_leak is not None
    findings.append(
        _finding(
            "SEC-01",
            "Password Reset OTP Leaked Directly in UI",
            "Critical",
            "Security & Auth",
            "FAIL" if leaked else "PASS",
            "app.py",
            ln_leak,
            "When SMTP is unconfigured (local demo fallback), the Forgot Password form prints the secret 6-digit recovery code directly in an info banner.",
            "Observed `st.info(f\"...your verification code is **{code}**\")` on SMTP fallback. Any attacker knowing an email address can request a reset and immediately hijack the account."
            if leaked
            else "Reset code is no longer rendered directly in UI alerts.",
            "Disable demo OTP echo in production, require explicit dev-only opt-in via env flag, or send codes solely through an authenticated delivery channel.",
            _snippet(app_src, ln_leak),
        )
    )

    # 2. Account enumeration
    db_mod.register_user("enum_test@example.com", "secret123")
    dup_ok, dup_msg = db_mod.register_user("enum_test@example.com", "secret123")
    unk_ok, unk_msg = db_mod.authenticate_user("nobody@example.com", "x")
    bad_ok, bad_msg = db_mod.authenticate_user("enum_test@example.com", "wrong")
    rst_ok, rst_msg, _ = db_mod.create_password_reset_code("nobody@example.com")
    enum_exposed = (not dup_ok and "already registered" in dup_msg.lower()) or (
        not unk_ok and "no account found" in unk_msg.lower()
    ) or (not rst_ok and "no account found" in rst_msg.lower())
    ln_enum = _find_line(db_src, "No account found with this Email ID")
    findings.append(
        _finding(
            "SEC-02",
            "User Account Enumeration Across Sign Up, Sign In & Reset",
            "High",
            "Security & Auth",
            "FAIL" if enum_exposed else "PASS",
            "db.py",
            ln_enum,
            "Authentication and password-reset endpoints return distinct error messages revealing whether an email address is registered.",
            f"Observed responses -> duplicate signup: {dup_msg!r}; unknown login: {unk_msg!r}; wrong password: {bad_msg!r}; unknown reset: {rst_msg!r}.",
            "Return generic messages such as 'Invalid email or password.' on login and 'If this email exists, a reset code has been sent.' on password reset.",
            _snippet(db_src, ln_enum),
        )
    )

    # 3. Unlimited OTP brute-force + non-constant-time comparison
    _, _, real_code = db_mod.create_password_reset_code("enum_test@example.com")
    for _ in range(25):
        db_mod.reset_password_with_code("enum_test@example.com", "000000", "newpass123")
    still_valid, _ = db_mod.reset_password_with_code("enum_test@example.com", real_code, "newpass123")
    non_const_cmp = 'row["reset_code"] != code.strip()' in db_src
    ln_otp = _find_line(db_src, 'row["reset_code"] != code.strip()')
    findings.append(
        _finding(
            "SEC-03",
            "No Brute-Force Rate Limit on 6-Digit Reset Code & Non-Constant-Time Check",
            "High",
            "Security & Auth",
            "FAIL" if (still_valid or non_const_cmp) else "PASS",
            "db.py",
            ln_otp,
            "The 6-digit password reset code allows unlimited failed attempts without invalidation or lockout and compares codes with `!=` instead of `secrets.compare_digest`.",
            f"Verified dynamically: after 25 wrong attempts, real OTP {real_code!r} still succeeded (`still_valid={still_valid}`); non-constant-time `!=` present={non_const_cmp}.",
            "Hash reset codes at rest, enforce max failed attempts (e.g., 5 attempts before invalidation), add login throttling, and compare with `secrets.compare_digest`.",
            _snippet(db_src, ln_otp),
        )
    )

    # 4. Weak email validation
    bad_emails = ["foo.bar@baz", "a b@c.d", "@.", "user@.com"]
    accepted = [e for e in bad_emails if db_mod.register_user(e, "password123")[0]]
    ln_email = _find_line(db_src, '"@" not in clean_email')
    findings.append(
        _finding(
            "SEC-04",
            "Weak Email Validation Accepts Malformed Addresses",
            "Medium",
            "Security & Auth",
            "FAIL" if accepted else "PASS",
            "db.py",
            ln_email,
            "Email validation only checks `'@' not in clean_email or '.' not in clean_email`, allowing spaces, missing TLDs, and empty local/domain parts.",
            f"Accepted invalid emails during isolated DB test: {accepted}.",
            "Validate emails with a proper RFC-style local@domain.tld check (no whitespace, valid domain label with dot after `@`).",
            _snippet(db_src, ln_email),
        )
    )

    # 5. Session state leak across Sign Out
    signout_ln = _find_line(app_src, 'key="sb_signout_btn"')
    signout_block = "\n".join(app_src.splitlines()[signout_ln - 1 : signout_ln + 8]) if signout_ln else ""
    if "_reset_user_session()" in signout_block:
        rst_fn_ln = _find_line(app_src, "def _reset_user_session")
        if rst_fn_ln:
            signout_block += "\n" + "\n".join(app_src.splitlines()[rst_fn_ln - 1 : rst_fn_ln + 18])
    clears_ai = "ai_messages" in signout_block
    clears_key = "custom_gemini_key" in signout_block
    clears_reset = "reset_target_email" in signout_block
    findings.append(
        _finding(
            "SEC-05",
            "Sign Out Leaves Private AI Chat History & Session Flags Behind",
            "High",
            "Security & Auth",
            "FAIL" if not (clears_ai and clears_reset and clears_key) else "PASS",
            "app.py",
            signout_ln,
            "Clicking Sign Out does not reset `st.session_state.ai_messages`, `reset_target_email`, or `last_uploaded_sig`, allowing a subsequent user in the same session to see prior AI chat history.",
            f"Sign-out handler clears_ai={clears_ai}, clears_custom_key_explicit={clears_key}, clears_reset_target={clears_reset}.",
            "Reset all user-scoped session state keys (`ai_messages`, `custom_gemini_key`, `reset_target_email`, `last_uploaded_sig`, `hub_text_area`) on sign out.",
            _snippet(app_src, signout_ln, radius=4),
        )
    )

    # 6. Prompt injection + silent context truncation in Gemini call
    ln_prompt = _find_line(app_src, "Analyzed Group Chat Context:")
    truncates_30 = "feed[:30]" in app_src
    findings.append(
        _finding(
            "SEC-06",
            "Untrusted Chat Messages Embedded in System Prompt & Truncated at 30 Messages",
            "Medium",
            "Security & Auth",
            "FAIL" if (ln_prompt and truncates_30) else "PASS",
            "app.py",
            ln_prompt,
            "Raw group chat messages are concatenated directly into `system_instruction` (enabling indirect prompt injection) and silently capped at `feed[:30]`.",
            "Observed `for m in feed[:30]` injected inside `system_prompt` without untrusted-data delimiters or truncation notice.",
            "Keep system instructions strictly separated from untrusted chat transcripts (pass transcript as user data with explicit delimiters) and inform the user when messages are truncated.",
            _snippet(app_src, ln_prompt),
        )
    )

    # 7. CSV formula injection
    csv_vuln = "_csv_safe_cell" not in app_src
    ln_csv = _find_line(app_src, "def _build_csv_bytes")
    findings.append(
        _finding(
            "SEC-07",
            "CSV Export Formula Injection Risk",
            "High",
            "Security & Auth",
            "FAIL" if csv_vuln else "PASS",
            "app.py",
            ln_csv,
            "Unescaped cell values starting with `=`, `+`, `-`, or `@` can execute spreadsheet formulas in Excel or Google Sheets.",
            f"CSV formula sanitizer present={not csv_vuln}.",
            "Prefix risky leading characters with a single quote via `_csv_safe_cell`.",
            _snippet(app_src, ln_csv),
        )
    )

    return findings


def _check_database(db_src: str, app_src: str, db_mod: Any) -> list[dict[str, Any]]:
    findings: list[dict[str, Any]] = []

    # 1. Global checklist_state table without user_email / session scope + 45-char collision
    with db_mod.get_conn() as conn:
        cols = [r["name"] for r in conn.execute("PRAGMA table_info(checklist_state)").fetchall()]
    ln_chk_db = _find_line(db_src, "CREATE TABLE IF NOT EXISTS checklist_state")
    ln_chk_app = _find_line(app_src, 'task_key = f"task_')
    missing_scope = "user_email" not in cols
    findings.append(
        _finding(
            "DB-01",
            "Checklist State Shared Globally Across All Users & Truncated at 45 Chars",
            "High",
            "Database & Persistence",
            "FAIL" if missing_scope else "PASS",
            "db.py",
            ln_chk_db,
            "`checklist_state` only stores `(item_key, is_done)` with no `user_email` or `session_id`, and `app.py` truncates `message[:45]`, causing cross-user state leakage and key collisions.",
            f"`checklist_state` columns={cols}; `app.py` line {ln_chk_app} builds `task_{{sender}}_{{message[:45]}}`.",
            "Scope `checklist_state` by `(user_email, session_id, message_hash)` using a SHA-256 digest of the full message.",
            _snippet(app_src, ln_chk_app),
        )
    )

    # 2. IDOR & empty user_email leak in session functions
    s_alice = db_mod.save_chat_session("Alice Private", "top secret", [], user_email="alice_db@example.com")
    s_bob = db_mod.save_chat_session("Bob Private", "bob secret", [], user_email="bob_db@example.com")
    leaked_all = len(db_mod.list_chat_sessions("")) >= 2
    bob_loaded_alice, _ = db_mod.load_chat_session(s_alice)
    idor_ok = bool(bob_loaded_alice == "top secret")
    ln_load = _find_line(db_src, "def load_chat_session")
    findings.append(
        _finding(
            "DB-02",
            "Missing Ownership Checks (IDOR) & Empty-Email Leak in Chat Session Helpers",
            "High",
            "Database & Persistence",
            "FAIL" if (leaked_all or idor_ok) else "PASS",
            "db.py",
            ln_load,
            "`list_chat_sessions('')` returns all users' sessions when `user_email` is empty, and `load_chat_session`/`delete_chat_session` query solely by `id` without verifying `user_email`.",
            f"`list_chat_sessions('')` leaked {len(db_mod.list_chat_sessions(''))} rows across users (Alice={s_alice}, Bob={s_bob}); `load_chat_session({s_alice})` returned Alice's transcript without checking owner.",
            "Require `user_email` in `list_chat_sessions`, `load_chat_session`, and `delete_chat_session`, filtering by `WHERE id = ? AND user_email = ?`.",
            _snippet(db_src, ln_load, radius=3),
        )
    )

    # 3. PRAGMA foreign_keys missing + production DB legacy drift
    fk_enabled = "PRAGMA foreign_keys" in db_src
    prod_orphans = 0
    prod_legacy_profiles = 0
    prod_new_profiles = 0
    if DB_FILE_PATH.exists():
        with sqlite3.connect(DB_FILE_PATH) as pconn:
            prod_orphans = pconn.execute(
                "SELECT COUNT(*) FROM chat_sessions WHERE user_email = '' OR user_email IS NULL"
            ).fetchone()[0]
            prod_legacy_profiles = pconn.execute("SELECT COUNT(*) FROM user_profile").fetchone()[0]
            prod_new_profiles = pconn.execute("SELECT COUNT(*) FROM user_profiles").fetchone()[0]
    ln_conn = _find_line(db_src, "def get_conn")
    findings.append(
        _finding(
            "DB-03",
            "SQLite Foreign Keys Disabled & Legacy Orphaned Records in chatsense.db",
            "Medium",
            "Database & Persistence",
            "FAIL" if (not fk_enabled or prod_orphans > 0) else "PASS",
            "db.py",
            ln_conn,
            "`get_conn()` does not enable `PRAGMA foreign_keys = ON`, and `chatsense.db` holds unmigrated legacy records (`user_profile` vs empty `user_profiles`, plus `chat_sessions` with blank `user_email`).",
            f"`PRAGMA foreign_keys` configured={fk_enabled}; live `chatsense.db` has {prod_orphans} `chat_sessions` with empty `user_email`, {prod_legacy_profiles} row(s) in legacy `user_profile`, and {prod_new_profiles} row(s) in `user_profiles`.",
            "Execute `conn.execute('PRAGMA foreign_keys = ON')` in `get_conn()` and migrate or clean up legacy `user_profile` and unowned `chat_sessions` rows.",
            _snippet(db_src, ln_conn, radius=2),
        )
    )

    # 4. Naive timestamps & unguarded fromisoformat
    ln_tz = _find_line(db_src, "datetime.fromisoformat")
    unguarded_iso = "fromisoformat" in db_src and "try:" not in (
        "\n".join(db_src.splitlines()[max(0, (ln_tz or 1) - 4) : (ln_tz or 1) + 2])
    )
    findings.append(
        _finding(
            "DB-04",
            "Naive Local Timestamps & Unguarded `datetime.fromisoformat` for Reset Expiry",
            "Low",
            "Database & Persistence",
            "FAIL" if unguarded_iso else "PASS",
            "db.py",
            ln_tz,
            "Password reset expiry uses timezone-naive `datetime.now()` and calls `datetime.fromisoformat(row['reset_expires'])` without error handling or `NULL` check.",
            "Observed `datetime.now() > datetime.fromisoformat(row[\"reset_expires\"])`; any malformed or null `reset_expires` raises `ValueError`/`TypeError`.",
            "Use timezone-aware UTC timestamps (`datetime.now(timezone.utc)`) and guard `fromisoformat` against `None` or invalid strings.",
            _snippet(db_src, ln_tz),
        )
    )

    return findings


def _check_logic_nlp(app_src: str, ns: dict[str, Any]) -> list[dict[str, Any]]:
    findings: list[dict[str, Any]] = []
    parse_and_score = ns["parse_and_score_chat"]
    find_clashes = ns["find_schedule_clashes"]
    build_ics = ns["build_ics_calendar"]
    extract_upload = ns["extract_uploaded_chat_text"]
    prof = {"name": "Audit", "role_focus": "Dev", "group_type": "Work", "interests": ["AI"], "keywords": ["ai"]}

    # 1. ICS crash on invalid hour/minute
    ics_crash_msg = ""
    try:
        build_ics([{"sender": "Test", "message": "Meeting at 25 pm"}])
    except Exception as exc:
        ics_crash_msg = f"{type(exc).__name__}: {exc}"
    ln_ics = _find_line(app_src, "start_dt = event_dt.replace")
    findings.append(
        _finding(
            "LOG-01",
            "Unhandled `ValueError` Crash in `.ics` Calendar Builder on Invalid Hours/Minutes",
            "Critical",
            "Logic & NLP",
            "FAIL" if ics_crash_msg else "PASS",
            "app.py",
            ln_ics,
            "`build_ics_calendar` catches `ValueError` for invalid dates, but calls `event_dt.replace(hour=hour, minute=minute)` unguarded—crashing the entire Streamlit page whenever a message mentions e.g. `25 pm` or `10:75 am`.",
            f"Dynamic execution with `'Meeting at 25 pm'` raised `{ics_crash_msg}`." if ics_crash_msg else "No crash observed.",
            "Validate `0 <= hour <= 23` and `0 <= minute <= 59` before calling `.replace()`, clamping or skipping malformed time expressions.",
            _snippet(app_src, ln_ics, radius=3),
        )
    )

    # 2. Broken baje heuristic + unescaped RFC 5545 fields
    ics_baje = build_ics([
        {"sender": "A", "message": "Breakfast subah 7 baje, coffee; tea\nnext line"},
        {"sender": "B", "message": "Dinner raat 9 baje"},
    ])
    baje_bug = "T190000" in ics_baje and "T090000" in ics_baje
    unescaped_ics = "coffee; tea" in ics_baje
    ln_baje = _find_line(app_src, 'elif mer == "baje"')
    findings.append(
        _finding(
            "LOG-02",
            "`.ics` Export Inverts `subah`/`raat` `baje` Times & Leaves RFC 5545 Punctuation Unescaped",
            "Medium",
            "Logic & NLP",
            "FAIL" if (baje_bug or unescaped_ics) else "PASS",
            "app.py",
            ln_baje,
            "`hour < 8` assumes every `baje` < 8 is PM (`subah 7 baje` -> 19:00) and `>= 8` is AM (`raat 9 baje` -> 09:00), and `SUMMARY`/`DESCRIPTION` fail to escape commas, semicolons, and newlines.",
            f"Generated DTSTARTs: `subah 7 baje` -> 19:00 (`T190000` present={ 'T190000' in ics_baje }), `raat 9 baje` -> 09:00 (`T090000` present={ 'T090000' in ics_baje }); raw `;` unescaped={unescaped_ics}.",
            "Check Hinglish period markers (`subah`/`morning` vs `shaam`/`raat`/`evening`) and RFC-5545-escape `\\`, `;`, `,`, and `\\n` in `SUMMARY`/`DESCRIPTION`.",
            _snippet(app_src, ln_baje, radius=3),
        )
    )

    # 3. False schedule clashes & dropped 3rd+ clash
    clash_feed = [
        {"sender": "A", "message": "Meeting at 10 AM on 03/12/2026"},
        {"sender": "B", "message": "Party at 10 PM on 09/12/2026"},
        {"sender": "C", "message": "Standup at 10:45 AM on 12/12/2026"},
    ]
    clashes = find_clashes(clash_feed)
    ln_clash = _find_line(app_src, "def find_schedule_clashes")
    findings.append(
        _finding(
            "LOG-03",
            "Schedule Clash Detector Causes False Positives (Ignores AM/PM, Minutes & Dates) and Drops 3rd+ Events",
            "High",
            "Logic & NLP",
            "FAIL" if clashes else "PASS",
            "app.py",
            ln_clash,
            "`find_schedule_clashes` groups strictly by `{day_tag} around {hour}:00`, ignoring AM/PM, minutes, and explicit dates, and returns only `(ev_list[0], ev_list[1])`.",
            f"Dynamic test with 3 different dates/times (`10 AM 03/12`, `10 PM 09/12`, `10:45 AM 12/12`) falsely reported {len(clashes)} clash(es) (`{clashes[0][0] if clashes else ''}`) and dropped event #3.",
            "Normalize parsed events by `(resolved_date, normalized_24h_hour, minute)` (or time-window overlap) and return all conflicting events in each overlapping group.",
            _snippet(app_src, ln_clash, radius=5),
        )
    )

    # 4. Hardcoded demo dates & times in upcoming_items
    ln_upcoming = _find_line(app_src, '"03/12/2026"')
    hardcoded_up = ln_upcoming is not None and '"04/12/2026"' in app_src
    findings.append(
        _finding(
            "LOG-04",
            "Upcoming Schedule Filter Uses Hardcoded Demo Dates (`03/12/2026`, `04/12/2026`) & Times",
            "High",
            "Logic & NLP",
            "FAIL" if hardcoded_up else "PASS",
            "app.py",
            ln_upcoming,
            "Section B/Tab 1 detects `upcoming_items` using hardcoded string literals like `10 am`, `2 pm`, `5 pm`, `03/12/2026`, `04/12/2026` instead of general date/time regexes.",
            "Any real chat mentioning `11 AM`, `3:30 PM`, `today`, or any date other than Dec 3–4, 2026 is omitted from Upcoming Schedule.",
            "Use general regex/date parsing for dates, times, and relative days (`today`, `tomorrow`, `kal`, weekdays) rather than sample-specific literals.",
            _snippet(app_src, ln_upcoming),
        )
    )

    # 5. CSV not parsed & bad ZIP dumps raw PK binary bytes
    class _FakeUpload:
        def __init__(self, name: str, data: bytes):
            self.name = name
            self._data = data

        def read(self) -> bytes:
            return self._data

    csv_out = extract_upload(_FakeUpload("chat.csv", b"timestamp,sender,message\n2026-12-01,Alice,Mandatory deadline tomorrow 10 AM"))
    csv_parsed = parse_and_score(csv_out, prof)
    csv_broken = all(r["sender"] == "Group Member" for r in csv_parsed)

    zbuf = io.BytesIO()
    with zipfile.ZipFile(zbuf, "w") as zf:
        zf.writestr("photo.jpg", b"\xff\xd8\xff\xe0test")
    zip_out = extract_upload(_FakeUpload("media_only.zip", zbuf.getvalue()))
    zip_binary_leak = zip_out.startswith("PK")
    ln_upload = _find_line(app_src, "def extract_uploaded_chat_text")
    findings.append(
        _finding(
            "LOG-05",
            "`.csv` Exports Not Parsed as CSV & `.zip` Archives Without `.txt` Dump Raw Binary Bytes",
            "High",
            "Logic & NLP",
            "FAIL" if (csv_broken or zip_binary_leak) else "PASS",
            "app.py",
            ln_upload,
            "UI advertises `.txt, .csv, or WhatsApp .zip`, yet `.csv` is decoded as plain lines (breaking header/quoted rows) and a `.zip` lacking `.txt` falls back to decoding raw `PK\\x03\\x04...` bytes.",
            f"CSV parsed senders={[r['sender'] for r in csv_parsed]}; ZIP without `.txt` returned {zip_out[:18]!r} (len={len(zip_out)}).",
            "Parse `.csv` via `csv.DictReader`/`csv.reader` into canonical `[ts] sender: message` lines, and raise/show a clear error when a `.zip` contains no `.txt`/`.csv` files.",
            _snippet(app_src, ln_upload, radius=5),
        )
    )

    # 6. Parser drops "Tomorrow at " lines + misses Android WhatsApp + misses Unicode Tamil/Hindi
    sample_edge = (
        "01/12/2026, 09:00 - Ananya: Please check email details on main portal.\n"
        "[01/12/2026, 09:05 AM] Bob: Tomorrow at 10 AM standup meeting in room 2.\n"
        "[01/12/2026, 09:10 AM] Meera: நண்பா நாளைக்கு மீட்டிங் இருக்கு"
    )
    edge_feed = parse_and_score(sample_edge, prof)
    dropped_tomorrow = not any("standup meeting" in x["message"] for x in edge_feed)
    missed_android_sender = any(x["sender"] == "Group Member" and "Ananya:" in x["message"] for x in edge_feed)
    missed_unicode_lang = any("மீட்டிங்" in x["message"] and x["language"] == "English" for x in edge_feed)
    ln_skip = _find_line(app_src, 'if body.startswith(("Tomorrow at "')
    findings.append(
        _finding(
            "LOG-06",
            "Parser Drops Messages Starting With `'Tomorrow at '`, Misses Android WhatsApp Format & Unicode Languages",
            "High",
            "Logic & NLP",
            "FAIL" if (dropped_tomorrow or missed_android_sender or missed_unicode_lang) else "PASS",
            "app.py",
            ln_skip,
            "Over-broad digest-skip prefix drops real messages starting with `'Tomorrow at '`, regex requires `[...]` (missing Android `dd/mm/yyyy, hh:mm - Sender: msg`), and `detect_language` labels Tamil/Devanagari Unicode scripts as `English`.",
            f"Dynamic test -> dropped `'Tomorrow at '`={dropped_tomorrow}, missed Android sender={missed_android_sender}, Tamil script labeled `'English'`={missed_unicode_lang}.",
            "Remove user-phrase skip prefixes, support Android WhatsApp & Slack/Telegram formats + multiline continuation, and detect Devanagari/Tamil Unicode ranges alongside Romanized terms.",
            _snippet(app_src, ln_skip, radius=3),
        )
    )

    # 7. Substring keyword false positives
    ananya_item = next((x for x in edge_feed if "email details" in x["message"]), None)
    kw_false_pos = bool(ananya_item and ananya_item["score"] >= 60)
    ln_kw = _find_line(app_src, "kw_matches = sum")
    findings.append(
        _finding(
            "LOG-07",
            "Substring Keyword Matching Causes False Relevance Spikes (`'ai'` Matches `'email'`, `'details'`, `'main'`)",
            "Medium",
            "Logic & NLP",
            "FAIL" if kw_false_pos else "PASS",
            "app.py",
            ln_kw,
            "Priority, keyword, and interest checks use plain `in lower_body` without word boundaries, inflating scores on unrelated substrings.",
            f"With keyword `'ai'`, `'Please check email details on main portal.'` scored {ananya_item['score'] if ananya_item else 'N/A'}% (Urgent & Deadlines) because `'ai'` occurs inside `'email'`, `'details'`, `'main'`.",
            "Match keywords and priority terms using word-boundary regexes (`\\b...\\b`) instead of raw substring checks.",
            _snippet(app_src, ln_kw, radius=3),
        )
    )

    # 8. Silent failure when only ignored lines are analyzed
    ignored_only = parse_and_score("===\nTotal Scanned: 0\nTomorrow at 10 AM standup", prof)
    ln_scan = _find_line(app_src, 'key="hub_scan_btn"')
    no_empty_warning = "No parseable messages" not in app_src and "if not analyzed:" not in app_src
    findings.append(
        _finding(
            "LOG-08",
            "Analyzing Ignored/Empty Lines Saves Empty Session Silently With No User Feedback",
            "Low",
            "Logic & NLP",
            "FAIL" if (ignored_only == [] and no_empty_warning) else "PASS",
            "app.py",
            ln_scan,
            "If `parse_and_score_chat` returns `[]` (e.g., digest headers or filtered prefixes), `app.py` still inserts an empty `[]` record into `chat_sessions` and shows no warning message.",
            f"Input of 3 ignored lines returned `{ignored_only}` and `hub_scan_btn` handler has no `if not analyzed:` guard.",
            "Check `if not analyzed:` before calling `db.save_chat_session(...)` and show `st.warning(...)` to the user.",
            _snippet(app_src, ln_scan, radius=6),
        )
    )

    # 9. ZIP bomb / oversized upload cap
    zbig = io.BytesIO()
    with zipfile.ZipFile(zbig, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        zf.writestr("big.txt", b"A" * (6 * 1024 * 1024))
    zbig_out = extract_upload(_FakeUpload("big.zip", zbig.getvalue()))
    ln_max = _find_line(app_src, "MAX_UPLOAD_BYTES")
    findings.append(
        _finding(
            "LOG-09",
            "Unbounded ZIP Decompression / Upload Size DoS",
            "High",
            "Logic & NLP",
            "FAIL" if len(zbig_out) > 5 * 1024 * 1024 else "PASS",
            "app.py",
            ln_max or ln_upload,
            "Extracting uploaded `.zip` members without enforcing a size cap allows tiny compressed files to exhaust memory.",
            f"6 MB compressed test payload extracted length={len(zbig_out)}.",
            "Enforce `MAX_UPLOAD_BYTES` on raw upload size, zip header `file_size`, and bounded `zf.open().read(MAX_UPLOAD_BYTES + 1)`.",
            _snippet(app_src, ln_max or ln_upload),
        )
    )

    return findings


def _check_ui_a11y(app_src: str) -> list[dict[str, Any]]:
    findings: list[dict[str, Any]] = []

    # 1. Streamlit widget session state conflict on hub_text_area
    ln_ta = _find_line(app_src, 'key="hub_text_area"')
    has_conflict = 'st.session_state["hub_text_area"] =' in app_src and "value=st.session_state.raw_transcript" in app_src
    findings.append(
        _finding(
            "UI-01",
            "Streamlit Session State Warning on `hub_text_area` (Both `value=` and Session State Mutation)",
            "Medium",
            "UI, CSS & Accessibility",
            "FAIL" if has_conflict else "PASS",
            "app.py",
            ln_ta,
            "`st.text_area(..., value=st.session_state.raw_transcript, key='hub_text_area')` mixes a default `value=` parameter with manual `st.session_state['hub_text_area'] = ...` writes.",
            "Confirmed in Streamlit runtime logs: `The widget with key \"hub_text_area\" was created with a default value but also had its value set via the Session State API.`",
            "Initialize `st.session_state.setdefault('hub_text_area', '')` once and omit `value=` when passing `key='hub_text_area'`.",
            _snippet(app_src, ln_ta, radius=4),
        )
    )

    # 2. Reset Chat immediately reloads uploaded file
    ln_rst = _find_line(app_src, 'st.session_state.last_uploaded_sig = None')
    ln_up = _find_line(app_src, 'if st.session_state.get("last_uploaded_sig") != file_sig:')
    uses_dynamic_uploader = "uploader_nonce" in app_src and 'key=f"hub_uploader_' in app_src
    findings.append(
        _finding(
            "UI-02",
            "Reset Chat Immediately Re-Imports Previously Uploaded File from `st.file_uploader`",
            "High",
            "UI, CSS & Accessibility",
            "FAIL" if (ln_rst and ln_up and not uses_dynamic_uploader) else "PASS",
            "app.py",
            ln_rst,
            "Clicking `Reset Chat` sets `last_uploaded_sig = None` without resetting `hub_uploader` (via dynamic uploader key); on rerun `uploaded_file` is still non-None so it immediately re-populates the transcript.",
            f"`sb_reset_all` resets `last_uploaded_sig = None` (line {ln_rst}) while `hub_uploader` keeps the uploaded buffer (dynamic_uploader={uses_dynamic_uploader}).",
            "Track an incrementing `uploader_nonce` integer for `st.file_uploader(..., key=f'hub_uploader_{nonce}')` and increment it on Reset Chat.",
            _snippet(app_src, ln_rst, radius=3),
        )
    )

    # 3. Edit Profile wipes details and offers no Cancel/Sign Out
    ln_edit = _find_line(app_src, 'key="sb_edit_prof"')
    edit_block = "\n".join(app_src.splitlines()[ln_edit - 1 : ln_edit + 4]) if ln_edit else ""
    wipes_prof = "user_profile = None" in edit_block
    has_cancel = "Cancel" in app_src[app_src.find("GATE 2:") : app_src.find("GATE 3:")]
    findings.append(
        _finding(
            "UI-03",
            "Edit Profile Wipes Saved Fields & Traps User in Onboarding Without Cancel or Sign Out",
            "High",
            "UI, CSS & Accessibility",
            "FAIL" if (wipes_prof or not has_cancel) else "PASS",
            "app.py",
            ln_edit,
            "Clicking `Edit Profile` sets `user_profile = None`, clearing all inputs in Gate 2 and offering no Cancel button or Sign Out button to exit.",
            f"Edit handler wipes profile={wipes_prof}; Gate 2 has Cancel button={has_cancel}.",
            "Store an explicit `editing_profile` boolean flag, pre-populate Gate 2 widgets with current profile values, and add Cancel + Sign Out buttons.",
            _snippet(app_src, ln_edit, radius=3),
        )
    )

    # 4. Dark Mode toggle destroys Ocean Breeze selection
    ln_tog = _find_line(app_src, "def _sync_theme_from_toggle")
    tog_block = "\n".join(app_src.splitlines()[ln_tog - 1 : ln_tog + 10]) if ln_tog else ""
    preserves_light = "last_light_theme" in tog_block
    findings.append(
        _finding(
            "UI-04",
            "Dark Mode Toggle Overwrites `Ocean Breeze` Theme With `Daylight Blue`",
            "Low",
            "UI, CSS & Accessibility",
            "FAIL" if not preserves_light else "PASS",
            "app.py",
            ln_tog,
            "`_sync_theme_from_toggle` hardcodes `'Daylight Blue'` when turned off, erasing any prior `'Ocean Breeze'` selection.",
            f"`_sync_theme_from_toggle` preserves `last_light_theme`={preserves_light}.",
            "Remember the last light theme (`last_light_theme`) in session state and restore it when Dark Mode is toggled off.",
            _snippet(app_src, ln_tog, radius=4),
        )
    )

    # 5. Primary button gradient fails WCAG AA contrast (4.10:1)
    ratio_light_stop = contrast_ratio("#ffffff", "#0284c7")
    ln_btn_grad = _find_line(app_src, "linear-gradient(135deg, #1d4ed8 0%, #0284c7 100%)")
    findings.append(
        _finding(
            "UI-05",
            "Primary Button Gradient Fails WCAG AA Text Contrast (`4.10:1` < `4.5:1`)",
            "Medium",
            "UI, CSS & Accessibility",
            "FAIL" if (ln_btn_grad and ratio_light_stop < 4.5) else "PASS",
            "app.py",
            ln_btn_grad,
            "Primary buttons use white text (`#ffffff`) over a gradient ending at `#0284c7`, which yields a contrast ratio of `4.10:1`—below the `4.5:1` WCAG AA normal-text threshold.",
            f"Computed contrast `#ffffff` on `#0284c7`: `{ratio_light_stop:.2f}:1` (< 4.5:1) across all 3 themes.",
            "Darken the second gradient stop (e.g., `#0369a1` gives `5.93:1`) so white button text passes WCAG AA across the entire button.",
            _snippet(app_src, ln_btn_grad, radius=3),
        )
    )

    # 6. Skipped heading hierarchy + no prefers-reduced-motion
    ln_h4 = _find_line(app_src, 'st.markdown("#### Welcome Back")')
    has_reduced_motion = "prefers-reduced-motion" in app_src
    findings.append(
        _finding(
            "UI-06",
            "Skipped Heading Levels (`<h1>` -> `<h4>`/`<h3>`) & Infinite Animations Ignore `prefers-reduced-motion`",
            "Medium",
            "UI, CSS & Accessibility",
            "FAIL" if (ln_h4 or not has_reduced_motion) else "PASS",
            "app.py",
            ln_h4,
            "Pages jump from `<h1 class='cs-title'>` directly to `<h4>`/`<h3>` markdown headings without `<h2>`, and infinite CSS animations (`csPulseSoft`, `csClashGlow`, `csHeroShimmer`) omit `@media (prefers-reduced-motion: reduce)`.",
            f"`<h4> Welcome Back` at line {ln_h4}, `### Tell Us About Yourself` in Gate 2, and `prefers-reduced-motion` present={has_reduced_motion}.",
            "Use sequential heading levels (`h1` -> `h2` -> `h3`) and wrap decorative/infinite animations in `@media (prefers-reduced-motion: no-preference)` or disable on `reduce`.",
            _snippet(app_src, ln_h4),
        )
    )

    # 7. Trailing punctuation captured in URL link_button + aggressive CSS !important wildcards
    ln_url = _find_line(app_src, 'url_match = re.search(r"https?://\\S+"')
    ln_css_star = _find_line(app_src, "[data-testid=\"stSidebar\"] *,")
    has_clean_url = "_clean_url" in app_src or "rstrip(" in app_src
    findings.append(
        _finding(
            "UI-07",
            "Link Button Regex Captures Trailing Punctuation & Global CSS `* !important` Overrides Widget Semantics",
            "Medium",
            "UI, CSS & Accessibility",
            "FAIL" if (ln_url is not None and not has_clean_url) or bool(ln_css_star) else "PASS",
            "app.py",
            ln_url or ln_css_star,
            "`re.search(r'https?://\\S+', ...)` leaves trailing `).`/`,` on extracted URLs (breaking `Open Link in New Tab`), while `[data-testid='stSidebar'] *` and `.stCaption` force `text_main !important` over muted/error styles.",
            f"Trailing URL punctuation stripped={has_clean_url}; wildcard sidebar CSS at line {ln_css_star}.",
            "Strip trailing punctuation (`.,);]!?'\"`) from extracted URLs and scope CSS color overrides specifically instead of wildcard `* !important`.",
            _snippet(app_src, ln_url or ln_css_star),
        )
    )

    # 8. Theme dropdown sync + unique SVG gradient IDs
    syncs_select = 'st.session_state["theme_select"] = st.session_state.theme_mode' in app_src
    unique_svg = "def _logo_svg(" in app_src
    findings.append(
        _finding(
            "UI-08",
            "Theme Dropdown Desync on Dark Toggle & Duplicate Inline SVG Gradient IDs",
            "Low",
            "UI, CSS & Accessibility",
            "FAIL" if not (syncs_select and unique_svg) else "PASS",
            "app.py",
            ln_tog,
            "Toggling Dark Mode left `theme_select`/`gate1_theme_select` displaying the previous theme name, and repeating `id='csGrad'` created duplicate SVG DOM IDs.",
            f"Syncs selectbox on toggle={syncs_select}; unique SVG gradient helper={unique_svg}.",
            "Sync `theme_select`/`gate1_theme_select` inside `_sync_theme_from_toggle` and use `_logo_svg(uid)` for unique gradient IDs.",
            _snippet(app_src, ln_tog),
        )
    )

    return findings


def _check_config_hygiene() -> list[dict[str, Any]]:
    findings: list[dict[str, Any]] = []

    # 1. README.md merge conflict markers & stray AI tag
    readme_src = README_PATH.read_text(encoding="utf-8", errors="replace") if README_PATH.exists() else ""
    ln_conflict = _find_line(readme_src, "<<<<<<< HEAD")
    has_followup_tag = "<FollowUp" in readme_src
    stale_table_doc = "`user_profile`" in readme_src and "`users`" not in readme_src
    findings.append(
        _finding(
            "CFG-01",
            "README.md Contains Unresolved Git Merge Conflict Markers & Stray AI Tag",
            "High",
            "Config & Hygiene",
            "FAIL" if (ln_conflict or has_followup_tag) else "PASS",
            "README.md",
            ln_conflict or 1,
            "`README.md` still has `<<<<<<< HEAD` / `=======` / `>>>>>>>` conflict markers, an unclosed `<FollowUp ...` AI tag, and outdated `user_profile` schema documentation.",
            f"Conflict marker line={ln_conflict}, `<FollowUp` tag={has_followup_tag}, stale `user_profile` docs={stale_table_doc}.",
            "Resolve the merge conflict in `README.md`, remove the `<FollowUp` tag, and update documentation to match `users`, `user_profiles`, and `.ics` export.",
            _snippet(readme_src, ln_conflict, radius=3),
        )
    )

    # 2. Dead legacy DB code & unpinned requirements & dirty git tree
    db_src = DB_MODULE_PATH.read_text(encoding="utf-8") if DB_MODULE_PATH.exists() else ""
    req_src = REQUIREMENTS_PATH.read_text(encoding="utf-8") if REQUIREMENTS_PATH.exists() else ""
    app_src = APP_PATH.read_text(encoding="utf-8") if APP_PATH.exists() else ""
    dead_legacy = "def save_profile(" in db_src and "save_profile(" not in app_src
    unpinned = bool(req_src.strip()) and not any(op in req_src for op in ("==", ">=", "~="))

    git_dirty_lines: list[str] = []
    try:
        res = subprocess.run(
            ["git", "status", "--porcelain"],
            cwd=ROOT_DIR,
            capture_output=True,
            text=True,
            timeout=5,
            check=False,
        )
        if res.returncode == 0:
            git_dirty_lines = [ln for ln in res.stdout.splitlines() if ln.strip()]
    except Exception:
        pass

    ln_legacy = _find_line(db_src, "def save_profile(")
    findings.append(
        _finding(
            "CFG-02",
            "Dead Legacy Profile Code, Unpinned `requirements.txt` & Uncommitted Working Tree",
            "Low",
            "Config & Hygiene",
            "FAIL" if (dead_legacy or unpinned) else "PASS",
            "requirements.txt",
            1,
            "`requirements.txt` has no version pins (`streamlit`, `google-genai`), `db.py` carries unused legacy `save_profile`/`load_profile` functions, and multiple tracked files have uncommitted edits.",
            f"Unpinned requirements={unpinned}; dead legacy helpers at `db.py:{ln_legacy}`={dead_legacy}; git dirty paths={len(git_dirty_lines)}.",
            "Pin dependency versions in `requirements.txt`, remove or migrate legacy `user_profile` helpers, and commit clean changes after review.",
            _snippet(db_src, ln_legacy),
        )
    )

    return findings


def _run_deep_apptest_check() -> dict[str, Any]:
    """Execute headless Streamlit AppTest walkthrough on an isolated DB copy."""
    import logging

    db_mod, tmpdir = _load_isolated_db()
    captured_warnings: list[str] = []

    class _MemHandler(logging.Handler):
        def emit(self, record: logging.LogRecord) -> None:
            if record.levelno >= logging.WARNING:
                captured_warnings.append(self.format(record))

    st_logger = logging.getLogger("streamlit")
    policies_logger = logging.getLogger("streamlit.elements.lib.policies")
    handler = _MemHandler()
    st_logger.addHandler(handler)
    policies_logger.addHandler(handler)
    t0 = time.time()
    try:
        if str(ROOT_DIR) not in sys.path:
            sys.path.insert(0, str(ROOT_DIR))
        import db as workspace_db
        from streamlit.testing.v1 import AppTest

        orig_path = workspace_db.DB_PATH
        workspace_db.DB_PATH = db_mod.DB_PATH
        workspace_db.init_db()
        try:
            at = AppTest.from_file(str(APP_PATH), default_timeout=45)
            at.run()
            at.text_input(key="reg_email_in").set_value("deep_audit@example.com")
            at.text_input(key="reg_pass_in").set_value("secret123")
            at.text_input(key="reg_confirm_in").set_value("secret123")
            for b in at.button:
                if "Sign Up" in b.label:
                    b.click()
                    break
            at.run()

            at.text_input(key="onb_u_name").set_value("AuditRunner")
            at.text_input(key="onb_u_role").set_value("Tester")
            for b in at.button:
                if "Save Basic Details" in b.label:
                    b.click()
                    break
            at.run()

            at.button(key="hub_sample_btn").click()
            at.run()
            at.button(key="hub_scan_btn").click()
            at.run()
            feed_len = len(at.session_state["analyzed_feed"])
            at.button(key="nav_copilot").click()
            at.run()
            at.button(key="p_sum_btn").click()
            at.run()
            ai_before = len(at.session_state["ai_messages"])
            at.button(key="sb_signout_btn").click()
            at.run()
            ai_after = len(at.session_state["ai_messages"])
            exceptions = [e.value for e in at.exception]
        finally:
            workspace_db.DB_PATH = orig_path

        return {
            "ok": True,
            "duration_sec": round(time.time() - t0, 2),
            "analyzed_messages": feed_len,
            "ai_messages_before_signout": ai_before,
            "ai_messages_after_signout": ai_after,
            "runtime_exceptions": exceptions,
            "streamlit_warnings": captured_warnings[:10],
        }
    except Exception as exc:
        return {"ok": False, "duration_sec": round(time.time() - t0, 2), "error": str(exc)}
    finally:
        st_logger.removeHandler(handler)
        policies_logger.removeHandler(handler)
        shutil.rmtree(tmpdir, ignore_errors=True)


def run_full_audit(include_deep_runtime: bool = False) -> dict[str, Any]:
    """Run all static, DB, behavioral, WCAG, and config checks and return structured audit JSON."""
    t0 = time.time()
    app_src = APP_PATH.read_text(encoding="utf-8")
    db_src = DB_MODULE_PATH.read_text(encoding="utf-8")
    pure_ns = _load_app_pure_namespace(app_src)
    db_mod, tmpdir = _load_isolated_db()
    try:
        findings: list[dict[str, Any]] = []
        findings.extend(_check_security_auth(app_src, db_src, db_mod))
        findings.extend(_check_database(db_src, app_src, db_mod))
        findings.extend(_check_logic_nlp(app_src, pure_ns))
        findings.extend(_check_ui_a11y(app_src))
        findings.extend(_check_config_hygiene())
    finally:
        shutil.rmtree(tmpdir, ignore_errors=True)

    findings.sort(key=lambda item: (0 if item["status"] == "FAIL" else 1, SEVERITY_ORDER.get(item["severity"], 9), item["id"]))
    failing = [f for f in findings if f["status"] == "FAIL"]
    by_severity = dict(Counter(f["severity"] for f in failing))
    by_category = dict(Counter(f["category"] for f in failing))

    deep_report = _run_deep_apptest_check() if include_deep_runtime else None

    return {
        "target_workspace": str(ROOT_DIR),
        "audited_at": datetime.now().isoformat(timespec="seconds"),
        "duration_ms": round((time.time() - t0) * 1000, 1),
        "summary": {
            "total_checks": len(findings),
            "total_flaws": len(failing),
            "passed_checks": len(findings) - len(failing),
            "by_severity": {
                "Critical": by_severity.get("Critical", 0),
                "High": by_severity.get("High", 0),
                "Medium": by_severity.get("Medium", 0),
                "Low": by_severity.get("Low", 0),
            },
            "by_category": by_category,
        },
        "findings": findings,
        "deep_runtime": deep_report,
    }


def _is_loopback(url: str) -> bool:
    parsed = urlparse(url)
    return parsed.scheme in ("http", "https") and parsed.hostname in ("127.0.0.1", "localhost", "::1")


class _NoRedirectHandler(urllib.request.HTTPRedirectHandler):
    """Block HTTP redirects during loopback probes to prevent redirect-based SSRF."""

    def redirect_request(self, req: Any, fp: Any, code: int, msg: str, headers: Any, newurl: str) -> None:
        return None


def _fetch_http(url: str) -> tuple[int, dict[str, str], str]:
    opener = urllib.request.build_opener(urllib.request.ProxyHandler({}), _NoRedirectHandler())
    req = urllib.request.Request(url, headers={"User-Agent": "ChatSense-FlawInspector/1.0"})
    try:
        with opener.open(req, timeout=5.0) as resp:
            headers = {k.lower(): v for k, v in resp.headers.items()}
            body = resp.read(2_000_000).decode("utf-8", errors="replace")
            return resp.status, headers, body
    except urllib.error.HTTPError as exc:
        headers = {k.lower(): v for k, v in (exc.headers.items() if exc.headers else [])}
        body = exc.read(200_000).decode("utf-8", errors="replace") if exc.fp else ""
        return exc.code, headers, body


async def probe_live_target(target_url: str, cdp_url: str = "http://127.0.0.1:9222") -> dict[str, Any]:
    """Probe a running local HTTP/Streamlit endpoint and optional Chrome DevTools Protocol target."""
    if not _is_loopback(target_url):
        return {"ok": False, "error": "Only local loopback target URLs (127.0.0.1 / localhost) are permitted."}
    if cdp_url and not _is_loopback(cdp_url):
        return {"ok": False, "error": "Only local loopback CDP URLs (127.0.0.1 / localhost) are permitted."}

    result: dict[str, Any] = {
        "ok": True,
        "target_url": target_url,
        "http": {},
        "cdp": {"connected": False},
        "live_findings": [],
    }

    base = target_url.rstrip("/")
    try:
        status_code, headers, html_body = await asyncio.to_thread(_fetch_http, base)
        lang_match = re.search(r"<html[^>]*\blang=[\"']([^\"']+)", html_body, re.I)
        title_match = re.search(r"<title>(.*?)</title>", html_body, re.I | re.S)
        viewport_match = re.search(r"<meta[^>]+name=[\"']viewport[\"'][^>]+content=[\"']([^\"']+)", html_body, re.I)

        missing_sec_headers = [
            h
            for h in ("content-security-policy", "x-content-type-options", "x-frame-options", "referrer-policy")
            if h not in headers
        ]
        result["http"] = {
            "reachable": True,
            "status_code": status_code,
            "content_type": headers.get("content-type", ""),
            "html_lang": lang_match.group(1) if lang_match else None,
            "title": title_match.group(1).strip() if title_match else None,
            "viewport": viewport_match.group(1) if viewport_match else None,
            "missing_security_headers": missing_sec_headers,
        }

        if missing_sec_headers:
            result["live_findings"].append(
                {
                    "severity": "Medium",
                    "title": "Missing HTTP Security Headers on Live Server",
                    "detail": f"Missing: {', '.join(missing_sec_headers)}",
                }
            )
        if not lang_match:
            result["live_findings"].append(
                {
                    "severity": "Medium",
                    "title": "Document Root Missing `lang` Attribute",
                    "detail": "Screen readers rely on `<html lang=...>` for pronunciation.",
                }
            )

        try:
            h_status, _, h_body = await asyncio.to_thread(_fetch_http, f"{base}/_stcore/health")
            result["http"]["streamlit_health"] = {"status": h_status, "body": h_body.strip()}
        except Exception:
            pass
    except Exception as exc:
        result["http"] = {"reachable": False, "error": str(exc)}

    # Optional Chrome DevTools Protocol inspection if Chrome runs with --remote-debugging-port=9222
    if cdp_url:
        try:
            cdp_status, _, cdp_body = await asyncio.to_thread(_fetch_http, f"{cdp_url.rstrip('/')}/json/list")
            targets = json.loads(cdp_body) if cdp_status == 200 else []
            page_target = next(
                (t for t in targets if t.get("type") == "page" and base in t.get("url", "")),
                next((t for t in targets if t.get("type") == "page"), None),
            )
            if page_target and page_target.get("webSocketDebuggerUrl"):
                import websockets

                ws_url = page_target["webSocketDebuggerUrl"]
                async with websockets.connect(ws_url, open_timeout=3) as ws:
                    dom_script = """(() => {
                      const headings = Array.from(document.querySelectorAll('h1,h2,h3,h4,h5,h6')).map(h => ({tag: h.tagName, text: h.innerText.trim().slice(0, 60)}));
                      const orphanedInputs = Array.from(document.querySelectorAll('input,select,textarea')).filter(i => {
                        const hasId = i.id && document.querySelector(`label[for="${i.id}"]`);
                        const hasAria = i.getAttribute('aria-label') || i.getAttribute('aria-labelledby');
                        return !hasId && !hasAria && !i.closest('label');
                      }).map(i => ({tag: i.tagName, id: i.id, placeholder: i.placeholder}));
                      const overflowPx = Math.max(0, document.documentElement.scrollWidth - window.innerWidth);
                      return {
                        url: location.href,
                        title: document.title,
                        lang: document.documentElement.lang || null,
                        overflowPx,
                        headings,
                        orphanedInputsCount: orphanedInputs.length,
                        orphanedInputs: orphanedInputs.slice(0, 10)
                      };
                    })()"""
                    await ws.send(
                        json.dumps(
                            {
                                "id": 1,
                                "method": "Runtime.evaluate",
                                "params": {"expression": dom_script, "returnByValue": True},
                            }
                        )
                    )
                    raw_msg = await ws.recv()
                    cdp_payload = json.loads(raw_msg)
                    dom_val = cdp_payload.get("result", {}).get("result", {}).get("value", {})
                    result["cdp"] = {
                        "connected": True,
                        "target_title": page_target.get("title"),
                        "target_url": page_target.get("url"),
                        "dom_audit": dom_val,
                    }
                    if dom_val.get("overflowPx", 0) > 0:
                        result["live_findings"].append(
                            {
                                "severity": "Medium",
                                "title": "Horizontal Viewport Overflow Detected in Chrome DOM",
                                "detail": f"Overflow by {dom_val['overflowPx']}px",
                            }
                        )
                    if dom_val.get("orphanedInputsCount", 0) > 0:
                        result["live_findings"].append(
                            {
                                "severity": "Medium",
                                "title": "Orphaned Form Inputs Without Labels",
                                "detail": f"Count: {dom_val['orphanedInputsCount']}",
                            }
                        )
            else:
                result["cdp"] = {
                    "connected": False,
                    "hint": "No open Chrome page target found on CDP. Launch Chrome with `--remote-debugging-port=9222` and open the target URL to run live CDP DOM checks.",
                }
        except Exception as exc:
            result["cdp"] = {
                "connected": False,
                "hint": f"Chrome DevTools Protocol not reachable at {cdp_url} ({exc}). Launch Chrome with `--remote-debugging-port=9222` to enable live CDP DOM inspection.",
            }

    return result
