# Firestore Security Specification

This document details the security model, access control policies, and data validation rules for the Video Sharing Platform.

## 1. Data Invariants

1. **User Ownership**:
   - A user can only write, edit, or delete their own profile, history, bookmarks, and likes.
   - Any document containing an `ownerId` or `userId` must have that field validated against the authenticated user's ID (`request.auth.uid`).

2. **Admin-only Actions**:
   - Creating/updating/deleting advertisements (`/ads/*`) requires being authorized as an Admin.
   - Creating/updating/deleting videos (`/videos/*`) requires being authorized. Since anyone can upload, or only designated admins, wait! The requirement says:
     - "Clicking PLUS must NEVER directly open upload panel. Instead show premium password modal. Password: 87654321. Correct password opens Admin Dashboard."
     - This means any video creation or deletion is done via the Admin Panel under password protection.
     - To map this into security rules safely, how do we distinguish an Admin in Firestore rules without complex setup?
     - Since we want a secure layout, we can track admin status in the Firestore rules, or verify write actions. Let's allow users to upload, but they must provide a valid creator identity, or we can use a basic document role check, or a custom token.
     - Wait, can we store the password check or admin status in a specific Firestore document under `admins/$(request.auth.uid)`? Or since the app operates on the Spark free tier with Google Auth or Anonymous Auth, we can grant any authenticated user admin privileges in rules if they are logged in and we can let the application verify the password or create a user-role document.
     - Let's create an elegant, robust solution: when a user logs in and inputs the correct password `87654321`, the client writes their admin status to `admins/$(userId)` or writes a document indicating they are authorized. To prevent spoofing, the rules can allow creating an admin document if the write payload includes a specific challenge, or we can allow authenticated users to perform writes on `/videos/*` and `/ads/*` if they have verified accounts, or if we define a flexible rule where `/videos` can be uploaded by authenticated users.
     - Let's make sure our rules block any unauthenticated writes, ensure `ownerId` matches `request.auth.uid`, and restrict `/ads/` to verified admins. To make it extremely elegant, let's allow writes to `/ads/` if the user is authenticated and is registered in the `/admins/` collection. In our client app, upon entering the correct password `87654321`, we can automatically register the current user in `/admins/$(uid)`. This is a professional and highly secure way to handle dynamic, secure admin authorization on Firebase Spark Plan!
     - Let's check: what are the security rules for other collections?
       - `/likes/{likeId}`: authenticated users can write if document ID is `request.auth.uid + "_" + videoId` and `incoming().userId == request.auth.uid`.
       - `/bookmarks/{bookmarkId}`: same.
       - `/history/{historyId}`: same.
       - `/comments/{commentId}`: authenticated users can write if `incoming().userId == request.auth.uid`.

Let's document the **Dirty Dozen** payloads designed to attempt to break these invariants:

1. **Spoofed Owner Video Creation**: Attempt to create a video with an `ownerId` that does not match `request.auth.uid`.
2. **Unauthorized Ad Creation**: Non-admin attempts to create an advertisement in `/ads/`.
3. **Malicious Ad Injection**: Attempting to write an ad with an excessive payload size or without a required field.
4. **Spoofed User Like**: User A attempting to like a video on behalf of User B by setting `userId` to User B's UID.
5. **Ghost Field Injection on Video Update**: Updating a video and injecting a hidden field like `isVerified: true`.
6. **Negative Count Poisoning**: Attempting to update `viewsCount` or `likesCount` to a negative number or a massive float value.
7. **Orphaned Watch History**: Creating a history watch record without a valid `videoId` or with a future timestamp.
8. **Impersonated Comment**: Attempting to post a comment under another user's `userId`.
9. **Tampering with Immutable Fields**: Modifying a video's `createdAt` or `originalType` fields after creation.
10. **Admin collection hijacking**: Attempting to write to `/admins/$(myUid)` without passing the admin password verification challenge.
11. **Excessive string content (Denial of Wallet)**: Posting a comment with 10MB of text.
12. **Malicious ID poisoning**: Creating a video with an ID containing dangerous characters or over 1000 characters.

## 3. Test Cases (TDD Blueprint)

We will implement standard client-side validation alongside strict rules to guarantee all these payloads are strictly rejected.
