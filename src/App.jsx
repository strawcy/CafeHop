import { useState, useEffect } from "react";
import { logoutUser } from "./firebase";
import { injectStyles } from "./styles";
import { getSession, clearSession, useToast } from "./helpers";
import { CafeDataProvider, useCafeData } from "./CafeDataContext";
import { Toast } from "./SharedUI";
import { AuthPage } from "./Auth";
import { Dashboard } from "./PublicDashboard";
import { CafeDetailPage } from "./CafeDetailPage";
import { OwnerDashboard } from "./OwnerDashboard";

// ─── ROOT ─────────────────────────────────────────────────────────────────────
function AppInner() {
    useEffect(() => { injectStyles(); }, []);
    const [page, setPage] = useState("dashboard");
    const [authScreen, setAuthScreen] = useState("role");
    const [session, setSession] = useState(getSession());
    const [selectedCafe, setSelectedCafe] = useState(null);
    const { toast, showToast } = useToast();
    const { loadOwnerCafe } = useCafeData();

    // On load: if owner session exists, fetch their full cafe from Firestore
    useEffect(() => {
        if (session?.role === "owner" && session?.uid) loadOwnerCafe(session.uid);
    }, []);

    const handleAuthSuccess = () => {
        const s = getSession();
        setSession(s);
        if (s?.role === "owner" && s?.uid) loadOwnerCafe(s.uid);
        setPage(s?.role === "owner" ? "owner" : "dashboard");
        showToast(s?.role === "owner" ? "Welcome, Cafe Owner! 🏪" : "You're in! ☕", "success");
    };

    const handleLogout = async () => {
        await logoutUser();
        clearSession(); setSession(null); setPage("dashboard"); setSelectedCafe(null);
        showToast("Logged out. See you soon!", "info");
    };

    const handleDeleteAccount = () => { clearSession(); setSession(null); setSelectedCafe(null); setPage("dashboard"); };
    const openAuth = type => { setAuthScreen(type === "login" ? "login" : "role"); setPage("auth"); };

    return (
        <>
            {page === "auth" && <AuthPage initialScreen={authScreen} onAuthSuccess={handleAuthSuccess} />}
            {page === "dashboard" && <Dashboard session={session} onLogout={handleLogout} onOpenAuth={openAuth} onOwnerDashboard={() => setPage("owner")} onCafeSelect={cafe => { setSelectedCafe(cafe); setPage("cafe"); }} />}
            {page === "cafe" && selectedCafe && <CafeDetailPage cafe={selectedCafe} session={session} onBack={() => setPage("dashboard")} onLogout={handleLogout} onOpenAuth={openAuth} onOwnerDashboard={() => setPage("owner")} />}
            {page === "owner" && <OwnerDashboard session={session} onLogout={handleLogout} onOpenAuth={openAuth} onPublicDashboard={() => setPage("dashboard")} showToast={showToast} onDeleteAccount={handleDeleteAccount} />}
            <Toast toast={toast} />
        </>
    );
}

export default function App() {
    return (
        <CafeDataProvider>
            <AppInner />
        </CafeDataProvider>
    );
}
