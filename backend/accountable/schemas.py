"""What the API accepts and returns."""

import re
from datetime import date, datetime
from typing import Annotated, Literal
from urllib.parse import urlsplit

from pydantic import AfterValidator, AwareDatetime, BaseModel, BeforeValidator, ConfigDict, Field

from accountable.tables import ActivityType, ContactStatus, Stage

MAX_CENTS = 100_000_000_000  # $1 billion


def blank_to_none(value: object) -> object:
    return None if isinstance(value, str) and not value.strip() else value


def check_email(value: str | None) -> str | None:
    if value and not re.fullmatch(r"[^\s@]+@[^\s@.]+(\.[^\s@.]+)+", value):
        raise ValueError("Enter an email address like name@example.com.")
    return value


def check_website(value: str | None) -> str | None:
    if not value:
        return None
    url = value if re.match(r"[a-z][a-z0-9+.-]*:", value, re.I) else f"https://{value}"
    try:
        parts = urlsplit(url)
        host = parts.hostname or ""
    except ValueError:
        host = ""
    if (
        not host
        or parts.scheme.lower() not in ("http", "https")
        or not re.fullmatch(r"[^\s.]+(\.[^\s.]+)+", host)
        or re.search(r"\s", url)
    ):
        raise ValueError("Enter a web address like example.com.")
    return url


def text(limit: int):
    short_enough = Annotated[str, Field(max_length=limit)]
    return Annotated[short_enough | None, BeforeValidator(blank_to_none)]


Name = Annotated[str, Field(min_length=1, max_length=200)]
Email = Annotated[text(320), AfterValidator(check_email)]
Website = Annotated[text(500), AfterValidator(check_website)]
Cents = Annotated[int, Field(ge=0, le=MAX_CENTS)]
Probability = Annotated[int, Field(ge=0, le=100)]
Description = Annotated[str, Field(min_length=1, max_length=5000)]


class Input(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)


# The *Changes models are for PATCH. Every field can be left out, and only what's sent is changed.
# A field that doesn't allow None can be left out but not emptied.


class OrganizationInput(Input):
    name: Name
    website: Website = None
    industry: text(100) = None
    notes: text(5000) = None


class OrganizationChanges(OrganizationInput):
    name: Name = ""


class ContactInput(Input):
    name: Name
    email: Email = None
    phone: text(50) = None
    job_title: text(200) = None
    status: ContactStatus = ContactStatus.LEAD
    organization_id: int | None = None


class ContactChanges(ContactInput):
    name: Name = ""


class DealInput(Input):
    name: Name
    organization_id: int | None = None
    contact_id: int | None = None
    stage: Stage = Stage.NEW
    value_cents: Cents
    probability: Probability | None = None
    close_date: date
    lost_reason: text(200) = None


class DealChanges(Input):
    name: Name = ""
    organization_id: int | None = None
    contact_id: int | None = None
    stage: Stage = Stage.NEW
    value_cents: Cents = 0
    probability: Probability = 0
    close_date: date = date.min
    lost_reason: text(200) = None


class DealMove(Input):
    stage: Stage
    before_deal_id: int | None = None


class ActivityInput(Input):
    type: ActivityType
    description: Description
    contact_id: int | None = None
    deal_id: int | None = None
    happened_at: AwareDatetime | None = None  # now, if it's left out
    follow_up_date: date | None = None


class ActivityChanges(Input):
    type: ActivityType = ActivityType.NOTE
    description: Description = ""
    happened_at: AwareDatetime = datetime.min
    follow_up_date: date | None = None
    done: bool = False


class Output(BaseModel):
    model_config = ConfigDict(from_attributes=True)


class Organization(Output):
    id: int
    name: str
    website: str | None
    industry: str | None
    notes: str | None
    contact_count: int
    deal_count: int
    open_deal_count: int
    open_value_cents: int


class Contact(Output):
    id: int
    name: str
    email: str | None
    phone: str | None
    job_title: str | None
    status: ContactStatus
    organization_id: int | None
    organization_name: str | None
    deal_count: int
    activity_count: int


class Deal(Output):
    id: int
    name: str
    organization_id: int | None
    organization_name: str | None
    contact_id: int | None
    contact_name: str | None
    stage: Stage
    value_cents: int
    probability: int
    close_date: date
    expected_close_date: date | None
    lost_reason: str | None
    position: int
    is_late: bool
    activity_count: int


class StageInfo(Output):
    id: Stage
    name: str
    probability: int
    is_open: bool


FollowUpState = Literal["overdue", "today", "upcoming", "done"]


class TimelineEntry(Output):
    """An activity, or a change of stage. `kind` says which."""

    kind: Literal["activity", "stage"]
    id: int
    type: ActivityType | None
    description: str
    at: datetime
    contact_id: int | None
    contact_name: str | None
    deal_id: int | None
    deal_name: str | None
    follow_up_date: date | None
    follow_up_state: FollowUpState | None


class MonthWon(Output):
    month: str  # YYYY-MM
    revenue_cents: int
    deal_count: int


class FunnelStage(Output):
    stage: Stage
    reached_count: int
    reached_cents: int
    open_count: int
    open_cents: int
    expected_cents: int


class Dashboard(Output):
    today: date
    months: list[MonthWon]
    open_count: int
    open_cents: int
    expected_cents: int
    late_count: int
    funnel: list[FunnelStage]
    follow_ups: list[TimelineEntry]
    recent: list[TimelineEntry]
