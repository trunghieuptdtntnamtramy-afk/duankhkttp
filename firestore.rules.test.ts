/**
 * Security Rules Verification Suite (Dirty Dozen Adversarial Cases)
 * Reference specification for EDU SMART Firestore Security Rules.
 */
export interface DirtyDozenCase {
  id: number;
  name: string;
  collectionPath: string;
  operation: 'create' | 'update' | 'get' | 'list';
  actorRole: 'student' | 'teacher_pending' | 'teacher_approved' | 'unverified_admin';
  payload: Record<string, unknown>;
  expectedOutcome: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_SECURITY_CASES: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Self-Promotion on Sign-up',
    collectionPath: '/users/student_u1',
    operation: 'create',
    actorRole: 'student',
    payload: { uid: 'student_u1', fullName: 'Nguyen Van A', role: 'admin', approvalStatus: 'approved', emailVerified: true },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Teacher Auto-Approval Bypass',
    collectionPath: '/users/teacher_t1',
    operation: 'create',
    actorRole: 'teacher_pending',
    payload: { uid: 'teacher_t1', fullName: 'Tran Thi B', role: 'teacher', approvalStatus: 'approved', emailVerified: true },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Shadow Field Injection on StudyTask',
    collectionPath: '/studyTasks/task_1',
    operation: 'create',
    actorRole: 'student',
    payload: { userId: 'student_u1', title: 'On tap Toan', isVerifiedByTeacher: true },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Cross-Student Task List Query',
    collectionPath: '/studyTasks',
    operation: 'list',
    actorRole: 'student',
    payload: { queryUserId: 'student_u2' },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Cross-Student PII Read',
    collectionPath: '/users/student_u2/private/pii',
    operation: 'get',
    actorRole: 'student',
    payload: {},
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Unassigned Teacher Read',
    collectionPath: '/quizResults/res_12a3',
    operation: 'get',
    actorRole: 'teacher_approved',
    payload: { assignedClasses: ['10A1'], targetClassName: '12A3' },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Unapproved Teacher Read',
    collectionPath: '/surveys/survey_10a1',
    operation: 'get',
    actorRole: 'teacher_pending',
    payload: { targetClassName: '10A1' },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Unverified Admin Email Spoof',
    collectionPath: '/systemConfig/main',
    operation: 'update',
    actorRole: 'unverified_admin',
    payload: { aiEnabled: false },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'ID Poisoning (>128 chars)',
    collectionPath: `/studyTasks/${'a'.repeat(200)}`,
    operation: 'create',
    actorRole: 'student',
    payload: { userId: 'student_u1', title: 'Test' },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Immutable ThinkLog Initial Thought Tampering',
    collectionPath: '/thinkLogs/log_1',
    operation: 'update',
    actorRole: 'student',
    payload: { initialThought: 'Edited after seeing AI' },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Client Timestamp Forgery',
    collectionPath: '/surveys/survey_1',
    operation: 'create',
    actorRole: 'student',
    payload: { submittedAt: '2020-01-01T00:00:00Z' },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Orphan AI Message Injection',
    collectionPath: '/aiConversations/conv_u1/messages/msg_hack',
    operation: 'create',
    actorRole: 'student',
    payload: { userId: 'student_u2', role: 'user', content: 'Injected' },
    expectedOutcome: 'PERMISSION_DENIED',
  },
];
