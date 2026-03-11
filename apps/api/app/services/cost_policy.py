from app.models.blueprint import WorkflowBlueprint
from app.models.execution import CostReport


MODEL_COST_PER_1K = {
    "gpt-5": 0.030,
    "gpt-5-mini": 0.004,
    "gpt-5-nano": 0.001,
}


def estimate_cost(blueprint: WorkflowBlueprint, total_tokens_in: int, total_tokens_out: int, planner_calls: int, executor_calls: int) -> CostReport:
    planner_model = blueprint.model_policy.planner_model
    executor_model = blueprint.model_policy.executor_model

    planner_cost = ((total_tokens_in + total_tokens_out) / 1000.0) * MODEL_COST_PER_1K.get(planner_model, 0.02) * planner_calls
    executor_cost = ((total_tokens_in + total_tokens_out) / 1000.0) * MODEL_COST_PER_1K.get(executor_model, 0.003) * executor_calls

    report = CostReport(
        estimated_input_tokens=total_tokens_in,
        estimated_output_tokens=total_tokens_out,
        estimated_cost_usd=round(planner_cost + executor_cost, 6),
        model_breakdown={planner_model: round(planner_cost, 6), executor_model: round(executor_cost, 6)},
    )
    return report
