from __future__ import annotations

import sys
from pathlib import Path
from typing import Iterator

import pytest
from fastapi.testclient import TestClient

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.data.db import Database, set_db
from app.data.seed_data import seed_synthetic_data
from app.main import create_app


@pytest.fixture()
def isolated_db(tmp_path: Path) -> Iterator[Database]:
    db_file = tmp_path / "test_finsaathi.db"
    db = Database(str(db_file))
    db.init_schema()
    seed_synthetic_data(db)
    set_db(db)
    yield db


@pytest.fixture()
def api_client(isolated_db: Database) -> Iterator[TestClient]:
    app = create_app()
    with TestClient(app) as client:
        yield client
