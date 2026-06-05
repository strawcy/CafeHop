import { useState } from "react";
import { parseTags, useToast } from "./helpers";
import { useCafeData } from "./CafeDataContext";
import { Navbar } from "./Navbar";
import { Toast, LoadingDots, BtnPrimary, BtnOutline } from "./SharedUI";

// ─── PUBLIC DASHBOARD ─────────────────────────────────────────────────────────
const STATUS_BADGE = {
    open: { label: "Open", dot: "#22c55e", bg: "#f0fdf4", color: "#15803d" },
    closed: { label: "Closed", dot: "#ef4444", bg: "#fef2f2", color: "#b91c1c" },
    vacation: { label: "On Vacation", dot: "#f59e0b", bg: "#fffbeb", color: "#b45309" },
};

const CafeCard = ({ cafe, onClick }) => {
    const tags = parseTags(cafe.tags);
    const status = STATUS_BADGE[cafe.shopStatus] || STATUS_BADGE.open;
    const reviewCount = typeof cafe.reviews === "number" ? cafe.reviews : (cafe.reviewCount ?? 0);
    const rating = cafe.rating || 0;
    return (
        <div className="card-hover" onClick={() => onClick(cafe)} style={{ background: "#fff", borderRadius: 14, overflow: "hidden", boxShadow: "0 4px 24px rgba(0,87,184,.10)", display: "flex", flexDirection: "column", height: 240 }}>
            {/* Cover image — fixed 130px */}
            <div style={{ height: 130, flexShrink: 0, background: cafe.coverImage ? "none" : "linear-gradient(135deg,var(--border),#d5c4b0)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 52, position: "relative", overflow: "hidden" }}>
                {cafe.coverImage ? <img src={cafe.coverImage} alt={cafe.name} style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : <img src="/cafe_placeholder.png" alt="cafe" style={{ width: 64, height: 64 }} />}
                {rating > 0 && <div style={{ position: "absolute", top: 10, right: 10, background: "#fff", borderRadius: 20, padding: "3px 10px", fontSize: 12, fontWeight: 600, color: "var(--primary)" }}>★ {rating.toFixed(1)}</div>}
                <div style={{ position: "absolute", bottom: 10, left: 10, background: status.bg, borderRadius: 20, padding: "3px 10px", fontSize: 11, fontWeight: 700, color: status.color, display: "flex", alignItems: "center", gap: 5 }}>
                    <span style={{ width: 7, height: 7, borderRadius: "50%", background: status.dot, display: "inline-block" }} />
                    {status.label}
                </div>
            </div>
            {/* Content — fills remaining 110px, space-between pushes rating to bottom */}
            <div style={{ flex: 1, padding: "10px 14px 12px", display: "flex", flexDirection: "column", justifyContent: "space-between", overflow: "hidden" }}>
                <div style={{ overflow: "hidden" }}>
                    <div style={{ fontFamily: "'Inter',sans-serif", fontSize: 18, fontWeight: 700, color: "var(--ink)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", marginBottom: 3 }}>{cafe.name}</div>
                    {(cafe.address || cafe.location) && (
                        <a
                            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(cafe.address || cafe.location)}`}
                            target="_blank" rel="noopener noreferrer"
                            onClick={e => e.stopPropagation()}
                            style={{ fontSize: 11, color: "var(--primary)", fontWeight: 600, display: "block", textDecoration: "none", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}
                            onMouseEnter={e => { e.currentTarget.style.textDecoration = "underline"; }}
                            onMouseLeave={e => { e.currentTarget.style.textDecoration = "none"; }}
                        >
                            📍 {cafe.address || cafe.location}
                        </a>
                    )}
                    {tags.length > 0 && (
                        <div style={{ display: "flex", gap: 5, flexWrap: "nowrap", overflow: "hidden", marginTop: 4 }}>
                            {tags.slice(0, 3).map(t => <span key={t} className="tag" style={{ flexShrink: 0, fontSize: 10 }}>{t}</span>)}
                        </div>
                    )}
                </div>
                {/* Rating pinned to bottom */}
                {/* Rating + review count — always visible */}
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 8, paddingTop: 8, borderTop: "1px solid #f0ebe4" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
                        {rating > 0 ? (
                            <>
                                <span style={{ fontFamily: "'Inter',sans-serif", fontSize: 16, fontWeight: 700, color: "var(--primary)", lineHeight: 1 }}>{rating.toFixed(1)}</span>
                                <span style={{ fontSize: 12, color: "#644b1f", letterSpacing: 0.5 }}>{"★".repeat(Math.round(rating))}{"☆".repeat(5 - Math.round(rating))}</span>
                            </>
                        ) : (
                            <span style={{ fontSize: 11, color: "var(--ink-muted)", fontStyle: "italic" }}>No reviews yet</span>
                        )}
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 3, background: "var(--bg)", borderRadius: 20, padding: "2px 8px" }}>
                        <span style={{ fontSize: 11 }}>💬</span>
                        <span style={{ fontSize: 11, fontWeight: 600, color: reviewCount > 0 ? "var(--primary)" : "var(--ink-muted)" }}>{reviewCount}</span>
                        <span style={{ fontSize: 11, color: "var(--ink-muted)" }}>{reviewCount === 1 ? "review" : "reviews"}</span>
                    </div>
                </div>
            </div>
        </div>
    );
};

const AuthPromptModal = ({ onClose, onLogin, onSignup }) => (
    <div className="overlay" onClick={onClose}>
        <div className="auth-card fade-up" style={{ maxWidth: 360, position: "relative" }} onClick={e => e.stopPropagation()}>
            <button onClick={onClose} style={{ position: "absolute", background: "none", border: "none", fontSize: 20, cursor: "pointer", color: "var(--ink-muted)", right: 20, top: 16 }}>✕</button>
            <div style={{ fontFamily: "'Inter',sans-serif", fontSize: 22, fontWeight: 700, color: "var(--ink)", marginBottom: 8 }}>Join CaféHop</div>
            <p style={{ fontSize: 13, color: "var(--ink-soft)", marginBottom: 20 }}>Log in or create an account to view cafe details.</p>
            <BtnPrimary onClick={onLogin} style={{ marginTop: 0 }}>Log In</BtnPrimary>
            <BtnOutline onClick={onSignup}>Sign Up</BtnOutline>
        </div>
    </div>
);

export const Dashboard = ({ session, onLogout, onOpenAuth, onOwnerDashboard, onCafeSelect }) => {
    const { getAllCafesFromStore, getCafeData, loading } = useCafeData();
    const [search, setSearch] = useState("");
    const [rating, setRating] = useState("");
    const [location, setLocation] = useState("");
    const [showModal, setShowModal] = useState(false);
    const { toast, showToast } = useToast();

    const cafes = getAllCafesFromStore();
    const ownerCafeName = session?.role === "owner" ? (getCafeData(session.uid)?.name || session.username || "") : null;
    const allLocations = [...new Set(cafes.map(c => c.location).filter(Boolean))].sort();

    const filtered = cafes.filter(c => {
        const q = search.toLowerCase();
        const tags = parseTags(c.tags);
        return c.rating >= (parseFloat(rating) || 0)
            && (!location || c.location?.toLowerCase() === location.toLowerCase())
            && (c.name?.toLowerCase().includes(q) || c.location?.toLowerCase().includes(q) || tags.some(t => t.toLowerCase().includes(q)));
    });

    const handleCafeClick = cafe => { if (!session) { setShowModal(true); return; } onCafeSelect(cafe); };
    const clearFilters = () => { setRating(""); setLocation(""); setSearch(""); };

    return (
        <div style={{ minHeight: "100vh", background: "var(--bg)" }}>
            <Navbar session={session} onLogout={onLogout} onOpenAuth={onOpenAuth} onOwnerDashboard={onOwnerDashboard} onPublicDashboard={() => { }} activePage="public" />

            <div style={{ background: "#fff", margin: "24px 32px 0", borderRadius: 14, padding: "20px 24px", boxShadow: "0 4px 20px rgba(0,87,184,.08)" }}>
                <div style={{ display: "flex", alignItems: "center", border: "1.5px solid #e0d8ce", borderRadius: 10, padding: "10px 16px", gap: 10, marginBottom: 14, background: "var(--bg)" }}>
                    <img src="/cafesearch_icon.png" style={{ width: 35, height: 35 }} />
                    <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search by cafe name, location, or vibe…"
                        style={{ flex: 1, border: "none", outline: "none", background: "transparent", fontFamily: "'Inter',sans-serif", fontSize: 15, color: "var(--ink)" }} />
                    {search && <span onClick={() => setSearch("")} style={{ color: "var(--ink-muted)", cursor: "pointer", fontSize: 18 }}>×</span>}
                </div>
                <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
                    <select value={rating} onChange={e => setRating(e.target.value)} style={{ padding: "6px 12px", paddingRight: "30px", border: "1.5px solid #e0d8ce", borderRadius: 8, background: "#fff", fontSize: 14, fontStyle: "bold", color: "var(--ink)", cursor: "pointer" }}>
                        <option value="">★ All Ratings</option>
                        <option value="5">★ 5 Stars</option>
                        <option value="4.5">★ 4.5+ Stars</option>
                        <option value="4">★ 4+ Stars</option>
                    </select>
                    <select value={location} onChange={e => setLocation(e.target.value)} style={{ padding: "6px 12px", border: "1.5px solid #e0d8ce", borderRadius: 8, background: "#fff", fontSize: 14, color: "var(--ink)", cursor: "pointer" }}>
                        <option value="">📍 All Locations</option>
                        {allLocations.map(loc => <option key={loc}>{loc}</option>)}
                    </select>
                    {(rating || location || search) && <button onClick={clearFilters} style={{ padding: "6px 12px", borderRadius: 8, border: "none", background: "var(--bg)", color: "var(--primary)", fontSize: 13, cursor: "pointer" }}>Clear filters</button>}
                    <div style={{ marginLeft: "auto", fontSize: 15, color: "var(--ink-muted)" }}>{loading ? "Loading…" : `${filtered.length} cafe${filtered.length !== 1 ? "s" : ""} found`}</div>
                </div>
            </div>

            <div style={{ fontFamily: "'Inter',sans-serif", fontSize: 22, fontWeight: 700, color: "var(--ink)", margin: "24px 32px 14px" }}>
                {location ? `Cafés in ${location}` : "All Cafés"}
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(240px,1fr))", gap: 20, margin: "0 32px 48px" }}>
                {loading
                    ? <div style={{ gridColumn: "1/-1" }}><LoadingDots /></div>
                    : filtered.length > 0
                        ? filtered.map((cafe, i) => <div key={cafe.id} className="fade-up" style={{ animationDelay: `${i * 0.05}s` }}><CafeCard cafe={cafe} onClick={handleCafeClick} /></div>)
                        : (
                            <div style={{ gridColumn: "1/-1", textAlign: "center", padding: "72px 0", color: "var(--ink-muted)" }}>
                                <div style={{ fontSize: 48, marginBottom: 16 }}>☕</div>
                                <div style={{ fontFamily: "'Inter',sans-serif", fontSize: 20, fontWeight: 700, color: "var(--accent-light)", marginBottom: 8 }}>No cafés listed yet</div>
                                <div style={{ fontSize: 14, maxWidth: 320, margin: "0 auto", lineHeight: 1.7 }}>
                                    {location ? `No cafés in ${location}. Try a different location.` : "Cafe owners can register and list their cafés here."}
                                </div>
                            </div>
                        )
                }
            </div>

            {showModal && <AuthPromptModal onClose={() => setShowModal(false)} onLogin={() => { setShowModal(false); onOpenAuth("login"); }} onSignup={() => { setShowModal(false); onOpenAuth("signup"); }} />}
            <Toast toast={toast} />
        </div>
    );
};