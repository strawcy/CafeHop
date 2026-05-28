import { useState, useEffect } from "react";
import { parseTags } from "./helpers";
import { useCafeData } from "./CafeDataContext";
import { Navbar } from "./Navbar";
import { LoadingDots, Stars } from "./SharedUI";

// ─── CAFE DETAIL PAGE ─────────────────────────────────────────────────────────
export const CafeDetailPage = ({ cafe, session, onBack, onLogout, onOpenAuth, onOwnerDashboard }) => {
    const [tab, setTab] = useState("info");
    const { getCafeData, loadCafeDetails, addReviewToStore, heartReviewInStore, deleteReviewFromStore } = useCafeData();
    const live = getCafeData(cafe.id) || cafe;

    // Review form state
    const [reviewRating, setReviewRating] = useState(5);
    const [reviewComment, setReviewComment] = useState("");
    const [reviewHover, setReviewHover] = useState(0);
    const [submitting, setSubmitting] = useState(false);
    const [submitted, setSubmitted] = useState(false);

    // Load menu + reviews from subcollections when detail page opens
    useEffect(() => { loadCafeDetails(cafe.id); }, [cafe.id]);

    const menu = (live.menu || []).reduce((acc, item) => { (acc[item.category] = acc[item.category] || []).push(item); return acc; }, {});
    const gallery = live.gallery || [];
    const tags = parseTags(live.tags);
    const ownerCafeName = session?.role === "owner" ? (getCafeData(session.uid)?.name || session.username || "") : null;
    const menuLoading = live.menu === null;
    const reviews = live.reviews || [];
    const avgRating = reviews.length > 0 ? (reviews.reduce((s, r) => s + (r.rating || 0), 0) / reviews.length).toFixed(1) : null;

    // Check if current user already reviewed
    const alreadyReviewed = !submitted && session && reviews.some(r => r.userId === session.uid);

    const handleSubmitReview = async () => {
        if (!reviewComment.trim()) return;
        setSubmitting(true);
        try {
            await addReviewToStore(cafe.id, {
                userId: session.uid,
                user: session.username || session.email || "Anonymous",
                rating: reviewRating,
                comment: reviewComment.trim(),
                hearts: 0,
                heartedBy: [],
            });
            setSubmitted(true);
            setReviewComment("");
        } catch (e) { console.error(e); }
        finally { setSubmitting(false); }
    };

    const handleDeleteReview = async (reviewId) => {
        if (!window.confirm("Delete your review? This can't be undone.")) return;
        try {
            await deleteReviewFromStore(cafe.id, reviewId);
            setSubmitted(false); // allow re-reviewing after deletion
        } catch (e) {
            console.error("Delete failed:", e.message);
            alert("Could not delete: " + e.message);
        }
    };

    const handleHeart = async (reviewId) => {
        if (!session) { onOpenAuth("login"); return; }
        await heartReviewInStore(cafe.id, reviewId, session.uid);
    };

    return (
        <div style={{ minHeight: "100vh", background: "var(--bg)" }}>
            <Navbar session={session} onLogout={onLogout} onOpenAuth={onOpenAuth} onOwnerDashboard={onOwnerDashboard} onPublicDashboard={onBack} activePage="public" cafeName={ownerCafeName} />
            <div className="fade-up" style={{ maxWidth: 780, margin: "0 auto", padding: "28px 24px 60px" }}>
                <button onClick={onBack} style={{ background: "none", border: "none", cursor: "pointer", fontSize: 13, color: "var(--primary)", fontWeight: 600, marginBottom: 20 }}>←  Back to cafés</button>

                {/* Hero */}
                <div style={{ height: 260, borderRadius: 20, overflow: "hidden", background: live.coverImage ? "none" : "linear-gradient(135deg,var(--border),var(--accent-light))", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 96, position: "relative", marginBottom: 28, boxShadow: "0 8px 32px rgba(0,87,184,.10)" }}>
                    {live.coverImage ? <img src={live.coverImage} alt={live.name} style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : <img src="/cafe_placeholder.png" alt="cafe" style={{ width: 96, height: 96 }} />}
                    {live.location && <div style={{ position: "absolute", bottom: 18, left: 20, background: "rgba(255,255,255,.92)", borderRadius: 20, padding: "5px 14px", fontSize: 13, fontWeight: 700, color: "var(--primary)", display: "flex", alignItems: "center", gap: 6 }}><img src="/cafe_location.png" style={{ width: 18, height: 18 }} /> {live.location}</div>}
                    {avgRating && <div style={{ position: "absolute", bottom: 18, right: 20, background: "rgba(255,255,255,.92)", borderRadius: 20, padding: "5px 14px", fontSize: 13, fontWeight: 700, color: "var(--accent)", display: "flex", alignItems: "center", gap: 6 }}><img src="/cafe_ratings.png" style={{ width: 18, height: 18 }} /> {avgRating} <span style={{ color: "var(--ink-muted)", fontWeight: 400 }}>({reviews.length})</span></div>}
                </div>

                <div style={{ fontFamily: "'Inter',sans-serif", fontSize: 35, fontWeight: 700, color: "var(--ink)", marginBottom: 8 }}>{live.name}</div>
                {tags.length > 0 && <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 20 }}>{tags.map(t => <span key={t} className="tag-lg">{t}</span>)}</div>}

                {/* Tabs */}
                <div style={{ display: "flex", borderBottom: "2px solid var(--border)", marginBottom: 28, background: "#fff", borderRadius: "12px 12px 0 0", padding: "0 8px" }}>
                    {[["info", "cafe_info.png", "Info"], ["menu", "cafe_menu.png", "Menu"], ["reviews", "cafe_ratings.png", `Reviews${reviews.length > 0 ? " (" + reviews.length + ")" : ""}`], ["photos", "cafe_photos.png", "Photos"]].map(([id, icon, label]) => (
                        <button key={id} onClick={() => setTab(id)} style={{ padding: "15px 25px", border: "none", background: "transparent", fontFamily: "'Inter',sans-serif", fontSize: 16, fontWeight: tab === id ? 700 : 400, color: tab === id ? "var(--ink)" : "var(--ink-muted)", cursor: "pointer", borderBottom: `3px solid ${tab === id ? "var(--primary)" : "transparent"}`, marginBottom: -2, display: "flex", alignItems: "center", gap: 4 }}><img src={`/${icon}`} style={{ width: 30, height: 30 }} />{label}</button>
                    ))}
                </div>

                {/* Info Tab */}
                {tab === "info" && (
                    <div className="fade-in card" style={{ padding: "22px 24px" }}>
                        {live.description && <p style={{ fontSize: 14, color: "var(--ink-soft)", lineHeight: 1.8, marginBottom: 16 }}>{live.description}</p>}
                        {[["/cafe_location.png", "Address", live.address], ["/cafe_contact.png", "Phone", live.phone], ["/cafe_hours.png", "Hours", live.hours]].map(([icon, label, val]) => val ? (
                            <div key={label} style={{ display: "flex", gap: 12, paddingBottom: 14, marginBottom: 14, borderBottom: label !== "Hours" ? "1px solid var(--bg)" : "none" }}>
                                <img src={icon} style={{ width: 40, height: 40, marginTop: 2 }} />
                                <div><div className="label">{label}</div><div style={{ fontSize: 14, color: "var(--ink)" }}>{val}</div></div>
                            </div>
                        ) : null)}
                        {!live.address && !live.phone && !live.hours && !live.description && <div style={{ textAlign: "center", padding: "24px 0", color: "var(--ink-muted)", fontSize: 14 }}>No details added yet.</div>}
                    </div>
                )}

                {/* Menu Tab */}
                {tab === "menu" && (
                    <div className="fade-in">
                        {menuLoading
                            ? <LoadingDots />
                            : Object.keys(menu).length === 0
                                ? <div style={{ textAlign: "center", color: "var(--ink-muted)", padding: "60px 0" }}>No menu available yet.</div>
                                : <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(320px,1fr))", gap: 24 }}>
                                    {Object.entries(menu).map(([cat, items]) => (
                                        <div key={cat} className="card" style={{ overflow: "hidden" }}>
                                            <div style={{ padding: "14px 20px", background: "var(--bg)", borderBottom: "1px solid #f0ebe3", fontSize: 12, fontWeight: 700, color: "var(--primary)", textTransform: "uppercase", letterSpacing: 1 }}>{cat}</div>
                                            {items.map((item, i) => (
                                                <div key={item.id || i} style={{ display: "flex", alignItems: "center", padding: "12px 16px", borderBottom: i < items.length - 1 ? "1px solid var(--bg)" : "none", opacity: item.available === false ? 0.5 : 1, gap: 12 }}>
                                                    <div style={{ width: 44, height: 44, borderRadius: 10, overflow: "hidden", background: "linear-gradient(135deg,#f0e8dc,#e0cdb8)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22 }}>
                                                        {item.image ? <img src={item.image} alt={item.name} style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : <img src="/cafe_menu.png" style={{ width: "100%", height: "100%", objectFit: "cover" }} />}
                                                    </div>
                                                    <div style={{ flex: 1 }}>
                                                        <div style={{ fontSize: 14, fontWeight: 600, color: "var(--ink)" }}>{item.name}</div>
                                                        {item.available === false && <div style={{ fontSize: 11, color: "var(--ink-muted)" }}>Currently unavailable</div>}
                                                    </div>
                                                    <div style={{ fontSize: 14, fontWeight: 700, color: "var(--primary)" }}>₱{item.price}</div>
                                                </div>
                                            ))}
                                        </div>
                                    ))}
                                </div>
                        }
                    </div>
                )}

                {/* Reviews Tab */}
                {tab === "reviews" && (
                    <div className="fade-in">
                        {/* Rating summary */}
                        {reviews.length > 0 && (
                            <div className="card" style={{ padding: "20px 24px", marginBottom: 20, display: "flex", alignItems: "center", gap: 20 }}>
                                <div style={{ textAlign: "center", minWidth: 72 }}>
                                    <div style={{ fontFamily: "'Inter',sans-serif", fontSize: 42, fontWeight: 700, color: "var(--primary)", lineHeight: 1 }}>{avgRating}</div>
                                    <Stars rating={parseFloat(avgRating)} size={14} />
                                    <div style={{ fontSize: 11, color: "var(--ink-muted)", marginTop: 4 }}>{reviews.length} review{reviews.length !== 1 ? "s" : ""}</div>
                                </div>
                                <div style={{ flex: 1, borderLeft: "1px solid var(--border)", paddingLeft: 20 }}>
                                    {[5, 4, 3, 2, 1].map(star => {
                                        const count = reviews.filter(r => Math.round(r.rating) === star).length;
                                        const pct = reviews.length ? (count / reviews.length) * 100 : 0;
                                        return (
                                            <div key={star} style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                                                <span style={{ fontSize: 11, color: "var(--ink-muted)", width: 12, textAlign: "right" }}>{star}</span>
                                                <span style={{ color: "var(--accent)", fontSize: 11 }}>★</span>
                                                <div style={{ flex: 1, height: 6, background: "var(--border)", borderRadius: 3, overflow: "hidden" }}>
                                                    <div style={{ width: `${pct}%`, height: "100%", background: "var(--primary)", borderRadius: 3, transition: "width .4s" }} />
                                                </div>
                                                <span style={{ fontSize: 11, color: "var(--ink-muted)", width: 18 }}>{count}</span>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        )}

                        {/* Write a review */}
                        {session && !alreadyReviewed && !submitted && (
                            <div className="card" style={{ padding: "20px 24px", marginBottom: 24, border: "1.5px solid var(--border)" }}>
                                <div style={{ fontSize: 15, fontWeight: 700, color: "var(--ink)", marginBottom: 14 }}>Write a Review</div>
                                {/* Star picker */}
                                <div style={{ marginBottom: 12 }}>
                                    <div className="label">Your Rating</div>
                                    <div style={{ display: "flex", gap: 4, marginTop: 6 }}>
                                        {[1, 2, 3, 4, 5].map(s => (
                                            <button key={s}
                                                onMouseEnter={() => setReviewHover(s)}
                                                onMouseLeave={() => setReviewHover(0)}
                                                onClick={() => setReviewRating(s)}
                                                style={{ background: "none", border: "none", cursor: "pointer", fontSize: 28, color: s <= (reviewHover || reviewRating) ? "#f59e0b" : "#d1ccc5", transition: "color .15s, transform .1s", transform: s <= (reviewHover || reviewRating) ? "scale(1.15)" : "scale(1)", padding: 0, lineHeight: 1 }}>
                                                ★
                                            </button>
                                        ))}
                                        <span style={{ fontSize: 13, color: "var(--ink-muted)", alignSelf: "center", marginLeft: 6 }}>
                                            {["", "Terrible", "Poor", "OK", "Good", "Excellent"][reviewHover || reviewRating]}
                                        </span>
                                    </div>
                                </div>
                                <div style={{ marginBottom: 14 }}>
                                    <div className="label">Your Comment</div>
                                    <textarea
                                        value={reviewComment}
                                        onChange={e => setReviewComment(e.target.value)}
                                        placeholder="Share your experience at this café…"
                                        rows={3}
                                        className="form-input"
                                        style={{ marginTop: 6, resize: "vertical" }}
                                    />
                                </div>
                                <button
                                    onClick={handleSubmitReview}
                                    disabled={submitting || !reviewComment.trim()}
                                    className="btn btn-sm"
                                    style={{ border: "none", background: submitting || !reviewComment.trim() ? "var(--border)" : "var(--primary)", color: submitting || !reviewComment.trim() ? "var(--ink-muted)" : "#fff", cursor: submitting || !reviewComment.trim() ? "not-allowed" : "pointer" }}>
                                    {submitting ? <><span className="spinner" />Submitting…</> : "Submit Review"}
                                </button>
                            </div>
                        )}
                        {submitted && (
                            <div style={{ textAlign: "center", padding: "16px 20px", marginBottom: 20, background: "#f0fdf4", borderRadius: 12, border: "1.5px solid #86efac", color: "#15803d", fontSize: 14, fontWeight: 600 }}>
                                Thanks for your review!
                            </div>
                        )}
                        {alreadyReviewed && !submitted && (
                            <div style={{ textAlign: "center", padding: "12px 20px", marginBottom: 20, background: "var(--bg)", borderRadius: 12, fontSize: 13, color: "var(--ink-muted)" }}>
                                You've already reviewed this café.
                            </div>
                        )}
                        {!session && (
                            <div style={{ textAlign: "center", padding: "16px 20px", marginBottom: 20, background: "var(--bg)", borderRadius: 12, border: "1.5px dashed var(--border)", fontSize: 13, color: "var(--ink-muted)" }}>
                                <button onClick={() => onOpenAuth("login")} style={{ background: "none", border: "none", color: "var(--primary)", fontWeight: 700, cursor: "pointer", fontSize: 13 }}>Log in</button> to write a review
                            </div>
                        )}

                        {/* Review list */}
                        {reviews.length === 0
                            ? <div style={{ textAlign: "center", color: "var(--ink-muted)", padding: "60px 0" }}>No reviews yet. Be the first!</div>
                            : <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                                {[...reviews].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).map(r => {
                                    const hearted = session && (r.heartedBy || []).includes(session.uid);
                                    return (
                                        <div key={r.id} className="card" style={{ padding: "18px 20px" }}>
                                            <div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
                                                <div style={{ width: 38, height: 38, borderRadius: "50%", background: "var(--primary)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 15, fontWeight: 700, color: "#fff", flexShrink: 0 }}>
                                                    {(r.user || r.userName || "?")[0].toUpperCase()}
                                                </div>
                                                <div style={{ flex: 1, minWidth: 0 }}>
                                                    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4, flexWrap: "wrap" }}>
                                                        <span style={{ fontWeight: 700, fontSize: 14, color: "var(--ink)" }}>{r.user || r.userName}</span>
                                                        <Stars rating={r.rating} size={12} />
                                                        <span style={{ fontSize: 11, color: "var(--ink-muted)", marginLeft: "auto" }}>{r.createdAt ? new Date(r.createdAt).toLocaleDateString("en-PH", { year: "numeric", month: "short", day: "numeric" }) : ""}</span>
                                                    </div>
                                                    <p style={{ fontSize: 14, color: "var(--ink-soft)", margin: "0 0 10px", lineHeight: 1.6 }}>{r.comment || r.text}</p>

                                                    {/* Owner reply */}
                                                    {r.replied && r.replyText && (
                                                        <div style={{ marginTop: 8, padding: "10px 14px", background: "var(--bg)", borderRadius: 10, borderLeft: "3px solid var(--primary)" }}>
                                                            <div style={{ fontSize: 11, fontWeight: 700, color: "var(--primary)", marginBottom: 4, textTransform: "uppercase", letterSpacing: .5 }}>Owner's Reply</div>
                                                            <div style={{ fontSize: 13, color: "var(--ink-soft)" }}>{r.replyText}</div>
                                                        </div>
                                                    )}

                                                    {/* Heart + Delete buttons */}
                                                    <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 10 }}>
                                                        <button
                                                            onClick={() => handleHeart(r.id)}
                                                            title={hearted ? "Unlike" : "Like this review"}
                                                            style={{
                                                                background: hearted ? "#fff0f3" : "transparent",
                                                                border: `1.5px solid ${hearted ? "#f43f5e" : "var(--border)"}`,
                                                                borderRadius: 20,
                                                                padding: "4px 12px",
                                                                cursor: "pointer",
                                                                display: "flex",
                                                                alignItems: "center",
                                                                gap: 5,
                                                                fontSize: 13,
                                                                fontWeight: 600,
                                                                color: hearted ? "#f43f5e" : "var(--ink-muted)",
                                                                transition: "all .2s",
                                                            }}
                                                            onMouseEnter={e => { if (!hearted) { e.currentTarget.style.borderColor = "#f43f5e"; e.currentTarget.style.color = "#f43f5e"; } }}
                                                            onMouseLeave={e => { if (!hearted) { e.currentTarget.style.borderColor = "var(--border)"; e.currentTarget.style.color = "var(--ink-muted)"; } }}
                                                        >
                                                            <span style={{ fontSize: 15, lineHeight: 1 }}>{hearted ? "❤️" : "🤍"}</span>
                                                            <span>{r.hearts || 0}</span>
                                                        </button>
                                                        {session && r.userId === session.uid && (
                                                            <button
                                                                onClick={() => handleDeleteReview(r.id)}
                                                                title="Delete your review"
                                                                style={{
                                                                    marginLeft: "auto",
                                                                    background: "transparent",
                                                                    border: "1.5px solid var(--border)",
                                                                    borderRadius: 20,
                                                                    padding: "4px 12px",
                                                                    cursor: "pointer",
                                                                    display: "flex",
                                                                    alignItems: "center",
                                                                    gap: 5,
                                                                    fontSize: 12,
                                                                    fontWeight: 600,
                                                                    color: "var(--ink-muted)",
                                                                    transition: "all .2s",
                                                                }}
                                                                onMouseEnter={e => { e.currentTarget.style.borderColor = "#ef4444"; e.currentTarget.style.color = "#ef4444"; e.currentTarget.style.background = "#fff0f0"; }}
                                                                onMouseLeave={e => { e.currentTarget.style.borderColor = "var(--border)"; e.currentTarget.style.color = "var(--ink-muted)"; e.currentTarget.style.background = "transparent"; }}
                                                            >
                                                                🗑️ Delete
                                                            </button>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        }
                    </div>
                )}

                {/* Photos Tab */}
                {tab === "photos" && (
                    <div className="fade-in">
                        {gallery.length === 0
                            ? <div style={{ textAlign: "center", color: "var(--ink-muted)", padding: "60px 0", display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}><img src="/cafesearch_icon.png" style={{ width: 40, height: 40 }} />No photos uploaded yet.</div>
                            : <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 14 }}>
                                {gallery.map((img, i) => <div key={i} style={{ aspectRatio: "4/3", borderRadius: 14, overflow: "hidden" }}><img src={img} alt={`photo-${i}`} style={{ width: "100%", height: "100%", objectFit: "cover" }} /></div>)}
                            </div>
                        }
                    </div>
                )}
            </div>
        </div>
    );
};