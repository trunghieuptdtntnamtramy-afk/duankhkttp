import { auth } from './firebase';

async function postAuthed<T>(url: string, body: Record<string, unknown>): Promise<T> {
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error('Em cần đăng nhập tài khoản đã xác minh Gmail để sử dụng tính năng AI.');
  }

  const token = await currentUser.getIdToken();
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(body),
  });

  const data = (await response.json().catch(() => ({}))) as { error?: string } & T;
  if (!response.ok) {
    throw new Error(data.error || 'Yêu cầu tới máy chủ AI không thành công. Vui lòng thử lại.');
  }
  return data;
}

export async function askAiCoach(params: {
  subject: string;
  message: string;
  history: Array<{ role: 'user' | 'assistant'; content: string }>;
  initialThought?: string;
  deepThinking?: boolean;
  customGuidance?: string;
}): Promise<{ reply: string; model: string }> {
  return postAuthed<{ reply: string; model: string }>('/api/ai/coach', params);
}

export async function compareThinkFirst(params: {
  subject: string;
  question: string;
  initialThought: string;
  proposedSolution: string;
}): Promise<{ comparison: string }> {
  return postAuthed<{ comparison: string }>('/api/ai/think-compare', params);
}

export async function requestVerifyChecklist(params: {
  subject: string;
  aiAnswer: string;
  claimToVerify: string;
  textbookRef: string;
}): Promise<{ checklist: string }> {
  return postAuthed<{ checklist: string }>('/api/ai/verify-assist', params);
}

export async function generateSelfTestQuiz(params: {
  grade: '10' | '11' | '12';
  subject: string;
  topic: string;
  questionCount: number;
}) {
  return postAuthed<{
    questions: Array<{
      id: string;
      type: 'mcq' | 'tf' | 'short';
      prompt: string;
      options?: string[];
      correctAnswer: string;
      explanation: string;
      subTopic: string;
    }>;
  }>('/api/ai/generate-quiz', params);
}

export async function requestQuizFeedback(params: {
  subject: string;
  grade: '10' | '11' | '12';
  topic: string;
  scorePercent: number;
  weakTopics: string[];
}): Promise<{ suggestion: string }> {
  return postAuthed<{ suggestion: string }>('/api/ai/quiz-feedback', params);
}
