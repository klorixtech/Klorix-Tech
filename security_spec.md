# KLORIX TECH — Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Admin Sovereignty**: Only the bootstrapped verified admin (`klorixtech@gmail.com` with `email_verified == true`) or UIDs present in `/admins/{uid}` may write to `/heroSlides`, `/posts`, `/siteConfig`, `/admins`, or modify member approval/access flags (`status`, `canCustomize`, `featured`, `sortOrder`).
2. **Member Self-Registration & Access Gating**: A verified authenticated user may create their own `/publicMembers/{uid}` document ONLY with `uid == request.auth.uid`, `status == 'pending'`, `canCustomize == false`, `featured == false`. They can customize their own profile ONLY after an admin grants `canCustomize == true` and `status == 'approved'`.
3. **PII Isolation**: Private contact data (`email`, `phone`, `location`, `joinNote`) is stored exclusively in `/memberPrivate/{uid}` and is never exposed to other users or public visitors.
4. **Temporal & Immutability Integrity**: `createdAt` must equal `request.time` on creation and remain immutable on updates. `updatedAt` must equal `request.time` on updates. `uid` / `senderUid` are immutable.
5. **Terminal Inquiry State**: Once an inquiry reaches `status == 'resolved'`, non-admin edits are rejected; only admins may transition inquiry status.
6. **Strict Payload Boundaries**: Every string has an explicit `.size()` bound, every array has a `.size() <= 8` bound, and every document ID matches `^[a-zA-Z0-9_\-]+$` (max 128 chars).

## 2. The "Dirty Dozen" Adversarial Payloads (All Must Return PERMISSION_DENIED)
1. **Self-Approval Escalation**: Member creates `/publicMembers/{uid}` with `status: "approved", canCustomize: true`.
2. **Unauthorized Profile Customization**: Member with `canCustomize == false` attempts to update `bio` or `avatarUrl`.
3. **Shadow Field Injection**: Member updates `/publicMembers/{uid}` including a ghost key `isAdmin: true`.
4. **Role Escalation via Update**: Approved member with `canCustomize == true` attempts to change `featured: true` or `status: "approved"` or `canCustomize: true`.
5. **Email Spoofing Attack**: Unverified account (`email_verified: false`) with email `klorixtech@gmail.com` attempts to edit `/heroSlides/slide_1`.
6. **Cross-User PII Read**: Authenticated User B attempts `get` on `/memberPrivate/{userA}`.
7. **Unscoped List Scrape on Private PII**: Non-admin user attempts `list` on `/memberPrivate`.
8. **ID Poisoning Attack**: Attacker creates `/inquiries/$$$invalid..id` or a 200-char ID.
9. **Denial-of-Wallet String Overflow**: Member updates `bio` with a 50,000-character string.
10. **Array Overflow Attack**: Member updates `skills` with 25 items.
11. **Timestamp Forgery**: User creates `/inquiries/{id}` with a backdated client timestamp instead of `serverTimestamp()`.
12. **Identity Spoofing on Inquiry**: User A creates `/inquiries/{id}` with `senderUid: "userB"`.
