from app.models.execution import ExecutionEvent, ExecutionRun


class ObservabilityService:
    def log(self, run: ExecutionRun, node_id: str, level: str, message: str) -> None:
        run.trace.append(ExecutionEvent(node_id=node_id, level=level, message=message))


observability_service = ObservabilityService()
