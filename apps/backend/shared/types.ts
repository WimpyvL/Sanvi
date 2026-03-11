export type ValidationStatus = "draft" | "valid" | "invalid";
export type NodeType = "agent" | "tool" | "condition" | "human_review" | "switch" | "merge";
export type ExecutionMode = "sequential" | "parallel" | "conditional";

export interface ToolBinding {
  id: string;
  adapter_type: string;
  config: Record<string, any>;
}

export interface MemoryBinding {
  id: string;
  adapter_type: string;
  namespace: string;
  ttl_seconds?: number | null;
  config: Record<string, any>;
}

export interface ModelPolicy {
  planner_model: string;
  executor_model: string;
  critic_model?: string | null;
  max_tokens: number;
  temperature: number;
}

export interface AgentProfile {
  id: string;
  name: string;
  role: string;
  objective: string;
  system_prompt: string;
  skills: string[];
  tool_bindings: string[];
  memory_bindings: string[];
  model_tier: "strong" | "cheap";
}

export interface ConditionRule {
  id: string;
  expression: string;
  on_true_edge: string;
  on_false_edge?: string | null;
}

export interface HumanReviewGate {
  id: string;
  reviewers: string[];
  sla_seconds: number;
  required: boolean;
  fallback_action: "approve" | "reject" | "timeout_route";
}

export interface GraphNode {
  id: string;
  name: string;
  type: NodeType;
  execution_mode: ExecutionMode;
  agent_id?: string | null;
  tool_binding_id?: string | null;
  condition_rule_id?: string | null;
  human_review_gate_id?: string | null;
  retry_limit: number;
  timeout_seconds: number;
  input_schema: Record<string, any>;
  output_schema: Record<string, any>;
  config: Record<string, any>;
}

export interface GraphEdge {
  id: string;
  source: string;
  target: string;
  condition?: string | null;
  label?: string | null;
}

export interface ExecutionPolicy {
  max_concurrency: number;
  retry_backoff_seconds: number;
  fail_fast: boolean;
  require_human_for_low_confidence: boolean;
  confidence_threshold: number;
}

export interface ValidationReport {
  status: ValidationStatus;
  errors: string[];
  warnings: string[];
}

export interface WorkflowBlueprint {
  id: string;
  name: string;
  description: string;
  version: number;
  metadata: Record<string, any>;
  agents: AgentProfile[];
  nodes: GraphNode[];
  edges: GraphEdge[];
  tools: ToolBinding[];
  memory: MemoryBinding[];
  condition_rules: ConditionRule[];
  human_review_gates: HumanReviewGate[];
  model_policy: ModelPolicy;
  execution_policy: ExecutionPolicy;
  validation: ValidationReport;
}

export interface ExecutableGraph {
  entry_nodes: string[];
  adjacency: Record<string, string[]>;
  reverse_adjacency: Record<string, string[]>;
  topological_order: string[];
}

export interface ExecutionEvent {
  timestamp: string;
  node_id: string;
  level: string;
  message: string;
}

export interface NodeExecutionState {
  node_id: string;
  status: "pending" | "running" | "success" | "failed" | "skipped" | "waiting_human";
  started_at?: string;
  ended_at?: string;
  attempt: number;
  error?: string;
  output: Record<string, any>;
  logs: string[];
}

export interface CostReport {
  estimated_input_tokens: number;
  estimated_output_tokens: number;
  estimated_cost_usd: number;
  model_breakdown: Record<string, number>;
}

export interface ExecutionRun {
  id: string;
  blueprint_id: string;
  status: "queued" | "running" | "success" | "failed" | "waiting_human";
  started_at?: string;
  ended_at?: string;
  node_states: Record<string, NodeExecutionState>;
  trace: ExecutionEvent[];
  output: Record<string, any>;
  cost_report: CostReport;
}
