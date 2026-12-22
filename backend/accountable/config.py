"""Settings, read from environment variables."""

import os
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[2]


def database_url() -> str:
    default = REPO_ROOT / "data" / "accountable.db"
    return os.environ.get("DATABASE_URL") or f"sqlite:///{default.as_posix()}"
