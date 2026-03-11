"use client";

import { useEffect, useMemo, useState } from "react";

import { BlueprintEditor } from "@/components/BlueprintEditor";
import { ExecutionDebugger } from "@/components/ExecutionDebugger";
import { GraphEditor } from "@/components/GraphEditor";
import { NodeInspector } from "@/components/NodeInspector";
import { RunHistory } from "@/components/RunHistory";
import { validateBlueprint, prettyPrintBlueprint } from "@/lib/blueprint";
import { compileIntent, getBackendStatus, saveBlueprint, startRun } from "@/lib/api";
import { ExecutionRun, ValidationReport, WorkflowBlueprint } from "@/lib/types";

function downloadBlueprint(blueprint: WorkflowBlueprint): void {
  const blob = new Blob([JSON.stringify(blueprint, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${blueprint.name.toLowerCase().replace(/\s+/g, "-") || "workflow"}.blueprint.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export default function HomePage() {
  const [intent, setIntent] = useState("Build me a research team with a planner, researcher, critic, and summarizer.");
  const [blueprint, setBlueprint] = useState<WorkflowBlueprint | null>(null);
  const [blueprintText, setBlueprintText] = useState<string>("");
  const [run, setRun] = useState<ExecutionRun | null>(null);
  const [runHistory, setRunHistory] = useState<ExecutionRun[]>([]);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<string>("");
  const [backendMode, setBackendMode] = useState<"online" | "offline">("offline");
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [jsonError, setJsonError] = useState<string>("");

  useEffect(() => {
    getBackendStatus().then(setBackendMode).catch(() => setBackendMode("offline"));
  }, []);

  useEffect(() => {
    if (!blueprint) return;
    setBlueprintText(prettyPrintBlueprint(blueprint));
    if (!selectedNodeId && blueprint.nodes.length > 0) {
      setSelectedNodeId(blueprint.nodes[0].id);
    }
  }, [blueprint, selectedNodeId]);

  const validation: ValidationReport = useMemo(() => {
    if (!blueprint) return { errors: jsonError ? [jsonError] : [], warnings: [] };
    const report = validateBlueprint(blueprint);
    if (jsonError) {
      return { errors: [jsonError, ...report.errors], warnings: report.warnings };
    }
    return report;
  }, [blueprint, jsonError]);

  const handleCompile = async () => {
    setLoading(true);
    setJsonError("");
    try {
      const bp = await compileIntent(intent);
      setBlueprint(bp);
      setRun(null);
      setStatus(`Compiled successfully (${backendMode === "online" ? "backend mode" : "offline mode"}).`);
    } catch (err) {
      setStatus(`Compile failed: ${err instanceof Error ? err.message : "Unknown error"}`);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveAndRun = async () => {
    if (!blueprint) return;
    setLoading(true);
    try {
      const saved = await saveBlueprint(blueprint);
      setBlueprint(saved);
      const started = await startRun(saved.id);
      setRun(started);
      setRunHistory((prev) => [started, ...prev].slice(0, 8));
      setStatus("Run completed.");
    } catch (err) {
      setStatus(`Run failed: ${err instanceof Error ? err.message : "Unknown error"}`);
    } finally {
      setLoading(false);
    }
  };

  const handleApplyJson = () => {
    try {
      const parsed = JSON.parse(blueprintText) as WorkflowBlueprint;
      setBlueprint(parsed);
      setJsonError("");
      setStatus("Blueprint JSON applied.");
    } catch (err) {
      setJsonError(`Invalid JSON: ${err instanceof Error ? err.message : "Unknown parse error"}`);
      setStatus("Blueprint JSON has parse errors.");
    }
  };

  const handleFormatJson = () => {
    try {
      const parsed = JSON.parse(blueprintText);
      setBlueprintText(JSON.stringify(parsed, null, 2));
      setJsonError("");
    } catch (err) {
      setJsonError(`Invalid JSON: ${err instanceof Error ? err.message : "Unknown parse error"}`);
    }
  };

  return (
    <main className="shell">
      <section style={{ display: "grid", gap: 12 }}>
        <section className="panel">
          <h2>SANI Workflow Factory</h2>
          <div className="metaRow">
            <small>Backend: {backendMode}</small>
            {status && <small>{status}</small>}
          </div>
          <div className="toolbar">
            <textarea
              rows={3}
              style={{ width: "100%" }}
              value={intent}
              onChange={(e) => setIntent(e.target.value)}
            />
          </div>
          <div className="toolbar">
            <button onClick={handleCompile} disabled={loading}>Compile Intent</button>
            <button onClick={handleSaveAndRun} disabled={loading || !blueprint}>Save + Run</button>
            <button onClick={() => blueprint && downloadBlueprint(blueprint)} disabled={!blueprint}>Export</button>
          </div>
          <GraphEditor
            blueprint={blueprint}
            run={run}
            selectedNodeId={selectedNodeId}
            onSelectNode={setSelectedNodeId}
          />
        </section>

        <BlueprintEditor
          jsonText={blueprintText}
          validation={validation}
          onChange={setBlueprintText}
          onApply={handleApplyJson}
          onFormat={handleFormatJson}
          onDownload={() => blueprint && downloadBlueprint(blueprint)}
        />
      </section>

      <section style={{ display: "grid", gap: 12 }}>
        <NodeInspector blueprint={blueprint} run={run} selectedNodeId={selectedNodeId} />
        <ExecutionDebugger run={run} selectedNodeId={selectedNodeId} />
        <RunHistory
          runs={runHistory}
          selectedRunId={run?.id ?? null}
          onSelect={(runId) => {
            const found = runHistory.find((r) => r.id === runId);
            if (found) setRun(found);
          }}
        />
      </section>
    </main>
  );
}
