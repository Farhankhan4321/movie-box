# StreamVibe - Video Sharing Platform (Firebase Spark Plan Edition)

Welcome to **StreamVibe**, a high-performance, responsive video sharing platform built with React, Tailwind CSS, TypeScript, and powered entirely by the **Firebase Free Spark Plan**.

## 📁 Folder Structure

The application codebase is organized following a modern, modular design:
```text
├── firebase-blueprint.json    # Static Database Blueprint Configuration (IR)
├── firestore.rules            # Hardened Zero-Trust Firestore Security Rules
├── storage.rules              # Production-Ready Firebase Storage Access Rules
├── index.html                 # App root template with PWA and SEO metadata
├── package.json               # Package declarations and script entries
├── public/
│   ├── manifest.json          # PWA configurations
│   └── service-worker.js      # Offline asset cache manager
└── src/
    ├── App.tsx                # Main entry point and bottom tab navigation
    ├── firebase.ts            # Firebase SDK configuration and custom error logs
    ├── FirebaseContext.tsx    # Global React Auth context and real-time listeners
    ├── index.css              # Font definitions, scroll snap custom styles
    ├── types.ts               # Shared interfaces and models
    └── components/
        ├── Home.tsx           # Long video grid, search system and smart ads
        ├── Shorts.tsx         # Swipeable vertical shorts feed with comments drawer
        ├── AdminDashboard.tsx # Upload console, speed calculations and video list
        ├── AdsPage.tsx        # Active promotional campaigns and HTML sandbox
        ├── Profile.tsx        # Personal profile bookmarks, likes, watch history
        └── SkeletonLoader.tsx # Visual feedback placeholders
```

---

## 🔥 Step-by-Step Firebase Console Configuration Guide

To deploy this platform live to production under the Firebase Spark Plan (free-tier limits), complete these steps in your Firebase Console:

### Step 1: Create a Firebase Project
1. Visit the [Firebase Console](https://console.firebase.google.com/).
2. Click **Add Project** and give it a name (e.g., `StreamVibe Video Platform`).
3. Turn **Google Analytics** on/off as preferred, then click **Create Project**.

### Step 2: Enable Authentication
1. Navigate to **Build > Authentication** in the left sidebar, then click **Get Started**.
2. Click on the **Sign-in method** tab.
3. Enable the following providers:
   - **Google**: Click Google, toggle Enable, select your support email, and save.
   - **Anonymous**: Click Anonymous, toggle Enable, and save. (Essential for fast guest entries).

### Step 3: Enable Cloud Firestore Database
1. Navigate to **Build > Firestore Database** and click **Create Database**.
2. Select your preferred database location (e.g., `asia-southeast1` or `us-central`).
3. Start in **Production Mode**.
4. Once created, go to the **Rules** tab, paste the exact contents of the `firestore.rules` file from this project, and click **Publish**.

### Step 4: Enable Firebase Cloud Storage
1. Navigate to **Build > Storage** and click **Get Started**.
2. Choose **Start in production mode** and select your region.
3. Go to the **Rules** tab, paste the contents of the `storage.rules` file from this project, and click **Publish**.

### Step 5: Setup Firebase Hosting & SDK Config
1. Under **Project Overview**, click the **Web icon (</>)** to register a web app.
2. Provide a nickname, tick **Also set up Firebase Hosting**, and register.
3. Keep the generated `firebaseConfig` credentials. Our application loads these configurations dynamically from the automatically generated `firebase-applet-config.json` file inside your development folder!

---

## ⚡ Firestore Schema Blueprint Summary

We utilize optimized collection layouts to remain fully compatible with real-time listeners:

| Collection | Key Identifier | Crucial Fields |
| :--- | :--- | :--- |
| `videos` | `vid_[random_id]` | `title`, `description`, `url` (storage), `embedCode` (vimeo/yt), `videoType` ('long' or 'short'), `thumbnailUrl`, `likesCount`, `createdAt` (ServerTimestamp) |
| `ads` | `ad_[random_id]` | `htmlCode` (raw script), `creatorName`, `createdAt`, `ownerId` |
| `comments` | `com_[random_id]` | `videoId`, `userId`, `userName`, `userAvatar`, `text`, `createdAt` |
| `likes` | `{userId}_{videoId}` | `userId`, `videoId`, `createdAt` |
| `bookmarks` | `{userId}_{videoId}` | `userId`, `videoId`, `createdAt` |
| `history` | `{userId}_{videoId}` | `userId`, `videoId`, `watchedAt`, `progressSeconds`, `durationSeconds` |
| `admins` | `{userId}` | `email`, `authorizedAt` (created when enter password `87654321`) |

---

## 🛡️ Cyber Security & Performance Highlights

- **Zero-Trust Rules**: Strict map keys count matching and `.diff().affectedKeys()` ensure hackers cannot inject hidden parameters into videos.
- **Temporal Invariants**: All write operations require server timestamps (`request.time`) instead of trusting client dates.
- **XSS Protections**: Embed video URLs are programmatically sanitized to extract pure YouTube watch tokens instead of running raw malicious inline scripts.
- **Performance optimization**: Video streams utilize `uploadBytesResumable` tracking to display live upload progress metrics, upload speeds, and remaining timers.
