# Security Specification — 야자메이트 (YAJA MATE) Firestore Rules

## 1. Data Invariants
1. **Default Deny & Verified Auth**: Every Firestore path defaults to deny (`allow read, write: if false`). All reads and writes require `request.auth != null && request.auth.token.email_verified == true`.
2. **Path & Payload ID Hardening**: All document IDs (`uid`, `settingId`, `studentId`, `requestId`) must pass `isValidId(id)` (`^[a-zA-Z0-9_\-]+$`, max 128 chars) on single-document operations.
3. **PII Isolation (`usersPrivate`)**: Personal emails and synced passwords (`customPw`) live strictly inside `/usersPrivate/{uid}` and are readable/writable ONLY by the owner (`request.auth.uid == uid`) or verified `isAdmin()`. No student can list or read another user's `usersPrivate` document.
4. **Prevent Self-Assigned Admin/Teacher Roles**: Non-admin users creating or updating `/usersPrivate/{uid}` cannot assign `role: "teacher"`, nor can they create `/admins/{uid}` documents.
5. **Student State Integrity**: Non-admin students can read/write ONLY their own linked `/students/{studentId}` record, cannot self-approve weekly planners (`status == 'approved'` unless unchanged), and cannot tamper with `teacherNote` or `hasNotice`/`notice` beyond dismissing their own notice (`hasNotice: false`).
6. **Class-Wide Controls Admin-Only**: Classroom seating layout (`/classSettings/class105`), chapel announcements, cross-student attendance marking, and planner approval/rejection are restricted to verified `isAdmin()`.
7. **Temporal Integrity**: `createdAt == request.time` on creation (and immutable on update); `updatedAt == request.time` on creation and update.
8. **Strict Key & Size Enforcement**: Every entity uses an explicit `isValid[Entity]` helper called on both `create` and `update`, enforcing exact `hasAll` + `hasOnly` keys and bounded string/list/map sizes.

## 2. "Dirty Dozen" Attack Payloads (All Must Result in PERMISSION_DENIED)
1. **Unauthenticated Read/Write**: `request.auth == null` reading `/classSettings/class105` or `/students/10514`.
2. **Unverified Email Spoof**: `request.auth.token.email == 'programer.shark.a@gmail.com'` with `email_verified: false` writing `/classSettings/class105`.
3. **Self-Assigned Role Escalation**: Non-admin student writing `/usersPrivate/{uid}` with `role: "teacher"`.
4. **Admin Collection Injection**: Non-admin user creating `/admins/{uid}` to grant themselves teacher access.
5. **PII Scraping (`usersPrivate` Get/List)**: Non-admin user calling `get` or `list` without `uid` filter on `/usersPrivate` to read another user's `email` or `customPw`.
6. **Shadow Ghost Field Injection**: Creating/updating `/students/10514` with an extra undeclared field `{ isVerifiedAdmin: true }` (blocked by `hasOnly`).
7. **Oversized String / Resource Exhaustion**: Writing `reason` > 500 chars on `/cancelRequests/{id}` or `customText` > 500 chars on `/classSettings/class105`.
8. **Nested/Oversized Array Poisoning**: Writing `seatingSeats` with > 40 elements or non-string element `[123]` on `/classSettings/class105`.
9. **Path ID Poisoning**: Attempting `create`/`get` on `/students/10514..evil/hack` or ID > 128 characters.
10. **Cross-Student Tampering**: Student A (`10501`) updating `/students/10514` attendance/planner or submitting a cancelRequest with `studentId: "10514"`.
11. **Self-Approval State Shortcut**: Non-admin student updating `/students/10514` to set `planner.status = "approved"` or rewriting `planner.teacherNote`.
12. **Client Timestamp Forgery**: Creating or updating any document with a backdated `createdAt`/`updatedAt` that does not equal `request.time`.
