from datetime import date

import pytest
from accountable.services.dashboard import last_months


@pytest.fixture
def figures(api):
    """A small set of deals whose figures can be worked out by hand."""
    new = api.deal("New", value_cents=1_000_00)
    api.deal("Late", stage="qualified", value_cents=2_000_00, close_date="2026-12-21")
    api.deal("Own odds", stage="proposal", value_cents=3_000_00, probability=33)
    api.deal("Won", stage="won", value_cents=4_000_00, close_date="2026-12-01")
    api.deal("Won last month", stage="won", value_cents=5_000_00, close_date="2026-11-30")
    lost = api.deal("Lost", stage="proposal", value_cents=6_000_00)
    api.move(lost, "lost")
    api.deal("Added as lost", stage="lost", value_cents=7_000_00)
    # Goes to Negotiation and back, so it only counts as far as Qualified.
    back = api.deal("Back", value_cents=8_000_00)
    api.move(back, "negotiation")
    api.move(back, "won")
    api.move(back, "qualified")
    return new


def test_open_pipeline_and_expected_revenue(api, figures):
    dashboard = api.get("/dashboard")
    assert dashboard["open_count"] == 4
    assert dashboard["open_cents"] == 14_000_00  # 1,000 + 2,000 + 3,000 + 8,000
    assert dashboard["expected_cents"] == 3_590_00  # 100 + 500 + 990 + 2,000
    assert dashboard["late_count"] == 1


def test_the_funnel(api, figures):
    funnel = api.get("/dashboard")["funnel"]
    assert [(s["stage"], s["reached_count"], s["reached_cents"]) for s in funnel] == [
        ("new", 8, 36_000_00),
        ("qualified", 6, 28_000_00),  # not New, or the one added as lost
        ("proposal", 4, 18_000_00),  # Own odds, Lost and the two won
        ("negotiation", 2, 9_000_00),
        ("won", 2, 9_000_00),
    ]
    assert [(s["open_count"], s["open_cents"], s["expected_cents"]) for s in funnel] == [
        (1, 1_000_00, 100_00),
        (2, 10_000_00, 2_500_00),
        (1, 3_000_00, 990_00),
        (0, 0, 0),
        (0, 0, 0),
    ]


def test_months_won(api, figures):
    months = api.get("/dashboard")["months"]
    assert len(months) == 12
    assert [m["month"] for m in months] == [f"2026-{n:02}" for n in range(1, 13)]
    assert months[-1] == {"month": "2026-12", "revenue_cents": 4_000_00, "deal_count": 1}
    assert months[-2] == {"month": "2026-11", "revenue_cents": 5_000_00, "deal_count": 1}
    assert months[-3] == {"month": "2026-10", "revenue_cents": 0, "deal_count": 0}


def test_the_edges_of_months(api):
    for day in ("2025-12-31", "2026-01-01", "2026-01-31", "2026-02-01", "2026-12-31"):
        api.deal(stage="won", value_cents=100, close_date=day)
    months = api.get("/dashboard")["months"]
    assert [m["deal_count"] for m in months] == [2, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1]


def test_months_across_a_year_end():
    assert last_months(date(2027, 2, 1), 4) == ["2026-11", "2026-12", "2027-01", "2027-02"]


def test_winning_a_deal_counts_today(api, figures):
    api.move(figures, "won")
    dashboard = api.get("/dashboard")
    assert dashboard["months"][-1] == {
        "month": "2026-12",
        "revenue_cents": 5_000_00,
        "deal_count": 2,
    }
    assert dashboard["open_cents"] == 13_000_00


def test_expected_revenue_is_rounded_once(api):
    # 33% of $1.00 three times is $0.99. Rounding each one first would give nothing.
    for _ in range(3):
        api.deal(value_cents=100, probability=33)
    assert api.get("/dashboard")["expected_cents"] == 100


def test_follow_ups_soonest_first(api):
    deal, contact = api.deal("Big"), api.contact("Ada")
    api.activity("Later", deal_id=deal["id"], follow_up_date="2026-12-23")
    api.activity("Today", contact_id=contact["id"], follow_up_date="2026-12-22")
    api.activity("Overdue", deal_id=deal["id"], follow_up_date="2026-12-21")
    api.activity("None", deal_id=deal["id"])
    follow_ups = api.get("/dashboard")["follow_ups"]
    assert [(f["description"], f["follow_up_state"]) for f in follow_ups] == [
        ("Overdue", "overdue"),
        ("Today", "today"),
        ("Later", "upcoming"),
    ]
    assert follow_ups[0]["deal_name"] == "Big"
    assert follow_ups[1]["contact_name"] == "Ada"


def test_recent_activity_is_the_ten_latest_of_both_kinds(api, fixed_clock):
    deal = api.deal()
    for day in range(1, 13):
        fixed_clock.set(date(2026, 12, day))
        if day % 2:
            api.activity(f"Day {day}", deal_id=deal["id"])
        else:
            api.move(deal, "proposal" if day % 4 else "new")
    recent = api.get("/dashboard")["recent"]
    assert [entry["at"][:10] for entry in recent] == [f"2026-12-{d:02}" for d in range(12, 2, -1)]
    assert [entry["kind"] for entry in recent[:2]] == ["stage", "activity"]


def test_an_empty_dashboard(api):
    dashboard = api.get("/dashboard")
    assert dashboard["open_cents"] == dashboard["expected_cents"] == 0
    assert all(stage["reached_cents"] == 0 for stage in dashboard["funnel"])
