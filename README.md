# ChatSense — Universal Chat Intelligence

ChatSense is a Python and Streamlit application backed by local SQLite (`chatsense.db`) for triaging group chat exports (`.txt`, `.csv`, or WhatsApp `.zip`), scoring message relevance, detecting schedule clashes, filtering multilingual messages (English, Hinglish/Hindi, and Tamil-English/Tamil), tracking per-user action checklists, querying chat insights with Gemini or local fallback, and exporting `.txt` digests, `.csv` reports, or `.ics` calendars.

## Tech Stack
- **Frontend & App Framework:** Streamlit (`app.py`)
- **Persistence:** Python `sqlite3` (`db.py` + local `chatsense.db`, zero external database server required)
- **Flaw Inspector Web App:** Standalone Starlette + Uvicorn audit dashboard (`flaw_inspector/`)

## Project Structure
- `app.py` — Authenticated Streamlit workspace, themes (`Daylight Blue`, `Ocean Breeze`, `Midnight Slate`), multi-format parser, schedule clash detector, checklist, Gemini AI assistant, and `.txt`/`.csv`/`.ics` exports
- `db.py` — SQLite connection (`PRAGMA foreign_keys = ON`) and scoped persistence helpers (`users`, `user_profiles`, `chat_sessions`, `checklist_state`)
- `flaw_inspector/` — Standalone HTML/CSS/JS + Starlette/Uvicorn flaw-checker web app
- `requirements.txt` — Python package dependencies with minimum version constraints

## Setup & Run

```bash
pip install -r requirements.txt
streamlit run app.py
```

To run the standalone Flaw Inspector web dashboard independently:

```bash
python -m flaw_inspector --host 127.0.0.1 --port 8512
```
