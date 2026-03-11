from fastapi import APIRouter
from pydantic import BaseModel

from app.models.blueprint import WorkflowBlueprint
from app.services.graph_builder import ExecutableGraph, graph_builder

router = APIRouter(prefix="/v1/graph", tags=["graph"])


class BuildGraphRequest(BaseModel):
    blueprint: WorkflowBlueprint


class BuildGraphResponse(BaseModel):
    graph: ExecutableGraph


@router.post("/build", response_model=BuildGraphResponse)
def build_graph(req: BuildGraphRequest) -> BuildGraphResponse:
    return BuildGraphResponse(graph=graph_builder.build(req.blueprint))
