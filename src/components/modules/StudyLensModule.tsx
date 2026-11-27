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
} from 'firebase/firestore';
import { Plus, CheckCircle2, XCircle, Clock, Trash2, AlertCircle } from 'lucide-react';
import { db, OperationType, handleFirestoreError, formatFirestoreErrorMessage } from '../../lib/firebase';
import { useAuth } from '../../contexts/AuthContext';
import { HIGH_SCHOOL_SUBJECTS, StudyTask } from '../../types/edusmart';

export const StudyLensModule: React.FC = () => {
  const { user, profile } = useAuth();
  const [tasks, setTasks] = useState<StudyTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState<string>(HIGH_SCHOOL_SUBJECTS[0]);
  const [goal, setGoal] = useState('');
  const [dueDate, setDueDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [submitting, setSubmitting] = useState(false);

  const [incompleteTargetId, setIncompleteTargetId] = useState<string | null>(null);
  const [incompleteReasonInput, setIncompleteReasonInput] = useState('');

  useEffect(() => {
    if (!user || !user.emailVerified) {
      setLoading(false);
      return;
    }

    const q = query(
      collection(db, 'studyTasks'),
      where('userId', '==', user.uid),
      orderBy('createdAt', 'desc')
    );

    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<StudyTask, 'id'>) }));
        setTasks(list);
        setLoading(false);
      },
      (err) => {
        setLoading(false);
        setError(formatFirestoreErrorMessage(err));
        handleFirestoreError(err, OperationType.LIST, 'studyTasks');
      }
    );
    return () => unsub();
  }, [user]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setError(null);

    if (title.trim().length < 2 || goal.trim().length < 2) {
      setError('Vui lòng nhập tên nhiệm vụ và mục tiêu học tập rõ ràng.');
      return;
    }

    setSubmitting(true);
    try {
      await addDoc(collection(db, 'studyTasks'), {
        userId: user.uid,
        className: profile?.className || profile?.homeroomClass || 'Chưa phân lớp',
        title: title.trim().slice(0, 200),
        subject: subject.slice(0, 80),
        goal: goal.trim().slice(0, 500),
        dueDate,
        status: 'pending',
        progressPercent: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setTitle('');
      setGoal('');
    } catch (err) {
      setError(formatFirestoreErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleMarkComplete = async (task: StudyTask) => {
    setError(null);
    try {
      await updateDoc(doc(db, 'studyTasks', task.id), {
        status: 'completed',
        incompleteReason: '',
        progressPercent: 100,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      setError(formatFirestoreErrorMessage(err));
    }
  };

  const handleMarkIncomplete = async (taskId: string) => {
    setError(null);
    if (incompleteReasonInput.trim().length < 3) {
      setError('Em hãy ghi rõ lý do chưa hoàn thành để rút kinh nghiệm cho buổi học sau.');
      return;
    }
    try {
      await updateDoc(doc(db, 'studyTasks', taskId), {
        status: 'incomplete',
        incompleteReason: incompleteReasonInput.trim().slice(0, 500),
        progressPercent: 40,
        updatedAt: serverTimestamp(),
      });
      setIncompleteTargetId(null);
      setIncompleteReasonInput('');
    } catch (err) {
      setError(formatFirestoreErrorMessage(err));
    }
  };

  const handleProgressChange = async (taskId: string, pct: number) => {
    setError(null);
    try {
      await updateDoc(doc(db, 'studyTasks', taskId), {
        progressPercent: pct,
        status: pct === 100 ? 'completed' : 'pending',
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      setError(formatFirestoreErrorMessage(err));
    }
  };

  const handleDelete = async (taskId: string) => {
    setError(null);
    try {
      await deleteDoc(doc(db, 'studyTasks', taskId));
    } catch (err) {
      setError(formatFirestoreErrorMessage(err));
    }
  };

  const totalCount = tasks.length;
  const completedCount = tasks.filter((t) => t.status === 'completed').length;
  const incompleteCount = tasks.filter((t) => t.status === 'incomplete').length;
  const avgProgress =
    totalCount > 0 ? Math.round(tasks.reduce((sum, t) => sum + t.progressPercent, 0) / totalCount) : 0;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-[#D5EAFE] p-4">
          <p className="text-xs font-medium text-[#54708C]">Tổng nhiệm vụ</p>
          <p className="text-2xl font-bold text-[#0F2942] font-mono tabular-nums mt-1">{totalCount}</p>
        </div>
        <div className="bg-white rounded-2xl border border-[#D5EAFE] p-4">
          <p className="text-xs font-medium text-[#54708C]">Đã hoàn thành</p>
          <p className="text-2xl font-bold text-[#0F6B4B] font-mono tabular-nums mt-1">{completedCount}</p>
        </div>
        <div className="bg-white rounded-2xl border border-[#D5EAFE] p-4">
          <p className="text-xs font-medium text-[#54708C]">Chưa hoàn thành</p>
          <p className="text-2xl font-bold text-[#D71920] font-mono tabular-nums mt-1">{incompleteCount}</p>
        </div>
        <div className="bg-white rounded-2xl border border-[#D5EAFE] p-4">
          <p className="text-xs font-medium text-[#54708C]">Tiến độ trung bình</p>
          <p className="text-2xl font-bold text-[#1768AA] font-mono tabular-nums mt-1">{avgProgress}%</p>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-[#D71920] text-sm flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleCreate}
          className="lg:col-span-5 bg-white rounded-2xl border border-[#D5EAFE] p-5 sm:p-6 space-y-4"
        >
          <h3 className="text-lg font-bold text-[#0F2942]">Tạo nhiệm vụ tự học mới</h3>
          <div>
            <label className="block text-xs font-semibold text-[#3E5871] mb-1.5">Tên nhiệm vụ học tập</label>
            <input
              type="text"
              required
              maxLength={200}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ví dụ: Ôn tập Phương trình lượng giác cơ bản"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#D5EAFE] bg-[#EAF5FF]/40 text-sm focus:outline-none focus:ring-2 focus:ring-[#4C9FE0]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#3E5871] mb-1.5">Môn học</label>
              <select
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-[#D5EAFE] bg-[#EAF5FF]/40 text-sm focus:outline-none focus:ring-2 focus:ring-[#4C9FE0]"
              >
                {HIGH_SCHOOL_SUBJECTS.map((subj) => (
                  <option key={subj} value={subj}>
                    {subj}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#3E5871] mb-1.5">Thời hạn hoàn thành</label>
              <input
                type="date"
                required
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-[#D5EAFE] bg-[#EAF5FF]/40 text-sm focus:outline-none focus:ring-2 focus:ring-[#4C9FE0]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#3E5871] mb-1.5">Mục tiêu cụ thể</label>
            <textarea
              required
              rows={3}
              maxLength={500}
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              placeholder="Nêu rõ số lượng bài tập, kiến thức cần nắm được sau buổi tự học..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#D5EAFE] bg-[#EAF5FF]/40 text-sm focus:outline-none focus:ring-2 focus:ring-[#4C9FE0]"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#4C9FE0] hover:bg-[#1768AA] text-white text-sm font-semibold disabled:opacity-60 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            {submitting ? 'Đang lưu nhiệm vụ...' : 'Thêm vào kế hoạch học tập'}
          </button>
        </form>

        <div className="lg:col-span-7 space-y-3">
          {loading ? (
            <div className="bg-white rounded-2xl border border-[#D5EAFE] p-8 text-center text-sm text-[#54708C]">
              Đang tải danh sách nhiệm vụ Study Lens...
            </div>
          ) : tasks.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#D5EAFE] p-8 text-center text-sm text-[#54708C]">
              Chưa có nhiệm vụ nào. Em hãy tạo nhiệm vụ tự học đầu tiên ở khung bên cạnh để bắt đầu bước T1 – Tự định hướng.
            </div>
          ) : (
            tasks.map((task) => (
              <div key={task.id} className="bg-white rounded-2xl border border-[#D5EAFE] p-5 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="text-xs text-[#54708C] mb-1">
                      <span>{task.subject}</span>
                      <span aria-hidden="true"> · </span>
                      <span>Hạn: {task.dueDate}</span>
                    </div>
                    <h4 className="text-base font-bold text-[#0F2942]">{task.title}</h4>
                    <p className="text-sm text-[#3E5871] mt-1">{task.goal}</p>
                  </div>

                  <div className="flex items-center gap-2">
                    {task.status === 'completed' && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F6B4B] bg-[#DDF5EC] px-2.5 py-1 rounded-lg">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Hoàn thành
                      </span>
                    )}
                    {task.status === 'incomplete' && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#D71920] bg-red-50 px-2.5 py-1 rounded-lg">
                        <XCircle className="w-3.5 h-3.5" /> Chưa xong
                      </span>
                    )}
                    {task.status === 'pending' && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#1768AA] bg-[#EAF5FF] px-2.5 py-1 rounded-lg">
                        <Clock className="w-3.5 h-3.5" /> Đang thực hiện
                      </span>
                    )}
                    <button
                      onClick={() => handleDelete(task.id)}
                      aria-label="Xóa nhiệm vụ"
                      className="p-1.5 rounded-lg text-[#54708C] hover:text-[#D71920] hover:bg-red-50 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {task.incompleteReason && (
                  <div className="p-3 rounded-xl bg-red-50/70 text-xs text-[#D71920]">
                    <strong>Lý do chưa hoàn thành:</strong> {task.incompleteReason}
                  </div>
                )}

                <div className="pt-2 border-t border-[#EAF5FF] flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3 flex-1 min-w-[200px]">
                    <span className="text-xs font-medium text-[#54708C] whitespace-nowrap">
                      Tiến độ: <strong className="font-mono tabular-nums text-[#0F2942]">{task.progressPercent}%</strong>
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={10}
                      value={task.progressPercent}
                      onChange={(e) => handleProgressChange(task.id, Number(e.target.value))}
                      className="flex-1 accent-[#4C9FE0]"
                    />
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleMarkComplete(task)}
                      className="px-3 py-1.5 rounded-lg bg-[#DDF5EC] hover:bg-[#c5ecdd] text-[#0F6B4B] text-xs font-semibold transition-colors cursor-pointer"
                    >
                      Đánh dấu hoàn thành
                    </button>
                    <button
                      onClick={() => {
                        setIncompleteTargetId(task.id === incompleteTargetId ? null : task.id);
                        setIncompleteReasonInput(task.incompleteReason || '');
                      }}
                      className="px-3 py-1.5 rounded-lg bg-[#EAF5FF] hover:bg-[#D5EAFE] text-[#1768AA] text-xs font-semibold transition-colors cursor-pointer"
                    >
                      Ghi nhận chưa xong
                    </button>
                  </div>
                </div>

                {incompleteTargetId === task.id && (
                  <div className="p-3 rounded-xl bg-[#EAF5FF]/60 space-y-2">
                    <label className="block text-xs font-semibold text-[#0F2942]">
                      Lý do chưa hoàn thành nhiệm vụ:
                    </label>
                    <input
                      type="text"
                      maxLength={500}
                      value={incompleteReasonInput}
                      onChange={(e) => setIncompleteReasonInput(e.target.value)}
                      placeholder="Ví dụ: Chưa hiểu rõ phần chứng minh bất đẳng thức, cần xem lại SGK..."
                      className="w-full px-3 py-2 rounded-lg border border-[#D5EAFE] bg-white text-xs"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        onClick={() => setIncompleteTargetId(null)}
                        className="px-3 py-1.5 rounded-lg text-xs text-[#54708C] hover:bg-white cursor-pointer"
                      >
                        Hủy
                      </button>
                      <button
                        onClick={() => handleMarkIncomplete(task.id)}
                        className="px-3 py-1.5 rounded-lg bg-[#D71920] text-white text-xs font-semibold cursor-pointer"
                      >
                        Lưu lý do
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
