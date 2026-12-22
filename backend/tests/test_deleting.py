"""What happens to linked records."""

import pytest
from accountable.tables import activities, stage_changes
from sqlalchemy import func, select


@pytest.fixture
def linked(api):
    organization = api.organization()
    contact = api.contact(organization_id=organization["id"])
    deal = api.deal(organization_id=organization["id"], contact_id=contact["id"])
    api.move(deal, "proposal")
    api.activity("On the contact", contact_id=contact["id"])
    api.activity("On the deal", deal_id=deal["id"])
    return organization, contact, deal


def rows(client, table):
    with client.app.state.engine.connect() as db:
        return db.scalar(select(func.count()).select_from(table))


def test_counts_for_the_message(api, linked):
    organization, contact, deal = linked
    organization = api.get(f"/organizations/{organization['id']}")
    assert (organization["contact_count"], organization["deal_count"]) == (1, 1)
    contact = api.get(f"/contacts/{contact['id']}")
    assert (contact["deal_count"], contact["activity_count"]) == (1, 1)
    assert api.get(f"/deals/{deal['id']}")["activity_count"] == 1


def test_deleting_an_organization_keeps_its_contacts_and_deals(api, linked):
    organization, contact, deal = linked
    api.delete(f"/organizations/{organization['id']}")
    assert api.get(f"/contacts/{contact['id']}")["organization_id"] is None
    kept = api.get(f"/deals/{deal['id']}")
    assert kept["organization_id"] is None
    assert kept["contact_id"] == contact["id"]


def test_deleting_a_contact_keeps_deals_and_deletes_its_activities(api, client, linked):
    organization, contact, deal = linked
    api.delete(f"/contacts/{contact['id']}")
    kept = api.get(f"/deals/{deal['id']}")
    assert kept["contact_id"] is None
    assert kept["organization_id"] == organization["id"]
    assert rows(client, activities) == 1
    assert rows(client, stage_changes) == 1


def test_deleting_a_deal_deletes_its_activities_and_history(api, client, linked):
    organization, contact, deal = linked
    api.delete(f"/deals/{deal['id']}")
    api.get(f"/organizations/{organization['id']}")
    api.get(f"/contacts/{contact['id']}")
    assert rows(client, activities) == 1
    assert rows(client, stage_changes) == 0


def test_deleting_an_activity_changes_nothing_else(api, linked):
    deal = linked[2]
    activity = next(e for e in api.get(f"/deals/{deal['id']}/timeline") if e["kind"] == "activity")
    api.delete(f"/activities/{activity['id']}")
    assert [e["kind"] for e in api.get(f"/deals/{deal['id']}/timeline")] == ["stage"]
