"""Small helpers shared by the services."""

from sqlalchemy import Connection, Table, select

from accountable.errors import FieldError, NotFoundError


def check_link(db: Connection, table: Table, field: str, record_id: int | None, what: str) -> None:
    """Refuse a link to a record that isn't there."""
    if record_id is not None and not exists(db, table, record_id):
        raise FieldError(field, f"This {what} no longer exists. Choose another.")


def exists(db: Connection, table: Table, record_id: int) -> bool:
    return db.execute(select(table.c.id).where(table.c.id == record_id)).first() is not None


def require(db: Connection, table: Table, record_id: int, what: str) -> None:
    if not exists(db, table, record_id):
        raise NotFoundError(what)


def update_record(db: Connection, table: Table, record_id: int, changes: dict, what: str) -> None:
    require(db, table, record_id, what)
    if changes:
        db.execute(table.update().where(table.c.id == record_id).values(**changes))


def delete_record(db: Connection, table: Table, record_id: int, what: str) -> None:
    """Delete a record. Foreign keys unlink or delete the records linked to it."""
    if db.execute(table.delete().where(table.c.id == record_id)).rowcount == 0:
        raise NotFoundError(what)
