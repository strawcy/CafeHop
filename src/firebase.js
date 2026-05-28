// src/firebase.js
import { initializeApp } from "firebase/app";
import {
    getFirestore, collection, doc, getDoc, getDocs,
    setDoc, updateDoc, addDoc, deleteDoc, onSnapshot, serverTimestamp
} from "firebase/firestore";
import {
    getAuth, createUserWithEmailAndPassword,
    signInWithEmailAndPassword, signOut,
    sendPasswordResetEmail,
    GoogleAuthProvider, signInWithPopup
} from "firebase/auth";

// ─── FIREBASE CONFIG ──────────────────────────────────────────────────────────
const firebaseConfig = {
    apiKey: "AIzaSyCRODvu62ffY0VATGO69OnqBtQeW3ArO8I",
    authDomain: "cafehop-631d2.firebaseapp.com",
    projectId: "cafehop-631d2",
    storageBucket: "cafehop-631d2.firebasestorage.app",
    messagingSenderId: "74419385389",
    appId: "1:74419385389:web:34c3adc46e4e45dc93e4a4"
};

// ─── INITIALIZE ───────────────────────────────────────────────────────────────
const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);

// ─── AUTH ─────────────────────────────────────────────────────────────────────

export async function registerUser({ email, password, username, role, cafeName }) {
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    const uid = cred.user.uid;
    const userData = {
        uid, email,
        username: role === "owner" ? cafeName : username,
        role,
        createdAt: serverTimestamp(),
    };
    await setDoc(doc(db, "users", uid), userData);

    if (role === "owner") {
        await setDoc(doc(db, "cafes", uid), {
            name: cafeName, address: "", location: "", phone: "",
            hours: "", description: "", tags: [], priceRange: 2,
            rating: 0, reviews: 0, emoji: "🏪",
            coverImage: null, gallery: [], ownerId: uid,
            createdAt: serverTimestamp(),
        });
    }
    return { uid, ...userData };
}

export async function loginUser({ email, password }) {
    const cred = await signInWithEmailAndPassword(auth, email, password);
    const snap = await getDoc(doc(db, "users", cred.user.uid));
    if (!snap.exists()) throw new Error("User profile not found");
    return { uid: cred.user.uid, ...snap.data() };
}

export async function logoutUser() {
    await signOut(auth);
}

export async function sendPasswordReset(email) {
    await sendPasswordResetEmail(auth, email);
}

export async function signInWithGoogle() {
    const provider = new GoogleAuthProvider();
    const cred = await signInWithPopup(auth, provider);
    const uid = cred.user.uid;

    // Check if user profile already exists
    const snap = await getDoc(doc(db, "users", uid));
    if (snap.exists()) {
        return { uid, ...snap.data() };
    }

    // First-time Google sign-in — create a default "user" profile
    const userData = {
        uid,
        email: cred.user.email,
        username: cred.user.displayName || cred.user.email.split("@")[0],
        role: "user",
        createdAt: serverTimestamp(),
    };
    await setDoc(doc(db, "users", uid), userData);
    return { uid, ...userData };
}

// ─── CAFES ────────────────────────────────────────────────────────────────────

export async function getAllCafes() {
    const snap = await getDocs(collection(db, "cafes"));
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function getCafe(cafeId) {
    const snap = await getDoc(doc(db, "cafes", cafeId));
    return snap.exists() ? { id: snap.id, ...snap.data() } : null;
}

export async function updateCafeProfile(cafeId, data) {
    // setDoc with merge:true creates the doc if missing, or merges fields if it exists
    await setDoc(doc(db, "cafes", cafeId), { ...data, updatedAt: serverTimestamp() }, { merge: true });
}

// ─── MENU ─────────────────────────────────────────────────────────────────────

export async function getCafeMenu(cafeId) {
    const snap = await getDocs(collection(db, "cafes", cafeId, "menu"));
    return snap.docs.map((d) => ({
        id: d.id,
        ...d.data(),
        // Convert Firestore Timestamp to ISO string so it's safe to store in React state
        createdAt: d.data().createdAt?.toDate?.()?.toISOString() ?? null,
    }));
}

export async function addMenuItem(cafeId, item) {
    const ref = await addDoc(collection(db, "cafes", cafeId, "menu"), {
        ...item, createdAt: serverTimestamp(),
    });
    return ref.id;
}

export async function updateMenuItem(cafeId, itemId, data) {
    await updateDoc(doc(db, "cafes", cafeId, "menu", itemId), data);
}

export async function deleteMenuItem(cafeId, itemId) {
    await deleteDoc(doc(db, "cafes", cafeId, "menu", itemId));
}

// ─── REVIEWS ──────────────────────────────────────────────────────────────────

export async function getCafeReviews(cafeId) {
    const snap = await getDocs(collection(db, "cafes", cafeId, "reviews"));
    return snap.docs.map((d) => ({
        id: d.id,
        ...d.data(),
        // Convert Firestore Timestamp to ISO string so it's safe to store in React state
        createdAt: d.data().createdAt?.toDate?.()?.toISOString() ?? null,
    }));
}

export async function addReview(cafeId, review) {
    const ref = await addDoc(collection(db, "cafes", cafeId, "reviews"), {
        ...review, replied: false, replyText: "", hearts: 0, heartedBy: [],
        createdAt: serverTimestamp(),
    });
    // Recalculate average rating on the cafe doc
    const allReviews = await getDocs(collection(db, "cafes", cafeId, "reviews"));
    const ratings = allReviews.docs.map(d => d.data().rating || 0);
    const avg = ratings.length ? ratings.reduce((a, b) => a + b, 0) / ratings.length : 0;
    await setDoc(doc(db, "cafes", cafeId), {
        rating: parseFloat(avg.toFixed(1)),
        reviews: ratings.length,
        updatedAt: serverTimestamp(),
    }, { merge: true });
    return ref.id;
}

export async function replyToReview(cafeId, reviewId, replyText) {
    await updateDoc(doc(db, "cafes", cafeId, "reviews", reviewId), {
        replied: true, replyText,
    });
}

export async function heartReview(cafeId, reviewId, userId, currentHeartedBy = []) {
    const alreadyHearted = currentHeartedBy.includes(userId);
    const newHeartedBy = alreadyHearted
        ? currentHeartedBy.filter(id => id !== userId)
        : [...currentHeartedBy, userId];
    await updateDoc(doc(db, "cafes", cafeId, "reviews", reviewId), {
        hearts: newHeartedBy.length,
        heartedBy: newHeartedBy,
    });
    return { hearts: newHeartedBy.length, heartedBy: newHeartedBy };
}

// ─── REAL-TIME LISTENER ───────────────────────────────────────────────────────
// Calls onUpdate(cafes[]) whenever any cafe document changes.
// Returns an unsubscribe function — call it on component unmount.
export function subscribeToCafes(onUpdate) {
    return onSnapshot(collection(db, "cafes"), (snap) => {
        const cafes = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        onUpdate(cafes);
    });
}

// ─── DELETE CAFE ──────────────────────────────────────────────────────────────
// Deletes the root cafe document (menu/reviews subcollections are separate).
export async function deleteCafe(cafeId) {
    await deleteDoc(doc(db, "cafes", cafeId));
}

// ─── IMAGE HANDLING ───────────────────────────────────────────────────────────
// Firebase Storage requires a paid plan. Instead, images are compressed and
// stored as base64 strings in Firestore. Each image is compressed to ~150KB
// so a doc with 6 gallery photos stays well under Firestore's 1MB limit.

// Compress an image dataURL to a target max size using a canvas
export function compressImage(dataUrl, maxWidth = 900, quality = 0.72) {
    return new Promise((resolve, reject) => {
        if (!dataUrl || !dataUrl.startsWith("data:")) return resolve(dataUrl);
        const img = new Image();
        img.onload = () => {
            const scale = Math.min(1, maxWidth / img.width);
            const w = Math.round(img.width * scale);
            const h = Math.round(img.height * scale);
            const canvas = document.createElement("canvas");
            canvas.width = w;
            canvas.height = h;
            canvas.getContext("2d").drawImage(img, 0, 0, w, h);
            resolve(canvas.toDataURL("image/jpeg", quality));
        };
        img.onerror = () => reject(new Error("Failed to compress image"));
        img.src = dataUrl;
    });
}

// Save cover image (compressed) to Firestore
export async function updateCoverImage(cafeId, dataUrl) {
    const compressed = dataUrl ? await compressImage(dataUrl, 1200, 0.75) : null;
    await setDoc(doc(db, "cafes", cafeId), { coverImage: compressed, updatedAt: serverTimestamp() }, { merge: true });
    return compressed;
}

// Save gallery images (each compressed) to Firestore
export async function updateGallery(cafeId, images) {
    const compressed = await Promise.all(
        (images || []).map(img => img?.startsWith("data:") ? compressImage(img, 900, 0.72) : Promise.resolve(img))
    );
    const filtered = compressed.filter(Boolean);
    await setDoc(doc(db, "cafes", cafeId), { gallery: filtered, updatedAt: serverTimestamp() }, { merge: true });
    return filtered;
}
// ─── DELETE REVIEW ────────────────────────────────────────────────────────────
export async function deleteReview(cafeId, reviewId) {
    await deleteDoc(doc(db, "cafes", cafeId, "reviews", reviewId));
    // Recalculate rating after deletion
    const allReviews = await getDocs(collection(db, "cafes", cafeId, "reviews"));
    const ratings = allReviews.docs.map(d => d.data().rating || 0);
    const avg = ratings.length ? ratings.reduce((a, b) => a + b, 0) / ratings.length : 0;
    await setDoc(doc(db, "cafes", cafeId), {
        rating: parseFloat(avg.toFixed(1)),
        reviews: ratings.length,
        updatedAt: serverTimestamp(),
    }, { merge: true });
}