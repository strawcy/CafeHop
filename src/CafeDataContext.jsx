import { useState, useEffect, useCallback, useRef, createContext, useContext } from "react";
import {
    getCafe, updateCafeProfile,
    updateCoverImage, updateGallery,
    getCafeMenu, addMenuItem, updateMenuItem, deleteMenuItem,
    getCafeReviews, replyToReview, addReview, heartReview,
    subscribeToCafes, deleteCafe, deleteReview,
} from "./firebase";

// ─── CAFE DATA CONTEXT ────────────────────────────────────────────────────────
export const CafeDataContext = createContext(null);
export const useCafeData = () => useContext(CafeDataContext);

export function CafeDataProvider({ children }) {
    const [store, setStore] = useState({});
    const [loading, setLoading] = useState(true);

    // ── Real-time listener on the cafes collection ────────────────────────────
    useEffect(() => {
        const unsub = subscribeToCafes(cafes => {
            setStore(prev => {
                const next = { ...prev };
                cafes.forEach(c => {
                    const prevEntry = prev[c.id];
                    const localReviews = prevEntry?.reviews;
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

    // ── Load owner's full cafe after login ────────────────────────────────────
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
    const loadedCafes = useRef(new Set());
    const loadCafeDetails = useCallback(async id => {
        if (loadedCafes.current.has(id)) return;
        loadedCafes.current.add(id);
        try {
            const [menu, reviews] = await Promise.all([getCafeMenu(id), getCafeReviews(id)]);
            const liveRating = reviews.length
                ? parseFloat((reviews.reduce((s, r) => s + (r.rating || 0), 0) / reviews.length).toFixed(1))
                : (store[id]?.rating || 0);
            setStore(s => ({ ...s, [id]: { ...s[id], menu, reviews, rating: liveRating, reviewCount: reviews.length } }));
        } catch (e) { console.error("loadCafeDetails:", e); loadedCafes.current.delete(id); }
    }, [store]);

    const getCafeData = useCallback(id => store[id] || null, [store]);

    const getAllCafesFromStore = useCallback(() =>
        Object.values(store)
            .filter(c => c.name)
            .map(c => {
                const reviewArr = Array.isArray(c.reviews) ? c.reviews : [];
                const reviewCount = reviewArr.length > 0
                    ? reviewArr.length
                    : (c.reviewCount ?? c.reviews ?? 0);
                const liveRating = reviewArr.length
                    ? parseFloat((reviewArr.reduce((s, r) => s + (r.rating || 0), 0) / reviewArr.length).toFixed(1))
                    : (c.rating || 0);
                return { ...c, rating: liveRating, reviewCount };
            }),
        [store]);

    // ── Write helpers ─────────────────────────────────────────────────────────

    const saveProfile = useCallback(async (id, data) => {
        setStore(s => ({ ...s, [id]: { ...s[id], ...data } }));
        await updateCafeProfile(id, data);
    }, []);

    const saveCover = useCallback(async (id, dataUrl) => {
        setStore(s => ({ ...s, [id]: { ...s[id], coverImage: dataUrl } }));
        const compressed = await updateCoverImage(id, dataUrl);
        if (compressed) setStore(s => ({ ...s, [id]: { ...s[id], coverImage: compressed } }));
    }, []);

    const saveGalleryData = useCallback(async (id, imgs) => {
        setStore(s => ({ ...s, [id]: { ...s[id], gallery: imgs } }));
        const compressed = await updateGallery(id, imgs);
        if (compressed) setStore(s => ({ ...s, [id]: { ...s[id], gallery: compressed } }));
    }, []);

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

    // ── Delete a review — optimistic update first, then Firestore ────────────
    const deleteReviewFromStore = useCallback(async (cafeId, reviewId) => {
        // Update UI instantly
        loadedCafes.current.delete(cafeId);
        setStore(s => {
            const updatedReviews = (s[cafeId]?.reviews || []).filter(r => r.id !== reviewId);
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
        // Then persist to Firestore
        await deleteReview(cafeId, reviewId);
    }, []);

    return (
        <CafeDataContext.Provider value={{
            getCafeData, getAllCafesFromStore, loading,
            loadOwnerCafe, loadCafeDetails,
            saveProfile, saveCover, saveGalleryData,
            addMenuItemToStore, updateMenuItemInStore, removeMenuItemFromStore,
            saveReplyInStore, addReviewToStore, heartReviewInStore,
            deleteCafeFromStore, deleteReviewFromStore,
        }}>
            {children}
        </CafeDataContext.Provider>
    );
}