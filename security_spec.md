# Security Specification & TDD Plan

## 1. Data Invariants
1. **Strict Google Auth + Verified Email**: Unauthenticated users and users with `email_verified == false` cannot read or write any collection.
2. **Root Admin Supremacy**: Only `jeanpierreowner@gmail.com` (verified) can grant, modify, or revoke roles in `/access_grants/{emailKey}` and read all `/access_requests`.
3. **Role Enforcement**:
   - `viewer`: Can read `/sheet_items`, `/notepad_blocks`, `/sheet_config`, `/presence`, and own `/access_grants/{emailKey}`. Cannot write to `/sheet_items`, `/notepad_blocks`, or `/sheet_config`.
   - `editor` or `both`: Can read and create/update/delete `/sheet_items` (including `observacao`) and `/notepad_blocks`, and update `/sheet_config/lists`. Cannot modify `/access_grants`.
   - `revoked` or no grant: Cannot read or write `/sheet_items`, `/notepad_blocks`, `/sheet_config`, or `/presence`. Can only submit/read own `/access_requests/{uid}` and read own `/access_grants/{emailKey}`.
4. **PII Isolation**: Emails in `/access_grants` and `/access_requests` are readable ONLY by the owning user or the Admin. `/presence` stores zero PII (no emails).
5. **Immutable Audit & Server Timestamps**: `createdAt`, `createdByUid`, `createdByName` on `/sheet_items` and `/notepad_blocks` are immutable after creation; `createdAt` and `updatedAt` must equal `request.time`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Read**: Anonymous client attempts `getDocs(collection(db, 'sheet_items'))` -> `PERMISSION_DENIED`.
2. **Unverified Admin Email Spoof**: Signed-in user with `email: "jeanpierreowner@gmail.com"` and `email_verified: false` attempts to write `/access_grants/evil@x.com` -> `PERMISSION_DENIED`.
3. **Self-Privilege Escalation**: Viewer user attempts `setDoc(doc(db, 'access_grants', 'viewer@x.com'), { role: 'editor', ... })` -> `PERMISSION_DENIED`.
4. **Viewer Write Attempt**: User with `role: 'viewer'` attempts `addDoc(collection(db, 'sheet_items'), ...)` -> `PERMISSION_DENIED`.
5. **Viewer List Mutation**: User with `role: 'viewer'` attempts `updateDoc(doc(db, 'sheet_config', 'lists'), { materials: [...] })` -> `PERMISSION_DENIED`.
6. **Shadow Field Injection**: Editor attempts to create a `sheet_item` with extra ghost field `isAdminApproved: true` -> `PERMISSION_DENIED`.
7. **Identity Spoofing on Create**: Editor creates a `sheet_item` setting `createdByUid: "someone-else"` -> `PERMISSION_DENIED`.
8. **Immutable Field Tampering**: Editor updates a `sheet_item` trying to alter `createdByUid` or `createdAt` -> `PERMISSION_DENIED`.
9. **Timestamp Forgery**: Editor creates a `sheet_item` with client-forged `updatedAt: new Date(2020, 0, 1)` instead of `serverTimestamp()` -> `PERMISSION_DENIED`.
10. **PII Cross-Read on Grants**: Non-admin user attempts `getDoc(doc(db, 'access_grants', 'other@gmail.com'))` or `getDocs(collection(db, 'access_grants'))` -> `PERMISSION_DENIED`.
11. **Resource Poisoning / Oversized Payload**: Editor attempts to create a `sheet_item` with a 5KB `produto` string or invalid ID exceeding 128 chars -> `PERMISSION_DENIED`.
12. **Fake Pending Status Escalation**: Unapproved user creates `/access_requests/{uid}` with `status: 'reviewed'` instead of `'pending'` or for another UID -> `PERMISSION_DENIED`.
