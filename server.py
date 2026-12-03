#!/usr/bin/env python3
"""
Lightweight local server for crimson-startpage.
Serves static files and exposes /api/obsidian/tasks to scan an Obsidian vault
on each page load/refresh, keeping only today's daily note and non-daily notes.
"""

import argparse
import datetime
import functools
import http.server
import json
import os
import re
import urllib.parse
from pathlib import Path

DEFAULT_VAULT = os.environ.get(
    "OBSIDIAN_VAULT_PATH", "/home/qwyno/MyWorkspace/Obsidian_2"
)
EXCLUDED_DIRS = {".obsidian", ".git", ".trash", "99 Система", "90 Архив"}
DAILY_DIR_NAME = "01 Дневник"
TASK_LINE_RE = re.compile(r"^\s*[-*]\s+\[[ xX]\]\s+.+$", re.MULTILINE)


def collect_vault_notes(vault_path: Path, today_iso: str) -> list[dict]:
    """Walk the vault and return notes with tasks, excluding past/future daily notes."""
    if not vault_path.is_dir():
        return []

    def raise_walk_error(error: OSError) -> None:
        raise error

    notes = []
    for root, dirnames, filenames in os.walk(vault_path, onerror=raise_walk_error):
        dirnames[:] = [d for d in sorted(dirnames) if d not in EXCLUDED_DIRS]

        rel_root = Path(root).relative_to(vault_path)
        in_daily = DAILY_DIR_NAME in rel_root.parts

        for filename in sorted(filenames):
            if not filename.lower().endswith((".md", ".txt")):
                continue

            file_path = Path(root) / filename
            stem = file_path.stem

            if in_daily and stem != today_iso:
                continue

            try:
                content = file_path.read_text(encoding="utf-8")
            except UnicodeDecodeError:
                continue

            if not TASK_LINE_RE.search(content):
                continue

            notes.append(
                {
                    "source": stem,
                    "path": (rel_root / filename).as_posix(),
                    "content": content,
                }
            )

    return notes


class StartpageHandler(http.server.SimpleHTTPRequestHandler):
    """Serves static startpage assets and the /api/obsidian/tasks endpoint."""

    def __init__(self, *args, directory: str, vault_path: Path, **kwargs):
        self.vault_path = vault_path
        super().__init__(*args, directory=directory, **kwargs)

    def do_GET(self) -> None:
        parsed = urllib.parse.urlparse(self.path)
        if parsed.path == "/api/obsidian/tasks":
            self._handle_obsidian_tasks()
            return
        super().do_GET()

    def _handle_obsidian_tasks(self) -> None:
        if not self.vault_path.is_dir():
            self._send_api_error("Configured Obsidian vault is unavailable")
            return

        today_iso = datetime.date.today().isoformat()
        try:
            notes = collect_vault_notes(self.vault_path, today_iso)
        except OSError:
            self._send_api_error("Configured Obsidian vault could not be read")
            return
        payload = json.dumps(
            {"today": today_iso, "notes": notes}, ensure_ascii=False
        ).encode("utf-8")

        self.send_response(200)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(payload)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(payload)

    def _send_api_error(self, message: str) -> None:
        payload = json.dumps({"error": message}).encode("utf-8")
        self.send_response(503)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(payload)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(payload)

    def log_message(self, format: str, *args) -> None:
        # Keep console output quiet unless debugging.
        pass


def main() -> None:
    parser = argparse.ArgumentParser(description="Crimson Startpage local server")
    parser.add_argument("--host", default="127.0.0.1", help="Bind host")
    parser.add_argument("--port", type=int, default=8765, help="Bind port")
    parser.add_argument("--vault", default=DEFAULT_VAULT, help="Path to Obsidian vault")
    args = parser.parse_args()

    site_dir = str(Path(__file__).resolve().parent)
    vault_path = Path(args.vault).expanduser().resolve()
    handler = functools.partial(
        StartpageHandler, directory=site_dir, vault_path=vault_path
    )

    server = http.server.ThreadingHTTPServer((args.host, args.port), handler)
    print(f"Crimson Startpage: http://{args.host}:{args.port} (vault: {vault_path})")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nStopped.")


if __name__ == "__main__":
    main()
