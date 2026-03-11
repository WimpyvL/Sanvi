from __future__ import annotations

from datetime import datetime

from app.adapters.memory_adapter import InMemoryContextStore
from app.adapters.model_provider import MockModelProvider
from app.adapters.tool_adapter import MockToolAdapter
from app.models.blueprint import NodeType, WorkflowBlueprint
from app.models.execution import ExecutionRun, NodeExecutionState, NodeStatus, RunStatus
from app.services.cost_policy import estimate_cost
from app.services.graph_builder import graph_builder
from app.services.observability import observability_service


class RuntimeExecutor:
    def __init__(self) -> None:
        self.model = MockModelProvider()
        self.tools = MockToolAdapter()
        self.memory = InMemoryContextStore()

    def execute(self, run: ExecutionRun, blueprint: WorkflowBlueprint, input_payload: dict) -> ExecutionRun:
        graph = graph_builder.build(blueprint)
        run.status = RunStatus.RUNNING
        run.started_at = datetime.utcnow()

        node_map = {n.id: n for n in blueprint.nodes}
        agent_map = {a.id: a for a in blueprint.agents}
        context = {"input": input_payload}

        for node_id in graph.topological_order:
            node = node_map[node_id]
            state = run.node_states.setdefault(node_id, NodeExecutionState(node_id=node_id))
            state.status = NodeStatus.RUNNING
            state.started_at = datetime.utcnow()
            observability_service.log(run, node_id, "info", f"Starting node {node.name}")

            try:
                if node.type == NodeType.AGENT:
                    agent = agent_map[node.agent_id]
                    selected_model = blueprint.model_policy.planner_model if agent.model_tier == "strong" else blueprint.model_policy.executor_model
                    result = self.model.invoke(
                        model=selected_model,
                        system_prompt=agent.system_prompt,
                        user_prompt=f"Objective: {agent.objective}",
                        context=context,
                    )
                    state.output = result
                    context[node.id] = result

                elif node.type == NodeType.TOOL:
                    state.output = self.tools.execute(node.name, context, node.config)
                    context[node.id] = state.output

                elif node.type == NodeType.CONDITION:
                    confidence = context.get("n_critic", {}).get("confidence", 0.7)
                    condition_met = confidence < blueprint.execution_policy.confidence_threshold
                    state.output = {"condition_met": condition_met, "confidence": confidence}
                    context[node.id] = state.output

                elif node.type == NodeType.HUMAN_REVIEW:
                    state.status = NodeStatus.WAITING_HUMAN
                    run.status = RunStatus.WAITING_HUMAN
                    state.output = {"action": "auto-approved in MVP mode"}
                    context[node.id] = state.output
                    state.status = NodeStatus.SUCCESS
                    run.status = RunStatus.RUNNING

                else:
                    state.output = {"message": "node executed"}
                    context[node.id] = state.output

                state.status = NodeStatus.SUCCESS
                state.ended_at = datetime.utcnow()
                observability_service.log(run, node_id, "info", f"Node {node.name} success")

            except Exception as exc:
                state.status = NodeStatus.FAILED
                state.error = str(exc)
                state.ended_at = datetime.utcnow()
                run.status = RunStatus.FAILED
                observability_service.log(run, node_id, "error", f"Node failed: {exc}")
                if blueprint.execution_policy.fail_fast:
                    break

        if run.status != RunStatus.FAILED:
            run.status = RunStatus.SUCCESS
        run.ended_at = datetime.utcnow()
        run.output = context
        run.cost_report = estimate_cost(
            blueprint=blueprint,
            total_tokens_in=2400,
            total_tokens_out=1400,
            planner_calls=1,
            executor_calls=max(1, len(blueprint.nodes) - 1),
        )
        return run


runtime_executor = RuntimeExecutor()
