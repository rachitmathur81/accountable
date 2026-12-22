"""Rules S1 to S7 in the spec."""

from datetime import date

import pytest
from accountable.errors import FieldError
from accountable.services.stages import change_deal, is_late, new_deal

TODAY = date(2026, 12, 22)
EXPECTED = date(2027, 1, 31)


def deal(stage="proposal", **rest):
    return {
        "stage": stage,
        "probability": 50,
        "close_date": EXPECTED,
        "expected_close_date": None,
        "last_open_stage": "proposal",
        "lost_reason": None,
        **rest,
    }


WON = deal(
    "won", probability=100, close_date=date(2026, 11, 5), expected_close_date=date(2026, 12, 1)
)
LOST = {**WON, "stage": "lost", "probability": 0, "lost_reason": "Too dear"}


@pytest.mark.parametrize(
    ("stage", "probability"),
    [("new", 10), ("qualified", 25), ("negotiation", 75), ("won", 100), ("lost", 0)],
)
def test_a_deal_takes_its_new_stages_probability(stage, probability):
    current = deal(probability=33)
    assert change_deal(current, {"stage": stage}, TODAY)["probability"] == probability


def test_a_probability_set_by_hand_stays_until_the_stage_changes():
    current = deal(probability=33)
    assert "probability" not in change_deal(current, {"name": "New name"}, TODAY)
    assert "probability" not in change_deal(current, {"stage": "proposal"}, TODAY)


def test_moving_between_open_stages_keeps_the_close_date():
    result = change_deal(deal(), {"stage": "negotiation"}, TODAY)
    assert "close_date" not in result
    assert result["last_open_stage"] == "negotiation"


@pytest.mark.parametrize("stage", ["won", "lost"])
def test_closing_uses_today_and_remembers_the_expected_date(stage):
    result = change_deal(deal(), {"stage": stage}, TODAY)
    assert result["close_date"] == TODAY
    assert result["expected_close_date"] == EXPECTED
    assert "last_open_stage" not in result


@pytest.mark.parametrize(("current", "stage"), [(WON, "lost"), (LOST, "won")])
def test_moving_between_won_and_lost_keeps_the_remembered_date(current, stage):
    result = change_deal(current, {"stage": stage}, TODAY)
    assert result["close_date"] == TODAY
    assert "expected_close_date" not in result


@pytest.mark.parametrize("current", [WON, LOST])
def test_reopening_gives_back_the_expected_date(current):
    result = change_deal(current, {"stage": "qualified"}, TODAY)
    assert result["close_date"] == date(2026, 12, 1)
    assert result["expected_close_date"] is None
    assert result["lost_reason"] is None
    assert result["probability"] == 25
    assert result["last_open_stage"] == "qualified"


def test_reopening_a_deal_added_as_won_keeps_its_date():
    current = {**WON, "expected_close_date": None}
    assert "close_date" not in change_deal(current, {"stage": "new"}, TODAY)


def test_winning_a_lost_deal_clears_the_reason():
    assert change_deal(LOST, {"stage": "won"}, TODAY)["lost_reason"] is None


def test_a_lost_reason_is_saved_only_on_a_lost_deal():
    changes = {"stage": "lost", "lost_reason": "Too dear"}
    assert change_deal(deal(), changes, TODAY)["lost_reason"] == "Too dear"
    assert change_deal(deal(), {"lost_reason": "Too dear"}, TODAY)["lost_reason"] is None


def test_typed_values_win_over_the_rules():
    typed = {"stage": "negotiation", "probability": 90}
    assert change_deal(deal(), typed, TODAY)["probability"] == 90
    typed = {"stage": "won", "close_date": date(2026, 12, 1)}
    result = change_deal(deal(), typed, TODAY)
    assert result["close_date"] == date(2026, 12, 1)
    assert result["expected_close_date"] == EXPECTED


@pytest.mark.parametrize(
    ("current", "changes"),
    [
        (deal(), {"stage": "won", "probability": 90}),
        (WON, {"probability": 90}),
        (LOST, {"probability": 5}),
    ],
)
def test_won_and_lost_probabilities_are_fixed(current, changes):
    with pytest.raises(FieldError) as error:
        change_deal(current, changes, TODAY)
    assert error.value.field == "probability"


def test_a_new_deal_takes_its_stages_probability_unless_one_is_typed():
    assert new_deal({"stage": "proposal"})["probability"] == 50
    assert new_deal({"stage": "proposal", "probability": 0})["probability"] == 0


def test_a_deal_added_as_won_counts_from_new():
    assert new_deal({"stage": "won"})["last_open_stage"] == "new"


def test_only_open_deals_past_their_close_date_are_late():
    yesterday = date(2026, 12, 21)
    assert is_late("new", yesterday, TODAY)
    assert not is_late("new", TODAY, TODAY)
    assert not is_late("won", yesterday, TODAY)
    assert not is_late("lost", yesterday, TODAY)


def test_the_rules_apply_through_the_form_and_the_board(api):
    for change in (
        lambda deal, stage: api.patch(f"/deals/{deal['id']}", stage=stage),
        lambda deal, stage: api.move(deal, stage),
    ):
        won = change(api.deal(stage="proposal"), "won")
        assert (won["close_date"], won["probability"]) == ("2026-12-22", 100)
        reopened = change(won, "negotiation")
        assert (reopened["close_date"], reopened["probability"]) == ("2027-01-31", 75)


def test_lost_reason_has_a_limit(api):
    lost = api.move(api.deal(), "lost")
    assert "lost_reason" in api.errors("PATCH", f"/deals/{lost['id']}", {"lost_reason": "x" * 201})
    assert api.patch(f"/deals/{lost['id']}", lost_reason="x" * 200)["lost_reason"] == "x" * 200
