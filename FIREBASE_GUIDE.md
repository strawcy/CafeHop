# CaféHop — Firebase Integration Guide

## Files included
- `src/firebase.js`  — All Firebase functions (auth, database, storage)
- `firestore.rules`  — Security rules for your database

---

## Setup Checklist

### ✅ Step 1 — Create Firebase Project
1. Go to https://console.firebase.google.com
2. Click "Add project" → name it `cafehop`
3. Disable Google Analytics → "Create project"

### ✅ Step 2 — Enable Firestore
1. Sidebar → "Firestore Database" → "Create database"
2. Choose "Start in test mode"
3. Location: `asia-southeast1` (Philippines)

### ✅ Step 3 — Enable Authentication
1. Sidebar → "Authentication" → "Get started"
2. Enable "Email/Password"

### ✅ Step 4 — Enable Storage (for images)
1. Sidebar → "Storage" → "Get started"
2. Choose "Start in test mode"
3. Same location as Firestore

### ✅ Step 5 — Get your config
1. ⚙️ Project Settings → scroll down → click "</> Web"
2. Register app as `cafehop-web`
3. Copy the firebaseConfig values

### ✅ Step 6 — Paste config into src/firebase.js
Replace the placeholder values:
  apiKey: "YOUR_API_KEY"          → your actual key
  projectId: "YOUR_PROJECT_ID"   → e.g. "cafehop-12345"
  etc.

### ✅ Step 7 — Install Firebase
In PowerShell inside the cafehop folder:
  npm install firebase

### ✅ Step 8 — Apply Security Rules
1. Firebase Console → Firestore → Rules tab
2. Copy contents of firestore.rules
3. Paste and click "Publish"

---

## Database Structure

### Collections in Firestore:

**users** (one document per user)
  /users/{userId}
    - uid, email, username, role, createdAt

**cafes** (one document per cafe)
  /cafes/{cafeId}   ← cafeId = ownerId for easy security rules
    - name, address, location, phone, hours
    - description, tags, priceRange, rating, reviews
    - emoji, coverImage (URL), gallery (URL array)
    - ownerId, createdAt

  /cafes/{cafeId}/menu/{itemId}   ← subcollection
    - name, category, price, available, image (URL)

  /cafes/{cafeId}/reviews/{reviewId}   ← subcollection
    - userId, username, rating, comment
    - replied, replyText, createdAt

---

## How to use firebase.js in App.jsx

### Replace auth calls:
```js
import { registerUser, loginUser, logoutUser } from "./firebase";

// Sign up
const user = await registerUser({ email, password, username, role });

// Log in
const user = await loginUser({ email, password });

// Log out
await logoutUser();
```

### Replace cafe data calls:
```js
import { getAllCafes, getCafe, updateCafeProfile } from "./firebase";

// Load all cafes for homepage
const cafes = await getAllCafes();

// Load one cafe's details
const cafe = await getCafe(cafeId);

// Owner saves profile
await updateCafeProfile(cafeId, { name, address, phone, hours, description });
```

### Menu management (owner):
```js
import { getCafeMenu, addMenuItem, updateMenuItem, deleteMenuItem } from "./firebase";

const menu = await getCafeMenu(cafeId);
await addMenuItem(cafeId, { name, category, price, available: true });
await updateMenuItem(cafeId, itemId, { available: false });
await deleteMenuItem(cafeId, itemId);
```

### Upload images:
```js
import { uploadImage } from "./firebase";

// Upload cover photo (base64 from file input)
const url = await uploadImage(`cafes/${cafeId}/cover`, base64DataUrl);
await updateCafeProfile(cafeId, { coverImage: url });

// Upload menu item image
const url = await uploadImage(`cafes/${cafeId}/menu/${itemId}`, base64DataUrl);
```

---

## Need help wiring it up?
Tell me which part of the app you want to connect first:
- [ ] Login / Signup
- [ ] Cafe listing on homepage
- [ ] Owner profile editing
- [ ] Menu management
- [ ] Reviews
