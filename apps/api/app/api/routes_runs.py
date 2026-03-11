from uuid import UUID

from fastapi import APIRouter, HTTPException

from app.models.execution import ExecutionRun, StartRunRequest, StartRunResponse
from app.services.runtime import runtime_executor
from app.services.storage import storage

router = APIRouter(prefix="/v1/runs", tags=["runs"])


@router.post("/start", response_model=StartRunResponse)
def start_run(req: StartRunRequest) -> StartRunResponse:
    try:
        blueprint = storage.get_blueprint(req.blueprint_id)
    except KeyError as exc:
        raise HTTPException(status_code=404, detail="Blueprint not found") from exc

    run = ExecutionRun(blueprint_id=req.blueprint_id)
    run = runtime_executor.execute(run, blueprint, req.input_payload)
    storage.save_run(run)
    return StartRunResponse(run=run)


@router.get("/{run_id}", response_model=ExecutionRun)
def get_run(run_id: UUID) -> ExecutionRun:
    try:
        return storage.get_run(run_id)
    except KeyError as exc:
        raise HTTPException(status_code=404, detail="Run not found") from exc


@router.get("/{run_id}/events")
def get_events(run_id: UUID) -> list[dict]:
    try:
        run = storage.get_run(run_id)
        return [event.model_dump() for event in run.trace]
    except KeyError as exc:
        raise HTTPException(status_code=404, detail="Run not found") from exc
