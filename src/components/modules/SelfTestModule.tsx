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
import { CheckSquare, Sparkles, AlertCircle, Award, RotateCcw } from 'lucide-react';
import { db, OperationType, handleFirestoreError, formatFirestoreErrorMessage } from '../../lib/firebase';
import { generateSelfTestQuiz, requestQuizFeedback } from '../../lib/api';
import { useAuth } from '../../contexts/AuthContext';
import { HIGH_SCHOOL_SUBJECTS, QuizQuestion, QuizResult } from '../../types/edusmart';

export const SelfTestModule: React.FC = () => {
  const { user, profile } = useAuth();

  const [grade, setGrade] = useState<'10' | '11' | '12'>('11');
  const [subject, setSubject] = useState<string>(HIGH_SCHOOL_SUBJECTS[0]);
  const [topic, setTopic] = useState('');
  const [questionCount, setQuestionCount] = useState(6);

  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [graded, setGraded] = useState(false);
  const [scoreInfo, setScoreInfo] = useState<{
    correctCount: number;
    scorePercent: number;
    weakTopics: string[];
    suggestion: string;
  } | null>(null);

  const [generating, setGenerating] = useState(false);
  const [grading, setGrading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<QuizResult[]>([]);

  useEffect(() => {
    if (!user || !user.emailVerified) return;

    const q = query(
      collection(db, 'quizResults'),
      where('userId', '==', user.uid),
      orderBy('createdAt', 'desc')
    );

    const unsub = onSnapshot(
      q,
      (snap) => {
        setHistory(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<QuizResult, 'id'>) })));
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'quizResults');
      }
    );
    return () => unsub();
  }, [user]);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (topic.trim().length < 2) {
      setError('Em hãy nhập tên bài học hoặc chủ đề cần tự kiểm tra.');
      return;
    }

    setGenerating(true);
    setQuestions([]);
    setAnswers({});
    setGraded(false);
    setScoreInfo(null);

    try {
      const res = await generateSelfTestQuiz({
        grade,
        subject,
        topic: topic.trim(),
        questionCount,
      });
      setQuestions(res.questions);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tạo đề tự kiểm tra.');
    } finally {
      setGenerating(false);
    }
  };

  const normalizeAnswer = (q: QuizQuestion, raw: string): string => {
    const val = raw.trim();
    if (q.type === 'mcq') {
      return val.slice(0, 1).toUpperCase();
    }
    return val.toLowerCase();
  };

  const handleSubmitQuiz = async () => {
    if (!user || questions.length === 0) return;
    setError(null);
    setGrading(true);

    try {
      let correctCount = 0;
      const weakSet = new Set<string>();

      for (const q of questions) {
        const userAns = answers[q.id] || '';
        const isCorrect =
          normalizeAnswer(q, userAns) === normalizeAnswer(q, q.correctAnswer);
        if (isCorrect) {
          correctCount += 1;
        } else if (q.subTopic) {
          weakSet.add(q.subTopic);
        }
      }

      const scorePercent = Math.round((correctCount / questions.length) * 100);
      const weakTopics = Array.from(weakSet).slice(0, 10);

      let suggestion = '';
      try {
        const fb = await requestQuizFeedback({
          subject,
          grade,
          topic: topic.trim(),
          scorePercent,
          weakTopics,
        });
        suggestion = fb.suggestion;
      } catch {
        suggestion =
          weakTopics.length > 0
            ? `Em hãy ôn tập lại trong SGK các phần: ${weakTopics.join(', ')}.`
            : 'Em đã nắm vững kiến thức trọng tâm của chủ đề này!';
      }

      await addDoc(collection(db, 'quizResults'), {
        userId: user.uid,
        studentName: profile?.fullName || user.displayName || 'Học sinh',
        className: profile?.className || profile?.homeroomClass || 'Chưa phân lớp',
        subject,
        grade,
        topic: topic.trim().slice(0, 200),
        totalQuestions: questions.length,
        correctCount,
        scorePercent,
        weakTopics,
        reviewSuggestions: suggestion.slice(0, 2000),
        createdAt: serverTimestamp(),
      });

      setScoreInfo({ correctCount, scorePercent, weakTopics, suggestion });
      setGraded(true);
    } catch (err) {
      setError(formatFirestoreErrorMessage(err));
    } finally {
      setGrading(false);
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

      {/* Generator Form */}
      <form
        onSubmit={handleGenerate}
        className="bg-white rounded-2xl border border-[#D5EAFE] p-5 sm:p-6 space-y-4"
      >
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-[#DDF5EC] text-[#0F6B4B] flex items-center justify-center">
            <CheckSquare className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-[#0F2942]">Tạo đề Tự kiểm tra đa dạng (Trắc nghiệm, Đúng/Sai, Trả lời ngắn)</h3>
            <p className="text-xs text-[#54708C]">Tự động chấm điểm, giải thích đáp án và chẩn đoán phần kiến thức cần ôn</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-xs font-semibold text-[#3E5871] mb-1.5">Khối lớp</label>
            <select
              value={grade}
              onChange={(e) => setGrade(e.target.value as '10' | '11' | '12')}
              className="w-full px-3 py-2.5 rounded-xl border border-[#D5EAFE] bg-[#EAF5FF]/40 text-sm"
            >
              <option value="10">Lớp 10</option>
              <option value="11">Lớp 11</option>
              <option value="12">Lớp 12</option>
            </select>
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
            <label className="block text-xs font-semibold text-[#3E5871] mb-1.5">Chủ đề / Bài học</label>
            <input
              type="text"
              required
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="Ví dụ: Hàm số bậc hai, Định luật Ôm..."
              className="w-full px-3 py-2.5 rounded-xl border border-[#D5EAFE] bg-[#EAF5FF]/40 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#3E5871] mb-1.5">Số câu hỏi</label>
            <select
              value={questionCount}
              onChange={(e) => setQuestionCount(Number(e.target.value))}
              className="w-full px-3 py-2.5 rounded-xl border border-[#D5EAFE] bg-[#EAF5FF]/40 text-sm"
            >
              <option value={4}>4 câu</option>
              <option value={6}>6 câu</option>
              <option value={8}>8 câu</option>
              <option value={10}>10 câu</option>
            </select>
          </div>
        </div>

        <button
          type="submit"
          disabled={generating}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1768AA] hover:bg-[#12548A] text-white text-sm font-semibold disabled:opacity-60 transition-colors cursor-pointer"
        >
          <Sparkles className="w-4 h-4" />
          {generating ? 'Đang tạo bộ câu hỏi kiểm tra...' : 'Tạo đề tự kiểm tra'}
        </button>
      </form>

      {/* Active Quiz Questions */}
      {questions.length > 0 && (
        <div className="bg-white rounded-2xl border border-[#D5EAFE] p-5 sm:p-6 space-y-5">
          {graded && scoreInfo && (
            <div className="p-5 rounded-2xl bg-[#EAF5FF] border border-[#4C9FE0] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <Award className="w-6 h-6 text-[#1768AA]" />
                  <div>
                    <h4 className="text-base font-bold text-[#0F2942]">
                      Kết quả: {scoreInfo.correctCount}/{questions.length} câu đúng ({scoreInfo.scorePercent}%)
                    </h4>
                    <p className="text-xs text-[#3E5871]">Đã lưu vào Tiến độ bài học cá nhân</p>
                  </div>
                </div>
                <button
                  onClick={() => {
                    setAnswers({});
                    setGraded(false);
                    setScoreInfo(null);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white text-[#1768AA] text-xs font-semibold border border-[#D5EAFE] cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Làm lại đề này
                </button>
              </div>

              {scoreInfo.weakTopics.length > 0 && (
                <p className="text-xs sm:text-sm text-[#D71920]">
                  <strong>Phần kiến thức cần củng cố:</strong> {scoreInfo.weakTopics.join(' · ')}
                </p>
              )}

              <p className="text-xs sm:text-sm text-[#0F2942] bg-white/80 p-3.5 rounded-xl leading-relaxed">
                <strong>Gợi ý ôn tập:</strong> {scoreInfo.suggestion}
              </p>
            </div>
          )}

          <div className="space-y-5">
            {questions.map((q, idx) => {
              const userVal = answers[q.id] || '';
              const isCorrect =
                graded && normalizeAnswer(q, userVal) === normalizeAnswer(q, q.correctAnswer);

              return (
                <div
                  key={q.id}
                  className={`p-4 rounded-xl border ${
                    !graded
                      ? 'border-[#D5EAFE] bg-[#EAF5FF]/20'
                      : isCorrect
                        ? 'border-[#86EFAC] bg-[#DDF5EC]/50'
                        : 'border-red-200 bg-red-50/40'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                    <span className="text-xs font-semibold text-[#1768AA]">
                      Câu {idx + 1} · {q.type === 'mcq' ? 'Trắc nghiệm' : q.type === 'tf' ? 'Đúng / Sai' : 'Trả lời ngắn'} · {q.subTopic}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-[#0F2942] mb-3">{q.prompt}</p>

                  {q.type === 'mcq' && Array.isArray(q.options) && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {q.options.map((opt, optIdx) => {
                        const letter = ['A', 'B', 'C', 'D'][optIdx] || opt.slice(0, 1);
                        const selected = userVal === letter;
                        return (
                          <button
                            key={letter}
                            type="button"
                            disabled={graded}
                            onClick={() => setAnswers((p) => ({ ...p, [q.id]: letter }))}
                            className={`text-left px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm transition-colors cursor-pointer ${
                              selected
                                ? 'bg-[#1768AA] text-white border-[#1768AA]'
                                : 'bg-white text-[#0F2942] border-[#D5EAFE] hover:bg-[#EAF5FF]'
                            }`}
                          >
                            <strong className="mr-1.5">{letter}.</strong>
                            {opt.replace(/^[A-D]\.\s*/, '')}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {q.type === 'tf' && (
                    <div className="flex gap-3">
                      {['Đúng', 'Sai'].map((choice) => (
                        <button
                          key={choice}
                          type="button"
                          disabled={graded}
                          onClick={() => setAnswers((p) => ({ ...p, [q.id]: choice }))}
                          className={`px-5 py-2 rounded-xl border text-sm font-semibold cursor-pointer ${
                            userVal === choice
                              ? 'bg-[#1768AA] text-white border-[#1768AA]'
                              : 'bg-white text-[#0F2942] border-[#D5EAFE]'
                          }`}
                        >
                          {choice}
                        </button>
                      ))}
                    </div>
                  )}

                  {q.type === 'short' && (
                    <input
                      type="text"
                      disabled={graded}
                      value={userVal}
                      onChange={(e) => setAnswers((p) => ({ ...p, [q.id]: e.target.value }))}
                      placeholder="Nhập câu trả lời ngắn của em..."
                      className="w-full sm:w-96 px-3.5 py-2 rounded-xl border border-[#D5EAFE] bg-white text-sm"
                    />
                  )}

                  {graded && (
                    <div className="mt-3 pt-3 border-t border-[#D5EAFE] text-xs space-y-1">
                      <p className="font-semibold text-[#0F2942]">
                        Đáp án chuẩn: <span className="text-[#0F6B4B]">{q.correctAnswer}</span>
                      </p>
                      <p className="text-[#3E5871] leading-relaxed">{q.explanation}</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {!graded && (
            <button
              onClick={handleSubmitQuiz}
              disabled={grading}
              className="px-6 py-2.5 rounded-xl bg-[#0F6B4B] hover:bg-[#0b5239] text-white text-sm font-semibold disabled:opacity-60 transition-colors cursor-pointer"
            >
              {grading ? 'Đang chấm điểm & lưu kết quả...' : 'Nộp bài & Chấm điểm tự động'}
            </button>
          )}
        </div>
      )}

      {/* Past Quiz Results */}
      {history.length > 0 && (
        <div className="bg-white rounded-2xl border border-[#D5EAFE] p-5 sm:p-6">
          <h4 className="text-base font-bold text-[#0F2942] mb-3">Lịch sử bài Tự kiểm tra gần đây</h4>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-[#EAF5FF] text-[#54708C]">
                  <th className="py-2 pr-4 font-semibold">Môn · Lớp</th>
                  <th className="py-2 pr-4 font-semibold">Chủ đề</th>
                  <th className="py-2 pr-4 font-semibold">Điểm</th>
                  <th className="py-2 font-semibold">Nội dung cần ôn</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAF5FF]">
                {history.slice(0, 8).map((item) => (
                  <tr key={item.id}>
                    <td className="py-2.5 pr-4 font-medium text-[#0F2942]">
                      {item.subject} · Lớp {item.grade}
                    </td>
                    <td className="py-2.5 pr-4 text-[#3E5871]">{item.topic}</td>
                    <td className="py-2.5 pr-4 font-mono tabular-nums font-bold text-[#1768AA]">
                      {item.correctCount}/{item.totalQuestions} ({item.scorePercent}%)
                    </td>
                    <td className="py-2.5 text-xs text-[#54708C]">
                      {item.weakTopics && item.weakTopics.length > 0
                        ? item.weakTopics.join(', ')
                        : 'Đạt yêu cầu'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
