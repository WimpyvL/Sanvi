# System Summary

SANI is a blueprint-first intent-to-multi-agent workflow compiler.

Pipeline:
1. Intent Compiler: NL intent -> validated `WorkflowBlueprint`.
2. Graph Builder: blueprint nodes/edges -> executable DAG.
3. Runtime Executor: schedule nodes, invoke models/tools/memory, emit trace/cost.
4. Visual Editor + Debugger: edit blueprint, inspect node state, replay run traces.

Blueprint JSON is the source of truth and all runtime behavior is derived from it.

# Architecture Diagram (Text)

```
[User Intent]
   |
   v
[Intent Compiler API]
   |  (Stage 1: role assignment)
   |  (Stage 2: topology design)
   |  (Stage 3: semantic completion)
   v
[WorkflowBlueprint JSON] <--> [Blueprint Store: Postgres + schema validation]
   |
   v
[Graph Builder]
   v
[Executable Graph]
   |
   +--> [Runtime Scheduler] --> [Model Provider Adapter]
   |                         --> [Tool Adapter]
   |                         --> [Memory Adapter]
   |                         --> [Human Review Adapter]
   |
   v
[ExecutionRun + NodeExecutionState + CostReport + Trace]
   |
   v
[WebSocket/SSE Stream]
   |
   v
[Next.js UI: React Flow Editor + Node Inspector + Debugger]
```

# Recommended Stack

- Frontend: Next.js 15, React 19, TypeScript, React Flow
- Backend: Encore TypeScript services (typed APIs, infra primitives, background-workflow friendly)
- Storage: Postgres (blueprints, version history, runs, events)
- Realtime: SSE first, WebSocket in V2
- Queue/Workers: Celery/Arq or Temporal for long-running graphs in V2+
- Validation: Pydantic + JSON Schema (package in `packages/blueprint-schema`)
- Observability: OpenTelemetry, structured logs, per-node event trace

# Execution Engine Design

Scheduler model:
- Build topological ordering from graph.
- Run ready nodes subject to dependency completion and `max_concurrency`.
- Handle node retries with backoff from execution policy.
- Gate on condition and human-review nodes.
- Persist state transition for every node.

State transitions:
- `pending -> running -> success|failed|waiting_human`
- Run-level: `queued -> running -> waiting_human|failed|success`

Routing:
- Condition nodes evaluate `ConditionRule.expression` against runtime context.
- Edges with `condition=true/false` are selected.
- Human review node pauses run if not auto-approved.

Cost strategy:
- planner/architecture nodes use `planner_model` (`gpt-5` class).
- high-volume execution nodes use `executor_model` (`gpt-5-mini` class).
- critic/reviewer nodes default cheap unless quality target misses.

# Frontend UI Plan

1. Intent Input Bar
- freeform NL prompt
- compile button

2. Blueprint Panel
- raw JSON editor
- validation errors/warnings
- diff against previous version

3. Graph Canvas
- React Flow node/edge rendering
- add/delete/connect nodes
- edge condition labels

4. Node Inspector
- node config, agent binding, tool binding, retry, timeout

5. Execution Debugger
- live run status
- per-node logs
- failures and stack traces
- token/cost breakdown

# Step-by-Step Implementation Plan

## MVP
1. Implement compile endpoint and deterministic compiler baseline.
2. Persist blueprint and expose CRUD.
3. Build DAG compiler and validation.
4. Add synchronous runtime executor and trace events.
5. Ship Next.js editor with compile/save/run loop.
6. Expose per-node debugger panel.

## V2
1. Chat-driven blueprint mutation commands.
2. True human review wait/resume API.
3. Advanced switch nodes and conditional fan-out.
4. model routing policy editor.
5. pluggable adapter registry.
6. cost analytics dashboard.

## V3
1. blueprint version graph + rollback.
2. reusable workflow template marketplace.
3. benchmark mode for model policy A/B.
4. auto-optimizer for cost/latency goals.
5. simulation mode with deterministic stubs.
6. collaborative multi-user editing.

# Risks / Tradeoffs

- Encore is the default backend for service boundaries, deployment, and operational consistency.
- Synchronous runtime in MVP simplifies debugging but limits long-running workflows.
- Expression-based condition rules need sandboxing before production.
- Human review requires robust auth/audit before regulated use.
- Model abstraction can hide provider-specific failures; add provider-level telemetry early.

# Next Best Build Step

Implement persistent Postgres repositories and background worker execution so runs survive restarts and support long-lived human-in-the-loop pauses.
