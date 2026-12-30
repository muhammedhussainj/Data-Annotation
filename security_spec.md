# Security Specification — Data Annotation Platform

## 1. Data Invariants
1. **Strict Role Separation**: Normal registered users can only create `users/{uid}` with `role: 'user'`. Nobody can create, update, or delete documents in `admins/{adminId}` via client SDK.
2. **Verified Admin Authority**: Administrative privileges require either an active record in `admins/{request.auth.uid}` or the bootstrapped verified owner email (`mdhussain15203026@gmail.com`) with `request.auth.token.email_verified == true`.
3. **PII Isolation**: User emails and contact messages (`users/{userId}` and `contactMessages/{messageId}`) are never readable by other normal users or anonymous visitors.
4. **Content Integrity & Publication Gating**: Only admins can create, edit, or delete `articles/{articleId}` and `siteSettings/{settingId}`. Non-admins can only read/list `articles` where `resource.data.status == 'published'`.
5. **Immutable Ownership & Timestamps**: `uid`, `authorId`, and `createdAt` cannot be modified after creation. All `createdAt` / `updatedAt` timestamps must match `request.time`.
6. **File Upload Safety**: Backend upload routes verify Firebase ID tokens cryptographically (`jose` against Google JWKS), enforce admin allowlist + `email_verified === true`, validate MIME + extension + file magic bytes, cap file sizes (PDF 15MB, image 8MB), and store files with random UUID names inside `data/uploads/`.

## 2. Adversarial Payloads ("Dirty Dozen")
1. **Self-Admin Escalation**: `POST /users/{uid}` with `{ role: "admin" }` → `PERMISSION_DENIED`.
2. **Role Mutation on Update**: `PATCH /users/{uid}` modifying `role` → `PERMISSION_DENIED`.
3. **Spoofed Unverified Admin Email**: Authenticated token with `email: "mdhussain15203026@gmail.com"` and `email_verified: false` writing to `/articles/test` → `PERMISSION_DENIED`.
4. **Ghost Field Injection (Shadow Update)**: `POST /articles/a1` adding `{ isVerified: true }` → `PERMISSION_DENIED`.
5. **Other User PII Read**: User A executing `GET /users/userB` → `PERMISSION_DENIED`.
6. **Client Contact Inbox Scraping**: Non-admin executing `LIST /contactMessages` → `PERMISSION_DENIED`.
7. **Draft Content Exposure**: Unauthenticated or normal user executing `GET /articles/draft-doc` where `status == 'draft'` → `PERMISSION_DENIED`.
8. **ID Poisoning**: `POST /articles/<200-char-invalid-chars>` → `PERMISSION_DENIED`.
9. **Array Flood**: `POST /articles/a1` with 25 items in `tags` → `PERMISSION_DENIED`.
10. **Client Timestamp Forgery**: `POST /contactMessages/m1` with `createdAt` backdated by 1 year → `PERMISSION_DENIED`.
11. **Author Spoofing**: Creating `/articles/a1` with `authorId` set to another UID → `PERMISSION_DENIED`.
12. **Orphan Bookmark**: Creating `/bookmarks/{uid}/items/missing-id` where `/articles/missing-id` does not exist → `PERMISSION_DENIED`.
