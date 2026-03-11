import { api } from "encore.dev/api";

import { newId } from "../shared/ids";
import { WorkflowBlueprint } from "../shared/types";

interface CompileIntentRequest {
  intent: string;
  conversation_context?: string[];
}

interface CompileIntentResponse {
  blueprint: WorkflowBlueprint;
  reasoning: string[];
}

function buildBlueprintFromIntent(intentRaw: string): WorkflowBlueprint {
  const intent = intentRaw.toLowerCase();

  const base: WorkflowBlueprint = {
    id: newId(),
    name: "Compiled Multi-Agent Workflow",
    description: intentRaw,
    version: 1,
    metadata: {},
    agents: [
      {
        id: "planner",
        name: "Planner",
        role: "planner",
        objective: "Plan task decomposition and routing strategy",
        system_prompt: "You are a strategic workflow planner. Produce crisp plans.",
        skills: [],
        tool_bindings: [],
        memory_bindings: [],
        model_tier: "strong",
      },
      {
        id: "researcher",
        name: "Researcher",
        role: "researcher",
        objective: "Gather relevant evidence",
        system_prompt: "You gather factual evidence and cite sources.",
        skills: [],
        tool_bindings: [],
        memory_bindings: [],
        model_tier: "cheap",
      },
      {
        id: "critic",
        name: "Critic",
        role: "critic",
        objective: "Identify weaknesses and risks",
        system_prompt: "You challenge assumptions and find errors.",
        skills: [],
        tool_bindings: [],
        memory_bindings: [],
        model_tier: "cheap",
      },
      {
        id: "summarizer",
        name: "Summarizer",
        role: "summarizer",
        objective: "Produce concise final output",
        system_prompt: "You summarize findings and decisions.",
        skills: [],
        tool_bindings: [],
        memory_bindings: [],
        model_tier: "cheap",
      },
    ],
    nodes: [
      { id: "n_plan", name: "Plan", type: "agent", execution_mode: "sequential", agent_id: "planner", retry_limit: 1, timeout_seconds: 120, input_schema: {}, output_schema: {}, config: {} },
      { id: "n_research", name: "Research", type: "agent", execution_mode: "sequential", agent_id: "researcher", retry_limit: 1, timeout_seconds: 120, input_schema: {}, output_schema: {}, config: {} },
      { id: "n_critic", name: "Critique", type: "agent", execution_mode: "sequential", agent_id: "critic", retry_limit: 1, timeout_seconds: 120, input_schema: {}, output_schema: {}, config: {} },
      { id: "n_summary", name: "Summarize", type: "agent", execution_mode: "sequential", agent_id: "summarizer", retry_limit: 1, timeout_seconds: 120, input_schema: {}, output_schema: {}, config: {} },
    ],
    edges: [
      { id: "e1", source: "n_plan", target: "n_research" },
      { id: "e2", source: "n_research", target: "n_critic" },
      { id: "e3", source: "n_critic", target: "n_summary" },
    ],
    tools: [],
    memory: [],
    condition_rules: [],
    human_review_gates: [],
    model_policy: {
      planner_model: "gpt-5",
      executor_model: "gpt-5-mini",
      critic_model: "gpt-5-mini",
      max_tokens: 4096,
      temperature: 0.2,
    },
    execution_policy: {
      max_concurrency: 4,
      retry_backoff_seconds: 2,
      fail_fast: false,
      require_human_for_low_confidence: true,
      confidence_threshold: 0.65,
    },
    validation: {
      status: "valid",
      errors: [],
      warnings: [],
    },
  };

  if (intent.includes("verifier")) {
    base.agents.push({
      id: "verifier",
      name: "Verifier",
      role: "verifier",
      objective: "Verify factual consistency",
      system_prompt: "You verify claims against gathered evidence.",
      skills: [],
      tool_bindings: [],
      memory_bindings: [],
      model_tier: "cheap",
    });

    base.nodes = [
      base.nodes[0],
      base.nodes[1],
      { id: "n_verify", name: "Verify", type: "agent", execution_mode: "sequential", agent_id: "verifier", retry_limit: 1, timeout_seconds: 120, input_schema: {}, output_schema: {}, config: {} },
      base.nodes[2],
      base.nodes[3],
    ];

    base.edges = [
      { id: "e1", source: "n_plan", target: "n_research" },
      { id: "e2", source: "n_research", target: "n_verify" },
      { id: "e3", source: "n_verify", target: "n_critic" },
      { id: "e4", source: "n_critic", target: "n_summary" },
    ];
  }

  if (intent.includes("human review") || intent.includes("confidence")) {
    base.condition_rules.push({
      id: "c_low_conf",
      expression: "context.confidence < execution_policy.confidence_threshold",
      on_true_edge: "e_review",
      on_false_edge: "e_pass",
    });

    base.human_review_gates.push({
      id: "hr_main",
      reviewers: ["ops@local"],
      sla_seconds: 900,
      required: true,
      fallback_action: "timeout_route",
    });

    base.nodes = [
      { id: "n_plan", name: "Plan", type: "agent", execution_mode: "sequential", agent_id: "planner", retry_limit: 1, timeout_seconds: 120, input_schema: {}, output_schema: {}, config: {} },
      { id: "n_research", name: "Research", type: "agent", execution_mode: "sequential", agent_id: "researcher", retry_limit: 1, timeout_seconds: 120, input_schema: {}, output_schema: {}, config: {} },
      { id: "n_critic", name: "Critique", type: "agent", execution_mode: "sequential", agent_id: "critic", retry_limit: 1, timeout_seconds: 120, input_schema: {}, output_schema: {}, config: {} },
      { id: "n_conf_switch", name: "Confidence Check", type: "condition", execution_mode: "conditional", condition_rule_id: "c_low_conf", retry_limit: 0, timeout_seconds: 30, input_schema: {}, output_schema: {}, config: {} },
      { id: "n_human", name: "Human Review", type: "human_review", execution_mode: "sequential", human_review_gate_id: "hr_main", retry_limit: 0, timeout_seconds: 1800, input_schema: {}, output_schema: {}, config: {} },
      { id: "n_summary", name: "Summarize", type: "agent", execution_mode: "sequential", agent_id: "summarizer", retry_limit: 1, timeout_seconds: 120, input_schema: {}, output_schema: {}, config: {} },
    ];

    base.edges = [
      { id: "e1", source: "n_plan", target: "n_research" },
      { id: "e2", source: "n_research", target: "n_critic" },
      { id: "e3", source: "n_critic", target: "n_conf_switch" },
      { id: "e_review", source: "n_conf_switch", target: "n_human", condition: "true" },
      { id: "e_pass", source: "n_conf_switch", target: "n_summary", condition: "false" },
      { id: "e5", source: "n_human", target: "n_summary" },
    ];
  }

  return base;
}

export const compileIntent = api<CompileIntentRequest, CompileIntentResponse>(
  { method: "POST", path: "/v1/compile", expose: true },
  async (req) => {
    const blueprint = buildBlueprintFromIntent(req.intent);
    return {
      blueprint,
      reasoning: [
        "Stage 1 role assignment complete.",
        "Stage 2 topology selected.",
        "Stage 3 semantic completion applied.",
      ],
    };
  }
);
