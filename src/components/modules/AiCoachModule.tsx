import React, { useEffect, useState } from 'react';
import {
  collection,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  query,
  where,
  orderBy,
  onSnapshot,
  serverTimestamp,
  getDocs,
} from 'firebase/firestore';
import {
  Send,
  Plus,
  Trash2,
  RotateCcw,
  Bot,
  User as UserIcon,
  AlertCircle,
  BrainCircuit,
} from 'lucide-react';
import { db, OperationType, handleFirestoreError, formatFirestoreErrorMessage } from '../../lib/firebase';
import { askAiCoach } from '../../lib/api';
import { useAuth } from '../../contexts/AuthContext';
import { AiConversation, AiMessage, HIGH_SCHOOL_SUBJECTS, ThinkLog } from '../../types/edusmart';

export const AiCoachModule: React.FC = () => {
  const { user, profile, systemConfig } = useAuth();

  const [conversations, setConversations] = useState<AiConversation[]>([]);
  const [activeConvId, setActiveConvId] = useState<string | null>(null);
  const [messages, setMessages] = useState<AiMessage[]>([]);
  const [thinkLogs, setThinkLogs] = useState<ThinkLog[]>([]);

  const [subject, setSubject] = useState<string>(HIGH_SCHOOL_SUBJECTS[0]);
  const [selectedThinkId, setSelectedThinkId] = useState<string>('');
  const [deepThinking, setDeepThinking] = useState(true);
  const [input, setInput] = useState('');

  const [loadingConvs, setLoadingConvs] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [failedPrompt, setFailedPrompt] = useState<string | null>(null);

  useEffect(() => {
    if (!user || !user.emailVerified) {
      setLoadingConvs(false);
      return;
    }

    const q = query(
      collection(db, 'aiConversations'),
      where('userId', '==', user.uid),
      orderBy('updatedAt', 'desc')
    );

    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AiConversation, 'id'>) }));
        setConversations(list);
        setLoadingConvs(false);
        setActiveConvId((prev) => (prev && list.some((c) => c.id === prev) ? prev : list[0]?.id ?? null));
      },
      (err) => {
        setLoadingConvs(false);
        setError(formatFirestoreErrorMessage(err));
        handleFirestoreError(err, OperationType.LIST, 'aiConversations');
      }
    );

    const thinkQ = query(
      collection(db, 'thinkLogs'),
      where('userId', '==', user.uid),
      orderBy('createdAt', 'desc')
    );
    const unsubThink = onSnapshot(thinkQ, (snap) => {
      setThinkLogs(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ThinkLog, 'id'>) })));
    });

    return () => {
      unsub();
      unsubThink();
    };
  }, [user]);

  useEffect(() => {
    if (!user || !activeConvId) {
      setMessages([]);
      return;
    }

    const msgQ = query(
      collection(db, 'aiConversations', activeConvId, 'messages'),
      where('userId', '==', user.uid),
      orderBy('createdAt', 'asc')
    );

    const unsub = onSnapshot(
      msgQ,
      (snap) => {
        setMessages(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AiMessage, 'id'>) })));
      },
      (err) => {
        setError(formatFirestoreErrorMessage(err));
        handleFirestoreError(err, OperationType.LIST, `aiConversations/${activeConvId}/messages`);
      }
    );

    return () => unsub();
  }, [user, activeConvId]);

  const handleNewConversation = async () => {
    if (!user) return;
    setError(null);
    try {
      const ref = await addDoc(collection(db, 'aiConversations'), {
        userId: user.uid,
        className: profile?.className || profile?.homeroomClass || 'Chưa phân lớp',
        subject,
        title: `${subject} · Phiên học mới`,
        messageCount: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setActiveConvId(ref.id);
      setFailedPrompt(null);
    } catch (err) {
      setError(formatFirestoreErrorMessage(err));
    }
  };

  const handleDeleteConversation = async (convId: string) => {
    if (!user) return;
    setError(null);
    try {
      const msgsSnap = await getDocs(
        query(collection(db, 'aiConversations', convId, 'messages'), where('userId', '==', user.uid))
      );
      for (const m of msgsSnap.docs) {
        await deleteDoc(doc(db, 'aiConversations', convId, 'messages', m.id));
      }
      await deleteDoc(doc(db, 'aiConversations', convId));
      if (activeConvId === convId) setActiveConvId(null);
    } catch (err) {
      setError(formatFirestoreErrorMessage(err));
    }
  };

  const sendMessageToAi = async (promptText: string, alreadySavedUserMsg = false) => {
    if (!user) return;
    if (!systemConfig.aiEnabled) {
      setError('Tính năng Gia sư AI hiện đang được Quản trị viên tạm khóa để bảo trì hoặc kiểm tra định kỳ.');
      return;
    }

    const cleanPrompt = promptText.trim();
    if (cleanPrompt.length < 2) {
      setError('Vui lòng nhập câu hỏi rõ ràng trước khi gửi.');
      return;
    }

    setError(null);
    setFailedPrompt(null);
    setSending(true);

    try {
      let convId = activeConvId;
      if (!convId) {
        const ref = await addDoc(collection(db, 'aiConversations'), {
          userId: user.uid,
          className: profile?.className || profile?.homeroomClass || 'Chưa phân lớp',
          subject,
          title: `${subject}: ${cleanPrompt.slice(0, 48)}`,
          messageCount: 0,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        convId = ref.id;
        setActiveConvId(convId);
      }

      if (!alreadySavedUserMsg) {
        await addDoc(collection(db, 'aiConversations', convId, 'messages'), {
          userId: user.uid,
          role: 'user',
          content: cleanPrompt,
          thinkingMode: deepThinking ? 'high' : 'medium',
          createdAt: serverTimestamp(),
        });
        setInput('');
      }

      const linkedThink = thinkLogs.find((t) => t.id === selectedThinkId);
      const historyPayload = messages.map((m) => ({ role: m.role, content: m.content }));

      const res = await askAiCoach({
        subject,
        message: cleanPrompt,
        history: historyPayload,
        initialThought: linkedThink
          ? `${linkedThink.initialThought} | Phương án: ${linkedThink.proposedSolution}`
          : undefined,
        deepThinking,
        customGuidance: systemConfig.aiSystemGuidance,
      });

      await addDoc(collection(db, 'aiConversations', convId, 'messages'), {
        userId: user.uid,
        role: 'assistant',
        content: res.reply.slice(0, 12000),
        thinkingMode: deepThinking ? 'high' : 'medium',
        createdAt: serverTimestamp(),
      });

      const currentCount = messages.length + (alreadySavedUserMsg ? 1 : 2);
      await updateDoc(doc(db, 'aiConversations', convId), {
        title: messages.length === 0 ? `${subject}: ${cleanPrompt.slice(0, 48)}` : conversations.find((c) => c.id === convId)?.title || subject,
        messageCount: Math.min(500, currentCount),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      setFailedPrompt(cleanPrompt);
      setError(err instanceof Error ? err.message : 'Không thể kết nối với Gia sư AI.');
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessageToAi(input, false);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
      {/* Sidebar: Lịch sử trò chuyện */}
      <aside className="lg:col-span-4 bg-white rounded-2xl border border-[#D5EAFE] p-4 flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-[#0F2942]">Lịch sử trò chuyện AI Coach</h3>
          <button
            onClick={handleNewConversation}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#4C9FE0] hover:bg-[#1768AA] text-white text-xs font-semibold transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Phiên mới
          </button>
        </div>

        <div className="space-y-1.5 max-h-[420px] overflow-y-auto pr-1">
          {loadingConvs ? (
            <p className="text-xs text-[#54708C] py-4 text-center">Đang tải lịch sử...</p>
          ) : conversations.length === 0 ? (
            <p className="text-xs text-[#54708C] py-6 text-center">
              Chưa có cuộc trò chuyện nào. Hãy đặt câu hỏi đầu tiên cho Gia sư AI!
            </p>
          ) : (
            conversations.map((conv) => (
              <div
                key={conv.id}
                className={`flex items-center justify-between gap-2 p-2.5 rounded-xl border transition-colors ${
                  activeConvId === conv.id
                    ? 'bg-[#EAF5FF] border-[#4C9FE0]'
                    : 'bg-white border-transparent hover:bg-[#EAF5FF]/50'
                }`}
              >
                <button
                  onClick={() => {
                    setActiveConvId(conv.id);
                    setSubject(conv.subject);
                    setError(null);
                    setFailedPrompt(null);
                  }}
                  className="text-left flex-1 min-w-0 cursor-pointer"
                >
                  <p className="text-xs font-semibold text-[#0F2942] truncate">{conv.title}</p>
                  <p className="text-[11px] text-[#54708C] mt-0.5">
                    {conv.subject} · {conv.messageCount} tin nhắn
                  </p>
                </button>
                <button
                  onClick={() => handleDeleteConversation(conv.id)}
                  aria-label="Xóa cuộc trò chuyện"
                  className="p-1.5 rounded-lg text-[#54708C] hover:text-[#D71920] hover:bg-red-50 cursor-pointer shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))
          )}
        </div>
      </aside>

      {/* Main Chat Panel */}
      <div className="lg:col-span-8 bg-white rounded-2xl border border-[#D5EAFE] flex flex-col min-h-[540px]">
        <div className="p-4 border-b border-[#EAF5FF] flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="px-3 py-1.5 rounded-lg border border-[#D5EAFE] bg-[#EAF5FF]/50 text-xs font-semibold text-[#0F2942]"
            >
              {HIGH_SCHOOL_SUBJECTS.map((s) => (
                <option key={s} value={s}>
                  Môn: {s}
                </option>
              ))}
            </select>

            {thinkLogs.length > 0 && (
              <select
                value={selectedThinkId}
                onChange={(e) => setSelectedThinkId(e.target.value)}
                className="px-3 py-1.5 rounded-lg border border-[#D5EAFE] bg-[#DDF5EC]/50 text-xs font-medium text-[#0F6B4B] max-w-[240px]"
              >
                <option value="">Đính kèm suy nghĩ Think First (tùy chọn)</option>
                {thinkLogs.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.subject}: {t.question.slice(0, 36)}
                  </option>
                ))}
              </select>
            )}
          </div>

          <button
            type="button"
            onClick={() => setDeepThinking((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              deepThinking ? 'bg-[#1768AA] text-white' : 'bg-[#EAF5FF] text-[#1768AA]'
            }`}
          >
            <BrainCircuit className="w-3.5 h-3.5" />
            {deepThinking ? 'Tư duy sâu: Bật' : 'Tư duy nhanh'}
          </button>
        </div>

        <div className="flex-1 p-4 sm:p-5 space-y-4 overflow-y-auto max-h-[430px]">
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-10 px-4">
              <div className="w-12 h-12 rounded-2xl bg-[#EAF5FF] text-[#1768AA] flex items-center justify-center mb-3">
                <Bot className="w-6 h-6" />
              </div>
              <h4 className="text-base font-bold text-[#0F2942]">Gia sư AI – Định hướng từng bước</h4>
              <p className="text-xs sm:text-sm text-[#54708C] max-w-md mt-1.5 leading-relaxed">
                Em hãy chia sẻ điều em đã tự suy nghĩ hoặc chỗ đang vướng mắc. Gia sư AI sẽ giải thích bản chất, gợi ý từng bước và đặt câu hỏi định hướng thay vì làm bài hộ.
              </p>
            </div>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {msg.role === 'assistant' && (
                  <div className="w-8 h-8 rounded-xl bg-[#1768AA] text-white flex items-center justify-center shrink-0 mt-0.5">
                    <Bot className="w-4 h-4" />
                  </div>
                )}
                <div
                  className={`max-w-[82%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                    msg.role === 'user'
                      ? 'bg-[#4C9FE0] text-white'
                      : 'bg-[#EAF5FF] text-[#0F2942] border border-[#D5EAFE]'
                  }`}
                >
                  {msg.content}
                </div>
                {msg.role === 'user' && (
                  <div className="w-8 h-8 rounded-xl bg-[#D5EAFE] text-[#1768AA] flex items-center justify-center shrink-0 mt-0.5">
                    <UserIcon className="w-4 h-4" />
                  </div>
                )}
              </div>
            ))
          )}

          {sending && (
            <div className="flex items-center gap-2.5 text-xs text-[#1768AA] font-medium">
              <Bot className="w-4 h-4 animate-bounce" />
              <span>Gia sư AI đang phân tích và soạn gợi ý từng bước...</span>
            </div>
          )}
        </div>

        {error && (
          <div className="mx-4 mb-2 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-[#D71920] flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
            {failedPrompt && (
              <button
                type="button"
                onClick={() => sendMessageToAi(failedPrompt, true)}
                disabled={sending}
                className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-[#D71920] text-white font-semibold cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Gửi lại
              </button>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} className="p-4 border-t border-[#EAF5FF] flex gap-2.5">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={sending}
            placeholder="Nhập câu hỏi hoặc phần bài tập em cần gợi ý..."
            className="flex-1 px-4 py-2.5 rounded-xl border border-[#D5EAFE] bg-[#EAF5FF]/40 text-sm focus:outline-none focus:ring-2 focus:ring-[#4C9FE0]"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#1768AA] hover:bg-[#12548A] text-white text-sm font-semibold disabled:opacity-50 transition-colors cursor-pointer shrink-0"
          >
            <Send className="w-4 h-4" />
            Gửi
          </button>
        </form>
      </div>
    </div>
  );
};
