import { ExecutionRun, WorkflowBlueprint } from "@/lib/types";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE ?? "/backend";
const localBlueprints = new Map<string, WorkflowBlueprint>();
let backendAvailable = false;

function makeId(): string {
  return crypto.randomUUID();
}

async function detectBackend(): Promise<boolean> {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 1200);
    const res = await fetch(`${API_BASE}/health`, { signal: controller.signal });
    clearTimeout(timeout);
    backendAvailable = res.ok;
    return backendAvailable;
  } catch {
    backendAvailable = false;
    return false;
  }
}

export async function getBackendStatus(): Promise<"online" | "offline"> {
  return (await detectBackend()) ? "online" : "offline";
}

function fallbackCompileIntent(intent: string): WorkflowBlueprint {
  return {
    id: makeId(),
    name: "Compiled Multi-Agent Workflow",
    description: intent,
    agents: [
      { id: "planner", name: "Planner", role: "planner", objective: "Plan the workflow" },
      { id: "researcher", name: "Researcher", role: "researcher", objective: "Gather evidence" },
      { id: "critic", name: "Critic", role: "critic", objective: "Challenge weak points" },
      { id: "summarizer", name: "Summarizer", role: "summarizer", objective: "Summarize outcomes" },
    ],
    nodes: [
      { id: "n_plan", name: "Plan", type: "agent", agent_id: "planner" },
      { id: "n_research", name: "Research", type: "agent", agent_id: "researcher" },
      { id: "n_critic", name: "Critique", type: "agent", agent_id: "critic" },
      { id: "n_summary", name: "Summarize", type: "agent", agent_id: "summarizer" },
    ],
    edges: [
      { id: "e1", source: "n_plan", target: "n_research" },
      { id: "e2", source: "n_research", target: "n_critic" },
      { id: "e3", source: "n_critic", target: "n_summary" },
    ],
    model_policy: { planner_model: "gpt-5", executor_model: "gpt-5-mini", critic_model: "gpt-5-mini" },
  };
}

function fallbackRun(blueprintId: string): ExecutionRun {
  return {
    id: makeId(),
    status: "success",
    node_states: {
      n_plan: { status: "success", logs: ["planned"] },
      n_research: { status: "success", logs: ["researched"] },
      n_critic: { status: "success", logs: ["critiqued"] },
      n_summary: { status: "success", logs: ["summarized"] },
    },
    trace: [
      { timestamp: new Date().toISOString(), node_id: "n_plan", level: "info", message: "Plan success" },
      { timestamp: new Date().toISOString(), node_id: "n_research", level: "info", message: "Research success" },
      { timestamp: new Date().toISOString(), node_id: "n_critic", level: "info", message: "Critique success" },
      { timestamp: new Date().toISOString(), node_id: "n_summary", level: "info", message: "Summarize success" },
    ],
    cost_report: {
      estimated_cost_usd: 0.0123,
      model_breakdown: { "gpt-5": 0.0076, "gpt-5-mini": 0.0047 },
    },
  };
}

export async function compileIntent(intent: string): Promise<WorkflowBlueprint> {
  const isOnline = await detectBackend();
  if (!isOnline) return fallbackCompileIntent(intent);

  try {
    const res = await fetch(`${API_BASE}/v1/compile`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ intent, conversation_context: [] }),
    });
    if (!res.ok) throw new Error(`compile failed (${res.status})`);
    const data = await res.json();
    return data.blueprint;
  } catch {
    backendAvailable = false;
    return fallbackCompileIntent(intent);
  }
}

export async function saveBlueprint(blueprint: WorkflowBlueprint): Promise<WorkflowBlueprint> {
  const isOnline = await detectBackend();
  if (!isOnline) {
    localBlueprints.set(blueprint.id, blueprint);
    return blueprint;
  }

  try {
    const res = await fetch(`${API_BASE}/v1/blueprints`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(blueprint),
    });
    if (!res.ok) throw new Error(`save failed (${res.status})`);
    return await res.json();
  } catch {
    backendAvailable = false;
    localBlueprints.set(blueprint.id, blueprint);
    return blueprint;
  }
}

export async function startRun(blueprintId: string): Promise<ExecutionRun> {
  const isOnline = await detectBackend();
  if (!isOnline) return fallbackRun(blueprintId);

  try {
    const res = await fetch(`${API_BASE}/v1/runs/start`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ blueprint_id: blueprintId, input_payload: { task: "demo" } }),
    });
    if (!res.ok) throw new Error(`run failed (${res.status})`);
    const data = await res.json();
    return data.run;
  } catch {
    backendAvailable = false;
    return fallbackRun(blueprintId);
  }
}
