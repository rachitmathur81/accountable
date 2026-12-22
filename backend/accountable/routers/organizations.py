from fastapi import APIRouter

from accountable import schemas
from accountable.dependencies import Db
from accountable.services import organizations

router = APIRouter(prefix="/organizations", tags=["organizations"])


@router.get("", response_model=list[schemas.Organization])
def list_organizations(db: Db):
    return organizations.list_all(db)


@router.post("", response_model=schemas.Organization, status_code=201)
def add_organization(values: schemas.OrganizationInput, db: Db):
    return organizations.add(db, values.model_dump())


@router.get("/{organization_id}", response_model=schemas.Organization)
def get_organization(organization_id: int, db: Db):
    return organizations.get(db, organization_id)


@router.patch("/{organization_id}", response_model=schemas.Organization)
def update_organization(organization_id: int, changes: schemas.OrganizationChanges, db: Db):
    return organizations.update(db, organization_id, changes.model_dump(exclude_unset=True))


@router.delete("/{organization_id}", status_code=204)
def delete_organization(organization_id: int, db: Db) -> None:
    organizations.delete(db, organization_id)
