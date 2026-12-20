# ArabTube (عربتوب) Security Specification

## 1. Data Invariants
1. **PII Isolation**: User email addresses are stored exclusively inside `/users/{userId}` where `read` and `write` require `isOwner(userId)`. Public collections (`/channels`, `/videos`, `/videos/{videoId}/comments`) contain zero email/phone/address fields.
2. **Identity Integrity**: Every document created inside `/videos`, `/channels`, `/comments`, and user subcollections enforces `ownerId == request.auth.uid` (or `userId == request.auth.uid`) and verified email (`request.auth.token.email_verified == true`).
3. **Immutable Ownership & Timestamps**: `ownerId`, `channelId`, `videoId`, and `createdAt` cannot be modified after creation. Temporal fields strictly match `request.time`.
4. **Master Gate Relational Integrity**: Comments require the parent video document to exist (`exists(/databases/$(database)/documents/videos/$(videoId))`). Playlist items require the parent playlist to exist.
5. **Bounded Arrays & Strings**: `tags` array is strictly capped at `<= 10` elements with first-element string check when non-empty. Every string enforces `.size()` limits matching `firebase-blueprint.json`.
6. **Action-Based Viewer Counters**: Non-owners can ONLY increment/decrement counter fields (`viewsCount`, `likesCount`, `dislikesCount`, `commentsCount`, `subscribersCount`) by exact unit deltas (`±1`, or `+1` for views) via `affectedKeys().hasOnly(...)`.
7. **ID Poisoning Guard**: Single-document operations validate IDs with `^[a-zA-Z0-9_\-]+$` and length `<= 128`.
8. **Secure Lists**: Every user-private `allow list` checks `resource.data.userId == request.auth.uid` or `resource.data.ownerId == request.auth.uid` scoped under `/users/{userId}` where `isOwner(userId)`.

## 2. The "Dirty Dozen" Malicious Payloads
1. **Spoofed Owner Video**: Creating `/videos/vid1` with `ownerId: "victim-uid"` instead of `request.auth.uid`. -> DENIED
2. **Unverified Email Write**: Creating `/videos/vid2` with `email_verified: false`. -> DENIED
3. **Shadow Field Injection**: Creating `/channels/uid` with extra field `isVerified: true` or `isAdmin: true`. -> DENIED
4. **Oversized Title DoS**: Creating `/videos/vid3` with a 5000-char `title`. -> DENIED
5. **Unbounded Tags Array**: Creating `/videos/vid4` with 50 tags or integer tag `[123]`. -> DENIED
6. **Forged Timestamp**: Creating `/videos/vid5` with `createdAt` set to year 2099 instead of `request.time`. -> DENIED
7. **ID Poisoning**: Reading or creating `/videos/<150-char-junk>`. -> DENIED
8. **Cross-User PII Read**: Reading `/users/other-uid` as an authenticated non-owner. -> DENIED
9. **Cross-User Playlist List**: Listing `/users/other-uid/playlists`. -> DENIED
10. **Viewer Counter Jump Attack**: Non-owner updating `/videos/vid1` setting `viewsCount` from `10` to `999999`. -> DENIED
11. **Value Poisoning on Update**: Owner updating `/videos/vid1` setting `title: 12345` or deleting required keys. -> DENIED
12. **Orphaned Comment**: Creating `/videos/non-existent/comments/c1`. -> DENIED

## 3. Verification
All 12 payloads are covered in `firestore.rules.test.ts` and enforced in `firestore.rules`.
