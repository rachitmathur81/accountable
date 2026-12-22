"""Deals, and the order of their cards on the pipeline."""

from typing import Any

from sqlalchemy import Connection, Row, Select, bindparam, case, func, select

from accountable import clock
from accountable.errors import NotFoundError
from accountable.services import common, stages
from accountable.tables import Stage, activities, contacts, deals, organizations, stage_changes

STAGE_ORDER = case({stage.value: i for i, stage in enumerate(Stage)}, value=deals.c.stage)


def _query() -> Select:
    activity_count = (
        select(func.count()).where(activities.c.deal_id == deals.c.id).scalar_subquery()
    )
    return (
        select(
            deals,
            organizations.c.name.label("organization_name"),
            contacts.c.name.label("contact_name"),
            activity_count.label("activity_count"),
        )
        .outerjoin(organizations, organizations.c.id == deals.c.organization_id)
        .outerjoin(contacts, contacts.c.id == deals.c.contact_id)
    )


def _with_late(row: Row) -> dict[str, Any]:
    late = stages.is_late(row.stage, row.close_date, clock.today())
    return {**row._mapping, "is_late": late}


def list_all(db: Connection) -> list[dict[str, Any]]:
    """Every deal, in the order the pipeline shows them."""
    query = _query().order_by(STAGE_ORDER, deals.c.position, deals.c.id)
    return [_with_late(row) for row in db.execute(query)]


def get(db: Connection, deal_id: int) -> dict[str, Any]:
    row = db.execute(_query().where(deals.c.id == deal_id)).first()
    if row is None:
        raise NotFoundError("deal")
    return _with_late(row)


def add(db: Connection, values: dict[str, Any]) -> dict[str, Any]:
    _check_links(db, values)
    deal = stages.new_deal(values)
    column = _column(db, deal["stage"])
    result = db.execute(deals.insert().values(**deal, position=0))
    deal_id = result.inserted_primary_key.id
    _number(db, [deal_id, *column])
    return get(db, deal_id)


def update(db: Connection, deal_id: int, changes: dict[str, Any]) -> dict[str, Any]:
    """Save changes from the form. A deal that changes stage goes to the top of its new column."""
    _check_links(db, changes)
    deal = get(db, deal_id)
    _save(db, deal, changes)
    new_stage = changes.get("stage", deal["stage"])
    if new_stage != deal["stage"]:
        others = [i for i in _column(db, new_stage) if i != deal_id]
        _number(db, [deal_id, *others])
        _number(db, _column(db, deal["stage"]))
    return get(db, deal_id)


def move(db: Connection, deal_id: int, stage: str, before_deal_id: int | None) -> dict[str, Any]:
    """Put a deal's card before another in a column, or at the end if there's no other."""
    deal = get(db, deal_id)
    if before_deal_id == deal_id:
        return deal
    if stage != deal["stage"]:
        _save(db, deal, {"stage": stage})
    column = [i for i in _column(db, stage) if i != deal_id]
    place = column.index(before_deal_id) if before_deal_id in column else len(column)
    column.insert(place, deal_id)
    _number(db, column)
    if stage != deal["stage"]:
        _number(db, _column(db, deal["stage"]))
    return get(db, deal_id)


def delete(db: Connection, deal_id: int) -> None:
    deal = get(db, deal_id)
    common.delete_record(db, deals, deal_id, "deal")
    _number(db, _column(db, deal["stage"]))


def _check_links(db: Connection, values: dict[str, Any]) -> None:
    organization_id, contact_id = values.get("organization_id"), values.get("contact_id")
    common.check_link(db, organizations, "organization_id", organization_id, "organization")
    common.check_link(db, contacts, "contact_id", contact_id, "contact")


def _save(db: Connection, deal: dict[str, Any], changes: dict[str, Any]) -> None:
    values = stages.change_deal(deal, changes, clock.today())
    db.execute(deals.update().where(deals.c.id == deal["id"]).values(**values))
    new_stage = values.get("stage", deal["stage"])
    if new_stage != deal["stage"]:
        db.execute(
            stage_changes.insert().values(
                deal_id=deal["id"], from_stage=deal["stage"], to_stage=new_stage
            )
        )


def _column(db: Connection, stage: str) -> list[int]:
    query = select(deals.c.id).where(deals.c.stage == stage)
    return list(db.scalars(query.order_by(deals.c.position, deals.c.id)))


def _number(db: Connection, deal_ids: list[int]) -> None:
    """Number the cards of a column from 0, in this order."""
    if deal_ids:
        db.execute(
            # Moving other cards along doesn't count as updating them.
            deals.update()
            .where(deals.c.id == bindparam("deal_id"))
            .values(position=bindparam("place"), updated_at=deals.c.updated_at),
            [{"deal_id": deal_id, "place": place} for place, deal_id in enumerate(deal_ids)],
        )
