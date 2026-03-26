import { useEffect, useRef, useCallback } from "react";
import { useMonaco } from "@graphiql/react";
import "monaco-editor/esm/vs/basic-languages/pgsql/pgsql.contribution.js";

interface SqlEditorProps {
  value: string;
  onChange: (value: string) => void;
  onApply: () => void;
}

export function SqlEditor({ value, onChange, onApply }: SqlEditorProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const editorRef = useRef<import("monaco-editor").editor.IStandaloneCodeEditor | null>(null);
  const { monaco } = useMonaco();
  const onApplyRef = useRef(onApply);
  onApplyRef.current = onApply;

  // Sync external value changes into editor
  const valueRef = useRef(value);
  useEffect(() => {
    const editor = editorRef.current;
    if (editor && value !== valueRef.current) {
      valueRef.current = value;
      editor.setValue(value);
    }
  }, [value]);

  const handleChange = useCallback(
    (newValue: string) => {
      valueRef.current = newValue;
      onChange(newValue);
    },
    [onChange],
  );

  useEffect(() => {
    if (!monaco || !containerRef.current || editorRef.current) return;

    const editor = monaco.editor.create(containerRef.current, {
      value,
      language: "pgsql",
      automaticLayout: true,
      fontSize: 14,
      minimap: { enabled: false },
      tabSize: 2,
      renderLineHighlight: "none",
      scrollBeyondLastLine: false,
      lineNumbersMinChars: 3,
      padding: { top: 8, bottom: 8 },
      fontFamily: '"Fira Code", "JetBrains Mono", monospace',
      fontLigatures: true,
      theme: "vs-dark",
      overviewRulerLanes: 0,
      scrollbar: { verticalScrollbarSize: 8 },
      stickyScroll: { enabled: false },
    });

    editorRef.current = editor;

    editor.onDidChangeModelContent(() => {
      handleChange(editor.getValue());
    });

    // Ctrl/Cmd+Enter to apply
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => {
      onApplyRef.current();
    });

    return () => {
      editor.dispose();
      editorRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [monaco]);

  return <div ref={containerRef} style={{ flex: 1 }} />;
}
