import type { GraphiQLPlugin } from "@graphiql/react";
import { PenIcon, useGraphiQL } from "@graphiql/react";
import type { FC } from "react";
import { createContext, useContext, useEffect, useRef } from "react";
import "monaco-editor/esm/vs/basic-languages/pgsql/pgsql.contribution.js";

export interface MigrationContextValue {
  value: string;
  onChange: (value: string) => void;
  onApply: () => void;
  status: string;
}

export const MigrationContext = createContext<MigrationContextValue | null>(null);

const MigrationPanel: FC = () => {
  const ctx = useContext(MigrationContext);
  const monacoTheme = useGraphiQL((s) => s.monacoTheme);
  if (!ctx) return <div>Migration context not available</div>;

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%" }}>
      <div className="graphiql-doc-explorer-header">
        <div className="graphiql-doc-explorer-title">SQL Schema</div>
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
      <div style={{ flex: 1, position: "relative" }}>
        <MonacoSqlEditor
          value={ctx.value}
          onChange={ctx.onChange}
          onApply={ctx.onApply}
          theme={monacoTheme}
        />
      </div>
    </div>
  );
};

export const MIGRATION_PLUGIN: GraphiQLPlugin = {
  title: "Schema",
  icon: PenIcon,
  content: MigrationPanel,
};

// Inline Monaco SQL editor component (avoid circular dep with SqlEditor.tsx)
function MonacoSqlEditor({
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
  const editorRef = useRef<import("monaco-editor").editor.IStandaloneCodeEditor | null>(null);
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

    // Monaco is already loaded by GraphiQL — access it via the global
    const monaco = (globalThis as any).__MONACO as typeof import("monaco-editor") | undefined;
    if (!monaco) {
      // Retry after Monaco loads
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
      const editor = monaco.editor.create(containerRef.current, {
        value,
        language: "pgsql",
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

      editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => {
        onApplyRef.current();
      });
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
