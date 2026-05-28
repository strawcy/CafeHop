import { useState, useEffect } from "react";
import { logoutUser } from "./firebase";
import { clearSession, readAndCompress } from "./helpers";
import { useCafeData } from "./CafeDataContext";
import { Navbar } from "./Navbar";
import { FormInput, BtnPrimary, BtnOutline, Stars, ImageDropZone } from "./SharedUI";
import { DeleteAccountModal } from "./DeleteAccountModal";

// ─── OWNER DASHBOARD ──────────────────────────────────────────────────────────
// Matches your firebase.js schema:
// cafes/{uid}            → flat fields: name, city, province, location (derived), address, phone, openTime, closeTime, hours (derived), description, coverImage, gallery[]
// cafes/{uid}/menu       → subcollection of menu items
// cafes/{uid}/reviews    → subcollection of reviews

const PROFILE_FIELDS = [
    ["name", "Cafe Name"],
    ["city", "City", "text", "e.g. Imus, Makati, BGC"],
    ["province", "Province", "text", "e.g. Cavite, Metro Manila"],
    ["address", "Full Address"],
    ["phone", "Phone"],
    ["description", "Description", "textarea"],
];
const MENU_CATS = ["Coffee", "Tea", "Food", "Pastry", "Drinks"];
const DASH_TABS = [
    { id: "overview", label: "Overview", icon: "cafe_info.png" },
    { id: "menu", label: "Menu", icon: "cafe_menu.png" },
    { id: "reviews", label: "Reviews", icon: "cafe_ratings.png" },
    { id: "profile", label: "Profile", icon: "cafe_placeholder.png" }
];

const StatCard = ({ icon, label, value, sub, color = "var(--primary)" }) => (
    <div className="stat-card">
        <div style={{ fontSize: 26, marginBottom: 8 }}>{icon}</div>
        <div className="stat-value" style={{ color }}>{value}</div>
        <div style={{ fontSize: 13, fontWeight: 600, color: "var(--ink)", marginTop: 2 }}>{label}</div>
        {sub && <div style={{ fontSize: 11, color: "var(--ink-muted)", marginTop: 4 }}>{sub}</div>}
    </div>
);

// ─── REVIEWS PANEL ────────────────────────────────────────────────────────────
const ReviewsPanel = ({ reviews, avgRating, cafeId, showToast }) => {
    const { saveReplyInStore } = useCafeData();
    const [replyingTo, setReplyingTo] = useState(null);
    const [replyText, setReplyText] = useState("");
    const [savingReply, setSavingReply] = useState(false);

    const handleReply = async (reviewId) => {
        if (!replyText.trim()) return;
        setSavingReply(true);
        try {
            await saveReplyInStore(cafeId, reviewId, replyText.trim());
            setReplyingTo(null);
            setReplyText("");
            showToast("Reply posted!", "success");
        } catch (e) { showToast("Failed to post reply.", "error"); }
        finally { setSavingReply(false); }
    };

    return (
        <div>
            <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 20, flexWrap: "wrap" }}>
                <div className="section-title">Customer Reviews</div>
                {reviews.length > 0 && (
                    <div style={{ display: "flex", alignItems: "center", gap: 8, background: "var(--bg)", padding: "6px 14px", borderRadius: 20, border: "1px solid var(--border)" }}>
                        <span style={{ fontSize: 16, color: "#f59e0b" }}>★</span>
                        <span style={{ fontFamily: "'Playfair Display',serif", fontSize: 18, fontWeight: 700, color: "var(--primary)" }}>{avgRating}</span>
                        <span style={{ fontSize: 12, color: "var(--ink-muted)" }}>avg · {reviews.length} review{reviews.length !== 1 ? "s" : ""}</span>
                    </div>
                )}
            </div>
            {reviews.length === 0
                ? <div className="card" style={{ padding: "52px 24px", textAlign: "center" }}>
                    <img src="/cafe_ratings.png" style={{ width: 40, height: 40, marginBottom: 12 }} />
                    <div style={{ fontSize: 16, fontWeight: 600, color: "var(--ink-muted)", marginBottom: 8 }}>No reviews yet</div>
                    <div style={{ fontSize: 13, color: "var(--ink-muted)", maxWidth: 340, margin: "0 auto" }}>Reviews from customers will appear here once submitted.</div>
                </div>
                : <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                    {[...reviews].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).map(r => (
                        <div key={r.id} className="card" style={{ padding: "20px 24px", borderLeft: "4px solid var(--border)" }}>
                            <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 8, flexWrap: "wrap" }}>
                                <div style={{ width: 34, height: 34, borderRadius: "50%", background: "var(--primary)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14, fontWeight: 700, color: "#fff" }}>
                                    {(r.user || r.userName || "?")[0].toUpperCase()}
                                </div>
                                <span style={{ fontWeight: 700, fontSize: 14 }}>{r.user || r.userName}</span>
                                <Stars rating={r.rating} />
                                {/* Hearts count */}
                                {(r.hearts || 0) > 0 && (
                                    <span style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 12, color: "#f43f5e", fontWeight: 600, background: "#fff0f3", border: "1px solid #fecdd3", borderRadius: 20, padding: "2px 10px" }}>
                                        ❤️ {r.hearts}
                                    </span>
                                )}
                                <span style={{ marginLeft: "auto", fontSize: 11, color: "var(--ink-muted)" }}>{r.createdAt ? new Date(r.createdAt).toLocaleDateString("en-PH", { year: "numeric", month: "short", day: "numeric" }) : ""}</span>
                            </div>
                            <p style={{ fontSize: 14, color: "var(--ink-soft)", margin: "0 0 12px" }}>{r.comment || r.text}</p>

                            {/* Owner reply display */}
                            {r.replied && r.replyText && (
                                <div style={{ padding: "10px 14px", background: "var(--bg)", borderRadius: 10, borderLeft: "3px solid var(--primary)", marginBottom: 10 }}>
                                    <div style={{ fontSize: 11, fontWeight: 700, color: "var(--primary)", marginBottom: 4, textTransform: "uppercase", letterSpacing: .5 }}>Your Reply</div>
                                    <div style={{ fontSize: 13, color: "var(--ink-soft)" }}>{r.replyText}</div>
                                    <button onClick={() => { setReplyingTo(r.id); setReplyText(r.replyText); }} style={{ marginTop: 6, background: "none", border: "none", color: "var(--primary)", fontSize: 12, cursor: "pointer", fontWeight: 600, padding: 0 }}>Edit reply</button>
                                </div>
                            )}

                            {/* Reply form */}
                            {replyingTo === r.id ? (
                                <div style={{ marginTop: 8 }}>
                                    <textarea value={replyText} onChange={e => setReplyText(e.target.value)} placeholder="Write a reply to this review…" rows={2} className="form-input" style={{ resize: "vertical", marginBottom: 8 }} />
                                    <div style={{ display: "flex", gap: 8 }}>
                                        <button onClick={() => handleReply(r.id)} disabled={savingReply || !replyText.trim()} className="btn btn-sm" style={{ border: "none", background: "var(--primary)", color: "#fff", opacity: savingReply || !replyText.trim() ? 0.6 : 1 }}>
                                            {savingReply ? <><span className="spinner" />Saving…</> : "Post Reply"}
                                        </button>
                                        <button onClick={() => { setReplyingTo(null); setReplyText(""); }} className="btn btn-sm" style={{ border: "1.5px solid var(--border)", background: "transparent", color: "var(--ink-muted)" }}>Cancel</button>
                                    </div>
                                </div>
                            ) : (
                                !r.replied && (
                                    <button onClick={() => { setReplyingTo(r.id); setReplyText(""); }} style={{ background: "none", border: "none", color: "var(--primary)", fontSize: 12, cursor: "pointer", fontWeight: 600, padding: 0 }}>↩ Reply to review</button>
                                )
                            )}
                        </div>
                    ))}
                </div>
            }
        </div>
    );
};

export const OwnerDashboard = ({ session, onLogout, onOpenAuth, onPublicDashboard, showToast, onDeleteAccount }) => {
    const { getCafeData, saveProfile, saveCover, saveGalleryData, addMenuItemToStore, updateMenuItemInStore, removeMenuItemFromStore, deleteCafeFromStore, updateCafeProfileField } = useCafeData();

    const cafeId = session?.uid;
    const live = getCafeData(cafeId) || {};

    const [tab, setTab] = useState("overview");
    const [showAdd, setShowAdd] = useState(false);
    const [newItem, setNewItem] = useState({ name: "", category: "Coffee", price: "", image: null, available: true });
    const [editing, setEditing] = useState(false);
    const [localCover, setLocalCover] = useState(null);
    const [localProfile, setLocalProfile] = useState(null);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [deleteLoading, setDeleteLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [uploadingCover, setUploadingCover] = useState(false);
    const [uploadingGallery, setUploadingGallery] = useState(false);
    const [statusLoading, setStatusLoading] = useState(false);
    const [uploadingLogo, setUploadingLogo] = useState(false);

    // Sync local edits from Firestore when live data arrives
    useEffect(() => { if (live.coverImage !== undefined && localCover === null) setLocalCover(live.coverImage); }, [live.coverImage]);
    useEffect(() => { if (live.name && localProfile === null) setLocalProfile({ name: live.name, city: live.city || "", province: live.province || "", address: live.address || "", phone: live.phone || "", openTime: live.openTime || "08:00", closeTime: live.closeTime || "22:00", description: live.description || "" }); }, [live.name]);

    const activeMenu = live.menu ?? [];
    const activeReviews = live.reviews ?? [];
    const activeCover = localCover ?? live.coverImage ?? null;
    const activeProfile = localProfile ?? { name: live.name || session?.username || "", city: live.city || "", province: live.province || "", address: live.address || "", phone: live.phone || "", openTime: live.openTime || "08:00", closeTime: live.closeTime || "22:00", description: live.description || "" };

    // ── Handlers ─────────────────────────────────────────────────────────────

    const saveProfileData = async () => {
        if (!cafeId) { showToast("Session error — please log in again.", "error"); return; }
        setSaving(true);
        try {
            const location = [activeProfile.city, activeProfile.province].filter(Boolean).join(", ");
            const hours = activeProfile.openTime && activeProfile.closeTime
                ? `${activeProfile.openTime} – ${activeProfile.closeTime}` : "";
            // Strip openTime/closeTime from Firestore doc — store only derived hours
            const { openTime, closeTime, ...rest } = activeProfile;
            const data = { ...rest, location, hours, openTime, closeTime };
            await saveProfile(cafeId, data);
            // Upload cover to Storage if it changed
            if (localCover !== live.coverImage) {
                setUploadingCover(true);
                await saveCover(cafeId, localCover);
                setUploadingCover(false);
            }
            setEditing(false);
            showToast("Profile saved! 🏪", "success");
        } catch (e) {
            console.error("saveProfileData:", e);
            setUploadingCover(false);
            showToast(e?.message || "Save failed. Check console for details.", "error");
        }
        finally { setSaving(false); }
    };

    const addItem = async () => {
        if (!newItem.name || !newItem.price) { showToast("Fill in item name and price", "error"); return; }
        if (Number(newItem.price) < 0) { showToast("Price cannot be negative", "error"); return; }
        try {
            await addMenuItemToStore(cafeId, { name: newItem.name, category: newItem.category, price: Number(newItem.price), image: newItem.image || null, available: true });
            setNewItem({ name: "", category: "Coffee", price: "", image: null, available: true });
            setShowAdd(false);
            showToast("Menu item added! ☕", "success");
        } catch (e) { console.error("addItem error:", e); showToast(e?.message || "Failed to add item.", "error"); }
    };

    const toggleAvail = async (item) => {
        try { await updateMenuItemInStore(cafeId, item.id, { available: !item.available }); showToast("Updated!", "success"); }
        catch (e) { showToast("Update failed.", "error"); }
    };

    const removeItem = async id => {
        try { await removeMenuItemFromStore(cafeId, id); showToast("Removed", "info"); }
        catch (e) { showToast("Remove failed.", "error"); }
    };

    const addGalleryPhoto = async file => {
        if (!file) return;
        const gallery = live.gallery || [];
        if (gallery.length >= 6) { showToast("Max 6 gallery photos", "info"); return; }
        setUploadingGallery(true);
        try {
            const d = await readAndCompress(file, 900, 0.72);
            if (d) {
                await saveGalleryData(cafeId, [...gallery, d]);
                showToast("Photo added! ✅", "success");
            }
        } catch (e) {
            console.error("addGalleryPhoto:", e);
            showToast(e?.message || "Upload failed.", "error");
        } finally { setUploadingGallery(false); }
    };

    const removeGalleryPhoto = async idx => {
        const gallery = (live.gallery || []).filter((_, i) => i !== idx);
        await saveGalleryData(cafeId, gallery);
    };

    const setShopStatus = async (status) => {
        if (!cafeId) return;
        setStatusLoading(true);
        try {
            await saveProfile(cafeId, { shopStatus: status });
            showToast(
                status === "open" ? "Cafe is now Open 🟢" :
                    status === "closed" ? "Cafe is now Closed 🔴" :
                        "Status set to On Vacation 🌴", "success"
            );
        } catch (e) { showToast("Failed to update status.", "error"); }
        finally { setStatusLoading(false); }
    };

    const uploadLogo = async (file) => {
        if (!file || !cafeId) return;
        setUploadingLogo(true);
        try {
            const { readAndCompress } = await import("./helpers");
            const compressed = await readAndCompress(file, 400, 0.8);
            if (compressed) {
                await saveProfile(cafeId, { logoImage: compressed });
                showToast("Logo updated! 🏪", "success");
            }
        } catch (e) { showToast("Logo upload failed.", "error"); }
        finally { setUploadingLogo(false); }
    };

    const handleDeleteAccount = async () => {
        setDeleteLoading(true);
        try {
            await deleteCafeFromStore(cafeId);
            await logoutUser();
            clearSession();
            showToast("Your cafe has been deleted.", "info");
            setTimeout(onDeleteAccount, 800);
        } catch (e) { showToast("Something went wrong.", "error"); setDeleteLoading(false); }
    };

    // Derived stats
    const avgRating = activeReviews.length > 0 ? (activeReviews.reduce((s, r) => s + (r.rating || 0), 0) / activeReviews.length).toFixed(1) : "—";
    const shopStatus = live.shopStatus || "open";
    const STATUS_CONFIG = {
        open: { label: "Open", color: "var(--ok)", bg: "var(--ok-bg)", emoji: "🟢" },
        closed: { label: "Closed", color: "var(--danger)", bg: "var(--danger-bg)", emoji: "🔴" },
        vacation: { label: "On Vacation", color: "var(--warn)", bg: "var(--warn-bg)", emoji: "🌴" },
    };

    return (
        <div style={{ minHeight: "100vh", background: "var(--bg)" }}>
            <Navbar session={session} onLogout={onLogout} onOpenAuth={onOpenAuth} onOwnerDashboard={() => { }} onPublicDashboard={onPublicDashboard} activePage="owner" cafeName={live.name} />

            {/* Hero */}
            <div className="owner-hero">
                <div style={{ display: "flex", alignItems: "center", gap: 18, paddingBottom: 28 }}>
                    {/* Editable logo */}
                    <label style={{ position: "relative", cursor: "pointer", flexShrink: 0 }}>
                        <div style={{ width: 64, height: 64, background: "rgba(0,87,184,.15)", border: "2px solid rgba(200,169,126,.4)", borderRadius: 16, display: "flex", alignItems: "center", justifyContent: "center", fontSize: live.logoImage ? 0 : 30, overflow: "hidden", transition: "opacity .2s" }}>
                            {live.logoImage
                                ? <img src={live.logoImage} alt="logo" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                                : "🏪"}
                            {uploadingLogo && (
                                <div style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,.5)", display: "flex", alignItems: "center", justifyContent: "center", borderRadius: 14 }}>
                                    <span className="spinner" style={{ borderTopColor: "#fff", borderColor: "rgba(255,255,255,.3)" }} />
                                </div>
                            )}
                        </div>
                        {/* Camera badge */}
                        <div style={{ position: "absolute", bottom: -4, right: -4, width: 22, height: 22, background: "var(--primary)", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, border: "2px solid rgba(255,255,255,.2)" }}>📷</div>
                        <input type="file" accept="image/*" style={{ display: "none" }} onChange={e => { if (e.target.files[0]) uploadLogo(e.target.files[0]); e.target.value = ""; }} />
                    </label>
                    <div>
                        <div style={{ fontFamily: "'Playfair Display',serif", fontSize: 24, fontWeight: 700, color: "#fff" }}>
                            {live.name || <span style={{ opacity: 0.5, fontStyle: "italic" }}>Your Cafe Name</span>}
                        </div>
                        <div style={{ fontSize: 13, color: "rgba(255,255,255,.8)", marginTop: 2 }}>Owner Dashboard</div>
                    </div>
                </div>
                <div style={{ display: "flex", gap: 2 }}>
                    {DASH_TABS.map(t => (
                        <button key={t.id} onClick={() => setTab(t.id)} className="tab-btn"
                            style={{ background: tab === t.id ? "var(--surface)" : "transparent", color: tab === t.id ? "var(--primary)" : "rgba(255,255,255,.8)", fontWeight: tab === t.id ? 700 : 400, display: "flex", alignItems: "center", gap: 6 }}>
                            <img src={`/${t.icon}`} style={{ width: 16, height: 16, verticalAlign: "middle" }} />{t.label}
                        </button>
                    ))}
                </div>
            </div>

            <div style={{ padding: "28px 32px 48px" }}>

                {/* ── OVERVIEW ── */}
                {tab === "overview" && (
                    <div>
                        <div className="section-title" style={{ marginBottom: 20 }}>At a Glance</div>
                        <div style={{ display: "flex", gap: 16, flexWrap: "wrap", marginBottom: 24 }}>
                            <StatCard icon={<img src="/cafe_menu.png" style={{ width: 28, height: 28 }} />} label="Menu Items" value={activeMenu.length} sub={activeMenu.length > 0 ? `${activeMenu.filter(i => i.available !== false).length} available` : "Add items in Menu tab"} color="var(--ok)" />
                            <StatCard icon={<img src="/cafe_ratings.png" style={{ width: 28, height: 28 }} />} label="Avg Rating" value={avgRating} sub={activeReviews.length > 0 ? `${activeReviews.length} review${activeReviews.length !== 1 ? "s" : ""}` : "No reviews yet"} color="var(--accent)" />
                            <StatCard icon={STATUS_CONFIG[shopStatus].emoji} label="Shop Status" value={STATUS_CONFIG[shopStatus].label} sub="Change in Overview" color={STATUS_CONFIG[shopStatus].color} />
                        </div>

                        {!live.name && (
                            <div className="card" style={{ padding: "28px 24px", marginBottom: 24, border: "2px dashed var(--border)", textAlign: "center" }}>
                                <img src="/cafe_placeholder.png" style={{ width: 40, height: 40, marginBottom: 12 }} />
                                <div style={{ fontFamily: "'Playfair Display',serif", fontSize: 18, fontWeight: 700, color: "var(--ink)", marginBottom: 8 }}>Welcome! Let's set up your cafe</div>
                                <div style={{ fontSize: 14, color: "var(--ink-muted)", marginBottom: 20 }}>Fill in your profile and add menu items so customers can discover you.</div>
                                <div style={{ display: "flex", gap: 12, justifyContent: "center" }}>
                                    <button onClick={() => setTab("profile")} className="btn btn-sm" style={{ border: "none", background: "var(--primary)", color: "#fff" }}>🏪 Set Up Profile</button>
                                    <button onClick={() => setTab("menu")} className="btn btn-sm" style={{ border: "1.5px solid var(--primary)", background: "transparent", color: "var(--primary)" }}>🍽️ Add Menu Items</button>
                                </div>
                            </div>
                        )}

                        {/* Shop Status Picker */}
                        <div className="card" style={{ padding: 24, marginBottom: 24 }}>
                            <div className="section-title" style={{ fontSize: 16, marginBottom: 14 }}>Shop Status</div>
                            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                                {Object.entries(STATUS_CONFIG).map(([key, cfg]) => {
                                    const isActive = shopStatus === key;
                                    return (
                                        <button key={key} onClick={() => !statusLoading && setShopStatus(key)} disabled={statusLoading}
                                            style={{
                                                flex: 1, minWidth: 110, padding: "14px 12px", borderRadius: 12,
                                                border: isActive ? `2px solid ${cfg.color}` : "2px solid var(--border)",
                                                background: isActive ? cfg.bg : "var(--bg)",
                                                color: isActive ? cfg.color : "var(--ink-muted)",
                                                fontFamily: "'DM Sans',sans-serif", fontWeight: isActive ? 700 : 500,
                                                fontSize: 14, cursor: statusLoading ? "not-allowed" : "pointer",
                                                opacity: statusLoading && !isActive ? 0.5 : 1,
                                                transition: "all .18s", textAlign: "center",
                                            }}
                                            onMouseEnter={e => { if (!isActive && !statusLoading) { e.currentTarget.style.borderColor = cfg.color; e.currentTarget.style.background = cfg.bg; } }}
                                            onMouseLeave={e => { if (!isActive) { e.currentTarget.style.borderColor = "var(--border)"; e.currentTarget.style.background = "var(--bg)"; } }}>
                                            <div style={{ fontSize: 22, marginBottom: 4 }}>{cfg.emoji}</div>
                                            <div>{cfg.label}</div>
                                            {isActive && <div style={{ fontSize: 10, marginTop: 3, opacity: 0.7 }}>● Current</div>}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        <div className="card" style={{ padding: 24 }}>
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                                <div className="section-title" style={{ fontSize: 16 }}>Recent Reviews</div>
                                {activeReviews.length > 0 && <span onClick={() => setTab("reviews")} style={{ fontSize: 13, color: "var(--primary)", cursor: "pointer" }}>View all →</span>}
                            </div>
                            {activeReviews.length === 0
                                ? <div style={{ textAlign: "center", padding: "32px 0", color: "var(--ink-muted)" }}><img src="/cafe_ratings.png" style={{ width: 32, height: 32, marginBottom: 10 }} /><div style={{ fontSize: 14 }}>No reviews yet — they'll appear here once customers leave feedback.</div></div>
                                : activeReviews.slice(0, 3).map((r, i) => (
                                    <div key={r.id} style={{ padding: "12px 0", borderBottom: i < 2 ? "1px solid #f0ebe3" : "none", display: "flex", gap: 12 }}>
                                        <div style={{ width: 36, height: 36, background: "var(--border)", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14, fontWeight: 700, color: "var(--primary)" }}>{(r.user || r.userName || "?")[0]}</div>
                                        <div>
                                            <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 4 }}><span style={{ fontWeight: 600, fontSize: 13 }}>{r.user || r.userName}</span><Stars rating={r.rating} size={11} /></div>
                                            <div style={{ fontSize: 13, color: "var(--ink-soft)" }}>{r.comment || r.text}</div>
                                        </div>
                                    </div>
                                ))
                            }
                        </div>
                    </div>
                )}

                {/* ── MENU ── */}
                {tab === "menu" && (
                    <div>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
                            <div className="section-title">Menu Management</div>
                            <button onClick={() => setShowAdd(v => !v)} className="btn btn-sm" style={{ border: "none", background: showAdd ? "var(--ink)" : "var(--primary)", color: "#fff" }}>{showAdd ? "× Cancel" : "+ Add Item"}</button>
                        </div>

                        {showAdd && (
                            <div className="card fade-up" style={{ padding: 24, marginBottom: 20, border: "1.5px solid var(--border)" }}>
                                <div style={{ display: "grid", gridTemplateColumns: "120px 1fr", gap: 16, marginBottom: 12 }}>
                                    <ImageDropZone value={newItem.image} onChange={v => setNewItem(i => ({ ...i, image: v }))} onError={msg => showToast(msg, "error")} label="Item Photo" height={120} />
                                    <div>
                                        <FormInput placeholder="Item name" value={newItem.name} onChange={v => setNewItem(i => ({ ...i, name: v }))} />
                                        <FormInput type="number" placeholder="Price (₱)" value={newItem.price} min={0} onChange={v => { if (v === "" || Number(v) >= 0) setNewItem(i => ({ ...i, price: v })); }} />
                                    </div>
                                </div>
                                <select value={newItem.category} onChange={e => setNewItem(i => ({ ...i, category: e.target.value }))} className="form-input" style={{ marginBottom: 16 }}>
                                    {MENU_CATS.map(c => <option key={c}>{c}</option>)}
                                </select>
                                <div style={{ display: "flex", gap: 10 }}>
                                    <BtnPrimary onClick={addItem} style={{ marginTop: 0 }}>Add to Menu</BtnPrimary>
                                    <BtnOutline onClick={() => setShowAdd(false)} style={{ marginTop: 0 }}>Cancel</BtnOutline>
                                </div>
                            </div>
                        )}

                        <div className="card" style={{ overflow: "hidden" }}>
                            {activeMenu.length === 0
                                ? <div style={{ textAlign: "center", padding: "52px 24px", color: "var(--ink-muted)" }}><img src="/cafe_menu.png" style={{ width: 40, height: 40, marginBottom: 12 }} /><div style={{ fontSize: 15, fontWeight: 600, color: "var(--ink-muted)", marginBottom: 6 }}>Your menu is empty</div><div style={{ fontSize: 13 }}>Click "+ Add Item" to add your first menu item.</div></div>
                                : activeMenu.map((item, idx) => (
                                    <div key={item.id || idx} className="menu-row" style={{ borderBottom: idx < activeMenu.length - 1 ? "1px solid var(--bg)" : "none" }}>
                                        <div style={{ width: 44, height: 44, borderRadius: 8, overflow: "hidden", background: "var(--bg)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20 }}>
                                            {item.image ? <img src={item.image} alt={item.name} style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : <img src="/cafe_menu.png" style={{ width: "100%", height: "100%", objectFit: "cover" }} />}
                                        </div>
                                        <div style={{ fontWeight: 600, fontSize: 14, color: "var(--ink)" }}>{item.name}</div>
                                        <div style={{ fontSize: 12, color: "var(--ink-muted)" }}>{item.category}</div>
                                        <div style={{ fontSize: 14, fontWeight: 600, color: "var(--primary)" }}>₱{item.price}</div>
                                        <button onClick={() => toggleAvail(item)} style={{ padding: "5px 12px", borderRadius: 20, border: "none", background: item.available !== false ? "var(--ok-bg)" : "var(--danger-bg)", color: item.available !== false ? "var(--ok)" : "var(--danger)", fontSize: 12, fontWeight: 600, cursor: "pointer" }}>
                                            {item.available !== false ? "✓ Available" : "✗ Unavailable"}
                                        </button>
                                        <button onClick={() => removeItem(item.id)} style={{ padding: "5px 10px", borderRadius: 6, border: "1.5px solid #eee", background: "transparent", color: "var(--ink-muted)", fontSize: 12, cursor: "pointer" }}
                                            onMouseEnter={e => { e.currentTarget.style.borderColor = "var(--danger)"; e.currentTarget.style.color = "var(--danger)"; }}
                                            onMouseLeave={e => { e.currentTarget.style.borderColor = "var(--border)"; e.currentTarget.style.color = "var(--ink-muted)"; }}>Remove</button>
                                    </div>
                                ))
                            }
                        </div>
                    </div>
                )}

                {/* ── REVIEWS ── */}
                {tab === "reviews" && (
                    <ReviewsPanel reviews={activeReviews} avgRating={avgRating} cafeId={cafeId} showToast={showToast} />
                )}

                {/* ── PROFILE ── */}
                {tab === "profile" && (
                    <div>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
                            <div>
                                <div className="section-title">Cafe Profile</div>
                                {!live.name && <div style={{ fontSize: 12, color: "var(--warn)", marginTop: 4 }}>⚠️ Complete your profile so customers can find you</div>}
                            </div>
                            {editing
                                ? <div style={{ display: "flex", gap: 10 }}>
                                    <button onClick={saveProfileData} disabled={saving || uploadingCover || uploadingGallery} className="btn btn-sm" style={{ border: "none", background: "var(--primary)", color: "#fff", opacity: (saving || uploadingCover) ? 0.7 : 1 }}>
                                        {uploadingCover ? <><span className="spinner" />Uploading photo…</> : saving ? <><span className="spinner" />Saving…</> : "Save Changes"}
                                    </button>
                                    <button onClick={() => { setEditing(false); setLocalProfile(null); setLocalCover(null); }} className="btn btn-sm" style={{ border: "1.5px solid #ddd", background: "transparent", color: "var(--ink-soft)" }}>Cancel</button>
                                </div>
                                : <button onClick={() => setEditing(true)} className="btn btn-sm" style={{ border: "1.5px solid var(--ink)", background: "transparent", color: "var(--ink)" }}>✏️ Edit Profile</button>
                            }
                        </div>

                        <div className="card" style={{ padding: 28 }}>
                            {/* Cover photo */}
                            <div style={{ marginBottom: 24 }}>
                                <div className="label">Cover Photo {editing && <span style={{ fontWeight: 400, color: "var(--ink-muted)", textTransform: "none", fontSize: 11 }}>(saved when you click Save Changes)</span>}</div>
                                {editing
                                    ? <div style={{ position: "relative" }}>
                                        <ImageDropZone value={activeCover} onChange={v => setLocalCover(v)} onError={msg => showToast(msg, "error")} label="Upload Cover Photo" height={160} />
                                        {uploadingCover && <div style={{ position: "absolute", inset: 0, background: "rgba(255,255,255,.75)", display: "flex", alignItems: "center", justifyContent: "center", borderRadius: 10, fontSize: 13, color: "var(--primary)", fontWeight: 600, gap: 8 }}><span className="spinner" style={{ borderTopColor: "var(--primary)", borderColor: "rgba(139,69,19,.2)" }} />Compressing & saving…</div>}
                                    </div>
                                    : <div style={{ height: 160, borderRadius: 12, overflow: "hidden" }}>
                                        {activeCover
                                            ? <img src={activeCover} alt="cover" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                                            : <div style={{ height: "100%", background: "linear-gradient(135deg,var(--ink),var(--primary-dark))", display: "flex", alignItems: "center", justifyContent: "center" }}><img src="/cafe_placeholder.png" style={{ width: 48, height: 48 }} /></div>}
                                    </div>
                                }
                            </div>

                            {/* Text / textarea fields from PROFILE_FIELDS */}
                            {PROFILE_FIELDS.map(([key, label, type, hint]) => (
                                <div key={key} style={{ marginBottom: 18 }}>
                                    <div className="label">{label}</div>
                                    {editing
                                        ? type === "textarea"
                                            ? <textarea value={activeProfile[key] || ""} onChange={e => setLocalProfile(p => ({ ...p, [key]: e.target.value }))} rows={3} placeholder={hint || ""} className="form-input" style={{ resize: "vertical" }} />
                                            : <input value={activeProfile[key] || ""} onChange={e => setLocalProfile(p => ({ ...p, [key]: e.target.value }))} placeholder={hint || ""} className="form-input" />
                                        : <div style={{ fontSize: 14, color: "var(--ink)", padding: "10px 14px", background: "var(--bg)", borderRadius: 9 }}>
                                            {activeProfile[key] || <span style={{ color: "var(--ink-muted)" }}>Not set</span>}
                                        </div>
                                    }
                                </div>
                            ))}

                            {/* Operating Hours — time pickers */}
                            <div style={{ marginBottom: 18 }}>
                                <div className="label">Operating Hours</div>
                                {editing ? (
                                    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                                        <div style={{ flex: 1 }}>
                                            <div style={{ fontSize: 11, color: "var(--ink-muted)", marginBottom: 4 }}>Opens</div>
                                            <input type="time" value={activeProfile.openTime || "08:00"}
                                                onChange={e => setLocalProfile(p => ({ ...p, openTime: e.target.value }))}
                                                className="form-input" />
                                        </div>
                                        <div style={{ fontSize: 18, color: "var(--ink-muted)", marginTop: 20 }}>→</div>
                                        <div style={{ flex: 1 }}>
                                            <div style={{ fontSize: 11, color: "var(--ink-muted)", marginBottom: 4 }}>Closes</div>
                                            <input type="time" value={activeProfile.closeTime || "22:00"}
                                                onChange={e => setLocalProfile(p => ({ ...p, closeTime: e.target.value }))}
                                                className="form-input" />
                                        </div>
                                    </div>
                                ) : (
                                    <div style={{ fontSize: 14, color: "var(--ink)", padding: "10px 14px", background: "var(--bg)", borderRadius: 9 }}>
                                        {live.hours || <span style={{ color: "var(--ink-muted)" }}>Not set</span>}
                                    </div>
                                )}
                            </div>

                            {/* Gallery */}
                            <div>
                                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
                                    <div className="label">Gallery ({(live.gallery || []).length}/6)</div>
                                    {editing && (live.gallery || []).length < 6 && (
                                        <label style={{ fontSize: 12, color: uploadingGallery ? "var(--ink-muted)" : "var(--primary)", fontWeight: 600, cursor: uploadingGallery ? "not-allowed" : "pointer", display: "flex", alignItems: "center", gap: 4 }}>
                                            {uploadingGallery ? <><span className="spinner" style={{ borderTopColor: "var(--primary)", borderColor: "rgba(139,69,19,.3)" }} />Uploading…</> : "+ Add Photo"}
                                            <input type="file" accept="image/*" style={{ display: "none" }} disabled={uploadingGallery} onChange={e => { if (!uploadingGallery) addGalleryPhoto(e.target.files[0]); }} />
                                        </label>
                                    )}
                                </div>
                                <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 10 }}>
                                    {(live.gallery || []).map((img, idx) => (
                                        <div key={idx} style={{ aspectRatio: "4/3", borderRadius: 10, overflow: "hidden", position: "relative" }}>
                                            <img src={img} alt={`g-${idx}`} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                                            {editing && <button onClick={() => removeGalleryPhoto(idx)} style={{ position: "absolute", top: 6, right: 6, background: "rgba(0,0,0,.6)", border: "none", borderRadius: "50%", width: 24, height: 24, color: "#fff", fontSize: 12, cursor: "pointer" }}>×</button>}
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* Danger zone */}
                            <div className="danger-zone">
                                <div style={{ fontSize: 11, fontWeight: 700, color: "var(--danger)", textTransform: "uppercase", letterSpacing: .8, marginBottom: 10 }}>Danger Zone</div>
                                <div className="danger-row">
                                    <div>
                                        <div style={{ fontSize: 14, fontWeight: 600, color: "var(--ink)", marginBottom: 3 }}>Delete Cafe Account</div>
                                        <div style={{ fontSize: 12, color: "var(--ink-muted)", lineHeight: 1.5 }}>Permanently removes your listing, menu, and all data.</div>
                                    </div>
                                    <button onClick={() => setShowDeleteModal(true)} className="btn btn-sm"
                                        style={{ border: "2px solid var(--danger)", background: "transparent", color: "var(--danger)", marginLeft: 16, flexShrink: 0 }}
                                        onMouseEnter={e => { e.currentTarget.style.background = "var(--danger)"; e.currentTarget.style.color = "#fff"; }}
                                        onMouseLeave={e => { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = "var(--danger)"; }}>
                                        Delete Account
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {showDeleteModal && (
                <DeleteAccountModal cafeName={live.name} onConfirm={handleDeleteAccount} onCancel={() => setShowDeleteModal(false)} loading={deleteLoading} />
            )}
        </div>
    );
};