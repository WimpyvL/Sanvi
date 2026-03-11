"use client";

import { ExecutionRun, WorkflowBlueprint } from "@/lib/types";

interface NodeInspectorProps {
  blueprint: WorkflowBlueprint | null;
  run: ExecutionRun | null;
  selectedNodeId: string | null;
}

export function NodeInspector({ blueprint, run, selectedNodeId }: NodeInspectorProps) {
  if (!blueprint) return <div className="panel"><small>No blueprint loaded.</small></div>;
  const selected = blueprint.nodes.find((n) => n.id === selectedNodeId) ?? blueprint.nodes[0];
  const state = selected ? run?.node_states?.[selected.id] : undefined;

  return (
    <div className="panel">
      <h3>Node Inspector</h3>
      {!selected && <small>No node selected.</small>}
      {selected && (
        <>
          <div className="detailRow"><strong>{selected.name}</strong></div>
          <div className="detailRow"><small>{selected.id} · {selected.type}</small></div>
          <div className="detailRow"><small>Agent: {selected.agent_id ?? "n/a"}</small></div>
          <div className="detailRow"><small>Status: {state?.status ?? "not-run"}</small></div>
          {state?.error && <div className="detailRow"><small>Error: {state.error}</small></div>}
          <h4>All Nodes</h4>
          {blueprint.nodes.map((n) => (
            <div key={n.id} style={{ padding: "6px 0", borderBottom: "1px solid #25365f" }}>
              <strong>{n.name}</strong>
              <div><small>{n.id} · {n.type}</small></div>
            </div>
          ))}
        </>
      )}
    </div>
  );
}
