import logo from "./navLogo.png";
// ─── NAVBAR ───────────────────────────────────────────────────────────────────
export const Navbar = ({ session, onLogout, onOpenAuth, onOwnerDashboard, onPublicDashboard, activePage, cafeName }) => (
    <nav className="navbar">
        <div className="navbar-logo" onClick={onPublicDashboard} style={{ display: "flex", alignItems: "center" }}><img src={logo} alt="CaféHop" style={{ height: 44, width: "auto", objectFit: "contain", mixBlendMode: "multiply" }} /></div>
        <div className="navbar-right">
            {session ? (
                <>
                    {activePage !== "owner" && (
                        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                            <div className={`avatar ${session.role === "owner" ? "avatar-owner" : "avatar-user"}`}>{session.username?.[0]?.toUpperCase() || "U"}</div>
                            <span style={{ fontSize: 14, color: "var(--ink)", fontWeight: 500 }}>{session.username}</span>
                        </div>
                    )}
                    {session.role === "owner" && (
                        <button className="btn btn-nav"
                            style={{ background: activePage === "owner" ? "var(--bg)" : "var(--primary)", color: activePage === "owner" ? "var(--primary)" : "#fff", border: "none" }}
                            onClick={activePage === "owner" ? onPublicDashboard : onOwnerDashboard}>
                            {activePage === "owner" ? "← Browse Map" : (cafeName || session.username || "Dashboard") + " ↗"}
                        </button>
                    )}
                    <button className="btn btn-nav" style={{ background: "transparent", border: "1.5px solid #ddd", color: "var(--ink-soft)" }} onClick={onLogout}>Log Out</button>
                </>
            ) : (
                <>
                    <button className="btn btn-auth" style={{ background: "transparent", border: "1.5px solid var(--ink)", color: "var(--ink)" }} onClick={() => onOpenAuth("login")}>Log In</button>
                    <button className="btn btn-auth" style={{ background: "var(--primary)", border: "none", color: "#fff" }} onClick={() => onOpenAuth("signup")}>Sign Up</button>
                </>
            )}
        </div>
    </nav>
);