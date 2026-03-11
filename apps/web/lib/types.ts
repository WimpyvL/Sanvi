export type NodeType = "agent" | "tool" | "condition" | "human_review" | "switch" | "merge";

export interface GraphNode {
  id: string;
  name: string;
  type: NodeType;
  agent_id?: string;
  condition_rule_id?: string;
}

export interface GraphEdge {
  id: string;
  source: string;
  target: string;
  condition?: string;
}

export interface WorkflowBlueprint {
  id: string;
  name: string;
  description: string;
  version?: number;
  metadata?: Record<string, unknown>;
  nodes: GraphNode[];
  edges: GraphEdge[];
  agents: Array<{ id: string; name: string; role: string; objective: string }>;
  model_policy: { planner_model: string; executor_model: string; critic_model?: string };
}

export interface NodeExecutionSummary {
  status: string;
  error?: string;
  logs: string[];
  started_at?: string;
  ended_at?: string;
}

export interface ExecutionRun {
  id: string;
  status: string;
  node_states: Record<string, NodeExecutionSummary>;
  trace: Array<{ timestamp: string; node_id: string; level: string; message: string }>;
  cost_report: { estimated_cost_usd: number; model_breakdown: Record<string, number> };
}

export interface ValidationReport {
  errors: string[];
  warnings: string[];
}
