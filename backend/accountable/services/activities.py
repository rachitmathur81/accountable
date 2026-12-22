from datetime import datetime, timedelta
from typing import Any

from sqlalchemy import Connection, select

from accountable import clock
from accountable.errors import FieldError, NotFoundError
from accountable.services import common, timeline
from accountable.tables import activities, contacts, deals

# Allows for a browser's clock being slightly ahead.
CLOCK_TOLERANCE = timedelta(minutes=1)


def add(db: Connection, values: dict[str, Any]) -> dict[str, Any]:
    if (values.get("contact_id") is None) == (values.get("deal_id") is None):
        raise FieldError("deal_id", "Choose one contact or one deal.")
    common.check_link(db, contacts, "contact_id", values.get("contact_id"), "contact")
    common.check_link(db, deals, "deal_id", values.get("deal_id"), "deal")
    values["happened_at"] = values.get("happened_at") or clock.now()
    _check_not_future(values["happened_at"])
    result = db.execute(activities.insert().values(**values))
    return get(db, result.inserted_primary_key.id)


def get(db: Connection, activity_id: int) -> dict[str, Any]:
    entry = timeline.activity(db, activity_id)
    if entry is None:
        raise NotFoundError("activity")
    return entry


def update(db: Connection, activity_id: int, changes: dict[str, Any]) -> dict[str, Any]:
    current = db.execute(select(activities).where(activities.c.id == activity_id)).first()
    if current is None:
        raise NotFoundError("activity")
    if "happened_at" in changes:
        _check_not_future(changes["happened_at"])

    follow_up_date = changes.get("follow_up_date", current.follow_up_date)
    done = changes.pop("done", None)
    if done and follow_up_date is None:
        raise FieldError("done", "Only an activity with a follow-up date can be marked done.")
    if done is False or follow_up_date is None:
        changes["done_at"] = None
    elif done and current.done_at is None:
        changes["done_at"] = clock.now()

    common.update_record(db, activities, activity_id, changes, "activity")
    return get(db, activity_id)


def delete(db: Connection, activity_id: int) -> None:
    common.delete_record(db, activities, activity_id, "activity")


def _check_not_future(happened_at: datetime) -> None:
    if happened_at > clock.now() + CLOCK_TOLERANCE:
        raise FieldError("happened_at", "This can't be in the future. Use a follow-up date.")
