"""CLI entrypoint to launch the ChatSense Flaw Inspector web app."""

from __future__ import annotations

import argparse

import uvicorn


def main() -> None:
    parser = argparse.ArgumentParser(description="Launch ChatSense Flaw Inspector web app")
    parser.add_argument("--host", default="127.0.0.1", help="Bind address (default: 127.0.0.1)")
    parser.add_argument("--port", type=int, default=8512, help="Port number (default: 8512)")
    args = parser.parse_args()
    uvicorn.run("flaw_inspector.server:app", host=args.host, port=args.port, log_level="info")


if __name__ == "__main__":
    main()
