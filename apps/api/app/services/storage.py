from __future__ import annotations

from uuid import UUID

from app.models.blueprint import WorkflowBlueprint
from app.models.execution import ExecutionRun


class InMemoryStorage:
    def __init__(self) -> None:
        self.blueprints: dict[UUID, WorkflowBlueprint] = {}
        self.runs: dict[UUID, ExecutionRun] = {}

    def save_blueprint(self, blueprint: WorkflowBlueprint) -> WorkflowBlueprint:
        self.blueprints[blueprint.id] = blueprint
        return blueprint

    def get_blueprint(self, blueprint_id: UUID) -> WorkflowBlueprint:
        return self.blueprints[blueprint_id]

    def list_blueprints(self) -> list[WorkflowBlueprint]:
        return list(self.blueprints.values())

    def save_run(self, run: ExecutionRun) -> ExecutionRun:
        self.runs[run.id] = run
        return run

    def get_run(self, run_id: UUID) -> ExecutionRun:
        return self.runs[run_id]


storage = InMemoryStorage()
