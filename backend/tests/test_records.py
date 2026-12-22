import pytest


def test_only_a_name_is_needed(api):
    organization = api.organization("Acme")
    assert organization["website"] is None
    contact = api.contact("Ada")
    assert contact["status"] == "lead"
    assert contact["organization_id"] is None


def test_a_deal_needs_a_name_value_and_close_date(api):
    errors = api.errors("POST", "/deals", {})
    assert set(errors) == {"name", "value_cents", "close_date"}
    deal = api.deal()
    assert (deal["stage"], deal["probability"]) == ("new", 10)


def test_adding_reading_changing_and_deleting(api):
    organization = api.organization("Acme", industry="Retail", notes="Hello")
    contact = api.contact("Ada", email="ada@example.com", organization_id=organization["id"])
    deal = api.deal("Big", organization_id=organization["id"], contact_id=contact["id"])
    assert deal["organization_name"] == "Acme"
    assert deal["contact_name"] == "Ada"

    for path, record in (("organizations", organization), ("contacts", contact), ("deals", deal)):
        one = f"/{path}/{record['id']}"
        changed = api.patch(one, name="Changed")
        assert changed["name"] == "Changed"
        assert {**api.get(one), "name": record["name"]}.items() >= {
            k: v for k, v in record.items() if not k.endswith(("_count", "_cents", "_name"))
        }.items()
        assert [r["name"] for r in api.get(f"/{path}")] == ["Changed"]
    for path, record in (("deals", deal), ("contacts", contact), ("organizations", organization)):
        api.delete(f"/{path}/{record['id']}")
        assert api.get(f"/{path}") == []


def test_organizations_count_their_contacts_and_deals(api):
    acme = api.organization("Acme")
    api.organization("Empty")
    api.contact(organization_id=acme["id"])
    api.contact(organization_id=acme["id"])
    api.deal(value_cents=500, organization_id=acme["id"])
    api.deal(value_cents=700, organization_id=acme["id"])
    api.deal(value_cents=900, stage="won", organization_id=acme["id"])
    counts = ("contact_count", "deal_count", "open_deal_count", "open_value_cents")
    first, second = api.get("/organizations")
    assert [first[c] for c in counts] == [2, 3, 2, 1200]
    assert [second[c] for c in counts] == [0, 0, 0, 0]


def test_optional_details_can_be_emptied_but_a_name_cannot(api):
    contact = api.contact(phone="555-0100", organization_id=api.organization()["id"])
    path = f"/contacts/{contact['id']}"
    emptied = api.patch(path, phone="  ", organization_id=None)
    assert emptied["phone"] is None
    assert emptied["organization_id"] is None
    assert api.errors("PATCH", path, {"name": " "}) == {"name": "This is needed."}
    assert "name" in api.errors("PATCH", path, {"name": None})


def test_two_records_can_share_a_name(api):
    assert api.organization("Acme")["id"] != api.organization("Acme")["id"]
    assert api.contact("Ada")["id"] != api.contact("Ada")["id"]
    assert api.deal("Same")["id"] != api.deal("Same")["id"]


@pytest.mark.parametrize(
    ("typed", "saved"),
    [
        ("example.com", "https://example.com"),
        (" www.example.com/shop?a=1 ", "https://www.example.com/shop?a=1"),
        ("http://example.com", "http://example.com"),
        ("", None),
    ],
)
def test_websites_get_https_when_it_is_missing(api, typed, saved):
    assert api.organization(website=typed)["website"] == saved


@pytest.mark.parametrize(
    "typed", ["javascript:alert(1)", "ftp://example.com", "nonsense", "a b.com", "https://"]
)
def test_other_websites_are_refused(api, typed):
    errors = api.errors("POST", "/organizations", {"name": "Acme", "website": typed})
    assert errors == {"website": "Enter a web address like example.com."}


@pytest.mark.parametrize("email", ["ada", "ada@", "ada@example", "a da@example.com", "@x.com"])
def test_bad_emails_are_refused(api, email):
    assert "email" in api.errors("POST", "/contacts", {"name": "Ada", "email": email})


@pytest.mark.parametrize(
    ("field", "value"),
    [
        ("name", ""),
        ("name", "x" * 201),
        ("value_cents", -1),
        ("value_cents", 10.5),
        ("value_cents", 10**12),
        ("probability", 101),
        ("probability", -1),
        ("probability", 12.5),
        ("close_date", "soon"),
        ("close_date", None),
        ("stage", "maybe"),
        ("organization_id", 99),
        ("contact_id", 99),
        ("colour", "red"),
    ],
)
def test_bad_deal_details_are_refused(api, field, value):
    body = {"name": "Deal", "value_cents": 1, "close_date": "2027-01-01", field: value}
    assert set(api.errors("POST", "/deals", body)) == {field}
    if value is not None:
        path = f"/deals/{api.deal()['id']}"
        assert set(api.errors("PATCH", path, {field: value})) == {field}


def test_a_contact_from_another_organization_is_allowed(api):
    contact = api.contact(organization_id=api.organization("One")["id"])
    deal = api.deal(contact_id=contact["id"], organization_id=api.organization("Two")["id"])
    assert deal["organization_name"] == "Two"


def test_a_refused_change_saves_nothing(api):
    deal = api.deal("Before")
    api.errors("PATCH", f"/deals/{deal['id']}", {"name": "After", "contact_id": 99})
    assert api.get(f"/deals/{deal['id']}")["name"] == "Before"


@pytest.mark.parametrize("path", ["organizations", "contacts", "deals", "activities"])
def test_missing_records(api, path):
    if path != "activities":
        api.call("GET", f"/{path}/99", status=404)
    api.call("PATCH", f"/{path}/99", {}, 404)
    api.call("DELETE", f"/{path}/99", status=404)


def test_missing_timelines(api):
    api.call("GET", "/contacts/99/timeline", status=404)
    api.call("GET", "/deals/99/timeline", status=404)


def test_stages(api):
    stages = [(s["id"], s["probability"], s["is_open"]) for s in api.get("/stages")]
    assert stages == [
        ("new", 10, True),
        ("qualified", 25, True),
        ("proposal", 50, True),
        ("negotiation", 75, True),
        ("won", 100, False),
        ("lost", 0, False),
    ]
