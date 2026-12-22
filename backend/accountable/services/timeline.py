"""Timelines: activities and changes of stage together."""

from datetime import date
from typing import Any

from sqlalchemy import ColumnElement, Connection, Row, Select, or_, select, true

from accountable import clock
from accountable.services import common
from accountable.services.stages import label
from accountable.tables import activities, contacts, deals, stage_changes


def for_contact(db: Connection, contact_id: int) -> list[dict[str, Any]]:
    """What happened with a contact, and with the deals where they're the main contact."""
    common.require(db, contacts, contact_id, "contact")
    their_deal = deals.c.contact_id == contact_id
    return _entries(db, or_(activities.c.contact_id == contact_id, their_deal), their_deal)


def for_deal(db: Connection, deal_id: int) -> list[dict[str, Any]]:
    common.require(db, deals, deal_id, "deal")
    return _entries(db, activities.c.deal_id == deal_id, stage_changes.c.deal_id == deal_id)


def recent(db: Connection, limit: int) -> list[dict[str, Any]]:
    return _entries(db, true(), true(), limit)


def follow_ups(db: Connection) -> list[dict[str, Any]]:
    """Follow-ups still to do, soonest first."""
    query = _activity_query().where(
        activities.c.follow_up_date.is_not(None), activities.c.done_at.is_(None)
    )
    rows = db.execute(query.order_by(activities.c.follow_up_date, activities.c.id))
    return [_activity_entry(row, clock.today()) for row in rows]


def activity(db: Connection, activity_id: int) -> dict[str, Any] | None:
    row = db.execute(_activity_query().where(activities.c.id == activity_id)).first()
    return _activity_entry(row, clock.today()) if row else None


def _activity_query() -> Select:
    return (
        select(activities, contacts.c.name.label("contact_name"), deals.c.name.label("deal_name"))
        .outerjoin(contacts, contacts.c.id == activities.c.contact_id)
        .outerjoin(deals, deals.c.id == activities.c.deal_id)
    )


def _entries(
    db: Connection,
    which_activities: ColumnElement[bool],
    which_changes: ColumnElement[bool],
    limit: int | None = None,
) -> list[dict[str, Any]]:
    """Newest first."""
    today = clock.today()
    logged = (
        _activity_query()
        .where(which_activities)
        .order_by(activities.c.happened_at.desc(), activities.c.id.desc())
        .limit(limit)
    )
    moved = (
        select(stage_changes, deals.c.name.label("deal_name"))
        .join(deals, deals.c.id == stage_changes.c.deal_id)
        .where(which_changes)
        .order_by(stage_changes.c.changed_at.desc(), stage_changes.c.id.desc())
        .limit(limit)
    )
    entries = [_activity_entry(row, today) for row in db.execute(logged)]
    entries += [_stage_entry(row) for row in db.execute(moved)]
    entries.sort(key=lambda entry: (entry["at"], entry["id"]), reverse=True)
    return entries[:limit]


def _activity_entry(row: Row, today: date) -> dict[str, Any]:
    return {
        "kind": "activity",
        "id": row.id,
        "type": row.type,
        "description": row.description,
        "at": row.happened_at,
        "contact_id": row.contact_id,
        "contact_name": row.contact_name,
        "deal_id": row.deal_id,
        "deal_name": row.deal_name,
        "follow_up_date": row.follow_up_date,
        "follow_up_state": _follow_up_state(row, today),
    }


def _stage_entry(row: Row) -> dict[str, Any]:
    return {
        "kind": "stage",
        "id": row.id,
        "type": None,
        "description": f"Moved from {label(row.from_stage)} to {label(row.to_stage)}",
        "at": row.changed_at,
        "contact_id": None,
        "contact_name": None,
        "deal_id": row.deal_id,
        "deal_name": row.deal_name,
        "follow_up_date": None,
        "follow_up_state": None,
    }


def _follow_up_state(row: Row, today: date) -> str | None:
    if row.follow_up_date is None:
        return None
    if row.done_at:
        return "done"
    if row.follow_up_date == today:
        return "today"
    return "overdue" if row.follow_up_date < today else "upcoming"
