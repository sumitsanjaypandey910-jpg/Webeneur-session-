# Security Specification: Mind Grow Up Jr. Lead Management

## 1. Data Invariants
1. **Strict PII Isolation**: Lead records (`/leads/{leadId}`) contain parent names, mobile numbers, emails, and cities. Public users and non-admin signed-in users must NEVER be able to `get` or `list` any lead document.
2. **Safe Public Lead Intake**: Unauthenticated visitors on the landing page may `create` a lead document ONLY when every field matches the strict schema (`hasAll` + `hasOnly`), `status` is strictly `'new'`, `notes` is strictly `''`, `source` is strictly `'landing_page'`, and both `createdAt` and `updatedAt` equal `request.time`.
3. **Admin Verification**: Admin access is granted exclusively when `request.auth != null && request.auth.token.email_verified == true` AND either `request.auth.token.email == 'sumitsanjaypandey910@gmail.com'` or an `/admins/{request.auth.uid}` document exists.
4. **Immutable Audit Fields**: On `update`, `createdAt`, `referenceCode`, and `source` cannot change. `updatedAt` must always equal `request.time`.
5. **Path ID Hardening**: All single-document operations (`get`, `create`, `update`, `delete`) require `isValidId(id)` matching `^[a-zA-Z0-9_-]+$` and length `<= 128`.

## 2. The Dirty Dozen Adversarial Payloads
1. **Shadow Field Injection on Create**: `{ ...validLead, isAdmin: true }` -> `PERMISSION_DENIED` (blocked by `hasOnly`).
2. **Pre-Confirmed Status Forgery on Public Create**: `{ ...validLead, status: 'confirmed' }` -> `PERMISSION_DENIED` (public create must be `'new'`).
3. **Internal Notes Forgery on Public Create**: `{ ...validLead, notes: 'VIP free pass' }` -> `PERMISSION_DENIED` (public create must be `''`).
4. **Source Spoofing on Public Create**: `{ ...validLead, source: 'admin_manual' }` -> `PERMISSION_DENIED`.
5. **Unauthenticated List Query**: `getDocs(collection(db, 'leads'))` without admin auth -> `PERMISSION_DENIED`.
6. **Non-Admin Authenticated Get**: Signed-in parent calling `getDoc(doc(db, 'leads', 'abc123'))` -> `PERMISSION_DENIED`.
7. **Unverified Admin Email Spoof**: Token with `email: 'sumitsanjaypandey910@gmail.com'` and `email_verified: false` -> `PERMISSION_DENIED`.
8. **Malformed Child Age Enum**: `{ ...validLead, childAge: '15–18 years' }` -> `PERMISSION_DENIED`.
9. **Client Timestamp Tampering**: `{ ...validLead, createdAt: Timestamp.fromMillis(0) }` -> `PERMISSION_DENIED`.
10. **Oversized Mobile / Poisoned ID**: `leadId = 'a'.repeat(200)` or `mobile = '9'.repeat(60)` -> `PERMISSION_DENIED`.
11. **Reference Code Tampering on Update**: Admin updates `referenceCode` to `'MGU-FAKE'` -> `PERMISSION_DENIED` (immutable field).
12. **Self-Assigned Admin Record**: Non-admin user tries `setDoc(doc(db, 'admins', myUid), { email: 'x@y.com', role: 'admin', createdAt: serverTimestamp() })` -> `PERMISSION_DENIED`.

## 3. Verification Note
Security invariants above are enforced in `firestore.rules`, validated with `@firebase/eslint-plugin-security-rules`, and mirrored in pure TypeScript validation logic tested via `src/utils/leadValidation.test.ts`.
