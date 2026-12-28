# Hot Spot Workshop — Firestore Security Specification & Red-Team Audit Spec

## 1. Data Invariants
1. **Identity Integrity (`users/{userId}`)**: A user profile document ID must match `uid == request.auth.uid`, and `email_verified == true` is required for writes. Non-admin users can never self-assign `role: 'owner'` unless `request.auth.token.email == 'willernicholas9@gmail.com'`.
2. **Contractor Public Isolation (`contractors/{contractorId}`)**: Contractor public listings contain zero private PII (`email`, `phone`, `address`). Only the creator (`ownerUid == request.auth.uid`) or Admin (`willernicholas9@gmail.com`) may update or delete a listing, and only Admin may grant `verifiedProBadge: true`.
3. **Project PII Split (`projects/{projectId}` & `projects/{projectId}/privateContact/details`)**: Homeowner phone, email, last name, and street address are isolated under `/privateContact/details` protected by a Master Gate (`get()` on parent `/projects/{projectId}`). Only the project creator, accepted contractor, or Admin can read private contact details.
4. **Master Gate on Bids (`projects/{projectId}/bids/{bidId}`)**: Bids cannot be created on non-existent or `completed` projects, must bind `contractorUid == request.auth.uid`, and enforce immutable `id`, `projectId`, `contractorUid`, and `createdAt`.
5. **Terminal State Lock & Temporal Integrity**: Once a project status reaches `completed` (or bid reaches `accepted`/`declined`), non-admin updates are blocked. All `createdAt` and `updatedAt` timestamps must equal `request.time`.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return `PERMISSION_DENIED`)
1. **Privilege Escalation on Signup**: `POST /users/{uid}` with `role: "owner"` from non-owner email.
2. **Ghost Field Injection ("Shadow Update")**: `PATCH /projects/{id}` adding `{ isBoosted: true, shadowAdmin: true }`.
3. **Email Spoofing**: `PATCH /users/{uid}` with `token.email = "willernicholas9@gmail.com"` and `email_verified = false`.
4. **Cross-User PII Read**: Non-owner authenticated user reads `/users/{otherUid}`.
5. **Unaccepted Contractor PII Scrape**: Contractor reads `/projects/{id}/privateContact/details` before `acceptedContractorUid` matches their UID.
6. **ID Poisoning / Buffer Exhaustion**: Creating document `/projects/<2000-char-invalid-id>` or string > 5000 chars.
7. **Timestamp Forgery**: Creating `/projects/{id}` with client-forged `createdAt: "2020-01-01T00:00:00Z"`.
8. **Immutability Bypass**: Changing `customerUid` or `createdAt` during an update on `/projects/{id}`.
9. **Terminal State Mutation**: Updating budget or description on `/projects/{id}` after `status == "completed"`.
10. **Self-Verification Fraud**: Contractor creates `/contractors/{id}` with `verifiedProBadge: true`.
11. **Bid Spoofing**: Creating `/projects/{id}/bids/{bidId}` with `contractorUid != request.auth.uid`.
12. **Orphaned Bid / Completed Project Bid**: Submitting a bid under a non-existent `projectId` or a `completed` project.
