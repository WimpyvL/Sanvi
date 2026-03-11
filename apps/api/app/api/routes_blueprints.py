from uuid import UUID

from fastapi import APIRouter, HTTPException

from app.models.blueprint import WorkflowBlueprint
from app.services.storage import storage

router = APIRouter(prefix="/v1/blueprints", tags=["blueprints"])


@router.post("", response_model=WorkflowBlueprint)
def create_blueprint(blueprint: WorkflowBlueprint) -> WorkflowBlueprint:
    return storage.save_blueprint(blueprint)


@router.get("", response_model=list[WorkflowBlueprint])
def list_blueprints() -> list[WorkflowBlueprint]:
    return storage.list_blueprints()


@router.get("/{blueprint_id}", response_model=WorkflowBlueprint)
def get_blueprint(blueprint_id: UUID) -> WorkflowBlueprint:
    try:
        return storage.get_blueprint(blueprint_id)
    except KeyError as exc:
        raise HTTPException(status_code=404, detail="Blueprint not found") from exc
