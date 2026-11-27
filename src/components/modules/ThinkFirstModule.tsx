import React, { useEffect, useState } from 'react';
import {
  collection,
  addDoc,
  updateDoc,
  doc,
  query,
  where,
  orderBy,
  onSnapshot,
  serverTimestamp,
} from 'firebase/firestore';
import { Brain, Lock, Sparkles, AlertCircle, Save } from 'lucide-react';
import { db, OperationType, handleFirestoreError, formatFirestoreErrorMessage } from '../../lib/firebase';
import { compareThinkFirst } from '../../lib/api';
import { useAuth } from '../../contexts/AuthContext';
import { HIGH_SCHOOL_SUBJECTS, ThinkLog } from '../../types/edusmart';

export const ThinkFirstModule: React.FC = () => {
  const { user, profile } = useAuth();
  const [logs, setLogs] = useState<ThinkLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [subject, setSubject] = useState<string>(HIGH_SCHOOL_SUBJECTS[0]);
  const [question, setQuestion] = useState('');
  const [initialThought, setInitialThought] = useState('');
  const [proposedSolution, setProposedSolution] = useState('');
  const [saving, setSaving] = useState(false);

  const [comparingId, setComparingId] = useState<string | null>(null);
  const [reflectionMap, setReflectionMap] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!user || !user.emailVerified) {
      setLoading(false);
      return;
    }

    const q = query(
      collection(db, 'thinkLogs'),
      where('userId', '==', user.uid),
      orderBy('createdAt', 'desc')
    );

    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ThinkLog, 'id'>) }));
        setLogs(list);
        setLoading(false);
      },
      (err) => {
        setLoading(false);
        setError(formatFirestoreErrorMessage(err));
        handleFirestoreError(err, OperationType.LIST, 'thinkLogs');
      }
    );

    return () => unsub();
  }, [user]);

  const handleSaveInitial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setError(null);

    if (question.trim().length < 3 || initialThought.trim().length < 5 || proposedSolution.trim().length < 3) {
      setError('Em cần nhập câu hỏi (ít nhất 3 ký tự), suy nghĩ ban đầu (ít nhất 5 ký tự) và phương án giải quyết.');
      return;
    }

    setSaving(true);
    try {
      await addDoc(collection(db, 'thinkLogs'), {
        userId: user.uid,
        className: profile?.className || profile?.homeroomClass || 'Chưa phân lớp',
        subject,
        question: question.trim().slice(0, 2000),
        initialThought: initialThought.trim().slice(0, 4000),
        proposedSolution: proposedSolution.trim().slice(0, 4000),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setQuestion('');
      setInitialThought('');
      setProposedSolution('');
    } catch (err) {
      setError(formatFirestoreErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleCompareWithAi = async (item: ThinkLog) => {
    setError(null);
    setComparingId(item.id);
    try {
      const res = await compareThinkFirst({
        subject: item.subject,
        question: item.question,
        initialThought: item.initialThought,
        proposedSolution: item.proposedSolution,
      });
      await updateDoc(doc(db, 'thinkLogs', item.id), {
        aiComparison: res.comparison.slice(0, 5000),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể phân tích đối chiếu với AI.');
    } finally {
      setComparingId(null);
    }
  };

  const handleSaveReflection = async (item: ThinkLog) => {
    const text = (reflectionMap[item.id] ?? item.reflection ?? '').trim();
    if (!text) {
      setError('Vui lòng nhập nhận xét tự rút kinh nghiệm trước khi lưu.');
      return;
    }
    setError(null);
    try {
      await updateDoc(doc(db, 'thinkLogs', item.id), {
        reflection: text.slice(0, 2000),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      setError(formatFirestoreErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-[#D71920] text-sm flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleSaveInitial}
          className="lg:col-span-5 bg-white rounded-2xl border border-[#D5EAFE] p-5 sm:p-6 space-y-4"
        >
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#DDF5EC] text-[#0F6B4B] flex items-center justify-center">
              <Brain className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[#0F2942]">Ghi lại suy nghĩ trước khi hỏi AI</h3>
              <p className="text-xs text-[#54708C]">Câu trả lời ban đầu sẽ được khóa bảo toàn để đối chiếu</p>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#3E5871] mb-1.5">Môn học</label>
            <select
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-[#D5EAFE] bg-[#EAF5FF]/40 text-sm"
            >
              {HIGH_SCHOOL_SUBJECTS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#3E5871] mb-1.5">Câu hỏi / Bài tập cần giải quyết</label>
            <textarea
              required
              rows={3}
              maxLength={2000}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Nhập đề bài hoặc câu hỏi học tập..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#D5EAFE] bg-[#EAF5FF]/40 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#3E5871] mb-1.5">
              Suy nghĩ ban đầu của em (Bắt buộc lưu cố định)
            </label>
            <textarea
              required
              rows={3}
              maxLength={4000}
              value={initialThought}
              onChange={(e) => setInitialThought(e.target.value)}
              placeholder="Em đang hiểu đề bài theo hướng nào? Đã nhớ ra công thức hay kiến thức liên quan gì?"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#D5EAFE] bg-[#EAF5FF]/40 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#3E5871] mb-1.5">Phương án giải quyết dự kiến</label>
            <textarea
              required
              rows={3}
              maxLength={4000}
              value={proposedSolution}
              onChange={(e) => setProposedSolution(e.target.value)}
              placeholder="Trình bày các bước dự kiến hoặc kết quả em tự tính được..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#D5EAFE] bg-[#EAF5FF]/40 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#0F6B4B] hover:bg-[#0b5239] text-white text-sm font-semibold disabled:opacity-60 transition-colors cursor-pointer"
          >
            <Lock className="w-4 h-4" />
            {saving ? 'Đang lưu câu trả lời ban đầu...' : 'Lưu suy nghĩ ban đầu'}
          </button>
        </form>

        <div className="lg:col-span-7 space-y-4">
          {loading ? (
            <div className="bg-white rounded-2xl border border-[#D5EAFE] p-8 text-center text-sm text-[#54708C]">
              Đang tải nhật ký Think First...
            </div>
          ) : logs.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#D5EAFE] p-8 text-center text-sm text-[#54708C]">
              Chưa có nhật ký tư duy nào. Hãy tự suy nghĩ và lưu bản nháp đầu tiên trước khi tham khảo AI.
            </div>
          ) : (
            logs.map((item) => (
              <div key={item.id} className="bg-white rounded-2xl border border-[#D5EAFE] p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#1768AA]">{item.subject}</span>
                  <span className="inline-flex items-center gap-1 text-xs text-[#0F6B4B] font-medium">
                    <Lock className="w-3.5 h-3.5" /> Đã khóa suy nghĩ ban đầu
                  </span>
                </div>

                <div>
                  <h4 className="text-sm font-bold text-[#0F2942] mb-1">Câu hỏi:</h4>
                  <p className="text-sm text-[#3E5871] whitespace-pre-wrap">{item.question}</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="p-3.5 rounded-xl bg-[#EAF5FF]/60 border border-[#D5EAFE]">
                    <p className="text-xs font-bold text-[#1768AA] mb-1">Suy nghĩ ban đầu</p>
                    <p className="text-xs sm:text-sm text-[#0F2942] whitespace-pre-wrap">{item.initialThought}</p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-[#DDF5EC]/60 border border-[#B7E8D4]">
                    <p className="text-xs font-bold text-[#0F6B4B] mb-1">Phương án tự đề xuất</p>
                    <p className="text-xs sm:text-sm text-[#0F2942] whitespace-pre-wrap">{item.proposedSolution}</p>
                  </div>
                </div>

                {!item.aiComparison ? (
                  <button
                    onClick={() => handleCompareWithAi(item)}
                    disabled={comparingId === item.id}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#4C9FE0] hover:bg-[#1768AA] text-white text-xs sm:text-sm font-semibold disabled:opacity-60 transition-colors cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4" />
                    {comparingId === item.id
                      ? 'Đang đối chiếu với Gia sư AI...'
                      : 'Đối chiếu suy nghĩ ban đầu với AI'}
                  </button>
                ) : (
                  <div className="p-4 rounded-xl bg-[#EAF5FF] border border-[#D5EAFE] space-y-2">
                    <p className="text-xs font-bold text-[#1768AA]">Nhận xét đối chiếu từ Gia sư AI</p>
                    <div className="text-xs sm:text-sm text-[#0F2942] whitespace-pre-wrap leading-relaxed">
                      {item.aiComparison}
                    </div>
                  </div>
                )}

                <div className="pt-2 border-t border-[#EAF5FF] space-y-2">
                  <label className="block text-xs font-semibold text-[#3E5871]">
                    So sánh & tự rút kinh nghiệm sau khi AI hỗ trợ:
                  </label>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      maxLength={2000}
                      value={reflectionMap[item.id] ?? item.reflection ?? ''}
                      onChange={(e) => setReflectionMap((prev) => ({ ...prev, [item.id]: e.target.value }))}
                      placeholder="Em nhận ra mình đúng ở đâu và cần bổ sung điều gì?"
                      className="flex-1 px-3 py-2 rounded-xl border border-[#D5EAFE] bg-[#EAF5FF]/30 text-xs sm:text-sm"
                    />
                    <button
                      onClick={() => handleSaveReflection(item)}
                      className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#1768AA] text-white text-xs font-semibold cursor-pointer shrink-0"
                    >
                      <Save className="w-3.5 h-3.5" />
                      Lưu nhận xét
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
