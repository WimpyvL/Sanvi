"use client";

import { ExecutionRun } from "@/lib/types";

interface RunHistoryProps {
  runs: ExecutionRun[];
  selectedRunId: string | null;
  onSelect: (runId: string) => void;
}

export function RunHistory({ runs, selectedRunId, onSelect }: RunHistoryProps) {
  if (runs.length === 0) return <div className="panel"><small>No run history yet.</small></div>;

  return (
    <div className="panel">
      <h3>Run History</h3>
      {runs.map((run) => (
        <button
          key={run.id}
          className={`historyRow ${selectedRunId === run.id ? "active" : ""}`}
          onClick={() => onSelect(run.id)}
        >
          <span>{run.id.slice(0, 8)} · {run.status}</span>
          <small>${run.cost_report.estimated_cost_usd.toFixed(5)}</small>
        </button>
      ))}
    </div>
  );
}

