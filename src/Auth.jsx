import logo from "./logo.png";
import { useState } from "react";
import { registerUser, loginUser, sendPasswordReset, signInWithGoogle } from "./firebase";
import { isEmail, validatePassword, saveSession, useToast } from "./helpers";
import { FormInput, BtnPrimary, BtnOutline, Toast } from "./SharedUI";

// ─── GOOGLE SIGN-IN BUTTON ────────────────────────────────────────────────────
const GoogleBtn = ({ onClick, loading, children }) => (
    <button
        onClick={onClick}
        disabled={loading}
        style={{
            width: "100%", display: "flex", alignItems: "center", justifyContent: "center",
            gap: 10, padding: "11px 16px", borderRadius: 10,
            border: "1.5px solid var(--border)", background: "var(--bg)",
            fontFamily: "'DM Sans',sans-serif", fontSize: 14, fontWeight: 600,
            color: "var(--ink)", cursor: loading ? "not-allowed" : "pointer",
            opacity: loading ? 0.6 : 1, transition: "all .2s", marginBottom: 4,
        }}
        onMouseEnter={e => { if (!loading) { e.currentTarget.style.borderColor = "var(--primary)"; e.currentTarget.style.background = "var(--primary-light)"; } }}
        onMouseLeave={e => { e.currentTarget.style.borderColor = "var(--border)"; e.currentTarget.style.background = "var(--bg)"; }}
    >
        <svg width="18" height="18" viewBox="0 0 18 18" xmlns="http://www.w3.org/2000/svg">
            <path d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844c-.209 1.125-.843 2.078-1.796 2.717v2.258h2.908c1.702-1.567 2.684-3.875 2.684-6.615z" fill="#4285F4" />
            <path d="M9 18c2.43 0 4.467-.806 5.956-2.184l-2.908-2.258c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18z" fill="#34A853" />
            <path d="M3.964 10.707A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.707V4.961H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.039l3.007-2.332z" fill="#FBBC05" />
            <path d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.961L3.964 7.293C4.672 5.163 6.656 3.58 9 3.58z" fill="#EA4335" />
        </svg>
        {children}
    </button>
);

const OrDivider = () => (
    <div style={{ display: "flex", alignItems: "center", gap: 10, margin: "14px 0", color: "var(--ink-muted)", fontSize: 12 }}>
        <div style={{ flex: 1, height: 1, background: "var(--border)" }} />
        <span>or</span>
        <div style={{ flex: 1, height: 1, background: "var(--border)" }} />
    </div>
);

// ─── AUTH ─────────────────────────────────────────────────────────────────────
export function useSignupForm(role) {
    const isOwner = role === "owner";
    const [fields, setFields] = useState({ name: "", email: "", password: "", confirm: "" });
    const [errors, setErrors] = useState({});
    const [loading, setLoading] = useState(false);
    const set = k => v => setFields(f => ({ ...f, [k]: v }));
    const clearErr = k => setErrors(e => ({ ...e, [k]: "" }));
    const validate = () => {
        const errs = {};
        if (!fields.name.trim()) errs.name = isOwner ? "Cafe name is required" : "Username is required";
        if (!isEmail(fields.email)) errs.email = "Valid email is required";
        const pwErr = validatePassword(fields.password);
        if (pwErr) errs.password = pwErr;
        if (fields.password !== fields.confirm) errs.confirm = "Passwords do not match";
        setErrors(errs);
        return !Object.keys(errs).length;
    };
    return { fields, errors, loading, setLoading, set, clearErr, validate };
}

export const AuthCard = ({ avatar, title, subtitle, children }) => (
    <div className="auth-card fade-up">
        <div style={{ display: "flex", alignItems: "center", gap: 18, marginBottom: 28 }}>
            <div className="auth-avatar" style={{ background: typeof avatar !== "string" ? "transparent" : undefined, border: typeof avatar !== "string" ? "none" : undefined }}>{avatar}</div>
            <div>
                <div style={{ fontFamily: "'Playfair Display',serif", fontSize: 26, fontWeight: 700, color: "var(--ink)" }}>{title}</div>
                {subtitle && <div style={{ fontSize: 13, color: "var(--ink-muted)", marginTop: 2 }}>{subtitle}</div>}
            </div>
        </div>
        {children}
    </div>
);

export const SignupScreen = ({ role, onBack, onLogin, onSuccess, showToast }) => {
    const isOwner = role === "owner";
    const { fields, errors, loading, setLoading, set, clearErr, validate } = useSignupForm(role);
    const [googleLoading, setGoogleLoading] = useState(false);

    const handleSubmit = async () => {
        if (!validate()) return;
        setLoading(true);
        try {
            const user = await registerUser({
                email: fields.email, password: fields.password,
                username: fields.name, cafeName: fields.name, role,
            });
            saveSession({ uid: user.uid, username: user.username, email: user.email, role });
            showToast(isOwner ? "Cafe registered! Welcome 🏪" : "Welcome to CaféHop! ☕", "success");
            setTimeout(onSuccess, 800);
        } catch (e) { showToast(e.message, "error"); }
        finally { setLoading(false); }
    };

    const handleGoogle = async () => {
        setGoogleLoading(true);
        try {
            const user = await signInWithGoogle();
            saveSession({ uid: user.uid, username: user.username, email: user.email, role: user.role });
            showToast("Welcome to CaféHop! ☕", "success");
            setTimeout(onSuccess, 800);
        } catch (e) { showToast(e.message, "error"); }
        finally { setGoogleLoading(false); }
    };

    return (
            <AuthCard avatar={<img src={isOwner ? "/cafe_placeholder.png" : "/cafe_usericon.png"} alt="" style={{ width: 90, height: 90, objectFit: "contain", mixBlendMode: "multiply" }} />} title={isOwner ? "Register Cafe" : "Create Account"} subtitle={isOwner ? "Set up your cafe profile" : "Sign up as a Coffee Lover"}>
            {!isOwner && (
                <>
                    <GoogleBtn onClick={handleGoogle} loading={googleLoading}>Continue with Google</GoogleBtn>
                    <OrDivider />
                </>
            )}
            <FormInput placeholder={isOwner ? "Cafe Name" : "Username"} value={fields.name} onChange={v => { set("name")(v); clearErr("name"); }} error={errors.name} />
            <FormInput type="email" placeholder="Email" value={fields.email} onChange={v => { set("email")(v); clearErr("email"); }} error={errors.email} />
            <FormInput type="password" placeholder="Password" value={fields.password} onChange={v => { set("password")(v); clearErr("password"); }} error={errors.password}
                hint="8+ characters · uppercase · number · special character (!@#$%^&*)" />
            <FormInput type="password" placeholder="Confirm Password" value={fields.confirm} onChange={v => { set("confirm")(v); clearErr("confirm"); }} error={errors.confirm} />
            <BtnPrimary onClick={handleSubmit} loading={loading}>{isOwner ? "Register Cafe" : "Sign Up"}</BtnPrimary>
            <div style={{ display: "flex", justifyContent: "center", gap: 8, marginTop: 18, fontSize: 13, color: "var(--ink-soft)" }}>
                <span>Have an account? <span onClick={onLogin} style={{ color: "var(--primary)", fontWeight: 600, cursor: "pointer" }}>Log In</span></span>
                <span style={{ color: "var(--border)" }}>·</span>
                <span onClick={onBack} style={{ color: "var(--primary)", fontWeight: 600, cursor: "pointer" }}>← Back</span>
            </div>
        </AuthCard>
    );
};

export const RoleScreen = ({ onSelect, onLogin }) => (
    <div className="auth-card fade-up" style={{ maxWidth: 400, textAlign: "center", padding: "44px 36px" }}>
        <div style={{ fontFamily: "'Playfair Display',serif", fontSize: 30, fontWeight: 700, color: "var(--ink)", marginBottom: 8 }}>Join CaféHop</div>
        <div style={{ fontSize: 14, color: "var(--ink-muted)", marginBottom: 24 }}>Who are you joining as?</div>
        {[{ role: "owner", emoji: "/cafe_placeholder.png", label: "Cafe Owner", sub: "Manage your cafe listing." },
        { role: "user", emoji: "/cafe_usericon.png", label: "Coffee Lover", sub: "Discover cafes near you!" }].map(({ role, emoji, label, sub }) => (
            <button key={role} onClick={() => onSelect(role)}
                style={{ width: "100%", padding: "10px 25px", borderRadius: 12, background: "var(--bg)", border: "1.5px solid transparent", fontFamily: "'DM Sans',sans-serif", color: "var(--ink)", cursor: "pointer", marginBottom: 12, display: "flex", alignItems: "center", gap: 14, textAlign: "left", transition: "all .2s" }}
                onMouseEnter={e => { e.currentTarget.style.borderColor = "var(--primary)"; e.currentTarget.style.background = "var(--primary-light)"; }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = "transparent"; e.currentTarget.style.background = "var(--bg)"; }}>
                <img src={emoji} style={{ width: 50, height: 50 }} />
                <div><div style={{ fontWeight: 700, fontSize: 15 }}>{label}</div><div style={{ fontSize: 12, color: "var(--ink-muted)", marginTop: 2 }}>{sub}</div></div>
                <span style={{ marginLeft: "auto", color: "var(--ink-muted)", fontSize: 18 }}>›</span>
            </button>
        ))}
        <div style={{ marginTop: 16, fontSize: 13, color: "var(--ink-soft)" }}>Already have an account? <span onClick={onLogin} style={{ color: "var(--primary)", fontWeight: 600, cursor: "pointer", textDecoration: "underline" }}>Log In</span></div>
    </div>
);

export const LoginScreen = ({ onSignup, onForgot, onSuccess, showToast }) => {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [errors, setErrors] = useState({});
    const [loading, setLoading] = useState(false);
    const [googleLoading, setGoogleLoading] = useState(false);

    const handleSubmit = async () => {
        const errs = {};
        if (!isEmail(email)) errs.email = "Valid email is required";
        if (!password) errs.password = "Password is required";
        setErrors(errs);
        if (Object.keys(errs).length) return;
        setLoading(true);
        try {
            const user = await loginUser({ email, password });
            saveSession({ uid: user.uid, username: user.username, email: user.email, role: user.role });
            showToast("Welcome back! ☕", "success");
            setTimeout(onSuccess, 800);
        } catch (e) { showToast(e.message, "error"); }
        finally { setLoading(false); }
    };

    const handleGoogle = async () => {
        setGoogleLoading(true);
        try {
            const user = await signInWithGoogle();
            saveSession({ uid: user.uid, username: user.username, email: user.email, role: user.role });
            showToast("Welcome back! ☕", "success");
            setTimeout(onSuccess, 800);
        } catch (e) { showToast(e.message, "error"); }
        finally { setGoogleLoading(false); }
    };

    return (
        <AuthCard avatar={<img src={logo} alt="CaféHop" style={{ width: 100, height: 100, objectFit: "contain", mixBlendMode: "multiply" }} />} title="Welcome back" subtitle="Log in to your account">
            <GoogleBtn onClick={handleGoogle} loading={googleLoading}>Continue with Google</GoogleBtn>
            <OrDivider />
            <FormInput type="email" placeholder="Email" value={email} onChange={v => { setEmail(v); setErrors(e => ({ ...e, email: "" })); }} error={errors.email} />
            <FormInput type="password" placeholder="Password" value={password} onChange={v => { setPassword(v); setErrors(e => ({ ...e, password: "" })); }} error={errors.password} />
            <div style={{ textAlign: "right", marginTop: -8, marginBottom: 12 }}>
                <span onClick={onForgot} style={{ fontSize: 12, color: "var(--primary)", fontWeight: 600, cursor: "pointer" }}>Forgot password?</span>
            </div>
            <div style={{ fontSize: 12, color: "var(--ink-muted)", marginBottom: 8, padding: "8px 12px", background: "var(--bg)", borderRadius: 8 }}>🔐 Your account type is automatically detected from your profile.</div>
            <BtnPrimary onClick={handleSubmit} loading={loading}>Log In</BtnPrimary>
            <div style={{ textAlign: "center", marginTop: 18, fontSize: 13, color: "var(--ink-soft)" }}>Don't have an account? <span onClick={onSignup} style={{ color: "var(--primary)", fontWeight: 600, cursor: "pointer" }}>Sign Up</span></div>
        </AuthCard>
    );
};

export const ForgotPasswordScreen = ({ onBack, showToast }) => {
    const [email, setEmail] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const [sent, setSent] = useState(false);

    const handleSubmit = async () => {
        if (!isEmail(email)) { setError("Please enter a valid email address"); return; }
        setLoading(true);
        try {
            await sendPasswordReset(email);
            setSent(true);
            showToast("Reset email sent! Check your inbox 📬", "success");
        } catch (e) { showToast(e.message, "error"); }
        finally { setLoading(false); }
    };

    return (
        <AuthCard avatar="🔑" title="Reset Password" subtitle="We'll email you a reset link">
            {sent ? (
                <div style={{ textAlign: "center", padding: "12px 0" }}>
                    <div style={{ fontSize: 40, marginBottom: 12 }}>📬</div>
                    <div style={{ fontSize: 15, fontWeight: 600, color: "var(--ink)", marginBottom: 6 }}>Check your email</div>
                    <div style={{ fontSize: 13, color: "var(--ink-muted)", marginBottom: 20 }}>A password reset link was sent to <strong>{email}</strong>.</div>
                    <span onClick={onBack} style={{ fontSize: 13, color: "var(--primary)", fontWeight: 600, cursor: "pointer" }}>← Back to Log In</span>
                </div>
            ) : (
                <>
                    <FormInput type="email" placeholder="Your account email" value={email}
                        onChange={v => { setEmail(v); setError(""); }} error={error} />
                    <BtnPrimary onClick={handleSubmit} loading={loading}>Send Reset Link</BtnPrimary>
                    <div style={{ textAlign: "center", marginTop: 16, fontSize: 13 }}>
                        <span onClick={onBack} style={{ color: "var(--primary)", fontWeight: 600, cursor: "pointer" }}>← Back to Log In</span>
                    </div>
                </>
            )}
        </AuthCard>
    );
};

export const AuthPage = ({ initialScreen = "role", onAuthSuccess }) => {
    const [screen, setScreen] = useState(initialScreen);
    const [signupRole, setSignupRole] = useState("user");
    const { toast, showToast } = useToast();
    return (
        <div className="auth-wrap">
           
            {screen === "role" && <RoleScreen onSelect={r => { setSignupRole(r); setScreen("signup"); }} onLogin={() => setScreen("login")} />}
            {screen === "signup" && <SignupScreen role={signupRole} onBack={() => setScreen("role")} onLogin={() => setScreen("login")} onSuccess={onAuthSuccess} showToast={showToast} />}
            {screen === "login" && <LoginScreen onSignup={() => setScreen("role")} onForgot={() => setScreen("forgot")} onSuccess={onAuthSuccess} showToast={showToast} />}
            {screen === "forgot" && <ForgotPasswordScreen onBack={() => setScreen("login")} showToast={showToast} />}
            <Toast toast={toast} />
        </div>
    );
};