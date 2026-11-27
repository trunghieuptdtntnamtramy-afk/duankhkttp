import React, { useEffect, useState } from 'react';
import { collection, onSnapshot, query, where, orderBy } from 'firebase/firestore';
import { FileSpreadsheet, Printer, TrendingUp, Users, AlertCircle } from 'lucide-react';
import { db, OperationType, handleFirestoreError, formatFirestoreErrorMessage } from '../lib/firebase';
import { exportMultiSheetExcel, printCurrentReportAsPdf } from '../lib/exportUtils';
import { useAuth } from '../contexts/AuthContext';
import { VerificationGate } from '../components/VerificationGate';
import { ModuleProgressChart, PrePostComparisonChart } from '../components/Charts';
import {
  AiConversation,
  NavTab,
  QuizResult,
  StudyTask,
  SurveyRecord,
  ThinkLog,
  UserProfile,
  VerificationLog,
} from '../types/edusmart';

export const ProgressPage: React.FC<{ onNavigate: (tab: NavTab) => void }> = ({ onNavigate }) => {
  const { user, profile, isAdmin, isApprovedTeacher } = useAuth();

  // Student personal state
  const [tasks, setTasks] = useState<StudyTask[]>([]);
  const [thinks, setThinks] = useState<ThinkLog[]>([]);
  const [chats, setChats] = useState<AiConversation[]>([]);
  const [verifies, setVerifies] = useState<VerificationLog[]>([]);
  const [quizzes, setQuizzes] = useState<QuizResult[]>([]);
  const [surveys, setSurveys] = useState<SurveyRecord[]>([]);

  // Teacher / Admin class state
  const [selectedClass, setSelectedClass] = useState<string>('');
  const [classStudents, setClassStudents] = useState<UserProfile[]>([]);
  const [classTasks, setClassTasks] = useState<StudyTask[]>([]);
  const [classSurveys, setClassSurveys] = useState<SurveyRecord[]>([]);
  const [classQuizzes, setClassQuizzes] = useState<QuizResult[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const isTeacherView = isApprovedTeacher || isAdmin;
  const teacherClasses = React.useMemo(() => {
    const list = new Set<string>(profile?.assignedClasses || []);
    if (profile?.homeroomClass && profile.homeroomClass !== 'Không áp dụng') {
      list.add(profile.homeroomClass);
    }
    return Array.from(list);
  }, [profile]);

  useEffect(() => {
    if (isTeacherView && teacherClasses.length > 0 && !selectedClass) {
      setSelectedClass(teacherClasses[0]);
    }
  }, [isTeacherView, teacherClasses, selectedClass]);

  // Student personal subscriptions
  useEffect(() => {
    if (!user || !user.emailVerified || isTeacherView) {
      setLoading(false);
      return;
    }

    const uid = user.uid;
    const unsubs: Array<() => void> = [];

    unsubs.push(
      onSnapshot(
        query(collection(db, 'studyTasks'), where('userId', '==', uid), orderBy('createdAt', 'desc')),
        (s) => {
          setTasks(s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<StudyTask, 'id'>) })));
          setLoading(false);
        },
        (e) => handleFirestoreError(e, OperationType.LIST, 'studyTasks')
      )
    );
    unsubs.push(
      onSnapshot(
        query(collection(db, 'thinkLogs'), where('userId', '==', uid), orderBy('createdAt', 'desc')),
        (s) => setThinks(s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ThinkLog, 'id'>) }))),
        (e) => handleFirestoreError(e, OperationType.LIST, 'thinkLogs')
      )
    );
    unsubs.push(
      onSnapshot(
        query(collection(db, 'aiConversations'), where('userId', '==', uid), orderBy('updatedAt', 'desc')),
        (s) => setChats(s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AiConversation, 'id'>) }))),
        (e) => handleFirestoreError(e, OperationType.LIST, 'aiConversations')
      )
    );
    unsubs.push(
      onSnapshot(
        query(collection(db, 'verifications'), where('userId', '==', uid), orderBy('createdAt', 'desc')),
        (s) => setVerifies(s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<VerificationLog, 'id'>) }))),
        (e) => handleFirestoreError(e, OperationType.LIST, 'verifications')
      )
    );
    unsubs.push(
      onSnapshot(
        query(collection(db, 'quizResults'), where('userId', '==', uid), orderBy('createdAt', 'desc')),
        (s) => setQuizzes(s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<QuizResult, 'id'>) }))),
        (e) => handleFirestoreError(e, OperationType.LIST, 'quizResults')
      )
    );
    unsubs.push(
      onSnapshot(
        query(collection(db, 'surveys'), where('userId', '==', uid), orderBy('submittedAt', 'desc')),
        (s) => setSurveys(s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SurveyRecord, 'id'>) }))),
        (e) => handleFirestoreError(e, OperationType.LIST, 'surveys')
      )
    );

    return () => unsubs.forEach((u) => u());
  }, [user, isTeacherView]);

  // Teacher class subscriptions
  useEffect(() => {
    if (!user || !user.emailVerified || !isTeacherView) return;
    if (!isAdmin && !selectedClass) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    const unsubs: Array<() => void> = [];

    const studentQ = selectedClass
      ? query(collection(db, 'users'), where('role', '==', 'student'), where('className', '==', selectedClass))
      : query(collection(db, 'users'), where('role', '==', 'student'));

    const taskQ = selectedClass
      ? query(collection(db, 'studyTasks'), where('className', '==', selectedClass))
      : query(collection(db, 'studyTasks'));

    const surveyQ = selectedClass
      ? query(collection(db, 'surveys'), where('className', '==', selectedClass))
      : query(collection(db, 'surveys'));

    const quizQ = selectedClass
      ? query(collection(db, 'quizResults'), where('className', '==', selectedClass))
      : query(collection(db, 'quizResults'));

    unsubs.push(
      onSnapshot(
        studentQ,
        (s) => {
          setClassStudents(s.docs.map((d) => d.data() as UserProfile));
          setLoading(false);
        },
        (err) => {
          setLoading(false);
          setError(formatFirestoreErrorMessage(err));
        }
      )
    );
    unsubs.push(
      onSnapshot(taskQ, (s) =>
        setClassTasks(s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<StudyTask, 'id'>) })))
      )
    );
    unsubs.push(
      onSnapshot(surveyQ, (s) =>
        setClassSurveys(s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SurveyRecord, 'id'>) })))
      )
    );
    unsubs.push(
      onSnapshot(quizQ, (s) =>
        setClassQuizzes(s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<QuizResult, 'id'>) })))
      )
    );

    return () => unsubs.forEach((u) => u());
  }, [user, isTeacherView, isAdmin, selectedClass]);

  const handleExportStudentExcel = () => {
    exportMultiSheetExcel(`EDU_SMART_TienDo_${profile?.fullName || 'HocSinh'}`, [
      {
        name: 'NhiemVuStudyLens',
        rows: tasks.map((t) => ({
          'Nhiệm vụ': t.title,
          'Môn học': t.subject,
          'Mục tiêu': t.goal,
          'Hạn': t.dueDate,
          'Trạng thái': t.status === 'completed' ? 'Hoàn thành' : t.status === 'incomplete' ? 'Chưa xong' : 'Đang làm',
          'Tiến độ (%)': t.progressPercent,
          'Lý do chưa xong': t.incompleteReason || '',
        })),
      },
      {
        name: 'KetQuaTuKiemTra',
        rows: quizzes.map((q) => ({
          'Môn học': q.subject,
          'Lớp': q.grade,
          'Chủ đề': q.topic,
          'Số câu đúng': `${q.correctCount}/${q.totalQuestions}`,
          'Điểm (%)': q.scorePercent,
          'Kiến thức yếu': (q.weakTopics || []).join(', '),
        })),
      },
      {
        name: 'KhaoSat',
        rows: surveys.map((s) => ({
          'Giai đoạn': s.phase === 'pre' ? 'Trước' : 'Sau',
          'Tự học': s.selfStudyScore,
          'Lập kế hoạch': s.planningScore,
          'Tư duy độc lập': s.independentThinkingScore,
          'Kiểm chứng': s.factCheckScore,
        })),
      },
    ]);
  };

  const handleExportTeacherExcel = () => {
    exportMultiSheetExcel(`EDU_SMART_BaoCaoLop_${selectedClass || 'TatCa'}`, [
      {
        name: 'TienDoHocSinh',
        rows: classStudents.map((st) => {
          const stTasks = classTasks.filter((t) => t.userId === st.uid);
          const stDone = stTasks.filter((t) => t.status === 'completed').length;
          const stQuizzes = classQuizzes.filter((q) => q.userId === st.uid);
          const avgQuiz =
            stQuizzes.length > 0
              ? Math.round(stQuizzes.reduce((s, q) => s + q.scorePercent, 0) / stQuizzes.length)
              : 0;
          return {
            'Họ và tên': st.fullName,
            'Lớp': st.className || '',
            'Tổng nhiệm vụ': stTasks.length,
            'Đã hoàn thành': stDone,
            'Số bài kiểm tra': stQuizzes.length,
            'Điểm TB kiểm tra (%)': avgQuiz,
            'Số phiếu khảo sát': classSurveys.filter((sv) => sv.userId === st.uid).length,
          };
        }),
      },
      {
        name: 'KetQuaKhaoSatLop',
        rows: classSurveys.map((s) => ({
          'Học sinh': s.studentName,
          'Lớp': s.className,
          'Giai đoạn': s.phase === 'pre' ? 'Trước' : 'Sau',
          'Tự học': s.selfStudyScore,
          'Lập kế hoạch': s.planningScore,
          'Tư duy độc lập': s.independentThinkingScore,
          'Kiểm chứng': s.factCheckScore,
        })),
      },
    ]);
  };

  const completedCount = tasks.filter((t) => t.status === 'completed').length;
  const incompleteCount = tasks.filter((t) => t.status === 'incomplete').length;
  const preLatest = surveys.find((s) => s.phase === 'pre');
  const postLatest = surveys.find((s) => s.phase === 'post');

  return (
    <div className="space-y-6 print-container">
      <div className="bg-white rounded-3xl border border-[#D5EAFE] p-6 sm:p-8 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[#D5EAFE] text-[#1768AA] flex items-center justify-center">
            <TrendingUp className="w-6 h-6" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-bold text-[#0F2942]">
              {isTeacherView ? 'Tiến độ Học tập theo Lớp được phân công' : 'Tiến độ Bài học & Kết quả Cá nhân'}
            </h1>
            <p className="text-sm text-[#54708C]">
              Trường PTDT Nội trú THPT Quảng Nam · Thống kê thực tế và xuất báo cáo Excel / PDF
            </p>
          </div>
        </div>

        {user && user.emailVerified && (
          <div className="flex flex-wrap items-center gap-2 no-print">
            <button
              onClick={isTeacherView ? handleExportTeacherExcel : handleExportStudentExcel}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#DDF5EC] hover:bg-[#c5ecdd] text-[#0F6B4B] text-xs font-bold transition-colors cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4" />
              Xuất Excel (.xlsx)
            </button>
            <button
              onClick={printCurrentReportAsPdf}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1768AA] hover:bg-[#12548A] text-white text-xs font-bold transition-colors cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              Xuất / In PDF
            </button>
          </div>
        )}
      </div>

      <VerificationGate onNavigate={onNavigate} requireTeacherApproval={profile?.role === 'teacher'}>
        {error && (
          <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-[#D71920] text-sm flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {loading ? (
          <div className="bg-white rounded-2xl border border-[#D5EAFE] p-8 text-center text-sm text-[#54708C]">
            Đang tổng hợp dữ liệu tiến độ...
          </div>
        ) : !isTeacherView ? (
          /* STUDENT VIEW */
          <div className="space-y-6">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white rounded-2xl border border-[#D5EAFE] p-5">
                <p className="text-xs font-medium text-[#54708C]">Tổng nhiệm vụ</p>
                <p className="text-2xl font-bold font-mono tabular-nums text-[#0F2942] mt-1">{tasks.length}</p>
              </div>
              <div className="bg-white rounded-2xl border border-[#D5EAFE] p-5">
                <p className="text-xs font-medium text-[#54708C]">Nhiệm vụ hoàn thành</p>
                <p className="text-2xl font-bold font-mono tabular-nums text-[#0F6B4B] mt-1">{completedCount}</p>
              </div>
              <div className="bg-white rounded-2xl border border-[#D5EAFE] p-5">
                <p className="text-xs font-medium text-[#54708C]">Nhiệm vụ chưa hoàn thành</p>
                <p className="text-2xl font-bold font-mono tabular-nums text-[#D71920] mt-1">{incompleteCount}</p>
              </div>
              <div className="bg-white rounded-2xl border border-[#D5EAFE] p-5">
                <p className="text-xs font-medium text-[#54708C]">Điểm TB Tự kiểm tra</p>
                <p className="text-2xl font-bold font-mono tabular-nums text-[#1768AA] mt-1">
                  {quizzes.length > 0
                    ? `${Math.round(quizzes.reduce((s, q) => s + q.scorePercent, 0) / quizzes.length)}%`
                    : '0%'}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white rounded-2xl border border-[#D5EAFE] p-5 sm:p-6">
                <h2 className="text-base font-bold text-[#0F2942] mb-4">Tiến độ thực hành 5 Phân hệ</h2>
                <ModuleProgressChart
                  items={[
                    { label: '1. Study Lens (Nhiệm vụ học tập)', count: tasks.length, target: 10, colorClass: 'bg-[#1768AA]' },
                    { label: '2. Think First (Suy nghĩ ban đầu)', count: thinks.length, target: 10, colorClass: 'bg-[#0F6B4B]' },
                    { label: '3. AI Coach (Phiên hỏi đáp gợi mở)', count: chats.length, target: 10, colorClass: 'bg-[#4C9FE0]' },
                    { label: '4. Verify (Kiểm chứng SGK)', count: verifies.length, target: 10, colorClass: 'bg-[#D71920]' },
                    { label: '5. Self Test (Bài tự kiểm tra)', count: quizzes.length, target: 10, colorClass: 'bg-[#0F6B4B]' },
                  ]}
                />
              </div>

              <PrePostComparisonChart
                metrics={[
                  {
                    label: 'Tự học chủ động',
                    pre: preLatest?.selfStudyScore ?? 0,
                    post: postLatest?.selfStudyScore ?? 0,
                  },
                  {
                    label: 'Lập kế hoạch',
                    pre: preLatest?.planningScore ?? 0,
                    post: postLatest?.planningScore ?? 0,
                  },
                  {
                    label: 'Tư duy độc lập',
                    pre: preLatest?.independentThinkingScore ?? 0,
                    post: postLatest?.independentThinkingScore ?? 0,
                  },
                  {
                    label: 'Kiểm chứng thông tin',
                    pre: preLatest?.factCheckScore ?? 0,
                    post: postLatest?.factCheckScore ?? 0,
                  },
                ]}
              />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white rounded-2xl border border-[#D5EAFE] p-5 sm:p-6">
                <h3 className="text-base font-bold text-[#0F2942] mb-3">Kết quả kiểm tra gần nhất</h3>
                {quizzes.length === 0 ? (
                  <p className="text-sm text-[#54708C]">Chưa có bài kiểm tra nào.</p>
                ) : (
                  <div className="space-y-2.5">
                    {quizzes.slice(0, 6).map((q) => (
                      <div key={q.id} className="p-3 rounded-xl bg-[#EAF5FF]/50 border border-[#D5EAFE] flex items-center justify-between gap-2 text-xs sm:text-sm">
                        <div>
                          <p className="font-semibold text-[#0F2942]">{q.subject} · {q.topic}</p>
                          <p className="text-xs text-[#54708C]">Lớp {q.grade}</p>
                        </div>
                        <span className="font-mono tabular-nums font-bold text-[#1768AA]">{q.scorePercent}%</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="bg-white rounded-2xl border border-[#D5EAFE] p-5 sm:p-6">
                <h3 className="text-base font-bold text-[#0F2942] mb-3">Lịch sử học tập gần đây</h3>
                {tasks.length === 0 && thinks.length === 0 ? (
                  <p className="text-sm text-[#54708C]">Chưa có lịch sử hoạt động.</p>
                ) : (
                  <div className="space-y-2.5 text-xs sm:text-sm">
                    {tasks.slice(0, 4).map((t) => (
                      <div key={t.id} className="p-3 rounded-xl bg-[#EAF5FF]/40 border border-[#D5EAFE]">
                        <p className="font-semibold text-[#0F2942]">Study Lens: {t.title}</p>
                        <p className="text-xs text-[#54708C]">
                          {t.subject} · Tiến độ {t.progressPercent}%
                        </p>
                      </div>
                    ))}
                    {thinks.slice(0, 3).map((th) => (
                      <div key={th.id} className="p-3 rounded-xl bg-[#DDF5EC]/40 border border-[#B7E8D4]">
                        <p className="font-semibold text-[#0F2942]">Think First: {th.question.slice(0, 80)}</p>
                        <p className="text-xs text-[#0F6B4B]">{th.subject}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : (
          /* TEACHER / ADMIN VIEW */
          <div className="space-y-6">
            <div className="bg-white rounded-2xl border border-[#D5EAFE] p-5 flex flex-wrap items-center justify-between gap-4 no-print">
              <div className="flex items-center gap-2.5">
                <Users className="w-5 h-5 text-[#1768AA]" />
                <span className="text-sm font-bold text-[#0F2942]">
                  Danh sách lớp được phân công:
                </span>
              </div>

              {teacherClasses.length === 0 && !isAdmin ? (
                <span className="text-xs text-[#D71920] font-medium">
                  Thầy/cô chưa được Quản trị viên phân công lớp giảng dạy.
                </span>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {isAdmin && (
                    <button
                      onClick={() => setSelectedClass('')}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                        selectedClass === '' ? 'bg-[#1768AA] text-white' : 'bg-[#EAF5FF] text-[#1768AA]'
                      }`}
                    >
                      Tất cả các lớp
                    </button>
                  )}
                  {teacherClasses.map((cls) => (
                    <button
                      key={cls}
                      onClick={() => setSelectedClass(cls)}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                        selectedClass === cls ? 'bg-[#1768AA] text-white' : 'bg-[#EAF5FF] text-[#1768AA]'
                      }`}
                    >
                      Lớp {cls}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white rounded-2xl border border-[#D5EAFE] p-4">
                <p className="text-xs text-[#54708C]">Học sinh trong lớp</p>
                <p className="text-2xl font-bold font-mono tabular-nums text-[#0F2942] mt-1">{classStudents.length}</p>
              </div>
              <div className="bg-white rounded-2xl border border-[#D5EAFE] p-4">
                <p className="text-xs text-[#54708C]">Nhiệm vụ đã giao/tạo</p>
                <p className="text-2xl font-bold font-mono tabular-nums text-[#1768AA] mt-1">{classTasks.length}</p>
              </div>
              <div className="bg-white rounded-2xl border border-[#D5EAFE] p-4">
                <p className="text-xs text-[#54708C]">Phiếu khảo sát đã nộp</p>
                <p className="text-2xl font-bold font-mono tabular-nums text-[#0F6B4B] mt-1">{classSurveys.length}</p>
              </div>
              <div className="bg-white rounded-2xl border border-[#D5EAFE] p-4">
                <p className="text-xs text-[#54708C]">Bài Tự kiểm tra</p>
                <p className="text-2xl font-bold font-mono tabular-nums text-[#0F2942] mt-1">{classQuizzes.length}</p>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-[#D5EAFE] p-5 sm:p-6">
              <h2 className="text-base font-bold text-[#0F2942] mb-4">
                Bảng theo dõi tiến độ từng học sinh {selectedClass ? `– Lớp ${selectedClass}` : ''}
              </h2>
              {classStudents.length === 0 ? (
                <p className="text-sm text-[#54708C]">Chưa có học sinh nào trong lớp đang chọn.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs sm:text-sm">
                    <thead>
                      <tr className="border-b border-[#EAF5FF] text-[#54708C]">
                        <th className="py-2.5 pr-4 font-semibold">Họ và tên</th>
                        <th className="py-2.5 pr-4 font-semibold">Lớp</th>
                        <th className="py-2.5 pr-4 font-semibold">Nhiệm vụ (Xong/Tổng)</th>
                        <th className="py-2.5 pr-4 font-semibold">Khảo sát</th>
                        <th className="py-2.5 font-semibold">Điểm TB Tự kiểm tra</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EAF5FF]">
                      {classStudents.map((st) => {
                        const stTasks = classTasks.filter((t) => t.userId === st.uid);
                        const stDone = stTasks.filter((t) => t.status === 'completed').length;
                        const stSurveys = classSurveys.filter((sv) => sv.userId === st.uid);
                        const stQuizzes = classQuizzes.filter((q) => q.userId === st.uid);
                        const avgQuiz =
                          stQuizzes.length > 0
                            ? `${Math.round(stQuizzes.reduce((s, q) => s + q.scorePercent, 0) / stQuizzes.length)}%`
                            : 'Chưa làm';
                        return (
                          <tr key={st.uid}>
                            <td className="py-2.5 pr-4 font-semibold text-[#0F2942]">{st.fullName}</td>
                            <td className="py-2.5 pr-4 text-[#3E5871]">{st.className || '—'}</td>
                            <td className="py-2.5 pr-4 font-mono tabular-nums text-[#1768AA]">
                              {stDone}/{stTasks.length}
                            </td>
                            <td className="py-2.5 pr-4 font-mono tabular-nums text-[#0F6B4B]">
                              {stSurveys.length} phiếu
                            </td>
                            <td className="py-2.5 font-mono tabular-nums font-bold text-[#0F2942]">
                              {avgQuiz}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
      </VerificationGate>
    </div>
  );
};
