from sqlalchemy import Connection, Row, Select, func, select

from accountable.errors import NotFoundError
from accountable.services import common
from accountable.tables import activities, contacts, deals, organizations


def _query() -> Select:
    deal_count = select(func.count()).where(deals.c.contact_id == contacts.c.id).scalar_subquery()
    activity_count = (
        select(func.count()).where(activities.c.contact_id == contacts.c.id).scalar_subquery()
    )
    return select(
        contacts,
        organizations.c.name.label("organization_name"),
        deal_count.label("deal_count"),
        activity_count.label("activity_count"),
    ).outerjoin(organizations, organizations.c.id == contacts.c.organization_id)


def list_all(db: Connection) -> list[Row]:
    return list(db.execute(_query().order_by(func.lower(contacts.c.name), contacts.c.id)))


def get(db: Connection, contact_id: int) -> Row:
    row = db.execute(_query().where(contacts.c.id == contact_id)).first()
    if row is None:
        raise NotFoundError("contact")
    return row


def _check_links(db: Connection, values: dict) -> None:
    organization_id = values.get("organization_id")
    common.check_link(db, organizations, "organization_id", organization_id, "organization")


def add(db: Connection, values: dict) -> Row:
    _check_links(db, values)
    result = db.execute(contacts.insert().values(**values))
    return get(db, result.inserted_primary_key.id)


def update(db: Connection, contact_id: int, changes: dict) -> Row:
    _check_links(db, changes)
    common.update_record(db, contacts, contact_id, changes, "contact")
    return get(db, contact_id)


def delete(db: Connection, contact_id: int) -> None:
    common.delete_record(db, contacts, contact_id, "contact")
