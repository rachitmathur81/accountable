"""The order of cards on the pipeline."""

import pytest


@pytest.fixture
def cards(api):
    # New deals go to the top, so add them last first.
    return {name: api.deal(name) for name in ("C", "B", "A")}


def history(api, deal):
    timeline = api.get(f"/deals/{deal['id']}/timeline")
    return [entry["description"] for entry in timeline if entry["kind"] == "stage"]


def test_new_deals_go_to_the_top(api, cards):
    assert api.column("new") == ["A", "B", "C"]


@pytest.mark.parametrize(
    ("name", "before", "expected"),
    [
        ("C", "A", "CAB"),
        ("C", "B", "ACB"),
        ("A", "C", "BAC"),
        ("A", None, "BCA"),
        ("B", "B", "ABC"),
        ("B", "C", "ABC"),
    ],
)
def test_moving_within_a_column(api, cards, name, before, expected):
    api.move(cards[name], "new", cards.get(before))
    assert "".join(api.column("new")) == expected
    assert history(api, cards[name]) == []


@pytest.mark.parametrize(
    ("before", "expected"), [("X", "BXY"), ("Y", "XBY"), (None, "XYB"), ("C", "XYB")]
)
def test_moving_to_another_column(api, cards, before, expected):
    """Including before a card that has since left the column, which means the end."""
    others = {name: api.deal(name, stage="proposal") for name in ("Y", "X")}
    api.move(cards["B"], "proposal", {**cards, **others}.get(before))
    assert "".join(api.column("proposal")) == expected
    assert api.column("new") == ["A", "C"]
    assert history(api, cards["B"]) == ["Moved from New to Proposal"]


def test_moving_to_an_empty_column(api, cards):
    api.move(cards["A"], "won")
    assert api.column("won") == ["A"]


def test_changing_stage_in_the_form_goes_to_the_top(api, cards):
    api.deal("X", stage="proposal")
    api.patch(f"/deals/{cards['B']['id']}", stage="proposal")
    assert api.column("proposal") == ["B", "X"]
    assert api.column("new") == ["A", "C"]
    api.patch(f"/deals/{cards['C']['id']}", name="C2")
    assert api.column("new") == ["A", "C2"]


def test_deleting_a_card_closes_the_gap(api, cards):
    api.delete(f"/deals/{cards['A']['id']}")
    assert api.column("new") == ["B", "C"]


def test_adding_a_deal_leaves_no_history(api):
    assert history(api, api.deal(stage="won")) == []


def test_moving_a_missing_deal(api):
    api.call("POST", "/deals/99/move", {"stage": "new"}, 404)
