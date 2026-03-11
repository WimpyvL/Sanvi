from __future__ import annotations

from datetime import datetime
from enum import Enum
from typing import Any
from uuid import UUID, uuid4

from pydantic import BaseModel, Field


class RunStatus(str, Enum):
    QUEUED = "queued"
    RUNNING = "running"
    SUCCESS = "success"
    FAILED = "failed"
    WAITING_HUMAN = "waiting_human"


class NodeStatus(str, Enum):
    PENDING = "pending"
    RUNNING = "running"
    SUCCESS = "success"
    FAILED = "failed"
    SKIPPED = "skipped"
    WAITING_HUMAN = "waiting_human"


class CostReport(BaseModel):
    estimated_input_tokens: int = 0
    estimated_output_tokens: int = 0
    estimated_cost_usd: float = 0.0
    model_breakdown: dict[str, float] = Field(default_factory=dict)


class NodeExecutionState(BaseModel):
    node_id: str
    status: NodeStatus = NodeStatus.PENDING
    started_at: datetime | None = None
    ended_at: datetime | None = None
    attempt: int = 0
    error: str | None = None
    output: dict[str, Any] = Field(default_factory=dict)
    logs: list[str] = Field(default_factory=list)


class ExecutionEvent(BaseModel):
    timestamp: datetime = Field(default_factory=datetime.utcnow)
    node_id: str
    level: str
    message: str


class ExecutionRun(BaseModel):
    id: UUID = Field(default_factory=uuid4)
    blueprint_id: UUID
    status: RunStatus = RunStatus.QUEUED
    started_at: datetime | None = None
    ended_at: datetime | None = None
    node_states: dict[str, NodeExecutionState] = Field(default_factory=dict)
    trace: list[ExecutionEvent] = Field(default_factory=list)
    output: dict[str, Any] = Field(default_factory=dict)
    cost_report: CostReport = Field(default_factory=CostReport)


class StartRunRequest(BaseModel):
    blueprint_id: UUID
    input_payload: dict[str, Any] = Field(default_factory=dict)


class StartRunResponse(BaseModel):
    run: ExecutionRun
