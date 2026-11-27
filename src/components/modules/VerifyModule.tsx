import React, { useEffect, useState } from 'react';
import {
  collection,
  addDoc,
  query,
  where,
  orderBy,
  onSnapshot,
  serverTimestamp,
} from 'firebase/firestore';
import { ShieldCheck, SearchCheck, AlertCircle, CheckCircle2, AlertTriangle, XCircle } from 'lucide-react';
import { db, OperationType, handleFirestoreError, formatFirestoreErrorMessage } from '../../lib/firebase';
import { requestVerifyChecklist } from '../../lib/api';
import { useAuth } from '../../contexts/AuthContext';
import { HIGH_SCHOOL_SUBJECTS, VerificationLog } from '../../types/edusmart';

export const VerifyModule: React.FC = () => {
  const { user, profile } = useAuth();
  const [logs, setLogs] = useState<VerificationLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [subject, setSubject] = useState<string>(HIGH_SCHOOL_SUBJECTS[0]);
  const [aiAnswer, setAiAnswer] = useState('');
  const [claimToVerify, setClaimToVerify] = useState('');
  const [textbookRef, setTextbookRef] = useState('');
  const [referenceSource, setReferenceSource] = useState('');
  const [accuracyRating, setAccuracyRating] = useState<'accurate' | 'partial' | 'inaccurate'>('accurate');
  const [reasoning, setReasoning] = useState('');

  const [checklist, setChecklist] = useState<string | null>(null);
  const [loadingChecklist, setLoadingChecklist] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user || !user.emailVerified) {
      setLoading(false);
      return;
    }

    const q = query(
      collection(db, 'verifications'),
      where('userId', '==', user.uid),
      orderBy('createdAt', 'desc')
    );

    const unsub = onSnapshot(
      q,
      (snap) => {
        setLogs(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<VerificationLog, 'id'>) })));
        setLoading(false);
      },
      (err) => {
        setLoading(false);
        setError(formatFirestoreErrorMessage(err));
        handleFirestoreError(err, OperationType.LIST, 'verifications');
      }
    );
    return () => unsub();
  }, [user]);

  const handleGetChecklist = async () => {
    if (aiAnswer.trim().length < 3 || claimToVerify.trim().length < 3) {
      setError('Vui lòng nhập câu trả lời AI và thông tin cần kiểm chứng trước khi tạo gợi ý đối chiếu.');
      return;
    }
    setError(null);
    setLoadingChecklist(true);
    try {
      const res = await requestVerifyChecklist({
        subject,
        aiAnswer: aiAnswer.trim(),
        claimToVerify: claimToVerify.trim(),
        textbookRef: textbookRef.trim(),
      });
      setChecklist(res.checklist);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tạo tiêu chí đối chiếu.');
    } finally {
      setLoadingChecklist(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setError(null);

    if (
      aiAnswer.trim().length < 3 ||
      claimToVerify.trim().length < 3 ||
      textbookRef.trim().length < 2 ||
      reasoning.trim().length < 5
    ) {
      setError('Vui lòng điền đầy đủ thông tin kiểm chứng, đối chiếu SGK và lý do đồng ý/không đồng ý.');
      return;
    }

    setSaving(true);
    try {
      await addDoc(collection(db, 'verifications'), {
        userId: user.uid,
        className: profile?.className || profile?.homeroomClass || 'Chưa phân lớp',
        subject,
        aiAnswer: aiAnswer.trim().slice(0, 4000),
        claimToVerify: claimToVerify.trim().slice(0, 1500),
        textbookRef: textbookRef.trim().slice(0, 500),
        referenceSource: referenceSource.trim().slice(0, 500),
        accuracyRating,
        reasoning: reasoning.trim().slice(0, 3000),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setAiAnswer('');
      setClaimToVerify('');
      setTextbookRef('');
      setReferenceSource('');
      setReasoning('');
      setChecklist(null);
    } catch (err) {
      setError(formatFirestoreErrorMessage(err));
    } finally {
      setSaving(false);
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
          onSubmit={handleSubmit}
          className="lg:col-span-6 bg-white rounded-2xl border border-[#D5EAFE] p-5 sm:p-6 space-y-4"
        >
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#FEE2E2] text-[#D71920] flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[#0F2942]">Phiếu kiểm chứng thông tin AI</h3>
              <p className="text-xs text-[#54708C]">Luôn đối chiếu sách giáo khoa GDPT 2018 trước khi tin dùng</p>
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
            <label className="block text-xs font-semibold text-[#3E5871] mb-1.5">Câu trả lời nhận được từ AI</label>
            <textarea
              required
              rows={3}
              maxLength={4000}
              value={aiAnswer}
              onChange={(e) => setAiAnswer(e.target.value)}
              placeholder="Dán nội dung câu trả lời hoặc giải thích từ AI..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#D5EAFE] bg-[#EAF5FF]/40 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#3E5871] mb-1.5">
              Thông tin / luận điểm cụ thể cần kiểm chứng
            </label>
            <input
              type="text"
              required
              maxLength={1500}
              value={claimToVerify}
              onChange={(e) => setClaimToVerify(e.target.value)}
              placeholder="Ví dụ: Công thức tính chu kỳ con lắc đơn hoặc mốc thời gian lịch sử..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#D5EAFE] bg-[#EAF5FF]/40 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#3E5871] mb-1.5">Đối chiếu Sách giáo khoa</label>
              <input
                type="text"
                required
                maxLength={500}
                value={textbookRef}
                onChange={(e) => setTextbookRef(e.target.value)}
                placeholder="Ví dụ: SGK Vật lý 11, Bài 3, trang 22"
                className="w-full px-3 py-2.5 rounded-xl border border-[#D5EAFE] bg-[#EAF5FF]/40 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#3E5871] mb-1.5">Tài liệu tham khảo khác</label>
              <input
                type="text"
                maxLength={500}
                value={referenceSource}
                onChange={(e) => setReferenceSource(e.target.value)}
                placeholder="Sách bài tập, tài liệu giáo viên..."
                className="w-full px-3 py-2.5 rounded-xl border border-[#D5EAFE] bg-[#EAF5FF]/40 text-sm"
              />
            </div>
          </div>

          <div>
            <button
              type="button"
              onClick={handleGetChecklist}
              disabled={loadingChecklist}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#EAF5FF] hover:bg-[#D5EAFE] text-[#1768AA] text-xs font-semibold transition-colors cursor-pointer"
            >
              <SearchCheck className="w-4 h-4" />
              {loadingChecklist ? 'Đang tạo tiêu chí...' : 'Gợi ý 3 điểm cần soi kỹ trong SGK'}
            </button>
          </div>

          {checklist && (
            <div className="p-3.5 rounded-xl bg-[#EAF5FF] border border-[#D5EAFE] text-xs text-[#0F2942] whitespace-pre-wrap leading-relaxed">
              {checklist}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-[#3E5871] mb-1.5">Đánh giá độ chính xác</label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'accurate', label: 'Chính xác' },
                { id: 'partial', label: 'Đúng một phần' },
                { id: 'inaccurate', label: 'Chưa chính xác' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setAccuracyRating(opt.id as 'accurate' | 'partial' | 'inaccurate')}
                  className={`py-2 px-3 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                    accuracyRating === opt.id
                      ? 'bg-[#1768AA] text-white border-[#1768AA]'
                      : 'bg-white text-[#3E5871] border-[#D5EAFE] hover:bg-[#EAF5FF]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#3E5871] mb-1.5">
              Giải thích lý do đồng ý hoặc không đồng ý
            </label>
            <textarea
              required
              rows={3}
              maxLength={3000}
              value={reasoning}
              onChange={(e) => setReasoning(e.target.value)}
              placeholder="Ghi rõ nội dung nào khớp với SGK, nội dung nào AI nêu thiếu điều kiện hoặc nhầm lẫn..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#D5EAFE] bg-[#EAF5FF]/40 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full py-2.5 px-5 rounded-xl bg-[#D71920] hover:bg-[#b5141a] text-white text-sm font-semibold disabled:opacity-60 transition-colors cursor-pointer"
          >
            {saving ? 'Đang lưu kết quả kiểm chứng...' : 'Lưu kết quả kiểm chứng'}
          </button>
        </form>

        <div className="lg:col-span-6 space-y-3">
          <h3 className="text-base font-bold text-[#0F2942]">Nhật ký kiểm chứng đã thực hiện</h3>
          {loading ? (
            <div className="bg-white rounded-2xl border border-[#D5EAFE] p-8 text-center text-sm text-[#54708C]">
              Đang tải dữ liệu kiểm chứng...
            </div>
          ) : logs.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#D5EAFE] p-8 text-center text-sm text-[#54708C]">
              Chưa có hồ sơ kiểm chứng nào. Hãy thực hành đối chiếu một câu trả lời AI với sách giáo khoa.
            </div>
          ) : (
            logs.map((item) => (
              <div key={item.id} className="bg-white rounded-2xl border border-[#D5EAFE] p-5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#1768AA]">{item.subject}</span>
                  {item.accuracyRating === 'accurate' && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F6B4B] bg-[#DDF5EC] px-2.5 py-1 rounded-lg">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Chính xác
                    </span>
                  )}
                  {item.accuracyRating === 'partial' && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-800 bg-amber-50 px-2.5 py-1 rounded-lg">
                      <AlertTriangle className="w-3.5 h-3.5" /> Đúng một phần
                    </span>
                  )}
                  {item.accuracyRating === 'inaccurate' && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#D71920] bg-red-50 px-2.5 py-1 rounded-lg">
                      <XCircle className="w-3.5 h-3.5" /> Chưa chính xác
                    </span>
                  )}
                </div>

                <p className="text-sm font-bold text-[#0F2942]">{item.claimToVerify}</p>
                <p className="text-xs text-[#54708C]">
                  <strong>Đối chiếu SGK:</strong> {item.textbookRef}
                  {item.referenceSource ? ` · Nguồn khác: ${item.referenceSource}` : ''}
                </p>
                <p className="text-xs sm:text-sm text-[#3E5871] bg-[#EAF5FF]/50 p-3 rounded-xl">
                  <strong>Nhận định:</strong> {item.reasoning}
                </p>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
