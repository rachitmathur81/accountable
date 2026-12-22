"""Every figure on the dashboard."""

from collections.abc import Sequence
from datetime import date
from typing import Any

from sqlalchemy import Connection, Row, select

from accountable import clock
from accountable.services import stages, timeline
from accountable.tables import Stage, deals

MONTHS_SHOWN = 12
RECENT_SHOWN = 10
FUNNEL = (*stages.OPEN, Stage.WON)


def summary(db: Connection) -> dict[str, Any]:
    today = clock.today()
    rows = db.execute(
        select(
            deals.c.stage,
            deals.c.last_open_stage,
            deals.c.value_cents,
            deals.c.probability,
            deals.c.close_date,
        )
    ).all()
    open_deals = [row for row in rows if row.stage in stages.OPEN]
    return {
        "today": today,
        "months": _months_won([row for row in rows if row.stage == Stage.WON], today),
        "open_count": len(open_deals),
        "open_cents": _total(open_deals),
        "expected_cents": expected_cents(open_deals),
        "late_count": sum(stages.is_late(r.stage, r.close_date, today) for r in open_deals),
        "funnel": _funnel(rows),
        "follow_ups": timeline.follow_ups(db),
        "recent": timeline.recent(db, RECENT_SHOWN),
    }


def expected_cents(rows: Sequence[Row]) -> int:
    """Value times probability, added up exactly and then rounded once to a whole dollar."""
    hundredths_of_cents = sum(row.value_cents * row.probability for row in rows)
    return (hundredths_of_cents + 5_000) // 10_000 * 100


def last_months(today: date, count: int) -> list[str]:
    """The last `count` months as YYYY-MM, oldest first, ending with this one."""
    this_month = today.year * 12 + today.month - 1
    months = range(this_month - count + 1, this_month + 1)
    return [f"{month // 12:04}-{month % 12 + 1:02}" for month in months]


def _total(rows: Sequence[Row]) -> int:
    return sum(row.value_cents for row in rows)


def _months_won(won: Sequence[Row], today: date) -> list[dict[str, Any]]:
    result = []
    for month in last_months(today, MONTHS_SHOWN):
        in_month = [row for row in won if f"{row.close_date:%Y-%m}" == month]
        result.append(
            {"month": month, "revenue_cents": _total(in_month), "deal_count": len(in_month)}
        )
    return result


def _furthest(row: Row) -> int:
    """How far along the funnel a deal got."""
    return FUNNEL.index(row.last_open_stage if row.stage == Stage.LOST else row.stage)


def _funnel(rows: Sequence[Row]) -> list[dict[str, Any]]:
    result = []
    for place, stage in enumerate(FUNNEL):
        reached = [row for row in rows if _furthest(row) >= place]
        open_here = [row for row in rows if row.stage == stage and stage in stages.OPEN]
        result.append(
            {
                "stage": stage,
                "reached_count": len(reached),
                "reached_cents": _total(reached),
                "open_count": len(open_here),
                "open_cents": _total(open_here),
                "expected_cents": expected_cents(open_here),
            }
        )
    return result
