"use client";

import "reactflow/dist/style.css";

import { useMemo } from "react";
import ReactFlow, { Background, Controls, Edge, Node } from "reactflow";
import { ExecutionRun, WorkflowBlueprint } from "@/lib/types";

const NODE_TYPES = {};
const EDGE_TYPES = {};

interface GraphEditorProps {
  blueprint: WorkflowBlueprint | null;
  run: ExecutionRun | null;
  selectedNodeId: string | null;
  onSelectNode: (nodeId: string) => void;
}

function nodeStatusColor(status?: string): string {
  if (!status) return "#2c3a67";
  if (status === "success") return "#1d7f5e";
  if (status === "failed") return "#9a2e48";
  if (status === "running") return "#c8862d";
  if (status === "waiting_human") return "#6e58d8";
  return "#2c3a67";
}

export function GraphEditor({ blueprint, run, selectedNodeId, onSelectNode }: GraphEditorProps) {
  const { nodes, edges } = useMemo(() => {
    if (!blueprint) return { nodes: [] as Node[], edges: [] as Edge[] };

    const flowNodes: Node[] = blueprint.nodes.map((n, idx) => ({
      id: n.id,
      position: { x: 80 + (idx % 3) * 260, y: 80 + Math.floor(idx / 3) * 160 },
      data: { label: `${n.name} (${n.type})` },
      type: "default",
      style: {
        borderTopStyle: "solid",
        borderTopWidth: 2,
        borderTopColor: selectedNodeId === n.id ? "#35c4a6" : "#2f4370",
        borderRightStyle: "solid",
        borderRightWidth: 2,
        borderRightColor: selectedNodeId === n.id ? "#35c4a6" : "#2f4370",
        borderBottomStyle: "solid",
        borderBottomWidth: 2,
        borderBottomColor: selectedNodeId === n.id ? "#35c4a6" : "#2f4370",
        background: "#101a36",
        color: "#e6ecff",
        borderLeftColor: nodeStatusColor(run?.node_states?.[n.id]?.status),
        borderLeftWidth: 8,
        borderLeftStyle: "solid",
      },
    }));

    const flowEdges: Edge[] = blueprint.edges.map((e) => ({
      id: e.id,
      source: e.source,
      target: e.target,
      label: e.condition ?? "",
      animated: Boolean(e.condition),
    }));

    return { nodes: flowNodes, edges: flowEdges };
  }, [blueprint, run, selectedNodeId]);

  return (
    <div style={{ height: "72vh", border: "1px solid #2f4370", borderRadius: 12 }}>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={NODE_TYPES}
        edgeTypes={EDGE_TYPES}
        fitView
        onNodeClick={(_, node) => onSelectNode(node.id)}
      >
        <Background />
        <Controls />
      </ReactFlow>
    </div>
  );
}
