from fastapi import APIRouter

from accountable import schemas
from accountable.dependencies import Db
from accountable.services import activities

router = APIRouter(prefix="/activities", tags=["activities"])


@router.post("", response_model=schemas.TimelineEntry, status_code=201)
def add_activity(values: schemas.ActivityInput, db: Db):
    return activities.add(db, values.model_dump())


@router.patch("/{activity_id}", response_model=schemas.TimelineEntry)
def update_activity(activity_id: int, changes: schemas.ActivityChanges, db: Db):
    return activities.update(db, activity_id, changes.model_dump(exclude_unset=True))


@router.delete("/{activity_id}", status_code=204)
def delete_activity(activity_id: int, db: Db) -> None:
    activities.delete(db, activity_id)
