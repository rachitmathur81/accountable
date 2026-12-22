from datetime import UTC, date, datetime

import pytest


def descriptions(entries):
    return [entry["description"] for entry in entries]


def test_an_activity_belongs_to_exactly_one_contact_or_deal(api):
    contact, deal = api.contact(), api.deal()
    body = {"type": "note", "description": "Hello"}
    assert "deal_id" in api.errors("POST", "/activities", body)
    both = {**body, "contact_id": contact["id"], "deal_id": deal["id"]}
    assert "deal_id" in api.errors("POST", "/activities", both)
    assert "deal_id" in api.errors("POST", "/activities", {**body, "deal_id": 99})
    assert "contact_id" in api.errors("POST", "/activities", {**body, "contact_id": 99})


def test_it_happened_now_unless_told_otherwise(api):
    deal = api.deal()
    assert api.activity(deal_id=deal["id"])["at"] == "2026-12-22T15:00:00Z"
    earlier = api.activity(deal_id=deal["id"], happened_at="2026-12-20T10:00:00+02:00")
    assert earlier["at"] == "2026-12-20T08:00:00Z"


def test_it_cannot_happen_in_the_future(api):
    deal = api.deal()
    future = {"happened_at": "2026-12-22T15:05:00Z"}
    body = {"type": "note", "description": "Hello", "deal_id": deal["id"], **future}
    assert "happened_at" in api.errors("POST", "/activities", body)
    activity = api.activity(deal_id=deal["id"])
    assert "happened_at" in api.errors("PATCH", f"/activities/{activity['id']}", future)


def test_a_description_is_needed(api):
    body = {"type": "note", "description": "  ", "deal_id": api.deal()["id"]}
    assert api.errors("POST", "/activities", body) == {"description": "This is needed."}


def test_marking_a_follow_up_done_and_not_done(api):
    activity = api.activity(deal_id=api.deal()["id"], follow_up_date="2026-12-21")
    path = f"/activities/{activity['id']}"
    assert activity["follow_up_state"] == "overdue"
    assert api.patch(path, done=True)["follow_up_state"] == "done"
    assert api.get("/dashboard")["follow_ups"] == []
    assert api.patch(path, done=False)["follow_up_state"] == "overdue"


def test_only_a_follow_up_can_be_done(api):
    activity = api.activity(deal_id=api.deal()["id"], follow_up_date="2026-12-21")
    path = f"/activities/{activity['id']}"
    api.patch(path, done=True)
    assert api.patch(path, follow_up_date=None)["follow_up_state"] is None
    assert api.patch(path, follow_up_date="2026-12-30")["follow_up_state"] == "upcoming"
    plain = api.activity(deal_id=api.deal()["id"])
    assert "done" in api.errors("PATCH", f"/activities/{plain['id']}", {"done": True})


def test_editing(api):
    activity = api.activity(deal_id=api.deal()["id"])
    changed = api.patch(f"/activities/{activity['id']}", type="email", description="Wrote")
    assert (changed["type"], changed["description"]) == ("email", "Wrote")


def test_a_timeline_is_newest_first_with_changes_of_stage(api, fixed_clock):
    deal = api.deal()
    fixed_clock.set(date(2026, 12, 20))
    api.activity("First", deal_id=deal["id"])
    fixed_clock.set(date(2026, 12, 21))
    api.move(deal, "negotiation")
    fixed_clock.set(date(2026, 12, 22))
    api.activity("Last", deal_id=deal["id"])
    api.activity("Older", deal_id=deal["id"], happened_at="2026-12-01T09:00:00Z")
    timeline = api.get(f"/deals/{deal['id']}/timeline")
    assert descriptions(timeline) == ["Last", "Moved from New to Negotiation", "First", "Older"]


def test_a_contacts_timeline_follows_their_deals(api):
    ada, bob = api.contact("Ada"), api.contact("Bob")
    deal = api.deal("Big", contact_id=ada["id"])
    api.activity("About Ada", contact_id=ada["id"])
    api.activity("About the deal", deal_id=deal["id"])
    api.move(deal, "won")
    timeline = api.get(f"/contacts/{ada['id']}/timeline")
    assert {(e["description"], e["deal_name"]) for e in timeline} == {
        ("About Ada", None),
        ("About the deal", "Big"),
        ("Moved from New to Won", "Big"),
    }

    api.patch(f"/deals/{deal['id']}", contact_id=bob["id"])
    assert descriptions(api.get(f"/contacts/{ada['id']}/timeline")) == ["About Ada"]
    assert len(api.get(f"/contacts/{bob['id']}/timeline")) == 2


@pytest.mark.parametrize("hour", [0, 23])
def test_times_come_back_in_utc(api, fixed_clock, hour):
    fixed_clock.set(date(2026, 12, 22), datetime(2026, 12, 22, hour, 30, tzinfo=UTC))
    activity = api.activity(deal_id=api.deal()["id"])
    assert activity["at"] == f"2026-12-22T{hour:02}:30:00Z"
