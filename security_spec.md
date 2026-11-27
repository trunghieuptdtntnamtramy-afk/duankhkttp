# Security Specification — EDU SMART

## 1. Data Invariants
1. **Identity Integrity**: Every user-owned document (`studyTasks`, `thinkLogs`, `aiConversations`, `verifications`, `quizResults`, `surveys`, `feedbacks`) MUST store `userId == request.auth.uid` on creation, and `userId` is immutable on update.
2. **No Self-Assigned Privileges**: During `/users/{userId}` registration, a non-admin user CANNOT assign `role: "admin"` or `role: "super_admin"` and CANNOT create an approved teacher account directly (`role == "teacher"` MUST start with `approvalStatus == "pending"` and empty `assignedClasses`).
3. **PII Isolation**: Email, phone number, and date of birth live in `/users/{userId}/private/pii`, accessible exclusively to the owning user (`request.auth.uid == userId`) or an Admin (`isAdmin()`).
4. **Teacher Scope Confinement**: Approved teachers may only read student profiles and learning records (`surveys`, `studyTasks`, `thinkLogs`, `verifications`, `quizResults`) where the student's `className` is in the teacher's `assignedClasses` or equals `homeroomClass`.
5. **Immutable Initial Thought**: In `/thinkLogs/{logId}`, `initialThought` and `proposedSolution` cannot be erased or altered after creation by a student, ensuring authentic comparison against AI guidance.
6. **Temporal Integrity**: `createdAt` and `updatedAt` timestamps on protected writes must equal `request.time`, and `createdAt` is immutable on updates.
7. **Master Gate on Subcollections**: `/aiConversations/{convId}/messages/{msgId}` requires fetching the parent `/aiConversations/{convId}` via `get()` and verifying `parent.userId == request.auth.uid`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Self-Promotion on Sign-up**: Student sends `{ uid: U1, role: "admin", approvalStatus: "approved" }` to `/users/U1` -> **DENIED**.
2. **Teacher Auto-Approval**: Teacher sends `{ uid: T1, role: "teacher", approvalStatus: "approved" }` to `/users/T1` -> **DENIED**.
3. **Shadow Field Injection on Task**: Student sends `{ ..., isVerifiedByTeacher: true }` to `/studyTasks/task1` -> **DENIED** by `hasOnly(...)`.
4. **Cross-Student Task Read/List**: Student U1 attempts to `get` or `list` `/studyTasks` without `where("userId", "==", U1)` -> **DENIED** by `resource.data.userId == request.auth.uid`.
5. **Cross-Student PII Read**: Student U1 attempts `get` on `/users/U2/private/pii` -> **DENIED**.
6. **Unassigned Teacher Read**: Approved teacher assigned to `["10A1"]` attempts to read `/quizResults` for student in `"12A3"` -> **DENIED**.
7. **Unapproved Teacher Read**: Pending teacher attempts to read `/surveys` of class `"10A1"` -> **DENIED**.
8. **Admin Email Spoofing (Unverified)**: User with unverified email matching admin email attempts write to `/systemConfig/main` -> **DENIED** (`email_verified == true` check).
9. **Resource Exhaustion / ID Poisoning**: User attempts `create` at `/studyTasks/<200-char-id>` or `title` > 200 chars -> **DENIED** by `isValidId` and `.size()` limits.
10. **Immutable Field Tampering**: Student updates `initialThought` or `userId` on `/thinkLogs/log1` -> **DENIED**.
11. **Client Timestamp Forgery**: User sends `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time` -> **DENIED**.
12. **Orphan Message Injection**: User U2 attempts to write a message into `/aiConversations/convOwnedByU1/messages/m1` -> **DENIED** by Master Gate `get()` on parent conversation.
