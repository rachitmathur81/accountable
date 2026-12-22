from collections import Counter
from datetime import date

import pytest
from accountable import seed
from accountable.db import make_engine
from accountable.main import create_app
from accountable.tables import metadata
from fastapi.testclient import TestClient
from sqlalchemy import select


@pytest.fixture
def sample(database_url):
    with TestClient(create_app(database_url)) as client:
        yield lambda path: client.get(f"/api{path}").json()


def everything(database_url):
    engine = make_engine(database_url)
    with engine.connect() as db:
        rows = {t.name: [tuple(r) for r in db.execute(select(t))] for t in metadata.sorted_tables}
    engine.dispose()
    return rows


def test_it_covers_what_the_spec_asks_for(sample):
    organizations, contacts, deals = (sample(p) for p in ("/organizations", "/contacts", "/deals"))
    assert 24 <= len(organizations) <= 27
    assert len({o["industry"] for o in organizations}) >= 6
    assert len(contacts) == 60
    assert {c["status"] for c in contacts} == {"lead", "qualified", "customer"}
    assert all(c["email"].endswith("@example.com") for c in contacts)
    assert len(deals) == 60
    assert min(Counter(d["stage"] for d in deals).values()) >= 3
    assert len({d["stage"] for d in deals}) == 6
    assert sum(d["is_late"] for d in deals) in (4, 5)
    assert all(d["organization_id"] and d["contact_id"] for d in deals)


@pytest.mark.parametrize("day", [date(2026, 12, 22), date(2027, 3, 1), date(2028, 2, 29)])
def test_the_dashboard_looks_alive_on_any_day(database_url, fixed_clock, day):
    fixed_clock.set(day)
    with TestClient(create_app(database_url)) as client:
        dashboard = client.get("/api/dashboard").json()
        deals = client.get("/api/deals").json()
    assert all(month["deal_count"] for month in dashboard["months"])
    states = Counter(f["follow_up_state"] for f in dashboard["follow_ups"])
    assert min(states["overdue"], states["today"], states["upcoming"]) >= 2
    assert len(dashboard["recent"]) == 10
    closed = [d for d in deals if d["stage"] in ("won", "lost")]
    assert all(d["close_date"] <= day.isoformat() for d in closed)


def test_there_are_150_activities_and_none_in_the_future(sample, database_url):
    activities = everything(database_url)["activities"]
    assert len(activities) == 150
    assert all(entry["at"] < "2026-12-22" for entry in sample("/dashboard")["recent"])


def test_it_is_the_same_twice_on_one_day(tmp_path):
    copies = []
    for name in ("one", "two"):
        url = f"sqlite:///{(tmp_path / name).as_posix()}.db"
        engine = make_engine(url)
        seed.reset(engine)
        engine.dispose()
        copies.append(everything(url))
    assert copies[0] == copies[1]


def test_changes_survive_a_restart(database_url):
    with TestClient(create_app(database_url)) as client:
        client.patch("/api/organizations/1", json={"name": "Changed"})
    with TestClient(create_app(database_url)) as client:
        assert client.get("/api/organizations/1").json()["name"] == "Changed"


def test_deleted_records_stay_deleted_after_a_restart(database_url):
    paths = ("organizations", "contacts", "deals")
    with TestClient(create_app(database_url)) as client:
        for path in paths:
            for record in client.get(f"/api/{path}").json():
                assert client.delete(f"/api/{path}/{record['id']}").status_code == 204
    with TestClient(create_app(database_url)) as client:
        assert [client.get(f"/api/{path}").json() for path in paths] == [[], [], []]


def test_a_first_start_that_was_interrupted_is_finished(database_url):
    engine = make_engine(database_url)
    metadata.create_all(engine)
    engine.dispose()
    with TestClient(create_app(database_url)) as client:
        assert len(client.get("/api/deals").json()) == 60


def test_the_reset_works_while_the_app_is_running(database_url):
    with TestClient(create_app(database_url)) as client:
        client.delete("/api/deals/1")
        client.post("/api/organizations", json={"name": "Extra"})
        engine = make_engine(database_url)
        seed.reset(engine)
        engine.dispose()
        assert client.get("/api/deals/1").status_code == 200
        assert "Extra" not in {o["name"] for o in client.get("/api/organizations").json()}
