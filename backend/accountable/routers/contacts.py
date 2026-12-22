from fastapi import APIRouter

from accountable import schemas
from accountable.dependencies import Db
from accountable.services import contacts, timeline

router = APIRouter(prefix="/contacts", tags=["contacts"])


@router.get("", response_model=list[schemas.Contact])
def list_contacts(db: Db):
    return contacts.list_all(db)


@router.post("", response_model=schemas.Contact, status_code=201)
def add_contact(values: schemas.ContactInput, db: Db):
    return contacts.add(db, values.model_dump())


@router.get("/{contact_id}", response_model=schemas.Contact)
def get_contact(contact_id: int, db: Db):
    return contacts.get(db, contact_id)


@router.patch("/{contact_id}", response_model=schemas.Contact)
def update_contact(contact_id: int, changes: schemas.ContactChanges, db: Db):
    return contacts.update(db, contact_id, changes.model_dump(exclude_unset=True))


@router.delete("/{contact_id}", status_code=204)
def delete_contact(contact_id: int, db: Db) -> None:
    contacts.delete(db, contact_id)


@router.get("/{contact_id}/timeline", response_model=list[schemas.TimelineEntry])
def get_timeline(contact_id: int, db: Db):
    return timeline.for_contact(db, contact_id)
