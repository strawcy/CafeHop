import { useState, useCallback } from "react";
import { compressImage } from "./firebase";

// ─── HELPERS ──────────────────────────────────────────────────────────────────
export const isEmail = v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
export const saveSession = d => sessionStorage.setItem("cafehop_user", JSON.stringify(d));
export const getSession = () => { try { return JSON.parse(sessionStorage.getItem("cafehop_user") || "null"); } catch { return null; } };
export const clearSession = () => sessionStorage.removeItem("cafehop_user");

export const validatePassword = pw => {
    if (pw.length < 8) return "At least 8 characters required";
    if (!/[A-Z]/.test(pw)) return "Must include an uppercase letter";
    if (!/[0-9]/.test(pw)) return "Must include a number";
    if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(pw)) return "Must include a special character";
    return null;
};

export const readImageFile = file => new Promise((res, rej) => {
    if (!file) return res(null);
    if (!file.type.startsWith("image/")) return rej(new Error("Please select an image file"));
    if (file.size > 10 * 1024 * 1024) return rej(new Error("Image must be under 10 MB"));
    const r = new FileReader();
    r.onload = e => res(e.target.result);
    r.onerror = () => rej(new Error("Failed to read file"));
    r.readAsDataURL(file);
});

// Compress + read — used before saving to Firestore
export const readAndCompress = async (file, maxWidth = 900, quality = 0.72) => {
    const dataUrl = await readImageFile(file);
    if (!dataUrl) return null;
    return await compressImage(dataUrl, maxWidth, quality);
};

// Parse tags — DB stores as array OR comma string
export const parseTags = t => Array.isArray(t) ? t : (t ? t.split(",").map(x => x.trim()).filter(Boolean) : []);

export function useToast() {
    const [toast, setToast] = useState(null);
    const showToast = useCallback((message, type = "info") => {
        setToast({ message, type });
        setTimeout(() => setToast(null), 3000);
    }, []);
    return { toast, showToast };
}
