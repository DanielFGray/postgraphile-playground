import type { GraphiQLPlugin } from "@graphiql/react";
import { SettingsIcon, useGraphiQL } from "@graphiql/react";
import type { FC } from "react";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import "monaco-editor/esm/vs/basic-languages/typescript/typescript.contribution.js";
import "monaco-editor/esm/vs/language/typescript/monaco.contribution.js";

export interface PresetContextValue {
  value: string;
  onChange: (value: string) => void;
  onApply: () => void;
  status: string;
  error: string | null;
}

export const PresetContext = createContext<PresetContextValue | null>(null);

const PresetPanel: FC = () => {
  const ctx = useContext(PresetContext);
  const monacoTheme = useGraphiQL((s) => s.monacoTheme);
  if (!ctx) return <div>Preset context not available</div>;

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%" }}>
      <div className="graphiql-doc-explorer-header">
        <div className="graphiql-doc-explorer-title">Preset</div>
        <button
          className="graphiql-doc-explorer-back"
          onClick={ctx.onApply}
          style={{
            background: "hsl(var(--color-primary))",
            color: "hsl(var(--color-base))",
            border: "none",
            borderRadius: 4,
            padding: "4px 12px",
            cursor: "pointer",
            fontSize: "0.8rem",
            fontWeight: 600,
          }}
        >
          Apply (Ctrl+Enter)
        </button>
      </div>
      {ctx.error && (
        <div
          style={{
            padding: "6px 12px",
            background: "hsl(var(--color-error) / 0.15)",
            color: "hsl(var(--color-error))",
            fontSize: "0.75rem",
            fontFamily: "monospace",
            whiteSpace: "pre-wrap",
            maxHeight: 80,
            overflow: "auto",
          }}
        >
          {ctx.error}
        </div>
      )}
      <div style={{ flex: 1, position: "relative" }}>
        <MonacoTsEditor
          value={ctx.value}
          onChange={ctx.onChange}
          onApply={ctx.onApply}
          theme={monacoTheme}
        />
      </div>
    </div>
  );
};

export const PRESET_PLUGIN: GraphiQLPlugin = {
  title: "Preset",
  icon: SettingsIcon,
  content: PresetPanel,
};

function MonacoTsEditor({
  value,
  onChange,
  onApply,
  theme,
}: {
  value: string;
  onChange: (value: string) => void;
  onApply: () => void;
  theme?: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const editorRef =
    useRef<import("monaco-editor").editor.IStandaloneCodeEditor | null>(null);
  const onApplyRef = useRef(onApply);
  onApplyRef.current = onApply;
  const valueRef = useRef(value);

  useEffect(() => {
    const editor = editorRef.current;
    if (editor && value !== valueRef.current) {
      valueRef.current = value;
      editor.setValue(value);
    }
  }, [value]);

  useEffect(() => {
    if (!containerRef.current || editorRef.current) return;

    const monaco = (globalThis as any).__MONACO as
      | typeof import("monaco-editor")
      | undefined;
    if (!monaco) {
      const timer = setInterval(() => {
        const m = (globalThis as any).__MONACO;
        if (m && containerRef.current && !editorRef.current) {
          clearInterval(timer);
          createEditor(m);
        }
      }, 200);
      return () => clearInterval(timer);
    }
    createEditor(monaco);

    function createEditor(monaco: typeof import("monaco-editor")) {
      if (!containerRef.current) return;

      // Configure TS compiler options for a good editing experience
      if (monaco.languages.typescript?.typescriptDefaults) {
        monaco.languages.typescript.typescriptDefaults.setCompilerOptions({
          target: monaco.languages.typescript.ScriptTarget.ESNext,
          module: monaco.languages.typescript.ModuleKind.ESNext,
          moduleResolution:
            monaco.languages.typescript.ModuleResolutionKind.NodeJs,
          allowNonTsExtensions: true,
          allowJs: true,
          strict: false,
          noEmit: true,
        });

        // Suppress "cannot find module" diagnostics since we shim imports at runtime
        monaco.languages.typescript.typescriptDefaults.setDiagnosticsOptions({
          noSemanticValidation: true,
          noSuggestionDiagnostics: true,
        });
      }

      const editor = monaco.editor.create(containerRef.current, {
        value,
        language: "typescript",
        automaticLayout: true,
        fontSize: 13,
        minimap: { enabled: false },
        tabSize: 2,
        renderLineHighlight: "none",
        scrollBeyondLastLine: false,
        lineNumbersMinChars: 3,
        padding: { top: 8, bottom: 8 },
        fontFamily: '"Fira Code", monospace',
        fontLigatures: true,
        overviewRulerLanes: 0,
        scrollbar: { verticalScrollbarSize: 8 },
        stickyScroll: { enabled: false },
        ...(theme ? { theme } : {}),
      });

      editorRef.current = editor;

      editor.onDidChangeModelContent(() => {
        const v = editor.getValue();
        valueRef.current = v;
        onChange(v);
      });

      editor.addCommand(
        monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter,
        () => {
          onApplyRef.current();
        },
      );
    }

    return () => {
      editorRef.current?.dispose();
      editorRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      ref={containerRef}
      style={{ position: "absolute", inset: 0 }}
    />
  );
}
