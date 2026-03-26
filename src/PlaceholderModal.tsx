import { useState, useEffect, useRef, type FC } from "react";
import { loadSavedPlaceholders } from "./placeholders";

interface PlaceholderModalProps {
  placeholders: string[];
  onSubmit: (vars: Record<string, string>) => void;
  onCancel: () => void;
}

export const PlaceholderModal: FC<PlaceholderModalProps> = ({
  placeholders,
  onSubmit,
  onCancel,
}) => {
  const saved = loadSavedPlaceholders();
  const [values, setValues] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {};
    for (const p of placeholders) {
      initial[p] = saved[p] ?? "";
    }
    return initial;
  });
  const firstInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    firstInputRef.current?.focus();
  }, []);

  const allFilled = placeholders.every((p) => values[p]?.trim());

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (allFilled) onSubmit(values);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") onCancel();
  };

  return (
    <div style={overlayStyle} onKeyDown={handleKeyDown}>
      <form style={modalStyle} onSubmit={handleSubmit}>
        <div style={headerStyle}>Template Variables</div>
        <div style={descStyle}>
          Your migration uses graphile-migrate placeholders.
          Fill in the values below.
        </div>

        <div style={fieldsStyle}>
          {placeholders.map((p, i) => (
            <label key={p} style={fieldStyle}>
              <code style={labelStyle}>{p}</code>
              <input
                ref={i === 0 ? firstInputRef : undefined}
                type="text"
                value={values[p] ?? ""}
                onChange={(e) =>
                  setValues((prev) => ({ ...prev, [p]: e.target.value }))
                }
                placeholder={`Value for ${p}`}
                style={inputStyle}
                autoComplete="off"
                spellCheck={false}
              />
            </label>
          ))}
        </div>

        <div style={actionsStyle}>
          <button type="button" onClick={onCancel} style={cancelBtnStyle}>
            Cancel
          </button>
          <button
            type="submit"
            disabled={!allFilled}
            style={{
              ...submitBtnStyle,
              opacity: allFilled ? 1 : 0.5,
              cursor: allFilled ? "pointer" : "not-allowed",
            }}
          >
            Apply Migration
          </button>
        </div>
      </form>
    </div>
  );
};

// ── Styles ────────────────────────────────────────────────────────

const overlayStyle: React.CSSProperties = {
  position: "fixed",
  inset: 0,
  background: "rgba(0, 0, 0, 0.6)",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  zIndex: 10000,
};

const modalStyle: React.CSSProperties = {
  background: "#1e1e2e",
  border: "1px solid rgba(255, 255, 255, 0.1)",
  borderRadius: 8,
  padding: 24,
  minWidth: 400,
  maxWidth: 520,
  maxHeight: "80vh",
  overflow: "auto",
  boxShadow: "0 20px 60px rgba(0, 0, 0, 0.5)",
};

const headerStyle: React.CSSProperties = {
  fontSize: "1.1rem",
  fontWeight: 600,
  marginBottom: 8,
  color: "#e0e0e0",
};

const descStyle: React.CSSProperties = {
  fontSize: "0.8rem",
  color: "#888",
  marginBottom: 16,
  lineHeight: 1.4,
};

const fieldsStyle: React.CSSProperties = {
  display: "flex",
  flexDirection: "column",
  gap: 12,
};

const fieldStyle: React.CSSProperties = {
  display: "flex",
  flexDirection: "column",
  gap: 4,
};

const labelStyle: React.CSSProperties = {
  fontSize: "0.85rem",
  color: "#ccc",
  fontFamily: '"Fira Code", monospace',
};

const inputStyle: React.CSSProperties = {
  background: "rgba(255, 255, 255, 0.05)",
  border: "1px solid rgba(255, 255, 255, 0.15)",
  borderRadius: 4,
  padding: "6px 10px",
  color: "#e0e0e0",
  fontSize: "0.85rem",
  fontFamily: '"Fira Code", monospace',
  outline: "none",
};

const actionsStyle: React.CSSProperties = {
  display: "flex",
  justifyContent: "flex-end",
  gap: 8,
  marginTop: 20,
};

const cancelBtnStyle: React.CSSProperties = {
  background: "transparent",
  border: "1px solid rgba(255, 255, 255, 0.2)",
  borderRadius: 4,
  padding: "6px 16px",
  color: "#aaa",
  cursor: "pointer",
  fontSize: "0.85rem",
};

const submitBtnStyle: React.CSSProperties = {
  background: "#e44",
  border: "none",
  borderRadius: 4,
  padding: "6px 16px",
  color: "#fff",
  fontWeight: 600,
  fontSize: "0.85rem",
};
