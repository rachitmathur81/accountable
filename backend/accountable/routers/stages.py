from fastapi import APIRouter

from accountable import schemas
from accountable.services import stages
from accountable.tables import Stage

router = APIRouter(prefix="/stages", tags=["stages"])


@router.get("", response_model=list[schemas.StageInfo])
def list_stages():
    return [
        {
            "id": stage,
            "name": stages.label(stage),
            "probability": stages.USUAL_PROBABILITY[stage],
            "is_open": stage in stages.OPEN,
        }
        for stage in Stage
    ]
