from fastapi import APIRouter

from accountable import schemas
from accountable.dependencies import Db
from accountable.services import deals, timeline

router = APIRouter(prefix="/deals", tags=["deals"])


@router.get("", response_model=list[schemas.Deal])
def list_deals(db: Db):
    return deals.list_all(db)


@router.post("", response_model=schemas.Deal, status_code=201)
def add_deal(values: schemas.DealInput, db: Db):
    return deals.add(db, values.model_dump())


@router.get("/{deal_id}", response_model=schemas.Deal)
def get_deal(deal_id: int, db: Db):
    return deals.get(db, deal_id)


@router.patch("/{deal_id}", response_model=schemas.Deal)
def update_deal(deal_id: int, changes: schemas.DealChanges, db: Db):
    return deals.update(db, deal_id, changes.model_dump(exclude_unset=True))


@router.delete("/{deal_id}", status_code=204)
def delete_deal(deal_id: int, db: Db) -> None:
    deals.delete(db, deal_id)


@router.get("/{deal_id}/timeline", response_model=list[schemas.TimelineEntry])
def get_timeline(deal_id: int, db: Db):
    return timeline.for_deal(db, deal_id)


@router.post("/{deal_id}/move", response_model=schemas.Deal)
def move_deal(deal_id: int, target: schemas.DealMove, db: Db):
    return deals.move(db, deal_id, target.stage, target.before_deal_id)
