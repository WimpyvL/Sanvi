from __future__ import annotations

from collections import defaultdict, deque

from pydantic import BaseModel, Field

from app.models.blueprint import WorkflowBlueprint


class ExecutableGraph(BaseModel):
    entry_nodes: list[str] = Field(default_factory=list)
    adjacency: dict[str, list[str]] = Field(default_factory=dict)
    reverse_adjacency: dict[str, list[str]] = Field(default_factory=dict)
    topological_order: list[str] = Field(default_factory=list)


class GraphBuilder:
    def build(self, blueprint: WorkflowBlueprint) -> ExecutableGraph:
        node_ids = {n.id for n in blueprint.nodes}
        indegree = {node_id: 0 for node_id in node_ids}
        adjacency = defaultdict(list)
        reverse = defaultdict(list)

        for edge in blueprint.edges:
            if edge.source not in node_ids or edge.target not in node_ids:
                raise ValueError(f"Invalid edge {edge.id}: unknown node")
            adjacency[edge.source].append(edge.target)
            reverse[edge.target].append(edge.source)
            indegree[edge.target] += 1

        queue = deque([nid for nid, degree in indegree.items() if degree == 0])
        topo: list[str] = []

        while queue:
            current = queue.popleft()
            topo.append(current)
            for nxt in adjacency[current]:
                indegree[nxt] -= 1
                if indegree[nxt] == 0:
                    queue.append(nxt)

        if len(topo) != len(node_ids):
            raise ValueError("Graph contains cycle or disconnected invalid state")

        return ExecutableGraph(
            entry_nodes=[nid for nid in node_ids if len(reverse[nid]) == 0],
            adjacency=dict(adjacency),
            reverse_adjacency=dict(reverse),
            topological_order=topo,
        )


graph_builder = GraphBuilder()
