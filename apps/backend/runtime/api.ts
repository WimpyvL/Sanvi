import { api, APIError } from "encore.dev/api";

import { getBlueprint } from "../blueprints/api";
import { buildExecutableGraph } from "../graph/api";
import { newId } from "../shared/ids";
import { ExecutionEvent, ExecutionRun, NodeExecutionState, WorkflowBlueprint } from "../shared/types";

interface StartRunRequest {
  blueprint_id: string;
  input_payload?: Record<string, unknown>;
}

interface StartRunResponse {
  run: ExecutionRun;
}

interface RunEventsResponse {
  events: ExecutionEvent[];
}

const runs = new Map<string, ExecutionRun>();

function nowIso(): string {
  return new Date().toISOString();
}

function estimateCost(blueprint: WorkflowBlueprint): ExecutionRun["cost_report"] {
  const inTokens = 2400;
  const outTokens = 1400;
  const plannerCalls = 1;
  const executorCalls = Math.max(1, blueprint.nodes.length - 1);
  const costPer1k: Record<string, number> = { "gpt-5": 0.03, "gpt-5-mini": 0.004, "gpt-5-nano": 0.001 };

  const plannerCost = ((inTokens + outTokens) / 1000) * (costPer1k[blueprint.model_policy.planner_model] ?? 0.03) * plannerCalls;
  const execCost = ((inTokens + outTokens) / 1000) * (costPer1k[blueprint.model_policy.executor_model] ?? 0.004) * executorCalls;

  return {
    estimated_input_tokens: inTokens,
    estimated_output_tokens: outTokens,
    estimated_cost_usd: Number((plannerCost + execCost).toFixed(6)),
    model_breakdown: {
      [blueprint.model_policy.planner_model]: Number(plannerCost.toFixed(6)),
      [blueprint.model_policy.executor_model]: Number(execCost.toFixed(6)),
    },
  };
}

function logEvent(trace: ExecutionEvent[], nodeId: string, level: string, message: string): void {
  trace.push({ timestamp: nowIso(), node_id: nodeId, level, message });
}

function executeRun(blueprint: WorkflowBlueprint, inputPayload: Record<string, unknown>): ExecutionRun {
  const graph = buildExecutableGraph(blueprint);
  const nodeMap = new Map(blueprint.nodes.map((n) => [n.id, n]));
  const agentMap = new Map(blueprint.agents.map((a) => [a.id, a]));

  const run: ExecutionRun = {
    id: newId(),
    blueprint_id: blueprint.id,
    status: "running",
    started_at: nowIso(),
    node_states: {},
    trace: [],
    output: {},
    cost_report: estimateCost(blueprint),
  };

  const context: Record<string, unknown> = { input: inputPayload };

  for (const nodeId of graph.topological_order) {
    const node = nodeMap.get(nodeId);
    if (!node) {
      run.status = "failed";
      logEvent(run.trace, nodeId, "error", "node missing in graph");
      break;
    }

    const state: NodeExecutionState = {
      node_id: nodeId,
      status: "running",
      attempt: 1,
      started_at: nowIso(),
      output: {},
      logs: [],
    };

    run.node_states[nodeId] = state;
    logEvent(run.trace, nodeId, "info", `starting ${node.name}`);

    try {
      if (node.type === "agent") {
        const agent = node.agent_id ? agentMap.get(node.agent_id) : undefined;
        const model = agent?.model_tier === "strong" ? blueprint.model_policy.planner_model : blueprint.model_policy.executor_model;

        const confidence = node.name.toLowerCase().includes("critic") ? 0.62 : 0.78;
        state.output = {
          model,
          response: `[${model}] node=${node.name}`,
          confidence,
        };
        context[nodeId] = state.output;
      } else if (node.type === "condition") {
        const criticConfidence = Number((context["n_critic"] as Record<string, unknown> | undefined)?.confidence ?? 0.78);
        const conditionMet = criticConfidence < blueprint.execution_policy.confidence_threshold;
        state.output = { confidence: criticConfidence, condition_met: conditionMet };
        context[nodeId] = state.output;
      } else if (node.type === "human_review") {
        state.status = "waiting_human";
        state.output = { decision: "auto_approved_mvp" };
        context[nodeId] = state.output;
        state.status = "success";
      } else {
        state.output = { ok: true };
        context[nodeId] = state.output;
      }

      state.status = "success";
      state.ended_at = nowIso();
      logEvent(run.trace, nodeId, "info", `node ${node.name} success`);
    } catch (err) {
      state.status = "failed";
      state.error = err instanceof Error ? err.message : String(err);
      state.ended_at = nowIso();
      run.status = "failed";
      logEvent(run.trace, nodeId, "error", state.error);
      if (blueprint.execution_policy.fail_fast) {
        break;
      }
    }
  }

  if (run.status !== "failed") {
    run.status = "success";
  }
  run.ended_at = nowIso();
  run.output = context;

  return run;
}

export const startRun = api<StartRunRequest, StartRunResponse>(
  { method: "POST", path: "/v1/runs/start", expose: true },
  async ({ blueprint_id, input_payload }) => {
    const bp = await getBlueprint({ blueprint_id }).catch(() => {
      throw APIError.notFound("blueprint not found");
    });

    const run = executeRun(bp.blueprint, input_payload ?? {});
    runs.set(run.id, run);
    return { run };
  }
);

export const getRun = api<{ run_id: string }, ExecutionRun>(
  { method: "GET", path: "/v1/runs/:run_id", expose: true },
  async ({ run_id }) => {
    const run = runs.get(run_id);
    if (!run) throw APIError.notFound("run not found");
    return run;
  }
);

export const getRunEvents = api<{ run_id: string }, RunEventsResponse>(
  { method: "GET", path: "/v1/runs/:run_id/events", expose: true },
  async ({ run_id }) => {
    const run = runs.get(run_id);
    if (!run) throw APIError.notFound("run not found");
    return { events: run.trace };
  }
);
