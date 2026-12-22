"""The only place that reads the time, so tests can replace it."""

from datetime import UTC, date, datetime


def today() -> date:
    """The date on the computer running the app."""
    return date.today()


def now() -> datetime:
    return datetime.now(UTC)
