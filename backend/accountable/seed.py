"""The sample data. `npm run seed` replaces everything in the database with it.

Dates are set relative to today, so there's always something won this month and something overdue.
Loading it twice on the same day gives the same data.
"""

from collections import defaultdict
from datetime import date, datetime, time, timedelta
from random import Random
from typing import Any

from sqlalchemy import Connection, Engine, select

from accountable import clock, config
from accountable.db import make_engine
from accountable.sample_text import (
    CONTACT_NOTES,
    CONTACTS,
    DEAL_NOTES,
    FOLLOW_UPS,
    LOST_DEALS,
    OPEN_DEALS,
    ORGANIZATIONS,
    WON_DEALS,
)
from accountable.services import stages
from accountable.tables import (
    Stage,
    activities,
    app_meta,
    contacts,
    deals,
    metadata,
    organizations,
    stage_changes,
)

DEAL_ACTIVITIES = 108
CONTACT_ACTIVITIES = 30


def prepare(engine: Engine) -> None:
    """Create the tables, and load the sample data if the database is new.

    Only the marker in app_meta decides that. Empty tables can mean everything was deleted.
    """
    metadata.create_all(engine)
    with engine.begin() as db:
        if db.execute(select(app_meta.c.id)).first() is None:
            load(db)


def reset(engine: Engine) -> None:
    """Replace everything with the sample data, in one step. The app can be running."""
    metadata.create_all(engine)
    with engine.begin() as db:
        load(db)


def load(db: Connection) -> None:
    for table in reversed(metadata.sorted_tables):
        db.execute(table.delete())
    _Sample(db, clock.today()).load()
    mark_loaded(db)


def mark_loaded(db: Connection) -> None:
    db.execute(app_meta.insert().values(id=1, sample_data_loaded_at=clock.now()))


def day_in_month(today: date, months_ago: int, day: int) -> date:
    """A day in an earlier month, or in this one but not after today. `day` is 28 or less."""
    month = today.year * 12 + today.month - 1 - months_ago
    found = date(month // 12, month % 12 + 1, day)
    return min(found, today)


class _Sample:
    def __init__(self, db: Connection, today: date):
        self.db = db
        self.today = today
        self.random = Random(2026)
        self.positions: dict[str, int] = defaultdict(int)
        self.deals: list[dict[str, Any]] = []

    def load(self) -> None:
        self._load_organizations()
        self._load_contacts()
        self._load_deals()
        self._load_activities()

    def _at(self, day: date) -> datetime:
        """A time in working hours on a past day."""
        day = min(day, self.today - timedelta(days=1))
        clock_time = time(self.random.randint(9, 16), self.random.choice(range(0, 60, 5)))
        return datetime.combine(day, clock_time).astimezone()

    def _load_organizations(self) -> None:
        created = self._at(self.today - timedelta(days=400))
        rows = [
            {
                "id": i,
                "name": name,
                "website": f"https://{site}.example.com",
                "industry": industry,
                "notes": notes,
                "created_at": created,
                "updated_at": created,
            }
            for i, (name, site, industry, notes) in enumerate(ORGANIZATIONS, start=1)
        ]
        self.db.execute(organizations.insert(), rows)
        self.organization_ids = {row["name"]: row["id"] for row in rows}

    def _load_contacts(self) -> None:
        won = {organization for _, organization, *_ in WON_DEALS}
        moving = {organization for _, organization, stage, *_ in OPEN_DEALS if stage != Stage.NEW}
        created = self._at(self.today - timedelta(days=390))
        self.contact_ids: dict[str, list[int]] = defaultdict(list)
        self.contact_names: dict[str, int] = {}
        rows = []
        for i, (name, title, organization) in enumerate(CONTACTS, start=1):
            if organization in won:
                status = "customer"
            elif organization in moving:
                status = "qualified"
            else:
                status = "lead"
            rows.append(
                {
                    "id": i,
                    "name": name,
                    "email": f"{name.lower().replace(' ', '.')}@example.com",
                    "phone": f"555-01{i:02}",
                    "job_title": title,
                    "status": status,
                    "organization_id": self.organization_ids.get(organization),
                    "created_at": created,
                    "updated_at": created,
                }
            )
            self.contact_ids[organization].append(i)
            self.contact_names[name] = i
        self.db.execute(contacts.insert(), rows)

    def _load_deals(self) -> None:
        for name, organization, stage, dollars, days, probability in OPEN_DEALS:
            close = self.today + timedelta(days=days)
            self._add_deal(name, organization, stage, dollars, close, probability=probability)
        for name, organization, dollars, months_ago, day in WON_DEALS:
            close = day_in_month(self.today, months_ago, day)
            self._add_deal(name, organization, Stage.WON, dollars, close, Stage.NEGOTIATION)
        for name, organization, dollars, months_ago, day, last_stage, reason in LOST_DEALS:
            close = day_in_month(self.today, months_ago, day)
            self._add_deal(name, organization, Stage.LOST, dollars, close, last_stage, reason)

    def _add_deal(
        self,
        name: str,
        organization: str,
        stage: str,
        dollars: int,
        close: date,
        last_open_stage: str | None = None,
        lost_reason: str | None = None,
        probability: int | None = None,
    ) -> None:
        closed = stage in stages.CLOSED
        last_day = close if closed else self.today - timedelta(days=self.random.randint(1, 20))
        path = [*stages.OPEN[: stages.OPEN.index(last_open_stage or stage) + 1]]
        if closed:
            path.append(stage)

        # Work back from the latest change of stage to the day the deal was added.
        moments = [self._at(last_day)]
        for _ in path[1:]:
            moments.insert(0, moments[0] - timedelta(days=self.random.randint(6, 18)))

        deal = {
            "id": len(self.deals) + 1,
            "name": name,
            "organization_id": self.organization_ids[organization],
            "contact_id": self.random.choice(self.contact_ids[organization]),
            "stage": stage,
            "value_cents": dollars * 100,
            "probability": probability or stages.USUAL_PROBABILITY[stage],
            "close_date": close,
            "expected_close_date": (
                close + timedelta(days=self.random.randint(-10, 14)) if closed else None
            ),
            "last_open_stage": last_open_stage or stage,
            "lost_reason": lost_reason,
            "position": self.positions[stage],
            "created_at": moments[0],
            "updated_at": moments[-1],
        }
        self.positions[stage] += 1
        self.deals.append(deal)
        self.db.execute(deals.insert().values(**deal))
        for before, after, moment in zip(path, path[1:], moments[1:], strict=False):
            self.db.execute(
                stage_changes.insert().values(
                    deal_id=deal["id"], from_stage=before, to_stage=after, changed_at=moment
                )
            )

    def _load_activities(self) -> None:
        deal_ids = {deal["name"]: deal["id"] for deal in self.deals}
        for kind, description, about, due_in_days in FOLLOW_UPS:
            self._add_activity(
                kind,
                description,
                self._at(self.today - timedelta(days=self.random.randint(1, 9))),
                deal_id=deal_ids.get(about),
                contact_id=self.contact_names.get(about),
                follow_up_date=self.today + timedelta(days=due_in_days),
            )
        for i in range(DEAL_ACTIVITIES):
            deal = self.deals[i % len(self.deals)]
            kind, description = self.random.choice(DEAL_NOTES)
            days = max(1, (deal["updated_at"] - deal["created_at"]).days)
            moment = deal["created_at"] + timedelta(days=self.random.randint(0, days), minutes=20)
            self._add_finished(kind, description, moment, deal_id=deal["id"])
        for _ in range(CONTACT_ACTIVITIES):
            kind, description = self.random.choice(CONTACT_NOTES)
            moment = self._at(self.today - timedelta(days=self.random.randint(2, 200)))
            contact_id = self.random.randint(1, len(CONTACTS))
            self._add_finished(kind, description, moment, contact_id=contact_id)

    def _add_finished(self, kind: str, description: str, moment: datetime, **about: int) -> None:
        """An activity in the past. About one in four had a follow-up, since done."""
        moment = min(moment, self._at(self.today - timedelta(days=1)))
        followed_up = self.random.random() < 0.25
        self._add_activity(
            kind,
            description,
            moment,
            follow_up_date=moment.date() if followed_up else None,
            done_at=moment + timedelta(hours=2) if followed_up else None,
            **about,
        )

    def _add_activity(self, kind: str, description: str, moment: datetime, **rest: Any) -> None:
        self.db.execute(
            activities.insert().values(
                type=kind,
                description=description,
                happened_at=moment,
                created_at=moment,
                updated_at=moment,
                **rest,
            )
        )


def main() -> None:
    engine = make_engine(config.database_url())
    reset(engine)
    engine.dispose()
    print("Accountable now has a fresh copy of the sample data.")


if __name__ == "__main__":
    main()
