"""The rules for a deal's stage. Nothing here touches the database."""

from collections.abc import Mapping
from datetime import date
from typing import Any

from accountable.errors import FieldError
from accountable.tables import Stage

USUAL_PROBABILITY = {
    Stage.NEW: 10,
    Stage.QUALIFIED: 25,
    Stage.PROPOSAL: 50,
    Stage.NEGOTIATION: 75,
    Stage.WON: 100,
    Stage.LOST: 0,
}
CLOSED = (Stage.WON, Stage.LOST)
OPEN = tuple(stage for stage in Stage if stage not in CLOSED)


def label(stage: str) -> str:
    return stage.capitalize()


def is_late(stage: str, close_date: date, today: date) -> bool:
    return stage in OPEN and close_date < today


def new_deal(values: Mapping[str, Any]) -> dict[str, Any]:
    """Fill in what a new deal's stage decides."""
    deal = dict(values)
    stage = deal["stage"]
    if deal.get("probability") is None:
        deal["probability"] = USUAL_PROBABILITY[stage]
    deal["last_open_stage"] = stage if stage in OPEN else Stage.NEW
    return _checked(deal, stage, deal["probability"])


def change_deal(deal: Mapping[str, Any], changes: Mapping[str, Any], today: date) -> dict[str, Any]:
    """The values to save when `changes` are made to `deal`.

    When the stage changes, the probability and close date follow it, unless `changes` says what
    they should be.
    """
    result = dict(changes)
    old = deal["stage"]
    new = changes.get("stage", old)

    if new != old:
        result.setdefault("probability", USUAL_PROBABILITY[new])
        if new in CLOSED:
            result.setdefault("close_date", today)
            if old in OPEN:
                result["expected_close_date"] = deal["close_date"]
        else:
            result["last_open_stage"] = new
            result["expected_close_date"] = None
            if deal["expected_close_date"]:
                result.setdefault("close_date", deal["expected_close_date"])

    return _checked(result, new, result.get("probability", deal["probability"]))


def _checked(values: dict[str, Any], stage: str, probability: int) -> dict[str, Any]:
    if stage in CLOSED and probability != USUAL_PROBABILITY[stage]:
        raise FieldError(
            "probability", f"A {stage} deal's probability is always {USUAL_PROBABILITY[stage]}%."
        )
    if stage != Stage.LOST:
        values["lost_reason"] = None
    return values
