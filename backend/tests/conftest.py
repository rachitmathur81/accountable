from datetime import UTC, date, datetime

import pytest
from accountable import clock, seed
from accountable.db import make_engine
from accountable.main import create_app
from accountable.tables import metadata
from fastapi.testclient import TestClient

TODAY = date(2026, 12, 22)
NOW = datetime(2026, 12, 22, 15, 0, tzinfo=UTC)


class Clock:
    """Sets the date and time the app sees."""

    def __init__(self, monkeypatch):
        self.monkeypatch = monkeypatch
        self.set(TODAY, NOW)

    def set(self, today: date, now: datetime | None = None) -> None:
        now = now or datetime(today.year, today.month, today.day, 15, tzinfo=UTC)
        self.monkeypatch.setattr(clock, "today", lambda: today)
        self.monkeypatch.setattr(clock, "now", lambda: now)


@pytest.fixture(autouse=True)
def fixed_clock(monkeypatch):
    return Clock(monkeypatch)


@pytest.fixture
def database_url(tmp_path):
    return f"sqlite:///{(tmp_path / 'test.db').as_posix()}"


@pytest.fixture
def client(database_url):
    """The API with an empty database."""
    engine = make_engine(database_url)
    metadata.create_all(engine)
    with engine.begin() as db:
        seed.mark_loaded(db)
    engine.dispose()
    with TestClient(create_app(database_url)) as test_client:
        yield test_client


class Api:
    """Adds records with as little typing as possible, and fails if a call does."""

    def __init__(self, client):
        self.client = client

    def call(self, method, path, body=None, status=200):
        response = self.client.request(method, f"/api{path}", json=body)
        assert response.status_code == status, response.text
        return response.json() if response.content else None

    def get(self, path):
        return self.call("GET", path)

    def patch(self, path, **changes):
        return self.call("PATCH", path, changes)

    def delete(self, path):
        return self.call("DELETE", path, status=204)

    def errors(self, method, path, body):
        return self.call(method, path, body, status=422)["errors"]

    def organization(self, name="Acme", **rest):
        return self.call("POST", "/organizations", {"name": name, **rest}, 201)

    def contact(self, name="Ada", **rest):
        return self.call("POST", "/contacts", {"name": name, **rest}, 201)

    def deal(self, name="Deal", **rest):
        body = {"name": name, "value_cents": 100_000, "close_date": "2027-01-31", **rest}
        return self.call("POST", "/deals", body, 201)

    def activity(self, description="Spoke", **rest):
        body = {"type": "call", "description": description, **rest}
        return self.call("POST", "/activities", body, 201)

    def move(self, deal, stage, before=None):
        body = {"stage": stage, "before_deal_id": before["id"] if before else None}
        return self.call("POST", f"/deals/{deal['id']}/move", body)

    def column(self, stage):
        """The names in a pipeline column, in order. Checks the positions have no gaps."""
        cards = [deal for deal in self.get("/deals") if deal["stage"] == stage]
        assert [card["position"] for card in cards] == list(range(len(cards)))
        return [card["name"] for card in cards]


@pytest.fixture
def api(client):
    return Api(client)
