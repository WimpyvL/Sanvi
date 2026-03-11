from __future__ import annotations

from app.config import settings
from app.models.blueprint import (
    AgentProfile,
    CompileIntentRequest,
    CompileIntentResponse,
    ConditionRule,
    ExecutionMode,
    GraphEdge,
    GraphNode,
    HumanReviewGate,
    ModelPolicy,
    NodeType,
    ValidationReport,
    ValidationStatus,
    WorkflowBlueprint,
)


class IntentCompiler:
    def compile(self, req: CompileIntentRequest) -> CompileIntentResponse:
        intent = req.intent.lower()

        agents = [
            AgentProfile(
                id="planner",
                name="Planner",
                role="planner",
                objective="Plan task decomposition and routing strategy",
                system_prompt="You are a strategic workflow planner. Produce crisp plans.",
                model_tier="strong",
            ),
            AgentProfile(
                id="researcher",
                name="Researcher",
                role="researcher",
                objective="Gather relevant evidence",
                system_prompt="You gather factual evidence and cite sources.",
                model_tier="cheap",
            ),
            AgentProfile(
                id="critic",
                name="Critic",
                role="critic",
                objective="Identify weaknesses and risks",
                system_prompt="You challenge assumptions and find errors.",
                model_tier="cheap",
            ),
            AgentProfile(
                id="summarizer",
                name="Summarizer",
                role="summarizer",
                objective="Produce concise final output",
                system_prompt="You summarize findings and decisions.",
                model_tier="cheap",
            ),
        ]

        nodes = [
            GraphNode(id="n_plan", name="Plan", type=NodeType.AGENT, execution_mode=ExecutionMode.SEQUENTIAL, agent_id="planner"),
            GraphNode(id="n_research", name="Research", type=NodeType.AGENT, execution_mode=ExecutionMode.SEQUENTIAL, agent_id="researcher"),
            GraphNode(id="n_critic", name="Critique", type=NodeType.AGENT, execution_mode=ExecutionMode.SEQUENTIAL, agent_id="critic"),
            GraphNode(id="n_summary", name="Summarize", type=NodeType.AGENT, execution_mode=ExecutionMode.SEQUENTIAL, agent_id="summarizer"),
        ]

        edges = [
            GraphEdge(id="e1", source="n_plan", target="n_research"),
            GraphEdge(id="e2", source="n_research", target="n_critic"),
            GraphEdge(id="e3", source="n_critic", target="n_summary"),
        ]

        condition_rules = []
        human_review_gates = []

        if "verifier" in intent:
            agents.append(
                AgentProfile(
                    id="verifier",
                    name="Verifier",
                    role="verifier",
                    objective="Verify factual consistency",
                    system_prompt="You verify claims against gathered evidence.",
                    model_tier="cheap",
                )
            )
            nodes.insert(2, GraphNode(id="n_verify", name="Verify", type=NodeType.AGENT, agent_id="verifier"))
            edges = [
                GraphEdge(id="e1", source="n_plan", target="n_research"),
                GraphEdge(id="e2", source="n_research", target="n_verify"),
                GraphEdge(id="e3", source="n_verify", target="n_critic"),
                GraphEdge(id="e4", source="n_critic", target="n_summary"),
            ]

        if "human review" in intent or "confidence" in intent:
            condition_rules.append(
                ConditionRule(
                    id="c_low_conf",
                    expression="context.confidence < execution_policy.confidence_threshold",
                    on_true_edge="e_review",
                    on_false_edge="e_pass",
                )
            )
            human_review_gates.append(HumanReviewGate(id="hr_main", reviewers=["ops@local"], sla_seconds=900, required=True))
            nodes.insert(
                -1,
                GraphNode(
                    id="n_conf_switch",
                    name="Confidence Check",
                    type=NodeType.CONDITION,
                    execution_mode=ExecutionMode.CONDITIONAL,
                    condition_rule_id="c_low_conf",
                ),
            )
            nodes.insert(
                -1,
                GraphNode(id="n_human", name="Human Review", type=NodeType.HUMAN_REVIEW, human_review_gate_id="hr_main"),
            )
            edges = [
                GraphEdge(id="e1", source="n_plan", target="n_research"),
                GraphEdge(id="e2", source="n_research", target="n_critic"),
                GraphEdge(id="e3", source="n_critic", target="n_conf_switch"),
                GraphEdge(id="e_review", source="n_conf_switch", target="n_human", condition="true"),
                GraphEdge(id="e_pass", source="n_conf_switch", target="n_summary", condition="false"),
                GraphEdge(id="e5", source="n_human", target="n_summary"),
            ]

        blueprint = WorkflowBlueprint(
            name="Compiled Multi-Agent Workflow",
            description=req.intent,
            agents=agents,
            nodes=nodes,
            edges=edges,
            condition_rules=condition_rules,
            human_review_gates=human_review_gates,
            model_policy=ModelPolicy(
                planner_model=settings.strong_model,
                executor_model=settings.cheap_model,
                critic_model=settings.cheap_model,
            ),
            validation=ValidationReport(status=ValidationStatus.VALID),
        )

        reasoning = [
            "Stage 1 role assignment: planner/researcher/critic/summarizer selected.",
            "Stage 2 topology: sequential pipeline with optional condition/human review path.",
            "Stage 3 semantic completion: prompts, model policy, retries, confidence threshold applied.",
        ]

        return CompileIntentResponse(blueprint=blueprint, reasoning=reasoning)


intent_compiler = IntentCompiler()
