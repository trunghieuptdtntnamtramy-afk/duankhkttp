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
import { ClipboardCheck, AlertCircle, CheckCircle2 } from 'lucide-react';
import { db, OperationType, handleFirestoreError, formatFirestoreErrorMessage } from '../lib/firebase';
import { useAuth } from '../contexts/AuthContext';
import { VerificationGate } from '../components/VerificationGate';
import { PrePostComparisonChart } from '../components/Charts';
import { NavTab, SurveyRecord } from '../types/edusmart';

export const SurveyPage: React.FC<{ onNavigate: (tab: NavTab) => void }> = ({ onNavigate }) => {
  const { user, profile } = useAuth();
  const [phase, setPhase] = useState<'pre' | 'post'>('pre');
  const [records, setRecords] = useState<SurveyRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Likert scales 1..5
  const [selfStudyScore, setSelfStudyScore] = useState(3);
  const [planningScore, setPlanningScore] = useState(3);
  const [independentThinkingScore, setIndependentThinkingScore] = useState(3);
  const [aiDependenceScore, setAiDependenceScore] = useState(3);
  const [factCheckScore, setFactCheckScore] = useState(3);
  const [responsibleAiScore, setResponsibleAiScore] = useState(4);
  const [effectivenessScore, setEffectivenessScore] = useState(4);

  // MCQ & Essay
  const [habitChoice, setHabitChoice] = useState('Học vào giờ tự học buổi tối tại ký túc xá');
  const [aiUsageChoice, setAiUsageChoice] = useState('Chỉ hỏi gợi ý sau khi tự suy nghĩ');
  const [essayResponse, setEssayResponse] = useState('');

  useEffect(() => {
    if (!user || !user.emailVerified) {
      setLoading(false);
      return;
    }

    const q = query(
      collection(db, 'surveys'),
      where('userId', '==', user.uid),
      orderBy('submittedAt', 'desc')
    );

    const unsub = onSnapshot(
      q,
      (snap) => {
        setRecords(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SurveyRecord, 'id'>) })));
        setLoading(false);
      },
      (err) => {
        setLoading(false);
        setError(formatFirestoreErrorMessage(err));
        handleFirestoreError(err, OperationType.LIST, 'surveys');
      }
    );

    return () => unsub();
  }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setError(null);
    setSuccessMsg(null);
    setSubmitting(true);

    try {
      await addDoc(collection(db, 'surveys'), {
        userId: user.uid,
        studentName: profile?.fullName || user.displayName || 'Học sinh',
        className: profile?.className || profile?.homeroomClass || 'Chưa phân lớp',
        phase,
        selfStudyScore,
        planningScore,
        independentThinkingScore,
        aiDependenceScore,
        factCheckScore,
        responsibleAiScore,
        effectivenessScore,
        mcqSummary: `Thói quen: ${habitChoice} | Sử dụng AI: ${aiUsageChoice}`.slice(0, 1000),
        essayResponse: essayResponse.trim().slice(0, 3000),
        submittedAt: serverTimestamp(),
      });
      setEssayResponse('');
      setSuccessMsg(
        phase === 'pre'
          ? 'Đã lưu phiếu Khảo sát TRƯỚC khi sử dụng vào cơ sở dữ liệu!'
          : 'Đã lưu phiếu Khảo sát SAU khi sử dụng vào cơ sở dữ liệu!'
      );
    } catch (err) {
      setError(formatFirestoreErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const preLatest = records.find((r) => r.phase === 'pre');
  const postLatest = records.find((r) => r.phase === 'post');

  const comparisonMetrics = [
    {
      label: 'Thói quen & chủ động tự học',
      pre: preLatest?.selfStudyScore ?? 0,
      post: postLatest?.selfStudyScore ?? 0,
    },
    {
      label: 'Khả năng lập kế hoạch học tập',
      pre: preLatest?.planningScore ?? 0,
      post: postLatest?.planningScore ?? 0,
    },
    {
      label: 'Khả năng tư duy độc lập',
      pre: preLatest?.independentThinkingScore ?? 0,
      post: postLatest?.independentThinkingScore ?? 0,
    },
    {
      label: 'Khả năng kiểm chứng thông tin',
      pre: preLatest?.factCheckScore ?? 0,
      post: postLatest?.factCheckScore ?? 0,
    },
    {
      label: 'Sử dụng AI có trách nhiệm',
      pre: preLatest ? Math.max(1, 6 - (preLatest.aiDependenceScore ?? 3)) : 0,
      post: postLatest?.responsibleAiScore ?? 0,
    },
  ];

  const renderScaleField = (label: string, value: number, onChange: (n: number) => void) => (
    <div className="p-4 rounded-xl bg-[#EAF5FF]/50 border border-[#D5EAFE] space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs sm:text-sm font-semibold text-[#0F2942]">{label}</span>
        <span className="font-mono tabular-nums text-xs font-bold text-[#1768AA]">{value}/5</span>
      </div>
      <div className="grid grid-cols-5 gap-2">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => onChange(n)}
            className={`py-2 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
              value === n
                ? 'bg-[#1768AA] text-white border-[#1768AA]'
                : 'bg-white text-[#3E5871] border-[#D5EAFE] hover:bg-[#EAF5FF]'
            }`}
          >
            {n}
          </button>
        ))}
      </div>
      <div className="flex justify-between text-[11px] text-[#54708C]">
        <span>1: Rất thấp</span>
        <span>5: Rất tốt</span>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-3xl border border-[#D5EAFE] p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#D5EAFE] text-[#1768AA] flex items-center justify-center">
              <ClipboardCheck className="w-6 h-6" />
            </div>
            <div>
              <h1 className="font-display text-2xl font-bold text-[#0F2942]">Khảo sát Năng lực Tự học & Sử dụng AI</h1>
              <p className="text-sm text-[#54708C]">
                Dữ liệu được lưu riêng cho từng học sinh kèm mốc thời gian để so sánh sự tiến bộ trước và sau khi dùng EDU SMART
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 p-1 bg-[#EAF5FF] rounded-xl">
            <button
              onClick={() => setPhase('pre')}
              className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                phase === 'pre' ? 'bg-[#1768AA] text-white' : 'text-[#3E5871]'
              }`}
            >
              A. Khảo sát TRƯỚC
            </button>
            <button
              onClick={() => setPhase('post')}
              className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                phase === 'post' ? 'bg-[#0F6B4B] text-white' : 'text-[#3E5871]'
              }`}
            >
              B. Khảo sát SAU
            </button>
          </div>
        </div>
      </div>

      <VerificationGate onNavigate={onNavigate}>
        {error && (
          <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-[#D71920] text-sm flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {successMsg && (
          <div className="p-4 rounded-xl bg-[#DDF5EC] border border-[#86EFAC] text-[#0F6B4B] text-sm flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleSubmit}
            className="lg:col-span-7 bg-white rounded-2xl border border-[#D5EAFE] p-5 sm:p-6 space-y-5"
          >
            <h2 className="text-lg font-bold text-[#0F2942]">
              {phase === 'pre'
                ? 'A. PHIẾU KHẢO SÁT TRƯỚC KHI SỬ DỤNG EDU SMART'
                : 'B. PHIẾU KHẢO SÁT SAU KHI SỬ DỤNG EDU SMART'}
            </h2>

            {/* Trắc nghiệm */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#3E5871] mb-1.5">
                  {phase === 'pre' ? 'Thói quen tự học hiện nay của em' : 'Sự thay đổi thói quen tự học'}
                </label>
                <select
                  value={habitChoice}
                  onChange={(e) => setHabitChoice(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#D5EAFE] bg-[#EAF5FF]/40 text-xs sm:text-sm"
                >
                  <option>Học vào giờ tự học buổi tối tại ký túc xá</option>
                  <option>Có kế hoạch theo tuần và bám sát mục tiêu</option>
                  <option>Chỉ học khi sắp kiểm tra hoặc có bài tập gấp</option>
                  <option>Thường xuyên tự tổng hợp lại kiến thức bằng sơ đồ</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#3E5871] mb-1.5">
                  {phase === 'pre' ? 'Thói quen sử dụng công cụ AI' : 'Cách sử dụng AI sau khi học theo 5T'}
                </label>
                <select
                  value={aiUsageChoice}
                  onChange={(e) => setAiUsageChoice(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#D5EAFE] bg-[#EAF5FF]/40 text-xs sm:text-sm"
                >
                  <option>Chỉ hỏi gợi ý sau khi tự suy nghĩ</option>
                  <option>Luôn đối chiếu câu trả lời AI với SGK</option>
                  <option>Thường hỏi đáp án ngay khi gặp bài khó</option>
                  <option>Chưa từng sử dụng AI vào việc học</option>
                </select>
              </div>
            </div>

            {/* Thang đánh giá */}
            <div className="space-y-3">
              {renderScaleField(
                phase === 'pre'
                  ? '1. Mức độ chủ động và thói quen tự học'
                  : '1. Mức độ chủ động học tập sau khi sử dụng',
                selfStudyScore,
                setSelfStudyScore
              )}
              {renderScaleField('2. Khả năng lập kế hoạch học tập', planningScore, setPlanningScore)}
              {renderScaleField('3. Khả năng tư duy độc lập trước khi hỏi AI', independentThinkingScore, setIndependentThinkingScore)}
              {phase === 'pre'
                ? renderScaleField('4. Mức độ phụ thuộc vào AI khi làm bài (1: Rất ít - 5: Rất nhiều)', aiDependenceScore, setAiDependenceScore)
                : renderScaleField('4. Khả năng sử dụng AI có trách nhiệm', responsibleAiScore, setResponsibleAiScore)}
              {renderScaleField('5. Khả năng kiểm chứng thông tin với SGK', factCheckScore, setFactCheckScore)}
              {phase === 'post' &&
                renderScaleField('6. Đánh giá hiệu quả chung của nền tảng EDU SMART', effectivenessScore, setEffectivenessScore)}
            </div>

            {/* Tự luận */}
            <div>
              <label className="block text-xs font-semibold text-[#3E5871] mb-1.5">
                {phase === 'pre'
                  ? 'Những khó khăn lớn nhất trong quá trình tự học của em tại trường nội trú:'
                  : 'Nhận xét chi tiết về hiệu quả EDU SMART và đề xuất cải thiện:'}
              </label>
              <textarea
                rows={4}
                maxLength={3000}
                value={essayResponse}
                onChange={(e) => setEssayResponse(e.target.value)}
                placeholder="Chia sẻ trung thực suy nghĩ của em..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#D5EAFE] bg-[#EAF5FF]/40 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-xl bg-[#1768AA] hover:bg-[#12548A] text-white text-sm font-bold disabled:opacity-60 transition-colors cursor-pointer"
            >
              {submitting ? 'Đang lưu kết quả khảo sát...' : 'Gửi & Lưu kết quả khảo sát'}
            </button>
          </form>

          <div className="lg:col-span-5 space-y-5">
            <PrePostComparisonChart metrics={comparisonMetrics} />

            <div className="bg-white rounded-2xl border border-[#D5EAFE] p-5 space-y-3">
              <h3 className="text-base font-bold text-[#0F2942]">Lịch sử khảo sát của em</h3>
              {loading ? (
                <p className="text-xs text-[#54708C]">Đang tải lịch sử khảo sát...</p>
              ) : records.length === 0 ? (
                <p className="text-xs text-[#54708C]">Chưa có phiếu khảo sát nào được gửi.</p>
              ) : (
                <div className="space-y-2.5">
                  {records.map((rec) => (
                    <div key={rec.id} className="p-3.5 rounded-xl bg-[#EAF5FF]/60 border border-[#D5EAFE] text-xs space-y-1">
                      <div className="flex items-center justify-between font-bold text-[#0F2942]">
                        <span>{rec.phase === 'pre' ? 'Khảo sát TRƯỚC' : 'Khảo sát SAU'}</span>
                        <span className="font-mono tabular-nums text-[#1768AA]">
                          Tự học {rec.selfStudyScore}/5 · Tư duy {rec.independentThinkingScore}/5
                        </span>
                      </div>
                      {rec.mcqSummary && <p className="text-[#3E5871]">{rec.mcqSummary}</p>}
                      {rec.essayResponse && (
                        <p className="text-[#54708C] italic">“{rec.essayResponse}”</p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </VerificationGate>
    </div>
  );
};
