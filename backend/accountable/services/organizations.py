from sqlalchemy import Connection, Row, Select, case, func, select

from accountable.errors import NotFoundError
from accountable.services import common, stages
from accountable.tables import contacts, deals, organizations


def _query() -> Select:
    contact_counts = (
        select(contacts.c.organization_id, func.count().label("contact_count"))
        .group_by(contacts.c.organization_id)
        .subquery()
    )
    is_open = deals.c.stage.in_(stages.OPEN)
    deal_counts = (
        select(
            deals.c.organization_id,
            func.count().label("deal_count"),
            func.sum(case((is_open, 1), else_=0)).label("open_deal_count"),
            func.sum(case((is_open, deals.c.value_cents), else_=0)).label("open_value_cents"),
        )
        .group_by(deals.c.organization_id)
        .subquery()
    )
    return (
        select(
            organizations,
            func.coalesce(contact_counts.c.contact_count, 0).label("contact_count"),
            func.coalesce(deal_counts.c.deal_count, 0).label("deal_count"),
            func.coalesce(deal_counts.c.open_deal_count, 0).label("open_deal_count"),
            func.coalesce(deal_counts.c.open_value_cents, 0).label("open_value_cents"),
        )
        .outerjoin(contact_counts, contact_counts.c.organization_id == organizations.c.id)
        .outerjoin(deal_counts, deal_counts.c.organization_id == organizations.c.id)
    )


def list_all(db: Connection) -> list[Row]:
    return list(db.execute(_query().order_by(func.lower(organizations.c.name), organizations.c.id)))


def get(db: Connection, organization_id: int) -> Row:
    row = db.execute(_query().where(organizations.c.id == organization_id)).first()
    if row is None:
        raise NotFoundError("organization")
    return row


def add(db: Connection, values: dict) -> Row:
    result = db.execute(organizations.insert().values(**values))
    return get(db, result.inserted_primary_key.id)


def update(db: Connection, organization_id: int, changes: dict) -> Row:
    common.update_record(db, organizations, organization_id, changes, "organization")
    return get(db, organization_id)


def delete(db: Connection, organization_id: int) -> None:
    common.delete_record(db, organizations, organization_id, "organization")
