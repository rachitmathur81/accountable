from fastapi import APIRouter

from accountable import schemas
from accountable.dependencies import Db
from accountable.services import dashboard

router = APIRouter(prefix="/dashboard", tags=["dashboard"])


@router.get("", response_model=schemas.Dashboard)
def get_dashboard(db: Db):
    return dashboard.summary(db)
