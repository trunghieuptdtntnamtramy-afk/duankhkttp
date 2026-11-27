import 'dotenv/config';
import express, { Request, Response, NextFunction } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { initializeApp, getApps, getApp } from 'firebase-admin/app';
import { getAuth as getAdminAuth } from 'firebase-admin/auth';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface FirebaseAppletConfig {
  projectId: string;
  firestoreDatabaseId?: string;
}

function loadFirebaseConfig(): FirebaseAppletConfig {
  const configPath = path.resolve(__dirname, 'firebase-applet-config.json');
  const raw = fs.readFileSync(configPath, 'utf-8');
  return JSON.parse(raw) as FirebaseAppletConfig;
}

const firebaseConfig = loadFirebaseConfig();
const adminApp = getApps().length
  ? getApp()
  : initializeApp({ projectId: firebaseConfig.projectId });
const adminAuth = getAdminAuth(adminApp);

const aiClient = process.env.GEMINI_API_KEY
  ? new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    })
  : null;

interface AuthenticatedRequest extends Request {
  user?: {
    uid: string;
    email?: string;
    emailVerified: boolean;
  };
}

async function requireVerifiedFirebaseUser(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({
      error: 'Phiên đăng nhập không hợp lệ. Vui lòng đăng nhập lại để tiếp tục.',
    });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Thiếu mã xác thực người dùng.' });
    return;
  }

  try {
    const decoded = await adminAuth.verifyIdToken(token);
    if (!decoded.email_verified) {
      res.status(403).json({
        error:
          'Email của bạn chưa được xác minh. Vui lòng kiểm tra hộp thư Gmail, nhấn liên kết xác minh và làm mới trạng thái tài khoản.',
      });
      return;
    }
    req.user = {
      uid: decoded.uid,
      email: decoded.email,
      emailVerified: Boolean(decoded.email_verified),
    };
    next();
  } catch (err) {
    console.error('verifyIdToken error:', err);
    res.status(401).json({
      error: 'Phiên đăng nhập đã hết hạn hoặc không hợp lệ. Vui lòng đăng nhập lại.',
    });
  }
}

function formatGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('API_KEY_INVALID') || raw.includes('PERMISSION_DENIED') || raw.includes('403')) {
    return {
      status: 503,
      message:
        'Kết nối Gemini API chưa sẵn sàng hoặc khóa API không hợp lệ. Quản trị viên cần kiểm tra GEMINI_API_KEY trong phần Settings > Secrets.',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      message:
        'Hệ thống AI đang nhận nhiều yêu cầu cùng lúc. Em vui lòng đợi vài giây rồi thử gửi lại nhé.',
    };
  }
  if (raw.includes('NOT_FOUND') || raw.includes('404')) {
    return {
      status: 502,
      message: 'Không tìm thấy mô hình AI được cấu hình. Vui lòng thử lại sau.',
    };
  }
  return {
    status: 500,
    message: 'Không thể kết nối tới Gia sư AI lúc này. Em hãy nhấn "Gửi lại" sau ít giây.',
  };
}

function ensureAiAvailable(res: Response): GoogleGenAI | null {
  if (!aiClient || !process.env.GEMINI_API_KEY) {
    res.status(503).json({
      error:
        'Chưa cấu hình khóa GEMINI_API_KEY trên máy chủ. Quản trị viên cần thiết lập khóa API trong Settings > Secrets.',
    });
    return null;
  }
  return aiClient;
}

async function withRetry<T>(fn: () => Promise<T>, retries = 1): Promise<T> {
  try {
    return await fn();
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (retries > 0 && (msg.includes('503') || msg.includes('500') || msg.includes('UNAVAILABLE'))) {
      await new Promise((r) => setTimeout(r, 700));
      return withRetry(fn, retries - 1);
    }
    throw err;
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, aiConfigured: Boolean(aiClient) });
  });

  // 1. AI Coach (Gia sư AI theo phương pháp gợi mở)
  app.post('/api/ai/coach', requireVerifiedFirebaseUser, async (req: AuthenticatedRequest, res: Response) => {
    const ai = ensureAiAvailable(res);
    if (!ai) return;

    const { subject, message, history, initialThought, deepThinking, customGuidance } = req.body ?? {};
    if (typeof message !== 'string' || message.trim().length < 2 || message.length > 4000) {
      res.status(400).json({ error: 'Câu hỏi cần có độ dài từ 2 đến 4000 ký tự.' });
      return;
    }

    const safeSubject = typeof subject === 'string' && subject.trim() ? subject.trim().slice(0, 80) : 'Tổng hợp';
    const safeInitial =
      typeof initialThought === 'string' && initialThought.trim()
        ? initialThought.trim().slice(0, 2000)
        : '';
    const safeGuidance =
      typeof customGuidance === 'string' && customGuidance.trim()
        ? customGuidance.trim().slice(0, 1500)
        : '';

    const safeHistory = Array.isArray(history)
      ? history
          .slice(-14)
          .filter(
            (m): m is { role: 'user' | 'assistant'; content: string } =>
              m &&
              (m.role === 'user' || m.role === 'assistant') &&
              typeof m.content === 'string' &&
              m.content.trim().length > 0
          )
          .map((m) => ({
            role: m.role === 'assistant' ? 'model' : 'user',
            parts: [{ text: m.content.slice(0, 4000) }],
          }))
      : [];

    const systemInstruction = `Bạn là Gia sư AI của nền tảng EDU SMART tại Trường Phổ thông Dân tộc Nội trú THPT Quảng Nam (Sở GD&ĐT TP. Đà Nẵng).
Môn học hiện tại: ${safeSubject}.
Nguyên tắc sư phạm BẮT BUỘC:
1. KHÔNG làm thay bài tập hay chép sẵn bài văn/lời giải hoàn chỉnh để học sinh sao chép.
2. Ưu tiên giải thích bản chất kiến thức ngắn gọn, dễ hiểu, phù hợp chương trình GDPT 2018 bậc THPT.
3. Gợi ý từng bước (từng nấc tư duy) và luôn kết thúc bằng 1–2 câu hỏi định hướng để học sinh tự suy nghĩ bước tiếp theo.
4. Nếu học sinh chia sẻ "suy nghĩ ban đầu", hãy khen ngợi điểm hợp lý trước, rồi nhẹ nhàng chỉ ra chỗ cần kiểm tra lại.
5. Nhắc học sinh đối chiếu với sách giáo khoa ở phân hệ Verify nếu có số liệu, định luật hoặc dẫn chứng lịch sử/văn học.
${safeGuidance ? `Hướng dẫn bổ sung từ nhà trường: ${safeGuidance}` : ''}`;

    const userPrompt = safeInitial
      ? `[Suy nghĩ ban đầu của em]: ${safeInitial}\n\n[Câu hỏi trao đổi với Gia sư AI]: ${message.trim()}`
      : message.trim();

    try {
      const response = await withRetry(() =>
        ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: [...safeHistory, { role: 'user', parts: [{ text: userPrompt }] }],
          config: {
            systemInstruction,
            thinkingConfig: {
              thinkingLevel: deepThinking ? ThinkingLevel.HIGH : ThinkingLevel.MEDIUM,
            },
          },
        })
      );

      const reply = (response.text ?? '').trim();
      if (!reply) {
        res.status(502).json({ error: 'Gia sư AI chưa tạo được phản hồi. Em hãy thử gửi lại.' });
        return;
      }

      res.json({ reply, model: 'gemini-4-hydrogen' });
    } catch (err) {
      console.error('AI Coach error:', err);
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 2. Think First Comparison
  app.post('/api/ai/think-compare', requireVerifiedFirebaseUser, async (req: AuthenticatedRequest, res: Response) => {
    const ai = ensureAiAvailable(res);
    if (!ai) return;

    const { subject, question, initialThought, proposedSolution } = req.body ?? {};
    if (
      typeof question !== 'string' ||
      typeof initialThought !== 'string' ||
      typeof proposedSolution !== 'string' ||
      question.trim().length < 3 ||
      initialThought.trim().length < 5
    ) {
      res.status(400).json({ error: 'Vui lòng nhập đầy đủ câu hỏi và suy nghĩ ban đầu trước khi so sánh với AI.' });
      return;
    }

    try {
      const response = await withRetry(() =>
        ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: `Môn: ${String(subject || 'Tổng hợp').slice(0, 80)}
Câu hỏi học tập: ${question.slice(0, 2000)}
Suy nghĩ ban đầu của học sinh: ${initialThought.slice(0, 3000)}
Phương án giải quyết học sinh đề xuất: ${proposedSolution.slice(0, 3000)}

Hãy phân tích đối chiếu giúp học sinh tự nhận ra:
1. Điểm đúng và tư duy tích cực trong suy nghĩ ban đầu của học sinh.
2. Điểm còn thiếu, giả định chưa chặt chẽ hoặc dễ nhầm lẫn (nếu có).
3. Gợi ý hướng hoàn thiện theo 2-3 bước để học sinh tự chốt kết quả (không giải thay trọn vẹn).`,
          config: {
            systemInstruction:
              'Bạn là cố vấn phương pháp tự học EDU SMART. Trả lời bằng tiếng Việt rõ ràng, khách quan, khích lệ tư duy độc lập của học sinh THPT.',
            thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH },
          },
        })
      );

      res.json({ comparison: (response.text ?? '').trim() });
    } catch (err) {
      console.error('Think compare error:', err);
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 3. Verify Assist (Gợi ý tiêu chí đối chiếu SGK)
  app.post('/api/ai/verify-assist', requireVerifiedFirebaseUser, async (req: AuthenticatedRequest, res: Response) => {
    const ai = ensureAiAvailable(res);
    if (!ai) return;

    const { subject, aiAnswer, claimToVerify, textbookRef } = req.body ?? {};
    if (typeof aiAnswer !== 'string' || typeof claimToVerify !== 'string' || claimToVerify.trim().length < 3) {
      res.status(400).json({ error: 'Vui lòng nhập nội dung AI và thông tin cần kiểm chứng.' });
      return;
    }

    try {
      const response = await withRetry(() =>
        ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: `Môn học: ${String(subject || 'Tổng hợp').slice(0, 80)}
Câu trả lời AI cần kiểm chứng: ${aiAnswer.slice(0, 3000)}
Nhận định/thông tin cụ thể cần kiểm chứng: ${claimToVerify.slice(0, 1500)}
Sách giáo khoa / tài liệu đối chiếu học sinh nêu: ${String(textbookRef || 'Chưa ghi rõ').slice(0, 500)}

Hãy hướng dẫn học sinh 3 điểm cần tự kiểm tra kỹ trong sách giáo khoa GDPT 2018 (khái niệm gốc, điều kiện áp dụng, số liệu/công thức/dẫn chứng) để học sinh tự kết luận độ chính xác.`,
          config: {
            systemInstruction:
              'Bạn là trợ lý thẩm định thông tin học thuật EDU SMART. Không khẳng định thay học sinh mà chỉ ra các điểm mấu chốt cần đối chiếu sách giáo khoa.',
            thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
          },
        })
      );

      res.json({ checklist: (response.text ?? '').trim() });
    } catch (err) {
      console.error('Verify assist error:', err);
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 4. Self Test Quiz Generator
  app.post('/api/ai/generate-quiz', requireVerifiedFirebaseUser, async (req: AuthenticatedRequest, res: Response) => {
    const ai = ensureAiAvailable(res);
    if (!ai) return;

    const { grade, subject, topic, questionCount } = req.body ?? {};
    const safeGrade = ['10', '11', '12'].includes(String(grade)) ? String(grade) : '11';
    const safeSubject = typeof subject === 'string' && subject.trim() ? subject.trim().slice(0, 80) : 'Toán học';
    const safeTopic = typeof topic === 'string' && topic.trim() ? topic.trim().slice(0, 200) : 'Kiến thức trọng tâm';
    const count = Math.min(Math.max(Number(questionCount) || 6, 3), 10);

    try {
      const response = await withRetry(() =>
        ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: `Tạo bộ ${count} câu hỏi tự kiểm tra cho học sinh lớp ${safeGrade}, môn ${safeSubject}, chủ đề "${safeTopic}" theo chương trình GDPT 2018 Việt Nam.
Phân bổ cả 3 dạng:
- "mcq": Trắc nghiệm 4 lựa chọn A, B, C, D (correctAnswer ghi đúng "A", "B", "C" hoặc "D")
- "tf": Đúng / Sai (correctAnswer ghi "Đúng" hoặc "Sai")
- "short": Trả lời ngắn (correctAnswer là cụm từ hoặc số ngắn gọn chính xác)
Mỗi câu có subTopic (tên mảng kiến thức nhỏ) và explanation (giải thích chi tiết bằng tiếng Việt).`,
          config: {
            systemInstruction:
              'Bạn là chuyên gia ra đề kiểm tra THPT Việt Nam theo chương trình GDPT 2018. Xuất JSON chuẩn xác theo schema.',
            thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH },
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                questions: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      id: { type: Type.STRING },
                      type: { type: Type.STRING, enum: ['mcq', 'tf', 'short'] },
                      prompt: { type: Type.STRING },
                      options: {
                        type: Type.ARRAY,
                        items: { type: Type.STRING },
                      },
                      correctAnswer: { type: Type.STRING },
                      explanation: { type: Type.STRING },
                      subTopic: { type: Type.STRING },
                    },
                    required: ['id', 'type', 'prompt', 'correctAnswer', 'explanation', 'subTopic'],
                  },
                },
              },
              required: ['questions'],
            },
          },
        })
      );

      const rawText = (response.text ?? '{"questions":[]}').trim();
      const parsed = JSON.parse(rawText) as { questions?: unknown[] };
      if (!Array.isArray(parsed.questions) || parsed.questions.length === 0) {
        res.status(502).json({ error: 'Không tạo được bộ câu hỏi hợp lệ. Vui lòng thử lại.' });
        return;
      }

      res.json({ questions: parsed.questions });
    } catch (err) {
      console.error('Generate quiz error:', err);
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 5. Self Test Weak Topic Advice
  app.post('/api/ai/quiz-feedback', requireVerifiedFirebaseUser, async (req: AuthenticatedRequest, res: Response) => {
    const ai = ensureAiAvailable(res);
    if (!ai) return;

    const { subject, grade, topic, scorePercent, weakTopics } = req.body ?? {};
    const weakList = Array.isArray(weakTopics) ? weakTopics.slice(0, 10).map(String) : [];

    try {
      const response = await withRetry(() =>
        ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: `Học sinh lớp ${String(grade || '11')} vừa hoàn thành bài tự kiểm tra môn ${String(subject || '')} - chủ đề "${String(topic || '')}" với điểm ${Number(scorePercent) || 0}%.
Các phần kiến thức làm sai/chưa chắc: ${weakList.length > 0 ? weakList.join(', ') : 'Không có phần sai đáng kể'}.
Hãy viết nhận xét ngắn gọn (4-5 dòng) gợi ý cụ thể học sinh cần ôn lại phần nào trong SGK và bước tiếp theo theo quy trình 5T.`,
          config: {
            systemInstruction: 'Bạn là cố vấn học tập EDU SMART. Trả lời bằng tiếng Việt súc tích, khích lệ.',
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          },
        })
      );
      res.json({ suggestion: (response.text ?? '').trim() });
    } catch (err) {
      console.error('Quiz feedback error:', err);
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const PORT = 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`EDU SMART server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
