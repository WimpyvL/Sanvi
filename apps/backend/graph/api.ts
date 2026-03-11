import { api, APIError } from "encore.dev/api";

import { ExecutableGraph, WorkflowBlueprint } from "../shared/types";

interface BuildGraphRequest {
  blueprint: WorkflowBlueprint;
}

interface BuildGraphResponse {
  graph: ExecutableGraph;
}

export function buildExecutableGraph(blueprint: WorkflowBlueprint): ExecutableGraph {
  const nodeIds = new Set(blueprint.nodes.map((n) => n.id));
  const indegree = new Map<string, number>();
  const adjacency = new Map<string, string[]>();
  const reverse = new Map<string, string[]>();

  for (const id of nodeIds) {
    indegree.set(id, 0);
    adjacency.set(id, []);
    reverse.set(id, []);
  }

  for (const edge of blueprint.edges) {
    if (!nodeIds.has(edge.source) || !nodeIds.has(edge.target)) {
      throw APIError.invalidArgument(`invalid edge ${edge.id}: unknown node`);
    }
    adjacency.get(edge.source)!.push(edge.target);
    reverse.get(edge.target)!.push(edge.source);
    indegree.set(edge.target, (indegree.get(edge.target) ?? 0) + 1);
  }

  const queue = [...Array.from(indegree.entries()).filter(([, deg]) => deg === 0).map(([id]) => id)];
  const topo: string[] = [];

  while (queue.length > 0) {
    const cur = queue.shift()!;
    topo.push(cur);
    for (const nxt of adjacency.get(cur) ?? []) {
      const deg = (indegree.get(nxt) ?? 0) - 1;
      indegree.set(nxt, deg);
      if (deg === 0) queue.push(nxt);
    }
  }

  if (topo.length !== nodeIds.size) {
    throw APIError.invalidArgument("graph contains a cycle or invalid disconnected state");
  }

  const entry = Array.from(nodeIds).filter((id) => (reverse.get(id) ?? []).length === 0);
  return {
    entry_nodes: entry,
    adjacency: Object.fromEntries(adjacency),
    reverse_adjacency: Object.fromEntries(reverse),
    topological_order: topo,
  };
}

export const buildGraph = api<BuildGraphRequest, BuildGraphResponse>(
  { method: "POST", path: "/v1/graph/build", expose: true },
  async ({ blueprint }) => {
    return { graph: buildExecutableGraph(blueprint) };
  }
);
