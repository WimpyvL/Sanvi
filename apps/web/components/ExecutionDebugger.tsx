"use client";

import { ExecutionRun } from "@/lib/types";

interface ExecutionDebuggerProps {
  run: ExecutionRun | null;
  selectedNodeId: string | null;
}

export function ExecutionDebugger({ run, selectedNodeId }: ExecutionDebuggerProps) {
  if (!run) return <div className="panel"><small>No execution run started.</small></div>;
  const modelLines = Object.entries(run.cost_report.model_breakdown);
  const filteredTrace = selectedNodeId ? run.trace.filter((t) => t.node_id === selectedNodeId) : run.trace;

  return (
    <div className="panel">
      <h3>Execution Debugger</h3>
      <p><small>Run {run.id} · status: {run.status}</small></p>
      <p><small>Estimated cost: ${run.cost_report.estimated_cost_usd.toFixed(6)}</small></p>
      <h4>Model Cost</h4>
      {modelLines.map(([model, cost]) => (
        <div key={model}><small>{model}: ${cost.toFixed(6)}</small></div>
      ))}
      <h4>Trace</h4>
      {filteredTrace.map((t, i) => (
        <div key={i}><small>{t.node_id} · {t.level} · {t.message}</small></div>
      ))}
    </div>
  );
}
