import { ValidationReport, WorkflowBlueprint } from "@/lib/types";

export function validateBlueprint(blueprint: WorkflowBlueprint): ValidationReport {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!blueprint.name?.trim()) errors.push("Blueprint name is required.");
  if (!blueprint.id?.trim()) errors.push("Blueprint id is required.");
  if (!Array.isArray(blueprint.nodes) || blueprint.nodes.length === 0) {
    errors.push("At least one node is required.");
  }

  const nodeIds = new Set<string>();
  for (const node of blueprint.nodes ?? []) {
    if (nodeIds.has(node.id)) errors.push(`Duplicate node id: ${node.id}`);
    nodeIds.add(node.id);
    if (!node.name?.trim()) warnings.push(`Node ${node.id} has an empty name.`);
  }

  const edgeIds = new Set<string>();
  for (const edge of blueprint.edges ?? []) {
    if (edgeIds.has(edge.id)) errors.push(`Duplicate edge id: ${edge.id}`);
    edgeIds.add(edge.id);
    if (!nodeIds.has(edge.source)) errors.push(`Edge ${edge.id} source missing: ${edge.source}`);
    if (!nodeIds.has(edge.target)) errors.push(`Edge ${edge.id} target missing: ${edge.target}`);
  }

  if ((blueprint.edges ?? []).length === 0) {
    warnings.push("No edges defined. Workflow will not route between nodes.");
  }

  const agentIds = new Set((blueprint.agents ?? []).map((a) => a.id));
  for (const node of blueprint.nodes ?? []) {
    if (node.type === "agent" && node.agent_id && !agentIds.has(node.agent_id)) {
      warnings.push(`Agent node ${node.id} references unknown agent ${node.agent_id}.`);
    }
  }

  return { errors, warnings };
}

export function prettyPrintBlueprint(blueprint: WorkflowBlueprint): string {
  return JSON.stringify(blueprint, null, 2);
}

