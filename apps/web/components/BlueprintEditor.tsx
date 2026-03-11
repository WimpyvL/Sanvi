"use client";

import { ValidationReport } from "@/lib/types";

interface BlueprintEditorProps {
  jsonText: string;
  validation: ValidationReport;
  onChange: (next: string) => void;
  onApply: () => void;
  onFormat: () => void;
  onDownload: () => void;
}

export function BlueprintEditor(props: BlueprintEditorProps) {
  const { jsonText, validation, onChange, onApply, onFormat, onDownload } = props;

  return (
    <div className="panel">
      <h3>Blueprint JSON</h3>
      <div className="toolbar">
        <button onClick={onApply}>Apply JSON</button>
        <button onClick={onFormat}>Format</button>
        <button onClick={onDownload}>Download</button>
      </div>
      <textarea
        className="codeArea"
        value={jsonText}
        onChange={(e) => onChange(e.target.value)}
        spellCheck={false}
      />
      {validation.errors.length > 0 && (
        <div className="validationBlock">
          <strong>Errors</strong>
          {validation.errors.map((e, idx) => (
            <div key={`err-${idx}`}><small>{e}</small></div>
          ))}
        </div>
      )}
      {validation.warnings.length > 0 && (
        <div className="validationBlock warning">
          <strong>Warnings</strong>
          {validation.warnings.map((w, idx) => (
            <div key={`warn-${idx}`}><small>{w}</small></div>
          ))}
        </div>
      )}
    </div>
  );
}

