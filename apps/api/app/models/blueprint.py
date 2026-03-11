from __future__ import annotations

from enum import Enum
from typing import Any, Literal
from uuid import UUID, uuid4

from pydantic import BaseModel, Field


class ValidationStatus(str, Enum):
    DRAFT = "draft"
    VALID = "valid"
    INVALID = "invalid"


class NodeType(str, Enum):
    AGENT = "agent"
    TOOL = "tool"
    CONDITION = "condition"
    HUMAN_REVIEW = "human_review"
    SWITCH = "switch"
    MERGE = "merge"


class ExecutionMode(str, Enum):
    SEQUENTIAL = "sequential"
    PARALLEL = "parallel"
    CONDITIONAL = "conditional"


class ToolBinding(BaseModel):
    id: str
    adapter_type: str
    config: dict[str, Any] = Field(default_factory=dict)


class MemoryBinding(BaseModel):
    id: str
    adapter_type: str
    namespace: str
    ttl_seconds: int | None = None
    config: dict[str, Any] = Field(default_factory=dict)


class ModelPolicy(BaseModel):
    planner_model: str
    executor_model: str
    critic_model: str | None = None
    max_tokens: int = 4096
    temperature: float = 0.2


class AgentProfile(BaseModel):
    id: str
    name: str
    role: str
    objective: str
    system_prompt: str
    skills: list[str] = Field(default_factory=list)
    tool_bindings: list[str] = Field(default_factory=list)
    memory_bindings: list[str] = Field(default_factory=list)
    model_tier: Literal["strong", "cheap"] = "cheap"


class ConditionRule(BaseModel):
    id: str
    expression: str
    on_true_edge: str
    on_false_edge: str | None = None


class HumanReviewGate(BaseModel):
    id: str
    reviewers: list[str] = Field(default_factory=list)
    sla_seconds: int = 1800
    required: bool = True
    fallback_action: Literal["approve", "reject", "timeout_route"] = "timeout_route"


class GraphNode(BaseModel):
    id: str
    name: str
    type: NodeType
    execution_mode: ExecutionMode = ExecutionMode.SEQUENTIAL
    agent_id: str | None = None
    tool_binding_id: str | None = None
    condition_rule_id: str | None = None
    human_review_gate_id: str | None = None
    retry_limit: int = 1
    timeout_seconds: int = 120
    input_schema: dict[str, Any] = Field(default_factory=dict)
    output_schema: dict[str, Any] = Field(default_factory=dict)
    config: dict[str, Any] = Field(default_factory=dict)


class GraphEdge(BaseModel):
    id: str
    source: str
    target: str
    condition: str | None = None
    label: str | None = None


class ExecutionPolicy(BaseModel):
    max_concurrency: int = 4
    retry_backoff_seconds: int = 2
    fail_fast: bool = False
    require_human_for_low_confidence: bool = True
    confidence_threshold: float = 0.65


class ValidationReport(BaseModel):
    status: ValidationStatus = ValidationStatus.DRAFT
    errors: list[str] = Field(default_factory=list)
    warnings: list[str] = Field(default_factory=list)


class WorkflowBlueprint(BaseModel):
    id: UUID = Field(default_factory=uuid4)
    name: str
    description: str
    version: int = 1
    metadata: dict[str, Any] = Field(default_factory=dict)
    agents: list[AgentProfile] = Field(default_factory=list)
    nodes: list[GraphNode] = Field(default_factory=list)
    edges: list[GraphEdge] = Field(default_factory=list)
    tools: list[ToolBinding] = Field(default_factory=list)
    memory: list[MemoryBinding] = Field(default_factory=list)
    condition_rules: list[ConditionRule] = Field(default_factory=list)
    human_review_gates: list[HumanReviewGate] = Field(default_factory=list)
    model_policy: ModelPolicy
    execution_policy: ExecutionPolicy = Field(default_factory=ExecutionPolicy)
    validation: ValidationReport = Field(default_factory=ValidationReport)


class CompileIntentRequest(BaseModel):
    intent: str
    conversation_context: list[str] = Field(default_factory=list)


class CompileIntentResponse(BaseModel):
    blueprint: WorkflowBlueprint
    reasoning: list[str] = Field(default_factory=list)
