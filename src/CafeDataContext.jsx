import { useState, useEffect, useCallback, createContext, useContext } from "react";
import {
    getCafe, updateCafeProfile,
    updateCoverImage, updateGallery,
    getCafeMenu, addMenuItem, updateMenuItem, deleteMenuItem,
    getCafeReviews, replyToReview, addReview, heartReview,
    subscribeToCafes, deleteCafe,
} from "./firebase";

// ─── CAFE DATA CONTEXT ────────────────────────────────────────────────────────
// Single source of truth — synced from Firestore via real-time onSnapshot.
// Your firebase.js schema: cafes/{uid} (flat fields) + cafes/{uid}/menu + cafes/{uid}/reviews subcollections.
export const CafeDataContext = createContext(null);
export const useCafeData = () => useContext(CafeDataContext);

export function CafeDataProvider({ children }) {
    // store: { [cafeId]: { ...cafeDoc, menu: [], reviews: [] } }
    const [store, setStore] = useState({});
    const [loading, setLoading] = useState(true);

    // ── Real-time listener on the cafes collection ────────────────────────────
    // Fires immediately on mount and whenever any cafe doc changes.
    useEffect(() => {
        const unsub = subscribeToCafes(cafes => {
            setStore(prev => {
                const next = { ...prev };
                cafes.forEach(c => {
                    // c.reviews = count number from Firestore root doc
                    // preserve locally-loaded reviews array and menu — don't wipe on snapshot refresh
                    const prevEntry = prev[c.id];
                    const localReviews = prevEntry?.reviews;
                    // If we have a locally-loaded reviews array, recompute rating from it
                    // so Firestore snapshot doesn't overwrite our optimistic update
                    const liveRating = Array.isArray(localReviews) && localReviews.length
                        ? parseFloat((localReviews.reduce((s, r) => s + (r.rating || 0), 0) / localReviews.length).toFixed(1))
                        : c.rating || 0;
                    const liveCount = Array.isArray(localReviews)
                        ? localReviews.length
                        : (c.reviews ?? prevEntry?.reviewCount ?? 0);
                    next[c.id] = {
                        ...c,
                        menu: prevEntry?.menu ?? null,
                        reviews: localReviews ?? null,
                        rating: liveRating,
                        reviewCount: liveCount,
                    };
                });
                return next;
            });
            setLoading(false);
        });
        return () => unsub();
    }, []);

    // ── Load owner's full cafe (including menu subcollection) after login ─────
    const loadOwnerCafe = useCallback(async uid => {
        try {
            const [cafe, menu, reviews] = await Promise.all([
                getCafe(uid),
                getCafeMenu(uid),
                getCafeReviews(uid),
            ]);
            if (cafe) setStore(s => ({ ...s, [uid]: { ...cafe, menu, reviews } }));
        } catch (e) { console.error("loadOwnerCafe:", e); }
    }, []);

    // ── Load menu + reviews for a public cafe detail page ────────────────────
    const loadCafeDetails = useCallback(async id => {
        if (store[id]?.menu !== null) return; // already loaded
        try {
            const [menu, reviews] = await Promise.all([getCafeMenu(id), getCafeReviews(id)]);
            const liveRating = reviews.length
                ? parseFloat((reviews.reduce((s, r) => s + (r.rating || 0), 0) / reviews.length).toFixed(1))
                : (store[id]?.rating || 0);
            setStore(s => ({ ...s, [id]: { ...s[id], menu, reviews, rating: liveRating, reviewCount: reviews.length } }));
        } catch (e) { console.error("loadCafeDetails:", e); }
    }, [store]);

    const getCafeData = useCallback(id => store[id] || null, [store]);

    // All published cafes for the homepage — inject live rating + correct count
    const getAllCafesFromStore = useCallback(() =>
        Object.values(store)
            .filter(c => c.name)
            .map(c => {
                const reviewArr = Array.isArray(c.reviews) ? c.reviews : [];
                // Prefer Firestore reviewCount (always accurate); fall back to loaded array length
                // Prefer the loaded array length (always up-to-date after add/delete);
                // fall back to Firestore count field only when array hasn't been loaded yet
                const reviewCount = reviewArr.length > 0
                    ? reviewArr.length
                    : (c.reviewCount ?? c.reviews ?? 0);
                // Compute live rating from loaded array; else use Firestore rating field
                const liveRating = reviewArr.length
                    ? parseFloat((reviewArr.reduce((s, r) => s + (r.rating || 0), 0) / reviewArr.length).toFixed(1))
                    : (c.rating || 0);
                return { ...c, rating: liveRating, reviewCount };
            }),
        [store]);

    // ── Write helpers — optimistic local update + Firestore write ─────────────

    const saveProfile = useCallback(async (id, data) => {
        setStore(s => ({ ...s, [id]: { ...s[id], ...data } }));
        await updateCafeProfile(id, data);
    }, []);

    const saveCover = useCallback(async (id, dataUrl) => {
        setStore(s => ({ ...s, [id]: { ...s[id], coverImage: dataUrl } })); // optimistic preview
        const compressed = await updateCoverImage(id, dataUrl);             // compress + save to Firestore
        if (compressed) setStore(s => ({ ...s, [id]: { ...s[id], coverImage: compressed } }));
    }, []);

    const saveGalleryData = useCallback(async (id, imgs) => {
        setStore(s => ({ ...s, [id]: { ...s[id], gallery: imgs } }));       // optimistic preview
        const compressed = await updateGallery(id, imgs);                   // compress + save to Firestore
        if (compressed) setStore(s => ({ ...s, [id]: { ...s[id], gallery: compressed } }));
    }, []);

    // Menu uses subcollection — addMenuItem/deleteMenuItem/updateMenuItem
    const addMenuItemToStore = useCallback(async (cafeId, item) => {
        const newId = await addMenuItem(cafeId, item);
        const newItem = { ...item, id: newId };
        setStore(s => ({ ...s, [cafeId]: { ...s[cafeId], menu: [...(s[cafeId]?.menu || []), newItem] } }));
        return newItem;
    }, []);

    const updateMenuItemInStore = useCallback(async (cafeId, itemId, data) => {
        await updateMenuItem(cafeId, itemId, data);
        setStore(s => ({
            ...s,
            [cafeId]: { ...s[cafeId], menu: s[cafeId].menu.map(i => i.id === itemId ? { ...i, ...data } : i) }
        }));
    }, []);

    const removeMenuItemFromStore = useCallback(async (cafeId, itemId) => {
        await deleteMenuItem(cafeId, itemId);
        setStore(s => ({
            ...s,
            [cafeId]: { ...s[cafeId], menu: s[cafeId].menu.filter(i => i.id !== itemId) }
        }));
    }, []);

    // Reviews — subcollection, read-only for owners (reply only)
    const saveReplyInStore = useCallback(async (cafeId, reviewId, text) => {
        await replyToReview(cafeId, reviewId, text);
        setStore(s => ({
            ...s,
            [cafeId]: { ...s[cafeId], reviews: s[cafeId].reviews.map(r => r.id === reviewId ? { ...r, replied: true, replyText: text } : r) }
        }));
    }, []);

    const addReviewToStore = useCallback(async (cafeId, review) => {
        const newId = await addReview(cafeId, review);
        const newReview = { ...review, id: newId, replied: false, replyText: "", hearts: 0, heartedBy: [] };
        setStore(s => {
            const prevReviews = s[cafeId]?.reviews || [];
            const updatedReviews = [...prevReviews, newReview];
            const avg = updatedReviews.length
                ? updatedReviews.reduce((a, r) => a + (r.rating || 0), 0) / updatedReviews.length
                : 0;
            return {
                ...s,
                [cafeId]: {
                    ...s[cafeId],
                    reviews: updatedReviews,
                    rating: parseFloat(avg.toFixed(1)),
                    reviewCount: updatedReviews.length,
                }
            };
        });
        return newReview;
    }, []);

    const heartReviewInStore = useCallback(async (cafeId, reviewId, userId) => {
        const review = store[cafeId]?.reviews?.find(r => r.id === reviewId);
        if (!review) return;
        const result = await heartReview(cafeId, reviewId, userId, review.heartedBy || []);
        setStore(s => ({
            ...s,
            [cafeId]: {
                ...s[cafeId],
                reviews: s[cafeId].reviews.map(r => r.id === reviewId ? { ...r, ...result } : r)
            }
        }));
    }, [store]);

    const deleteCafeFromStore = useCallback(async id => {
        setStore(s => { const n = { ...s }; delete n[id]; return n; });
        await deleteCafe(id);
    }, []);

    return (
        <CafeDataContext.Provider value={{
            getCafeData, getAllCafesFromStore, loading,
            loadOwnerCafe, loadCafeDetails,
            saveProfile, saveCover, saveGalleryData,
            addMenuItemToStore, updateMenuItemInStore, removeMenuItemFromStore,
            saveReplyInStore, addReviewToStore, heartReviewInStore,
            deleteCafeFromStore,
        }}>
            {children}
        </CafeDataContext.Provider>
    );
}