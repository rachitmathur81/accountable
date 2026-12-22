"""The database tables."""

from datetime import UTC, datetime
from enum import StrEnum

from sqlalchemy import (
    BigInteger,
    CheckConstraint,
    Column,
    Date,
    DateTime,
    Enum,
    ForeignKey,
    Integer,
    MetaData,
    String,
    Table,
    Text,
    and_,
    column,
    or_,
)
from sqlalchemy.types import TypeDecorator

from accountable import clock


class Stage(StrEnum):
    NEW = "new"
    QUALIFIED = "qualified"
    PROPOSAL = "proposal"
    NEGOTIATION = "negotiation"
    WON = "won"
    LOST = "lost"


class ContactStatus(StrEnum):
    LEAD = "lead"
    QUALIFIED = "qualified"
    CUSTOMER = "customer"


class ActivityType(StrEnum):
    NOTE = "note"
    CALL = "call"
    EMAIL = "email"


class UtcDateTime(TypeDecorator):
    """A moment in time. SQLite forgets time zones, so this puts UTC back."""

    impl = DateTime(timezone=True)
    cache_ok = True

    def process_bind_param(self, value: datetime | None, dialect) -> datetime | None:
        return value.astimezone(UTC) if value else None

    def process_result_value(self, value: datetime | None, dialect) -> datetime | None:
        if value is None:
            return None
        return value.replace(tzinfo=UTC) if value.tzinfo is None else value.astimezone(UTC)


def one_of(values: type[StrEnum], name: str) -> Enum:
    return Enum(*[v.value for v in values], name=name, native_enum=False, create_constraint=True)


def record_columns() -> list[Column]:
    return [
        Column("id", Integer, primary_key=True),
        Column("created_at", UtcDateTime, nullable=False, default=lambda: clock.now()),
        Column(
            "updated_at",
            UtcDateTime,
            nullable=False,
            default=lambda: clock.now(),
            onupdate=lambda: clock.now(),
        ),
    ]


def link(name: str, target: str, on_delete: str, nullable: bool = True) -> Column:
    return Column(
        name, ForeignKey(f"{target}.id", ondelete=on_delete), nullable=nullable, index=True
    )


metadata = MetaData(
    naming_convention={
        "ix": "ix_%(column_0_label)s",
        "ck": "ck_%(table_name)s_%(constraint_name)s",
        "fk": "fk_%(table_name)s_%(column_0_name)s",
        "pk": "pk_%(table_name)s",
    }
)

organizations = Table(
    "organizations",
    metadata,
    *record_columns(),
    Column("name", String(200), nullable=False),
    Column("website", String(500)),
    Column("industry", String(100)),
    Column("notes", Text),
)

contacts = Table(
    "contacts",
    metadata,
    *record_columns(),
    Column("name", String(200), nullable=False),
    Column("email", String(320)),
    Column("phone", String(50)),
    Column("job_title", String(200)),
    Column("status", one_of(ContactStatus, "status"), nullable=False),
    link("organization_id", "organizations", "SET NULL"),
)

deals = Table(
    "deals",
    metadata,
    *record_columns(),
    Column("name", String(200), nullable=False),
    link("organization_id", "organizations", "SET NULL"),
    link("contact_id", "contacts", "SET NULL"),
    Column("stage", one_of(Stage, "stage"), nullable=False),
    Column("value_cents", BigInteger, nullable=False),
    Column("probability", Integer, nullable=False),
    # Expected while the deal is open, actual once it's closed.
    Column("close_date", Date, nullable=False),
    # The expected date a closed deal had, given back if it's reopened.
    Column("expected_close_date", Date),
    # How far the deal got, for the funnel.
    Column("last_open_stage", one_of(Stage, "last_open_stage"), nullable=False),
    Column("lost_reason", String(200)),
    # Place in its pipeline column, from 0.
    Column("position", Integer, nullable=False),
    CheckConstraint(column("value_cents") >= 0, name="value_not_negative"),
    CheckConstraint(column("probability").between(0, 100), name="probability_range"),
)

activities = Table(
    "activities",
    metadata,
    *record_columns(),
    Column("type", one_of(ActivityType, "type"), nullable=False),
    link("contact_id", "contacts", "CASCADE"),
    link("deal_id", "deals", "CASCADE"),
    Column("description", Text, nullable=False),
    Column("happened_at", UtcDateTime, nullable=False),
    Column("follow_up_date", Date),
    Column("done_at", UtcDateTime),
    CheckConstraint(
        or_(
            and_(column("contact_id").is_(None), column("deal_id").is_not(None)),
            and_(column("contact_id").is_not(None), column("deal_id").is_(None)),
        ),
        name="one_contact_or_deal",
    ),
)

stage_changes = Table(
    "stage_changes",
    metadata,
    Column("id", Integer, primary_key=True),
    link("deal_id", "deals", "CASCADE", nullable=False),
    Column("from_stage", one_of(Stage, "from_stage"), nullable=False),
    Column("to_stage", one_of(Stage, "to_stage"), nullable=False),
    Column("changed_at", UtcDateTime, nullable=False, default=lambda: clock.now()),
)

# Has a row once the sample data has been loaded, which marks the database as no longer new.
app_meta = Table(
    "app_meta",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("sample_data_loaded_at", UtcDateTime, nullable=False),
)
