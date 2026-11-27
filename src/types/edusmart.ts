export type UserRole = 'student' | 'teacher' | 'admin' | 'super_admin';
export type ApprovalStatus = 'pending' | 'approved' | 'rejected';

export type NavTab =
  | 'home'
  | 'survey'
  | 'learning'
  | 'process5t'
  | 'support'
  | 'progress'
  | 'account'
  | 'admin';

export type LearningModuleId =
  | 'hub'
  | 'study-lens'
  | 'think-first'
  | 'ai-coach'
  | 'verify'
  | 'self-test'
  | 'textbooks';

export interface UserProfile {
  uid: string;
  fullName: string;
  role: UserRole;
  approvalStatus: ApprovalStatus;
  className?: string;
  homeroomClass?: string;
  assignedClasses?: string[];
  subject?: string;
  emailVerified: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface UserPII {
  uid: string;
  email: string;
  phone?: string;
  birthDate?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Classroom {
  id: string;
  name: string;
  grade: '10' | '11' | '12';
  homeroomTeacherName?: string;
  academicYear: string;
}

export interface SurveyRecord {
  id: string;
  userId: string;
  studentName: string;
  className: string;
  phase: 'pre' | 'post';
  selfStudyScore: number;
  planningScore: number;
  independentThinkingScore: number;
  aiDependenceScore?: number;
  factCheckScore: number;
  responsibleAiScore?: number;
  effectivenessScore?: number;
  mcqSummary?: string;
  essayResponse?: string;
  submittedAt?: unknown;
}

export interface StudyTask {
  id: string;
  userId: string;
  className: string;
  title: string;
  subject: string;
  goal: string;
  dueDate: string;
  status: 'pending' | 'completed' | 'incomplete';
  incompleteReason?: string;
  progressPercent: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ThinkLog {
  id: string;
  userId: string;
  className: string;
  subject: string;
  question: string;
  initialThought: string;
  proposedSolution: string;
  aiComparison?: string;
  reflection?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AiConversation {
  id: string;
  userId: string;
  className: string;
  subject: string;
  title: string;
  messageCount: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AiMessage {
  id: string;
  userId: string;
  role: 'user' | 'assistant';
  content: string;
  thinkingMode?: string;
  createdAt?: unknown;
}

export interface VerificationLog {
  id: string;
  userId: string;
  className: string;
  subject: string;
  aiAnswer: string;
  claimToVerify: string;
  textbookRef: string;
  referenceSource?: string;
  accuracyRating: 'accurate' | 'partial' | 'inaccurate';
  reasoning: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface QuizQuestion {
  id: string;
  type: 'mcq' | 'tf' | 'short';
  prompt: string;
  options?: string[];
  correctAnswer: string;
  explanation: string;
  subTopic: string;
}

export interface QuizResult {
  id: string;
  userId: string;
  studentName: string;
  className: string;
  subject: string;
  grade: '10' | '11' | '12';
  topic: string;
  totalQuestions: number;
  correctCount: number;
  scorePercent: number;
  weakTopics?: string[];
  reviewSuggestions?: string;
  createdAt?: unknown;
}

export interface TextbookLink {
  id: string;
  grade: '10' | '11' | '12';
  subject: string;
  title: string;
  description: string;
  officialUrl?: string;
  referenceNote?: string;
  updatedBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SupportFeedback {
  id: string;
  userId: string;
  fullName: string;
  roleLabel: string;
  classOrSubject: string;
  category: 'feedback' | 'bug';
  content: string;
  attachmentName?: string;
  status: 'new' | 'reviewing' | 'resolved';
  adminNote?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SystemConfig {
  aiEnabled: boolean;
  aiSystemGuidance: string;
  announcementBanner?: string;
  academicYear: string;
  supportEmail?: string;
  updatedBy: string;
  updatedAt?: unknown;
}

export const HIGH_SCHOOL_SUBJECTS = [
  'Toán học',
  'Ngữ văn',
  'Tiếng Anh',
  'Vật lý',
  'Hóa học',
  'Sinh học',
  'Lịch sử',
  'Địa lý',
  'Giáo dục Kinh tế và Pháp luật',
  'Tin học',
  'Công nghệ',
] as const;

export const DEFAULT_CLASS_OPTIONS = [
  '10A1', '10A2', '10A3', '10A4',
  '11A1', '11A2', '11A3', '11A4',
  '12A1', '12A2', '12A3', '12A4',
] as const;

export interface Process5TStep {
  code: 'T1' | 'T2' | 'T3' | 'T4' | 'T5';
  title: string;
  shortDesc: string;
  explanation: string;
  goal: string;
  howTo: string[];
  example: string;
  moduleId: LearningModuleId;
  moduleName: string;
  accentBg: string;
  accentText: string;
}

export const PROCESS_5T_STEPS: Process5TStep[] = [
  {
    code: 'T1',
    title: 'T1 – TỰ ĐỊNH HƯỚNG',
    shortDesc: 'Xác định rõ mục tiêu, môn học và thời hạn tự học trước khi mở tài liệu hay hỏi AI.',
    explanation:
      'Học sinh chủ động phân tích bài cần học, chia nhỏ nhiệm vụ và đặt khung thời gian hoàn thành thay vì học dàn trải hoặc phụ thuộc vào nhắc nhở.',
    goal: 'Hình thành thói quen lập kế hoạch tự học khoa học, bám sát tiến độ tuần/tháng tại trường nội trú.',
    howTo: [
      'Chọn môn học và xác định kiến thức trọng tâm cần giải quyết trong buổi tự học.',
      'Đặt mục tiêu cụ thể, đo lường được (ví dụ: hoàn thành 5 bài tập phương trình lượng giác).',
      'Thiết lập thời hạn và đánh dấu mức độ hoàn thành; nếu chưa xong phải ghi rõ lý do để điều chỉnh.',
    ],
    example:
      'Môn Hóa học 11: Mục tiêu nắm vững cân bằng hóa học và làm 4 bài tập SGK trong 45 phút tự học buổi tối.',
    moduleId: 'study-lens',
    moduleName: 'Study Lens – Lập kế hoạch',
    accentBg: 'bg-[#D5EAFE]',
    accentText: 'text-[#1768AA]',
  },
  {
    code: 'T2',
    title: 'T2 – TỰ SUY NGHĨ',
    shortDesc: 'Động não và ghi lại phương án giải quyết ban đầu của bản thân trước khi hỏi AI.',
    explanation:
      'Tư duy độc lập chỉ phát triển khi học sinh tự đối mặt với vấn đề trước. Việc ghi chép lại suy nghĩ ban đầu giúp não bộ kích hoạt kiến thức nền và tránh thói quen sao chép thụ động.',
    goal: 'Rèn luyện năng lực tự giải quyết vấn đề và phát hiện chính xác lỗ hổng tư duy của bản thân.',
    howTo: [
      'Đọc kỹ câu hỏi/bài toán và viết ra hướng tiếp cận đầu tiên vào nhật ký Think First.',
      'Lưu giữ bản nháp suy nghĩ ban đầu (hệ thống bảo toàn để đối chiếu công bằng).',
      'Chỉ chuyển sang bước Tương tác AI sau khi đã thử tự lập luận ít nhất 5–10 phút.',
    ],
    example:
      'Trước khi hỏi AI về bài nghị luận xã hội, học sinh tự lập dàn ý 3 luận điểm chính và dẫn chứng dự kiến vào Think First.',
    moduleId: 'think-first',
    moduleName: 'Think First – Tư duy trước',
    accentBg: 'bg-[#DDF5EC]',
    accentText: 'text-[#0F6B4B]',
  },
  {
    code: 'T3',
    title: 'T3 – TƯƠNG TÁC AI',
    shortDesc: 'Trao đổi với Gia sư AI theo hướng gợi mở từng bước, không nhờ làm thay.',
    explanation:
      'AI đóng vai trò người bạn đồng hành định hướng tư duy. Học sinh đặt câu hỏi rõ ngữ cảnh, chia sẻ bước đã tự làm và yêu cầu giải thích bản chất hoặc gợi ý bước tiếp theo.',
    goal: 'Sử dụng AI có trách nhiệm, hiểu sâu bản chất vấn đề thay vì chép lời giải có sẵn.',
    howTo: [
      'Gửi kèm suy nghĩ ban đầu hoặc bước giải đang vướng mắc cho AI Coach.',
      'Đọc kỹ gợi ý từng bước và trả lời các câu hỏi định hướng mà Gia sư AI đặt ra.',
      'Lưu lại lịch sử trao đổi để xem lại khi ôn tập kiểm tra.',
    ],
    example:
      'Hỏi AI Coach: "Em đã áp dụng định luật bảo toàn khối lượng nhưng chưa tính được số mol khí, thầy gợi ý giúp em bước chuyển đổi tiếp theo."',
    moduleId: 'ai-coach',
    moduleName: 'AI Coach – Gia sư AI',
    accentBg: 'bg-[#D5EAFE]',
    accentText: 'text-[#1768AA]',
  },
  {
    code: 'T4',
    title: 'T4 – THẨM ĐỊNH',
    shortDesc: 'Đối chiếu câu trả lời của AI với sách giáo khoa và tài liệu chuẩn để kiểm chứng.',
    explanation:
      'AI có thể suy luận sai công thức, trích dẫn nhầm sự kiện lịch sử hoặc diễn giải chưa khớp chương trình GDPT 2018. Thẩm định là kỹ năng sống còn trong kỷ nguyên số.',
    goal: 'Xây dựng tư duy phản biện, luôn đối chiếu thông tin với nguồn chính thống trước khi ghi nhận.',
    howTo: [
      'Trích xuất nhận định, công thức hoặc dẫn chứng quan trọng từ câu trả lời AI.',
      'Mở sách giáo khoa GDPT 2018 hoặc tài liệu tham khảo từ Kho học liệu để đối chiếu.',
      'Đánh giá mức độ chính xác (Chính xác / Đúng một phần / Chưa chính xác) và viết lý do đồng ý hoặc phản biện.',
    ],
    example:
      'Đối chiếu công thức tính suất điện động cảm ứng mà AI nêu với SGK Vật lý lớp 12 và ghi lại kết luận kiểm chứng trong Verify.',
    moduleId: 'verify',
    moduleName: 'Verify – Kiểm chứng',
    accentBg: 'bg-[#FEE2E2]',
    accentText: 'text-[#D71920]',
  },
  {
    code: 'T5',
    title: 'T5 – TỰ ĐÁNH GIÁ',
    shortDesc: 'Làm bài tự kiểm tra để đo mức độ làm chủ kiến thức và lập kế hoạch ôn tập phần yếu.',
    explanation:
      'Kiến thức chỉ thực sự thuộc về học sinh khi các em tự làm được bài kiểm tra độc lập không cần AI hỗ trợ, nhận diện lỗ hổng và điều chỉnh kế hoạch ở chu kỳ tiếp theo.',
    goal: 'Củng cố trí nhớ dài hạn, đánh giá trung thực năng lực và khép kín vòng lặp tự học 5T.',
    howTo: [
      'Thực hiện bài kiểm tra gồm câu trắc nghiệm, đúng/sai và trả lời ngắn trên Self Test.',
      'Xem đáp án, lời giải chi tiết và thống kê các chủ đề còn yếu.',
      'Cập nhật nhiệm vụ ôn tập bổ sung vào Study Lens cho buổi học kế tiếp.',
    ],
    example:
      'Sau khi làm 6 câu tự kiểm tra môn Toán đạt 70%, hệ thống chỉ ra phần "Cấp số nhân" còn yếu để em ôn lại trong SGK.',
    moduleId: 'self-test',
    moduleName: 'Self Test – Tự kiểm tra',
    accentBg: 'bg-[#DDF5EC]',
    accentText: 'text-[#0F6B4B]',
  },
];
