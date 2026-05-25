import { useState } from "react";
import { readImageFile } from "./helpers";
import { compressImage } from "./firebase";

// ─── SHARED UI ────────────────────────────────────────────────────────────────
export const Toast = ({ toast }) => toast ? <div className={`toast toast-${toast.type}`}>{toast.message}</div> : null;
export const LoadingDots = () => <div className="loading-wrap"><div style={{ fontSize: 36 }}>☕</div><div style={{ fontSize: 14 }}>Loading cafés…</div></div>;

export const FormInput = ({ type = "text", placeholder, value, onChange, error, hint }) => (
    <div style={{ marginBottom: 12 }}>
        <input type={type} placeholder={placeholder} value={value} onChange={e => onChange(e.target.value)}
            className="form-input" style={{ borderColor: error ? "var(--danger)" : undefined }} />
        {hint && <div className="form-hint">{hint}</div>}
        {error && <div className="form-error">{error}</div>}
    </div>
);

export const BtnPrimary = ({ children, onClick, loading, style = {} }) => (
    <button onClick={onClick} disabled={loading} className="btn btn-primary" style={style}>
        {loading ? <><span className="spinner" />Please wait…</> : children}
    </button>
);

export const BtnOutline = ({ children, onClick, style = {} }) => (
    <button onClick={onClick} className="btn btn-outline" style={style}>{children}</button>
);

export const Stars = ({ rating, size = 13 }) => (
    <span style={{ color: "var(--accent)", fontSize: size, fontWeight: 700 }}>
        {"★".repeat(Math.round(rating))}{"☆".repeat(5 - Math.round(rating))}
    </span>
);

export const ImageDropZone = ({ value, onChange, onError, label = "Upload Image", height = 120 }) => {
    const [dragging, setDragging] = useState(false);
    const handle = async file => {
        try {
            const d = await readImageFile(file);
            if (d) {
                // Compress preview so it's lightweight in memory
                const c = await compressImage(d, 1200, 0.8);
                onChange(c || d);
            }
        } catch (e) { onError(e.message); }
    };
    const id = `idz-${label.replace(/\s/g, "")}`;
    return (
        <div className="drop-zone"
            style={{ height, border: `2px dashed ${dragging ? "var(--primary)" : value ? "transparent" : "var(--border)"}`, background: value ? "transparent" : dragging ? "var(--accent-light)" : "var(--bg)" }}
            onClick={() => document.getElementById(id).click()}
            onDragOver={e => { e.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={e => { e.preventDefault(); setDragging(false); handle(e.dataTransfer.files[0]); }}>
            {value ? (
                <>
                    <img src={value} alt="preview" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                    <button onClick={e => { e.stopPropagation(); onChange(null); }}
                        style={{ position: "absolute", top: 8, right: 8, background: "rgba(0,0,0,.55)", border: "none", borderRadius: "50%", width: 26, height: 26, color: "#fff", fontSize: 13, cursor: "pointer" }}>×</button>
                </>
            ) : (
                <div style={{ textAlign: "center", color: "var(--ink-muted)" }}>
                    <div style={{ fontSize: 24, marginBottom: 4 }}>📷</div>
                    <div style={{ fontSize: 12 }}>{label}</div>
                    <div style={{ fontSize: 11, color: "var(--ink-muted)" }}>Click or drag · Max 10 MB</div>
                </div>
            )}
            <input id={id} type="file" accept="image/*" style={{ display: "none" }} onChange={e => handle(e.target.files[0])} />
        </div>
    );
};
