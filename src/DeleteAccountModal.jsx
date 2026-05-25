import { useState } from "react";

// ─── DELETE ACCOUNT MODAL ─────────────────────────────────────────────────────
const DELETE_ITEMS = ["Your cafe will be removed from the public listing", "All menu items will be deleted", "All gallery photos will be deleted", "Your account will be logged out"];

export const DeleteAccountModal = ({ cafeName, onConfirm, onCancel, loading }) => {
    const [input, setInput] = useState("");
    const confirmed = input.trim() === cafeName?.trim();
    return (
        <div className="overlay" onClick={onCancel}>
            <div className="delete-modal fade-up" onClick={e => e.stopPropagation()}>
                <button onClick={onCancel} style={{ position: "absolute", top: 16, right: 20, background: "none", border: "none", fontSize: 20, color: "var(--ink-muted)", cursor: "pointer" }}>✕</button>
                <div style={{ width: 56, height: 56, borderRadius: "50%", background: "var(--danger-bg)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 26, marginBottom: 18 }}>🗑️</div>
                <div style={{ fontFamily: "'Playfair Display',serif", fontSize: 22, fontWeight: 700, color: "var(--ink)", marginBottom: 8 }}>Delete Cafe Account</div>
                <p style={{ fontSize: 14, color: "var(--ink-soft)", lineHeight: 1.7, marginBottom: 20 }}>
                    This permanently deletes your listing, menu, photos, and all data. <strong style={{ color: "var(--danger)" }}>This cannot be undone.</strong>
                </p>
                <div className="delete-checklist">{DELETE_ITEMS.map((item, i) => <div key={i} className="delete-item"><span style={{ flexShrink: 0 }}>✗</span>{item}</div>)}</div>
                <div style={{ marginBottom: 20 }}>
                    <div style={{ fontSize: 13, color: "var(--ink-soft)", marginBottom: 8 }}>Type <strong style={{ color: "var(--ink)" }}>{cafeName || "your cafe name"}</strong> to confirm:</div>
                    <input value={input} onChange={e => setInput(e.target.value)} placeholder={cafeName || "Cafe name"} className="form-input"
                        style={{ borderColor: confirmed ? "var(--ok)" : undefined, background: confirmed ? "var(--ok-bg)" : undefined }} />
                    {input && !confirmed && <div className="form-error">Name doesn't match — type exactly as shown</div>}
                    {confirmed && <div style={{ fontSize: 11, color: "var(--ok)", marginTop: 4 }}>✓ Confirmed</div>}
                </div>
                <div style={{ display: "flex", gap: 10 }}>
                    <button onClick={onCancel} className="btn btn-sm" style={{ flex: 1, border: "1.5px solid #ddd", background: "transparent", color: "var(--ink-soft)" }}>Cancel</button>
                    <button onClick={() => { if (confirmed && !loading) onConfirm(); }} disabled={!confirmed || loading} className="btn btn-sm"
                        style={{ flex: 1, border: "none", background: confirmed ? "var(--danger)" : "var(--border)", color: confirmed ? "#fff" : "var(--ink-muted)", cursor: confirmed && !loading ? "pointer" : "not-allowed" }}>
                        {loading ? <><span className="spinner" />Deleting…</> : "Delete My Cafe"}
                    </button>
                </div>
            </div>
        </div>
    );
};
